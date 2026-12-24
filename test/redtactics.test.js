import { describe, it, expect } from 'vitest';
import { angledHeading, needsTurn, boundingPhase, weaveOffset, weavePoint, BOUND, ANGLE, WEAVE } from '../src/redtactics.js';

describe('the enemy tanks angle their hulls', () => {
  it('holds the front toward the target, turned off the line to its own side', () => {
    expect(angledHeading(0, 1)).toBeCloseTo(ANGLE);
    expect(angledHeading(0, -1)).toBeCloseTo(-ANGLE);
    // across the back of the circle it wraps, not spins
    expect(Math.abs(angledHeading(Math.PI, 1))).toBeLessThanOrEqual(Math.PI);
  });

  it('only turns when the hull is well off it', () => {
    expect(needsTurn(0.4, 0.42)).toBe(false);
    expect(needsTurn(-0.3, 0.42)).toBe(true);
    expect(needsTurn(Math.PI - 0.05, -Math.PI + 0.05)).toBe(false); // the same way, either side of ±π
  });
});

describe('bounding overwatch', () => {
  it('has one half moving while the other covers, and swaps them', () => {
    for (const t of [1, BOUND + 1, 2 * BOUND + 1]) expect(boundingPhase(0, t)).not.toBe(boundingPhase(1, t));
    expect(boundingPhase(0, 1)).not.toBe(boundingPhase(0, BOUND + 1));
  });
});

describe('weaving under fire', () => {
  it('swings to both sides of the line, never further than the weave', () => {
    const offs = Array.from({ length: 200 }, (_, i) => weaveOffset(i * 0.1, 0));
    expect(Math.max(...offs)).toBeGreaterThan(WEAVE.amp * 0.9);
    expect(Math.min(...offs)).toBeLessThan(-WEAVE.amp * 0.9);
    expect(Math.max(...offs.map(Math.abs))).toBeLessThanOrEqual(WEAVE.amp);
  });

  it('steers for a point a little ahead, off to the side of the line', () => {
    const p = weavePoint(0, 0, 0, 500, 10); // heading +z, offset to the right (-x)
    expect(p.z).toBeCloseTo(60);
    expect(Math.abs(p.x)).toBeCloseTo(10);
    const near = weavePoint(0, 0, 0, 20, 0); // the goal nearer than the look ahead
    expect(near.z).toBeCloseTo(20);
  });
});
