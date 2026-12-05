/**
 * Z Sourcing — منطق الواجهة النقي (بلا React — قابل للاختبار مباشرة).
 * كل ما يُعرض هنا يأتي من بيانات المزوّد الموحّدة — الغائب يُعلَن غائباً
 * («لا تخترع بيانات أو أسعاراً» — قاعدة الأمر 6).
 */
import type { ZsourcingDetailView, ZsourcingItem, ZsourcingTier, ZsourcingVariantGroup } from '@/api/zsourcing';

/** المرشّحات الموثّقة رسمياً حصراً (الأمر §4: لا فلاتر وهمية). */
export type ZsourcingSort = 'relevance' | 'priceAsc' | 'priceDesc' | 'sales';

export function sortToParams(sort: ZsourcingSort): { sortField?: 'price' | 'saleCount30d' | 'orderCount30d'; sortType?: 'asc' | 'desc' } {
  if (sort === 'priceAsc') return { sortField: 'price', sortType: 'asc' };
  if (sort === 'priceDesc') return { sortField: 'price', sortType: 'desc' };
  if (sort === 'sales') return { sortField: 'saleCount30d', sortType: 'desc' };
  return {};
}

export function dedupeImages(urls: unknown[]): string[] {
  const out: string[] = [];
  for (const url of urls) {
    if (typeof url === 'string' && /^https?:\/\//i.test(url.trim()) && !out.includes(url.trim())) {
      out.push(url.trim());
    }
  }
  return out;
}

/** صور عنصر نتائج البحث — المفاتيح المرشّحة إذا وردت؛ غايبة ⇒ بلا صورة (بصدق).
 * imageUrl مفتاح موثّق رسمياً في نتائج المزوّد (بحث الكلمات والصورة معاً) — كان سبب «Image non fournie». */
export function itemImages(item: ZsourcingItem): string[] {
  const raw = item.raw ?? {};
  return dedupeImages([
    raw.imageUrl, raw.image, raw.imgUrl, raw.thumbUrl, raw.picUrl, raw.productImage, raw.imageUri, raw.pic,
  ]);
}

export interface ZsourcingCardVM {
  offerId: string;
  /** العنوان الرئيسي: ترجمة المزوّد (subjectTrans) عند توفرها وإلا الصيني — ترجمة البطاقة مطلوبة من المالك. */
  title: string;
  /** العنوان الصيني الأصلي — ثانوياً عند اختلافه عن الرئيسي. */
  titleZh: string | null;
  description: string | null;
  descriptionFromProvider: boolean;
  gallery: string[];
  priceCny: number | null;
  priceLabel: string | null;
  moqLabel: string | null;
  supplier: string | null;
  productUrl: string | null;
  soldCountLabel: string | null;
  unit: string | null;
  deliveryTime: string | null;
  estimatedSalesLabel: string | null;
  availableDate: string | null;
  shopUrl: string | null;
  /** نسبة إعادة الشراء من المزوّد (حقول نتائج البحث الموثّقة). */
  repurchaseLabel: string | null;
}

export function formatCny(price: number): string {
  return String(Math.round(price * 100) / 100);
}

