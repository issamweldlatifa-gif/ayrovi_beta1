/** G1 consumer/attachment characterization on synthetic data only. No domain moves. */
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, db } from '../src/server';
import { createAdminSession, sessionCookieName } from '../src/admin/auth';
import { createCustomerSession } from '../src/customer/auth';
import { bootstrapCatalogue } from '../src/catalogue/bootstrap';
import { privateDirectory } from '../src/erp-core/storage';
import { invoiceAbsolutePath } from '../src/services/invoice';

const suffix = Date.now().toString();
const product = `g1consumer_${suffix}`;
const owner = `g1owner_${suffix}`;
const other = `g1other_${suffix}`;
const proof = `g1proof_${suffix}`;
const invoice = `g1invoice_${suffix}`;
const number = `INV-G1-${suffix}`;
const publicName = `g1-public-${suffix}.jpg`;
const proofBytes = Buffer.from('G1_SYNTHETIC_PRIVATE_PROOF_NOT_CUSTOMER_DATA');
const invoiceBytes = Buffer.from('%PDF-1.4 G1_SYNTHETIC_INVOICE_FIXTURE_ONLY');
const publicBytes = Buffer.from('G1_SYNTHETIC_PUBLIC_MEDIA');
const createdFiles: string[] = [];
const staff: Record<string, { cookie: string; csrf: string }> = {};
const customers: Record<string, { token: string; csrfToken: string }> = {};
let order = '';
function newFile(file: string, bytes: Buffer) {
  expect(fs.existsSync(file), 'fixture must never overwrite a preexisting file').toBe(false);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes, { flag: 'wx' }); createdFiles.push(file); return file;
}
const bodyBytes = (r: request.Response) => Buffer.isBuffer(r.body) ? r.body : Buffer.from(r.text || '');
const business = () => Object.fromEntries(['products', 'catalogue_media', 'inventory_stock_items', 'inventory_stock_movements', 'pricing_config', 'orders', 'payments']
  .map(table => [table, db.all(`SELECT * FROM ${table} ORDER BY id`)]));
const mediaPost = (url: string) => request(app).post(`/api/admin/catalogue/products/${product}/media`)
  .set('Cookie', staff.CONTENT_MANAGER.cookie).set('x-csrf-token', staff.CONTENT_MANAGER.csrf).send({ url, is_primary: 1 });

