import { describe, it, expect } from 'vitest';
import { OWL, NIGHTWINGS, owlCount, owlGap, owlHushed, batCount } from '../src/wildsound.js';
import { SOUNDS } from '../src/sounds.js';

const night = { terrain: 'hills', night: true, temp: 18 };

describe('owls', () => {
  it('call at night in every country, each with its own call', () => {
    for (const t of ['hills', 'highlands', 'desert', 'coast']) expect(owlCount({ ...night, terrain: t })).toBeGreaterThan(0);
    expect(OWL.hills.call).toBe('owl_hoot');
    expect(OWL.highlands.call).toBe('eagle_owl_hoot');
    expect(OWL.coast.call).toBe('owl_screech');
    const ids = new Set(SOUNDS.map((s) => s.id));
    for (const k of Object.values(OWL)) expect(ids.has(k.call)).toBe(true);
  });
  it('are silent by day, in a gale and in heavy rain, but not in the snow', () => {
    expect(owlCount({ ...night, night: false })).toBe(0);
    expect(owlCount({ ...night, gale: true })).toBe(0);
    expect(owlCount({ ...night, rain: 0.8 })).toBe(0);
    expect(owlCount({ ...night, snow: true, temp: -5 })).toBeGreaterThan(0);
  });
  it('call every 8 to 25 s, and keep quiet a minute after gunfire', () => {
    expect(owlGap(() => 0)).toBe(8);
    expect(owlGap(() => 1)).toBe(25);
    expect(owlHushed(10)).toBe(true);
    expect(owlHushed(NIGHTWINGS.owlHush + 1)).toBe(false);
  });
});

describe('bats', () => {
  it('are out on mild dry nights, more in the heat', () => {
    expect(batCount({ ...night, temp: 14 })).toBe(8);
    expect(batCount({ ...night, temp: 26 })).toBe(14);
  });
  it('stay in by day, in the cold, the rain, the snow and a gale', () => {
    expect(batCount({ ...night, night: false })).toBe(0);
    expect(batCount({ ...night, temp: 5 })).toBe(0);
    expect(batCount({ ...night, rain: 0.3 })).toBe(0);
    expect(batCount({ ...night, snow: true })).toBe(0);
    expect(batCount({ ...night, gale: true })).toBe(0);
  });
  it('have their sounds', () => {
    const ids = new Set(SOUNDS.map((s) => s.id));
    expect(ids.has('bat_flutter') && ids.has('bat_squeak')).toBe(true);
  });
});
