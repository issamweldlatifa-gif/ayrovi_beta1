/**
 * Gouvernance & Approbations — SUPER ADMIN (directive propriétaire 01/12, §1.F).
 * Contrats figés :
 *   • la file des demandes sensibles est réservée au propriétaire (`users:read`
 *     → le compte d'exploitation ADMIN reçoit 403 depuis la directive
 *     « Workspaces ») ;
 *   • une demande porte son sujet, sa raison (10 caractères au moins) et son
 *     impact ; les types inconnus sont refusés ;
 *   • une demande déjà tranchée ne peut pas l'être deux fois (409) ;
 *   • APPROUVER exige une référence d'exécution (proof_ref) — une approbation
 *     sans preuve n'est pas un acte de gouvernance ;
 *   • chaque demande et chaque décision sont auditées (GOVERNANCE_REQUEST /
 *     GOVERNANCE_DECIDE).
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

describe('console super admin : gouvernance & approbations (directive 01/12)', () => {
  let owner: Session;
  let operator: Session;
  const operatorEmail = `gov-op-${suffix}@test.zayrovi.com`;
  const operatorPassword = 'GovernOp2026!x';

  beforeAll(async () => {
    owner = await login('admin@zayrovi.com', 'ZayroviBeta2026!');
    const created = await owner.agent.post('/api/admin/users').set('x-csrf-token', owner.csrf)
      .send({ name: 'Govern Op', email: operatorEmail, password: operatorPassword, role: 'ADMIN' });
    expect(created.status).toBe(201);
    operator = await login(operatorEmail, operatorPassword);
  });

  afterAll(() => {
    db.run('DELETE FROM admin_users WHERE email=?', operatorEmail);
    db.run('DELETE FROM admin_sessions WHERE user_id=(SELECT id FROM admin_users WHERE email=?)', operatorEmail);
    db.run('DELETE FROM sa_governance_requests WHERE subject LIKE ?', `%/gov-test/${suffix}%`);
    db.run("DELETE FROM audit_logs WHERE module='GOVERNANCE' AND entity_id LIKE 'gov_%'");
  });

  test('la file est fermée au compte d\u2019exploitation (ADMIN → 403)', async () => {
    expect((await operator.agent.get('/api/admin/governance/requests')).status).toBe(403);
    expect((await operator.agent.post('/api/admin/governance/requests').set('x-csrf-token', operator.csrf)
      .send({ kind: 'ROLE_CHANGE', subject: 'x', reason: 'raison assez longue ici', impact: 'impact' })).status).toBe(403);
  });

  test('création : type inconnu → 400 ; raison trop courte → 400 ; valide → 201 + audit', async () => {
    const me = await owner.agent.get('/api/admin/auth/me');
    const csrf: string = me.body.data.csrfToken;
    expect((await owner.agent.post('/api/admin/governance/requests').set('x-csrf-token', csrf)
      .send({ kind: 'KIND_INCONNU', subject: 'x', reason: 'raison assez longue ici', impact: 'impact' })).status).toBe(400);
    expect((await owner.agent.post('/api/admin/governance/requests').set('x-csrf-token', csrf)
      .send({ kind: 'ROLE_CHANGE', subject: 'x', reason: 'court', impact: 'impact' })).status).toBe(400);
    const created = await owner.agent.post('/api/admin/governance/requests').set('x-csrf-token', csrf)
      .send({
        kind: 'ROLE_CHANGE',
        subject: `Élévation test /gov-test/${suffix}`,
        reason: 'Le collaborateur reprend le périmètre commandes au départ de son responsable.',
        impact: 'Workspaces — périmètre commandes uniquement.',
      });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const audited = db.get<any>(`SELECT * FROM audit_logs WHERE action='GOVERNANCE_REQUEST' AND entity_id=?`, created.body.data.id);
    expect(audited).toBeTruthy();
  });

  test('décision : APPROUVED sans proof_ref → 400 ; avec preuve → 200 + audit ; double décision → 409', async () => {
    const me = await owner.agent.get('/api/admin/auth/me');
    const csrf: string = me.body.data.csrfToken;
    const list = await owner.agent.get('/api/admin/governance/requests');
    const pending = list.body.data.find((row: any) => row.status === 'PENDING' && String(row.subject).includes(`/gov-test/${suffix}`));
    expect(pending).toBeTruthy();

    const withoutProof = await owner.agent.post(`/api/admin/governance/requests/${pending.id}/decide`).set('x-csrf-token', csrf)
      .send({ decision: 'APPROVED', decision_note: 'ok' });
    expect(withoutProof.status).toBe(400);

    const decided = await owner.agent.post(`/api/admin/governance/requests/${pending.id}/decide`).set('x-csrf-token', csrf)
      .send({ decision: 'APPROVED', decision_note: 'Exécuté depuis Workspaces.', proof_ref: 'audit:USERS:UPDATE:test' });
    expect(decided.status, JSON.stringify(decided.body)).toBe(200);
    const row = db.get<any>('SELECT * FROM sa_governance_requests WHERE id=?', pending.id);
    expect(row.status).toBe('APPROVED');
    expect(row.proof_ref).toBe('audit:USERS:UPDATE:test');
    expect(db.get<any>(`SELECT * FROM audit_logs WHERE action='GOVERNANCE_DECIDE' AND entity_id=?`, pending.id)).toBeTruthy();

    const again = await owner.agent.post(`/api/admin/governance/requests/${pending.id}/decide`).set('x-csrf-token', csrf)
      .send({ decision: 'REJECTED', decision_note: 'reprise' });
    expect(again.status).toBe(409);
  });

  test('REJECTED sans preuve est accepté (le refus n\u2019exécute rien)', async () => {
    const me = await owner.agent.get('/api/admin/auth/me');
    const csrf: string = me.body.data.csrfToken;
    const created = await owner.agent.post('/api/admin/governance/requests').set('x-csrf-token', csrf)
      .send({
        kind: 'ACCESS_REVOKE',
        subject: `Révocation refusée /gov-test/${suffix}`,
        reason: 'Demande de suspension rejetée après vérification du périmètre.',
        impact: 'Aucun — refus enregistré.',
      });
    expect(created.status).toBe(201);
    const decided = await owner.agent.post(`/api/admin/governance/requests/${created.body.data.id}/decide`).set('x-csrf-token', csrf)
      .send({ decision: 'REJECTED', decision_note: 'Périmètre inchangé, maintien de l\u2019accès.' });
    expect(decided.status).toBe(200);
  });
});
