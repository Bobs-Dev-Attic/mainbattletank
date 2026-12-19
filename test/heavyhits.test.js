import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { batterBarrier } from '../src/barriers.js';
import { pavedAt } from '../src/shellholes.js';
import { Trains, pathAt, buildRails } from '../src/railway.js';

const noop = () => {};
const fx = new Proxy({}, { get: () => noop });

describe('heavy hits on barriers, rails and roads', () => {
  it('a barrier is knocked askew and chipped down, then done for', () => {
    const b = { x: 0, z: 0, y: 0, hw: 1.5, hd: 1.3, h: 1.1, rot: 0, hp: 750, hp0: 750, color: '#d8d4c4' };
    expect(batterBarrier(b, 360, { x: 5, y: 1, z: 0 })).toBe(false);
    expect(b.tilt).toBeGreaterThan(0);
    expect(b.hf).toBeLessThan(1);
    expect(b.shade).toBeLessThan(1);
    expect(batterBarrier(b, 500, { x: 5, y: 1, z: 0 })).toBe(true);
    // a hedgehog is thrown down and shoved away from the blast
    const h = { x: 0, z: 0, y: 0, hw: 0.8, hd: 0.8, h: 1.5, rot: 0, hp: 260, hp0: 260, color: '#6b6a5e' };
    expect(batterBarrier(h, 400, { x: -5, y: 1, z: 0 })).toBe(true);
    expect(h.tilt).toBeGreaterThan(1.2);
    expect(h.ox).toBeGreaterThan(1);
  });

  it('knows where the tarmac is', () => {
    const T = { highways: [{ pts: [[-100, 0], [100, 0]], width: 12 }], roads: [[[0, -100], [0, 100]]], paved: [{ road: 0, width: 8 }] };
    expect(pavedAt(T, 50, 5)).toBe(true);
    expect(pavedAt(T, 50, 8)).toBe(false);
    expect(pavedAt(T, 50, 8, 3)).toBe(true);
    expect(pavedAt(T, 3, 60)).toBe(true);
    expect(pavedAt(T, 9, 60)).toBe(false);
  });

  it('a crater tears up the rails, and a train arriving fast comes off them', () => {
    const scene = new THREE.Scene();
    const { paths } = buildRails(scene, [{ pts: [[-600, 0], [600, 0]] }]);
    const g = { camera: { position: { x: 0, z: 0 } }, units: [], soldiers: [], effects: fx, time: 0, score: 0, kills: {}, nearby: noop, radioCall: noop, damageUnit: noop, hurtSoldier: noop, traffic: { getOut: noop } };
    g.blast = noop;
    g.trains = new Trains(g, paths, scene);
    const T = g.trains.list[0];
    T.t = 0;
    for (let i = 0; i < 400 && !(T.state === 'run' && T.s > 250 && T.s < T.L - 250); i++) g.trains.update(0.1);
    expect(T.speed).toBeGreaterThan(7);
    const p = pathAt(T.path, T.s + T.dir * 12);
    g.trains.crater(p.x, p.z, 5);
    expect(T.path.brokenS.length).toBeGreaterThan(2);
    expect(T.path.tieOrig.size).toBeGreaterThan(3);
    for (let i = 0; i < 40 && T.state === 'run'; i++) g.trains.update(0.05);
    expect(T.state).toBe('crash');
    // a new mission lays the line again
    g.trains.reset();
    expect(T.path.brokenS.length).toBe(0);
    expect(T.path.tieOrig.size).toBe(0);
  });

  it('a train well short of the break has time to slow down for it', () => {
    const scene = new THREE.Scene();
    const { paths } = buildRails(scene, [{ pts: [[-900, 0], [900, 0]] }]);
    const g = { camera: { position: { x: 0, z: 0 } }, units: [], soldiers: [], effects: fx, time: 0, nearby: noop, traffic: { getOut: noop } };
    g.trains = new Trains(g, paths, scene);
    const T = g.trains.list[0];
    T.t = 0;
    for (let i = 0; i < 400 && !(T.state === 'run' && T.s > 200 && T.s < T.L - 400); i++) g.trains.update(0.1);
    const p = pathAt(T.path, T.s + T.dir * 85);
    g.trains.crater(p.x, p.z, 3);
    for (let i = 0; i < 600 && T.state === 'run'; i++) g.trains.update(0.05);
    expect(T.state).not.toBe('crash');
  });
});
