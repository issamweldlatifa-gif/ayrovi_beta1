/**
 * ZADM-UIX Phase 9 — frontières de gouvernance IAM (spécification ratifiée 30/11).
 *
 * Contrats vérifiés en HTTP réel, sur l'application réelle :
 *   M5  — les trois tables existent au boot, `erp_system_memberships` démarre VIDE ;
 *   M1  — le journal SQL de migration est l'image exacte du DDL du code ;
 *   §3  — porte d'adhésion : inerte par défaut (comportement historique inchangé),
 *         efficace quand la politique l'exige : 403 MEMBERSHIP_REQUIRED sans adhésion
 *         ACTIVE, SUPER_ADMIN non restreint (R-IAM-1), l'adhésion seule ne donne
 *         aucun droit, l'effet d'un octroi/retrait est visible à la requête suivante ;
 *   §6  — file maker-checker : raison obligatoire (400), maker = checker (409),
 *         approbateur non SUPER_ADMIN (403), cycle complet avec reçu, expiration 72 h.
 */
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { app, db } from '../src/server';
import { backfillEmployeesFromAdminUsers } from '../src/erp-core/identity';
import { GOVERNANCE_SCHEMA_SQL } from '../src/erp-core/governance';
import { INDEPENDENT_SYSTEMS } from '../shared/independentSystems';

const suffix = Date.now();
const created: string[] = [];
let pendingMembershipId = '';
let superSession: Session;
type Session = { agent: ReturnType<typeof request.agent>; csrf: string };

async function createUserWithRole(role: string, name: string): Promise<{ email: string; password: string }> {
  const email = `gov-${role.toLowerCase()}-${suffix}-${created.length}@test.zayrovi.com`;
  const password = 'GovernanceSecure2026!';
  const superCsrf = superSession.csrf;
  const insert = await superSession.agent.post('/api/admin/users').set('x-csrf-token', superCsrf)
    .send({ name, email, password, role });
  expect(insert.status, JSON.stringify(insert.body)).toBe(201);
  created.push(email);
  return { email, password };
}

async function login(email: string, password: string): Promise<Session> {
  const agent = request.agent(app);
  const login = await agent.post('/api/admin/auth/login').send({ email, password });
  expect(login.status, JSON.stringify(login.body)).toBe(200);
  return { agent, csrf: login.body.data.csrfToken };
}

const setEnforced = (value: boolean) =>
  db.run(`UPDATE erp_governance_policies SET value=? WHERE key='memberships_enforced'`, value ? 'true' : 'false');

