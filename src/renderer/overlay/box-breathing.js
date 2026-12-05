/*
 * Box breathing animation: inhale, hold, exhale, hold, four seconds each.
 *
 * A dot travels around the outline of a rounded square, one side per phase,
 * while a softer inner square grows on the inhale and shrinks on the
 * exhale. The phase label is written from the same timestamp as the shape
 * in every animation frame, so text and motion can never drift apart.
 *
 * Works as a plain browser script (exposes `window.BoxBreathing`) and as a
 * CommonJS module for the tests. It is also copied as-is to the website.
 */
/* global module */
(function boxBreathingModule(root) {
  const PHASES = [
    { key: 'inhale', label: 'Breathe in' },
    { key: 'hold-in', label: 'Hold' },
    { key: 'exhale', label: 'Breathe out' },
    { key: 'hold-out', label: 'Hold' },
  ];

  const DEFAULT_PHASE_MS = 4000;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Geometry, in the 200 x 200 viewBox units of the drawing.
  const VIEW = 200;
  const SIDE = 140;
  const RADIUS = 22;
  const MIN_SCALE = 0.56;

  /** Smooth start and stop, used for the inner square's breathing scale. */
  function easeInOutSine(x) {
    return -(Math.cos(Math.PI * x) - 1) / 2;
  }

  /**
   * Where in the breathing cycle a moment falls.
   * @param {number} elapsedMs time since the exercise started
   * @param {number} phaseMs length of one phase
   */
  function phaseAt(elapsedMs, phaseMs = DEFAULT_PHASE_MS) {
    const cycleMs = phaseMs * PHASES.length;
    const t = ((elapsedMs % cycleMs) + cycleMs) % cycleMs;
    const index = Math.min(PHASES.length - 1, Math.floor(t / phaseMs));
    const phaseElapsed = t - index * phaseMs;
    return {
      index,
      key: PHASES[index].key,
      label: PHASES[index].label,
      progress: phaseElapsed / phaseMs,
      cycleProgress: t / cycleMs,
      secondsLeft: Math.ceil((phaseMs - phaseElapsed) / 1000),
    };
  }

  /** Scale of the inner square for a given phase position (MIN_SCALE..1). */
  function scaleAt(phase) {
    switch (phase.key) {
      case 'inhale':
        return MIN_SCALE + (1 - MIN_SCALE) * easeInOutSine(phase.progress);
      case 'hold-in':
        return 1;
      case 'exhale':
        return 1 - (1 - MIN_SCALE) * easeInOutSine(phase.progress);
      default:
        return MIN_SCALE;
    }
  }

  /**
   * Rounded square path that starts in the middle of the top-left corner
   * and runs clockwise. Each quarter is half a corner, a straight side and
   * half a corner, so all four quarters have exactly the same length and
   * every phase begins and ends at the middle of a corner.
   */
  function squarePath() {
    const o = (VIEW - SIDE) / 2;
    const e = o + SIDE;
    const r = RADIUS;
    const k = r * (1 - Math.SQRT1_2); // offset of an arc's midpoint from the corner
    return [
      `M ${o + k} ${o + k}`,
      `A ${r} ${r} 0 0 1 ${o + r} ${o}`,
      `H ${e - r}`,
      `A ${r} ${r} 0 0 1 ${e} ${o + r}`,
      `V ${e - r}`,
      `A ${r} ${r} 0 0 1 ${e - r} ${e}`,
      `H ${o + r}`,
      `A ${r} ${r} 0 0 1 ${o} ${e - r}`,
      `V ${o + r}`,
      `A ${r} ${r} 0 0 1 ${o + k} ${o + k}`,
      'Z',
    ].join(' ');
  }

  function el(name, attrs) {
    const node = root.document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
  }

  class BoxBreathing {
    /**
     * @param {Element} container element the drawing is appended to
     * @param {object} [options]
     * @param {Element} [options.labelEl] element whose text follows the phase
     * @param {string[]} [options.labels] four phase labels, for translations
     * @param {number} [options.phaseMs] length of one phase
     * @param {() => number} [options.now] clock; Date.now keeps several
     *   screens in step, performance.now is fine for a single page
     */
    constructor(container, options = {}) {
      this.container = container;
      this.labelEl = options.labelEl || null;
      this.labels = options.labels || PHASES.map((p) => p.label);
      this.phaseMs = options.phaseMs || DEFAULT_PHASE_MS;
      this.now = options.now || (() => root.performance.now());
      this.startedAt = 0;
      this.frame = null;
      this.lastIndex = -1;
      this._render = this._render.bind(this);
      this._build();
    }

    _build() {
      const centre = VIEW / 2;
      const o = (VIEW - SIDE) / 2;
      const svg = el('svg', {
        viewBox: `0 0 ${VIEW} ${VIEW}`,
        class: 'box-breathing',
        role: 'img',
        'aria-hidden': 'true',
      });

      this.inner = el('rect', {
        x: o,
        y: o,
        width: SIDE,
        height: SIDE,
        rx: RADIUS,
        class: 'bb-inner',
      });
      const track = el('path', { d: squarePath(), class: 'bb-track' });
      this.trail = el('path', { d: squarePath(), class: 'bb-trail' });
      this.dot = el('circle', { r: 6, cx: centre, cy: o, class: 'bb-dot' });

      svg.append(this.inner, track, this.trail, this.dot);
      this.container.appendChild(svg);
      this.svg = svg;
      this.trackPath = track;
      this.length = track.getTotalLength ? track.getTotalLength() : 4 * SIDE;
      this.trail.setAttribute('stroke-dasharray', `0 ${this.length}`);
    }

    setLabels(labels) {
      this.labels = labels;
      this.lastIndex = -1;
    }

    /** Start (or restart) the loop. `startedAt` uses the same clock as `now`. */
    start(startedAt = this.now()) {
      this.startedAt = startedAt;
      this.lastIndex = -1;
      if (this.frame === null) this.frame = root.requestAnimationFrame(this._render);
    }

    stop() {
      if (this.frame !== null) root.cancelAnimationFrame(this.frame);
      this.frame = null;
    }

    destroy() {
      this.stop();
      if (this.svg && this.svg.parentNode) this.svg.parentNode.removeChild(this.svg);
    }

    _render() {
      this.frame = root.requestAnimationFrame(this._render);
      const phase = phaseAt(this.now() - this.startedAt, this.phaseMs);

      const distance = phase.cycleProgress * this.length;
      const point = this.trackPath.getPointAtLength(distance);
      this.dot.setAttribute('cx', point.x.toFixed(2));
      this.dot.setAttribute('cy', point.y.toFixed(2));
      this.trail.setAttribute(
        'stroke-dasharray',
        `${distance.toFixed(2)} ${(this.length - distance + 1).toFixed(2)}`,
      );

      const c = VIEW / 2;
      const s = scaleAt(phase).toFixed(4);
      this.inner.setAttribute(
        'transform',
        `translate(${c} ${c}) scale(${s}) translate(${-c} ${-c})`,
      );

      if (phase.index !== this.lastIndex) {
        this.lastIndex = phase.index;
        this.svg.setAttribute('data-phase', phase.key);
        if (this.labelEl) {
          this.labelEl.textContent = this.labels[phase.index];
          this.labelEl.setAttribute('data-phase', phase.key);
        }
      }
    }
  }

  const api = { BoxBreathing, PHASES, phaseAt, scaleAt, DEFAULT_PHASE_MS };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    Object.assign(root, { BoxBreathing: api });
  }
})(typeof window !== 'undefined' ? window : globalThis);
