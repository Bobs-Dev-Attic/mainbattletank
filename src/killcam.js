// Kill cam: when our tank is knocked out, the last five seconds are played back from whoever did
// it (through their sight, the shot coming in, the last moment slowed), then the camera makes a
// low pass round the burning wreck before the platoon's next tank takes over or the debrief comes up.
//
// While the tank lives, every vehicle's pose (its model's position and rotation, turret and gun)
// and the rounds in flight are written down twenty times a second, six seconds kept. The battle
// goes on during the replay: the models are only set back in time for the frame being drawn
// and put back straight after, and the smoke and fire of the present are hidden.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { liftClear } from './world.js';

const STEP = 1 / 20, KEEP = 6;
export const REPLAY = 5, SLOW_FROM = 0.8, SLOW = 0.3, FLYBY = 5;
const NEAR_TRACK = 1700; // vehicles further than this from our tank aren't written down

/** How long the replay of `span` seconds takes to watch: real time until the last SLOW_FROM
 *  seconds, which play at SLOW. */
export function replayLength(span) {
  const fast = Math.max(0, span - SLOW_FROM);
  return fast + (span - fast) / SLOW;
}

/** Where in the recording (seconds from its start) we are `w` seconds into watching it. */
export function replayAt(w, span) {
  const fast = Math.max(0, span - SLOW_FROM);
  return w <= fast ? w : Math.min(span, fast + (w - fast) * SLOW);
}

/** The field of view (degrees) a sight would zoom to for a tank `d` metres away: wide close in,
 *  narrow at range, so the target fills about the same part of the picture. */
export function sightFov(d) {
  return Math.max(2.5, Math.min(50, (2 * Math.atan(8 / Math.max(1, d)) * 180) / Math.PI));
}

/** The low pass round the wreck, s from 0 to 1: a point on a line that passes `R` metres to the
 *  side of it, running along bearing a. */
export function flybyPoint(cx, cz, a, s, R = 16, L = 45) {
  const e = s * s * (3 - 2 * s);
  const along = -L + e * L * 1.6;
  return { x: cx + Math.sin(a) * along + Math.cos(a) * R, z: cz + Math.cos(a) * along - Math.sin(a) * R };
}

const lerpAngle = (a, b, k) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};

export class KillCam {
  constructor(g) {
    this.g = g;
    this.frames = [];
    this.acc = 0;
    this.on = null;
    this.saved = [];
    this.hidden = [];
    this.v = new THREE.Vector3(); this.v2 = new THREE.Vector3();
  }

  clear() { this.frames.length = 0; this.acc = 0; this.on = null; this.saved.length = 0; this.hidden.length = 0; }

  /** Everything that moves on the models we'd want to put back: [model, ...]. */
  models() {
    const g = this.g, out = [];
    for (const u of g.units) if (u.model && u.model.root) out.push(u);
    for (const h of g.hinds || []) if (h.model && h.model.root) out.push(h);
    return out;
  }

  /** Each step while our tank lives: write down where everything was. */
  record(dt) {
    const g = this.g, P = g.player;
    if (this.on || !P || !P.alive || g.ended) return;
    this.acc += dt;
    if (this.acc < STEP) return;
    this.acc = 0;
    const px = P.st.x, pz = P.st.z;
    const us = [], poses = [];
    for (const u of this.models()) {
      const r = u.model.root;
      if (Math.abs(r.position.x - px) > NEAR_TRACK || Math.abs(r.position.z - pz) > NEAR_TRACK) continue;
      const m = u.model;
      us.push(u);
      poses.push(r.position.x, r.position.y, r.position.z, r.rotation.x, r.rotation.y, r.rotation.z,
        m.turret ? m.turret.rotation.y : 0, m.gun ? m.gun.rotation.x : 0);
    }
    const rounds = [];
    for (const r of g.combat.rounds) {
      if (rounds.length >= 80) break;
      if (!r.tracer && r.ammo.size < 20) continue;
      rounds.push({ p: { x: r.p.x, y: r.p.y, z: r.p.z }, v: { x: r.v.x, y: r.v.y, z: r.v.z }, age: r.age, big: r.big, tracer: true, tracerCol: r.tracerCol || ROCKET });
    }
    this.frames.push({ t: g.time, us, poses: Float32Array.from(poses), rounds });
    while (this.frames.length && g.time - this.frames[0].t > KEEP) this.frames.shift();
  }

