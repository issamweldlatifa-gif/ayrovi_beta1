/** G1 compatibility + approved Catalogue security regression checks.
 * This does not implement independent systems or close the remaining G1 gates.
 */
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { inspectDatabaseSchema } from '../src/db/schemaInspection';
import { can } from '../src/erp-core/permissions';

const evidence: Record<string, unknown> = {};
afterAll(() => {
  if (process.env.G1_EVIDENCE_OUTPUT) fs.writeFileSync(path.join(process.env.G1_EVIDENCE_OUTPUT, 'application-inventory.json'), JSON.stringify(evidence, null, 2) + '\n');
});
import { app, db } from '../src/server';
import { QatafoDatabase } from '../src/db/database';
import { createCatalogueRouter } from '../src/catalogue/routes';

const prefix = '/api/admin/catalogue';
const routes = (createCatalogueRouter(db) as any).stack.filter((layer: any) => layer.route).map((layer: any) => ({
  method: Object.keys(layer.route.methods)[0], path: String(layer.route.path),
}));
const protectedRoutes = routes;
const safePath = (pattern: string) => prefix + pattern.replace(/:id/g, 'g1_absent_record');
let superAgent: any;
let csrf = '';
let ordersAgent: any;
let ordersCsrf = '';

beforeAll(async () => {
  expect(process.env.NODE_ENV).toBe('test');
  expect(process.env.DATABASE_PATH).toBe(':memory:');
  expect(process.env.ZAYROVI_BACKGROUND_JOBS).toBe('off');
  expect(fs.existsSync(path.join(process.cwd(), '.g1-isolated-worktree.json'))).toBe(true);
  expect(fs.existsSync(path.join(process.cwd(), '.git'))).toBe(false);
  expect(fs.existsSync(path.join(process.cwd(), '.env'))).toBe(false);
  superAgent = request.agent(app);
  const login = await superAgent.post('/api/admin/auth/login').send({ email: 'admin@zayrovi.com', password: 'ZayroviBeta2026!' });
  expect(login.status).toBe(200); csrf = login.body.data.csrfToken;
  const create = await superAgent.post('/api/admin/users').set('x-csrf-token', csrf).send({
    name: 'G1 fixture order manager', email: 'g1-order-manager@example.invalid', password: 'G1FixturePassword2026!', role: 'ORDER_MANAGER',
  });
  expect(create.status).toBe(201);
  ordersAgent = request.agent(app);
  const orderLogin = await ordersAgent.post('/api/admin/auth/login').send({ email: 'g1-order-manager@example.invalid', password: 'G1FixturePassword2026!' });
  expect(orderLogin.status).toBe(200); ordersCsrf = orderLogin.body.data.csrfToken;
});

