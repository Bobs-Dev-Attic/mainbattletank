import { describe, it, expect } from 'vitest';
import { standRing, kept, blockHeight } from '../src/landmarks.js';

describe('city landmarks', () => {
  it('rings the pitch with stands and leaves a way in toward the gate', () => {
    const gate = -0.39, ring = standRing(0, 0, 72, 56, 22, gate);
    expect(ring.length).toBe(21);
    // nothing stands on the bearing of the gate
    const near = ring.map((s) => Math.abs(Math.atan2(Math.sin(s.phi - gate), Math.cos(s.phi - gate))));
    expect(Math.min(...near)).toBeGreaterThan(0.1);
    // each faces out from the middle: its local +z (sin rot, cos rot) points away from the centre
    for (const s of ring) expect(Math.sin(s.rot) * s.x + Math.cos(s.rot) * s.z).toBeGreaterThan(0);
  });

  it('keeps the houses out of a big building\'s ground', () => {
    const k = [{ x: 100, z: 50, hw: 20, hd: 10, rot: Math.PI / 2 }];
    expect(kept(k, 100, 50)).toBe(true);
    expect(kept(k, 100, 65)).toBe(true); // turned a quarter: long the other way
    expect(kept(k, 115, 50)).toBe(false);
    expect(kept(k, 115, 50, 6)).toBe(true);
  });

  it('builds storeys about 3.4 m apart', () => {
    expect(blockHeight(1)).toBeCloseTo(4.4);
    expect(blockHeight(8) - blockHeight(7)).toBeCloseTo(3.4);
  });
});
