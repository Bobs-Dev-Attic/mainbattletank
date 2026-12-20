import { describe, it, expect } from 'vitest';
import { WAVE, waveReach, waveStrength, shockEffect, makeWave, stepWaves } from '../src/shockwave.js';

describe('a blast\'s shock wave', () => {
  it('is felt beyond the blast itself, strongest at its edge, gone at its reach', () => {
    const r = 14;
    expect(waveStrength(r, r)).toBe(0); // inside: the blast has done it already
    expect(waveStrength(r, r * WAVE.inner)).toBeCloseTo(1);
    expect(waveStrength(r, waveReach(r) - 1)).toBeGreaterThan(0);
    expect(waveStrength(r, waveReach(r))).toBe(0);
    expect(waveReach(2)).toBe(WAVE.min);
    expect(waveReach(22)).toBeGreaterThan(100); // a bomb's carries far
  });

  it('knocks the near off their feet, staggers the middling, makes the far flinch', () => {
    expect(shockEffect(0.9, 0.1)).toBe('down');
    expect(shockEffect(0.9, 0.95)).toBe('stagger');
    expect(shockEffect(0.4, 0)).toBe('stagger');
    expect(shockEffect(0.1, 0)).toBe('flinch');
  });

  it('reaches people in turn at the speed of sound, each once', () => {
    const near = { alive: true, x: 30, z: 0 }, far = { alive: true, x: 60, z: 0 }, dead = { alive: false, x: 40, z: 0 };
    let waves = [makeWave({ x: 0, z: 0 }, 14, 0)];
    const hits = [];
    const step = (t) => { waves = stepWaves(waves, [near, far, dead], t, (p, w, k) => hits.push([p, t, k])); };
    step(0.05); // 17 m: nobody yet
    expect(hits).toHaveLength(0);
    step(0.1); // 34 m: the near one
    expect(hits.map((h) => h[0])).toEqual([near]);
    step(0.15); step(0.2); // 69 m: the far one, and the near one not again
    expect(hits.map((h) => h[0])).toEqual([near, far]);
    expect(hits[0][2]).toBeGreaterThan(hits[1][2]); // weaker further off
    step(1);
    expect(waves).toHaveLength(0); // spent
  });
});
