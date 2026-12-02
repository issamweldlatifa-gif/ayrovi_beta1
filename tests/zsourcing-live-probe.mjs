#!/usr/bin/env node
/**
 * Z Sourcing — جامع الشواهد الحية (نقطة التوقف الأولى من أمر المالك 28/11).
 *
 * لماذا سكريبت Node خالص لا vitest؟ بيئة تطوير Agant محجوبة عن الخادم،
 * وrunner GitHub يوصل — لكن كل طبقة vitest/vite فوق runner بلا بناء تُعد
 * طبقة فشل إضافية؛ الشواهد لا تحتاج إلا fetch الأصلي. صفر اعتماديات،
 * صفر npm ci، صفر رموز — العنوان من env والمفتاح يبقى في Render env.
 *
 * الخروج: 0 نجاح / 1 فشل شاهد / 2 إعداد ناقص.
 * الشواهد تُطبع بسطر يبدأ [zsourcing-live] كي تُرفع annotations في الworkflow.
 */
const BASE = (process.env.ZS_LIVE_BASE_URL ?? '').replace(/\/+$/, '');
if (!BASE) {
  console.error('[zsourcing-live] خطأ إعداد: ZS_LIVE_BASE_URL مطلوب.');
  process.exit(2);
}

const TIMEOUT_MS = 120_000;
let failures = 0;

const ok = (label, condition, extra = '') => {
  console.log(`[zsourcing-live] ${condition ? '✓' : '✗'} ${label}${extra ? ' — ' + extra : ''}`);
  if (!condition) failures += 1;
};

async function postJson(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* رد غير JSON — نصه يُعرض في الخطأ */ }
  return { status: res.status, json, text };
}

/** فجوة بين الأطوار (درس الجولة الثانية 28/11: حد الطلبات عند Nexscope فعلي — نداءات متتالية خفّضته). */
const GAP_MS = Number(process.env.ZS_PROBE_GAP_MS ?? 12_000);
const gap = () => new Promise((resolve) => setTimeout(resolve, GAP_MS));

/** ① البحث بالكلمات — منتجات حقيقية (zh: 瑜伽垫 سجادة يوغا من مثال الوثائق الرسمية). */
let firstOfferId = null;
try {
  const { status, json } = await postJson('/api/zsourcing/search', { zhQuery: '瑜伽垫', pageIndex: 1, pageSize: 10 });
  if (status === 404) {
    ok('① المسار /api/zsourcing/search منشور', false, '404 — انتظر اكتمال نشر Render ثم أعد التشغيل');
  } else if (json && json.code === 'ZS_NEXSCOPE_NOT_CONFIGURED') {
    ok('① البحث بالكلمات — NEXSCOPE_API_KEY مضبوط على الخادم', false, 'المفتاح غير موجود في Render env');
  } else {
    const products = Array.isArray(json?.data?.products) ? json.data.products : [];
    ok('① استجابة 200 + منتجات حقيقية', status === 200 && json?.success === true && products.length > 0,
      `http=${status} code=${json?.code ?? '-'} provider=${json?.providerCode ?? '-'} count=${products.length}`
        + (status !== 200 && json?.error ? ` — ${String(json.error).slice(0, 120)}` : '')
        + (json?.retryAfterMs != null ? ` — retryAfterMs=${json.retryAfterMs}` : ''));
    // سطر واحد مدمج (حد GitHub: 10 annotations/job) — كل النتائج في سطر الشواهد.
    console.log(`[zsourcing-live] ① عينات: ${products.slice(0, 3).map((p) => `${p.offerId} | ${p.supplier ?? '?'} | ${p.priceCny ?? p.consignPrice ?? '?'} CNY`).join('  ·  ')}`);
    firstOfferId = products[0]?.offerId ?? null;
  }
} catch (error) {
  ok('① البحث بالكلمات — الخادم يستجيب', false, String(error?.message ?? error));
}

