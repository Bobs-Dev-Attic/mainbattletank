import { describe, it, expect } from 'vitest';
import { edgeSpot, hideSpot, facingEdge, nextSlide, rpgGoodShot, aspectTo, roofLocal, INSET, BACK } from '../src/rooftactics.js';
import { inFootprint } from '../src/world.js';

const house = { x: 100, z: 50, hw: 5, hd: 4, rot: 0.6 };

describe('rooftop tactics', () => {
  it('fires from the edge facing the threat, and hides back from it, both on the roof', () => {
    for (const [tx, tz] of [[400, 50], [100, 400], [-200, -100], [100, -300]]) {
      for (const sl of [-1, -0.3, 0, 0.8]) {
        for (const alt of [false, true]) {
        const e = edgeSpot(house, tx, tz, sl, alt), h = hideSpot(house, tx, tz, sl, alt);
        expect(inFootprint(house, e.x, e.z, -0.4)).toBe(true);
        expect(inFootprint(house, h.x, h.z, -0.4)).toBe(true);
        // the firing spot is nearer the threat than the hide
        expect(Math.hypot(tx - e.x, tz - e.z)).toBeLessThan(Math.hypot(tx - h.x, tz - h.z));
        }
      }
    }
  });
  it('stands INSET in from the facing edge, and hides BACK behind it', () => {
    const tx = 1000 * Math.cos(0.6) + 100, tz = -1000 * Math.sin(0.6) + 50; // straight out along the house's +x
    const f = facingEdge(house, tx, tz);
    expect(f.axis).toBe('x'); expect(f.sign).toBe(1);
    const e = roofLocal(house, ...Object.values(edgeSpot(house, tx, tz, 0)));
    const h = roofLocal(house, ...Object.values(hideSpot(house, tx, tz, 0)));
    expect(e.lx).toBeCloseTo(house.hw - INSET, 5);
    expect(e.lx - h.lx).toBeCloseTo(BACK, 5);
  });
  it('never comes up twice in the same place', () => {
    for (let k = 0; k < 50; k++) {
      const last = (k / 25) - 1, r = (k * 0.37) % 1;
      const n = nextSlide(last, r);
      expect(Math.abs(n - last)).toBeGreaterThanOrEqual(0.89);
      expect(Math.abs(n)).toBeLessThanOrEqual(1);
    }
  });
  it('an RPG waits for a close shot, a shot at the rear, or too long a wait', () => {
    expect(rpgGoodShot(300, 0.2, 0)).toBe(false); // coming head on, still a way off
    expect(rpgGoodShot(180, 0.2, 0)).toBe(true); // close: down on its top
    expect(rpgGoodShot(300, 2.8, 0)).toBe(true); // its back to him
    expect(rpgGoodShot(300, 0.2, 45)).toBe(true); // waited long enough
    expect(rpgGoodShot(500, 3, 99)).toBe(false); // out of range whatever
  });
  it('measures the aspect: 0 in front, π behind', () => {
    expect(aspectTo(0, 0, 0, 0, 100)).toBeCloseTo(0, 5);
    expect(aspectTo(0, 0, 0, 0, -100)).toBeCloseTo(Math.PI, 5);
    expect(aspectTo(0, 0, 0, 100, 0)).toBeCloseTo(Math.PI / 2, 5);
  });
});
