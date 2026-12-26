import { describe, it, expect } from 'vitest';
import { standoff, laidOn, breakHeading, openRange, nextFiringSpot, dwellFor, shouldDismount, aheadOfTanks, dismountSquad, DISMOUNT_AT, guideWander } from '../src/vehtactics.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

describe('technical tactics', () => {
  it('stands off at a range by its weapon: the ZU-23 farthest, the SPG-9 closest', () => {
    expect(standoff('zu23')[0]).toBeGreaterThan(standoff('hmg')[0]);
    expect(standoff('spg9')[1]).toBeLessThan(standoff('hmg')[1]);
    expect(standoff('nothing')).toEqual(standoff('hmg'));
  });
  it('knows when a gun is laid on it', () => {
    expect(laidOn(0, 0, 0, 0, 800)).toBe(true); // straight down the barrel
    expect(laidOn(0, 0, 0, 100, 800)).toBe(false); // 7 degrees off
    expect(laidOn(0, 0, 0, 2, 40)).toBe(true); // close in, a truck is wider than the angle
  });
  it('swerves across the line of fire, on the side of the smaller turn', () => {
    // the gun to its south, it heading north-east
    const h = breakHeading(0, 500, Math.PI / 4, 0, 0);
    const away = 0; // bearing from the gun
    expect(Math.abs(Math.abs(wrap(h - away)) - Math.PI * 0.4)).toBeLessThan(1e-9);
    expect(h).toBeGreaterThan(0); // turned to the east side, nearer its heading
    const h2 = breakHeading(0, 500, -Math.PI / 4, 0, 0);
    expect(h2).toBeLessThan(0);
  });
  it('opens the range to the middle of its band', () => {
    const tank = { x: 0, z: 0, heading: 0 };
    const p = openRange(0, 200, tank, 'hmg'), [n, f] = standoff('hmg');
    expect(Math.hypot(p.x, p.z)).toBeCloseTo((n + f) / 2, 3);
  });
  it('each new firing spot is in its band and a step round the flank', () => {
    const tank = { x: 0, z: 0, heading: 0 }; // facing +z
    let x = 0, z = 700;
    const [n, f] = standoff('hmg');
    const start = Math.abs(Math.atan2(x, z));
    for (let k = 0; k < 4; k++) {
      const p = nextFiringSpot(x, z, tank, 'hmg', k / 4);
      const r = Math.hypot(p.x, p.z);
      expect(r).toBeGreaterThanOrEqual(n - 1e-6); expect(r).toBeLessThanOrEqual(f + 1e-6);
      x = p.x; z = p.z;
    }
    expect(Math.abs(Math.atan2(x, z))).toBeGreaterThan(start + 1); // well round toward its side
    // from far out it comes in to the band's edge
    const q = nextFiringSpot(0, 2000, tank, 'zu23', 0.5);
    expect(Math.hypot(q.x, q.z)).toBeLessThanOrEqual(standoff('zu23')[1] + 1e-6);
  });
  it('stays only a few seconds in one place', () => {
    for (const v of ['hmg', 'zu23', 'spg9']) for (const r of [0, 0.5, 1]) {
      const d = dwellFor(v, r);
      expect(d).toBeGreaterThan(1); expect(d).toBeLessThanOrEqual(8);
    }
  });
});

describe('fighting vehicle tactics', () => {
  it('puts its troops out short of the tanks, or once hit, or halted near', () => {
    expect(shouldDismount(DISMOUNT_AT - 1, 1, 8)).toBe(true);
    expect(shouldDismount(1500, 1, 8)).toBe(false);
    expect(shouldDismount(1500, 0.6, 8)).toBe(true);
    expect(shouldDismount(1000, 1, 0.1)).toBe(true);
    expect(shouldDismount(Infinity, 0.5, 0)).toBe(false);
  });
  it('keeps behind its own tanks\' line', () => {
    const target = { x: 0, z: 0 }, tanks = [{ x: 0, z: 800 }, { x: 100, z: 820 }];
    expect(aheadOfTanks(0, 760, target.x, target.z, tanks)).toBe(true);
    expect(aheadOfTanks(0, 950, target.x, target.z, tanks)).toBe(false);
    expect(aheadOfTanks(0, 400, target.x, target.z, [])).toBe(false);
  });
  it('dismounts a squad dressed for the theatre, with an RPG and a machine gun', () => {
    const q = dismountSquad('afghanistan');
    expect(q.outfit).toBe('soviet');
    expect(q.rpgs).toBe(1); expect(q.mgs).toBe(1); expect(q.n).toBeGreaterThan(q.rpgs + q.mgs);
    expect(dismountSquad('mogadishu').outfit).toBe('militia');
  });
});