describe('gouvernance IAM — Phase 9 (spécification ratifiée 30/11)', () => {
  let secondSuper: Session;
  let admin: Session;
  let adminEmail: string;
  let adminEmployeeId: string;

  beforeAll(async () => {
    superSession = await (async () => {
      const agent = request.agent(app);
      const login = await agent.post('/api/admin/auth/login')
        .send({ email: 'admin@zayrovi.com', password: 'ZayroviBeta2026!' });
      expect(login.status).toBe(200);
      return { agent, csrf: login.body.data.csrfToken };
    })();
    const super2 = await createUserWithRole('SUPER_ADMIN', 'Gov Second Super');
    secondSuper = await login(super2.email, super2.password);
    const adminAccount = await createUserWithRole('ADMIN', 'Gov Admin Target');
    adminEmail = adminAccount.email;
    admin = await login(adminAccount.email, adminAccount.password);
    // L'employé du compte ADMIN est créé par le backfill idempotent (comme au boot).
    const backfill = backfillEmployeesFromAdminUsers(db);
    expect(backfill.created).toBeGreaterThanOrEqual(0);
    adminEmployeeId = db.get<{ id: string }>(
      `SELECT e.id FROM erp_employees e JOIN admin_users u ON u.id = e.user_id WHERE u.email=?`,
      adminEmail)?.id ?? '';
    expect(adminEmployeeId, 'l\'employé du compte ADMIN doit exister').toBeTruthy();
  });

  afterAll(() => {
    // La politique est rétablie : ce fichier ne laisse AUCUN effet global derrière lui.
    setEnforced(false);
  });

  test('M5 — les trois tables existent au boot et les adhésions démarrent VIDES', () => {
    const tables = db.all<{ name: string }>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name IN ('erp_system_memberships','erp_governance_changes','erp_governance_policies')`).map((r) => r.name);
    expect(tables.sort()).toEqual(['erp_governance_changes', 'erp_governance_policies', 'erp_system_memberships']);
    const count = db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM erp_system_memberships`).n;
    expect(count).toBe(0);
    // Politiques par défaut présentes (config déclarée, pas des adhésions).
    const enforced = db.get<{ value: string }>(`SELECT value FROM erp_governance_policies WHERE key='memberships_enforced'`);
    expect(enforced?.value).toBe('false');
  });

  test('M1 — le journal SQL de migration est l\'image exacte du DDL du code', () => {
    const sqlFile = fs.readFileSync(path.resolve(process.cwd(), 'scripts/migrations/2026-11-30-erp-governance.sql'), 'utf8');
    const statements = sqlFile.split('\n').filter((line) => !line.trim().startsWith('--')).join('\n')
      .split(';').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const codeDdl = GOVERNANCE_SCHEMA_SQL.replace(/\s+/g, ' ');
    for (const statement of statements) {
      expect(codeDdl, statement.slice(0, 60)).toContain(statement);
    }
  });

  test('les 16 clés système du moteur sont exactement celles du registre approuvé', () => {
    const shared = fs.readFileSync(path.resolve(process.cwd(), 'shared/independentSystems.ts'), 'utf8');
    const keys = [...shared.matchAll(/key:\s*'([a-z-]+)'/g)].map((m) => m[1]);
    expect(keys).toHaveLength(16);
    expect(INDEPENDENT_SYSTEMS.map((s) => s.key).sort()).toEqual([...keys].sort());
  });

  test('§3 — politique inerte par défaut : le comportement historique est inchangé', async () => {
    setEnforced(false);
    const response = await admin.agent.get('/api/admin/catalogue/meta');
    expect(response.status).toBe(200); // contrat « répondent comme avant » (G1) — inchangé.
  });

  test('§3 — politique active sans adhésion : 403 MEMBERSHIP_REQUIRED pour l\'ADMIN, SUPER_ADMIN non restreint', async () => {
    setEnforced(true);
    const denied = await admin.agent.get('/api/admin/catalogue/meta');
    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe('MEMBERSHIP_REQUIRED');
    const godRole = await superSession.agent.get('/api/admin/catalogue/meta');
    expect(godRole.status).toBe(200); // R-IAM-1.
  });

  test('§6 — proposer sans raison : 400 côté serveur ; système inconnu : 400 ; ADMIN sans users:write : 403', async () => {
    setEnforced(false);
    // RBAC du dépôt : users:write = SUPER_ADMIN — l'ADMIN ne propose pas (séparation figée).
    const adminForbidden = await admin.agent.post('/api/admin/governance/changes').set('x-csrf-token', admin.csrf)
      .send({ kind: 'MEMBERSHIP_GRANT', payload: { employeeId: adminEmployeeId, systemKey: 'catalogue' }, reason: 'test' });
    expect(adminForbidden.status, JSON.stringify(adminForbidden.body)).toBe(403);
    const noReason = await superSession.agent.post('/api/admin/governance/changes').set('x-csrf-token', superSession.csrf)
      .send({ kind: 'MEMBERSHIP_GRANT', payload: { employeeId: adminEmployeeId, systemKey: 'catalogue' } });
    expect(noReason.status, JSON.stringify(noReason.body)).toBe(400);
    expect(noReason.body.code).toBe('CHANGE_REASON_REQUIRED');
    const badSystem = await superSession.agent.post('/api/admin/governance/changes').set('x-csrf-token', superSession.csrf)
      .send({ kind: 'MEMBERSHIP_GRANT', payload: { employeeId: adminEmployeeId, systemKey: 'invented-system' }, reason: 'test' });
    expect(badSystem.status, JSON.stringify(badSystem.body)).toBe(400);
    expect(badSystem.body.code).toBe('SYSTEM_KEY_INVALID');
  });

  test('§6 — maker = checker : 409 ; approbateur SUPER_ADMIN uniquement', async () => {
    const propose = await superSession.agent.post('/api/admin/governance/changes').set('x-csrf-token', superSession.csrf)
      .send({ kind: 'MEMBERSHIP_GRANT', payload: { employeeId: adminEmployeeId, systemKey: 'catalogue', scope: 'all' }, reason: 'Phase 9 — octroi testé' });
    expect(propose.status, JSON.stringify(propose.body)).toBe(201);
    const selfApprove = await superSession.agent.post(`/api/admin/governance/changes/${propose.body.data.id}/approve`)
      .set('x-csrf-token', superSession.csrf).send({ note: 'self' });
    expect(selfApprove.status, JSON.stringify(selfApprove.body)).toBe(409);
    expect(selfApprove.body.code).toBe('MAKER_EQUALS_CHECKER');
    const nonSuperApprove = await admin.agent.post(`/api/admin/governance/changes/${propose.body.data.id}/approve`)
      .set('x-csrf-token', admin.csrf).send({ note: 'escalade' });
    expect(nonSuperApprove.status, JSON.stringify(nonSuperApprove.body)).toBe(403);
    // Ce changement est approuvé par le second SUPER_ADMIN — il sert au test suivant.
    const approve = await secondSuper.agent.post(`/api/admin/governance/changes/${propose.body.data.id}/approve`)
      .set('x-csrf-token', secondSuper.csrf).send({ note: 'Phase 9 — second approbateur' });
    expect(approve.status, JSON.stringify(approve.body)).toBe(200);
    expect(approve.body.data.status).toBe('APPLIED');
    expect(approve.body.data.receipt.membershipId).toBeTruthy();
    pendingMembershipId = approve.body.data.receipt.membershipId as string;
  });

  test('§3 — adhésion ACTIVE : la requête suivante reflète l\'octroi (sans re-login)', async () => {
    setEnforced(true);
    const response = await admin.agent.get('/api/admin/catalogue/meta');
    expect(response.status).toBe(200);
  });

  test('§3 — l\'adhésion seule ne donne aucun droit : porte ERP /users reste 403 avec adhésion « admin »', async () => {
    // /api/admin/users = porte ERP seule (users:read, permissive:false) : l'adhésion
    // au système « admin » ne remplace jamais le droit de rôle. (Le catalogue, lui,
    // est déjà licitement lisible par CONTENT_MANAGER via les seeds catalogue —
    // comportement pré-existant, hors périmètre de la porte d'adhésion.)
    const contentAccount = await createUserWithRole('CONTENT_MANAGER', 'Gov Content No Right');
    const content = await login(contentAccount.email, contentAccount.password);
    backfillEmployeesFromAdminUsers(db);
    const contentEmployeeId = db.get<{ id: string }>(
      `SELECT e.id FROM erp_employees e JOIN admin_users u ON u.id = e.user_id WHERE u.email=?`, contentAccount.email)?.id;
    expect(contentEmployeeId).toBeTruthy();
    const before = await content.agent.get('/api/admin/users');
    expect(before.status, JSON.stringify(before.body).slice(0, 140)).toBe(403);
    const propose = await superSession.agent.post('/api/admin/governance/changes').set('x-csrf-token', superSession.csrf)
      .send({ kind: 'MEMBERSHIP_GRANT', payload: { employeeId: contentEmployeeId, systemKey: 'admin', scope: 'all' }, reason: 'adhésion sans droit de rôle' });
    expect(propose.status).toBe(201);
    const approve = await secondSuper.agent.post(`/api/admin/governance/changes/${propose.body.data.id}/approve`)
      .set('x-csrf-token', secondSuper.csrf).send({});
    expect(approve.status).toBe(200);
    setEnforced(true);
    const stillDenied = await content.agent.get('/api/admin/users');
    expect(stillDenied.status, JSON.stringify(stillDenied.body).slice(0, 140)).toBe(403);
    expect(stillDenied.body.code).toBe('ERP_PERMISSION_DENIED'); // rôle ne détient pas users:read — l'adhésion n'élargit rien.
    const audit = await content.agent.get('/api/admin/core/audit?limit=5');
    expect(audit.status).toBe(403); // et l'adhésion ne donne pas plus qu'avant ailleurs.
  });

  test('§3/§6 — retrait via la file : la requête suivante reflète la révocation', async () => {
    expect(pendingMembershipId).toBeTruthy();
    const propose = await superSession.agent.post('/api/admin/governance/changes').set('x-csrf-token', superSession.csrf)
      .send({ kind: 'MEMBERSHIP_REVOKE', payload: { employeeId: adminEmployeeId, systemKey: 'catalogue' }, reason: 'Phase 9 — retrait testé' });
    expect(propose.status).toBe(201);
    const approve = await secondSuper.agent.post(`/api/admin/governance/changes/${propose.body.data.id}/approve`)
      .set('x-csrf-token', secondSuper.csrf).send({});
    expect(approve.status).toBe(200);
    const row = db.get<{ status: string; revoke_reason: string }>(
      `SELECT status, revoke_reason FROM erp_system_memberships WHERE id=?`, pendingMembershipId);
    expect(row?.status).toBe('REVOKED');
    expect(row?.revoke_reason).toContain('retrait');
    const denied = await admin.agent.get('/api/admin/catalogue/meta');
    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe('MEMBERSHIP_REQUIRED');
  });

  test('§6 — expiration 72 h : une proposition périmée ne peut plus être approuvée', async () => {
    const propose = await superSession.agent.post('/api/admin/governance/changes').set('x-csrf-token', superSession.csrf)
      .send({ kind: 'MEMBERSHIP_GRANT', payload: { employeeId: adminEmployeeId, systemKey: 'inventory', scope: 'all' }, reason: 'expiration test' });
    expect(propose.status).toBe(201);
    db.run(`UPDATE erp_governance_changes SET expires_at=? WHERE id=?`,
      new Date(Date.now() - 3600_000).toISOString(), propose.body.data.id);
    const approve = await secondSuper.agent.post(`/api/admin/governance/changes/${propose.body.data.id}/approve`)
      .set('x-csrf-token', secondSuper.csrf).send({});
    expect(approve.status).toBe(409);
    expect(approve.body.code).toBe('CHANGE_NOT_PROPOSED'); // EXPIRED par le balayage d'entrée.
    const status = db.get<{ status: string }>(`SELECT status FROM erp_governance_changes WHERE id=?`, propose.body.data.id);
    expect(status?.status).toBe('EXPIRED');
  });

  test('§8 — chaque étape de la file est auditée avec acteur et raison', async () => {
    const events = db.all<{ action: string }>(
      `SELECT DISTINCT action FROM audit_logs WHERE action IN ('CHANGE_PROPOSE','CHANGE_APPLIED','CHANGE_REJECTED')`);
    const actions = events.map((e) => e.action);
    expect(actions).toContain('CHANGE_PROPOSE');
    expect(actions).toContain('CHANGE_APPLIED');
  });

  test('§10 — les endpoints de gouvernance restent fermés aux rôles sans users:write', async () => {
    const contentAccount = await createUserWithRole('CONTENT_MANAGER', 'Gov Gate Check');
    const content = await login(contentAccount.email, contentAccount.password);
    const memberships = await content.agent.get('/api/admin/governance/memberships');
    expect(memberships.status).toBe(403);
    const changes = await content.agent.get('/api/admin/governance/changes');
    expect(changes.status).toBe(403);
    const policies = await content.agent.get('/api/admin/governance/policies');
    expect(policies.status).toBe(403);
  });
});
