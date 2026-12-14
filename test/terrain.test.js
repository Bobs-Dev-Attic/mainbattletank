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
