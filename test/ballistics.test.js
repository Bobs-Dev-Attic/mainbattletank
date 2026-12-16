import { describe, it, expect } from 'vitest';
import { AMMO, superElevation, flyTo, flightTime, armourDamage } from '../src/ballistics.js';
import { SPECS } from '../src/vehicle.js';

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

describe('technicals', () => {
  it('arm each technical with a round that can reach as far as it shoots', async () => {
    const { TECHNICALS } = await import('../src/units.js');
    for (const k of ['hmg', 'zu23', 'spg9']) {
      const a = TECHNICALS[k].arms, ammo = AMMO[a.main];
      expect(ammo).toBeTruthy();
      const r = Math.min(a.range, 1500);
      expect(Math.abs(flyTo(ammo, superElevation(ammo, r), r).y)).toBeLessThan(0.3);
    }
  });
  it('lets only the recoilless rifle hurt a tank, and the twin 23 mm outrange the DShK', async () => {
    const { TECHNICALS } = await import('../src/units.js');
    const pen = (k) => AMMO[TECHNICALS[k].arms.main].pen;
    expect(pen('spg9')).toBeGreaterThan(0.6);
    expect(pen('hmg')).toBeLessThan(0.1);
    expect(pen('zu23')).toBeLessThan(0.2);
    expect(TECHNICALS.zu23.arms.range).toBeGreaterThan(TECHNICALS.hmg.arms.range);
  });
});

describe('air support', () => {
  it("flies the Apache's Hellfire straight and level to its target", () => {
    expect(Math.abs(flyTo(AMMO.hellfire, 0, 900).y)).toBeLessThan(0.01);
    expect(AMMO.hellfire.pen).toBeGreaterThan(1.4); // it kills any tank it hits
  });
  it('gives each aircraft a callsign and a time to come and to rearm', async () => {
    const { AIRCRAFT } = await import('../src/support.js');
    expect(Object.keys(AIRCRAFT)).toEqual(['a10', 'f117', 'apache']);
    for (const a of Object.values(AIRCRAFT)) { expect(a.call).toBeTruthy(); expect(a.inbound[1]).toBeGreaterThan(a.inbound[0]); expect(a.rearm).toBeGreaterThan(60); }
  });
});

describe('the Hind', () => {
  it('has a guided missile that cannot defeat an Abrams\'s front but can its side, and rockets that cannot', () => {
    const front = SPECS.abrams.armor.front, side = SPECS.abrams.armor.side;
    expect(AMMO.at6.pen).toBeLessThan(front);
    expect(AMMO.at6.pen).toBeGreaterThan(side);
    expect(AMMO.s8.pen).toBeLessThan(front);
  });
});
