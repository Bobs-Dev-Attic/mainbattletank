// The Mi-24 Hind: the Soviets' flying tank. It comes in low, stands off a few hundred metres and
// works over our tanks with a salvo of S-8 rockets, an AT-6 guided missile and its heavy machine
// gun, then breaks away and comes round again. It's a target like any vehicle (combat.js treats it
// as one: the same box, the same damage), thinly armoured, and a hit from the main gun brings it
// down; it falls burning and lands in a fireball. Missions place them with game.addHind().
import * as THREE from 'three';
import { groundHeight, lineOfSight } from './terrain.js';
import { AMMO } from './ballistics.js';
import { play } from './audio.js';

const SPEC = { name: 'Mi-24 Hind', width: 3.6, length: 17, height: 4.4, armor: { front: 0.03, side: 0.03, rear: 0.03, top: 0.03 }, hp: 260 };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rnd = Math.random;
const GRAV = 9.81;

export class Hind {
  /** o: { heading, alt (m above the ground it flies at), name }. */
  constructor(game, x, z, o = {}) {
    this.game = game;
    this.kind = 'hind'; this.air = true; this.side = 'red';
    this.spec = SPEC; this.name = o.name || SPEC.name;
    this.hp = this.maxHp = SPEC.hp;
    this.alive = true; this.wreckHittable = false;
    this.alt = o.alt || 35 + rnd() * 25;
    const h = o.heading ?? Math.PI;
    this.st = { x, z, y: groundHeight(x, z) + this.alt, heading: h, speed: 0, pitch: 0, roll: 0, yawRate: 0, mobility: 1, shake: 0 };
    this.v = { x: 0, z: 0 };
    this.state = 'approach'; this.stateT = 0;
    this.target = null; this.scanT = rnd();
    this.salvo = 0; this.salvoT = 2 + rnd() * 3; this.msT = 6 + rnd() * 5; this.gunT = 1 + rnd() * 2; this.burst = 0; this.burstT = 0;
    this.standoff = 520 + rnd() * 200;
    this.dest = null; this.side_ = rnd() < 0.5 ? -1 : 1;
    this.soundT = rnd() * 2; this.phase = rnd() * 6.28;
    this.kills = 0; this.inert = false; this.holdFire = false; this.firedAt = -99;
    this.model = heliModel(this);
    game.world.scene.add(this.model.root);
    this.place();
  }

  place() {
    const m = this.model.root, st = this.st;
    m.position.set(st.x, st.y, st.z);
    m.rotation.set(st.pitch, st.heading, st.roll, 'YXZ');
  }

  /** Who it hunts: our tank (a little the more), then the others, whoever it can see. */
  pickTarget() {
    const g = this.game, st = this.st;
    let best = null, bs = 2300;
    for (const u of g.units) {
      if (!u.alive || u.side !== 'blue' || u.convoy) continue;
      const d = Math.hypot(u.st.x - st.x, u.st.z - st.z);
      const score = d * (u === g.player ? 0.7 : 1);
      if (score < bs && lineOfSight(st.x, st.y - 1, st.z, u.st.x, u.st.y + 1.8, u.st.z)) { best = u; bs = score; }
    }
    this.target = best;
  }

