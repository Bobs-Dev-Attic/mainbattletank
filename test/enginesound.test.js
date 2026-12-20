import { describe, it, expect } from 'vitest';
import { ENGINE, engineLayers, engineEvents, gearFor, otherEngines, OTHER_ENGINES, OTHER_MAX, aircraft, heliLoad } from '../src/enginesound.js';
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

describe('the other tanks\' engines', () => {
  const tank = (id, kind, x, z, o = {}) => ({ id, kind, alive: true, st: { x, z, rpm: 0.2, speed: 0 }, ...o });
  it('the nearest running tanks and IFVs (and the technical), not the player, a wreck or a stalled one', () => {
    const P = tank(1, 'abrams', 0, 0);
    const units = [P, tank(2, 'abrams', 50, 0), tank(3, 'enemyTank', 300, 0), tank(4, 'ifv', 120, 0), tank(5, 'truck', 10, 0),
      tank(6, 'enemyTank', 20, 0, { alive: false }), tank(7, 'enemyTank', 30, 0, { st: { x: 30, z: 0, stall: 5 } }), tank(8, 'enemyTank', 900, 0)];
    const got = otherEngines(units, P, { x: 0, z: 0 });
    expect(got.map((o) => o.u.id)).toEqual([5, 2, 4, 3]);
    expect(got[1].eng.idle).toBe('ally_turbine_idle');
    expect(got[2].eng.idle).toBe('enemy_diesel_idle');
    expect(got[2].eng.rate).toBeGreaterThan(1);
  });
  it('at most a few at once', () => {
    const units = Array.from({ length: 10 }, (_, i) => tank(i, 'enemyTank', i * 10, 0));
    expect(otherEngines(units, null, { x: 0, z: 0 })).toHaveLength(OTHER_MAX);
  });
  it('every engine has its sounds', () => {
    for (const e of Object.values(OTHER_ENGINES)) for (const id of [e.idle, e.drive, e.rev, e.stop].filter(Boolean)) expect(SOUND_IDS.has(id)).toBe(true);
  });
});

describe('the trucks\' and technicals\' engines', () => {
  const car = (id, kind, x, o = {}) => ({ id, kind, alive: true, st: { x, z: 0, speed: 10 }, ...o });
  it('technicals, pickups, Humvees, lorries and motorbikes have engines, a cart its horse, a bicycle its chain', () => {
    const units = [car(1, 'truck', 20), car(2, 'pickup', 30), car(3, 'humvee', 40), car(4, 'boxtruck', 50), car(5, 'semi', 60), car(6, 'bicycle', 5), car(7, 'horsecart', 6), car(8, 'motorcycle', 7)];
    const got = otherEngines(units, null, { x: 0, z: 0 }, 10).map((o) => o.u.kind);
    expect(got.sort()).toEqual(['bicycle', 'boxtruck', 'horsecart', 'humvee', 'motorcycle', 'pickup', 'semi', 'truck']);
  });
  it('a car is heard less far than a tank, and a tank wins a place over a nearer car', () => {
    expect(otherEngines([car(1, 'pickup', 300)], null, { x: 0, z: 0 })).toHaveLength(0);
    const units = [...Array.from({ length: OTHER_MAX }, (_, i) => car(i, 'pickup', 40 + i)), car(99, 'enemyTank', 60)];
    expect(otherEngines(units, null, { x: 0, z: 0 }).map((o) => o.u.id)).toContain(99);
  });
  it('a disabled car, its people gone, is silent', () => {
    expect(otherEngines([car(1, 'semi', 20, { disabled: true })], null, { x: 0, z: 0 })).toHaveLength(0);
  });
  it('only the lorries hiss their air brakes', () => {
    expect(OTHER_ENGINES.semi.stop).toBe('truck_air_brake');
    expect(OTHER_ENGINES.truck.stop).toBeUndefined();
    for (const e of Object.values(OTHER_ENGINES)) if (e.stop) expect(SOUND_IDS.has(e.stop)).toBe(true);
  });
});

