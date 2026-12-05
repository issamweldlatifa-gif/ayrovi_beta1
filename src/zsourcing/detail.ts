/**
 * Z Sourcing — مُوحِّد التفاصيل: مرور Nexscope الخام → عرض موحّد.
 *
 * مفاتيح detail.product مرصودة **حيّاً** (شواهد CI 28/11 — run 46161147454):
 * skuList, saleInfo, shippingInfo, companyName, productImage, productAttributes,
 * subject, subjectTrans, description, offerId, tradeScore, soldOut, tags,
 * productCargoNumber, topCategoryId, thirdCategoryId, sellerOpenId, createDate…
 * مفاتيح داخل skuList/شرائح الأسعار مرشّحة من مخطط الوثائق و**تُثبَّت عند أول
 * عرض حي** — ما لم يوجد يبقى غائباً بصدق (لا اختراع أسعار ولا مواصفات).
 */
import type { ZSourcingProduct } from './types';

export interface ZsourcingTier { min: number; max: number | null; price: number | null }
export interface ZsourcingVariantOption { label: string; image: string | null; price: number | null; stock: number | null; skuId: string | null }
export interface ZsourcingVariantGroup { name: string; options: ZsourcingVariantOption[] }
export interface ZsourcingSupplierView { name: string | null; location: string | null; rating: string | null }
export interface ZsourcingSpecAttr { name: string; value: string }
export interface ZsourcingDetailView {
  offerId: string;
  title: string;
  /** ترجمة العنوان من المزوّد نفسه (subjectTrans — مرصودة حيّاً) — لا ترجمة عندنا. */
  titleTranslation: string | null;
  /** وصف نصّي نظيف — وسوم HTML تُقلَع وصور الوصف تنضم للمعرض (شكوى المالك 28/11). */
  description: string | null;
  gallery: string[];
  /** صور الوصف الطويلة من المصنع — تبويب مستقل (أمر المالك 05/12)؛ المعرض يبقى مدموجاً للهيرو. */
  descriptionImages: string[];
  /** جدول المواصفات من حقول المزوّد (productAttributes المرصودة) — الغائب غائب. */
  attributes: ZsourcingSpecAttr[];
  tiers: ZsourcingTier[];
  variants: ZsourcingVariantGroup[];
  /** تقدير الشحن من shippingRaw — مفاتيح مرشّحة حصراً؛ الغائب null (لا اختراع). */
  shippingEstimate: { cost: number | null; text: string | null };
  supplier: ZsourcingSupplierView;
  soldOut: boolean | null;
  tradeScore: string | null;
  cargoNumber: string | null;
  categoryPath: string | null;
  productUrl: string | null;
  /** سعر الابتداء: أدنى سعر حقيقي ظهر (شرائح أو sku أو سعر البحث) — أو null. */
  startingPrice: number | null;
  raw: Record<string, unknown>;
}

const HTTP_RE = /^https?:\/\//i;
const isFiniteNum = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
const firstNum = (...candidates: unknown[]): number | null => {
  for (const candidate of candidates) {
    if (isFiniteNum(candidate)) return candidate;
    const asNumber = Number(candidate);
    if (candidate !== null && candidate !== undefined && candidate !== '' && Number.isFinite(asNumber)) return asNumber;
  }
  return null;
};
const firstStr = (...candidates: unknown[]): string | null => {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
    if (isFiniteNum(candidate)) return String(candidate);
  }
  return null;
};

/** جمع الصور من أي شكل موثّق (نص/قائمة نصوص/قائمة كائنات) — بلا اختراع، وتكرار ممنوع (الأمر §5). */
export function collectImages(value: unknown): string[] {
  const out: string[] = [];
  const push = (candidate: unknown) => {
    if (typeof candidate === 'string' && HTTP_RE.test(candidate.trim()) && !out.includes(candidate.trim())) {
      out.push(candidate.trim());
    } else {
      const record = asRecord(candidate);
      const url = firstStr(record?.url, record?.image, record?.skuImage, record?.productImage);
      if (url && HTTP_RE.test(url) && !out.includes(url)) out.push(url);
    }
  };
  // الشكل الحي المرصود (run 46170606809): productImage كائن { images: [url, …] } — لا مصفوفة نصوص.
  const record = asRecord(value);
  if (record && Array.isArray(record.images)) return collectImages(record.images);
  if (typeof value === 'string') push(value);
  else if (Array.isArray(value)) value.forEach(push);
  return out;
}

