import { describe, it, expect } from 'vitest';
import { fateOf, survivors, CREW } from '../src/bailout.js';

describe('crews bailing out', () => {
  it('gives our crews and theirs the right fates', () => {
    const ours = new Set(), theirs = new Set();
    for (let i = 0; i < 2000; i++) { ours.add(fateOf('blue')); theirs.add(fateOf('red', 0.5)); }
    expect([...ours].sort()).toEqual(['dies', 'fight', 'wounded']);
    expect([...theirs].sort()).toEqual(['dies', 'fight', 'surrender', 'wounded']);
  });
  it('a beaten enemy gives up more often', () => {
    const n = (m) => { let k = 0; for (let i = 0; i < 4000; i++) if (fateOf('red', m) === 'surrender') k++; return k; };
    expect(n(0.05)).toBeGreaterThan(n(0.95) * 1.5);
  });
  it('someone always gets out of the player tank, never more than the crew', () => {
    for (let i = 0; i < 500; i++) {
      const k = survivors(CREW.abrams, 'blue', true);
      expect(k).toBeGreaterThanOrEqual(1);
      expect(k).toBeLessThanOrEqual(CREW.abrams);
      expect(survivors(CREW.enemyTank, 'red')).toBeLessThanOrEqual(CREW.enemyTank);
    }
  });
});
