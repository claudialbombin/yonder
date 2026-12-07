const { TimerEngine, STATES } = require('../src/main/timer-engine');

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** A controllable clock plus an engine wired to it. */
function setup(settings = {}, options = {}) {
  const clock = { t: 1_000_000 };
  const engine = new TimerEngine({ settings, now: () => clock.t, ...options });
  engine.start();

  // Move the clock forward in one-second ticks, like the app does.
  const advance = (ms, step = SECOND) => {
    let left = ms;
    while (left > 0) {
      const d = Math.min(step, left);
      clock.t += d;
      left -= d;
      engine.tick();
    }
  };

  // Jump the clock without ticking, like a machine that was asleep.
  const jump = (ms) => {
    clock.t += ms;
  };

  return { engine, clock, advance, jump };
}

/** Run one full work interval and the break that follows it. */
function completeCycle({ engine, advance }) {
  advance(engine.durationFor(STATES.WORKING));
  const breakState = engine.state;
  advance(engine.durationFor(breakState));
  return breakState;
}

describe('defaults', () => {
  test('starts working with a 50 minute interval and an empty cycle counter', () => {
    const { engine } = setup();
    expect(engine.state).toBe(STATES.WORKING);
    expect(engine.cycle).toBe(0);
    expect(engine.durationMs).toBe(50 * MINUTE);
    expect(engine.durationFor(STATES.MICRO_BREAK)).toBe(60 * SECOND);
    expect(engine.durationFor(STATES.LONG_BREAK)).toBe(5 * MINUTE);
    expect(engine.settings.longBreakEvery).toBe(4);
  });

  test('does nothing before start() is called', () => {
    const clock = { t: 0 };
    const engine = new TimerEngine({ now: () => clock.t });
    clock.t += 60 * MINUTE;
    engine.tick();
    expect(engine.state).toBe(STATES.WORKING);
    expect(engine.elapsedMs).toBe(0);
  });
});

describe('work to micro-break', () => {
  test('stays in WORKING until the interval is used up', () => {
    const ctx = setup();
    ctx.advance(50 * MINUTE - SECOND);
    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(ctx.engine.remainingMs).toBe(SECOND);
  });

  test('enters a 60 second micro-break after 50 minutes', () => {
    const ctx = setup();
    const onStart = jest.fn();
    ctx.engine.on('break-start', onStart);

    ctx.advance(50 * MINUTE);

    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    expect(ctx.engine.cycle).toBe(1);
    expect(ctx.engine.durationMs).toBe(60 * SECOND);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onStart.mock.calls[0][0].state).toBe(STATES.MICRO_BREAK);
  });

  test('returns to WORKING when the micro-break ends', () => {
    const ctx = setup();
    const onEnd = jest.fn();
    ctx.engine.on('break-end', onEnd);

    ctx.advance(50 * MINUTE);
    ctx.advance(60 * SECOND);

    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(ctx.engine.elapsedMs).toBe(0);
    expect(ctx.engine.cycle).toBe(1);
    expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ reason: 'completed' }));
  });

  test('startBreakNow ends the work interval early and counts the cycle', () => {
    const ctx = setup();
    ctx.advance(10 * MINUTE);
    expect(ctx.engine.startBreakNow()).toBe(true);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    expect(ctx.engine.cycle).toBe(1);
    expect(ctx.engine.startBreakNow()).toBe(false);
  });
});

describe('long break every 4th cycle', () => {
  test('cycles 1 to 3 are micro-breaks and cycle 4 is a long break', () => {
    const ctx = setup();
    expect(completeCycle(ctx)).toBe(STATES.MICRO_BREAK);
    expect(completeCycle(ctx)).toBe(STATES.MICRO_BREAK);
    expect(completeCycle(ctx)).toBe(STATES.MICRO_BREAK);

    ctx.advance(50 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.LONG_BREAK);
    expect(ctx.engine.cycle).toBe(4);
    expect(ctx.engine.durationMs).toBe(5 * MINUTE);
  });

  test('the long break lasts its full duration', () => {
    const ctx = setup();
    for (let i = 0; i < 3; i++) completeCycle(ctx);
    ctx.advance(50 * MINUTE);
    ctx.advance(5 * MINUTE - SECOND);
    expect(ctx.engine.state).toBe(STATES.LONG_BREAK);
    ctx.advance(SECOND);
    expect(ctx.engine.state).toBe(STATES.WORKING);
  });

  test('the cycle counter resets to 0 after a long break', () => {
    const ctx = setup();
    for (let i = 0; i < 4; i++) completeCycle(ctx);
    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(ctx.engine.cycle).toBe(0);
  });

  test('the pattern repeats after the reset', () => {
    const ctx = setup();
    const seen = [];
    for (let i = 0; i < 8; i++) seen.push(completeCycle(ctx));
    const { MICRO_BREAK: M, LONG_BREAK: L } = STATES;
    expect(seen).toEqual([M, M, M, L, M, M, M, L]);
  });

  test('reports how many work intervals are left before the long break', () => {
    const ctx = setup();
    expect(ctx.engine.cyclesUntilLongBreak()).toBe(4);
    completeCycle(ctx);
    expect(ctx.engine.cyclesUntilLongBreak()).toBe(3);
    completeCycle(ctx);
    completeCycle(ctx);
    expect(ctx.engine.cyclesUntilLongBreak()).toBe(1);
  });
});

