import { describe, it, expect } from 'vitest';
import { frogChorus, FROGS, SNAKE, snakeCount, snakeAlarm } from '../src/wildsound.js';
import { SOUNDS } from '../src/sounds.js';

const ids = new Set(SOUNDS.map((s) => s.id));

describe('frogs', () => {
  const warm = { night: true, temp: 20 };
  it('croak by the water on warm nights, fading with distance from it', () => {
    expect(frogChorus({ ...warm, dist: 5 })).toBeGreaterThan(0.2);
    expect(frogChorus({ ...warm, dist: 90 })).toBeLessThan(frogChorus({ ...warm, dist: 5 }));
    expect(frogChorus({ ...warm, dist: FROGS.far + 10 })).toBe(0);
    expect(frogChorus({ ...warm, dist: Infinity })).toBe(0);
  });
  it('only a few by day; none in the cold or snow; louder in the rain', () => {
    expect(frogChorus({ ...warm, night: false, dist: 5 })).toBeLessThan(frogChorus({ ...warm, dist: 5 }) / 3);
    expect(frogChorus({ night: true, temp: 6, dist: 5 })).toBe(0);
    expect(frogChorus({ ...warm, snow: true, dist: 5 })).toBe(0);
    expect(frogChorus({ ...warm, night: false, rain: 1, dist: 5 })).toBeGreaterThan(frogChorus({ ...warm, night: false, dist: 5 }));
  });
  it('fall silent when something comes down to the water, or after gunfire', () => {
    expect(frogChorus({ ...warm, dist: 5, hush: 1 })).toBe(0);
    expect(frogChorus({ ...warm, dist: 5, quiet: 0 })).toBe(0);
  });
});

describe('snakes', () => {
  it('one kind to each country, the cobra the one that rears', () => {
    expect(SNAKE.desert.warn).toBe('viper_rasp');
    expect(SNAKE.highlands.rears).toBe(true);
    for (const K of Object.values(SNAKE)) expect(ids.has(K.warn), K.warn).toBe(true);
  });
  it('out only in the warm, by day or on a hot night, not in the rain', () => {
    expect(snakeCount({ terrain: 'desert', temp: 34 })).toBeGreaterThan(0);
    expect(snakeCount({ terrain: 'hills', temp: 10 })).toBe(0);
    expect(snakeCount({ terrain: 'hills', temp: 20, night: true })).toBe(0);
    expect(snakeCount({ terrain: 'desert', temp: 30, night: true })).toBeGreaterThan(0);
    expect(snakeCount({ terrain: 'coast', temp: 30, rain: 0.6 })).toBe(0);
  });
  it('hiss at what comes close, and slither off from what is further away', () => {
    expect(snakeAlarm(2, false, true)).toBe('warn');
    expect(snakeAlarm(4, false, true)).toBe('flee');
    expect(snakeAlarm(20, false, true)).toBe(null);
    expect(snakeAlarm(6, true, false)).toBe('warn');
    expect(snakeAlarm(20, true, false)).toBe('flee');
    expect(snakeAlarm(40, true, false)).toBe(null);
  });
  it('every sound they make is in the list', () => {
    for (const id of ['frogs', 'frog_plop', 'snake_hiss', 'viper_rasp', 'snake_slither']) expect(ids.has(id), id).toBe(true);
  });
});
