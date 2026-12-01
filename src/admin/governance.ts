import { Router, Request, Response } from 'express';
import { QatafoDatabase } from '../db/database';
import { requireAdmin } from './auth';
import { auditActorFromRequest, auditContextFromAdminRequest, recordAdminAudit } from './audit';

/**
 * GOUVERNANCE & APPROUVES — SUPER ADMIN (directive propriétaire 01/12, §1.F).
 *
 * File de revue et d'approbation des opérations sensibles : demandes de
 * modification de rôle, d'adhésion à un système, d'approbation d'intégration,
 * de changement de politique, d'annulation d'accès. Chaque demande porte SON
 * SUJET, SA RAISON et SON IMPACT ; la décision est enregistrée avec sa preuve
 * (référence d'exécution) et auditée.
 *
 * PÉRIMÈTRE HONNÊTE (phase 1) : cette file ENREGISTRE et TRAÇE la décision —
 * l'exécution automatique de l'opération sous-jacente est PHASE SUIVANTE
 * (elle dupliquerait aujourd'hui la logique des routes propriétaires, ce que
 * la directive interdit : « لا تكرر منطق الأعمال »). L'exécution reste faite
 * dans les consoles propriétaires, sa référence est portée par `proof_ref`.
 * Le libellé de l'interface affiche cet état réel.
 *
 * Ajout strictement ADDITIF : aucune route existante n'est modifiée ; la table
 * est créée `IF NOT EXISTS` ; le droit exigé est `users:read` — détenu par
 * SUPER_ADMIN seul depuis la directive « Workspaces » (01/12).
 */

const GOVERNANCE_KINDS = [
  'ROLE_CHANGE',
  'MEMBERSHIP_CHANGE',
  'ACCESS_REVOKE',
  'POLICY_CHANGE',
  'INTEGRATION_APPROVAL',
  'ADMIN_CHANGE',
] as const;

export type GovernanceKind = (typeof GOVERNANCE_KINDS)[number];

export function ensureGovernanceSchema(db: QatafoDatabase): void {
  db.run(`CREATE TABLE IF NOT EXISTS sa_governance_requests (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    subject TEXT NOT NULL,
    reason TEXT NOT NULL,
    impact TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    requested_by TEXT NOT NULL,
    requested_by_name TEXT NOT NULL,
    requested_at TEXT NOT NULL,
    decided_by TEXT,
    decided_by_name TEXT,
    decided_at TEXT,
    decision_note TEXT,
    proof_ref TEXT
  )`);
}

export function governanceKinds(): readonly string[] {
  return GOVERNANCE_KINDS;
}

export function registerGovernanceRoutes(router: Router, db: QatafoDatabase): void {
  ensureGovernanceSchema(db);

  router.get('/governance/requests', requireAdmin(db, 'users:read'), (_req: Request, res: Response) => {
    const rows = db.all<any>(
      `SELECT * FROM sa_governance_requests ORDER BY CASE status WHEN 'PENDING' THEN 0 ELSE 1 END, requested_at DESC LIMIT 200`);
    res.json({ success: true, data: rows });
  });

  router.post('/governance/requests', requireAdmin(db, 'users:read'), (req: Request, res: Response) => {
    const kind = String(req.body?.kind || '');
    const subject = String(req.body?.subject || '').trim().slice(0, 300);
    const reason = String(req.body?.reason || '').trim().slice(0, 2000);
    const impact = String(req.body?.impact || '').trim().slice(0, 2000);
    if (!(GOVERNANCE_KINDS as readonly string[]).includes(kind)) {
      return res.status(400).json({ success: false, error: 'Type de demande inconnu.' });
    }
    if (!subject || reason.length < 10) {
      return res.status(400).json({ success: false, error: 'Sujet et raison détaillée (10 caractères au moins) requis.' });
    }
    const actor = (req as Request & { admin?: { id: string; name: string } }).admin;
    const id = `gov_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    db.run(
      `INSERT INTO sa_governance_requests (id, kind, subject, reason, impact, status, requested_by, requested_by_name, requested_at)
       VALUES (?,?,?,?,?,'PENDING',?,?,?)`,
      id, kind, subject, reason, impact, actor?.id ?? '', actor?.name ?? 'Système', new Date().toISOString());
    recordAdminAudit(db, auditActorFromRequest(req), 'GOVERNANCE_REQUEST', 'GOVERNANCE', id, null, { kind, subject },
      { context: auditContextFromAdminRequest(req) });
    res.status(201).json({ success: true, data: { id } });
  });

  router.post('/governance/requests/:id/decide', requireAdmin(db, 'users:read'), (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const decision = String(req.body?.decision || '');
    const note = String(req.body?.decision_note || '').trim().slice(0, 2000);
    const proofRef = String(req.body?.proof_ref || '').trim().slice(0, 300);
    if (decision !== 'APPROVED' && decision !== 'REJECTED') {
      return res.status(400).json({ success: false, error: 'Décision invalide (APPROVED ou REJECTED).' });
    }
    const existing = db.get<any>('SELECT * FROM sa_governance_requests WHERE id=?', id);
    if (!existing) return res.status(404).json({ success: false, error: 'Demande introuvable.' });
    if (existing.status !== 'PENDING') {
      return res.status(409).json({ success: false, error: 'Cette demande a déjà été tranchée.' });
    }
    if (decision === 'APPROVED' && !proofRef) {
      // Une approbation sans référence d'exécution n'est pas un acte de
      // gouvernance : elle doit porter la preuve de l'opération réalisée.
      return res.status(400).json({ success: false, error: 'Référence d\u2019exécution (proof_ref) requise pour approuver.' });
    }
    const actor = (req as Request & { admin?: { id: string; name: string } }).admin;
    db.run(
      `UPDATE sa_governance_requests SET status=?, decided_by=?, decided_by_name=?, decided_at=?, decision_note=?, proof_ref=? WHERE id=?`,
      decision, actor?.id ?? '', actor?.name ?? 'Système', new Date().toISOString(), note, proofRef || null, id);
    recordAdminAudit(db, auditActorFromRequest(req), 'GOVERNANCE_DECIDE', 'GOVERNANCE', id, { status: existing.status },
      { status: decision, proof_ref: proofRef || null }, { context: auditContextFromAdminRequest(req) });
    res.json({ success: true });
  });
}
