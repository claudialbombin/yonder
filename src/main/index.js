const { app, BrowserWindow } = require('electron');
const { APP_NAME } = require('../shared/constants');

function createMainWindow() {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    title: APP_NAME,
    backgroundColor: '#eef3f1',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadURL('about:blank');
  return win;
}

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
