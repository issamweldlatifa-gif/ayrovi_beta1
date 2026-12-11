/**
 * ZAYROVI Commerce Cycle — المسارات.
 *
 * إدارة: `/api/admin/commerce-cycle/*` (يُركَّب في admin router بنمط purchasing)
 * — حراسة `requireAdmin` + `erp_role_permissions` (رفض 403 مسجَّل بالمحرك).
 *
 * بوابة WHS الواردة: `/api/v1/integrations/whs/events` (تُركَّب في server.ts
 * أمام محلل JSON العام حتى يصل التوقيع على الجسم الخام) — التوقيع + Idempotency
 * + Audit + سجل مزامنة. هذا هو مسار الدخل الوحيد لكل النظام.
 */
import { Router, type Request, type Response } from 'express';
import type { QatafoDatabase } from '../db/database';
import { requireAdmin, type AdminIdentity } from '../admin/auth';
import { auditContextFromAdminRequest } from '../admin/audit';
import { requireCommerceCycle } from './permissions';
import { auditCommerceCycle, commerceCycleActorFromRequest, commerceCycleContext } from './audit';
import { bootstrapCommerceCycle } from './bootstrap';
import {
  createCardFromOrder, getCard, getCardEvents, getCardLines, listCards,
  setCosts, setMerchantData, syncCardFromParcels, transitionCard, updateCardLine,
} from './cards';
import {
  createParcel, getParcel, listParcels, parcelTimeline, parcelTrackingHistory,
  transitionParcel, updateParcelTracking,
} from './parcels';
import { dispatchStatus, sendCardToWarehouse } from './whsDispatch';
import { listInboundEvents, receiveWhsEvent } from './inbound';
import { COMMERCE_CYCLE_ERRORS, SERVICE_REQUEST_KINDS, SERVICE_REQUEST_STATUSES } from './types';

type CycleRequest = Request & { admin?: AdminIdentity };

function errorStatus(code?: string): number {
  switch (code) {
    case COMMERCE_CYCLE_ERRORS.ORDER_NOT_FOUND:
    case COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND:
    case COMMERCE_CYCLE_ERRORS.PARCEL_NOT_FOUND:
    case COMMERCE_CYCLE_ERRORS.WAREHOUSE_NOT_FOUND:
    case COMMERCE_CYCLE_ERRORS.NOT_FOUND:
      return 404;
    case COMMERCE_CYCLE_ERRORS.DUPLICATE_CARD:
    case COMMERCE_CYCLE_ERRORS.DUPLICATE_PARCEL:
    case COMMERCE_CYCLE_ERRORS.DUPLICATE_EVENT:
    case COMMERCE_CYCLE_ERRORS.INVALID_TRANSITION:
      return 409;
    case COMMERCE_CYCLE_ERRORS.WAREHOUSE_UNCONFIGURED:
      return 409;
    case COMMERCE_CYCLE_ERRORS.VALIDATION:
      return 400;
    default:
      return 400;
  }
}

function answer(res: Response, result: { ok: boolean; code?: string; message?: string; value?: unknown }, createdStatus = 200) {
  if (result.ok) return res.json({ success: true, data: result.value ?? null });
  return res.status(errorStatus(result.code)).json({ success: false, code: result.code, error: result.message });
}

