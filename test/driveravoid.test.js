import { describe, it, expect } from 'vitest';
import { pickDetour, steerToward, AVOID } from '../src/drivecalls.js';
import { BLOCKED_LINES, SOUNDS } from '../src/sounds.js';

describe("the driver's own eyes", () => {
  it('takes the nearest clear line, on the side asked first', () => {
    expect(pickDetour((a) => Math.abs(a) >= 0.5, 1)).toBe(0.5);
    expect(pickDetour((a) => Math.abs(a) >= 0.5, -1)).toBe(-0.5);
    expect(pickDetour((a) => a < -0.3, 1)).toBe(-0.35); // the other side when his side is blocked
    expect(pickDetour(() => false)).toBe(null);
  });
  it('steers the hull toward the detour, forward and in reverse', () => {
    // vehicle.js: steer right (+) turns the heading down going forward, up in reverse
    expect(steerToward(0.5, 1)).toBe(-1);
    expect(steerToward(-0.5, 1)).toBe(1);
    expect(steerToward(0.5, -1)).toBe(1);
    expect(Math.abs(steerToward(0.1, 1))).toBeLessThan(0.5);
  });
  it('minds what would hurt the tank, not a ford or a bridge', () => {
    for (const k of ['building', 'wall', 'barrier', 'rock', 'pole', 'lamp', 'tree', 'troops', 'animal', 'train', 'deep', 'drop', 'mines', 'people']) expect(AVOID.kinds.has(k)).toBe(true);
    for (const k of ['ford', 'bridge', 'rails']) expect(AVOID.kinds.has(k)).toBe(false);
  });
  it('has a stopping line for everything he steers round', () => {
    for (const k of AVOID.kinds) {
      if (AVOID.soft.has(k)) continue; // (he drives on through those)
      expect(BLOCKED_LINES[k]).toBeTruthy();
      expect(SOUNDS.some((s) => s.id === `vo_drv_stop_${k}`)).toBe(true);
    }
  });
});
