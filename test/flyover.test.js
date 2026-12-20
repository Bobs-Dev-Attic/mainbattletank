import { describe, it, expect } from 'vitest';
import { clusters, groupLabel, pickStops, legTimes, legParam, HIDDEN } from '../src/flyover.js';

describe('opening fly-over', () => {
  it('groups the enemy and names what each group is', () => {
    const c = clusters([{ x: 0, z: 0, name: 'T-72' }, { x: 50, z: 30, name: 'T-72' }, { x: 80, z: 0, name: 'BMP-2' }, { x: 900, z: 900, name: 'BMP-2' }]);
    expect(c.length).toBe(2);
    expect(groupLabel(c[0].names)).toBe('2 × T-72 · BMP-2');
  });

  it('flies to the most important things first, merged and in a short order', () => {
    const start = { x: 0, z: 0 };
    const stops = pickStops(start, [
      { x: 0, z: 50, label: 'HERE', prio: 4 }, // where we start: not a stop
      { x: 0, z: 1000, label: 'OBJECTIVE', prio: 4 },
      { x: 60, z: 1020, label: 'OBJECTIVE TOO', prio: 3 }, // merged into the one above
      { x: 0, z: 400, label: 'ENEMY', prio: 3 },
      { x: 0, z: 5000, label: 'TOO FAR', prio: 4 },
      { x: 500, z: 500, label: 'APPROACH', prio: 2 },
    ]);
    expect(stops.map((s) => s.label)).toEqual(['ENEMY', 'APPROACH', 'OBJECTIVE']);
    expect(pickStops(start, [{ x: 0, z: 300, prio: 1 }, { x: 0, z: 600, prio: 1 }, { x: 0, z: 900, prio: 1 }], 2).length).toBe(2);
  });

  it('takes between 8 and 20 seconds, longer legs longer', () => {
    const t = legTimes([200, 1600, 300]);
    const sum = t.reduce((a, b) => a + b, 0);
    expect(sum).toBeGreaterThanOrEqual(8 - 1e-9); expect(sum).toBeLessThanOrEqual(20 + 1e-9);
    expect(t[1]).toBeGreaterThan(t[0]);
    expect(legTimes(new Array(12).fill(1500)).reduce((a, b) => a + b, 0)).toBeCloseTo(20, 6);
  });

  it('runs the curve from start to end, slowing at each stop', () => {
    const times = [2, 3, 2];
    expect(legParam(0, times)).toBe(0);
    expect(legParam(7, times)).toBeCloseTo(1, 6);
    expect(legParam(2, times)).toBeCloseTo(1 / 3, 6);
    // slower just before a stop than in the middle of a leg
    const mid = legParam(1.05, times) - legParam(0.95, times), end = legParam(1.98, times) - legParam(1.88, times);
    expect(end).toBeLessThan(mid);
    // and always onward
    let last = -1;
    for (let w = 0; w <= 7; w += 0.05) { const t = legParam(w, times); expect(t).toBeGreaterThanOrEqual(last); last = t; }
  });

  it('keeps enemy positions out of the flight', () => {
    for (const l of ['THE DUG-IN LINE', 'TRENCH LINE · MLRS', 'TANK LAAGER · APACHE', 'COMMAND POST']) expect(HIDDEN.test(l)).toBe(true);
    for (const l of ['OBJECTIVE NORTH', 'ENEMY ASSEMBLY', 'THE BRIDGE']) expect(HIDDEN.test(l)).toBe(false);
  });
});

describe('coming home round the tank', () => {
  it('ends the circle behind the tank, at least half a turn on', async () => {
    const { orbitPlan } = await import('../src/flyover.js');
    for (const a0 of [0, 1, 2.5, -2, 4]) for (const h of [0, 0.7, -1.3, 3]) {
      const o = orbitPlan(a0, h);
      expect(o.sweep).toBeGreaterThanOrEqual(Math.PI / 2);
      expect(o.sweep).toBeLessThan(Math.PI * 2.5 + 1e-9);
      const end = a0 + o.sweep, want = h + Math.PI;
      expect(Math.abs(Math.atan2(Math.sin(end - want), Math.cos(end - want)))).toBeLessThan(1e-9);
    }
  });
  it('closes in and comes down as it goes', async () => {
    const THREE = await import('three');
    const { orbitPlan, orbitPoint } = await import('../src/flyover.js');
    const o = orbitPlan(0.3, 1), v = new THREE.Vector3();
    let lastR = Infinity, lastY = Infinity;
    for (let f = 0; f <= 1.0001; f += 0.1) {
      orbitPoint(o, f, 10, 5, -20, v);
      const r = Math.hypot(v.x - 10, v.z + 20);
      expect(r).toBeLessThanOrEqual(lastR + 1e-9); expect(v.y).toBeLessThanOrEqual(lastY + 1e-9);
      lastR = r; lastY = v.y;
    }
    expect(lastR).toBeCloseTo(16); expect(lastY).toBeCloseTo(11);
  });
});
