/**
 * Z Sourcing — اختبارات طبقة Nexscope (المرحلة 3 — أمر المالك 28/11).
 *
 * على ماذا يقف هذا الملف:
 *  • كل الحقول والسلوكيات من **الوثائق الرسمية** (nexscope.ai/api-docs +
 *    مستودع nexscope-ai/nexscope-ecommerce-api، ملتقط 28/11) — لا افتراض
 *    وظيفة تسويقية.
 *  • fetch محاكى بالكامل — صفر نداءات حية، صفر مفاتيح في الاختبار.
 *  • «إعادة المحاولة بطريقة لا تسبب تكرار الطلبات» = **لا إعادة تلقائية**:
 *    كل اختبار فشل يثبت أن fetch نُادي مرة واحدة حصراً.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createNexscopeProvider, nexscopeConfigured, ZSourcingError } from '../src/zsourcing/nexscope';
import { createSourcingOrder, listSourcingOrders } from '../src/zsourcing/orders';
import { resolveCustomer } from '../src/customer/auth';

/* جلسة الحريف تُحاكى — مسار الطلب نفسه يُختبر حقيقياً فوق express (لا شبكة). */
vi.mock('../src/customer/auth', () => ({ resolveCustomer: vi.fn(() => null) }));
import { zsourcingFx } from '../src/zsourcing/fx';
import type { QatafoDatabase } from '../src/db/database';

const KEY = 'test_nk_key';

function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response> | null) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    const response = handler(String(url), init);
    if (response !== null && response !== undefined) return await response;
    return new Response(JSON.stringify({ error: 'unexpected-url' }), { status: 500 });
  }));
  return calls;
}

const envelopeOk = (data: unknown) => new Response(JSON.stringify({ code: 0, msg: 'success', data }), { status: 200 });

beforeEach(() => {
  process.env.NEXSCOPE_API_KEY = KEY;
  delete process.env.ZSOURCING_NEXSCOPE_TIMEOUT_MS;
});

afterEach(() => {
  delete process.env.NEXSCOPE_API_KEY;
  delete process.env.ZSOURCING_NEXSCOPE_TIMEOUT_MS;
  vi.unstubAllGlobals();
});

