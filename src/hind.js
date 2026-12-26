// The Mi-24 Hind: the Soviets' flying tank, with S-8 rocket pods, AT-6 guided missiles and a heavy
// machine gun in the chin. It fights as gunship crews were taught (helitactics.js): in low and out
// low, a pop-up from a battle position behind cover, diving runs with rockets, the wheel when it
// has company, as a lead and wingman, from the flank, and away when it's hit. It's a target like
// any vehicle (combat.js treats it as one: the same box, the same damage), thinly armoured, and a
// hit from the main gun brings it down; it falls burning and lands in a fireball. Missions place
// them with game.addHind().
import * as THREE from 'three';
import { groundHeight, lineOfSight } from './terrain.js';
import { AMMO, stepRound } from './ballistics.js';
import { play } from './audio.js';
import { aimSlack, correct, salvoAim, rocketWalk, ROCKET_SPREAD, GUN_SPREAD, gunAimSd, walkIn } from './marksman.js';
import { chooseTactic, battlePosition, diveStart, wheelSlot, pairUp } from './helitactics.js';

const SPEC = { name: 'Mi-24 Hind', width: 3.6, length: 17, height: 4.4, armor: { front: 0.03, side: 0.03, rear: 0.03, top: 0.03 }, hp: 260 };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rnd = Math.random;
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); // (standard normal)
const GRAV = 9.81;
const NOE = 10; // nap of the earth: metres off the ground, going in and coming out
const EXPOSURE = 9; // the longest it hangs up in view at a battle position (s)
const WHEEL_R = 1500; // the wheel's radius round the target (m)


/** The sight's solution for an unguided rocket: the elevation (rad) that brings it, fired from p
 *  on bearing yaw with the helicopter's own velocity u added (as combat.fire does), down to
 *  height y at horizontal range D, for its drag and drop (stepRound). el0 a first guess. */
