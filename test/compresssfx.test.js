import { describe, it, expect } from 'vitest';
import { profileOf, PROFILES } from '../scripts/compress-sfx.mjs';

describe('build-time compression of the recordings', () => {
  it('picks a profile by kind of sound', () => {
    expect(profileOf('vo_wing_through')).toBe('voice');
    expect(profileOf('turbine_idle')).toBe('loop');
    expect(profileOf('main_gun')).toBe('fx');
    expect(profileOf('civ_somebody_new')).toBe('voice');
  });
  it('keeps stereo only for loops', () => {
    expect(PROFILES.loop).toContain('2');
    expect(PROFILES.voice.slice(0, 2)).toEqual(['-ac', '1']);
    expect(PROFILES.fx.slice(0, 2)).toEqual(['-ac', '1']);
  });
});
