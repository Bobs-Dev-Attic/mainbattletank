import { describe, it, expect } from 'vitest';
import { HUES, stepThermal, hueOf } from '../src/thermal.js';

describe('thermal hues', () => {
  it('steps off, heat map, white, off', () => {
    const c = { thermal: false };
    const seen = [];
    for (let i = 0; i < 3; i++) { stepThermal(c); seen.push(c.thermal ? hueOf(c).id : 'OFF'); }
    expect(seen).toEqual(['HEAT', 'WHT', 'OFF']);
  });
  it('gives every hue its colours', () => {
    expect(HUES.map((h) => h.id)).toEqual(['HEAT', 'WHT']);
    for (const h of HUES) for (const k of ['hot', 'warm', 'bg', 'fog', 'light', 'ink']) expect(h[k]).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it('has only heat pictures (no light-amplifying night sights)', () => {
    for (const h of HUES) expect(h.mode).toBe('thermal');
  });
});

describe('heat map', () => {
  it('is a heat picture drawn through a colour ramp', () => {
    const h = HUES.find((x) => x.id === 'HEAT');
    expect(h.palette).toBe(true);
    expect(HUES.filter((x) => x.palette).length).toBe(1);
  });
});
