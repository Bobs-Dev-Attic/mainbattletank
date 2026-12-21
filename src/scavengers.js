// What comes to the dead: vultures (crows in the Balkan hills) that gather high overhead, circle,
// glide down one by one and pick at the bodies, squabbling, and lift off heavily when anything
// comes near or a shot goes off; and flies, a little buzzing cloud over each body that has lain a
// while.

import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';

const rnd = Math.random, TAU = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const MAX_BIRDS = 14, MAX_FLIES = 360, PER_BODY = 12;

// the two kinds: a big brown vulture with a pale ruff and a bare head; a black crow
const KINDS = {
  vulture: { span: 2.1, body: '#4a3a2c', wing: '#3b2e23', tip: '#1f1a16', head: '#c9a48a', ruff: '#d8cbb4', speed: 9, alt: [35, 70], arrive: 15, call: 'vulture_hiss' },
  crow: { span: 0.95, body: '#1d1d22', wing: '#18181c', tip: '#0c0c0e', head: '#1d1d22', ruff: '#26262c', speed: 8, alt: [14, 30], arrive: 8, call: 'crow_caw' },
};

/** A bird of the kind named (KINDS), or one of the given look ({ span, body, wing, tip, head, ruff }). */
export function makeBird(k) {
  const K = typeof k === 'string' ? KINDS[k] : k, s = K.span / 2.1, root = new THREE.Group();
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const box = (w, h, d, c, x, y, z, parent = root) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * s, h * s, d * s), mat(c)); m.position.set(x * s, y * s, z * s); m.castShadow = true; parent.add(m); return m; };
  box(0.32, 0.26, 0.75, K.body, 0, 0, 0); // body
  box(0.36, 0.14, 0.2, K.ruff, 0, 0.08, 0.33); // the ruff round the neck
  const head = new THREE.Group(); head.position.set(0, 0.1 * s, 0.42 * s); root.add(head);
  box(0.12, 0.12, 0.2, K.head, 0, 0.03, 0.08, head);
  box(0.05, 0.06, 0.1, '#8d8478', 0, 0, 0.21, head); // the beak
  box(0.3, 0.05, 0.32, K.tip, 0, 0.02, -0.5); // tail
  const wing = (side) => {
    const g = new THREE.Group(); g.position.set(side * 0.15 * s, 0.07 * s, 0.02 * s); root.add(g);
    box(0.55, 0.04, 0.5, K.wing, side * 0.28, 0, 0, g);
    const outer = new THREE.Group(); outer.position.set(side * 0.55 * s, 0, 0); g.add(outer);
    box(0.5, 0.035, 0.38, K.tip, side * 0.25, 0, -0.03, outer);
    return { g, outer };
  };
  const L = wing(-1), R = wing(1);
  // legs, only seen on the ground
  const legs = new THREE.Group(); root.add(legs);
  box(0.04, 0.22, 0.04, '#8d8478', -0.08, -0.22, 0.02, legs); box(0.04, 0.22, 0.04, '#8d8478', 0.08, -0.22, 0.02, legs);
  return { root, head, L, R, legs, lift: 0.33 * s };
}

class Bird {
  constructor(game, kind, body) {
    this.game = game; this.kind = kind; this.K = KINDS[kind];
    const m = makeBird(kind);
    Object.assign(this, { root: m.root, headB: m.head, L: m.L, R: m.R, legs: m.legs, lift: m.lift });
    game.world.scene.add(this.root);
    this.body = body;
    // in from far off, high up
    const a = rnd() * TAU, P = body;
    this.alt = this.K.alt[0] + rnd() * (this.K.alt[1] - this.K.alt[0]);
    this.x = P.x + Math.cos(a) * 260; this.z = P.z + Math.sin(a) * 260; this.y = groundHeight(this.x, this.z) + this.alt + 20;
    this.ringR = 14 + rnd() * 18; this.ringA = rnd() * TAU; this.dir = rnd() < 0.5 ? 1 : -1;
    this.mode = 'come'; this.t = rnd() * 10; this.modeT = 0; this.flap = 0; this.heading = 0; this.bank = 0;
    this.landAfter = 12 + rnd() * 30; this.fear = 0; this.pitch = 0; this.peck = 0; this.wingsOut = 0;
  }

