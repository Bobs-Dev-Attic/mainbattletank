import { describe, it, expect } from 'vitest';
import { airDensity, climateOf, moraleBase, moraleWord, moraleSlack } from '../src/climate.js';
import { AIR, superElevation, flyTo, AMMO } from '../src/ballistics.js';

describe('climate', () => {
  it('hot air is thinner than cold air', () => {
    expect(airDensity(40, 20)).toBeLessThan(airDensity(15, 50));
    expect(airDensity(-20, 80)).toBeGreaterThan(airDensity(15, 50));
  });
  it('humid, cool air hazes the view and mists near the dew point', () => {
    const dry = climateOf({ temp: 30, hum: 15 }, null), wet = climateOf({ temp: 12, hum: 95 }, null), fog = climateOf({ temp: 6, hum: 99 }, null);
    expect(dry.vis).toBe(1);
    expect(wet.vis).toBeLessThan(0.85);
    expect(fog.vis).toBeLessThan(wet.vis);
  });
  it('the weather shifts the theatre\'s climate', () => {
    expect(climateOf({ temp: 14, hum: 60 }, { dT: -16, hum: 88 }).temp).toBe(-2);
  });
  it('cold sharpens the thermal sight, humidity dulls it', () => {
    expect(climateOf({ temp: -10, hum: 30 }, null).thermal).toBeGreaterThan(climateOf({ temp: 35, hum: 30 }, null).thermal);
    expect(climateOf({ temp: 10, hum: 95 }, null).thermal).toBeLessThan(climateOf({ temp: 10, hum: 30 }, null).thermal);
  });
  it('bitter cold and stifling heat wear the crews down; a fair day does not', () => {
    const fair = moraleBase(climateOf({ temp: 18, hum: 50 }, null), null);
    expect(moraleBase(climateOf({ temp: -25, hum: 50 }, null), null)).toBeLessThan(fair);
    expect(moraleBase(climateOf({ temp: 44, hum: 20 }, null), null)).toBeLessThan(fair);
    expect(moraleWord(0.9)).toBe('HIGH');
    expect(moraleSlack(0.4)).toBeGreaterThan(1);
  });
});

describe('air and the gun', () => {
  it('the computer works to standard air, so thin air sends a long shot high and thick air low', () => {
    const ammo = AMMO.heat, range = 3000, el = superElevation(ammo, range);
    AIR.rho = 1;
    const std = flyTo(ammo, el, range).y;
    AIR.rho = 0.88; const hot = flyTo(ammo, el, range).y;
    AIR.rho = 1.15; const cold = flyTo(ammo, el, range).y;
    AIR.rho = 1;
    expect(Math.abs(std)).toBeLessThan(0.5);
    expect(hot).toBeGreaterThan(std);
    expect(cold).toBeLessThan(std);
  });
  it('dust follows dryness and exhaust follows the cold', () => {
    const desert = climateOf({ temp: 34, hum: 15 }, null), swamp = climateOf({ temp: 31, hum: 78 }, null), frost = climateOf({ temp: -5, hum: 80 }, null);
    expect(desert.dust).toBeGreaterThan(swamp.dust);
    expect(climateOf({ temp: 20, hum: 40 }, { precip: 1, hum: 92 }).dust).toBeLessThan(0.3);
    expect(frost.exhaust).toBeGreaterThan(desert.exhaust * 2);
  });
});
