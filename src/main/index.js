const { app, globalShortcut, ipcMain, powerMonitor } = require('electron');
const { APP_ID, IPC, SKIP_SHORTCUT, STATES, TICK_INTERVAL_MS } = require('../shared/constants');
const { TimerEngine } = require('./timer-engine');
const { OverlayManager } = require('./overlay-window');
const { SettingsStore } = require('./settings-store');
const { AppTray, statusLine } = require('./tray');
const { openSettingsWindow, getSettingsWindow } = require('./settings-window');
const { setLaunchAtLogin, getLaunchAtLogin, launchedHidden } = require('./login-item');

const isMac = process.platform === 'darwin';
const SKIP_LABEL = isMac ? '⌘⌥⇧S' : 'Ctrl+Alt+Shift+S';

let engine;
let store;
let tray;
let overlay;
let tickTimer;
let skipShortcutRegistered = false;

/**
 * For manual testing: YONDER_WORK_SECONDS=20 npm start shortens the work
 * interval without touching the saved settings.
 */
function engineSettings(settings) {
  const override = Number(process.env.YONDER_WORK_SECONDS);
  if (Number.isFinite(override) && override > 0) {
    return { ...settings, workMinutes: override / 60 };
  }
  return settings;
}

function statusFor(snap) {
  return {
    line: statusLine(snap),
    paused: snap.paused,
    onBreak: snap.state !== STATES.WORKING,
  };
}

function broadcastStatus(snap) {
  if (tray) tray.update(snap);
  const win = getSettingsWindow();
  if (win) win.webContents.send(IPC.STATUS_CHANGED, statusFor(snap));
}

// -------------------------------------------------------------------
// Skip shortcut: registered only while a break is on screen
// -------------------------------------------------------------------

function setSkipShortcut(enabled) {
  if (enabled && !skipShortcutRegistered) {
    skipShortcutRegistered = globalShortcut.register(SKIP_SHORTCUT, () => engine.skipBreak());
    if (!skipShortcutRegistered) console.warn(`Could not register ${SKIP_SHORTCUT}`);
  } else if (!enabled && skipShortcutRegistered) {
    globalShortcut.unregister(SKIP_SHORTCUT);
    skipShortcutRegistered = false;
  }
}

// -------------------------------------------------------------------
// Engine wiring
// -------------------------------------------------------------------

function onBreakStart(snap) {
  overlay.show(
    {
      kind: snap.state === STATES.LONG_BREAK ? 'long' : 'micro',
      durationMs: snap.durationMs,
      remainingMs: snap.remainingMs,
      canSkip: snap.canSkip,
      skipShortcutLabel: SKIP_LABEL,
    },
    // The break's time runs from the moment it is fully on screen.
    { onClockStart: () => engine.startBreakClock() },
  );
  setSkipShortcut(snap.canSkip);
}

function onBreakEnd() {
  setSkipShortcut(false);
  overlay.hide();
}

function onChange(snap) {
  broadcastStatus(snap);
  if (overlay.visible && snap.state !== STATES.WORKING) {
    overlay.update({ canSkip: snap.canSkip, skipShortcutLabel: SKIP_LABEL });
    setSkipShortcut(snap.canSkip);
  }
}

function createEngine(settings) {
  engine = new TimerEngine({ settings: engineSettings(settings), holdBreakClock: true });
  engine.on('break-start', onBreakStart);
  engine.on('break-end', onBreakEnd);
  engine.on('change', onChange);
  engine.on('tick', (snap) => tray && tray.update(snap));
  engine.start();
  tickTimer = setInterval(() => engine.tick(), TICK_INTERVAL_MS);
}

function watchPower() {
  // Time asleep or on the lock screen is not work time.
  powerMonitor.on('suspend', () => engine.suspend('sleep'));
  powerMonitor.on('resume', () => engine.wake('sleep'));
  powerMonitor.on('lock-screen', () => engine.suspend('lock-screen'));
  powerMonitor.on('unlock-screen', () => engine.wake('lock-screen'));
}

// -------------------------------------------------------------------
// Settings
// -------------------------------------------------------------------

function quit() {
  overlay.dispose();
  app.quit();
}

function registerIpc() {
  ipcMain.handle(IPC.SETTINGS_GET, () => store.get());
  ipcMain.handle(IPC.SETTINGS_SAVE, (_event, partial) => store.save(partial));
  ipcMain.handle(IPC.SETTINGS_RESET, () => store.reset());
  ipcMain.handle(IPC.STATUS_GET, () => statusFor(engine.snapshot()));
  ipcMain.handle(IPC.TOGGLE_PAUSE, () => {
    engine.togglePause();
    return statusFor(engine.snapshot());
  });
  ipcMain.handle(IPC.QUIT, () => quit());
}

function applySettings(settings) {
  engine.updateSettings(engineSettings(settings));
  if (settings.launchAtLogin !== getLaunchAtLogin()) setLaunchAtLogin(settings.launchAtLogin);
  const win = getSettingsWindow();
  if (win) win.webContents.send(IPC.SETTINGS_CHANGED, settings);
}

// -------------------------------------------------------------------
// Startup and shutdown
// -------------------------------------------------------------------

/** Load settings, then bring up the engine, the overlay and the tray. */
function start() {
  if (isMac && app.dock) app.dock.hide();

  store = new SettingsStore({ dir: app.getPath('userData') });
  const settings = store.load();
  const firstRun = store.isFirstRun;
  if (firstRun) store.save({});
  // The OS setting is the truth: the user may have removed the login
  // item by hand.
  if (!firstRun && settings.launchAtLogin !== getLaunchAtLogin()) {
    settings.launchAtLogin = getLaunchAtLogin();
    store.save({ launchAtLogin: settings.launchAtLogin });
  }
  store.on('change', applySettings);

  overlay = new OverlayManager();
  createEngine(settings);
  watchPower();
  registerIpc();

  tray = new AppTray({
    onTogglePause: () => engine.togglePause(),
    onBreakNow: () => engine.startBreakNow(),
    onRestartWork: () => engine.restartWork(),
    onOpenSettings: () => openSettingsWindow(),
    onQuit: quit,
  });
  tray.update(engine.snapshot());

  // On the very first run, show the preferences so it is obvious the app
  // is running, since it otherwise only lives in the tray.
  if (firstRun && !launchedHidden()) openSettingsWindow();
}

// Only one copy of the app should ever run; a second launch opens the
// preferences of the first one instead.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId(APP_ID);

  app.on('second-instance', () => openSettingsWindow());
  // On macOS, opening the app again from Finder, Launchpad or Spotlight while
  // it is already running lands here: show the preferences, which is where
  // it can also be quit if the menu bar icon is out of sight.
  app.on('activate', () => openSettingsWindow());

  // A tray app keeps running with no windows open.
  app.on('window-all-closed', () => {});

  // Breaks block window closing, so take the overlay down before quitting
  // by any route, Cmd+Q included.
  app.on('before-quit', () => overlay && overlay.dispose());

  app.on('will-quit', () => {
    clearInterval(tickTimer);
    globalShortcut.unregisterAll();
    if (tray) tray.destroy();
  });

  app.whenReady().then(start);
}