  /** Take off: a shot, a blast, someone too close. */
  scare(fx, fz) {
    if (this.mode === 'feed' || this.mode === 'land') {
      this.mode = 'up'; this.modeT = 0; this.fear = 25 + rnd() * 20;
      const dx = this.x - (fx ?? this.x + rnd() - 0.5), dz = this.z - (fz ?? this.z + rnd() - 0.5);
      this.heading = Math.atan2(dx, dz) + (rnd() - 0.5);
      const at = { x: this.x, y: this.y, z: this.z };
      if (this.kind === 'crow') {
        if (rnd() < 0.6) play('wings_flap', { at, ref: 8, vol: 0.7, rate: 1.4 });
        // one alarm for the lot of them, not one per bird
        if (Scavengers.alarmT <= 0) { Scavengers.alarmT = 2.5; play('crow_alarm', { at, ref: 25, vol: 0.75, rate: 0.9 + rnd() * 0.2 }); } else if (rnd() < 0.3) play('crow_caw', { at, ref: 25, vol: 0.5, rate: 0.9 + rnd() * 0.3 });
      } else if (rnd() < 0.8) play('vulture_takeoff', { at, ref: 14, vol: 0.8, rate: 0.9 + rnd() * 0.2 });
    } else this.fear = Math.max(this.fear, 15 + rnd() * 15);
  }

