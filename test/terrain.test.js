import { describe, it, expect } from 'vitest';
import { groundHeight, vertexHeight, GRID, FLATS, lineOfSight } from '../src/terrain.js';
import * as T from '../src/terrain.js';

describe('terrain', () => {
  it('interpolates the meshed triangles exactly at the vertices', () => {
    for (const [i, j] of [[10, 10], [64, 64], [100, 37]]) {
      expect(groundHeight(i * GRID.CELL - GRID.HALF, j * GRID.CELL - GRID.HALF)).toBeCloseTo(vertexHeight(i, j), 4);
    }
  });

  it('is continuous across cell edges and diagonals', () => {
    for (let k = 0; k < 400; k++) {
      const x = (k * 37.3) % 2400 - 1200, z = (k * 91.7) % 2400 - 1200;
      expect(Math.abs(groundHeight(x + 0.01, z) - groundHeight(x, z))).toBeLessThan(0.05);
      expect(Math.abs(groundHeight(x, z + 0.01) - groundHeight(x, z))).toBeLessThan(0.05);
    }
  });

  it('levels the town and the base', () => {
    for (const f of FLATS) {
      const h = groundHeight(f.x, f.z);
      expect(Math.abs(groundHeight(f.x + f.r * 0.6, f.z) - h)).toBeLessThan(0.3);
    }
  });

  it('blocks the line of sight through a hill', () => {
    const g = groundHeight(0, 0);
    expect(lineOfSight(-50, g + 3, 0, 50, g + 3, 0)).toBe(true);
    expect(lineOfSight(0, -100, 0, 10, -100, 0)).toBe(false);
  });
});

describe('theatres', () => {
  it('switches the ground and its levelled places, and back', async () => {
    const { setTerrain, terrainId } = await import('../src/terrain.js');
    const desertTown = groundHeight(0, 0);
    setTerrain('coast');
    expect(terrainId()).toBe('coast');
    expect(FLATS[0].r).toBeGreaterThan(400); // the city
    expect(groundHeight(0, -1100)).toBeLessThan(-2); // the sea floor, off the shore
    for (const f of FLATS) expect(Math.abs(groundHeight(f.x + f.r * 0.5, f.z) - groundHeight(f.x, f.z))).toBeLessThan(0.4);
    setTerrain('hills');
    const hills = [];
    for (let k = 0; k < 40; k++) hills.push(groundHeight(-900 + k * 45, 300));
    expect(Math.max(...hills) - Math.min(...hills)).toBeGreaterThan(40); // real hills either side of the valley
    setTerrain('highlands');
    for (const z of [-1000, -400, 0, 420, 900]) expect(Math.abs(groundHeight(0, z))).toBeLessThan(12); // the road runs along the valley floor
    expect(groundHeight(-250, 0)).toBeLessThan(15); // wide open at the village
    expect(groundHeight(-250, 420)).toBeGreaterThan(60); // the pass is pinched: rock close to the road
    expect(groundHeight(450, 200)).toBeGreaterThan(60); // and mountains either side
    setTerrain('desert');
    expect(groundHeight(0, 0)).toBeCloseTo(desertTown, 5);
    expect(FLATS.length).toBe(4); // the town, the base, the range and the refinery
  });
});

import { ICE, iceAt, iceKey, riverX, riverLevel, groundHeight as gh, setTerrain as setT } from '../src/terrain.js';
import { iceThickness, NEED } from '../src/ice.js';

describe('river ice', () => {
  it('forms only in hard cold, and thickens as it gets colder', () => {
    expect(iceThickness(0)).toBe(0);
    expect(iceThickness(-8)).toBeGreaterThan(iceThickness(-3));
    expect(iceThickness(-12)).toBeGreaterThan(NEED.abrams);
    expect(iceThickness(-5)).toBeLessThan(NEED.abrams);
  });
  it('is solid ground over the river until a tile is broken', () => {
    setT('hills');
    const z = 100, x = riverX(z);
    const bed = gh(x, z);
    ICE.on = true; ICE.broken.clear();
    expect(iceAt(x, z)).not.toBeNull();
    expect(gh(x, z)).toBeGreaterThan(bed + 0.5);
    ICE.broken.add(iceKey(x, z));
    expect(iceAt(x, z)).toBeNull();
    expect(gh(x, z)).toBeCloseTo(bed, 5);
    ICE.on = false; ICE.broken.clear();
    expect(riverLevel(z)).toBeGreaterThan(bed);
  });
  it('craters are bowls with a rim, and the great dunes stand tall', async () => {
    const T = await import('../src/terrain.js');
    T.setTerrain('desert');
    const cs = T.craters();
    expect(cs.length).toBeGreaterThan(10);
    for (const c of cs) { expect(c.r).toBeGreaterThan(10); }
    let mx = 0;
    for (let x = -1400; x <= 1400; x += 50) for (let z = -1400; z <= 1400; z += 50) mx = Math.max(mx, T.groundHeight(x, z));
    expect(mx).toBeGreaterThan(30);
  });
  it('wheel ruts and tank tracks follow the roads', async () => {
    const { trackLines } = await import('../src/roadtracks.js');
    const road = [[0, -500], [0, 0], [100, 400]];
    let n = 7; const rnd = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    const lines = trackLines([road], rnd, 3);
    expect(lines.some((l) => l.kind === 'rut')).toBe(true);
    expect(lines.some((l) => l.kind === 'tread')).toBe(true);
    for (const l of lines) for (const [x, z] of l.pts.filter((_, i) => i % 20 === 0)) {
      const d = z < 0 ? Math.abs(x) : Math.min(...[[0, 0, 100, 400]].map(([ax, az, bx, bz]) => Math.abs((bz - az) * (x - ax) - (bx - ax) * (z - az)) / Math.hypot(bx - ax, bz - az)));
      expect(d).toBeLessThan(3);
    }
    expect(trackLines([road], rnd, 3, () => true)).toHaveLength(0);
  });
  it('paths are walked evenly and carried straight on past their ends', async () => {
    const { walk, pathAt } = await import('../src/railway.js');
    const p = walk([[0, 0], [0, 100], [100, 100]], 3);
    expect(p[0].s).toBe(0);
    expect(p[p.length - 1].s).toBeGreaterThan(190);
    const a = pathAt(p, 50);
    expect(a.x).toBeCloseTo(0); expect(a.z).toBeCloseTo(50); expect(a.dz).toBeCloseTo(1);
    const b = pathAt(p, -10);
    expect(b.z).toBeCloseTo(-10);
    const c = pathAt(p, 250);
    expect(c.x).toBeCloseTo(150); expect(c.dx).toBeCloseTo(1);
  });
});

describe('a fallen bridge span', () => {
  it('leaves a gap in the deck that only its own span has', () => {
    T.setTerrain('hills');
    const b = T.bridges()[0];
    const on = (s) => T.bridgeAt(b.x + b.dx * s, b.z0 + b.dz * s);
    expect(on(0)).toBeTruthy();
    T.dropSpan(0, -9.3, 9.3);
    expect(on(0)).toBe(null);
    expect(on(20)).toBeTruthy();
    T.mendBridges();
    expect(on(0)).toBeTruthy();
  });
});
