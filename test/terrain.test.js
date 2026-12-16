import { describe, it, expect } from 'vitest';
import { groundHeight, vertexHeight, GRID, FLATS, lineOfSight } from '../src/terrain.js';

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
    expect(FLATS.length).toBe(3);
  });
});
