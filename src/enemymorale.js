// The enemy's morale. Each side's will to fight is worn down by its losses: a force that has lost
// most of what it came with, and keeps losing more with nothing to show for it, stops fighting.
//
//  - m (0 to 1) starts at what the enemy in this theatre is made of (Soviet regulars hold longer
//    than conscripts; militia somewhere between), and drops with every man and vehicle lost (more
//    for tanks, and more as the force shrinks), and rises a little when they knock out one of ours.
//    Left alone it drifts back toward what is left of their strength.
//  - each fighting man and crew judges for himself, from the side's morale, his own nerve, his
//    wounds or damage and how close our armour is: shaken, he pulls back; broken, he runs for it
//    (and is gone once he's well clear and out of sight); and close under our guns with nowhere to
//    go, he gives up: a crew stops, swings the gun to the rear, shows a white flag and climbs out
//    with their hands up; a soldier drops his rifle and kneels with his hands raised.
//  - the surrendered are out of the fight (side 'pow'): our guns leave them alone, they don't count
//    as enemy left, and shooting one is a crime (game.js).

import { freeGPU } from './gpu.js';
import * as THREE from 'three';

/** What the enemy in each kind of country starts with (and drifts back toward). */
const BASE = { highlands: 0.72, hills: 0.62, coast: 0.56, desert: 0.46 };
/** How much each loss weighs on them, and on their strength. */
const WEIGHT = { enemyTank: 6, ifv: 4, hind: 6, truck: 2, technical: 2, soldier: 1 };
const weightOf = (x) => (x.st ? WEIGHT[x.kind] ?? 2 : WEIGHT.soldier);

export const moraleBand = (m) => (m > 0.6 ? 'STEADY' : m > 0.42 ? 'SHAKEN' : m > 0.25 ? 'WAVERING' : 'BROKEN');

export class EnemyMorale {
  constructor(game) { this.game = game; this.reset(); }

  reset() {
    const T = this.game.world && this.game.world.T;
    this.base = (T && BASE[T.terrain]) ?? 0.6;
    this.m = this.base;
    this.peak = 0; this.lost = 0; this.said = 0; this.judgeT = 2;
    this.surrendered = 0; this.fled = 0;
  }

  /** The weight of what the enemy still has in the field. */
  strength() {
    const g = this.game;
    let s = 0;
    for (const u of g.units) if (u.side === 'red' && u.alive && !u.inert) s += weightOf(u);
    for (const h of g.hinds) if (h.alive) s += WEIGHT.hind;
    for (const q of g.soldiers) if (q.side === 'red' && q.alive && !q.inert) s += 1;
    return s;
  }

  /** One of theirs knocked out, killed, run off or given up. */
  loss(x) {
    if (this.game.mission && this.game.mission.drill) return;
    const w = weightOf(x), left = Math.max(1, this.strength());
    this.lost += w;
    // a tank lost from a company hurts; a man lost from a battalion barely registers, until they're few
    this.m = Math.max(0, this.m - Math.min(0.2, 0.012 * w * (1 + 12 / left)));
  }
  /** They knocked out one of ours: it puts heart in them. */
  gain(d = 0.06) { this.m = Math.min(1, this.m + d); }

  update(dt) {
    const g = this.game;
    if (!g.running || (g.mission && g.mission.drill)) return;
    const s = this.strength();
    this.peak = Math.max(this.peak, s);
    if (this.peak <= 0) return;
    // left alone they steady, toward what their remaining strength allows
    const ceil = this.base * (0.35 + 0.65 * Math.min(1, s / this.peak));
    if (this.m < ceil) this.m = Math.min(ceil, this.m + dt * 0.004);
    else this.m = Math.max(ceil, this.m - dt * 0.01);
    // the crew hears it on their net when the enemy wavers and breaks
    const band = this.m <= 0.25 ? 2 : this.m <= 0.42 ? 1 : 0;
    if (band > this.said && s > 0) {
      g.radioCall(band === 2 ? 'THEY\'RE BREAKING! THE ENEMY IS RUNNING!' : 'THE ENEMY IS WAVERING. KEEP THE PRESSURE ON!', band === 2 ? 'vo_enemy_breaking' : 'vo_enemy_wavering');
    }
    this.said = Math.max(this.said, band);
    if ((this.judgeT -= dt) > 0) return;
    this.judgeT = 1.5;
    // (the vehicles a mission is about stay to the end: the command post, the depot's tankers)
    const keep = new Set([...(g.hq || []), ...(g.depot || []), ...(g.convoy || [])]);
    for (const u of [...g.units]) if (u.side === 'red' && u.alive && !u.inert && u.kind !== 'hind' && !u.convoy && !keep.has(u)) this.judgeCrew(u);
    for (const q of [...g.soldiers]) if (q.side === 'red' && q.alive && !q.inert && !q.civ) this.judgeMan(q);
  }

