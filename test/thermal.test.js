import { describe, it, expect } from 'vitest';
import { HUES, stepThermal, hueOf } from '../src/thermal.js';

describe('thermal hues', () => {
  it('steps off, white, heat map, green, blue, off', () => {
    const c = { thermal: false };
    const seen = [];
    for (let i = 0; i < 5; i++) { stepThermal(c); seen.push(c.thermal ? hueOf(c).id : 'OFF'); }
    expect(seen).toEqual(['WHT', 'HEAT', 'GRN', 'BLU', 'OFF']);
  });
  it('gives every hue its colours', () => {
    expect(HUES.map((h) => h.id)).toEqual(['WHT', 'HEAT', 'GRN', 'BLU']);
    for (const h of HUES) for (const k of h.mode === 'thermal' ? ['hot', 'warm', 'bg', 'fog', 'light', 'ink'] : ['light', 'ink']) expect(h[k]).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it('makes green the first-generation tube (grainy, smooth) and blue a pixelated starlight scope', () => {
    const grn = HUES.find((h) => h.id === 'GRN'), blu = HUES.find((h) => h.id === 'BLU');
    expect(grn.mode).toBe('nv'); expect(blu.mode).toBe('nv');
    expect(blu.res).toBeLessThan(grn.res); // the starlight picture is the chunkier
    expect(blu.hard).toBe(true); expect(grn.hard).toBe(false);
    expect(grn.grain).toBeGreaterThan(blu.grain); // gen 1 scintillates the most
  });
});

describe('heat map', () => {
  it('is a heat picture drawn through a colour ramp, not a light-amplifying sight', () => {
    const h = HUES.find((x) => x.id === 'HEAT');
    expect(h.mode).toBe('thermal');
    expect(h.palette).toBe(true);
    expect(HUES.filter((x) => x.palette).length).toBe(1);
  });
});