describe('pause and resume', () => {
  test('paused time does not count as work', () => {
    const ctx = setup();
    ctx.advance(20 * MINUTE);
    expect(ctx.engine.pause()).toBe(true);
    ctx.advance(2 * 60 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(ctx.engine.elapsedMs).toBe(20 * MINUTE);

    expect(ctx.engine.resume()).toBe(true);
    ctx.advance(30 * MINUTE - SECOND);
    expect(ctx.engine.state).toBe(STATES.WORKING);
    ctx.advance(SECOND);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
  });

  test('a long pause without ticks is not counted after resuming', () => {
    const ctx = setup();
    ctx.advance(5 * MINUTE);
    ctx.engine.pause();
    ctx.jump(45 * SECOND);
    ctx.engine.resume();
    ctx.advance(SECOND);
    expect(ctx.engine.elapsedMs).toBe(5 * MINUTE + SECOND);
  });

  test('pause and resume are idempotent and togglePause flips state', () => {
    const ctx = setup();
    expect(ctx.engine.resume()).toBe(false);
    expect(ctx.engine.pause()).toBe(true);
    expect(ctx.engine.pause()).toBe(false);
    ctx.engine.togglePause();
    expect(ctx.engine.paused).toBe(false);
    ctx.engine.togglePause();
    expect(ctx.engine.paused).toBe(true);
  });

  test('a break cannot be paused', () => {
    const ctx = setup();
    ctx.advance(50 * MINUTE);
    expect(ctx.engine.pause()).toBe(false);
    expect(ctx.engine.paused).toBe(false);
  });

  test('emits change events with the paused flag', () => {
    const ctx = setup();
    const onChange = jest.fn();
    ctx.engine.on('change', onChange);
    ctx.engine.pause();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ paused: true }));
  });
});

