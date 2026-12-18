import { describe, it, expect } from 'vitest';
import { platoon, scatter, vary, SCATTER } from '../src/missions.js';
import { setTerrain } from '../src/terrain.js';

// a town of one house at the origin; blocked() is all the placing code asks of it
const house = { x: 0, z: 0, hw: 10, hd: 10, rot: 0, alive: true };
const inHouse = (x, z, r) => Math.abs(x) < house.hw + r && Math.abs(z) < house.hd + r;
const game = () => {
  const units = [];
  return {
    units, world: { buildings: [] },
    blocked: (x, z, r) => inHouse(x, z, r),
    addUnit(kind, side, x, z, h, name) { const u = { kind, side, name, st: { x, z, heading: h } }; units.push(u); return u; },
  };
};

describe('each run of a mission a little different', () => {
  setTerrain('desert');
  it('starts the platoon in a different place each time, but near where the mission puts it', () => {
    const starts = new Set();
    for (let k = 0; k < 20; k++) {
      const g = game();
      platoon(g, 300, -400, 0, 4);
      expect(g.units).toHaveLength(4);
      const P = g.player.st;
      expect(Math.hypot(P.x - 300, P.z + 400)).toBeLessThanOrEqual(SCATTER.start + 1e-6);
      expect(Math.abs(P.heading)).toBeLessThanOrEqual(SCATTER.turn + 1e-6);
      starts.add(`${P.x.toFixed(1)},${P.z.toFixed(1)}`);
    }
    expect(starts.size).toBeGreaterThan(10);
  });
  it('never moves a tank into a house', () => {
    for (let k = 0; k < 40; k++) {
      const g = game();
      platoon(g, 0, -40, 0, 3); // the lead just short of the house
      for (const u of g.units) expect(inHouse(u.st.x, u.st.z, 4)).toBe(false);
    }
  });
  it('scatters a spot within its radius and out of the house', () => {
    const g = game();
    for (let k = 0; k < 40; k++) {
      const [x, z] = scatter(g, 20, 20, 30, 4, (gg, ax, az, r) => !inHouse(ax, az, r));
      expect(Math.hypot(x - 20, z - 20)).toBeLessThanOrEqual(30);
      expect(inHouse(x, z, 4)).toBe(false);
    }
  });
  it('varies the crowd, but never to nobody', () => {
    const seen = new Set();
    for (let k = 0; k < 60; k++) { const n = vary(10); seen.add(n); expect(n).toBeGreaterThanOrEqual(7); expect(n).toBeLessThanOrEqual(13); }
    expect(seen.size).toBeGreaterThan(3);
    expect(vary(1)).toBeGreaterThanOrEqual(1);
    expect(vary(0)).toBe(0);
  });
});
