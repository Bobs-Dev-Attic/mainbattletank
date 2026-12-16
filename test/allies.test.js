import { describe, it, expect } from 'vitest';
import { driveColumn } from '../src/allies.js';
import { SPECS } from '../src/vehicle.js';

const unit = (x, z, i = 0) => ({ alive: true, roadI: i, st: { x, z }, dest: null });

describe('allied support', () => {
  it('drives a column along its road and halts it when the enemy is close ahead', () => {
    const road = [[0, 100], [0, 400]];
    const a = unit(0, 0), g = { units: [], say() {} };
    driveColumn(g, [a], road, {});
    expect(a.dest).toMatchObject({ x: 0, z: 100 });
    g.units = [{ side: 'red', alive: true, st: { x: 0, z: 200 } }];
    driveColumn(g, [a], road, {});
    expect(a.dest).toBe(null);
  });
  it('moves on to the next waypoint when one is reached', () => {
    const road = [[0, 10], [0, 400]];
    const a = unit(0, 0);
    driveColumn({ units: [], say() {} }, [a], road, {});
    expect(a.roadI).toBe(1);
  });
  it('gives the Humvee a turret to carry a gun', () => {
    expect(SPECS.humvee.turretRate).toBeGreaterThan(0);
  });
});
