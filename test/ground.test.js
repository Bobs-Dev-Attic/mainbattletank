import { describe, it, expect } from 'vitest';
import { surfaceKind, traction, markLife, SURFACES } from '../src/ground.js';
import { SPECS, createVehicle, drive } from '../src/vehicle.js';

const base = { flora: 'desert', road: 100, ny: 1, h: 0, town: false, wet: false, water: false };

describe('ground', () => {
  it('rain turns sand and dirt to mud; snow covers all but rock and water', () => {
    expect(surfaceKind({ ...base, rain: 1 })).toBe('wetsand');
    expect(surfaceKind({ ...base, rain: 1, town: true })).toBe('mud');
    expect(surfaceKind({ ...base, rain: 1, road: 2 })).toBe('road');
    expect(surfaceKind({ ...base, snow: true })).toBe('snow');
    expect(surfaceKind({ ...base, snow: true, road: 2 })).toBe('snow');
    expect(surfaceKind({ ...base, snow: true, ny: 0.7 })).toBe('rock');
    expect(surfaceKind({ ...base, snow: true, water: true })).toBe('mud');
    expect(SURFACES.snow.grip).toBeLessThan(SURFACES.packed.grip);
  });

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

describe('the bridges', () => {
  it('there are two, each carrying what is on it over the river, and letting what is under it keep to the bed', async () => {
    const T = await import('../src/terrain.js');
    T.setTerrain('hills');
    expect(T.bridges().length).toBe(2);
    for (const b of T.bridges()) {
      const L = T.riverLevel(b.z);
      expect(b.top - L).toBeGreaterThan(4);
      // on the deck, over the water
      expect(T.groundHeight(b.x, b.z0)).toBeCloseTo(b.top, 5);
      // under the arches, a boat's-eye view: the river bed
      expect(T.groundHeight(b.x, b.z0, L - 0.5)).toBeLessThan(L);
      // the ramps meet the ground within their length
      for (const sg of [-1, 1]) {
        const s = sg * (b.half + 70), x = b.x + b.dx * s, z = b.z0 + b.dz * s;
        expect(T.deckAt(b, s)).toBeLessThan(T.gridHeight(x, z));
      }
      // beside the bridge, just the ground
      expect(T.groundHeight(b.x, b.z0 + 20)).toBe(T.gridHeight(b.x, b.z0 + 20));
    }
  });
});

describe('the bridge is solid', () => {
  const setup = async () => {
    const T = await import('../src/terrain.js');
    const V = await import('../src/vehicle.js');
    T.setTerrain('hills');
    const b = T.bridges()[0];
    // a point by its place along the bridge (s) and across it (t), and headings along and across
    const at = (s, t) => [b.x + b.dx * s - b.dz * t, b.z0 + b.dz * s + b.dx * t];
    const along = Math.atan2(b.dx, b.dz), across = Math.atan2(b.dz, -b.dx); // across: toward -t
    const run = (kind, s, t, heading, secs, throttle = 0.5) => {
      const [x, z] = at(s, t);
      const st = V.createVehicle(V.SPECS[kind], x, z, heading, (px, pz) => T.groundHeight(px, pz));
      const ground = (px, pz) => T.groundHeight(px, pz, st.y);
      let blocked = 0;
      for (let i = 0; i < secs * 20; i++) { V.drive(st, { throttle, steer: 0 }, 0.05, ground); if (st.blocked) blocked++; }
      return { st, blocked, local: T.bridgeLocal(b, st.x, st.z) };
    };
    return { run, along, across };
  };

  it('stops a tank driven at the high side of a ramp', async () => {
    const { run, across } = await setup();
    const r = run('abrams', -35, 14, across, 8);
    expect(r.blocked).toBeGreaterThan(20);
    expect(r.st.over).toBeFalsy();
    expect(r.local.t).toBeGreaterThan(4.5); // still beside it
  });

  it('stops a tank at the parapet, and one in the river at a pier, but lets it through an arch', async () => {
    const { run, along, across } = await setup();
    expect(run('abrams', -5, 0, along + 0.5, 6).local.t).toBeGreaterThan(-4.5);
    expect(run('abrams', -8.8, 20, across, 12, 0.3).local.t).toBeGreaterThan(4.5);
    expect(run('abrams', 0, 20, across, 12, 0.3).local.t).toBeLessThan(-4.5);
  });

  it('rolls a tank over that slides a track off the ramp edge, or rides one up it', async () => {
    const { run, along } = await setup();
    expect(run('abrams', -56, -2.5, along + 0.08, 8).st.over).toBeTruthy();
    const up = run('abrams', -62, 5.5, along + 0.06, 10).st;
    expect(up.over).toBeTruthy();
    expect(Math.abs(up.roll)).toBeCloseTo(Math.PI / 2, 2); // on its side
  });

  it('does not roll a tank over driving across a steep hillside', async () => {
    const V = await import('../src/vehicle.js');
    const slope = 0.6; // about 34°, rising to the tank's left
    const ground = (x) => x * Math.tan(slope);
    const st = V.createVehicle(V.SPECS.abrams, 0, 0, 0, ground);
    for (let i = 0; i < 400; i++) V.drive(st, { throttle: 1, steer: i < 200 ? 0.3 : -0.3 }, 0.05, ground);
    expect(st.over).toBeFalsy();
  });
});