export function createCommerceCycleRouter(db: QatafoDatabase): Router {
  bootstrapCommerceCycle(db);
  const router = Router();
  const guard = (action: string, resource: string) => requireCommerceCycle(db, action, resource);

  /* ── بطاقات الشراء (WP03) ─────────────────────────────────────────────── */
  router.get('/purchase-cards', ...guard('read', 'purchase_card'), (req: CycleRequest, res: Response) => {
    res.json({ success: true, data: listCards(db, {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      orderId: typeof req.query.order === 'string' ? req.query.order : undefined,
    }) });
  });

  router.get('/purchase-cards/:id', ...guard('read', 'purchase_card'), (req: CycleRequest, res: Response) => {
    const card = getCard(db, req.params.id);
    if (!card) return res.status(404).json({ success: false, code: COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, error: 'البطاقة غير موجودة.' });
    res.json({
      success: true,
      data: {
        ...card,
        lines: getCardLines(db, card.id),
        events: getCardEvents(db, card.id),
        parcels: listParcels(db, { cardId: card.id }),
        dispatch: dispatchStatus(db, card.id),
      },
    });
  });

  router.post('/purchase-cards/from-order', ...guard('create', 'purchase_card'), (req: CycleRequest, res: Response) => {
    const result = createCardFromOrder(db, String(req.body?.orderId || ''), commerceCycleActorFromRequest(req), {
      zsourcingOrderId: typeof req.body?.zsourcingOrderId === 'string' ? req.body.zsourcingOrderId : null,
      supplierName: typeof req.body?.supplierName === 'string' ? req.body.supplierName : undefined,
      supplierCountry: typeof req.body?.supplierCountry === 'string' ? req.body.supplierCountry : undefined,
    });
    answer(res, result, 201);
  });

  router.patch('/purchase-cards/:id/status', ...guard('update', 'purchase_card'), (req: CycleRequest, res: Response) => {
    const result = transitionCard(db, req.params.id, String(req.body?.status || ''), commerceCycleActorFromRequest(req), {
      note: typeof req.body?.note === 'string' ? req.body.note : undefined,
    });
    answer(res, result);
  });

  router.patch('/purchase-cards/:id/merchant', ...guard('update', 'purchase_card'), (req: CycleRequest, res: Response) => {
    const result = setMerchantData(db, req.params.id, commerceCycleActorFromRequest(req), {
      supplierName: req.body?.supplierName,
      supplierCountry: req.body?.supplierCountry,
      merchantOrderRef: req.body?.merchantOrderRef,
      merchantTransactionRef: req.body?.merchantTransactionRef,
      note: req.body?.note,
    });
    answer(res, result);
  });

  router.patch('/purchase-cards/:id/costs', ...guard('update', 'purchase_card'), (req: CycleRequest, res: Response) => {
    const result = setCosts(db, req.params.id, commerceCycleActorFromRequest(req), {
      actualCostTnd: req.body?.actualCostTnd,
      exchangeRate: req.body?.exchangeRate,
      note: req.body?.note,
    });
    answer(res, result);
  });

  router.patch('/purchase-cards/:id/lines/:lineId', ...guard('write', 'purchase_card_line'), (req: CycleRequest, res: Response) => {
    const result = updateCardLine(db, req.params.id, req.params.lineId, commerceCycleActorFromRequest(req), {
      quantityPurchased: req.body?.quantityPurchased,
      lineStatus: req.body?.lineStatus,
      note: req.body?.note,
    });
    answer(res, result);
  });

  /* ── الطرود والتتبع (WP04) ────────────────────────────────────────────── */
  router.get('/parcels', ...guard('read', 'parcel'), (req: CycleRequest, res: Response) => {
    res.json({ success: true, data: listParcels(db, {
      orderId: typeof req.query.order === 'string' ? req.query.order : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    }) });
  });

  router.get('/parcels/:id', ...guard('read', 'parcel'), (req: CycleRequest, res: Response) => {
    const parcel = getParcel(db, req.params.id);
    if (!parcel) return res.status(404).json({ success: false, code: COMMERCE_CYCLE_ERRORS.PARCEL_NOT_FOUND, error: 'الطرد غير موجود.' });
    res.json({ success: true, data: { ...parcel, timeline: parcelTimeline(db, parcel.id), trackingHistory: parcelTrackingHistory(db, parcel.id) } });
  });

  router.post('/parcels', ...guard('create', 'parcel'), (req: CycleRequest, res: Response) => {
    const result = createParcel(db, {
      orderId: String(req.body?.orderId || ''),
      purchaseCardId: typeof req.body?.purchaseCardId === 'string' ? req.body.purchaseCardId : null,
      warehouseId: typeof req.body?.warehouseId === 'string' ? req.body.warehouseId : null,
      carrier: String(req.body?.carrier || ''),
      trackingNumber: String(req.body?.trackingNumber || ''),
      trackingUrl: typeof req.body?.trackingUrl === 'string' ? req.body.trackingUrl : undefined,
      expectedAt: typeof req.body?.expectedAt === 'string' ? req.body.expectedAt : null,
      note: typeof req.body?.note === 'string' ? req.body.note : undefined,
    }, commerceCycleActorFromRequest(req));
    answer(res, result, 201);
  });

  router.patch('/parcels/:id/tracking', ...guard('write', 'parcel'), (req: CycleRequest, res: Response) => {
    const result = updateParcelTracking(db, req.params.id, commerceCycleActorFromRequest(req), {
      carrier: req.body?.carrier,
      trackingNumber: req.body?.trackingNumber,
      trackingUrl: req.body?.trackingUrl,
    });
    answer(res, result);
  });

  router.patch('/parcels/:id/status', ...guard('write', 'parcel'), (req: CycleRequest, res: Response) => {
    const result = transitionParcel(db, req.params.id, String(req.body?.status || ''), commerceCycleActorFromRequest(req), {
      note: typeof req.body?.note === 'string' ? req.body.note : undefined,
    });
    answer(res, result);
  });

  /* ── الإرسال إلى WHS (WP05) ───────────────────────────────────────────── */
  router.post('/purchase-cards/:id/dispatch', ...guard('write', 'purchase_card'), async (req: CycleRequest, res: Response) => {
    const outcome = await sendCardToWarehouse(db, req.params.id, commerceCycleActorFromRequest(req));
    res.status(outcome.ok ? 200 : outcome.code === COMMERCE_CYCLE_ERRORS.WAREHOUSE_UNCONFIGURED ? 409 : outcome.code === 'NETWORK' ? 502 : errorStatus(outcome.code))
      .json(outcome.ok ? { success: true, data: dispatchStatus(db, req.params.id) } : { success: false, code: outcome.code, error: outcome.message });
  });

  router.get('/purchase-cards/:id/dispatch', ...guard('read', 'purchase_card'), (req: CycleRequest, res: Response) => {
    res.json({ success: true, data: dispatchStatus(db, req.params.id) });
  });

  /* ── سجل مزامنة الدخل (WP06) ─────────────────────────────────────────── */
  router.get('/inbound-events', ...guard('read', 'inbound_event'), (_req: CycleRequest, res: Response) => {
    res.json({ success: true, data: listInboundEvents(db) });
  });

  /* ── المستودعات (WP09) ───────────────────────────────────────────────── */
  router.get('/warehouses', ...guard('read', 'warehouse'), (_req: CycleRequest, res: Response) => {
    const rows = db.all<any>(`SELECT id, code, name, country, api_url, key_ref, status,
      (api_url != '' AND key_ref != '') AS configured, created_at, updated_at
      FROM warehouses ORDER BY code`);
    res.json({ success: true, data: rows });
  });

  router.patch('/warehouses/:id', ...guard('update', 'warehouse'), (req: CycleRequest, res: Response) => {
    const warehouse = db.get<any>('SELECT * FROM warehouses WHERE id=?', req.params.id);
    if (!warehouse) return res.status(404).json({ success: false, code: COMMERCE_CYCLE_ERRORS.WAREHOUSE_NOT_FOUND, error: 'المستودع غير موجود.' });
    const apiUrl = typeof req.body?.apiUrl === 'string' ? req.body.apiUrl.trim() : String(warehouse.api_url);
    if (apiUrl && !/^https:\/\/[\w.-]+/.test(apiUrl)) {
      return res.status(400).json({ success: false, code: COMMERCE_CYCLE_ERRORS.VALIDATION, error: 'api_url يجب أن يكون HTTPS.' });
    }
    const keyRef = typeof req.body?.keyRef === 'string' ? req.body.keyRef.trim() : String(warehouse.key_ref);
    if (keyRef && !/^[A-Z][A-Z0-9_]{2,80}$/.test(keyRef)) {
      return res.status(400).json({ success: false, code: COMMERCE_CYCLE_ERRORS.VALIDATION, error: 'key_ref اسم متغير بيئة بالشكل الكبير-السفيري.' });
    }
    const status = typeof req.body?.status === 'string' && ['ACTIVE', 'INACTIVE'].includes(req.body.status) ? req.body.status : warehouse.status;
    const stamp = new Date().toISOString();
    db.run('UPDATE warehouses SET api_url=?, key_ref=?, status=?, updated_at=? WHERE id=?', apiUrl, keyRef, status, stamp, req.params.id);
    if (apiUrl && keyRef && status === 'ACTIVE') {
      db.run(`UPDATE whs_outbound_dispatches SET next_attempt_at=?, dead_letter_at=NULL, updated_at=?
        WHERE warehouse_id=? AND status='SEND_FAILED' AND error_code='WAREHOUSE_UNCONFIGURED'`, stamp, stamp, req.params.id);
    }
    auditCommerceCycle(db, {
      actor: commerceCycleActorFromRequest(req), action: 'UPDATE', resourceType: 'warehouse', resourceId: req.params.id,
      before: { api_url: warehouse.api_url, key_ref: warehouse.key_ref, status: warehouse.status },
      after: { api_url: apiUrl, key_ref: keyRef, status },
      context: auditContextFromAdminRequest(req as Request),
    });
    res.json({ success: true, data: db.get<any>('SELECT id, code, name, country, api_url, key_ref, status, updated_at FROM warehouses WHERE id=?', req.params.id) });
  });

  /* ── طلبات خدمة الحرفاء (WP08) — بلا أسعار: لا قرار تجاري في الكود ────── */
  router.get('/service-requests', ...guard('read', 'service_request'), (req: CycleRequest, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const rows = status
      ? db.all<any>('SELECT * FROM customer_service_requests WHERE status=? ORDER BY created_at DESC LIMIT 200', status)
      : db.all<any>('SELECT * FROM customer_service_requests ORDER BY created_at DESC LIMIT 200');
    res.json({ success: true, data: rows });
  });

  router.patch('/service-requests/:id', ...guard('update', 'service_request'), (req: CycleRequest, res: Response) => {
    const request = db.get<any>('SELECT * FROM customer_service_requests WHERE id=?', req.params.id);
    if (!request) return res.status(404).json({ success: false, code: COMMERCE_CYCLE_ERRORS.NOT_FOUND, error: 'طلب الخدمة غير موجود.' });
    const status = String(req.body?.status || '');
    if (!(SERVICE_REQUEST_STATUSES as readonly string[]).includes(status)) {
      return res.status(400).json({ success: false, code: COMMERCE_CYCLE_ERRORS.VALIDATION, error: 'حالة غير معروفة لطلب الخدمة.' });
    }
    const stamp = new Date().toISOString();
    db.run('UPDATE customer_service_requests SET status=?, decision_note=?, decided_by=?, updated_at=? WHERE id=?',
    status, String(req.body?.decisionNote || '').slice(0, 1000), req.admin?.id ?? null, stamp, req.params.id);
    auditCommerceCycle(db, {
      actor: commerceCycleActorFromRequest(req), action: 'STATUS_CHANGE', resourceType: 'service_request', resourceId: req.params.id,
      before: { status: request.status }, after: { status },
      note: { decision: String(req.body?.decisionNote || '') },
      context: auditContextFromAdminRequest(req as Request),
    });
    res.json({ success: true, data: db.get<any>('SELECT * FROM customer_service_requests WHERE id=?', req.params.id) });
  });

  return router;
}

