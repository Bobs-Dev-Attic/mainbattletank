import { describe, it, expect } from 'vitest';
import { openings, chooseExit, wallPoint } from '../src/egress.js';

// a two-storey house 10 x 8, unturned, door on +z (the side toward +z), windows front and back
const house = () => ({
  x: 0, z: 0, hw: 5, hd: 4, rot: 0, h: 6, y: -0.3,
  plan: { roofY: 6, storeys: 2, door: { a: 1, w: 1, h: 2 }, wins: [
    { side: '+z', a: -3, y: 1.6, w: 0.8, h: 0.9 }, { side: '-z', a: -3, y: 1.6, w: 0.8, h: 0.9 },
    { side: '-z', a: 2, y: 4.2, w: 0.8, h: 0.9 },
  ] },
});
const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };

describe('egress', () => {
  it('puts the door and windows on the walls, facing out', () => {
    const ops = openings(house(), 0);
    const door = ops.find((p) => p.kind === 'door');
    expect(door).toMatchObject({ x: 1, z: 4, ox: 0, oz: 1, sill: 0 });
    const back = ops.filter((p) => p.kind === 'window' && p.oz < 0);
    expect(back.map((p) => p.z)).toEqual([-4, -4]);
    expect(back[0].sill).toBeCloseTo(-0.3 + 1.6 - 0.45);
    expect(back[1].sill).toBeGreaterThan(2.2); // upstairs
  });

  it('turns with the house', () => {
    const b = { ...house(), rot: Math.PI / 2 };
    const p = wallPoint(b, '+z', 0);
    expect(p.x).toBeCloseTo(4); expect(p.z).toBeCloseTo(0); expect(p.ox).toBeCloseTo(1);
  });

  it('mostly uses the door when the danger is behind the house', () => {
    const e = chooseExit(house(), { x: 0, z: -100 }, { rnd: seq(0.5) });
    expect(e.kind).toBe('door');
  });

  it('climbs out of a back window when the door faces the guns', () => {
    const e = chooseExit(house(), { x: 0, z: 100 }, { rnd: seq(0.1, 0.9, 0) });
    expect(e.kind).toBe('window');
    expect(e.oz).toBe(-1);
    expect(e.sill).toBeLessThan(2.2); // the low one, not a jump, when it isn't desperate
  });

  it('jumps from upstairs only when it is bad, and the door is blocked', () => {
    const clear = (x, z) => z < 0; // nothing clear in front
    const picks = new Set();
    for (const r of [0, 0.2, 0.5, 0.9]) {
      const e = chooseExit(house(), { x: 0, z: 100 }, { clear, burning: true, rnd: seq(r, r, 0) });
      picks.add(e.kind + (e.sill >= 2.2 ? ':high' : ':low'));
    }
    expect(picks.has('door:low')).toBe(false);
    expect(picks.has('window:high')).toBe(true);
  });

  it('has no way out with nothing clear, or no plan', () => {
    expect(chooseExit(house(), null, { clear: () => false })).toBe(null);
    expect(openings({ x: 0, z: 0, hw: 2, hd: 2 })).toEqual([]);
  });
});
