/**
 * Z Sourcing — سلة التوريد (أمر المالك §7): **سلّة مستقلة** لا تخلط بسلة
 * Shopping Direct المرتبطة بـAYWEBS. كل سطر يحتفظ بحقول الأمر كاملة.
 *
 * التخزين محلي (جهاز) في هذه المرحلة: التخزين الخادمي للطلبات يحتاج جدولاً
 * جديداً — قرار مالك بقاعدة 11 (لا تغيير بنية قاعدة البيانات دون مراجعة).
 * حالة الطلب: DRAFT ثم PENDING_REVIEW — وليس شراء نهائياً ولا قبولاً من المورّد.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const ZSOURCING_CART_KEY = 'zayrovi.zsourcing.cart';
export const ZSOURCING_REQUESTS_KEY = 'zayrovi.zsourcing.requests';

export interface ZsourcingCartLine {
  lineId: string;
  offerId: string;
  title: string;
  imageUrl: string | null;
  productUrl: string | null;
  supplier: string | null;
  /** الاختيار المعروض كما هو — بلا إعادة صياغة. */
  variantLabel: string;
  color: string | null;
  size: string | null;
  quantity: number;
  moq: number | null;
  unitPriceCny: number | null;
  lineTotalCny: number | null;
  /** SKU ID وصورة المتغير — للشراء اليدوي دون خطأ (أمر المالك 05/12). */
  skuId: string | null;
  variantImage: string | null;
  currency: 'CNY';
  addedAt: number;
  /** إعادة التحقق قبل الطلب (الأمر §7) — الخادم يقرّر، الجهاز يعرض. */
  verification: 'PENDING' | 'FRESH' | 'STALE' | 'UNAVAILABLE';
  verificationNote: string;
  lastVerifiedAt: number | null;
}

