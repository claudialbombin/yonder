const path = require('path');
const { app, BrowserWindow, screen } = require('electron');
const { IPC, FADE_MS } = require('../shared/constants');

const OVERLAY_HTML = path.join(__dirname, '..', 'renderer', 'overlay', 'index.html');
const OVERLAY_PRELOAD = path.join(__dirname, 'overlay-preload.js');

const isMac = process.platform === 'darwin';
const isLinux = process.platform === 'linux';

// Window opacity can be animated on macOS and Windows. Linux falls back to
// the CSS fade inside the page.
const canFadeWindow = !isLinux;
const FADE_STEPS = 20;

/** Keyboard combinations that would close, hide or reload a window. */
function isBlockedInput(input) {
  if (input.type !== 'keyDown') return false;
  const key = (input.key || '').toLowerCase();
  const command = input.meta || input.control;
  if (command && ['w', 'q', 'r', 'm', 'h', 'n'].includes(key)) return true;
  if (input.alt && key === 'f4') return true;
  if (['f5', 'f11', 'f12'].includes(key)) return true;
  return false;
}

function easeInOut(x) {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

/**
 * Owns the full-screen break windows, one per connected display.
 *
 * Usage: `show(payload, { onClockStart })` when a break starts,
 * `update(partial)` when something the page displays changes (e.g. skipping
 * becomes available), `hide()` when it ends. The windows cannot be closed by
 * the user; they are only destroyed here.
 *
 * The break's countdown starts once the first window has finished fading
 * in, not when `show()` is called, so loading the page never eats into the
 * break. `onClockStart` is called at that moment.
 */
class OverlayManager {
  constructor() {
    this.windows = new Map(); // display id -> BrowserWindow
    this.closing = new Set(); // windows fading out after a break
    this.payload = null;
    this.onClockStart = null;
    this.timers = new Set();
    this.onDisplayAdded = (_event, display) => this._createFor(display);
    this.onDisplayRemoved = (_event, display) => this._destroyFor(display.id);
    this.onDisplayMetrics = (_event, display) => {
      const win = this.windows.get(display.id);
      if (win && !win.isDestroyed()) win.setBounds(display.bounds);
    };
  }

  get visible() {
    return this.payload !== null;
  }

  /**
   * @param {object} payload
   * @param {'micro'|'long'} payload.kind
   * @param {number} payload.durationMs full length of the break
   * @param {number} payload.remainingMs time left right now
   * @param {boolean} payload.canSkip
   * @param {string} payload.skipShortcutLabel
   * @param {object} [options]
   * @param {Function} [options.onClockStart] called when the countdown starts
   */
  show(payload, { onClockStart } = {}) {
    this._destroyAll();
    // endsAt stays null until the first window is on screen.
    this.payload = { ...payload, endsAt: null };
    this.onClockStart = onClockStart || null;

    screen.getAllDisplays().forEach((display) => this._createFor(display));
    screen.on('display-added', this.onDisplayAdded);
    screen.on('display-removed', this.onDisplayRemoved);
    screen.on('display-metrics-changed', this.onDisplayMetrics);
  }

  update(partial) {
    if (!this.payload) return;
    this.payload = { ...this.payload, ...partial };
    this._send(IPC.OVERLAY_UPDATE, partial);
  }

  hide() {
    if (!this.payload) return;
    this.payload = null;
    this.onClockStart = null;
    this._unwatchDisplays();
    this._send(IPC.OVERLAY_HIDE);

    const closing = [...this.windows.values()];
    this.windows.clear();
    closing.forEach((win) => {
      this.closing.add(win);
      this._fade(win, 1, 0);
    });
    this._later(() => {
      closing.forEach((win) => {
        this.closing.delete(win);
        this._destroy(win);
      });
    }, FADE_MS + 80);
  }

  /** Close everything immediately, e.g. when the app quits. */
  dispose() {
    this.payload = null;
    this.onClockStart = null;
    this._unwatchDisplays();
    this._destroyAll();
  }

  // ---------------------------------------------------------------------

  _rendererPayload() {
    const { endsAt, ...rest } = this.payload;
    return { ...rest, remainingMs: Math.max(0, endsAt - Date.now()) };
  }

  /**
   * The first window to appear fixes when the countdown starts: right after
   * its fade-in. Until then the page holds the full duration.
   */
  _startClockOnce() {
    if (this.payload.endsAt !== null) return;
    const startsAt = Date.now() + FADE_MS;
    this.payload.endsAt = startsAt + this.payload.remainingMs;
    const callback = this.onClockStart;
    this.onClockStart = null;
    if (callback) this._later(callback, FADE_MS);
  }

  _createFor(display) {
    if (!this.payload || this.windows.has(display.id)) return;
    const { bounds } = display;
    const isPrimary = display.id === screen.getPrimaryDisplay().id;

    const win = new BrowserWindow({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      show: false,
      frame: false,
      transparent: true,
      hasShadow: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      closable: false,
      // macOS full screen would open a separate Space with its own
      // animation; covering the display bounds at screen-saver level hides
      // the menu bar and Dock without that. Elsewhere real full screen is
      // the reliable way to sit above taskbars and panels.
      fullscreenable: !isMac,
      fullscreen: !isMac,
      skipTaskbar: true,
      alwaysOnTop: true,
      enableLargerThanScreen: true,
      backgroundColor: '#00000000',
      title: 'Yonder break',
      ...(isMac ? { vibrancy: 'fullscreen-ui', visualEffectState: 'active' } : {}),
      webPreferences: {
        preload: OVERLAY_PRELOAD,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        backgroundThrottling: false,
        devTools: !app.isPackaged,
        spellcheck: false,
      },
    });

    win.setAlwaysOnTop(true, 'screen-saver');
    if (isMac) {
      win.setVisibleOnAllWorkspaces(true, {
        visibleOnFullScreen: true,
        skipTransformProcessType: true,
      });
    }
    win.setMenu(null);

    // Only this module may close the window.
    win.on('close', (event) => event.preventDefault());
    win.webContents.on('before-input-event', (event, input) => {
      if (isBlockedInput(input)) event.preventDefault();
    });
    win.webContents.on('will-navigate', (event) => event.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

    win.webContents.once('did-finish-load', () => {
      if (!this.payload || win.isDestroyed()) return;
      this._startClockOnce();
      win.webContents.send(IPC.OVERLAY_SHOW, this._rendererPayload());
      if (canFadeWindow) win.setOpacity(0);
      if (isPrimary) {
        win.show();
        if (isMac) app.focus({ steal: true });
        win.focus();
      } else {
        win.showInactive();
      }
      this._fade(win, 0, 1);
    });

    win.loadFile(OVERLAY_HTML);
    this.windows.set(display.id, win);
  }

  _fade(win, from, to) {
    if (!canFadeWindow || win.isDestroyed()) return;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      if (win.isDestroyed()) {
        clearInterval(timer);
        this.timers.delete(timer);
        return;
      }
      win.setOpacity(from + (to - from) * easeInOut(step / FADE_STEPS));
      if (step >= FADE_STEPS) {
        clearInterval(timer);
        this.timers.delete(timer);
      }
    }, FADE_MS / FADE_STEPS);
    this.timers.add(timer);
  }

  _later(fn, ms) {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      fn();
    }, ms);
    this.timers.add(timer);
  }

  _send(channel, payload) {
    this.windows.forEach((win) => {
      if (!win.isDestroyed()) win.webContents.send(channel, payload);
    });
  }

  _destroy(win) {
    if (!win.isDestroyed()) win.destroy();
  }

  _destroyFor(displayId) {
    const win = this.windows.get(displayId);
    if (win) this._destroy(win);
    this.windows.delete(displayId);
  }

  _destroyAll() {
    this.timers.forEach((timer) => {
      clearInterval(timer);
      clearTimeout(timer);
    });
    this.timers.clear();
    this.windows.forEach((win) => this._destroy(win));
    this.windows.clear();
    this.closing.forEach((win) => this._destroy(win));
    this.closing.clear();
  }

  _unwatchDisplays() {
    screen.removeListener('display-added', this.onDisplayAdded);
    screen.removeListener('display-removed', this.onDisplayRemoved);
    screen.removeListener('display-metrics-changed', this.onDisplayMetrics);
  }
}

module.exports = { OverlayManager, isBlockedInput };