describe('Z Sourcing — طبقة Nexscope (موثّق رسمي، صفر شبكة)', () => {
  test('المفتاح غائب ⇒ مزوّد مرفوض وnexscopeConfigured صادق', () => {
    delete process.env.NEXSCOPE_API_KEY;
    expect(nexscopeConfigured()).toBe(false);
    expect(() => createNexscopeProvider()).toThrow(ZSourcingError);
    let thrown: ZSourcingError | null = null;
    try { createNexscopeProvider(); } catch (error) { thrown = error as ZSourcingError; }
    expect(thrown?.code).toBe('ZS_NEXSCOPE_NOT_CONFIGURED');
    expect(thrown?.status).toBe(503);
  });

  test('بحث الكلمات: غلاف code=0 يُحوَّل للنموذج الموحد — offerId نصّي والخام محفوظ', async () => {
    const calls = stubFetch(() => envelopeOk({
      products: [{
        asin: '789456123000',
        company: '义乌市某某工艺品厂',
        consignPrice: 3.5,
        currency: 'CNY',
        asinUrl: 'https://detail.1688.com/offer/789456123000.html',
        deliveryTime: '3 days',
      }],
    }));
    const provider = createNexscopeProvider();
    const result = await provider.searchByKeyword({ zhQuery: '女包' });
    expect(result.endpointCalled).toBe('dl/productSearch');
    expect(result.products).toHaveLength(1);
    const product = result.products[0];
    expect(product.offerId).toBe('789456123000'); // نصّي — حفظ المعرّفات الطويلة
    expect(product.supplier).toBe('义乌市某某工艺品厂');
    expect(product.consignPrice).toBe(3.5);
    expect(product.raw.company).toBe('义乌市某某工艺品厂'); // المرور الخام شفاف
    expect(calls[0].url).toContain('/dl/productSearch');
    const body = JSON.parse(String(calls[0].init?.body));
    expect(body.keyWord).toBe('女包');
    expect(body.pageIndex).toBe(1);
    expect(body.pageSize).toBe(20);
  });

  test('موثّق: pageSize للبحث 10–100 — الحدّ يُطبَّق لا يُخمَّن', async () => {
    const calls = stubFetch(() => envelopeOk({ products: [] }));
    const provider = createNexscopeProvider();
    await provider.searchByKeyword({ zhQuery: '包', pageSize: 500 });
    await provider.searchByKeyword({ zhQuery: '包', pageSize: 2 });
    expect(JSON.parse(String(calls[0].init?.body)).pageSize).toBe(100);
    expect(JSON.parse(String(calls[1].init?.body)).pageSize).toBe(10);
  });

  test('موثّق: فلتر المبيعات beginSaleCount يُمرَّر + total المرور الصادق للعدّاد الحي', async () => {
    const calls = stubFetch(() => envelopeOk({ products: [], total: 142, totalPage: 8 }));
    const provider = createNexscopeProvider();
    const result = await provider.searchByKeyword({ zhQuery: '包', saleCountMin: 1000 });
    expect(JSON.parse(String(calls[0].init?.body)).beginSaleCount).toBe(1000);
    expect(result.total).toBe(142); // مرور موثّق — العدد الكلي من المزوّد لا عدّ عندنا
    const absentCalls = stubFetch(() => envelopeOk({ products: [] }));
    const absent = await provider.searchByKeyword({ zhQuery: '包' });
    expect('beginSaleCount' in JSON.parse(String(absentCalls[0].init?.body))).toBe(false);
    expect(absent.total).toBeNull(); // بلا total في الرد ⇒ null بلا تخمين
  });

  test('بحث الصورة: base64 نقي بلا بادئة + سقف 50 موثّق يُطبَّق', async () => {
    const calls = stubFetch(() => envelopeOk({ items: [{ itemId: '111222333', price: '2.10', moq: '2' }] }));
    const provider = createNexscopeProvider();
    const result = await provider.searchByImage({ imageBase64: 'QUJD', pageSize: 80 });
    expect(result.endpointCalled).toContain('1688-search-by-image');
    const body = JSON.parse(String(calls[0].init?.body));
    expect(body.imageBase64).toBe('QUJD');
    expect(body.imageBase64.startsWith('data:')).toBe(false);
    expect(body.pageSize).toBe(50);
    expect(result.products[0]?.offerId).toBe('111222333');
    expect(result.products[0]?.priceCny).toBe(2.1);
    expect(result.products[0]?.moq).toBe('2');
  });

  test('التفاصيل: offerId يُرسل نصّياً حرفياً والعملة تُطبَّع', async () => {
    const calls = stubFetch(() => envelopeOk({ product: { offerId: '1040473674152' } }));
    const provider = createNexscopeProvider();
    const detail = await provider.getDetail({ offerId: '1040473674152', currency: 'usd' });
    const body = JSON.parse(String(calls[0].init?.body));
    expect(body.offerId).toBe('1040473674152');
    expect(typeof body.offerId).toBe('string');
    expect(body.currency).toBe('USD');
    expect(((detail.product ?? {}) as { offerId?: string }).offerId).toBe('1040473674152');
  });

  test('غلاف موثّق: code=11209 (مفتاح غير صالح) ⇒ ZS_NEXSCOPE_AUTH 503 — بلا أي تفاصيل مفتاح', async () => {
    stubFetch(() => new Response(JSON.stringify({ code: 11209, msg: 'invalid api key' }), { status: 200 }));
    const provider = createNexscopeProvider();
    let thrown: ZSourcingError | null = null;
    try { await provider.searchByKeyword({ zhQuery: '包' }); } catch (error) { thrown = error as ZSourcingError; }
    expect(thrown?.code).toBe('ZS_NEXSCOPE_AUTH');
    expect(thrown?.status).toBe(503);
    expect(thrown?.providerCode).toBe('11209');
    expect(thrown?.message).not.toContain(KEY);
  });

  test('موثّق: 429 مع Retry-After ⇒ إعادة واحدة بعد النافذة (الطلب مرفوض عند البوّة — لم يُنفَّذ فوق، فليس تكراراً)', async () => {
    const calls = stubFetch(() => new Response(null, { status: 429, headers: { 'retry-after': '0' } }));
    const provider = createNexscopeProvider();
    let thrown: ZSourcingError | null = null;
    try { await provider.searchByKeyword({ zhQuery: '包' }); } catch (error) { thrown = error as ZSourcingError; }
    expect(thrown?.code).toBe('ZS_NEXSCOPE_RATE_LIMIT');
    expect(thrown?.status).toBe(429);
    expect(thrown?.retryAfterMs).toBe(0);
    expect(calls.length).toBe(2); // مرفوضة + إعادة النافذة — ما زال مرفوضاً ⇒ يصعد بلا محاولات ثالثة
  });

  test('موثّق: 429 ثم نجاح — إعادة النافذة تُجلب النتيجة بلا طلب ثالث', async () => {
    let callIndex = 0;
    const calls = stubFetch(() => {
      callIndex += 1;
      return callIndex === 1
        ? new Response(null, { status: 429, headers: { 'retry-after': '0' } })
        : envelopeOk({ products: [{ asin: '777000111222' }] });
    });
    const provider = createNexscopeProvider();
    const result = await provider.searchByKeyword({ zhQuery: '包' });
    expect(result.products[0]?.offerId).toBe('777000111222');
    expect(calls.length).toBe(2);
  });

  test('عطل نقل ⇒ ZS_NEXSCOPE_NETWORK ومرة واحدة حصراً — الطلب قد يكون نُفِّذ فوق فلا إعادة (التكرار المحرّم)', async () => {
    const calls = stubFetch(() => { throw new Error('socket hang up'); });
    const provider = createNexscopeProvider();
    let thrown: ZSourcingError | null = null;
    try { await provider.getDetail({ offerId: '1040473674152' }); } catch (error) { thrown = error as ZSourcingError; }
    expect(thrown?.code).toBe('ZS_NEXSCOPE_NETWORK');
    expect(calls.length).toBe(1);
  });

  test('انتهاء المهلة (TimeoutError) ⇒ ZS_NEXSCOPE_TIMEOUT 504', async () => {
    stubFetch(() => { const e = new Error('The operation was aborted'); e.name = 'TimeoutError'; throw e; });
    const provider = createNexscopeProvider();
    let thrown: ZSourcingError | null = null;
    try { await provider.searchByImage({ imageBase64: 'QUJD' }); } catch (error) { thrown = error as ZSourcingError; }
    expect(thrown?.code).toBe('ZS_NEXSCOPE_TIMEOUT');
    expect(thrown?.status).toBe(504);
  });

  test('خطأ عمل عام (code≠0) ⇒ ZS_NEXSCOPE_UPSTREAM_CODE بكود المزوّد', async () => {
    stubFetch(() => new Response(JSON.stringify({ code: 500, msg: 'upstream busy' }), { status: 200 }));
    const provider = createNexscopeProvider();
    let thrown: ZSourcingError | null = null;
    try { await provider.searchByKeyword({ zhQuery: '包' }); } catch (error) { thrown = error as ZSourcingError; }
    expect(thrown?.code).toBe('ZS_NEXSCOPE_UPSTREAM_CODE');
    expect(thrown?.providerCode).toBe('500');
  });

  test('عنصر بلا معرّف يُسقط ولا يُخترع له بديل (قاعدة لا اختراع بيانات)', async () => {
    stubFetch(() => envelopeOk({ products: [{ company: 'no id row' }, { asin: '555000111222' }] }));
    const provider = createNexscopeProvider();
    const result = await provider.searchByKeyword({ zhQuery: '包' });
    expect(result.products).toHaveLength(1);
    expect(result.products[0]?.offerId).toBe('555000111222');
  });
});

