/**
 * ZAYROVI Commerce Cycle — الطرود والتتبع (WP04): مصدر الحقيقة الموحّد للتتبع.
 *
 *  • عدة طرود لعملية شراء واحدة وعِدة أرقام تتبع للطلبية — الجداول الجديدة فقط:
 *  `deliveries` (قيد order_id UNIQUE وبياناتها) لا تُمسّ ولا تُكسر؛
 *  • تغيير الرقم أو الناقل يكتب سطراً مغولاً في `parcel_tracking_history`
 *  (valid_from/valid_to) + حدثاً — التاريخ الكامل محفوظ، لا استبدال صامت؛
 *  • Tracking Number مفتاح تعريف الطرد، وليس بديلاً عن الهوية: الطرد يحمل
 *  parcel_code + order_id + customer_id دائماً؛
 *  • رابط التتبع يُبنى عبر `shared/shippingTracking` للناقلين المعروفين —
 *  ناقل يدوي برابط HTTPS عام مقبول بصدق، بلا ناقل مخترَع.
 */
import { randomUUID } from 'node:crypto';
import type { QatafoDatabase } from '../db/database';
import { nextSequenceNumber } from '../erp-core/sequences';
import { withSavepoint } from '../db/savepoint';
import { carrierTrackingUrl, trackingCarrier } from '../../shared/shippingTracking';
import { auditCommerceCycle, type CommerceCycleActor } from './audit';
import { COMMERCE_CYCLE_ERRORS, PARCEL_TRANSITIONS, type ParcelStatus } from './types';

const now = () => new Date().toISOString();

export interface CommerceCycleResult<T = Record<string, unknown>> {
  ok: boolean;
  code?: string;
  message?: string;
  value?: T;
}

