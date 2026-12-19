import { describe, it, expect } from 'vitest';
import { SOUND_IDS, TARGET_WORDS, targetId, bearingId } from '../src/sounds.js';

describe('contact calls', () => {
  it('has a sound for every target word and every 5° bearing', () => {
    for (const type of Object.keys(TARGET_WORDS)) expect(SOUND_IDS.has(targetId(type))).toBe(true);
    for (let b = 0; b < 360; b += 1) expect(SOUND_IDS.has(bearingId(b))).toBe(true);
  });
  it('rounds bearings to the nearest 5°, wrapping at north', () => {
    expect(bearingId(44)).toBe('vo_bearing_045');
    expect(bearingId(358)).toBe('vo_bearing_000');
  });
});
