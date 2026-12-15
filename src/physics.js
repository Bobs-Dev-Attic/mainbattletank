// Real physics for what breaks (Rapier): a brick wall stays one cheap solid until it's hit; then it
// becomes brickwork, courses of bricks laid with staggered joints. The bricks still in the wall
// hold (fixed colliders); the ones hit fly loose as rigid bodies that tumble, stack and come to
// rest; a brick with nothing left under it falls too. Tanks and trucks shove loose bricks aside and
// plough through standing brickwork; rounds strike single bricks and knock them out; blasts throw
// them. Bricks at rest freeze (they drop out of the simulation), and only so many move at once.
// The ground under the bricks is built from the same triangles as the drawn ground.
//
// Houses too: a house is one cheap solid until a shell (or a tank) gets into it; then it is built
// from its parts to its plan (city.js, world.js): walls in sections, door and window openings
// with panes of glass and a door in them, a floor between storeys and the roof. A section that's
// hit turns to brickwork; glass shatters; doors blow off. Each storey's walls carry what's above:
// knock out enough of them and everything above comes down, the roof falling in.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { GRID, vertexHeight, groundHeight } from './terrain.js';
import { Parts, PAINT, profile } from './geom.js';
import { setWall } from './city.js';

let ready = false;
/** Load the physics engine (once, at start-up). Without it, walls fall as before. */
export async function initPhysics() {
  try { await RAPIER.init(); ready = true; } catch (e) { console.warn('physics unavailable', e); }
  return ready;
}
export const physicsReady = () => ready;

