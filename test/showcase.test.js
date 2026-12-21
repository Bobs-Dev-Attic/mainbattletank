import { describe, it, expect } from 'vitest';
import { SCENES, nextScene, sceneWeather, sceneLight, fadeAt } from '../src/showcase.js';
import { WEATHER } from '../src/theatres.js';

describe('the menu showcase', () => {
  it('has a run of different scenes, each a sensible length', () => {
    expect(SCENES.length).toBeGreaterThanOrEqual(6);
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    for (const s of SCENES) expect(s.len).toBeGreaterThanOrEqual(10);
  });
  it('never shows the same scene twice running, and reaches them all', () => {
    const seen = new Set();
    let i = nextScene(-1);
    expect(i).toBe(0);
    for (let k = 0; k < 400; k++) { const j = nextScene(i); expect(j).not.toBe(i); expect(j).toBeGreaterThanOrEqual(0); expect(j).toBeLessThan(SCENES.length); seen.add(j); i = j; }
    expect(seen.size).toBe(SCENES.length);
    expect(nextScene(0, () => 0.9999)).toBe(SCENES.length - 1);
  });
  it('picks weather that exists, suited to the country', () => {
    for (const s of SCENES) for (const t of ['desert', 'hills', 'highlands', 'coast']) { const w = sceneWeather(s, t); if (w) expect(WEATHER[w]).toBeTruthy(); }
    const storm = SCENES.find((s) => s.id === 'storm');
    expect(sceneWeather(storm, 'desert')).toBe('duststorm');
    expect(sceneWeather(storm, 'hills')).toBe('rain');
    expect(sceneWeather(SCENES.find((s) => s.id === 'night'), 'coast')).toBe('night');
  });
  it('lights the hours: bright at noon, gold at dawn, dark at night', () => {
    expect(sceneLight(12.5, 'desert').dark).toBe(0);
    expect(sceneLight(6.4, 'desert').gold).toBeGreaterThan(0.2);
    expect(sceneLight(23, 'desert').dark).toBeGreaterThan(0.9);
  });
  it('fades to black at each cut', () => {
    expect(fadeAt(0, 20)).toBe(1);
    expect(fadeAt(20, 20)).toBe(1);
    expect(fadeAt(10, 20)).toBe(0);
  });
});
