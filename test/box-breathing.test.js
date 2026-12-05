const { phaseAt, scaleAt, PHASES } = require('../src/renderer/overlay/box-breathing');

const PHASE = 4000;

describe('phaseAt', () => {
  test('walks through inhale, hold, exhale, hold, four seconds each', () => {
    expect(phaseAt(0).key).toBe('inhale');
    expect(phaseAt(3999).key).toBe('inhale');
    expect(phaseAt(4000).key).toBe('hold-in');
    expect(phaseAt(8000).key).toBe('exhale');
    expect(phaseAt(12000).key).toBe('hold-out');
    expect(phaseAt(15999).key).toBe('hold-out');
  });

  test('loops back to inhale after sixteen seconds', () => {
    expect(phaseAt(16000).key).toBe('inhale');
    expect(phaseAt(16000 * 11 + 8500).key).toBe('exhale');
  });

  test('labels match the phase', () => {
    expect(PHASES.map((p) => p.label)).toEqual(['Breathe in', 'Hold', 'Breathe out', 'Hold']);
    expect(phaseAt(9000).label).toBe('Breathe out');
  });

  test('reports progress within the phase and the whole cycle', () => {
    const p = phaseAt(6000);
    expect(p.progress).toBeCloseTo(0.5);
    expect(p.cycleProgress).toBeCloseTo(6 / 16);
    expect(p.secondsLeft).toBe(2);
  });

  test('a three minute break ends part way through a cycle without trouble', () => {
    // 180 s = 11 full cycles + 4 s, so the break ends right as a hold begins.
    expect(phaseAt(180000).key).toBe('hold-in');
  });

  test('supports a custom phase length', () => {
    expect(phaseAt(5000, 5000).key).toBe('hold-in');
  });

  test('tolerates negative time', () => {
    expect(phaseAt(-1000).key).toBe('hold-out');
  });
});

describe('scaleAt', () => {
  test('grows on the inhale and shrinks on the exhale', () => {
    const start = scaleAt(phaseAt(0));
    const fullIn = scaleAt(phaseAt(PHASE));
    const midOut = scaleAt(phaseAt(PHASE * 2.5));
    const empty = scaleAt(phaseAt(PHASE * 3.5));
    expect(fullIn).toBe(1);
    expect(start).toBeLessThan(fullIn);
    expect(midOut).toBeLessThan(fullIn);
    expect(midOut).toBeGreaterThan(empty);
    expect(empty).toBeCloseTo(start);
  });

  test('is continuous at every phase boundary', () => {
    [PHASE, PHASE * 2, PHASE * 3, PHASE * 4].forEach((t) => {
      expect(scaleAt(phaseAt(t - 1))).toBeCloseTo(scaleAt(phaseAt(t)), 2);
    });
  });
});
