/**
 * Z Sourcing — طلبات الحريف إلى الفريق (أمر المالك 05/12: «تكامل السلة والـ CRM»).
 *
 * كل طلب يُخزَّن بأسطره الكاملة كما وصلت من تطبيق الحريف: رابط المنتج الأصلي
 * في 1688، SKU (معرّفه واسم اللون/المقاس بالأصلية) وصورة المتغير، الكمية لكل
 * مقاس/لون، والسعر الأصلي باليوان. سعر الصرف المرجعي يُختم هنا على الخادم عند
 * الاستلام (zsourcingFx) — الدينار محسوب لا مخترع، وفوقه لا بديل.
 *
 * حدود صادقة:
 *  • الجدول إضافي مستقل (نمط zsourcing_operations) — بلا مساس بجداول CRM360
 *    ولا بمصفوفة الصلاحيات؛ العرض للفريق بحرس commerce:read نفسه.
 *  • الأسطر بلا سعر مزوّد تُقبل ويُعلَّم سعرها null — لا تسعير عندنا.
 *  • الأسطر بلا offerId أو بكمية ≤0 تُرفض صامتاً (مدخلات تالفة لا طلبات).
 */
import { randomUUID } from 'node:crypto';

import type { QatafoDatabase } from '../db/database';
import { zsourcingFx } from './fx';

const TABLE = 'zsourcing_orders';

