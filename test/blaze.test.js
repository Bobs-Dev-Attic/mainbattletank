import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Blaze, gapTo, fromLocal, flammable } from '../src/blaze.js';

const noop = () => {};

function house(x, z, o = {}) {
  return { x, z, y: 0, hw: 4, hd: 3.5, h: 5, rot: 0, hp: 900, hp0: 900, alive: true, mesh: new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), ...o };
}

function world(buildings, o = {}) {
  const added = [];
  const fx = new Proxy({ fires: [], sources: [] }, {
    get: (t, k) => (k in t ? t[k] : k === 'fireSource' ? () => ({ size: 1, y: 0, t: 0, life: Infinity }) : k === 'burn' ? (obj, life) => t.fires.push({ obj, t: 0, life }) : k === 'smoke' ? { spawn: noop } : noop),
  });
  const g = {
    time: 0, units: [], soldiers: [], effects: fx, camera: { position: { x: 0, z: 0 } }, mission: {},
    world: { buildings, T: {} }, weather: { wind: [0, 0] },
    wildfire: { dry: () => o.dry ?? true, near: noop },
    damageBuilding(b, dmg) { b.hp -= dmg; if (b.hp <= 0) b.alive = false; },
    blocked: () => false, civVoice: noop, folkOutfit: () => 'civ',
    addCivilian(x, z) {
      const s = { x, z, y: 0, civ: true, alive: true, model: new THREE.Object3D(), fleeFrom() { this.mode = 'flee'; } };
      g.soldiers.push(s); added.push(s); return s;
    },
  };
  g.blaze = new Blaze(g);
  return { g, added };
}

const wreck = (x, z, o = {}) => ({ alive: false, deadAt: 0, kind: 'tank', st: { x, z }, spec: { mass: 60000 }, ...o });

describe('building fires', () => {
  it('measures the gap to a house wall, turned or not', () => {
    const b = house(0, 0);
    expect(gapTo(b, 0, 0)).toBe(0);
    expect(gapTo(b, 7, 0)).toBeCloseTo(3);
    const r = house(10, 10, { rot: Math.PI / 2 });
    const p = fromLocal(r, 6, 0);
    expect(gapTo(r, p.x, p.z)).toBeCloseTo(2);
  });

  it('only houses burn: not walls, barriers, towers or sheds', () => {
    expect(flammable(house(0, 0))).toBe(true);
    expect(flammable(house(0, 0, { wall: true }))).toBe(false);
    expect(flammable(house(0, 0, { barrier: true }))).toBe(false);
    expect(flammable(house(0, 0, { tower: true }))).toBe(false);
    expect(flammable(house(0, 0, { hw: 1, hd: 1 }))).toBe(false);
    expect(flammable(house(0, 0, { burnt: true }))).toBe(false);
  });

  it('a burning wreck sets the house beside it alight, not one far off', () => {
    const near = house(0, 0), far = house(60, 0);
    const { g } = world([near, far]);
    g.units.push(wreck(0, 7));
    for (let i = 0; i < 80; i++) { g.time += 0.5; g.blaze.update(0.5); }
    expect(near.burning).toBeTruthy();
    expect(far.burning).toBeFalsy();
  });

  it('rain slows it down', () => {
    const b = house(0, 0);
    const { g } = world([b], { dry: false });
    g.units.push(wreck(0, 7));
    for (let i = 0; i < 80; i++) { g.time += 0.5; g.blaze.update(0.5); }
    expect(b.burning).toBeFalsy();
    expect(b.heat).toBeGreaterThan(0);
  });

  it('the people inside come running out, some of them on fire', () => {
    const b = house(0, 0, { folk: 30 });
    const { g, added } = world([b]);
    const F = g.blaze.ignite(b);
    F.k = 0.8;
    for (let i = 0; i < 400 && b.folk > 0; i++) g.blaze.update(0.25);
    expect(added.length).toBeGreaterThan(20);
    expect(added.some((s) => s.burning)).toBe(true);
    expect(added.some((s) => !s.burning && s.mode === 'flee')).toBe(true);
    for (const s of added) expect(gapTo(b, s.x, s.z)).toBeGreaterThan(0.5);
  });

  it('a burning house spreads to the next one and eats itself out', () => {
    const a = house(0, 0), b = house(10, 0);
    const { g } = world([a, b]);
    const F = g.blaze.ignite(a);
    for (let i = 0; i < 200 && !b.burning; i++) { g.time += 1; g.blaze.update(1); }
    expect(b.burning).toBeTruthy();
    expect(a.hp).toBeLessThan(900);
    for (let i = 0; i < 600 && !F.out; i++) { g.time += 1; g.blaze.update(1); }
    expect(F.out).toBe(true);
    expect(a.burnt || !a.alive).toBe(true);
  });

  it('townsfolk come with water, and enough of it puts a young fire out', () => {
    const b = house(0, 0);
    const { g } = world([b]);
    const folk = [];
    for (let i = 0; i < 4; i++) {
      const s = { civ: true, alive: true, x: 15 + i, z: 5, y: 0, mode: 'idle', supp: 0, persona: { age: 'adult', temper: 'calm' }, setMode(m) { this.mode = m; } };
      g.soldiers.push(s); folk.push(s);
    }
    folk.push(Object.assign({}, folk[0], { persona: { age: 'child', temper: 'calm' }, setMode(m) { this.mode = m; } }));
    g.soldiers.push(folk[4]);
    const F = g.blaze.ignite(b);
    g.blaze.update(1.1); g.blaze.update(1.1);
    const crew = folk.filter((s) => s.mode === 'firefight');
    expect(crew.length).toBeGreaterThanOrEqual(2);
    expect(folk[4].mode).toBe('idle');
    for (const s of crew) expect(gapTo(b, s.fireJob.x, s.fireJob.z)).toBeCloseTo(2.6, 0);
    for (let i = 0; i < 10 && !F.out; i++) g.blaze.douse(crew[0], F);
    expect(F.out).toBe(true);
    expect(b.burning).toBeFalsy();
  });
});
