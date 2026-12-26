import { describe, it, expect } from 'vitest';
import { aimSlack, gunError, correct, hitChance, ENEMY_AIM } from '../src/marksman.js';

// an enemy tank gunner, halted, at our tank (sat still unless said)
const first = (d, diff, cross = 0, corr = 1) => hitChance(gunError(d, 0, cross, false, 0.8, aimSlack(diff), corr), d);

describe('enemy marksmanship', () => {
  it('Hard is the old aim; Normal and Easy miss more, Veteran less', () => {
    expect(ENEMY_AIM.hard).toBe(1);
    expect(aimSlack('normal')).toBeGreaterThan(1);
    expect(aimSlack('easy')).toBeGreaterThan(aimSlack('normal'));
    expect(aimSlack('veteran')).toBeLessThan(1);
    expect(aimSlack('nonsense')).toBe(aimSlack('normal'));
  });
  it('on Normal, the first round at a kilometre more often misses than hits', () => {
    const p = first(1000, 'normal');
    expect(p).toBeGreaterThan(0.25); expect(p).toBeLessThan(0.5);
    expect(first(1000, 'hard')).toBeGreaterThan(0.9); // (as before)
    expect(first(1500, 'normal')).toBeLessThan(0.2);
    expect(first(1000, 'easy')).toBeLessThan(p);
  });
  it('each round after the first is laid closer: the danger grows the longer you sit', () => {
    let c = 1; const ps = [];
    for (let k = 0; k < 4; k++) { ps.push(first(1000, 'normal', 0, c)); c = correct(c); }
    for (let k = 1; k < ps.length; k++) expect(ps[k]).toBeGreaterThanOrEqual(ps[k - 1]);
    expect(ps[1]).toBeGreaterThan(ps[0] * 1.3);
    expect(ps[0]).toBeLessThan(0.5); expect(ps[3]).toBeGreaterThan(0.85); // a few rounds and he has you
    expect(correct(0.6)).toBe(0.6); // no better than 0.6 of the first's error
  });
  it('a tank crossing his sight is harder to hit than one sat still', () => {
    expect(first(1000, 'normal', 10)).toBeLessThan(first(1000, 'normal', 0) * 0.7);
    expect(first(600, 'hard', 10)).toBeLessThan(first(600, 'hard', 0));
  });
});
