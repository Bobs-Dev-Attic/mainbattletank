import { describe, it, expect } from 'vitest';
import { crackReach, crackAmount, duckFor } from '../src/gunfire.js';

describe('being shot at', () => {
  it('bigger rounds are felt further off and frighten more', () => {
    expect(crackReach(7.62)).toBeLessThan(crackReach(12.7));
    expect(crackReach(12.7)).toBeLessThan(crackReach(30));
    expect(crackReach(30)).toBeLessThan(crackReach(120));
    expect(crackAmount(7.62, 1)).toBeLessThan(crackAmount(12.7, 1));
    expect(crackAmount(12.7, 1)).toBeLessThan(crackAmount(120, 1));
  });
  it('falls off with distance from the round\'s path, and is nothing beyond its reach', () => {
    expect(crackAmount(7.62, 0.5)).toBeGreaterThan(crackAmount(7.62, 4));
    expect(crackAmount(7.62, crackReach(7.62))).toBe(0);
    expect(crackAmount(7.62, 5.5)).toBeGreaterThan(0);
  });
  it('a rifle round right past a civilian frightens even the steadiest (nerve up to 1.1) within a few', () => {
    let supp = 0;
    for (let k = 0; k < 3; k++) supp += crackAmount(7.62, 1);
    expect(supp).toBeGreaterThan(1.1);
  });
  it('people duck at a crack close by, civilians harder than soldiers, nobody at the faintest', () => {
    const a = crackAmount(7.62, 1);
    expect(duckFor(a, true)).toBeGreaterThan(duckFor(a, false));
    expect(duckFor(a, false)).toBeGreaterThan(0.3);
    expect(duckFor(0.1, true)).toBe(0);
    expect(duckFor(5, true)).toBe(1);
  });
});
