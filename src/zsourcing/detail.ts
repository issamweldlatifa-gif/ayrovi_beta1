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
export interface ZsourcingVariantOption { label: string; image: string | null; price: number | null }
export interface ZsourcingVariantGroup { name: string; options: ZsourcingVariantOption[] }
export interface ZsourcingSupplierView { name: string | null; location: string | null; rating: string | null }
export interface ZsourcingDetailView {
  offerId: string;
  title: string;
  /** ترجمة العنوان من المزوّد نفسه (subjectTrans — مرصودة حيّاً) — لا ترجمة عندنا. */
  titleTranslation: string | null;
  description: string | null;
  gallery: string[];
  tiers: ZsourcingTier[];
  variants: ZsourcingVariantGroup[];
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
        bucket.set(label, { label, image: image && HTTP_RE.test(image) ? image : null, price });
      }
    }
  }
  return {
    variants: [...variants.entries()].map(([name, options]) => ({ name, options: [...options.values()] })),
    prices,
    images,
  };
}

export function normalizeZsourcingDetail(detail: Record<string, unknown>, offerId: string): ZSourcingDetailViewShape {
  const product = asRecord(detail.product) ?? detail;
  const gallery = collectImages(product.productImage);
  const sku = parseSkuList(product.skuList);
  const saleInfo = asRecord(product.saleInfo);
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
    description: firstStr(product.description),
    gallery: sku.images.reduce((all, image) => (all.includes(image) ? all : [...all, image]), gallery),
    tiers,
    variants: sku.variants,
    supplier: {
      name: firstStr(product.companyName),
      location: firstStr(product.companyAddress, product.address),
      rating: firstStr(product.tradeScore),
    },
    soldOut: typeof product.soldOut === 'boolean' ? product.soldOut : null,
    tradeScore: firstStr(product.tradeScore),
    cargoNumber: firstStr(product.productCargoNumber),
    categoryPath: category,
    productUrl: firstStr(product.productUrl) ?? `https://detail.1688.com/offer/${offerId}.html`,
    startingPrice,
    saleInfoRaw: saleInfo,
    shippingRaw: asRecord(product.shippingInfo) ?? null,
  };
}

export interface ZSourcingDetailViewShape {
  offerId: string;
  title: string;
  titleTranslation: string | null;
  description: string | null;
  gallery: string[];
  tiers: ZsourcingTier[];
  variants: ZsourcingVariantGroup[];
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
