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
export function buildCardPayload(db: QatafoDatabase, cardId: string, destinationWarehouseCode?: string) {
  const card = db.get<any>(`
    SELECT c.id, c.card_number, c.status, c.supplier_name, c.supplier_country,
           c.merchant_order_ref, c.merchant_transaction_ref, c.currency, c.exchange_rate,
           c.actual_cost_tnd, o.order_number, o.source order_source,
           cu.id customer_id, cu.name customer_name
    FROM purchase_cards c
    LEFT JOIN orders o ON o.id=c.order_id
    LEFT JOIN customers cu ON cu.id=c.customer_id
    WHERE c.id=?`, cardId);
  if (!card) return null;
  const lines = db.all<any>(`
    SELECT pcl.id, pcl.title, pcl.source_url, pcl.image_url, pcl.sku_id, pcl.variant_label, pcl.color, pcl.size,
           pcl.quantity_ordered, pcl.quantity_purchased, pcl.unit_price_original, pcl.currency, pcl.line_status,
           oi.source_platform
    FROM purchase_card_lines pcl LEFT JOIN order_items oi ON oi.id=pcl.order_item_id
    WHERE pcl.card_id=? ORDER BY pcl.created_at, pcl.id`, cardId);
  const parcels = db.all<any>(`
    SELECT p.parcel_code, p.carrier, p.tracking_number, p.tracking_url, p.status, p.shipped_at,
           w.code warehouse_code
    FROM order_parcels p LEFT JOIN warehouses w ON w.id=p.warehouse_id
    WHERE p.purchase_card_id=? ORDER BY p.created_at`, cardId);
  const laneForSource = (source: unknown): string => {
    const value = String(source || '').trim().toUpperCase().replace(/[ -]+/g, '_');
    if (value === 'Z_SOURCING' || value === '1688') return 'Z_SOURCING';
    if (value === 'AYWEBS' || value === 'Z_AYWEBS') return 'Z_AYWEBS';
    if (value === 'LENS' || value === 'Z_LENS') return 'Z_LENS';
    if (value === 'MANUAL' || value === 'MANUAL_SUPPLIER_LINK') return 'MANUAL_SUPPLIER_LINK';
    return 'UNRESOLVED';
  };
  const sourceLanes = [...new Set(lines.map((line) => laneForSource(line.source_platform)))];
  const sourceLane = sourceLanes.length === 1 ? sourceLanes[0] : 'UNRESOLVED';
  const inferredWarehouse = destinationWarehouseCode || parcels.find((p) => p.warehouse_code)?.warehouse_code || 'WHS-FR';
  return {
    purchaseCardId: String(card.id),
    masterOrderReference: String(card.order_number || card.card_number),
    customerReference: String(card.customer_id),
    destinationWarehouseCode: inferredWarehouse,
    sourceLane,
    supplierName: card.supplier_name || null,
    supplierUrl: null,
    lines: lines.map((line) => ({
      lineReference: String(line.id),
      productName: String(line.title || line.sku_id || line.id),
      sku: line.sku_id || null,
      productReference: line.source_url || null,
      variant: line.variant_label || null,
      color: line.color || null,
      size: line.size || null,
      orderedQuantity: Number(line.quantity_ordered),
    })),
    parcels: parcels.map((parcel) => ({
      parcelCode: String(parcel.parcel_code),
      carrier: parcel.carrier || null,
      trackingNumber: parcel.tracking_number || null,
      trackingUrl: parcel.tracking_url || null,
      status: parcel.status || null,
      warehouseCode: parcel.warehouse_code || null,
      shippedAt: parcel.shipped_at || null,
    })),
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
  const payload = buildCardPayload(db, cardId, String(warehouse.code));
  if (!payload) return { ok: false, code: COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, message: 'البطاقة غير موجودة.' };
  const key = warehouseKey(db, String(warehouse.id));
  const stamp = now();
  const dispatch = getDispatch(db, cardId);
  const dispatchId = dispatch?.id ?? `disp_${randomUUID()}`;
  const attempts = Number(dispatch?.attempts ?? 0) + 1;
  const summary = `${payload.masterOrderReference}: ${payload.lines.length} سطر · ${payload.sourceLane}`;
  if (!warehouse.api_url || !key) {
    const message = `المستودع ${warehouse.code} غير مهيأ (api_url أو المفتاح ناقص).`;
    db.run(`INSERT INTO whs_outbound_dispatches (id, card_id, warehouse_id, status, idempotency_key, attempts, error_code, error_message, payload_summary, created_at, updated_at)
      VALUES (?, ?, ?, 'SEND_FAILED', ?, ?, 'WAREHOUSE_UNCONFIGURED', ?, ?, ?, ?)
      ON CONFLICT(card_id) DO UPDATE SET status='SEND_FAILED', warehouse_id=?, attempts=?, error_code='WAREHOUSE_UNCONFIGURED', error_message=?, payload_summary=?, updated_at=?`,
    dispatchId, cardId, warehouse.id, `card_${cardId}`, attempts, message, summary, stamp, stamp,
    warehouse.id, attempts, message, summary, stamp);
    auditCommerceCycle(db, { actor, action: 'UPDATE', resourceType: 'purchase_card', resourceId: cardId, note: { transition: 'SEND_WHS', outcome: `${warehouse.code}: CONFIG_MISSING` } });
    return { ok: false, code: COMMERCE_CYCLE_ERRORS.WAREHOUSE_UNCONFIGURED, message, attempts };
  }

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
    const responsePayload = await response.json().catch(() => null) as Record<string, unknown> | null;
    const businessAck = responsePayload?.businessAck === 'ACCEPTED'
      && responsePayload?.purchaseCardId === payload.purchaseCardId
      && (responsePayload?.outcome === 'CREATED' || responsePayload?.outcome === 'REPLAY');
    const ok = response.ok && businessAck;
    const failureCode = response.ok && !businessAck ? 'INVALID_BUSINESS_ACK' : 'WAREHOUSE_REJECTED';
    const failureMessage = response.ok && !businessAck
      ? 'المستودع أعاد HTTP ناجحاً دون Business ACK مطابق لبطاقة الشراء.'
      : 'رفض المستودع الحِمل أو كان الرد خطأ.';
    db.run(`UPDATE whs_outbound_dispatches SET status=?, warehouse_ref=?, http_status=?, error_code=?, error_message=?, attempts=?, sent_at=?, payload_summary=?, updated_at=? WHERE card_id=?`,
    ok ? 'SENT' : 'SEND_FAILED', ok ? String(responsePayload!.warehouseProjectionId || payload.purchaseCardId) : '', response.status,
    ok ? null : failureCode, ok ? null : failureMessage, attempts, ok ? stamp : dispatch?.sent_at ?? null, summary, stamp, cardId);
    auditCommerceCycle(db, { actor, action: 'UPDATE', resourceType: 'purchase_card', resourceId: cardId, note: { transition: 'SEND_WHS', outcome: `${warehouse.code}: HTTP ${response.status}, ACK=${businessAck ? 'ACCEPTED' : 'MISSING'}` } });
    return ok ? { ok: true, httpStatus: response.status, attempts } : { ok: false, httpStatus: response.status, code: failureCode, message: failureMessage, attempts };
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