  update(dt, sc) {
    const b = this.body, K = this.K;
    this.t += dt; this.modeT += dt; this.fear = Math.max(0, this.fear - dt);
    const gB = groundHeight(b.x, b.z);
    let flying = true, want = null, sp = K.speed;
    switch (this.mode) {
      case 'come': case 'circle': {
        // wheeling round over the body, each on its own ring and height
        this.ringA += this.dir * sp / this.ringR * dt * 0.8;
        const cx = b.x + Math.cos(this.ringA) * this.ringR, cz = b.z + Math.sin(this.ringA) * this.ringR;
        want = { x: cx, y: gB + this.alt + Math.sin(this.t * 0.3) * 3, z: cz };
        if (this.mode === 'come' && Math.hypot(cx - this.x, cz - this.z) < 15) { this.mode = 'circle'; this.modeT = 0; }
        // come down when it's quiet: a few at a time, the bold first
        if (this.mode === 'circle' && b.ok && this.fear <= 0 && this.modeT > this.landAfter && sc.landed(b) < (this.kind === 'crow' ? 5 : 4) && sc.quiet(b, 30)) {
          this.mode = 'land'; this.modeT = 0;
          const a = rnd() * TAU, r = 0.8 + rnd() * 1.2;
          this.spot = { x: b.x + Math.cos(a) * r, z: b.z + Math.sin(a) * r };
        }
        if (!b.ok && this.modeT > 20) { this.mode = 'leave'; this.modeT = 0; }
        break;
      }
      case 'land': { // a long glide down, a flare, feet out
        const s = this.spot, gy = groundHeight(s.x, s.z) + this.lift, d = Math.hypot(s.x - this.x, s.z - this.z);
        want = { x: s.x, y: d > 12 ? gy + Math.min(this.y - gy, d * 0.6) : gy, z: s.z };
        sp = Math.max(2.2, Math.min(K.speed, d * 0.9));
        if (d < 0.5 && this.y - gy < 0.4) {
          this.mode = 'feed'; this.modeT = 0; this.y = gy; this.hopT = 1 + rnd() * 3;
          play(this.kind === 'crow' ? 'wings_flap' : 'vulture_land', { at: { x: this.x, y: this.y, z: this.z }, ref: this.kind === 'crow' ? 6 : 12, vol: 0.6, rate: this.kind === 'crow' ? 1.5 : 0.9 + rnd() * 0.2 });
        }
        if (this.fear > 0 || !sc.quiet(b, 22)) { this.mode = 'circle'; this.modeT = 0; this.landAfter = 10 + rnd() * 20; }
        break;
      }
      case 'feed': { // on the ground: tearing at it, wings half spread to keep the others off
        flying = false;
        this.y = groundHeight(this.x, this.z) + this.lift;
        const want2 = Math.atan2(b.x - this.x, b.z - this.z);
        this.heading += wrap(want2 - this.heading) * Math.min(1, dt * 2);
        this.peck = Math.max(0, Math.sin(this.t * 5 + this.ringA)) ** 3;
        this.wingsOut = Math.max(0, this.wingsOut - dt * 2);
        this.hopT -= dt;
        if (this.hopT <= 0) {
          // a hop and a squabble with the neighbour
          this.hopT = 1.5 + rnd() * 4; this.wingsOut = 1;
          const a = rnd() * TAU; this.x = b.x + (this.x - b.x) * 0.7 + Math.cos(a) * 0.4; this.z = b.z + (this.z - b.z) * 0.7 + Math.sin(a) * 0.4;
          const at = { x: this.x, y: this.y, z: this.z }, crowd = sc.landed(b) > 1;
          if (crowd && rnd() < 0.3) play(this.kind === 'crow' ? 'crow_squabble' : 'vulture_squabble', { at, ref: 14, vol: 0.6, rate: 0.9 + rnd() * 0.2 });
          else if (rnd() < 0.35) play(K.call, { at, ref: 14, vol: 0.5, rate: 0.85 + rnd() * 0.3 });
          else if (this.kind === 'vulture' && rnd() < 0.4) play('vulture_grunt', { at, ref: 10, vol: 0.5, rate: 0.85 + rnd() * 0.3 });
        }
        // the small sounds of feeding, heard only up close
        if ((this.peckT = (this.peckT ?? rnd() * 4) - dt) <= 0) {
          this.peckT = 2.5 + rnd() * 4;
          play(this.kind === 'crow' ? 'crow_peck' : 'vulture_grunt', { at: { x: this.x, y: this.y, z: this.z }, ref: 4, vol: 0.35, rate: 0.9 + rnd() * 0.2 });
        }
        if (!b.ok || this.modeT > 60 + rnd() * 60) { this.scare(); this.fear = 0; this.mode = b.ok ? 'up' : 'leave'; }
        if (!sc.quiet(b, 14)) this.scare(sc.threat && sc.threat.x, sc.threat && sc.threat.z);
        break;
      }
      case 'up': { // heavy wingbeats, climbing away
        want = { x: this.x + Math.sin(this.heading) * 20, y: gB + this.alt, z: this.z + Math.cos(this.heading) * 20 };
        if (this.y > gB + this.alt * 0.6 || this.modeT > 8) { this.mode = 'circle'; this.modeT = 0; this.landAfter = 15 + rnd() * 25; }
        break;
      }
      case 'leave': {
        want = { x: this.x + Math.sin(this.heading) * 50, y: this.y + 8, z: this.z + Math.cos(this.heading) * 50 };
        if (this.modeT > 30) return false;
        break;
      }
    }
    if (flying && want) {
      const dx = want.x - this.x, dz = want.z - this.z, dy = want.y - this.y;
      const h = Math.atan2(dx, dz), turn = wrap(h - this.heading);
      this.heading += Math.max(-1.2 * dt, Math.min(1.2 * dt, turn * 2 * dt));
      this.bank += (Math.max(-0.6, Math.min(0.6, -turn * 1.2)) - this.bank) * Math.min(1, dt * 2);
      const fwd = this.mode === 'land' ? Math.min(sp, Math.hypot(dx, dz) * 1.5 + 0.5) : sp;
      this.x += Math.sin(this.heading) * fwd * dt; this.z += Math.cos(this.heading) * fwd * dt;
      const climb = Math.max(-4, Math.min(this.mode === 'up' ? 4 : 2.5, dy));
      this.y += climb * dt;
      this.pitch = -climb * 0.08;
      // flapping when climbing or slow, gliding otherwise
      const beat = this.mode === 'up' || climb > 0.8 || (this.mode === 'land' && Math.hypot(dx, dz) < 4);
      this.flap = beat ? this.flap + dt * (this.kind === 'crow' ? 16 : 9) : this.flap;
      const ground = groundHeight(this.x, this.z) + this.lift;
      if (this.y < ground) this.y = ground;
      if (this.kind === 'vulture' && !beat && Scavengers.whooshT <= 0) {
        const cp = this.game.camera.position;
        if (Math.hypot(cp.x - this.x, cp.y - this.y, cp.z - this.z) < 16) { Scavengers.whooshT = 6; play('vulture_whoosh', { at: { x: this.x, y: this.y, z: this.z }, ref: 8, vol: 0.6, rate: 0.9 + rnd() * 0.2 }); }
      }
      this.wingsUp = beat ? Math.sin(this.flap) * 0.9 : Math.sin(this.t * 0.8) * 0.06 + (this.kind === 'vulture' ? 0.12 : 0.04); // a vulture's shallow V
    }
    this.pose(flying);
    return true;
  }

