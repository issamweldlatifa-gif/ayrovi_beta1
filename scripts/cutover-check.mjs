#!/usr/bin/env node
/**
 * ZADM-UIX Phase 11 — Cutover readiness check (exécution réelle, readonly).
 * Vérifie, sur la base de production elle-même (lecture seule), chaque point de la
 * checklist de bascule et rend un verdict JSON honnête — jamais « prêt » par défaut :
 * le blocage d'application des adhésions est signalé tant qu'aucune adhésion n'existe.
 *
 * Usage : node scripts/cutover-check.mjs [--json]
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.resolve(process.cwd(), 'package.json'));
const Database = require('better-sqlite3');

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || 'data/qatafo.sqlite');
if (!existsSync(dbPath)) { console.error(`BASE_MANQUANTE ${dbPath}`); process.exit(1); }

const db = new Database(dbPath, { readonly: true, fileMustExist: true });
const one = (sql, ...params) => db.prepare(sql).get(...params);
const all = (sql, ...params) => db.prepare(sql).all(...params);
const tableExists = (name) => Boolean(one(`SELECT 1 FROM sqlite_master WHERE type='table' AND name=?`, name));

const checks = [];
const add = (id, label, ok, detail) => checks.push({ id, label, ok: Boolean(ok), detail });

/* 1 — Schéma de gouvernance vivant (M5) */
const govTables = ['erp_system_memberships', 'erp_governance_changes', 'erp_governance_policies'].filter(tableExists);
add('M5-SCHEMA', 'Tables de gouvernance créées au boot', govTables.length === 3, `${govTables.length}/3`);

/* 2 — Politique d'adhésion : état déclaré */
let enforced = null;
if (govTables.length === 3) {
  const row = one(`SELECT value FROM erp_governance_policies WHERE key='memberships_enforced'`);
  enforced = row?.value === 'true' || row?.value === '1';
}
add('POLICY-STATE', 'État de la politique memberships_enforced', enforced !== null, `enforced=${enforced === null ? 'n/a' : enforced}`);

/* 3 — Adhésions réelles */
const membershipCount = govTables.includes('erp_system_memberships') ? one(`SELECT COUNT(*) AS n FROM erp_system_memberships`).n : 0;
const activeCount = govTables.includes('erp_system_memberships') ? one(`SELECT COUNT(*) AS n FROM erp_system_memberships WHERE status='ACTIVE'`).n : 0;
add('MEMBERSHIPS', 'Adhésions déclarées (condition du flip enforced=true)', activeCount > 0, `total=${membershipCount}, actives=${activeCount}`);

/* 4 — File de changements saine */
const staleProposed = govTables.includes('erp_governance_changes')
  ? one(`SELECT COUNT(*) AS n FROM erp_governance_changes WHERE status='PROPOSED' AND expires_at < datetime('now')`).n : 0;
add('QUEUE-HEALTH', 'File maker-checker sans proposition périmée non balayée', staleProposed === 0, `périmées=${staleProposed}`);

/* 5 — Migration + réversibilité prouvée */
const forward = 'scripts/migrations/2026-11-30-erp-governance.sql';
const rollback = 'scripts/migrations/2026-11-30-erp-governance.rollback.sql';
const rehearsal = 'scripts/migrations/rehearsal-log-2026-11-30.json';
let rehearsalOk = false;
try { rehearsalOk = JSON.parse(readFileSync(rehearsal, 'utf8')).verdict.startsWith('REHEARSAL_PASSED'); } catch { /* absent */ }
add('M1-FILES', 'Migration + rollback versionnés', existsSync(forward) && existsSync(rollback), `${forward}`);
add('M3-REHEARSAL', 'Rollback rehearsal PASS ×2 (journal)', rehearsalOk, rehearsal);

/* 6 — Sauvegarde récente (RPO) */
let backupAgeMin = null;
try {
  const backups = readdirSync('data/backups').filter((f) => f.startsWith('zayrovi-')).sort();
  if (backups.length) backupAgeMin = Math.round((Date.now() - statSync(path.join('data/backups', backups[backups.length - 1])).mtimeMs) / 60000);
} catch { /* pas de dossier */ }
add('RPO-BACKUP', 'Sauvegarde DB disponible (fraîcheur < 24 h recommandée)', backupAgeMin !== null && backupAgeMin < 1440, `âge=${backupAgeMin === null ? 'aucune' : `${backupAgeMin} min`}`);

/* 7 — Identités à couvrir avant le flip */
const adminUsers = tableExists('admin_users') ? one(`SELECT COUNT(*) AS n FROM admin_users WHERE active=1`).n : 0;
const covered = govTables.includes('erp_system_memberships')
  ? one(`SELECT COUNT(DISTINCT employee_id) AS n FROM erp_system_memberships WHERE status='ACTIVE'`).n : 0;
add('COVERAGE', 'Couverture des comptes actifs par au moins une adhésion ACTIVE (avant flip)', adminUsers === 0 || covered >= 1, `comptes=${adminUsers}, couverts=${covered}`);

/* Verdict global — honnête : deux blocages explicites possibles. */
const enforcementBlocked = [];
if (enforced === null) enforcementBlocked.push('schéma de gouvernance absent (boot M5 pas encore passé sur cette base)');
if (!(activeCount > 0)) enforcementBlocked.push('aucune adhésion ACTIVE — le flip verrouillerait tout le monde hors des modules système');
if (!rehearsalOk) enforcementBlocked.push('rollback rehearsal non prouvé');

const verdict = {
  runAt: new Date().toISOString(),
  database: path.relative(process.cwd(), dbPath),
  enforcementState: enforced === null ? 'SCHEMA_MISSING' : enforced ? 'ENFORCED' : 'INERT (default-safe)',
  checks,
  allChecksPassed: checks.every((c) => c.ok),
  enforcementFlipAllowed: enforcementBlocked.length === 0,
  enforcementBlockers: enforcementBlocked,
};
db.close();
if (process.argv.includes('--json')) console.log(JSON.stringify(verdict, null, 2));
else {
  for (const c of checks) console.log(`${c.ok ? '✓' : '✗'} ${c.id} — ${c.label} (${c.detail})`);
  console.log(`\nVERDICT: ${verdict.enforcementState} · flip allowed: ${verdict.enforcementFlipAllowed}`);
  if (enforcementBlocked.length) console.log('BLOCS:\n - ' + enforcementBlocked.join('\n - '));
}
process.exit(verdict.allChecksPassed ? 0 : 2);
