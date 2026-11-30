-- ════════════════════════════════════════════════════════════════════════════════
-- ZADM-UIX Phase 9 — Migration M1 (spécification IAM ratifiée par le propriétaire 30/11 : « mwafe9 »)
-- AJOUT PUR : trois tables nouvelles + index. AUCUN table existante modifiée,
-- AUCUN CHECK existant touché, AUCUN rôle de code ajouté.
-- Source unique du DDL : src/erp-core/governance.ts (GOVERNANCE_SCHEMA_SQL) —
-- l'égalité des deux est vérifiée par tests/governance-memberships.test.ts (M1 guard).
-- Rollback : scripts/migrations/2026-11-30-erp-governance.rollback.sql
-- ════════════════════════════════════════════════════════════════════════════════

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

CREATE TABLE IF NOT EXISTS erp_governance_policies (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);
