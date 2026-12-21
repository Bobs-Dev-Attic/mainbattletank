import { describe, it, expect } from 'vitest';
import { indexBuildings } from '../src/world.js';
import { exposure } from '../src/tactics.js';
import { groundHeight } from '../src/terrain.js';
import { SOUNDS, callsignId, WING_WORDS } from '../src/sounds.js';
import { Squad, wingType } from '../src/squad.js';

// a house 10 m square, 6 m tall, at the origin
const house = () => indexBuildings([{ x: 0, z: 0, y: 0, h: 6, hw: 5, hd: 5, rot: 0, alive: true }]);

describe('buildings in the line of fire', () => {
  it('a standing house hides what is behind it, a flattened one does not', () => {
    const B = house();
    const a = { x: -60, y: 3, z: 0 }, b = { x: 60, y: 2, z: 0 };
    expect(B.masks(a, b)).toBe(B[0]);
    expect(B.masks(a, { x: 60, y: 2, z: 30 })).toBeNull(); // a clear line past it
    expect(B.masks({ x: -60, y: 12, z: 0 }, { x: 60, y: 12, z: 0 })).toBeNull(); // over the roof
    B[0].alive = false;
    expect(B.masks(a, b)).toBeNull();
  });

  it("doesn't count the house a soldier is shooting from", () => {
    const B = house();
    expect(B.masks({ x: -60, y: 3, z: 0 }, { x: 4, y: 3, z: 0 })).toBeNull();
  });

  it('a wingman looking for a firing position sees the house in the way', () => {
    const B = house();
    const u = { spec: { height: 2.4 }, game: { world: { buildings: B } } };
    const t = { x: 60, y: groundHeight(60, 0) + 1.5, z: 0 };
    B[0].y = groundHeight(0, 0);
    expect(exposure({ spec: u.spec, game: {} }, -60, 0, t).turret).toBe(true); // the ground alone: clear
    expect(exposure(u, -60, 0, t).turret).toBe(false);
  });
});

describe('the wingmen on the radio', () => {
  it('has a callsign and a spotting and engaging call for each kind of target', () => {
    const ids = new Set(SOUNDS.map((s) => s.id));
    for (let n = 1; n <= 6; n++) expect(ids.has(`vo_cs_${n}`)).toBe(true);
    for (const t of Object.keys(WING_WORDS)) { expect(ids.has(`vo_wing_spot_${t}`)).toBe(true); expect(ids.has(`vo_wing_eng_${t}`)).toBe(true); }
    expect(callsignId('SABRE 3')).toBe('vo_cs_3');
    expect(callsignId('DUSTOFF')).toBeNull();
    expect(wingType({ st: {}, kind: 'enemyTank' })).toBe('armor');
    expect(wingType({ rpg: true })).toBe('rpg');
  });

  it('calls what he opens fire on, and marks it with his callsign for a few seconds', () => {
    const said = [];
    const P = { alive: true, st: { x: 0, z: 0 }, ai: {} };
    const w = { name: 'SABRE 2', alive: true, st: { x: 20, z: 0 }, ai: {} };
    const g = { time: 10, player: P, net: { engaging: (u, type) => said.push(`${u.name}: ENGAGING ${type}`) } }; // (the net itself: radionet.js)
    const sq = Object.assign(Object.create(Squad.prototype), { game: g, members: [P, w], engAt: -99 });
    const e = { alive: true, kind: 'ifv', spec: { height: 2.2 }, st: { x: 0, y: 5, z: 800 } };
    sq.engaging(w, e);
    expect(said[0]).toBe('SABRE 2: ENGAGING pc');
    const m = sq.marks();
    expect(m).toHaveLength(1);
    expect(m[0].label).toBe('SABRE 2');
    sq.engaging(w, e); // the same target: no second call
    expect(said).toHaveLength(1);
    g.time += 6;
    expect(sq.marks()).toHaveLength(0);
  });
});