export function buildCardVM(item: ZsourcingItem): ZsourcingCardVM {
  const raw = item.raw ?? {};
  const rawTrans = typeof raw.subjectTrans === 'string' && raw.subjectTrans.trim() ? raw.subjectTrans.trim() : null;
  const price = item.priceCny ?? item.consignPrice;
  const moq = item.moq ?? (item.quantityBegin !== null && item.quantityBegin !== undefined ? item.quantityBegin : null);
  const sold = item.salesOrderCount ?? item.salesQuantity;
  const estimated = item.estimatedSalesAmount;
  const zhTitle = item.title ?? null;
  // العنوان المترجم من المزوّد أولى (أمر المالك: «الترجمة مش موجودة») — والصيني ثانوياً،
  // ثم التنظيف (أمر 05/12: قصّ 60–80 حرفاً وحذف الحشو المكرر) — تنظيف عرض لا بيانات.
  const title = normalizeTitle(rawTrans ?? zhTitle ?? item.offerId);
  const repurchase = typeof raw.repurchaseRate === 'string' && raw.repurchaseRate.trim() ? raw.repurchaseRate.trim() : item.repurchaseRate;
  return {
    offerId: item.offerId,
    title,
    titleZh: zhTitle && zhTitle !== title ? zhTitle : null,
    description: rawTrans,
    descriptionFromProvider: rawTrans !== null,
    gallery: itemImages(item),
    priceCny: price,
    priceLabel: price !== null ? `¥${formatCny(price)}` : null,
    moqLabel: moq !== null && moq !== undefined && moq !== '' ? String(moq) : null,
    supplier: item.supplier,
    productUrl: item.productUrl ?? (typeof raw.asinUrl === 'string' ? raw.asinUrl : null),
    soldCountLabel: sold !== null && sold !== undefined ? String(sold) : null,
    unit: item.unit,
    deliveryTime: item.deliveryTime,
    estimatedSalesLabel: estimated !== null && estimated !== undefined ? formatCny(estimated) : null,
    availableDate: item.availableDate,
    shopUrl: item.shopUrl ?? (typeof raw.shopUrl === 'string' ? raw.shopUrl : null),
    repurchaseLabel: repurchase ?? null,
  };
}

/**
 * عنوان مقروء (أمر المالك 05/12: «قصّ العناوين الطويلة جداً... وحذف الكلمات التسويقية المكررة»):
 * الشرائح المتطابقة تُدمج (فاصل ومسافة) ثم يُقصّ على 80 حرفاً على حدود كلمة — عرض فقط،
 * لا تُعدَّل البيانات (السلة ترسل العنوان المقصوص للعرض وحده).
 */
export const TITLE_MAX_CHARS = 80;
export function normalizeTitle(raw: string, maxChars = TITLE_MAX_CHARS): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return '';
  // تقسيم لشرائح بفواصل التسويق الشائعة، ودمج المتكرر (حالة حساسة-الشكل).
  const segments = text.split(/[|｜/／,，;；•·]+/).map((piece) => piece.trim()).filter(Boolean);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const segment of segments) {
    const key = segment.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(segment);
  }
  // داخل الشريحة: كلمات متتالية متكررة تُدمج أيضاً (новый новый новый ⇒ جديد).
  const deduped = unique
    .map((segment) => {
      const words = segment.split(' ');
      const out: string[] = [];
      for (const word of words) {
        if (out.length && out[out.length - 1].toLowerCase() === word.toLowerCase()) continue;
        out.push(word);
      }
      return out.join(' ');
    })
    .join(' · ');
  if (deduped.length <= maxChars) return deduped;
  const cut = deduped.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > maxChars * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/** مجموعة ألوان؟ — خياراتها تحمل صوراً (سواتشات) حكم العرض؛ المقاسات/الأنواع بلا صور. */
export function isColorGroup(group: ZsourcingVariantGroup): boolean {
  return group.options.some((option) => option.image);
}

/** مجموع القطع من عدّادات المقاسات (طلب عدة مقاسات في نفس الطلب — B2B). */
export function sumPieces(pieces: Record<string, number>): number {
  return Object.values(pieces).reduce((sum, value) => sum + (Number.isFinite(value) && value > 0 ? value : 0), 0);
}

/** مجموع القطع عبر الألوان — العدّادات لكل مقاس داخل كل لون (أمر 05/12: B2B). */
export function sumNestedPieces(counts: Record<string, Record<string, number>>): number {
  return Object.values(counts).reduce((total, perColor) => total + sumPieces(perColor), 0);
}

/** تسمية المقاسات المختارة للسلة: «L:2 · XL:3» — الغائب غائب. */
export function piecesLabel(pieces: Record<string, number>): string {
  return Object.entries(pieces)
    .filter(([, value]) => Number.isFinite(value) && value > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, value]) => `${label}:${value}`)
    .join(' · ');
}

