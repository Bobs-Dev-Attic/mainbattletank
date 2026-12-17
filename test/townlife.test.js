import { describe, it, expect } from 'vitest';
import { TownLife } from '../src/townlife.js';

const house = (x, z) => ({ x, z, hw: 4, hd: 3, rot: 0, alive: true, folk: 3, door: null });
const fakeGame = (houses, blocked = () => false) => ({ time: 0, blocked, world: { buildings: houses }, soldiers: [] });

describe('town life', () => {
  it('puts a house door outside its walls, on open ground', () => {
    const t = new TownLife(fakeGame([]));
    const b = house(10, 20);
    const d = t.door(b);
    expect(d).toBeTruthy();
    const lx = Math.abs(d.x - b.x), lz = Math.abs(d.z - b.z);
    expect(lx > b.hw || lz > b.hd).toBe(true);
    expect(t.door(b)).toBe(d); // worked out once
  });

  it('gives a house with no open side no door', () => {
    const t = new TownLife(fakeGame([], () => true));
    expect(t.door(house(0, 0))).toBe(false);
  });

  it('finds the nearest house with a door within reach', () => {
    const a = house(0, 0), b = house(30, 0), g = fakeGame([a, b]);
    const t = new TownLife(g);
    t.houses = [a, b];
    expect(t.nearest(26, 0, 25)).toBe(b);
    expect(t.nearest(200, 0, 25)).toBe(null);
  });

  it('hears shooting only near the houses', () => {
    const g = fakeGame([]), t = new TownLife(g);
    t.houses = [house(0, 0)];
    g.time = 50; t.noise({ x: 900, z: 0 });
    expect(t.alarm).toBeLessThan(0);
    t.noise({ x: 100, z: 50 });
    expect(t.alarm).toBe(50);
  });
});
