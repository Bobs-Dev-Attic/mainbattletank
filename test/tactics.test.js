import { describe, it, expect } from 'vitest';
import { flankBonus, fireShare } from '../src/tactics.js';

const tank = (x, z, heading, kind = 'enemyTank') => ({ kind, alive: true, st: { x, z, heading }, ai: {} });

describe('firing positions off the enemy front', () => {
  it('scores a position off the flank or behind above one in front of the hull', () => {
    const e = tank(0, 0, 0); // facing +z
    const th = { unit: e, x: 0, z: 0 };
    const front = flankBonus(th, 0, 800), side = flankBonus(th, 800, 0), rear = flankBonus(th, 0, -800);
    expect(front).toBe(0);
    expect(side).toBeGreaterThan(front);
    expect(rear).toBeGreaterThan(side);
  });

  it('gives nothing against a soldier or a bare point', () => {
    expect(flankBonus({ x: 0, z: 0 }, 100, 0)).toBe(0);
    expect(flankBonus({ unit: { kind: 'truck', st: { x: 0, z: 0, heading: 0 } } }, 100, 0)).toBe(0);
  });
});

describe('the platoon spreads its fire', () => {
  // the leader at the origin facing +z; its right is -x (as the formations have it)
  const lead = tank(0, 0, 0, 'abrams');
  const right = tank(-40, -35, 0, 'abrams'), left = tank(40, -35, 0, 'abrams');
  const g = { player: lead, squad: { members: [lead, right, left] } };
  const onRight = tank(-300, 1500, Math.PI), onLeft = tank(300, 1500, Math.PI);

  it('each wingman prefers the targets on its own side of the line', () => {
    expect(fireShare(right, onRight, g)).toBeLessThan(fireShare(right, onLeft, g));
    expect(fireShare(left, onLeft, g)).toBeLessThan(fireShare(left, onRight, g));
  });

  it('a target another tank already has is worth less', () => {
    const free = fireShare(right, onRight, g);
    left.ai.target = onRight;
    expect(fireShare(right, onRight, g)).toBeGreaterThan(free);
    left.ai.target = null;
  });
});
