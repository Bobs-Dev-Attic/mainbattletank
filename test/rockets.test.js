import { describe, it, expect } from 'vitest';
import { salvoAimSd, salvoAim, rocketWalk, correct, aimSlack, ROCKET_SPREAD, GUN_SPREAD, gunAimSd, walkIn, TECH_GUNS, techAimSd, gunnerHitChance, IFV_GUN, rangeGuessSd, ifvLaySd, TANK_GUN, tankLaySd, tankLeadSd, acquireTime, hitChance } from '../src/marksman.js';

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

describe('a technical\'s gun', () => {
  const n = aimSlack('normal');
  it('a burst from a moving truck starts far wider than from a halted one', () => {
    for (const k of ['hmg', 'zu23']) expect(techAimSd(600, 10, n, 1, TECH_GUNS[k].rock)).toBeGreaterThan(techAimSd(600, 0, n, 1, TECH_GUNS[k].rock) * 2);
    expect(techAimSd(1000, 0, n, 1, 0.0009)).toBeGreaterThan(techAimSd(400, 0, n, 1, 0.0009));
    expect(techAimSd(600, 0, aimSlack('easy'), 1, 0.0009)).toBeGreaterThan(techAimSd(600, 0, aimSlack('hard'), 1, 0.0009));
  });
  it('short bursts, a belt, then a long reload; the DShK climbs more than the heavy ZU mount', () => {
    for (const k of ['hmg', 'zu23']) {
      const W = TECH_GUNS[k];
      expect(W.burst[1] * W.traced).toBeLessThan(W.belt);
      expect(W.reload[0]).toBeGreaterThan(W.gap[1] * 3);
    }
    expect(TECH_GUNS.hmg.climb).toBeGreaterThan(TECH_GUNS.zu23.climb);
    expect(TECH_GUNS.hmg.belt).toBe(50);
  });
  it('a bigger hit is likelier to get the man on the gun', () => {
    expect(gunnerHitChance(10)).toBeLessThan(gunnerHitChance(40));
    expect(gunnerHitChance(1000)).toBeLessThan(1);
  });
});

describe('an enemy IFV\'s cannon', () => {
  const n = aimSlack('normal');
  it('two belts, armour-piercing the smaller; short slow bursts at armour, faster ones close in', () => {
    expect(IFV_GUN.ap.rounds + IFV_GUN.he.rounds).toBe(500);
    expect(IFV_GUN.ap.rounds).toBeLessThan(IFV_GUN.he.rounds);
    expect(IFV_GUN.slow.burst[1]).toBeLessThanOrEqual(5);
    expect(IFV_GUN.fast.rof).toBeGreaterThan(IFV_GUN.slow.rof);
  });
  it('the range is a guess: worse far off, better each burst', () => {
    expect(rangeGuessSd(1500, n)).toBeGreaterThan(rangeGuessSd(500, n));
    expect(rangeGuessSd(1000, n, correct(1))).toBeLessThan(rangeGuessSd(1000, n));
    expect(rangeGuessSd(1000, n)).toBeLessThan(0.2);
  });
  it('a steady lay halted, a poor one on the move', () => {
    expect(ifvLaySd(8, n)).toBeGreaterThan(ifvLaySd(0, n) * 3);
  });
});

describe('an enemy tank\'s main gun', () => {
  const n = aimSlack('normal'), h = aimSlack('hard');
  // a normal draw: the chance it lands within w/2 of centre, by sd s (for a quick hit estimate)
  const within = (half, s) => { const z = half / (s * Math.SQRT2); const t = 1 / (1 + 0.3275911 * z); return 1 - t * Math.exp(-z * z) * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))); };
  const pHit = (d, slack) => { const s = tankLaySd(d, 0, slack) * d; return within(1.8, s) * within(1.15, s * 0.8); };
  it('a 22-round carousel, then the racks by hand, slowly', () => {
    expect(TANK_GUN.carousel.ap + TANK_GUN.carousel.he).toBe(22);
    expect(TANK_GUN.byHand[0]).toBeGreaterThan(TANK_GUN.load[1] * 2);
  });
  it('a first round at a still tank: likelier than not at 1 km on Hard, seldom at 2 km on Normal', () => {
    expect(pHit(1000, h)).toBeGreaterThan(0.55);
    expect(pHit(1000, n)).toBeGreaterThan(0.35); expect(pHit(1000, n)).toBeLessThan(0.65);
    expect(pHit(2000, n)).toBeLessThan(0.2);
    expect(pHit(2000, h)).toBeGreaterThan(pHit(2000, n));
    expect(hitChance(0, 1000)).toBe(1); // (the old helper still holds)
  });
  it('his lead on a crossing tank is a guess, worse for the slow HE than the dart', () => {
    expect(tankLeadSd(10, 1700, n)).toBeGreaterThan(0.001);
    expect(tankLeadSd(10, 850, n)).toBeGreaterThan(tankLeadSd(10, 1700, n));
    expect(tankLeadSd(0, 1700, n)).toBe(0);
  });
  it('the move spoils his lay; a T-72 crew takes a while to get its first round off', () => {
    expect(tankLaySd(1000, 8, n)).toBeGreaterThan(tankLaySd(1000, 0, n) * 2);
    expect(acquireTime(n, 0)).toBeGreaterThan(4); expect(acquireTime(h, 1)).toBeLessThanOrEqual(8);
  });
});
