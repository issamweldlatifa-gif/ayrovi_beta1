import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

// Serveur d'aperçu design (local, sans en-têtes de sécurité volontairement —
// il ne sert QUE la page d'aperçu et ses actifs statiques; production = Render).
const PORT = Number(process.env.SA_PREVIEW_PORT || 4173);
const ROOT = path.resolve(process.cwd(), 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

const server = http.createServer(async (req, res) => {
  try {
    let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath === '/' || urlPath === '/superadmin-preview') urlPath = '/superadmin-preview.html';
    const filePath = path.resolve(ROOT, '.' + path.posix.normalize(urlPath));
    if (!filePath.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    const target = (await stat(filePath).catch(() => null))?.isFile() ? filePath : null;
    if (!target) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }
    const body = await readFile(target);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(target).toLowerCase()] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain' }).end('Preview server error');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`SA design preview: http://0.0.0.0:${PORT}/superadmin-preview.html`);
});