beforeAll(() => {
  expect(process.env.NODE_ENV).toBe('test'); expect(process.env.DATABASE_PATH).toBe(':memory:');
  expect(process.env.ZAYROVI_BACKGROUND_JOBS).toBe('off');
  bootstrapCatalogue(db);
  db.run('SAVEPOINT g1_consumer_fixture');
  const at = new Date().toISOString();
  for (const role of ['CONTENT_MANAGER', 'ORDER_MANAGER']) {
    const id = `g1staff_${role}_${suffix}`;
    db.run(`INSERT INTO admin_users (id,email,name,password_hash,role,active,created_at,updated_at) VALUES (?,?,?,'unused-fixture',?,1,?,?)`, id, `${id}@example.invalid`, id, role, at, at);
    const s = createAdminSession(db, { id }); staff[role] = { cookie: `${sessionCookieName()}=${s.token}`, csrf: s.csrfToken };
  }
  for (const id of [owner, other]) {
    db.run("INSERT INTO customer_accounts(id,display_name,status,created_at,updated_at) VALUES (?,?,'ACTIVE',?,?)", id, id, at, at);
    customers[id] = createCustomerSession(db, id, { ip: '127.0.0.1', headers: {} } as any);
  }
  db.run("INSERT INTO products(id,name,status,visibility,final_price,stock_status,created_at,updated_at) VALUES (?,?,'ACTIVE','CATALOG',79.5,'AVAILABLE',?,?)", product, product, at, at);
  db.run('INSERT INTO inventory_stock_items(id,product_id,quantity,created_at,updated_at) VALUES (?,?,2,?,?)', `g1stock_${suffix}`, product, at, at);
  // Existing local cart/order constructor, not a payment gateway or invoice issuance.
  const session = `g1cart_${suffix}`;
  db.addItem(session, { store: 'shein', url: 'https://www.shein.com/g1-fixture-p-12345.html', title: 'G1 attachment fixture', imageUrl: '/uploads/fixture.jpg', sourcePrice: 50, sourceCurrency: 'EUR', priceTND: 200, quantity: 1 }, owner);
  order = db.createOrderFromCart(session, { name: 'G1 synthetic owner', email: 'g1@example.invalid', phone: '98123456', governorate: 'Tunis', address: 'Synthetic fixture', paymentMethod: 'BANK_TRANSFER', latitude: null, longitude: null, termsAcceptedAt: at, locale: 'fr-TN' }, owner).orderId;
  const payment = db.get<any>('SELECT id FROM payments WHERE order_id=?', order);
  expect(payment?.id).toBeTruthy();
  const proofPath = newFile(path.join(privateDirectory('payment-proofs'), `g1-proof-${suffix}.png`), proofBytes);
  db.run(`INSERT INTO payment_proofs(id,payment_id,order_id,account_id,file_path,original_name,mime_type,size_bytes,transfer_reference,status,submitted_at,created_at,updated_at)
    VALUES (?,?,?,?,?,?,'image/png',?,'G1-SYNTHETIC','PENDING_VERIFICATION',?,?,?)`, proof, payment.id, order, owner, proofPath, 'g1-proof.png', proofBytes.length, at, at, at);
  const invoicePath = newFile(path.join(privateDirectory('invoices'), `${number}.pdf`), invoiceBytes);
  // Seed an issued-record fixture directly: do not execute invoice issue/refund flows.
  db.run(`INSERT INTO invoices(id,invoice_number,order_id,account_id,status,file_path,issued_at,created_at,updated_at) VALUES (?,?,?,?,'ISSUED',?,?,?,?)`, invoice, number, order, owner, invoicePath, at, at, at);
  expect(invoiceAbsolutePath(number)).toBe(invoicePath);
  newFile(path.resolve('data/uploads', publicName), publicBytes);
});
afterAll(() => {
  db.run('ROLLBACK TO g1_consumer_fixture'); db.run('RELEASE g1_consumer_fixture');
  for (const file of createdFiles) fs.rmSync(file, { force: true });
});

