import { describe, it, expect } from 'vitest';
import { dentProfile } from '../src/terrain.js';

describe('shell hole profile', () => {
  it('is a bowl in the middle and a low rim round it', () => {
    expect(dentProfile(5, 0)).toBeLessThan(-0.9);
    expect(dentProfile(5, 5 * 1.15)).toBeGreaterThan(0.1);
  });
  it('dies away to level ground', () => {
    expect(Math.abs(dentProfile(5, 5 * 1.9))).toBeLessThan(0.01);
    expect(dentProfile(5, 50)).toBe(0);
  });
  it('is deeper for a bigger hole, to a limit', () => {
    expect(dentProfile(10, 0)).toBeLessThan(dentProfile(5, 0));
    expect(dentProfile(40, 0)).toBe(-3);
  });
});