/* ─── تحضير كلمة البحث (تصحيح المالك 28/11: لا AI في البحث — مرور مباشر للمزوّد) ─── */
import { looksChinese, prepareSearchQuery, ZS_KEYWORD_MAX_LENGTH } from '../src/zsourcing/translation';
import { normalizeZsourcingDetail } from '../src/zsourcing/detail';

describe('Z Sourcing — تحضير كلمة البحث (بلا AI)', () => {
  test('كلمة غير صينية تمرّ كما هي — بلا ترجمة وبلا نداء AI', () => {
    const result = prepareSearchQuery('women leather bags');
    expect(result.effective).toBe('women leather bags');
    expect(result.source).toBe('as-is');
  });

  test('zhQuery الصريحة لها الأولوية وتُمرَّر كما هي', () => {
    const result = prepareSearchQuery('women leather bags', '真皮女包');
    expect(result.effective).toBe('真皮女包');
    expect(result.source).toBe('explicit-zh');
  });

  test('looksChinese: الأغلبية صينية ⇒ صادق (شفافية للواجهة لا قرار)', () => {
    expect(looksChinese('瑜伽垫')).toBe(true);
    expect(looksChinese('women leather bags')).toBe(false);
  });

  test('ما زاد عن الموثّق (≤50) ⇒ رفض صادق ZS_QUERY_TOO_LONG قبل كلفة المزوّد — لا قصّ صامت', () => {
    let thrown: ZSourcingError | null = null;
    try { prepareSearchQuery('a'.repeat(ZS_KEYWORD_MAX_LENGTH + 1)); } catch (error) { thrown = error as ZSourcingError; }
    expect(thrown?.code).toBe('ZS_QUERY_TOO_LONG');
    expect(thrown?.status).toBe(400);
  });
});

