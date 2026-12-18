// Bridges that take damage and come down. The stone road bridges (city.js bridgeModels) are built
// in sections, and each of the three spans over the river can be knocked down on its own: shells
// and bombs chip it and blacken it, then the parapets go over into the water, then the span cracks
// and sags, its loose stones shifting and dropping as the wind works at it, and at the last it
// breaks up and falls into the river in great blocks, leaving a gap in the road (terrain.js
// dropSpan) that anything on it goes down through. And rope footbridges hang across the river,
// planks slung on ropes, swaying in the wind; a blast near one blows its planks out, and once it's
// broken through it goes, plank after plank dropping into the water.
import * as THREE from 'three';
import { bridgeLocal, deckAt, dropSpan, mendBridges, gridHeight, riverX, riverLevel, RIVER_HALF } from './terrain.js';
import { WIND } from './treefx.js';
import { play } from './audio.js';

const HP = 1400; // a span: about eight 120 mm HE rounds in the right place, or three or four shells from the guns
const STONE = new THREE.Color('#a29b8c'), SOOT = new THREE.Color('#3a3632');
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const WOOD = new THREE.MeshLambertMaterial({ color: '#7a5a3a', flatShading: true });
const ROPE = new THREE.MeshLambertMaterial({ color: '#8a7a5a', flatShading: true });
const FOOTBRIDGES = [60, -1000]; // where along the river (z) the footbridges cross: clear of the fords and the stone bridges
const NP = 34; // planks in a footbridge

export class BridgeFX {
  constructor(game) {
    this.game = game;
    this.stone = [];
    this.foot = [];
    this.debris = [];
    this.falls = [];
    this.t = 0;
    this.v = new THREE.Vector3();
  }

  /** The world's bridges: its stone bridges' sections, and footbridges hung across its river. */
  setWorld(world) {
    this.world = world;
    this.stone = world.stoneBridges || [];
    if (world.footbridges) { this.foot = world.footbridges; return; }
    this.foot = world.footbridges = world.T && world.T.river ? FOOTBRIDGES.map((z) => this.hang(world.scene, z)) : [];
  }

  /** Everything whole again for a new mission. */
  reset() {
    mendBridges();
    for (const d of this.debris) this.world.scene.remove(d.mesh);
    this.debris = []; this.falls = [];
    for (const B of this.stone) for (const s of B.sections) {
      s.hp = HP; s.down = false; s.cracked = false;
      s.group.visible = true; s.group.position.set(0, 0, 0);
      s.stone.color.copy(STONE);
      for (const p of s.parapets) p.visible = true;
    }
    for (const F of this.foot) {
      F.broken.fill(false); F.gone = false; F.goT = 0; F.snapped = false;
      for (const r of F.ropes) r.visible = true;
    }
  }

  // ---- the stone bridges ----

  /** A blast at P (radius r, damage dmg, by whom): the spans it reaches take their share. */
  blast(P, r, dmg, by) {
    for (const B of this.stone) {
      const L = bridgeLocal(B.b, P.x, P.z), hw = B.b.width / 2;
      if (Math.abs(L.t) > hw + r + 2 || L.s < B.sections[0].a - r || L.s > B.sections[B.sections.length - 1].c + r) continue;
      for (const s of B.sections) {
        if (!s.span || s.down) continue;
        const ds = Math.max(0, s.a - L.s, L.s - s.c), dt = Math.max(0, Math.abs(L.t) - hw);
        const dy = Math.max(0, P.y - (s.deck + 1.5), s.bed - P.y);
        const d = Math.hypot(ds, dt, dy);
        if (d > r + 1) continue;
        this.hurt(B, s, dmg * (1 - d / (r + 1)) * (d < 1 ? 1.5 : 1), P, by);
      }
    }
  }

