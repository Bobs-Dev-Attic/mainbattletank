// Life in the towns and villages: people living in the houses. Each house has a few people inside;
// now and then one steps out of the door to go about the day, and others wander home and go in. When
// shooting starts close by, the people in the street run for the nearest door; once it has been
// quiet a while they come back out. At night most stay in. Cars, motorbikes and carts stand parked
// by the houses (real vehicles: they can be shot up or crushed). A house shot at sends its people
// out cursing (game.js residents); a house brought down leaves a survivor or two crawling out.
import { freeGPU } from './gpu.js';
import { CIV_PAINT } from './civmodels.js';
import { Market } from './market.js';
import { play } from './audio.js';
import { wallPoint } from './egress.js';

const QUIET = 40; // seconds of quiet before people come back out
const PARKED = { desert: ['pickup', 'pickup', 'motorcycle'], highlands: ['pickup', 'motorcycle', 'horsecart'], coast: ['pickup', 'motorcycle', 'bicycle'], hills: ['pickup', 'bicycle', 'horsecart'] };
const RIDES = { desert: ['motorcycle', 'motorcycle', 'bicycle'], highlands: ['motorcycle', 'bicycle'], coast: ['motorcycle', 'motorcycle', 'bicycle'], hills: ['bicycle', 'bicycle', 'motorcycle'] };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class TownLife {
  constructor(game) {
    this.game = game;
    this.houses = [];
    this.parked = [];
    this.t = 0;
    this.alarm = -1e9;
    this.alarmAt = null;
    this.riders = [];
    this.market = new Market(game);
  }

  /** A new mission: people in the houses, cars by them. */
  reset() {
    const g = this.game;
    this.parked = []; this.riders = []; this.t = 0; this.alarm = -1e9; this.alarmAt = null;
    this.houses = g.mission.noStrays || !g.world.T ? [] : g.world.buildings.filter((b) => !b.wall && !b.tower && b.hw * b.hd > 9);
    for (const b of this.houses) { b.folk = 2 + Math.floor(Math.random() * 4); b.door = null; }
    if (this.houses.length >= 4) this.park();
    this.market.reset(this.houses);
    const night = !!g.night;
    this.rideCount = this.houses.length >= 4 ? Math.round(Math.min(9, this.houses.length / 5) * (night ? 0.4 : 1)) : 0;
    for (let i = 0; i < this.rideCount; i++) this.ride(true);
  }

  clear() { this.houses = []; this.parked = []; this.riders = []; this.market.clear(); }

  /** Someone on a motorbike or a bicycle, setting off from a house for another across the town. */
  ride(first = false) {
    const g = this.game, P = g.player.st, cam = g.camera.position;
    for (let k = 0; k < 50; k++) {
      const b = pick(this.houses), d = this.door(b);
      if (!d || !b.alive) continue;
      const x = d.x + Math.sin(d.out) * 3, z = d.z + Math.cos(d.out) * 3;
      const dp = Math.hypot(x - P.x, z - P.z), dc = Math.hypot(x - cam.x, z - cam.z);
      if (dp < 60 || (!first && dc < 120) || g.blocked(x, z, 1.2, { noUnits: true })) continue;
      const kind = pick(RIDES[g.world.T.terrain] || RIDES.desert);
      const u = g.addUnit(kind, 'civ', x, z, d.out, null, { variant: 'van', paint: pick(CIV_PAINT) });
      u.aiDrives = false; u.aiGuns = false; u.townRider = true;
      const r = { u, dest: null, stuck: 0, wait: 0, back: 0, backSteer: 0, tries: 0, probe: 0, aim: d.out, clear: 1, cruise: u.spec.vmax * (kind === 'bicycle' ? 0.7 : 0.4) * (0.8 + Math.random() * 0.4) };
      this.newDest(r);
      this.riders.push(r);
      return r;
    }
    return null;
  }

  /** Somewhere else in the town to go: another house's door, 40 to 220 m off. */
  newDest(r) {
    const st = r.u.st;
    for (let k = 0; k < 15; k++) {
      const b = pick(this.houses), d = this.door(b);
      if (!d) continue;
      const x = d.x + Math.sin(d.out) * 3, z = d.z + Math.cos(d.out) * 3, dd = Math.hypot(x - st.x, z - st.z);
      if (dd > 40 && dd < 220) { r.dest = { x, z }; return; }
    }
    const a = Math.random() * Math.PI * 2;
    r.dest = { x: st.x + Math.cos(a) * 80, z: st.z + Math.sin(a) * 80 };
  }

  /** Steer the riders about the town: weaving between the houses, slowing for people, pausing at a
   *  door now and then; when the shooting starts, riding hard away from it. */
  steer(dt) {
    const g = this.game, scared = g.time - this.alarm < QUIET, A = this.alarmAt;
    for (let i = this.riders.length - 1; i >= 0; i--) {
      const r = this.riders[i], u = r.u, st = u.st;
      if (!u.alive) { this.riders.splice(i, 1); continue; }
      g.traffic.crush(u);
      if (scared && A && !r.fleeing) {
        // away from the shooting, flat out
        const ax = st.x - A.x, az = st.z - A.z, l = Math.hypot(ax, az) || 1;
        r.dest = { x: st.x + (ax / l) * 250, z: st.z + (az / l) * 250 }; r.fleeing = true; r.wait = 0;
      } else if (!scared && r.fleeing) { r.fleeing = false; this.newDest(r); }
      if (r.wait > 0) { r.wait -= dt; u.input.throttle = 0; u.input.brake = true; u.input.steer = 0; continue; }
      if (r.back > 0) {
        // backing out of where it's wedged, wheel turned the other way
        r.back -= dt; u.input.throttle = -0.6; u.input.brake = false; u.input.steer = r.backSteer;
        if (r.back <= 0) r.probe = 0;
        continue;
      }
      const dist = Math.hypot(r.dest.x - st.x, r.dest.z - st.z);
      r.probe -= dt;
      if (r.probe <= 0) { r.probe = 0.25; r.aim = this.lineFor(r, scared); }
      const err = wrap(r.aim - st.heading);
      let want = (r.fleeing ? u.spec.vmax * 0.9 : r.cruise) * (1 - Math.min(0.7, Math.abs(err) * 0.8)) * r.clear;
      want = Math.max(want, 1.5); // always edge on, even round a tight turn
      if (dist < 15) want = Math.min(want, 2 + dist * 0.3);
      // slow for people in the way
      const hx = Math.sin(st.heading), hz = Math.cos(st.heading);
      for (const s of g.soldiers) {
        if (!s.alive) continue;
        const dx = s.x - st.x, dz = s.z - st.z;
        if (dx * dx + dz * dz > 100) continue;
        const along = dx * hx + dz * hz, across = dx * hz - dz * hx;
        if (along > 0 && along < 8 && Math.abs(across) < 1.6) { want = Math.min(want, 1); r.ring = true; }
      }
      // a ring of the bell or a toot of the horn at someone in the way; a motorbike buzzing past you
      r.honkT = (r.honkT || 0) - dt; r.passT = (r.passT || 0) - dt;
      const at = { x: st.x, y: st.y + 1, z: st.z }, bike = u.kind === 'bicycle';
      if (r.ring && r.honkT <= 0) { r.honkT = 4 + Math.random() * 4; play(bike ? 'bike_bell' : 'moped_horn', { at, ref: 20, vol: 0.8 }); }
      r.ring = false;
      if (!bike && r.passT <= 0 && st.speed > 5) {
        const cam = g.camera.position, dc = Math.hypot(st.x - cam.x, st.z - cam.z);
        if (dc < 35) { r.passT = 6 + Math.random() * 4; play('moped_pass', { at, ref: 20, vol: 0.9 }); }
      }
      u.input.steer = Math.max(-1, Math.min(1, -err * 1.8));
      u.input.throttle = want <= 0.1 ? 0 : Math.max(0, Math.min(1, want / u.spec.vmax + (want - st.speed) * 0.2));
      u.input.brake = st.speed > want + 2;
      // wedged against something: back off and try another line; give up on the place after a few goes
      const held = want <= 1.05; // waiting for someone to cross isn't being stuck
      r.stuck = !held && Math.abs(st.speed) < 0.4 ? r.stuck + dt : Math.max(0, r.stuck - dt * 2);
      if (held) r.held = (r.held || 0) + dt; else r.held = 0;
      if (r.stuck > 1.2 || r.held > 8) {
        r.held = 0;
        r.stuck = 0; r.tries++;
        r.back = 1 + Math.random() * 0.8; r.backSteer = u.input.steer > 0 ? -1 : 1;
        if (r.tries >= 3) { r.tries = 0; this.newDest(r); }
      }
      if (dist < 5) {
        if (!r.fleeing && Math.random() < 0.4) r.wait = 4 + Math.random() * 10; // stops a while at the door
        r.tries = 0; this.newDest(r);
      }
      // ridden right out of the town: gone, and someone else sets off somewhere out of sight
      const cam = g.camera.position;
      if (Math.hypot(st.x - cam.x, st.z - cam.z) > 900) { g.world.scene.remove(u.model.root); freeGPU(u.model.root); g.units = g.units.filter((o) => o !== u); this.riders.splice(i, 1); }
    }
    if (!scared && this.riders.length < this.rideCount && Math.random() < dt * 0.1) this.ride();
  }

  /** Which way to ride: towards the destination, bent away from danger (tanks, soldiers, the
   *  shooting), then the nearest heading to that with clear road ahead. Also sets r.clear, how
   *  far ahead is open (1 clear, lower to slow down). */
  lineFor(r, scared) {
    const g = this.game, st = r.u.st;
    let vx = r.dest.x - st.x, vz = r.dest.z - st.z;
    const l0 = Math.hypot(vx, vz) || 1; vx /= l0; vz /= l0;
    const push = (x, z, R, w) => {
      const dx = st.x - x, dz = st.z - z, d = Math.hypot(dx, dz);
      if (d > R || d < 0.01) return;
      const k = w * (1 - d / R) * (1 - d / R) * 4; vx += (dx / d) * k; vz += (dz / d) * k;
    };
    for (const u of g.units) {
      if (!u.alive || u.civ || u.side === 'civ' || u === r.u || u.air) continue;
      const big = u.spec.mass > 20000;
      push(u.st.x, u.st.z, big ? 60 : 35, big ? 2.4 : 0.8);
    }
    for (const s of g.soldiers) if (s.alive && !s.civ) push(s.x, s.z, 25, 0.5);
    if (scared && this.alarmAt) push(this.alarmAt.x, this.alarmAt.z, 120, 2);
    const base = Math.atan2(vx, vz);
    const clearAt = (h, d) => !this.game.blocked(st.x + Math.sin(h) * d, st.z + Math.cos(h) * d, 0.9);
    const offs = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2];
    for (const o of offs) {
      const h = base + o;
      if (clearAt(h, 3) && clearAt(h, 6)) { r.clear = clearAt(h, 10) ? 1 : 0.6; return h; }
    }
    r.clear = 0.35;
    return base;
  }

  /** Where a house's door is: the middle of the side with open ground in front (worked out once). */
  door(b) {
    if (b.door !== null && b.door !== undefined) return b.door;
    const g = this.game, c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
    b.door = false;
    // the door it has (city.js, world.js plans), if the way out of it is clear
    if (b.plan && b.plan.door) {
      const p = wallPoint(b, '+z', b.plan.door.a, 1.3);
      if (!g.blocked(p.x, p.z, 0.5, { noUnits: true })) { b.door = { x: p.x, z: p.z, out: Math.atan2(p.ox, p.oz) }; return b.door; }
    }
    for (const [lx, lz] of [[0, b.hd + 1.3], [b.hw + 1.3, 0], [0, -b.hd - 1.3], [-b.hw - 1.3, 0]].sort(() => Math.random() - 0.5)) {
      const x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
      if (!g.blocked(x, z, 0.5, { noUnits: true })) { b.door = { x, z, out: Math.atan2(x - b.x, z - b.z) }; break; }
    }
    return b.door;
  }

  /** Vehicles parked by the houses, alongside them, out of the road. */
  park() {
    const g = this.game, P = g.player.st, kinds = PARKED[g.world.T.terrain] || PARKED.desert;
    let want = Math.min(10, Math.round(this.houses.length / 5));
    for (let k = 0; k < 80 && want > 0; k++) {
      const b = pick(this.houses), c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
      const side = Math.random() < 0.5 ? 1 : -1, lx = side * (b.hw + 2.6), lz = (Math.random() - 0.5) * b.hd;
      const x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
      if (Math.hypot(x - P.x, z - P.z) < 60 || g.blocked(x, z, 2.2, { noUnits: true })) continue;
      if (this.parked.some((u) => Math.hypot(u.st.x - x, u.st.z - z) < 8) || g.units.some((u) => Math.hypot(u.st.x - x, u.st.z - z) < 6)) continue;
      const kind = pick(kinds);
      const u = g.addUnit(kind, 'civ', x, z, (b.rot || 0) + (Math.random() < 0.5 ? 0 : Math.PI), null, { variant: 'van', paint: pick(CIV_PAINT), riderless: true });
      u.aiDrives = false; u.aiGuns = false; u.parked = true;
      this.parked.push(u);
      want--;
    }
  }

  /** Shooting near the town (game.js gunfire): people head indoors. */
  noise(pos) {
    if (this.houses.some((b) => Math.abs(b.x - pos.x) < 200 && Math.abs(b.z - pos.z) < 200)) { this.alarm = this.game.time; this.alarmAt = { x: pos.x, z: pos.z }; }
    if (this.market.near(pos.x, pos.z, 90)) this.market.scatter(pos);
  }

  /** Everyone outdoors who could go in (not a shepherd, not the dead, not one mobbing the tank). */
  outdoors() { return this.game.soldiers.filter((s) => s.civ && s.alive && !s.shepherd && !s.market && !s.lying); }

  update(dt) {
    const g = this.game;
    if (!this.houses.length) return;
    for (const u of this.parked) if (u.alive) g.traffic.crush(u);
    this.steer(dt);
    this.market.update(dt);
    // those on their way in: at the door, they're gone inside
    for (const s of g.soldiers) {
      const b = s.goIn;
      if (!b) continue;
      if (!s.alive || !b.alive || s.mode !== 'idle') { s.goIn = null; continue; }
      const d = b.door;
      s.dest = { x: d.x, z: d.z }; s.moveT = 5;
      if (Math.hypot(s.x - d.x, s.z - d.z) < 1.3) this.goInside(s, b);
    }
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 1.5;
    const cam = g.camera.position, night = !!g.night;
    const scared = g.time - this.alarm < QUIET, out = this.outdoors();
    const want = scared ? 0 : Math.round(Math.min(26, this.houses.length * 0.35) * (night ? 0.35 : 1));
    // in they go: running for the nearest door when there's shooting, or wandering home
    const goers = scared ? 4 : out.length > want ? 2 : Math.random() < 0.25 ? 1 : 0;
    for (let n = 0; n < goers; n++) {
      const s = pick(out.filter((o) => !o.goIn && !o.mob && (o.mode === 'idle' || (scared && (o.mode === 'flee' || o.mode === 'hide' || o.mode === 'cower')))) || []);
      if (!s) break;
      const b = this.nearest(s.x, s.z, scared ? 40 : 25);
      if (!b) continue;
      s.goIn = b;
      if (s.mode !== 'idle') { s.cover = null; s.setMode('idle'); }
      s.gait = scared ? 'run' : 'walk';
      s.dest = { x: b.door.x, z: b.door.z };
    }
    // out they come: in the day, when it's quiet, where someone might see them
    if (!scared && out.length < want + (Math.random() < 0.25 ? 1 : 0)) {
      const homes = this.houses.filter((b) => b.alive && b.folk > 0 && (b.x - cam.x) ** 2 + (b.z - cam.z) ** 2 < 260 * 260 && this.door(b));
      const b = pick(homes);
      if (b) this.comeOut(b);
    }
  }

  /** The nearest house with a door within r of (x, z). */
  nearest(x, z, r) {
    let best = null, bd = r;
    for (const b of this.houses) {
      if (!b.alive || Math.abs(b.x - x) > r + 10 || Math.abs(b.z - z) > r + 10 || !this.door(b)) continue;
      const d = Math.hypot(b.door.x - x, b.door.z - z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  goInside(s, b) {
    const g = this.game;
    s.leaveChat?.();
    g.world.scene.remove(s.model); freeGPU(s.model);
    g.soldiers = g.soldiers.filter((o) => o !== s);
    for (const o of g.soldiers) if (o.follow === s) o.follow = null;
    b.folk = (b.folk || 0) + 1;
  }

  /** Someone steps out of a house's door into the day. */
  comeOut(b) {
    const g = this.game, d = this.door(b);
    if (!d || b.folk <= 0) return null;
    b.folk--;
    // from just inside the doorway (people walk out of a house they're in: infantry.js move)
    const s = g.addCivilian(d.x - Math.sin(d.out) * 2, d.z - Math.cos(d.out) * 2, { outfit: g.folkOutfit() });
    s.heading = d.out;
    s.home = { x: d.x + Math.sin(d.out) * 4, z: d.z + Math.cos(d.out) * 4 };
    s.dest = { x: s.home.x, z: s.home.z }; s.gait = 'walk';
    return s;
  }

  /** A house comes down with people in it: one or two crawl out of the rubble (game.js hurts
   *  them); the rest are lost in it. */
  collapsed(b) {
    const g = this.game, n = Math.min(b.folk || 0, 1 + Math.floor(Math.random() * 2)), out = [];
    if (!n) return out;
    const d = this.door(b) || { x: b.x + b.hw + 1.5, z: b.z, out: Math.PI / 2 };
    for (let i = 0; i < n; i++) {
      b.folk--;
      const s = g.addCivilian(d.x + Math.sin(d.out) * 2.5 + (Math.random() - 0.5) * 3, d.z + Math.cos(d.out) * 2.5 + (Math.random() - 0.5) * 3, { outfit: g.folkOutfit() });
      out.push(s);
    }
    b.folk = 0;
    return out;
  }
}
