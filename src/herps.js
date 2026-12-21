// Frogs and snakes (wildsound.js has what they do). The frogs are heard, not seen: a chorus from
// the Balkan river, its lakes and its streams, by how near the water the ear is, hushed when a
// vehicle comes down to the water, with a plop or two as they jump in. The snakes are small
// models in the open ground round the tank that lie basking, hiss (a cobra rearing, its hood
// spread; a viper rasping its coils) at whatever comes close, and slither off into cover. One a
// tank runs over is crushed. And the small things on the ground: lizards basking by day, that
// skitter off at a step or an engine (an agama bobbing its head first; a big spiny-tailed lizard
// in the desert hissing when it's cornered), scorpions out after dark, that raise their sting,
// rasp and scuttle off, and geckos heard chirping from the walls on warm nights.
import * as THREE from 'three';
import { groundHeight, riverX, RIVER_HALF, LAKES, lakeNorm, streamPaths } from './terrain.js';
import { play } from './audio.js';
import { FROGS, frogChorus, SNAKE, snakeCount, snakeAlarm, LIZARD, SCORPION, lizardCount, scorpionCount, critterAlarm, geckoGap } from './wildsound.js';

const rnd = Math.random, TAU = Math.PI * 2;

/** The nearest water to (x, z) in the Balkans (the river, a lake, a stream): { d (m from its edge,
 *  0 in it), x, z (a point on its edge) }, or null where there's none. */
export function waterNear(x, z) {
  let best = null;
  const take = (d, px, pz) => { if (!best || d < best.d) best = { d: Math.max(0, d), x: px, z: pz }; };
  const rx = riverX(z), side = Math.sign(x - rx) || 1;
  take(Math.abs(x - rx) - RIVER_HALF, rx + side * RIVER_HALF, z);
  for (const L of LAKES) {
    const n = lakeNorm(L, x, z), r = Math.min(L.rx, L.rz), dx = x - L.x, dz = z - L.z, l = Math.hypot(dx, dz) || 1;
    if ((n - 1) * r < 400) take((n - 1) * r, L.x + dx / l * r, L.z + dz / l * r);
  }
  for (const pts of streamPaths()) for (let i = 0; i < pts.length; i += 3) {
    const p = pts[i];
    if (Math.abs(p.x - x) < 300 && Math.abs(p.z - z) < 300) take(Math.hypot(p.x - x, p.z - z) - 1.5, p.x, p.z);
  }
  return best;
}

export class Frogs {
  constructor(game) { this.game = game; this.checkT = 0; this.dist = Infinity; this.hushAt = -1e9; this.near = new Map(); this.plops = []; }

  reset() { this.dist = Infinity; this.hushAt = -1e9; this.near.clear(); this.plops = []; this.checkT = 0; }

  /** The chorus to mix this frame (o: insects' conditions), keeping track of who's by the water. */
  update(dt, o) {
    const g = this.game, W = g.world;
    if (!W.T || !W.T.river) return 0;
    if ((this.checkT -= dt) <= 0) {
      this.checkT = 0.4;
      const c = g.camera.position, w = waterNear(c.x, c.z);
      this.dist = w ? w.d : Infinity;
      // a vehicle coming down to the water near the ear: they fall silent, and jump in
      for (const u of g.units) {
        if (!u.alive || Math.abs(u.st.speed) < 1 || Math.abs(u.st.x - c.x) > 150 || Math.abs(u.st.z - c.z) > 150) continue;
        const wu = waterNear(u.st.x, u.st.z);
        if (!wu) continue;
        if (wu.d < FROGS.hushNear) this.hushAt = g.time;
        const was = this.near.get(u) ?? Infinity;
        if (wu.d < FROGS.plop && was >= FROGS.plop && frogChorus({ ...o, hush: 0, quiet: 1, night: true, dist: 0 }) > 0) this.jumpIn(wu);
        this.near.set(u, wu.d);
      }
    }
    // the plops, a moment apart
    for (let i = this.plops.length - 1; i >= 0; i--) {
      const p = this.plops[i];
      if ((p.t -= dt) > 0) continue;
      play('frog_plop', { at: { x: p.x, y: groundHeight(p.x, p.z), z: p.z }, ref: 4, vol: 0.5, rate: 0.85 + rnd() * 0.4 });
      this.plops.splice(i, 1);
    }
    const since = g.time - this.hushAt, hush = since < 3 ? 1 : Math.max(0, 1 - (since - 3) / 15);
    return frogChorus({ ...o, dist: this.dist, hush });
  }

