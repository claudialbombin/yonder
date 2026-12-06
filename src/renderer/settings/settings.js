/*
 * Preferences window. Every change is validated, saved right away and
 * confirmed with a quiet "Saved" note; there is no separate save button.
 */
(() => {
  const api = window.yonderSettings;
  const form = document.getElementById('settings-form');
  const savedNote = document.getElementById('saved');
  const resetButton = document.getElementById('reset');
  const pauseButton = document.getElementById('pause-toggle');
  const quitButton = document.getElementById('quit');
  const statusBox = document.getElementById('status');
  const statusLine = document.getElementById('status-line');
  const cooldownRow = document.getElementById('cooldown-row');
  const shortcutHint = document.getElementById('skip-shortcut-hint');

  const NUMBER_KEYS = [
    'workMinutes',
    'microBreakSeconds',
    'longBreakMinutes',
    'longBreakEvery',
    'skipCooldownMinutes',
  ];
  const BOOLEAN_KEYS = ['allowSkip', 'launchAtLogin'];

  let savedTimer = null;

  if (api.platform === 'darwin') {
    shortcutHint.textContent = 'Shortcut during a break: ⌘⌥⇧S';
  } else {
    document.title = 'Yonder Settings';
    shortcutHint.textContent = 'Shortcut during a break: Ctrl+Alt+Shift+S';
  }

  NUMBER_KEYS.forEach((key) => {
    const input = form.elements[key];
    input.min = api.limits[key].min;
    input.max = api.limits[key].max;
  });

  function fill(settings) {
    NUMBER_KEYS.forEach((key) => {
      const input = form.elements[key];
      if (document.activeElement !== input) input.value = settings[key];
    });
    BOOLEAN_KEYS.forEach((key) => {
      form.elements[key].checked = Boolean(settings[key]);
    });
    cooldownRow.classList.toggle('is-disabled', !settings.allowSkip);
    form.elements.skipCooldownMinutes.disabled = !settings.allowSkip;
  }

  function flashSaved(text = 'Saved') {
    savedNote.textContent = text;
    savedNote.classList.add('is-visible');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => savedNote.classList.remove('is-visible'), 1600);
  }

  async function saveField(input) {
    const key = input.name;
    let value;
    if (BOOLEAN_KEYS.includes(key)) {
      value = input.checked;
    } else {
      if (input.value.trim() === '') return;
      value = Number(input.value);
      if (!Number.isFinite(value)) return;
    }
    const settings = await api.save({ [key]: value });
    // Show the clamped value the app actually stored.
    if (NUMBER_KEYS.includes(key)) form.elements[key].value = settings[key];
    fill(settings);
    flashSaved();
  }

  form.addEventListener('change', (event) => {
    if (event.target.name) saveField(event.target);
  });

  form.addEventListener('submit', (event) => event.preventDefault());

  // A number field only reports `change` when it loses focus or on Enter.
  // Closing the window (or switching apps) while still typing would drop
  // the new value, so take focus away first: that fires `change`, and the
  // save request leaves before the page goes away.
  function commitFocusedField() {
    const active = document.activeElement;
    if (active && active.form === form && typeof active.blur === 'function') active.blur();
  }

  window.addEventListener('beforeunload', commitFocusedField);
  window.addEventListener('pagehide', commitFocusedField);
  window.addEventListener('blur', commitFocusedField);

  resetButton.addEventListener('click', async () => {
    fill(await api.reset());
    flashSaved('Defaults restored');
  });

  function renderStatus(status) {
    statusLine.textContent = status.line;
    statusBox.dataset.state = status.paused ? 'paused' : 'working';
    pauseButton.textContent = status.paused ? 'Resume' : 'Pause';
    pauseButton.disabled = status.onBreak;
  }

  pauseButton.addEventListener('click', async () => {
    renderStatus(await api.togglePause());
  });

  // The menu bar icon can end up hidden behind a crowded menu bar or the
  // notch, so quitting is possible from here too.
  quitButton.addEventListener('click', () => api.quit());

  api.onSettingsChanged(fill);
  api.onStatusChanged(renderStatus);

  api.get().then(fill);
  api.getStatus().then(renderStatus);
})();
