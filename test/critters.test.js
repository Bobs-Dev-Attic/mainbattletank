import { describe, it, expect } from 'vitest';
import { LIZARD, SCORPION, lizardCount, scorpionCount, critterAlarm, geckoGap } from '../src/wildsound.js';
import { SOUNDS } from '../src/sounds.js';

const ids = new Set(SOUNDS.map((s) => s.id));

describe('lizards and scorpions', () => {
  it('lizards bask by day in the warm, not at night, in the cold or the rain', () => {
    expect(lizardCount({ terrain: 'desert', temp: 30 })).toBeGreaterThan(0);
    expect(lizardCount({ terrain: 'desert', temp: 30, night: true })).toBe(0);
    expect(lizardCount({ terrain: 'hills', temp: 8 })).toBe(0);
    expect(lizardCount({ terrain: 'coast', temp: 30, rain: 0.8 })).toBe(0);
  });
  it('scorpions are out mostly at night, never in the Balkan hills', () => {
    expect(scorpionCount({ terrain: 'desert', temp: 25, night: true })).toBeGreaterThan(scorpionCount({ terrain: 'desert', temp: 25 }));
    expect(scorpionCount({ terrain: 'hills', temp: 25, night: true })).toBe(0);
    expect(scorpionCount({ terrain: 'desert', temp: 10, night: true })).toBe(0);
  });
  it('a lizard skitters off from a step or an engine; only the desert one hisses when cornered', () => {
    expect(critterAlarm('lizard', 4, false, true, false)).toBe('flee');
    expect(critterAlarm('lizard', 1, false, true, false)).toBe('flee');
    expect(critterAlarm('lizard', 1, false, true, true)).toBe('warn');
    expect(critterAlarm('lizard', 15, true, false)).toBe('flee');
    expect(critterAlarm('lizard', 15, false, false)).toBe(null);
    expect(LIZARD.desert.warn).toBe('lizard_hiss');
    expect(LIZARD.coast.bobs).toBe(true);
  });
  it('a scorpion raises its sting at a foot close by, and scuttles off', () => {
    expect(critterAlarm('scorpion', 1, false, true)).toBe('warn');
    expect(critterAlarm('scorpion', 3, false, true)).toBe('flee');
    expect(critterAlarm('scorpion', 8, true, false)).toBe('flee');
    expect(critterAlarm('scorpion', 20, true, false)).toBe(null);
  });
  it('geckos chirp only on warm nights where they live', () => {
    expect(geckoGap({ terrain: 'coast', night: true, temp: 26 })).toBeGreaterThan(0);
    expect(geckoGap({ terrain: 'coast', night: false, temp: 26 })).toBe(null);
    expect(geckoGap({ terrain: 'coast', night: true, temp: 12 })).toBe(null);
    expect(geckoGap({ terrain: 'hills', night: true, temp: 26 })).toBe(null);
  });
  it('each country has its own, and every sound is in the list', () => {
    expect(Object.keys(SCORPION)).not.toContain('hills');
    for (const id of ['lizard_scurry', 'lizard_hiss', 'gecko_chirp', 'scorpion_hiss', 'scorpion_scuttle']) expect(ids.has(id), id).toBe(true);
  });
});
