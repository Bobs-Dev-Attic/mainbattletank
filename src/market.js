// The market: two rows of stalls in an open space by the houses, each a wooden counter under a
// striped awning, heaped with fruit, vegetables, crates and sacks, a rug or two hung at the back.
// On market day the aisle is thick with people (a stallholder behind each counter, shoppers
// drifting between them); on other days it's quieter, and at night it's shut and empty. A tank
// driving through flattens a stall in a burst of splinters and fruit, and a shell does the same.
import * as THREE from 'three';
import { Parts, PAINT, box } from './geom.js';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';

const WOOD = '#7a5a3a', POST = '#5a4228', CRATE = '#9a7a4a';
const AWNING = ['#b8322a', '#2f5a86', '#3a7a4a', '#d8a030', '#7a3a6a'];
const GOODS = ['#d8902a', '#c83a2a', '#5a8a3a', '#e0c040', '#8a3a5a', '#e8e0c8', '#a8c040', '#6a3a1a'];
const RUGS = ['#8a2a2a', '#2a3a6a', '#a87a3a', '#5a2a4a', '#3a5a5a'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** One stall, facing +z (its front, the counter, toward the aisle). */
export function stallParts() {
  const p = new Parts(), aw = pick(AWNING);
  p.add(box(2.6, 0.85, 1.0, { y: 0.425, z: 0.3 }), WOOD); // the counter
  for (const x of [-1.25, 1.25]) for (const z of [-0.75, 0.8]) p.add(box(0.08, 2.3, 0.08, { x, y: 1.15, z }), POST);
  for (let i = 0; i < 4; i++) p.add(box(0.66, 0.05, 2.0, { x: -0.975 + i * 0.65, y: 2.32, z: 0.1, rx: -0.14 }), i % 2 ? '#e8e4da' : aw); // the awning
  p.add(box(2.6, 0.18, 0.05, { y: 2.16, z: 1.1 }), aw); // its fringe
  for (let i = 0; i < 5; i++) {
    const x = -1.0 + i * 0.5;
    p.add(box(0.42, 0.16, 0.32, { x, y: 0.93, z: 0.3 + (i % 2) * 0.1 }), CRATE);
    p.add(box(0.36, 0.1, 0.26, { x, y: 1.05, z: 0.3 + (i % 2) * 0.1 }), pick(GOODS)); // heaped with something
  }
  if (Math.random() < 0.7) p.add(box(2.4, 1.1, 0.04, { y: 1.55, z: -0.78 }), pick(RUGS)); // a rug hung at the back
  for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) p.add(box(0.38, 0.5, 0.34, { x: -1.1 + Math.random() * 2.2, y: 0.25, z: 1.1 + Math.random() * 0.3, ry: Math.random() }), pick(['#c8b088', '#b89868', '#d8d0b8'])); // sacks out front
  return p;
}

export class Market {
  constructor(game) { this.game = game; this.stalls = []; this.at = null; this.day = false; this.fled = -1e9; }

  clear() { this.stalls = []; this.at = null; this.fled = -1e9; }

