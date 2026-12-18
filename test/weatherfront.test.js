import { describe, it, expect } from 'vitest';
import { nextWeather, blendWeather } from '../src/weatherfront.js';
import { WEATHER, THEATRES } from '../src/theatres.js';

const T = THEATRES.balkans;

describe('weather that changes during a mission', () => {
  it('turns into weather that suits the theatre', () => {
    const seen = new Set();
    for (let r = 0; r < 1; r += 0.02) seen.add(nextWeather('overcast', 'balkans', r));
    expect([...seen].sort()).toEqual(['drizzle', 'rain', null].sort());
    for (let r = 0; r < 1; r += 0.05) {
      expect(['duststorm', 'overcast']).toContain(nextWeather(null, 'desert', r));
      expect(['sandstorm', null]).toContain(nextWeather('duststorm', 'desert', r));
    }
  });
  it('holds weather the briefing turns on', () => {
    for (const k of ['sandstorm', 'oilfires', 'night', 'dusk']) expect(nextWeather(k, 'desert', 0.5)).toBeUndefined();
  });
  it('lifts mist and fog toward clear', () => {
    expect(['overcast', null]).toContain(nextWeather('mist', 'balkans', 0.3));
    expect(nextWeather('fog', 'balkans', 0.3)).toBe('mist');
  });
  it('brings the cloud before the rain, and the rain heavier as it comes', () => {
    const a = WEATHER.overcast, b = WEATHER.rain;
    const early = blendWeather(a, b, 0.3, T), mid = blendWeather(a, b, 0.75, T), end = blendWeather(a, b, 1, T);
    expect(early.precip).toBeUndefined();
    expect(early.sun).toBeLessThan(a.sun); expect(early.sun).toBeGreaterThan(b.sun);
    expect(mid.precip).toBe('rain'); expect(mid.amt).toBeGreaterThan(0); expect(mid.amt).toBeLessThan(b.amt);
    expect(end).toBe(b);
  });
  it('clears from a clear sky\'s side as well (null is the theatre\'s own sky)', () => {
    const w = blendWeather(WEATHER.rain, null, 0.6, T);
    expect(w.precip).toBeUndefined();
    expect(w.fog.far).toBeGreaterThan(WEATHER.rain.fog.far);
    expect(w.sky[0]).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('makes the lightning only once it is mostly storm', () => {
    expect(blendWeather(WEATHER.rain, WEATHER.thunderstorm, 0.5, T).lightning).toBe(false);
    expect(blendWeather(WEATHER.rain, WEATHER.thunderstorm, 0.7, T).lightning).toBe(true);
    // same kind both sides: just heavier
    expect(blendWeather(WEATHER.rain, WEATHER.thunderstorm, 0.5, T).amt).toBeCloseTo((0.65 + 1) / 2);
  });
});