describe('sleep and wake', () => {
  test('time asleep does not count as work time', () => {
    const ctx = setup();
    ctx.advance(10 * MINUTE);
    ctx.engine.suspend('sleep');
    ctx.jump(8 * 60 * MINUTE);
    ctx.engine.wake('sleep');
    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(ctx.engine.elapsedMs).toBe(10 * MINUTE);
  });

  test('short sleeps are not counted either', () => {
    const ctx = setup();
    ctx.advance(10 * MINUTE);
    ctx.engine.suspend('sleep');
    ctx.jump(20 * SECOND);
    ctx.engine.wake('sleep');
    ctx.advance(SECOND);
    expect(ctx.engine.elapsedMs).toBe(10 * MINUTE + SECOND);
  });

  test('ticks that arrive while suspended do not count', () => {
    const ctx = setup();
    ctx.engine.suspend('lock-screen');
    ctx.advance(30 * MINUTE);
    ctx.engine.wake('lock-screen');
    expect(ctx.engine.elapsedMs).toBe(0);
  });

  test('time resumes only after every overlapping reason clears', () => {
    const ctx = setup();
    ctx.engine.suspend('sleep');
    ctx.engine.suspend('lock-screen');
    ctx.engine.wake('sleep');
    expect(ctx.engine.suspended).toBe(true);
    ctx.advance(5 * MINUTE);
    expect(ctx.engine.elapsedMs).toBe(0);
    ctx.engine.wake('lock-screen');
    expect(ctx.engine.suspended).toBe(false);
    ctx.advance(5 * MINUTE);
    expect(ctx.engine.elapsedMs).toBe(5 * MINUTE);
  });

  test('waking with an unknown reason is ignored', () => {
    const ctx = setup();
    ctx.engine.suspend('sleep');
    ctx.engine.wake('lock-screen');
    expect(ctx.engine.suspended).toBe(true);
  });

  test('a long gap between ticks is treated as unreported sleep', () => {
    const ctx = setup();
    ctx.advance(10 * MINUTE);
    ctx.jump(3 * 60 * MINUTE);
    ctx.engine.tick();
    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(ctx.engine.elapsedMs).toBe(10 * MINUTE);
  });

  test('time away during a break still counts toward the break', () => {
    const ctx = setup();
    ctx.advance(50 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    ctx.engine.suspend('lock-screen');
    ctx.jump(5 * MINUTE);
    ctx.engine.wake('lock-screen');
    expect(ctx.engine.state).toBe(STATES.WORKING);
  });
});

describe('skipping', () => {
  test('skipping ends the break and starts the cooldown', () => {
    const ctx = setup({ skipCooldownMinutes: 60 });
    const onEnd = jest.fn();
    ctx.engine.on('break-end', onEnd);
    ctx.advance(50 * MINUTE);

    expect(ctx.engine.canSkip()).toBe(true);
    expect(ctx.engine.skipBreak()).toBe(true);
    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ reason: 'skipped' }));

    ctx.advance(50 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    expect(ctx.engine.canSkip()).toBe(false);
    expect(ctx.engine.skipBreak()).toBe(false);
    expect(ctx.engine.skipCooldownRemainingMs()).toBe(10 * MINUTE);
  });

  test('skipping is possible again once the cooldown has passed', () => {
    const ctx = setup({ skipCooldownMinutes: 30 });
    ctx.advance(50 * MINUTE);
    ctx.engine.skipBreak();
    ctx.advance(50 * MINUTE);
    expect(ctx.engine.canSkip()).toBe(true);
  });

  test('skipping can be disabled entirely', () => {
    const ctx = setup({ allowSkip: false });
    ctx.advance(50 * MINUTE);
    expect(ctx.engine.canSkip()).toBe(false);
    expect(ctx.engine.skipBreak()).toBe(false);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
  });

  test('there is nothing to skip while working', () => {
    const ctx = setup();
    expect(ctx.engine.skipBreak()).toBe(false);
  });

  test('skipping a long break still resets the cycle counter', () => {
    const ctx = setup({ skipCooldownMinutes: 0 });
    for (let i = 0; i < 3; i++) completeCycle(ctx);
    ctx.advance(50 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.LONG_BREAK);
    ctx.engine.skipBreak();
    expect(ctx.engine.cycle).toBe(0);
  });
});

