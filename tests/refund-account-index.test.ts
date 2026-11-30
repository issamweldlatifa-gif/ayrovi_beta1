/** Nullable refund-account child-index review. Synthetic SQLite only; no
 * production migration, new financial policy or provider effect. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { expect, it } from 'vitest';
import { QatafoDatabase } from '../src/db/database';
import { inspectDatabaseSchema } from '../src/db/schemaInspection';

const stamp = '2026-11-29T00:00:00.000Z';
const indexSql = 'CREATE INDEX IF NOT EXISTS idx_order_refunds_account ON order_refunds(account_id)';
const lookup = (db: QatafoDatabase) => db.all<any>('EXPLAIN QUERY PLAN SELECT id FROM order_refunds WHERE account_id=?', 'refund-account-0').map(r => r.detail);
const deletePlan = (db: QatafoDatabase) => db.all<any>('EXPLAIN QUERY PLAN DELETE FROM customer_accounts WHERE id=?', 'refund-account-0').map(r => String(r.detail)).filter(s => /order_refunds/.test(s));
const snapshot = (db: QatafoDatabase) => Object.fromEntries(['orders', 'payments', 'order_refunds', 'customer_accounts', 'order_status_history', 'applied_data_migrations'].map(table => [table,
  createHash('sha256').update(JSON.stringify(db.all(`SELECT * FROM ${table} ORDER BY 1`))).digest('hex')]));
function seed(db: QatafoDatabase, rows: number) {
  db.transaction(() => {
    for (let i = 0; i < 2; i++) {
      db.run('INSERT INTO customer_accounts (id,display_name,email,created_at,updated_at) VALUES (?,?,?,?,?)', 'refund-account-' + i, 'Synthetic account ' + i, 'refund-index-' + i + '@example.invalid', stamp, stamp);
      db.run('INSERT INTO customers (id,name,phone,registered_at,updated_at) VALUES (?,?,?,?,?)', 'refund-customer-' + i, 'Synthetic customer', 'refund-phone-' + i, stamp, stamp);
      db.run(`INSERT INTO orders (id,order_number,customer_id,account_id,status,payment_status,subtotal_tnd,total_tnd,pricing_snapshot,governorate,address,phone,created_at,updated_at)
        VALUES (?,?,?,?,'CONFIRMED','PAID',200,200,'{}','Tunis','Synthetic only',?,?,?)`, 'refund-order-' + i, 'REFUND-INDEX-' + i, 'refund-customer-' + i, 'refund-account-' + i, 'refund-phone-' + i, stamp, stamp);
    }
    for (let i = 0; i < rows; i++) {
      const owner = i % 1000 === 0 ? 0 : 1;
      const account = owner === 1 && i % 10 === 0 ? null : 'refund-account-' + owner;
      db.run(`INSERT INTO order_refunds (id,refund_number,order_id,account_id,amount_tnd,method,reference,reason,source,created_at)
        VALUES (?,?,?,?,0.001,'BANK_TRANSFER','synthetic','Synthetic index fixture','MANUAL',?)`, 'index-refund-' + i, 'INDEX-REFUND-' + i, 'refund-order-' + owner, account, stamp);
    }
  });
}

function probeWrites(db: QatafoDatabase) {
  db.run('SAVEPOINT refund_index_write_probe');
  try {
    const start = performance.now();
    for (let i = 0; i < 500; i++) db.run(`INSERT INTO order_refunds (id,refund_number,order_id,account_id,amount_tnd,reason,created_at)
      VALUES (?,?,'refund-order-1','refund-account-1',0.001,'Synthetic rolled-back write probe',?)`, 'write-probe-' + i, 'WRITE-PROBE-' + i, stamp);
    return performance.now() - start;
  } finally { db.run('ROLLBACK TO refund_index_write_probe'); db.run('RELEASE refund_index_write_probe'); }
}

it('keeps the nullable account relationship and SET NULL behavior, with a nonunique full child index', () => {
  const db = new QatafoDatabase(':memory:');
  try {
    const schema = inspectDatabaseSchema(db).find(t => t.name === 'order_refunds')!;
    expect(schema.foreignKeys.find(f => f.parent === 'customer_accounts')).toMatchObject({ columns: ['account_id'], onDelete: 'SET NULL', childLookupIndexed: true });
    expect(schema.columns.find(c => c.name === 'account_id')?.declaredNotNull).toBe(false);
    expect(schema.indexes.find(i => i.name === 'idx_order_refunds_account')).toMatchObject({ columns: ['account_id'], unique: false, partial: false });
    seed(db, 3); const refunds = db.all<any>('SELECT * FROM order_refunds ORDER BY id');
    db.run("DELETE FROM customer_accounts WHERE id='refund-account-0'");
    expect(db.all('SELECT * FROM order_refunds ORDER BY id')).toEqual(refunds.map(r => ({ ...r, account_id: r.account_id === 'refund-account-0' ? null : r.account_id })));
    expect(db.get<any>("SELECT account_id FROM orders WHERE id='refund-order-0'")?.account_id).toBeNull();
    expect(db.all('PRAGMA foreign_key_check')).toEqual([]);
  } finally { db.close(); }
});

it('replaces the refund child scan with indexed lookup/delete plans on 10000 rows, then upgrades and reopens without financial-row changes', () => {
  if (process.env.G1_ISOLATED_ROOT !== process.cwd()) throw new Error('ISOLATED_REFUND_INDEX_REVIEW_REQUIRED');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'refund-index-reopen-')), file = path.join(root, 'synthetic.sqlite');
  let db: QatafoDatabase | undefined;
  try {
    db = new QatafoDatabase(file); db.run('DROP INDEX idx_order_refunds_account');
    const started = performance.now(); seed(db, 10000); const unindexedInsertMs = performance.now() - started;
    const before = snapshot(db), beforeLookup = lookup(db), beforeDelete = deletePlan(db);
    const unindexed500WritesMs = probeWrites(db); expect(snapshot(db)).toEqual(before);
    expect(beforeLookup.some(s => /SCAN order_refunds/.test(s))).toBe(true);
    expect(beforeDelete.some(s => /SCAN order_refunds/.test(s))).toBe(true);
    const pagesBefore = db.get<any>('PRAGMA page_count').page_count, pageSize = db.get<any>('PRAGMA page_size').page_size;
    const indexStart = performance.now(); db.run(indexSql); const createIndexMs = performance.now() - indexStart;
    const pagesAfter = db.get<any>('PRAGMA page_count').page_count, afterLookup = lookup(db), afterDelete = deletePlan(db);
    expect(afterLookup.some(s => s.includes('idx_order_refunds_account'))).toBe(true);
    expect(afterDelete.length).toBeGreaterThan(0);
    expect(afterDelete.every(s => s.includes('idx_order_refunds_account') && !/SCAN order_refunds/.test(s))).toBe(true);
    const indexed500WritesMs = probeWrites(db); expect(snapshot(db)).toEqual(before);
    // Simulate the real old schema: absent index, existing rows and migration
    // markers. Constructor must install it additively on the next file reopen.
    db.run('DROP INDEX idx_order_refunds_account'); db.close(); db = undefined;
    for (let i = 0; i < 2; i++) {
      db = new QatafoDatabase(file); expect(snapshot(db)).toEqual(before);
      expect(lookup(db).some(s => s.includes('idx_order_refunds_account'))).toBe(true);
      expect(db.all('PRAGMA foreign_key_check')).toEqual([]);
      expect(db.get('PRAGMA integrity_check')).toEqual({ integrity_check: 'ok' });
      db.close(); db = undefined;
    }
    if (process.env.G1_EVIDENCE_OUTPUT) fs.writeFileSync(path.join(process.env.G1_EVIDENCE_OUTPUT, 'refund-index-review.json'), JSON.stringify({
      syntheticOnly: true, hostMeasured: false, rows: 10000, beforeLookup, beforeDelete, afterLookup, afterDelete,
      localMeasurements: { unindexedInsertMs, createIndexMs, unindexed500WritesMs, indexed500WritesMs, writeProbeModel: '500 prepared-per-call inserts within a rolled-back savepoint; excludes commit/fsync/rollback time', pagesBefore, pagesAfter, pageSize, allocatedPageDeltaBytes: (pagesAfter - pagesBefore) * pageSize },
      measurementLimit: 'One local synthetic sample, not production latency/write-throughput certification. Index storage/maintenance is a real tradeoff; no speed or capacity SLA claimed.',
      financialRowsPreserved: true, oldSchemaReopens: 2, integrity: 'ok', foreignKeyViolations: 0,
    }, null, 2) + '\n');
  } finally { db?.close(); fs.rmSync(root, { recursive: true, force: true }); }
}, 90000);
