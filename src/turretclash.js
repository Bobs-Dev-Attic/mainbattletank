// The turret's overhangs against buildings: the gun tube reaches some 7 m out over the front of
// an Abrams and the bustle 3.5 m behind the turret ring, both well past the hull's sides when the
// turret is turned. Swung or driven into a wall, either one strikes it: the masonry is knocked in
// (a hole, chips, a building brought down in the end), and the tank takes its share, a gun tube
// knocked out of true (its rounds go wider) or stowage torn off the bustle rack and the turret
// drive strained. A turret traversing into a wall stops against it (it may still swing clear).
//
// probes() and struck() are pure (tested); TurretClash keeps each tank's last pose and calls the
// game's turretStrike(u, b, P, part, speed) for a blow.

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
  hit(pt) {
    const g = this.g, h = struck(g.world.buildings, pt);
    if (h || !g.phys) return h;
    const b = g.phys.solidAt(pt.x, pt.z, 0.12, { vehicle: true });
    if (!b || !b.plan || pt.y < b.y || pt.y > b.y + b.plan.roofY / b.plan.storeys) return null;
    return { b, depth: 0.1 };
  }

  update(u, dt) {
    const st = u.st, pts = probes(u.kind, st);
    if (!pts || !u.alive) { u.clash = null; return; }
    const B = this.g.world.buildings, hit = (pt) => this.hit(pt);
    const m = u.clash || (u.clash = { yaw: st.turretYaw, pitch: st.gunPitch, prev: null, cd: { gun: 0, bustle: 0 } });
    m.cd.gun -= dt; m.cd.bustle -= dt;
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
      const pt = pts[i], h = this.hit(pt);
      if (!h || !m.prev) continue;
      const q = m.prev[i];
      let v = Math.hypot(pt.x - q.x, pt.y - q.y, pt.z - q.z) / Math.max(dt, 1e-3);
      if (stopped && m.stopped) v = Math.min(v, 0.6); // already up against it: the drive only grinds
      if (v < 0.4 || m.cd[pt.part] > 0) continue;
      m.cd[pt.part] = COOL;
      this.g.turretStrike(u, h.b, pt, pt.part, Math.min(v, 12));
    }
    m.yaw = st.turretYaw; m.pitch = st.gunPitch; m.prev = now; m.stopped = stopped;
  }
}
