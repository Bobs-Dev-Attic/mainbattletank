import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { PowerLines, POWER, segDist2D } from '../src/powerlines.js';
import { groundHeight } from '../src/terrain.js';
import { SOUNDS } from '../src/sounds.js';

// a straight line of poles along x, 40 m apart, away from anything else
function line(n = 6, seed = 3) {
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const spots = [];
  for (let i = 0; i < n; i++) {
    const x = 300 + i * 40, z = -400, y = groundHeight(x, z);
    spots.push({ x, z, nx: 0, nz: 1, prop: { kind: 'pole', x, z, y, s: 1, state: 'ok', rot: new THREE.Quaternion() } });
  }
  const spans = spots.slice(1).map((b, i) => ({ a: spots[i], b }));
  const states = [];
  const pl = new PowerLines(new THREE.Scene(), [spots], spans, {
    geo: () => new THREE.BoxGeometry(0.3, 9.2, 0.3), material: new THREE.MeshBasicMaterial(), post: 9.2,
    poleH: 8.6, arm: 0.8, sag: 0.9, rnd, setProp: (p, s) => { p.state = s; states.push(s); },
  });
  const effects = { sparks() {}, light() {}, puffAt() {} };
  const killed = [];
  const game = { effects, units: [], soldiers: [], dogs: [], chips() {}, hurtSoldier() {}, soldierKilled: (s) => killed.push(s) };
  pl.attach(game);
  const run = (sec) => { for (let t = 0; t < sec; t += 1 / 60) pl.update(1 / 60, game); };
  return { pl, spots, P: (i) => spots[i].prop, game, run, killed, states };
}
const lean = (b) => Math.acos(new THREE.Vector3().subVectors(b.T, b.F).normalize().y);

