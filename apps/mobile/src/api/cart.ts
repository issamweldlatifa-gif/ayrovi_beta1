/**
 * سلّة ZAYROVI — العميل (مرحلة P5، الشريحة 1).
 *
 * هذي **سلّة الشراء** الوحيدة: كل السطور تجي هنا، ومنها يتكوّن الطلب.
 *
 * ملاحظات عقد صريحة (مقروءة من الخادم، موش مُفترضة):
 *  • ردود `/api/cart/items` **موش** مغلّفة بـ`data`: الحقول في الجذر مع `success`
 *    ⇒ `apiGetEnvelope` / `apiSendEnvelope`.
 *  • `x-session-id` إلزامي على القراءة والكتابة (معرّف الجلسة المحلي للزائر).
 *  • المجموع في الخادم = **المنتوجات + التوصيل**: `totalTND = goods + deliveryTND`.
 *    لهذا نكتبو «مجموع المنتوجات» = `totalTND - deliveryTND` (طرح أرقام الخادم،
 *    موش حساب جديد في الجهاز).
 *  • `priceTrust` يحكم: `STALE` يعني التسعير فات وقتو والخادم يرفض الطلب
 *    (`PRICE_VERIFICATION_REQUIRED`) — نقولوها قبل الضغطة، موش بعدها.
 */
import { ApiError } from './errors';
import { apiGetEnvelope, apiSendEnvelope, type RequestOptions } from './client';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;
const round = (value: number): number => Math.round(value * 1000) / 1000;
const malformed = (what: string): ApiError => new ApiError('malformed', `Réponse panier illisible : ${what}`);

/** حالة الثقة في سعر السطر — قرار الخادم، موش تقدير الجهاز. */
export type ZayroviPriceTrust = 'FRESH' | 'MANUAL' | 'STALE';

export interface ZayroviCartLine {
  id: string;
  store: string;
  title: string;
  imageUrl: string;
  sourceUrl: string;
  sourcePrice: number;
  sourceCurrency: string;
  quantity: number;
  /** الاختيار المعروض (مقاس/لون) — كما بعثناه، بلا إعادة صياغة. */
  variant: string;
  requestedSize?: string;
  requestedColor?: string;
  customerNote: string;
  priceVerificationStatus: 'VERIFIED' | 'PENDING_MANUAL';
  /** `''` = الخادم ما قالش (نسخة قديمة من السطر) — ما نخمّنوش. */
  priceTrust: ZayroviPriceTrust | '';
  priceTrustReason: string;
  priceTrustExpiresAt: string;
  availability: string;
  availabilityReason: string;
  lineTotalTND: number | null;
  originalLineTotalTND: number | null;
  promoLabel: string;
  discountTND: number | null;
  updatedAt: string;
}

export interface ZayroviCart {
  sessionId: string;
  serverNow: string;
  items: ZayroviCartLine[];
  /** مجموع القطع (موش عدد السطور). */
  units: number;
  productSubtotalTND: number;
  deliveryTND: number;
  totalTND: number;
  /** السطور اللّي توقف الطلب — بمعرّفها، والسبب يتقرا من السطر. */
  blockedIds: string[];
}

export function parseZayroviCartLine(payload: unknown): ZayroviCartLine {
  if (!isRecord(payload) || !str(payload.id)) throw malformed('ligne');
  const trust = str(payload.priceTrust);
  const promo = isRecord(payload.promo) ? payload.promo : null;
  const availability = str(payload.availability);
  return {
    id: str(payload.id),
    store: str(payload.store),
    title: str(payload.title),
    imageUrl: str(payload.imageUrl),
    sourceUrl: str(payload.sourceUrl),
    sourcePrice: num(payload.sourcePrice) ?? 0,
    sourceCurrency: str(payload.sourceCurrency).toUpperCase(),
    quantity: num(payload.quantity) ?? 1,
    variant: str(payload.requestedSize) || str(payload.requestedColor) || str(payload.variant),
    requestedSize: str(payload.requestedSize),
    requestedColor: str(payload.requestedColor),
    customerNote: str(payload.customerNote),
    priceVerificationStatus: payload.priceVerificationStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING_MANUAL',
    priceTrust: trust === 'FRESH' || trust === 'MANUAL' || trust === 'STALE' ? trust : '',
    priceTrustReason: str(payload.priceTrustReason),
    priceTrustExpiresAt: str(payload.priceTrustExpiresAt),
    availability,
    availabilityReason: str(payload.availabilityReason),
    lineTotalTND: num(payload.lineTotalTND),
    originalLineTotalTND: num(payload.originalLineTotalTND),
    promoLabel: promo ? str(promo.label) : '',
    discountTND: promo ? num(promo.discountTND) : null,
    updatedAt: str(payload.updatedAt),
  };
}

