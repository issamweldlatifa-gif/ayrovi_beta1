#!/usr/bin/env node
/**
 * Build d'une surface embarquée pour les applications Windows (« logiciels
 * réels », directive propriétaire 01/12) :
 *
 *   node scripts/build-surface.mjs superadmin|workspaces
 *
 * Sortie : desktop/<surface>/app — empaquetée dans l'EXE (electron-builder).
 * La fenêtre charge ce build en local (file://) ; les données restent celles
 * du service live via le pont IPC du processus principal.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const surface = process.argv[2];
if (surface !== 'superadmin' && surface !== 'workspaces') {
  console.error('Usage: node scripts/build-surface.mjs <superadmin|workspaces>');
  process.exit(1);
}

process.env.SURFACE = surface;
process.env.VITE_ZAYROVI_API_ORIGIN ||= 'https://ayrovi-beta1-moo8.onrender.com';

await build({
  configFile: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../vite.surface.mts'),
  logLevel: 'info',
});

console.log(`[surface] ${surface} → desktop/${surface}/app ✓`);