describe.skipIf(!process.env.G1_ISOLATED_ROOT)('G1 isolated environment and actual Catalogue route surface', () => {
  it('keeps all 34 actual router declarations visible including health', () => {
    expect(routes).toHaveLength(34); expect(protectedRoutes).toHaveLength(34);
    expect(new Set(routes.map((r: any) => r.method + ' ' + r.path)).size).toBe(34);
    const schema = inspectDatabaseSchema(db);
    evidence.catalogueRoutes = routes.map((r: any) => ({ ...r, mount: prefix, anonymousExpectedStatus: 401 }));
    evidence.syntheticSchema = { tables: schema.length, indexes: schema.reduce((n, t) => n + t.indexes.length, 0), foreignKeyConstraints: schema.reduce((n, t) => n + t.foreignKeys.length, 0), details: schema };
  });
  it('[KNOWN GAP G1-CAT-03] legacy content permission survives an ERP deny row', () => {
    const id = 'g1_characterize_legacy_deny';
    try {
      db.run(`INSERT INTO erp_role_permissions (id,role,module_key,action,resource_type,scope,granted,origin,created_at,updated_at) VALUES (?,'CONTENT_MANAGER','content','read','product','all',0,'MANUAL',?,?)`, id, new Date().toISOString(), new Date().toISOString());
      const decision = can(db, 'CONTENT_MANAGER', { module: 'content', action: 'read', resourceType: 'product' });
      expect(decision.allowed).toBe(true); expect(decision.reason).toBe('legacy-role');
      evidence.legacyDenyRowDecision = decision;
      evidence.superAdminCatalogueDecision = can(db, 'SUPER_ADMIN', { module: 'catalog', action: 'delete', resourceType: 'product' });
    } finally { db.run('DELETE FROM erp_role_permissions WHERE id=?', id); }
  });
  it('blocks external fetch and raw TCP without making an external request', async () => {
    await expect(fetch('https://example.invalid/g1-network-probe')).rejects.toThrow('G1_EXTERNAL_NETWORK_BLOCKED');
    const socket = new net.Socket();
    try { expect(() => socket.connect({ host: 'example.invalid', port: 443 })).toThrow('G1_EXTERNAL_NETWORK_BLOCKED'); }
    finally { socket.destroy(); }
  });
  for (const r of protectedRoutes) {
    it(`anonymous ${r.method.toUpperCase()} ${r.path} is rejected by the real admin mount`, async () => {
      const response = await (request(app) as any)[r.method](safePath(r.path)).send({});
      expect(response.status).toBe(401);
    });
    it(`ORDER_MANAGER ${r.method.toUpperCase()} ${r.path} is denied with valid CSRF`, async () => {
      const response = await ordersAgent[r.method](safePath(r.path)).set('x-csrf-token', ordersCsrf).send({});
      expect(response.status).toBe(403);
    });
  }
  for (const r of protectedRoutes.filter((r: any) => r.method !== 'get')) {
    it(`SUPER_ADMIN without CSRF cannot execute ${r.method.toUpperCase()} ${r.path}`, async () => {
      const response = await superAgent[r.method](safePath(r.path)).send({});
      expect(response.status).toBe(403);
    });
  }
  it('privileged list/meta reads leave product, inventory and price rows unchanged', async () => {
    const snapshot = () => ({
      products: db.all('SELECT * FROM products ORDER BY id'), stock: db.all('SELECT * FROM inventory_stock_items ORDER BY id'),
      movements: db.all('SELECT * FROM inventory_stock_movements ORDER BY id'), pricing: db.all('SELECT * FROM pricing_config'),
    });
    const before = snapshot();
    for (const endpoint of ['/products', '/content-products', '/categories', '/brands', '/attributes', '/meta']) {
      expect((await superAgent.get(prefix + endpoint)).status).toBe(200);
    }
    expect(snapshot()).toEqual(before); // Auth/audit/metadata are intentionally not called business read-only data.
  });
  it('[FIX G1-CAT-01] mounted health requires authentication and preserves the authorized report', async () => {
    expect((await request(app).get(prefix + '/health')).status).toBe(401);
    expect((await ordersAgent.get(prefix + '/health')).status).toBe(403);
    const result = await superAgent.get(prefix + '/health');
    expect(result.status).toBe(200);
    expect(result.body.data.module).toBe('catalog');
    expect(result.body.data).toHaveProperty('grantsSeeded');
  });
  it('[FIX G1-CAT-02] a denied first read cannot trigger lazy grant bootstrap', async () => {
    const local = new QatafoDatabase(':memory:');
    try {
      local.run("DELETE FROM erp_role_permissions WHERE module_key='catalog'");
      const count = () => Number(local.get<any>("SELECT COUNT(*) n FROM erp_role_permissions WHERE module_key='catalog'")?.n);
      expect(count()).toBe(0);
      const mini = express(); mini.use(prefix, createCatalogueRouter(local));
      expect((await request(mini).get(prefix + '/products')).status).toBe(401);
      expect(count()).toBe(0);
    } finally { local.close(); }
  });
  it('legacy products and brands retain their own direct API read guards', async () => {
    for (const endpoint of ['/api/admin/products', '/api/admin/brands']) {
      expect((await request(app).get(endpoint)).status).toBe(401);
      expect((await ordersAgent.get(endpoint)).status).toBe(403);
      expect((await superAgent.get(endpoint)).status).toBe(200);
    }
  });
});