export function solveRocket(p, yaw, u, D, y, el0 = 0) {
  const a = AMMO.s8, sx = Math.sin(yaw), cz = Math.cos(yaw);
  const heightAt = (el) => {
    const q = { x: p.x, y: p.y, z: p.z }, v = { x: sx * Math.cos(el) * a.v0 + u.x, y: Math.sin(el) * a.v0, z: cz * Math.cos(el) * a.v0 + u.z };
    for (let t = 0; t < 12; t += 0.02) {
      stepRound(q, v, a, 0.02);
      const h = (q.x - p.x) * sx + (q.z - p.z) * cz;
      if (h >= D) return q.y;
    }
    return -1e9;
  };
  let el = el0;
  for (let k = 0; k < 4; k++) el += (y - heightAt(el)) / Math.max(50, D);
  return Math.max(-1.2, Math.min(0.6, el));
}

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
    this.state = 'start'; this.stateT = 0; this.tactic = null; this.wantAlt = this.alt;
    this.target = null; this.scanT = rnd();
    this.salvo = 0; this.salvoT = 2 + rnd() * 3; this.msT = 6 + rnd() * 5; this.gunT = 1 + rnd() * 2; this.burst = 0; this.burstT = 0;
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

  /** Who it hunts: our tank (a little the more), then the others, whoever it can see from where it
   *  is or could see by rising to fire. A target once found it remembers for a while when it drops
   *  out of sight (it knows where they are: it is hiding from them). */
  pickTarget() {
    const g = this.game, st = this.st;
    let best = null, bs = 3200;
    const gy = groundHeight(st.x, st.z), up = Math.max(st.y, gy + 50);
    for (const u of g.units) {
      if (!u.alive || u.side !== 'blue' || u.convoy) continue;
      const d = Math.hypot(u.st.x - st.x, u.st.z - st.z);
      const score = d * (u === g.player ? 0.7 : 1);
      if (score < bs && lineOfSight(st.x, up - 1, st.z, u.st.x, u.st.y + 1.8, u.st.z)) { best = u; bs = score; }
    }
    if (best) { this.target = best; this.knownT = g.time; } else if (!this.target || !this.target.alive || g.time - (this.knownT ?? -99) > 40) this.target = null;
    this.sees = !!(this.target && lineOfSight(st.x, st.y - 1, st.z, this.target.st.x, this.target.st.y + 1.8, this.target.st.z));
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
    if ((this.pairT = (this.pairT ?? rnd()) - dt) <= 0) { this.pairT = 2; pairUp(g.hinds); }
    this.stateT += dt;
    // hit: break away hard and low; badly hit, run for cover and lie low a while
    if (this.hp < (this.hpLast ?? this.hp)) {
      if (this.hp < this.maxHp * 0.45 && !this.withdrawn) this.go('withdraw');
      else if (this.state !== 'withdraw' && this.state !== 'lie') this.go('evade');
    }
    this.hpLast = this.hp;
    const T = this.target && this.target.alive ? this.target : null, P = g.player.alive ? g.player.st : null;
    if (this.holdFire || (!T && !P)) { this.hover(dt); return; }
    this.gunWork(dt); // (the gunner works his gun on his own, whatever the pilot's doing)
    const goal = T ? T.st : P; // with nothing found yet, make for where our tank is
    const dx = goal.x - st.x, dz = goal.z - st.z, d = Math.hypot(dx, dz) || 1, toward = Math.atan2(dx, dz);
    if (!this.tactic) { pairUp(g.hinds); this.plan(goal); }
    // a wingman flies its lead's tactic (unless it's busy getting out of trouble)
    const L = this.lead && this.lead.alive ? this.lead : null;
    if (L && L.tactic && L.tactic !== this.tactic && !['evade', 'withdraw', 'lie'].includes(this.state) && !this.withdrawn) this.plan(goal);
    let want = { x: 0, z: 0 }, face = toward, jink = 0;
    const toPoint = (p, speed, slow = 300) => {
      const ex = p.x - st.x, ez = p.z - st.z, e = Math.hypot(ex, ez) || 1, v = Math.min(speed, Math.max(3, e * speed / slow));
      return { want: { x: ex / e * v, z: ez / e * v }, e };
    };
    const S = this.state;
    if (S === 'transit') {
      // nap of the earth to the next point
      this.wantAlt = NOE;
      const m = toPoint(this.to, 62);
      want = m.want; face = m.e > 120 ? Math.atan2(want.x, want.z) : toward; jink = 6;
      if (m.e < 45) this.go(this.next);
    } else if (S === 'mask') {
      // hovering behind cover, waiting to pop up (a wingman, for its lead to finish its run)
      this.wantAlt = NOE - 3;
      want = toPoint(this.to || st, 15, 60).want;
      const L = this.lead && this.lead.alive ? this.lead : null;
      const waitLead = this.tactic === 'dive' && L && L.tactic === 'dive' && L.state !== 'break' && L.state !== 'extend' && this.stateT < 25;
      if (this.stateT > this.maskFor && !waitLead) {
        this.go(this.tactic === 'popup' ? 'unmask' : 'climb');
        this.msT = Math.min(this.msT, 0.8 + rnd()); this.popExtra = 0; // (the missile ready to go the moment it sees)
      }
    } else if (S === 'unmask') {
      // rise only as far as needed to see the target, fire the missile, hold it on till it hits
      if (!this.sees) this.popExtra = Math.min(14, (this.popExtra || 0) + dt * 3); // (a little higher till it sees)
      this.wantAlt = (this.bp ? this.bp.pop : 30) + 3 + (this.popExtra || 0);
      want = toPoint(this.to || st, 10, 40).want;
      if (T) this.fire(dt, T, d, { missile: true, gun: d < 1100 });
      // up till the missile is home (or gone wide), then straight back down
      const M = this.missile, flying = !!(M && !M.guide.lost && g.combat.rounds.includes(M));
      if (!flying) this.missile = null;
      const done = this.firedMissile && !flying;
      if (done || (this.stateT > EXPOSURE && !flying) || this.stateT > EXPOSURE + 8 || !T) this.go('remask');
    } else if (S === 'remask') {
      this.wantAlt = NOE - 3;
      want = toPoint(this.to || st, 10, 40).want;
      if (this.stateT > 1.8) {
        if (++this.pops >= 3 || !T) this.plan(goal);
        else this.toBattlePosition(goal, true);
      }
    } else if (S === 'climb') {
      // up out of the low ground, picking up speed, for the dive
      this.wantAlt = 105;
      want = toPoint(goal, 50, 1).want;
      if (st.y - groundHeight(st.x, st.z) > 85 || d < 1900) { this.go('dive'); this.salvoT = Math.min(this.salvoT, 0.5); }
    } else if (S === 'dive') {
      // nose down at it: rocket salvos and the gun, then pull out and away
      this.wantAlt = Math.max(22, Math.min(105, 25 + (d - 550) * 0.07));
      want = toPoint(goal, 64, 1).want;
      if (T) this.fire(dt, T, d, { rockets: d > 520 && d < 1700, gun: d < 1150, missile: d > 1500 });
      if (d < 560 || this.stateT > 30) { this.go('break'); this.side_ = rnd() < 0.5 ? -1 : 1; this.lastBearing = Math.atan2(st.x - goal.x, st.z - goal.z); }
    } else if (S === 'break') {
      // a hard turn away, down into the low ground, flat out
      this.wantAlt = NOE;
      const a = toward + this.side_ * 2.1;
      want = { x: Math.sin(a) * 70, z: Math.cos(a) * 70 }; face = a;
      if (this.stateT > 6) this.go('extend');
    } else if (S === 'extend') {
      // running out, low, before turning to come again
      this.wantAlt = NOE;
      const a = toward + Math.PI + this.side_ * 0.5;
      want = { x: Math.sin(a) * 62, z: Math.cos(a) * 62 }; face = a; jink = 10;
      if (d > 2300 || this.stateT > 18) {
        if (++this.runs >= 3) this.plan(goal);
        else if (this.tactic === 'wheel') this.go('wheel');
        else this.toDiveStart(goal);
      }
    } else if (S === 'wheel') {
      // circling with the rest of the flight; each rolls in on its turn
      const F = this.flight(), i = F.indexOf(this);
      const slot = wheelSlot(goal.x, goal.z, WHEEL_R, i, F.length, g.time - (F[0].wheelT0 ?? g.time));
      this.wantAlt = 85;
      const m = toPoint(slot, 60, 200);
      want = m.want; face = Math.atan2(want.x, want.z);
      if (this.stateT > this.rollIn && m.e < 300) { this.go('dive'); this.salvoT = Math.min(this.salvoT, 0.5); this.rollIn = 14 + rnd() * 6; }
    } else if (S === 'evade') {
      // shot at: break across the line of fire, drop to the deck
      const by = this.lastHitBy && this.lastHitBy.st ? this.lastHitBy.st : goal;
      const away = Math.atan2(st.x - by.x, st.z - by.z) + this.side_ * 1.3;
      this.wantAlt = NOE - 2;
      want = { x: Math.sin(away) * 68, z: Math.cos(away) * 68 }; face = away; jink = 14;
      if (this.stateT > 5) this.plan(goal);
    } else if (S === 'withdraw') {
      // badly hurt: out of their sight, fast and low
      this.withdrawn = true;
      const a = Math.atan2(st.x - goal.x, st.z - goal.z);
      this.wantAlt = NOE - 3;
      want = { x: Math.sin(a) * 66, z: Math.cos(a) * 66 }; face = a; jink = 10;
      if (d > 2900 || this.stateT > 25) this.go('lie');
    } else if (S === 'lie') {
      // lying low behind cover, then back in, from a battle position (no more dives)
      this.wantAlt = 4;
      if (this.stateT > 30) { this.tactic = 'popup'; this.pops = 0; this.toBattlePosition(goal, false); }
    } else this.plan(goal);
    const pa = Math.atan2(want.x, want.z) + Math.PI / 2, wv = Math.sin(g.time * 1.6 + this.phase) * jink;
    this.fly(dt, { x: want.x + Math.sin(pa) * wv, z: want.z + Math.cos(pa) * wv }, face);
    this.place();
  }

  /** Into a state, its clock started. */
  go(state) { this.state = state; this.stateT = 0; this.firedMissile = false; }

  /** The flight it's in: its lead first, then the wingman. */
  flight() {
    const L = this.lead && this.lead.alive ? this.lead : this;
    return [L, ...(L.wing && L.wing.alive ? [L.wing] : [])];
  }

  /** A sortie's tactic: a wingman flies its lead's; a lead (or a lone one) picks one. */
  plan(goal) {
    const L = this.lead && this.lead.alive ? this.lead : null;
    if (L && !L.tactic) L.plan(goal); // (the lead decides, the wingman follows)
    this.tactic = L && L.tactic ? L.tactic : chooseTactic(rnd(), { pair: !!(this.wing && this.wing.alive) || !!L });
    this.pops = 0; this.runs = 0;
    if (this.tactic === 'popup') this.toBattlePosition(goal, false);
    else if (this.tactic === 'dive') this.toDiveStart(goal);
    else {
      const F = this.flight();
      if (F[0] === this) this.wheelT0 = this.game.time;
      this.rollIn = 6 + F.indexOf(this) * 9 + rnd() * 3;
      this.go('wheel');
    }
  }

  /** To a battle position for a pop-up (near: the next one along, not far from this one). */
  toBattlePosition(goal, near) {
    const st = this.st, g = this.game, T = this.target;
    const avoid = g.hinds.filter((h) => h !== this && h.alive && h.bp).map((h) => h.bp);
    const bp = battlePosition(goal.x, goal.z, {
      from: st, heading: T && T.st ? T.st.heading : 0, avoid, gh: groundHeight, los: lineOfSight,
      min: near ? Math.max(1000, Math.hypot(goal.x - st.x, goal.z - st.z) - 250) : 1250, max: near ? Math.min(2150, Math.hypot(goal.x - st.x, goal.z - st.z) + 250) : 2100,
    });
    if (!bp) { this.tactic = 'dive'; this.toDiveStart(goal); return; }
    this.bp = bp; this.to = bp; this.next = 'mask'; this.maskFor = 2 + rnd() * 4;
    this.go('transit');
  }

  /** To a start point for a diving run (a wingman's off its lead's line, to come in from another side). */
  toDiveStart(goal) {
    const L = this.lead && this.lead.alive ? this.lead : null, T = this.target;
    const last = L && L.ip ? L.ip.bearing + (rnd() < 0.5 ? -0.7 : 0.7) : this.lastBearing;
    this.ip = diveStart(goal.x, goal.z, T && T.st ? T.st.heading : 0, last, rnd());
    this.to = this.ip; this.next = 'mask'; this.maskFor = L ? 30 : 0.5 + rnd();
    this.go('transit');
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
    const alt = this.wantAlt ?? this.alt, dy = gh + alt + Math.sin(this.game.time * 0.9) * 0.8 - st.y;
    st.y += Math.max(-15 * dt, Math.min(12 * dt, dy * Math.min(1, dt * 1.5)));
    if (st.y < gh + 2) st.y = gh + 2;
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

  /** One rocket of the salvo: at the salvo's aim point (off by its aiming error), walked along
   *  the line of fire with the ripple, straying on its own; the elevation from the sight's
   *  solution for that range. */
  rocket(t) {
    const g = this.game, st = this.st, s = t.st, R = this.rk || { yaw: 0, range: 0, i: 0, n: 1 }, p = this.muzzle();
    // where it'll be when the rockets get there (the sight leads a mover)
    const tof = Math.hypot(s.x - p.x, s.z - p.z) / AMMO.s8.v0;
    const ax = s.x + Math.sin(s.heading || 0) * (s.speed || 0) * tof, az = s.z + Math.cos(s.heading || 0) * (s.speed || 0) * tof;
    const ay = s.y + (t.spec ? t.spec.height * 0.5 : 1);
    const D = Math.hypot(ax - p.x, az - p.z);
    const yaw = Math.atan2(ax - p.x, az - p.z) + R.yaw + gauss() * ROCKET_SPREAD.yaw;
    const range = D * (1 + R.range + rocketWalk(R.i++, R.n) + gauss() * ROCKET_SPREAD.range);
    const u = { x: Math.sin(st.heading) * st.speed, z: Math.cos(st.heading) * st.speed };
    const el = solveRocket(p, yaw, u, range, ay, Math.atan2(ay - p.y, D));
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el));
    g.combat.fire(this, 's8', p, dir, 0);
    g.effects.smallFlash(p, dir);
  }

  shoot(t, key, spread) {
    const g = this.game, { p, dir } = this.aim(t, key);
    const r = g.combat.fire(this, key, p, dir, spread * aimSlack(g.difficulty)); // (marksman.js)
    g.effects.smallFlash(p, dir);
    return r;
  }

  /** Can the gunner see (x, y, z) through his sight? It's in the chin turret, and looks ahead:
   *  not round past the nose, nor through smoke, a crest or a house. (The guided missile's
   *  guidance asks this: combat.js guide.) */
  canSee(x, y, z) {
    const g = this.game, st = this.st;
    if (Math.abs(wrap(Math.atan2(x - st.x, z - st.z) - st.heading)) > 1.1) return false;
    if (g.smoke && g.smoke.blocks(st.x, st.z, x, z)) return false;
    if (!lineOfSight(st.x, st.y - 1.2, st.z, x, y, z)) return false;
    const B = g.world && g.world.buildings;
    return !(B && B.masks && B.masks({ x: st.x, y: st.y - 1.2, z: st.z }, { x, y, z }));
  }

  /** The weapons: a salvo of rockets every few seconds, a guided missile now and then at a
   *  vehicle that's a way off, bursts from the machine gun. Only when it's pointing at the target. */
  fire(dt, t, d, w = { rockets: true, missile: true, gun: true }) {
    const g = this.game, st = this.st;
    const on = Math.abs(wrap(Math.atan2(t.st.x - st.x, t.st.z - st.z) - st.heading)) < 0.25;
    if (!on) return;
    if (!lineOfSight(st.x, st.y - 1, st.z, t.st.x, t.st.y + 1.8, t.st.z)) return;
    if (t.side === 'blue') g.callContact?.('hind', st.x, st.z);
    this.salvoT -= dt; this.msT -= dt; this.gunT -= dt;
    if (this.salvo > 0) {
      this.salvoN = (this.salvoN || 0) - dt;
      if (this.salvoN <= 0) { this.salvoN = 0.07; this.salvo--; this.rocket(t); }
    } else if (w.rockets && this.salvoT <= 0 && d < 1700) {
      this.salvo = 8 + Math.floor(rnd() * 5); this.salvoT = 5 + rnd() * 3;
      // where the pilot has the nose: one aiming error for the whole salvo (marksman.js), the
      // next salvo at the same target laid better
      if (this.rkFor !== t) { this.rkFor = t; this.rkCorr = 1; }
      this.rk = { ...salvoAim(d, st.speed, aimSlack(g.difficulty), this.rkCorr, gauss), i: 0, n: this.salvo };
      this.rkCorr = correct(this.rkCorr);
      play('hind_rockets', { at: this.muzzle(), ref: 120 });
    }
    if (w.missile && this.msT <= 0 && d > 350 && d < 2250) {
      this.msT = 9 + rnd() * 5; this.firedMissile = true;
      // the AT-6 is radio-command guided: the gunner holds the target in his sight and the
      // missile flies down the line to it (combat.js guide), so the Hind holds still till it hits
      const r = this.shoot(t, 'at6', 0.002);
      r.guide = { by: this, target: t, at: g.time };
      this.missile = r;
      if (t !== g.player && t.side === 'blue' && t.st) t.missileIn = r; // (a wingman smokes, and turns on it)
      play('atgm_launch', { at: this.muzzle(), ref: 100 });
      if (t === g.player) { g.report('MISSILE LAUNCH! MISSILE LAUNCH! BREAK!', 'vo_hind_missile'); play('missile_warning', { vol: 0.8 }); }
    }
  }

  // ---------------------------------------------------------------------------------------------
  // The chin gun: a YakB-12.7 Gatling in a turret under the nose, 60° either side and 20° up to
  // 40° down, the gunner slewing it after what he's chosen: men in the open, then light vehicles,
  // then (closer in, to make them button up) tanks. Short bursts, as the gun was known to jam if
  // held on; 1,470 rounds; and now and then it does jam, and stays jammed a while.

  /** What the gunner would shoot at: the nearest worth it in his gun's arc and in sight. */
  gunTarget() {
    const g = this.game, st = this.st, slack = 1.05;
    let best = null, bs = Infinity;
    const consider = (u, y, w, max) => {
      const d = Math.hypot(u.st.x - st.x, u.st.z - st.z);
      if (d > max || d < 60 || d * w >= bs) return;
      if (Math.abs(wrap(Math.atan2(u.st.x - st.x, u.st.z - st.z) - st.heading)) > slack) return;
      const el = Math.atan2(u.st.y + y - (st.y - 1.2), d);
      if (el < -0.7 || el > 0.35) return;
      if (!lineOfSight(st.x, st.y - 1.2, st.z, u.st.x, u.st.y + y, u.st.z)) return;
      best = u; bs = d * w;
    };
    for (const s of g.soldiers) if (s.alive && s.side === 'blue' && !s.inside) consider(s, 1, 0.6, 1300);
    for (const u of g.units) {
      if (!u.alive || u.side !== 'blue') continue;
      const tank = u.kind === 'abrams';
      consider(u, 1.5, tank ? 1.6 : 0.8, tank ? 850 : 1300);
    }
    return best;
  }

  gunWork(dt) {
    const g = this.game, st = this.st;
    const G = this.gun ||= { yaw: 0, el: -0.1, ammo: 1470, burst: 0, wait: 1 + rnd() * 2, jam: 0, pickT: 0, t: null, sndT: 0 };
    G.wait -= dt; G.jam = Math.max(0, G.jam - dt);
    if ((G.pickT -= dt) <= 0) { G.pickT = 0.6; if (G.burst <= 0) G.t = this.gunTarget(); }
    const T = G.t && G.t.alive ? G.t : null;
    // slew after the sight's solution (lead and drop), as fast as the turret goes
    let wantYaw = 0, wantEl = -0.1;
    if (T) {
      const { dir } = this.aim(T, 'yakb');
      wantYaw = Math.max(-1.05, Math.min(1.05, wrap(Math.atan2(dir.x, dir.z) - st.heading)));
      wantEl = Math.max(-0.7, Math.min(0.35, Math.asin(dir.y)));
    }
    G.yaw += Math.max(-1.4 * dt, Math.min(1.4 * dt, wantYaw - G.yaw));
    G.el += Math.max(-1 * dt, Math.min(1 * dt, wantEl - G.el));
    const P = this.model.gun; if (P) { P.rotation.y = G.yaw; P.children[0].rotation.x = -G.el; }
    if (!T || G.ammo <= 0) { G.burst = 0; return; }
    const d = Math.hypot(T.st.x - st.x, T.st.z - st.z);
    if (G.burst <= 0) {
      // laid on and ready: a burst of half a second to a second and a half
      if (G.wait > 0 || G.jam > 0 || Math.abs(wantYaw - G.yaw) > 0.03 || Math.abs(wantEl - G.el) > 0.03) return;
      if (G.for !== T) { G.for = T; G.corr = 1; }
      const sd = gunAimSd(d, st.speed, aimSlack(g.difficulty), G.corr);
      G.err = { yaw: gauss() * sd, el: gauss() * sd * 0.8 };
      G.burst = 0.5 + rnd(); G.age = 0; G.shotT = 0; G.sndT = 0;
      if (T.side === 'blue' && T.st && T.kind) g.callContact?.('hind', st.x, st.z);
    }
    G.burst -= dt; G.age += dt; G.shotT -= dt; G.sndT -= dt;
    if (G.sndT <= 0) { G.sndT = 0.55; play('hind_gun', { at: this.muzzle(), ref: 90, vol: 0.9 }); }
    while (G.shotT <= 0 && G.ammo > 0) {
      G.shotT += 1 / AMMO.yakb.rof; G.ammo -= 4;
      // where the barrels point (the turret lags a fast mover), off by what's left of the error
      const yaw = st.heading + G.yaw + walkIn(G.err.yaw, G.age), el = G.el + walkIn(G.err.el, G.age);
      const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el));
      const p = this.muzzle();
      g.combat.fire(this, 'yakb', p, dir, GUN_SPREAD);
      g.effects.smallFlash(p, dir);
    }
    if (G.burst <= 0) {
      G.burst = 0; G.wait = 1.5 + rnd() * 2; G.corr = correct(G.corr);
      if (rnd() < 0.03) G.jam = 20 + rnd() * 25; // (and the gunner works at it, in vain for a while)
    }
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
  // the chin turret and its four barrels, turning and dipping after what the gunner's laid it on
  const gun = new THREE.Group(); gun.position.set(0, -1.1, 5.6); root.add(gun);
  const cradle = new THREE.Group(); gun.add(cradle);
  box(0.55, 0.5, 0.7, 0, 0, 0, dark, cradle);
  for (const [bx, by] of [[0.07, 0.07], [-0.07, 0.07], [0.07, -0.07], [-0.07, -0.07]]) box(0.06, 0.06, 1.5, bx, by, 1.0, dark, cradle);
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
  return { root, rotor, tail, turret, gun, meshes: [], wreck: () => h.crash(), pose() {}, animate() {} };
}