  pose(flying) {
    const r = this.root;
    r.position.set(this.x, this.y, this.z);
    r.rotation.set(flying ? this.pitch : -0.25, this.heading, flying ? this.bank : 0, 'YXZ');
    const w = flying ? this.wingsUp : 0;
    if (flying) {
      this.L.g.rotation.set(0, 0, -w); this.R.g.rotation.set(0, 0, w);
      this.L.outer.rotation.set(0, 0, -w * 0.4); this.R.outer.rotation.set(0, 0, w * 0.4);
      this.L.g.scale.set(1, 1, 1); this.R.g.scale.set(1, 1, 1);
    } else {
      // folded along the back, or half open in a squabble
      const o = this.wingsOut;
      this.L.g.rotation.set(0, -1.3 + o * 0.9, 0.3 - o * 0.6); this.R.g.rotation.set(0, 1.3 - o * 0.9, -0.3 + o * 0.6);
      this.L.outer.rotation.set(0, -1.6 + o * 1.2, 0); this.R.outer.rotation.set(0, 1.6 - o * 1.2, 0);
    }
    this.legs.visible = !flying || this.mode === 'land';
    this.headB.rotation.x = flying ? 0 : 0.3 + this.peck * 1.1;
  }

  remove() { this.game.world.scene.remove(this.root); }
}

