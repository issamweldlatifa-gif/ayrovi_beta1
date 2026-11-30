/**
 * ZADM-UIX Phase 9 — Gouvernance IAM (spécification ratifiée par le propriétaire
 * le 30/11 : « mwafe9 » — porte M4 franchie).
 *
 * AJOUT PUR : trois tables nouvelles, aucun schéma existant modifié, aucun CHECK
 * touché, aucun rôle de code ajouté. Le modèle suit la spécification Phase 8 :
 *   - Membership  : lien explicite identité ↔ système (parmi les 16), statut vivant,
 *     raison obligatoire à l'octroi comme au retrait ;
 *   - Change      : file maker-checker (proposant ≠ approbateur), cycle
 *     PROPOSED → APPROVED → APPLIED (ou REJECTED / EXPIRED 72 h) avec reçu ;
 *   - Policies    : configuration déclarée (ex. `memberships_enforced`), modifiable
 *     UNIQUEMENT par un POLICY_CHANGE passant par la file.
 *
 * La décision effective reste : rôle (SEED/héritage) ∧ adhésion ACTIVE (quand la
 * politique l'exige) ∧ périmètre. SUPER_ADMIN n'est pas restreint par les adhésions
 * (R-IAM-1, compatibilité god-role). Sans application de la politique, le comportement
 * existant est inchangé — le tableau démarre VIDE (M5, aucune adhésion présumée).
 */
import { Router } from 'express';
import type { QatafoDatabase } from '../db/database';
import { requireAdmin } from '../admin/auth';
import { writeAuditEvent } from './audit';
import type { Request, Response } from 'express';

/* ────────────────────────── Schéma (M1 — DDL de référence) ────────────────────────── */