function parseTiers(value: unknown): ZsourcingTier[] {
  if (!Array.isArray(value)) return [];
  const tiers: ZsourcingTier[] = [];
  for (const item of value) {
    const record = asRecord(item);
    if (!record) continue;
    const min = firstNum(record.beginAmount, record.begin, record.min, record.startQuantity);
    if (min === null) continue;
    const max = firstNum(record.endAmount, record.end, record.max);
    const price = firstNum(record.price, record.unitPrice, record.consignPrice);
    tiers.push({ min, max: max !== null && max >= min ? max : null, price });
  }
  return tiers.sort((a, b) => a.min - b.min);
}

function parseSkuList(value: unknown): { variants: ZsourcingVariantGroup[]; prices: number[]; images: string[] } {
  const variants = new Map<string, Map<string, ZsourcingVariantOption>>();
  const prices: number[] = [];
  const images: string[] = [];
  if (!Array.isArray(value)) return { variants: [], prices, images };
  for (const item of value) {
    const sku = asRecord(item);
    if (!sku) continue;
    const price = firstNum(sku.price, (asRecord(sku.priceInfo) ?? {}).price, sku.consignPrice);
    if (price !== null) prices.push(price);
    // المفتاح الحي المرصود: skuImageUrl (run 46170608809) — والمرشّحات الموثقة تبقى احتياطاً.
    const image = firstStr(sku.skuImageUrl, sku.skuImage, sku.image);
    if (image && HTTP_RE.test(image) && !images.includes(image)) images.push(image);
    const attrs = Array.isArray(sku.specAttrs ?? sku.attributes) ? (sku.specAttrs ?? sku.attributes) as unknown[] : [];
    for (const attr of attrs) {
      const attrRecord = asRecord(attr);
      if (!attrRecord) continue;
      // الحي: attributeId + valueTrans (وattributeName عند توفره) — attributeId يحفظ تمايز المحاور بلا خلط.
      const name = firstStr(attrRecord.attributeName, attrRecord.specName, attrRecord.name, attrRecord.propertyName, attrRecord.attributeId) ?? 'مواصفات';
      const label = firstStr(attrRecord.valueTrans, attrRecord.value, attrRecord.valueName, attrRecord.attributeValue);
      if (!label) continue;
      if (!variants.has(name)) variants.set(name, new Map());
      const bucket = variants.get(name)!;
      if (!bucket.has(label)) {
        // المخزون المتاح للخيار (الأمر 05/12: «إظهار المخزون المتاح») — مفاتيح المزوّد
        // المرشّحة حصراً؛ الغائب غائب (null) ولا يُخترع رقم.
        const stock = firstNum(sku.quantity, sku.stock, sku.inventory, sku.skuQuantity);
        // SKU ID من مفاتيح المزوّد المرشّحة حصراً — يصل مع الطلب إلى الفريق.
        const skuId = firstStr(sku.skuId, sku.skuID, sku.sku_id);
        bucket.set(label, { label, image: image && HTTP_RE.test(image) ? image : null, price, stock, skuId });
      }
    }
  }
  return {
    variants: [...variants.entries()].map(([name, options]) => ({ name, options: [...options.values()] })),
    prices,
    images,
  };
}

/*
 * تنظيف وصف HTML الخام (شكوى المالك 28/11: «صفحات فيه آلاف الكلمات وصور
 * غير مرتبة»): صور الوصف تُستخرَج إلى المعرض، والوسوم تُقلَع، والكيانات
 * تُفكَّ، والطول يُقصّ عند 800 حرف — نصّ مقروء فقط، بلا اختراع محتوى.
 */
const DESC_MAX_CHARS = 800;
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': ' ' };
export function extractDescriptionImages(html: string): string[] {
  const out: string[] = [];
  const re = /<img[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const url = match[1].trim();
    if (HTTP_RE.test(url) && !out.includes(url)) out.push(url);
    if (out.length >= 12) break; // سقف معقول لصور الوصف — الباقي زحام.
  }
  return out;
}
export function sanitizeDescription(html: string): string {
  const text = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
  if (!text) return '';
  return text.length > DESC_MAX_CHARS ? `${text.slice(0, DESC_MAX_CHARS).trimEnd()}…` : text;
}

/* جدول المواصفات من حقول المزوّد المرصودة: productAttributes حيّاً، والمرشّحات
 * الموثّقة تبقى احتياطاً — أشكال {name,value}|{attributeName,attributeValue}|{propName,propValue}. */
