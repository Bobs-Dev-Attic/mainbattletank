import { describe, it, expect } from 'vitest';
import { Market } from '../src/market.js';

describe('market', () => {
  it('lays two rows of four stalls, each facing across the aisle', () => {
    const m = new Market({}), cx = 10, cz = -5, th = 0.6;
    const spots = m.layout(cx, cz, th);
    expect(spots.length).toBe(8);
    for (const s of spots) {
      // the stall's front (+z turned by rot) points back toward the aisle's centre line
      const fx = Math.sin(s.rot), fz = Math.cos(s.rot);
      const nx = -Math.sin(th), nz = Math.cos(th);
      const off = (s.x - cx) * nx + (s.z - cz) * nz;
      expect(Math.abs(off)).toBeCloseTo(4, 5);
      expect((fx * nx + fz * nz) * Math.sign(off)).toBeLessThan(-0.99);
    }
  });
});