  /** Our nearest armour (or support), and how far. */
  nearestOurs(x, z) {
    let best = null, bd = Infinity;
    for (const u of this.game.units) {
      if (!u.alive || u.side !== 'blue') continue;
      const d = Math.hypot(u.st.x - x, u.st.z - z);
      if (d < bd) { bd = d; best = u; }
    }
    return { u: best, d: bd };
  }

  /** One man's will: the side's, his own nerve, how hard it's going for him. */
  nerveOf(x, hurt) {
    const seed = x.nerveSeed ??= Math.random();
    return this.m + (seed - 0.5) * 0.24 - hurt * 0.25;
  }

  judgeCrew(u) {
    if (u.surrendered || u.holdFire) return;
    const { u: near, d } = this.nearestOurs(u.st.x, u.st.z);
    if (!near) return;
    const hurt = 1 - u.hp / u.maxHp, nerve = this.nerveOf(u, hurt + (u.st.speed === 0 && hurt > 0.5 ? 0.2 : 0));
    if (u.retreat) {
      // well clear and out of sight: they've left the field
      if (d > 750 && !this.game.seen(u, d, 'blue', 4000)) this.leave(u);
      // run down by our tanks, or caught where they can't get away: they give up
      else if (nerve < 0.12 && d < 220 && (hurt > 0.3 || d < 120)) this.giveUp(u);
      return;
    }
    if (nerve < 0.1 && d < 260 && (hurt > 0.25 || d < 140)) this.giveUp(u);
    else if (nerve < 0.3) this.pullBack(u, near);
  }

  judgeMan(q) {
    if (q.surrendered || q.holdFire || q.sapper || q.mode === 'down') return;
    const { u: near, d } = this.nearestOurs(q.x, q.z);
    if (!near) return;
    const hurt = (q.wound ? 0.4 : 0) + Math.min(0.4, q.supp * 0.06), nerve = this.nerveOf(q, hurt);
    if (q.routed) {
      if (d > 420 && !this.game.seen(q, d, 'blue', 4000)) this.leave(q);
      else if (nerve < 0.15 && d < 90) this.giveUp(q);
      return;
    }
    if (nerve < 0.12 && d < 130 && (q.wound || q.supp > 2 || d < 70)) this.giveUp(q);
    else if (nerve < 0.28) { q.routed = true; q.fallBack(); q.brokenT = 1e9; }
  }

  /** A crew breaks contact: smoke if they have it, and off the way they came, guns still on us. */
  pullBack(u, from) {
    const g = this.game, st = u.st;
    const dx = st.x - from.st.x, dz = st.z - from.st.z, l = Math.hypot(dx, dz) || 1;
    // back down their route if they came by one, else straight away from us
    const w0 = u.route && u.route[0];
    const to = w0 && Math.hypot(w0.x - from.st.x, w0.z - from.st.z) > Math.hypot(st.x - from.st.x, st.z - from.st.z) ? { x: w0.x, z: w0.z } : { x: st.x + dx / l * 900, z: st.z + dz / l * 900 };
    u.retreat = to; u.ai.pos = null; u.ai.halt = 0;
    if ((u.kind === 'enemyTank' || u.kind === 'ifv') && !u.smoked && g.smoke) { u.smoked = true; g.smoke.launch(st.x, st.z, Math.atan2(from.st.x - st.x, from.st.z - st.z)); }
    if (g.time - (this.pullAt ?? -99) > 20) { this.pullAt = g.time; g.radioCall('ENEMY ARMOUR IS PULLING BACK!', 'vo_enemy_pulling_back'); }
  }

