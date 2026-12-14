// Rounds in flight, and what they hit: vehicles (through the face they strike: front, side, rear
// or top armour), infantry, buildings and the ground. High explosive and HEAT also blast what's
// round them. Rounds passing close to the player's tank crack overhead.
import * as THREE from 'three';
import { AMMO, stepRound, armourDamage } from './ballistics.js';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';

const tracerColors = {};
const tcol = (h) => (tracerColors[h] ||= new THREE.Color(h));

export class Combat {
  constructor(game) {
    this.game = game;
    this.rounds = [];
  }
  clear() { this.rounds.length = 0; }

  /** Fire a round: pos, dir are {x,y,z} (dir a unit vector); spread in radians. */
  fire(owner, key, pos, dir, spread = 0, tracer = true) {
    const a = AMMO[key];
    let dx = dir.x, dy = dir.y, dz = dir.z;
    if (spread) {
      dx += gauss() * spread; dy += gauss() * spread; dz += gauss() * spread;
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    }
    const v0 = a.v0;
    const r = {
      p: { x: pos.x, y: pos.y, z: pos.z },
      v: { x: dx * v0 + (owner?.st?.speed || 0) * Math.sin(owner?.st?.heading || 0), y: dy * v0, z: dz * v0 + (owner?.st?.speed || 0) * Math.cos(owner?.st?.heading || 0) },
      key, ammo: a, owner, side: owner ? owner.side : null, age: 0,
      tracer: tracer && !!a.tracer, tracerCol: a.tracer ? tcol(a.tracer) : null, big: a.size >= 85,
      passed: false,
    };
    this.rounds.push(r);
    return r;
  }

  update(dt) {
    const g = this.game;
    const lp = g.player && g.player.alive ? g.player.st : null;
    for (let i = this.rounds.length - 1; i >= 0; i--) {
      const r = this.rounds[i];
      const p0 = { x: r.p.x, y: r.p.y, z: r.p.z };
      // fast rounds: a few sub-steps so the arc stays true
      const sub = r.ammo.v0 > 600 ? 3 : 1;
      for (let s = 0; s < sub; s++) stepRound(r.p, r.v, r.ammo, dt / sub);
      r.age += dt;
      const hit = this.trace(r, p0, r.p);
      if (hit) { this.arrive(r, hit); this.rounds.splice(i, 1); continue; }
      if (r.age > 7 || r.p.y < -200) { this.rounds.splice(i, 1); continue; }
      // a near miss on the player's tank
      if (lp && r.side !== 'blue' && !r.passed && r.ammo.size >= 12) {
        const d = segPointDist(p0, r.p, lp.x, lp.y + 2, lp.z);
        if (d < 10) { r.passed = true; play(r.big ? 'round_pass' : 'bullet_ping', { vol: r.big ? 0.9 : 0.25, rate: r.big ? 1 : 1.6 }); }
      }
    }
  }

