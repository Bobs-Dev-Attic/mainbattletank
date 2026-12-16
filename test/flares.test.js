import { describe, it, expect } from 'vitest';
import { flareBright } from '../src/flares.js';
import { SOUNDS } from '../src/sounds.js';

describe('illumination flares', () => {
  it('burst sharply, burn steadily and gutter out', () => {
    expect(flareBright(-0.1)).toBe(0);
    expect(flareBright(0)).toBe(0);
    expect(flareBright(0.02)).toBeGreaterThan(0.3);
    expect(flareBright(0.5)).toBe(1);
    expect(flareBright(0.95)).toBeLessThan(flareBright(0.5));
    expect(flareBright(1.2)).toBe(0);
  });
  it('has sounds for the launch and the burst', () => {
    const ids = SOUNDS.map((s) => s.id);
    expect(ids).toContain('flare_launch');
    expect(ids).toContain('flare_pop');
  });
});
