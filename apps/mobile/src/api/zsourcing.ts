/**
 * Z Sourcing — عميل الـAPI (أمر المالك 28/11).
 *
 * التطبيق ما يعرفش المفتاح ولا Nexscope: كل شيء يمرّ من `/api/zsourcing/*`
 * (قاعدة الأمر: المفتاح على الخادم حصراً). النموذج موحّد من الخادم —
 * ما عندناش بنية Nexscope في الجهاز.
 */
import { apiSendData, type RequestOptions } from './client';
import { apiUploadFileData, type NativeUploadFile } from './nativeUpload';

export interface ZsourcingItem {
  offerId: string;
  title: string | null;
  productUrl: string | null;
  priceCny: number | null;
  consignPrice: number | null;
  currency: string | null;
  /** MOQ الموحّدة: صورة ترسل moq، البحث يرسل quantityBegin — الخادم وحّدهما. */
  moq: string | number | null;
  monthlySold: string | null;
  repurchaseRate: string | null;
  tradeScore: string | null;
  supplier: string | null;
  deliveryTime: string | null;
  quantityBegin: number | null;
  salesOrderCount: number | null;
  estimatedSalesAmount: number | null;
  salesQuantity: number | null;
  unit: string | null;
  levelName: string | null;
  /** مرصودة حيّاً في بحث الكلمات (شواهد 28/11) — تُعرض كما هي، والغائب غائب. */
  availableDate: string | null;
  shopUrl: string | null;
  raw: Record<string, unknown>;
}

export interface ZsourcingSearchPayload {
  products: ZsourcingItem[];
  /** العدد الكلي الموثّق من المزوّد — العدّاد الحي لورقة الفلاتر (غائب ⇒ null). */
  total?: number | null;
  /** سعر الصرف المرجعي المرفق بالاستجابة من الخادم. */
  fx?: ZsourcingFx;
  pageInfo: { pageIndex: number; pageSize: number; hasMore: boolean | null };
  endpointCalled: string;
  durationMs: number;
  /** كلمة البحث المستعملة فعلاً (كما ممرّت للمزوّد) + شفافية الأمر §4. */
  zhQueryUsed?: string;
  /** يبقى false دائماً — لا ترجمة عندنا (تصحيح المالك 28/11: لا AI في البحث). */
  translated?: boolean;
  /** الكلمة الممرّرة صينية؟ — تلميح شفافية للواجهة (الموثّق: صينية ≤50). */
  queryIsChinese?: boolean;
}

export interface ZsourcingTier { min: number; max: number | null; price: number | null }
export interface ZsourcingVariantOption { label: string; image: string | null; price: number | null }
export interface ZsourcingVariantGroup { name: string; options: ZsourcingVariantOption[] }
export interface ZsourcingDetailView {
  offerId: string;
  title: string;
  titleTranslation: string | null;
  /** وصف نظيف — الخادم قلّع وسوم HTML واستخرج صور الوصف إلى المعرض (28/11). */
  description: string | null;
  gallery: string[];
  /** جدول المواصفات من حقول المزوّد (productAttributes) — الغائب غائب. */
  attributes: { name: string; value: string }[];
  tiers: ZsourcingTier[];
  variants: ZsourcingVariantGroup[];
  supplier: { name: string | null; location: string | null; rating: string | null };
  soldOut: boolean | null;
  tradeScore: string | null;
  cargoNumber: string | null;
  categoryPath: string | null;
  productUrl: string | null;
  startingPrice: number | null;
  saleInfoRaw: Record<string, unknown> | null;
  shippingRaw: Record<string, unknown> | null;
}
export interface ZsourcingItemPayload { offerId: string; detail: Record<string, unknown>; view: ZsourcingDetailView; fx?: ZsourcingFx }

/** سعر الصرف المرجعي من الخادم (pricing_config عبر مزوّد الصرف الحي — قرار المالك 29/11). */
export interface ZsourcingFx { tndPerCny: number | null; source: 'pricing_config' | 'absent'; fetchedAt: string | null }

export interface ZsourcingSearchInput {
  query: string;
  pageIndex?: number;
  pageSize?: number;
  /** موثّقة رسمياً فقط — ما فماش فلتر خيالي (الأمر §4). */
  sortField?: 'price' | 'saleCount30d' | 'orderCount30d';
  sortType?: 'asc' | 'desc';
  priceStartCny?: number;
  priceEndCny?: number;
  moqStart?: number;
  moqEnd?: number;
  /** الموثّق beginSaleCount — حدّ أدنى للمبيعات (ورقة الفلاتر). */
  saleCountMin?: number;
}

export async function searchZsourcing(input: ZsourcingSearchInput, options?: RequestOptions): Promise<ZsourcingSearchPayload> {
  return apiSendData<ZsourcingSearchPayload>('POST', '/api/zsourcing/search', {
    body: { query: input.query,
      ...(input.pageIndex ? { pageIndex: input.pageIndex } : {}),
      ...(input.pageSize ? { pageSize: input.pageSize } : {}),
      ...(input.sortField ? { sortField: input.sortField } : {}),
      ...(input.sortType ? { sortType: input.sortType } : {}),
      ...(input.priceStartCny !== undefined ? { priceStartCny: input.priceStartCny } : {}),
      ...(input.priceEndCny !== undefined ? { priceEndCny: input.priceEndCny } : {}),
      ...(input.moqEnd !== undefined ? { moqEnd: input.moqEnd } : {}),
    },
    ...options,
  });
}

export async function searchZsourcingImage(file: NativeUploadFile, options?: RequestOptions): Promise<ZsourcingSearchPayload> {
  return apiUploadFileData<ZsourcingSearchPayload>('/api/zsourcing/image', 'image', file, options);
}

/**
 * بحث الصورة برابط عام (الموثّق بالتناوب: imageUrl|imageBase64|imageId) —
 * يُستعمل لزر «بحث مشابه» على صور المعرض بلا رفع ملف جديد.
 */
export async function searchZsourcingImageUrl(imageUrl: string, options?: RequestOptions): Promise<ZsourcingSearchPayload> {
  return apiSendData<ZsourcingSearchPayload>('POST', '/api/zsourcing/image', { body: { imageUrl }, ...options });
}

export async function fetchZsourcingItem(offerId: string, options?: RequestOptions): Promise<ZsourcingItemPayload> {
  return apiSendData<ZsourcingItemPayload>('POST', '/api/zsourcing/item', { body: { offerId }, ...options });
}
