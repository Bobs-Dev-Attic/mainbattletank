// Road traffic: pickups, box trucks and 18-wheelers going about their business on the roads and
// highways, on the right-hand side of the road. They are real Units (side 'civ'), so they take
// hits, lose parts, burn and leave wrecks like anything else; they never shoot, and nobody
// shoots at them on purpose. They brake for what is ahead and steer round what isn't going to move
// (a wreck, a disabled car, a derailed train, a parked tank), across into the other lane when it's
// clear; and give up (are replaced somewhere else) when they are stuck or have driven out of the
// world. A car shot up badly enough stops where it is, and the people in it get out and run (some
// of them hurt); one blown up may leave nobody to get out.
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
/** How many ride in each: [fewest, most]. */
const RIDERS = { pickup: [1, 3], boxtruck: [1, 2], semi: [1, 2], humvee: [1, 3], horsecart: [1, 2], wagon: [1, 3] };
const FLESH = { name: 'crash', size: 1 }; // what hurts them: glass and steel, not a bullet
/** A car is disabled (stops, its people get out) once its hits have taken it below this share. */
export const DISABLED_AT = 0.45;

/** Where a car must move across to get round an obstacle, in the car's own frame: lat is the
 *  obstacle's offset across the road (+ toward the kerb, the car's own side), hw its half width
 *  across the road, w the car's own width. Returns { left, right }: the lateral positions just
 *  clear of it on the centre side and on the kerb side. */
export function passLine(lat, hw, w, gap = 1.1) {
  return { left: lat - hw - w / 2 - gap, right: lat + hw + w / 2 + gap };
}

export class Traffic {
  constructor(game) {
    this.game = game;
    this.paths = [];
    this.mix = MIX;
    this.cars = []; // { u, path, dir, s, cruise, lane, stuck, off, offWant, disabled }
    this.count = 0;
    this.t = 0;
    this.leaving = []; // people about to climb out: { t, v, o }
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
    this.leaving = [];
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
    this.cars.push({ u, path: pa.path, len: pa.len, dir, s, cruise, lane: pa.lane, stuck: 0, off: 0, offWant: 0, wait: 0 });
  }

  /** The things a car has to stop for or steer round: vehicles (and whether each is going to
   *  move), and a train's cars, running or wrecked. [{ x, z, heading, length, width, speed, fixed, u }] */
  obstacles() {
    const g = this.game, out = [];
    for (const o of g.units) {
      if (o.air || o.st.heading === undefined) continue;
      const fixed = !o.alive || o.disabled || o.parked || (o.side !== 'civ' && Math.abs(o.st.speed) < 0.3);
      out.push({ x: o.st.x, z: o.st.z, heading: o.st.heading, length: o.spec.length, width: o.spec.width, speed: o.st.speed, fixed, u: o });
    }
    if (g.trains) {
      for (const b of g.trains.wrecks()) out.push({ ...b, speed: 0, fixed: true });
      for (const b of g.trains.running()) out.push({ ...b, fixed: false, train: true });
    }
    return out;
  }

  /** People climbing out of a vehicle v ({ x, z, heading, width, length, off (how far forward the
   *  doors are) }) after a moment: n of them, out of either side. o: { killed (the share who never
   *  get out), hurt (the share who are hurt), from ({x, z}: what they run from), delay, wail }. */
  getOut(v, n, o = {}) {
    for (let k = 0; k < n; k++) {
      if (Math.random() < (o.killed ?? 0)) continue;
      this.leaving.push({ t: (o.delay ?? 0.6) + k * (0.4 + Math.random() * 0.8) + Math.random(), v: { ...v }, o, k });
    }
  }

