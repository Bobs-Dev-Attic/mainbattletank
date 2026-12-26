import { describe, it, expect } from 'vitest';
import { AMMO, stepRound, flyTo, superElevation } from '../src/ballistics.js';
import { aimSlack, RPG, rpgLaySd, rpgRangeGuess, rpgLeadFactor, rpgWindYaw, rpgLoad } from '../src/marksman.js';

describe('the RPG-7 rocket', () => {
  const fly = (secs) => { const a = AMMO.rpg, p = { x: 0, y: 0, z: 0 }, v = { x: 0, y: 0, z: a.v0 }; for (let t = 0; t < secs; t += 0.004) stepRound(p, v, a, 0.004, t); return { z: p.z, s: Math.hypot(v.y, v.z) }; };
  it('leaves the tube slow, and its motor drives it to near 300 m/s', () => {
    expect(AMMO.rpg.v0).toBeLessThan(130);
    const f = fly(0.6);
    expect(f.s).toBeGreaterThan(270); expect(f.s).toBeLessThan(320);
  });
  it('takes about 1.2 s to go 300 m, and blows itself up some 900 m out', () => {
    const t = flyTo(AMMO.rpg, superElevation(AMMO.rpg, 300), 300).time;
    expect(t).toBeGreaterThan(1.05); expect(t).toBeLessThan(1.4);
    const z = fly(AMMO.rpg.life).z;
    expect(z).toBeGreaterThan(850); expect(z).toBeLessThan(1050);
  });
});

describe('an RPG gunner\'s aim', () => {
  const n = aimSlack('normal'), h = aimSlack('hard');
  it('holds worse on Normal than Hard, and worse under fire or wounded', () => {
    expect(rpgLaySd(n)).toBeGreaterThan(rpgLaySd(h));
    expect(rpgLaySd(n, 2)).toBeGreaterThan(rpgLaySd(n) * 1.5);
    expect(rpgLaySd(n, 0, true)).toBeGreaterThan(rpgLaySd(n));
  });
  it('guesses the range by eye, off by tens of metres at 300 m', () => {
    expect(rpgRangeGuess(300, n, 0)).toBe(300);
    expect(Math.abs(rpgRangeGuess(300, n, 1) - 300)).toBeGreaterThan(25);
    expect(rpgRangeGuess(300, n, -20)).toBeGreaterThanOrEqual(30);
  });
  it('leads a moving vehicle by eye, half off either way, never backwards', () => {
    expect(rpgLeadFactor(n, 0)).toBe(1);
    expect(Math.abs(rpgLeadFactor(n, 1) - 1)).toBeGreaterThan(0.3);
    expect(rpgLeadFactor(n, -10)).toBe(0);
  });
  it('the rocket turns into a crosswind, less what the gunner allows', () => {
    expect(rpgWindYaw(7)).toBeLessThan(0); // (wind to the right: it turns left, into it)
    expect(Math.abs(rpgWindYaw(7)) * 300).toBeGreaterThan(2); // metres off at 300 m
    expect(rpgWindYaw(7, 1)).toBeCloseTo(0);
    expect(Math.abs(rpgWindYaw(7, 0.5))).toBeLessThan(Math.abs(rpgWindYaw(7)));
  });
  it('a gunner carries two to four rockets', () => {
    expect(rpgLoad(0)).toBe(RPG.load[0]); expect(rpgLoad(0.999)).toBe(RPG.load[1]);
  });
});
