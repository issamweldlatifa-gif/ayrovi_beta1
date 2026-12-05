/**
 * Z Sourcing — مسارات REST (المرحلة 3 من الأمر التنفيذي للمالك 28/11).
 *
 * الحدود المعمارية المطبّقة:
 *  • هذه المسارات **جديدة ومستقلة** — لا تلمس /api/sbase ولا AYWEBS ولا Z Lens.
 *  • Nexscope مزوّد خارجي عبر adapter (`nexscope.ts`) — الواجهة تستهلك
 *    `ZSourcingProvider` لا بنية المزوّد.
 *  • بلا مفتاح على الخادم: رفض 503 صادق — لا واجهة شكلية ولا بيانات وهمية
 *    (قاعدة 7 من الأمر).
 *  • الاستجابة تحمل `raw` كما وصل — شفافية كاملة حتى نقطة التوقف (اختبار حقيقي
 *    على 1688) ثم تُقيَّد الحقول الموثّقة حيّاً.
 */
import { Router, type Request, type Response } from 'express';
import multer from 'multer';

import type { QatafoDatabase } from '../db/database';
import { normalizeUploadedImage } from '../services/imageValidation';
import { createZsourcingMcpRouter } from './mcp';
import { zsourcingFx } from './fx';
import { normalizeZsourcingDetail } from './detail';
import { createNexscopeProvider, nexscopeConfigured, ZSourcingError } from './nexscope';
import { looksChinese, prepareSearchQuery } from './translation';
import { recordSourcingOperation } from './operations';
import { createSourcingOrder } from './orders';
import { resolveCustomer } from '../customer/auth';

function failure(res: Response, error: unknown): Response {
  const err = error instanceof ZSourcingError
    ? error
    : new ZSourcingError('ZS_UNKNOWN', 'خطأ غير متوقّع في Z Sourcing.', 502);
  /* الرؤية التشغيلية (بلاغ المالك 05/12: «عطل في Z Sourcing مع أن api key يعمل»):
   * سبب المنبع الحقيقي (providerCode) كان يُعاد للعميل لكنه ضائع — الآن يُسجَّل
   * هنا حرفياً (بلا أي سرّ: الكود والحالة وحدهما) فيظهر في سجلات Render فوراً. */
  console.error(`[ZS] failure code=${err.code} provider=${err.providerCode ?? '-'} status=${err.status}`);
  const payload: Record<string, unknown> = { success: false, code: err.code, error: err.message };
  if (err.providerCode) payload.providerCode = err.providerCode;
  if (err.retryAfterMs !== null) payload.retryAfterMs = err.retryAfterMs;
  return res.status(err.status).json(payload);
}

const NOT_CONFIGURED = {
  success: false,
  code: 'ZS_NEXSCOPE_NOT_CONFIGURED',
  error: 'مفتاح Nexscope غير مضبوط على الخادم — Z Sourcing موقوف حتى يضبط المالك المفتاح في env.',
};