describe('configurable durations', () => {
  test('uses custom work, break and frequency values', () => {
    const ctx = setup({
      workMinutes: 25,
      microBreakSeconds: 20,
      longBreakMinutes: 5,
      longBreakEvery: 2,
    });

    ctx.advance(25 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    ctx.advance(20 * SECOND);
    expect(ctx.engine.state).toBe(STATES.WORKING);

    ctx.advance(25 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.LONG_BREAK);
    ctx.advance(5 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(ctx.engine.cycle).toBe(0);
  });

  test('fractional minutes work, which keeps manual testing quick', () => {
    const ctx = setup({ workMinutes: 0.25 });
    ctx.advance(15 * SECOND);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
  });

  test('a long break every cycle is allowed', () => {
    const ctx = setup({ longBreakEvery: 1 });
    ctx.advance(50 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.LONG_BREAK);
  });

  test('updating settings keeps the time already worked', () => {
    const ctx = setup();
    ctx.advance(20 * MINUTE);
    ctx.engine.updateSettings({ workMinutes: 30 });
    expect(ctx.engine.remainingMs).toBe(10 * MINUTE);
  });

  test('shortening the interval below the time worked starts a break', () => {
    const ctx = setup();
    ctx.advance(20 * MINUTE);
    ctx.engine.updateSettings({ workMinutes: 15 });
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
  });

  test('changing the frequency applies to the current cycle count', () => {
    const ctx = setup();
    completeCycle(ctx);
    ctx.engine.updateSettings({ longBreakEvery: 2 });
    ctx.advance(50 * MINUTE);
    expect(ctx.engine.state).toBe(STATES.LONG_BREAK);
  });
});

describe('restarting and resetting', () => {
  test('restartWork clears the elapsed time but keeps the cycle count', () => {
    const ctx = setup();
    completeCycle(ctx);
    ctx.advance(30 * MINUTE);
    expect(ctx.engine.restartWork()).toBe(true);
    expect(ctx.engine.elapsedMs).toBe(0);
    expect(ctx.engine.cycle).toBe(1);
  });

  test('reset goes back to a fresh first work interval', () => {
    const ctx = setup();
    completeCycle(ctx);
    ctx.advance(50 * MINUTE);
    ctx.engine.reset();
    expect(ctx.engine.state).toBe(STATES.WORKING);
    expect(ctx.engine.cycle).toBe(0);
    expect(ctx.engine.elapsedMs).toBe(0);
  });

  test('stop freezes the countdown until started again', () => {
    const ctx = setup();
    ctx.advance(5 * MINUTE);
    ctx.engine.stop();
    ctx.advance(60 * MINUTE);
    expect(ctx.engine.elapsedMs).toBe(5 * MINUTE);
    ctx.engine.start();
    ctx.advance(MINUTE);
    expect(ctx.engine.elapsedMs).toBe(6 * MINUTE);
  });
});

describe('break clock held until the break is on screen', () => {
  const held = (settings = {}) =>
    setup({ workMinutes: 1, microBreakSeconds: 60, ...settings }, { holdBreakClock: true });

  test('break time does not count while the break screen is coming up', () => {
    const ctx = held();
    ctx.advance(MINUTE);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    ctx.advance(3 * SECOND);
    expect(ctx.engine.elapsedMs).toBe(0);
    expect(ctx.engine.remainingMs).toBe(60 * SECOND);
  });

  test('the full break runs from the moment it is reported visible', () => {
    const ctx = held();
    ctx.advance(MINUTE);
    ctx.advance(2 * SECOND);
    expect(ctx.engine.startBreakClock()).toBe(true);
    ctx.advance(59 * SECOND);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    ctx.advance(SECOND);
    expect(ctx.engine.state).toBe(STATES.WORKING);
  });

  test('a stalled tick before the break shows up is not taken out of it', () => {
    const ctx = held();
    ctx.advance(MINUTE);
    ctx.jump(57 * SECOND);
    ctx.engine.tick();
    ctx.engine.startBreakClock();
    ctx.advance(3 * SECOND);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    expect(ctx.engine.remainingMs).toBe(57 * SECOND);
  });

  test('starts on its own after the grace period if never reported', () => {
    const ctx = setup(
      { workMinutes: 1, microBreakSeconds: 30 },
      { holdBreakClock: true, breakClockGraceMs: 10 * SECOND },
    );
    ctx.advance(MINUTE);
    ctx.advance(10 * SECOND);
    expect(ctx.engine.elapsedMs).toBe(0);
    ctx.advance(30 * SECOND);
    expect(ctx.engine.state).toBe(STATES.WORKING);
  });

  test('startBreakClock does nothing while working or once running', () => {
    const ctx = held();
    expect(ctx.engine.startBreakClock()).toBe(false);
    ctx.advance(MINUTE);
    expect(ctx.engine.startBreakClock()).toBe(true);
    expect(ctx.engine.startBreakClock()).toBe(false);
  });

  test('the next break waits for its own report again', () => {
    const ctx = held({ microBreakSeconds: 5 });
    ctx.advance(MINUTE);
    ctx.engine.startBreakClock();
    ctx.advance(5 * SECOND);
    expect(ctx.engine.state).toBe(STATES.WORKING);
    ctx.advance(MINUTE);
    ctx.advance(3 * SECOND);
    expect(ctx.engine.state).toBe(STATES.MICRO_BREAK);
    expect(ctx.engine.elapsedMs).toBe(0);
  });

  test('without the option a break counts from the moment it starts', () => {
    const ctx = setup({ workMinutes: 1, microBreakSeconds: 60 });
    ctx.advance(MINUTE);
    ctx.advance(3 * SECOND);
    expect(ctx.engine.elapsedMs).toBe(3 * SECOND);
  });
});

describe('snapshot', () => {
  test('exposes everything the UI needs', () => {
    const ctx = setup();
    ctx.advance(MINUTE);
    expect(ctx.engine.snapshot()).toEqual(
      expect.objectContaining({
        state: STATES.WORKING,
        cycle: 0,
        elapsedMs: MINUTE,
        durationMs: 50 * MINUTE,
        remainingMs: 49 * MINUTE,
        paused: false,
        suspended: false,
        canSkip: false,
        cyclesUntilLongBreak: 4,
      }),
    );
  });
});
