// Rounds in flight, and what they hit: vehicles (through the face they strike: front, side, rear
// or top armour), infantry, buildings and the ground. High explosive and HEAT also blast what's
// round them. Rounds passing close to the player's tank crack overhead; rounds cracking past
// soldiers, or striking near them, pin them down. Bullets kick up the dirt, pock walls and the
// ground, spark off rock and armour, and glance off at a shallow angle (their tracers too).
import * as THREE from 'three';
import { AMMO, stepRound, armourDamage } from './ballistics.js';
import { groundHeight, groundNormal } from './terrain.js';
import { play } from './audio.js';
import { segSeg } from './infantry.js';
import { hitBuildingSeg } from './world.js';
import { crackReach, crackAmount } from './gunfire.js';
import { steer, guideWander } from './vehtactics.js';
import { aimSlack } from './marksman.js';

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
      passed: false, o: { x: pos.x, z: pos.z }, bounced: 0,
    };
    this.rounds.push(r);
    if (owner) { this.game.gunfire(pos, a); owner.firedAt = this.game.time; }
    return r;
  }

  update(dt) {
    const g = this.game;
    const lp = g.player && g.player.alive ? g.player.st : null;
    for (let i = this.rounds.length - 1; i >= 0; i--) {
      const r = this.rounds[i];
      const p0 = { x: r.p.x, y: r.p.y, z: r.p.z };
      // fast rounds: a few sub-steps so the arc stays true
      if (r.guide) this.guide(r, dt);
      const sub = r.ammo.v0 > 600 ? 3 : 1;
      for (let s = 0; s < sub; s++) stepRound(r.p, r.v, r.ammo, dt / sub, r.age + s * dt / sub);
      r.age += dt;
      const hit = this.trace(r, p0, r.p);
      if (hit) { this.rounds.splice(i, 1); this.arrive(r, hit); continue; }
      // cracking past soldiers pins them down
      if (r.side) this.nearMiss(r, p0);
      if (r.age > (r.ammo.life || 7) || r.p.y < -200) {
        this.rounds.splice(i, 1);
        // an RPG's rocket that has missed blows itself up in the air at the end of its flight
        if (r.ammo.selfDestruct && r.p.y > -200) { const P = new THREE.Vector3(r.p.x, r.p.y, r.p.z); g.effects.explosion(P, 0.4); play('explosion_small', { at: P, ref: 40, vol: 0.7 }); }
        continue;
      }
      // a near miss on the player's tank
      if (lp && r.side !== 'blue' && !r.passed && r.ammo.size >= 12) {
        const d = segPointDist(p0, r.p, lp.x, lp.y + 2, lp.z);
        if (d < 10) { r.passed = true; play(r.big ? 'round_pass' : 'bullet_ping', { vol: r.big ? 0.9 : 0.25, rate: r.big ? 1 : 1.6 }); }
      }
    }
  }

  /** The first thing on the segment a→b: { kind, t, unit?, building?, p, face? }. */
  /** A wire-guided missile in flight (vehtactics.js): its gunner keeps the target in his sight and
   *  steers the missile onto it, so long as he's alive and can see it. Lose sight for more than a
   *  moment (smoke, a crest, a house, the launcher knocked out or hit) and the missile flies on
   *  unguided, nosing down. It trails fire and smoke all the way. */
  guide(r, dt) {
    const g = this.game, G = r.guide, a = r.ammo, L = G.by, T = G.target;
    if (G.x0 === undefined) { G.x0 = L.st.x; G.z0 = L.st.z; } // (where it was fired from)
    if ((r.trailT = (r.trailT || 0) - dt) <= 0) { r.trailT = 0.06; g.effects.trailAt(r.p.x, r.p.y, r.p.z, 0.15); }
    if (!G.lost && (G.checkT = (G.checkT || 0) - dt) <= 0) {
      G.checkT = 0.2;
      // (he can guide on whatever he sees of it: a turret over a crest will do)
      const sees = L.alive && T.alive && !L.surrendered && L.canSee(T.st.x, T.st.y + (T.spec ? T.spec.height * 0.85 : 1.6), T.st.z);
      G.blind = sees ? 0 : (G.blind || 0) + 0.2;
      // the launcher hit while he guides: his aim jerks off, often enough to lose it
      if (L.hitT !== undefined && L.hitT > G.at && !G.shaken) { G.shaken = true; if (Math.random() < 0.6) G.lost = 'hit'; }
      if (!G.lost && (!L.alive || G.blind > 0.7)) G.lost = !L.alive ? 'killed' : 'blind'; // (why: for the record)
      if (G.lost && T === g.player && T.alive && g.msgs) { g.msgs.push({ text: 'MISSILE WENT WIDE!', t: 0 }); if (g.msgs.length > 4) g.msgs.shift(); }
    }
    if (G.lost) { r.v.y -= 2.5 * dt; return; }
    // on the line to the target: its middle (a Sagger, flown by hand, wanders about it)
    const d = Math.hypot(T.st.x - r.p.x, T.st.z - r.p.z);
    // the gunner's hand: he holds the cross on it only so well, the less so far off (the Sagger,
    // flown by a thumb-stick, worst), and the difficulty scales it (marksman.js)
    const wob = guideWander(r.key, Math.hypot(T.st.x - G.x0, T.st.z - G.z0)) * aimSlack(g.difficulty), ph = (G.ph ??= Math.random() * 6.3);
    const aim = { x: T.st.x + Math.sin(r.age * 2.1 + ph) * wob, y: T.st.y + 1.2 + Math.sin(r.age * 2.9 + ph * 1.7) * wob * 0.5, z: T.st.z + Math.cos(r.age * 1.7 + ph) * wob };
    const v = steer(r.v, r.p, aim, a.guided * (d < 120 ? 2 : 1), dt);
    r.v.x = v.x; r.v.y = v.y; r.v.z = v.z;
  }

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
    // helicopters
    for (const u of g.hinds) {
      if (!u.alive && !u.wreckHittable) continue;
      if (u === r.owner || (u.side === r.side && r.side)) continue;
      consider(hitBox(u, a, b));
    }
    // a train's cars, coming down the line or lying wrecked
    if (g.trains) consider(g.trains.rayHit(a, b));
    // infantry: a capsule from the feet to the head, standing, kneeling or lying
    const halfS = Math.hypot(b.x - a.x, b.z - a.z) / 2 + 2.5, mx0 = (a.x + b.x) / 2, mz0 = (a.z + b.z) / 2;
    for (const s of g.soldiers) {
      if (!s.alive || s.side === r.side) continue;
      if (Math.abs(s.cx - mx0) > halfS || Math.abs(s.cz - mz0) > halfS) continue;
      const c = s.cap;
      CA.x = c.ax; CA.y = c.ay; CA.z = c.az; CB.x = c.bx; CB.y = c.by; CB.z = c.bz;
      const h = segSeg(a, b, CA, CB);
      if (h.d < c.r) consider({ kind: 'soldier', soldier: s, t: h.s, loc: h.t });
    }
    // dogs
    for (const d of g.dogs) {
      if (!d.alive || Math.abs(d.x - mx0) > halfS || Math.abs(d.z - mz0) > halfS) continue;
      const t = segSphere(a, b, d.x, d.cy, d.z, 0.32);
      if (t !== null) consider({ kind: 'dog', dog: d, t });
    }
    // buildings
    const bmx = (a.x + b.x) / 2, bmz = (a.z + b.z) / 2;
    for (const bd of g.world.buildings.near ? g.world.buildings.near(bmx, bmz, Math.hypot(b.x - a.x, b.z - a.z) / 2 + 1) : g.world.buildings) {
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
      } else if (p.kind === 'pole' && p.state === 'ok') {
        const t = segCylinder(a, b, p.x, p.z, 0.16 * p.s, p.y, p.y + 9 * p.s);
        if (t !== null) consider({ kind: 'prop', prop: p, t });
      } else if (p.kind === 'palm' && p.state === 'ok' && r.ammo.size >= 12) {
        const t = segCylinder(a, b, p.x, p.z, 0.3 * p.s, p.y, p.y + 7 * p.s);
        if (t !== null) consider({ kind: 'prop', prop: p, t });
      }
    }
    // bricks: standing brickwork, and loose and fallen bricks (the physics' colliders)
    if (g.phys) { const h = g.phys.castRay(a, b); if (h) consider({ kind: 'brick', brick: h.brick, t: h.t }); }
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

  /** Rounds cracking past people on foot within a few metres: they duck and get down (gunfire.js). */
  nearMiss(r, p0) {
    const g = this.game, p1 = r.p;
    const half = Math.hypot(p1.x - p0.x, p1.z - p0.z) / 2 + 4, mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2;
    const size = r.ammo.size, reach = crackReach(size);
    for (const s of g.soldiers) {
      if (!s.alive || s.side === r.side || Math.abs(s.cx - mx) > half + reach || Math.abs(s.cz - mz) > half + reach) continue;
      const d = segPointDist(p0, p1, s.cx, s.cy, s.cz);
      if (d < reach) s.suppress(crackAmount(size, d), r.o.x, r.o.z);
    }
  }

  /** The surface's normal where a round struck. */
  normalAt(hit, P) {
    if (hit.kind === 'ground') { const n = groundNormal(P.x, P.z); return { x: n[0], y: n[1], z: n[2] }; }
    if (hit.kind === 'building') {
      const b = hit.building;
      if (P.y > b.y + b.h - 0.05) return { x: 0, y: 1, z: 0 };
      const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = P.x - b.x, dz = P.z - b.z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      const [nx, nz] = Math.abs(lx) / b.hw > Math.abs(lz) / b.hd ? [Math.sign(lx), 0] : [0, Math.sign(lz)];
      return { x: nx * c + nz * s, y: 0, z: -nx * s + nz * c };
    }
    if (hit.kind === 'train') { const c = hit.T.cars[hit.car].p, dx = P.x - c.x, dz = P.z - c.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, y: 0, z: dz / l }; }
    if (hit.kind === 'brick') { const v = this._v, l = Math.hypot(v.x, v.z) || 1; return { x: -v.x / l, y: 0.2, z: -v.z / l }; }
    if (hit.kind === 'prop') { const p = hit.prop, dx = P.x - p.x, dy = P.y - p.y, dz = P.z - p.z, l = Math.hypot(dx, dy, dz) || 1; return { x: dx / l, y: dy / l, z: dz / l }; }
    if (hit.kind === 'vehicle') {
      const st = hit.unit.st, fx = Math.sin(st.heading), fz = Math.cos(st.heading);
      if (hit.face === 'top') return { x: 0, y: 1, z: 0 };
      const dx = P.x - st.x, dz = P.z - st.z;
      if (hit.face === 'side') { const sg = Math.sign(dx * fz - dz * fx) || 1; return { x: fz * sg, y: 0, z: -fx * sg }; }
      const sg = Math.sign(dx * fx + dz * fz) || 1;
      return { x: fx * sg, y: 0, z: fz * sg };
    }
    return { x: 0, y: 1, z: 0 };
  }

  /** A bullet glancing off: a new, slower round leaving the surface at a shallow angle. */
  ricochet(r, P, n) {
    const v = r.v, sp = Math.hypot(v.x, v.y, v.z) || 1;
    const dot = v.x * n.x + v.y * n.y + v.z * n.z;
    const k = 0.3 + Math.random() * 0.3;
    let vx = (v.x - 2 * dot * n.x) * k, vy = (v.y - 2 * dot * n.y) * k, vz = (v.z - 2 * dot * n.z) * k;
    const j = sp * k * 0.18;
    vx += gauss() * j; vy += Math.abs(gauss()) * j; vz += gauss() * j;
    if (vx * n.x + vy * n.y + vz * n.z < 0.05 * sp * k) { vx += n.x * sp * k * 0.2; vy += n.y * sp * k * 0.2; vz += n.z * sp * k * 0.2; }
    this.rounds.push({ ...r, p: { x: P.x + n.x * 0.06, y: P.y + n.y * 0.06, z: P.z + n.z * 0.06 }, v: { x: vx, y: vy, z: vz }, bounced: r.bounced + 1, passed: true, counts: false, age: r.age + 3 });
    this.game.effects.sparks(P, { x: vx, y: vy, z: vz }, 5);
    const now = this.game.time;
    if (now - (this.lastWhine ?? -1) > 0.07) { this.lastWhine = now; play('bullet_ricochet', { at: P, ref: 18, vol: 0.55, rate: 0.85 + Math.random() * 0.35 }); }
  }

  /** A machine-gun or rifle round striking something. */
  smallArrive(r, hit, P) {
    const g = this.game, fx = g.effects, a = r.ammo;
    this._v = r.v;
    const n = this.normalAt(hit, P);
    const sp = Math.hypot(r.v.x, r.v.y, r.v.z) || 1;
    const graze = 1 + (r.v.x * n.x + r.v.y * n.y + r.v.z * n.z) / sp; // 0 head on … 1 skimming
    let glance = 0;
    if (hit.kind === 'ground') {
      fx.bulletHit(P, n, 'ground');
      fx.mark(P, null, 0.1 + Math.random() * 0.08, POCK);
      glance = graze > 0.75 ? 0.6 : 0.12;
    } else if (hit.kind === 'building') {
      const b = hit.building;
      fx.bulletHit(P, n, 'wall', wallColor(b));
      fx.mark(P, n, 0.1 + Math.random() * 0.07, POCK_WALL, b);
      g.damageBuilding(b, a.dmg * 0.3, P, 0);
      glance = graze > 0.8 ? 0.3 : 0.05;
    } else if (hit.kind === 'prop') {
      g.hitProp(hit.prop, a, P, Math.atan2(r.v.x, r.v.z));
      if (hit.prop.kind === 'rock') { fx.bulletHit(P, n, 'rock', ROCK_C); glance = 0.55; }
    } else if (hit.kind === 'vehicle') {
      const u = hit.unit;
      fx.impact(P, 'armor', 0.6);
      fx.sparks(P, n, 6);
      if (u === g.player) play('bullet_ping', { vol: 0.4 });
      else if (Math.random() < 0.3) play('bullet_ping', { at: P, ref: 15, vol: 0.3, rate: 1.2 + Math.random() * 0.6 });
      const armour = u.spec.armor[hit.face] ?? 0.5;
      g.damageUnit(u, armourDamage(a, armour), r.owner, { through: a.pen >= armour, face: hit.face, ammo: a, p: P, from: r.o });
      glance = a.pen >= armour ? 0.1 : 0.6;
    } else if (hit.kind === 'train') {
      fx.impact(P, 'armor', 0.6);
      fx.sparks(P, n, 6);
      if (Math.random() < 0.3) play('bullet_ping', { at: P, ref: 15, vol: 0.3, rate: 1.2 + Math.random() * 0.6 });
      g.trains.hitBy(hit, a, P, r.owner);
      glance = graze > 0.7 ? 0.5 : 0.1;
    } else if (hit.kind === 'dog') {
      hit.dog.kill({ x: r.v.x / sp, y: 0, z: r.v.z / sp });
    } else if (hit.kind === 'brick') {
      // a brick, or part of a house built from its parts (physics.js); glass just breaks
      const br = hit.brick, b = br.W ? br.W.b : br.b;
      if (br.kind === 'door') fx.bulletHit(P, n, 'wall', DOOR_C);
      else if (br.kind !== 'glass') fx.bulletHit(P, n, 'wall', br.kind === 'roof' ? ROOF_C : wallColor(b));
      g.phys.hitBrick(hit.brick, a, P, { x: r.v.x / sp, y: r.v.y / sp, z: r.v.z / sp });
      glance = graze > 0.8 ? 0.25 : 0.05;
    } else if (hit.kind === 'soldier') {
      const l = sp;
      g.hurtSoldier(hit.soldier, a.dmg * (r.bounced ? 0.5 : 1), r.owner, { dir: { x: r.v.x / l, y: r.v.y / l, z: r.v.z / l }, loc: hit.loc, ammo: a, p: P });
    }
    if (glance && r.bounced < 1 && Math.random() < glance) this.ricochet(r, P, n);
    if (r.side && hit.kind !== 'soldier') g.suppress(P, 3.5, 0.6, r.side, r.o);
  }

  arrive(r, hit) {
    const g = this.game, fx = g.effects, a = r.ammo;
    const P = new THREE.Vector3(hit.p.x, hit.p.y, hit.p.z);
    const heavy = a.size >= 85;
    if (a.size < 20 && a.splash <= 0) { this.smallArrive(r, hit, P); return; }
    if (r.side) g.suppress(P, Math.max(10, a.splash * 2.5), heavy ? 3 : 1, r.side, r.o);
    if (hit.kind === 'ground' || hit.kind === 'building') {
      if (a.splash > 2) { fx.explosion(P, a.splash > 8 ? 1 : 0.6); play('explosion_small', { at: P, ref: 40 }); g.nearby(P, 60, 40); if (hit.kind === 'ground' && heavy) g.holes.dig(P.x, P.z, a.splash > 8 ? 2.8 : 2.1); }
      else if (heavy) { fx.impact(P, 'ground', 1.4); play('impact_ground', { at: P, ref: 30 }); }
      else fx.impact(P, 'small');
      // a dart (sabot) punches a clean hole through mud brick; explosive rounds blow walls apart
      if (hit.kind === 'building') {
        // a heavy round throws out broken brick that cuts down troops close by; worst at a corner
        const corner = heavy && g.masonryBurst(hit.building, P, a, r.owner);
        g.damageBuilding(hit.building, heavy ? a.dmg * (a.splash > 2 ? 1 : 0.4) : a.dmg * 0.3, P, heavy ? (a.splash > 2 ? 2.2 : 1.0) * (corner ? 1.5 : 1) : 0);
      }
    } else if (hit.kind === 'prop') {
      g.hitProp(hit.prop, a, P, Math.atan2(r.v.x, r.v.z));
      if (a.splash > 2) { fx.explosion(P, a.splash > 8 ? 1 : 0.6); play('explosion_small', { at: P, ref: 40 }); }
    } else if (hit.kind === 'soldier') {
      const l = Math.hypot(r.v.x, r.v.y, r.v.z) || 1;
      g.hurtSoldier(hit.soldier, a.dmg, r.owner, { dir: { x: r.v.x / l, y: r.v.y / l, z: r.v.z / l }, loc: hit.loc, ammo: a, p: P });
      if (a.splash > 2) { fx.explosion(P, 0.6); play('explosion_small', { at: P, ref: 40 }); }
      else fx.impact(P, 'small');
    } else if (hit.kind === 'brick') {
      const l = Math.hypot(r.v.x, r.v.y, r.v.z) || 1;
      if (a.splash > 2) { fx.explosion(P, a.splash > 8 ? 1 : 0.6); play('explosion_small', { at: P, ref: 40 }); }
      else { fx.impact(P, 'ground', 1.2); play('impact_ground', { at: P, ref: 30 }); }
      fx.bricksFrom(P, wallColor(hit.brick.W ? hit.brick.W.b : hit.brick.b), 8, 7, { x: r.v.x / l, z: r.v.z / l }, 0.15);
      g.phys.hitBrick(hit.brick, a, P, { x: r.v.x / l, y: r.v.y / l, z: r.v.z / l });
    } else if (hit.kind === 'dog') {
      hit.dog.kill({ x: r.v.x, y: 0, z: r.v.z });
      if (a.splash > 2) { fx.explosion(P, 0.6); play('explosion_small', { at: P, ref: 40 }); }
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
      g.damageUnit(u, dmg, r.owner, { through, face: hit.face, ammo: a, p: P, from: r.o });
    } else if (hit.kind === 'train') {
      fx.impact(P, 'armor', heavy ? 2 : 0.6);
      if (a.splash > 2) { fx.explosion(P, 0.6); play('explosion_small', { at: P, ref: 40 }); }
      else if (heavy) play('hit_armor', { at: P, ref: 40 });
      g.trains.hitBy(hit, a, P, r.owner);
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

const CA = { x: 0, y: 0, z: 0 }, CB = { x: 0, y: 0, z: 0 };
const DOOR_C = new THREE.Color('#4a3a2a'), ROOF_C = new THREE.Color('#8f8373');
const POCK = new THREE.Color('#3a2e20'), POCK_WALL = new THREE.Color('#2a2016'), ROCK_C = new THREE.Color('#8f7c62');
const wallCols = new Map();
const wallColor = (b) => { let c = wallCols.get(b.color); if (!c) wallCols.set(b.color, (c = new THREE.Color(b.color))); return c; };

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