  jumpIn(w) {
    const n = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) this.plops.push({ t: 0.1 + k * (0.2 + rnd() * 0.4), x: w.x + (rnd() - 0.5) * 8, z: w.z + (rnd() - 0.5) * 8 });
  }
}

const SEGS = 10;

function snakeModel(K) {
  const root = new THREE.Group(), segs = [];
  const mat = [new THREE.MeshLambertMaterial({ color: K.body, flatShading: true }), new THREE.MeshLambertMaterial({ color: K.mark, flatShading: true })];
  const step = K.len / SEGS, girth = Math.max(0.035, K.len * 0.045);
  for (let i = 0; i < SEGS; i++) {
    const head = i === 0, w = girth * (head ? 1.25 : i > SEGS - 3 ? 0.55 + 0.15 * (SEGS - 1 - i) : 1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, girth * 0.8, step * 1.15), mat[head ? 1 : i % 2]);
    root.add(m); segs.push(m);
  }
  return { root, segs, step, girth };
}

class Snake {
  constructor(game, K, x, z) {
    this.game = game; this.K = K;
    const m = snakeModel(K);
    Object.assign(this, { root: m.root, segs: m.segs, step: m.step, girth: m.girth });
    game.world.scene.add(this.root);
    this.place(x, z);
  }

  place(x, z) {
    this.x = x; this.z = z; this.h = rnd() * TAU; this.mode = 'bask'; this.t = rnd() * 10; this.ph = 0; this.rear = 0;
    this.checkT = rnd() * 0.3; this.slitherT = 0; this.root.visible = true; this.run = 0;
  }

  update(dt, S) {
    const g = this.game;
    this.t += dt;
    if (this.mode === 'gone') {
      if ((this.backT -= dt) <= 0) { const p = S.spot(); if (p) this.place(p.x, p.z); }
      return;
    }
    // who's coming: a vehicle that runs it over crushes it
    if ((this.checkT -= dt) <= 0) {
      this.checkT = 0.25;
      let act = null, from = null;
      for (const u of g.units) {
        if (!u.alive) continue;
        const d = Math.hypot(u.st.x - this.x, u.st.z - this.z);
        if (d > 40) continue;
        if (d < u.spec.width * 0.5 && Math.abs(u.st.speed) > 0.5) { this.crushed(); return; }
        const a = snakeAlarm(d, Math.abs(u.st.speed) > 1, false);
        if (a && (!act || a === 'warn')) { act = a; from = u.st; }
      }
      for (const s of g.soldiers) {
        if (!s.alive || Math.abs(s.x - this.x) > 8 || Math.abs(s.z - this.z) > 8) continue;
        const a = snakeAlarm(Math.hypot(s.x - this.x, s.z - this.z), false, true);
        if (a && (!act || a === 'warn')) { act = a; from = s; }
      }
      if (act && this.mode === 'bask') {
        this.from = { x: from.x, z: from.z };
        if (act === 'warn') { this.mode = 'warn'; this.warnT = 0.9 + rnd() * 0.8; this.h = Math.atan2(from.x - this.x, from.z - this.z); this.warn(); }
        else this.flee();
      }
    }
    if (this.mode === 'warn' && (this.warnT -= dt) <= 0) this.flee();
    if (this.mode === 'flee') {
      // off for cover, the body weaving after the head
      const sp = this.K.kind === 'viper' ? 1.1 : 1.6;
      this.x += Math.sin(this.h) * sp * dt; this.z += Math.cos(this.h) * sp * dt;
      this.h += Math.sin(this.t * 1.3) * 0.4 * dt;
      this.ph += dt * 9; this.run += sp * dt;
      if ((this.slitherT -= dt) <= 0) { this.slitherT = 1.4; this.sound('snake_slither', 0.45); }
      if (this.run > 14) { this.mode = 'gone'; this.root.visible = false; this.backT = 60 + rnd() * 60; return; }
    }
    this.rear += ((this.mode === 'warn' && this.K.rears ? 1 : 0) - this.rear) * Math.min(1, dt * 6);
    this.pose();
  }

  warn() { this.sound(this.K.warn, 0.8); }

  flee() {
    const f = this.from || { x: this.x - 1, z: this.z };
    this.mode = 'flee'; this.run = 0; this.slitherT = 0;
    this.h = Math.atan2(this.x - f.x, this.z - f.z) + (rnd() - 0.5) * 1.2;
  }

