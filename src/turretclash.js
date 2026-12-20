// The turret's overhangs against buildings: the gun tube reaches some 7 m out over the front of
// an Abrams and the bustle 3.5 m behind the turret ring, both well past the hull's sides when the
// turret is turned. Swung or driven into a wall, either one strikes it: the masonry is knocked in
// (a hole, chips, a building brought down in the end), and the tank takes its share, a gun tube
// knocked out of true (its rounds go wider) or stowage torn off the bustle rack and the turret
// drive strained. A turret traversing into a wall stops against it (it may still swing clear).
//
// Some things don't give: another vehicle, a boulder, a tree trunk, a pole. The turret just
// stops against them (a clunk, nothing broken). And the commander, watching the turret come
// round, warns the gunner over the intercom before it gets there.
//
// probes(), struck() and stopper() are pure (tested); TurretClash keeps each tank's last pose and
// calls the game's turretStrike(u, b, P, part, speed) for a blow, turretStop(u, what, P) when
// something stops it, and turretWarn(u, what, side) for the commander's warning.

import { inFootprint } from './world.js';
import { gunWorld, hullToWorld } from './vehicle.js';

/** Where the overhangs are, in the turret's frame (x right, y up, z forward) from the turret ring:
 *  the ring in the hull, the bustle's corners and back, the gun's trunnion and its length. */
export const REACH = {
  abrams: { ring: [0, 1.6, -0.15], bustle: [[1.45, 0.5, -3.3], [0, 0.55, -3.42], [-1.45, 0.5, -3.3]], trunnion: [0, 0.42, 2.1], len: 5.45 },
  enemyTank: { ring: [0, 1.55, -0.2], bustle: [[0.9, 0.35, -1.45], [0, 0.4, -1.55], [-0.9, 0.35, -1.45]], trunnion: [0, 0.36, 1.15], len: 5.6 },
};
/** Points along the tube, as fractions of its length (the inner part is over the hull). */
const ALONG = [0.45, 0.72, 1];

/** The world points to test for a tank: [{ part: 'bustle' | 'gun', x, y, z }], or null for a
 *  vehicle with no such overhangs. yaw/pitch override the turret's (relative to the hull). */
export function probes(kind, st, yaw = st.turretYaw, pitch = st.gunPitch) {
  const R = REACH[kind];
  if (!R) return null;
  const T = hullToWorld(st, R.ring[0], R.ring[1], R.ring[2]);
  const a = st.heading + yaw, fx = Math.sin(a), fz = Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a);
  const out = [];
  for (const [x, y, z] of R.bustle) out.push({ part: 'bustle', x: T.x + rx * x + fx * z, y: T.y + y, z: T.z + rz * x + fz * z });
  const [, gy, gz] = R.trunnion;
  const gx0 = T.x + fx * gz, gy0 = T.y + gy, gz0 = T.z + fz * gz;
  const p = gunWorld({ ...st, turretYaw: yaw, gunPitch: pitch }).pitch, c = Math.cos(p), s = Math.sin(p);
  for (const f of ALONG) out.push({ part: 'gun', x: gx0 + fx * c * R.len * f, y: gy0 + s * R.len * f, z: gz0 + fz * c * R.len * f });
  return out;
}

/** The height of a building's top as it stands (what's left of it once crumbled). */
export function topOf(b) {
  return b.y + b.h * (b.crumbled ? 0.72 : 1) * (b.inst ? 0.93 : 1);
}

/** The standing building a point is inside, and how deep (m to the nearest face), or null. */
export function struck(buildings, pt) {
  for (const b of buildings.near ? buildings.near(pt.x, pt.z, 0.5) : buildings) {
    if (!b.alive || b.barrier || pt.y < b.y || pt.y > topOf(b) || !inFootprint(b, pt.x, pt.z, 0.05)) continue;
    const dx = pt.x - b.x, dz = pt.z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    return { b, depth: Math.max(0, Math.min(b.hw + 0.05 - Math.abs(lx), b.hd + 0.05 - Math.abs(lz), topOf(b) - pt.y)) };
  }
  return null;
}

/** Something the turret just stops against: another vehicle (live or wrecked), a boulder, a tree
 *  trunk, a pole or lamp post. { what, depth } or null. (units: the vehicles; props: those near.) */
export function stopper(pt, self, units, props) {
  for (const v of units) {
    if (v === self || !v.st || !v.spec) continue;
    const st = v.st, dx = pt.x - st.x, dz = pt.z - st.z;
    if (Math.abs(dx) > 8 || Math.abs(dz) > 8 || pt.y < st.y || pt.y > st.y + v.spec.height) continue;
    const c = Math.cos(st.heading), s = Math.sin(st.heading);
    const lx = dx * c - dz * s, lz = dx * s + dz * c, hw = v.spec.width / 2, hl = v.spec.length / 2;
    if (Math.abs(lx) < hw && Math.abs(lz) < hl) return { what: 'VEHICLE', depth: Math.min(hw - Math.abs(lx), hl - Math.abs(lz)) };
  }
  for (const p of props) {
    if (p.state && p.state !== 'ok') continue;
    let r, top, what;
    if (p.kind === 'rock' && p.solid && p.solid.r > 0.6) { r = p.solid.r; top = (p.y ?? p.solid.y) + p.solid.r * 1.3; what = 'ROCK'; }
    else if (p.kind === 'palm') { r = 0.25 + p.s * 0.1; top = (p.y || 0) + 6 * p.s; what = 'TREE'; }
    else if (p.kind === 'pole' || p.kind === 'lamp') { r = 0.2; top = (p.y || 0) + 8; what = 'POLE'; }
    else continue;
    const cx = p.solid ? p.solid.x : p.x, cz = p.solid ? p.solid.z : p.z, d = Math.hypot(pt.x - cx, pt.z - cz);
    if (d < r && pt.y < top) return { what, depth: r - d };
  }
  return null;
}

