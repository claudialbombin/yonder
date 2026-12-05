const { app, globalShortcut, powerMonitor } = require('electron');
const {
  APP_ID,
  DEFAULT_SETTINGS,
  SKIP_SHORTCUT,
  STATES,
  TICK_INTERVAL_MS,
} = require('../shared/constants');
const { TimerEngine } = require('./timer-engine');
const { OverlayManager } = require('./overlay-window');

const isMac = process.platform === 'darwin';
const SKIP_LABEL = isMac ? '⌘⌥⇧S' : 'Ctrl+Alt+Shift+S';

let engine;
let overlay;
let tickTimer;
let skipShortcutRegistered = false;

/**
 * For manual testing: YONDER_WORK_SECONDS=20 npm start shortens the work
 * interval without touching anything else.
 */
function engineSettings(settings) {
  const override = Number(process.env.YONDER_WORK_SECONDS);
  if (Number.isFinite(override) && override > 0) {
    return { ...settings, workMinutes: override / 60 };
  }
  return settings;
}

// Skip shortcut: registered only while a break is on screen.
function setSkipShortcut(enabled) {
  if (enabled && !skipShortcutRegistered) {
    skipShortcutRegistered = globalShortcut.register(SKIP_SHORTCUT, () => engine.skipBreak());
    if (!skipShortcutRegistered) console.warn(`Could not register ${SKIP_SHORTCUT}`);
  } else if (!enabled && skipShortcutRegistered) {
    globalShortcut.unregister(SKIP_SHORTCUT);
    skipShortcutRegistered = false;
  }
}

function onBreakStart(snap) {
  overlay.show({
    kind: snap.state === STATES.LONG_BREAK ? 'long' : 'micro',
    durationMs: snap.durationMs,
    remainingMs: snap.remainingMs,
    canSkip: snap.canSkip,
    skipShortcutLabel: SKIP_LABEL,
  });
  setSkipShortcut(snap.canSkip);
}

function onBreakEnd() {
  setSkipShortcut(false);
  overlay.hide();
}

function start() {
  overlay = new OverlayManager();

  engine = new TimerEngine({ settings: engineSettings(DEFAULT_SETTINGS) });
  engine.on('break-start', onBreakStart);
  engine.on('break-end', onBreakEnd);
  engine.start();
  tickTimer = setInterval(() => engine.tick(), TICK_INTERVAL_MS);

  // Time asleep or on the lock screen is not work time.
  powerMonitor.on('suspend', () => engine.suspend('sleep'));
  powerMonitor.on('resume', () => engine.wake('sleep'));
  powerMonitor.on('lock-screen', () => engine.suspend('lock-screen'));
  powerMonitor.on('unlock-screen', () => engine.wake('lock-screen'));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId(APP_ID);

  // Keep running between breaks, when no window is open.
  app.on('window-all-closed', () => {});

  app.on('will-quit', () => {
    clearInterval(tickTimer);
    globalShortcut.unregisterAll();
    if (overlay) overlay.dispose();
  });

  app.whenReady().then(start);
}
