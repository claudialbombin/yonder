// Bridge between the overlay page and the main process. Exposes only what
// the page needs: a few event subscriptions and some static values.
const { contextBridge, ipcRenderer } = require('electron');
const { IPC, FADE_MS } = require('../shared/constants');

function subscribe(channel, callback) {
  ipcRenderer.on(channel, (_event, payload) => callback(payload));
}

contextBridge.exposeInMainWorld('yonder', {
  platform: process.platform,
  vibrancy: process.platform === 'darwin',
  fadeMs: FADE_MS,
  onShow: (callback) => subscribe(IPC.OVERLAY_SHOW, callback),
  onUpdate: (callback) => subscribe(IPC.OVERLAY_UPDATE, callback),
  onHide: (callback) => subscribe(IPC.OVERLAY_HIDE, callback),
});
