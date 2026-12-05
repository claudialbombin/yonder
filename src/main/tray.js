const path = require('path');
const { app, Tray, Menu, nativeImage } = require('electron');
const { APP_NAME, STATES } = require('../shared/constants');

const isMac = process.platform === 'darwin';

function iconDir() {
  // Packaged builds ship the icons as an extra resource; in development
  // they are read straight from the build folder.
  return app.isPackaged
    ? path.join(process.resourcesPath, 'tray')
    : path.join(__dirname, '..', '..', 'build', 'tray');
}

function loadIcon(paused) {
  // macOS template images adapt to light and dark menu bars on their own.
  const base = paused ? 'trayPaused' : 'tray';
  const file = isMac ? `${base}Template.png` : `${base}.png`;
  const image = nativeImage.createFromPath(path.join(iconDir(), file));
  if (isMac) image.setTemplateImage(true);
  return image;
}

function formatMinutes(ms) {
  const minutes = Math.ceil(ms / 60000);
  if (minutes <= 1) return 'less than a minute';
  return `${minutes} min`;
}

/** One-line status shown at the top of the menu and in the tooltip. */
function statusLine(snap) {
  if (snap.state !== STATES.WORKING) {
    return snap.state === STATES.LONG_BREAK ? 'Long break in progress' : 'Break in progress';
  }
  if (snap.paused) return 'Paused';
  const next = snap.cyclesUntilLongBreak === 1 ? 'Long break' : 'Next break';
  return `${next} in ${formatMinutes(snap.remainingMs)}`;
}

/**
 * The menu bar / system tray icon and its menu. Holds no timer logic of its
 * own: it reads engine snapshots and forwards clicks to the callbacks.
 */
class AppTray {
  /**
   * @param {object} actions
   * @param {() => void} actions.onTogglePause
   * @param {() => void} actions.onBreakNow
   * @param {() => void} actions.onRestartWork
   * @param {() => void} actions.onOpenSettings
   * @param {() => void} actions.onQuit
   */
  constructor(actions) {
    this.actions = actions;
    this.snap = null;
    this.lastKey = '';
    this.icons = { normal: loadIcon(false), paused: loadIcon(true) };
    this.tray = new Tray(this.icons.normal);
    this.tray.setToolTip(APP_NAME);
    // Windows and most Linux panels open the menu on right click only.
    this.tray.on('click', () => {
      if (!isMac) this.tray.popUpContextMenu();
    });
  }

  /** Refresh from an engine snapshot. Cheap to call on every tick. */
  update(snap) {
    this.snap = snap;
    const line = statusLine(snap);
    const key = [line, snap.state, snap.paused, snap.cyclesUntilLongBreak].join('|');
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.tray.setImage(snap.paused ? this.icons.paused : this.icons.normal);
    this.tray.setToolTip(`${APP_NAME} - ${line}`);
    this.tray.setContextMenu(this._buildMenu(snap, line));
  }

  _buildMenu(snap, line) {
    const onBreak = snap.state !== STATES.WORKING;
    const untilLong = snap.cyclesUntilLongBreak;
    const cycleLine =
      untilLong === 1
        ? 'The next break is a long one'
        : `Long break after ${untilLong - 1} more short ${untilLong - 1 === 1 ? 'break' : 'breaks'}`;

    return Menu.buildFromTemplate([
      { label: line, enabled: false },
      { label: cycleLine, enabled: false, visible: !onBreak && !snap.paused },
      { type: 'separator' },
      {
        label: snap.paused ? 'Resume' : 'Pause',
        enabled: !onBreak,
        click: () => this.actions.onTogglePause(),
      },
      { label: 'Take a break now', enabled: !onBreak, click: () => this.actions.onBreakNow() },
      {
        label: 'Restart work timer',
        enabled: !onBreak,
        click: () => this.actions.onRestartWork(),
      },
      { type: 'separator' },
      {
        label: isMac ? 'Preferences\u2026' : 'Settings\u2026',
        accelerator: isMac ? 'Command+,' : undefined,
        click: () => this.actions.onOpenSettings(),
      },
      { type: 'separator' },
      { label: `Quit ${APP_NAME}`, click: () => this.actions.onQuit() },
    ]);
  }

  destroy() {
    if (this.tray && !this.tray.isDestroyed()) this.tray.destroy();
  }
}

module.exports = { AppTray, statusLine };
