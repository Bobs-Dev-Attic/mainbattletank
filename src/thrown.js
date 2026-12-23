// Things thrown by hand: rocks and bottles that angry townsfolk and cheeky children hurl at the
// tank. They fly in an arc; a rock clangs off the armour and drops, a bottle smashes into glinting
// shards; on the ground a rock bounces and lies, a bottle breaks. Harmless to a tank, but loud.
// And hand grenades, from a tank crew that bailed out and fights on (bailout.js): they bounce and
// roll, and go off a few seconds after the throw.

import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { hitBuilding } from './world.js';
import { play } from './audio.js';

const ROCK_G = new THREE.DodecahedronGeometry(0.07, 0);
const BOTTLE_G = new THREE.CylinderGeometry(0.028, 0.035, 0.24, 6);
const NADE_G = new THREE.SphereGeometry(0.045, 6, 4).scale(1, 1.3, 1);
const NADE_M = new THREE.MeshLambertMaterial({ color: '#3d4630', flatShading: true });
const ROCK_M = [new THREE.MeshLambertMaterial({ color: '#8a7f70', flatShading: true }), new THREE.MeshLambertMaterial({ color: '#a39580', flatShading: true })];
const BOTTLE_M = [new THREE.MeshLambertMaterial({ color: '#2f6b3a', transparent: true, opacity: 0.85 }), new THREE.MeshLambertMaterial({ color: '#6b4419', transparent: true, opacity: 0.85 })];
const GLASS = [new THREE.Color('#5d9a64'), new THREE.Color('#9a6a2d')];
const G = 9.81, MAX = 30;

/** Where to aim and how hard: the velocity that carries a throw from p to t in a flight time
 *  that grows with the distance (a lob for a long throw). */
export function throwVelocity(p, t, speed) {
  const dx = t.x - p.x, dy = t.y - p.y, dz = t.z - p.z, d = Math.hypot(dx, dz);
  const T = Math.max(0.45, d / speed);
  return { x: dx / T, y: (dy + 0.5 * G * T * T) / T, z: dz / T, T };
}

export class Thrown {
  constructor(game) { this.game = game; this.list = []; }

  /** Throw a rock, a bottle or a grenade from p with velocity v (by: who threw it). */
  throw(kind, p, v, by = null) {
    const g = this.game, scene = g.world.scene;
    if (this.list.length >= MAX) this.remove(0);
    const k = Math.random() < 0.5 ? 0 : 1;
    const m = new THREE.Mesh(kind === 'bottle' ? BOTTLE_G : kind === 'grenade' ? NADE_G : ROCK_G, kind === 'bottle' ? BOTTLE_M[k] : kind === 'grenade' ? NADE_M : ROCK_M[k]);
    m.castShadow = true;
    if (kind === 'rock') m.scale.setScalar(0.8 + Math.random() * 0.6);
    m.position.set(p.x, p.y, p.z);
    scene.add(m);
    this.list.push({ kind, m, k, by, fuse: kind === 'grenade' ? 3.2 + Math.random() * 1.2 : 0, age: 0, v: new THREE.Vector3(v.x, v.y, v.z), w: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(18), t: 0, rest: false, bounced: false });
    play('throw_whoosh', { at: p, ref: 8, vol: 0.5, rate: 0.9 + Math.random() * 0.3 });
  }

