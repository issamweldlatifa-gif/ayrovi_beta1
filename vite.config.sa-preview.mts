import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Banc d'aperçu design (hors production) : construit UNIQUEMENT
// client/superadmin-preview.html — la console interne « Session OS » alimentée
// par des données fictives étiquetées. Ne touche jamais au build de production
// (vite build reste sur vite.config.mts) ; sortie en append (emptyOutDir: false)
// et /public/ est ignorée par Git.
export default defineConfig({
  base: '/',
  publicDir: false,
  plugins: [react(), tailwindcss()],
  define: {
    __ZAYROVI_BUILD_STAMP__: JSON.stringify('design-preview'),
    __ZAYROVI_API_ORIGIN__: JSON.stringify(''),
  },
  root: fileURLToPath(new URL('./client', import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL('./public', import.meta.url)),
    rollupOptions: { input: fileURLToPath(new URL('./client/superadmin-preview.html', import.meta.url)) },
    emptyOutDir: false,
  },
});