export const MEMBERSHIP_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS erp_system_memberships (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL REFERENCES erp_employees(id),
    system_key TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','PENDING','SUSPENDED','REVOKED')),
    scope TEXT NOT NULL DEFAULT 'all',
    granted_by TEXT,
    granted_at TEXT,
    reason TEXT NOT NULL,
    revoked_by TEXT,
    revoked_at TEXT,
    revoke_reason TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_memberships_employee ON erp_system_memberships(employee_id, system_key, status);
  CREATE INDEX IF NOT EXISTS idx_memberships_system ON erp_system_memberships(system_key, status);
`;

export const GOVERNANCE_CHANGES_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS erp_governance_changes (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('MEMBERSHIP_GRANT','MEMBERSHIP_REVOKE','POLICY_CHANGE')),
    payload TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PROPOSED' CHECK (status IN ('PROPOSED','APPROVED','APPLIED','REJECTED','EXPIRED')),
    proposed_by TEXT NOT NULL,
    proposed_at TEXT NOT NULL,
    proposal_reason TEXT NOT NULL,
    approved_by TEXT,
    approved_at TEXT,
    approval_note TEXT,
    applied_at TEXT,
    receipt TEXT,
    expires_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_gov_changes_status ON erp_governance_changes(status, proposed_at);
`;

export const GOVERNANCE_POLICIES_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS erp_governance_policies (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_by TEXT,
    updated_at TEXT NOT NULL
  );
`;

/** Journal des statements M1 — doit rester l'image exacte des trois blocs ci-dessus
 *  (contrat vérifié par tests/governance-memberships.test.ts). */
export const GOVERNANCE_SCHEMA_SQL = [MEMBERSHIP_TABLE_SQL, GOVERNANCE_CHANGES_TABLE_SQL, GOVERNANCE_POLICIES_TABLE_SQL].join('\n');

/** Politiques par défaut — INSERT OR IGNORE : la config existe, les adhésions non. */
const POLICY_DEFAULTS: Array<[string, string]> = [
  ['memberships_enforced', 'false'],
  ['mfa_stage', 'M0'],
  ['session_idle_governance_days', '30'],
  ['session_idle_finance_hours', '12'],
];

export function ensureGovernanceSchema(db: QatafoDatabase): void {
  db.runSchema(GOVERNANCE_SCHEMA_SQL);
  const now = new Date().toISOString();
  for (const [key, value] of POLICY_DEFAULTS) {
    db.run(`INSERT OR IGNORE INTO erp_governance_policies (key, value, updated_by, updated_at) VALUES (?,?, 'SEED', ?)`, key, value, now);
  }
}

/* ────────────────────────── Correspondance module ERP ↔ système ────────────────────────── */

/** Les 16 clés approuvées (miroir local de shared/independentSystems.ts — l'égalité
 *  est vérifiée par test, la source unique reste le fichier partagé). */
export const SYSTEM_KEYS = [
  'control', 'commerce', 'finance', 'catalogue', 'inventory', 'purchasing', 'logistics',
  'crm', 'discovery', 'aywebs-ops', 'cms', 'merchant-ops', 'ads-ops', 'intelligence', 'admin', 'platform',
] as const;

/**
 * Module ERP → système des 16. Un module non listé n'exige PAS d'adhésion :
 * l'accès à la coquille (core/dashboard) reste libre, conformément à la
 * spécification §3 (« onboarding »). `crm` (arrivages) reste hors correspondance
 * en v1 — décision documentée, à ratifier avant inclusion.
 */
export const MODULE_TO_SYSTEM: Record<string, (typeof SYSTEM_KEYS)[number]> = {
  sales: 'commerce', customers: 'commerce', shipping: 'logistics',
  catalog: 'catalogue', discovery: 'discovery', inventory: 'inventory', purchasing: 'purchasing',
  aywebs: 'aywebs-ops', finance: 'finance', reports: 'finance',
  cms: 'cms', marketing: 'cms',
  users: 'admin', settings: 'admin', employees: 'admin', organization: 'admin', permissions: 'admin', audit: 'admin',
};

/* ────────────────────────── Porte d'adhésion (consommée par le moteur) ────────────────────────── */

export function membershipEnforced(db: QatafoDatabase): boolean {
  try {
    const row = db.get<{ value: string }>(`SELECT value FROM erp_governance_policies WHERE key='memberships_enforced'`);
    return row?.value === 'true' || row?.value === '1';
  } catch {
    return false; // table pas encore créée (ancienne base) : comportement historique.
  }
}

export function membershipAllows(db: QatafoDatabase, moduleName: string, employee: { id?: string | null } | null | undefined): boolean {
  if (!membershipEnforced(db)) return true;
  const system = MODULE_TO_SYSTEM[moduleName];
  if (!system) return true; // module hors des 16 : aucune exigence nouvelle.
  if (!employee?.id) return true; // appelants sans contexte employé : inchangés.
  const row = db.get<{ id: string }>(
    `SELECT id FROM erp_system_memberships WHERE employee_id=? AND system_key=? AND status='ACTIVE' LIMIT 1`,
    String(employee.id), system);
  return Boolean(row);
}

/* ────────────────────────── Helpers de la file ────────────────────────── */

const CHANGE_EXPIRY_HOURS = 72;

type ChangeRow = {
  id: string; kind: string; payload: string; status: string;
  proposed_by: string; proposed_at: string; proposal_reason: string;
  approved_by: string | null; approved_at: string | null; approval_note: string | null;
  applied_at: string | null; receipt: string | null; expires_at: string;
};

function expireStale(db: QatafoDatabase): void {
  db.run(`UPDATE erp_governance_changes SET status='EXPIRED' WHERE status='PROPOSED' AND expires_at < ?`, new Date().toISOString());
}

function getChange(db: QatafoDatabase, id: string): ChangeRow | null {
  return db.get<ChangeRow>(`SELECT * FROM erp_governance_changes WHERE id=?`, id) ?? null;
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Application effective d'un changement APPROUVÉ — atomique, avec reçu. */
function applyChange(db: QatafoDatabase, change: ChangeRow, approver: { id: string; name: string }): { receipt: Record<string, unknown> } {
  const payload = JSON.parse(change.payload || '{}') as Record<string, string>;
  const now = new Date().toISOString();
  let receipt: Record<string, unknown> = { changeId: change.id, kind: change.kind, appliedAt: now };
  if (change.kind === 'MEMBERSHIP_GRANT') {
    const id = newId('msm');
    db.run(
      `INSERT INTO erp_system_memberships (id, employee_id, system_key, status, scope, granted_by, granted_at, reason, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      id, payload.employeeId, payload.systemKey, 'ACTIVE', payload.scope || 'all', approver.id, now, change.proposal_reason, now, now);
    receipt = { ...receipt, membershipId: id, employeeId: payload.employeeId, systemKey: payload.systemKey };
  } else if (change.kind === 'MEMBERSHIP_REVOKE') {
    db.run(
      `UPDATE erp_system_memberships SET status='REVOKED', revoked_by=?, revoked_at=?, revoke_reason=?, updated_at=?
       WHERE employee_id=? AND system_key=? AND status='ACTIVE'`,
      approver.id, now, change.proposal_reason, now, payload.employeeId, payload.systemKey);
    receipt = { ...receipt, employeeId: payload.employeeId, systemKey: payload.systemKey };
  } else if (change.kind === 'POLICY_CHANGE') {
    db.run(`UPDATE erp_governance_policies SET value=?, updated_by=?, updated_at=? WHERE key=?`,
      payload.value, approver.id, now, payload.key);
    receipt = { ...receipt, policyKey: payload.key, value: payload.value };
  }
  return { receipt };
}

/* ────────────────────────── Router — /api/admin/governance ────────────────────────── */

