/**
 * Z Sourcing — طبقة أدوات MCP لـCLEAN (المرحلة 9 من أمر المالك 28/11).
 *
 * القرار المعماري: CLEAN لا يتصل بNexscope مباشرة — بل بـ**MCP server خاص
 * بZAYROVI فوق خدمات Z Sourcing** (المسارات نفسها). النتيجة:
 *  • مفتاح المزوّد يبقى على خادمنا حصراً؛ CLEAN لا يرى إلا أدواتنا؛
 *  • تبديل المزوّد لا يغيّر أدوات CLEAN قي شيء (عقل الأمر: «لا تجعل Nexscope
 *    هو Z Sourcing» + «MCP طبقة إضافية لا بديل عن API»).
 *
 * النقل: JSON-RPC 2.0 على نقطة واحدة `POST /api/zsourcing/mcp` —
 * `initialize` · `tools/list` · `tools/call` (نمط streamable-http الفردي؛
 * بلا جلسات محفوظة: كل نداء مستقلّ — CLEAN وكيل عديم الحالة).
 * الأدوات الثلاث: بحث الكلمات · بحث الصورة (base64 نقي) · تفاصيل العرض.
 */
import { Router, type Request, type Response } from 'express';

import { normalizeUploadedImage } from '../services/imageValidation';
import { normalizeZsourcingDetail } from './detail';
import { createNexscopeProvider, nexscopeConfigured, ZSourcingError } from './nexscope';
import { prepareSearchQuery } from './translation';

interface JsonRpcRequest { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: Record<string, unknown> }

const JSONRPC = '2.0';

function rpcResult(id: unknown, result: unknown) { return { jsonrpc: JSONRPC, id: id ?? null, result }; }
function rpcError(id: unknown, code: number, message: string, data?: unknown) {
  return { jsonrpc: JSONRPC, id: id ?? null, error: { code, message, ...(data !== undefined ? { data } : {}) } };
}

/** مخططات الأدوات — موثّقة من عقود Z Sourcing، لا من تخمين CLEAN. */
const TOOLS = [
  {
    name: 'zsourcing_search',
    description: 'يبحث منتجات الجملة الصينية (1688) بالكلمات — كلمة البحث تُمرَّر كما هي إلى المزوّد بلا أي ترجمة (قرار المالك: لا AI في البحث). الموثّق: كلمة صينية مبسّطة ≤50 حرفاً؛ تُرجع المنتجات بأسعارها يوان وMOQ والمورّد.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'كلمة البحث كما هي (الوثائق الرسمية للمزوّد: صينية مبسّطة ≤50)' },
        pageIndex: { type: 'integer', minimum: 1 },
        pageSize: { type: 'integer', minimum: 10, maximum: 100 },
        sortField: { type: 'string', enum: ['price', 'saleCount30d', 'orderCount30d'] },
        sortType: { type: 'string', enum: ['asc', 'desc'] },
        priceStartCny: { type: 'number' },
        priceEndCny: { type: 'number' },
      },
      required: ['query'],
    },
  },
  {
    name: 'zsourcing_search_by_image',
    description: 'بحث بصري في 1688: صورة PNG/JPG/JPEG بنقائها (base64 بلا بادئة data:) — تُرجع المنتجات المتشابهة بأسعارها وMOQ.',
    inputSchema: {
      type: 'object',
      properties: {
        imageBase64: { type: 'string', description: 'نقائ base64 — PNG/JPG/JPEG حصراً' },
        pageSize: { type: 'integer', minimum: 1, maximum: 50 },
      },
      required: ['imageBase64'],
    },
  },
  {
    name: 'zsourcing_item_detail',
    description: 'تفاصيل عرض 1688 بمعرّفه النصّي: الشرائح السعرية الحقيقية، المتغيرات (skuList)، صور المنتج، بيانات المورّد.',
    inputSchema: {
      type: 'object',
      properties: { offerId: { type: 'string', pattern: '^\\d{6,20}$' } },
      required: ['offerId'],
    },
  },
];

