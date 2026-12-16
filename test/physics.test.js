import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { initPhysics, Physics } from '../src/physics.js';
import { groundHeight } from '../src/terrain.js';
import { propBlocks } from '../src/world.js';

// a one-storey house in the town (the plan as world.js gives it): 10 × 8 m, 3.4 m high
function house(o = {}) {
  const x = 40, z = 30, h = o.h || 3.4;
  const plan = {
    roofY: h, parapet: 0.4, storeys: h > 5 ? 2 : 1, roof: 'flat', roofCol: '#9c8462',
    door: { a: 1, w: 1.1, h: 2.1 },
    wins: [{ side: '+z', a: -3.5, y: 2, w: 0.8, h: 0.8 }, { side: '-z', a: -3.5, y: 2, w: 0.8, h: 0.8 }, { side: '-z', a: 2.5, y: 2, w: 0.8, h: 0.8 }],
  };
  const mesh = new THREE.Object3D();
  return { x, z, hw: 5, hd: 4, rot: 0.3, h, hp: 900, alive: true, y: groundHeight(x, z) - 0.3, color: '#cdb48a', brick: true, mesh, plan };
}

const host = () => ({ glass: 0, roofs: 0, holes: 0, chunks: 0, glassBreaks() { this.glass++; }, roofFalls() { this.roofs++; }, roofHole() { this.holes++; }, chunk() { this.chunks++; } });
const settle = (ph, s = 3) => { for (let t = 0; t < s * 60; t++) ph.update(1 / 60, []); };

