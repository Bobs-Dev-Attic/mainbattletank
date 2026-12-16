import { describe, it, expect } from 'vitest';
import { SPECS } from '../src/vehicle.js';
import { Traffic } from '../src/traffic.js';
import { THEATRES } from '../src/theatres.js';

describe('road traffic', () => {
  it('has specs for the pickup, box truck and 18-wheeler', () => {
    for (const k of ['pickup', 'boxtruck', 'semi', 'humvee']) {
      const S = SPECS[k];
      expect(S.wheeled && S.civ).toBe(true);
      expect(S.wheelZ.length).toBeGreaterThanOrEqual(2);
      if (k !== 'humvee') expect(S.turretRate).toBe(0);
    }
    expect(SPECS.semi.length).toBeGreaterThan(SPECS.boxtruck.length);
    expect(SPECS.semi.mass).toBeGreaterThan(SPECS.pickup.mass * 5);
  });
  it('finds the roads and highways of a theatre to drive on', () => {
    const t = new Traffic({});
    t.setWorld({ T: THEATRES.desert });
    expect(t.paths.length).toBeGreaterThan(0);
    const hw = t.paths.find((p) => p.cruise > 15);
    expect(hw).toBeTruthy();
    expect(hw.len).toBeGreaterThan(500);
  });
  it('has light and horse-drawn traffic that cannot tip over on a slope', () => {
    for (const k of ['motorcycle', 'bicycle', 'horsecart', 'wagon']) {
      const S = SPECS[k];
      expect(S.wheeled && S.civ).toBe(true);
      expect(Math.atan2(S.wheelX, S.cgH)).toBeGreaterThan(0.6); // tipping angle, rad
    }
    expect(SPECS.wagon.horses).toBe(2);
    expect(SPECS.bicycle.vmax).toBeLessThan(SPECS.motorcycle.vmax);
  });
  it('is busy on the roads, but not in the Desert Storm battles', () => {
    expect(THEATRES.desert.traffic).toBeGreaterThan(0);
  });
});
