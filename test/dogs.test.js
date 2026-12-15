import { describe, it, expect } from 'vitest';
import { Dog } from '../src/dogs.js';

const game = (units) => ({ world: { scene: { add() {} } }, units, soldiers: [], blocked: () => false, time: 0, player: null });
const tank = (x, z, heading, speed) => ({ st: { x, z, heading, speed }, spec: { width: 3.6, length: 8 }, alive: true });

describe('wild dogs', () => {
  it('break across the path of a vehicle bearing down on them', () => {
    const g = game([tank(0, 0, 0, 14)]); // heading +z at 14 m/s
    const d = new Dog(g, 1.5, 20, { x: 0, z: 0 });
    d.dodge();
    expect(d.mode).toBe('bolt');
    expect(d.dest.x).toBeGreaterThan(6); // out to the side it was already on, well clear of the tracks
    expect(Math.abs(d.dest.z - 20)).toBeLessThan(4);
  });
  it('ignore one that is off to the side, behind, or standing', () => {
    for (const [x, z, sp] of [[15, 20, 14], [0, -30, 14], [0, 20, 0]]) {
      const d = new Dog(game([tank(0, 0, 0, sp)]), x, z, { x: 0, z: 0 });
      d.dodge();
      expect(d.mode).toBe('roam');
    }
  });
  it('see a faster vehicle from further off', () => {
    const slow = new Dog(game([tank(0, 0, 0, 3)]), 0, 25, { x: 0, z: 0 });
    const fast = new Dog(game([tank(0, 0, 0, 16)]), 0, 25, { x: 0, z: 0 });
    slow.dodge(); fast.dodge();
    expect(slow.mode).toBe('roam');
    expect(fast.mode).toBe('bolt');
  });
});