  hurt(B, s, dmg, P, by) {
    const g = this.game;
    s.hp -= dmg;
    const f = Math.max(0, s.hp) / HP;
    // chips of stone off the face, and the stone blackening
    g.effects.bricksFrom(P, STONE, 3 + Math.min(10, dmg / 40), 5, null, 0.15);
    s.stone.color.copy(STONE).lerp(SOOT, (1 - f) * 0.55);
    if (f < 0.55 && s.parapets.some((p) => p.visible)) this.parapetsDown(B, s);
    if (f < 0.3 && !s.cracked) {
      s.cracked = true;
      play('brick_debris', { at: P, ref: 50, vol: 0.7 });
      play('bridge_creak', { at: P, ref: 70, vol: 1 });
      g.say?.('THE BRIDGE IS BREAKING UP!', 'radio');
    }
    if (s.hp <= 0) this.collapse(B, s, by);
  }

  /** Where (s along, y up, t across) on bridge B is in the world. */
  at(B, s, y, t) {
    const b = B.b;
    return new THREE.Vector3(b.x + b.dx * s - b.dz * t, y, b.z0 + b.dz * s + b.dx * t);
  }

  /** The parapets of a span go over, in blocks, into the water. */
  parapetsDown(B, s) {
    for (const p of s.parapets) p.visible = false;
    const hw = B.b.width / 2 - 0.25;
    for (const side of [1, -1]) {
      for (let x = s.a + 0.8; x < s.c; x += 1.8) {
        const p = this.at(B, x, deckAt(B.b, x) + 0.6, side * hw);
        this.chunk(p, [1.6, 1.2, 0.5], B, s, { x: -B.b.dz * side * 1.5, y: 1, z: B.b.dx * side * 1.5 }, s.stone, Math.random() * 0.4);
      }
    }
    play('brick_debris', { at: this.at(B, (s.a + s.c) / 2, s.deck, 0), ref: 50, vol: 0.8 });
  }

  /** A span gives way: it breaks into blocks that fall into the river, the middle first, and the
   *  road is cut. Anyone on it goes down with it. */
  collapse(B, s, by) {
    const g = this.game, b = B.b;
    s.down = true; s.group.visible = false;
    dropSpan(s.bridge, s.a, s.c);
    const mid = (s.a + s.c) / 2, L = s.c - s.a, w = b.width;
    for (let x = s.a + 1.3; x < s.c; x += 2.6) {
      for (const t of [-w / 3, 0, w / 3]) {
        const p = this.at(B, x, deckAt(b, x) - 0.9, t);
        const late = Math.abs(x - mid) / L * 0.9 + Math.random() * 0.2;
        this.chunk(p, [2.5, 1.8, w / 3 - 0.1], B, s, { x: (Math.random() - 0.5) * 1.5, y: -0.5, z: (Math.random() - 0.5) * 1.5 }, s.stone, late);
      }
      // and the arch's ring below
      this.chunk(this.at(B, x, s.deck - 3.2, (Math.random() - 0.5) * w * 0.6), [2.2, 1.4, w * 0.8], B, s, { x: 0, y: -0.3, z: 0 }, s.stone, Math.abs(x - mid) / L * 0.9 + 0.3);
    }
    const P = this.at(B, mid, s.deck, 0);
    for (let i = 0; i < 18; i++) g.effects.dust(P.x + (Math.random() - 0.5) * L, s.deck - Math.random() * 4, P.z + (Math.random() - 0.5) * w, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2.6);
    play('bridge_fall', { at: P, ref: 120, vol: 1 });
    play('brick_debris', { at: P, ref: 60, vol: 1 });
    g.say?.('THE BRIDGE IS DOWN!', 'radio');
    // the vehicles on it go down with it: the fall hurts them, when they land (fallen())
    for (const u of g.units) {
      if (!u.alive || !u.st) continue;
      const l = bridgeLocal(b, u.st.x, u.st.z);
      if (l.s > s.a - u.spec.length / 3 && l.s < s.c + u.spec.length / 3 && Math.abs(l.t) < b.width / 2 + 1 && u.st.y > s.bed + 3) {
        const h = u.st.y - Math.max(s.bed, B.water - 1);
        this.falls.push({ u, h, t: Math.sqrt((2 * h) / 9.8) + 0.15, by });
      }
    }
    // the people on it fall with it
    for (const o of g.soldiers) {
      if (!o.alive) continue;
      const l = bridgeLocal(b, o.x, o.z);
      if (l.s > s.a && l.s < s.c && Math.abs(l.t) < b.width / 2 + 0.5 && o.y > s.bed + 3) g.hurtSoldier(o, 10 + Math.random() * 10, by, { dir: { x: 0, y: -1, z: 0 }, loc: Math.random(), p: { x: o.x, y: o.y + 1, z: o.z } });
    }
  }