export function parseZayroviCart(payload: unknown): ZayroviCart {
  if (!isRecord(payload) || !Array.isArray(payload.items)) throw malformed('panier');
  const items = payload.items.map(parseZayroviCartLine);
  const deliveryTND = num(payload.deliveryTND) ?? 0;
  const totalTND = num(payload.totalTND) ?? 0;
  return {
    sessionId: str(payload.sessionId),
    serverNow: str(payload.serverNow),
    items,
    units: num(payload.totalItemsCount) ?? items.reduce((sum, line) => sum + line.quantity, 0),
    // المجموع متاع الخادم يشمل التوصيل: نرجّعو المنتوجات كيما هو معروف في الخادم.
    productSubtotalTND: round(Math.max(0, totalTND - deliveryTND)),
    deliveryTND,
    totalTND,
    blockedIds: items.filter((line) => line.priceTrust === 'STALE').map((line) => line.id),
  };
}

/** `GET /api/cart/items` — السلّة كاملة بلا أي حساب في الجهاز. */
export async function fetchZayroviCart(
  options: RequestOptions & { sessionId: string },
): Promise<ZayroviCart> {
  const payload = await apiGetEnvelope<unknown>('/api/cart/items', {
    signal: options.signal,
    timeoutMs: options.timeoutMs,
    headers: { 'x-session-id': options.sessionId, ...(options.headers ?? {}) },
  });
  return parseZayroviCart(payload);
}

/**
 * `PATCH /api/cart/items/:id` — الكمية **مطلقة** (0 = حذف في نفس المسار).
 * ما نبعثوش كمية نسبية: الجهاز ما يعرفش الحالة الحقيقية في الخادم.
 */
export async function updateZayroviCartQuantity(
  input: { itemId: string; quantity: number; sessionId: string },
  options: RequestOptions = {},
): Promise<{ itemId: string; quantity: number }> {
  // ما نقصّوش الكسر بصمت: 2.5 موش «2»، هي طلب غالط يتقال قبل الشبكة.
  const quantity = input.quantity;
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
    throw new ApiError('malformed', 'Quantité invalide (entier 0..99).');
  }
  const payload = await apiSendEnvelope<Record<string, unknown>>('PATCH', `/api/cart/items/${encodeURIComponent(input.itemId)}`, {
    body: { quantity },
    headers: { 'x-session-id': input.sessionId, ...(options.headers ?? {}) },
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  });
  const line = isRecord(payload.cartItem) ? payload.cartItem : null;
  if (!line || !str(line.id)) throw malformed('ligne mise à jour');
  return { itemId: str(line.id), quantity: num(line.quantity) ?? quantity };
}

/** `DELETE /api/cart/items/:id` — `removed:true` وإلا عقد مكسور. */
/**
 * إضافة منتوج **كتالوج** للسلّة — بـ`productId` فقط.
 *
 * لماذا مسار مخصّص (`/api/cart/catalog`): المسار العام يعيد حساب السعر من
 * `sourcePrice`، بينما منتوج الكتالوج عندو `final_price` منشور من المتجر.
 * إعادة الحساب تنتج **سعراً ثانياً** لنفس المنتوج — وهذا بالضبط اللي منعنا
 * «زيد للسلّة» في Q1. هنا: سعر واحد، هو سعر المتجر، `VERIFIED`.
 *
 * والرفض يُقرأ من الخادم (بلا سعر · نافد · منتوج موش موجود) ⇒ الشاشة تقول
 * السبب الحقيقي، موش «وقع خطأ».
 */
export interface CatalogCartResult {
  cartItemId: string;
  totalItemsCount: number;
  totalTND: number;
  deliveryTND: number;
}

export interface ExternalCartResult extends CatalogCartResult {
  /** Échéance inspectée dans la preuve signée de cette ligne Lens. */
  quoteExpiresAt: string;
  /** Horloge du serveur au moment de l'écriture, pour corriger l'affichage local. */
  serverNow: string;
}

