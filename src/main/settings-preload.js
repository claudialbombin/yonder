// Bridge for the preferences window: read and save settings, follow the
// timer status, toggle pause and quit. Nothing else from the main process
// is exposed.
const { contextBridge, ipcRenderer } = require('electron');
const { IPC, SETTING_LIMITS, DEFAULT_SETTINGS } = require('../shared/constants');

contextBridge.exposeInMainWorld('yonderSettings', {
  platform: process.platform,
  limits: SETTING_LIMITS,
  defaults: DEFAULT_SETTINGS,
  get: () => ipcRenderer.invoke(IPC.SETTINGS_GET),
  save: (partial) => ipcRenderer.invoke(IPC.SETTINGS_SAVE, partial),
  reset: () => ipcRenderer.invoke(IPC.SETTINGS_RESET),
  getStatus: () => ipcRenderer.invoke(IPC.STATUS_GET),
  togglePause: () => ipcRenderer.invoke(IPC.TOGGLE_PAUSE),
  quit: () => ipcRenderer.invoke(IPC.QUIT),
  onSettingsChanged: (callback) =>
    ipcRenderer.on(IPC.SETTINGS_CHANGED, (_event, settings) => callback(settings)),
  onStatusChanged: (callback) =>
    ipcRenderer.on(IPC.STATUS_CHANGED, (_event, status) => callback(status)),
});