  crushed() { this.mode = 'gone'; this.root.visible = false; this.backT = 90 + rnd() * 60; }

  sound(id, vol) { play(id, { at: { x: this.x, y: groundHeight(this.x, this.z) + 0.1, z: this.z }, ref: 3, vol, rate: 0.9 + rnd() * 0.2 }); }

  pose() {
    const gy = groundHeight(this.x, this.z), ch = Math.cos(this.h), sh = Math.sin(this.h);
    const moving = this.mode === 'flee', amp = moving ? this.K.len * 0.08 : this.K.len * 0.12;
    this.root.position.set(this.x, gy + this.girth * 0.4, this.z);
    for (let i = 0; i < SEGS; i++) {
      const along = -i * this.step;
      // a travelling wave when it moves; a loose S where it lies
      const side = moving ? Math.sin(this.ph - i * 0.9) * amp * Math.min(1, i / 2) : Math.sin(i * 0.7 + 0.6) * amp;
      const up = i < 4 ? this.rear * (4 - i) / 4 * this.K.len * 0.22 : 0;
      const s = this.segs[i];
      s.position.set(sh * along + ch * side, up, ch * along - sh * side);
      const next = moving ? Math.cos(this.ph - i * 0.9) * 0.9 : Math.cos(i * 0.7 + 0.6) * 0.8;
      s.rotation.set(i < 4 ? -this.rear * 0.9 : 0, this.h + next * 0.5, 0);
      if (i === 1 && this.K.rears) s.scale.x = 1 + this.rear * 1.6; // the hood
    }
  }

  remove() { this.game.world.scene.remove(this.root); }
}

export class Snakes {
  constructor(game) { this.game = game; this.list = []; }

  /** Somewhere for a snake to lie: open ground 40 to 300 m from the tank, out of the water. */
  spot() {
    const g = this.game, P = g.player && g.player.st;
    if (!P) return null;
    for (let k = 0; k < 12; k++) {
      const a = rnd() * TAU, r = 40 + rnd() * 260, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (g.blocked(x, z, 0.5, { noUnits: true }) || g.world.water(x, z)) continue;
      return { x, z };
    }
    return null;
  }

  reset() {
    this.clear();
    const g = this.game, T = g.world && g.world.T, w = g.weather || {};
    if (!T) return;
    const n = snakeCount({ terrain: T.terrain, temp: g.climate ? g.climate.temp : 15, night: g.night, rain: w.precip === 'rain' ? w.amt : 0, snow: !!(w.snow || w.precip === 'snow') });
    for (let i = 0; i < n; i++) { const p = this.spot(); if (p) this.list.push(new Snake(g, SNAKE[T.terrain], p.x, p.z)); }
  }

  update(dt) { for (const s of this.list) s.update(dt, this); }

  clear() { for (const s of this.list) s.remove(); this.list = []; }
}

// ---- lizards and scorpions ----------------------------------------------------------------------
const lam = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
const part = (parent, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); parent.add(b); return b; };

function lizardModel(K) {
  const root = new THREE.Group(), body = new THREE.Group(), k = 0.06 * K.size;
  root.add(body);
  const mb = lam(K.body), mh = lam(K.head);
  part(body, k * 0.8, k * 0.45, k * 2, mb, 0, k * 0.35, 0);
  const head = part(body, k * 0.6, k * 0.4, k * 0.8, mh, 0, k * 0.4, k * 1.3);
  part(body, k * 0.45, k * 0.3, k * 1.6, mb, 0, k * 0.3, -k * 1.7);
  part(body, k * 0.25, k * 0.2, k * 1.6, mb, 0, k * 0.25, -k * 3.2); // the long tail
  const legs = [];
  for (const [x, z] of [[1, 0.7], [-1, 0.7], [1, -0.7], [-1, -0.7]]) legs.push(part(body, k * 0.7, k * 0.15, k * 0.2, mb, x * k * 0.65, k * 0.15, z * k));
  return { root, body, head, legs, k };
}

