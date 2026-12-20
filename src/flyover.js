// The opening fly-over: before the fighting starts, the camera takes off high over the platoon
// and flies like a bird over what lies ahead: the objectives, the enemy already in place, and
// the ground the enemy is expected to come across. It then comes down behind our tank and hands
// over. The battle waits until it's done, and a tap skips it.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { liftClear } from './world.js';

const FAR = 2200; // nothing further from the start than this is flown to
const MERGE = 180;
/** Marks that name an enemy position: kept out of the flight. */
export const HIDDEN = /DUG-IN|TRENCH|LAAGER|COMMAND POST|TRUCK PARK|ARMOUR COLUMN/; // points of interest closer together than this are one stop

/** Groups of red vehicles, `r` metres across at most: [{ x, z, n, names }]. */
export function clusters(units, r = 260) {
  const out = [];
  for (const u of units) {
    const c = out.find((q) => Math.hypot(q.x - u.x, q.z - u.z) < r);
    if (c) { c.x = (c.x * c.n + u.x) / (c.n + 1); c.z = (c.z * c.n + u.z) / (c.n + 1); c.n++; c.names.push(u.name); }
    else out.push({ x: u.x, z: u.z, n: 1, names: [u.name] });
  }
  return out;
}

/** "2 × T-72 · BMP-2": what a group is made of. */
export function groupLabel(names) {
  const count = {};
  for (const n of names) count[n] = (count[n] || 0) + 1;
  return Object.entries(count).map(([n, k]) => (k > 1 ? `${k} × ${n}` : n)).join(' · ');
}

/** The stops of the flight from `start` ({x, z}): up to `max` of the points of interest
 *  ([{ x, z, label, prio }]), the most important first, near ones merged, then put in the order
 *  that flies the shortest way from one to the next. */
export function pickStops(start, pois, max = 4) {
  // (not what's right where we start: that's the last thing the flight shows, coming home)
  const near = pois.filter((p) => { const d = Math.hypot(p.x - start.x, p.z - start.z); return d < FAR && d > 100; })
    .sort((a, b) => b.prio - a.prio || Math.hypot(a.x - start.x, a.z - start.z) - Math.hypot(b.x - start.x, b.z - start.z));
  const chosen = [];
  for (const p of near) {
    if (chosen.length >= max) break;
    if (chosen.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < MERGE)) continue;
    chosen.push(p);
  }
  const out = [];
  let at = start;
  while (chosen.length) {
    let bi = 0;
    for (let i = 1; i < chosen.length; i++) if (Math.hypot(chosen[i].x - at.x, chosen[i].z - at.z) < Math.hypot(chosen[bi].x - at.x, chosen[bi].z - at.z)) bi = i;
    at = chosen.splice(bi, 1)[0];
    out.push(at);
  }
  return out;
}

/** How long each leg of the flight takes, from their lengths (m): a long leg longer, but not in
 *  proportion (the bird flies faster over the long ones), the whole between 8 and 20 seconds. */
export function legTimes(lengths) {
  const t = lengths.map((l) => 1.6 + Math.sqrt(l) * 0.11);
  const sum = t.reduce((a, b) => a + b, 0), k = sum > 20 ? 20 / sum : sum < 8 ? 8 / sum : 1;
  return t.map((x) => x * k);
}

/** Seconds into the flight to the curve's parameter (0..1, each leg an equal part of it): each
 *  leg eases off as it nears its stop, so the bird slows over each thing it's showing without
 *  quite stopping. */
export function legParam(w, times) {
  let i = 0, left = Math.max(0, w);
  while (i < times.length - 1 && left >= times[i]) { left -= times[i]; i++; }
  const f = Math.min(1, left / times[i]);
  const e = f * f * (3 - 2 * f);
  return (i + 0.55 * e + 0.45 * f) / times.length;
}

/** Everything worth showing, from the mission as it stands: its objectives and marks, the enemy
 *  in place, and where its attack waves come from. */
export function pointsOfInterest(g) {
  const pois = [];
  const add = (x, z, label, prio) => { if (Number.isFinite(x) && Number.isFinite(z)) pois.push({ x, z, label, prio }); };
  for (const w of g.wps || []) add(w.x, w.z, w.label || 'OBJECTIVE', 4);
  const cue = g.mission.cue && g.mission.cue(g);
  if (cue) add(cue.x, cue.z, cue.label || 'OBJECTIVE', 4);
  // (not the marks that give away where the enemy sits: those are for finding out)
  for (const m of (g.mission.marks && g.mission.marks(g)) || []) if (m.label && !/BASE|START/.test(m.label) && !HIDDEN.test(m.label)) add(m.x, m.z, m.label, 3);
  // enemy already in place and dug in stays hidden; enemy already on the move shows only as the
  // way it's coming, not what it is
  const moving = g.units.filter((u) => u.side === 'red' && u.alive && u.st && u.route && u.route.length).map((u) => ({ x: u.st.x, z: u.st.z, name: '' }));
  for (const c of clusters(moving, 500)) add(c.x, c.z, 'EXPECTED ENEMY APPROACH', 2);
  const seen = [];
  for (const w of g.waveList || []) {
    if (!w.from || seen.length >= 2 || seen.some((s) => Math.hypot(s.x - w.from.x, s.z - w.from.z) < 500)) continue;
    seen.push(w.from);
    // a little way in from where they appear, along the way they'll come
    const x = w.from.x + (w.to.x - w.from.x) * 0.3, z = w.from.z + (w.to.z - w.from.z) * 0.3;
    add(x, z, 'EXPECTED ENEMY APPROACH', 2);
  }
  // what the mission itself points out (where its enemy will come from, if it isn't in place yet)
  for (const q of g.mission.intel || []) add(q.x, q.z, q.label, q.prio ?? 3);
  return pois;
}