const fail = (code: string, message: string): CommerceCycleResult<never> => ({ ok: false, code, message });
const str = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** الرابط الرسمي للناقلين المعروفين؛ يدوي HTTPS للمجاهلة — لا رابط مخترع. */
function resolveTrackingUrl(carrier: string, trackingNumber: string, manualUrl: string): string | null {
  if (trackingCarrier(carrier)) return carrierTrackingUrl(trackingCarrier(carrier), trackingNumber) || '';
  if (!manualUrl) return '';
  try {
    const parsed = new URL(manualUrl);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch { /* رابط غير صالح — يُرفض أدناه برسالة واضحة */ }
  return null;
}

export function getParcel(db: QatafoDatabase, parcelId: string) {
  return db.get<any>('SELECT * FROM order_parcels WHERE id=?', parcelId) ?? null;
}

export function listParcels(db: QatafoDatabase, filters: { orderId?: string; customerId?: string; cardId?: string; status?: string } = {}) {
  const where: string[] = [];
  const params: Array<string> = [];
  if (filters.orderId) { where.push('order_id=?'); params.push(filters.orderId); }
  if (filters.customerId) { where.push('customer_id=?'); params.push(filters.customerId); }
  if (filters.cardId) { where.push('purchase_card_id=?'); params.push(filters.cardId); }
  if (filters.status) { where.push('status=?'); params.push(filters.status); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return db.all<any>(
    `SELECT p.*, w.code warehouse_code, w.name warehouse_name
     FROM order_parcels p LEFT JOIN warehouses w ON w.id=p.warehouse_id
     ${clause} ORDER BY p.created_at DESC LIMIT 300`, ...params);
}

export function parcelTimeline(db: QatafoDatabase, parcelId: string) {
  return db.all<any>('SELECT * FROM parcel_events WHERE parcel_id=? ORDER BY created_at DESC, id DESC LIMIT 100', parcelId);
}

export function parcelTrackingHistory(db: QatafoDatabase, parcelId: string) {
  return db.all<any>('SELECT * FROM parcel_tracking_history WHERE parcel_id=? ORDER BY valid_from DESC', parcelId);
}

/**
 * إنشاء طرد لطلبية (وعملية شراء اختيارياً). حراس: الطلبية موجودة، الحريف من
 * الطلبية نفسها (لا خلط حرفاء)، ورقم التتبع فريد لكل ناقل بنيوياً.
 */
export function createParcel(
  db: QatafoDatabase,
  payload: { orderId: string; purchaseCardId?: string | null; warehouseId?: string | null; carrier: string; trackingNumber: string; trackingUrl?: string; expectedAt?: string | null; note?: string },
  actor: CommerceCycleActor,
): CommerceCycleResult<Record<string, unknown>> {
  const order = db.get<any>('SELECT id, order_number, customer_id FROM orders WHERE id=?', payload.orderId);
  if (!order) return fail(COMMERCE_CYCLE_ERRORS.ORDER_NOT_FOUND, 'الطلبية غير موجودة.');
  const carrier = str(payload.carrier, 100);
  const tracking = str(payload.trackingNumber, 100);
  if (!tracking) return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'رقم التتبع إلزامي — طرد بلا مفتاح تعريف لا يُنشأ.');
  const url = resolveTrackingUrl(carrier, tracking, str(payload.trackingUrl, 2000));
  if (url === null) return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'رابط التتبع اليدوي يجب أن يكون HTTPS عاماً.');
  if (payload.purchaseCardId) {
    const card = getCardRow(db, payload.purchaseCardId);
    if (!card) return fail(COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, 'بطاقة الشراء غير موجودة.');
    if (card.customer_id !== order.customer_id) return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'البطاقة والطلبية لحريفين مختلفين — لا خلط.');
  }
  if (payload.warehouseId) {
    const warehouse = db.get<{ id: string }>('SELECT id FROM warehouses WHERE id=?', payload.warehouseId);
    if (!warehouse) return fail(COMMERCE_CYCLE_ERRORS.WAREHOUSE_NOT_FOUND, 'المستودع غير موجود.');
  }
  const clash = db.get<{ id: string; parcel_code: string }>(
    'SELECT id, parcel_code FROM order_parcels WHERE carrier=? AND tracking_number=?', carrier, tracking);
  if (clash) return fail(COMMERCE_CYCLE_ERRORS.DUPLICATE_PARCEL, `رقم التتبع مسجَّل أصلاً في الطرد ${clash.parcel_code} — رقم واحد لا يسافر في طردَين.`);
  const parcelId = `parcel_${randomUUID()}`;
  const stamp = now();
  return withSavepoint(db, 'commerce_cycle_parcel', () => {
    const parcelCode = nextSequenceNumber(db, 'parcel_code');
    db.run(`INSERT INTO order_parcels (
      id, parcel_code, order_id, purchase_card_id, customer_id, warehouse_id,
      carrier, tracking_number, tracking_url, status, expected_at, note, created_at, updated_at
    ) VALUES (?,?,?,?,?,?, ?, ?, ?, 'ANNOUNCED', ?, ?, ?, ?)`,
    parcelId, parcelCode, payload.orderId, payload.purchaseCardId ?? null, order.customer_id,
    payload.warehouseId ?? null, carrier, tracking, url, str(payload.expectedAt, 40) || null,
    str(payload.note, 1000), stamp, stamp);
    db.run(`INSERT INTO parcel_events (id, parcel_id, event_type, from_status, to_status, note, source, actor, created_at)
      VALUES (?, ?, 'PARCEL_CREATED', NULL, 'ANNOUNCED', ?, 'ADMIN', ?, ?)`,
    `pev_${randomUUID()}`, parcelId, `طرد ${parcelCode} للطلبية ${order.order_number} — ${carrier} ${tracking}`, actor.id, stamp);
    db.run(`INSERT INTO parcel_tracking_history (id, parcel_id, carrier, tracking_number, tracking_url, valid_from, valid_to, changed_by)
      VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`,
    `pth_${randomUUID()}`, parcelId, carrier, tracking, url, stamp, actor.id);
    auditCommerceCycle(db, {
      actor, action: 'CREATE', resourceType: 'parcel', resourceId: parcelId,
      after: { parcelCode, orderId: payload.orderId, carrier, trackingNumber: tracking },
    });
    return { ok: true, value: getParcel(db, parcelId) };
  });
}

function getCardRow(db: QatafoDatabase, cardId: string) {
  return db.get<{ id: string; customer_id: string }>('SELECT id, customer_id FROM purchase_cards WHERE id=?', cardId) ?? null;
}