  update(dt) {
    const g = this.game, st = this.st;
    this.model.rotor.rotation.y += dt * (this.alive ? 26 : 7 * Math.max(0, 1 - this.fallT / 3));
    this.model.tail.rotation.x += dt * 50;
    if (!this.alive) { this.fall(dt); this.place(); return; }
    this.soundT -= dt;
    if (this.soundT <= 0) { this.soundT = 3.6; play('hind_rotor', { at: st, ref: 150 }); }
    this.scanT -= dt;
    if (this.scanT <= 0) { this.scanT = 0.8 + rnd() * 0.5; this.pickTarget(); }
    this.stateT += dt;
    const T = this.target, P = g.player.alive ? g.player.st : null;
    const goal = T ? T.st : P; // with nothing in sight, make for our tank
    let want, speed, face;
    if (!goal || this.holdFire) { this.hover(dt); return; }
    const dx = goal.x - st.x, dz = goal.z - st.z, d = Math.hypot(dx, dz) || 1, toward = Math.atan2(dx, dz);
    if (this.state === 'approach') {
      speed = d > this.standoff + 150 ? 62 : Math.max(12, (d - this.standoff) * 0.4);
      want = { x: Math.sin(toward) * speed, z: Math.cos(toward) * speed };
      face = toward;
      if (T && d < this.standoff + 60) { this.state = 'attack'; this.stateT = 0; this.attackFor = 8 + rnd() * 4; }
    } else if (this.state === 'attack') {
      // a slow sidestep as it fires, nose on the target
      speed = 6;
      want = { x: Math.cos(toward) * speed * this.side_, z: -Math.sin(toward) * speed * this.side_ };
      face = toward;
      if (!T || d > this.standoff + 400) { this.state = 'approach'; this.stateT = 0; }
      else this.fire(dt, T, d);
      if (this.stateT > this.attackFor && this.salvo === 0 && this.burst === 0) { this.state = 'break'; this.stateT = 0; this.side_ = -this.side_; this.standoff = 480 + rnd() * 260; }
    } else { // break away, across and back, then round again
      speed = 48;
      const a = toward + this.side_ * 1.9;
      want = { x: Math.sin(a) * speed, z: Math.cos(a) * speed };
      face = Math.atan2(want.x, want.z);
      if (this.stateT > 9) { this.state = 'approach'; this.stateT = 0; }
    }
    // never flying straight: a weave across its line (it's hard to hit)
    const jink = Math.sin(g.time * 1.6 + this.phase) * (this.state === 'attack' ? 9 : 14), pa = Math.atan2(want.x, want.z) + Math.PI / 2;
    this.fly(dt, { x: want.x + Math.sin(pa) * jink, z: want.z + Math.cos(pa) * jink }, face);
    this.place();
  }

  hover(dt) { this.fly(dt, { x: 0, z: 0 }, this.st.heading); this.place(); }

  /** Fly: the velocity toward what's wanted, the heading round, nose down at speed, banking in
   *  the turn, and the height over the ground ahead. */
  fly(dt, want, face) {
    const st = this.st, v = this.v, a = Math.min(1, dt * 0.9);
    v.x += (want.x - v.x) * a; v.z += (want.z - v.z) * a;
    st.x += v.x * dt; st.z += v.z * dt;
    st.speed = Math.hypot(v.x, v.z);
    const turn = wrap(face - st.heading), rate = Math.max(-1.1, Math.min(1.1, turn * 1.4));
    st.heading += rate * dt; st.yawRate = rate;
    st.pitch += (0.2 * Math.min(1, st.speed / 50) - st.pitch) * Math.min(1, dt * 2);
    st.roll += (-rate * 0.45 - st.roll) * Math.min(1, dt * 2);
    // the highest ground under and ahead of it, plus its height above the ground
    let gh = groundHeight(st.x, st.z);
    const L = Math.min(120, st.speed * 2.2);
    for (const k of [0.4, 0.8, 1]) gh = Math.max(gh, groundHeight(st.x + v.x / (st.speed || 1) * L * k, st.z + v.z / (st.speed || 1) * L * k));
    st.y += (gh + this.alt + Math.sin(this.game.time * 0.9) * 1.5 - st.y) * Math.min(1, dt * 1.2);
  }

  // ---------------------------------------------------------------------------------------------
  // Shooting

  muzzle() { const st = this.st; return { x: st.x + Math.sin(st.heading) * 6, y: st.y - 1.2, z: st.z + Math.cos(st.heading) * 6 }; }

  /** The direction to put a round of this kind on t, leading it and allowing for its drop. */
  aim(t, key) {
    const a = AMMO[key], p = this.muzzle(), s = t.st;
    let tx = s.x, ty = s.y + (t.spec ? t.spec.height * 0.5 : 1), tz = s.z;
    const tof = Math.hypot(tx - p.x, tz - p.z) / a.v0;
    tx += Math.sin(s.heading) * s.speed * tof; tz += Math.cos(s.heading) * s.speed * tof;
    ty += 0.5 * GRAV * (a.grav ?? 1) * (Math.hypot(tx - p.x, tz - p.z) / a.v0) ** 2;
    const dir = new THREE.Vector3(tx - p.x, ty - p.y, tz - p.z).normalize();
    return { p, dir };
  }