export class Flyover {
  constructor(g) { this.g = g; this.on = null; this.v = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.v3 = new THREE.Vector3(); }

  /** At the mission's start: fly, unless there is nothing to show. */
  begin() {
    const g = this.g, P = g.player.st;
    let stops = pickStops({ x: P.x, z: P.z }, pointsOfInterest(g));
    // nothing to show beyond where we start: the ground ahead
    if (!stops.length) stops = [500, 1000].map((d) => ({ x: P.x + Math.sin(P.heading) * d, z: P.z + Math.cos(P.heading) * d, label: 'THE GROUND AHEAD', prio: 1 }));
    if (!stops.length) { this.on = null; return false; }
    const h = P.heading, fx = Math.sin(h), fz = Math.cos(h);
    const gy = (x, z) => groundHeight(x, z);
    // the flight: up high behind the platoon, over each stop (a little short of it, looking on to
    // it), and down to just behind and above our turret
    const pos = [new THREE.Vector3(P.x - fx * 110, gy(P.x, P.z) + 150, P.z - fz * 110)];
    const look = [new THREE.Vector3(P.x + fx * 200, gy(P.x, P.z), P.z + fz * 200)];
    let prev = { x: P.x, z: P.z };
    for (const s of stops) {
      const dx = s.x - prev.x, dz = s.z - prev.z, dl = Math.hypot(dx, dz) || 1;
      const ux = dx / dl, uz = dz / dl;
      // (well short of it and not too high, looking on at it, the ground beyond in view)
      pos.push(new THREE.Vector3(s.x - ux * 120, Math.max(gy(s.x - ux * 120, s.z - uz * 120), gy(s.x, s.z)) + 48, s.z - uz * 120));
      look.push(new THREE.Vector3(s.x, gy(s.x, s.z) + 2, s.z));
      prev = s;
    }
    // back over our tank: home
    const back = { x: P.x - fx * 18, z: P.z - fz * 18 };
    pos.push(new THREE.Vector3(back.x, gy(P.x, P.z) + 7, back.z));
    look.push(new THREE.Vector3(P.x + fx * 40, gy(P.x, P.z) + 2.4, P.z + fz * 40));
    const lengths = [];
    for (let i = 1; i < pos.length; i++) lengths.push(pos[i].distanceTo(pos[i - 1]));
    const times = legTimes(lengths);
    this.on = {
      w: 0, T: times.reduce((a, b) => a + b, 0), times, stops,
      pos: new THREE.CatmullRomCurve3(pos, false, 'centripetal'), look, aim: look[0].clone(),
      legs: pos.length - 1, label: '', title: (g.mission.name || '').toUpperCase(),
      brief: (g.mission.brief || '').split('.')[0].toUpperCase(),
    };
    return true;
  }

  skip() { this.end(); }

  end() {
    if (!this.on) return;
    this.on = null;
    this.g.camSnap = true;
  }

  /** The camera, each frame: returns the field of view. */
  camera(dt) {
    const k = this.on, g = this.g, cam = g.camera;
    k.w += dt;
    const s = Math.min(1, k.w / k.T);
    const t = legParam(k.w, k.times);
    const p = k.pos.getPoint(t, this.v);
    // the eye turns early in each leg to what it's flying to, and holds on it
    const x = t * k.legs, i = Math.min(k.legs - 1, Math.floor(x)), f = Math.min(1, (x - i) / 0.4);
    const l = this.v2.lerpVectors(k.look[i], k.look[i + 1], f * f * (3 - 2 * f));
    k.aim.lerp(l, Math.min(1, dt * 4));
    // over the ground and anything on it: high on the way, down to the turret at the end
    const floor = 30 + (3 - 30) * Math.max(0, Math.min(1, (s - 0.85) / 0.15));
    p.y = Math.max(p.y, groundHeight(p.x, p.z) + floor);
    liftClear(g.world, p);
    cam.position.copy(p);
    cam.up.set(0, 1, 0);
    cam.lookAt(k.aim);
    // what's in view: the stop being flown to (the briefing over the first leg)
    // (just past a stop, still that stop's name while the eye turns to the next)
    const leg = x - i < 0.12 && i > 0 ? i - 1 : i;
    k.label = leg === 0 && t * k.legs < 0.45 ? k.brief : leg < k.stops.length ? k.stops[leg].label : 'YOUR PLATOON';
    k.stop = leg < k.stops.length ? k.stops[leg] : null;
    // a bird's lean into its turns: the camera banks with the way the flight is curving
    const ahead = k.pos.getPoint(Math.min(1, t + 0.01), this.v3), dir = Math.atan2(ahead.x - p.x, ahead.z - p.z);
    const turn = k.dir === undefined ? 0 : Math.atan2(Math.sin(dir - k.dir), Math.cos(dir - k.dir)) / Math.max(dt, 1e-3);
    k.dir = dir;
    k.bank = (k.bank || 0) + (Math.max(-0.35, Math.min(0.35, -turn * 0.25)) - (k.bank || 0)) * Math.min(1, dt * 2);
    cam.rotateZ(k.bank * (1 - Math.max(0, (s - 0.8) / 0.2)));
    if (s >= 1) this.end();
    return 58;
  }
}
