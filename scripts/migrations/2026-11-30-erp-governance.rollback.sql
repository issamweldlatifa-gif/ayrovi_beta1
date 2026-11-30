-- Rollback M1 (ZADM-UIX Phase 9) — supprime EXCLUSIVEMENT les trois tables créées
-- par la migration 2026-11-30-erp-governance.sql. Aucun autre objet touché.
-- Répétition sûre : IF EXISTS.

DROP TABLE IF EXISTS erp_governance_policies;
DROP TABLE IF EXISTS erp_governance_changes;
DROP TABLE IF EXISTS erp_system_memberships;