  /** How many are in a vehicle, by its kind (a bike's rider is part of its model, not counted). */
  riders(u) {
    if (u.model && u.model.rider) return 0;
    const r = RIDERS[u.kind] || [1, 2];
    return r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1));
  }

  /** A car shot up so badly it won't go: it stops, steaming, and its people get out and run. */
  disable(c) {
    const g = this.game, u = c.u, st = u.st;
    c.disabled = u.disabled = true; u.empty = true;
    st.mobility = 0;
    u.input.throttle = 0; u.input.brake = true; u.input.steer = 0;
    // smoke (and a lick of flame) from under the bonnet
    const fx = Math.sin(st.heading), fz = Math.cos(st.heading), k = u.spec.length * 0.35;
    if (g.effects && u.spec.mass > 500) g.effects.fireSource(st.x + fx * k, st.y + 1.1, st.z + fz * k, 0.3, 'grey', 120);
    const by = u.lastHitBy, from = by && by.st ? { x: by.st.x, z: by.st.z } : null;
    if (u.model && u.model.rider && u.model.rider.visible) { u.model.rider.visible = false; this.getOut(this.vehicleBox(u), u.kind === 'motorcycle' && Math.random() < 0.3 ? 2 : 1, { hurt: 0.5, from, delay: 0 }); }
    else this.getOut(this.vehicleBox(u), this.riders(u), { killed: 0.05, hurt: 0.35, from });
  }

  /** A vehicle wrecked (game.destroy) or rolled over (game.overturned): those inside who lived
   *  through it climb out, most of them hurt. */
  crashOut(u, by, rolled = false) {
    if (u.empty || u.parked) return;
    u.empty = true;
    const from = by && by.st ? { x: by.st.x, z: by.st.z } : null;
    const tanker = u.civ && u.civ.variant === 'tanker';
    this.getOut(this.vehicleBox(u), this.riders(u), { killed: rolled ? 0.1 : tanker ? 0.8 : 0.4, hurt: rolled ? 0.6 : 0.75, from, delay: rolled ? 1.5 : 0.8, wail: true });
  }

  vehicleBox(u) { return { x: u.st.x, z: u.st.z, heading: u.st.heading, width: u.spec.width, length: u.spec.length, off: u.spec.length * 0.15 }; }

  /** The people climbing out, when their moment comes. */
  updateLeaving(dt) {
    const g = this.game;
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const L = this.leaving[i];
      if ((L.t -= dt) > 0) continue;
      this.leaving.splice(i, 1);
      const v = L.v, o = L.o, fx = Math.sin(v.heading), fz = Math.cos(v.heading);
      // out of a door, either side, beside the cab
      let x = 0, z = 0, ok = false;
      for (const side of L.k % 2 ? [1, -1] : [-1, 1]) {
        const along = (v.off || 0) - L.k * 0.6, r = v.width / 2 + 0.7;
        x = v.x + fx * along + fz * r * side; z = v.z + fz * along - fx * r * side;
        if (!g.blocked(x, z, 0.3, { noUnits: true })) { ok = true; break; }
      }
      if (!ok) continue;
      const s = g.addCivilian(x, z, { outfit: g.folkOutfit ? g.folkOutfit() : 'civ' });
      s.heading = Math.atan2(x - v.x, z - v.z);
      if (Math.random() < (o.hurt ?? 0)) {
        // cut by glass, a leg crushed under the dash, burnt: down on the ground beside it, or limping off
        const dir = { x: Math.sin(s.heading), y: 0, z: Math.cos(s.heading) };
        g.hurtSoldier(s, 3 + Math.random() * 7, null, { dir, loc: Math.random() < 0.6 ? 0.1 + Math.random() * 0.3 : 0.5 + Math.random() * 0.3, ammo: FLESH, p: { x: s.cx, y: s.cy, z: s.cz } });
        if (s.alive && o.wail && g.civVoice) g.civVoice(s, 'wail');
      }
      if (s.alive) {
        const from = o.from || { x: v.x - fx * 30, z: v.z - fz * 30 };
        s.threat = from;
        s.suppress(4 + Math.random() * 2, from.x, from.z);
        if (g.civVoice && Math.random() < 0.5) g.civVoice(s, Math.random() < 0.5 ? 'help' : 'run');
      }
    }
  }

  update(dt) {
    const g = this.game;
    if (this.leaving.length) this.updateLeaving(dt);
    if (!this.cars.length && !this.count) return;
    this.t += dt;
    const P = g.player && g.player.st;
    const obs = this.obstacles();
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i], u = c.u, st = u.st;
      if (!u.alive) {
        // a wreck stays where it is, a roadblock, until long after, when nobody's watching it's carted away
        if (g.time - u.deadAt > 240 && (!P || Math.hypot(st.x - P.x, st.z - P.z) > 250)) this.retire(i);
        continue;
      }
      if (!c.disabled && u.hp < u.maxHp * DISABLED_AT) { this.disable(c); c.at = g.time; }
      if (c.disabled) {
        u.input.throttle = 0; u.input.brake = true; u.input.steer = 0;
        if (g.time - c.at > 240 && (!P || Math.hypot(st.x - P.x, st.z - P.z) > 250)) this.retire(i);
        continue;
      }
      // where along the road it is now, and the point it steers for
      const q = pathAt(c.path, c.s);
      c.s += (st.x - q.x) * q.dx + (st.z - q.z) * q.dz;
      const far = P ? Math.hypot(st.x - P.x, st.z - P.z) : 0;
      if (c.s < 8 || c.s > c.len - 8 || far > 1300) { this.retire(i); continue; }
      // the road's own frame here: forward along it, and across it toward the kerb (our side)
      const rfx = q.dx * c.dir, rfz = q.dz * c.dir, kx = -rfz, kz = rfx;
      const detour = this.detour(c, u, q, rfx, rfz, kx, kz, obs);
      c.off += clamp(c.offWant - c.off, -2.2 * dt, 2.2 * dt);
      const lane = c.lane - c.off;
      const look = 8 + Math.abs(st.speed) * 1.1;
      const t = pathAt(c.path, c.s + c.dir * look), fx = t.dx * c.dir, fz = t.dz * c.dir;
      const tx = t.x - fz * lane, tz = t.z + fx * lane;
      const err = wrap(Math.atan2(tx - st.x, tz - st.z) - st.heading);
      let want = c.cruise * (1 - Math.min(0.6, Math.abs(err) * 0.9));
      if (detour.limit !== undefined) want = Math.min(want, detour.limit);
      // brake for what is in the way: a vehicle ahead, the player's tank, a train at the crossing
      const hx = Math.sin(st.heading), hz = Math.cos(st.heading), reach = 10 + Math.abs(st.speed) * 1.6 + u.spec.length / 2;
      let brake = detour.brake;
      for (const o of obs) {
        if (o.u === u || (o.fixed && detour.clear.has(o))) continue;
        const dx = o.x - st.x, dz = o.z - st.z, ol = o.train ? o.length : o.width;
        if (dx * dx + dz * dz > (reach + ol) ** 2 * 1.6) continue;
        const along = dx * hx + dz * hz, across = dx * hz - dz * hx;
        // its half size across our way and along it, however it lies
        const rel = o.heading - st.heading, oa = Math.abs(Math.cos(rel)) * o.length / 2 + Math.abs(Math.sin(rel)) * o.width / 2;
        const ow = Math.abs(Math.sin(rel)) * o.length / 2 + Math.abs(Math.cos(rel)) * o.width / 2;
        if (along > 0 && along < reach + oa && Math.abs(across) < u.spec.width / 2 + ow + 1.2) {
          want = Math.min(want, Math.max(0, (along - u.spec.length / 2 - oa - 3) * 0.6)); brake = brake || along < 9 + u.spec.length / 2 + oa;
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
      // stuck for a while: give up on it, once nobody's watching
      c.stuck = Math.abs(v) < 0.6 && !brake ? c.stuck + dt : Math.max(0, c.stuck - dt * 2);
      if (c.stuck > 25 && (!P || far > 150)) { this.retire(i); continue; }
      // the road ahead blocked from kerb to kerb, and waited long enough: turn round and go back
      if (detour.blocked) {
        c.wait += dt;
        if (c.wait > 14) { c.wait = 0; c.dir = -c.dir; c.offWant = c.off = 0; }
      } else c.wait = Math.max(0, c.wait - dt);
      this.crush(u);
    }
    // top the road back up to strength
    if (this.count && this.cars.filter((c) => c.u.alive).length < this.count && this.t > 4) { this.t = 0; this.spawn(); }
  }

  /** Steering round what won't move: the nearest such obstacle ahead in our way is passed on the
   *  centre side if there's room (and nothing coming the other way), or on the kerb side; if
   *  neither, we stop short of it. Sets c.offWant (how far across from our lane). Returns { limit
   *  (a speed to keep under), brake, blocked (no way past), clear (obstacles we're passing clear
   *  of, not to brake for) }. */
  detour(c, u, q, fx, fz, kx, kz, obs) {
    const st = u.st, w = u.spec.width, out = { brake: false, clear: new Set() };
    const ox = q.x, oz = q.z;
    const myAl = (st.x - ox) * fx + (st.z - oz) * fz;
    let near = null;
    for (const o of obs) {
      if (!o.fixed || o.u === u) continue;
      const dx = o.x - ox, dz = o.z - oz, al = dx * fx + dz * fz - myAl;
      const rel = o.heading - Math.atan2(fx, fz);
      const oa = Math.abs(Math.cos(rel)) * o.length / 2 + Math.abs(Math.sin(rel)) * o.width / 2;
      const ow = Math.abs(Math.sin(rel)) * o.length / 2 + Math.abs(Math.cos(rel)) * o.width / 2;
      if (al < -(oa + u.spec.length / 2 + 1) || al > 55 + oa) continue;
      const lat = dx * kx + dz * kz;
      if (Math.abs(lat - c.lane) > ow + w / 2 + c.lane * 2 + 3) continue; // well off the road
      const o2 = { o, al, lat, oa, ow };
      // is it in the way of where we'd drive (our lane), or of where we're steering now?
      const inLane = Math.abs(lat - c.lane) < ow + w / 2 + 0.6, inLine = Math.abs(lat - (c.lane - c.off)) < ow + w / 2 + 0.6;
      if (!inLane && !inLine) { out.clear.add(o); continue; }
      if (!near || al < near.al) near = o2;
    }
    if (!near) { c.offWant = 0; return out; }
    const { o, al, lat, oa, ow } = near;
    const pass = passLine(lat, ow, w), road = c.lane * 2 + 2.5; // how far across the far side of the road reaches
    // round the centre side (into the other lane) if the road is wide enough there; else the kerb side
    const leftOff = c.lane - pass.left, rightOff = c.lane - pass.right;
    let off = null;
    if (pass.left > -road) off = leftOff;
    else if (pass.right < c.lane + 3.5) off = rightOff;
    if (off === null) {
      // no way past: stop short of it
      out.blocked = al - oa < 30;
      out.limit = Math.max(0, (al - oa - u.spec.length / 2 - 3) * 0.5); out.brake = al - oa < 10 + u.spec.length / 2;
      c.offWant = 0;
      return out;
    }
    // over into the other lane: only once nothing's coming the other way
    if (off > c.lane * 0.8) {
      for (const p of obs) {
        if (p.fixed || p.u === u) continue;
        const dx = p.x - st.x, dz = p.z - st.z, pal = dx * fx + dz * fz, plat = (p.x - ox) * kx + (p.z - oz) * kz;
        const coming = Math.cos(p.heading - Math.atan2(fx, fz)) < -0.3 && Math.abs(p.speed) > 0.5;
        if (coming && pal > -8 && pal < al + oa + 70 && plat < c.lane * 0.5 && Math.abs(c.off) < 0.5) {
          out.limit = Math.max(0, (al - oa - u.spec.length / 2 - 4) * 0.5); out.brake = al - oa < 9 + u.spec.length / 2;
          c.offWant = 0;
          return out;
        }
      }
    }
    c.offWant = off;
    out.limit = 7;
    // not yet across far enough: ease up short of it; once across, it's no longer in the way
    if (Math.abs(c.off - off) > 0.6) { out.limit = Math.min(7, Math.max(0, (al - oa - u.spec.length / 2 - 2) * 0.6)); out.brake = al - oa < 3 + u.spec.length / 2 && Math.abs(c.off - off) > 1; }
    else out.clear.add(o);
    return out;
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
