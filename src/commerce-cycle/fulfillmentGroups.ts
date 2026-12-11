import { randomUUID } from 'node:crypto';
import type { QatafoDatabase } from '../db/database';

export type FulfillmentType = 'STOCK' | 'PROCUREMENT' | 'UNRESOLVED';

const KNOWN_PROCUREMENT_SOURCES = new Set([
  '1688', 'Z_SOURCING', 'Z-SOURCING', 'AYWEBS', 'Z_AYWEBS', 'LENS', 'Z_LENS',
  'AMAZON', 'SHEIN', 'TEMU', 'ALIEXPRESS', 'ZALANDO', 'PRIMARK', 'SEPHORA', 'GENERIC',
  'SHOPIFY', 'WOOCOMMERCE', 'MANUAL_SUPPLIER_LINK',
]);

export const FULFILLMENT_GROUPS_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS fulfillment_groups (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  group_type TEXT NOT NULL CHECK (group_type IN ('STOCK','PROCUREMENT','UNRESOLVED')),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','IN_PROGRESS','PARTIALLY_COMPLETED','COMPLETED','EXCEPTION','CANCELLED')),
  source_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(order_id, group_type)
);
CREATE INDEX IF NOT EXISTS idx_fulfillment_groups_order ON fulfillment_groups(order_id, created_at);
CREATE INDEX IF NOT EXISTS idx_fulfillment_groups_status ON fulfillment_groups(status, updated_at);
CREATE TABLE IF NOT EXISTS fulfillment_group_lines (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES fulfillment_groups(id) ON DELETE CASCADE,
  order_item_id TEXT NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE CASCADE,
  line_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_fulfillment_group_lines_group ON fulfillment_group_lines(group_id, created_at);
`;

export function ensureFulfillmentGroupsSchema(db: QatafoDatabase): void {
  db.runSchema(FULFILLMENT_GROUPS_SCHEMA_SQL);
}

export function classifyFulfillmentLine(input: { productId?: string | null; sourcePlatform?: string | null }, reservedQuantity = 0, requestedQuantity = 0): FulfillmentType {
  if (input.productId) return reservedQuantity === requestedQuantity && requestedQuantity > 0 ? 'STOCK' : 'UNRESOLVED';
  const sourceLane = String(input.sourcePlatform || '').trim().toUpperCase().replace(/[ -]+/g, '_');
  return KNOWN_PROCUREMENT_SOURCES.has(sourceLane) && sourceLane !== 'ZAYROVI' ? 'PROCUREMENT' : 'UNRESOLVED';
}

/**
 * Creates immutable-at-checkout execution snapshots under the existing master order.
 * STOCK classification requires a matching physical reservation movement; external
 * source platforms are PROCUREMENT only when explicitly recognized. Everything else
 * remains visible as UNRESOLVED rather than being guessed into a fulfillment lane.
 */
export function snapshotFulfillmentGroups(db: QatafoDatabase, orderId: string, stamp = new Date().toISOString()) {
  const order = db.get<{ id: string; order_number: string }>('SELECT id,order_number FROM orders WHERE id=?', orderId);
  if (!order) throw new Error('FULFILLMENT_GROUP_ORDER_NOT_FOUND');
  const existing = db.all<any>(`SELECT g.id,g.group_type,COUNT(l.id) AS line_count
    FROM fulfillment_groups g LEFT JOIN fulfillment_group_lines l ON l.group_id=g.id
    WHERE g.order_id=? GROUP BY g.id ORDER BY g.group_type`, orderId);
  if (existing.length) {
    const lineCount = Number(db.get<{ count: number }>('SELECT COUNT(*) AS count FROM order_items WHERE order_id=?', orderId)?.count || 0);
    const capturedCount = existing.reduce((sum, group) => sum + Number(group.line_count), 0);
    if (capturedCount !== lineCount || existing.some((group) => !Number(group.line_count))) {
      throw new Error('FULFILLMENT_GROUP_SNAPSHOT_INCOMPLETE');
    }
    return existing.map((group) => ({ id: String(group.id), groupType: group.group_type as FulfillmentType, lineCount: Number(group.line_count) }));
  }
  const lines = db.all<any>('SELECT * FROM order_items WHERE order_id=? ORDER BY created_at,id', orderId);
  if (!lines.length) return [];

  const requestedByProduct = new Map<string, number>();
  for (const line of lines) if (line.product_id) {
    const productId = String(line.product_id);
    requestedByProduct.set(productId, (requestedByProduct.get(productId) || 0) + Number(line.quantity));
  }
  const reservedByProduct = new Map<string, number>();
  for (const productId of requestedByProduct.keys()) {
    const reserved = Number(db.get<{ quantity: number }>(`SELECT COALESCE(SUM(quantity),0) quantity
      FROM inventory_stock_movements WHERE reference_type='ORDER_RESERVATION' AND reference_id=?
        AND product_id=? AND direction='OUT'`, orderId, productId)?.quantity || 0);
    reservedByProduct.set(productId, reserved);
  }
  const classified = lines.map((line) => {
    const sourceLane = String(line.source_platform || '').trim().toUpperCase().replace(/[ -]+/g, '_') || 'UNKNOWN';
    const productId = line.product_id ? String(line.product_id) : null;
    const fulfillmentType = classifyFulfillmentLine(
      { productId, sourcePlatform: line.source_platform },
      productId ? reservedByProduct.get(productId) : 0,
      productId ? requestedByProduct.get(productId) : 0,
    );
    return { line, sourceLane, fulfillmentType };
  });

  const grouped = new Map<FulfillmentType, typeof classified>();
  for (const row of classified) grouped.set(row.fulfillmentType, [...(grouped.get(row.fulfillmentType) || []), row]);
  const created: Array<{ id: string; groupType: FulfillmentType; lineCount: number }> = [];
  for (const [groupType, rows] of grouped) {
    const id = `fg_${randomUUID()}`;
    const snapshot = {
      snapshotVersion: 1,
      masterOrderId: order.id,
      masterOrderReference: order.order_number,
      groupType,
      createdAt: stamp,
      lines: rows.map(({ line, sourceLane }) => ({
        orderItemId: String(line.id),
        sourceLane,
        sourcePlatform: String(line.source_platform || ''),
        productReference: line.product_id ? String(line.product_id) : null,
        sourceUrl: String(line.source_url || ''),
        productName: String(line.product_name || ''),
        quantity: Number(line.quantity),
        variant: line.variant ?? null,
        size: String(line.requested_size || ''),
        color: String(line.requested_color || ''),
        currency: String(line.currency || ''),
        unitPrice: Number(line.original_price),
      })),
    };
    db.run(`INSERT INTO fulfillment_groups (id,order_id,group_type,status,source_snapshot,created_at,updated_at)
      VALUES (?,?,?,'PENDING',?,?,?)`, id, orderId, groupType, JSON.stringify(snapshot), stamp, stamp);
    for (const row of rows) {
      const line = row.line;
      const lineSnapshot = {
        orderItemId: String(line.id), sourceLane: row.sourceLane,
        productReference: line.product_id ? String(line.product_id) : null,
        sourceUrl: String(line.source_url || ''), productName: String(line.product_name || ''),
        quantity: Number(line.quantity), variant: line.variant ?? null,
        size: String(line.requested_size || ''), color: String(line.requested_color || ''),
        currency: String(line.currency || ''), unitPrice: Number(line.original_price),
      };
      db.run(`INSERT INTO fulfillment_group_lines (id,group_id,order_item_id,line_snapshot,created_at)
        VALUES (?,?,?,?,?)`, `fgl_${randomUUID()}`, id, String(line.id), JSON.stringify(lineSnapshot), stamp);
    }
    created.push({ id, groupType, lineCount: rows.length });
  }
  return created;
}

export function listFulfillmentGroups(db: QatafoDatabase, orderId: string) {
  return db.all<any>(`SELECT g.id,g.order_id,g.group_type,g.status,g.created_at,g.updated_at,
      COUNT(l.id) AS line_count
    FROM fulfillment_groups g LEFT JOIN fulfillment_group_lines l ON l.group_id=g.id
    WHERE g.order_id=? GROUP BY g.id ORDER BY g.created_at,g.group_type`, orderId);
}
