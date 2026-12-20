import { describe, it, expect } from 'vitest';
import { ENGINE, engineLayers, engineEvents, gearFor } from '../src/enginesound.js';
import { SOUND_IDS } from '../src/sounds.js';

const run = (s, frames, t0 = 0) => frames.flatMap((m, i) => engineEvents(s, { running: true, ...m }, t0 + i * 0.1, () => 0.5));

describe('engine sounds', () => {
  it('a sound for every engine event and layer', () => {
    for (const id of ['turbine_spool_up', 'turbine_spool_down', 'transmission_shift', 'turbine_surge', 'turbine_rough', 'turbine_wrecked', 'turbine_strain', 'engine_start_cold']) expect(SOUND_IDS.has(id)).toBe(true);
  });

  it('a healthy turbine runs clean; damage makes it rough, then wrecked; strain makes it labour', () => {
    expect(engineLayers({ running: true, dmg: 0.1 })).toEqual({ rough: 0, wreck: 0, strain: 0 });
    const mid = engineLayers({ running: true, dmg: 0.5 });
    expect(mid.rough).toBeGreaterThan(0.3); expect(mid.wreck).toBe(0);
    const bad = engineLayers({ running: true, dmg: 0.9 });
    expect(bad.wreck).toBe(1); expect(bad.rough).toBeGreaterThan(0);
    expect(engineLayers({ running: true, strain: 0.9 }).strain).toBe(1);
    expect(engineLayers({ running: false, dmg: 1, strain: 1 })).toEqual({ rough: 0, wreck: 0, strain: 0 });
  });

  it('spools up once on a throttle slam and down once on letting off, not while hovering', () => {
    const s = {};
    const ev = run(s, [{ rpm: 0.1 }, { rpm: 0.3 }, { rpm: 0.6 }, { rpm: 0.5 }, { rpm: 0.6 }, { rpm: 0.9 }, { rpm: 0.4 }, { rpm: 0.2 }, { rpm: 0.3 }]);
    expect(ev.filter((e) => e === 'turbine_spool_up')).toHaveLength(1);
    expect(ev.filter((e) => e === 'turbine_spool_down')).toHaveLength(1);
    expect(ev.indexOf('turbine_spool_up')).toBeLessThan(ev.indexOf('turbine_spool_down'));
  });

  it('nothing on the first frame, whatever the state', () => {
    expect(run({}, [{ rpm: 1, speed: 14, dmg: 0.9 }])).toEqual([]);
  });

  it('changes gear through the speeds, without hunting at a change point', () => {
    const s = {};
    const speeds = [0, 2, 4, 6, 8, 10, 13, 13, 11.8, 12.2, 11.9, 9, 5, 2];
    const ev = run(s, speeds.map((speed) => ({ rpm: 0.5, speed })));
    expect(ev.filter((e) => e === 'transmission_shift')).toHaveLength(6); // up 3, down 3
    expect(gearFor(0)).toBe(0); expect(gearFor(-14)).toBe(ENGINE.gears.length);
  });

  it('a badly damaged turbine surges now and then; a sound one never', () => {
    const frames = Array.from({ length: 600 }, () => ({ rpm: 0.4, dmg: 0.8 }));
    const n = run({}, frames).filter((e) => e === 'turbine_surge').length;
    expect(n).toBeGreaterThan(2); expect(n).toBeLessThan(12);
    expect(run({}, Array.from({ length: 600 }, () => ({ rpm: 0.4, dmg: 0.3 }))).filter((e) => e === 'turbine_surge')).toHaveLength(0);
  });

  it('a stopped engine makes no events and starts fresh', () => {
    const s = {};
    run(s, [{ rpm: 0.1 }, { rpm: 0.9 }]);
    expect(engineEvents(s, { running: false, rpm: 0 }, 1)).toEqual([]);
    expect(engineEvents(s, { running: true, rpm: 0.9, speed: 10 }, 2)).toEqual([]);
  });
});