export async function addCatalogToCart(input: {
  productId: string;
  /** معرّف جلسة الزائر — نفس اللي تقرا بيه شاشة السلّة. */
  sessionId: string;
  quantity?: number;
  requestedSize?: string;
  requestedColor?: string;
  customerNote?: string;
}, options: RequestOptions = {}): Promise<CatalogCartResult> {
  // `x-session-id` إلزامي على الكتابة (`requireSessionId` في الخادم): بلاه الخادم يرد 400
  // «Session client invalide ou absente.» قبل ما يقرا المنتوج — كان هذا حال زر «زيد للسلّة»
  // في صفحة المنتوج. وبنفس المعرّف، السطر يظهر في السلّة اللي تقرا بـ`fetchZayroviCart`.
  const payload = await apiSendEnvelope<Record<string, unknown>>('POST', '/api/cart/catalog', {
    ...options,
    headers: { 'x-session-id': input.sessionId, ...(options.headers ?? {}) },
    body: {
      productId: input.productId,
      ...(input.quantity ? { quantity: input.quantity } : {}),
      ...(input.requestedSize ? { requestedSize: input.requestedSize } : {}),
      ...(input.requestedColor ? { requestedColor: input.requestedColor } : {}),
      ...(input.customerNote ? { customerNote: input.customerNote } : {}),
    },
  });
  const cartItem = isRecord(payload.cartItem) ? payload.cartItem : {};
  return {
    cartItemId: str(cartItem.id),
    totalItemsCount: num(payload.totalItemsCount) ?? 0,
    totalTND: num(payload.totalTND) ?? 0,
    deliveryTND: num(payload.deliveryTND) ?? 0,
  };
}

export async function removeZayroviCartItem(
  input: { itemId: string; sessionId: string },
  options: RequestOptions = {},
): Promise<void> {
  const payload = await apiSendEnvelope<Record<string, unknown>>('DELETE', `/api/cart/items/${encodeURIComponent(input.itemId)}`, {
    headers: { 'x-session-id': input.sessionId, ...(options.headers ?? {}) },
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  });
  if (payload.removed !== true) throw malformed('suppression');
}

/* ── البوابة: واش يوقف الطلب قبل ما نبداو ──────────────────────────────── */

export interface ZayroviCartReadiness {
  canCheckout: boolean;
  /** سطور يلزمها إعادة تحقّق من السعر قبل الطلب. */
  staleLines: ZayroviCartLine[];
  /** سبب واحد للعرض: التوصيل/الدفع يزيدو يتحقّقوا في شاشة الشراء. */
  blockReason: '' | 'EMPTY' | 'PRICE_VERIFICATION_REQUIRED';
}

/**
 * نفس قرار الخادم في `/api/checkout` (`verifyCartPriceTrust`) وأول شرط منّو:
 * **سلّة فارغة ما تولّدش طلباً**، وسطر `STALE` يوقف الطلب كامل بسببه.
 * هذي بوابة عرض فقط — الخادم يبقى هو الحاكم.
 */
export function zayroviCartReadiness(cart: ZayroviCart | null): ZayroviCartReadiness {
  if (!cart || cart.items.length === 0) return { canCheckout: false, staleLines: [], blockReason: 'EMPTY' };
  const staleLines = cart.items.filter((line) => line.priceTrust === 'STALE');
  if (staleLines.length) {
    return { canCheckout: false, staleLines, blockReason: 'PRICE_VERIFICATION_REQUIRED' };
  }
  return { canCheckout: true, staleLines: [], blockReason: '' };
}

/** رسالة السطر الموقوف — من كود الخادم، بلا تفسير مخترع. */
export const ZAYROVI_PRICE_TRUST_REASONS: Record<string, string> = {
  TOKEN_EXPIRED_OR_ALTERED: 'QUOTE_EXPIRED',
  TOKEN_MISSING: 'QUOTE_MISSING',
  MANUAL_REVIEW_PATH: 'MANUAL_REVIEW',
  TOKEN_VALID: 'FRESH',
  LEGACY_RECENT: 'FRESH',
};

