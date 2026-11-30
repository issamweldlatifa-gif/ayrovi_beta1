/** Owner-authorized narrow G1 security fix. No production connection or migration. */
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { QatafoDatabase } from '../src/db/database';
import { createAdminSession, requireAdmin, resolveAdmin, sessionCookieName } from '../src/admin/auth';
import { requireErpPermission } from '../src/erp-core/permissions';
import { createCatalogueRouter } from '../src/catalogue/routes';
import * as bootstrap from '../src/catalogue/bootstrap';
import { requireCatalogue } from '../src/catalogue/permissions';

const prefix = '/api/admin/catalogue';
let db: QatafoDatabase;
const sessions: Record<string, { cookie: string; csrfToken: string }> = {};
const mount = () => { const app = express(); app.use(express.json()); app.use(prefix, createCatalogueRouter(db)); return app; };
const roleNames = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'ORDER_MANAGER'] as const;
let routes: Array<{ method: string; path: string }>;
const url = (route: string) => prefix + route.replace(/:id/g, 'g1_absent');
const snapshot = () => ({
  schema: db.all("SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY type,name"),
  grants: db.all("SELECT * FROM erp_role_permissions ORDER BY id"),
  sequences: db.all('SELECT * FROM erp_sequences ORDER BY sequence_key'),
  products: db.all('SELECT * FROM products ORDER BY id'),
});
const changes = () => db.get<{ n: number }>('SELECT total_changes() n')!.n;
function sessionFor(role: string, suffix = role, active = 1) {
  const now = new Date().toISOString(); const id = `g1sec_${suffix}`;
  db.run(`INSERT INTO admin_users (id,email,name,password_hash,role,active,created_at,updated_at) VALUES (?,?,?,'unused-fixture-hash',?,?,?,?)`,
    id, `${id}@example.invalid`, id, role, active, now, now);
  const session = createAdminSession(db, { id });
  return { cookie: `${sessionCookieName()}=${session.token}`, csrfToken: session.csrfToken };
}
const resetGrants = () => {
  db.run("DELETE FROM erp_role_permissions WHERE module_key='catalog'");
  db.run("DELETE FROM erp_sequences WHERE sequence_key IN ('product_code','variant_sku')");
};
function grant(role: string, action: string, resource: string, granted = 1) {
  const now = new Date().toISOString();
  db.run(`INSERT INTO erp_role_permissions (id,role,module_key,action,resource_type,scope,granted,origin,created_at,updated_at) VALUES (?,?,'catalog',?,?,'all',?,'MANUAL',?,?)`,
    `g1sec_${role}_${action}_${resource}`, role, action, resource, granted, now, now);
}
// Test-only SQL tracing observes attempted writes, even idempotent schema writes.
function trace() {
  const events: Array<{ kind: string; sql: string }> = [];
  const run = db.run.bind(db), all = db.all.bind(db), schema = db.runSchema.bind(db);
  const spies = [
    vi.spyOn(db, 'run').mockImplementation((sql: string, ...args: any[]) => { events.push({ kind: 'run', sql }); return run(sql, ...args); }),
    vi.spyOn(db, 'all').mockImplementation((sql: string, ...args: any[]) => { events.push({ kind: 'read', sql }); return all(sql, ...args); }),
    vi.spyOn(db, 'runSchema').mockImplementation((sql: string) => { events.push({ kind: 'schema', sql }); return schema(sql); }),
  ];
  const boot = vi.spyOn(bootstrap, 'bootstrapCatalogue');
  return { events, boot, stop: () => { spies.forEach(s => s.mockRestore()); boot.mockRestore(); } };
}

beforeAll(() => {
  expect(process.env.NODE_ENV).toBe('test'); expect(process.env.DATABASE_PATH).toBe(':memory:');
  db = new QatafoDatabase(':memory:');
  for (const role of roleNames) sessions[role] = sessionFor(role);
  sessions.expired = sessionFor('SUPER_ADMIN', 'expired');
  db.run("UPDATE admin_sessions SET expires_at='2000-01-01T00:00:00.000Z' WHERE user_id='g1sec_expired'");
  sessions.inactive = sessionFor('SUPER_ADMIN', 'inactive', 0);
  routes = (createCatalogueRouter(db) as any).stack.filter((l: any) => l.route).map((l: any) => ({ method: Object.keys(l.route.methods)[0], path: l.route.path }));
  resetGrants();
});
afterAll(() => db?.close());

