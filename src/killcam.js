// Kill cam: when our tank is knocked out, the last five seconds are played back from whoever did
// it (through their sight, the shot coming in, the last moment slowed), then the camera makes a
// low pass round the burning wreck before the platoon's next tank takes over or the debrief comes up.
//
// The replay has controls (hud.js draws them): play and pause, rewind, back to the start, slow
// motion, and the camera. The cameras are the killer's sight, the other enemy vehicles', our
// platoon's other tanks', the drone (or the helicopter or the spotter plane, whatever the mission
// has overhead; a view from high above if nothing), a chase camera on our tank, and a slow orbit.
// Touching any of them takes the replay over: the last twenty seconds can be watched over and
// over, and the battle waits until DONE.
//
// While the tank lives, every vehicle's pose (its model's position and rotation, turret and gun),
// the rounds in flight and where the eye overhead is are written down twenty times a second,
// twenty seconds kept. The battle goes on during the automatic replay: the models are only set
// back in time for the frame being drawn and put back straight after, and the smoke and fire of
// the present are hidden.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { liftClear } from './world.js';
import { setBones, NPOSE } from './infantry.js';

const STEP = 1 / 20, KEEP = 20;
export const REPLAY = 5, SLOW_FROM = 0.8, SLOW = 0.3, FLYBY = 5;
export const REWIND = 3; // how fast the rewind runs back (times real time)
const MAX_ENEMY_CAMS = 5, MAX_FRIEND_CAMS = 4, MAX_FOOT_CAMS = 3;
const NEAR_TRACK = 3000; // vehicles further than this from our tank aren't written down (m)
// people on foot: those within this of our tank, the armed ones first, then the nearest
const SOLDIER_RANGE = 1500, MAX_SOLDIERS = 120;
const SS = 8 + NPOSE; // a soldier's record: position, rotation, shown, eye height, then the pose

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
    this.saved = []; this.savedS = [];
    this.hidden = [];
    this.v = new THREE.Vector3(); this.v2 = new THREE.Vector3();
  }

  clear() { this.frames.length = 0; this.acc = 0; this.on = null; this.saved.length = 0; this.savedS.length = 0; this.hidden.length = 0; }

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
      const dx = r.position.x - px, dz = r.position.z - pz;
      if (dx * dx + dz * dz > NEAR_TRACK * NEAR_TRACK) continue;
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
    const eye = g.recon && g.recon.obj ? g.recon.obj.position : null;
    const { ss, sp } = this.recordSoldiers(px, pz);
    this.frames.push({ t: g.time, us, poses: Float32Array.from(poses), rounds, eye: eye ? [eye.x, eye.y, eye.z] : null, ss, sp });
    while (this.frames.length && g.time - this.frames[0].t > KEEP) this.frames.shift();
  }

  /** The people on foot near our tank, and where each was and how they stood: { ss, sp }. */
  recordSoldiers(px, pz) {
    const near = [];
    for (const s of this.g.soldiers || []) {
      const m = s.model;
      if (!m || !m.parent || !s.bones || !s.pose) continue;
      const d = Math.hypot(m.position.x - px, m.position.z - pz);
      if (d <= SOLDIER_RANGE) near.push([s, d + (s.civ ? SOLDIER_RANGE : 0)]);
    }
    near.sort((a, b) => a[1] - b[1]);
    const ss = near.slice(0, MAX_SOLDIERS).map((n) => n[0]);
    const sp = new Float32Array(ss.length * SS);
    ss.forEach((s, i) => {
      const m = s.model, o = i * SS;
      sp[o] = m.position.x; sp[o + 1] = m.position.y; sp[o + 2] = m.position.z;
      sp[o + 3] = m.rotation.x; sp[o + 4] = m.rotation.y; sp[o + 5] = m.rotation.z;
      sp[o + 6] = m.visible ? 1 : 0; sp[o + 7] = (s.ey ?? m.position.y + 1.55) - m.position.y;
      sp.set(s.pose, o + 8);
    });
    return { ss, sp };
  }

  /** A soldier's recorded state at time t: [x, y, z, rx, ry, rz, shown, eye height, ...pose], or null. */
  soldierAt(s, t) {
    const { a, b, k } = this.at(t);
    const ia = a.ss ? a.ss.indexOf(s) : -1;
    if (ia < 0) return null;
    const ib = b.ss ? b.ss.indexOf(s) : -1;
    const A = a.sp, B = ib < 0 ? a.sp : b.sp, oa = ia * SS, ob = (ib < 0 ? ia : ib) * SS;
    const out = new Array(SS);
    for (let j = 0; j < SS; j++) out[j] = j >= 3 && j < 6 ? lerpAngle(A[oa + j], B[ob + j], k) : j === 6 ? A[oa + j] : A[oa + j] + (B[ob + j] - A[oa + j]) * k;
    return out;
  }

  /** Our tank has just been knocked out by `by` (a unit, or a soldier's {side}), the killing
   *  round from `from` ({x, z}, if known). */
  start(by, from) {
    const g = this.g, P = g.player;
    if (this.on || this.frames.length < 12) return false;
    const end = g.time;
    const onRecord = (u) => (f) => f.us.includes(u) || (f.ss && f.ss.includes(u));
    const killer = by && ((by.model && by.model.root) || by.bones) && this.frames.some(onRecord(by)) ? by : null;
    // from the first moment the killer is on the record, at most REPLAY seconds back
    const first = killer ? this.frames.find(onRecord(killer)) : this.frames[0];
    const t0 = Math.max(first.t, end - REPLAY);
    if (end - t0 < 1) return false;
    let src = null;
    if (!killer && from) src = { x: from.x, y: groundHeight(from.x, from.z) + 1.7, z: from.z };
    const wx = P.st.x, wz = P.st.z;
    // the pass starts on the killer's side and runs across in front of it
    const kp = killer ? killer.model.root ? killer.model.root.position : killer.model.position : null;
    const ox = kp ? kp.x : src ? src.x : wx + 50, oz = kp ? kp.z : src ? src.z : wz;
    const a = Math.atan2(wx - ox, wz - oz) + Math.PI / 2;
    this.on = { phase: 'replay', w: 0, t0, end, span: end - t0, killer, src, victim: P, wx, wz, a, look: null, then: null,
      label: killerLabel(by, killer, src, Math.hypot(wx - ox, wz - oz)),
      first: this.frames[0].t, cams: this.cameras(killer, src, P), cam: 0, manual: false, playing: true, rate: 1, orbit: a };
    return true;
  }

  /** The cameras the replay can be watched from: [{ kind, unit?, label }], the killer's first. */
  cameras(killer, src, P) {
    const g = this.g, seen = new Set();
    for (const f of this.frames) for (const u of f.us) seen.add(u);
    const near = (u) => Math.hypot(u.model.root.position.x - P.st.x, u.model.root.position.z - P.st.z);
    const cams = [];
    if (killer) cams.push({ kind: killer.bones ? 'soldier' : 'unit', unit: killer, label: `${killer.side === 'red' ? 'ENEMY' : 'FRIENDLY'}: ${nameOf(killer)}` });
    else if (src) cams.push({ kind: 'src', label: 'ANTI-TANK TEAM' });
    else cams.push({ kind: 'witness', label: 'WITNESS' });
    // the enemy's men on foot with a weapon that can hurt a tank first, then the nearest
    const foot = new Set();
    for (const f of this.frames) for (const x of f.ss || []) if (x !== killer && x.side === 'red' && !x.civ) foot.add(x);
    const at = (x) => Math.hypot(x.model.position.x - P.st.x, x.model.position.z - P.st.z);
    const men = [...foot].sort((a, b) => (b.rpg ? 1 : 0) - (a.rpg ? 1 : 0) || at(a) - at(b)).slice(0, MAX_FOOT_CAMS);
    const red = [...seen].filter((u) => u !== killer && u.side === 'red' && near(u) <= NEAR_TRACK).sort((a, b) => near(a) - near(b)).slice(0, MAX_ENEMY_CAMS);
    for (const u of red) cams.push({ kind: 'unit', unit: u, label: `ENEMY: ${nameOf(u)}` });
    for (const x of men) cams.push({ kind: 'soldier', unit: x, label: `ENEMY: ${nameOf(x)}` });
    const blue = [...seen].filter((u) => u !== P && u !== killer && u.side === 'blue' && (u.kind === 'abrams' || u.kind === 'ifv' || u.kind === 'humvee'))
      .sort((a, b) => (b.kind === 'abrams') - (a.kind === 'abrams') || near(a) - near(b)).slice(0, MAX_FRIEND_CAMS);
    for (const u of blue) cams.push({ kind: 'unit', unit: u, label: `PLATOON: ${nameOf(u)}` });
    const over = this.frames.some((f) => f.eye);
    const RK = { drone: 'DRONE', helo: 'HELICOPTER', plane: 'SPOTTER PLANE' };
    cams.push({ kind: 'eye', label: over ? RK[g.recon && g.recon.kind] || 'DRONE' : 'OVERHEAD' });
    cams.push({ kind: 'chase', label: `OUR TANK: ${nameOf(P)}` });
    cams.push({ kind: 'orbit', label: 'ORBIT' });
    return cams;
  }

  /** The controls (hud.js): the first touch takes the replay over from the automatic one. */
  takeOver() {
    const k = this.on;
    if (!k || k.manual) return;
    const was = k.phase === 'replay';
    k.t = was ? this.now() : k.t0; // (from the pass round the wreck: back to the start of it)
    k.manual = true; k.phase = 'replay'; k.playing = was; k.rate = 1; k.hit = true;
  }

  /** Play, or pause; from the end it plays from the start again. */
  togglePlay() {
    this.takeOver();
    const k = this.on;
    if (!k) return;
    if (k.playing && k.rate > 0) { k.playing = false; return; }
    if (k.t >= k.end - 0.02) k.t = k.first;
    k.playing = true; k.rate = k.slow ? SLOW : 1;
  }

  /** Run it backwards (again to stop it). */
  rewind() {
    this.takeOver();
    const k = this.on;
    if (!k) return;
    if (k.playing && k.rate < 0) { k.playing = false; return; }
    k.playing = true; k.rate = -REWIND;
  }

  /** Back to the first moment on the record, playing. */
  restart() {
    this.takeOver();
    const k = this.on;
    if (!k) return;
    k.t = k.first; k.playing = true; k.rate = k.slow ? SLOW : 1; k.hit = false;
  }

  /** Slow motion on or off. */
  toggleSlow() {
    this.takeOver();
    const k = this.on;
    if (!k) return;
    k.slow = !k.slow;
    if (k.rate > 0) k.rate = k.slow ? SLOW : 1;
  }

  /** The next camera (dir +1) or the one before (-1). */
  nextCam(dir = 1) {
    this.takeOver();
    const k = this.on;
    if (!k) return;
    k.cam = (k.cam + dir + k.cams.length) % k.cams.length;
    k.look = null;
  }

  /** Tapped: on to the pass, or done with it. (Not once the controls have it: DONE ends it.) */
  skip() {
    const k = this.on;
    if (!k || k.manual) return;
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
    if (k.manual) {
      if (!k.playing) return;
      const was = k.t;
      k.t = Math.max(k.first, Math.min(k.end, k.t + dt * k.rate));
      // the hit, heard again each time the replay runs into it
      if (k.rate > 0 && was < k.end - 0.05 && k.t >= k.end - 0.05) { k.hitW = k.w; if (this.onHit) this.onHit(); }
      if (k.t <= k.first || k.t >= k.end) k.playing = false;
      return;
    }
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
  now() { const k = this.on; return k.manual ? k.t : k.t0 + replayAt(k.w, k.span); }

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
    // the people on foot: where they were and how they stood
    if (a.ss) {
      for (const s of a.ss) {
        const p = this.soldierAt(s, t), m = s.model;
        if (!p || !m) continue;
        this.savedS.push([s, m.position.x, m.position.y, m.position.z, m.rotation.x, m.rotation.y, m.rotation.z, m.visible]);
        m.position.set(p[0], p[1], p[2]); m.rotation.set(p[3], p[4], p[5]); m.visible = p[6] > 0.5;
        setBones(p.slice(8), s.bones);
      }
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
    for (const [s, x, y, z, rx, ry, rz, vis] of this.savedS) {
      s.model.position.set(x, y, z); s.model.rotation.set(rx, ry, rz); s.model.visible = vis;
      setBones(s.pose, s.bones);
    }
    this.savedS.length = 0;
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
  }

  /** The camera during the replay, from the one picked: returns { fov, near }. */
  replayCamera(dt) {
    const k = this.on, cam = this.g.camera, t = this.now(), c = k.cams[k.cam];
    const vp = this.poseOf(k.victim, t);
    const tx = vp ? vp[0] : k.wx, tz = vp ? vp[2] : k.wz, ty = (vp ? vp[1] : groundHeight(tx, tz)) + 1.6;
    const want = this.v2.set(tx, ty, tz);
    let eye = null, near = 0.3, fov = 45;
    const sight = (u, p, wide) => {
      // through its sight: high on the turret, looking at our tank (the aim a little behind, as a
      // gunner's hands would be)
      eye = this.v.set(p[0], p[1] + (u.air ? -0.5 : (u.spec && u.spec.height ? u.spec.height + 0.3 : 2.6)), p[2]);
      const d = Math.hypot(tx - p[0], tz - p[2]);
      near = u.air ? 6 : Math.min(6, d * 0.3);
      fov = Math.min(50, sightFov(d) * wide);
    };
    if (c.kind === 'unit') {
      const p = this.poseOf(c.unit, t);
      if (p) sight(c.unit, p, c.unit === k.killer ? 1 : 1.8);
    } else if (c.kind === 'soldier') {
      // through his eyes (an RPG's sight, a rifle's)
      const p = this.soldierAt(c.unit, t);
      if (p) {
        eye = this.v.set(p[0], p[1] + p[7], p[2]);
        const d = Math.hypot(tx - p[0], tz - p[2]);
        near = Math.min(3, d * 0.3);
        fov = Math.min(50, sightFov(d) * (c.unit === k.killer ? 1.4 : 2));
      }
    } else if (c.kind === 'src' && k.src) {
      eye = this.v.set(k.src.x, k.src.y, k.src.z);
      fov = sightFov(Math.hypot(tx - k.src.x, tz - k.src.z));
    } else if (c.kind === 'eye') {
      // the drone's camera, from where it was then; or from high above, off to one side
      const e = this.eyeAt(t);
      eye = e ? this.v.set(e[0], e[1], e[2]) : this.v.set(tx - Math.sin(k.a) * 90, ty + 140, tz - Math.cos(k.a) * 90);
      fov = fitFov(70, eye.distanceTo(want)); near = 2;
    } else if (c.kind === 'chase') {
      // behind our tank and above it, looking past it
      const h = vp ? vp[4] : 0;
      eye = this.v.set(tx - Math.sin(h) * 16, ty + 6, tz - Math.cos(h) * 16);
      want.set(tx + Math.sin(h) * 30, ty, tz + Math.cos(h) * 30);
      fov = 55;
    }
    if (!eye) {
      // the orbit (and a camera with nothing on the record now): round our tank, slowly
      if (c.kind === 'orbit' || c.kind === 'unit' || c.kind === 'soldier') k.orbit += dt * 0.25;
      const R = c.kind === 'witness' ? 35 : 28;
      eye = this.v.set(tx + Math.cos(k.orbit) * R, 0, tz - Math.sin(k.orbit) * R);
      eye.y = Math.max(groundHeight(eye.x, eye.z) + 3, ty + (c.kind === 'witness' ? 3.5 : 8));
      fov = 50;
    }
    liftClear(this.g.world, eye);
    cam.position.copy(eye);
    if (!k.look) k.look = want.clone(); else k.look.lerp(want, Math.min(1, dt * 6));
    cam.lookAt(k.look);
    const slow = !k.manual && k.w > replayLength(k.span) - SLOW_FROM / SLOW ? 0.8 : 1;
    return { fov: fov * slow, near };
  }

  /** Where the eye overhead was at time t, or null. */
  eyeAt(t) {
    const { a, b, k } = this.at(t);
    if (!a.eye) return null;
    const B = b.eye || a.eye;
    return [0, 1, 2].map((i) => a.eye[i] + (B[i] - a.eye[i]) * k);
  }

  /** Place the camera: returns { fov, near }. */
  camera(dt) {
    const k = this.on, g = this.g, cam = g.camera;
    if (k.phase === 'replay') return this.replayCamera(dt);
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

/** A vehicle's name for the camera list: its call sign if it has one, its type if not. */
export function nameOf(u) {
  if (u.bones) return u.rpg ? 'RPG GUNNER' : u.mg ? 'MACHINE GUNNER' : u.civ ? 'CIVILIAN' : 'RIFLEMAN';
  return String(u.name || (u.spec && u.spec.name) || u.kind || 'VEHICLE').toUpperCase();
}

/** The field of view (degrees) that fits `w` metres across at `d` metres. */
export function fitFov(w, d) {
  return Math.max(4, Math.min(60, (2 * Math.atan(w / 2 / Math.max(1, d)) * 180) / Math.PI));
}

/** The words under the replay: who did it and from how far. */
export function killerLabel(by, killer, src, d) {
  const who = killer ? killer.bones ? nameOf(killer) : (killer.spec && killer.spec.name) || killer.name || 'ENEMY' : src ? 'ANTI-TANK TEAM' : by ? 'ENEMY FIRE' : 'UNKNOWN';
  return `KILLED BY ${String(who).toUpperCase()}${killer || src ? ` · ${Math.round(d)} M` : ''}`;
}
