import { describe, it, expect } from 'vitest';
import { footPath, clearWalk, awayFrom, dangerAt } from '../src/footpath.js';

// a wall 20 m long across the way, from x -10 to 10 at z 0 (half a metre thick)
const wall = (x, z, r = 0.3) => Math.abs(z) < 0.5 + r && Math.abs(x) < 10 + r;

describe('finding the way round on foot', () => {
  it('walks straight when nothing is in the way', () => {
    expect(clearWalk(wall, -20, -5, -20, 5)).toBe(true);
    expect(clearWalk(wall, 0, -5, 0, 5)).toBe(false);
  });

  it('goes round the end of a wall, never through it, and ends at the goal', () => {
    const pts = footPath(wall, 0, -5, 0, 5);
    expect(pts).not.toBeNull();
    expect(pts[pts.length - 1]).toEqual({ x: 0, z: 5 });
    let ox = 0, oz = -5;
    for (const p of pts) { expect(clearWalk(wall, ox, oz, p.x, p.z, 0.25)).toBe(true); ox = p.x; oz = p.z; }
    expect(pts.some((p) => Math.abs(p.x) >= 10)).toBe(true); // out past an end
  });

  it('gives up on a goal inside a closed yard', () => {
    const yard = (x, z, r = 0.3) => (Math.abs(x) < 6 + r && Math.abs(z) < 6 + r) && !(Math.abs(x) < 5 - r && Math.abs(z) < 5 - r);
    expect(footPath(yard, 20, 20, 0, 0)).toBeNull();
  });
});

describe('running from the shelling', () => {
  it('runs away from a fresh blast, and forgets an old one', () => {
    const a = awayFrom(0, 0, null, [{ x: 10, z: 0, t: 100, r: 10 }], 101);
    expect(a.x).toBeLessThan(-0.9);
    expect(awayFrom(0, 0, null, [{ x: 10, z: 0, t: 0, r: 10 }], 101)).toBeNull();
  });

  it('weighs a close blast over the threat further off', () => {
    const a = awayFrom(0, 0, { x: 0, z: -100 }, [{ x: 0, z: 6, t: 10, r: 10 }], 10.5);
    expect(a.z).toBeLessThan(0); // back toward the far threat, away from the shell beside them
  });

  it('marks the ground round a recent blast as dangerous', () => {
    const D = [{ x: 0, z: 0, t: 5, r: 10 }];
    expect(dangerAt(2, 0, D, 6)).toBeGreaterThan(dangerAt(40, 0, D, 6));
    expect(dangerAt(2, 0, D, 60)).toBe(0);
  });
});