/** ② البحث بالصورة — PNG حقيقي 1×1؛ الصادق: نجاح أو سبب بأكوادنا ZS_*. */
await gap();
try {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const form = new FormData();
  form.append('image', new Blob([png], { type: 'image/png' }), 'probe.png');
  const res = await fetch(`${BASE}/api/zsourcing/image`, { method: 'POST', body: form, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const json = await res.json().catch(() => null);
  const accepted = json?.success === true;
  const honestFailure = json && typeof json.code === 'string' && /^ZS_/.test(json.code);
  ok('② البحث بالصورة — نجاح أو سبب حقيقي بأكوادنا', accepted || honestFailure,
    `http=${res.status} code=${json?.code ?? '-'} results=${Array.isArray(json?.data?.products) ? json.data.products.length : 0}`);
} catch (error) {
  ok('② البحث بالصورة — الخادم يستجيب', false, String(error?.message ?? error));
}/** ③ التفاصيل بمعرّف من ① — تسجيل مفاتيح الاستجابة الحية لتقييد types.ts. */
await gap();
try {
  if (!firstOfferId) {
    console.log('[zsourcing-live] ③ تفاصيل: تُختبر عند توفر نتيجة حية من ① — لا تخمين معرّفات.');
  } else {
    const { status, json } = await postJson('/api/zsourcing/item', { offerId: firstOfferId });
    if (json?.success === true) {
      const detail = json?.data?.detail ?? {};
      const view = json?.data?.view ?? null;
      const present = view
        ? `شرائح=${view.tiers?.length ?? 0} · متغيرات=${view.variants?.length ?? 0} · صور=${view.gallery?.length ?? 0} · مورّد=${view.supplier?.name ? 'نعم' : 'غائب'}`
        : 'view مفقود';
      ok('③ التفاصيل — رد حي بقبولية الأمر §6', Object.keys(detail).length > 0 && Boolean(view) && ((view?.gallery?.length ?? 0) > 0 || (view?.tiers?.length ?? 0) > 0),
        `http=${status} · ${present}`);
      const product = detail.product ?? {};
      const sku0 = Array.isArray(product.skuList) ? product.skuList[0] : product.skuList;
      const img0 = Array.isArray(product.productImage) ? product.productImage[0] : product.productImage;
      console.log(`[zsourcing-live] ③ مفاتيح product: ${Object.keys(product).slice(0, 25).join(',')}`);
      console.log(`[zsourcing-live] ③ sku[0]=${JSON.stringify(sku0 ?? null).slice(0, 420)} | img0=${JSON.stringify(img0 ?? null).slice(0, 160)} | priceRanges=${JSON.stringify(product.priceRanges ?? null).slice(0, 160)} | saleInfo=${JSON.stringify(product.saleInfo ?? null).slice(0, 240)}`);
    } else {
      ok('③ التفاصيل — سبب حقيقي بأكوادنا', typeof json?.code === 'string' && /^ZS_/.test(json.code), `http=${status} code=${json?.code ?? '-'}`);
    }
  }
} catch (error) {
  ok('③ التفاصيل — الخادم يستجيب', false, String(error?.message ?? error));
}

/** ⑤ بحث بكلمات غير صينية يمرّ كما هي — بلا ترجمة وبلا AI (تصحيح المالك 28/11). */
await gap();
try {
  const { status, json } = await postJson('/api/zsourcing/search', { query: 'sacs à main en cuir pour femme', pageIndex: 1, pageSize: 10 });
  const zh = String(json?.data?.zhQueryUsed ?? '');
  const isChinese = json?.data?.queryIsChinese;
  const count = Array.isArray(json?.data?.products) ? json.data.products.length : 0;
  const code = json?.code ?? '-';
  // القبولية على طبقتنا نحن: لا ترجمة ولا حجب — الكلمة تمر كما هي مع شفافيتها.
  ok('⑤ بحث غير صيني يمر كما هو — بلا ترجمة بلا AI (تصحيح المالك)',
    status === 200 && zh === 'sacs à main en cuir pour femme' && isChinese === false,
    `http=${status} zh=${zh.slice(0, 30)} queryIsChinese=${isChinese}`);
  // سلوك المزوّد مع غير الصينية: بيانات حية تُعلن كما هي — لا تُخمَّن ولا تُصحَّح.
  console.log(`[zsourcing-live] ⑤ سلوك المزوّد مع الفرنسية (بيانات لا حكم): count=${count} code=${code} provider=${json?.providerCode ?? '-'} http=${status}`);
} catch (error) {
  ok('⑤ بحث غير صيني — الخادم يستجيب', false, String(error?.message ?? error));
}

/** ④ عَلَم مسار Apify القديم — توثيق حالة المسار القديم (لا فشل: قرار تشغيلي للمالك). */
try {
  const res = await fetch(`${BASE}/api/sbase/health`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  const json = await res.json().catch(() => null);
  const data = json?.data ?? {};
  ok('④ الجاهزية تعلن إلغاء المسار القديم كلياً (أمر المالك 28/11)', res.status === 200 && data.legacyApifyDisabled === true && data.configured === true,
    `configured=${data.configured} legacyApifyDisabled=${data.legacyApifyDisabled}`);
} catch (error) {
  ok('④ الجاهزية sbase/health — الخادم يستجيب', false, String(error?.message ?? error));
}

console.log(`[zsourcing-live] النتيجة: ${failures === 0 ? 'الشواهد الثلاثية سليمة ✓' : `${failures} فشل — العوائق موثّقة أعلاه بصدق`}`);
process.exit(failures === 0 ? 0 : 1);

// re-trigger: saleInfo.priceRanges tiers precedence deployed (6e97513)