  /** The first thing on the segment a→b: { kind, t, unit?, building?, p, face? }. */
  trace(r, a, b) {
    const g = this.game;
    let best = null;
    const consider = (h) => { if (h && (!best || h.t < best.t)) best = h; };
    // vehicles
    for (const u of g.units) {
      if (!u.alive && !u.wreckHittable) continue;
      if (u === r.owner || (u.side === r.side && r.side)) continue;
      const st = u.st;
      const dxm = (a.x + b.x) / 2 - st.x, dzm = (a.z + b.z) / 2 - st.z;
      const seg = Math.hypot(b.x - a.x, b.z - a.z);
      if (dxm * dxm + dzm * dzm > (seg / 2 + 8) ** 2) continue;
      consider(hitBox(u, a, b));
    }
    // infantry
    for (const s of g.soldiers) {
      if (!s.alive || s.side === r.side) continue;
      const d = segPointDist(a, b, s.x, s.y + 0.9, s.z);
      if (d < 0.5) consider({ kind: 'soldier', soldier: s, t: segT(a, b, s.x, s.y + 0.9, s.z) });
    }
    // buildings
    for (const bd of g.world.buildings) {
      if (!bd.alive) continue;
      const h = hitBuildingSeg(bd, a, b);
      if (h !== null) consider({ kind: 'building', building: bd, t: h });
    }
    // rocks (round chunks) and palm trunks
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, half = Math.hypot(b.x - a.x, b.z - a.z) / 2;
    for (const p of g.world.propsNear(mx, mz, half + 3)) {
      if (p.kind === 'rock') {
        const rad = p.s * (p.state === 'broken' ? 0.45 : 1.15);
        const t = segSphere(a, b, p.x, p.y, p.z, rad);
        if (t !== null) consider({ kind: 'prop', prop: p, t });
      } else if (p.kind === 'palm' && p.state === 'ok' && r.ammo.size >= 12) {
        const t = segCylinder(a, b, p.x, p.z, 0.3 * p.s, p.y, p.y + 7 * p.s);
        if (t !== null) consider({ kind: 'prop', prop: p, t });
      }
    }
    // the ground (checked at the end of the step, then narrowed down)
    const gb = groundHeight(b.x, b.z);
    if (b.y < gb) {
      let lo = 0, hi = 1;
      for (let k = 0; k < 10; k++) {
        const m = (lo + hi) / 2;
        const x = a.x + (b.x - a.x) * m, y = a.y + (b.y - a.y) * m, z = a.z + (b.z - a.z) * m;
        if (y < groundHeight(x, z)) hi = m; else lo = m;
      }
      consider({ kind: 'ground', t: hi });
    }
    if (best) best.p = { x: a.x + (b.x - a.x) * best.t, y: a.y + (b.y - a.y) * best.t, z: a.z + (b.z - a.z) * best.t };
    return best;
  }

  arrive(r, hit) {
    const g = this.game, fx = g.effects, a = r.ammo;
    const P = new THREE.Vector3(hit.p.x, hit.p.y, hit.p.z);
    const heavy = a.size >= 85;
    if (hit.kind === 'ground' || hit.kind === 'building') {
      if (a.splash > 2) { fx.explosion(P, a.splash > 8 ? 1 : 0.6); play('explosion_small', { at: P, ref: 40 }); g.nearby(P, 60, 40); }
      else if (heavy) { fx.impact(P, 'ground', 1.4); play('impact_ground', { at: P, ref: 30 }); }
      else fx.impact(P, 'small');
      // a dart (sabot) punches a clean hole through mud brick; explosive rounds blow walls apart
      if (hit.kind === 'building') g.damageBuilding(hit.building, heavy ? a.dmg * (a.splash > 2 ? 1 : 0.4) : a.dmg * 0.3, P, heavy ? (a.splash > 2 ? 2.2 : 1.0) : 0);
    } else if (hit.kind === 'prop') {
      g.hitProp(hit.prop, a, P, Math.atan2(r.v.x, r.v.z));
      if (a.splash > 2) { fx.explosion(P, a.splash > 8 ? 1 : 0.6); play('explosion_small', { at: P, ref: 40 }); }
    } else if (hit.kind === 'soldier') {
      g.hurtSoldier(hit.soldier, a.dmg, r.owner);
      if (a.splash > 2) { fx.explosion(P, 0.6); play('explosion_small', { at: P, ref: 40 }); }
      else fx.impact(P, 'small');
    } else if (hit.kind === 'vehicle') {
      const u = hit.unit;
      const armour = u.spec.armor[hit.face] ?? 0.5;
      let dmg = armourDamage(a, armour);
      const through = a.pen >= armour;
      if (heavy) {
        fx.impact(P, 'armor', 2);
        if (!through && a.splash < 2) play('ricochet', { at: P, ref: 40 });
        else play(a.splash > 2 ? 'explosion_small' : 'hit_armor', { at: P, ref: 40 });
        if (a.splash > 2) fx.explosion(P, 0.5);
      } else {
        fx.impact(P, 'armor', 0.6);
        if (u === g.player) play('bullet_ping', { vol: 0.4 });
      }
      g.damageUnit(u, dmg, r.owner, { through, face: hit.face, ammo: a, p: P });
    }
    // blast against everything round it (infantry and thin-skinned vehicles)
    if (a.splash > 0) g.blast(P, a.splash, a.dmg * 0.5, r.owner, hit.kind === 'vehicle' ? hit.unit : null);
  }
}

