import { describe, it, expect } from 'vitest';
import { Casevac, CASEVAC, findLZ } from '../src/casevac.js';
import { SOUNDS } from '../src/sounds.js';

// a game with a knocked-out tank of ours, its crew out (two hurt), and enemy about
function fake(o = {}) {
  const said = [];
  const u = { name: 'SABRE 2', side: 'blue', alive: false, st: { x: 300, z: -420 } };
  const crew = [0, 1, 2].map((i) => ({ alive: true, x: 302 + i, z: -418, crew: { u, hurt: i < 2 } }));
  const g = {
    time: 100, score: 0, mission: o.mission || {}, units: [u, ...(o.noRed ? [] : [{ alive: true, side: 'red', st: { x: 300, z: 200 } }])],
    soldiers: [...crew], blocked: () => false,
    radioCall: (t) => said.push(t), say: (t) => said.push(t),
  };
  return { g, u, crew, said, cv: new Casevac(g) };
}

describe('the medevac on call', () => {
  it('has its radio lines', () => {
    const ids = SOUNDS.map((s) => s.id);
    for (const id of ['vo_casevac_coming', 'vo_casevac_inbound', 'vo_casevac_down']) expect(ids).toContain(id);
  });

  it('finds somewhere open to land near the wreck', () => {
    const { g } = fake();
    const lz = findLZ(g, 300, -420);
    expect(lz).toBeTruthy();
    const d = Math.hypot(lz.x - 300, lz.z + 420);
    expect(d).toBeGreaterThanOrEqual(24); expect(d).toBeLessThanOrEqual(46);
  });

  it('comes from away from the enemy, and is announced a few seconds after the call', () => {
    const { g, u, cv, said } = fake();
    expect(cv.request(u, true)).toBe(true);
    expect(cv.job.from.z).toBeLessThan(cv.job.lz.z - 1500); // the enemy are to the north
    cv.update(0.1);
    expect(said).toHaveLength(0);
    g.time += 7; cv.update(0.1);
    expect(said[0]).toMatch(/DUSTOFF IS ON THE WAY/);
    expect(cv.job.wounded).toHaveLength(2); // the two who are hurt
    expect(cv.marks().map((m) => m.label)).toContain('LZ');
  });

  it('only sometimes, one at a time, and not in a mission with its own or with no enemy', () => {
    const a = fake();
    let n = 0;
    for (let i = 0; i < 400; i++) { if (a.cv.request(a.u)) { n++; a.cv.job = null; a.cv.lastAt = -999; } }
    expect(n / 400).toBeGreaterThan(CASEVAC.chance - 0.12);
    expect(n / 400).toBeLessThan(CASEVAC.chance + 0.12);
    a.cv.request(a.u, true);
    expect(a.cv.request(a.u, true)).toBe(false); // already one on the way
    expect(fake({ mission: { casevac: false } }).cv.request(fake().u, true)).toBe(false);
    const b = fake({ noRed: true });
    expect(b.cv.request(b.u, true)).toBe(false);
  });

  it('turns back if the wounded die before it gets there', () => {
    const { g, u, cv, crew } = fake();
    cv.request(u, true);
    for (const s of crew) s.alive = false;
    for (let i = 0; i < 20; i++) { g.time += 1; cv.update(1); }
    expect(cv.job).toBe(null);
  });
});
