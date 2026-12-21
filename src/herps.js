// Frogs and snakes (wildsound.js has what they do). The frogs are heard, not seen: a chorus from
// the Balkan river, its lakes and its streams, by how near the water the ear is, hushed when a
// vehicle comes down to the water, with a plop or two as they jump in. The snakes are small
// models in the open ground round the tank that lie basking, hiss (a cobra rearing, its hood
// spread; a viper rasping its coils) at whatever comes close, and slither off into cover. One a
// tank runs over is crushed.
import * as THREE from 'three';
import { groundHeight, riverX, RIVER_HALF, LAKES, lakeNorm, streamPaths } from './terrain.js';
import { play } from './audio.js';
import { FROGS, frogChorus, SNAKE, snakeCount, snakeAlarm } from './wildsound.js';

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