  /** Our tank has just been knocked out by `by` (a unit, or a soldier's {side}), the killing
   *  round from `from` ({x, z}, if known). */
  start(by, from) {
    const g = this.g, P = g.player;
    if (this.on || this.frames.length < 12) return false;
    const end = g.time;
    const killer = by && by.model && by.model.root && this.frames.some((f) => f.us.includes(by)) ? by : null;
    // from the first moment the killer is on the record, at most REPLAY seconds back
    const first = killer ? this.frames.find((f) => f.us.includes(killer)) : this.frames[0];
    const t0 = Math.max(first.t, end - REPLAY);
    if (end - t0 < 1) return false;
    let src = null;
    if (!killer && from) src = { x: from.x, y: groundHeight(from.x, from.z) + 1.7, z: from.z };
    const wx = P.st.x, wz = P.st.z;
    // the pass starts on the killer's side and runs across in front of it
    const ox = killer ? killer.model.root.position.x : src ? src.x : wx + 50, oz = killer ? killer.model.root.position.z : src ? src.z : wz;
    const a = Math.atan2(wx - ox, wz - oz) + Math.PI / 2;
    this.on = { phase: 'replay', w: 0, t0, end, span: end - t0, killer, src, victim: P, wx, wz, a, look: null, then: null,
      label: killerLabel(by, killer, src, Math.hypot(wx - ox, wz - oz)) };
    return true;
  }

  /** Tapped: on to the pass, or done with it. */
  skip() {
    const k = this.on;
    if (!k) return;
    if (k.phase === 'replay') { k.phase = 'flyby'; k.w = 0; k.hit = true; } else this.stop();
  }

  stop() {
    const k = this.on;
    if (!k) return;
    this.on = null;
    this.frames.length = 0;
    if (k.then) k.then();
  }

  /** The clock: called every frame with the real frame time. */
  tick(dt) {
    const k = this.on;
    if (!k) return;
    k.w += dt;
    // the moment of the hit, slowed: its sound (game.js)
    if (k.phase === 'replay' && !k.hit && k.w >= replayLength(k.span) - 0.05) { k.hit = true; if (this.onHit) this.onHit(); }
    if (k.phase === 'replay' && k.w >= replayLength(k.span) + 0.5) { k.phase = 'flyby'; k.w = 0; }
    else if (k.phase === 'flyby' && k.w >= FLYBY) this.stop();
  }

  /** The two recorded frames round time t and how far between them. */
  at(t) {
    const F = this.frames;
    let i = 0;
    while (i < F.length - 2 && F[i + 1].t <= t) i++;
    const a = F[i], b = F[Math.min(F.length - 1, i + 1)];
    const k = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
    return { a, b, k };
  }

  /** A unit's recorded pose at time t: [x, y, z, rx, ry, rz, turret, gun], or null. */
  poseOf(u, t) {
    const { a, b, k } = this.at(t);
    const ia = a.us.indexOf(u);
    if (ia < 0) return null;
    const ib = b.us.indexOf(u);
    const A = a.poses, B = ib < 0 ? a.poses : b.poses, oa = ia * 8, ob = (ib < 0 ? ia : ib) * 8;
    const out = [];
    for (let j = 0; j < 8; j++) out.push(j >= 3 ? lerpAngle(A[oa + j], B[ob + j], k) : A[oa + j] + (B[ob + j] - A[oa + j]) * k);
    return out;
  }

  /** The replay's time now. */
  now() { const k = this.on; return k.t0 + replayAt(k.w, k.span); }

  /** Before drawing a replay frame: everything back where it was then; the present's smoke,
   *  fire and flying pieces hidden; the rounds of then drawn. */
  pose() {
    const k = this.on, g = this.g;
    if (!k || k.phase !== 'replay') return false;
    const t = this.now();
    const { a } = this.at(t);
    for (const u of a.us) {
      const p = this.poseOf(u, t), m = u.model, r = m.root;
      if (!p) continue;
      const own = m.turret && m.turret.parent === m.hull;
      this.saved.push([u, r.position.x, r.position.y, r.position.z, r.rotation.x, r.rotation.y, r.rotation.z, own ? m.turret.rotation.y : 0, own && m.gun ? m.gun.rotation.x : 0, own, r.visible]);
      r.position.set(p[0], p[1], p[2]); r.rotation.set(p[3], p[4], p[5]);
      if (own) { m.turret.rotation.y = p[6]; if (m.gun) m.gun.rotation.x = p[7]; }
      r.visible = true;
      // a vehicle not yet knocked out then wears its paint again
      if (m.wrecked && u.deadAt !== undefined && t < u.deadAt) for (const mesh of m.meshes) if (mesh.userData.live) { mesh.userData.burnt = mesh.material; mesh.material = mesh.userData.live; }
    }
    const fx = g.effects;
    for (const o of [fx.smoke, fx.fire, fx.debris, fx.bricks, fx.embers].map((p) => p && p.mesh).concat((fx.flashes || []).map((f) => f.g), (g.tossed || []).map((s) => s.obj))) {
      if (o && o.visible) { o.visible = false; this.hidden.push(o); }
    }
    const rounds = [];
    for (const r of a.rounds) {
      const dt = t - a.t;
      rounds.push({ ...r, p: { x: r.p.x + r.v.x * dt, y: r.p.y + r.v.y * dt, z: r.p.z + r.v.z * dt }, age: r.age + dt });
    }
    fx.drawTracers(rounds, g.camera.position);
    return true;
  }

