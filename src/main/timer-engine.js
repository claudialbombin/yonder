const { EventEmitter } = require('events');
const {
  STATES,
  DEFAULT_SETTINGS,
  MAX_TICK_GAP_MS,
  BREAK_CLOCK_GRACE_MS,
} = require('../shared/constants');

const MINUTE = 60 * 1000;
const SECOND = 1000;

/**
 * The work/break state machine.
 *
 * The engine knows nothing about Electron. It is driven from the outside:
 * call `tick()` periodically (once a second is plenty) and report system
 * sleep or screen lock with `suspend()` / `wake()`. Time comes from the
 * injectable `now` function, which keeps the whole thing deterministic in
 * tests.
 *
 * Accounting rules:
 * - WORKING time only accrues while the engine is running, not paused by
 *   the user and not suspended by the system. A suspiciously long gap
 *   between two ticks is treated as sleep and not counted either.
 * - Break time is wall-clock time. Being away from the screen during a
 *   break is exactly what a break is for, so sleep or lock still counts.
 * - With `holdBreakClock`, a break's time only starts once
 *   `startBreakClock()` reports that the break is actually on screen, so
 *   the time it takes to bring it up is not taken out of the break. If that
 *   report never comes, the clock starts on its own after
 *   `breakClockGraceMs`, so a break can never get stuck.
 *
 * Events:
 * - `change` (snapshot): any change of state, pause, suspension or settings
 * - `tick` (snapshot): after every call to `tick()`
 * - `break-start` (snapshot): a micro or long break began
 * - `break-end` ({ reason, snapshot }): a break finished; reason is
 *   `completed` or `skipped`
 */
class TimerEngine extends EventEmitter {
  constructor({
    settings = {},
    now = () => Date.now(),
    maxTickGapMs = MAX_TICK_GAP_MS,
    holdBreakClock = false,
    breakClockGraceMs = BREAK_CLOCK_GRACE_MS,
  } = {}) {
    super();
    this.now = now;
    this.maxTickGapMs = maxTickGapMs;
    this.holdBreakClock = holdBreakClock;
    this.breakClockGraceMs = breakClockGraceMs;
    this.settings = { ...DEFAULT_SETTINGS, ...settings };

    this.state = STATES.WORKING;
    this.cycle = 0;
    this.elapsedMs = 0;

    this.running = false;
    this.paused = false;
    this.suspendReasons = new Set();
    this.lastTickAt = null;
    this.lastSkipAt = null;
    this.breakClockRunning = true;
    this.breakStartedAt = null;
  }

  // ---------------------------------------------------------------------
  // Derived values
  // ---------------------------------------------------------------------

  durationFor(state) {
    const s = this.settings;
    switch (state) {
      case STATES.MICRO_BREAK:
        return s.microBreakSeconds * SECOND;
      case STATES.LONG_BREAK:
        return s.longBreakMinutes * MINUTE;
      case STATES.WORKING:
      default:
        return s.workMinutes * MINUTE;
    }
  }

  get durationMs() {
    return this.durationFor(this.state);
  }

  get remainingMs() {
    return Math.max(0, this.durationMs - this.elapsedMs);
  }

  get suspended() {
    return this.suspendReasons.size > 0;
  }

  isBreak() {
    return this.state === STATES.MICRO_BREAK || this.state === STATES.LONG_BREAK;
  }

  /** Number of work intervals left before the next long break, counting the current one. */
  cyclesUntilLongBreak() {
    const every = Math.max(1, Math.round(this.settings.longBreakEvery));
    return every - (this.cycle % every);
  }

  skipCooldownRemainingMs() {
    if (this.lastSkipAt === null) return 0;
    const cooldown = this.settings.skipCooldownMinutes * MINUTE;
    return Math.max(0, this.lastSkipAt + cooldown - this.now());
  }

  canSkip() {
    return (
      this.isBreak() && Boolean(this.settings.allowSkip) && this.skipCooldownRemainingMs() === 0
    );
  }

  snapshot() {
    return {
      state: this.state,
      cycle: this.cycle,
      elapsedMs: this.elapsedMs,
      durationMs: this.durationMs,
      remainingMs: this.remainingMs,
      running: this.running,
      paused: this.paused,
      suspended: this.suspended,
      canSkip: this.canSkip(),
      skipCooldownRemainingMs: this.skipCooldownRemainingMs(),
      cyclesUntilLongBreak: this.cyclesUntilLongBreak(),
      settings: { ...this.settings },
    };
  }

