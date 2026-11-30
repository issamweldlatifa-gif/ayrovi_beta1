#!/usr/bin/env node
/**
 * ZADM-UIX Phase 11 — Moniteur de fenêtre de bascule (readonly).
 * Agrège, depuis un instant de départ, les signaux à surveiller pendant un cutover :
 *   - refus d'accès ERP (ACCESS_DENIED, module PERMISSIONS) et leur raison,
 *   - refus spécifiques MEMBERSHIP_REQUIRED (impact réel du flip),
 *   - événements de la file (CHANGE_PROPOSE / APPROVED / APPLIED / REJECTED),
 *   - dernière activité session admin.
 * Usage : node scripts/cutover-monitor.mjs [heures] (défaut 24) [--json]
 */
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.resolve(process.cwd(), 'package.json'));
const Database = require('better-sqlite3');
const hours = Number(process.argv[2]) || 24;
const since = new Date(Date.now() - hours * 3600_000).toISOString();

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || 'data/qatafo.sqlite');
const db = new Database(dbPath, { readonly: true, fileMustExist: true });

const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

const monitor = {
  window: { since, hours },
  accessDenied: safe(() => db.prepare(
    `SELECT COUNT(*) AS n FROM audit_logs WHERE action='ACCESS_DENIED' AND created_at >= ?`).get(since).n, 'n/a'),
  membershipRequired: safe(() => db.prepare(
    `SELECT COUNT(*) AS n FROM audit_logs WHERE action='ACCESS_DENIED' AND new_value LIKE '%MEMBERSHIP_REQUIRED%' AND created_at >= ?`).get(since).n, 'n/a'),
  governance: safe(() => db.prepare(
    `SELECT action, COUNT(*) AS n FROM audit_logs WHERE action IN ('CHANGE_PROPOSE','CHANGE_APPLIED','CHANGE_REJECTED') AND created_at >= ? GROUP BY action`).all(since), 'n/a'),
  changesByStatus: safe(() => db.prepare(
    `SELECT status, COUNT(*) AS n FROM erp_governance_changes GROUP BY status`).all(), 'n/a'),
  membershipsByStatus: safe(() => db.prepare(
    `SELECT status, COUNT(*) AS n FROM erp_system_memberships GROUP BY status`).all(), 'n/a'),
  enforced: safe(() => db.prepare(
    `SELECT value FROM erp_governance_policies WHERE key='memberships_enforced'`).get()?.value, 'n/a'),
  lastAdminActivity: safe(() => db.prepare(
    `SELECT MAX(created_at) AS last FROM admin_sessions`).get()?.last ?? 'n/a', 'n/a'),
};
db.close();
if (process.argv.includes('--json')) console.log(JSON.stringify(monitor, null, 2));
else console.log(JSON.stringify(monitor, null, 2));