describe('Catalogue rejects requests before any initialization or pre-decision write', () => {
  // Actual routes, fresh router per request: never hide a first-request boot behind
  // a previously authorized request. No cookie, forged, expired, inactive, CSRF.
  for (const credential of ['anonymous', 'forged', 'expired', 'inactive'] as const) {
    it(`${credential}: all 34 routes reject with zero DB changes, zero attempted writes, zero bootstrap`, async () => {
      resetGrants(); const before = snapshot(); const count = changes(); const t = trace();
      try {
        for (const r of routes) {
          let call = (request(mount()) as any)[r.method](url(r.path));
          if (credential !== 'anonymous') call = call.set('Cookie', credential === 'forged' ? `${sessionCookieName()}=not-a-session` : sessions[credential].cookie);
          expect((await call.send({})).status, `${r.method} ${r.path}`).toBe(401);
        }
        expect(t.boot).not.toHaveBeenCalled();
        expect(t.events.filter(e => e.kind !== 'read')).toEqual([]);
        expect(changes()).toBe(count); expect(snapshot()).toEqual(before);
      } finally { t.stop(); }
    });
  }
  for (const mode of ['missing', 'invalid'] as const) {
    it(`${mode} CSRF: every mutation fails before any write or bootstrap even with SUPER_ADMIN`, async () => {
      resetGrants(); const before = snapshot(); const count = changes(); const t = trace();
      try {
        for (const r of routes.filter(r => r.method !== 'get')) {
          let call = (request(mount()) as any)[r.method](url(r.path)).set('Cookie', sessions.SUPER_ADMIN.cookie);
          if (mode === 'invalid') call = call.set('x-csrf-token', 'incorrect-fixture');
          expect((await call.send({})).status).toBe(403);
        }
        expect(t.boot).not.toHaveBeenCalled(); expect(t.events.filter(e => e.kind !== 'read')).toEqual([]);
        expect(changes()).toBe(count); expect(snapshot()).toEqual(before);
      } finally { t.stop(); }
    });
  }
  for (const role of ['ADMIN', 'CONTENT_MANAGER', 'ORDER_MANAGER'] as const) {
    it(`${role} without grants: all routes deny, never seed their own authorization; denial audit preserved`, async () => {
      resetGrants(); const before = snapshot(); const t = trace();
      try {
        for (const r of routes) {
          const start = t.events.length;
          const result = await (request(mount()) as any)[r.method](url(r.path)).set('Cookie', sessions[role].cookie)
            .set('x-csrf-token', sessions[role].csrfToken).send({});
          expect(result.status).toBe(403);
          const events = t.events.slice(start);
          const decisionRead = events.findIndex(e => e.kind === 'read' && e.sql.includes('granted=1'));
          const firstWrite = events.findIndex(e => e.kind !== 'read');
          expect(decisionRead).toBeGreaterThanOrEqual(0); expect(firstWrite).toBeGreaterThan(decisionRead);
          const writes = events.filter(e => e.kind !== 'read');
          expect(writes.length).toBeGreaterThan(0);
          expect(writes.every(e => e.kind === 'run' && /INSERT INTO (audit_logs|erp_audit_changes)\b/.test(e.sql))).toBe(true);
        }
        expect(t.boot).not.toHaveBeenCalled(); expect(snapshot()).toEqual(before);
      } finally { t.stop(); }
    });
  }
  it('unknown Catalogue paths do not run a boot middleware', async () => {
    const before = snapshot(); const t = trace();
    try {
      expect((await request(mount()).get(prefix + '/not-a-route')).status).toBe(404);
      expect(t.boot).not.toHaveBeenCalled(); expect(t.events).toEqual([]); expect(snapshot()).toEqual(before);
    } finally { t.stop(); }
  });
});

