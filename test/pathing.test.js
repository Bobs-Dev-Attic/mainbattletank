import { describe, it, expect, afterAll } from 'vitest';
import { Pather } from '../src/pathing.js';
import { setTerrain, riverX, waterLevel, gridHeight, bridges, bridgeLocal, FORDS } from '../src/terrain.js';
import { inFootprint } from '../src/world.js';

const fakeGame = (buildings = []) => ({ time: 0, world: { buildings, propsNear: () => [] }, mines: null });

describe('route planning', () => {
  afterAll(() => setTerrain('desert'));

  it('goes round a wall rather than through it', () => {
    setTerrain('desert');
    // a long wall across the way from (0, 0) to (0, 120), with the start and the goal on open ground
    const wall = { alive: true, x: 0, z: 60, hw: 45, hd: 2, rot: 0 };
    const P = new Pather(fakeGame([wall]));
    expect(P.clearLine(0, 0, 0, 120)).toBe(false);
    const r = P.plan(0, 0, 0, 120);
    expect(r && r.found).toBe(true);
    let px = 0, pz = 0;
    for (const p of r.pts) {
      expect(inFootprint(wall, p.x, p.z, 1)).toBe(false);
      expect(P.clearLine(px, pz, p.x, p.z)).toBe(true);
      px = p.x; pz = p.z;
    }
    const last = r.pts[r.pts.length - 1];
    expect(Math.hypot(last.x, last.z - 120)).toBeLessThan(1);
  });

  it('moves a goal inside a building out to open ground', () => {
    setTerrain('desert');
    const house = { alive: true, x: 0, z: 0, hw: 6, hd: 6, rot: 0 };
    const P = new Pather(fakeGame([house]));
    const f = P.nearestFree(0, 0);
    expect(f).not.toBeNull();
    expect(inFootprint(house, f.x, f.z, 2.4)).toBe(false);
  });

  it('crosses the river only by a ford or a bridge', () => {
    setTerrain('hills');
    const z = 0, x0 = riverX(z) - 120, x1 = riverX(z) + 120;
    const P = new Pather(fakeGame());
    const r = P.plan(x0, z, x1, z);
    expect(r && r.found).toBe(true);
    // every leg's samples stay out of deep water, except on a bridge's deck
    const pts = [{ x: x0, z }, ...r.pts];
    const bs = bridges();
    const onBridge = (x, zz) => bs.some((b) => { const q = bridgeLocal(b, x, zz); return Math.abs(q.t) < b.width && Math.abs(q.s) < b.half + 75; });
    let crossedAt = null;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      for (let k = 0; k <= 20; k++) {
        const x = a.x + (b.x - a.x) * k / 20, zz = a.z + (b.z - a.z) * k / 20, lv = waterLevel(x, zz);
        if (lv !== null && !onBridge(x, zz)) expect(lv - gridHeight(x, zz)).toBeLessThan(1.05);
        if (lv !== null) crossedAt = zz;
      }
    }
    // it crossed somewhere a ford or a bridge is
    expect(crossedAt).not.toBeNull();
    const near = [...FORDS, ...bs.map((b) => b.z0)].some((fz) => Math.abs(fz - crossedAt) < 90);
    expect(near).toBe(true);
  });
});
