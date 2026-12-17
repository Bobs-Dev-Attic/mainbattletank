// Road traffic: pickups, box trucks and 18-wheelers going about their business on the roads and
// highways, on the right-hand side of the road. They are real Units (side 'civ'), so they take
// hits, lose parts, burn and leave wrecks like anything else; they never shoot, and nobody
// shoots at them on purpose. They brake for what is ahead, and give up (are replaced somewhere
// else) when they are stuck or have driven out of the world.
import { freeGPU } from './gpu.js';
import { walk, pathAt } from './railway.js';
import { CIV_PAINT, TRAILER_PAINT } from './civmodels.js';
import { SPECS } from './vehicle.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** What drives where: [kind, weight], with the variants an 18-wheeler can pull. */
const MIX = [['pickup', 5], ['boxtruck', 3], ['semi', 3], ['humvee', 3], ['motorcycle', 2], ['bicycle', 2]];
/** The country theatres add the horse-drawn: carts and wagons about the villages and valleys. */
const RURAL = [['horsecart', 4], ['wagon', 2]];
const SLOW = new Set(['bicycle', 'horsecart', 'wagon']); // not on the highway
const SEMI = ['van', 'van', 'tanker', 'flatbed'];

export class Traffic {
  constructor(game) {
    this.game = game;
    this.paths = [];
    this.mix = MIX;
    this.cars = []; // { u, path, dir, s, cruise, lane, stuck }
    this.count = 0;
    this.t = 0;
  }

  /** The roads of this world: long straight-ish polylines, with how fast and how wide each is. */
  setWorld(world) {
    this.paths = [];
    const T = world.T || {};
    const add = (pts, cruise, lane) => {
      const path = walk(pts, 6);
      if (path.length > 40) this.paths.push({ path, len: path[path.length - 1].s, cruise, lane });
    };
    this.mix = T.terrain === 'desert' ? MIX : [...MIX, ...RURAL];
    for (const r of T.roads || []) add(r, 10, 2.1);
    for (const h of T.highways || []) add(h.pts, 22, (h.width || 12) / 4);
  }

  /** Start a mission with n vehicles on the road. */
  reset(n = 0) {
    this.clear();
    this.count = this.paths.length ? n : 0;
    for (let i = 0; i < this.count; i++) this.spawn(true);
  }

  clear() {
    const g = this.game;
    for (const c of this.cars) { g.world.scene.remove(c.u.model.root); g.units = g.units.filter((u) => u !== c.u); }
    this.cars = [];
  }

  spawn(first = false) {
    const g = this.game, P = g.player && g.player.st;
    let total = 0;
    for (const p of this.paths) total += p.len;
    for (let tries = 0; tries < 24; tries++) {
      let w = Math.random() * total, pa = this.paths[0];
      for (const p of this.paths) { w -= p.len; if (w <= 0) { pa = p; break; } }
      const s = Math.random() * pa.len, dir = Math.random() < 0.5 ? 1 : -1;
      const q = pathAt(pa.path, s), fx = q.dx * dir, fz = q.dz * dir;
      const x = q.x - fz * pa.lane, z = q.z + fx * pa.lane;
      const d = P ? Math.hypot(x - P.x, z - P.z) : 999;
      if (d < (first ? 90 : 220) || d > (first ? 1500 : 900)) continue;
      if (this.cars.some((c) => Math.hypot(c.u.st.x - x, c.u.st.z - z) < 40)) continue;
      this.add(pa, s, dir, x, z, Math.atan2(fx, fz));
      return true;
    }
    return false;
  }

  add(pa, s, dir, x, z, heading) {
    const mix = pa.cruise > 15 ? this.mix.filter((m) => !SLOW.has(m[0])) : this.mix;
    const [kind] = (() => { let w = Math.random() * mix.reduce((a, m) => a + m[1], 0); for (const m of mix) { w -= m[1]; if (w <= 0) return m; } return mix[0]; })();
    const variant = kind === 'semi' ? pick(SEMI) : kind === 'horsecart' || kind === 'wagon' ? null : 'van';
    const u = this.game.addUnit(kind, 'civ', x, z, heading, null, { variant, paint: pick(CIV_PAINT), trailer: pick(TRAILER_PAINT) });
    u.aiDrives = false; u.aiGuns = false;
    const S = SPECS[kind];
    const cruise = Math.min(S.vmax * 0.85, pa.cruise * (0.8 + Math.random() * 0.3) * (kind === 'semi' ? 0.9 : kind === 'pickup' || kind === 'humvee' ? 1.1 : 1));
    u.st.speed = cruise * 0.7;
    this.cars.push({ u, path: pa.path, len: pa.len, dir, s, cruise, lane: pa.lane, stuck: 0 });
  }

