const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');
const { DEFAULT_SETTINGS, SETTING_LIMITS } = require('../shared/constants');

const INTEGER_KEYS = new Set(['longBreakEvery']);

function clamp(value, { min, max }) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Turn whatever was read from disk or received from the preferences window
 * into a complete, valid settings object. Unknown keys are dropped, missing
 * or malformed values fall back to the defaults, numbers are clamped.
 */
function sanitize(raw = {}) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const out = {};

  Object.entries(DEFAULT_SETTINGS).forEach(([key, fallback]) => {
    const value = input[key];
    if (typeof fallback === 'boolean') {
      out[key] = typeof value === 'boolean' ? value : fallback;
      return;
    }
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (typeof number !== 'number' || !Number.isFinite(number)) {
      out[key] = fallback;
      return;
    }
    const rounded = INTEGER_KEYS.has(key) ? Math.round(number) : Math.round(number * 100) / 100;
    out[key] = SETTING_LIMITS[key] ? clamp(rounded, SETTING_LIMITS[key]) : rounded;
  });

  return out;
}

/**
 * Settings persisted as a small JSON file. In the app the directory is
 * Electron's per-user data folder; tests pass a temporary one.
 *
 * Emits `change` with the full settings object after every save or reset.
 */
class SettingsStore extends EventEmitter {
  constructor({ dir, fileName = 'settings.json' }) {
    super();
    if (!dir) throw new Error('SettingsStore needs a directory');
    this.dir = dir;
    this.filePath = path.join(dir, fileName);
    this.settings = { ...DEFAULT_SETTINGS };
    this.isFirstRun = false;
  }

  load() {
    let raw;
    try {
      raw = fs.readFileSync(this.filePath, 'utf8');
    } catch (error) {
      if (error.code !== 'ENOENT') console.warn(`Could not read settings: ${error.message}`);
      this.isFirstRun = error.code === 'ENOENT';
      this.settings = { ...DEFAULT_SETTINGS };
      return this.get();
    }

    try {
      this.settings = sanitize(JSON.parse(raw));
    } catch (error) {
      // Keep the unreadable file around for inspection, then start fresh.
      console.warn(`Settings file is not valid JSON, using defaults: ${error.message}`);
      try {
        fs.renameSync(this.filePath, `${this.filePath}.broken`);
      } catch (renameError) {
        console.warn(`Could not move the broken settings file: ${renameError.message}`);
      }
      this.settings = { ...DEFAULT_SETTINGS };
    }
    return this.get();
  }

  get() {
    return { ...this.settings };
  }

  save(partial = {}) {
    this.settings = sanitize({ ...this.settings, ...partial });
    this._write();
    this.emit('change', this.get());
    return this.get();
  }

  reset() {
    this.settings = { ...DEFAULT_SETTINGS };
    this._write();
    this.emit('change', this.get());
    return this.get();
  }

  _write() {
    fs.mkdirSync(this.dir, { recursive: true });
    // Write to a temporary file first so a crash never leaves half a file.
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(this.settings, null, 2)}\n`, 'utf8');
    fs.renameSync(tmp, this.filePath);
  }
}

module.exports = { SettingsStore, sanitize };