describe('the helicopters\' engines', () => {
  const at = { x: 0, y: 0, z: 0 };
  it('Hinds, the Apache and the Black Hawks are heard a long way off, counting their height', () => {
    const hind = { id: 1, kind: 'hind', alive: true, st: { x: 900, y: 60, z: 0, speed: 40 } };
    expect(otherEngines([hind], null, at)).toHaveLength(1);
    expect(otherEngines([{ ...hind, st: { x: 0, y: 1600, z: 0 } }], null, at)).toHaveLength(0);
    expect(otherEngines([{ id: 2, kind: 'pickup', alive: true, st: { x: 900, y: 0, z: 0 } }], null, at)).toHaveLength(0);
  });
  it('flight power in the air, ground idle on the skids', () => {
    expect(heliLoad(true, 0)).toBeGreaterThanOrEqual(ENGINE.up);
    expect(heliLoad(true, 60)).toBe(1);
    expect(heliLoad(false, 0)).toBeLessThanOrEqual(ENGINE.down);
  });
  it('a Black Hawk spools up to lift off and winds down to land', () => {
    const s = {}, ev = (rpm, t) => engineEvents(s, { running: true, rpm, speed: 0 }, t);
    ev(heliLoad(true, 30), 0);
    expect(ev(heliLoad(false, 0), 1)).toContain('turbine_spool_down');
    expect(ev(heliLoad(true, 0), 2)).toContain('turbine_spool_up');
    expect(OTHER_ENGINES.blackhawk.stop).toBe('blackhawk_spool_down');
  });
  it('gathers the live helicopters, not the shot-down or gone', () => {
    const p = { x: 10, y: 50, z: 10 };
    const g = {
      hinds: [{ id: 'h1', kind: 'hind', alive: true, st: { x: 0, y: 40, z: 0, speed: 30 } }, { id: 'h2', kind: 'hind', alive: false, st: {} }],
      support: { helo: { obj: { position: p } } },
      choppers: new Set([{ obj: {}, alive: true, state: 'ground', p }, { obj: {}, alive: true, state: 'falling', p }, { obj: null, alive: true, state: 'gone', p }]),
    };
    const got = aircraft(g);
    expect(got.map((h) => h.kind)).toEqual(['hind', 'apache', 'blackhawk']);
    expect(got[2].rpm).toBeLessThan(ENGINE.down);
    expect(aircraft(g)[1]).toBe(got[1]); // the same record each frame
  });
});

describe('the jets\' engines', () => {
  it('the A-10 throttled back diving in, full power climbing out; the F-117 steady', () => {
    const J = { obj: { position: { x: 0, y: 140, z: -500 } }, type: 'a10', t: -3 };
    const g = { hinds: [], support: { jet: J }, choppers: new Set() };
    let e = aircraft(g)[0];
    expect(e.kind).toBe('a10'); expect(e.rpm).toBeLessThan(ENGINE.up);
    J.t = 2; e = aircraft(g)[0];
    expect(e.rpm).toBe(1);
    expect(otherEngines([e], null, { x: 0, y: 0, z: 2000 })).toHaveLength(1); // heard a long way off
    J.type = 'f117'; delete J.engine;
    expect(aircraft(g)[0].kind).toBe('f117');
    expect(OTHER_ENGINES.a10.doppler && OTHER_ENGINES.f117.doppler).toBe(true);
  });
});

describe('the recon overhead', () => {
  const base = () => ({ hinds: [], support: {}, choppers: new Set() });
  it('HQ drone, scout helicopter and spotter plane are each heard while circling', async () => {
    const { aircraft, otherEngines } = await import('../src/enginesound.js');
    for (const [kind, as] of [['drone', 'drone'], ['helo', 'scout'], ['plane', 'spotter']]) {
      const g = base();
      g.recon = { on: true, kind, obj: { position: { x: 0, y: 120, z: 0 } } };
      const list = aircraft(g);
      expect(list.map((e) => e.kind)).toEqual([as]);
      const heard = otherEngines(list, null, { x: 30, y: 2, z: 0 });
      expect(heard.length).toBe(1);
    }
  });
  it('the ground scouts make no sound, nor does recon that is off', async () => {
    const { aircraft } = await import('../src/enginesound.js');
    const g = base();
    g.recon = { on: true, kind: 'scouts', obj: null };
    expect(aircraft(g)).toEqual([]);
    g.recon = { on: false, kind: 'drone', obj: { position: { x: 0, y: 0, z: 0 } } };
    expect(aircraft(g)).toEqual([]);
  });
  it('a new mission recon gets a voice of its own', async () => {
    const { aircraft } = await import('../src/enginesound.js');
    const g = base();
    g.recon = { on: true, kind: 'drone', obj: { position: { x: 0, y: 120, z: 0 } } };
    const a = aircraft(g)[0];
    g.recon.kind = 'plane';
    const b = aircraft(g)[0];
    expect(b.kind).toBe('spotter');
    expect(b.id).not.toBe(a.id);
  });
});

describe('a bicycle', () => {
  it('is silent standing, its chain heard pedalling, its freewheel ticking as it coasts', async () => {
    const { pedalMix } = await import('../src/enginesound.js');
    expect(pedalMix(0, 0).gain).toBe(0);
    const pedal = pedalMix(4, 0.2), coast = pedalMix(4, -0.5);
    expect(pedal.gain).toBe(1);
    expect(pedal.rpm).toBe(1);
    expect(coast.rpm).toBe(0);
    expect(pedalMix(6, 0).rate).toBeGreaterThan(pedalMix(2, 0).rate);
    expect(pedalMix(-1.5, 0.5).rpm).toBe(0); // backing up and slowing: coasting
  });
  it('one parked takes no place in the mix', async () => {
    const { otherEngines } = await import('../src/enginesound.js');
    const bike = (id, speed) => ({ id, kind: 'bicycle', alive: true, st: { x: 3, z: 0, speed } });
    expect(otherEngines([bike(1, 0), bike(2, 3)], null, { x: 0, z: 0 }).map((o) => o.u.id)).toEqual([2]);
  });
});
