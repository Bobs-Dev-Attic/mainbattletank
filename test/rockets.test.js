import { describe, it, expect } from 'vitest';
import { salvoAimSd, salvoAim, rocketWalk, correct, aimSlack, ROCKET_SPREAD, GUN_SPREAD, gunAimSd, walkIn } from '../src/marksman.js';

import { solveRocket } from '../src/hind.js';
import { AMMO, stepRound } from '../src/ballistics.js';

describe('the Hind\'s rockets', () => {
  it('a rocket strays a little side to side, more in range', () => {
    expect(ROCKET_SPREAD.yaw).toBeLessThan(0.008);
    expect(ROCKET_SPREAD.range).toBeGreaterThan(ROCKET_SPREAD.yaw * 3);
  });
  it('the salvo\'s aim is worse far off, flying fast, and on lower difficulty; better the next time', () => {
    const n = aimSlack('normal');
    expect(salvoAimSd(1500, 0, n).yaw).toBeGreaterThan(salvoAimSd(600, 0, n).yaw);
    expect(salvoAimSd(1000, 60, n).range).toBeGreaterThan(salvoAimSd(1000, 0, n).range);
    expect(salvoAimSd(1000, 0, aimSlack('easy')).yaw).toBeGreaterThan(salvoAimSd(1000, 0, aimSlack('hard')).yaw);
    expect(salvoAimSd(1000, 0, n, correct(1)).range).toBeLessThan(salvoAimSd(1000, 0, n).range);
    // on Normal at a kilometre from a hover: the salvo's centre some 8 m off to the side, 30 in range
    expect(salvoAimSd(1000, 0, n).yaw * 1000).toBeGreaterThan(5);
    expect(salvoAimSd(1000, 0, n).yaw * 1000).toBeLessThan(12);
    expect(salvoAimSd(1000, 0, n).range * 1000).toBeLessThan(45);
  });
  it('one error for the whole salvo, drawn from the source given', () => {
    const a = salvoAim(1000, 0, 1, 1, () => 1);
    expect(a.yaw).toBeCloseTo(salvoAimSd(1000, 0, 1).yaw);
    expect(a.range).toBeCloseTo(salvoAimSd(1000, 0, 1).range);
  });
  it('the ripple walks from short to long, centred on the aim', () => {
    const w = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => rocketWalk(i, 8));
    for (let i = 1; i < w.length; i++) expect(w[i]).toBeGreaterThan(w[i - 1]);
    expect(w[0]).toBeCloseTo(-w[7]);
    expect(rocketWalk(0, 1)).toBe(0);
  });
  it('the sight\'s solution brings a rocket down on the target, diving fast or hovering', () => {
    for (const [D, h, sp] of [[1000, 60, 64], [1500, 30, 0], [600, 25, 40]]) {
      const p = { x: 0, y: h, z: 0 }, u = { x: 0, z: sp };
      const el = solveRocket(p, 0, u, D, 1.2, Math.atan2(1.2 - h, D));
      const q = { ...p }, v = { x: 0, y: Math.sin(el) * AMMO.s8.v0, z: Math.cos(el) * AMMO.s8.v0 + sp };
      while (q.z < D) stepRound(q, v, AMMO.s8, 0.005);
      expect(Math.abs(q.y - 1.2)).toBeLessThan(0.5);
    }
  });
});

describe('the Hind\'s chin gun', () => {
  it('a burst starts off the mark, more far off, flying fast, on lower difficulty; better the next', () => {
    const n = aimSlack('normal');
    expect(gunAimSd(1000, 0, n)).toBeGreaterThan(gunAimSd(400, 0, n));
    expect(gunAimSd(800, 50, n)).toBeGreaterThan(gunAimSd(800, 0, n));
    expect(gunAimSd(800, 0, aimSlack('easy'))).toBeGreaterThan(gunAimSd(800, 0, aimSlack('veteran')));
    expect(gunAimSd(800, 0, n, correct(1))).toBeLessThan(gunAimSd(800, 0, n));
  });
  it('the gunner walks his tracer onto the target, but never quite dead on', () => {
    expect(walkIn(0.01, 0)).toBeCloseTo(0.01);
    expect(walkIn(0.01, 0.5)).toBeLessThan(0.006);
    expect(walkIn(0.01, 5)).toBeCloseTo(0.0025, 4);
  });
  it('the stream spreads a few mils of its own', () => {
    expect(GUN_SPREAD * 0.58).toBeGreaterThan(0.003);
    expect(GUN_SPREAD * 0.58).toBeLessThan(0.007);
  });
});