describe('Catalogue retains existing permissions and authorized bootstrap behavior', () => {
  it('health uses product READ (not dashboard, another resource, or a new grant)', async () => {
    resetGrants(); grant('CONTENT_MANAGER', 'read', 'category');
    const before = snapshot();
    expect((await request(mount()).get(prefix + '/health').set('Cookie', sessions.CONTENT_MANAGER.cookie)).status).toBe(403);
    expect(snapshot()).toEqual(before);
    grant('CONTENT_MANAGER', 'read', 'product', 0);
    expect((await request(mount()).get(prefix + '/health').set('Cookie', sessions.CONTENT_MANAGER.cookie)).status).toBe(403);
    expect(db.get<any>("SELECT COUNT(*) n FROM erp_role_permissions WHERE module_key='catalog'").n).toBe(2);
  });
  it('a read-only grant cannot use a mutation to trigger missing write grants', async () => {
    resetGrants(); grant('CONTENT_MANAGER', 'read', 'product');
    const before = snapshot(); const t = trace();
    try {
      expect((await request(mount()).post(prefix + '/products').set('Cookie', sessions.CONTENT_MANAGER.cookie)
        .set('x-csrf-token', sessions.CONTENT_MANAGER.csrfToken).send({ name: 'must not create' })).status).toBe(403);
      expect(t.boot).not.toHaveBeenCalled(); expect(snapshot()).toEqual(before);
    } finally { t.stop(); }
  });
  it('per-resource checks run before lazy boot, not only a broad read check', async () => {
    resetGrants(); grant('CONTENT_MANAGER', 'read', 'product');
    const before = snapshot(); const t = trace();
    try {
      expect((await request(mount()).get(prefix + '/categories').set('Cookie', sessions.CONTENT_MANAGER.cookie)).status).toBe(403);
      expect(t.boot).not.toHaveBeenCalled(); expect(snapshot()).toEqual(before);
    } finally { t.stop(); }
  });
  it('existing explicitly granted READ reaches health; bootstrap never revives an edited deny row', async () => {
    resetGrants(); grant('CONTENT_MANAGER', 'read', 'product'); grant('CONTENT_MANAGER', 'create', 'product', 0);
    const app = mount(); const t = trace();
    try {
      const result = await request(app).get(prefix + '/health').set('Cookie', sessions.CONTENT_MANAGER.cookie);
      expect(result.status).toBe(200); expect(result.body.data.module).toBe('catalog'); expect(result.body.data.sequencesReady).toBe(2);
      expect(t.boot).toHaveBeenCalledTimes(1);
      const readIndex = t.events.findIndex(e => e.kind === 'read' && e.sql.includes('granted=1'));
      expect(readIndex).toBeGreaterThanOrEqual(0); expect(t.events.findIndex(e => e.kind !== 'read')).toBeGreaterThan(readIndex);
      expect(db.get<any>("SELECT granted FROM erp_role_permissions WHERE id='g1sec_CONTENT_MANAGER_create_product'").granted).toBe(0);
      const grants = db.all("SELECT * FROM erp_role_permissions ORDER BY id");
      expect((await request(app).get(prefix + '/health').set('Cookie', sessions.CONTENT_MANAGER.cookie)).status).toBe(200);
      expect(db.all("SELECT * FROM erp_role_permissions ORDER BY id")).toEqual(grants);
    } finally { t.stop(); }
  });
  it('SUPER_ADMIN retains access with no grant rows, with lazy bootstrap once after an authorized request', async () => {
    resetGrants(); const app = mount(); const t = trace();
    try {
      expect((await request(app).get(prefix + '/products')).status).toBe(401);
      expect(t.boot).not.toHaveBeenCalled();
      expect((await request(app).get(prefix + '/products').set('Cookie', sessions.SUPER_ADMIN.cookie)).status).toBe(200);
      expect((await request(app).get(prefix + '/products').set('Cookie', sessions.SUPER_ADMIN.cookie)).status).toBe(200);
      expect(t.boot).toHaveBeenCalledTimes(1);
    } finally { t.stop(); }
  });
  it('seeded legacy roles keep health/product read parity without granting ORDER_MANAGER access', async () => {
    bootstrap.bootstrapCatalogue(db);
    const before = db.all("SELECT * FROM erp_role_permissions ORDER BY id");
    for (const role of roleNames) {
      for (const route of ['/health', '/products']) {
        expect((await request(mount()).get(prefix + route).set('Cookie', sessions[role].cookie)).status).toBe(role === 'ORDER_MANAGER' ? 403 : 200);
      }
    }
    expect(db.all("SELECT * FROM erp_role_permissions ORDER BY id")).toEqual(before);
  });
  it('HEAD health also requires the same session and read right; OPTIONS makes no initialization writes', async () => {
    resetGrants(); const app = mount(); const t = trace();
    try {
      expect((await request(app).head(prefix + '/health')).status).toBe(401);
      expect((await request(app).head(prefix + '/health').set('Cookie', sessions.ORDER_MANAGER.cookie)).status).toBe(403);
      // Express can answer OPTIONS as protocol metadata, without executing GET.
      await request(app).options(prefix + '/health');
      expect(t.boot).not.toHaveBeenCalled();
      expect(t.events.filter(e => e.kind !== 'read').every(e => /INSERT INTO (audit_logs|erp_audit_changes)\b/.test(e.sql))).toBe(true);
    } finally { t.stop(); }
  });
  it('authorized health still returns its controlled bootstrap error report', async () => {
    const app = mount(); const t = trace();
    t.boot.mockImplementationOnce(() => { throw new Error('g1-fixture-bootstrap-error'); });
    try {
      expect((await request(app).get(prefix + '/health').set('Cookie', sessions.SUPER_ADMIN.cookie)).body)
        .toEqual({ success: true, data: { module: 'catalog', error: 'g1-fixture-bootstrap-error' } });
    } finally { t.stop(); }
  });
  it('unrelated admin/ERP callers retain default session activity; Catalogue guard alone defers it', async () => {
    resetGrants(); const app = express();
    app.get('/legacy', requireAdmin(db), (_req, res) => res.json({ ok: true }));
    app.get('/erp', requireErpPermission(db, { module: 'core', action: 'read' }), (_req, res) => res.json({ ok: true }));
    app.get('/catalogue', ...requireCatalogue(db, 'read', 'product'), (_req, res) => res.json({ ok: true }));
    for (const route of ['/legacy', '/erp']) {
      const t = trace();
      try {
        expect((await request(app).get(route).set('Cookie', sessions.ORDER_MANAGER.cookie)).status).toBe(200);
        expect(t.events.some(e => e.sql.startsWith('UPDATE admin_sessions'))).toBe(true);
      } finally { t.stop(); }
    }
    const readApp = express(); readApp.get('/resolve', (req, res) => res.json({ ok: Boolean(resolveAdmin(db, req, { touchSession: false })) }));
    const t = trace();
    try {
      expect((await request(readApp).get('/resolve').set('Cookie', sessions.ORDER_MANAGER.cookie)).body.ok).toBe(true);
      expect(t.events.filter(e => e.kind !== 'read')).toEqual([]);
    } finally { t.stop(); }
  });
});
