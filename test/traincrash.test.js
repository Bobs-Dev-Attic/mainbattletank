import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { Trains, walk } from '../src/railway.js';
import { Traffic, passLine, DISABLED_AT } from '../src/traffic.js';
import { pathAt } from '../src/railway.js';

const noop = () => {};
const fx = new Proxy({}, { get: () => noop });

function fakeGame() {
  const g = {
    camera: { position: { x: 0, z: 0 } }, units: [], soldiers: [], effects: fx, time: 0, score: 0, kills: {}, roeAt: -99,
    out: [], nearby: noop, radioCall: noop, damageUnit: noop, hurtSoldier: noop, crew: {},
    traffic: { getOut: (v, n, o) => g.out.push({ v, n, o }) },
  };
  g.blast = (P, r, dmg, by) => g.trains.blast(P, r, dmg, by);
  return g;
}

function runningTrain() {
  const g = fakeGame();
  const path = walk([[-600, 0], [600, 0]], 3);
  g.trains = new Trains(g, [path], new THREE.Scene());
  const T = g.trains.list[0];
  T.t = 0;
  for (let i = 0; i < 400 && !(T.state === 'run' && T.s > 250 && T.s < T.L - 250); i++) g.trains.update(0.1);
  return { g, T };
}

describe('trains wrecked and derailed', () => {
  it('can be hit by a round', () => {
    const { g, T } = runningTrain();
    expect(T.state).toBe('run');
    const c = T.cars[2].p;
    const hit = g.trains.rayHit({ x: c.x, y: c.y + 2, z: c.z - 30 }, { x: c.x, y: c.y + 2, z: c.z + 30 });
    expect(hit && hit.kind).toBe('train');
    expect(hit.car).toBe(2);
    expect(g.trains.rayHit({ x: c.x, y: c.y + 9, z: c.z - 30 }, { x: c.x, y: c.y + 9, z: c.z + 30 })).toBe(null);
  });

  it('comes off the rails when a car is wrecked, folds up, stops, and stays across the line', () => {
    const { g, T } = runningTrain();
    const before = T.cars.map((c) => ({ ...c.p }));
    g.trains.hitBy({ T, car: 3 }, { pen: 0.3, dmg: 5000 }, new THREE.Vector3(), { side: 'blue' });
    expect(T.cars[3].dead).toBe(true);
    expect(T.state).toBe('crash');
    expect(g.score).toBeLessThan(0); // a civilian train
    for (let i = 0; i < 400 && T.state === 'crash'; i++) { g.time += 0.05; g.trains.update(0.05); }
    expect(T.state).toBe('wreck');
    // it slid on a way, but stopped well short of where it was going, and some cars slewed round
    const moved = T.cars.map((c, i) => Math.hypot(c.p.x - before[i].x, c.p.z - before[i].z));
    expect(Math.max(...moved)).toBeGreaterThan(5);
    expect(Math.max(...moved)).toBeLessThan(120);
    const slewed = T.cars.filter((c, i) => Math.abs(Math.sin(c.p.hd - before[i].hd)) > 0.15).length;
    expect(slewed).toBeGreaterThan(0);
    // its crew climb down (or don't)
    expect(g.out.length).toBe(1);
    expect(g.out[0].n).toBe(2);
    // it's a solid obstacle, and something inside one of its cars is shoved out
    const c = T.cars[0].p;
    expect(g.trains.solid(c.x, c.z, 0.5)).toBe(true);
    const push = g.trains.solid(c.x + 0.2, c.z, 0.5, true);
    expect(Math.hypot(push.x, push.z)).toBeGreaterThan(0.5);
    expect(g.trains.wrecks().length).toBe(T.cars.length);
    // and it's still there long after; a new mission clears it
    for (let i = 0; i < 100; i++) g.trains.update(1);
    expect(T.state).toBe('wreck');
    g.trains.reset();
    expect(T.state).toBe('wait');
    expect(T.cars.every((c) => !c.dead && c.hp > 0)).toBe(true);
  });

  it('a blast wrecks the cars round it a moment later, setting off one after another', () => {
    const { g, T } = runningTrain();
    const c = T.cars[4];
    g.trains.blast({ x: c.p.x, y: c.p.y, z: c.p.z }, 10, 2000, null);
    expect(c.dead).toBeFalsy();
    for (let i = 0; i < 30; i++) g.trains.update(0.05);
    expect(c.dead).toBe(true);
    expect(T.state).not.toBe('run');
  });

  it('a holed tank car leaks, burns and goes up', () => {
    const { g, T } = runningTrain();
    T.cars[2].kind = 'tank'; T.cars[2].hp = 260;
    g.trains.damage(T, 2, 60, new THREE.Vector3(), null);
    expect(T.cars[2].leak).toBeGreaterThan(0);
    for (let i = 0; i < 140 && !T.cars[2].dead; i++) g.trains.update(0.1);
    expect(T.cars[2].dead).toBe(true);
  });
});