/** سعر الوحدة عند كمية معيّنة من الشرائح الحقيقية — بلا شريحة ⇒ fallback أو null. */
export function unitPriceFor(quantity: number, tiers: ZsourcingTier[], fallbackPrice: number | null): number | null {
  let matched: number | null = null;
  for (const tier of [...tiers].sort((a, b) => a.min - b.min)) {
    if (quantity >= tier.min && (tier.max === null || quantity <= tier.max)) {
      matched = tier.price;
      break;
    }
  }
  if (matched !== null) return matched;
  if (tiers.length === 0) return fallbackPrice;
  // خارج كل الشرائح (أقل من أدنى شريحة مثلاً) ⇒ سعر أول شريحة (الجملة الابتدائية).
  return [...tiers].sort((a, b) => a.min - b.min)[0]?.price ?? fallbackPrice;
}

export function moqFromView(view: ZsourcingDetailView): number | null {
  const firstTier = [...view.tiers].sort((a, b) => a.min - b.min)[0];
  return firstTier ? firstTier.min : null;
}

export function quantityWarning(quantity: number, moq: number | null): boolean {
  return moq !== null && quantity < moq;
}

/** رسالة الفشل الصادقة — كود الخادم يُترجم بلغة المستخدم، والغريب يُعلَن بكوده. */
export type ZsourcingFailure =
  | { kind: 'notConfigured' }
  | { kind: 'rateLimit' }
  | { kind: 'queryTooLong' }
  | { kind: 'imageFormat' }
  | { kind: 'generic'; code: string; providerCode?: string; message?: string };

export function mapZsourcingFailure(error: unknown): ZsourcingFailure {
  const record = typeof error === 'object' && error !== null ? error as Record<string, unknown> : {};
  const code = typeof record.code === 'string' ? record.code : '';
  const providerCode = typeof record.providerCode === 'string' && record.providerCode ? record.providerCode : undefined;
  const message = typeof record.message === 'string' && record.message.trim() && record.message !== code ? record.message.trim() : undefined;
  if (code === 'ZS_NEXSCOPE_NOT_CONFIGURED') return { kind: 'notConfigured' };
  if (code === 'ZS_NEXSCOPE_RATE_LIMIT') return { kind: 'rateLimit' };
  if (code === 'ZS_QUERY_TOO_LONG') return { kind: 'queryTooLong' };
  if (code === 'ZS_IMAGE_FORMAT_UNSUPPORTED') return { kind: 'imageFormat' };
  return { kind: 'generic', code: code || 'ZS_UNKNOWN', providerCode, message };
}

/** SKU المختار من مجموعات الخيارات — تحديث الصورة/السعر عندما توفر البيانات ذلك (الأمر §6). */
export function selectedVariantState(
  view: ZsourcingDetailView,
  selection: Record<string, string>,
): { image: string | null; price: number | null } {
  let image: string | null = null;
  let price: number | null = null;
  for (const group of view.variants) {
    const label = selection[group.name];
    if (!label) continue;
    const option = group.options.find((candidate) => candidate.label === label);
    if (!option) continue;
    if (option.image && !image) image = option.image;
    if (option.price !== null && price === null) price = option.price;
  }
  return { image, price };
}

/**
 * قلع وسوم HTML احتياطياً عند العرض (الخادم ينظّف أصلاً — هذا حزام أمان
 * لعروض قديمة مخبأة): وسوم تُقلع وكيانات تُفك وطول يُقصّ عند 800 حرف.
 */
export function stripHtml(html: string, maxChars = 800): string {
  const entities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
  const text = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => entities[entity] ?? entity)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
  if (!text) return '';
  return text.length > maxChars ? `${text.slice(0, maxChars).trimEnd()}…` : text;
}

/* ═══════════ V3 (اعتماد المالك 29/11: هوية v3 كاملة) ═══════════ */

/**
 * نسبة العرض للبطاقة — إيقاع Masonry (Pinterest) كما في النموذج المعتمد.
 * هذه قيمة **عرضية للإيقاع البصري مشتقّة بثبات من offerId — ليست بيانات
 * منتج**: نفس العرض يعطي نفس النسبة دائماً حتى لا تقفز البطاقة عند إعادة
 * البحث. المدى [0.72, 1.12] هو المدى المعتمد في النموذج v3 (حكم الوكيل:
 * تفاوت معتدل لطيف — السقف الموصى به 0.62–1.15).
 */
