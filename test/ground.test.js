import { describe, it, expect } from 'vitest';
import { surfaceKind, traction, markLife, SURFACES } from '../src/ground.js';
import { SPECS, createVehicle, drive } from '../src/vehicle.js';

const base = { flora: 'desert', road: 100, ny: 1, h: 0, town: false, wet: false, water: false };

describe('ground', () => {
  it('tells the surfaces apart', () => {
    expect(surfaceKind(base)).toBe('sand');
    expect(surfaceKind({ ...base, road: 2 })).toBe('road');
    expect(surfaceKind({ ...base, ny: 0.7 })).toBe('rock');
    expect(surfaceKind({ ...base, town: true })).toBe('packed');
    expect(surfaceKind({ ...base, flora: 'coast', wet: true })).toBe('wetsand');
    expect(surfaceKind({ ...base, flora: 'forest' })).toBe('grass');
    expect(surfaceKind({ ...base, flora: 'forest', water: true })).toBe('mud');
  });

  it('gives wheels less grip than tracks on soft ground, and the same on a road', () => {
    expect(traction('mud', true).grip).toBeLessThan(traction('mud').grip);
    expect(traction('road', true)).toEqual(traction('road'));
    for (const s of Object.values(SURFACES)) expect(s.grip).toBeGreaterThan(0);
  });

  it('lets a sandstorm drift over prints in sand, and keeps them otherwise', () => {
    expect(markLife('sand')).toBe(0);
    expect(markLife('sand', 1)).toBeGreaterThan(0);
    expect(markLife('mud', 1)).toBe(0);
  });

  it('is slower to get going and slower at the top in mud than on a road', () => {
    const run = (kind) => {
      const flat = () => 0;
      const st = createVehicle(SPECS.abrams, 0, 0, 0, flat);
      Object.assign(st, traction(kind));
      let at10 = null;
      for (let t = 0; t < 40; t += 1 / 60) {
        drive(st, { throttle: 1, steer: 0 }, 1 / 60, flat);
        if (at10 === null && st.speed > 10) at10 = t;
      }
      return { at10, top: st.speed };
    };
    const road = run('road'), mud = run('mud');
    expect(mud.at10).toBeGreaterThan(road.at10);
    expect(mud.top).toBeLessThan(road.top * 0.75);
  });
});

describe('the river', () => {
  it('runs shallow over the fords and deeper between them', async () => {
    const T = await import('../src/terrain.js');
    T.setTerrain('hills');
    const depth = (z) => T.riverLevel(z) - T.groundHeight(T.riverX(z), z);
    for (const z of T.FORDS) expect(depth(z)).toBeLessThan(1);
    for (const z of [-1030, -540, 30, 545, 1040]) { expect(depth(z)).toBeGreaterThan(1); expect(depth(z)).toBeLessThan(2.2); }
    expect(surfaceKind({ ...base, flora: 'forest', water: true, ford: true })).toBe('gravel');
  });
});