  /** A span that was already down when we got there (a mission's setting): gone, quietly, with
   *  its rubble lying in the river. */
  wrecked(B, s) {
    s.hp = 0; s.down = true; s.cracked = true; s.group.visible = false;
    dropSpan(s.bridge, s.a, s.c);
    for (let x = s.a + 1.5; x < s.c; x += 3) {
      const p = this.at(B, x, B.water + 0.2, (Math.random() - 0.5) * B.b.width * 0.7);
      this.chunk(p, [2.4, 1.6, 2.6], B, s, { x: 0, y: -1, z: 0 }, s.stone, 0);
    }
  }

  /** A vehicle lands after falling h metres with a span: the heavier and the further it fell, the
   *  worse (a tank's wrecked suspension and a thrown track; a soft vehicle smashed), the water
   *  breaking the fall a little. Whoever brought the span down is to blame. */
  landed(f) {
    const g = this.game, u = f.u;
    if (!u.alive) return;
    const st = u.st, soft = u.spec.mass < 20000;
    const k = Math.min(1, (f.h / 12) * (soft ? 1.6 : 1));
    const p = { x: st.x, y: st.y + 1, z: st.z };
    g.effects.splash(st.x, st.y + 0.5, st.z, 0, 0, 1.6);
    for (let i = 0; i < 6; i++) g.effects.dust(st.x + (Math.random() - 0.5) * 4, st.y, st.z + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 1.6);
    play('metal_crunch', { at: p, ref: 60, vol: 1 });
    play('big_splash', { at: p, ref: 50, vol: 1 });
    if (st.mobility > 0.45) st.mobility = soft ? 0 : 0.45; // a thrown track, broken axles
    g.damageUnit(u, u.maxHp * k * (0.55 + Math.random() * 0.25), f.by && f.by.side === 'blue' && u.side === 'blue' ? null : f.by, { through: true, face: 'top', ammo: { size: 0 }, p });
    if (u === g.player && u.alive) { g.crew.shake = 1.6; g.vibrate?.([250, 60, 150]); g.radioCall('DRIVER: WE WENT DOWN WITH THE BRIDGE! TRACK DAMAGED!', 'vo_bridge_fall'); }
  }

  /** A falling block of masonry or a plank: tumbling down, a splash where it hits the water, and
   *  at rest on the river bed (or floating off, for wood). */
  chunk(p, size, B, s, v, mat, delay = 0, wood = false) {
    const m = new THREE.Mesh(UNIT_BOX, mat);
    m.scale.set(size[0], size[1], size[2]);
    m.position.copy(p);
    m.rotation.y = Math.atan2(-B.b.dz, B.b.dx);
    m.castShadow = true;
    this.world.scene.add(m);
    this.debris.push({ mesh: m, v: { ...v }, w: { x: (Math.random() - 0.5) * 2, z: (Math.random() - 0.5) * 2 }, delay, wet: false, wood, big: !wood && size[0] * size[1] * size[2] > 4,
      water: B.water, floor: s.bed + size[1] * 0.4, life: wood ? 25 : Infinity });
  }

  // ---- the footbridges ----

  /** A rope footbridge across the river at z: a timber A-frame on each bank, ropes, planks. */
  hang(scene, z) {
    const x0 = riverX(z), half = RIVER_HALF + 7;
    const water = riverLevel(z);
    // slung high enough that its sag still clears the water
    const ends = [-1, 1].map((sg) => { const x = x0 + sg * half, gh = gridHeight(x, z); return { x, gh, y: Math.max(gh + 1.0, water + 4.2) }; });
    const g = new THREE.Group();
    // the frames on the banks
    for (const e of ends) {
      for (const dz of [-0.9, 0.9]) {
        const h = e.y + 1.2 - e.gh + 0.3, post = new THREE.Mesh(UNIT_BOX, WOOD); post.scale.set(0.22, h, 0.22); post.position.set(e.x, e.gh - 0.3 + h / 2, z + dz); g.add(post);
      }
      const bar = new THREE.Mesh(UNIT_BOX, WOOD); bar.scale.set(0.2, 0.2, 2.0); bar.position.set(e.x, e.y + 1.2, z); g.add(bar);
    }
    const planks = new THREE.InstancedMesh(UNIT_BOX, WOOD, NP);
    planks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    planks.castShadow = true;
    g.add(planks);
    // four ropes (two to hold, two under the planks), each a chain of thin segments
    const ropes = [];
    for (let k = 0; k < 4; k++) {
      const r = new THREE.InstancedMesh(UNIT_BOX, ROPE, NP + 1);
      r.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      g.add(r); ropes.push(r);
    }
    scene.add(g);
    const F = { z, ends, g, planks, ropes, broken: new Array(NP).fill(false), gone: false, goT: 0, sag: 2.2, phase: Math.random() * 6, water, bed: water - 3, m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler() };
    this.pose(F, 0, 0);
    return F;
  }