  /** Lay out a market among the houses (a town of eight or more), and people it. */
  reset(houses) {
    const g = this.game;
    this.clear();
    if (houses.length < 8 || g.mission.noStrays) return;
    // the heart of the town: the house with the most others round it
    let hub = null, most = -1;
    for (const h of houses) {
      const n = houses.filter((o) => Math.abs(o.x - h.x) < 70 && Math.abs(o.z - h.z) < 70).length;
      if (n > most) { most = n; hub = h; }
    }
    const P = g.player.st;
    for (let k = 0; k < 80 && !this.at; k++) {
      const a = Math.random() * Math.PI * 2, r = 15 + Math.random() * 60, th = Math.random() * Math.PI;
      const cx = hub.x + Math.cos(a) * r, cz = hub.z + Math.sin(a) * r;
      if (Math.hypot(cx - P.x, cz - P.z) < 90) continue;
      const spots = this.layout(cx, cz, th);
      if (spots.every((s) => !g.blocked(s.x, s.z, 2.2, { noUnits: true }) && Math.abs(groundHeight(s.x, s.z) - groundHeight(cx, cz)) < 1.2)) {
        this.at = { x: cx, z: cz, th };
        for (const s of spots) this.build(s);
      }
    }
    if (!this.at) return;
    const night = !!(g.weather && g.weather.night);
    this.day = !night && Math.random() < 0.7;
    if (night) return;
    // a stallholder behind each counter (or most of them, on an ordinary day)
    for (const s of this.stalls) {
      if (!this.day && Math.random() < 0.5) continue;
      const bx = s.x - Math.sin(s.rot) * 1.4, bz = s.z - Math.cos(s.rot) * 1.4;
      const v = g.addCivilian(bx, bz, { outfit: g.folkOutfit(), age: 'adult' });
      v.vendor = { x: bx, z: bz, face: s.rot }; v.market = true; v.heading = s.rot;
    }
    // and the shoppers in the aisle
    const { x: cx, z: cz, th } = this.at;
    const n = this.day ? 14 + Math.floor(Math.random() * 10) : 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const along = (Math.random() - 0.5) * 14, x = cx + Math.cos(th) * along, z = cz + Math.sin(th) * along;
      if (g.blocked(x, z, 0.4, { noUnits: true })) continue;
      const s = g.addCivilian(x, z, { outfit: g.folkOutfit() });
      s.market = true; s.home = { x: cx, z: cz };
    }
  }

  /** Where the stalls go: two facing rows either side of a 6 m aisle through (cx, cz), along th. */
  layout(cx, cz, th) {
    const out = [], ax = Math.cos(th), az = Math.sin(th), nx = -az, nz = ax;
    for (const side of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        const along = (i - 1.5) * 3.4, off = side * 4;
        // a stall's +z faces the aisle: its heading points from it back across to the centre line
        out.push({ x: cx + ax * along + nx * off, z: cz + az * along + nz * off, rot: Math.atan2(-nx * side, -nz * side) });
      }
    }
    return out;
  }

  build(s) {
    const g = this.game, m = stallParts().mesh(PAINT);
    m.position.set(s.x, groundHeight(s.x, s.z), s.z);
    m.rotation.y = s.rot;
    m.receiveShadow = true;
    g.world.scene.add(m); g.extra.push(m);
    this.stalls.push({ ...s, mesh: m, alive: true });
  }

  /** A stall knocked flat: splinters, fruit everywhere, the awning down. */
  wreck(s, from) {
    if (!s.alive) return;
    s.alive = false;
    const g = this.game, y = groundHeight(s.x, s.z);
    s.mesh.scale.y = 0.2;
    s.mesh.rotation.z = (Math.random() - 0.5) * 0.3;
    const P = { x: s.x, y: y + 1, z: s.z };
    const dir = from ? { x: s.x - from.x, y: 0.5, z: s.z - from.z } : null;
    g.effects.bricksFrom(P, new THREE.Color(WOOD), 8, 4, dir, 0.1);
    g.effects.bricksFrom(P, new THREE.Color(pick(GOODS)), 6, 3, dir, 0.05);
    g.effects.dust(s.x, y, s.z, 0, 0, 1.2);
    play('stall_crush', { at: P, ref: 30, vol: 0.9 });
    this.scatter(from || P);
  }

  /** Something frightening at the market (a stall smashed, a blast or gunfire close by, a tank
   *  rolling in): everyone there runs, screaming, away from it; stallholders leave their stalls,
   *  and the market stays empty (they go home, and in: townlife.js) until long after. */
  scatter(from) {
    if (!this.at) return;
    const g = this.game;
    if (g.time - this.fled < 2) return;
    this.fled = g.time;
    for (const o of g.soldiers) {
      if (!o.alive || !o.market) continue;
      if (Math.abs(o.x - this.at.x) > 45 || Math.abs(o.z - this.at.z) > 45) continue;
      o.vendor = null; o.market = false; o.dest = null;
      o.threat = { x: from.x + (Math.random() - 0.5), z: from.z + (Math.random() - 0.5) };
      o.supp = Math.max(o.supp, 2.2 + Math.random());
      // home: somewhere well away from here
      o.home = { x: o.x + (o.x - from.x) * 3, z: o.z + (o.z - from.z) * 3 };
      // most of them just run for it, scattering every way but toward the trouble; a few dive flat
      if (Math.random() < 0.85) { g.panic(o); if (Math.random() < 0.4) g.civVoice(o, 'scream'); o.fleeFrom(); o.fleeLeft = 45 + Math.random() * 40; o.gait = 'run'; } else o.takeFright(false);
    }
  }

  /** Is (x, z) within reach of the market (for gunfire and blasts that should empty it)? */
  near(x, z, r) { return !!this.at && Math.hypot(x - this.at.x, z - this.at.z) < r; }

  /** A blast at P (radius r): stalls inside it are blown flat. */
  blast(P, r) {
    for (const s of this.stalls) if (s.alive && Math.hypot(s.x - P.x, s.z - P.z) < r * 0.8 + 1.5) this.wreck(s, P);
    if (this.near(P.x, P.z, 70 + r * 2)) this.scatter(P);
  }

  update(dt = 0.016) {
    if (!this.stalls.length) return;
    const g = this.game;
    // anything heavy driving into a stall flattens it
    for (const u of g.units) {
      if (!u.alive || Math.abs(u.st.speed) < 1 || u.spec.mass < 1500) continue;
      if (Math.abs(u.st.x - this.at.x) > 30 || Math.abs(u.st.z - this.at.z) > 30) continue;
      if (u.spec.mass > 20000 && this.near(u.st.x, u.st.z, 22)) this.scatter(u.st); // a tank rolling into the market
      const r = u.spec.length / 2 + 1.3;
      for (const s of this.stalls) if (s.alive && (s.x - u.st.x) ** 2 + (s.z - u.st.z) ** 2 < r * r) this.wreck(s, u.st);
    }
    // the hum of the market, while there's a crowd in it and you're near enough to hear
    this.chatT = (this.chatT || 0) - dt;
    if (this.chatT <= 0) {
      this.chatT = 5.2 + Math.random() * 1.5;
      const cam = g.camera.position;
      if (Math.hypot(cam.x - this.at.x, cam.z - this.at.z) < 110 && g.time - this.fled > 60) {
        let n = 0;
        for (const s of g.soldiers) if (s.alive && s.market && s.mode !== 'flee') n++;
        if (n >= 5) play('market_chatter', { at: { x: this.at.x, y: groundHeight(this.at.x, this.at.z) + 1.5, z: this.at.z }, ref: 25, vol: Math.min(1, 0.4 + n / 30) });
      }
    }
    // stallholders mind their stalls
    for (const s of g.soldiers) {
      const v = s.vendor;
      if (!v || !s.alive || s.mode !== 'idle') continue;
      s.moveT = 8;
      if (Math.hypot(s.x - v.x, s.z - v.z) > 1.5) { s.dest = { x: v.x, z: v.z }; s.gait = 'walk'; } else { s.dest = null; s.heading = v.face; }
    }
  }
}
