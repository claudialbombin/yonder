/*
 * Break overlay renderer. The main process decides when a break starts and
 * ends; this page only draws it. Remaining time is computed locally from the
 * absolute end time it is given, so every display shows the same numbers.
 */
(() => {
  const api = window.yonder;
  const { body } = document;

  const RING_LENGTH = 2 * Math.PI * 28;

  const els = {
    seconds: document.getElementById('micro-seconds'),
    ring: document.querySelector('.ring-progress'),
    breathing: document.getElementById('breathing'),
    phaseLabel: document.getElementById('phase-label'),
    longRemaining: document.getElementById('long-remaining'),
    skipHint: document.getElementById('skip-hint'),
  };

  let endsAt = 0;
  let durationMs = 1;
  let kind = 'micro';
  let frame = null;
  let breathing = null;
  let hideTimer = null;

  if (api && api.vibrancy) body.classList.add('has-vibrancy');

  function formatClock(ms) {
    const total = Math.ceil(ms / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }

  function renderTime() {
    // Before the countdown starts (during the fade-in) hold the full time.
    const remaining = Math.min(durationMs, Math.max(0, endsAt - Date.now()));
    if (kind === 'micro') {
      els.seconds.textContent = String(Math.ceil(remaining / 1000));
      const done = 1 - remaining / durationMs;
      els.ring.style.strokeDashoffset = String(RING_LENGTH * Math.min(1, Math.max(0, done)));
    } else {
      els.longRemaining.textContent = formatClock(remaining);
    }
  }

  function loop() {
    renderTime();
    frame = requestAnimationFrame(loop);
  }

  function setSkipHint(canSkip, shortcutLabel) {
    if (!canSkip || !shortcutLabel) {
      els.skipHint.hidden = true;
      return;
    }
    els.skipHint.replaceChildren(
      document.createTextNode('Press '),
      Object.assign(document.createElement('kbd'), { textContent: shortcutLabel }),
      document.createTextNode(' to skip this break'),
    );
    els.skipHint.hidden = false;
  }

  function stopBreathing() {
    if (breathing) breathing.destroy();
    breathing = null;
  }

  function startBreathing(elapsedMs) {
    stopBreathing();
    const { BoxBreathing } = window.BoxBreathing;
    breathing = new BoxBreathing(els.breathing, {
      labelEl: els.phaseLabel,
      now: () => Date.now(),
    });
    breathing.start(Date.now() - elapsedMs);
  }

  function show(payload) {
    clearTimeout(hideTimer);
    kind = payload.kind === 'long' ? 'long' : 'micro';
    durationMs = Math.max(1, payload.durationMs);
    endsAt = Date.now() + payload.remainingMs;
    body.dataset.kind = kind;

    if (kind === 'long') {
      startBreathing(Math.max(0, payload.durationMs - payload.remainingMs));
    } else {
      stopBreathing();
    }

    setSkipHint(payload.canSkip, payload.skipShortcutLabel);
    renderTime();
    if (frame === null) frame = requestAnimationFrame(loop);
    // Let the first frame paint at opacity 0 so the fade actually runs.
    requestAnimationFrame(() => body.classList.add('visible'));
  }

  function update(payload) {
    if ('canSkip' in payload) setSkipHint(payload.canSkip, payload.skipShortcutLabel);
  }

  function hide() {
    body.classList.remove('visible');
    hideTimer = setTimeout(
      () => {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        stopBreathing();
      },
      (api && api.fadeMs) || 500,
    );
  }

  if (api) {
    api.onShow(show);
    api.onUpdate(update);
    api.onHide(hide);
  } else {
    // Opened directly in a browser: show a sample so the page can be styled.
    const sample = new URLSearchParams(window.location.search).get('kind') || 'micro';
    const ms = sample === 'long' ? 300000 : 60000;
    show({
      kind: sample,
      durationMs: ms,
      remainingMs: ms,
      canSkip: true,
      skipShortcutLabel: 'Ctrl+Alt+Shift+S',
    });
  }
})();
