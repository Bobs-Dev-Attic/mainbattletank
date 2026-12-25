import { describe, it, expect } from 'vitest';
import { flankPoint, boundStep, teamsOf, shouldBreak, RPG_STAND, FootTactics } from '../src/foottactics.js';

describe('infantry squad tactics', () => {
  it('works round to the tank’s flank, on the side the squad is on, a little behind square', () => {
    const tank = { x: 0, z: 0, heading: 0 }; // facing +z
    const p = flankPoint(tank, { x: 300, z: 300 }, RPG_STAND, Math.PI);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(RPG_STAND, 3);
    expect(p.x).toBeGreaterThan(150); // on the squad's side (+x)
    expect(p.z).toBeLessThan(0); // toward the rear
    const q = flankPoint(tank, { x: -50, z: 400 }, RPG_STAND, Math.PI);
    expect(q.x).toBeLessThan(-150);
  });
  it('closes in as it works round: no more than maxTurn off its bearing at a time', () => {
    const tank = { x: 0, z: 0, heading: 0 };
    const p = flankPoint(tank, { x: 0, z: 500 }, RPG_STAND, 0.9); // dead ahead of the tank
    const a = Math.atan2(p.x, p.z);
    expect(Math.abs(a)).toBeCloseTo(0.9, 3);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(RPG_STAND, 3);
  });
  it('rushes a bound’s length, no farther than the goal', () => {
    expect(boundStep({ x: 0, z: 0 }, { x: 100, z: 0 }, 20)).toEqual({ x: 20, z: 0 });
    expect(boundStep({ x: 0, z: 0 }, { x: 5, z: 0 }, 20)).toEqual({ x: 5, z: 0 });
  });
  it('keeps the machine gun in the base of fire and the RPGs in the manoeuvre team', () => {
    const men = [{ rpg: true }, { rpg: true }, { mg: true }, {}, {}, {}, {}];
    const { base, move } = teamsOf(men);
    expect(base).toContain(men[2]);
    expect(move).toContain(men[0]); expect(move).toContain(men[1]);
    expect(base.length + move.length).toBe(men.length);
    expect(base.filter((s) => !s.mg).length).toBeGreaterThan(0);
  });
  it('leaves someone behind to cover, even with no machine gun', () => {
    const men = [{ rpg: true }, {}, {}];
    const { base, move } = teamsOf(men);
    expect(base.length).toBeGreaterThan(0);
    expect(new Set([...base, ...move]).size).toBe(3);
  });
  it('breaks contact when shattered, or irregulars with a tank on them and no RPG', () => {
    expect(shouldBreak(0.6, false, false, 2)).toBe(true);
    expect(shouldBreak(0.2, true, true, 0)).toBe(true);
    expect(shouldBreak(0.2, true, true, 1)).toBe(false);
    expect(shouldBreak(0.2, false, true, 0)).toBe(false); // regulars stand
  });
  it('a squad in contact with a tank sends its RPG team round the flank and covers it', () => {
    const tank = { alive: true, st: { x: 0, z: 0, heading: 0 } };
    const man = (x, o = {}) => ({ alive: true, x, z: 400, supp: 0, mode: 'incover', target: tank, fallBack() {}, ...o });
    const men = [man(0, { rpg: true }), man(5, { rpg: true }), man(10, { mg: true }), man(15), man(20), man(25)];
    const q = { members: men, side: 'red' };
    for (const s of men) s.squad = q;
    const ft = new FootTactics({ soldiers: men });
    ft.update(1);
    expect(q.goal).toBeTruthy();
    expect(Math.abs(q.goal.x)).toBeGreaterThan(100); // off to a flank
    expect(men[2].order.kind).toBe('cover'); // the gun covers
    expect(men.some((s) => s.order && s.order.kind === 'bound' && s.rpg)).toBe(true);
  });
  it('a fallen RPG gunner’s launcher is fetched by the nearest rifleman', () => {
    const tank = { alive: true, st: { x: 0, z: 0, heading: 0 } };
    const dead = { alive: false, rpg: true, x: 0, z: 300 };
    const near = { alive: true, x: 4, z: 300, supp: 0, mode: 'incover', target: tank }, far = { alive: true, x: 30, z: 300, supp: 0, mode: 'incover', target: tank };
    const q = { members: [dead, near, far], side: 'red' };
    for (const s of q.members) s.squad = q;
    new FootTactics({ soldiers: q.members }).update(1);
    expect(near.order.kind).toBe('pickup');
    expect(near.order.body).toBe(dead);
  });
});