function scorpionModel(K) {
  const root = new THREE.Group(), k = 0.025 * K.size, m = lam(K.body);
  part(root, k * 1.4, k * 0.5, k * 2.4, m, 0, k * 0.5, 0);
  const claws = [];
  for (const x of [1, -1]) { const c = new THREE.Group(); c.position.set(x * k * 0.7, k * 0.5, k * 1.3); root.add(c); part(c, k * 0.4, k * 0.35, k * 1.2, m, 0, 0, k * 0.6); part(c, k * 0.7, k * 0.4, k * 0.8, m, x * k * 0.2, 0, k * 1.5); claws.push(c); }
  const legs = [];
  for (let i = 0; i < 8; i++) { const x = i % 2 ? 1 : -1, z = (Math.floor(i / 2) - 1.5) * k * 0.5; legs.push(part(root, k * 1.6, k * 0.12, k * 0.12, m, x * k * 1.1, k * 0.3, z)); }
  // the tail: five segments curling up over the back, the sting at the end
  const tail = []; let parent = root;
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); g.position.set(0, i === 0 ? k * 0.6 : 0, i === 0 ? -k * 1.2 : -k * 0.75); parent.add(g);
    part(g, k * 0.5, k * 0.45, k * 0.75, m, 0, 0, -k * 0.37); tail.push(g); parent = g;
  }
  part(parent, k * 0.25, k * 0.25, k * 0.5, lam('#2a2016'), 0, 0, -k * 0.9);
  return { root, claws, legs, tail, k };
}

class Critter {
  constructor(game, kind, K, x, z) {
    this.game = game; this.kind = kind; this.K = K;
    this.m = kind === 'scorpion' ? scorpionModel(K) : lizardModel(K);
    this.root = this.m.root;
    game.world.scene.add(this.root);
    this.place(x, z);
  }

  place(x, z) {
    this.x = x; this.z = z; this.h = rnd() * TAU; this.mode = 'bask'; this.t = rnd() * 10; this.ph = 0; this.raise = 0;
    this.checkT = rnd() * 0.3; this.soundT = 0; this.run = 0; this.bobT = 2 + rnd() * 6; this.root.visible = true;
  }

  update(dt, S) {
    const g = this.game;
    this.t += dt;
    if (this.mode === 'gone') { if ((this.backT -= dt) <= 0) { const p = S.spot(); if (p) this.place(p.x, p.z); } return; }
    if ((this.checkT -= dt) <= 0) {
      this.checkT = 0.25;
      let act = null, from = null;
      const look = (a, o) => { if (a && (!act || a === 'warn')) { act = a; from = o; } };
      for (const u of g.units) {
        if (!u.alive) continue;
        const d = Math.hypot(u.st.x - this.x, u.st.z - this.z);
        if (d > 30) continue;
        if (d < u.spec.width * 0.5 && Math.abs(u.st.speed) > 0.5) { this.mode = 'gone'; this.root.visible = false; this.backT = 90 + rnd() * 60; return; }
        look(critterAlarm(this.kind, d, Math.abs(u.st.speed) > 1, false, !!this.K.warn), u.st);
      }
      for (const s of g.soldiers) {
        if (!s.alive || Math.abs(s.x - this.x) > 7 || Math.abs(s.z - this.z) > 7) continue;
        look(critterAlarm(this.kind, Math.hypot(s.x - this.x, s.z - this.z), false, true, this.kind === 'scorpion' || !!this.K.warn), s);
      }
      if (act && this.mode === 'bask') {
        this.from = { x: from.x, z: from.z };
        if (act === 'warn') {
          this.mode = 'warn'; this.warnT = 0.7 + rnd() * 0.6; this.h = Math.atan2(from.x - this.x, from.z - this.z);
          this.sound(this.kind === 'scorpion' ? 'scorpion_hiss' : this.K.warn, 0.7);
        } else this.flee();
      }
    }
    if (this.mode === 'warn' && (this.warnT -= dt) <= 0) this.flee();
    if (this.mode === 'flee') {
      // a dash, a stop, a dash: lizards go in spurts; a scorpion scuttles steadily
      const spurt = this.kind === 'scorpion' ? 1 : Math.sin(this.t * 6) > -0.6 ? 1 : 0.1;
      const sp = (this.kind === 'scorpion' ? 0.5 : 3.2) * spurt;
      this.x += Math.sin(this.h) * sp * dt; this.z += Math.cos(this.h) * sp * dt; this.run += sp * dt;
      this.h += Math.sin(this.t * 2.1) * 0.6 * dt;
      this.ph += dt * (this.kind === 'scorpion' ? 25 : 30) * spurt;
      if ((this.soundT -= dt) <= 0) { this.soundT = this.kind === 'scorpion' ? 1.2 : 0.8; this.sound(this.kind === 'scorpion' ? 'scorpion_scuttle' : 'lizard_scurry', this.kind === 'scorpion' ? 0.4 : 0.5); }
      if (this.run > (this.kind === 'scorpion' ? 3 : 10)) { this.mode = 'gone'; this.root.visible = false; this.backT = 60 + rnd() * 60; return; }
    }
    this.pose(dt);
  }