export function createZSourcingRouter(db: QatafoDatabase): Router {
  const router = Router();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
  /* سعر الصرف المرجعي يُقرأ عند كل نداء — تحديث مزوّد الصرف الحي يظهر فوراً. */
  const fx = () => zsourcingFx(db);

  router.post('/search', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const zhQuery = typeof body.zhQuery === 'string' ? body.zhQuery.trim() : '';
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    if (!zhQuery && !query) {
      return res.status(400).json({ success: false, code: 'ZS_QUERY_EMPTY', error: 'كلمة بحث مطلوبة.' });
    }
    if (!nexscopeConfigured()) return res.status(503).json(NOT_CONFIGURED);
    let provider;
    try { provider = createNexscopeProvider(); } catch (error) { return failure(res, error); }
    try {
      /*
       * تصحيح المالك 28/11: لا AI في البحث إطلاقاً — AI Core لمحادثة CLEAN حصراً.
       * zhQuery الصريحة تُمرَّر كما هي؛ وكلمة المستعمل تمرّ كما هي (الموثّق:
       * صينية ≤50 — وما زاد رفض صادق ZS_QUERY_TOO_LONG قبل كلفة المزوّد).
       * سلوك المزوّد مع غير الصينية يُرصد حيّاً ولا يُخمَّن.
       */
      const prepared = prepareSearchQuery(query, zhQuery || undefined);
      const result = await provider.searchByKeyword({
        zhQuery: prepared.effective,
        pageIndex: Number(body.pageIndex) > 0 ? Number(body.pageIndex) : 1,
        pageSize: Number(body.pageSize) > 0 ? Number(body.pageSize) : 20,
        ...(typeof body.sortField === 'string' && body.sortField.trim() ? { sortField: body.sortField.trim() } : {}),
        ...(body.sortType === 'asc' || body.sortType === 'desc' ? { sortType: body.sortType } : {}),
        ...(Number.isFinite(Number(body.priceStartCny)) && body.priceStartCny !== undefined ? { priceStartCny: Number(body.priceStartCny) } : {}),
        ...(Number.isFinite(Number(body.priceEndCny)) && body.priceEndCny !== undefined ? { priceEndCny: Number(body.priceEndCny) } : {}),
        /* تصحيح جولة 29/11: moqStart/moqEnd كانا يسقطان هنا — فلتر MOQ الموثّق
         * (beginStartQuantity/endStartQuantity) يُمرَّر الآن فعلياً. */
        ...(Number.isFinite(Number(body.moqStart)) && body.moqStart !== undefined ? { moqStart: Number(body.moqStart) } : {}),
        ...(Number.isFinite(Number(body.moqEnd)) && body.moqEnd !== undefined ? { moqEnd: Number(body.moqEnd) } : {}),
        ...(Number.isFinite(Number(body.saleCountMin)) && body.saleCountMin !== undefined ? { saleCountMin: Number(body.saleCountMin) } : {}),
      });
      recordSourcingOperation(db, {
        kind: 'search', status: 'OK', queryText: query, zhQuery: prepared.effective,
        filters: {
          pageIndex: Number(body.pageIndex) > 0 ? Number(body.pageIndex) : 1,
          pageSize: Number(body.pageSize) > 0 ? Number(body.pageSize) : 20,
          ...(body.sortField ? { sortField: body.sortField } : {}),
          ...(body.priceStartCny !== undefined ? { priceStartCny: body.priceStartCny } : {}),
          ...(body.priceEndCny !== undefined ? { priceEndCny: body.priceEndCny } : {}),
          ...(body.moqStart !== undefined ? { moqStart: body.moqStart } : {}),
          ...(body.moqEnd !== undefined ? { moqEnd: body.moqEnd } : {}),
          ...(body.saleCountMin !== undefined ? { saleCountMin: body.saleCountMin } : {}),
        },
        resultTotal: result.total ?? null, resultCount: result.products.length,
        durationMs: result.durationMs, endpointCalled: result.endpointCalled, provider: 'nexscope',
      });
      return res.json({ success: true, data: { ...result, zhQueryUsed: prepared.effective, translated: false, queryIsChinese: looksChinese(prepared.effective), fx: fx() } });
    } catch (error) {
      recordSourcingOperation(db, {
        kind: 'search', status: 'ERROR', queryText: query,
        zhQuery: typeof body.zhQuery === 'string' ? body.zhQuery : '',
        errorCode: error instanceof ZSourcingError ? error.code : 'ZS_UNKNOWN',
        provider: 'nexscope',
      });
      return failure(res, error);
    }
  });

  router.post('/image', upload.single('image'), async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const file = req.file;
    // الموثّق بالتناوب: رابط عام يُقبل بلا رفع ملف (تشخيص الجامع) — وإلا الملف إلزامي.
    const imageUrl = typeof body.imageUrl === 'string' && /^https?:\/\//i.test(body.imageUrl) ? body.imageUrl : '';
    if (!imageUrl && !file?.buffer?.length) {
      return res.status(400).json({ success: false, code: 'ZS_IMAGE_EMPTY', error: 'صورة مطلوبة.' });
    }
    if (!nexscopeConfigured()) return res.status(503).json(NOT_CONFIGURED);
    let provider;
    try { provider = createNexscopeProvider(); } catch (error) { return failure(res, error); }
    try {
      let imageBase64: string | null = null;
      if (file?.buffer?.length) {
        /* options.jpeg: التسوية تُخرج JPEG حصراً (الموثّق رسمياً: PNG/JPG/JPEG) —
         * صور WEBP/HEIC من الهاتف تصبح صالحة للمزوّد، وbase64 يبقى صغيراً (مئات
         * الكيلوبايتات) بدل 5MB من PNG — يزيل فشل المنبع المحتمل بالحجم/الصيغة. */
        const normalized = await normalizeUploadedImage(file.buffer, file.mimetype, { jpeg: true });
        imageBase64 = normalized.buffer.toString('base64');
      }
      const result = await provider.searchByImage({
        ...(imageUrl ? { imageUrl } : { imageBase64: imageBase64! }),
        ...(Number(body.page) > 0 ? { page: Number(body.page) } : {}),
      });
      recordSourcingOperation(db, {
        kind: 'image', status: 'OK',
        queryText: imageUrl || 'fichier téléversé',
        resultTotal: result.total ?? null, resultCount: result.products.length,
        durationMs: result.durationMs, endpointCalled: result.endpointCalled, provider: 'nexscope',
      });
      return res.json({ success: true, data: { ...result, fx: fx() } });
    } catch (error) {
      recordSourcingOperation(db, {
        kind: 'image', status: 'ERROR', queryText: imageUrl || 'fichier téléversé',
        errorCode: error instanceof ZSourcingError ? error.code : 'ZS_UNKNOWN',
        provider: 'nexscope',
      });
      return failure(res, error);
    }
  });

  router.post('/item', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const offerId = typeof body.offerId === 'string' ? body.offerId.trim() : '';
    // الموثّق: offerId نصّي رقمي — حفظ المعرّفات الطويلة حرفياً بلا float.
    if (!/^\d{6,20}$/.test(offerId)) {
      return res.status(400).json({ success: false, code: 'ZS_OFFER_ID_INVALID', error: 'معرّف العرض مطلوب كنصّ رقمي (6–20 خانة).' });
    }
    if (!nexscopeConfigured()) return res.status(503).json(NOT_CONFIGURED);
    let provider;
    try { provider = createNexscopeProvider(); } catch (error) { return failure(res, error); }
    try {
      const detail = await provider.getDetail({
        offerId,
        ...(typeof body.currency === 'string' && body.currency.trim() ? { currency: body.currency.trim() } : {}),
      });
      /* العرض الموحّد + المرور الخام معاً: الواجهة تستهلك view، والraw شفافية للتحقق. */
      recordSourcingOperation(db, {
        kind: 'detail', status: 'OK', queryText: offerId,
        durationMs: detail.durationMs ?? null, endpointCalled: detail.endpointCalled ?? 'product_detail',
        provider: 'nexscope',
      });
      return res.json({ success: true, data: { offerId, detail, view: normalizeZsourcingDetail(detail, offerId), fx: fx() } });
    } catch (error) {
      recordSourcingOperation(db, {
        kind: 'detail', status: 'ERROR', queryText: offerId,
        errorCode: error instanceof ZSourcingError ? error.code : 'ZS_UNKNOWN',
        provider: 'nexscope',
      });
      return failure(res, error);
    }
  });


  /*
   * أمر المالك 05/12 — «تكامل السلة والـ CRM»: الحريف المسجَّل يرسل طلبه بأسطره
   * الكاملة (رابط 1688، SKU وصورة المتغير، الكميات لكل مقاس/لون، السعر باليوان)
   * فيصل للفريق في كونسول Z Sourcing بدينار مُحسوب من سعر الصرف المُختم هنا.
   * بلا جلسة ⇒ 401 صادق — لا طلبات مجهولة.
   */
  router.post('/orders', (req: Request, res: Response) => {
    const customer = resolveCustomer(db, req);
    if (!customer) {
      return res.status(401).json({ success: false, code: 'ZS_AUTH_REQUIRED', error: 'سجّل الدخول لإرسال الطلب إلى الفريق.' });
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';
    if (!requestId) {
      return res.status(400).json({ success: false, code: 'ZS_REQUEST_ID_REQUIRED', error: 'معرّف الطلب مطلوب.' });
    }
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) : '';
    const lines = Array.isArray(body.lines) ? body.lines as unknown[] : [];
    const order = createSourcingOrder(db, {
      requestId,
      note,
      lines,
      buyerId: customer.id,
      buyerLabel: customer.displayName || customer.email || customer.phone || null,
      buyerEmail: customer.email,
      buyerPhone: customer.phone,
    });
    if (!order) {
      return res.status(400).json({ success: false, code: 'ZS_ORDER_EMPTY', error: 'لا أسطر صالحة في الطلب — السلة فارغة.' });
    }
    console.log(`[ZS] order received id=${order.orderId} buyer=${customer.id} lines=${order.itemsCount} totalCny=${order.totalCny ?? '-'}`);
    return res.json({ success: true, data: { orderId: order.orderId, itemsCount: order.itemsCount, totalCny: order.totalCny, totalTnd: order.totalTnd } });
  });

  return router;
}

export { createZsourcingMcpRouter };
