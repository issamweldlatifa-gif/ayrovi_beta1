/**
 * ZAYROVI Commerce Cycle — مخطط إضافي بحت + ترقيم ERP (نمط bootstrap P2.3).
 *
 * القواعد المطبَّقة حرفياً:
 *  • `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` فقط — لا تعديل
 *  على أي جدول قائم، لا هجرة بيانات، لا حذف؛ idempotent بمعادلة re-boot؛
 *  • DDL متعدد التعليمات عبر `db.runSchema()` (الدرس الموثَّق في database.ts)؛
 *  • الترقيم من `erp_sequences` (PC/PCL/SRV) — لا ترقيم موازي؛
 *  • الصلاحيات بذور من ملف permissions — لا مصفوفة ثانية؛
 *  • بيانات الطلبية (orders/order_items/payments/deliveries) تُقرأ فقط.
 *
 * تسلسل الهويات (WP02) في هذه الجداول — بلا حذف أي نظام قائم:
 *   customers.id (هوية الحريف المرجعية) ← purchase_cards / order_parcels
 *   orders.id + order_number (طلب ZAYROVI) ← purchase_cards / order_parcels
 *   purchase_cards.id + card_number (عملية الشراء)
 *   purchase_cards.merchant_order_ref / merchant_transaction_ref (التاجر)
 *   order_parcels.id + parcel_code (الطرد) + tracking_number (مفتاح التعرف)
 *   purchase_card_lines.order_item_id ← order_items.id (المنتج)
 *   وحدة القيد: كل سطر بطاقة يظل ملكاً لطلبية وحريف واحد — لا خلط.
 */
import type { QatafoDatabase } from '../db/database';
import { ensureSequencesSchema } from '../erp-core/sequences';
import { CARD_STATUSES, PARCEL_STATUSES, SERVICE_REQUEST_KINDS, SERVICE_REQUEST_STATUSES, WAREHOUSE_STATUSES } from './types';
import { seedCommerceCyclePermissions } from './permissions';

export const COMMERCE_CYCLE_SEQUENCES = [
  { key: 'purchase_card_number', prefix: 'PC', padding: 5, yearScoped: 1, description: 'بطاقة شراء مركزية قابلة للاقتباس' },
  { key: 'parcel_code', prefix: 'PCL', padding: 6, yearScoped: 1, description: 'طرد فعلي في دورة WHS (QR/تعريف)' },
  { key: 'service_request_number', prefix: 'SRV', padding: 5, yearScoped: 1, description: 'طلب خدمة حريف (صور/فحص/إرجاع…)' },
] as const;

const list = (values: readonly string[]) => values.map((v) => `'${v}'`).join(',');