export class Scavengers {
  constructor(game) {
    this.game = game; this.birds = []; this.checkT = 0;
    this.flyPos = new Float32Array(MAX_FLIES * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.flyPos, 3));
    this.flies = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#111111', size: 0.035, sizeAttenuation: true }));
    this.flies.frustumCulled = false;
    this.buzzT = 0; this.scene = null; this.bodies = new Map(); this.flockT = 5;
  }

  /** The dead that draw them: bodies lying a while and still to be seen. */
  dead() {
    const out = [];
    for (const s of this.game.soldiers) if (!s.alive && s.model.visible && s.deadT > 6 && s.sink < 0.05) out.push(s);
    for (const d of this.game.dogs) if (!d.alive && d.model.visible && d.deadT > 6) out.push(d);
    return out;
  }

  /** How many birds are down on this body. */
  landed(b) { let n = 0; for (const o of this.birds) if (o.body === b && (o.mode === 'feed' || o.mode === 'land')) n++; return n; }

  /** Nothing moving near the body: no vehicle within r (or moving within 2r), nobody on foot near. */
  quiet(b, r) {
    const g = this.game;
    this.threat = null;
    for (const u of g.units) {
      if (!u.alive) continue;
      const d = Math.hypot(u.st.x - b.x, u.st.z - b.z), moving = Math.abs(u.st.speed || 0) > 1;
      if (d < r || (moving && d < r * 2)) { this.threat = u.st; return false; }
    }
    for (const s of g.soldiers) if (s.alive && !s.lying && Math.abs(s.x - b.x) < r * 0.4 && Math.abs(s.z - b.z) < r * 0.4) { this.threat = s; return false; }
    return true;
  }

  /** A shot or a blast at P: every bird down within r takes off. */
  scare(P, r) {
    for (const o of this.birds) if (Math.abs(o.x - P.x) < r && Math.abs(o.z - P.z) < r) o.scare(P.x, P.z);
  }

  update(dt) {
    const g = this.game;
    Scavengers.alarmT -= dt; Scavengers.whooshT -= dt;
    // crows wheeling over the dead call to each other now and then; vultures circle in silence
    if ((this.flockT -= dt) <= 0) {
      this.flockT = 8 + rnd() * 12;
      const up = this.birds.filter((o) => o.kind === 'crow' && (o.mode === 'circle' || o.mode === 'come'));
      if (up.length >= 2) { const o = up[Math.floor(rnd() * up.length)]; play('crow_flock', { at: { x: o.x, y: o.y, z: o.z }, ref: 40, vol: 0.6, rate: 0.92 + rnd() * 0.16 }); }
    }
    if (this.scene !== g.world.scene) { if (this.scene) this.scene.remove(this.flies); this.scene = g.world.scene; this.scene.add(this.flies); }
    this.checkT -= dt;
    if (this.checkT <= 0) {
      this.checkT = 3;
      const dead = this.dead();
      for (const b of dead) {
        // the first come after a while; more as it lies longer, up to a handful a body
        const K = KINDS[this.kind()], have = this.birds.filter((o) => o.body === b).length;
        const want = Math.min(this.kind() === 'crow' ? 5 : 4, Math.floor((b.deadT - K.arrive) / 12) + 1);
        if (have < want && this.birds.length < MAX_BIRDS && rnd() < 0.5) this.birds.push(new Bird(g, this.kind(), b));
      }
    }
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const o = this.birds[i];
      o.body.ok = o.body.model.visible && (o.body.sink === undefined || o.body.sink < 0.05);
      if (!o.update(dt, this)) { o.remove(); this.birds.splice(i, 1); }
    }
    this.updateFlies(dt);
  }

  kind() { return this.game.world.T && this.game.world.T.terrain === 'hills' ? 'crow' : 'vulture'; }

  updateFlies(dt) {
    const g = this.game, P = this.flyPos, t = g.time || 0, cp = g.camera.position;
    let n = 0, near = 1e9;
    for (const s of g.soldiers) {
      if (s.alive || !s.model.visible || s.deadT < 10 || s.sink > 0.1 || n + PER_BODY > MAX_FLIES) continue;
      const gy = groundHeight(s.x, s.z) + 0.25 - s.sink;
      // each fly on its own looping, darting orbit round the body
      for (let k = 0; k < PER_BODY; k++) {
        const a = t * (2.5 + k * 0.37) + k * 1.7 + s.seed[0] * 9, b = t * (3.1 + k * 0.23) + k;
        const r = 0.15 + 0.4 * Math.abs(Math.sin(t * 0.7 + k * 2.3));
        P[n * 3] = s.cx + Math.cos(a) * r + Math.sin(b * 2.3) * 0.1;
        P[n * 3 + 1] = gy + 0.15 + 0.25 * Math.abs(Math.sin(b)) + Math.sin(a * 3) * 0.05;
        P[n * 3 + 2] = s.cz + Math.sin(a) * r + Math.cos(b * 1.9) * 0.1;
        n++;
      }
      near = Math.min(near, Math.hypot(s.cx - cp.x, s.cz - cp.z));
    }
    this.flies.geometry.setDrawRange(0, n);
    this.flies.geometry.attributes.position.needsUpdate = true;
    this.flies.visible = n > 0;
    this.buzzT -= dt;
    if (near < 9 && this.buzzT <= 0) { this.buzzT = 2.6; play('flies_buzz', { vol: 0.5 * (1 - near / 9), rate: 0.95 + rnd() * 0.1 }); }
  }

  clear() { for (const o of this.birds) o.remove(); this.birds = []; this.flies.geometry.setDrawRange(0, 0); }
}

/** Shared cooldowns, so a flock taking off is one alarm and a pass overhead one whoosh. */
Scavengers.alarmT = 0;
Scavengers.whooshT = 0;