  shoot(t, key, spread) {
    const g = this.game, { p, dir } = this.aim(t, key);
    g.combat.fire(this, key, p, dir, spread);
    g.effects.smallFlash(p, dir);
  }

  /** The weapons: a salvo of rockets every few seconds, a guided missile now and then at a
   *  vehicle that's a way off, bursts from the machine gun. Only when it's pointing at the target. */
  fire(dt, t, d) {
    const g = this.game, st = this.st;
    const on = Math.abs(wrap(Math.atan2(t.st.x - st.x, t.st.z - st.z) - st.heading)) < 0.25;
    if (!on) return;
    if (!lineOfSight(st.x, st.y - 1, st.z, t.st.x, t.st.y + 1.8, t.st.z)) return;
    if (t.side === 'blue') g.callContact?.('hind', st.x, st.z);
    this.salvoT -= dt; this.msT -= dt; this.gunT -= dt;
    if (this.salvo > 0) {
      this.salvoN = (this.salvoN || 0) - dt;
      if (this.salvoN <= 0) { this.salvoN = 0.07; this.salvo--; this.shoot(t, 's8', 0.022); }
    } else if (this.salvoT <= 0 && d < 1300) {
      this.salvo = 8 + Math.floor(rnd() * 5); this.salvoT = 5 + rnd() * 3;
      play('hind_rockets', { at: this.muzzle(), ref: 120 });
    }
    if (this.msT <= 0 && d > 350 && d < 1900) {
      this.msT = 10 + rnd() * 5;
      this.shoot(t, 'at6', 0.002);
      play('atgm_launch', { at: this.muzzle(), ref: 100 });
      if (t === g.player) { g.report('MISSILE LAUNCH! MISSILE LAUNCH! BREAK!', 'vo_hind_missile'); play('missile_warning', { vol: 0.8 }); }
    }
    if (this.burst > 0) {
      this.burstT -= dt;
      if (this.burstT <= 0) {
        this.burstT = 1 / AMMO.e127.rof; this.burst--;
        this.shoot(t, 'e127', 0.014);
        if (this.burst % 3 === 0) play('enemy_mg', { at: this.muzzle(), ref: 80, vol: 0.8 });
      }
    } else if (this.gunT <= 0 && d < 1100) { this.burst = 10 + Math.floor(rnd() * 8); this.gunT = 3 + rnd() * 2; }
  }

  // ---------------------------------------------------------------------------------------------
  // Falling

  /** Called when it's destroyed (game.destroy → model.wreck): it begins to fall. */
  crash() { this.fallT = 0; this.vy = 0; this.spin = (rnd() < 0.5 ? -1 : 1) * (2 + rnd() * 2); this.landed = false; }

  fall(dt) {
    const g = this.game, st = this.st;
    if (this.fallT === undefined || this.landed) return;
    this.fallT += dt;
    this.vy -= GRAV * 0.8 * dt;
    st.y += this.vy * dt;
    this.v.x *= 1 - dt * 0.3; this.v.z *= 1 - dt * 0.3;
    st.x += this.v.x * dt; st.z += this.v.z * dt;
    st.heading += this.spin * dt; st.roll += dt * 0.7; st.pitch += dt * 0.25;
    const gy = groundHeight(st.x, st.z);
    if (st.y <= gy + 1.4) {
      st.y = gy + 1.4; this.landed = true;
      const P = new THREE.Vector3(st.x, gy + 1, st.z);
      g.effects.explosion(P, 2.4, { color: new THREE.Color('#5a5440'), smoulder: 90 });
      g.effects.scar(st.x, st.z, 9, 1);
      const f = g.effects.fireSource(st.x, gy + 1.5, st.z, 1.6, 'black'); f.far = true;
      play('hind_crash', { at: P, ref: 140 });
      g.nearby(P, 200, 100);
      g.blast(P, 14, 400, this);
      st.pitch = 0.3; st.roll = 0.9;
    }
  }
}