/**
 * إضافة منتج من متجر خارجي (نتيجة Lens) إلى سلة Zayrovi: `POST /api/cart/items`.
 * الخادم يحكم على السعر والرمز والتوفر؛ الرفض يصل بكوده وسببه (400/409).
 */
export async function addExternalToCart(
  input: { payload: import('@/features/lens/productOrder').ExternalCartPayload; sessionId: string },
  options: RequestOptions = {},
): Promise<ExternalCartResult> {
  // `x-session-id` إلزامي على الكتابة: بلاه الخادم يرد 400 قبل أي تحقق.
  // المسار ZAYROVI: الحقول في الجذر مع `success` (بلا `data`) ⇒ الغلاف الكامل.
  const data = await apiSendEnvelope<Record<string, unknown>>('POST', '/api/cart/items', {
    ...options,
    headers: { 'x-session-id': input.sessionId, ...(options.headers ?? {}) },
    body: input.payload,
  });
  if (!isRecord(data) || data.success !== true) {
    throw new ApiError('malformed', 'Réponse panier illisible.');
  }
  const cartItem = isRecord(data.cartItem) ? data.cartItem : {};
  return {
    cartItemId: str(cartItem.id),
    totalItemsCount: num(data.totalItemsCount) ?? 0,
    totalTND: num(data.totalTND) ?? 0,
    deliveryTND: num(data.deliveryTND) ?? 0,
    quoteExpiresAt: str(data.quoteExpiresAt),
    serverNow: str(data.serverNow),
  };
}

/** حمولة نتيجة S Base — **عمداً بلا `priceVerificationStatus`/`priceToken`**:
 * الخادم يصنّفها `PENDING_MANUAL` (مراجعة يدوية) ويحسب `priceTND` بنفسه. */
export interface SbaseCartPayload {
  store: string;
  externalId: string | null;
  url: string;
  referenceUrl: string;
  title: string;
  imageUrl: string;
  sourcePrice: number;
  sourceCurrency: string;
  variant: string | null;
  requestedSize: string | null;
  requestedColor: string | null;
  customerNote: string;
  quantity: number;
}

/**
 * إضافة نتيجة S Base إلى سلّة Zayrovi (`POST /api/cart/items`, مسار Lens).
 * بلا quote موقّعة ⇒ `PENDING_MANUAL`؛ الخادم يرفض 400 صادق إذا محرّك التسعير
 * ما لقاش قواعد للعملة/الفئة — والكود يُعرض على البطاقة كما هو.
 */
export async function addSbaseToCart(
  input: { payload: SbaseCartPayload; sessionId: string; idempotencyKey?: string },
  options: RequestOptions = {},
): Promise<ExternalCartResult> {
  const data = await apiSendEnvelope<Record<string, unknown>>('POST', '/api/cart/items', {
    ...options,
    headers: { 'x-session-id': input.sessionId, ...(input.idempotencyKey ? { 'idempotency-key': input.idempotencyKey } : {}), ...(options.headers ?? {}) },
    body: input.payload,
  });
  if (!isRecord(data) || data.success !== true) {
    throw new ApiError('malformed', 'Réponse panier illisible.');
  }
  const cartItem = isRecord(data.cartItem) ? data.cartItem : {};
  return {
    cartItemId: str(cartItem.id),
    totalItemsCount: num(data.totalItemsCount) ?? 0,
    totalTND: num(data.totalTND) ?? 0,
    deliveryTND: num(data.deliveryTND) ?? 0,
    quoteExpiresAt: str(data.quoteExpiresAt),
    serverNow: str(data.serverNow),
  };
}

export interface CatalogueLookInput {
  lookId: string;
  editionNumber: number;
  requestId: string;
  selections: { productId: string; size: string; color: string; price: number }[];
}

export async function addCatalogLook(input: CatalogueLookInput, sessionId: string, options: RequestOptions = {}) {
  const payload = await apiSendEnvelope<Record<string, unknown>>('POST', '/api/cart/catalog/look', {
    ...options,
    headers: { 'x-session-id': sessionId, ...(options.headers ?? {}) },
    body: input,
  });
  const count = num(payload.addedCount);
  const total = num(payload.totalItemsCount);
  if (count !== input.selections.length || total == null || total < 0 || typeof payload.replay !== 'boolean') {
    throw new ApiError('malformed', 'Invalid look cart response');
  }
  return { addedCount: count, totalItemsCount: total, replay: payload.replay };
}
