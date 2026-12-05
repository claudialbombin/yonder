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
    skipHint: document.getElementById('skip-hint'),
  };

  let endsAt = 0;
  let durationMs = 1;
  let frame = null;
  let hideTimer = null;

  if (api && api.vibrancy) body.classList.add('has-vibrancy');

  function renderTime() {
    const remaining = Math.max(0, endsAt - Date.now());
    els.seconds.textContent = String(Math.ceil(remaining / 1000));
    const done = 1 - remaining / durationMs;
    els.ring.style.strokeDashoffset = String(RING_LENGTH * Math.min(1, Math.max(0, done)));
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

  function show(payload) {
    clearTimeout(hideTimer);
    durationMs = Math.max(1, payload.durationMs);
    endsAt = Date.now() + payload.remainingMs;
    body.dataset.kind = 'micro';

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
    show({
      kind: 'micro',
      durationMs: 30000,
      remainingMs: 30000,
      canSkip: true,
      skipShortcutLabel: 'Ctrl+Alt+Shift+S',
    });
  }
})();
