// Values shared by the main process, the renderers and the tests.
// Plain CommonJS with no Electron imports so it can be required anywhere.

const APP_NAME = 'Yonder';
const APP_ID = 'io.github.yonder';

const STATES = Object.freeze({
  WORKING: 'WORKING',
  MICRO_BREAK: 'MICRO_BREAK',
  LONG_BREAK: 'LONG_BREAK',
});

// Defaults for every user-facing setting. Durations are expressed in the
// unit the preferences window shows, and converted to milliseconds by the
// timer engine.
const DEFAULT_SETTINGS = Object.freeze({
  workMinutes: 50,
  microBreakSeconds: 30,
  longBreakMinutes: 3,
  longBreakEvery: 4,
  allowSkip: true,
  skipCooldownMinutes: 60,
  launchAtLogin: false,
});

// Accepted range for each numeric setting. Anything outside is clamped.
const SETTING_LIMITS = Object.freeze({
  workMinutes: { min: 1, max: 240 },
  microBreakSeconds: { min: 5, max: 600 },
  longBreakMinutes: { min: 1, max: 30 },
  longBreakEvery: { min: 1, max: 12 },
  skipCooldownMinutes: { min: 0, max: 480 },
});

// How often the main process advances the timer engine.
const TICK_INTERVAL_MS = 1000;

// A gap between two ticks longer than this while working is treated as
// time the machine spent asleep, even if no sleep event was delivered.
const MAX_TICK_GAP_MS = 60 * 1000;

// If the break screen never reports that it is up, its time starts counting
// anyway after this long, so a break cannot get stuck.
const BREAK_CLOCK_GRACE_MS = 10 * 1000;

// Overlay fade duration, shared by the window opacity ramp and the CSS.
const FADE_MS = 500;

// Global shortcut that skips the current break when skipping is allowed.
const SKIP_SHORTCUT = 'CommandOrControl+Alt+Shift+S';

const IPC = Object.freeze({
  OVERLAY_SHOW: 'overlay:show',
  OVERLAY_UPDATE: 'overlay:update',
  OVERLAY_HIDE: 'overlay:hide',
  SETTINGS_GET: 'settings:get',
  SETTINGS_SAVE: 'settings:save',
  SETTINGS_RESET: 'settings:reset',
  SETTINGS_CHANGED: 'settings:changed',
  STATUS_GET: 'status:get',
  STATUS_CHANGED: 'status:changed',
  TOGGLE_PAUSE: 'timer:toggle-pause',
  QUIT: 'app:quit',
});

module.exports = {
  APP_NAME,
  APP_ID,
  STATES,
  DEFAULT_SETTINGS,
  SETTING_LIMITS,
  TICK_INTERVAL_MS,
  MAX_TICK_GAP_MS,
  BREAK_CLOCK_GRACE_MS,
  FADE_MS,
  SKIP_SHORTCUT,
  IPC,
};