describe('G1 Catalogue consumers preserve business rows and file boundaries', () => {
  it('public product/list/search reads consume the existing IDs/prices without stock, movement, order or pricing writes', async () => {
    const before = business(); const count = db.get<any>('SELECT total_changes() n').n;
    expect((await request(app).get(`/api/public/products/${product}`)).status).toBe(200);
    expect((await request(app).get('/api/public/products')).status).toBe(200);
    const search = await request(app).get('/api/public/catalog-search').query({ q: product, available: '1' });
    expect(search.status).toBe(200);
    expect(search.body.data.items.map((p: any) => p.id)).toContain(product);
    expect(search.body.data.items.find((p: any) => p.id === product).finalPrice).toBe(79.5);
    expect(business()).toEqual(before); expect(db.get<any>('SELECT total_changes() n').n).toBe(count);
  });
  it('Catalogue read access does not authorize private commerce proof/invoice routes', async () => {
    expect((await request(app).get('/api/admin/catalogue/products').set('Cookie', staff.CONTENT_MANAGER.cookie)).status).toBe(200);
    for (const route of [`/api/admin/payment-proofs/${proof}/file`, `/api/admin/orders/${order}/deposit-proof`, `/api/admin/orders/${order}/invoice`]) {
      expect((await request(app).get(route)).status).toBe(401);
      expect((await request(app).get(route).set('Cookie', staff.CONTENT_MANAGER.cookie)).status).toBe(403);
    }
  });
  it('the existing commerce reader can read proof bytes without gaining Catalogue rights', async () => {
    expect((await request(app).get('/api/admin/catalogue/products').set('Cookie', staff.ORDER_MANAGER.cookie)).status).toBe(403);
    for (const route of [`/api/admin/payment-proofs/${proof}/file`, `/api/admin/orders/${order}/deposit-proof`]) {
      const result = await request(app).get(route).set('Cookie', staff.ORDER_MANAGER.cookie);
      expect(result.status).toBe(200); expect(bodyBytes(result)).toEqual(proofBytes);
      expect(result.headers['cache-control']).toBe('private, no-store'); expect(result.headers['x-content-type-options']).toBe('nosniff');
    }
  });
  it('customer invoice ownership is checked independently of Catalogue/admin credentials', async () => {
    const route = `/api/customer/account/orders/${order}/invoice`;
    expect((await request(app).get(route)).status).toBe(401);
    expect((await request(app).get(route).set('Cookie', staff.CONTENT_MANAGER.cookie)).status).toBe(401);
    expect((await request(app).get(route).set('Authorization', `Bearer ${customers[other].token}`)).status).toBe(404);
    const allowed = await request(app).get(route).set('Authorization', `Bearer ${customers[owner].token}`);
    expect(allowed.status).toBe(200); expect(bodyBytes(allowed)).toEqual(invoiceBytes);
    expect(allowed.headers['cache-control']).toBe('private, no-store');
  });
  it('invoice capability links stay owner-issued, invoice-scoped, expiring and tamper-resistant', async () => {
    const route = `/api/customer/account/orders/${order}/invoice/link`;
    expect((await request(app).post(route).set('Authorization', `Bearer ${customers[other].token}`).set('x-csrf-token', customers[other].csrfToken)).status).toBe(404);
    expect((await request(app).post(route).set('Authorization', `Bearer ${customers[owner].token}`)).status).toBe(403);
    const link = await request(app).post(route).set('Authorization', `Bearer ${customers[owner].token}`).set('x-csrf-token', customers[owner].csrfToken);
    expect(link.status).toBe(200); const url = String(link.body.data.url);
    expect(Date.parse(link.body.data.expiresAt) - Date.now()).toBeLessThanOrEqual(10 * 60_000);
    const valid = await request(app).get(url); expect(valid.status).toBe(200); expect(bodyBytes(valid)).toEqual(invoiceBytes);
    expect((await request(app).get(url.replace(/.$/, c => c === 'a' ? 'b' : 'a'))).status).toBe(403);
  });
  it('private document URLs and traversal cannot be turned into product media references', async () => {
    const before = business(); const fileState = createdFiles.map(p => fs.readFileSync(p).toString('hex'));
    for (const url of [`/uploads/invoices/${number}.pdf`, '/uploads/deposits/g1.png', '/uploads/employee-documents/g1.pdf', '/uploads/hero/../deposits/g1.png', 'file:///tmp/g1.pdf']) {
      expect((await mediaPost(url)).status, url).toBe(400);
    }
    expect(business()).toEqual(before); expect(createdFiles.map(p => fs.readFileSync(p).toString('hex'))).toEqual(fileState);
  });
  it('public Catalogue media remains reference-only: bytes survive attaching and removing its media row', async () => {
    const url = `/uploads/${publicName}`;
    const before = business(); const result = await mediaPost(url);
    expect(result.status).toBe(201); expect(fs.readFileSync(createdFiles.find(p => p.endsWith(publicName))!)).toEqual(publicBytes);
    const served = await request(app).get(url); expect(served.status).toBe(200); expect(bodyBytes(served)).toEqual(publicBytes);
    const remove = await request(app).delete(`/api/admin/catalogue/media/${result.body.data.id}`).set('Cookie', staff.CONTENT_MANAGER.cookie).set('x-csrf-token', staff.CONTENT_MANAGER.csrf);
    expect(remove.status).toBe(200); expect(fs.readFileSync(createdFiles.find(p => p.endsWith(publicName))!)).toEqual(publicBytes);
    const after = business();
    for (const table of ['inventory_stock_items', 'inventory_stock_movements', 'pricing_config', 'orders', 'payments']) expect(after[table]).toEqual(before[table]);
  });
});