/** تنفيذ أداة عبر طبقة الخدمة نفسها التي تستهلكها الواجهة — لا منطق مكرّر. */
async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  const provider = createNexscopeProvider();
  if (name === 'zsourcing_search') {
    const query = typeof args.query === 'string' ? args.query.trim() : '';
    if (!query) throw new ZSourcingError('ZS_QUERY_EMPTY', 'كلمة البحث مطلوبة.', 400);
    const prepared = prepareSearchQuery(query);
    const result = await provider.searchByKeyword({
      zhQuery: prepared.effective,
      ...(Number(args.pageIndex) > 0 ? { pageIndex: Number(args.pageIndex) } : {}),
      ...(Number(args.pageSize) > 0 ? { pageSize: Number(args.pageSize) } : {}),
      ...(typeof args.sortField === 'string' && ['price', 'saleCount30d', 'orderCount30d'].includes(args.sortField) ? { sortField: args.sortField } : {}),
      ...(args.sortType === 'asc' || args.sortType === 'desc' ? { sortType: args.sortType } : {}),
      ...(Number.isFinite(Number(args.priceStartCny)) && args.priceStartCny !== undefined ? { priceStartCny: Number(args.priceStartCny) } : {}),
      ...(Number.isFinite(Number(args.priceEndCny)) && args.priceEndCny !== undefined ? { priceEndCny: Number(args.priceEndCny) } : {}),
    });
    // لCLEAN: ملخّص نصي + نموذج موحّد مقتطع (بلا raw الكامل — الاقتصاد في السياق).
    return {
      summary: `${result.products.length} منتج · البحث المستعمل: «${prepared.effective}»`,
      products: result.products.slice(0, 10).map((product) => ({
        offerId: product.offerId,
        title: product.title,
        priceCny: product.priceCny ?? product.consignPrice,
        moq: product.moq,
        supplier: product.supplier,
        productUrl: product.productUrl,
      })),
      rawCount: result.products.length,
    };
  }
  if (name === 'zsourcing_search_by_image') {
    const imageBase64 = typeof args.imageBase64 === 'string' ? args.imageBase64.trim() : '';
    if (!imageBase64) throw new ZSourcingError('ZS_IMAGE_EMPTY', 'imageBase64 مطلوب.', 400);
    if (imageBase64.startsWith('data:')) throw new ZSourcingError('ZS_IMAGE_FORMAT_UNSUPPORTED', 'أرسل النقائح بلا بادئة data: — PNG/JPG/JPEG فقط.', 400);
    const result = await provider.searchByImage({
      imageBase64,
      ...(Number(args.pageSize) > 0 ? { pageSize: Number(args.pageSize) } : {}),
    });
    return {
      summary: `${result.products.length} منتج متشابه`,
      products: result.products.slice(0, 10).map((product) => ({
        offerId: product.offerId,
        title: product.title,
        priceCny: product.priceCny ?? product.consignPrice,
        moq: product.moq,
        supplier: product.supplier,
      })),
    };
  }
  if (name === 'zsourcing_item_detail') {
    const offerId = typeof args.offerId === 'string' ? args.offerId.trim() : '';
    if (!/^\d{6,20}$/.test(offerId)) throw new ZSourcingError('ZS_OFFER_ID_INVALID', 'معرّف العرض نصّي رقمي 6–20 خانة.', 400);
    const detail = await provider.getDetail({ offerId });
    const view = normalizeZsourcingDetail(detail, offerId);
    return {
      summary: `${view.title}${view.titleTranslation ? ` — ${view.titleTranslation}` : ''}`,
      offerId: view.offerId,
      title: view.title,
      tiers: view.tiers,
      variants: view.variants,
      galleryCount: view.gallery.length,
      supplier: view.supplier,
      productUrl: view.productUrl,
      startingPrice: view.startingPrice,
    };
  }
  throw new ZSourcingError('ZS_TOOL_UNKNOWN', `أداة غير معروفة: ${name} — الأدوات في tools/list.`, 400);
}

export function createZsourcingMcpRouter(): Router {
  const router = Router();

  // جاهزية للفريق: هل الطبقة مضبوطة (مفتاح المزوّد) — بلا أسرار.
  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        mcp: true,
        transport: 'jsonrpc-2.0-single-endpoint',
        endpoint: '/api/zsourcing/mcp',
        providerConfigured: nexscopeConfigured(),
        tools: TOOLS.map((tool) => tool.name),
      },
    });
  });

  router.post('/', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as JsonRpcRequest;
    if (body.jsonrpc !== JSONRPC || typeof body.method !== 'string') {
      return res.status(400).json(rpcError(body.id, -32600, 'طلب JSON-RPC 2.0 غير صالح.'));
    }
    const { id, method, params = {} } = body;

    if (method === 'initialize') {
      return res.json(rpcResult(id, {
        protocolVersion: '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'zayrovi-zsourcing', version: '1.0.0' },
      }));
    }
    if (method === 'tools/list') {
      return res.json(rpcResult(id, { tools: TOOLS }));
    }
    if (method === 'tools/call') {
      const name = typeof params.name === 'string' ? params.name : '';
      const args = (typeof params.arguments === 'object' && params.arguments !== null ? params.arguments : {}) as Record<string, unknown>;
      try {
        const content = await callTool(name, args);
        return res.json(rpcResult(id, {
          content: [{ type: 'text', text: JSON.stringify(content, null, 2) }],
          structuredContent: content,
          isError: false,
        }));
      } catch (error) {
        const err = error instanceof ZSourcingError ? error : new ZSourcingError('ZS_UNKNOWN', 'خطأ غير متوقّع.', 502);
        return res.json(rpcResult(id, {
          content: [{ type: 'text', text: `${err.code}: ${err.message}` }],
          isError: true,
          ...(err.code ? { code: err.code } : {}),
        }));
      }
    }
    return res.status(404).json(rpcError(id, -32601, `طريقة غير معروفة: ${method}`));
  });

  return router;
}