  flee() {
    const f = this.from || { x: this.x - 1, z: this.z };
    this.mode = 'flee'; this.run = 0; this.soundT = 0;
    this.h = Math.atan2(this.x - f.x, this.z - f.z) + (rnd() - 0.5) * 1.4;
  }

  sound(id, vol) { if (id) play(id, { at: { x: this.x, y: groundHeight(this.x, this.z) + 0.05, z: this.z }, ref: this.kind === 'scorpion' ? 1.5 : 2.5, vol, rate: 0.9 + rnd() * 0.2 }); }

  pose(dt) {
    const m = this.m, run = this.mode === 'flee';
    this.root.position.set(this.x, groundHeight(this.x, this.z) + 0.005, this.z);
    this.root.rotation.set(0, this.h, 0);
    this.raise += ((this.mode === 'warn' ? 1 : 0) - this.raise) * Math.min(1, dt * 8);
    if (this.kind === 'scorpion') {
      for (let i = 0; i < 8; i++) m.legs[i].rotation.y = run ? Math.sin(this.ph + i * 1.3) * 0.4 : 0;
      for (let i = 0; i < m.tail.length; i++) m.tail[i].rotation.x = -(0.55 + this.raise * 0.15) - (i === 0 ? this.raise * 0.3 : 0);
      m.claws[0].rotation.y = -0.3 - this.raise * 0.4; m.claws[1].rotation.y = 0.3 + this.raise * 0.4;
      return;
    }
    // a lizard: the legs and the body's S as it runs; at rest, now and then a few push-ups
    for (let i = 0; i < 4; i++) m.legs[i].rotation.y = run ? Math.sin(this.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 : 0;
    m.body.rotation.y = run ? Math.sin(this.ph) * 0.25 : 0;
    let lift = 0;
    if (!run && this.K.bobs && (this.bobT -= dt) <= 0) { if (this.bobT < -1.2) this.bobT = 3 + rnd() * 6; else lift = Math.max(0, Math.sin((-this.bobT) * 16)) * 0.35; }
    m.body.rotation.x = -lift - this.raise * 0.3;
    m.head.rotation.x = -this.raise * 0.2;
  }

  remove() { this.game.world.scene.remove(this.root); }
}

/** The lizards and scorpions round the tank, and the geckos' chirps from the walls at night. */
export class Critters {
  constructor(game) { this.game = game; this.list = []; this.geckoT = 5; }

  spot() { return Snakes.prototype.spot.call(this); }

  reset() {
    this.clear();
    const g = this.game, T = g.world && g.world.T, w = g.weather || {};
    if (!T) return;
    const o = { terrain: T.terrain, temp: g.climate ? g.climate.temp : 15, night: g.night, rain: w.precip === 'rain' ? w.amt : 0, snow: !!(w.snow || w.precip === 'snow') };
    for (let i = 0, n = lizardCount(o); i < n; i++) { const p = this.spot(); if (p) this.list.push(new Critter(g, 'lizard', LIZARD[T.terrain], p.x, p.z)); }
    for (let i = 0, n = scorpionCount(o); i < n; i++) { const p = this.spot(); if (p) this.list.push(new Critter(g, 'scorpion', SCORPION[T.terrain], p.x, p.z)); }
  }

  /** o: the insects' conditions (game.insects), for the geckos. */
  update(dt, o) {
    for (const c of this.list) c.update(dt, this);
    if (!o || (this.geckoT -= dt) > 0) return;
    const gap = geckoGap(o);
    this.geckoT = gap ?? 5;
    if (gap === null) return;
    // a gecko on a wall: somewhere near the ear where there's a building
    const g = this.game, c = g.camera.position;
    for (let k = 0; k < 8; k++) {
      const a = rnd() * TAU, r = 5 + rnd() * 20, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (!g.blocked(x, z, 0.5, { noUnits: true })) continue;
      play('gecko_chirp', { at: { x, y: groundHeight(x, z) + 1.5 + rnd() * 2, z }, ref: 6, vol: 0.5, rate: 0.9 + rnd() * 0.25 });
      return;
    }
  }

  clear() { for (const c of this.list) c.remove(); this.list = []; }
}
