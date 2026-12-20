// The small wildlife of the Balkan woods: songbirds in the tops of the trees, that burst out in a
// cloud at an engine, gunfire or a blast, wheel about over the wood and settle again when it is
// quiet; and squirrels foraging round the foot of the trees, that dash for the trunk and run up it
// out of sight. (The deer and the boar are dogs.js.) The birds are one instanced mesh; the
// squirrels a handful of small models.
import * as THREE from 'three';
import { Parts, PAINT, box } from './geom.js';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import { settings } from './storage.js';

const rnd = Math.random, TAU = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const TOP = { pine: 10, broad: 7.5 }; // the height of a tree's crown, by style (treefx.js)

const dummy = new THREE.Object3D();

function birdGeom() {
  const p = new Parts();
  p.add(box(0.1, 0.09, 0.2, {}), '#4a4036');
  p.add(box(0.07, 0.07, 0.07, { y: 0.05, z: 0.11 }), '#3a322a');
  p.add(box(0.46, 0.012, 0.13, { y: 0.03, z: -0.01 }), '#5a4e40'); // the wings
  p.add(box(0.05, 0.02, 0.12, { y: 0, z: -0.15 }), '#3a322a'); // tail
  return p.geometry().scale(1.5, 1.5, 1.5);
}

function squirrelModel() {
  const p = new Parts(), fur = rnd() < 0.7 ? '#9a5a30' : '#6a6a68';
  p.add(box(0.1, 0.1, 0.22, { y: 0.14 }), fur);
  p.add(box(0.08, 0.08, 0.09, { y: 0.2, z: 0.15 }), fur);
  p.add(box(0.015, 0.04, 0.015, { x: 0.03, y: 0.26, z: 0.15 }), '#4a3a2a'); p.add(box(0.015, 0.04, 0.015, { x: -0.03, y: 0.26, z: 0.15 }), '#4a3a2a');
  p.add(box(0.05, 0.05, 0.05, { y: 0.19, z: 0.2 }), '#d8cdb8');
  p.add(box(0.09, 0.2, 0.09, { y: 0.27, z: -0.17, rx: 0.3 }), fur); // the bushy tail, up over its back
  p.add(box(0.07, 0.14, 0.07, { y: 0.4, z: -0.12, rx: -0.4 }), fur);
  p.add(box(0.07, 0.08, 0.12, { y: 0.1, z: 0.04 }), '#d8cdb8');
  const m = p.mesh(PAINT); m.castShadow = false;
  const g = new THREE.Group(); g.add(m);
  return g;
}

export class Fauna {
  constructor(game) {
    this.game = game;
    this.trees = []; this.birds = []; this.squirrels = [];
    this.mesh = null; this.t = 0; this.checkT = 0; this.songT = 4; this.threats = [];
  }

  /** Build the wildlife of a mission's world: only where there are trees to live in. */
  reset() {
    this.clear();
    const g = this.game, w = g.world;
    if (!w.T || w.T.flora !== 'forest') return;
    this.trees = (w.props || []).filter((p) => p.kind === 'palm' && p.state === 'ok' && TOP[p.mesh.userData.style] && groundHeight(p.x, p.z) > 2);
    if (this.trees.length < 20) { this.trees = []; return; }
    const low = settings().quality === 'low';
    const nb = low ? 30 : 70, ns = low ? 6 : 14;
    this.mesh = new THREE.InstancedMesh(birdGeom(), PAINT, nb);
    this.mesh.frustumCulled = false; this.mesh.castShadow = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    w.scene.add(this.mesh);
    const P = g.player.st;
    const away = (t) => Math.hypot(t.x - P.x, t.z - P.z) > 60;
    for (let i = 0; i < nb; i++) {
      const tree = this.tree(away);
      this.birds.push({ tree, mode: 'perch', x: 0, y: 0, z: 0, h: rnd() * TAU, ph: rnd() * TAU, t: 0, v: 0 });
      this.perch(this.birds[i], tree);
    }
    for (let i = 0; i < ns; i++) {
      const tree = this.tree(away);
      const m = squirrelModel(); w.scene.add(m);
      const s = { tree, model: m, mode: 'forage', x: tree.x + 1.5, z: tree.z, h: rnd() * TAU, t: rnd() * 6, ph: 0, hide: 0, climb: 0, dest: null };
      this.squirrels.push(s);
    }
  }

  tree(ok) {
    for (let k = 0; k < 20; k++) { const t = this.trees[Math.floor(rnd() * this.trees.length)]; if (ok(t)) return t; }
    return this.trees[Math.floor(rnd() * this.trees.length)];
  }

