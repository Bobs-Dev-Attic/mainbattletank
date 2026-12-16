import { describe, it, expect } from 'vitest';
import { WEATHER } from '../src/theatres.js';
import { surfaceKind, SURFACES } from '../src/ground.js';

const base = { flora: 'desert', road: 100, ny: 1, h: 0, town: false, wet: false, water: false };

describe('weather varieties', () => {
  it('defines every kind of rain and snow with a valid precipitation', () => {
    for (const k of ['drizzle', 'downpour', 'sleet', 'freezingrain', 'hail', 'flurries', 'wetsnow']) {
      const w = WEATHER[k];
      expect(w, k).toBeTruthy();
      expect(['rain', 'snow', 'sleet', 'hail']).toContain(w.precip);
      expect(w.amt).toBeGreaterThan(0);
    }
    expect(WEATHER.downpour.amt).toBeGreaterThan(WEATHER.drizzle.amt);
  });

  it('freezing rain glazes ice, wet snow is slush, both slipperier than plain going', () => {
    expect(surfaceKind({ ...base, glaze: true })).toBe('ice');
    expect(surfaceKind({ ...base, glaze: true, road: 2 })).toBe('ice');
    expect(surfaceKind({ ...base, glaze: true, water: true })).not.toBe('ice');
    expect(surfaceKind({ ...base, snow: true, slush: true })).toBe('slush');
    expect(SURFACES.ice.grip).toBeLessThan(SURFACES.slush.grip);
    expect(SURFACES.slush.grip).toBeLessThan(SURFACES.snow.grip);
  });
});
