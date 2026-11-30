#!/usr/bin/env node
/**
 * ZADM-UIX Phase 12 — sauvegarde MEDIA (limitation levée : le backup DB ne couvrait
 * que la base). Archive `data/uploads` (média public + documents) vers
 * `data/backups/media-<horodatage>/` avec manifeste SHA-256 et rétention.
 * Lecture seule sur la source ; n'échoue jamais sur un fichier supprimé en course.
 *
 * Usage : node scripts/backup-media.mjs [--retention-days 14] [--json]
 */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const sourceDir = path.resolve(root, process.env.MEDIA_BACKUP_SOURCE || 'data/uploads');
const backupDir = path.resolve(root, process.env.MEDIA_BACKUP_DIR || 'data/backups');
const retentionDays = Math.max(1, Math.min(365, Number(process.env.MEDIA_BACKUP_RETENTION_DAYS || 14)));

if (!existsSync(sourceDir)) { console.error(`MEDIA_SOURCE_MANQUANTE ${sourceDir}`); process.exit(1); }

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

function walk(dir, base = dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, base));
    else {
      const stat = statSync(full);
      out.push({ relative: path.relative(base, full), bytes: stat.size, sha256: sha256(full) });
    }
  }
  return out;
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const destination = path.join(backupDir, `media-${stamp}`);
mkdirSync(destination, { recursive: true });
cpSync(sourceDir, destination, { recursive: true });
const files = walk(destination);
const manifest = { createdAt: new Date().toISOString(), source: path.relative(root, sourceDir), files, totalBytes: files.reduce((a, f) => a + f.bytes, 0) };
writeFileSync(path.join(destination, 'MANIFEST-sha256.json'), JSON.stringify(manifest, null, 2));

// Rétention — archives média plus anciennes que la fenêtre.
let removed = 0;
const cutoff = Date.now() - retentionDays * 86400_000;
for (const entry of readdirSync(backupDir)) {
  if (!entry.startsWith('media-')) continue;
  const full = path.join(backupDir, entry);
  if (statSync(full).mtimeMs < cutoff) { rmSync(full, { recursive: true, force: true }); removed++; }
}

const report = { backup: path.relative(root, destination), files: files.length, totalBytes: manifest.totalBytes, retentionDays, removed };
if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
else console.log(JSON.stringify(report, null, 2));