/** تغيير رقم التتبع أو الناقل — مع تاريخ مغلَق وحدث TRACKING_CHANGE. */
export function updateParcelTracking(
  db: QatafoDatabase,
  parcelId: string,
  actor: CommerceCycleActor,
  payload: { carrier?: string; trackingNumber?: string; trackingUrl?: string },
): CommerceCycleResult<Record<string, unknown>> {
  const parcel = getParcel(db, parcelId);
  if (!parcel) return fail(COMMERCE_CYCLE_ERRORS.PARCEL_NOT_FOUND, 'الطرد غير موجود.');
  const carrier = payload.carrier !== undefined ? str(payload.carrier, 100) : String(parcel.carrier);
  const tracking = payload.trackingNumber !== undefined ? str(payload.trackingNumber, 100) : String(parcel.tracking_number);
  if (!tracking) return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'الطرد يبقى برقم تتبع — لا فراغ في مفتاح التعريف.');
  const url = resolveTrackingUrl(carrier, tracking, payload.trackingUrl !== undefined ? str(payload.trackingUrl, 2000) : String(parcel.tracking_url));
  if (url === null) return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'رابط التتبع اليدوي يجب أن يكون HTTPS عاماً.');
  const before = { carrier: parcel.carrier, tracking_number: parcel.tracking_number, tracking_url: parcel.tracking_url };
  const after = { carrier, tracking_number: tracking, tracking_url: url };
  if (before.carrier !== after.carrier || before.tracking_number !== after.tracking_number) {
    const clash = db.get<{ id: string; parcel_code: string }>(
      'SELECT id, parcel_code FROM order_parcels WHERE carrier=? AND tracking_number=? AND id!=?', after.carrier, after.tracking_number, parcelId);
    if (clash) return fail(COMMERCE_CYCLE_ERRORS.DUPLICATE_PARCEL, `رقم التتبع مسجَّل أصلاً في الطرد ${clash.parcel_code} — رقم واحد لا يسافر في طردَين.`);
  }
  if (before.carrier === after.carrier && before.tracking_number === after.tracking_number && before.tracking_url === after.tracking_url) {
    return { ok: true, value: parcel };
  }
  const stamp = now();
  return withSavepoint(db, 'commerce_cycle_tracking', () => {
    db.run(`UPDATE parcel_tracking_history SET valid_to=? WHERE parcel_id=? AND valid_to IS NULL`, stamp, parcelId);
    db.run(`INSERT INTO parcel_tracking_history (id, parcel_id, carrier, tracking_number, tracking_url, valid_from, valid_to, changed_by)
      VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`,
    `pth_${randomUUID()}`, parcelId, carrier, tracking, url, stamp, actor.id);
    db.run('UPDATE order_parcels SET carrier=?, tracking_number=?, tracking_url=?, updated_at=? WHERE id=?', carrier, tracking, url, stamp, parcelId);
    db.run(`INSERT INTO parcel_events (id, parcel_id, event_type, from_status, to_status, note, source, actor, created_at)
      VALUES (?, ?, 'TRACKING_CHANGE', ?, ?, ?, 'ADMIN', ?, ?)`,
    `pev_${randomUUID()}`, parcelId, parcel.status, parcel.status,
    `تغيّر التتبع: ${before.carrier} ${before.tracking_number} → ${carrier} ${tracking}`, actor.id, stamp);
    auditCommerceCycle(db, { actor, action: 'UPDATE', resourceType: 'parcel', resourceId: parcelId, before, after, note: { transition: 'TRACKING_CHANGE' } });
    return { ok: true, value: getParcel(db, parcelId) };
  });
}

/** انتقال حالة طرد محروس — نفس فلسفة البطاقة. */
export function transitionParcel(
  db: QatafoDatabase,
  parcelId: string,
  toStatus: string,
  actor: CommerceCycleActor,
  options: { note?: string; source?: 'ADMIN' | 'WHS' | 'SYSTEM'; eventType?: string } = {},
): CommerceCycleResult<Record<string, unknown>> {
  const parcel = getParcel(db, parcelId);
  if (!parcel) return fail(COMMERCE_CYCLE_ERRORS.PARCEL_NOT_FOUND, 'الطرد غير موجود.');
  const from = String(parcel.status) as ParcelStatus;
  const allowed = PARCEL_TRANSITIONS[from] ?? [];
  if (!allowed.includes(toStatus as ParcelStatus)) {
    return fail(COMMERCE_CYCLE_ERRORS.INVALID_TRANSITION, `الانتقال ${from} → ${toStatus} غير مسموح لدورة الطرد.`);
  }
  const stamp = now();
  return withSavepoint(db, 'commerce_cycle_parcel_transition', () => {
    if (toStatus === 'ARRIVED_WHS') {
      db.run('UPDATE order_parcels SET status=?, updated_at=?, arrived_at=? WHERE id=?', toStatus, stamp, stamp, parcelId);
    } else if (toStatus === 'RECEIVED') {
      db.run('UPDATE order_parcels SET status=?, updated_at=?, received_at=? WHERE id=?', toStatus, stamp, stamp, parcelId);
    } else if (toStatus === 'SHIPPED_TO_TUNIS') {
      db.run('UPDATE order_parcels SET status=?, updated_at=?, shipped_at=? WHERE id=?', toStatus, stamp, stamp, parcelId);
    } else {
      db.run('UPDATE order_parcels SET status=?, updated_at=? WHERE id=?', toStatus, stamp, parcelId);
    }
    db.run(`INSERT INTO parcel_events (id, parcel_id, event_type, from_status, to_status, note, source, actor, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    `pev_${randomUUID()}`, parcelId, options.eventType ?? 'STATUS_CHANGE', from, toStatus,
    str(options.note, 1000), options.source ?? 'ADMIN', actor.id, stamp);
    auditCommerceCycle(db, {
      actor, action: 'STATUS_CHANGE', resourceType: 'parcel', resourceId: parcelId,
      before: { status: from }, after: { status: toStatus },
      note: { transition: options.source === 'WHS' ? 'INBOUND_EVENT' : 'PARCEL_STATUS', ...(options.note ? { note: options.note } : {}) },
    });
    return { ok: true, value: getParcel(db, parcelId) };
  });
}
