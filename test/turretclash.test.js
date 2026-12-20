import { describe, it, expect } from 'vitest';
import { probes, struck, depthIn, stopper, TurretClash } from '../src/turretclash.js';

const tank = (o = {}) => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0, roll: 0, turretYaw: 0, gunPitch: 0, ...o });
// a house 10 m wide whose near wall is 4 m to the tank's right (+x is the hull's right at heading 0)
const house = () => ({ x: 9, z: 0, hw: 5, hd: 5, rot: 0, h: 6, y: 0, alive: true });

describe('the turret overhangs', () => {
  it('reaches about 7.4 m out along the gun and 3.5 m behind the ring', () => {
    const p = probes('abrams', tank());
    const muzzle = p.filter((q) => q.part === 'gun').pop();
    expect(muzzle.z).toBeCloseTo(-0.15 + 2.1 + 5.45, 1);
    expect(muzzle.x).toBeCloseTo(0);
    expect(Math.min(...p.filter((q) => q.part === 'bustle').map((q) => q.z))).toBeLessThan(-3.4);
    expect(probes('truck', tank())).toBe(null);
  });
  it('turns with the turret: traversed right, the gun is over the right side', () => {
    const p = probes('abrams', tank({ turretYaw: Math.PI / 2 }));
    const muzzle = p.filter((q) => q.part === 'gun').pop();
    expect(muzzle.x).toBeGreaterThan(7);
    expect(Math.abs(muzzle.z + 0.15)).toBeLessThan(0.01);
  });
  it('finds what it is in, and how deep, under the roof only', () => {
    const B = [house()];
    expect(struck(B, { x: 5, y: 2.5, z: 0 }).depth).toBeCloseTo(1.05, 2);
    expect(struck(B, { x: 3, y: 2.5, z: 0 })).toBe(null);
    expect(struck(B, { x: 5, y: 7, z: 0 })).toBe(null); // over the roof
    B[0].alive = false;
    expect(struck(B, { x: 5, y: 2.5, z: 0 })).toBe(null);
    expect(depthIn([house()], probes('abrams', tank({ turretYaw: Math.PI / 2 })))).toBeGreaterThan(2);
  });
});

describe('a turret turned into a wall', () => {
  const game = (B, units = [], props = []) => {
    const strikes = [], stops = [], warns = [];
    return { strikes, stops, warns, units, player: null, world: { buildings: B, propsNear: () => props },
      turretStrike: (u, b, p, part, v) => strikes.push({ part, v }), turretStop: (u, what) => stops.push(what), turretWarn: (u, what, side, part) => warns.push({ what, side, part }) };
  };
  it('stops against it and strikes it; it may still swing clear', () => {
    const g = game([house()]), c = new TurretClash(g);
    const u = { kind: 'abrams', alive: true, st: tank({ turretYaw: 0.3 }) };
    c.update(u, 1 / 30);
    let stopped = null;
    for (let i = 0; i < 60; i++) {
      u.st.turretYaw += 0.75 / 30; // traversing right at full rate
      c.update(u, 1 / 30);
      if (stopped === null && u.st.turretYaw < 0.3 + (i + 1) * 0.75 / 30 - 1e-6) stopped = u.st.turretYaw;
    }
    expect(stopped).not.toBe(null);
    expect(stopped).toBeLessThan(Math.PI / 2);
    expect(g.strikes.some((s) => s.part === 'gun')).toBe(true);
    // and back the other way, out of it
    const at = u.st.turretYaw;
    for (let i = 0; i < 10; i++) { u.st.turretYaw -= 0.75 / 30; c.update(u, 1 / 30); }
    expect(u.st.turretYaw).toBeLessThan(at - 0.2);
  });
  it('the bustle swung round into a wall strikes it', () => {
    const g = game([{ ...house(), x: 8 }]), c = new TurretClash(g); // its wall 3 m off the hull's middle
    const u = { kind: 'abrams', alive: true, st: tank({ turretYaw: Math.PI + 0.3 }) }; // the bustle forward
    c.update(u, 1 / 30);
    for (let i = 0; i < 90; i++) { u.st.turretYaw += 0.75 / 30; c.update(u, 1 / 30); } // swinging it round to the right
    expect(u.st.turretYaw).toBeLessThan(1.5 * Math.PI); // stopped short
    expect(g.strikes.some((s) => s.part === 'bustle')).toBe(true);
  });
  it('does nothing standing still in the open', () => {
    const g = game([]), c = new TurretClash(g);
    const u = { kind: 'abrams', alive: true, st: tank() };
    for (let i = 0; i < 10; i++) { u.st.turretYaw += 0.02; c.update(u, 1 / 30); }
    expect(g.strikes.length).toBe(0);
    expect(u.st.turretYaw).toBeCloseTo(0.2);
  });
});

