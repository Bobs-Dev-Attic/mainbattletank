import { describe, it, expect } from 'vitest';
import { mistAt } from '../src/mist.js';
import { WEATHER } from '../src/theatres.js';

describe('mist', () => {
  it('lies thickest in the low ground and thins up the slopes', () => {
    expect(mistAt(0)).toBeGreaterThan(mistAt(20));
    expect(mistAt(20)).toBeGreaterThan(mistAt(60));
    expect(mistAt(500)).toBeGreaterThan(0);
    expect(mistAt(-10)).toBeLessThanOrEqual(1);
  });
  it('has mist, dense fog and freezing fog, each worse than the last for the view', () => {
    for (const k of ['mist', 'fog', 'densefog', 'freezingfog']) expect(WEATHER[k].mist).toBeGreaterThan(0);
    expect(WEATHER.densefog.fog.far).toBeLessThan(WEATHER.fog.fog.far);
    expect(WEATHER.densefog.see).toBeLessThan(WEATHER.mist.see);
  });
});
