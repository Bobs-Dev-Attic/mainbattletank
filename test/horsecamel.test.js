import { describe, it, expect } from 'vitest';
import { horseCall, stockCall, alertCall, gallop, bellFor, HORSE } from '../src/animalsound.js';
import { SOUNDS } from '../src/sounds.js';

const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

describe('horses', () => {
  it('only a whinny carries from far off', () => {
    expect(horseCall({ near: 60 }, seq(0.1))).toBe('horse_neigh');
    expect(horseCall({ near: 60 }, seq(0.9))).toBe(null);
  });
  it('a standing horse close to nickers, blows or shakes its harness', () => {
    const got = new Set([0.1, 0.4, 0.7, 0.9].map((r) => horseCall({ near: 10, moving: false }, seq(r))));
    expect([...got].sort()).toEqual(['horse_blow', 'horse_harness', 'horse_neigh', 'horse_nicker']);
  });
  it('a moving horse doesn\'t nicker', () => {
    for (const r of [0.1, 0.4, 0.7, 0.9]) expect(horseCall({ near: 10, moving: true }, seq(r))).not.toBe('horse_nicker');
  });
  it('the timings are sane', () => {
    expect(HORSE.callGap[0]).toBeLessThan(HORSE.callGap[1]);
    expect(HORSE.tankNear).toBeLessThan(HORSE.spook);
  });
});

describe('camels', () => {
  it('chew only when you are close', () => {
    expect(stockCall('camel', 'camel_groan', 5, seq(0.1))).toBe('camel_chew');
    expect(stockCall('camel', 'camel_groan', 40, seq(0.1))).toBe('camel_grumble');
    expect(stockCall('camel', 'camel_groan', 40, seq(0.9))).toBe('camel_groan');
  });
  it('a kid or a lamb cries now and then, and a far flock baas together', () => {
    expect(stockCall('goat', 'goat_bleat', 5, seq(0.1))).toBe('goat_kid');
    expect(stockCall('goat', 'goat_bleat', 5, seq(0.9))).toBe('goat_bleat');
    expect(stockCall('sheep', 'sheep_bleat', 50, seq(0.3))).toBe('sheep_flock');
    expect(stockCall('sheep', 'sheep_bleat', 10, seq(0.1))).toBe('sheep_lamb');
    expect(stockCall('sheep', 'sheep_bleat', 10, seq(0.3))).toBe('sheep_bleat');
  });
  it('cattle low and chew and a calf bawls; a donkey grunts close to and brays', () => {
    expect(stockCall('cow', 'cow_moo', 5, seq(0.1))).toBe('cow_chew');
    expect(stockCall('cow', 'cow_moo', 40, seq(0.1))).toBe('cow_calf');
    expect(stockCall('cow', 'cow_moo', 40, seq(0.4))).toBe('cow_low');
    expect(stockCall('cow', 'cow_moo', 40, seq(0.9))).toBe('cow_moo');
    expect(stockCall('donkey', 'donkey_bray', 5, seq(0.1))).toBe('donkey_grunt');
    expect(stockCall('donkey', 'donkey_bray', 40, seq(0.1))).toBe('donkey_bray');
  });
  it('hens cluck and sing over an egg; only a rooster crows', () => {
    expect(stockCall('chicken', 'chicken_cluck', 10, seq(0.1), true)).toBe('rooster_crow');
    expect(stockCall('chicken', 'chicken_cluck', 10, seq(0.1))).toBe('chicken_bawk');
    expect(stockCall('chicken', 'chicken_cluck', 10, seq(0.5))).toBe('chicken_cluck');
  });
  it('a cat miaows, a kitten mews close to, and toms yowl at night', () => {
    expect(stockCall('cat', 'cat_meow', 40, seq(0.3))).toBe('cat_meow');
    expect(stockCall('cat', 'cat_meow', 5, seq(0.3))).toBe('cat_mew');
    expect(stockCall('cat', 'cat_meow', 40, seq(0.3), false, true)).toBe('cat_yowl');
  });
  it('the others keep their one call', () => { expect(stockCall('deer', 'deer_alarm', 5, seq(0.1))).toBe('deer_alarm'); });
  it('snort when they look up; run on soft feet; some wear a low bell', () => {
    expect(alertCall('camel')).toBe('camel_snort');
    expect(alertCall('goat')).toBe('goat_snort');
    expect(alertCall('sheep')).toBe('sheep_stamp');
    expect(alertCall('cow')).toBe('cow_snort');
    expect(alertCall('donkey')).toBe('donkey_snort');
    expect(alertCall('chicken')).toBe('chicken_alert');
    expect(alertCall('deer')).toBe(null);
    expect(gallop('camel').id).toBe('camel_run');
    expect(gallop('cow').id).toBe('herd_hooves');
    expect(bellFor('camel', 0.1).rate).toBeLessThan(bellFor('cow', 0.1).rate);
  });
  it('every id used is a sound', () => {
    const ids = new Set(SOUNDS.map((s) => s.id));
    for (const id of ['horse_neigh', 'horse_nicker', 'horse_blow', 'horse_harness', 'horse_scream', 'horse_dying', 'camel_grumble', 'camel_chew', 'camel_snort', 'camel_bellow', 'camel_run']) expect(ids.has(id)).toBe(true);
  });
});