export interface ZsourcingRequest {
  requestId: string;
  status: 'DRAFT' | 'PENDING_REVIEW' | 'SUBMITTED';
  lines: ZsourcingCartLine[];
  note: string;
  createdAt: number;
  updatedAt: number;
  /** لحظة وصول الطلب للفريق (تكامل CRM — أمر المالك 05/12)؛ غائب ⇒ null. */
  submittedAt: number | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function sanitizeLine(value: unknown): ZsourcingCartLine | null {
  if (!isRecord(value)) return null;
  const record = value as Record<string, unknown>;
  const lineId = typeof record.lineId === 'string' ? record.lineId : '';
  const offerId = typeof record.offerId === 'string' ? record.offerId : '';
  const title = typeof record.title === 'string' ? record.title : '';
  const quantity = typeof record.quantity === 'number' && Number.isFinite(record.quantity) ? record.quantity : 0;
  if (!lineId || !offerId || quantity <= 0) return null;
  const str = (key: string): string | null => (typeof record[key] === 'string' && record[key] !== '' ? record[key] as string : null);
  const numOr = (key: string, fallback: number | null): number | null =>
    typeof record[key] === 'number' && Number.isFinite(record[key]) ? record[key] as number : fallback;
  return {
    lineId,
    offerId,
    title,
    imageUrl: str('imageUrl'),
    productUrl: str('productUrl'),
    supplier: str('supplier'),
    variantLabel: typeof record.variantLabel === 'string' ? record.variantLabel : '',
    color: str('color'),
    size: str('size'),
    quantity,
    moq: numOr('moq', null),
    unitPriceCny: numOr('unitPriceCny', null),
    lineTotalCny: numOr('lineTotalCny', null),
    skuId: str('skuId'),
    variantImage: str('variantImage'),
    currency: 'CNY',
    addedAt: typeof record.addedAt === 'number' ? record.addedAt : 0,
    verification: record.verification === 'FRESH' || record.verification === 'STALE' || record.verification === 'UNAVAILABLE'
      ? record.verification
      : 'PENDING',
    verificationNote: typeof record.verificationNote === 'string' ? record.verificationNote : '',
    lastVerifiedAt: numOr('lastVerifiedAt', null),
  };
}

async function readJson(key: string): Promise<unknown[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeJson(key: string, value: unknown[]): Promise<void> {
  try { await AsyncStorage.setItem(key, JSON.stringify(value)); } catch { /* سلاسل التخزين المحلي لا توقف الاستعمال */ }
}

export async function readZsourcingCart(): Promise<ZsourcingCartLine[]> {
  return (await readJson(ZSOURCING_CART_KEY)).map(sanitizeLine).filter((line): line is ZsourcingCartLine => line !== null);
}

export function newLineId(): string {
  return `zs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface ZsourcingAddLine {
  offerId: string;
  title: string;
  imageUrl: string | null;
  productUrl: string | null;
  supplier: string | null;
  variantLabel: string;
  color: string | null;
  size: string | null;
  quantity: number;
  moq: number | null;
  unitPriceCny: number | null;
  skuId?: string | null;
  variantImage?: string | null;
}

export async function addZsourcingLine(input: ZsourcingAddLine): Promise<ZsourcingCartLine[]> {
  const lines = await readZsourcingCart();
  /*
   * دمج الأسطر المتطابقة (شكوى المالك 28/11: السلة تكرّر نفس المنتج): نفس
   * offerId + variantLabel + color + size ⇒ سطر واحد تزيد كميته — سعر المزوّد
   * الأحدث يُعتمد، والثقة تُعاد PENDING لأن السعر ربما تبدّل.
   */
  const sameIdentity = (line: ZsourcingCartLine): boolean =>
    line.offerId === input.offerId
    && line.variantLabel === input.variantLabel
    && (line.color ?? null) === (input.color ?? null)
    && (line.size ?? null) === (input.size ?? null);
  const existing = lines.find(sameIdentity);
  if (existing) {
    const quantity = existing.quantity + input.quantity;
    const next = lines.map((line) => (line === existing ? {
      ...line,
      quantity,
      unitPriceCny: input.unitPriceCny,
      lineTotalCny: input.unitPriceCny !== null ? Math.round(input.unitPriceCny * quantity * 100) / 100 : null,
      verification: 'PENDING' as const,
      verificationNote: '',
      lastVerifiedAt: null,
    } : line));
    await writeJson(ZSOURCING_CART_KEY, next);
    return next;
  }
  const line: ZsourcingCartLine = {
    ...input,
    lineId: newLineId(),
    lineTotalCny: input.unitPriceCny !== null ? Math.round(input.unitPriceCny * input.quantity * 100) / 100 : null,
    currency: 'CNY',
    addedAt: Date.now(),
    verification: 'PENDING',
    verificationNote: '',
    lastVerifiedAt: null,
    skuId: input.skuId ?? null,
    variantImage: input.variantImage ?? null,
  };
  const next = [...lines, line];
  await writeJson(ZSOURCING_CART_KEY, next);
  return next;
}

export async function updateZsourcingLine(lineId: string, patch: { quantity?: number; variantLabel?: string; color?: string | null; size?: string | null }): Promise<ZsourcingCartLine[]> {
  const lines = await readZsourcingCart();
  const next = lines.map((line) => {
    if (line.lineId !== lineId) return line;
    const quantity = patch.quantity !== undefined && patch.quantity > 0 ? patch.quantity : line.quantity;
    const unitPrice = line.unitPriceCny;
    return {
      ...line,
      quantity,
      ...(patch.variantLabel !== undefined ? { variantLabel: patch.variantLabel } : {}),
      ...(patch.color !== undefined ? { color: patch.color } : {}),
      ...(patch.size !== undefined ? { size: patch.size } : {}),
      lineTotalCny: unitPrice !== null ? Math.round(unitPrice * quantity * 100) / 100 : null,
      // الكمية/المواصفات تبدّلت ⇒ الثقة القديمة لا تصلح — نرجع PENDING بصدق.
      verification: 'PENDING' as const,
      verificationNote: '',
      lastVerifiedAt: null,
    };
  });
  await writeJson(ZSOURCING_CART_KEY, next);
  return next;
}

export async function removeZsourcingLine(lineId: string): Promise<ZsourcingCartLine[]> {
  const lines = await readZsourcingCart();
  const next = lines.filter((line) => line.lineId !== lineId);
  await writeJson(ZSOURCING_CART_KEY, next);
  return next;
}

export async function replaceZsourcingCart(lines: ZsourcingCartLine[]): Promise<void> {
  await writeJson(ZSOURCING_CART_KEY, lines);
}

export async function clearZsourcingCart(): Promise<void> {
  try { await AsyncStorage.removeItem(ZSOURCING_CART_KEY); } catch { /* best-effort */ }
}

export async function readZsourcingRequests(): Promise<ZsourcingRequest[]> {
  return (await readJson(ZSOURCING_REQUESTS_KEY)).map((value): ZsourcingRequest | null => {
    if (!isRecord(value)) return null;
    const record = value as Record<string, unknown>;
    const requestId = typeof record.requestId === 'string' ? record.requestId : '';
    if (!requestId) return null;
    const lines = Array.isArray(record.lines) ? record.lines.map(sanitizeLine).filter((line): line is ZsourcingCartLine => line !== null) : [];
    return {
      requestId,
      status: record.status === 'PENDING_REVIEW' ? 'PENDING_REVIEW' : record.status === 'SUBMITTED' ? 'SUBMITTED' : 'DRAFT',
      lines,
      note: typeof record.note === 'string' ? record.note : '',
      createdAt: typeof record.createdAt === 'number' ? record.createdAt : 0,
      updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : 0,
      submittedAt: typeof record.submittedAt === 'number' ? record.submittedAt : null,
    };
  }).filter((request): request is ZsourcingRequest => request !== null);
}

/** إنشاء الطلب: خروج من السلة إلى DRAFT — ليس شراء ولا قبول مورّد (الأمر §7). */
export async function createZsourcingRequest(note = ''): Promise<{ requests: ZsourcingRequest[]; request: ZsourcingRequest | null }> {
  const lines = await readZsourcingCart();
  if (lines.length === 0) return { requests: await readZsourcingRequests(), request: null };
  const request: ZsourcingRequest = {
    requestId: newLineId(),
    status: 'DRAFT',
    lines,
    note,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    submittedAt: null,
  };
  const requests = [...await readZsourcingRequests(), request];
  await writeJson(ZSOURCING_REQUESTS_KEY, requests);
  await clearZsourcingCart();
  return { requests, request };
}

/** وصل الطلب للفريق (CRM) — الحالة SUBMITTED مع ختم الزمن؛ محلياً فقط لا خداع. */
export async function markZsourcingRequestSubmitted(requestId: string): Promise<ZsourcingRequest[]> {
  const requests = await readZsourcingRequests();
  const next = requests.map((request) => request.requestId === requestId
    ? { ...request, status: 'SUBMITTED' as const, submittedAt: Date.now(), updatedAt: Date.now() }
    : request);
  await writeJson(ZSOURCING_REQUESTS_KEY, next);
  return next;
}

export async function markZsourcingRequestPendingReview(requestId: string): Promise<ZsourcingRequest[]> {
  const requests = await readZsourcingRequests();
  const next = requests.map((request) => request.requestId === requestId
    ? { ...request, status: 'PENDING_REVIEW' as const, updatedAt: Date.now() }
    : request);
  await writeJson(ZSOURCING_REQUESTS_KEY, next);
  return next;
}
