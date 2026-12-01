const { app, BrowserWindow, Menu, shell } = require('electron');

/**
 * ZAYROVI Zayrovi Workspaces — fenêtre Windows officielle (directive propriétaire).
 * UNE seule chose : l'écran de session /workspaces du service live Render
 * (le « centre » unique). Aucune surface interne, aucune copie embarquée :
 * l'interface affichée est exactement celle déployée — login, voile Welcome,
 * session (nom + état réel + fermeture) et rien d'autre.
 * Durcissement : sandbox + contextIsolation, devtools coupés, navigation
 * bloquée hors de l'origine du service, popups refusées, instance unique.
 */

const SERVICE_ORIGIN = 'https://ayrovi-beta1-moo8.onrender.com';

const allowedUrl = (url) => url === SERVICE_ORIGIN + '/' || url.startsWith(SERVICE_ORIGIN + '/');

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 640,
    backgroundColor: '#0b1530',
    title: 'ZAYROVI — Zayrovi Workspaces',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
  });

  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { if (win) win.show(); });

  win.loadURL(SERVICE_ORIGIN + '/admin?embedded=1');

  // Aucune navigation hors du service (le centre unique).
  win.webContents.on('will-navigate', (event, url) => {
    if (!allowedUrl(url)) event.preventDefault();
  });

  // Aucune popup ; un éventuel lien externe s'ouvre dans le navigateur système.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url) && !allowedUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  win.on('closed', () => { win = null; });
}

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