  // ---------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTickAt = this.now();
    this._emitChange();
  }

  stop() {
    if (!this.running) return;
    this.tick();
    this.running = false;
    this.lastTickAt = null;
    this._emitChange();
  }

  /** Back to the start of a fresh work interval with a cleared cycle counter. */
  reset() {
    const wasBreak = this.isBreak();
    this.state = STATES.WORKING;
    this.cycle = 0;
    this.elapsedMs = 0;
    this.breakClockRunning = true;
    this.breakStartedAt = null;
    this.lastTickAt = this.running ? this.now() : null;
    if (wasBreak) this.emit('break-end', { reason: 'reset', snapshot: this.snapshot() });
    this._emitChange();
  }

  /** Restart the current work interval without touching the cycle counter. */
  restartWork() {
    if (this.isBreak()) return false;
    this.tick();
    this.elapsedMs = 0;
    this._emitChange();
    return true;
  }

  // ---------------------------------------------------------------------
  // Time
  // ---------------------------------------------------------------------

  tick() {
    if (!this.running) return this.snapshot();

    const now = this.now();
    const delta = Math.max(0, now - (this.lastTickAt ?? now));
    this.lastTickAt = now;

    if (this.isBreak()) {
      if (!this.breakClockRunning && now - this.breakStartedAt >= this.breakClockGraceMs) {
        this.breakClockRunning = true;
      } else if (this.breakClockRunning) {
        this.elapsedMs += delta;
      }
    } else if (!this.paused && !this.suspended && delta <= this.maxTickGapMs) {
      this.elapsedMs += delta;
    }

    if (this.elapsedMs >= this.durationMs) {
      if (this.isBreak()) {
        this._endBreak('completed');
      } else {
        this._startBreak();
      }
    }

    const snap = this.snapshot();
    this.emit('tick', snap);
    return snap;
  }

  // ---------------------------------------------------------------------
  // User controls
  // ---------------------------------------------------------------------

  /** Pause the work countdown. Breaks cannot be paused. */
  pause() {
    if (this.paused || this.isBreak()) return false;
    this.tick();
    this.paused = true;
    this._emitChange();
    return true;
  }

  resume() {
    if (!this.paused) return false;
    this.paused = false;
    this.lastTickAt = this.running ? this.now() : null;
    this._emitChange();
    return true;
  }

  togglePause() {
    return this.paused ? this.resume() : this.pause();
  }

  /** End the current work interval right away, as if its time had run out. */
  startBreakNow() {
    if (this.isBreak()) return false;
    this.tick();
    if (this.isBreak()) return true;
    if (this.paused) this.paused = false;
    this._startBreak();
    return true;
  }

  /** The break is now on screen: start counting its time from here. */
  startBreakClock() {
    if (!this.isBreak() || this.breakClockRunning) return false;
    this.breakClockRunning = true;
    this.lastTickAt = this.running ? this.now() : null;
    this._emitChange();
    return true;
  }

  skipBreak() {
    if (!this.canSkip()) return false;
    this.lastSkipAt = this.now();
    this._endBreak('skipped');
    return true;
  }

  // ---------------------------------------------------------------------
  // System sleep / lock
  // ---------------------------------------------------------------------

  /**
   * Report that the machine went to sleep or the screen got locked. Several
   * reasons can overlap (sleep while locked); time resumes only once every
   * reason has been cleared with `wake()`.
   */
  suspend(reason = 'sleep') {
    const wasSuspended = this.suspended;
    if (!wasSuspended) this.tick();
    this.suspendReasons.add(reason);
    if (!wasSuspended) this._emitChange();
  }

  wake(reason = 'sleep') {
    if (!this.suspendReasons.has(reason)) return;
    this.suspendReasons.delete(reason);
    if (this.suspended) return;
    // Settle the time spent away: a break absorbs it, work discards it.
    if (this.isBreak()) {
      this.tick();
    } else if (this.running) {
      this.lastTickAt = this.now();
    }
    this._emitChange();
  }

  // ---------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------

  updateSettings(partial = {}) {
    this.tick();
    this.settings = { ...this.settings, ...partial };
    if (!this.settings.allowSkip) this.lastSkipAt = null;
    this._emitChange();
    // A shorter duration may already be used up.
    if (this.elapsedMs >= this.durationMs) this.tick();
  }

  // ---------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------

  _startBreak() {
    this.cycle += 1;
    const every = Math.max(1, Math.round(this.settings.longBreakEvery));
    this.state = this.cycle % every === 0 ? STATES.LONG_BREAK : STATES.MICRO_BREAK;
    this.elapsedMs = 0;
    this.breakClockRunning = !this.holdBreakClock;
    this.breakStartedAt = this.now();
    const snap = this.snapshot();
    this.emit('break-start', snap);
    this._emitChange();
  }

  _endBreak(reason) {
    if (this.state === STATES.LONG_BREAK) this.cycle = 0;
    this.state = STATES.WORKING;
    this.breakClockRunning = true;
    this.breakStartedAt = null;
    this.elapsedMs = 0;
    this.emit('break-end', { reason, snapshot: this.snapshot() });
    this._emitChange();
  }

  _emitChange() {
    this.emit('change', this.snapshot());
  }
}

module.exports = { TimerEngine, STATES };
