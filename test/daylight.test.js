import { describe, it, expect } from 'vitest';
import { HOUR, sunAt, sunTimes, skyDir, lightAt, startHour, lightOf, dayWeather, clockText, latOf, decOf } from '../src/daylight.js';

const deg = (r) => (r * 180) / Math.PI;

describe('the time of day', () => {
  it('runs an hour of the day every four minutes', () => expect(HOUR).toBe(240));
  it('puts the sun high at noon, on the horizon at sunrise and sunset, and below it at midnight', () => {
    const lat = latOf('desert'), t = sunTimes(lat, 0);
    expect(t.rise).toBeCloseTo(6, 1); expect(t.set).toBeCloseTo(18, 1);
    expect(deg(sunAt(12, lat, 0).elev)).toBeCloseTo(60, 0);
    expect(deg(sunAt(t.rise, lat, 0).elev)).toBeCloseTo(0, 0);
    expect(deg(sunAt(0, lat, 0).elev)).toBeLessThan(-50);
  });
  it('rises in the east and sets in the west', () => {
    const lat = 44, t = sunTimes(lat, 0);
    // (east is −x in the world, as the compass has it)
    expect(skyDir(sunAt(t.rise + 0.2, lat, 0).elev, sunAt(t.rise + 0.2, lat, 0).az).x).toBeLessThan(-0.9);
    const s = sunAt(t.set - 0.2, lat, 0);
    expect(skyDir(s.elev, s.az).x).toBeGreaterThan(0.9);
    const n = sunAt(12, lat, 0); // (at noon, north of the tropics: due south, −z)
    expect(skyDir(n.elev, n.az).z).toBeLessThan(-0.5);
  });
  it('gives longer days in summer than in winter', () => {
    const lat = latOf('balkans'), su = sunTimes(lat, decOf('summer')), wi = sunTimes(lat, decOf('winter'));
    expect(su.set - su.rise).toBeGreaterThan(14.5); expect(wi.set - wi.rise).toBeLessThan(9.5);
  });
  it('darkens through twilight, and glows gold around sunrise and sunset', () => {
    const noon = lightAt(sunAt(12, 30, 0).elev), night = lightAt(sunAt(0, 30, 0).elev), rise = lightAt(sunAt(6, 30, 0).elev);
    expect(noon.dark).toBe(0); expect(noon.sun).toBeGreaterThan(0.95); expect(noon.gold).toBe(0);
    expect(night.dark).toBe(1); expect(night.sun).toBe(0);
    expect(rise.gold).toBeGreaterThan(0.8); expect(rise.dark).toBeGreaterThan(0); expect(rise.dark).toBeLessThan(0.5);
  });
  it('starts a mission at an hour to suit it', () => {
    const t = sunTimes(30, 0);
    for (let r = 0; r < 1; r += 0.05) {
      const n = startHour('night', t, r); expect(n >= 21 || n < 0.5).toBe(true);
      expect(startHour('dusk', t, r)).toBeLessThan(t.set);
      expect(startHour('dusk', t, r)).toBeGreaterThan(t.set - 1.1);
      const d = startHour('day', t, r); expect(d).toBeGreaterThan(t.rise - 0.5); expect(d).toBeLessThan(t.set - 1.3);
    }
    expect(lightOf('night')).toBe('night'); expect(lightOf('dusk')).toBe('dusk'); expect(lightOf('mist')).toBe('dawn'); expect(lightOf(null)).toBe('day');
  });
  it('varies the weather as briefed, but keeps what the briefing turns on', () => {
    const seen = new Set();
    for (let r = 0; r < 1; r += 0.01) seen.add(dayWeather(null, 'balkans', r));
    expect(seen.has(null)).toBe(true); expect(seen.size).toBeGreaterThan(3);
    for (const k of ['sandstorm', 'night', 'thunderstorm', 'oilfires', 'blizzard']) expect(dayWeather(k, 'desert', 0.5)).toBe(k);
  });
  it('writes the time as the army does', () => {
    expect(clockText(5.79)).toBe('0547'); expect(clockText(23.999)).toBe('2359'); expect(clockText(24.5)).toBe('0030');
  });
});
