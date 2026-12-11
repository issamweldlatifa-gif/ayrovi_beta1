/**
 * ZAYROVI Commerce Cycle — بوابة أحداث WHS الواردة (WP06).
 *
 * المسار المعماري المفروض: Customer App ⇄ CRM ⇄ WHS — هذه البوابة هي النقطة
 * الوحيدة التي يدخل منها WHS إلى النظام، والتطبيق لا يعرف بوجودها.
 *
 * الأمان والثبات:
 *  • توقيع HMAC-SHA256 على الجسم الخام (`x-whs-signature: sha256=<hex>`) بمفتاح
 *  المستودع المُشار إليه باسمه في `warehouses.key_ref` — لا سرّ في القاعدة؛
 *  • مقارنة زمن-ثابت (`timingSafeEqual`) — لا تسريب حرفاً بحرف؛
 *  • Idempotency: `event_id` فريد بنيوياً — إعادة إرسال نفس الحدث تُرفض 409
 *  وتُسجَّل، لا معالجة مزدوجة؛
 *  • الحدث يُخزَّن أولاً (RECEIVED) ثم يُعالج — فشل المعالجة لا يفقد الحدث
 *  (FAILED مع الخطأ)، والطرد المجهول يُخزَّن UNMATCHED بصدق لا اختراع ربط.
 *
 * الفصل المفروض: وصول الكولي (PARCEL_ARRIVED/RECEIVING_*) ≠ نهاية استقبال
 * القطع (RECEIVING_COMPLETED) — نوعا الحدث يقودان حالتين مختلفتين.
 */
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { createHash } from 'node:crypto';
import type { QatafoDatabase } from '../db/database';
import { withSavepoint } from '../db/savepoint';
import { recordAdminAudit } from '../admin/audit';
import { auditCommerceCycle } from './audit';
import { syncCardFromParcels } from './cards';
import { getParcel, transitionParcel } from './parcels';
import { COMMERCE_CYCLE_ERRORS, WHS_EVENT_TYPES, type WhsEventType } from './types';

const SYSTEM_ACTOR = { id: null, name: 'whs-inbound', ipAddress: null } as const;
const now = () => new Date().toISOString();

export interface InboundOutcome {
  ok: boolean;
  httpStatus: number;
  code?: string;
  message?: string;
  eventId?: string;
  duplicated?: boolean;
}

/** مفتاح المستودع من env باسمه المخزَّن — القيمة لا تسكن قاعدة البيانات. */
export function warehouseKey(db: QatafoDatabase, warehouseId: string | null): string {
  if (!warehouseId) return '';
  const row = db.get<{ key_ref: string }>('SELECT key_ref FROM warehouses WHERE id=?', warehouseId);
  if (!row?.key_ref) return '';
  const value = process.env[row.key_ref]?.trim();
  return value && /^[\x21-\x7e]{16,256}$/.test(value) ? value : '';
}