/* ─── مُوحِّد التفاصيل (مفاتيح حية مرصودة + مرشّحات موثّقة لا مُختلعة) ─── */
describe('Z Sourcing — سعر الصرف المرجعي (قرار المالك 29/11: API الصرف الموجود)', () => {
  const fakeDb = (rules: unknown) => ({ getPricingRules: () => rules }) as unknown as QatafoDatabase;

  test('CNY الحي من pricing_config ⇒ معدل السوق الخام + تاريخ السحب', () => {
    const fx = zsourcingFx(fakeDb({ extraRates: { CNY: 0.431289 }, fxUpdatedAt: '2026-11-29T10:00:00Z' }));
    expect(fx).toEqual({ tndPerCny: 0.431289, source: 'pricing_config', fetchedAt: '2026-11-29T10:00:00Z' });
  });

  test('غياب CNY أو قيمة فاسدة ⇒ null بصدق — لا 0.43 مُختلَعة', () => {
    expect(zsourcingFx(fakeDb({ extraRates: {} }))).toEqual({ tndPerCny: null, source: 'absent', fetchedAt: null });
    expect(zsourcingFx(fakeDb({ extraRates: { CNY: 999 } }))).toEqual({ tndPerCny: null, source: 'absent', fetchedAt: null });
    expect(zsourcingFx(fakeDb({ extraRates: { CNY: 'abc' } }))).toEqual({ tndPerCny: null, source: 'absent', fetchedAt: null });
  });

  test('getPricingRules يرمي (بنية قديمة) ⇒ null بصدق', () => {
    const throwing = { getPricingRules: () => { throw new Error('PRICING_CONFIG_MISSING'); } };
    expect(zsourcingFx(throwing as unknown as QatafoDatabase)).toEqual({ tndPerCny: null, source: 'absent', fetchedAt: null });
  });
});