describe('power lines', () => {
  it('every new sound has an entry', () => {
    const ids = SOUNDS.map((s) => s.id);
    for (const id of ['pole_crack', 'pole_fall', 'wire_snap', 'arc_bang', 'arc_buzz', 'electrocute']) expect(ids).toContain(id);
  });

  it('measures the distance to a segment in plan', () => {
    expect(segDist2D(0, 1, -1, 0, 1, 0)[0]).toBeCloseTo(1);
    expect(segDist2D(3, 0, -1, 0, 1, 0)[1]).toBe(1);
  });

  it('a pole knocked by a blast wavers and settles, leaning a little, still standing', () => {
    const { pl, P, run } = line();
    pl.push(P(2), 0, 1, 6);
    const b = P(2).pl.body;
    expect(P(2).state).toBe('gone'); // drawn by its own mesh now
    let max = 0, swings = 0, last = 0;
    for (let t = 0; t < 4; t += 1 / 60) {
      pl.update(1 / 60);
      const s = Math.sign(b.T.z - b.F.z - b.rest.z * b.len);
      if (s && s !== last) { swings++; last = s; }
      max = Math.max(max, lean(b));
    }
    run(6);
    expect(swings).toBeGreaterThan(3); // it wavered back and forth
    expect(max).toBeGreaterThan(lean(b));
    expect(lean(b)).toBeGreaterThan(0.02); // and stays leaning
    expect(lean(b)).toBeLessThan(POWER.give);
    expect(b.k).toBeGreaterThan(0);
  });

  it('a pole snapped at the foot hangs by its top from the wires either side', () => {
    const { pl, P, run } = line();
    const p = P(2), top0 = p.y + 8.6, rip = POWER.rip;
    POWER.rip = 0;
    pl.snap(p, 0.6, 1, 0);
    POWER.rip = rip;
    expect(p.pl.stump).toBeTruthy();
    run(10);
    const b = p.pl.body;
    expect(b.pin).toBe(false);
    // held up: its top only a couple of metres lower, its broken end off the stump
    expect(b.T.y).toBeGreaterThan(top0 - 4);
    expect(pl.intact(p.pl.spans[0]) + pl.intact(p.pl.spans[1])).toBeGreaterThan(0);
  });

  it('a top whose crossarm tears loose pops its wires one by one and drops', () => {
    const { pl, P, run } = line();
    const p = P(2), rip = POWER.rip;
    POWER.rip = 1;
    pl.snap(p, 0.6, 1, 0);
    POWER.rip = rip;
    run(10);
    expect(p.pl.spans.every((sp) => pl.intact(sp) === 0)).toBe(true);
    expect(p.pl.body.T.y).toBeLessThan(groundHeight(p.pl.body.T.x, p.pl.body.T.z) + 1);
  });

  it('a top with no wires left falls to the ground', () => {
    const { pl, P, run } = line();
    const p = P(2);
    for (const sp of p.pl.spans) for (let i = 0; i < 3; i++) pl.snapWire(sp, i, 4);
    pl.snap(p, 0.6, 0, 0);
    run(6);
    expect(p.pl.body.T.y).toBeLessThan(groundHeight(p.pl.body.T.x, p.pl.body.T.z) + 1);
  });

  it('a pole pushed over goes down, and its wires drop, jerk or tear off it', () => {
    const { pl, P, run } = line();
    const p = P(2);
    pl.uproot(p); pl.push(p, 0, 1, 4);
    run(20);
    const b = p.pl.body;
    expect(lean(b)).toBeGreaterThan(0.3);
    // the wires on it have come down to the ground or broken
    const sp = p.pl.spans[0];
    expect(sp.dyn).toBe(true);
    const lowest = Math.min(...sp.wires.map((w) => Math.min(...[1, 2, 3, 4, 5, 6, 7].map((j) => w.x[j * 3 + 1] - groundHeight(w.x[j * 3], w.x[j * 3 + 2])))));
    expect(lowest).toBeLessThan(4);
  });

  it('a live wire on the ground faults the line: a protected one trips, recloses and locks out', () => {
    const { pl, P, run } = line(4, 11);
    const c = pl.circuits[0];
    c.prot = true;
    pl.snapWire(P(1).pl.spans[1], 1, 3);
    run(40);
    expect(c.tries).toBeGreaterThan(POWER.tries);
    expect(c.state).toBe('dead');
  });

  it('an unprotected line stays live, and kills anyone who walks into a wire on the ground', () => {
    const { pl, P, run, game, killed } = line(4, 5);
    pl.circuits[0].prot = false;
    const sp = P(1).pl.spans[1];
    pl.snapWire(sp, 1, 3);
    run(4);
    const wr = sp.wires[1];
    // stand someone on the fallen end
    const x = wr.x[4 * 3], z = wr.x[4 * 3 + 2];
    expect(wr.x[4 * 3 + 1] - groundHeight(x, z)).toBeLessThan(POWER.reach);
    const s = { alive: true, x, z, cy: 1, die() { this.alive = false; } };
    game.soldiers.push(s);
    run(0.5);
    expect(s.alive).toBe(false);
    expect(killed).toContain(s);
    expect(pl.circuits[0].state).toBe('on');
  });

  it('a damaged line, even an unprotected one, goes dead in time', () => {
    const { pl, P, run } = line(4, 9);
    const c = pl.circuits[0];
    c.prot = false;
    pl.snapWire(P(1).pl.spans[1], 1, 3);
    run(POWER.life[0] - 1);
    expect(c.state).toBe('on');
    run(POWER.life[1] - POWER.life[0] + 2);
    expect(c.state).toBe('dead');
  });

  it('an undamaged line stays live', () => {
    const { pl, run } = line(4, 9);
    run(POWER.life[1] + 2);
    expect(pl.circuits[0].state).toBe('on');
  });

  it('a dead line kills no one', () => {
    const { pl, P, run, game } = line(4, 5);
    const sp = P(1).pl.spans[1];
    pl.snapWire(sp, 1, 3);
    pl.circuits[0].state = 'dead';
    run(4);
    const s = { alive: true, x: sp.wires[1].x[12], z: sp.wires[1].x[14], cy: 1, die() { this.alive = false; } };
    game.soldiers.push(s);
    run(0.5);
    expect(s.alive).toBe(true);
  });

  it('a new battle puts every pole and wire back', () => {
    const { pl, P, run } = line();
    pl.snap(P(2), 0.5, 1, 0); pl.uproot(P(3)); pl.push(P(3), 0, 1, 5);
    run(3);
    pl.reset();
    expect(pl.bodies).toHaveLength(0);
    expect(pl.spans.every((sp) => !sp.dyn)).toBe(true);
    expect(P(2).pl.stump).toBe(null);
    expect(pl.circuits[0].state).toBe('on');
  });
});