  update(dt) {
    const g = this.game, q = this._q ||= new THREE.Quaternion(), ax = this._a ||= new THREE.Vector3();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i], m = o.m, P = m.position;
      o.t += dt; o.age += dt;
      if (o.fuse && o.age >= o.fuse) { this.blow(i); continue; }
      if (o.rest) { if (o.t > 25) { m.position.y -= dt * 0.02; if (o.t > 30) this.remove(i); } continue; }
      o.v.y -= G * dt;
      P.addScaledVector(o.v, dt);
      const wl = o.w.length();
      if (wl > 1e-3) { q.setFromAxisAngle(ax.copy(o.w).divideScalar(wl), wl * dt); m.quaternion.premultiply(q); }
      // against a vehicle's hull
      const u = !o.struck && this.vehicleAt(P);
      if (u) { this.strike(i, u); continue; }
      // a wall
      if (P.y < 6 && hitBuilding(g.world.buildings, P.x, P.z, 0.05) && P.y < this.roofAt(P)) {
        if (o.kind === 'bottle') { this.smash(i); continue; }
        o.v.x *= -0.3; o.v.z *= -0.3; P.addScaledVector(o.v, dt * 2);
        if (!o.bounced) { o.bounced = true; play('rock_clatter', { at: P, ref: 10, vol: 0.5 }); }
      }
      const gy = groundHeight(P.x, P.z) + 0.05;
      if (P.y < gy) {
        if (o.kind === 'bottle') { this.smash(i); continue; }
        P.y = gy;
        if (!o.bounced) play('rock_clatter', { at: P, ref: 10, vol: 0.45, rate: 0.9 + Math.random() * 0.3 });
        if (o.v.y < -2) { o.bounced = true; o.v.y *= -0.3; o.v.x *= 0.45; o.v.z *= 0.45; o.w.multiplyScalar(0.5); }
        else { o.rest = true; o.t = 0; }
      }
      if (o.t > 8) this.remove(i);
    }
  }

  /** The height of the building a thrown thing is over (to tell a wall from its roof). */
  roofAt(P) {
    let top = 0;
    for (const b of this.game.world.buildings) if (Math.abs(P.x - b.x) < b.hw + b.hd && Math.abs(P.z - b.z) < b.hw + b.hd) top = Math.max(top, b.y + b.h);
    return top || 1e9;
  }

  vehicleAt(P) {
    for (const u of this.game.units) {
      const st = u.st, dx = P.x - st.x, dz = P.z - st.z;
      if (dx * dx + dz * dz > 40) continue;
      const fx = Math.sin(st.heading), fz = Math.cos(st.heading), h = u.spec.height || 2.2;
      if (P.y > st.y + 0.3 && P.y < st.y + h && Math.abs(dx * fx + dz * fz) < u.spec.length / 2 && Math.abs(dx * fz - dz * fx) < u.spec.width / 2) return u;
    }
    return null;
  }

  /** It hits a vehicle: a rock clangs and drops off, a bottle bursts. */
  strike(i, u) {
    const o = this.list[i], P = o.m.position, st = u.st;
    if (o.kind !== 'grenade') this.game.hitByThrown?.(u, o.kind);
    if (o.kind !== 'grenade') this.game.crowdJeer?.(P);
    if (o.kind === 'bottle') { this.smash(i, true); return; }
    play('rock_clank', { at: P, ref: 14, vol: 0.9, rate: 0.85 + Math.random() * 0.35 });
    // bounce back off the side or the roof it hit
    let nx = P.x - st.x, nz = P.z - st.z;
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const top = P.y > st.y + (u.spec.height || 2.2) - 0.45;
    o.struck = true;
    if (top) o.v.set(o.v.x * 0.3 + nx * 3, 2 + Math.random(), o.v.z * 0.3 + nz * 3); // skitters off the roof
    else o.v.set(nx * (1.5 + Math.random()), 1 + Math.random(), nz * (1.5 + Math.random()));
    P.addScaledVector(o.v, 0.06);
    if (top) P.y = Math.max(P.y, st.y + (u.spec.height || 2.2) + 0.05);
    o.bounced = true;
    o.w.multiplyScalar(0.6);
  }

  /** A bottle breaks: a burst of glass and the sound of it. */
  smash(i, onSteel) {
    const o = this.list[i], P = o.m.position, fx = this.game.effects;
    const n = Math.round(10 * (fx.q || 1));
    for (let k = 0; k < n; k++) {
      fx.debris.spawn({ x: P.x, y: P.y + 0.05, z: P.z, vx: (Math.random() - 0.5) * 3 - o.v.x * 0.1, vy: 0.5 + Math.random() * 2, vz: (Math.random() - 0.5) * 3 - o.v.z * 0.1,
        life: 1 + Math.random() * 1.5, s0: 0.03 + Math.random() * 0.04, color: GLASS[o.k], drag: 0.3, grav: 12, spin: 12 + Math.random() * 8, bounce: true, shard: true });
    }
    play('bottle_smash', { at: P, ref: 14, vol: onSteel ? 0.9 : 0.75, rate: 0.9 + Math.random() * 0.25 });
    this.remove(i);
  }

  /** A grenade goes off: a flash, a crack, a spray of dirt and fragments through anyone close. */
  blow(i) {
    const o = this.list[i], g = this.game, P = o.m.position.clone();
    this.remove(i);
    g.effects.explosion(P, 0.35);
    g.effects.puffAt(P.x, P.y, P.z, 1.4);
    play('grenade_blast', { at: P, ref: 30, vol: 0.85, rate: 0.95 + Math.random() * 0.1 });
    g.shockwave(P, 6, 60, o.by);
  }

  remove(i) { this.game.world.scene.remove(this.list[i].m); this.list.splice(i, 1); }
  clear() { for (const o of this.list) this.game.world.scene.remove(o.m); this.list = []; }
}