describe('Z Sourcing — مُوحِّد التفاصيل', () => {
  const fixture = {
    product: {
      offerId: '802567162833',
      subject: '瑜伽垫 加厚防滑',
      subjectTrans: 'Thick non-slip yoga mat',
      description: 'TPE material',
      productImage: ['https://img.1688.com/a.jpg', 'https://img.1688.com/a.jpg', 'https://img.1688.com/b.jpg'],
      priceRanges: [
        { beginAmount: 2, endAmount: 9, price: 2.1 },
        { beginAmount: 10, endAmount: 49, price: 1.85 },
        { beginAmount: 100, price: 1.6 },
      ],
      skuList: [
        { price: 2.1, skuImage: 'https://img.1688.com/purple.jpg', specAttrs: [{ specName: '颜色', value: '紫色' }, { specName: '厚度', value: '6mm' }] },
        { price: 2.3, skuImage: 'https://img.1688.com/purple.jpg', specAttrs: [{ specName: '颜色', value: '紫色' }, { specName: '厚度', value: '8mm' }] },
        { price: 2.0, specAttrs: [{ specName: '颜色', value: '蓝色' }, { specName: '厚度', value: '6mm' }] },
      ],
      companyName: '东阳市盛佑服饰有限公司',
      tradeScore: '4.5',
      soldOut: false,
      topCategoryId: '26',
      thirdCategoryId: '201592702',
    },
  };

  test('الشرائح الحقيقية تُبنى كما وردت — بلا اختراع', () => {
    const view = normalizeZsourcingDetail(fixture as Record<string, unknown>, '802567162833');
    expect(view.tiers).toEqual([
      { min: 2, max: 9, price: 2.1 },
      { min: 10, max: 49, price: 1.85 },
      { min: 100, max: null, price: 1.6 },
    ]);
    expect(view.startingPrice).toBe(2.1); // سعر الابتداء = أول شريحة (أقل كمية) — دلالة الجملة الصحيحة
  });

  test('المتغيرات من skuList تتجمع بمجموعات مع صورها وأسعارها — والتكرار في الصور ممنوع', () => {
    const view = normalizeZsourcingDetail(fixture as Record<string, unknown>, '802567162833');
    const colors = view.variants.find((group) => group.name === '颜色');
    expect(colors?.options.map((option) => option.label)).toEqual(['紫色', '蓝色']);
    expect(colors?.options[0].image).toBe('https://img.1688.com/purple.jpg');
    const thickness = view.variants.find((group) => group.name === '厚度');
    expect(thickness?.options.length).toBe(2);
    expect(view.gallery).toEqual([
      'https://img.1688.com/a.jpg',
      'https://img.1688.com/b.jpg',
      'https://img.1688.com/purple.jpg',
    ]);
  });

  test('المورّد والتصنيف ورابط المنتج من المفاتيح الحية — والغائب يبقى غائباً بصدق', () => {
    const view = normalizeZsourcingDetail(fixture as Record<string, unknown>, '802567162833');
    expect(view.supplier.name).toBe('东阳市盛佑服饰有限公司');
    expect(view.supplier.location).toBeNull();
    expect(view.titleTranslation).toBe('Thick non-slip yoga mat');
    expect(view.categoryPath).toBe('26 / 201592702');
    expect(view.productUrl).toContain('detail.1688.com/offer/802567162833');
    expect(view.soldOut).toBe(false);
  });

  test('تفاصيل بلا شرائح ولا sku ⇒ بداية صادقة فارغة — لا صفوف وهمية', () => {
    const view = normalizeZsourcingDetail({ product: { offerId: '1', subject: 'x' } } as Record<string, unknown>, '1');
    expect(view.tiers).toEqual([]);
    expect(view.variants).toEqual([]);
    expect(view.startingPrice).toBeNull();
    expect(view.supplier.name).toBeNull();
  });

  test('الشكل الحي المرصود (run 46171110725): الشرائح الرسمية في saleInfo.priceRanges بصيغة startQuantity', () => {
    const live = { product: {
      offerId: '1096109356989',
      subject: '瑜伽垫',
      priceRanges: null,
      saleInfo: { amountOnSale: 475985, priceRanges: [{ startQuantity: 1, price: '1.61' }, { startQuantity: 100, price: '1.42' }], unitInfo: { unit: '件', transUnit: 'Piece' } },
      skuList: [{ specId: '5b0aec1b', price: '1.61', skuImageUrl: 'https://cbu01.alicdn.com/sku1.jpg', attributes: [{ attributeId: '1234', valueTrans: 'Pink - 1 pair pack' }] }],
      companyName: '义乌市彧劭电子商务商行',
    } };
    const view = normalizeZsourcingDetail(live as Record<string, unknown>, '1096109356989');
    expect(view.tiers).toEqual([{ min: 1, max: null, price: 1.61 }, { min: 100, max: null, price: 1.42 }]);
    expect(view.startingPrice).toBe(1.61);
    expect(view.variants[0].options[0].label).toBe('Pink - 1 pair pack');
    expect(view.gallery).toContain('https://cbu01.alicdn.com/sku1.jpg');
  });

  test('الشكل الحي المرصود (run 46170606809): productImage كائن images + skuImageUrl + valueTrans + بلا priceRanges ⇒ شرائح من أسعار SKU', () => {
    const live = { product: {
      offerId: '1096109356989',
      subject: '瑜伽垫',
      productImage: { images: ['https://cbu01.alicdn.com/1.jpg', 'https://cbu01.alicdn.com/2.jpg'] },
      priceRanges: null,
      skuList: [
        { specId: '5b0aec1b', price: '1.61', consignPrice: '1.61', amountOnSale: 22942, skuImageUrl: 'https://cbu01.alicdn.com/sku1.jpg', attributes: [{ attributeId: '1234', valueTrans: 'Pink - 1 pair pack' }] },
        { specId: '7c1d22aa', price: '2.10', skuImageUrl: 'https://cbu01.alicdn.com/sku2.jpg', attributes: [{ attributeId: '1234', valueTrans: 'Black - 2 pair pack' }] },
      ],
      companyName: '义乌市彧劭电子商务商行',
    } };
    const view = normalizeZsourcingDetail(live as Record<string, unknown>, '1096109356989');
    expect(view.gallery).toEqual([
      'https://cbu01.alicdn.com/1.jpg',
      'https://cbu01.alicdn.com/2.jpg',
      'https://cbu01.alicdn.com/sku1.jpg',
      'https://cbu01.alicdn.com/sku2.jpg',
    ]);
    expect(view.tiers).toEqual([{ min: 1, max: null, price: 1.61 }, { min: 1, max: null, price: 2.1 }]);
    expect(view.variants).toHaveLength(1);
    expect(view.variants[0].options.map((option) => option.label)).toEqual(['Pink - 1 pair pack', 'Black - 2 pair pack']);
    expect(view.startingPrice).toBe(1.61);
  });
});

/* ─── المرحلة 9: MCP لCLEAN فوق خدمات Z Sourcing (JSON-RPC 2.0) ─── */
import request from 'supertest';
import express from 'express';
import { createZsourcingMcpRouter } from '../src/zsourcing/mcp';