  update(dt) {
    const g = this.game;
    if (!this.cars.length && !this.count) return;
    this.t += dt;
    const P = g.player && g.player.st;
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i], u = c.u, st = u.st;
      if (!u.alive) {
        // a wreck stays a while, then is carted away
        if (g.time - u.deadAt > 60 && (!P || Math.hypot(st.x - P.x, st.z - P.z) > 120)) this.retire(i);
        continue;
      }
      // where along the road it is now, and the point it steers for
      const q = pathAt(c.path, c.s);
      c.s += (st.x - q.x) * q.dx + (st.z - q.z) * q.dz;
      const far = P ? Math.hypot(st.x - P.x, st.z - P.z) : 0;
      if (c.s < 8 || c.s > c.len - 8 || far > 1300) { this.retire(i); continue; }
      const look = 8 + Math.abs(st.speed) * 1.1;
      const t = pathAt(c.path, c.s + c.dir * look), fx = t.dx * c.dir, fz = t.dz * c.dir;
      const tx = t.x - fz * c.lane, tz = t.z + fx * c.lane;
      const err = wrap(Math.atan2(tx - st.x, tz - st.z) - st.heading);
      let want = c.cruise * (1 - Math.min(0.6, Math.abs(err) * 0.9));
      // brake for what is in the way: a vehicle ahead, the player's tank, a wreck
      const hx = Math.sin(st.heading), hz = Math.cos(st.heading), reach = 10 + Math.abs(st.speed) * 1.6 + u.spec.length / 2;
      let brake = false;
      for (const o of g.units) {
        if (o === u || o.st.heading === undefined) continue;
        const dx = o.st.x - st.x, dz = o.st.z - st.z;
        if (dx * dx + dz * dz > reach * reach * 1.6) continue;
        const along = dx * hx + dz * hz, across = dx * hz - dz * hx;
        if (along > 0 && along < reach && Math.abs(across) < u.spec.width / 2 + o.spec.width / 2 + 1.2) {
          want = Math.min(want, Math.max(0, (along - u.spec.length / 2 - o.spec.length / 2 - 3) * 0.6)); brake = along < 9 + u.spec.length / 2;
        }
      }
      // the flock of soldiers, dogs and the crowd: brake for people on the road too
      for (const s of g.soldiers) {
        if (!s.alive) continue;
        const dx = s.x - st.x, dz = s.z - st.z;
        if (dx * dx + dz * dz > reach * reach) continue;
        const along = dx * hx + dz * hz, across = dx * hz - dz * hx;
        if (along > 0 && along < reach && Math.abs(across) < u.spec.width / 2 + 1.5) want = Math.min(want, 2);
      }
      const v = st.speed;
      u.input.steer = clamp(-err * 1.6, -1, 1);
      u.input.throttle = want <= 0.05 ? 0 : clamp(want / u.spec.vmax + (want - v) * 0.15, 0, 1);
      u.input.brake = brake || v > want + 4 || want <= 0.05;
      // stuck for a while: give up on it
      c.stuck = Math.abs(v) < 0.6 && !brake ? c.stuck + dt : Math.max(0, c.stuck - dt * 2);
      if (c.stuck > 25) { this.retire(i); continue; }
      this.crush(u);
    }
    // top the road back up to strength
    if (this.count && this.cars.filter((c) => c.u.alive).length < this.count && this.t > 4) { this.t = 0; this.spawn(); }
  }

  /** A tank (or anything heavy) driving into a car crushes it. */
  crush(u) {
    const g = this.game, st = u.st;
    for (const o of g.units) {
      if (o === u || o.side === 'civ' || !o.alive || Math.abs(o.st.speed) < 2.5 || o.spec.mass < u.spec.mass) continue;
      const dx = st.x - o.st.x, dz = st.z - o.st.z, r = (o.spec.length + u.spec.length) / 2;
      if (dx * dx + dz * dz > r * r) continue;
      const hx = Math.sin(o.st.heading), hz = Math.cos(o.st.heading), al = dx * hx + dz * hz, ac = dx * hz - dz * hx;
      if (Math.abs(al) < o.spec.length / 2 + u.spec.length / 3 && Math.abs(ac) < o.spec.width / 2 + u.spec.width / 2 && al * Math.sign(o.st.speed) > 0) {
        g.damageUnit(u, u.maxHp * 0.6, o, { through: true, face: 'front', ammo: { size: 0 }, p: { x: st.x, y: st.y + 1, z: st.z } });
        st.speed *= 0.3;
      }
    }
  }

  retire(i) {
    const c = this.cars[i], g = this.game;
    g.world.scene.remove(c.u.model.root); freeGPU(c.u.model.root);
    g.units = g.units.filter((u) => u !== c.u);
    this.cars.splice(i, 1);
  }
}
