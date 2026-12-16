import { describe, it, expect } from 'vitest';
import { setTerrain, LAKES, lakeIn, groundHeight, waterLevel, iceAt, ICE, riverX, RIVER_HALF } from '../src/terrain.js';

describe('lakes', () => {
  setTerrain('hills');
  it('are hollowed out below their water level, with dry banks round them', () => {
    for (const L of LAKES) {
      expect(lakeIn(L.x, L.z)).toBe(L);
      expect(waterLevel(L.x, L.z)).toBe(L.level);
      expect(groundHeight(L.x, L.z)).toBeLessThan(L.level - 1);
      expect(groundHeight(L.x + L.rx * 1.2, L.z)).toBeGreaterThan(L.level - 0.5);
      expect(Math.abs(L.x - riverX(L.z))).toBeGreaterThan(RIVER_HALF + 100); // not in the river
    }
  });
  it('freeze over, and the ice breaks tile by tile', () => {
    const L = LAKES[0];
    expect(iceAt(L.x, L.z)).toBe(null);
    ICE.on = true;
    expect(iceAt(L.x, L.z)).toBeCloseTo(L.level + 0.06, 5);
    expect(groundHeight(L.x, L.z, L.level + 1)).toBeCloseTo(L.level + 0.06, 5); // stands on it
    expect(iceAt(L.x + L.rx * 1.3, L.z)).toBe(null); // none on the bank
    ICE.on = false;
  });
});
