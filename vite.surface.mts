import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* ═══════════ Surfaces embarquées des applications Windows ═══════════
   Directive propriétaire (01/12) : « سطح مكتب لازم يكون logiciels حقيقي » —
   chaque application Electron empaquette SON écran de session (interface
   locale, mêmes composants que la surface web, comme l'APK) et parle au
   service live uniquement pour les données (pont IPC du processus principal).
   Distinct de vite.config.mts : build indépendant, sortie directe dans
   desktop/<surface>/app, base relative (la fenêtre charge le fichier local),
   aucun impact sur les builds web. Lancé par scripts/build-surface.mjs. */

const fromProjectRoot = (relativePath: string) => fileURLToPath(new URL(relativePath, import.meta.url));

/* P0/P1 (05/12): سطح واحدة — workspaces تخدم نفس البرنامج الحي (AdminApp). */
const surface = 'workspaces';

export default defineConfig({
  plugins: [react()],
  define: {
    __ZAYROVI_BUILD_STAMP__: JSON.stringify((process.env.GITHUB_SHA || '').slice(0, 7) || new Date().toISOString().slice(0, 10)),
    /* Origine injectée comme dans vite.config.mts : si un module partagé la
       consomme un jour, la surface embarquée vise le service live et non le
       repli de la vitrine client. */
    __ZAYROVI_API_ORIGIN__: JSON.stringify(String(process.env.VITE_ZAYROVI_API_ORIGIN || 'https://ayrovi-beta1-moo8.onrender.com').trim()),
  },
  root: fromProjectRoot('./client'),
  base: './',
  /* Aucun répertoire public : la surface embarquée n'embarque ni le media du
     site ni les pages légales — uniquement son écran de session. */
  publicDir: false,
  build: {
    outDir: fromProjectRoot(`./desktop/${surface}/app`),
    emptyOutDir: true,
    /* Clé `index` : la fenêtre charge app/index.html (base relative). */
    rollupOptions: { input: { index: fromProjectRoot(`./client/${surface}-surface.html`) } },
  },
});
