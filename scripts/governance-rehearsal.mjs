#!/usr/bin/env node
/**
 * ZADM-UIX Phase 9 — M2 (dry-run) + M3 (rollback rehearsal ×2) sur une COPIE
 * de la base réelle. La base d'origine n'est JAMAIS ouverte en écriture :
 * better-sqlite3 `.backup()` produit une copie cohérente, la rehearsal s'exécute
 * sur la copie. Preuve exigée par la spécification avant M5 — M4 (ratification
 * « mwafe9 ») obtenue le 30/11 ; ce journal en constitue l'appendice exécuté.
 *
 * Sortie : JSON sur stdout + scripts/migrations/rehearsal-log-2026-11-30.json
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import Database from 'better-sqlite3';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDb = path.join(root, 'data', 'qatafo.sqlite');
const outDir = path.join(root, 'scripts', 'migrations');
const forwardSql = path.join(outDir, '2026-11-30-erp-governance.sql');
const rollbackSql = path.join(outDir, '2026-11-30-erp-governance.rollback.sql');

for (const file of [sourceDb, forwardSql, rollbackSql]) {
  if (!existsSync(file)) { console.error(`FICHIER_MANQUANT ${file}`); process.exit(1); }
}

const stripComments = (sql) => sql.split('\n').filter((line) => !line.trim().startsWith('--')).join('\n');
const statements = (sql) => stripComments(sql).split(';').map((s) => s.trim()).filter(Boolean);

const forward = statements(await import('node:fs').then((fs) => fs.readFileSync(forwardSql, 'utf8')));
const backward = statements(await import('node:fs').then((fs) => fs.readFileSync(rollbackSql, 'utf8')));

const log = { runAt: new Date().toISOString(), source: path.relative(root, sourceDb), copy: null, steps: [] };

// 1) Copie cohérente via l'API backup (la source reste en lecture seule).
const stamp = Date.now();
const copyPath = path.join(outDir, `rehearsal-copy-${stamp}.sqlite`);
mkdirSync(outDir, { recursive: true });
const source = new Database(sourceDb, { readonly: true });
source.backup(copyPath);
source.close();
log.copy = path.relative(root, copyPath);
log.steps.push({ step: 'COPY_BACKUP_API', ok: true });

const tablesOf = (db) => db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'erp_governance%' OR name LIKE 'erp_system_memberships' ORDER BY name`).all().map((r) => r.name);
const countsOf = (db) => Object.fromEntries(['erp_system_memberships', 'erp_governance_changes', 'erp_governance_policies'].map((t) => [t, db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n]));

/** M2 (pass 1) et M3 (re-pass après rollback) : même procédure, deux exécutions. */
function applyAndVerify(label) {
  const db = new Database(copyPath);
  db.pragma('foreign_keys = ON');
  const started = process.hrtime.bigint();
  for (const stmt of forward) db.exec(stmt);
  const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
  const tables = tablesOf(db);
  const counts = countsOf(db);
  db.close();
  const ok = tables.length === 3 && counts.erp_system_memberships === 0;
  log.steps.push({ step: label, ok, durationMs: Number(durationMs.toFixed(2)), tables, counts });
  return ok;
}

function rollbackAndVerify() {
  const db = new Database(copyPath);
  for (const stmt of backward) db.exec(stmt);
  const tables = tablesOf(db);
  db.close();
  const ok = tables.length === 0;
  log.steps.push({ step: 'ROLLBACK', ok, remainingTables: tables });
  return ok;
}

const pass1 = applyAndVerify('M2_DRY_RUN');
const rolled = rollbackAndVerify();
const pass2 = applyAndVerify('M3_REHEARSAL_SECOND_PASS');
const rolled2 = rollbackAndVerify();

log.verdict = pass1 && rolled && pass2 && rolled2 ? 'REHEARSAL_PASSED — M2+M3 prouvés (réversibilité ×2)' : 'REHEARSAL_FAILED';

// Nettoyage : la copie de rehearsal n'est pas un artefact à conserver.
import { unlinkSync } from 'node:fs';
unlinkSync(copyPath);

writeFileSync(path.join(outDir, 'rehearsal-log-2026-11-30.json'), JSON.stringify(log, null, 2));
console.log(JSON.stringify(log, null, 2));
process.exit(log.verdict.startsWith('REHEARSAL_PASSED') ? 0 : 2);
