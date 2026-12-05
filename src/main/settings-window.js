const path = require('path');
const { app, BrowserWindow, shell } = require('electron');
const { APP_NAME } = require('../shared/constants');

const SETTINGS_HTML = path.join(__dirname, '..', 'renderer', 'settings', 'index.html');
const SETTINGS_PRELOAD = path.join(__dirname, 'settings-preload.js');

let win = null;

/** Open the preferences window, or bring the existing one to the front. */
function openSettingsWindow() {
  if (win && !win.isDestroyed()) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    return win;
  }

  win = new BrowserWindow({
    width: 520,
    height: 780,
    minWidth: 440,
    minHeight: 560,
    show: false,
    title: `${APP_NAME} ${process.platform === 'darwin' ? 'Preferences' : 'Settings'}`,
    backgroundColor: '#f3f6f4',
    autoHideMenuBar: true,
    maximizable: false,
    fullscreenable: false,
    webPreferences: {
      preload: SETTINGS_PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      devTools: !app.isPackaged,
      spellcheck: false,
    },
  });

  win.setMenuBarVisibility(false);
  win.on('page-title-updated', (event) => event.preventDefault());
  // Links (there is one, to the project page) open in the default browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event) => event.preventDefault());

  win.once('ready-to-show', () => {
    win.show();
    // While the preferences are open, Yonder gets a Dock icon and a Cmd+Q
    // like any other app; it goes back to living only in the menu bar
    // when they close.
    if (process.platform === 'darwin' && app.dock) app.dock.show();
    if (process.platform === 'darwin') app.focus({ steal: true });
    win.focus();
  });
  win.on('closed', () => {
    win = null;
    if (process.platform === 'darwin' && app.dock) app.dock.hide();
  });

  win.loadFile(SETTINGS_HTML);
  return win;
}

function getSettingsWindow() {
  return win && !win.isDestroyed() ? win : null;
}

module.exports = { openSettingsWindow, getSettingsWindow };