function signatureMatches(key: string, rawBody: Buffer, provided: string): boolean {
  const expected = createHmac('sha256', key).update(rawBody).digest('hex');
  const a = Buffer.from(`sha256=${expected}`, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

interface InboundPayload {
  event_id?: unknown;
  event_type?: unknown;
  tracking_number?: unknown;
  carrier?: unknown;
  occurred_at?: unknown;
  note?: unknown;
  items?: unknown;
}

/**
 * استقبال حدث WHS: تحقق توقيع → تسجيل idempotent → معالجة محروسة.
 * `rawBody` الجسم الخام كما وصل (بلا إعادة تسلسل) — التوقيع يبقى متطابقاً.
 */
export function receiveWhsEvent(
  db: QatafoDatabase,
  rawBody: Buffer,
  headers: { signature: string; warehouseCode: string },
  requestInfo: { ip: string; userAgent: string },
): InboundOutcome {
  const warehouse = db.get<any>('SELECT * FROM warehouses WHERE code=?', headers.warehouseCode);
  if (!warehouse) {
    return { ok: false, httpStatus: 401, code: COMMERCE_CYCLE_ERRORS.WAREHOUSE_NOT_FOUND, message: 'مستودع غير معروف.' };
  }
  const key = warehouseKey(db, String(warehouse.id));
  if (!key) {
    return { ok: false, httpStatus: 409, code: COMMERCE_CYCLE_ERRORS.WAREHOUSE_UNCONFIGURED, message: 'مفتاح المستودع غير مهيأ — لا بوابة مفتوحة بلا مفتاح.' };
  }
  const signatureValid = signatureMatches(key, rawBody, headers.signature || '');
  if (!signatureValid) {
    db.run(`INSERT INTO whs_inbound_events (id, event_id, warehouse_id, event_type, tracking_number, payload_hash, payload_json, signature_valid, status, error_code, error_message, received_at)
      VALUES (?,?,?,?,?, ?, ?, 0, 'REJECTED', 'SIGNATURE_INVALID', 'التوقيع غير مطابق — الحدث محفوظ كدليل.', ?)`,
    `whev_${randomUUID()}`, `rejected_${createHash('sha256').update(rawBody).digest('hex').slice(0, 32)}`, warehouse.id,
    'UNKNOWN', '', createHash('sha256').update(rawBody).digest('hex'), rawBody.toString('utf8').slice(0, 20000), now());
    recordAdminAudit(db, { id: null, name: 'whs-inbound', ipAddress: requestInfo.ip }, 'ACCESS_DENIED', 'COMMERCE_CYCLE', null, null,
      { provider: String(warehouse.code), outcome: 'signature-invalid' });
    return { ok: false, httpStatus: 401, code: COMMERCE_CYCLE_ERRORS.SIGNATURE_INVALID, message: 'التوقيع غير صالح — الحدث مرفوض ومحفوظ.' };
  }

  let payload: InboundPayload;
  try {
    payload = JSON.parse(rawBody.toString('utf8')) as InboundPayload;
  } catch {
    return { ok: false, httpStatus: 400, code: COMMERCE_CYCLE_ERRORS.VALIDATION, message: 'الجسم ليس JSON صالحاً.' };
  }
  const eventId = typeof payload.event_id === 'string' && /^[\w.:-]{8,120}$/.test(payload.event_id) ? payload.event_id : '';
  const eventType = typeof payload.event_type === 'string' && (WHS_EVENT_TYPES as readonly string[]).includes(payload.event_type)
    ? (payload.event_type as WhsEventType) : '';
  const tracking = typeof payload.tracking_number === 'string' ? payload.tracking_number.trim().slice(0, 100) : '';
  if (!eventId || !eventType) {
    return { ok: false, httpStatus: 400, code: COMMERCE_CYCLE_ERRORS.VALIDATION, message: 'event_id و event_type إلزاميان (event_type من قاموس WHS المتفق عليه).' };
  }
  const payloadHash = createHash('sha256').update(rawBody).digest('hex');
  const stamp = now();

  const inserted = db.run(
    `INSERT OR IGNORE INTO whs_inbound_events (id, event_id, warehouse_id, event_type, tracking_number, payload_hash, payload_json, signature_valid, status, received_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'RECEIVED', ?)`,
    `whev_${randomUUID()}`, eventId, warehouse.id, eventType, tracking, payloadHash,
    rawBody.toString('utf8').slice(0, 20000), stamp);
  if (inserted.changes === 0) {
    return { ok: false, httpStatus: 409, code: COMMERCE_CYCLE_ERRORS.DUPLICATE_EVENT, message: 'الحدث مستقبَل سابقاً — Idempotency تمنع الإعادة.', eventId, duplicated: true };
  }
  const eventIdRow = db.get<{ id: string }>('SELECT id FROM whs_inbound_events WHERE event_id=?', eventId);
  const rowId = String(eventIdRow?.id);

  // الطرد بمفتاحه (tracking + carrier إن ورد) — المجهول يُخزَّن UNMATCHED بصدق.
  const parcel = tracking
    ? db.get<any>('SELECT * FROM order_parcels WHERE tracking_number=? ORDER BY created_at DESC', tracking)
    : null;
  if (parcel) db.run('UPDATE whs_inbound_events SET parcel_id=? WHERE id=?', parcel.id, rowId);

  try {
    return withSavepoint(db, 'whs_inbound_process', () => {
      if (!parcel) {
        db.run(`UPDATE whs_inbound_events SET status='UNMATCHED', error_code='PARCEL_NOT_FOUND',
          error_message=?, processed_at=? WHERE id=?`,
        `لا طرد يحمل رقم التتبع ${tracking || '(فارغ)'} — الحدث محفوظ بانتظار قرار الفريق.`, stamp, rowId);
        auditCommerceCycle(db, { actor: SYSTEM_ACTOR, action: 'UPDATE', resourceType: 'inbound_event', resourceId: rowId, note: { transition: 'INBOUND_EVENT', event: `unmatched:${eventType}` } });
        return { ok: true, httpStatus: 202, code: 'UNMATCHED', message: 'الحدث مسجَّل — لا طرد مطابق (بلا اختراع ربط).', eventId };
      }

      const transitionFor = (to: string, eventType_: string) => transitionParcel(db, String(parcel.id), to, SYSTEM_ACTOR, {
        source: 'WHS', eventType: eventType_, note: `${eventType} من ${String(warehouse.code)}`,
      });
      switch (eventType) {
        case 'PARCEL_ARRIVED':
        case 'RECEIVING_STARTED': {
          const target = eventType === 'PARCEL_ARRIVED' ? 'ARRIVED_WHS' : 'RECEIVING';
          const result = transitionFor(target, eventType);
          if (!result.ok) throw new Error(result.code ?? 'TRANSITION_FAILED');
          break;
        }
        case 'RECEIVING_PARTIAL': {
          applyLineQuantities(db, String(parcel.purchase_card_id), payload.items);
          const result = transitionFor('PARTIALLY_RECEIVED', eventType);
          if (!result.ok) throw new Error(result.code ?? 'TRANSITION_FAILED');
          break;
        }
        case 'RECEIVING_COMPLETED': {
          const result = transitionFor('RECEIVED', eventType);
          if (!result.ok) throw new Error(result.code ?? 'TRANSITION_FAILED');
          break;
        }
        case 'ITEM_DAMAGED':
        case 'ITEM_MISSING':
        case 'ITEM_EXTRA': {
          db.run(`INSERT INTO parcel_events (id, parcel_id, event_type, from_status, to_status, note, source, actor, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'WHS', 'whs-inbound', ?)`,
          `pev_${randomUUID()}`, parcel.id, eventType, String(parcel.status), String(parcel.status),
          typeof payload.note === 'string' ? payload.note.slice(0, 1000) : '', stamp);
          break;
        }
        case 'PARCEL_EXCEPTION': {
          const result = transitionFor('EXCEPTION', eventType);
          if (!result.ok) throw new Error(result.code ?? 'TRANSITION_FAILED');
          break;
        }
      }

      // مزامنة بطاقة الشراء من حالة طرودها (استقبال كلي/جزئي صادق).
      if (parcel.purchase_card_id) {
        const cardId = String(parcel.purchase_card_id);
        if (eventType === 'RECEIVING_COMPLETED') {
          syncCardAfter(db, cardId);
        } else if (eventType === 'RECEIVING_PARTIAL') {
          syncCardAfter(db, cardId);
        }
      }

      db.run(`UPDATE whs_inbound_events SET status='PROCESSED', processed_at=? WHERE id=?`, now(), rowId);
      auditCommerceCycle(db, { actor: SYSTEM_ACTOR, action: 'UPDATE', resourceType: 'inbound_event', resourceId: rowId, note: { transition: 'INBOUND_EVENT', event: `${eventType}:${String(parcel.parcel_code)}` } });
      return { ok: true, httpStatus: 200, code: 'PROCESSED', eventId };
    });
  } catch (error: any) {
    db.run(`UPDATE whs_inbound_events SET status='FAILED', error_code=?, error_message=?, processed_at=? WHERE id=?`,
    String(error?.message || 'PROCESSING_FAILED').slice(0, 80), String(error?.message || ''), now(), rowId);
    return { ok: false, httpStatus: 500, code: 'PROCESSING_FAILED', message: 'الحدث محفوظ لكن معالجته فشلت — لا فقدان بيانات.', eventId };
  }
}

function syncCardAfter(db: QatafoDatabase, cardId: string) {
  syncCardFromParcels(db, cardId, SYSTEM_ACTOR);
}

/** كميات الاستقبال الجزئي على أسطر البطاقة (إن أرسلها WHS): لا فوق المطلوب. */
function applyLineQuantities(db: QatafoDatabase, cardId: string | null, items: unknown) {
  if (!cardId || !Array.isArray(items)) return;
  for (const raw of items) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as { line_id?: unknown; quantity_received?: unknown };
    if (typeof item.line_id !== 'string' || !Number.isInteger(Number(item.quantity_received))) continue;
    const line = db.get<any>('SELECT * FROM purchase_card_lines WHERE id=? AND card_id=?', item.line_id, cardId);
    if (!line) continue;
    const qty = Math.max(0, Math.min(Number(item.quantity_received), Number(line.quantity_ordered)));
    db.run('UPDATE purchase_card_lines SET quantity_purchased=?, line_status=?, updated_at=? WHERE id=?',
    qty, qty > 0 ? 'PURCHASED' : 'PENDING', now(), item.line_id);
  }
}

/** سجل المزامنة الواضح (WP06): آخر الأحداث بحالتها — قراءة إدارة فقط. */
export function listInboundEvents(db: QatafoDatabase, limit = 100) {
  return db.all<any>(
    `SELECT e.*, w.code warehouse_code FROM whs_inbound_events e
     LEFT JOIN warehouses w ON w.id=e.warehouse_id
     ORDER BY e.received_at DESC LIMIT ?`, limit);
}