describe('traffic round roadblocks', () => {
  it('passes a wreck on whichever side clears it', () => {
    const p = passLine(2, 1, 2);
    expect(p.left).toBeCloseTo(2 - 1 - 1 - 1.1);
    expect(p.right).toBeCloseTo(2 + 1 + 1 + 1.1);
  });

  function road(extra = []) {
    const g = fakeGame();
    g.trains = { wrecks: () => [], running: () => [] };
    const t = new Traffic(g);
    const path = walk([[0, -500], [0, 500]], 6);
    const mk = (x, z, heading, speed, o = {}) => ({ st: { x, z, heading, speed, y: 0 }, spec: { length: 5, width: 2, hp: 40, mass: 2400 }, alive: true, side: 'civ', input: {}, ...o });
    const u = mk(0, 0, 0, 8);
    const c = { u, path, len: 1000, dir: 1, s: 500, cruise: 10, lane: 2.1, off: 0, offWant: 0, wait: 0 };
    // our lane: across toward the kerb is (-1, 0) for a car heading +z
    const q = pathAt(path, 500);
    u.st.x = q.x - 2.1;
    g.units = [u, ...extra.map((e) => mk(...e))];
    const obs = () => t.obstacles();
    return { t, c, u, q, obs, g };
  }

  it('steers out into the other lane round a disabled car in its own', () => {
    const { t, c, u, q, obs } = road([[-2.1, 25, 0, 0, { disabled: true }]]);
    const d = t.detour(c, u, q, 0, 1, -1, 0, obs());
    expect(c.offWant).toBeGreaterThan(3);
    expect(d.blocked).toBeFalsy();
  });

  it('waits for an oncoming car before pulling out', () => {
    const { t, c, u, q, obs } = road([[-2.1, 25, 0, 0, { alive: false }], [2.1, 60, Math.PI, 8]]);
    const d = t.detour(c, u, q, 0, 1, -1, 0, obs());
    expect(c.offWant).toBe(0);
    expect(d.limit).toBeLessThan(12);
  });

  it('is blocked by something lying right across the road', () => {
    const { t, c, u, q, obs, g } = road();
    g.trains.wrecks = () => [{ x: 0, z: 30, heading: Math.PI / 2, length: 17, width: 3 }];
    const d = t.detour(c, u, q, 0, 1, -1, 0, obs());
    expect(d.blocked).toBe(true);
  });

  it('a car shot up badly stops, and its people get out', () => {
    const g = fakeGame();
    g.trains = { wrecks: () => [], running: () => [] };
    g.blocked = () => false;
    const added = [];
    g.addCivilian = (x, z) => { const s = { x, z, cx: x, cy: 1, cz: z, alive: true, suppress: noop }; added.push(s); return s; };
    const t = new Traffic(g);
    const u = { kind: 'pickup', st: { x: 0, z: 0, y: 0, heading: 0, speed: 5 }, spec: { length: 5.3, width: 2, mass: 2400 }, hp: 40 * DISABLED_AT - 1, maxHp: 40, alive: true, input: {}, model: {} };
    const c = { u, path: walk([[0, -500], [0, 500]], 6), len: 1000, dir: 1, s: 500, cruise: 10, lane: 2.1, off: 0, offWant: 0, wait: 0, stuck: 0 };
    t.cars.push(c); g.units.push(u);
    // (a rider has a small chance of being killed outright: not this time)
    const rand = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try { for (let i = 0; i < 60; i++) { g.time += 0.1; t.update(0.1); } } finally { rand.mockRestore(); }
    expect(c.disabled).toBe(true);
    expect(u.input.brake).toBe(true);
    expect(added.length).toBeGreaterThanOrEqual(1);
    expect(added.every((s) => Math.hypot(s.x, s.z) > 1.5)).toBe(true); // beside it, not in it
  });
});