export function zsLayoutRatio(offerId: string): number {
  let hash = 0;
  for (let index = 0; index < offerId.length; index += 1) {
    hash = (hash * 31 + offerId.charCodeAt(index)) >>> 0;
  }
  const RATIO_MIN = 0.72;
  const RATIO_SPAN = 0.4; // [0.72, 1.12]
  return Math.round((RATIO_MIN + ((hash % 1000) / 1000) * RATIO_SPAN) * 100) / 100;
}

/**
 * توزيع Masonry الحقيقي: كل بطاقة تذهب إلى **العمود الأقصر** (نموذج v3
 * المعتمد — place()). الارتفاع المقدّر = نسبة الصورة + كتلة متن البطاقة
 * الثابتة. دالة نقية — قابلة للاختبار بلا RN.
 */
export function masonryBalance<T>(items: T[], columns: number, ratioOf: (item: T) => number): T[][] {
  const buckets: T[][] = Array.from({ length: Math.max(1, columns) }, () => []);
  const heights = new Array(buckets.length).fill(0);
  const BODY_WEIGHT = 1.18; // كتلة متن البطاقة (عنوان+سعر+meta+مورّد) بالنسبة لارتفاع الصورة.
  for (const item of items) {
    let shortest = 0;
    for (let index = 1; index < heights.length; index += 1) {
      if (heights[index] < heights[shortest]) shortest = index;
    }
    buckets[shortest].push(item);
    heights[shortest] += ratioOf(item) + BODY_WEIGHT;
  }
  return buckets;
}

/** «≈ TND» بسعر الصرف المرجعي من الخادم — fx غائب ⇒ null (السطر يُخفى بصدق). */
export function tndApproxLabel(priceCny: number | null, tndPerCny: number | null): string | null {
  if (priceCny === null || tndPerCny === null || tndPerCny <= 0) return null;
  const value = priceCny * tndPerCny;
  return `≈ ${value.toFixed(1).replace('.', ',')} DT`;
}

/**
 * السعر النهائي بالدينار (أمر المالك 05/12: «الحريف يرى السعر النهائي بالدينار
 * التونسي فقط») — محوّلنا على سعر الصرف المرجعي من الخادم؛ fx غائب ⇒ null
 * (يُعلَن غياب السعر بصدق، لا سعر يوان معروضاً للحريف).
 */
export function tndPriceLabel(priceCny: number | null, tndPerCny: number | null): string | null {
  if (priceCny === null || tndPerCny === null || tndPerCny <= 0) return null;
  /* تنسيق يدوي — عقد format-money: toFixed(2) للوحدة النقدية حصراً. */
  const value = Math.round(priceCny * tndPerCny * 100) / 100;
  return `${String(value).replace('.', ',')} DT`;
}

/**
 * شارة التطابق للبطاقات (أمر المالك 05/12: «إن وجدت») — من حقول المزوّد
 * المرشّحة حصراً؛ لا حقل ⇒ لا شارة (الغائب غائب). 0–1 نسبة مباشرة، 1–100 مئوية.
 */
export function matchBadgeFromRaw(raw: Record<string, unknown> | null | undefined): { exact: boolean; value: number } | null {
  if (!raw) return null;
  const candidates = [raw.similarity, raw.matchScore, raw.matchRate, raw.match_rate, raw.similarScore, raw.similarityScore];
  for (const candidate of candidates) {
    const num = Number(candidate);
    if (!Number.isFinite(num) || num <= 0) continue;
    const fraction = num <= 1 ? num : num / 100;
    if (fraction > 1) continue;
    return { exact: fraction >= 0.9, value: fraction };
  }
  return null;
}

/** اختصار المبيعات: 12800 ⇒ «12.8k» (نمط v3) — عرض فقط لا بيانات جديدة. */
export function salesShort(count: number | null): string | null {
  if (count === null || !Number.isFinite(count) || count < 0) return null;
  if (count >= 1000) {
    const k = (count / 1000).toFixed(1).replace('.0', '');
    return `${k.replace('.', ',')}k`;
  }
  return String(count);
}
