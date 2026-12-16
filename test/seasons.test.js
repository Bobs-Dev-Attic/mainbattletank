import { describe, it, expect } from 'vitest';
import { SEASONS, seasonOf, seasonGround } from '../src/seasons.js';
import { climateOf } from '../src/climate.js';

describe('seasons', () => {
  it('shift the temperature of a theatre', () => {
    const base = { temp: 14, hum: 60 };
    expect(climateOf(base, null, SEASONS.winter).temp).toBeLessThan(climateOf(base, null, SEASONS.summer).temp);
    expect(climateOf(base, null, null).temp).toBe(14);
  });
  it('lay snow only where it is freezing', () => {
    expect(seasonGround(SEASONS.winter, -5).snow).toBeGreaterThan(0.5);
    expect(seasonGround(SEASONS.winter, 20).snow).toBe(0);
    expect(seasonGround(SEASONS.spring, 10).wet).toBeGreaterThan(0.3);
  });
  it('are none when briefed', () => {
    expect(seasonOf('briefed')).toBeNull();
    expect(seasonGround(null, 10)).toBeNull();
  });
});