export const COMMERCE_CYCLE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS warehouses (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT '',
  api_url TEXT NOT NULL DEFAULT '',
  -- اسم متغيّر البيئة الحامل للمفتاح — لا قيمة سرّية في قاعدة البيانات أبداً.
  key_ref TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN (${list(WAREHOUSE_STATUSES)})),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS purchase_cards (
  id TEXT PRIMARY KEY,
  card_number TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
  zsourcing_order_id TEXT REFERENCES zsourcing_orders(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'PURCHASE_REQUESTED' CHECK (status IN (${list(CARD_STATUSES)})),
  supplier_name TEXT NOT NULL DEFAULT '',
  supplier_country TEXT NOT NULL DEFAULT '',
  merchant_order_ref TEXT NOT NULL DEFAULT '',
  merchant_transaction_ref TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'CNY',
  exchange_rate REAL,
  quoted_amount REAL,
  actual_cost_tnd REAL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  created_by TEXT,
  updated_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_purchase_cards_customer ON purchase_cards(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_cards_order ON purchase_cards(order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_cards_status ON purchase_cards(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_cards_zsourcing ON purchase_cards(zsourcing_order_id);
-- عملية شراء واحدة للطلبية الواحدة: التكرار يخلط الهويات (WP02) — القاعدة تحمي.
CREATE UNIQUE INDEX IF NOT EXISTS idx_purchase_cards_order_unique
  ON purchase_cards(order_id) WHERE order_id IS NOT NULL;
-- منع تكرار الشراء لنفس مرجع التاجر عند نفس المورد (WP10-9).
CREATE UNIQUE INDEX IF NOT EXISTS idx_purchase_cards_merchant_unique
  ON purchase_cards(supplier_name, merchant_order_ref)
  WHERE merchant_order_ref != '';

CREATE TABLE IF NOT EXISTS purchase_card_lines (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL REFERENCES purchase_cards(id) ON DELETE CASCADE,
  order_item_id TEXT,
  title TEXT NOT NULL,
  source_url TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  sku_id TEXT NOT NULL DEFAULT '',
  variant_label TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  quantity_ordered INTEGER NOT NULL CHECK (quantity_ordered > 0),
  quantity_purchased INTEGER NOT NULL DEFAULT 0 CHECK (quantity_purchased >= 0),
  unit_price_original REAL,
  currency TEXT NOT NULL DEFAULT 'CNY',
  line_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (line_status IN ('PENDING','PURCHASED','DAMAGED','MISSING','CANCELLED')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_card_lines_card ON purchase_card_lines(card_id);
-- مرجع سطر الطلبية: سطر الطلبية الواحد يُدرج في بطاقة واحدة فقط.
CREATE UNIQUE INDEX IF NOT EXISTS idx_card_lines_item_unique
  ON purchase_card_lines(order_item_id) WHERE order_item_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS purchase_card_events (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL REFERENCES purchase_cards(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  field_changes TEXT NOT NULL DEFAULT '{}',
  note TEXT NOT NULL DEFAULT '',
  changed_by TEXT,
  source TEXT NOT NULL DEFAULT 'ADMIN' CHECK (source IN ('ADMIN','WHS','SYSTEM')),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_card_events_card ON purchase_card_events(card_id, created_at);

CREATE TABLE IF NOT EXISTS order_parcels (
  id TEXT PRIMARY KEY,
  parcel_code TEXT NOT NULL UNIQUE,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  purchase_card_id TEXT REFERENCES purchase_cards(id) ON DELETE SET NULL,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  warehouse_id TEXT REFERENCES warehouses(id) ON DELETE SET NULL,
  carrier TEXT NOT NULL DEFAULT '',
  tracking_number TEXT NOT NULL DEFAULT '',
  tracking_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'PRE_REGISTERED' CHECK (status IN (${list(PARCEL_STATUSES)})),
  expected_at TEXT,
  shipped_at TEXT,
  arrived_at TEXT,
  received_at TEXT,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_parcels_order ON order_parcels(order_id);
CREATE INDEX IF NOT EXISTS idx_parcels_customer ON order_parcels(customer_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_parcels_warehouse ON order_parcels(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_parcels_card ON order_parcels(purchase_card_id);
CREATE INDEX IF NOT EXISTS idx_parcels_status ON order_parcels(status, updated_at DESC);
-- Tracking Number مفتاح تعريف الطرد وليس بديلاً عن الهوية (مبدأ المالك):
-- الرقم فريد لكل ناقل، والهوية تبقى parcel_code + order_id + customer_id.
CREATE UNIQUE INDEX IF NOT EXISTS idx_parcels_tracking_unique
  ON order_parcels(carrier, tracking_number) WHERE tracking_number != '';

CREATE TABLE IF NOT EXISTS parcel_events (
  id TEXT PRIMARY KEY,
  parcel_id TEXT NOT NULL REFERENCES order_parcels(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  note TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'ADMIN' CHECK (source IN ('ADMIN','WHS','SYSTEM')),
  actor TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_parcel_events_parcel ON parcel_events(parcel_id, created_at);

-- تاريخ أرقام التتبع (WP04: تغيير رقم/ناقل مع الاحتفاظ بالتاريخ الكامل) —
-- السطر الحالي في order_parcels، والسابقة هنا بفترة صلاحية مغلقة.
CREATE TABLE IF NOT EXISTS parcel_tracking_history (
  id TEXT PRIMARY KEY,
  parcel_id TEXT NOT NULL REFERENCES order_parcels(id) ON DELETE CASCADE,
  carrier TEXT NOT NULL,
  tracking_number TEXT NOT NULL,
  tracking_url TEXT NOT NULL DEFAULT '',
  valid_from TEXT NOT NULL,
  valid_to TEXT,
  changed_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_parcel_tracking_parcel ON parcel_tracking_history(parcel_id, valid_from);

-- دورة حياة طلب Z Sourcing (WP01): الطلب القائم NEW يبقى كما هو — تاريخه
-- وحركاته في جدول إضافي، وحالته الحالية تتحدّث بأحداث مسجَّلة فقط.
CREATE TABLE IF NOT EXISTS zsourcing_order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES zsourcing_orders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  changed_by TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_zsourcing_order_events ON zsourcing_order_events(order_id, created_at);

CREATE TABLE IF NOT EXISTS customer_service_requests (
  id TEXT PRIMARY KEY,
  request_number TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
  parcel_id TEXT REFERENCES order_parcels(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN (${list(SERVICE_REQUEST_KINDS)})),
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN (${list(SERVICE_REQUEST_STATUSES)})),
  decision_note TEXT NOT NULL DEFAULT '',
  decided_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_service_requests_parcel ON customer_service_requests(parcel_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_order ON customer_service_requests(order_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_customer ON customer_service_requests(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_requests_status ON customer_service_requests(status, created_at DESC);

-- بوابة أحداث WHS الواردة (WP06): idempotency بـevent_id فريد + بصمة الجسم،
-- الحدث يُخزَّن أولاً ثم يُعالج — لا يُفقد أبداً حتى عند فشل المعالجة.
CREATE TABLE IF NOT EXISTS whs_inbound_events (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  warehouse_id TEXT REFERENCES warehouses(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  tracking_number TEXT NOT NULL DEFAULT '',
  parcel_id TEXT,
  payload_hash TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  signature_valid INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'RECEIVED' CHECK (status IN ('RECEIVED','PROCESSED','REJECTED','UNMATCHED','FAILED')),
  error_code TEXT NOT NULL DEFAULT '',
  error_message TEXT NOT NULL DEFAULT '',
  received_at TEXT NOT NULL,
  processed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_whs_inbound_warehouse ON whs_inbound_events(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_whs_inbound_status ON whs_inbound_events(status, received_at DESC);

-- حالة الإرسال إلى المستودع (WP05) — المرآة الصادرة بنمط crm_shipment_dispatches
-- المجرَّب: idempotency-key ثابت، محاولات، http_status، لا 401 جلسة من الخارج.
CREATE TABLE IF NOT EXISTS whs_outbound_dispatches (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL UNIQUE REFERENCES purchase_cards(id) ON DELETE CASCADE,
  warehouse_id TEXT REFERENCES warehouses(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('READY_TO_SEND','SENDING','SENT','SEND_FAILED')),
  warehouse_ref TEXT NOT NULL DEFAULT '',
  expected_arrival_id TEXT,
  expected_arrival_code TEXT,
  http_status INTEGER,
  error_code TEXT,
  error_message TEXT,
  idempotency_key TEXT,
  sent_at TEXT,
  sent_by TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  payload_summary TEXT,
  contract_version TEXT NOT NULL DEFAULT '1.0',
  event_id TEXT,
  correlation_id TEXT,
  next_attempt_at TEXT,
  dead_letter_at TEXT,
  last_error_code TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_whs_outbound_warehouse ON whs_outbound_dispatches(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_whs_outbound_status ON whs_outbound_dispatches(status, updated_at DESC);
`;

/** المستودع الافتراضي: WHS France (أمر المالك) — يُنشأ بلا سر ولا URL: الإعداد
 * الحقيقي (api_url + مفتاح env) قرار تشغيلي يقوم به الفريق من الإدارة. */
export function seedDefaultWarehouses(db: QatafoDatabase): { seeded: number } {
  const now = new Date().toISOString();
  let seeded = 0;
  const defaults = [
    { id: 'warehouse_whs_fr', code: 'WHS-FR', name: 'WHS France', country: 'FR', key_ref: 'WHS_FRANCE_API_KEY' },
    { id: 'warehouse_whs_tn', code: 'WHS-TN', name: 'WHS Tunisia', country: 'TN', key_ref: 'WHS_TUNISIA_API_KEY' },
  ];
  for (const wh of defaults) {
    const exists = db.get<{ id: string }>('SELECT id FROM warehouses WHERE code=?', wh.code);
    if (exists) continue;
    db.run(`INSERT INTO warehouses (id, code, name, country, api_url, key_ref, status, created_at, updated_at)
      VALUES (?,?,?,?,?,?, 'ACTIVE', ?, ?)`, wh.id, wh.code, wh.name, wh.country, '', wh.key_ref, now, now);
    seeded += 1;
  }
  return { seeded };
}

export interface CommerceCycleBootReport {
  tablesReady: number;
  grantsSeeded: number;
  sequencesReady: number;
  warehousesSeeded: number;
}

export function ensureCommerceCycleSchema(db: QatafoDatabase): void {
  db.runSchema(COMMERCE_CYCLE_SCHEMA_SQL);
  // Additive, idempotent extension for databases that already have the original dispatch table.
  const dispatchColumns = new Set(db.all<{ name: string }>('PRAGMA table_info(whs_outbound_dispatches)').map((column) => column.name));
  const additions: Array<[string, string]> = [
    ['contract_version', "TEXT NOT NULL DEFAULT '1.0'"], ['event_id', 'TEXT'], ['correlation_id', 'TEXT'],
    ['next_attempt_at', 'TEXT'], ['dead_letter_at', 'TEXT'], ['last_error_code', 'TEXT'],
    ['expected_arrival_id', 'TEXT'], ['expected_arrival_code', 'TEXT'],
  ];
  for (const [column, definition] of additions) {
    if (!dispatchColumns.has(column)) db.runSchema(`ALTER TABLE whs_outbound_dispatches ADD COLUMN ${column} ${definition}`);
  }
  db.runSchema('CREATE INDEX IF NOT EXISTS idx_whs_outbound_retry ON whs_outbound_dispatches(status,next_attempt_at,dead_letter_at)');
  ensureSequencesSchema(db);
  const now = new Date().toISOString();
  for (const sequence of COMMERCE_CYCLE_SEQUENCES) {
    db.run(`INSERT OR IGNORE INTO erp_sequences (sequence_key,prefix,year_scoped,next_value,padding,description,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?)`, sequence.key, sequence.prefix, sequence.yearScoped, 1, sequence.padding, sequence.description, now, now);
  }
}

/** المُحضِّئ لا يصنع محتوى عمل: جداول + ترقيم + حقوق + مستودعات افتراضية. */
export function bootstrapCommerceCycle(db: QatafoDatabase): CommerceCycleBootReport {
  ensureCommerceCycleSchema(db);
  const { seeded } = seedCommerceCyclePermissions(db);
  const warehouses = seedDefaultWarehouses(db);
  const tablesReady = db.all<{ name: string }>(
    `SELECT name FROM sqlite_master WHERE type='table' AND name IN
      ('warehouses','purchase_cards','purchase_card_lines','purchase_card_events','order_parcels',
       'parcel_events','parcel_tracking_history','zsourcing_order_events','customer_service_requests',
       'whs_inbound_events','whs_outbound_dispatches')`,
  ).length;
  const sequencesReady = db.all<{ n: number }>(
    `SELECT COUNT(*) AS n FROM erp_sequences WHERE sequence_key IN ('purchase_card_number','parcel_code','service_request_number')`,
  )[0]?.n ?? 0;
  return { tablesReady: Number(tablesReady), grantsSeeded: Number(seeded), sequencesReady: Number(sequencesReady), warehousesSeeded: Number(warehouses.seeded) };
}
