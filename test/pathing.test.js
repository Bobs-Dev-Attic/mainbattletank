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

  it('lines up on a bridge\'s middle line before its ramp, and keeps to it across', () => {
    setTerrain('hills');
    const P = new Pather(fakeGame());
    for (const [b, ax, az, bx, bz] of bridges().flatMap((b) => [[b, b.x - 110, b.z0 - 45, b.x + 110, b.z0 + 45], [b, b.x + 100, b.z0 - 70, b.x - 100, b.z0 + 60]])) {
      const r = P.plan(ax, az, bx, bz);
      expect(r && r.found).toBe(true);
      const ramp = (q) => Math.abs(q.s) < P.rampEnd(b, Math.sign(q.s) || 1) + 2 && Math.abs(q.t) < 20;
      // the first point on or by the ramps comes well out on the middle line, square to it
      const pts = [{ x: ax, z: az }, ...r.pts];
      const i = pts.findIndex((p) => p.bridge === b);
      expect(i).toBeGreaterThan(0);
      const lead = bridgeLocal(b, pts[i].x, pts[i].z);
      expect(Math.abs(lead.t)).toBeLessThan(0.5);
      expect(Math.abs(lead.s)).toBeGreaterThan(P.rampEnd(b, Math.sign(lead.s)) + 15);
      // no leg runs over a ramp or the deck except along the middle line
      for (let k = 1; k < pts.length; k++) {
        for (let m = 0; m <= 30; m++) {
          const x = pts[k - 1].x + (pts[k].x - pts[k - 1].x) * m / 30, z = pts[k - 1].z + (pts[k].z - pts[k - 1].z) * m / 30, q = bridgeLocal(b, x, z);
          if (ramp(q)) expect(Math.abs(q.t)).toBeLessThan(1);
        }
      }
    }
  });

  it('with no way round, goes through a house (the fewest), never an anti-tank barrier', () => {
    setTerrain('desert');
    // a box of houses round the goal, and a belt of barriers across one side of it
    const ring = [];
    for (let k = -3; k <= 3; k++) {
      ring.push({ alive: true, x: k * 10, z: 30, hw: 5, hd: 5, rot: 0 }, { alive: true, x: k * 10, z: -30, hw: 5, hd: 5, rot: 0 });
      ring.push({ alive: true, x: 30, z: k * 10, hw: 5, hd: 5, rot: 0 });
    }
    for (let k = -3; k <= 3; k++) ring.push({ alive: true, barrier: true, x: -30, z: k * 10, hw: 5, hd: 5, rot: 0 });
    const P = new Pather(fakeGame(ring));
    expect(P.plan(120, 0, 0, 0).found).toBe(false);
    const r = P.plan(120, 0, 0, 0, true);
    expect(r && r.found && r.forced).toBe(true);
    const pts = [{ x: 120, z: 0 }, ...r.pts], through = new Set();
    for (let k = 1; k < pts.length; k++) {
      for (let m = 0; m <= 40; m++) {
        const x = pts[k - 1].x + (pts[k].x - pts[k - 1].x) * m / 40, z = pts[k - 1].z + (pts[k].z - pts[k - 1].z) * m / 40;
        for (const b of ring) if (inFootprint(b, x, z, 0)) { expect(b.barrier).toBeFalsy(); through.add(b); }
      }
    }
    expect(through.size).toBeLessThanOrEqual(2);
  });
});