/**
 * بوابة WHS الواردة — router مستقل يُركَّب مباشرة في server.ts مع محلل raw
 * مسبق (التوقيع على البايتات الخام). بلا جلسة إدارة: الأمان توقيع HMAC فقط.
 */
export function createWhsInboundRouter(db: QatafoDatabase): Router {
  const router = Router();
  router.post('/events', (req: Request, res: Response) => {
    // الجسم الخام من `verify` في المحلل العام (req.rawBody) — التوقيع على
    // البايتات كما وصلت، لا إعادة تسلسل تنكسر بها المقارنة.
    const rawBody = Buffer.isBuffer((req as any).rawBody)
      ? (req as any).rawBody as Buffer
      : Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
    const headers = {
      signature: String(req.headers['x-whs-signature'] || ''),
      warehouseCode: String(req.headers['x-whs-warehouse'] || '').trim(),
    };
    const outcome = receiveWhsEvent(db, rawBody, headers, {
      ip: String(req.ip || ''),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
    });
    res.set('Cache-Control', 'private, no-store');
    return res.status(outcome.httpStatus).json({
      success: outcome.ok,
      code: outcome.code,
      eventId: outcome.eventId ?? null,
      duplicated: Boolean(outcome.duplicated),
      error: outcome.ok ? undefined : outcome.message,
    });
  });
  return router;
}
