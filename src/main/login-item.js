const fs = require('fs');
const os = require('os');
const path = require('path');
const { app } = require('electron');
const { APP_NAME } = require('../shared/constants');

/*
 * Launch at login, using each platform's own mechanism:
 * - macOS and Windows: Electron's login item API (Login Items / the Run key)
 * - Linux: an XDG autostart entry in ~/.config/autostart
 */

const HIDDEN_ARG = '--hidden';

function autostartFile() {
  const configHome = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(configHome, 'autostart', 'yonder.desktop');
}

/** The command that starts this copy of the app, quoted for a .desktop file. */
function linuxExecLine() {
  // An AppImage is mounted at a different path on every run; the variable
  // points at the actual file the user downloaded.
  const target = process.env.APPIMAGE || process.execPath;
  const parts = [target];
  if (!app.isPackaged) parts.push(app.getAppPath());
  parts.push(HIDDEN_ARG);
  return parts.map((part) => (/\s/.test(part) ? `"${part}"` : part)).join(' ');
}

function setLinux(enabled) {
  const file = autostartFile();
  if (!enabled) {
    fs.rmSync(file, { force: true });
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const entry = [
    '[Desktop Entry]',
    'Type=Application',
    `Name=${APP_NAME}`,
    'Comment=Timed breaks to rest your eyes',
    `Exec=${linuxExecLine()}`,
    'Icon=yonder',
    'Terminal=false',
    'X-GNOME-Autostart-enabled=true',
    '',
  ].join('\n');
  fs.writeFileSync(file, entry, 'utf8');
}

function loginItemOptions() {
  // In development the executable is Electron itself and needs the app path.
  return app.isPackaged ? { args: [HIDDEN_ARG] } : { args: [app.getAppPath(), HIDDEN_ARG] };
}

function setLaunchAtLogin(enabled) {
  try {
    if (process.platform === 'linux') {
      setLinux(enabled);
    } else {
      app.setLoginItemSettings({ openAtLogin: Boolean(enabled), ...loginItemOptions() });
    }
    return true;
  } catch (error) {
    console.warn(`Could not update launch at login: ${error.message}`);
    return false;
  }
}

function getLaunchAtLogin() {
  if (process.platform === 'linux') return fs.existsSync(autostartFile());
  return app.getLoginItemSettings(loginItemOptions()).openAtLogin;
}

function launchedHidden() {
  return process.argv.includes(HIDDEN_ARG) || app.getLoginItemSettings().wasOpenedAtLogin === true;
}

module.exports = { setLaunchAtLogin, getLaunchAtLogin, launchedHidden };
