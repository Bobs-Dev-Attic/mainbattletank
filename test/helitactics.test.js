import { describe, it, expect } from 'vitest';
import { chooseTactic, flankScore, battlePosition, diveStart, wheelSlot, pairUp } from '../src/helitactics.js';

// a ridge 20 m high across the line between z = 900 and 1000; flat elsewhere
const gh = (x, z) => (z > 900 && z < 1000 ? 20 : 0);
const los = (x, y, z, tx, ty, tz) => {
  for (let k = 1; k < 60; k++) { const f = k / 60, px = x + (tx - x) * f, pz = z + (tz - z) * f, py = y + (ty - y) * f; if (py < gh(px, pz)) return false; }
  return true;
};
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('helicopter tactics', () => {
  it('a lone helicopter never flies the wheel; a pair can fly all three', () => {
    const lone = new Set(), pair = new Set();
    for (let i = 0; i < 200; i++) { lone.add(chooseTactic(i / 200)); pair.add(chooseTactic(i / 200, { pair: true })); }
    expect(lone.has('wheel')).toBe(false);
    expect([...pair].sort()).toEqual(['dive', 'popup', 'wheel']);
  });
  it('prefers the flank and rear to the front', () => {
    const h = 0; // facing +z
    expect(flankScore(h, 0)).toBeLessThan(0.05);
    expect(flankScore(h, Math.PI / 2)).toBeGreaterThan(0.8);
    expect(flankScore(h, Math.PI * 0.75)).toBeGreaterThan(flankScore(h, Math.PI / 4));
  });
  it('picks a battle position masked behind the ridge, popping up just enough to see', () => {
    seed = 7;
    const bp = battlePosition(0, 0, { from: { x: 0, z: 2500 }, heading: Math.PI, min: 1200, max: 2000, los, gh, rnd, tries: 60 });
    expect(bp).toBeTruthy();
    expect(bp.masked).toBe(true);
    expect(bp.z).toBeGreaterThan(1000); // behind the ridge
    expect(Math.hypot(bp.x, bp.z)).toBeGreaterThanOrEqual(1200);
    expect(Math.hypot(bp.x, bp.z)).toBeLessThanOrEqual(2000);
    expect(bp.pop).toBeGreaterThan(8);
    expect(bp.pop).toBeLessThanOrEqual(60);
    expect(los(bp.x, gh(bp.x, bp.z) + bp.pop, bp.z, 0, 1.8, 0)).toBe(true);
  });
  it('keeps clear of a friend’s battle position', () => {
    seed = 3;
    const a = battlePosition(0, 0, { from: { x: 0, z: 2500 }, los, gh, rnd, tries: 60 });
    seed = 3;
    const b = battlePosition(0, 0, { from: { x: 0, z: 2500 }, los, gh, rnd, tries: 60, avoid: [a] });
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(150);
  });
  it('dives from off the target’s front, and never twice down the same line', () => {
    const a = diveStart(0, 0, 0, null, 0.2);
    expect(Math.hypot(a.x, a.z)).toBeCloseTo(2600, 0);
    expect(flankScore(0, a.bearing)).toBeGreaterThan(0.3);
    const b = diveStart(0, 0, 0, a.bearing, 0.7);
    expect(Math.abs(Math.atan2(Math.sin(b.bearing - a.bearing), Math.cos(b.bearing - a.bearing)))).toBeGreaterThan(0.9);
  });
  it('spaces the wheel evenly round the target', () => {
    const p = [0, 1, 2].map((i) => wheelSlot(0, 0, 1500, i, 3, 10));
    for (const q of p) expect(Math.hypot(q.x, q.z)).toBeCloseTo(1500, 3);
    const d = Math.hypot(p[0].x - p[1].x, p[0].z - p[1].z);
    expect(d).toBeCloseTo(1500 * Math.sqrt(3), 0);
  });
  it('pairs up the nearest as lead and wingman, leaving the odd one out', () => {
    const h = (x) => ({ alive: true, st: { x, z: 0 } });
    const a = h(0), b = h(100), c = h(5000);
    pairUp([a, b, c]);
    expect(a.wing).toBe(b); expect(b.lead).toBe(a);
    expect(c.wing).toBeFalsy(); expect(c.lead).toBeFalsy();
    b.alive = false; c.st.x = 200;
    pairUp([a, b, c]);
    expect(a.wing).toBe(c); expect(c.lead).toBe(a);
  });
});