describe('what just stops the turret', () => {
  const abrams = { width: 3.66, length: 7.9, height: 2.44, turretRate: 0.75 };
  const game = (B, units = [], props = []) => {
    const strikes = [], stops = [], warns = [];
    return { strikes, stops, warns, units, player: null, world: { buildings: B, propsNear: () => props },
      turretStrike: (u, b, p, part, v) => strikes.push({ part, v }), turretStop: (u, what) => stops.push(what), turretWarn: (u, what, side, part) => warns.push({ what, side, part }) };
  };
  it('knows a vehicle, a boulder, a tree and a pole, and not open air', () => {
    const v = { st: tank({ x: 6 }), spec: abrams };
    expect(stopper({ x: 6, y: 2, z: 1 }, null, [v], []).what).toBe('VEHICLE');
    expect(stopper({ x: 6, y: 3, z: 1 }, null, [v], [])).toBe(null); // over its roof
    expect(stopper({ x: 6, y: 2, z: 1 }, v, [v], [])).toBe(null); // not itself
    expect(stopper({ x: 1, y: 1, z: 1 }, null, [], [{ kind: 'rock', y: 0, solid: { x: 1, z: 1, r: 1.2 } }]).what).toBe('ROCK');
    expect(stopper({ x: 1, y: 2, z: 1 }, null, [], [{ kind: 'palm', x: 1.1, z: 1, y: 0, s: 1 }]).what).toBe('TREE');
    expect(stopper({ x: 1, y: 2, z: 1 }, null, [], [{ kind: 'pole', x: 1, z: 1.1, y: 0, s: 1 }]).what).toBe('POLE');
    expect(stopper({ x: 1, y: 2, z: 1 }, null, [], [{ kind: 'palm', x: 1, z: 1, y: 0, s: 1, state: 'felled' }])).toBe(null);
  });
  it('a tank alongside stops the gun coming round, and neither is hurt', () => {
    const other = { st: tank({ x: 5.5 }), spec: abrams };
    const g = game([], [other]), c = new TurretClash(g);
    const u = { kind: 'abrams', alive: true, spec: abrams, st: tank({ turretYaw: 0.3 }) };
    g.units.push(u);
    c.update(u, 1 / 30);
    for (let i = 0; i < 60; i++) { u.st.turretYaw += 0.75 / 30; c.update(u, 1 / 30); }
    expect(u.st.turretYaw).toBeLessThan(Math.PI / 2);
    expect(g.stops).toContain('VEHICLE');
    expect(g.strikes.length).toBe(0);
  });
  it('the commander warns the gunner before the gun gets there, once', () => {
    const g = game([house()]), c = new TurretClash(g);
    const u = { kind: 'abrams', alive: true, spec: abrams, st: tank({ turretYaw: 0, aimYaw: Math.PI / 2 }) };
    g.player = u;
    c.update(u, 1 / 30);
    expect(g.warns.length).toBe(1);
    expect(g.warns[0]).toMatchObject({ what: 'BUILDING', side: 'RIGHT', part: 'gun' });
    expect(g.strikes.length).toBe(0); // not there yet
    for (let i = 0; i < 20; i++) { u.st.turretYaw += 0.75 / 30; c.update(u, 1 / 30); }
    expect(g.warns.length).toBe(1);
  });
  it('no warning for a traverse that clears everything', () => {
    const g = game([house()]), c = new TurretClash(g);
    const u = { kind: 'abrams', alive: true, spec: abrams, st: tank({ turretYaw: 0, aimYaw: -0.6 }) };
    g.player = u;
    c.update(u, 1 / 30);
    expect(g.warns.length).toBe(0);
  });
});
