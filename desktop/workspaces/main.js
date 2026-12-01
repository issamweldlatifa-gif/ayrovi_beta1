const { app, BrowserWindow, Menu, ipcMain, net, shell } = require('electron');
const path = require('node:path');

/**
 * Zayrovi Workspaces — LOGICIEL Windows réel (directive propriétaire 01/12 :
 * « سطح مكتب لازم يكون logiciels حقيقي »). L'interface de session est
 * EMBARQUÉE : build local `app/` (mêmes composants que la surface web) — le
 * logiciel reste pleinement le sien même service indisponible, comme l'APK.
 * Les données, elles, restent exclusivement celles du service live Render :
 * chaque appel API passe par le pont IPC ci-dessous (net.fetch côté processus
 * principal — pas de CORS, jar de cookies du service suivi par la fenêtre).
 * Aucune console interne, aucun serveur nouveau : le service live est la
 * source unique des données.
 * Durcissement : sandbox + contextIsolation, devtools coupés, navigation
 * bloquée hors du fichier local, popups refusées, instance unique.
 */

const SERVICE_ORIGIN = 'https://ayrovi-beta1-moo8.onrender.com';

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 640,
    backgroundColor: '#0e1440',
    title: 'ZAYROVI — Zayrovi Workspaces',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { if (win) win.show(); });

  // Interface locale embarquée (build Vite de la surface).
  win.loadFile(path.join(__dirname, 'app', 'workspaces-surface.html'));

  // Aucune navigation hors du fichier local (l'interface est embarquée).
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });

  // Aucune popup ; un éventuel lien externe s'ouvre dans le navigateur système.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  win.on('closed', () => { win = null; });
}

// Pont API des surfaces embarquées : l'interface locale appelle le service
// live via le processus principal. net.fetch n'applique pas le CORS (côté
// main) ; les cookies du service sont suivis explicitement ici et renvoyés
// à chaque appel — login → session → fermeture fonctionnent comme sur le web.
const cookieJar = new Map();

ipcMain.handle('zayrovi-api', async (_event, { url, method, body, headers: extraHeaders }) => {
  const headers = { 'Content-Type': 'application/json', ...(extraHeaders || {}) };
  if (cookieJar.size) {
    headers.Cookie = Array.from(cookieJar.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
  }
  const response = await net.fetch(new URL(url, SERVICE_ORIGIN).href, {
    method: method || 'POST',
    headers,
    body: body === undefined || body === null ? undefined : JSON.stringify(body),
  });
  // Cookies du service (Set-Cookie, HttpOnly y compris) : le jar suit.
  const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
  for (const raw of setCookies) {
    const pair = String(raw).split(';', 1)[0];
    const eq = pair.indexOf('=');
    if (eq > 0) cookieJar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, payload };
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(createWindow);
}

app.on('window-all-closed', () => app.quit());