  /** Point u (0..1) along a footbridge, swayed: its centre line hangs in a curve between the
   *  banks, and the wind swings the middle sideways and lifts it. */
  point(F, u, sway, bob) {
    const [A, B] = F.ends, k = Math.sin(Math.PI * u);
    return { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u - F.sag * 4 * u * (1 - u) + bob * k, z: F.z + sway * k, roll: sway * 0.35 * Math.cos(Math.PI * u) + sway * 0.25 * k };
  }

  pose(F, sway, bob) {
    const { m, q, e } = F, pos = new THREE.Vector3(), sc = new THREE.Vector3();
    for (let i = 0; i < NP; i++) {
      const u = (i + 0.5) / NP, p = this.point(F, u, sway, bob);
      if (F.broken[i]) { sc.set(0, 0, 0); } else sc.set((Math.abs(F.ends[1].x - F.ends[0].x) / NP) * 0.75, 0.07, 1.5);
      e.set(p.roll, 0, 0); q.setFromEuler(e); pos.set(p.x, p.y, p.z);
      m.compose(pos, q, sc); F.planks.setMatrixAt(i, m);
    }
    F.planks.instanceMatrix.needsUpdate = true;
    const rope = [[0.95, 1.0], [-0.95, 1.0], [0.75, -0.05], [-0.75, -0.05]];
    rope.forEach(([dz, dy], k) => {
      const R = F.ropes[k];
      for (let i = 0; i <= NP; i++) {
        const u0 = i / (NP + 1), u1 = (i + 1) / (NP + 1);
        const a = this.point(F, u0, sway, bob), b = this.point(F, u1, sway, bob);
        const ax = a.x, ay = a.y + dy, az = a.z + dz, bx = b.x, by = b.y + dy, bz = b.z + dz;
        const len = Math.hypot(bx - ax, by - ay, bz - az);
        pos.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
        e.set(0, Math.atan2(-(bz - az), bx - ax), Math.atan2(by - ay, Math.hypot(bx - ax, bz - az)), 'YZX'); q.setFromEuler(e);
        sc.set(len, 0.05, 0.05);
        m.compose(pos, q, sc); R.setMatrixAt(i, m);
      }
      R.instanceMatrix.needsUpdate = true;
    });
  }

  /** A blast near a footbridge blows out the planks it reaches; broken through, the rest follow. */
  footBlast(P, r) {
    for (const F of this.foot) {
      if (F.gone || Math.abs(P.z - F.z) > r + 6) continue;
      let hit = 0;
      for (let i = 0; i < NP; i++) {
        if (F.broken[i]) continue;
        const p = this.point(F, (i + 0.5) / NP, 0, 0);
        if (Math.hypot(p.x - P.x, p.y - P.y, p.z - P.z) < r * 0.8 + 1.5) { this.dropPlank(F, i, P); hit++; }
      }
      if (hit) { play('plank_break', { at: P, ref: 30, vol: 0.8 }); if (!F.snapped) { F.snapped = true; play('rope_snap', { at: P, ref: 40, vol: 0.9 }); } F.goT = 0.4; }
    }
  }