export function ensureSourcingOrdersTable(db: QatafoDatabase): void {
  db.run(`CREATE TABLE IF NOT EXISTS ${TABLE} (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'NEW',
    buyer_id TEXT NOT NULL,
    buyer_label TEXT,
    buyer_email TEXT,
    buyer_phone TEXT,
    note TEXT,
    lines_json TEXT NOT NULL,
    items_count INTEGER NOT NULL,
    total_cny REAL,
    fx_tnd_per_cny REAL,
    total_tnd REAL,
    created_at TEXT NOT NULL
  )`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_zsourcing_orders_created ON ${TABLE} (created_at DESC)`);
}

export interface SourcingOrderLine {
  offerId: string;
  title: string;
  productUrl: string | null;
  imageUrl: string | null;
  variantImage: string | null;
  variantLabel: string;
  skuId: string | null;
  color: string | null;
  size: string | null;
  quantity: number;
  moq: number | null;
  unitPriceCny: number | null;
  lineTotalCny: number | null;
  supplier: string | null;
}

export interface SourcingOrderRecord {
  orderId: string;
  requestId: string;
  status: string;
  buyerId: string;
  buyerLabel: string | null;
  buyerEmail: string | null;
  buyerPhone: string | null;
  note: string | null;
  lines: SourcingOrderLine[];
  itemsCount: number;
  totalCny: number | null;
  fxTndPerCny: number | null;
  totalTnd: number | null;
  createdAt: string;
}

const str = (value: unknown, max: number): string | null => {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text === '' ? null : text.slice(0, max);
};

const numOrNull = (value: unknown): number | null => {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : null;
};

function sanitizeLine(value: unknown): SourcingOrderLine | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  const offerId = str(record.offerId, 24);
  const quantity = Number(record.quantity);
  if (!offerId || !Number.isFinite(quantity) || quantity <= 0) return null;
  const unitPriceCny = numOrNull(record.unitPriceCny);
  const quantitySafe = Math.min(Math.round(quantity), 1_000_000);
  return {
    offerId,
    title: str(record.title, 240) ?? offerId,
    productUrl: str(record.productUrl, 600),
    imageUrl: str(record.imageUrl, 600),
    variantImage: str(record.variantImage, 600),
    variantLabel: str(record.variantLabel, 240) ?? '',
    skuId: str(record.skuId, 64),
    color: str(record.color, 80),
    size: str(record.size, 80),
    quantity: quantitySafe,
    moq: numOrNull(record.moq),
    unitPriceCny,
    lineTotalCny: unitPriceCny !== null ? Math.round(unitPriceCny * quantitySafe * 100) / 100 : null,
    supplier: str(record.supplier, 200),
  };
}

export interface CreateSourcingOrderInput {
  requestId: string;
  note: string;
  lines: unknown[];
  buyerId: string;
  buyerLabel: string | null;
  buyerEmail: string | null;
  buyerPhone: string | null;
}

export function createSourcingOrder(db: QatafoDatabase, input: CreateSourcingOrderInput): SourcingOrderRecord | null {
  ensureSourcingOrdersTable(db);
  const lines = (Array.isArray(input.lines) ? input.lines : [])
    .map(sanitizeLine)
    .filter((line): line is SourcingOrderLine => line !== null);
  if (lines.length === 0) return null;

  // The mobile client retries the same locally-persisted requestId after a
  // timeout. Return the already accepted server order for that buyer instead
  // of inserting a second NEW row (never let one customer's key resolve
  // another customer's order).
  const requestId = input.requestId.slice(0, 64);
  const existing = db.get<Record<string, unknown>>(
    `SELECT * FROM ${TABLE} WHERE buyer_id=? AND request_id=? ORDER BY created_at ASC LIMIT 1`,
    input.buyerId, requestId,
  );
  if (existing) return parseRow(existing);

  const priced = lines.filter((line) => line.lineTotalCny !== null);
  const totalCny = priced.length
    ? Math.round(priced.reduce((sum, line) => sum + (line.lineTotalCny ?? 0), 0) * 100) / 100
    : null;
  /* سعر الصرف المرجعي عند لحظة الاستلام — الدينار يُحسب هنا لا في العميل. */
  const fx = zsourcingFx(db);
  const fxRate = fx.tndPerCny;
  const totalTnd = totalCny !== null && fxRate !== null && fxRate > 0
    ? Math.round(totalCny * fxRate * 100) / 100
    : null;
  const orderId = `zsord_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
  const createdAt = new Date().toISOString();
  db.run(
    `INSERT INTO ${TABLE} (id, request_id, status, buyer_id, buyer_label, buyer_email, buyer_phone, note,
       lines_json, items_count, total_cny, fx_tnd_per_cny, total_tnd, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    orderId, input.requestId.slice(0, 64), 'NEW', input.buyerId, input.buyerLabel,
    input.buyerEmail, input.buyerPhone, input.note || null,
    JSON.stringify(lines), lines.length, totalCny, fxRate, totalTnd, createdAt,
  );
  return {
    orderId,
    requestId: input.requestId.slice(0, 64),
    status: 'NEW',
    buyerId: input.buyerId,
    buyerLabel: input.buyerLabel,
    buyerEmail: input.buyerEmail,
    buyerPhone: input.buyerPhone,
    note: input.note || null,
    lines,
    itemsCount: lines.length,
    totalCny,
    fxTndPerCny: fxRate,
    totalTnd,
    createdAt,
  };
}

function parseRow(row: Record<string, unknown>): SourcingOrderRecord | null {
  const orderId = typeof row.id === 'string' ? row.id : '';
  const requestId = typeof row.request_id === 'string' ? row.request_id : '';
  if (!orderId || !requestId) return null;
  let lines: SourcingOrderLine[] = [];
  try {
    const parsed: unknown = JSON.parse(typeof row.lines_json === 'string' ? row.lines_json : '[]');
    if (Array.isArray(parsed)) lines = parsed.map(sanitizeLine).filter((line): line is SourcingOrderLine => line !== null);
  } catch { /* سطر تالف قديم — يُعرض فارغاً بصدق. */ }
  const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
  return {
    orderId,
    requestId,
    status: typeof row.status === 'string' ? row.status : 'NEW',
    buyerId: typeof row.buyer_id === 'string' ? row.buyer_id : '',
    buyerLabel: typeof row.buyer_label === 'string' ? row.buyer_label : null,
    buyerEmail: typeof row.buyer_email === 'string' ? row.buyer_email : null,
    buyerPhone: typeof row.buyer_phone === 'string' ? row.buyer_phone : null,
    note: typeof row.note === 'string' ? row.note : null,
    lines,
    itemsCount: typeof row.items_count === 'number' ? row.items_count : lines.length,
    totalCny: num(row.total_cny),
    fxTndPerCny: num(row.fx_tnd_per_cny),
    totalTnd: num(row.total_tnd),
    createdAt: typeof row.created_at === 'string' ? row.created_at : '',
  };
}

export function listSourcingOrders(db: QatafoDatabase, limit = 100): SourcingOrderRecord[] {
  ensureSourcingOrdersTable(db);
  const rows = db.all<Record<string, unknown>>(
    `SELECT * FROM ${TABLE} ORDER BY created_at DESC LIMIT ?`,
    Math.min(Math.max(1, Math.round(limit)), 500),
  );
  return rows.map(parseRow).filter((row): row is SourcingOrderRecord => row !== null);
}
