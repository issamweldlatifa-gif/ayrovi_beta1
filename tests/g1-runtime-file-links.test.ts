/** Synthetic app DB + files drill. Tests path limitations, never rewrites stored paths. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { QatafoDatabase } from '../src/db/database';
import { resolvePrivateFile } from '../src/erp-core/storage';

it('restores actual application-table rows and attachment bytes while exposing unchanged absolute-path semantics', () => {
  expect(process.env.NODE_ENV).toBe('test'); expect(process.env.DATABASE_PATH).toBe(':memory:');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zayrovi-g1-link-drill-'));
  const sourcePath = path.join(root, 'source.sqlite'); const sourceFiles = path.join(root, 'source-files');
  const privateRelative = 'private/payment-proofs/g1-proof.png'; const publicRelative = 'uploads/g1-product.jpg';
  const originalPath = path.join(sourceFiles, privateRelative); const bundle = path.join(root, 'bundle'); const destination = path.join(root, 'restore');
  const proofBytes = Buffer.from('G1_SYNTHETIC_ATTACHMENT_NO_PERSONAL_DATA'); const publicBytes = Buffer.from('G1_SYNTHETIC_PUBLIC_IMAGE');
  const python = (args: string[]) => {
    const result = spawnSync('python3', ['scripts/architecture/g1_runtime_recovery.py', ...args], { cwd: process.cwd(), env: process.env, encoding: 'utf8', timeout: 40_000 });
    expect(result.status, result.stderr || result.stdout).toBe(0); return JSON.parse(result.stdout);
  };
  let source: QatafoDatabase | undefined; let restored: QatafoDatabase | undefined;
  try {
    fs.mkdirSync(path.dirname(originalPath), { recursive: true }); fs.writeFileSync(originalPath, proofBytes);
    fs.mkdirSync(path.dirname(path.join(sourceFiles, publicRelative)), { recursive: true }); fs.writeFileSync(path.join(sourceFiles, publicRelative), publicBytes);
    source = new QatafoDatabase(sourcePath);
    const at = '2026-11-29T00:00:00.000Z';
    source.run("INSERT INTO products(id,name,status,visibility,image,final_price,created_at,updated_at) VALUES ('g1_link_product','G1 restored product','ACTIVE','CATALOG','/uploads/g1-product.jpg',79.5,?,?)", at, at);
    source.run("INSERT INTO customer_accounts(id,display_name,status,created_at,updated_at) VALUES ('g1_link_owner','G1 fixture','ACTIVE',?,?)", at, at);
    source.addItem('g1_link_cart', { store: 'shein', url: 'https://www.shein.com/g1-test-p-12345.html', title: 'G1 link fixture', imageUrl: '/uploads/g1-product.jpg', sourcePrice: 50, sourceCurrency: 'EUR', priceTND: 200, quantity: 1 }, 'g1_link_owner');
    const order = source.createOrderFromCart('g1_link_cart', { name: 'Synthetic G1 fixture', email: 'g1@example.invalid', phone: '98123456', governorate: 'Tunis', address: 'Fixture only', paymentMethod: 'BANK_TRANSFER', latitude: null, longitude: null, termsAcceptedAt: at, locale: 'fr-TN' }, 'g1_link_owner').orderId;
    const payment = source.get<any>('SELECT id FROM payments WHERE order_id=?', order);
    source.run(`INSERT INTO payment_proofs(id,payment_id,order_id,file_path,original_name,mime_type,size_bytes,transfer_reference,status,submitted_at,created_at,updated_at)
      VALUES ('g1_link_proof',?,?,?,'g1-proof.png','image/png',?,'G1-SYNTHETIC','PENDING_VERIFICATION',?,?,?)`, payment.id, order, originalPath, proofBytes.length, at, at, at);
    const expected = {
      proof: source.get("SELECT * FROM payment_proofs WHERE id='g1_link_proof'"), product: source.get("SELECT * FROM products WHERE id='g1_link_product'"),
      order: source.get('SELECT * FROM orders WHERE id=?', order), payment: source.get('SELECT * FROM payments WHERE id=?', payment.id),
      migrations: source.all('SELECT * FROM applied_data_migrations ORDER BY key'),
    };
    // No writer runs while capture executes. This is an explicitly quiescent synthetic fixture.
    const captured = python(['capture', '--database', sourcePath, '--files-root', sourceFiles, '--output', bundle, '--quiescent']);
    expect(captured.verified).toBe(true); expect(captured.files).toBe(2);
    const raw = python(['restore', bundle, '--destination', destination]);
    expect(raw).toMatchObject({ integrity: 'ok', foreign_key_violations: 0, files: 2, all_row_multisets_and_files_verified: true, application_boot_tested: false, production_tested: false });
    // Hide only this fixture's source attachments: a restore must not accidentally
    // read the old path while the copied bytes sit unused at the new destination.
    fs.renameSync(sourceFiles, path.join(root, 'source-files-withheld'));
    for (let reopen = 0; reopen < 2; reopen++) {
      restored = new QatafoDatabase(path.join(destination, 'database.sqlite'));
      expect(restored.get("SELECT * FROM payment_proofs WHERE id='g1_link_proof'")).toEqual(expected.proof);
      expect(restored.get("SELECT * FROM products WHERE id='g1_link_product'")).toEqual(expected.product);
      expect(restored.get('SELECT * FROM orders WHERE id=?', order)).toEqual(expected.order);
      expect(restored.get('SELECT * FROM payments WHERE id=?', payment.id)).toEqual(expected.payment);
      expect(restored.all('SELECT * FROM applied_data_migrations ORDER BY key')).toEqual(expected.migrations);
      expect(restored.all('PRAGMA foreign_key_check')).toEqual([]);
      expect(restored.get('PRAGMA integrity_check')).toEqual({ integrity_check: 'ok' });
      const stored = restored.get<any>("SELECT file_path FROM payment_proofs WHERE id='g1_link_proof'").file_path;
      const allowed = path.join(destination, 'files/private/payment-proofs');
      expect(stored).toBe(originalPath); expect(fs.existsSync(stored)).toBe(false);
      expect(resolvePrivateFile(stored, [allowed])).toMatchObject({ ok: false, code: 'OUTSIDE_ALLOWED_ROOT' });
      // A caller-selected candidate can resolve to copied bytes, but NO row is rewritten
      // and this is NOT an implemented relocation policy or an authorization bypass.
      const candidate = path.join(destination, 'files', privateRelative);
      expect(resolvePrivateFile(candidate, [allowed])).toMatchObject({ ok: true, sizeBytes: proofBytes.length });
      expect(fs.readFileSync(candidate)).toEqual(proofBytes);
      expect(fs.readFileSync(path.join(destination, 'files', publicRelative))).toEqual(publicBytes);
      restored.close(); restored = undefined;
    }
    const result = { syntheticOnly: true, sourceAttachmentsWithheld: true, rawRestoreVerifiedAllRowsAndFiles: true, applicationDatabaseReopens: 2,
      selectedBusinessRowsAndMigrationMarkersPreserved: true, privateProofAbsolutePathPreservedNotRewritten: true,
      stalePrivatePathRejectedAtRestoredRoot: true, copiedAttachmentBytesVerified: true, pathRelocationPolicyImplemented: false,
      fullHttpRestoreTested: false, actualOperationalDatasetTested: false };
    if (process.env.G1_EVIDENCE_OUTPUT) fs.writeFileSync(path.join(process.env.G1_EVIDENCE_OUTPUT, 'runtime-file-link-drill.json'), JSON.stringify(result, null, 2) + '\n');
  } finally { restored?.close(); source?.close(); fs.rmSync(root, { recursive: true, force: true }); }
}, 80_000);
