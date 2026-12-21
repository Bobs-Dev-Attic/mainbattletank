import { describe, it, expect } from 'vitest';
import { clusters, groupLabel, pickStops, HIDDEN, flightOrder, homeArc, easeTable, easeAt, flightTime } from '../src/flyover.js';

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

  it('keeps enemy positions out of the flight', () => {
    for (const l of ['THE DUG-IN LINE', 'TRENCH LINE · MLRS', 'TANK LAAGER · APACHE', 'COMMAND POST']) expect(HIDDEN.test(l)).toBe(true);
    for (const l of ['OBJECTIVE NORTH', 'ENEMY ASSEMBLY', 'THE BRIDGE']) expect(HIDDEN.test(l)).toBe(false);
  });
});

describe('one smooth flight home', () => {
  const home = { x: 0, z: 0 };
  it('starts over the objective and only ever closes on the tank', () => {
    const o = flightOrder(home, [{ x: 0, z: 400, label: 'A', prio: 2 }, { x: 0, z: 1200, label: 'OBJ', prio: 4 }, { x: 300, z: 800, label: 'B', prio: 2 }]);
    expect(o[0].label).toBe('OBJ');
    const d = o.map((p) => Math.hypot(p.x, p.z));
    for (let i = 1; i < d.length; i++) expect(d[i]).toBeLessThan(d[i - 1]);
    expect(flightOrder(home, [])).toEqual([]);
  });
  it('swings round the tank the shorter way, ending behind it, closing in and coming down', () => {
    for (const h of [0, 1.2, -2.5]) for (const from of [h, h + 1, h - 2, h + Math.PI - 0.2]) {
      const arc = homeArc(10, -5, h, from), end = arc[arc.length - 1];
      const b = Math.atan2(end.x - 10, end.z + 5), want = h + Math.PI;
      expect(Math.abs(Math.atan2(Math.sin(b - want), Math.cos(b - want)))).toBeLessThan(1e-9);
      for (let i = 1; i < arc.length; i++) {
        expect(Math.hypot(arc[i].x - 10, arc[i].z + 5)).toBeLessThanOrEqual(Math.hypot(arc[i - 1].x - 10, arc[i - 1].z + 5) + 1e-9);
        expect(arc[i].h).toBeLessThanOrEqual(arc[i - 1].h);
        // no step round the circle wider than about 40 degrees
        const a1 = Math.atan2(arc[i - 1].x - 10, arc[i - 1].z + 5), a2 = Math.atan2(arc[i].x - 10, arc[i].z + 5);
        expect(Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)))).toBeLessThan(0.75);
      }
    }
  });
  it('gathers speed and eases off with no jolt: always onward, slow at both ends', () => {
    const t = easeTable(0.14, 0.32);
    expect(easeAt(t, 0)).toBe(0); expect(easeAt(t, 1)).toBeCloseTo(1, 6);
    let last = -1, top = 0;
    const v = [];
    for (let f = 0; f <= 1.0001; f += 0.005) { const s = easeAt(t, f); expect(s).toBeGreaterThanOrEqual(last); if (last >= 0) v.push(s - last); last = s; }
    for (const x of v) top = Math.max(top, x);
    expect(v[0]).toBeLessThan(top * 0.1); expect(v[v.length - 1]).toBeLessThan(top * 0.1);
    // the speed changes gradually from step to step (no sudden surge or stall)
    for (let i = 1; i < v.length; i++) expect(Math.abs(v[i] - v[i - 1])).toBeLessThan(top * 0.08);
  });
  it('takes longer for a longer flight, within bounds', () => {
    expect(flightTime(3000)).toBeGreaterThan(flightTime(800));
    expect(flightTime(10)).toBe(14); expect(flightTime(1e6)).toBe(30);
  });
});
