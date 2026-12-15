import { describe, it, expect } from 'vitest';
import { throwVelocity } from '../src/thrown.js';

describe('a thrown rock', () => {
  it('lands where it was aimed', () => {
    for (const [p, t, sp] of [[{ x: 0, y: 1.8, z: 0 }, { x: 14, y: 2, z: 6 }, 12.5], [{ x: 3, y: 1.2, z: -2 }, { x: -6, y: 1.5, z: 5 }, 9]]) {
      const v = throwVelocity(p, t, sp);
      let x = p.x, y = p.y, z = p.z, vy = v.y;
      const dt = 1 / 1000;
      for (let k = 0; k < Math.round(v.T / dt); k++) { vy -= 9.81 * dt; x += v.x * dt; y += vy * dt; z += v.z * dt; }
      expect(Math.hypot(x - t.x, y - t.y, z - t.z)).toBeLessThan(0.15);
      expect(v.y).toBeGreaterThan(0); // an arc, not a line drive into the ground
    }
  });
});
