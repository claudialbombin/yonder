const fs = require('fs');
const os = require('os');
const path = require('path');
const { SettingsStore, sanitize } = require('../src/main/settings-store');
const { DEFAULT_SETTINGS } = require('../src/shared/constants');

let dir;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yonder-settings-'));
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('sanitize', () => {
  test('fills in every default for an empty object', () => {
    expect(sanitize({})).toEqual(DEFAULT_SETTINGS);
    expect(sanitize(null)).toEqual(DEFAULT_SETTINGS);
  });

  test('clamps numbers to their limits', () => {
    const s = sanitize({ workMinutes: 0, microBreakSeconds: 99999, longBreakEvery: -3 });
    expect(s.workMinutes).toBe(1);
    expect(s.microBreakSeconds).toBe(600);
    expect(s.longBreakEvery).toBe(1);
  });

  test('accepts numeric strings and rounds the cycle frequency', () => {
    const s = sanitize({ workMinutes: '45', longBreakEvery: '3.6' });
    expect(s.workMinutes).toBe(45);
    expect(s.longBreakEvery).toBe(4);
  });

  test('falls back to defaults for wrong types and drops unknown keys', () => {
    const s = sanitize({ workMinutes: 'soon', allowSkip: 'yes', theme: 'dark' });
    expect(s.workMinutes).toBe(DEFAULT_SETTINGS.workMinutes);
    expect(s.allowSkip).toBe(DEFAULT_SETTINGS.allowSkip);
    expect(s).not.toHaveProperty('theme');
  });
});

describe('SettingsStore', () => {
  test('uses defaults and flags the first run when no file exists', () => {
    const store = new SettingsStore({ dir });
    expect(store.load()).toEqual(DEFAULT_SETTINGS);
    expect(store.isFirstRun).toBe(true);
  });

  test('persists changes across instances', () => {
    const first = new SettingsStore({ dir });
    first.load();
    first.save({ workMinutes: 40, allowSkip: false });

    const second = new SettingsStore({ dir });
    const loaded = second.load();
    expect(second.isFirstRun).toBe(false);
    expect(loaded.workMinutes).toBe(40);
    expect(loaded.allowSkip).toBe(false);
    expect(loaded.microBreakSeconds).toBe(DEFAULT_SETTINGS.microBreakSeconds);
  });

  test('emits change with the full settings object', () => {
    const store = new SettingsStore({ dir });
    store.load();
    const onChange = jest.fn();
    store.on('change', onChange);
    store.save({ longBreakEvery: 3 });
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, longBreakEvery: 3 });
  });

  test('reset writes the defaults back', () => {
    const store = new SettingsStore({ dir });
    store.load();
    store.save({ workMinutes: 20 });
    expect(store.reset()).toEqual(DEFAULT_SETTINGS);
    expect(new SettingsStore({ dir }).load()).toEqual(DEFAULT_SETTINGS);
  });

  test('recovers from a corrupt file and keeps a copy of it', () => {
    fs.writeFileSync(path.join(dir, 'settings.json'), '{ not json');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const store = new SettingsStore({ dir });
    expect(store.load()).toEqual(DEFAULT_SETTINGS);
    expect(fs.existsSync(path.join(dir, 'settings.json.broken'))).toBe(true);
    warn.mockRestore();
  });

  test('creates the directory when saving if needed', () => {
    const nested = path.join(dir, 'a', 'b');
    const store = new SettingsStore({ dir: nested });
    store.load();
    store.save({ workMinutes: 30 });
    expect(fs.existsSync(path.join(nested, 'settings.json'))).toBe(true);
  });
});