  dropPlank(F, i, from) {
    F.broken[i] = true;
    const p = this.point(F, (i + 0.5) / NP, 0, 0), fake = { b: { dx: 1, dz: 0 }, water: F.water };
    const v = from ? { x: (p.x - from.x) * 0.6, y: 2 + Math.random() * 2, z: (p.z - from.z) * 0.6 } : { x: 0, y: 0, z: 0 };
    this.chunk(new THREE.Vector3(p.x, p.y, p.z), [0.55, 0.07, 1.5], fake, { bed: F.bed }, v, WOOD, 0, true);
  }

  update(dt) {
    const g = this.game;
    this.t += dt;
    const cam = g.camera.position, W = WIND.wind.value, str = Math.min(1.6, W.z || 0);
    // the footbridges sway; a broken one comes apart, plank by plank
    for (const F of this.foot) {
      if (F.gone) continue;
      if (F.broken.some(Boolean)) {
        F.goT -= dt;
        if (F.goT <= 0) {
          F.goT = 0.12;
          // the planks next to a gap go next
          const next = F.broken.findIndex((b, i) => !b && (F.broken[i - 1] || F.broken[i + 1]));
          if (next >= 0) this.dropPlank(F, next, null);
          else { F.gone = true; for (const r of F.ropes) r.visible = false; play('rope_snap', { at: this.point(F, 0.5, 0, 0), ref: 40, vol: 1 }); }
        }
      }
      if ((F.z - cam.z) ** 2 + (F.ends[0].x - cam.x) ** 2 > 600 * 600) continue;
      const sway = (0.25 + 0.55 * str) * Math.sin(this.t * 0.9 + F.phase) * (0.7 + 0.3 * Math.sin(this.t * 0.31)) * Math.sign(W.y || 1);
      const bob = 0.12 * str * Math.sin(this.t * 1.6 + F.phase);
      this.pose(F, sway, bob);
    }
    // a cracked span sags, and the wind sets it working: loose stones fall now and then
    for (const B of this.stone) for (const s of B.sections) {
      if (!s.cracked || s.down) continue;
      s.group.position.y = -0.18 + Math.sin(this.t * 1.3 + s.a) * 0.03 * (0.4 + str);
      if (Math.random() < dt * (0.08 + str * 0.1)) play('bridge_creak', { at: this.at(B, (s.a + s.c) / 2, s.deck, 0), ref: 50, vol: 0.6 + str * 0.3 });
      if (Math.random() < dt * (0.3 + str * 0.4)) {
        const x = s.a + Math.random() * (s.c - s.a);
        this.chunk(this.at(B, x, s.deck - 2.5, (Math.random() - 0.5) * B.b.width), [0.5, 0.4, 0.5], B, s, { x: 0, y: 0, z: 0 }, s.stone);
      }
    }
    // vehicles that went down with a span hit the bottom
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const f = this.falls[i];
      if ((f.t -= dt) > 0) continue;
      this.falls.splice(i, 1);
      this.landed(f);
    }
    // the falling pieces
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i], m = d.mesh;
      if (d.delay > 0) { d.delay -= dt; continue; }
      if (d.rest) {
        if (d.wood && (d.life -= dt) <= 0) { this.world.scene.remove(m); this.debris.splice(i, 1); }
        else if (d.wood) { m.position.z += dt * 0.6; } // carried off downstream
        continue;
      }
      const inWater = m.position.y < d.water;
      if (inWater && !d.wet) {
        d.wet = true; d.v.y *= 0.3; d.v.x *= 0.4; d.v.z *= 0.4;
        g.effects.splash(m.position.x, d.water, m.position.z, 0, 0, d.wood ? 0.4 : 1.6);
        if (!d.wood && Math.random() < 0.3) play(d.big ? 'big_splash' : 'water_splash', { at: m.position, ref: 40, vol: 0.8 });
      }
      d.v.y -= (inWater ? (d.wood ? -2 : 3) : 9.8) * dt;
      m.position.x += d.v.x * dt; m.position.y += d.v.y * dt; m.position.z += d.v.z * dt;
      m.rotation.x += d.w.x * dt; m.rotation.z += d.w.z * dt;
      if (d.wood && inWater && m.position.y > d.water - 0.1) { m.position.y = d.water; d.rest = true; } // afloat
      else if (m.position.y <= d.floor) { m.position.y = d.floor; d.rest = true; }
    }
  }
}