const BRICK_L = 0.5, BRICK_H = 0.25; // a brick (a little big: fewer bodies)
const BLOCK_L = 1.1, BLOCK_H = 0.55; // a broken block of wall, for what falls when a storey goes
const CAP = 5000; // brick instances drawn
const GCAP = 1500; // panes of glass
const T_WALL = 0.3; // a house's walls
const GLASS = new THREE.MeshStandardMaterial({ color: '#7f98a6', transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.4, depthWrite: false });
const rnd = Math.random;
const unit = (() => { const p = new Parts(); p.add(new THREE.BoxGeometry(1, 1, 1), '#ffffff'); return p.geometry(); })();
// a gable end: a unit prism, its ridge along x (a triangle in y–z, base at y = -0.5, apex at 0.5)
const prism = (() => { const p = new Parts(); p.add(profile([[-0.5, -0.5], [0.5, -0.5], [0, 0.5]], 1), '#ffffff'); return p.geometry(); })();
const PRISM_PTS = [-0.5, -0.5, -0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0];
const PCAP = 300;
/** The collider of a brick or part (its shape at its size). */
function shapeOf(br) {
  if (!br.prism) return RAPIER.ColliderDesc.cuboid(br.w / 2, br.h / 2, br.t / 2);
  const v = new Float32Array(18);
  for (let i = 0; i < 18; i += 3) { v[i] = PRISM_PTS[i] * br.w; v[i + 1] = PRISM_PTS[i + 1] * br.h; v[i + 2] = PRISM_PTS[i + 2] * br.t; }
  return RAPIER.ColliderDesc.convexHull(v) || RAPIER.ColliderDesc.cuboid(br.w / 2, br.h / 4, br.t / 4);
}
const m4 = new THREE.Matrix4(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3(), c4 = new THREE.Color(), yAxis = new THREE.Vector3(0, 1, 0);

export class Physics {
  constructor(scene, quality) {
    this.scene = scene;
    this.maxActive = quality === 'low' ? 90 : quality === 'high' ? 260 : 160;
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = 1 / 60;
    this.mesh = new THREE.InstancedMesh(unit, PAINT, CAP);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    scene.add(this.mesh);
    this.glass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), GLASS, GCAP);
    this.glass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.glass.count = 0; this.glass.frustumCulled = false; this.glass.renderOrder = 2;
    scene.add(this.glass);
    this.prisms = new THREE.InstancedMesh(prism, PAINT, PCAP);
    this.prisms.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PCAP * 3), 3);
    this.prisms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.prisms.count = 0; this.prisms.frustumCulled = false; this.prisms.castShadow = true; this.prisms.receiveShadow = true;
    scene.add(this.prisms);
    this.pfree = []; this.phi = 0;
    this.free = []; this.hi = 0; // instance slots
    this.gfree = []; this.ghi = 0;
    this.works = []; // brickwork: { b, bricks, body (fixed), x, y, z, rot, ... }
    this.houses = []; // houses built from parts
    this.host = null; // the game: told of glass breaking, roofs falling, bricks it can't afford
    this.heaps = [];
    this.active = []; // loose bricks with bodies
    this.byCollider = new Map(); // collider handle → brick
    this.cells = new Set(); // ground patches built
    this.acc = 0;
  }

  // ---- instances ------------------------------------------------------------------------------

  slot() {
    if (this.free.length) return this.free.pop();
    if (this.hi < CAP) { this.mesh.count = ++this.hi; return this.hi - 1; }
    // out of room: the oldest brickwork settles into a heap
    if (this.works.length > 1) { this.retire(this.works[0]); return this.slot(); }
    return -1;
  }
  hide(i) { m4.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, m4); this.free.push(i); }
  gslot() {
    if (this.gfree.length) return this.gfree.pop();
    if (this.ghi < GCAP) { this.glass.count = ++this.ghi; return this.ghi - 1; }
    return -1;
  }
  pslot() {
    if (this.pfree.length) return this.pfree.pop();
    if (this.phi < PCAP) { this.prisms.count = ++this.phi; return this.phi - 1; }
    return -1;
  }
  meshOf(br) { return br.glass ? this.glass : br.prism ? this.prisms : this.mesh; }
  draw(br, p, q) {
    if (br.inst < 0) return;
    s4.set(br.w, br.h, br.t);
    m4.compose(p, q, s4);
    const m = this.meshOf(br);
    m.setMatrixAt(br.inst, m4);
    if (m !== this.mesh) m.instanceMatrix.needsUpdate = true;
  }

  // ---- the ground ------------------------------------------------------------------------------

  /** Build the ground's colliders round (x, z) out to r: the drawn ground's own triangles. */
  ground(x, z, r) {
    const { N, CELL, HALF } = GRID;
    for (let i = Math.floor((x - r + HALF) / CELL); i <= Math.floor((x + r + HALF) / CELL); i++) {
      for (let j = Math.floor((z - r + HALF) / CELL); j <= Math.floor((z + r + HALF) / CELL); j++) {
        if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1 || this.cells.has(i * 1000 + j)) continue;
        this.cells.add(i * 1000 + j);
        const x0 = i * CELL - HALF, z0 = j * CELL - HALF, x1 = x0 + CELL, z1 = z0 + CELL;
        const h00 = vertexHeight(i, j), h10 = vertexHeight(i + 1, j), h01 = vertexHeight(i, j + 1), h11 = vertexHeight(i + 1, j + 1);
        // split along (i, j)–(i+1, j+1), as groundHeight() is
        const v = new Float32Array([x0, h00, z0, x1, h11, z1, x1, h10, z0, x0, h01, z1]);
        const idx = new Uint32Array([0, 1, 2, 0, 3, 1]);
        this.world.createCollider(RAPIER.ColliderDesc.trimesh(v, idx).setFriction(0.9));
      }
    }
  }

  // ---- brickwork -------------------------------------------------------------------------------

  /** Turn a wall (an instanced box: city.js) into brickwork. Returns it. */
  convert(b) {
    if (b.work) return b.work;
    // the solid wall is sunk a little into the ground; the bricks stand on it, or the bottom course
    // would start inside the ground and be thrown out of it
    const W = this.lay({ b, x: b.x, y: groundHeight(b.x, b.z) + 0.01, z: b.z, rot: b.rot, len: b.hw * 2, h: b.h * (b.crumbled ? 0.55 : 1) - 0.2, t: b.hd * 2 });
    setWall(b, 0, 1); // the solid goes
    b.alive = false; b.work = W;
    this.ground(b.x, b.z, b.hw + 12);
    return W;
  }

  /** Lay brickwork: courses of bricks with staggered joints, len long, h high and t thick, its foot
   *  centred on (x, y, z), turned rot about the vertical; o.skip(lx, ly) leaves out the bricks of
   *  an opening, o.bl and o.bh set the size of the bricks. */
  lay(o) {
    const { x: X, y: Y, z: Z, rot, len, h, t } = o;
    const BL = o.bl || BRICK_L;
    const W = { b: o.b, seg: o.seg, bricks: [], rows: [], x: X, y: Y, z: Z, c: Math.cos(rot), s: Math.sin(rot), rot, len, t, at: performance.now() };
    W.q = new THREE.Quaternion().setFromAxisAngle(yAxis, rot);
    W.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(X, Y, Z).setRotation(W.q));
    const base = new THREE.Color(o.b.color);
    const rows = Math.max(1, Math.round(h / (o.bh || BRICK_H))), bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const row = [];
      // staggered joints: every other course starts with a half brick
      let x = -len / 2;
      const first = r % 2 ? BL / 2 : BL;
      while (x < len / 2 - 0.02) {
        const w = Math.min(x === -len / 2 ? first : BL, len / 2 - x);
        const lx = x + w / 2, ly = bh * (r + 0.5);
        x += w;
        if (o.skip && o.skip(lx, ly)) { row.open = true; continue; }
        const br = { W, r, lx, ly, w: w - 0.015, h: bh - 0.012, t, state: 'wall', inst: this.slot() };
        if (br.inst < 0) break;
        br.col = this.world.createCollider(RAPIER.ColliderDesc.cuboid(br.w / 2, br.h / 2, t / 2).setTranslation(br.lx, br.ly, 0).setFriction(0.8), W.body);
        this.byCollider.set(br.col.handle, br);
        br.color = c4.copy(base).multiplyScalar(0.82 + rnd() * 0.25).clone();
        this.mesh.setColorAt(br.inst, br.color);
        this.draw(br, this.worldPos(br, v4), W.q);
        W.bricks.push(br); row.push(br);
      }
      W.rows.push(row);
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
    this.works.push(W);
    return W;
  }

  worldPos(br, out) {
    const W = br.W;
    return out.set(W.x + br.lx * W.c, W.y + br.ly, W.z - br.lx * W.s);
  }

  /** Knock a brick out of the wall (or a resting one up again): it gets a body and the velocity. */
  loosen(br, vx, vy, vz) {
    if (br.state === 'gone' || br.state === 'loose') return;
    const W = br.W;
    let p, q;
    if (br.state === 'wall') { p = this.worldPos(br, new THREE.Vector3()); q = W.q.clone(); }
    else { p = br.p; q = br.q; } // at rest, or a fixed part of a house
    this.world.removeCollider(br.col, false);
    this.byCollider.delete(br.col.handle);
    br.col = null;
    if (this.active.length >= this.maxActive && !this.makeRoom()) {
      // too much moving already: this one goes as a cosmetic chunk (the game's debris), not a body
      if (this.host) this.host.chunk(p, { x: vx, y: vy, z: vz }, br.color || c4.set(0.6, 0.55, 0.5), Math.min(0.6, Math.max(br.w, br.h)));
      this.gone(br);
      return;
    }
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinearDamping(0.05).setAngularDamping(0.2).setCcdEnabled(Math.hypot(vx, vy, vz) > 12));
    br.col = this.world.createCollider(shapeOf(br).setDensity(1.9).setFriction(0.8).setRestitution(0.15), body);
    this.byCollider.set(br.col.handle, br);
    body.setLinvel({ x: vx, y: vy, z: vz }, true);
    body.setAngvel({ x: (rnd() - 0.5) * 8, y: (rnd() - 0.5) * 8, z: (rnd() - 0.5) * 8 }, true);
    br.body = body; br.state = 'loose'; br.age = 0;
    this.active.push(br);
  }

  /** Room for one more moving brick: the oldest that's nearly still is laid to rest. */
  makeRoom() {
    for (let i = 0; i < this.active.length; i++) {
      const br = this.active[i];
      if (br.age < 0.8) break;
      const v = br.body.linvel();
      if (Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z) < 2.5) { this.rest(br); return true; }
    }
    return false;
  }

  /** A brick (or part) out of the drawing and the simulation for good. */
  gone(br) {
    if (br.body) { this.world.removeRigidBody(br.body); const i = this.active.indexOf(br); if (i >= 0) this.active.splice(i, 1); }
    else if (br.col) this.world.removeCollider(br.col, false);
    if (br.col) this.byCollider.delete(br.col.handle);
    if (br.inst >= 0) {
      const m = this.meshOf(br);
      if (m === this.mesh) this.hide(br.inst);
      else { m4.makeScale(0, 0, 0); m.setMatrixAt(br.inst, m4); (br.glass ? this.gfree : this.pfree).push(br.inst); }
      m.instanceMatrix.needsUpdate = true;
    }
    br.inst = -1; br.state = 'gone'; br.body = null; br.col = null;
  }

  /** A brick comes to rest: out of the simulation, left lying where it is. */
  rest(br) {
    const i = this.active.indexOf(br);
    if (i >= 0) this.active.splice(i, 1);
    if (!br.body) return;
    const t = br.body.translation(), r = br.body.rotation();
    br.p = new THREE.Vector3(t.x, t.y, t.z); br.q = new THREE.Quaternion(r.x, r.y, r.z, r.w);
    this.byCollider.delete(br.col.handle);
    this.world.removeRigidBody(br.body);
    br.body = null; br.col = null; br.state = 'rest';
    // a resting brick still stops others falling through it (a cheap fixed box)
    br.col = this.world.createCollider(shapeOf(br).setTranslation(t.x, t.y, t.z).setRotation(r).setFriction(0.9));
    this.byCollider.set(br.col.handle, br);
  }

  /** Bricks left in the wall with nothing under them fall. */
  settle(W) {
    // a storey's wall with the one under it gone: its bottom course has nothing to stand on
    if (W.floats) for (const br of W.rows[0]) if (br.state === 'wall') this.loosen(br, (rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.8);
    for (let r = 1; r < W.rows.length; r++) {
      const below = W.rows[r - 1];
      // over a door or window the lintel holds, as long as the wall beside the opening stands
      const lintel = below.open && W.seg && this.jambs(W.seg);
      for (const br of W.rows[r]) {
        if (br.state !== 'wall') continue;
        const held = lintel || below.some((o) => o.state === 'wall' && Math.abs(o.lx - br.lx) < (o.w + br.w) / 2 - 0.08);
        if (!held) this.loosen(br, (rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6);
      }
    }
  }

  /** A blast (or a ram) at P: bricks within r fly outward at up to `power` m/s (plus `push`, a
   *  {x, z} velocity, for a vehicle driving through). */
  blast(P, r, power, push) {
    if (this.houses.length) this.blastHouses(P, r, power);
    for (const W of this.works) {
      if (Math.abs(W.x - P.x) > W.len / 2 + r + 2 || Math.abs(W.z - P.z) > W.len / 2 + r + 2) continue;
      let any = false;
      for (const br of W.bricks) {
        if (br.state !== 'wall' && br.state !== 'rest') continue;
        const p = br.state === 'wall' ? this.worldPos(br, v4) : br.p;
        const dx = p.x - P.x, dy = p.y - P.y, dz = p.z - P.z, d = Math.hypot(dx, dy, dz);
        if (d > r) continue;
        const k = (1 - d / r) * power * (0.6 + rnd() * 0.6), l = d || 1;
        this.loosen(br, dx / l * k + (push ? push.x : 0), Math.abs(dy / l) * k * 0.5 + 1 + rnd() * k * 0.4, dz / l * k + (push ? push.z : 0));
        any = true;
      }
      if (any) { this.settle(W); if (W.seg) W.seg.H.dirty = true; }
    }
  }

  /** The first brick on the segment a→b: { t (0..1), brick } or null. */
  castRay(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz);
    if ((!this.works.length && !this.houses.length) || len < 1e-6) return null;
    const hit = this.world.castRay(new RAPIER.Ray(a, { x: dx / len, y: dy / len, z: dz / len }), len, true);
    if (!hit) return null;
    const br = this.byCollider.get(hit.collider.handle);
    return br ? { t: hit.timeOfImpact / len, brick: br } : null;
  }

  /** A round strikes a brick: a bullet may knock it out; a shell blasts out a hole. */
  hitBrick(br, ammo, P, dir) {
    if (br.kind) { this.hitPart(br, ammo, P, dir); return; }
    const heavy = ammo.size >= 85;
    if (heavy) { this.blast(P, ammo.splash > 2 ? 2.4 : 1.4, ammo.splash > 2 ? 11 : 7, { x: dir.x * 4, z: dir.z * 4 }); return; }
    if (rnd() < (ammo.size >= 12 ? 0.6 : 0.22)) { this.loosen(br, dir.x * 2.5, 0.8, dir.z * 2.5); this.settle(br.W); if (br.W.seg) br.W.seg.H.dirty = true; }
  }

  // ---- houses built from parts -------------------------------------------------------------------

  /** Build house b (with a plan: city.js, world.js) from its parts in place of the solid: its
   *  walls in sections round doors and windows, glass and doors in them, floors and the roof.
   *  Returns the house, or null if it has no plan. */
  convertHouse(b) {
    if (b.house) return b.house;
    if (!b.plan || b.tower) return null;
    const P = b.plan, crumbled = b.crumbled;
    const H = { b, segs: [], parts: [], roof: [], floors: [], fail: Infinity, dirty: false, c: Math.cos(b.rot), s: Math.sin(b.rot), r: Math.hypot(b.hw, b.hd) };
    H.q = new THREE.Quaternion().setFromAxisAngle(yAxis, b.rot);
    const roofY = crumbled ? P.roofY * 0.72 : P.roofY, storeys = crumbled && P.storeys > 1 && roofY < P.roofY * 0.6 ? 1 : P.storeys;
    const sh = P.roofY / P.storeys; // a storey's height
    const top = roofY + (crumbled ? 0 : P.parapet);
    const color = new THREE.Color(b.color);
    const zc = b.hd - T_WALL / 2, xc = b.hw - T_WALL / 2;
    const sides = [
      { id: '+z', lo: -b.hw, hi: b.hw, at: zc }, { id: '-z', lo: -b.hw, hi: b.hw, at: -zc },
      { id: '+x', lo: -b.hd + T_WALL, hi: b.hd - T_WALL, at: xc }, { id: '-x', lo: -b.hd + T_WALL, hi: b.hd - T_WALL, at: -xc },
    ];
    const opens = [...P.wins.map((w) => ({ ...w, kind: w.empty ? 'hole' : 'glass' })), { side: '+z', a: P.door.a, y: P.door.h / 2, w: P.door.w, h: P.door.h, kind: 'door' }];
    for (const sd of sides) {
      for (let st = 0; st < storeys; st++) {
        const y0 = st * sh, y1 = st === storeys - 1 ? top : (st + 1) * sh;
        if (y1 - y0 < 0.3) continue;
        // the openings on this side and storey, left to right
        const here = opens.filter((o) => o.side === sd.id && o.y >= y0 && o.y < y1 && o.y - o.h / 2 < y1 - 0.1)
          .map((o) => ({ ...o, a0: Math.max(sd.lo + 0.2, o.a - o.w / 2), a1: Math.min(sd.hi - 0.2, o.a + o.w / 2), y0: Math.max(y0 + (o.kind === 'door' ? 0 : 0.1), o.y - o.h / 2), y1: Math.min(y1 - 0.1, o.y + o.h / 2) }))
          .filter((o) => o.a1 - o.a0 > 0.3).sort((p, q) => p.a0 - q.a0);
        let a = sd.lo, prev = null;
        const add = (a0, a1, open) => {
          const seg = { H, side: sd.id, at: sd.at, st, a0, a1, y0, y1, open, state: 'whole', parts: [], work: null, prev };
          if (prev) prev.next = seg;
          prev = seg;
          this.buildSeg(seg, color, P);
          H.segs.push(seg);
        };
        const piers = (a0, a1) => { const n = Math.ceil((a1 - a0) / 2.2 - 0.01); for (let k = 0; k < n; k++) add(a0 + (a1 - a0) * k / n, a0 + (a1 - a0) * (k + 1) / n, null); };
        for (const o of here) {
          if (o.a0 < a + 0.05) continue; // overlapping another
          piers(a, o.a0);
          add(o.a0, o.a1, o);
          a = o.a1;
        }
        if (sd.hi - a > 0.05) piers(a, sd.hi);
      }
    }
    // floors between the storeys, and the roof
    const iw = b.hw * 2 - T_WALL * 2, id = b.hd * 2 - T_WALL * 2;
    const slab = (y, list, kind, col) => {
      const nx = Math.max(1, Math.round(iw / 3.2)), nz = Math.max(1, Math.round(id / 3.2));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const pc = this.part(H, kind, { x: -iw / 2 + iw * (i + 0.5) / nx, y, z: -id / 2 + id * (j + 0.5) / nz }, iw / nx - 0.02, 0.2, id / nz - 0.02, col);
        if (pc) list.push(pc);
      }
    };
    for (let st = 1; st < storeys; st++) slab(st * sh - 0.1, H.floors, 'floor', color.clone().multiplyScalar(0.8));
    if (!crumbled && P.roof === 'flat') slab(roofY - 0.1, H.roof, 'roof', new THREE.Color(P.roofCol));
    if (!crumbled && P.roof === 'gable') {
      // two pitched slabs, eaves overhanging, and the gable ends stepped up under them
      const half = b.hd + P.eave, rh = P.rh, ang = Math.atan2(rh, half), L = Math.hypot(half, rh), n = Math.max(1, Math.round(P.ridge / 3.2));
      for (const sgn of [1, -1]) for (let i = 0; i < n; i++) {
        const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sgn * ang);
        const pc = this.part(H, 'roof', { x: -P.ridge / 2 + P.ridge * (i + 0.5) / n, y: roofY + rh / 2 + 0.08, z: sgn * half / 2 }, P.ridge / n - 0.02, 0.16, L, new THREE.Color(P.roofCol), tilt);
        if (pc) H.roof.push(pc);
      }
      // the gable ends: the roof's own colour, as drawn
      for (const sx of [1, -1]) {
        const pc = this.part(H, 'roof', { x: sx * (P.ridge / 2 - 0.15), y: roofY + rh / 2, z: 0 }, 0.3, rh, half * 2, new THREE.Color(P.roofCol), null, true);
        if (pc) H.roof.push(pc);
      }
    }
    b.roofUp = H.roof.length > 0;
    // the solid goes
    if (b.inst) setWall(b, 0, 1); else b.mesh.visible = false;
    if (b.holder) b.holder.visible = false;
    b.alive = false; b.house = H;
    this.houses.push(H);
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; this.glass.instanceMatrix.needsUpdate = true;
    this.ground(b.x, b.z, H.r + 12);
    return H;
  }

  /** A section of wall, whole: a panel, or the panels round its opening and the glass or door in it. */
  buildSeg(seg, color, P) {
    const { y0, y1, open } = seg;
    const col = color.clone().multiplyScalar(0.96 + rnd() * 0.05);
    const panel = (b0, b1) => { if (b1 - b0 > 0.04) this.segPart(seg, 'panel', b0, b1, col); };
    if (!open) panel(y0, y1);
    else {
      panel(y0, open.y0); panel(open.y1, y1);
      if (open.kind === 'glass') this.segPart(seg, 'glass', open.y0, open.y1, null);
      if (open.kind === 'door') this.segPart(seg, 'door', open.y0, open.y1 - 0.02, new THREE.Color(P.doorCol || '#4a3a2a'), 0.08);
    }
  }

  segPart(seg, kind, y0, y1, col, thick) {
    const along = (seg.a0 + seg.a1) / 2, len = seg.a1 - seg.a0 - (kind === 'panel' ? 0 : 0.04);
    const t = kind === 'glass' ? 0.03 : thick || T_WALL;
    const z = seg.side[1] === 'z';
    const lc = z ? { x: along, y: (y0 + y1) / 2, z: seg.at } : { x: seg.at, y: (y0 + y1) / 2, z: along };
    const pc = z ? this.part(seg.H, kind, lc, len, y1 - y0, t, col) : this.part(seg.H, kind, lc, t, y1 - y0, len, col);
    if (pc) { pc.seg = seg; seg.parts.push(pc); }
    return pc;
  }

  /** A fixed part of house H: a box w × h × t at lc (the house's own frame), turned by tilt too. */
  part(H, kind, lc, w, h, t, col, tilt, isPrism) {
    const b = H.b, glass = kind === 'glass';
    const inst = glass ? this.gslot() : isPrism ? this.pslot() : this.slot();
    if (inst < 0) return null;
    const p = new THREE.Vector3(b.x + lc.x * H.c + lc.z * H.s, b.y + lc.y, b.z - lc.x * H.s + lc.z * H.c);
    const q = H.q.clone();
    if (tilt) q.multiply(tilt);
    const pc = { kind, H, b, lc, w, h, t, p, q, inst, glass, prism: !!isPrism, state: 'fixed', color: col };
    pc.col = this.world.createCollider(shapeOf(pc).setTranslation(p.x, p.y, p.z).setRotation(q).setFriction(0.85));
    this.byCollider.set(pc.col.handle, pc);
    if (!glass) { const m = this.meshOf(pc); m.setColorAt(inst, col); m.instanceColor.needsUpdate = true; }
    this.draw(pc, p, q);
    H.parts.push(pc);
    return pc;
  }

  /** P in house H's own frame. */
  local(H, P) {
    const dx = P.x - H.b.x, dz = P.z - H.b.z;
    return { x: dx * H.c - dz * H.s, y: P.y - H.b.y, z: dx * H.s + dz * H.c };
  }

  /** How far P (in H's frame) is from wall section seg. */
  segDist(seg, L) {
    const z = seg.side[1] === 'z', ht = T_WALL / 2;
    const ax = z ? L.x : L.z, ac = z ? L.z : L.x;
    const da = Math.max(0, seg.a0 - ax, ax - seg.a1), dc = Math.max(0, Math.abs(ac - seg.at) - ht), dy = Math.max(0, seg.y0 - L.y, L.y - seg.y1);
    return Math.hypot(da, dc, dy);
  }

  /** A whole section of wall turns to brickwork (or, block: to big broken blocks). */
  convertSeg(seg, block) {
    if (seg.state !== 'whole') return seg.work;
    const H = seg.H, b = H.b, z = seg.side[1] === 'z';
    for (const pc of seg.parts) {
      if (pc.state !== 'fixed') continue;
      if (pc.kind === 'panel') this.gone(pc);
      else if (pc.kind === 'glass') this.shatter(pc, null);
      else if (pc.kind === 'door') this.loosen(pc, (rnd() - 0.5), 0.3, (rnd() - 0.5));
    }
    seg.state = 'bricks';
    const along = (seg.a0 + seg.a1) / 2;
    const lx = z ? along : seg.at, lz = z ? seg.at : along;
    const x = b.x + lx * H.c + lz * H.s, zz = b.z - lx * H.s + lz * H.c;
    const y = seg.st === 0 ? groundHeight(x, zz) + 0.01 : b.y + seg.y0;
    const o = seg.open, top = b.y + seg.y1;
    if (top - y < 0.1) { seg.state = 'gone'; return null; }
    seg.work = this.lay({
      b, seg, x, y, z: zz, rot: z ? b.rot : b.rot - Math.PI / 2, len: seg.a1 - seg.a0, h: top - y, t: T_WALL,
      bl: block ? BLOCK_L : BRICK_L, bh: block ? BLOCK_H : BRICK_H,
      skip: o && ((bx, by) => y + by > b.y + o.y0 && y + by < b.y + o.y1),
    });
    if (H.fail < seg.st) seg.work.floats = true;
    H.dirty = true;
    return seg.work;
  }

  /** How much of a section still stands, 0..1. */
  standing(seg) {
    if (seg.state === 'whole') return 1;
    if (!seg.work) return 0;
    const bs = seg.work.bricks;
    let n = 0;
    for (const br of bs) if (br.state === 'wall') n++;
    return bs.length ? n / bs.length : 0;
  }
  /** Does the wall either side of an opening still stand? */
  jambs(seg) { return (seg.prev && this.standing(seg.prev) > 0.4) || (seg.next && this.standing(seg.next) > 0.4); }

  /** Can each storey still carry what's above it? Where one can't, all above it comes down. */
  checkHouse(H) {
    H.dirty = false;
    const storeys = 1 + Math.max(...H.segs.map((sg) => sg.st));
    for (let st = 0; st < storeys && st < H.fail; st++) {
      let sum = 0, tot = 0;
      const side = {};
      for (const sg of H.segs) {
        if (sg.st !== st || sg.open) continue;
        const l = sg.a1 - sg.a0, f = this.standing(sg);
        sum += f * l; tot += l;
        const sd = (side[sg.side] ||= [0, 0]);
        sd[0] += f * l; sd[1] += l;
      }
      const weakest = Math.min(...Object.values(side).map(([a, b]) => a / b));
      if (tot && (sum / tot < 0.5 || weakest < 0.15)) { this.fail(H, st); break; }
    }
  }

  /** Storey st gives way: the walls above it fall, the floor over it and the roof fall in. */
  fail(H, st) {
    if (H.fail <= st) return;
    H.fail = st;
    for (const sg of H.segs) {
      if (sg.st <= st) continue;
      const W = sg.state === 'whole' ? this.convertSeg(sg, true) : sg.work;
      if (W) { W.floats = true; this.settle(W); }
    }
    const lvl = st + 1, sh = H.b.plan.roofY / H.b.plan.storeys;
    for (const pc of H.floors) if (pc.state === 'fixed' && pc.lc.y > lvl * sh - 0.5) this.loosen(pc, (rnd() - 0.5) * 0.5, -0.5, (rnd() - 0.5) * 0.5);
    this.roofFalls(H);
  }

  roofFalls(H) {
    if (!H.b.roofUp) return;
    H.b.roofUp = false;
    for (const pc of H.roof) if (pc.state === 'fixed') this.loosen(pc, (rnd() - 0.5) * 0.6, -0.5 - rnd(), (rnd() - 0.5) * 0.6);
    if (this.host) this.host.roofFalls(H);
  }

  /** Bring house H right down (it took more than it could): the roof and floors in, everything
   *  above a ragged stump of wall thrown down; P: where the blow came from. */
  wreckHouse(H, P) {
    this.fail(H, 0);
    for (const sg of H.segs) {
      if (sg.st !== 0) continue;
      const W = sg.state === 'whole' ? this.convertSeg(sg, true) : sg.work;
      if (!W) continue;
      const keep = W.y + 0.4 + rnd() * 1.4;
      for (const br of W.bricks) {
        if (br.state !== 'wall') continue;
        const p = this.worldPos(br, v4);
        if (p.y < keep) continue;
        const dx = p.x - P.x, dz = p.z - P.z, l = Math.hypot(dx, dz) || 1;
        this.loosen(br, dx / l * (1 + rnd() * 2), 0.5, dz / l * (1 + rnd() * 2));
      }
    }
    this.roofFalls(H);
  }

  /** What stands at (x, z), within r: the ground-floor walls of a house built from parts (a
   *  doorway whose door is gone lets you through) and standing brickwork. Bricks lower than low
   *  (a stump of wall) can be stepped over. o.vehicle: only houses count (a truck breaks through
   *  a yard wall). Returns the house or wall's centre { x, z }, or null. */
  solidAt(x, z, r, o = {}) {
    const low = o.low ?? 0.55;
    for (const H of this.houses) {
      const b = H.b;
      if (Math.abs(b.x - x) > H.r + r + 0.5 || Math.abs(b.z - z) > H.r + r + 0.5) continue;
      const L = this.local(H, { x, y: b.y + 1, z });
      if (Math.abs(L.x) > b.hw + r || Math.abs(L.z) > b.hd + r) continue; // well outside
      if (Math.abs(L.x) < b.hw - T_WALL - r && Math.abs(L.z) < b.hd - T_WALL - r) continue; // well inside
      for (const sg of H.segs) {
        if (sg.st !== 0 || sg.state === 'gone' || this.segDist(sg, L) >= r) continue;
        if (sg.state === 'whole') {
          // an open doorway (the door blown in): the wall either side of it still stops you
          if (sg.open && sg.open.kind === 'door' && !sg.parts.some((pc) => pc.kind === 'door' && pc.state === 'fixed')) continue;
          return b;
        }
        if (sg.work && this.bricksAt(sg.work, x, z, r, low)) return b;
      }
    }
    if (!o.vehicle) for (const W of this.works) if (!W.seg && this.bricksAt(W, x, z, r, low)) return W;
    return null;
  }

  /** Is a brick still in brickwork W, higher than low, within r of (x, z)? */
  bricksAt(W, x, z, r, low) {
    const dx = x - W.x, dz = z - W.z;
    const lx = dx * W.c - dz * W.s, lz = dx * W.s + dz * W.c;
    if (Math.abs(lx) > W.len / 2 + r || Math.abs(lz) > W.t / 2 + r) return false;
    const cz = Math.max(0, Math.abs(lz) - W.t / 2);
    for (const br of W.bricks) {
      if (br.state !== 'wall' || br.ly + br.h / 2 < low || br.ly - br.h / 2 > 1.9) continue;
      if (Math.hypot(Math.max(0, Math.abs(lx - br.lx) - br.w / 2), cz) < r) return true;
    }
    return false;
  }

  /** A pane of glass breaks: gone, in a shower of shards (the game's). */
  shatter(pc, dir) {
    if (pc.state !== 'fixed') return;
    if (this.host) this.host.glassBreaks(pc, dir);
    this.gone(pc);
  }

  /** A blast at P: house walls within r turn to brickwork (the bricks then fly with the rest),
   *  glass farther out shatters, doors blow in, a roof or floor slab close by is broken through. */
  blastHouses(P, r, power) {
    for (const H of this.houses) {
      if (Math.abs(H.b.x - P.x) > H.r + r * 2.5 + 1 || Math.abs(H.b.z - P.z) > H.r + r * 2.5 + 1) continue;
      const L = this.local(H, P);
      for (const sg of H.segs) if (sg.state === 'whole' && this.segDist(sg, L) < r) this.convertSeg(sg);
      for (const pc of H.parts) {
        if (pc.state !== 'fixed' || pc.kind === 'panel') continue;
        const d = pc.p.distanceTo(P) - Math.max(pc.w, pc.h, pc.t) / 2;
        const dx = pc.p.x - P.x, dz = pc.p.z - P.z, l = Math.hypot(dx, dz) || 1;
        if (pc.kind === 'glass' && d < r * 2.5) this.shatter(pc, { x: dx / l, y: 0, z: dz / l });
        else if (pc.kind === 'door' && d < r * 1.3) this.loosen(pc, dx / l * power * 0.6, 1 + rnd(), dz / l * power * 0.6);
        else if ((pc.kind === 'roof' || pc.kind === 'floor') && d < r * 0.6) {
          this.loosen(pc, dx / l * power * 0.2, (pc.p.y > P.y ? 1 : -1) * power * 0.25, dz / l * power * 0.2);
          if (pc.kind === 'roof' && this.host) this.host.roofHole(H, pc);
        }
      }
      H.dirty = true;
    }
  }

  /** A round strikes part of a house. */
  hitPart(pc, ammo, P, dir) {
    const heavy = ammo.size >= 85, H = pc.H;
    H.dirty = true;
    if (pc.kind === 'glass') { this.shatter(pc, dir); return; }
    if (pc.state !== 'fixed') { if (heavy) this.loosen(pc, dir.x * 5, 2, dir.z * 5); return; }
    if (pc.kind === 'door') {
      if (heavy || rnd() < (ammo.size >= 12 ? 0.25 : 0.04)) this.loosen(pc, dir.x * (heavy ? 7 : 2), heavy ? 2 : 0.3, dir.z * (heavy ? 7 : 2));
      return;
    }
    if (pc.kind === 'roof' || pc.kind === 'floor') {
      if (heavy) { this.loosen(pc, dir.x * 3, -1, dir.z * 3); if (this.host) this.host.roofHole(H, pc); this.blast(P, 1.6, 6); }
      return;
    }
    // a wall panel: its section turns to brickwork, and then the bricks take the hit
    if (heavy) { this.convertSeg(pc.seg); this.blast(P, ammo.splash > 2 ? 2.4 : 1.4, ammo.splash > 2 ? 11 : 7, { x: dir.x * 4, z: dir.z * 4 }); return; }
    if (rnd() < (ammo.size >= 12 ? 0.2 : 0.03)) {
      const W = this.convertSeg(pc.seg);
      if (!W) return;
      let best = null, bd = 0.45;
      for (const br of W.bricks) { if (br.state !== 'wall') continue; const d = this.worldPos(br, v4).distanceTo(P); if (d < bd) { bd = d; best = br; } }
      if (best) { this.loosen(best, dir.x * 2.5, 0.8, dir.z * 2.5); this.settle(W); }
    }
  }

  // ---- vehicles --------------------------------------------------------------------------------

  /** Vehicles near bricks bulldoze them: a brick in the zone just ahead of the hull is carried
   *  on ahead of it, one beside it is shoved out sideways, and standing brickwork in the way is
   *  knocked out. (Done by hand, not by a moving collider: one of those pinches bricks between
   *  itself and the ground and squeezes them out upward.) */
  driveVehicles(units) {
    for (const u of units) {
      const st = u.st, S = u.spec, sp = st.speed;
      if (Math.abs(sp) < 0.8) continue;
      const fx = Math.sin(st.heading), fz = Math.cos(st.heading), sg = Math.sign(sp);
      const hl = S.length / 2, hw = S.width / 2;
      const zone = (p) => {
        const dx = p.x - st.x, dz = p.z - st.z;
        const along = (dx * fx + dz * fz) * sg, across = dx * fz - dz * fx;
        if (Math.abs(across) > hw + 0.35 || along < -hl - 0.3 || along > hl + 1.4 || p.y > st.y + S.height + 0.6) return null;
        return { along, across };
      };
      const ahead = (z) => {
        if (z.along > hl - 0.6) { const k = Math.abs(sp) * (1.15 + rnd() * 0.35); return { x: fx * sg * k + (rnd() - 0.5), y: 0.4 + rnd() * 0.6, z: fz * sg * k + (rnd() - 0.5) }; }
        const side = Math.sign(z.across) || 1; // beside the hull: out to the side
        return { x: fz * side * 3 + fx * sg * Math.abs(sp) * 0.6, y: 0.8, z: -fx * side * 3 + fz * sg * Math.abs(sp) * 0.6 };
      };
      // loose bricks
      for (const br of this.active) {
        const t = br.body.translation(), z = zone(t);
        if (!z) continue;
        const v = ahead(z);
        br.body.setLinvel(v, true);
      }
      // a house in the way: its walls turn to brickwork where the hull meets them, its doors burst
      // in, its glass breaks (only a tank: anything lighter is stopped by what's left of a house)
      const heavy = u.kind === 'abrams' || u.kind === 'enemyTank';
      if (heavy) for (const H of this.houses) {
        if (Math.abs(H.b.x - st.x) > H.r + S.length + 2 || Math.abs(H.b.z - st.z) > H.r + S.length + 2) continue;
        for (const sg of H.segs) {
          if (sg.state !== 'whole') continue;
          const z = sg.side[1] === 'z', y = H.b.y + sg.y0 + 0.5;
          for (const a of [sg.a0 + 0.05, (sg.a0 + sg.a1) / 2, sg.a1 - 0.05]) {
            const lx = z ? a : sg.at, lz = z ? sg.at : a;
            v4.set(H.b.x + lx * H.c + lz * H.s, y, H.b.z - lx * H.s + lz * H.c);
            if (zone(v4)) { this.convertSeg(sg); break; }
          }
        }
        for (const pc of H.parts) {
          if (pc.state !== 'fixed' || (pc.kind !== 'door' && pc.kind !== 'glass')) continue;
          const z = zone(pc.p);
          if (!z) continue;
          if (pc.kind === 'glass') this.shatter(pc, { x: fx * sg, y: 0, z: fz * sg });
          else { const v = ahead(z); this.loosen(pc, v.x, v.y, v.z); }
        }
      }
      // standing and fallen bricks in the way
      for (const W of this.works) {
        if (Math.abs(W.x - st.x) > W.len / 2 + S.length + 2 || Math.abs(W.z - st.z) > W.len / 2 + S.length + 2) continue;
        let any = false;
        for (const br of W.bricks) {
          if (br.state !== 'wall' && br.state !== 'rest') continue;
          if (!heavy && br.state === 'wall' && W.seg) continue;
          const z = zone(br.state === 'wall' ? this.worldPos(br, v4) : br.p);
          if (!z) continue;
          const v = ahead(z);
          this.loosen(br, v.x, v.y, v.z);
          any = true;
        }
        if (any) { this.settle(W); if (W.seg) W.seg.H.dirty = true; }
      }
    }
  }

  // ---- each frame -------------------------------------------------------------------------------

  update(dt, units) {
    if (!this.works.length && !this.active.length && !this.houses.length) return;
    this.driveVehicles(units);
    for (const H of this.houses) if (H.dirty) this.checkHouse(H);
    this.acc = Math.min(this.acc + dt, 2 / 60);
    while (this.acc >= 1 / 60) { this.world.step(); this.acc -= 1 / 60; }
    const p = new THREE.Vector3(), q = new THREE.Quaternion();
    for (let i = this.active.length - 1; i >= 0; i--) {
      const br = this.active[i], body = br.body;
      br.age += dt;
      const t = body.translation(), r = body.rotation();
      p.set(t.x, t.y, t.z); q.set(r.x, r.y, r.z, r.w);
      this.draw(br, p, q);
      const v = body.linvel(), vs = Math.hypot(v.x, v.y, v.z);
      // nothing flies off to the moon: a cap on the speed, and a lower one on the climb
      if (vs > 14 || v.y > 7) { const k = vs > 14 ? 14 / vs : 1; body.setLinvel({ x: v.x * k, y: Math.min(7, v.y * k), z: v.z * k }, true); }
      if (body.isSleeping() || (br.age > 2 && Math.hypot(v.x, v.y, v.z) < 0.15) || br.age > 12 || t.y < -50) this.rest(br);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** The oldest brickwork leaves the simulation and the drawing: a heap of rubble in its place. */
  retire(W) {
    for (const br of W.bricks) this.gone(br);
    this.world.removeRigidBody(W.body);
    this.works.splice(this.works.indexOf(W), 1);
    const p = new Parts();
    for (let k = 0; k < 3; k++) p.add(new THREE.DodecahedronGeometry(1, 0).scale(W.len * 0.25, 0.35 + rnd() * 0.25, 0.9).translate((k - 1) * W.len * 0.3, 0.1, (rnd() - 0.5)), new THREE.Color(W.b.color).offsetHSL(0, 0, -0.08));
    const m = p.mesh(PAINT);
    m.position.set(W.x, W.seg ? groundHeight(W.x, W.z) : W.y, W.z); m.rotation.y = W.rot;
    this.scene.add(m);
    this.heaps.push(m);
    if (W.seg) { W.seg.work = null; W.seg.state = 'gone'; } else W.b.work = null;
  }

  /** A new battle: every brick gone, the walls stand again (world.reset rebuilds them). */
  clear() {
    for (const W of this.works) if (!W.seg) W.b.work = null;
    for (const H of this.houses) { H.b.house = null; H.b.roofUp = false; }
    this.houses = [];
    this.gfree = []; this.ghi = 0; this.glass.count = 0;
    this.pfree = []; this.phi = 0; this.prisms.count = 0;
    for (const m of this.heaps) this.scene.remove(m);
    this.heaps = [];
    this.world.free();
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = 1 / 60;
    this.works = []; this.active = []; this.byCollider.clear(); this.cells.clear();
    this.free = []; this.hi = 0; this.mesh.count = 0;
  }
}
