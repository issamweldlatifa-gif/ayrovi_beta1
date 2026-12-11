/**
 * ZAYROVI Commerce Cycle — الإرسال الصادر إلى المستودع (WP05).
 *
 * نمط crm_shipment_dispatches المجرَّب يعاد بالكامل هنا (خدمة arrivals القائمة
 * لا تُمسّ ولا تُعاد كتابتها): idempotency-key ثابت (`card_<id>`)، حالات
 * READY_TO_SEND→SENDING→SENT/SEND_FAILED، attempts/http_status/error_code،
 * ورفض خارجي = 502 للإدارة لا 401 جلسة.
 *
 * المستودع المستهدف (WP09) يأتي من جدول `warehouses` — إرسال الحالة الكاملة
 * للبطاقة وطرودها في نداء واحد idempotent: أي Tracking جديد أو معدَّل يصل مع
 * كل مزامنة، فلا حالة متحجرة بين CRM وWHS.
 */
import { randomUUID } from 'node:crypto';
import type { QatafoDatabase } from '../db/database';
import { warehouseKey } from './inbound';
import { auditCommerceCycle, type CommerceCycleActor } from './audit';
import { COMMERCE_CYCLE_ERRORS } from './types';

const now = () => new Date().toISOString();
const CARDS_PATH = '/api/v1/integrations/purchase-cards';

export interface DispatchOutcome {
  ok: boolean;
  httpStatus?: number;
  code?: string;
  message?: string;
  attempts?: number;
}

export function getDispatch(db: QatafoDatabase, cardId: string) {
  return db.get<any>('SELECT * FROM whs_outbound_dispatches WHERE card_id=?', cardId) ?? null;
}

/** بناء حِمل البطاقة الكامل: هويات الدورة كاملة (WP02) بلا أي بيانات شخصية زائدة. */
export function buildCardPayload(db: QatafoDatabase, cardId: string) {
  const card = db.get<any>(`
    SELECT c.id, c.card_number, c.status, c.supplier_name, c.supplier_country,
           c.merchant_order_ref, c.merchant_transaction_ref, c.currency, c.exchange_rate,
           c.actual_cost_tnd, o.order_number,
           cu.id customer_id, cu.name customer_name
    FROM purchase_cards c
    LEFT JOIN orders o ON o.id=c.order_id
    LEFT JOIN customers cu ON cu.id=c.customer_id
    WHERE c.id=?`, cardId);
  if (!card) return null;
  const lines = db.all<any>(`
    SELECT id, title, source_url, image_url, sku_id, variant_label, color, size,
           quantity_ordered, quantity_purchased, unit_price_original, currency, line_status
    FROM purchase_card_lines WHERE card_id=? ORDER BY created_at, id`, cardId);
  const parcels = db.all<any>(`
    SELECT p.parcel_code, p.carrier, p.tracking_number, p.tracking_url, p.status, p.shipped_at,
           w.code warehouse_code
    FROM order_parcels p LEFT JOIN warehouses w ON w.id=p.warehouse_id
    WHERE p.purchase_card_id=? ORDER BY p.created_at`, cardId);
  return {
    event: 'purchase_card.updated' as const,
    purchase_card: {
      id: `card_${card.id}`,
      card_number: card.card_number,
      status: card.status,
      customer: { id: card.customer_id, name: card.customer_name || null },
      order: { id: card.order_id || null, reference: card.order_number || null },
      supplier: { name: card.supplier_name || null, country: card.supplier_country || null },
      merchant: { order_ref: card.merchant_order_ref || null, transaction_ref: card.merchant_transaction_ref || null },
      pricing: { currency: card.currency || null, exchange_rate: card.exchange_rate ?? null, actual_cost_tnd: card.actual_cost_tnd ?? null },
      lines: lines.map((l) => ({
        id: l.id,
        title: l.title,
        source_url: l.source_url || null,
        image_url: l.image_url || null,
        sku_id: l.sku_id || null,
        variant: { label: l.variant_label || null, color: l.color || null, size: l.size || null },
        quantity_ordered: Number(l.quantity_ordered),
        quantity_purchased: Number(l.quantity_purchased),
        unit_price_original: l.unit_price_original ?? null,
        currency: l.currency || null,
        line_status: l.line_status,
      })),
      parcels: parcels.map((p) => ({
        parcel_code: p.parcel_code,
        carrier: p.carrier || null,
        tracking_number: p.tracking_number || null,
        tracking_url: p.tracking_url || null,
        status: p.status,
        shipped_at: p.shipped_at ?? null,
        warehouse_code: p.warehouse_code || null,
      })),
    },
  };
}