/** The Hind's body: the long fuselage, the two-seat tandem canopy in the nose, the big engine
 *  nacelles over the cabin, stub wings with rocket pods and missile rails, a tail boom with its
 *  rotor, wheels, and the five-bladed main rotor. Olive green. */
function heliModel(h) {
  const mat = new THREE.MeshLambertMaterial({ color: '#4d5538' }), dark = new THREE.MeshLambertMaterial({ color: '#23261c' });
  const glass = new THREE.MeshLambertMaterial({ color: '#52666c' }), pale = new THREE.MeshLambertMaterial({ color: '#6a7253' });
  const root = new THREE.Group();
  const box = (w, hh, d, x, y, z, m = mat, p = root, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.set(x, y, z); b.rotation.x = rx; p.add(b); return b; };
  box(1.9, 2.1, 6.2, 0, 0, -0.5); // the cabin
  box(1.5, 1.5, 3.4, 0, -0.1, 3.7); // the forward fuselage
  box(0.9, 0.9, 1.6, 0, -0.45, 5.9, pale); // the nose with its sensor
  box(1.1, 0.8, 1.5, 0, 0.7, 5.0, glass); // the gunner's canopy
  box(1.1, 0.8, 1.3, 0, 1.05, 3.5, glass); // the pilot's, raised behind
  box(0.4, 0.4, 1.6, 0, -1.1, 5.2, dark); // the chin turret and its gun
  box(0.15, 0.15, 1.8, 0, -1.1, 6.8, dark);
  for (const s of [1, -1]) {
    box(0.9, 0.9, 2.6, s * 0.95, 1.4, -1.0, mat); // the engine nacelles
    box(0.5, 0.5, 0.7, s * 0.95, 1.4, 0.7, dark); // the intakes
    box(2.2, 0.15, 1.4, s * 2.4, 0.2, -0.3, pale); // the stub wings
    box(0.5, 0.5, 1.5, s * 2.9, -0.15, -0.2, dark); // a rocket pod each…
    box(0.25, 0.25, 1.4, s * 3.5, -0.1, 0.3, dark); // …and a missile on the tip rail
    box(0.2, 0.9, 0.2, s * 1.1, -1.1, 3.0, dark); box(0.3, 0.3, 0.5, s * 1.1, -1.6, 3.0, dark); // the nose gear
    box(0.2, 0.9, 0.2, s * 1.5, -1.1, -1.5, dark); box(0.3, 0.3, 0.6, s * 1.5, -1.6, -1.5, dark); // the main gear
  }
  box(0.7, 0.7, 7.8, 0, 0.5, -7.0); // the tail boom
  box(0.2, 1.8, 1.2, 0, 1.4, -10.8, mat, root, -0.2); // the fin
  box(2.4, 0.12, 0.7, 0, 0.5, -10.0, pale); // the tailplane
  const rotor = new THREE.Group(); rotor.position.set(0, 2.2, -0.5); root.add(rotor);
  box(0.5, 0.4, 0.5, 0, 0, 0, dark, rotor);
  for (let k = 0; k < 5; k++) { const b = box(8.6, 0.06, 0.4, 0, 0, 0, dark, rotor); b.position.set(Math.sin(k * 1.2566) * 4.3, 0, Math.cos(k * 1.2566) * 4.3); b.rotation.y = k * 1.2566 + Math.PI / 2; }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(8.6, 24), new THREE.MeshBasicMaterial({ color: '#222', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; rotor.add(disc);
  const tail = new THREE.Group(); tail.position.set(0.35, 1.6, -10.8); root.add(tail);
  box(0.05, 2.2, 0.25, 0, 0, 0, dark, tail); box(0.05, 0.25, 2.2, 0, 0, 0, dark, tail);
  const turret = new THREE.Group(); turret.position.set(0, 0.5, 0); root.add(turret);
  return { root, rotor, tail, turret, meshes: [], wreck: () => h.crash(), pose() {}, animate() {} };
}
