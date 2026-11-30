import express from 'express';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inspectDatabaseSchema } from '../src/db/schemaInspection';
import request from 'supertest';
import { beforeAll, beforeEach, afterAll, expect, it } from 'vitest';
import { QatafoDatabase } from '../src/db/database';
import { createAdminSession, hashPassword, requireAdmin, sessionCookieName } from '../src/admin/auth';
import { mountIndependentSystems } from '../src/independent-systems/routes';
import { cookieName, ensureSystemAccessSchema, setMembership, hash, identityFingerprint } from '../src/independent-systems/access';
import { JSDOM } from 'jsdom';
import { vi } from 'vitest';
import { sealTotpSecret, totpCode } from '../src/admin/totp';
import { bootstrapCatalogue } from '../src/catalogue/bootstrap';
import { listProducts } from '../src/catalogue/products';
import { INDEPENDENT_SYSTEMS } from '../shared/independentSystems';
import legacyScreens from '../docs/architecture/proposals/2026-11-29-independent-systems-v0.1/registers/02-current-function-disposition.json';

const password = 'G3SharedIdentity2026!'; const passwordHash = hashPassword(password);
let db: QatafoDatabase; let app: express.Express;
const origin = { Host: 'systems.test', Origin: 'http://systems.test' };
const actor = { id: 'founder', name: 'Identity governor' };
const put = (userId: string, systemKey: string, capabilities: string[], active = true) => setMembership(db, actor, { userId, systemKey, capabilities, active, reason: 'Synthetic explicit access fixture' });
const login = async (key = 'catalogue', email = 'content@example.invalid') => {
  const res = await request(app).post(`/api/systems/${key}/auth/login`).set(origin).send({ email, password });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return { cookie: res.headers['set-cookie'][0].split(';')[0], csrf: res.body.data.csrfToken, headers: res.headers['set-cookie'][0] };
};
const me = (key: string, cookie: string) => request(app).get(`/api/systems/${key}/auth/me`).set('Cookie', cookie);
const business = () => Object.fromEntries(['products', 'inventory_stock_items', 'inventory_stock_movements', 'pricing_config', 'orders', 'payments', 'erp_role_permissions', 'erp_sequences'].map(t => [t, db.all(`SELECT * FROM ${t} ORDER BY 1`)]));
beforeAll(() => {
  db = new QatafoDatabase(':memory:'); bootstrapCatalogue(db); ensureSystemAccessSchema(db);
  const at = new Date().toISOString();
  for (const [id, role] of [['founder','SUPER_ADMIN'], ['content','CONTENT_MANAGER'], ['orders','ORDER_MANAGER']]) db.run(`INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES (?,?,?,?,?,1,?,?)`, id, `${id}@example.invalid`, id, passwordHash, role, at, at);
  db.run("INSERT INTO products(id,name,status,final_price,created_at,updated_at) VALUES ('g3_product','Scoped catalogue definition','ACTIVE',137.55,?,?)", at, at);
});
beforeEach(() => {
  // The real governance UI now records durable command receipts. Clear synthetic
  // children before parents, without weakening the production RESTRICT foreign key.
  if (db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='system_command_receipts'")) db.run('DELETE FROM system_command_receipts');
  db.run('DELETE FROM system_sessions'); db.run('DELETE FROM system_memberships');
  db.run('UPDATE admin_users SET active=1,password_hash=?,totp_enabled=0,totp_secret=NULL,totp_last_step=0 WHERE id IN (?,?,?)', passwordHash, 'founder', 'content', 'orders');
  put('founder', 'admin', ['access:read', 'access:manage']); put('content', 'catalogue', ['catalogue:read']); put('orders', 'catalogue', ['catalogue:read']);
  app = express(); app.use(express.json()); mountIndependentSystems(app, db, true);
  app.get('/legacy-protected', requireAdmin(db), (_req, res) => res.json({ ok: true }));
});
afterAll(() => db.close());

for (const system of INDEPENDENT_SYSTEMS) it(`${system.id}: dedicated ${system.key} entry/login are real HTTP documents with bounded foundation claims`, async () => {
  for (const path of [`/${system.key}`, `/${system.key}/login`]) {
    const res = await request(app).get(path); expect(res.status).toBe(200); expect(res.text).toContain(`ZAYROVI ${system.name}`);
    expect(res.text).toContain('width=device-width'); expect(res.headers['cache-control']).toBe('private, no-store');
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'"); expect(res.text).not.toContain(password);
  }
});
it('rollout disabled creates no schema and mounts no replacement legacy pages', () => {
  const clean = new QatafoDatabase(':memory:');
  try { const before = clean.all('SELECT * FROM sqlite_schema ORDER BY name'); mountIndependentSystems(express(), clean, false); expect(clean.all('SELECT * FROM sqlite_schema ORDER BY name')).toEqual(before); }
  finally { clean.close(); }
});
it('no automatic memberships or SUPER_ADMIN bypass exists', async () => {
  const before = db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id');
  const res = await request(app).post('/api/systems/catalogue/auth/login').set(origin).send({ email: 'founder@example.invalid', password });
  expect(res.status).toBe(403); expect(res.body.code).toBe('SYSTEM_MEMBERSHIP_REQUIRED');
  expect(db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id')).toEqual(before);
  expect(db.all('SELECT * FROM system_sessions')).toEqual([]);
});
it('shared password verification produces hashed, system-scoped sessions, not another identity database', async () => {
  const s = await login(); expect(s.headers).toContain('HttpOnly'); expect(s.headers).toContain('SameSite=Strict'); expect(s.headers).toContain('Path=/api/systems/catalogue');
  const session = db.get<any>('SELECT * FROM system_sessions'); expect(session.id).toBe(hash(s.cookie.split('=')[1])); expect(session.csrf_hash).toBe(hash(s.csrf)); expect(session.identity_fingerprint).toBe(identityFingerprint(db.get('SELECT * FROM admin_users WHERE id=?', 'content')));
  expect((await me('catalogue', s.cookie)).status).toBe(200); expect(db.all('PRAGMA foreign_key_check')).toEqual([]);
});
it('a legacy session cannot enter the scoped API and a scoped session cannot enter the legacy guard', async () => {
  const legacy = createAdminSession(db, { id: 'founder' });
  expect((await me('catalogue', `${sessionCookieName()}=${legacy.token}`)).status).toBe(401);
  const s = await login(); expect((await request(app).get('/legacy-protected').set('Cookie', s.cookie)).status).toBe(401);
});
it('neither another system nor a renamed cookie can borrow a Catalogue token', async () => {
  put('content', 'cms', ['workspace:read']); const s = await login();
  expect((await me('cms', s.cookie)).status).toBe(401);
  const raw = s.cookie.split('=')[1]; expect((await me('cms', `${cookieName('cms')}=${raw}`)).status).toBe(401);
  expect((await me('catalogue', s.cookie + '; ' + s.cookie)).status).toBe(401);
});
it('wrong/missing/cross-site origins cannot log in or write a session', async () => {
  for (const headers of [{ Host: 'systems.test' }, { Host: 'systems.test', Origin: 'https://evil.invalid' }, { ...origin, 'Sec-Fetch-Site': 'cross-site' }, { ...origin, Origin: 'https://systems.test' }]) {
    expect((await request(app).post('/api/systems/catalogue/auth/login').set(headers).send({ email: 'content@example.invalid', password })).status).toBe(403);
  }
  expect(db.all('SELECT * FROM system_sessions')).toEqual([]);
});
it('bad credentials are throttled across system identities, without a session or business write', async () => {
  const before = business();
  for (let i = 0; i < 8; i++) expect((await request(app).post(`/api/systems/${i % 2 ? 'cms' : 'catalogue'}/auth/login`).set(origin).send({ email: 'content@example.invalid', password: 'invalid' })).status).toBe(401);
  const blocked = await request(app).post('/api/systems/admin/auth/login').set(origin).send({ email: 'content@example.invalid', password });
  expect(blocked.status).toBe(429); expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0); expect(business()).toEqual(before);
});
it('MFA is checked for an existing member; a missing membership is never provisioned by the login', async () => {
  db.run("UPDATE admin_users SET totp_enabled=1 WHERE id='content'");
  const res = await request(app).post('/api/systems/catalogue/auth/login').set(origin).send({ email: 'content@example.invalid', password });
  expect(res.status).toBe(401); expect(res.body.code).toBe('TOTP_REQUIRED'); expect(db.all('SELECT * FROM system_sessions')).toEqual([]);
});
it('a scoped membership is necessary but cannot override legacy domain denial', async () => {
  const s = await login('catalogue', 'orders@example.invalid');
  expect((await request(app).get('/api/systems/catalogue/catalogue/products').set('Cookie', s.cookie)).status).toBe(403);
});
it('membership without the exact capability cannot call the Catalogue read port', async () => {
  put('content', 'catalogue', []); const s = await login();
  expect((await request(app).get('/api/systems/catalogue/catalogue/products').set('Cookie', s.cookie)).status).toBe(403);
});
it('Catalogue pilot preserves legacy identity/price projection and is business-read-only without bootstrap', async () => {
  const s = await login(); const before = business(); const changes = db.get<any>('SELECT total_changes() n').n;
  const res = await request(app).get('/api/systems/catalogue/catalogue/products?search=Scoped'); expect(res.status).toBe(401);
  const allowed = await request(app).get('/api/systems/catalogue/catalogue/products?search=Scoped').set('Cookie', s.cookie);
  expect(allowed.status).toBe(200); const expected = listProducts(db, { search: 'Scoped', page: 1, pageSize: 30 }).data[0];
  expect(allowed.body.data.items[0]).toMatchObject({ id: expected.id, name: expected.name, price: { amount: expected.final_price, editable: false } });
  expect((await request(app).get('/api/systems/catalogue/catalogue/products/g3_product').set('Cookie', s.cookie)).status).toBe(200);
  expect((await request(app).post('/api/systems/catalogue/catalogue/products').set(origin).set('Cookie', s.cookie).set('x-csrf-token', s.csrf).send({ name: 'must not write' })).status).toBe(404);
  expect(business()).toEqual(before); expect(db.get<any>('SELECT total_changes() n').n).toBe(changes);
});
it('invalid read pagination is rejected without SQL/business changes', async () => {
  const s = await login(); const before = business();
  for (const page of ['NaN','1.2','-1','999999999']) expect((await request(app).get('/api/systems/catalogue/catalogue/products').query({ page }).set('Cookie', s.cookie)).status).toBe(400);
  expect(business()).toEqual(before);
});
it('logout requires the current system CSRF and strict origin', async () => {
  const s = await login();
  for (const headers of [{ ...origin }, { ...origin, 'x-csrf-token': 'wrong' }, { Host: 'systems.test', Origin: 'http://evil.invalid', 'x-csrf-token': s.csrf }]) expect((await request(app).post('/api/systems/catalogue/auth/logout').set(headers).set('Cookie', s.cookie)).status).toBe(403);
  expect((await me('catalogue', s.cookie)).status).toBe(200);
});
it('logout revokes its replay; logout-all is confined to the current system', async () => {
  put('content', 'cms', ['workspace:read']); const a = await login(), b = await login(), cms = await login('cms');
  expect((await request(app).post('/api/systems/catalogue/auth/logout-all').set(origin).set('Cookie', a.cookie).set('x-csrf-token', a.csrf)).status).toBe(200);
  expect((await me('catalogue', a.cookie)).status).toBe(401); expect((await me('catalogue', b.cookie)).status).toBe(401); expect((await me('cms', cms.cookie)).status).toBe(200);
  const c = await login(); expect((await request(app).post('/api/systems/catalogue/auth/logout').set(origin).set('Cookie', c.cookie).set('x-csrf-token', c.csrf)).status).toBe(200); expect((await me('catalogue', c.cookie)).status).toBe(401);
});
for (const change of ['membership', 'inactive-user', 'password', 'expired', 'mfa-enabled']) it(`${change} invalidates old system sessions immediately`, async () => {
  const s = await login();
  if (change === 'membership') put('content', 'catalogue', ['catalogue:read'], false);
  if (change === 'inactive-user') db.run("UPDATE admin_users SET active=0 WHERE id='content'");
  if (change === 'password') db.run("UPDATE admin_users SET password_hash='changed-password-hash' WHERE id='content'");
  if (change === 'expired') db.run("UPDATE system_sessions SET expires_at='2000-01-01'");
  if (change === 'mfa-enabled') db.run("UPDATE admin_users SET totp_enabled=1 WHERE id='content'");
  expect((await me('catalogue', s.cookie)).status).toBe(401);
});
it('membership governance requires explicit admin capability AND the old identity-management authority', async () => {
  put('content', 'admin', ['access:read','access:manage']); const s = await login('admin');
  expect((await request(app).get('/api/systems/admin/access/users').set('Cookie', s.cookie)).status).toBe(403);
  expect((await request(app).put('/api/systems/admin/access/memberships').set(origin).set('Cookie', s.cookie).set('x-csrf-token', s.csrf).send({ userId:'content',systemKey:'finance',active:true,capabilities:['workspace:read'],reason:'forged access grant' })).status).toBe(403);
});
it('Administration implements audited explicit grants, revocation and safe identity projection', async () => {
  const admin = await login('admin','founder@example.invalid');
  const directory = await request(app).get('/api/systems/admin/access/users').set('Cookie', admin.cookie);
  expect(directory.status).toBe(200); expect(JSON.stringify(directory.body)).not.toContain('password_hash');
  const body = { userId: 'content', systemKey: 'cms', active: true, capabilities: ['workspace:read'], reason: 'Explicit scoped CMS access' };
  expect((await request(app).put('/api/systems/admin/access/memberships').set(origin).set('Cookie', admin.cookie).set('x-csrf-token', admin.csrf).send(body)).status).toBe(200);
  const cms = await login('cms');
  expect((await request(app).put('/api/systems/admin/access/memberships').set(origin).set('Cookie', admin.cookie).set('x-csrf-token', admin.csrf).send({ ...body,active:false })).status).toBe(200);
  expect((await me('cms',cms.cookie)).status).toBe(401);
  expect(db.get<any>("SELECT COUNT(*) n FROM audit_logs WHERE action='SYSTEM_MEMBERSHIP_CHANGED'").n).toBeGreaterThan(0);
});
it('legacy identity-governance bridge is explicit, CSRF protected and cannot grant invented capabilities', async () => {
  const old = createAdminSession(db, { id: 'founder' }); const cookie = `${sessionCookieName()}=${old.token}`;
  const body = { userId:'content',systemKey:'cms',active:true,capabilities:['workspace:read'],reason:'Bootstrap explicit access membership' };
  expect((await request(app).put('/api/admin/system-access/memberships').set(origin).set('Cookie',cookie).send(body)).status).toBe(403);
  expect((await request(app).put('/api/admin/system-access/memberships').set(origin).set('Cookie',cookie).set('x-csrf-token',old.csrfToken).send({ ...body,capabilities:['finance:collect'] })).status).toBe(400);
  expect((await request(app).put('/api/admin/system-access/memberships').set(origin).set('Cookie',cookie).set('x-csrf-token',old.csrfToken).send(body)).status).toBe(200);
});
it('audit records never contain plaintext passwords, raw session tokens or CSRF secrets', async () => {
  const s = await login(); const audit = JSON.stringify(db.all("SELECT * FROM audit_logs WHERE module='SYSTEM_ACCESS'"));
  for (const secret of [password,s.cookie.split('=')[1],s.csrf]) expect(audit).not.toContain(secret);
});
it('the actual server mounts enabled entry/login/API routes without replacing old Admin subroutes', async () => {
  const old = process.env.ZAYROVI_INDEPENDENT_SYSTEMS; process.env.ZAYROVI_INDEPENDENT_SYSTEMS='on';
  try {
    const server = await import('../src/server');
    expect((await request(server.app).get('/catalogue/login')).status).toBe(200);
    expect((await request(server.app).get('/api/systems/catalogue/auth/me')).status).toBe(401);
    expect((await request(server.app).get('/api/admin/catalogue/health')).status).toBe(401);
    expect((await request(server.app).get('/admin/legacy')).status).toBe(200);
    server.db.close();
  } finally { if(old===undefined)delete process.env.ZAYROVI_INDEPENDENT_SYSTEMS;else process.env.ZAYROVI_INDEPENDENT_SYSTEMS=old; }
});

it('MFA success is scoped and replay of the same TOTP step cannot create another session', async () => {
  const secret = 'JBSWY3DPEHPK3PXP';
  db.run("UPDATE admin_users SET totp_enabled=1,totp_secret=? WHERE id='content'", sealTotpSecret(secret));
  const body = { email: 'content@example.invalid', password, otp: totpCode(secret) };
  const first = await request(app).post('/api/systems/catalogue/auth/login').set(origin).send(body);
  expect(first.status).toBe(200);
  expect((await request(app).post('/api/systems/catalogue/auth/login').set(origin).send(body)).status).toBe(401);
  const cookie = first.headers['set-cookie'][0].split(';')[0]; expect((await me('catalogue',cookie)).status).toBe(200);
  db.run("UPDATE admin_users SET totp_secret=? WHERE id='content'", sealTotpSecret('JBSWY3DPEHPK3PXQ'));
  expect((await me('catalogue',cookie)).status).toBe(401);
});
async function functionalDom(key: string, cookie: string) {
  const page = await request(app).get('/'+key);
  return new JSDOM(page.text, { url: 'http://systems.test/'+key, runScripts: 'dangerously', beforeParse(window) {
    (window.crypto as any).randomUUID = randomUUID;
    (window as any).fetch = async (url: string, options: any = {}) => {
      const method = String(options.method || 'GET').toLowerCase();
      let call = (request(app) as any)[method](url).set(origin).set('Cookie',cookie);
      for (const [name,value] of Object.entries(options.headers || {})) call = call.set(name,String(value));
      const result = await call.send(options.body ? JSON.parse(options.body) : undefined);
      return { ok: result.status >= 200 && result.status < 300, status: result.status, json: async () => result.body };
    };
  }});
}
it('Catalogue UI loads actual API rows, searches and renders untrusted product names only as text', async () => {
  const s = await login(); db.run("UPDATE products SET name=? WHERE id='g3_product'", '<img src=x onerror=alert(1)>Scoped');
  const dom = await functionalDom('catalogue',s.cookie);
  try {
    await vi.waitFor(() => expect(dom.window.document.querySelectorAll('#products tr').length).toBeGreaterThan(0));
    const doc = dom.window.document;
    expect(doc.querySelector('#products img')).toBeNull();
    const search = doc.querySelector('#search') as HTMLInputElement; search.value = 'Scoped';
    (doc.querySelector('#find') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(doc.querySelector('#products')!.textContent).toContain('<img src=x onerror=alert(1)>Scoped'));
    expect(doc.querySelector('#products')!.textContent).toContain('137.55');
    (doc.querySelector('#products button') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(doc.querySelector('#detail')!.textContent).toContain('g3_product'));
  } finally { dom.window.close(); db.run("UPDATE products SET name='Scoped catalogue definition' WHERE id='g3_product'"); }
});
it('Administration UI loads real memberships and can grant access through its scoped protected API', async () => {
  const s = await login('admin','founder@example.invalid'); const dom = await functionalDom('admin',s.cookie);
  try {
    const doc = dom.window.document;
    await vi.waitFor(() => expect(doc.querySelector('#review-rows')!.textContent).toContain('content@example.invalid'));
    const userCard = [...doc.querySelectorAll('#review-rows > div')].find(card => card.textContent!.includes('content@example.invalid'))!;
    (userCard.querySelector('button') as HTMLButtonElement).click();
    expect((doc.querySelector('#member-user') as HTMLSelectElement).value).toBe('content');
    const system = doc.querySelector('#member-system') as HTMLSelectElement; system.value='cms'; system.dispatchEvent(new dom.window.Event('change'));
    await vi.waitFor(() => expect(doc.querySelector('#member-load')).toBeTruthy());
    (doc.querySelector('#member-load') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(doc.querySelector('#notice')!.textContent).toContain('عضوية جديدة'));
    (doc.querySelector('#member-capabilities') as HTMLInputElement).value='cms:read';
    (doc.querySelector('#member-reason') as HTMLTextAreaElement).value='Explicit membership from functional UI test';
    doc.querySelector('#membership-form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
    await vi.waitFor(() => expect(db.get<any>("SELECT active FROM system_memberships WHERE user_id='content' AND system_key='cms'")?.active).toBe(1));
    expect(doc.querySelector('#catalogue')!.classList.contains('hidden')).toBe(true);
  } finally { dom.window.close(); }
});
it('membership grant, affected-session revocation and audit are one transaction on audit failure', async () => {
  const s = await login();
  const memberships = db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id');
  const sessions = db.all('SELECT * FROM system_sessions ORDER BY id');
  const original = db.run.bind(db);
  const spy = vi.spyOn(db,'run').mockImplementation((sql: string, ...args: any[]) => {
    if (/INSERT INTO audit_logs/i.test(sql)) throw new Error('SYNTHETIC_AUDIT_FAILURE');
    return original(sql,...args);
  });
  try { expect(() => put('content','catalogue',[],false)).toThrow('SYNTHETIC_AUDIT_FAILURE'); }
  finally { spy.mockRestore(); }
  expect(db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id')).toEqual(memberships);
  expect(db.all('SELECT * FROM system_sessions ORDER BY id')).toEqual(sessions);
  expect((await me('catalogue',s.cookie)).status).toBe(200);
});
it('additive access schema preserves existing business rows through two real file reopens, with indexed child FKs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'zayrovi-system-access-')); const filename=path.join(dir,'fixture.sqlite');
  let fileDb: QatafoDatabase | undefined;
  try {
    fileDb = new QatafoDatabase(filename);
    fileDb.run("INSERT INTO products(id,name,final_price,created_at,updated_at) VALUES ('access_preserve','Preserve agreed projection',79.5,'2026-11-29','2026-11-29')");
    fileDb.run("INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES ('reopen_governor','reopen@example.invalid','Reopen governor',?,'SUPER_ADMIN',1,'2026-11-29','2026-11-29')", passwordHash);
    const before = fileDb.all('SELECT * FROM products ORDER BY id');
    const markers = fileDb.all('SELECT * FROM applied_data_migrations ORDER BY 1');
    const users = fileDb.all('SELECT * FROM admin_users ORDER BY id');
    ensureSystemAccessSchema(fileDb); ensureSystemAccessSchema(fileDb);
    const user = users[0] as any; setMembership(fileDb,{id:user.id,name:user.name},{userId:user.id,systemKey:'catalogue',active:true,capabilities:['catalogue:read'],reason:'Explicit file-reopen fixture'});
    const members = fileDb.all('SELECT * FROM system_memberships');
    for (let i=0;i<2;i++) {
      fileDb.close(); fileDb=new QatafoDatabase(filename); ensureSystemAccessSchema(fileDb);
      expect(fileDb.all('SELECT * FROM products ORDER BY id')).toEqual(before);
      expect(fileDb.all('SELECT * FROM applied_data_migrations ORDER BY 1')).toEqual(markers);
      expect(fileDb.all('SELECT * FROM admin_users ORDER BY id')).toEqual(users);
      expect(fileDb.all('SELECT * FROM system_memberships')).toEqual(members);
      expect(fileDb.get('PRAGMA integrity_check')).toEqual({integrity_check:'ok'});
      expect(fileDb.all('PRAGMA foreign_key_check')).toEqual([]);
    }
    const added = inspectDatabaseSchema(fileDb).filter(t=>['system_memberships','system_sessions'].includes(t.name));
    expect(added).toHaveLength(2); expect(added.flatMap(t=>t.foreignKeys.filter(f=>!f.childLookupIndexed))).toEqual([]);
  } finally { fileDb?.close(); fs.rmSync(dir,{recursive:true,force:true}); }
});
it('all 56 inventoried legacy section URLs retain the existing SPA document, not the new governance page', async () => {
  expect(legacyScreens).toHaveLength(56);
  const legacy = await request(app).get('/admin/legacy'); expect(legacy.status).toBe(200);
  for (const screen of legacyScreens) {
    const res = await request(app).get(screen.current_url+'&focus=preserved-record&request=PENDING');
    expect(res.status,screen.current_url).toBe(200); expect(res.text,screen.current_url).toBe(legacy.text);
    expect(res.headers['cache-control']).toBe('private, no-store');
  }
  const main = await request(app).get('/admin'); expect(main.text).not.toBe(legacy.text); expect(main.text).toContain('ZAYROVI Administration');
});

it('current identity discovers only its active explicit memberships without issuing destination sessions', async () => {
  put('content','crm',['workspace:read','crm:read']);
  put('content','cms',['workspace:read','cms:read'],false);
  const session=await login('catalogue');
  const before=db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id');
  const sessions=db.get<any>('SELECT COUNT(*) n FROM system_sessions').n;
  const result=await me('catalogue',session.cookie);
  expect(result.status).toBe(200);
  expect(result.body.data.memberships).toEqual(['catalogue','crm']);
  expect(result.body.data.memberships).not.toContain('admin');
  expect(result.body.data.memberships).not.toContain('cms');
  expect(db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id')).toEqual(before);
  expect(db.get<any>('SELECT COUNT(*) n FROM system_sessions').n).toBe(sessions);
  expect((await request(app).get('/api/systems/crm/auth/me').set('Cookie',session.cookie)).status).toBe(401);
  expect((await request(app).get('/api/systems/catalogue/auth/me')).status).toBe(401);
  put('content','crm',['workspace:read','crm:read'],false);
  expect((await me('catalogue',session.cookie)).body.data.memberships).toEqual(['catalogue']);
});
it('every real system entry uses the approved token shell, original artwork and nonce-only executable code', async () => {
  for(const system of INDEPENDENT_SYSTEMS){
    const res=await request(app).get('/'+system.key+'/login');
    expect(res.text).toContain('data-system="'+system.key+'"');
    expect(res.text).toContain('--primary:#1d4ed8');
    expect(res.text).toContain('data:image/svg+xml;base64,');
    const doc=new JSDOM(res.text).window.document;
    expect(doc.querySelector('.system-brand img')?.getAttribute('alt')).toBe('ZAYROVI');
    expect(doc.querySelector('#assigned-systems')).not.toBeNull();
    expect(doc.querySelectorAll('script:not([nonce]),style:not([nonce])')).toHaveLength(0);
    expect(res.headers['content-security-policy']).toContain('img-src data:');
    expect(res.headers['content-security-policy']).not.toContain("'unsafe-inline'");
    expect(res.text).not.toContain('localStorage');
  }
});
it('real interface token distribution is reproducible from the approved dossier and unmodified mark', async () => {
  const { spawnSync }=await import('node:child_process');
  const result=spawnSync(process.execPath,['scripts/build-experience-design.mjs','--check'],{cwd:process.cwd(),encoding:'utf8'});
  expect(result.status,result.stderr).toBe(0);
});
it('only the dedicated Admin shell contains the authenticated sixteen-system launchpad',async()=>{
  const admin=await request(app).get('/admin');const crm=await request(app).get('/crm');
  expect(new JSDOM(admin.text).window.document.querySelector('#system-launchpad')).not.toBeNull();
  expect(new JSDOM(crm.text).window.document.querySelector('#system-launchpad')).toBeNull();
  expect(new JSDOM(admin.text).window.document.querySelectorAll('.launchpad-card')).toHaveLength(0);
  expect((await request(app).get('/api/systems/admin/auth/me')).status).toBe(401);
});
