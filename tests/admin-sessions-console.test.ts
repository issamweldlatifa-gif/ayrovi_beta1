/**
 * Console Super Admin — sessions ouvertes (directive propriétaire 01/12 :
 * « مركز الرقابة » — Phase 1). Contrats figés :
 *   • la lecture et la révocation des sessions actives demandent `users:read`
 *     — détenu par SUPER_ADMIN seul (le compte d'exploitation ADMIN ne voit
 *     ni la console ni les sessions depuis la directive « Workspaces ») ;
 *   • l'identifiant exposé est un PRÉFIXE du SHA-256 du cookie — jamais le
 *     cookie lui-même, jamais le hash complet ;
 *   • une session révoquée ne peut plus résoudre (resolveAdmin 401).
 */
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import request from 'supertest';
import { app, db } from '../src/server';

const suffix = Date.now();

type Session = { agent: any; csrf: string };

async function login(email: string, password: string): Promise<Session> {
  const agent = request.agent(app);
  const response = await agent.post('/api/admin/auth/login').send({ email, password });
  expect(response.status, JSON.stringify(response.body)).toBe(200);
  return { agent, csrf: response.body.data.csrfToken };
}

describe('console super admin : sessions ouvertes (phase 1)', () => {
  let owner: Session;
  let operator: Session;
  const operatorEmail = `console-op-${suffix}@test.zayrovi.com`;
  const operatorPassword = 'ConsoleOp2026!x';

  beforeAll(async () => {
    owner = await login('admin@zayrovi.com', 'ZayroviBeta2026!');
    // Un compte d'exploitation (ADMIN) pour vérifier l'exclusion de la console.
    const created = await owner.agent.post('/api/admin/users').set('x-csrf-token', owner.csrf)
      .send({ name: 'Console Op', email: operatorEmail, password: operatorPassword, role: 'ADMIN' });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    operator = await login(operatorEmail, operatorPassword);
  });

  afterAll(() => {
    db.run('DELETE FROM admin_users WHERE email=?', operatorEmail);
    db.run('DELETE FROM admin_sessions WHERE user_id=(SELECT id FROM admin_users WHERE email=?)', operatorEmail);
  });

  test('le propriétaire liste les sessions ouvertes — la sienne y figure, aucun cookie ni hash complet exposé', async () => {
    const list = await owner.agent.get('/api/admin/auth/sessions');
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.data)).toBe(true);
    const mine = list.body.data.find((row: any) => row.user_email === 'admin@zayrovi.com');
    expect(mine).toBeTruthy();
    expect(String(mine.id)).toMatch(/^[0-9a-f]{12}$/);
    expect(mine.user_name).toBeTruthy();
    expect(mine.last_seen_at).toBeTruthy();
  });

  test('le compte d\u2019exploitation (ADMIN) est fermé — 403 sur la lecture et la révocation', async () => {
    expect((await operator.agent.get('/api/admin/auth/sessions')).status).toBe(403);
    expect((await operator.agent.delete('/api/admin/auth/sessions/aaaaaaaaaaaa')).status).toBe(403);
  });

  test('une session révoquée ne résout plus (401) — et la révocation est auditée', async () => {
    // Deuxième session du propriétaire : elle peut être fermée sans tuer le harnais.
    const second = await login('admin@zayrovi.com', 'ZayroviBeta2026!');
    const before = await second.agent.get('/api/admin/auth/me');
    expect(before.status).toBe(200);

    const list = await owner.agent.get('/api/admin/auth/sessions');
    const sessions = list.body.data.filter((row: any) => row.user_email === 'admin@zayrovi.com');
    const secondRow = sessions.find((row: any) => row.id !== sessions[0].id) ?? sessions[0];
    const revoked = await owner.agent.delete(`/api/admin/auth/sessions/${secondRow.id}`).set('x-csrf-token', owner.csrf);
    expect(revoked.status, JSON.stringify(revoked.body)).toBe(200);
    expect((await second.agent.get('/api/admin/auth/me')).status).toBe(401);

    const audited = db.get<any>(`SELECT * FROM audit_logs WHERE action='REVOKE_SESSION' AND entity_id=? ORDER BY created_at DESC LIMIT 1`, sessions[0].user_id);
    expect(audited).toBeTruthy();
    // La session du harnais (owner) reste valide — elle n'a jamais été visée.
    expect((await owner.agent.get('/api/admin/auth/me')).status).toBe(200);
  });

  test('identifiant malformé → 400 ; inconnu → 404 — avec le jeton CSRF à jour (/auth/me le fait tourner)', async () => {
    const me = await owner.agent.get('/api/admin/auth/me');
    const fresh: string = me.body.data.csrfToken;
    // Sans jeton CSRF : refus d'abord (la garde CSRF précède la validation d'identifiant).
    expect((await owner.agent.delete('/api/admin/auth/sessions/zzzz')).status).toBe(403);
    expect((await owner.agent.delete('/api/admin/auth/sessions/zzzz').set('x-csrf-token', fresh)).status).toBe(400);
    expect((await owner.agent.delete('/api/admin/auth/sessions/000000000000').set('x-csrf-token', fresh)).status).toBe(404);
    expect((await owner.agent.get('/api/admin/auth/sessions')).status).toBe(200);
  });
});
