#!/usr/bin/env node
/**
 * Build d'une surface embarquée pour l'application Windows (« logiciels
 * réels », directive propriétaire 01/12) :
 *
 *   node scripts/build-surface.mjs workspaces
 *
 * Sortie : desktop/workspaces/app — empaquetée dans l'EXE (electron-builder).
 * La fenêtre charge ce build en local (file://) ; les données restent celles
 * du service live via le pont IPC du processus principal.
 *
 * P0/P1 (05/12) — البناية الواحدة الذكية: سطح واحدة فقط. سطح superadmin القديم
 * تقرّعت بعد أن استضافت الشل الذكي غرفة التحكم (P0) وتخدم workspaces نفس
 * البرنامج الحي (P1) — الإبقاء على سطحين كان تكراراً ميتاً.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const surface = process.argv[2];
if (surface !== 'workspaces') {
  console.error('Usage: node scripts/build-surface.mjs workspaces');
  process.exit(1);
}

process.env.SURFACE = surface;
process.env.VITE_ZAYROVI_API_ORIGIN ||= 'https://ayrovi-beta1-moo8.onrender.com';

await build({
  configFile: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../vite.surface.mts'),
  logLevel: 'info',
});

console.log(`[surface] ${surface} → desktop/${surface}/app ✓`);
