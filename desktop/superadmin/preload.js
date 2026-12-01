const { contextBridge, ipcRenderer } = require('electron');

/**
 * Pont minimal des surfaces embarquées : l'interface locale (app/) parle au
 * service live via le processus principal (`__zayroviApiFetch` consommé par
 * client/src/services/apiJson.ts) — aucun accès Node au rendu.
 */
contextBridge.exposeInMainWorld('__zayroviApiFetch', (input) => ipcRenderer.invoke('zayrovi-api', input));