  /** Gone from the field: not killed, but not coming back. */
  leave(x) {
    this.loss(x); this.fled++;
    x.alive = false; x.left = true; x.side = 'gone';
    const g = this.game, obj = x.st ? x.model.root : x.model;
    if (obj && obj.parent) obj.parent.remove(obj);
    freeGPU(obj);
    const list = x.st ? g.units : g.soldiers, i = list.indexOf(x);
    if (i >= 0) list.splice(i, 1);
  }

  /** They give up. */
  giveUp(x) {
    const g = this.game;
    this.loss(x); this.surrendered++;
    x.surrendered = true; x.side = 'pow'; x.retreat = null;
    if (x.st) {
      // the crew: stop, gun to the rear, a white flag, and out of the hatches with their hands up
      x.aiGuns = false; x.ai.target = null; x.holdFire = true;
      x.input.throttle = 0; x.input.steer = 0; x.input.brake = true;
      x.st.aimYaw = x.st.heading + Math.PI; x.st.aimPitch = 0.15;
      whiteFlag(x);
      const n = x.kind === 'enemyTank' ? 3 : x.kind === 'ifv' ? 3 : 2, out = x.spec.width * 0.5 + 1.2;
      for (let i = 0; i < n; i++) {
        const a = x.st.heading + (i % 2 ? 1 : -1) * Math.PI / 2 + (Math.random() - 0.5) * 0.6;
        const px = x.st.x + Math.sin(a) * out, pz = x.st.z + Math.cos(a) * out;
        if (g.blocked(px, pz, 0.3, { noUnits: true })) continue;
        const s = g.addSoldier(px, pz, false, { side: 'pow', outfit: x.outfit || crewOutfit(g) });
        s.surrender(x);
      }
      if (g.time - (this.surrAt ?? -99) > 10) { this.surrAt = g.time; g.radioCall('WHITE FLAG! THE CREW IS SURRENDERING! CEASE FIRE ON THAT VEHICLE!', 'vo_enemy_surrender_vehicle'); }
    } else {
      x.surrender();
      if (g.time - (this.surrAt ?? -99) > 10) { this.surrAt = g.time; g.radioCall('HANDS UP OUT THERE! INFANTRY SURRENDERING! CHECK YOUR FIRE!', 'vo_enemy_surrender'); }
    }
  }

  status() { return { m: this.m, band: moraleBand(this.m), surrendered: this.surrendered, fled: this.fled }; }
}

/** The crews' uniform: whatever the infantry in this theatre wear. */
function crewOutfit(g) {
  const T = g.world && g.world.T;
  return T && T.terrain === 'coast' ? 'militia' : T && T.terrain === 'hills' ? 'balkan' : 'army';
}

const FLAG_MAT = new THREE.MeshLambertMaterial({ color: 0xf2f0e8, side: THREE.DoubleSide });
const POLE_MAT = new THREE.MeshLambertMaterial({ color: 0x555048 });
/** A white rag on a stick (an aerial, a cleaning rod), stuck up from the turret roof. */
function whiteFlag(u) {
  const root = u.model.turret || u.model.hull || u.model.root;
  if (!root || u.flag) return;
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5), POLE_MAT);
  pole.position.y = 1.1; g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6, 4, 1), FLAG_MAT);
  flag.position.set(0.45, 1.85, 0); g.add(flag);
  const h = u.spec.height || 2.3;
  g.position.set(-(u.spec.width || 3) * 0.25, root === u.model.root ? h : 0.6, 0);
  root.add(g);
  u.flag = flag;
}

/** The flag stirs in the wind (game.js calls this for each surrendered vehicle). */
export function waveFlag(u, t) {
  if (!u.flag) return;
  const p = u.flag.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = (i % 5) / 4;
    p.setZ(i, Math.sin(t * 6 + x * 4) * 0.12 * x);
  }
  p.needsUpdate = true;
}