export function createGovernanceRouter(db: QatafoDatabase): Router {
  const router = Router();
  const now = () => new Date().toISOString();

  // Annuaire des adhésions — lecture réservée aux opérateurs IAM (users:write :
  // SUPER_ADMIN + ADMIN, même périmètre que la gestion des employés).
  router.get('/memberships', requireAdmin(db, 'users:write'), (req: Request, res: Response) => {
    const filters: string[] = []; const params: string[] = [];
    if (typeof req.query.employeeId === 'string' && req.query.employeeId) { filters.push('m.employee_id=?'); params.push(req.query.employeeId); }
    if (typeof req.query.systemKey === 'string' && req.query.systemKey) { filters.push('m.system_key=?'); params.push(req.query.systemKey); }
    if (typeof req.query.status === 'string' && req.query.status) { filters.push('m.status=?'); params.push(req.query.status); }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const rows = db.all<any>(
      `SELECT m.*, e.employee_code, e.full_name, e.role AS employee_role
       FROM erp_system_memberships m LEFT JOIN erp_employees e ON e.id = m.employee_id
       ${where} ORDER BY m.updated_at DESC LIMIT 200`, ...params);
    res.json({ success: true, data: rows });
  });

  // File des changements — même périmètre de lecture.
  router.get('/changes', requireAdmin(db, 'users:write'), (req: Request, res: Response) => {
    expireStale(db);
    const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : null;
    const rows = status
      ? db.all<any>(`SELECT * FROM erp_governance_changes WHERE status=? ORDER BY proposed_at DESC LIMIT 200`, status)
      : db.all<any>(`SELECT * FROM erp_governance_changes ORDER BY proposed_at DESC LIMIT 200`);
    res.json({ success: true, data: rows });
  });

  // Politiques déclarées — lecture ; la modification passe exclusivement par la file.
  router.get('/policies', requireAdmin(db, 'users:write'), (_req: Request, res: Response) => {
    res.json({ success: true, data: db.all<any>(`SELECT * FROM erp_governance_policies ORDER BY key`) });
  });

  // PROPOSER — raison obligatoire côté serveur (400 sans), cibles validées.
  router.post('/changes', requireAdmin(db, 'users:write'), (req: Request, res: Response) => {
    const body = req.body ?? {};
    const kind = String(body.kind || '');
    const reason = String(body.reason || '').trim();
    const payload = (body.payload && typeof body.payload === 'object') ? body.payload as Record<string, unknown> : null;
    if (!['MEMBERSHIP_GRANT', 'MEMBERSHIP_REVOKE', 'POLICY_CHANGE'].includes(kind)) {
      return res.status(400).json({ success: false, code: 'CHANGE_KIND_INVALID', error: 'Type de changement invalide.' });
    }
    if (!reason) {
      return res.status(400).json({ success: false, code: 'CHANGE_REASON_REQUIRED', error: 'La raison est obligatoire pour toute proposition.' });
    }
    if (!payload) return res.status(400).json({ success: false, code: 'CHANGE_PAYLOAD_REQUIRED', error: 'Charge utile manquante.' });
    const identity = (req as Request & { admin?: { id: string; name: string; role: string } }).admin!;
    const nowIso = now();

    if (kind === 'MEMBERSHIP_GRANT' || kind === 'MEMBERSHIP_REVOKE') {
      const employeeId = String(payload.employeeId || '');
      const systemKey = String(payload.systemKey || '');
      if (!employeeId || !systemKey) return res.status(400).json({ success: false, code: 'CHANGE_TARGET_REQUIRED', error: 'employeeId et systemKey sont requis.' });
      if (!(SYSTEM_KEYS as readonly string[]).includes(systemKey)) {
        return res.status(400).json({ success: false, code: 'SYSTEM_KEY_INVALID', error: 'Système inconnu — les 16 systèmes approuvés seulement.' });
      }
      const employee = db.get<{ id: string }>(`SELECT id FROM erp_employees WHERE id=?`, employeeId);
      if (!employee) return res.status(400).json({ success: false, code: 'EMPLOYEE_NOT_FOUND', error: 'Employé introuvable.' });
      if (kind === 'MEMBERSHIP_REVOKE') {
        const active = db.get<{ id: string }>(`SELECT id FROM erp_system_memberships WHERE employee_id=? AND system_key=? AND status='ACTIVE'`, employeeId, systemKey);
        if (!active) return res.status(400).json({ success: false, code: 'MEMBERSHIP_NOT_ACTIVE', error: 'Aucune adhésion active à révoquer.' });
      }
    } else if (kind === 'POLICY_CHANGE') {
      const key = String(payload.key || '');
      const known = POLICY_DEFAULTS.some(([k]) => k === key);
      if (!key || !known) return res.status(400).json({ success: false, code: 'POLICY_KEY_INVALID', error: 'Clé de politique inconnue.' });
    }

    const id = newId('chg');
    const expires = new Date(Date.now() + CHANGE_EXPIRY_HOURS * 3600_000).toISOString();
    db.run(
      `INSERT INTO erp_governance_changes (id, kind, payload, status, proposed_by, proposed_at, proposal_reason, expires_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      id, kind, JSON.stringify(payload), 'PROPOSED', identity.id, nowIso, reason, expires);
    writeAuditEvent(db, {
      actor: { id: identity.id, name: identity.name, ipAddress: req.ip || null },
      action: 'CHANGE_PROPOSE', module: 'GOVERNANCE', resource: { type: 'governance_change', id },
      newValues: { kind, payload: JSON.stringify(payload), reason },
      context: { requestId: (req as Request & { requestId?: string }).requestId ?? null },
    });
    res.status(201).json({ success: true, data: { id, status: 'PROPOSED', expiresAt: expires } });
  });

  const approverGate = (req: Request, res: Response, change: ChangeRow | null): { identity: { id: string; name: string; role: string } } | null => {
    // R-IAM-3 : le premier approbateur est SUPER_ADMIN uniquement ; maker ≠ checker (409).
    const identity = (req as Request & { admin?: { id: string; name: string; role: string } }).admin!;
    if (!change) { res.status(404).json({ success: false, code: 'CHANGE_NOT_FOUND', error: 'Changement introuvable.' }); return null; }
    if (identity.role !== 'SUPER_ADMIN') {
      res.status(403).json({ success: false, code: 'APPROVER_ROLE_INSUFFICIENT', error: 'Seul un SUPER_ADMIN peut statuer sur un changement (R-IAM-3).' });
      return null;
    }
    if (change.proposed_by === identity.id) {
      res.status(409).json({ success: false, code: 'MAKER_EQUALS_CHECKER', error: 'Le proposant ne peut pas approuver ou rejeter sa propre proposition.' });
      return null;
    }
    return { identity };
  };

  router.post('/changes/:id/approve', requireAdmin(db, 'users:write'), (req: Request, res: Response) => {
    expireStale(db);
    const change = getChange(db, req.params.id);
    const gate = approverGate(req, res, change);
    if (!gate || !change) return;
    if (change.status !== 'PROPOSED') {
      return res.status(409).json({ success: false, code: 'CHANGE_NOT_PROPOSED', error: `Statut actuel : ${change.status}.` });
    }
    const { receipt } = applyChange(db, change, gate.identity);
    const nowIso = now();
    db.run(
      `UPDATE erp_governance_changes SET status='APPLIED', approved_by=?, approved_at=?, approval_note=?, applied_at=?, receipt=? WHERE id=?`,
      gate.identity.id, nowIso, String(req.body?.note || '').slice(0, 500) || null, nowIso, JSON.stringify(receipt), change.id);
    writeAuditEvent(db, {
      actor: { id: gate.identity.id, name: gate.identity.name, ipAddress: req.ip || null },
      action: 'CHANGE_APPLIED', module: 'GOVERNANCE', resource: { type: 'governance_change', id: change.id },
      oldValues: { status: 'PROPOSED' }, newValues: { status: 'APPLIED', receipt },
      context: { requestId: (req as Request & { requestId?: string }).requestId ?? null },
    });
    res.json({ success: true, data: { id: change.id, status: 'APPLIED', receipt } });
  });

  router.post('/changes/:id/reject', requireAdmin(db, 'users:write'), (req: Request, res: Response) => {
    expireStale(db);
    const change = getChange(db, req.params.id);
    const gate = approverGate(req, res, change);
    if (!gate || !change) return;
    if (change.status !== 'PROPOSED') {
      return res.status(409).json({ success: false, code: 'CHANGE_NOT_PROPOSED', error: `Statut actuel : ${change.status}.` });
    }
    const nowIso = now();
    db.run(`UPDATE erp_governance_changes SET status='REJECTED', approved_by=?, approved_at=?, approval_note=? WHERE id=?`,
      gate.identity.id, nowIso, String(req.body?.note || 'Sans note').slice(0, 500), change.id);
    writeAuditEvent(db, {
      actor: { id: gate.identity.id, name: gate.identity.name, ipAddress: req.ip || null },
      action: 'CHANGE_REJECTED', module: 'GOVERNANCE', resource: { type: 'governance_change', id: change.id },
      oldValues: { status: 'PROPOSED' }, newValues: { status: 'REJECTED' },
      context: { requestId: (req as Request & { requestId?: string }).requestId ?? null },
    });
    res.json({ success: true, data: { id: change.id, status: 'REJECTED' } });
  });

  return router;
}