describe('Z Sourcing — طبقة أدوات MCP لCLEAN', () => {
  function mcpApp() {
    const instance = express();
    instance.use(express.json());
    instance.use('/api/zsourcing/mcp', createZsourcingMcpRouter());
    return instance;
  }

  test('initialize: بروتوكول + إعلان قدرات الأدوات', async () => {
    const res = await request(mcpApp()).post('/api/zsourcing/mcp').send({ jsonrpc: '2.0', id: 1, method: 'initialize' });
    expect(res.status).toBe(200);
    expect(res.body.result.protocolVersion).toBe('2025-06-18');
    expect(res.body.result.serverInfo.name).toBe('zayrovi-zsourcing');
  });

  test('tools/list: الأدوات الثلاث بمخططات موثّقة', async () => {
    const res = await request(mcpApp()).post('/api/zsourcing/mcp').send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const names = res.body.result.tools.map((tool: { name: string }) => tool.name);
    expect(names).toEqual(['zsourcing_search', 'zsourcing_search_by_image', 'zsourcing_item_detail']);
    expect(res.body.result.tools[0].inputSchema.required).toEqual(['query']);
  });

  test('tools/call zsourcing_search: نجاح بمحتوى منظّم بلا raw كامل (اقتصاد سياق CLEAN)', async () => {
    stubFetch(() => envelopeOk({ products: [{ asin: '802567162833', company: 'مصنع', price: 1.2, quantityBegin: 2 }] }));
    const res = await request(mcpApp()).post('/api/zsourcing/mcp').send({
      jsonrpc: '2.0', id: 3, method: 'tools/call',
      params: { name: 'zsourcing_search', arguments: { query: '瑜伽垫' } },
    });
    expect(res.body.result.isError).toBe(false);
    const content = res.body.result.structuredContent;
    expect(content.summary).toContain('منتج');
    expect(content.products[0].offerId).toBe('802567162833');
    expect(content.products[0].moq).toBe(2);
    expect(JSON.parse(res.body.result.content[0].text).products).toHaveLength(1);
  });

  test('tools/call بخطأ المزوّد ⇒ isError=true بكودنا الصادق (CLEAN يفهم ولا يتوهّ)', async () => {
    stubFetch(() => new Response(JSON.stringify({ code: 11209 }), { status: 200 }));
    const res = await request(mcpApp()).post('/api/zsourcing/mcp').send({
      jsonrpc: '2.0', id: 4, method: 'tools/call',
      params: { name: 'zsourcing_search', arguments: { query: '包' } },
    });
    expect(res.body.result.isError).toBe(true);
    expect(res.body.result.content[0].text).toContain('ZS_NEXSCOPE_AUTH');
  });

  test('أداة غير معروفة + طريقة غير معروفة ⇒ رفض صادق', async () => {
    const unknownTool = await request(mcpApp()).post('/api/zsourcing/mcp').send({
      jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'nope', arguments: {} },
    });
    expect(unknownTool.body.result.isError).toBe(true);
    expect(unknownTool.body.result.content[0].text).toContain('ZS_TOOL_UNKNOWN');
    const unknownMethod = await request(mcpApp()).post('/api/zsourcing/mcp').send({
      jsonrpc: '2.0', id: 6, method: 'resources/list',
    });
    expect(unknownMethod.status).toBe(404);
    expect(unknownMethod.body.error.code).toBe(-32601);
  });

  test('طلب بلا jsonrpc ⇒ 400 -32600', async () => {
    const res = await request(mcpApp()).post('/api/zsourcing/mcp').send({ id: 7, method: 'tools/list' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(-32600);
  });
});

/* ─── بلاغ المالك 05/12 (ZS_NEXSCOPE_UPSTREAM_CODE رغم أن المفتاح يعمل):
   رؤية سبب المنبع (providerCode في الرد والسجل) + صورة JPEG دائماً للمزوّد ─── */
import sharp from 'sharp';
import { normalizeUploadedImage } from '../src/services/imageValidation';
import { QatafoDatabase as QatafoDb } from '../src/db/database';
import { createZSourcingRouter } from '../src/zsourcing/routes';

describe('Z Sourcing — رؤية سبب المنبع وصورة JPEG دائماً (بلاغ المالك 05/12)', () => {
  test('WEBP من الهاتف يُقبل الآن: يُحوَّل JPEG قبل النداء (الموثّق PNG/JPG/JPEG) بدل رفض محلي', async () => {
    const webp = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#FBB80F' } }).webp().toBuffer();
    const normalized = await normalizeUploadedImage(webp, 'image/webp', { jpeg: true });
    expect(normalized.mimeType).toBe('image/jpeg');
    expect(normalized.originalFormat).toBe('webp');
    expect(normalized.buffer[0]).toBe(0xFF); // JPEG magic
    expect(normalized.buffer[1]).toBe(0xD8);
    // الافتراضي بلا خيارات لم يتغيّر (المستهلكون الآخرون محفوظون)
    const untouched = await normalizeUploadedImage(webp, 'image/webp');
    expect(untouched.mimeType).toBe('image/webp');
  });

  test('مسار الصورة: webp يصل المزوّد imageBase64 JPEG واحد صغير — لا رفض ZS_IMAGE_FORMAT', async () => {
    const KEY = 'test-key-owner-report';
    process.env.NEXSCOPE_API_KEY = KEY;
    const db = new QatafoDb(':memory:');
    const app = express();
    app.use('/api/zsourcing', createZSourcingRouter(db));
    const calls = stubFetch(() => envelopeOk({ products: [{ asin: '802567162833', price: 3.4, quantityBegin: 10 }] }));
    const webp = await sharp({ create: { width: 320, height: 240, channels: 3, background: '#0A0A0A' } }).webp().toBuffer();
    try {
      const res = await request(app).post('/api/zsourcing/image')
        .attach('image', webp, { filename: 'photo.webp', contentType: 'image/webp' })
        .field('page', '1');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.products).toHaveLength(1);
      const body = JSON.parse(String(calls[0]?.init?.body));
      expect(Object.keys(body).sort()).toEqual(['imageBase64', 'page', 'pageSize']); // بالتناوب: base64 حصراً
      const decoded = Buffer.from(body.imageBase64, 'base64');
      expect(decoded[0]).toBe(0xFF); // JPEG وصل المزوّد فعلاً
      expect(decoded[1]).toBe(0xD8);
      expect(body.imageBase64.length).toBeLessThan(1_400_000); // مئات الكيلوبايتات — لا 5MB+
    } finally {
      delete process.env.NEXSCOPE_API_KEY;
      db.close?.();
    }
  });

  test('الخطأ الصادق يحمل سبب المنبع في الرد (providerCode + رسالة Nexscope) ويُسجَّل في سجل الخادم', async () => {
    const KEY = 'test-key-owner-report';
    process.env.NEXSCOPE_API_KEY = KEY;
    const db = new QatafoDb(':memory:');
    const app = express();
    app.use(express.json());
    app.use('/api/zsourcing', createZSourcingRouter(db));
    stubFetch(() => new Response(JSON.stringify({ code: 500, msg: 'upstream busy' }), { status: 200 }));
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const res = await request(app).post('/api/zsourcing/search').send({ query: 'sacs à main' });
      expect(res.status).toBe(502);
      expect(res.body.code).toBe('ZS_NEXSCOPE_UPSTREAM_CODE');
      expect(res.body.providerCode).toBe('500');
      expect(res.body.error).toBe('upstream busy'); // رسالة المزوّد تصل كما هي
      expect(errSpy.mock.calls.some((call) => String(call[0]).includes('[ZS] failure') && String(call[0]).includes('provider=500'))).toBe(true);
    } finally {
      errSpy.mockRestore();
      delete process.env.NEXSCOPE_API_KEY;
      db.close?.();
    }
  });
});