/** Where a segment first enters a sphere (0..1), or null. */
function segSphere(a, b, cx, cy, cz, r) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const fx = a.x - cx, fy = a.y - cy, fz = a.z - cz;
  const A = dx * dx + dy * dy + dz * dz, B = 2 * (fx * dx + fy * dy + fz * dz), C = fx * fx + fy * fy + fz * fz - r * r;
  const disc = B * B - 4 * A * C;
  if (disc < 0 || A < 1e-9) return null;
  const t = (-B - Math.sqrt(disc)) / (2 * A);
  return t >= 0 && t <= 1 ? t : null;
}

/** Where a segment first enters an upright cylinder (0..1), or null. */
function segCylinder(a, b, cx, cz, r, y0, y1) {
  const dx = b.x - a.x, dz = b.z - a.z, fx = a.x - cx, fz = a.z - cz;
  const A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - r * r;
  const disc = B * B - 4 * A * C;
  if (disc < 0 || A < 1e-9) return null;
  const t = (-B - Math.sqrt(disc)) / (2 * A);
  if (t < 0 || t > 1) return null;
  const y = a.y + (b.y - a.y) * t;
  return y >= y0 && y <= y1 ? t : null;
}

function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; }

function segT(a, b, x, y, z) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const l2 = dx * dx + dy * dy + dz * dz || 1e-9;
  return Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / l2));
}
function segPointDist(a, b, x, y, z) {
  const t = segT(a, b, x, y, z);
  return Math.hypot(a.x + (b.x - a.x) * t - x, a.y + (b.y - a.y) * t - y, a.z + (b.z - a.z) * t - z);
}

/** A segment against a vehicle's box (in its hull frame, ignoring the small pitch and roll):
 *  where it enters and through which face. */
function hitBox(u, a, b) {
  const st = u.st, S = u.spec;
  const c = Math.cos(st.heading), s = Math.sin(st.heading);
  const toL = (p) => {
    const dx = p.x - st.x, dz = p.z - st.z;
    return { x: dx * c - dz * s, y: p.y - st.y - st.pitch * (dx * s + dz * c), z: dx * s + dz * c };
  };
  const A = toL(a), B = toL(b);
  const hw = S.width / 2 - 0.1, hl = S.length / 2, y0 = 0.35, y1 = S.height;
  let t0 = 0, t1 = 1, face = null;
  const slab = (p, d, lo, hi, fLo, fHi) => {
    if (Math.abs(d) < 1e-9) return p >= lo && p <= hi;
    let ta = (lo - p) / d, tb = (hi - p) / d, fa = fLo;
    if (ta > tb) { [ta, tb] = [tb, ta]; fa = fHi; }
    if (ta > t0) { t0 = ta; face = fa; }
    if (tb < t1) t1 = tb;
    return t0 <= t1;
  };
  if (!slab(A.x, B.x - A.x, -hw, hw, 'side', 'side')) return null;
  if (!slab(A.z, B.z - A.z, -hl, hl, 'rear', 'front')) return null;
  if (!slab(A.y, B.y - A.y, y0, y1, 'top', 'top')) return null;
  if (face === null) face = 'side'; // started inside
  return { kind: 'vehicle', unit: u, t: t0, face };
}

function hitBuildingSeg(bd, a, b) {
  const c = Math.cos(bd.rot), s = Math.sin(bd.rot);
  const L = (p) => { const dx = p.x - bd.x, dz = p.z - bd.z; return { x: dx * c - dz * s, y: p.y - bd.y, z: dx * s + dz * c }; };
  const A = L(a), B = L(b);
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[A.x, B.x - A.x, -bd.hw, bd.hw], [A.z, B.z - A.z, -bd.hd, bd.hd], [A.y, B.y - A.y, 0, bd.h + 0.6]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return null; continue; }
    let ta = (lo - p) / d, tb = (hi - p) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}
