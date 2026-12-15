// Real physics for what breaks (Rapier): a brick wall stays one cheap solid until it's hit; then it
// becomes brickwork, courses of bricks laid with staggered joints. The bricks still in the wall
// hold (fixed colliders); the ones hit fly loose as rigid bodies that tumble, stack and come to
// rest; a brick with nothing left under it falls too. Tanks and trucks shove loose bricks aside and
// plough through standing brickwork; rounds strike single bricks and knock them out; blasts throw
// them. Bricks at rest freeze (they drop out of the simulation), and only so many move at once.
// The ground under the bricks is built from the same triangles as the drawn ground.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { GRID, vertexHeight, groundHeight } from './terrain.js';
import { Parts, PAINT } from './geom.js';
import { setWall } from './city.js';

let ready = false;
/** Load the physics engine (once, at start-up). Without it, walls fall as before. */
export async function initPhysics() {
  try { await RAPIER.init(); ready = true; } catch (e) { console.warn('physics unavailable', e); }
  return ready;
}
export const physicsReady = () => ready;

const BRICK_L = 0.5, BRICK_H = 0.25; // a brick (a little big: fewer bodies)
const CAP = 5000; // brick instances drawn
const rnd = Math.random;
const unit = (() => { const p = new Parts(); p.add(new THREE.BoxGeometry(1, 1, 1), '#ffffff'); return p.geometry(); })();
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
    this.free = []; this.hi = 0; // instance slots
    this.works = []; // brickwork: { b, bricks, body (fixed), x, y, z, rot, ... }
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
  draw(br, p, q) {
    if (br.inst < 0) return;
    s4.set(br.w, br.h, br.t);
    m4.compose(p, q, s4);
    this.mesh.setMatrixAt(br.inst, m4);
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
    const h = b.h * (b.crumbled ? 0.55 : 1) - 0.2, len = b.hw * 2, t = b.hd * 2;
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    // the solid wall is sunk a little into the ground; the bricks stand on it, or the bottom course
    // would start inside the ground and be thrown out of it
    const y = groundHeight(b.x, b.z) + 0.01;
    const W = { b, bricks: [], rows: [], x: b.x, y, z: b.z, c, s, rot: b.rot, len, t, at: performance.now() };
    W.q = new THREE.Quaternion().setFromAxisAngle(yAxis, b.rot);
    W.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(b.x, y, b.z).setRotation(W.q));
    const base = new THREE.Color(b.color);
    const rows = Math.max(2, Math.round(h / BRICK_H)), bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const row = [];
      // staggered joints: every other course starts with a half brick
      let x = -len / 2;
      const first = r % 2 ? BRICK_L / 2 : BRICK_L;
      while (x < len / 2 - 0.02) {
        const w = Math.min(x === -len / 2 ? first : BRICK_L, len / 2 - x);
        const br = { W, r, lx: x + w / 2, ly: bh * (r + 0.5), w: w - 0.015, h: bh - 0.012, t, state: 'wall', inst: this.slot() };
        if (br.inst < 0) break;
        br.col = this.world.createCollider(RAPIER.ColliderDesc.cuboid(br.w / 2, br.h / 2, t / 2).setTranslation(br.lx, br.ly, 0).setFriction(0.8), W.body);
        this.byCollider.set(br.col.handle, br);
        c4.copy(base).multiplyScalar(0.82 + rnd() * 0.25);
        this.mesh.setColorAt(br.inst, c4);
        this.draw(br, this.worldPos(br, v4), W.q);
        W.bricks.push(br); row.push(br);
        x += w;
      }
      W.rows.push(row);
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
    setWall(b, 0, 1); // the solid goes
    b.alive = false; b.work = W;
    this.works.push(W);
    this.ground(b.x, b.z, len / 2 + 12);
    return W;
  }

  worldPos(br, out) {
    const W = br.W;
    return out.set(W.x + br.lx * W.c, W.y + br.ly, W.z - br.lx * W.s);
  }

  /** Knock a brick out of the wall (or a resting one up again): it gets a body and the velocity. */
  loosen(br, vx, vy, vz) {
    if (br.state === 'gone') return;
    const W = br.W;
    let p, q;
    if (br.state === 'wall') {
      this.world.removeCollider(br.col, false);
      this.byCollider.delete(br.col.handle);
      br.col = null;
      p = this.worldPos(br, new THREE.Vector3()); q = W.q.clone();
    } else if (br.state === 'rest') {
      this.world.removeCollider(br.col, false);
      this.byCollider.delete(br.col.handle);
      p = br.p; q = br.q;
    } else return;
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinearDamping(0.05).setAngularDamping(0.2).setCcdEnabled(Math.hypot(vx, vy, vz) > 12));
    br.col = this.world.createCollider(RAPIER.ColliderDesc.cuboid(br.w / 2, br.h / 2, br.t / 2).setDensity(1.9).setFriction(0.8).setRestitution(0.15), body);
    this.byCollider.set(br.col.handle, br);
    body.setLinvel({ x: vx, y: vy, z: vz }, true);
    body.setAngvel({ x: (rnd() - 0.5) * 8, y: (rnd() - 0.5) * 8, z: (rnd() - 0.5) * 8 }, true);
    br.body = body; br.state = 'loose'; br.age = 0;
    this.active.push(br);
    if (this.active.length > this.maxActive) this.rest(this.active[0]);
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
    br.col = this.world.createCollider(RAPIER.ColliderDesc.cuboid(br.w / 2, br.h / 2, br.t / 2).setTranslation(t.x, t.y, t.z).setRotation(r).setFriction(0.9));
    this.byCollider.set(br.col.handle, br);
  }

  /** Bricks left in the wall with nothing under them fall. */
  settle(W) {
    for (let r = 1; r < W.rows.length; r++) {
      for (const br of W.rows[r]) {
        if (br.state !== 'wall') continue;
        const held = W.rows[r - 1].some((o) => o.state === 'wall' && Math.abs(o.lx - br.lx) < (o.w + br.w) / 2 - 0.08);
        if (!held) this.loosen(br, (rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6);
      }
    }
  }

  /** A blast (or a ram) at P: bricks within r fly outward at up to `power` m/s (plus `push`, a
   *  {x, z} velocity, for a vehicle driving through). */
  blast(P, r, power, push) {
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
      if (any) this.settle(W);
    }
  }

  /** The first brick on the segment a→b: { t (0..1), brick } or null. */
  castRay(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz);
    if (!this.works.length || len < 1e-6) return null;
    const hit = this.world.castRay(new RAPIER.Ray(a, { x: dx / len, y: dy / len, z: dz / len }), len, true);
    if (!hit) return null;
    const br = this.byCollider.get(hit.collider.handle);
    return br ? { t: hit.timeOfImpact / len, brick: br } : null;
  }

  /** A round strikes a brick: a bullet may knock it out; a shell blasts out a hole. */
  hitBrick(br, ammo, P, dir) {
    const heavy = ammo.size >= 85;
    if (heavy) { this.blast(P, ammo.splash > 2 ? 2.4 : 1.4, ammo.splash > 2 ? 11 : 7, { x: dir.x * 4, z: dir.z * 4 }); return; }
    if (rnd() < (ammo.size >= 12 ? 0.6 : 0.22)) { this.loosen(br, dir.x * 2.5, 0.8, dir.z * 2.5); this.settle(br.W); }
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
      // standing and fallen bricks in the way
      for (const W of this.works) {
        if (Math.abs(W.x - st.x) > W.len / 2 + S.length + 2 || Math.abs(W.z - st.z) > W.len / 2 + S.length + 2) continue;
        let any = false;
        for (const br of W.bricks) {
          if (br.state !== 'wall' && br.state !== 'rest') continue;
          const z = zone(br.state === 'wall' ? this.worldPos(br, v4) : br.p);
          if (!z) continue;
          const v = ahead(z);
          this.loosen(br, v.x, v.y, v.z);
          any = true;
        }
        if (any) this.settle(W);
      }
    }
  }

  // ---- each frame -------------------------------------------------------------------------------

  update(dt, units) {
    if (!this.works.length && !this.active.length) return;
    this.driveVehicles(units);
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
    for (const br of W.bricks) {
      if (br.body) { this.world.removeRigidBody(br.body); const i = this.active.indexOf(br); if (i >= 0) this.active.splice(i, 1); }
      else if (br.col) this.world.removeCollider(br.col, false);
      if (br.col) this.byCollider.delete(br.col.handle);
      if (br.inst >= 0) this.hide(br.inst);
      br.state = 'gone'; br.body = null; br.col = null;
    }
    this.world.removeRigidBody(W.body);
    this.works.splice(this.works.indexOf(W), 1);
    const p = new Parts();
    for (let k = 0; k < 3; k++) p.add(new THREE.DodecahedronGeometry(1, 0).scale(W.len * 0.25, 0.35 + rnd() * 0.25, 0.9).translate((k - 1) * W.len * 0.3, 0.1, (rnd() - 0.5)), new THREE.Color(W.b.color).offsetHSL(0, 0, -0.08));
    const m = p.mesh(PAINT);
    m.position.set(W.x, W.y, W.z); m.rotation.y = W.rot;
    this.scene.add(m);
    (this.heaps ||= []).push(m);
    W.b.work = null;
  }

  /** A new battle: every brick gone, the walls stand again (world.reset rebuilds them). */
  clear() {
    for (const W of this.works) W.b.work = null;
    for (const m of this.heaps || []) this.scene.remove(m);
    this.heaps = [];
    this.world.free();
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = 1 / 60;
    this.works = []; this.active = []; this.byCollider.clear(); this.cells.clear();
    this.free = []; this.hi = 0; this.mesh.count = 0;
  }
}