  clear() {
    const sc = this.game.world && this.game.world.scene;
    if (this.mesh && sc) { sc.remove(this.mesh); this.mesh.dispose(); }
    for (const s of this.squirrels) if (sc) sc.remove(s.model);
    this.mesh = null; this.birds = []; this.squirrels = []; this.trees = [];
  }

  perch(b, tree) {
    b.tree = tree;
    const top = TOP[tree.mesh.userData.style] * tree.s;
    const a = rnd() * TAU, r = 0.4 + rnd() * 1.4;
    b.x = tree.x + Math.cos(a) * r; b.z = tree.z + Math.sin(a) * r;
    b.y = groundHeight(tree.x, tree.z) + top * (0.65 + rnd() * 0.3);
    b.mode = 'perch'; b.t = 0; b.v = 0; b.h = rnd() * TAU;
  }

  /** Gunfire or a blast at P: the birds within r go up. */
  scare(P, r) {
    for (const b of this.birds) if (b.mode === 'perch' && Math.hypot(b.x - P.x, b.z - P.z) < r) this.flush(b, P.x, P.z);
    for (const s of this.squirrels) if (s.mode === 'forage' && Math.hypot(s.x - P.x, s.z - P.z) < r) this.dash(s);
  }

  flush(b, fx, fz) {
    b.mode = 'fly'; b.t = 0; b.life = 10 + rnd() * 18;
    b.h = Math.atan2(b.x - fx, b.z - fz) + (rnd() - 0.5) * 1.2; b.v = 5 + rnd() * 3; b.vy = 3 + rnd() * 3; b.turn = (rnd() - 0.5) * 1.2;
    if (!this.flushAt || this.t - this.flushAt > 1.5) {
      this.flushAt = this.t;
      play('wings_flap', { at: { x: b.x, y: b.y, z: b.z }, ref: 30, vol: 0.6, rate: 1.4 });
      play('bird_alarm', { at: { x: b.x, y: b.y, z: b.z }, ref: 25, vol: 0.5, rate: 0.9 + rnd() * 0.2 });
    }
  }

  dash(s) { s.mode = 'run'; s.t = 0; }