describe('Z Sourcing — طلبات الحريف إلى الفريق (تكامل السلة والـ CRM — أمر المالك 05/12)', () => {
  const mockedResolve = vi.mocked(resolveCustomer);
  const identity = {
    id: 'cust-1', displayName: 'Hédi Ben Salah', email: 'hedi@example.tn', phone: null, avatarUrl: '',
    emailVerified: true, phoneVerified: true, status: 'ACTIVE' as const, locale: 'ar', marketingOptIn: false,
    sessionId: 'sess-test', expiresAt: '2026-12-06T00:00:00Z',
  };

  test('createSourcingOrder: الأسطر التالفة تُسقط والإجمالي يُحسب وfx يُختم — بلا اختراع', () => {
    const db = new QatafoDb(':memory:');
    (db as unknown as { getPricingRules: () => unknown }).getPricingRules = () => ({ extraRates: { CNY: 0.5 }, fxUpdatedAt: '2026-12-05T09:00:00Z' });
    const order = createSourcingOrder(db, {
      requestId: 'req-1', note: 'تحققوا من الألوان',
      lines: [
        { offerId: '802567162833', title: 'Thick yoga mat', quantity: 3, unitPriceCny: 2.1, color: '紫色', size: null, variantLabel: '颜色: 紫色', skuId: 'sku-1', variantImage: 'https://img.1688.com/purple.jpg', productUrl: 'https://detail.1688.com/offer/802567162833.html', imageUrl: null, moq: 2, supplier: '东阳市盛佑服饰有限公司' },
        { offerId: '', quantity: 0 },
      ],
      buyerId: 'cust-1', buyerLabel: 'Hédi', buyerEmail: 'hedi@example.tn', buyerPhone: null,
    });
    expect(order).not.toBeNull();
    expect(order!.itemsCount).toBe(1);
    expect(order!.totalCny).toBe(6.3);
    expect(order!.fxTndPerCny).toBe(0.5);
    expect(order!.totalTnd).toBe(3.15);
    expect(order!.lines[0].skuId).toBe('sku-1');
    expect(order!.lines[0].lineTotalCny).toBe(6.3);
    const listed = listSourcingOrders(db, 10);
    expect(listed).toHaveLength(1);
    expect(listed[0].buyerId).toBe('cust-1');
    expect(listed[0].lines[0].quantity).toBe(3);
    db.close?.();
  });

  test('createSourcingOrder: إعادة المحاولة بنفس requestId للمشتري نفسه تعيد الطلب الأصلي بلا صف NEW مكرر', () => {
    const db = new QatafoDb(':memory:');
    (db as unknown as { getPricingRules: () => unknown }).getPricingRules = () => ({ extraRates: { CNY: 0.5 }, fxUpdatedAt: '2026-12-05T09:00:00Z' });
    const base = {
      requestId: 'retry-safe-1', note: 'first',
      lines: [{ offerId: '802567162833', title: 'Original', quantity: 1, unitPriceCny: 5 }],
      buyerId: 'cust-1', buyerLabel: 'Hédi', buyerEmail: null, buyerPhone: null,
    };
    const first = createSourcingOrder(db, base);
    const retry = createSourcingOrder(db, { ...base, note: 'retry with changed client body', lines: [{ offerId: 'other', quantity: 3 }] });
    expect(first).not.toBeNull();
    expect(retry?.orderId).toBe(first?.orderId);
    expect(retry?.lines[0].offerId).toBe('802567162833');
    expect(listSourcingOrders(db, 10)).toHaveLength(1);
    const otherBuyer = createSourcingOrder(db, { ...base, buyerId: 'cust-2' });
    expect(otherBuyer?.orderId).not.toBe(first?.orderId);
    expect(listSourcingOrders(db, 10)).toHaveLength(2);
    db.close?.();
  });

  test('createSourcingOrder: بلا أسطر صالحة ⇒ null صادق — لا طلب فارغ في CRM', () => {
    const db = new QatafoDb(':memory:');
    expect(createSourcingOrder(db, { requestId: 'r2', note: '', lines: [{ offerId: '', quantity: 0 }], buyerId: 'c', buyerLabel: null, buyerEmail: null, buyerPhone: null })).toBeNull();
    db.close?.();
  });

  test('POST /orders: بلا جلسة ⇒ 401 صادق — لا طلبات مجهولة', async () => {
    mockedResolve.mockReturnValueOnce(null);
    const db = new QatafoDb(':memory:');
    const app = express();
    app.use(express.json());
    app.use('/api/zsourcing', createZSourcingRouter(db));
    const res = await request(app).post('/api/zsourcing/orders').send({ requestId: 'r', note: '', lines: [] });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('ZS_AUTH_REQUIRED');
    db.close?.();
  });

  test('POST /orders: جلسة صالحة ⇒ الطلب يُخزَّن بأسطره كاملة ويُعاد معرّفه', async () => {
    mockedResolve.mockReturnValueOnce(identity);
    const db = new QatafoDb(':memory:');
    const app = express();
    app.use(express.json());
    app.use('/api/zsourcing', createZSourcingRouter(db));
    const res = await request(app).post('/api/zsourcing/orders').send({
      requestId: 'req-9', note: 'ok',
      lines: [{ offerId: '802567162833', title: 'mat', quantity: 2, unitPriceCny: 2.1, color: '紫色', size: 'L', skuId: 'sku-L', variantImage: 'https://img.1688.com/p.jpg', productUrl: 'https://detail.1688.com/offer/802567162833.html' }],
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.itemsCount).toBe(1);
    const rows = listSourcingOrders(db, 10);
    expect(rows[0].buyerId).toBe('cust-1');
    expect(rows[0].lines[0].skuId).toBe('sku-L');
    expect(rows[0].lines[0].color).toBe('紫色');
    db.close?.();
  });

  test('POST /orders: بلا أسطر صالحة ⇒ 400 ZS_ORDER_EMPTY', async () => {
    mockedResolve.mockReturnValueOnce(identity);
    const db = new QatafoDb(':memory:');
    const app = express();
    app.use(express.json());
    app.use('/api/zsourcing', createZSourcingRouter(db));
    const res = await request(app).post('/api/zsourcing/orders').send({ requestId: 'r', note: '', lines: [{ offerId: '', quantity: 0 }] });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('ZS_ORDER_EMPTY');
    db.close?.();
  });
});

describe('Z Sourcing — skuId في الخيارات (أمر المالك 05/12: SKU للفريق)', () => {
  test('skuList يحمل skuId ⇒ الخيار يحمله؛ الغائب ⇒ null بصدق', () => {
    const fixture = {
      product: {
        offerId: '802567162833',
        subject: 'تيشيرت',
        skuList: [
          { price: 2.1, skuId: 'sku-777', specAttrs: [{ specName: '尺码', value: 'L' }] },
          { price: 2.0, specAttrs: [{ specName: '尺码', value: 'XL' }] },
        ],
      },
    };
    const view = normalizeZsourcingDetail(fixture as Record<string, unknown>, '802567162833');
    const sizes = view.variants.find((group) => group.name === '尺码');
    expect(sizes?.options.find((option) => option.label === 'L')?.skuId).toBe('sku-777');
    expect(sizes?.options.find((option) => option.label === 'XL')?.skuId).toBeNull();
  });
});
