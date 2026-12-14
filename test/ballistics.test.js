import { describe, it, expect } from 'vitest';
import { AMMO, superElevation, flyTo, flightTime, armourDamage } from '../src/ballistics.js';

describe('ballistics', () => {
  it('lands the round on the lased range', () => {
    for (const k of ['sabot', 'heat', 'he', 'cal50']) for (const r of [300, 1500, 2500]) {
      const a = superElevation(AMMO[k], r);
      expect(Math.abs(flyTo(AMMO[k], a, r).y)).toBeLessThan(0.15);
    }
  });

  it('needs little superelevation for sabot and more for slower rounds', () => {
    const s = superElevation(AMMO.sabot, 2000), h = superElevation(AMMO.he, 2000), m = superElevation(AMMO.cal50, 1200);
    expect(s).toBeGreaterThan(0.002);
    expect(s).toBeLessThan(0.012);
    expect(h).toBeGreaterThan(s * 1.8);
    expect(m).toBeGreaterThan(s);
  });

  it('takes about 1.3 s for sabot to reach 2 km', () => {
    const t = flightTime(AMMO.sabot, 2000);
    expect(t).toBeGreaterThan(1.1);
    expect(t).toBeLessThan(1.5);
  });

  it('sabot defeats the enemy tank from the front; its gun barely scratches the Abrams front', () => {
    expect(armourDamage(AMMO.sabot, 0.85)).toBe(AMMO.sabot.dmg);
    expect(armourDamage(AMMO.e125, 1.4)).toBeLessThan(AMMO.e125.dmg * 0.15);
    expect(armourDamage(AMMO.e125, 0.35)).toBe(AMMO.e125.dmg);
  });
});