export function extractSpecAttributes(product: Record<string, unknown>): ZsourcingSpecAttr[] {
  const out: ZsourcingSpecAttr[] = [];
  const seen = new Set<string>();
  for (const key of ['productAttributes', 'attributes', 'props', 'propList']) {
    const list = product[key];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const attr = asRecord(item);
      if (!attr) continue;
      const name = firstStr(attr.name, attr.attributeName, attr.propName, attr.attrName);
      const value = firstStr(attr.value, attr.attributeValue, attr.propValue, attr.attrValue, attr.valueTrans);
      if (!name || !value) continue;
      const dedupeKey = `${name}=${value}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      out.push({ name, value });
      if (out.length >= 30) return out; // سقف جدول المواصفات — قراءة لا كتابة.
    }
  }
  return out;
}

export function normalizeZsourcingDetail(detail: Record<string, unknown>, offerId: string): ZSourcingDetailViewShape {
  const product = asRecord(detail.product) ?? detail;
  const gallery = collectImages(product.productImage);
  const sku = parseSkuList(product.skuList);
  const shippingRaw = asRecord(product.shippingInfo) ?? null;
  const saleInfo = asRecord(product.saleInfo);
  // الوصف الخام للمزوّد HTML غالباً — صوره للمعرض والنصّ نظيف مقصوص (شكوى المالك).
  const rawDescription = firstStr(product.description) ?? '';
  const descriptionImages = rawDescription ? extractDescriptionImages(rawDescription) : [];
  const description = rawDescription ? sanitizeDescription(rawDescription) || null : null;
  // الشكل الحي المرصود (run 46171110725): الشرائح الرسمية للمزوّد في saleInfo.priceRanges
  // بصيغة {startQuantity, price} — وعند غيابها كلياً تُشتق من أسعار skuList المميزة
  // (حقول المزوّد نفسها). min=1 في الاشتقاق دلالة عرض مطابقة لـstartQuantity=1 المرصودة
  // من المزوّد نفسه — لا حدّ كمية مُختلَع.
  const directTiers = parseTiers(product.priceRanges ?? product.priceRangesList ?? product.quantityRanges);
  const saleTiers = directTiers.length ? [] : parseTiers(saleInfo?.priceRanges);
  const tiers = directTiers.length
    ? directTiers
    : saleTiers.length
      ? saleTiers
      : [...new Set(sku.prices)].sort((a, b) => a - b).slice(0, 8).map((price) => ({ min: 1, max: null, price }));
  const searchRow = asRecord(product);
  const startingPrice = tiers[0]?.price
    ?? (sku.prices.length ? Math.min(...sku.prices) : null)
    ?? firstNum(product.price, product.consignPrice);
  const category = [product.topCategoryId, product.thirdCategoryId].filter(Boolean).join(' / ') || null;
  return {
    offerId: firstStr(product.offerId) ?? offerId,
    title: firstStr(product.subject) ?? offerId,
    titleTranslation: firstStr(product.subjectTrans),
    description,
    gallery: sku.images
      .reduce((all, image) => (all.includes(image) ? all : [...all, image]), [...gallery, ...descriptionImages]),
    attributes: extractSpecAttributes(product),
    descriptionImages,
    tiers,
    variants: sku.variants,
    supplier: {
      name: firstStr(product.companyName),
      location: firstStr(product.companyAddress, product.address),
      rating: firstStr(product.tradeScore),
    },
    shippingEstimate: (() => {
      const keys = ['freight', 'freightAmount', 'shippingCost', 'shippingFee', 'expressFee', 'logisticsAmount'];
      let cost: number | null = null;
      for (const key of keys) { cost = firstNum(shippingRaw?.[key]); if (cost !== null) break; }
      const text = firstStr(shippingRaw?.company, shippingRaw?.logisticsCompany, shippingRaw?.description, shippingRaw?.mode);
      return { cost, text };
    })(),
    soldOut: typeof product.soldOut === 'boolean' ? product.soldOut : null,
    tradeScore: firstStr(product.tradeScore),
    cargoNumber: firstStr(product.productCargoNumber),
    categoryPath: category,
    productUrl: firstStr(product.productUrl) ?? `https://detail.1688.com/offer/${offerId}.html`,
    startingPrice,
    saleInfoRaw: saleInfo,
    shippingRaw,
  };
}

export interface ZSourcingDetailViewShape {
  offerId: string;
  title: string;
  titleTranslation: string | null;
  description: string | null;
  gallery: string[];
  descriptionImages: string[];
  attributes: ZsourcingSpecAttr[];
  tiers: ZsourcingTier[];
  variants: ZsourcingVariantGroup[];
  /** تقدير الشحن من shippingRaw — مفاتيح مرشّحة حصراً؛ الغائب null (لا اختراع). */
  shippingEstimate: { cost: number | null; text: string | null };
  supplier: ZsourcingSupplierView;
  soldOut: boolean | null;
  tradeScore: string | null;
  cargoNumber: string | null;
  categoryPath: string | null;
  productUrl: string | null;
  startingPrice: number | null;
  saleInfoRaw: Record<string, unknown> | null;
  shippingRaw: Record<string, unknown> | null;
}

/** إعادة تصدير النمط الكامل للاستعمال في المسارات. */
export type ZsourcingView = ZSourcingDetailViewShape;
export type { ZSourcingProduct };
