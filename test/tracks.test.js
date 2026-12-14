import { describe, it, expect } from 'vitest';
import { beltPath, beltPoint, gearLoop, RUNNING_GEAR as RG, linkAngle } from '../src/tracks.js';

const rest = () => RG.road.map((w) => w.y);

describe('track belt', () => {
  it('wraps the running gear in a closed loop of sensible length', () => {
    const p = beltPath(gearLoop(RG, rest()));
    // roughly twice the hull's length plus the ends
    expect(p.length).toBeGreaterThan(13.5);
    expect(p.length).toBeLessThan(16.5);
    expect(p.concave.length).toBe(0);
  });

  it('is continuous: neighbouring points along it are close together', () => {
    const p = beltPath(gearLoop(RG, rest()));
    const a = {}, b = {};
    for (let s = 0; s < p.length; s += 0.05) {
      beltPoint(p, s, a); beltPoint(p, s + 0.05, b);
      expect(Math.hypot(b.z - a.z, b.y - a.y)).toBeLessThan(0.051);
      expect(Math.hypot(a.tz, a.ty)).toBeCloseTo(1, 6);
    }
  });

  it('runs along the bottom of the road wheels, under their rims', () => {
    const p = beltPath(gearLoop(RG, rest()));
    const pt = {};
    // find the belt's lowest point near the middle road wheel
    let low = 9;
    for (let s = 0; s < p.length; s += 0.01) { beltPoint(p, s, pt); if (Math.abs(pt.z - 0.08) < 0.05) low = Math.min(low, pt.y); }
    expect(low).toBeCloseTo(0.4 - 0.32, 2);
  });

  it('runs rearward along the bottom and forward along the top', () => {
    const p = beltPath(gearLoop(RG, rest()));
    const pt = {};
    for (let s = 0; s < p.length; s += 0.02) {
      beltPoint(p, s, pt);
      if (pt.y < 0.1 && Math.abs(pt.z) < 2) expect(pt.tz).toBeLessThan(-0.95);
      if (pt.y > 1.1 && Math.abs(pt.z) < 1) expect(pt.tz).toBeGreaterThan(0.95);
    }
  });

  it('passes under a road wheel pushed up inside the loop without a gap', () => {
    const y = rest();
    y[3] += 0.22; // the middle wheel up on a rock
    const p = beltPath(gearLoop(RG, y));
    const a = {}, b = {};
    for (let s = 0; s < p.length; s += 0.05) {
      beltPoint(p, s, a); beltPoint(p, s + 0.05, b);
      expect(Math.hypot(b.z - a.z, b.y - a.y)).toBeLessThan(0.051);
    }
  });

  it('turns a link so its +y faces out of the belt', () => {
    // along the bottom, running rearward, the outside is down: a half turn
    expect(Math.abs(linkAngle(-1, 0))).toBeCloseTo(Math.PI, 6);
    expect(linkAngle(1, 0)).toBeCloseTo(0, 6);
  });
});
