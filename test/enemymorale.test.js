import { describe, it, expect } from 'vitest';
import { EnemyMorale, moraleBand } from '../src/enemymorale.js';

const game = (terrain) => ({ world: { T: { terrain } }, units: [], hinds: [], soldiers: [], running: true, time: 0, missionKey: 'x', radioCall() {}, seen: () => true });
const tank = () => ({ st: { x: 0, z: 0 }, kind: 'enemyTank', side: 'red', alive: true });

describe('enemy morale', () => {
  it('starts from what the theatre fields', () => {
    expect(new EnemyMorale(game('highlands')).m).toBeGreaterThan(new EnemyMorale(game('desert')).m);
  });
  it('drops with losses, more for tanks, more as the force shrinks', () => {
    const g = game('hills'), e = new EnemyMorale(g);
    g.units.push(tank(), tank(), tank());
    for (let i = 0; i < 20; i++) g.soldiers.push({ side: 'red', alive: true });
    const m0 = e.m;
    e.loss({ kind: 'soldier' });
    const m1 = e.m;
    e.loss(tank());
    const manyLeft = m1 - e.m;
    expect(m0 - m1).toBeLessThan(manyLeft);
    g.units.length = 0; g.soldiers.length = 2;
    const m2 = e.m;
    e.loss(tank());
    expect(m2 - e.m).toBeGreaterThan(manyLeft);
  });
  it('steadies when left alone, but not past what its strength allows', () => {
    const g = game('hills'), e = new EnemyMorale(g);
    g.units.push(tank(), tank());
    e.update(0.1);
    g.units.pop();
    e.m = 0.1;
    for (let i = 0; i < 2000; i++) e.update(0.5);
    expect(e.m).toBeGreaterThan(0.3);
    expect(e.m).toBeLessThan(e.base);
  });
  it('names the bands', () => {
    expect(moraleBand(0.8)).toBe('STEADY');
    expect(moraleBand(0.5)).toBe('SHAKEN');
    expect(moraleBand(0.3)).toBe('WAVERING');
    expect(moraleBand(0.1)).toBe('BROKEN');
  });
});