  update(dt) {
    if (!this.mesh) return;
    const g = this.game;
    this.t += dt;
    // who is about, a few times a second: moving vehicles, soldiers
    this.checkT -= dt;
    if (this.checkT <= 0) {
      this.checkT = 0.4;
      this.threats.length = 0;
      for (const u of g.units) if (u.alive) this.threats.push({ x: u.st.x, z: u.st.z, r: Math.abs(u.st.speed) > 1 ? 70 : 26, rs: Math.abs(u.st.speed) > 1 ? 30 : 12 });
      for (const s of g.soldiers) if (s.alive && !s.civ) this.threats.push({ x: s.x, z: s.z, r: 22, rs: 12 });
    }
    const near = (x, z, key) => { for (const q of this.threats) if (Math.hypot(q.x - x, q.z - z) < q[key]) return q; return null; };
    const cam = g.camera.position;
    this.songT -= dt;
    let i = 0;
    for (const b of this.birds) {
      if (b.mode === 'perch') {
        if (b.tree.state !== 'ok') { this.flush(b, b.tree.x, b.tree.z); }
        else if (this.checkT > 0.3) { const q = near(b.x, b.z, 'r'); if (q) this.flush(b, q.x, q.z); }
        if (this.songT <= 0 && rnd() < 0.05 && Math.hypot(b.x - cam.x, b.z - cam.z) < 70) { this.songT = 3 + rnd() * 8; play('bird_song', { at: { x: b.x, y: b.y, z: b.z }, ref: 12, vol: 0.5, rate: 0.9 + rnd() * 0.4 }); }
        dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, b.h, 0); dummy.scale.set(0.45, 1, 1);
      } else {
        b.t += dt;
        // out over the wood, wheeling; up to a height, then down again toward a tree when it is quiet
        b.h += b.turn * dt + Math.sin(b.t * 1.7 + b.ph) * 0.4 * dt;
        const gy = groundHeight(b.x, b.z);
        const wantY = gy + (b.mode === 'land' ? 0 : 14 + Math.sin(b.ph) * 4);
        if (b.mode === 'fly') {
          b.y += Math.max(-3, Math.min(5, (wantY - b.y) * 0.7)) * dt;
          if (b.t > b.life && !near(b.x, b.z, 'r')) {
            const tree = this.tree((t) => Math.hypot(t.x - b.x, t.z - b.z) < 120 && t.state === 'ok');
            if (tree.state === 'ok') { b.mode = 'land'; b.tree = tree; }
          }
        } else {
          // heading for the tree's crown
          const top = groundHeight(b.tree.x, b.tree.z) + TOP[b.tree.mesh.userData.style] * b.tree.s * 0.8;
          const dx = b.tree.x - b.x, dz = b.tree.z - b.z, d = Math.hypot(dx, dz);
          b.h += wrap(Math.atan2(dx, dz) - b.h) * Math.min(1, dt * 3);
          b.y += (top - b.y) * Math.min(1, dt * (d < 15 ? 1.5 : 0.4));
          if (d < 1.2 && Math.abs(b.y - top) < 2) { this.perch(b, b.tree); i++; this.pose(i - 1, b); continue; }
          if (b.tree.state !== 'ok') b.mode = 'fly';
        }
        b.x += Math.sin(b.h) * b.v * dt; b.z += Math.cos(b.h) * b.v * dt;
        b.y = Math.max(b.y, groundHeight(b.x, b.z) + 1.5);
        const flap = 0.55 + 0.45 * Math.abs(Math.sin(b.t * 22 + b.ph));
        dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, b.h, 0); dummy.scale.set(flap + 0.2, 1, 1);
      }
      dummy.updateMatrix();
      this.mesh.setMatrixAt(i++, dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const s of this.squirrels) this.squirrel(s, dt, near);
  }

  pose(i, b) {
    dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, b.h, 0); dummy.scale.set(0.45, 1, 1); dummy.updateMatrix();
    this.mesh.setMatrixAt(i, dummy.matrix);
  }

  squirrel(s, dt, near) {
    const m = s.model, tr = s.tree;
    s.t += dt;
    const base = groundHeight(tr.x, tr.z), cx = tr.x + 0.4, cz = tr.z;
    if (tr.state !== 'ok' && s.mode !== 'hide') { s.mode = 'hide'; s.hide = 30; }
    if (s.mode === 'forage') {
      // a few hops, a pause sitting up, nibbling; never far from its tree
      if (!s.dest || Math.hypot(s.dest.x - s.x, s.dest.z - s.z) < 0.15) {
        if (rnd() < 0.5) { const a = rnd() * TAU, r = 1 + rnd() * 5; s.dest = { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r }; } else s.dest = null;
        s.pause = 0.5 + rnd() * 2.5;
      }
      if (s.pause > 0) { s.pause -= dt; s.sit = true; }
      else if (s.dest) { s.sit = false; this.hop(s, s.dest, 2.2, dt); }
      if (near(s.x, s.z, 'rs')) this.dash(s);
    } else if (s.mode === 'run') {
      s.sit = false;
      this.hop(s, { x: cx, z: cz }, 7, dt);
      if (Math.hypot(cx - s.x, cz - s.z) < 0.5) { s.mode = 'climb'; s.climb = 0; if (rnd() < 0.7) play('squirrel_chatter', { at: { x: s.x, y: base + 1, z: s.z }, ref: 8, vol: 0.5, rate: 0.9 + rnd() * 0.3 }); }
    } else if (s.mode === 'climb') {
      // up the trunk, spiralling, out of sight in the crown
      s.climb += dt * 4.5;
      const a = s.climb * 1.2;
      s.x = tr.x + Math.cos(a) * 0.35; s.z = tr.z + Math.sin(a) * 0.35;
      m.position.set(s.x, base + s.climb, s.z);
      m.rotation.set(-Math.PI / 2 + 0.2, Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI / 2, 0);
      if (s.climb > 5.5) { s.mode = 'hide'; s.hide = 20 + rnd() * 30; m.visible = false; }
      return;
    } else if (s.mode === 'hide') {
      m.visible = false; s.hide -= dt;
      if (s.hide <= 0 && tr.state === 'ok' && !near(tr.x, tr.z, 'r')) { s.mode = 'forage'; s.x = tr.x + 0.4; s.z = tr.z; s.dest = null; s.pause = 1; m.visible = true; }
      return;
    }
    const y = groundHeight(s.x, s.z) + (s.sit ? 0 : Math.abs(Math.sin(s.ph)) * 0.12);
    m.position.set(s.x, y, s.z);
    m.rotation.set(s.sit ? -0.7 : 0, s.h, 0);
    m.visible = true;
  }

  hop(s, to, sp, dt) {
    const dx = to.x - s.x, dz = to.z - s.z, d = Math.hypot(dx, dz) || 1;
    s.h += wrap(Math.atan2(dx, dz) - s.h) * Math.min(1, dt * 12);
    const st = Math.min(d, sp * dt);
    s.x += dx / d * st; s.z += dz / d * st; s.ph += dt * sp * 4;
  }
}
