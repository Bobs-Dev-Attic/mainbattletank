import { describe, it, expect } from 'vitest';
import { throughHull, HULL, HULL_VOICE } from '../src/audio.js';

describe('heard from inside the tank', () => {
  it('everything outside is quieter and duller than out of the hatch', () => {
    for (const d of [10, 50, 300]) {
      const inn = throughHull(d, true, false), out = throughHull(d, false, false);
      expect(inn.vol).toBeLessThan(out.vol);
      expect(inn.cut).toBeLessThan(out.cut);
    }
  });
  it('people outside are a murmur, quieter still', () => {
    const v = throughHull(20, true, true);
    expect(v.vol).toBe(HULL_VOICE.vol);
    expect(v.vol).toBeLessThan(throughHull(20, true, false).vol);
    expect(throughHull(20, false, true).vol).toBe(1);
  });
  it('a hit on the tank itself still rings loud inside (only duller)', () => {
    const v = throughHull(HULL.near - 2, true, false);
    expect(v.vol).toBe(1);
    expect(v.cut).toBe(HULL.cut);
  });
});