  /** After drawing it: everything back to now. */
  unpose() {
    for (const [u, x, y, z, rx, ry, rz, ty, gx, own, vis] of this.saved) {
      const m = u.model;
      m.root.position.set(x, y, z); m.root.rotation.set(rx, ry, rz); m.root.visible = vis;
      if (own) { m.turret.rotation.y = ty; if (m.gun) m.gun.rotation.x = gx; }
      for (const mesh of m.meshes || []) if (mesh.userData.burnt) { mesh.material = mesh.userData.burnt; mesh.userData.burnt = null; }
    }
    this.saved.length = 0;
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
  }

  /** Place the camera: returns { fov, near }. */
  camera(dt) {
    const k = this.on, g = this.g, cam = g.camera;
    if (k.phase === 'replay') {
      const t = this.now();
      const vp = this.poseOf(k.victim, t);
      const tx = vp ? vp[0] : k.wx, tz = vp ? vp[2] : k.wz, ty = (vp ? vp[1] : groundHeight(tx, tz)) + 1.6;
      let eye, near = 0.3;
      if (k.killer) {
        const p = this.poseOf(k.killer, t);
        if (p) {
          // through the killer's sight: high on the turret, looking at us
          eye = this.v.set(p[0], p[1] + (k.killer.air ? -0.5 : 2.6), p[2]);
          near = k.killer.air ? 6 : Math.min(6, Math.hypot(tx - p[0], tz - p[2]) * 0.3);
        }
      }
      if (!eye && k.src) eye = this.v.set(k.src.x, k.src.y, k.src.z);
      if (!eye) {
        // nobody to see it from (a mine, a shell): a witness off to the side
        eye = this.v.set(k.wx + Math.cos(k.a) * 35, 0, k.wz - Math.sin(k.a) * 35);
        eye.y = groundHeight(eye.x, eye.z) + 5;
      }
      cam.position.copy(eye);
      // the aim follows the target a little behind, as a gunner's hands would
      const want = this.v2.set(tx, ty, tz);
      if (!k.look) k.look = want.clone(); else k.look.lerp(want, Math.min(1, dt * 6));
      cam.lookAt(k.look);
      const d = cam.position.distanceTo(k.look);
      const slow = k.w > replayLength(k.span) - SLOW_FROM / SLOW ? 0.8 : 1;
      return { fov: (eye === this.v && (k.killer || k.src) ? sightFov(d) : 45) * slow, near };
    }
    // the pass: low over the ground, past the wreck and away
    const s = Math.min(1, k.w / FLYBY);
    const q = flybyPoint(k.wx, k.wz, k.a, s);
    const gy = groundHeight(q.x, q.z);
    const pos = this.v.set(q.x, Math.max(gy + 2.5, groundHeight(k.wx, k.wz) + 3 + s * 9), q.z);
    liftClear(g.world, pos);
    if (k.w < 0.05) cam.position.copy(pos); else cam.position.lerp(pos, Math.min(1, dt * 5));
    cam.lookAt(k.wx, groundHeight(k.wx, k.wz) + 1.5, k.wz);
    return { fov: 50, near: 0.25 };
  }
}

const ROCKET = new THREE.Color('#ffb060');

/** The words under the replay: who did it and from how far. */
export function killerLabel(by, killer, src, d) {
  const who = killer ? (killer.spec && killer.spec.name) || killer.name || 'ENEMY' : src ? 'ANTI-TANK TEAM' : by ? 'ENEMY FIRE' : 'UNKNOWN';
  return `KILLED BY ${String(who).toUpperCase()}${killer || src ? ` · ${Math.round(d)} M` : ''}`;
}