import { atgmFor, missileShot, steer } from '../src/vehtactics.js';
import { AMMO } from '../src/ballistics.js';

describe('the BMP\'s guided missile', () => {
  it('is the Spandrel in Afghanistan, the Sagger elsewhere; neither goes through an Abrams\' front', () => {
    expect(atgmFor('afghanistan').key).toBe('at5');
    expect(atgmFor('desert').key).toBe('at3');
    for (const k of ['at3', 'at5']) {
      expect(AMMO[k].pen).toBeLessThan(1.4); // the Abrams' front
      expect(AMMO[k].pen).toBeGreaterThan(0.65); // its side
      expect(AMMO[k].guided).toBeGreaterThan(0);
      // it lives long enough to fly its whole range
      expect(AMMO[k].v0 * AMMO[k].life).toBeGreaterThan(atgmFor(k === 'at5' ? 'afghanistan' : 'desert').range);
    }
  });
  it('fires at tanks in its band, halted, with a round ready', () => {
    const A = { ...atgmFor('desert'), t: 0 };
    expect(missileShot(A, 1500, true, 1600, 0)).toBe(true);
    expect(missileShot(A, 1500, true, 1600, 5)).toBe(false); // on the move
    expect(missileShot(A, 200, true, 1600, 0)).toBe(false); // too close to gather it
    expect(missileShot(A, 4000, true, 1600, 0)).toBe(false); // out of reach
    expect(missileShot(A, 900, false, 1600, 0)).toBe(false); // a truck in cannon range: the cannon
    expect(missileShot(A, 2000, false, 1600, 0)).toBe(true); // …out of it: the missile
    expect(missileShot({ ...A, t: 5 }, 1500, true, 1600, 0)).toBe(false); // reloading
    expect(missileShot({ ...A, left: 0 }, 1500, true, 1600, 0)).toBe(false); // none left
  });
  it('steers toward the target no faster than its turn rate, keeping its speed', () => {
    const v = { x: 0, y: 0, z: 100 }, p = { x: 0, y: 0, z: 0 };
    const n = steer(v, p, { x: 100, y: 0, z: 0 }, 0.5, 0.1); // target square to the side
    expect(Math.hypot(n.x, n.y, n.z)).toBeCloseTo(100, 6);
    expect(Math.atan2(n.x, n.z)).toBeCloseTo(0.05, 3);
    const m = steer(v, p, { x: 1, y: 0, z: 1000 }, 0.5, 0.1); // nearly dead ahead: straight on to it
    expect(Math.atan2(m.x, m.z)).toBeCloseTo(0.001, 4);
  });
});

describe('the Hind\'s missile', () => {
  it('is guided too, and lives long enough to reach out to its range', () => {
    expect(AMMO.at6.guided).toBeGreaterThan(0);
    expect(AMMO.at6.v0 * AMMO.at6.life).toBeGreaterThan(2250);
    expect(AMMO.at6.pen).toBeLessThan(1.4); // still not through an Abrams' front
  });
});

describe('a guided missile gunner\'s hand', () => {
  it('wanders more the farther off, the Sagger most', () => {
    for (const k of ['at3', 'at5', 'at6']) expect(guideWander(k, 2000)).toBeGreaterThan(guideWander(k, 500));
    expect(guideWander('at3', 1500)).toBeGreaterThan(guideWander('at5', 1500));
  });
});