describe('houses built from parts', () => {
  beforeAll(async () => { expect(await initPhysics()).toBe(true); });

  it('builds walls round the openings, glass, a door and a roof, in place of the solid', () => {
    const ph = new Physics(new THREE.Scene(), 'medium');
    const b = house();
    const H = ph.convertHouse(b);
    expect(b.alive).toBe(false);
    expect(b.mesh.visible).toBe(false);
    expect(b.roofUp).toBe(true);
    expect(H.parts.filter((p) => p.kind === 'glass')).toHaveLength(3);
    expect(H.parts.filter((p) => p.kind === 'door')).toHaveLength(1);
    expect(H.roof.length).toBeGreaterThan(3);
    // every section stands within the footprint, up to the parapet
    for (const sg of H.segs) {
      expect(sg.a1).toBeGreaterThan(sg.a0);
      expect(sg.y1).toBeCloseTo(3.8, 5);
    }
    // the sections of the front run end to end along it
    const front = H.segs.filter((s) => s.side === '+z').sort((p, q) => p.a0 - q.a0);
    expect(front[0].a0).toBeCloseTo(-5, 5);
    expect(front[front.length - 1].a1).toBeCloseTo(5, 5);
    for (let i = 1; i < front.length; i++) expect(front[i].a0).toBeCloseTo(front[i - 1].a1, 5);
    // a round fired at the house strikes a part of it (once the world has stepped)
    ph.update(1 / 60, []);
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const at = (lx, ly, lz) => ({ x: b.x + lx * c + lz * s, y: b.y + ly, z: b.z - lx * s + lz * c });
    const hit = ph.castRay(at(-2, 1.5, 12), at(-2, 1.5, 0));
    expect(hit && hit.brick.kind).toBe('panel');
    expect(ph.castRay(at(-3.5, 2, 12), at(-3.5, 2, 0)).brick.kind).toBe('glass');
  });

  it('a shell knocks a hole in a wall and breaks the glass near it; the roof holds', () => {
    const ph = new Physics(new THREE.Scene(), 'medium');
    ph.host = host();
    const b = house(), H = ph.convertHouse(b);
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const P = new THREE.Vector3(b.x + -3 * c + 4 * s, b.y + 1.8, b.z - -3 * s + 4 * c);
    ph.blast(P, 1.6, 8);
    expect(H.segs.some((sg) => sg.state === 'bricks')).toBe(true);
    expect(ph.active.length).toBeGreaterThan(5);
    expect(ph.host.glass).toBeGreaterThan(0);
    settle(ph);
    expect(b.roofUp).toBe(true);
    expect(ph.host.roofs).toBe(0);
  });

  it('knock out enough of the walls and the roof falls in', () => {
    const ph = new Physics(new THREE.Scene(), 'medium');
    ph.host = host();
    const b = house(), H = ph.convertHouse(b);
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    for (const lx of [-4, -1.5, 1, 3.5]) ph.blast(new THREE.Vector3(b.x + lx * c + 4 * s, b.y + 1.5, b.z - lx * s + 4 * c), 2.4, 10);
    settle(ph, 1);
    expect(H.fail).toBe(0);
    expect(b.roofUp).toBe(false);
    expect(ph.host.roofs).toBe(1);
    // the roof came down: nothing of it still up where it was
    settle(ph, 4);
    for (const pc of H.roof) expect(pc.state === 'fixed').toBe(false);
  });

  it('roofs are solid: a round from above strikes the roof, and a shell knocks a slab through', () => {
    for (const roof of ['flat', 'gable']) {
      const ph = new Physics(new THREE.Scene(), 'medium');
      ph.host = host();
      const b = house();
      if (roof === 'gable') Object.assign(b.plan, { roof: 'gable', rh: 2, roofCol: '#8a4a3a', eave: 0.4, ridge: 10.5, parapet: 0 });
      const H = ph.convertHouse(b);
      ph.update(1 / 60, []);
      const c = Math.cos(b.rot), s = Math.sin(b.rot);
      const at = (lx, ly, lz) => ({ x: b.x + lx * c + lz * s, y: b.y + ly, z: b.z - lx * s + lz * c });
      const hit = ph.castRay(at(-2, 9, 2), at(-2, 0, 2));
      expect(hit && hit.brick.kind, roof).toBe('roof');
      ph.hitBrick(hit.brick, { size: 120, splash: 4 }, at(-2, b.h, 2), new THREE.Vector3(0, -1, 0));
      expect(hit.brick.state, roof).not.toBe('fixed');
      expect(ph.host.holes, roof).toBeGreaterThan(0);
      // the rest of the roof still holds
      expect(H.roof.filter((pc) => pc.state === 'fixed').length, roof).toBeGreaterThan(0);
    }
  });

  it('a gable roof falls in with the walls, and its slabs come to rest in the house, not through the ground', () => {
    const ph = new Physics(new THREE.Scene(), 'medium');
    ph.host = host();
    const b = house();
    Object.assign(b.plan, { roof: 'gable', rh: 2, roofCol: '#8a4a3a', eave: 0.4, ridge: 10.5, parapet: 0 });
    const H = ph.convertHouse(b);
    ph.fail(H, 0);
    settle(ph, 5);
    expect(b.roofUp).toBe(false);
    expect(ph.host.roofs).toBe(1);
    for (const pc of H.roof) {
      expect(pc.state).not.toBe('fixed');
      const gy = groundHeight(pc.p.x, pc.p.z);
      expect(pc.p.y).toBeGreaterThan(gy - 0.3);
      expect(pc.p.y).toBeLessThan(b.y + b.h + 3.5); // (a slab may rest on a stub of wall)
    }
  });

  it('a two-storey house: the upper storey falls when the lower one gives way', () => {
    const ph = new Physics(new THREE.Scene(), 'high');
    ph.host = host();
    const b = house({ h: 6.4 }), H = ph.convertHouse(b);
    expect(H.floors.length).toBeGreaterThan(0);
    ph.fail(H, 0);
    expect(H.segs.filter((sg) => sg.st === 1).every((sg) => sg.state !== 'whole')).toBe(true);
    expect(H.floors.every((pc) => pc.state !== 'fixed')).toBe(true);
    expect(b.roofUp).toBe(false);
  });

  it('a new battle puts it all back', () => {
    const ph = new Physics(new THREE.Scene(), 'low');
    const b = house();
    ph.convertHouse(b);
    ph.clear();
    expect(b.house).toBe(null);
    expect(b.roofUp).toBe(false);
    expect(ph.houses).toHaveLength(0);
  });

  it('what is left of a house is solid to people and trucks, except where it is broken through', () => {
    const ph = new Physics(new THREE.Scene(), 'medium');
    const b = house(), H = ph.convertHouse(b);
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const at = (lx, lz) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
    // against the front wall, out in the yard, in the middle of the room
    expect(ph.solidAt(...at(-2.5, 4), 0.25)).toBeTruthy();
    expect(ph.solidAt(...at(-2.5, 6), 0.25)).toBe(null);
    expect(ph.solidAt(...at(0, 0), 0.25)).toBe(null);
    // the doorway: shut while the door's in it, open once it's blown in
    expect(ph.solidAt(...at(1, 3.85), 0.25)).toBeTruthy();
    const door = H.parts.find((p) => p.kind === 'door');
    ph.loosen(door, 0, 0, 3);
    expect(ph.solidAt(...at(1, 3.85), 0.25)).toBe(null);
    expect(ph.solidAt(...at(1, 3.85), 0.9)).toBeTruthy(); // too wide for the doorway (a truck)
    // a hole knocked through the wall: through it; a stump of wall at the foot can be stepped over
    const sg = H.segs.find((g) => g.side === '-z' && !g.open && g.a1 - g.a0 > 1);
    const mid = (sg.a0 + sg.a1) / 2;
    expect(ph.solidAt(...at(mid, -3.85), 0.2)).toBeTruthy();
    const W = ph.convertSeg(sg);
    for (const br of W.bricks) if (br.ly > 0.4) ph.loosen(br, 0, 0, -2);
    expect(ph.solidAt(...at(mid, -3.85), 0.2)).toBe(null);
  });

  it('standing brickwork of a yard wall stops people, not trucks (they break through)', () => {
    const ph = new Physics(new THREE.Scene(), 'medium');
    const w = { x: -30, z: 10, hw: 2, hd: 0.18, rot: 0, h: 2.3, color: '#c9b28f', wall: true, alive: true, y: 0, inst: null };
    const W = ph.lay({ b: w, x: w.x, y: groundHeight(w.x, w.z), z: w.z, rot: 0, len: 4, h: 2.1, t: 0.36 });
    expect(ph.solidAt(-30, 10.3, 0.25)).toBe(W);
    expect(ph.solidAt(-30, 10.3, 0.25, { vehicle: true })).toBe(null);
  });
});