/** How far the turret's overhangs are into buildings, all told (hit: a point → { depth } or null). */
export function depthIn(buildings, pts, hit = (pt) => struck(buildings, pt)) {
  let d = 0;
  for (const pt of pts) { const h = hit(pt); if (h) d += h.depth; }
  return d;
}

const COOL = 0.35; // s between blows from one part grinding along a wall

export class TurretClash {
  constructor(game) { this.g = game; }

  /** What a point is in: a standing building, or the ground-floor walls of a house already
   *  broken into its parts (physics.js), which stand until they're knocked down. */
  hit(pt, u) {
    const g = this.g, h = struck(g.world.buildings, pt);
    if (h) return h;
    const w = g.world, sp = stopper(pt, u, g.units, w.propsNear ? w.propsNear(pt.x, pt.z, 1.5) : []);
    if (sp) return { stop: sp.what, depth: sp.depth };
    if (!g.phys) return null;
    const b = g.phys.solidAt(pt.x, pt.z, 0.12, { vehicle: true });
    if (!b || !b.plan || pt.y < b.y || pt.y > b.y + b.plan.roofY / b.plan.storeys) return null;
    return { b, depth: 0.1 };
  }

  update(u, dt) {
    const st = u.st, pts = probes(u.kind, st);
    if (!pts || !u.alive) { u.clash = null; return; }
    const B = this.g.world.buildings, hit = (pt) => this.hit(pt, u);
    const m = u.clash || (u.clash = { yaw: st.turretYaw, pitch: st.gunPitch, prev: null, cd: { gun: 0, bustle: 0 }, warnT: 0 });
    m.cd.gun -= dt; m.cd.bustle -= dt; m.warnT -= dt;
    if (u === this.g.player) this.lookAhead(u, B, hit, m);
    let now = pts;
    // the turret swung (or the gun rose or dipped) further into a wall: it stops against it
    let stopped = false;
    const turned = Math.abs(st.turretYaw - m.yaw) > 1e-6 || Math.abs(st.gunPitch - m.pitch) > 1e-6;
    if (turned) {
      const d1 = depthIn(B, pts, hit);
      if (d1 > 0) {
        const was = probes(u.kind, st, m.yaw, m.pitch);
        if (d1 > depthIn(B, was, hit) + 1e-4) { st.turretYaw = m.yaw; st.gunPitch = m.pitch; st.turretSlew = 0; now = was; stopped = true; }
      }
    }
    // the blows: a part moving against a wall (turned into it, or driven into it)
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i], h = this.hit(pt, u);
      if (!h || !m.prev) continue;
      const q = m.prev[i];
      let v = Math.hypot(pt.x - q.x, pt.y - q.y, pt.z - q.z) / Math.max(dt, 1e-3);
      if (stopped && m.stopped) v = Math.min(v, 0.6); // already up against it: the drive only grinds
      if (v < 0.4 || m.cd[pt.part] > 0) continue;
      m.cd[pt.part] = COOL;
      if (h.stop) { if (stopped) this.g.turretStop(u, h.stop, pt); }
      else this.g.turretStrike(u, h.b, pt, pt.part, Math.min(v, 12));
    }
    m.yaw = st.turretYaw; m.pitch = st.gunPitch; m.prev = now; m.stopped = stopped;
  }

  /** The commander watching the turret come round: if, where it's heading in the next second
   *  or so, the gun or the bustle will strike something it's clear of now, he warns the gunner. */
  lookAhead(u, B, hit, m) {
    const st = u.st, rate = u.spec.turretRate;
    if (m.warnT > 0 || !(rate > 0)) return;
    const want = st.aimYaw + (st.fcsLead || 0) - st.heading;
    const d = Math.atan2(Math.sin(want - st.turretYaw), Math.cos(want - st.turretYaw));
    if (Math.abs(d) < 0.05) return;
    if (depthIn(B, probes(u.kind, st), hit) > 0) return; // already against it: no warning, it's happened
    for (const t of [0.4, 0.8, 1.2]) {
      const step = Math.sign(d) * Math.min(Math.abs(d), rate * t);
      const pts = probes(u.kind, st, st.turretYaw + step, st.gunPitch);
      for (const pt of pts) {
        const h = hit(pt);
        if (!h) continue;
        const what = h.stop || (h.b && h.b.wall ? 'WALL' : 'BUILDING');
        m.warnT = 6;
        // which side of the hull the thing is on (the part that'll strike it)
        const L = Math.atan2(pt.x - st.x, pt.z - st.z) - st.heading, side = Math.sin(L) > 0.35 ? 'RIGHT' : Math.sin(L) < -0.35 ? 'LEFT' : Math.cos(L) > 0 ? 'FRONT' : 'REAR';
        this.g.turretWarn(u, what, side, pt.part);
        return;
      }
    }
  }
}