/** إرسال/إعادة إرسال البطاقة إلى مستودعها — الحالة الكاملة كل مرة. */
export async function sendCardToWarehouse(
  db: QatafoDatabase,
  cardId: string,
  actor: CommerceCycleActor,
  request: typeof fetch = fetch,
): Promise<DispatchOutcome> {
  const card = db.get<any>('SELECT * FROM purchase_cards WHERE id=?', cardId);
  if (!card) return { ok: false, code: COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, message: 'البطاقة غير موجودة.' };
  const parcels = db.all<{ warehouse_id: string | null }>('SELECT warehouse_id FROM order_parcels WHERE purchase_card_id=? AND warehouse_id IS NOT NULL', cardId);
  const warehouse = db.get<any>(
    `SELECT * FROM warehouses WHERE id=? ORDER BY (id=?) DESC`,
    parcels[0]?.warehouse_id || null, parcels[0]?.warehouse_id || null);
  if (!warehouse) {
    const fallback = db.get<any>(`SELECT * FROM warehouses WHERE code='WHS-FR'`);
    if (!fallback) return { ok: false, code: COMMERCE_CYCLE_ERRORS.WAREHOUSE_NOT_FOUND, message: 'لا مستودع مستهدف — حدد المستودع للطرد أو فعّل WHS France.' };
    return sendTo(db, fallback, cardId, actor, request);
  }
  return sendTo(db, warehouse, cardId, actor, request);
}

async function sendTo(
  db: QatafoDatabase,
  warehouse: any,
  cardId: string,
  actor: CommerceCycleActor,
  request: typeof fetch,
): Promise<DispatchOutcome> {
  const payload = buildCardPayload(db, cardId);
  if (!payload) return { ok: false, code: COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, message: 'البطاقة غير موجودة.' };
  const key = warehouseKey(db, String(warehouse.id));
  if (!warehouse.api_url || !key) {
    return { ok: false, code: COMMERCE_CYCLE_ERRORS.WAREHOUSE_UNCONFIGURED, message: `المستودع ${warehouse.code} غير مهيأ (api_url أو المفتاح ناقص).` };
  }
  const stamp = now();
  const dispatch = getDispatch(db, cardId);
  const dispatchId = dispatch?.id ?? `disp_${randomUUID()}`;
  const attempts = Number(dispatch?.attempts ?? 0) + 1;
  const summary = `${payload.purchase_card.card_number}: ${payload.purchase_card.lines.length} سطر، ${payload.purchase_card.parcels.length} طرد`;

  db.run(`INSERT INTO whs_outbound_dispatches (id, card_id, warehouse_id, status, idempotency_key, attempts, payload_summary, created_at, updated_at)
    VALUES (?, ?, ?, 'SENDING', ?, ?, ?, ?, ?)
    ON CONFLICT(card_id) DO UPDATE SET status='SENDING', warehouse_id=?, attempts=?, updated_at=?`,
  dispatchId, cardId, warehouse.id, `card_${cardId}`, attempts, summary, stamp, stamp, warehouse.id, attempts, stamp);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    let response: Response;
    try {
      response = await request(`${String(warehouse.api_url).replace(/\/+$/, '')}${CARDS_PATH}`, {
        method: 'POST',
        signal: controller.signal,
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'Idempotency-Key': `card_${cardId}`,
        },
        body: JSON.stringify(payload),
      });
    } finally {
      clearTimeout(timeout);
    }
    void response.body?.cancel().catch(() => undefined);
    const ok = response.ok;
    db.run(`UPDATE whs_outbound_dispatches SET status=?, warehouse_ref=?, http_status=?, error_code=?, error_message=?, attempts=?, sent_at=?, payload_summary=?, updated_at=? WHERE card_id=?`,
    ok ? 'SENT' : 'SEND_FAILED', ok ? `card_${cardId}` : '', response.status,
    ok ? null : 'WAREHOUSE_REJECTED', ok ? null : 'رفض المستودع الحِمل أو كان الرد خطأ.', attempts, ok ? stamp : dispatch?.sent_at ?? null, summary, stamp, cardId);
    auditCommerceCycle(db, { actor, action: 'UPDATE', resourceType: 'purchase_card', resourceId: cardId, note: { transition: 'SEND_WHS', outcome: `${warehouse.code}: HTTP ${response.status}` } });
    return ok ? { ok: true, httpStatus: response.status, attempts } : { ok: false, httpStatus: response.status, code: 'WAREHOUSE_REJECTED', attempts };
  } catch (error: any) {
    const message = String(error?.name === 'AbortError' ? 'انقطاع اتصال (مهلة 10s) — أعد الإرسال.' : error?.message || 'فشل الشبكة');
    db.run(`UPDATE whs_outbound_dispatches SET status='SEND_FAILED', error_code='NETWORK', error_message=?, attempts=?, updated_at=? WHERE card_id=?`,
    message, attempts, stamp, cardId);
    auditCommerceCycle(db, { actor, action: 'UPDATE', resourceType: 'purchase_card', resourceId: cardId, note: { transition: 'SEND_WHS', outcome: `FAIL ${message.slice(0, 120)}` } });
    return { ok: false, code: 'NETWORK', message, attempts };
  }
}

/** حالة الإرسال لعرضها في الإدارة. */
export function dispatchStatus(db: QatafoDatabase, cardId: string) {
  const dispatch = getDispatch(db, cardId);
  if (!dispatch) return null;
  const warehouse = db.get<any>('SELECT code, name, api_url, key_ref FROM warehouses WHERE id=?', dispatch.warehouse_id);
  return { ...dispatch, warehouse: warehouse ?? null, configured: Boolean(warehouse?.api_url && warehouse?.key_ref) };
}