describe('props in the way', () => {
  const prop = (kind, s, o = {}) => ({ kind, x: 0, z: 0, s, state: 'ok', rot: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.yaw || 0), ...o });
  it('trunks, big rocks, wrecks and tyres stop you; bushes, pebbles and flattened things do not', () => {
    expect(propBlocks(prop('palm', 1), 0.4, 0, 0.25)).toBe(true);
    expect(propBlocks(prop('palm', 1), 0.7, 0, 0.25)).toBe(false);
    expect(propBlocks(prop('palm', 1, { state: 'fallen' }), 0.2, 0, 0.25)).toBe(false);
    expect(propBlocks(prop('rock', 0.6), 0.3, 0, 0.25)).toBe(false);
    expect(propBlocks(prop('rock', 1.5), 2, 0, 0.25)).toBe(true);
    expect(propBlocks(prop('rock', 1.5), 0, 2, 0.25)).toBe(false); // the narrow way of the oval
    expect(propBlocks(prop('bush', 1.5), 0, 0, 0.25)).toBe(false);
    expect(propBlocks(prop('tyres', 1), 0.7, 0, 0.25)).toBe(true);
    // a wreck lies along its length: turned a quarter, it's long across x
    expect(propBlocks(prop('wreck', 1), 0, 2, 0.25)).toBe(true);
    expect(propBlocks(prop('wreck', 1), 2, 0, 0.25)).toBe(false);
    expect(propBlocks(prop('wreck', 1, { yaw: Math.PI / 2 }), 2, 0, 0.25)).toBe(true);
    expect(propBlocks(prop('wreck', 1, { state: 'flat' }), 0, 0, 0.25)).toBe(false);
  });
});
