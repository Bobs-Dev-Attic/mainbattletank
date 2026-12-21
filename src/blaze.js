// Buildings on fire. A burning wreck (a vehicle, a train's car) heats the houses close to it, and
// one heated long enough catches: a little fire at first, growing, spreading through it and out of
// its windows and roof, and on to the next house, more so downwind. Rain slows it; it burns itself
// out in a few minutes, and a house that burns long enough falls in. The people inside come
// running out, some of them on fire. The townsfolk round about come with water and fight it: up
// close, a throw, back for more; enough of them can put out a fire that hasn't taken hold, but a
// house fully alight drives them off.
import * as THREE from 'three';
import { play } from './audio.js';
import { scorch } from './world.js';

const MAX = 8; // houses burning at once
const STEAM = new THREE.Color('#e8eef2');

/** How far (x, z) is from building b's walls (0 inside). */
export function gapTo(b, x, z) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, Math.abs(lz) - b.hd));
}

/** A point in building b's own frame (lx across, lz along) in the world. */
export function fromLocal(b, lx, lz) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  return { x: b.x + c * lx + s * lz, z: b.z - s * lx + c * lz };
}

/** A point `out` metres beyond one of b's walls (random side, somewhere along it), and the way
 *  out from that wall in b's frame. */
export function edgePoint(b, out, side = Math.floor(Math.random() * 4), along = (Math.random() - 0.5) * 1.4) {
  const [lx, lz, ox, oz] = side === 0 ? [b.hw + out, along * b.hd, 1, 0] : side === 1 ? [-b.hw - out, along * b.hd, -1, 0] : side === 2 ? [along * b.hw, b.hd + out, 0, 1] : [along * b.hw, -b.hd - out, 0, -1];
  return { lx, lz, ox, oz, ...fromLocal(b, lx, lz) };
}

/** Can b burn? A house or shop standing, not a wall, a tower, a barrier or a shed. */
export function flammable(b) {
  return b.alive && !b.wall && !b.barrier && !b.tower && b.h > 1.5 && b.hw * b.hd >= 4 && !b.burning && !b.burnt;
}

/** How much heat it takes to set b alight: more for a bigger house, more for mud brick. */
export function ignitionHeat(b, T) {
  return (10 + b.hw * b.hd * 0.1) * (T && T.town === 'mudbrick' ? 1.5 : 1);
}

export class Blaze {
  constructor(game) { this.game = game; this.list = []; this.acc = 0; }

  clear() {
    for (const F of this.list) this.quench(F);
    this.list = []; this.acc = 0;
  }

  /** Dry enough to burn well? (rain and snow slow it right down) */
  dry() { return this.game.wildfire ? this.game.wildfire.dry() : true; }

  /** What's burning that heats what's round it: [{ x, z, power }]. */
  sources() {
    const g = this.game, out = [];
    for (const u of g.units) {
      if (u.alive || u.overturned || u.air || u.deadAt === undefined) continue;
      // as long as it burns (wrecks.js: a catastrophic kill longest and hottest, one only smoking
      // hardly at all)
      const left = (u.burnFor ?? (u.kind === 'truck' ? 40 : 90)) - (g.time - u.deadAt);
      if (left <= 0) continue;
      const tanker = u.civ && u.civ.variant === 'tanker';
      const how = { catastrophic: 1.3, blowout: 0.9, burnout: 1, knocked: 0.3 }[u.killKind] ?? 1;
      out.push({ x: u.st.x, z: u.st.z, power: (tanker ? 2.5 : (u.spec.mass > 20000 ? 1.5 : 1) * how) * Math.min(1, left / 20) });
    }
    if (g.trains) for (const { c } of g.trains.carsOut()) if (c.fire && g.time - (c.fireAt ?? g.time) < 300) out.push({ x: c.p.x, z: c.p.z, power: c.kind === 'tank' ? 2 : c.kind === 'loco' ? 1.5 : 1 });
    for (const F of this.list) if (!F.out && F.k > 0.4) out.push({ x: F.b.x, z: F.b.z, power: 1.2 * F.k, from: F.b });
    return out;
  }

  update(dt) {
    const g = this.game;
    this.acc += dt;
    for (const F of this.list) this.people(F, dt);
    if (this.acc < 1) return;
    const step = this.acc; this.acc = 0;
    const W = g.world, dry = this.dry(), wind = (g.weather && g.weather.wind) || [0, 0], ws = Math.hypot(wind[0], wind[1]);
    // the heat on the houses round each fire
    if (this.list.filter((F) => !F.out).length < MAX) {
      for (const S of this.sources()) {
        const R = 6 + 4 * S.power;
        for (const b of W.buildings.near ? W.buildings.near(S.x, S.z, R + 12) : W.buildings) {
          if (b === S.from || !flammable(b)) continue;
          const d = S.from ? Math.max(0, gapTo(b, S.x, S.z) - Math.max(S.from.hw, S.from.hd)) : gapTo(b, S.x, S.z);
          if (d >= R) continue;
          let k = S.power * (1 - d / R);
          if (ws > 0.5) { const dx = b.x - S.x, dz = b.z - S.z, l = Math.hypot(dx, dz) || 1; k *= 1 + 0.7 * ((dx * wind[0] + dz * wind[1]) / (l * ws)) * Math.min(1, ws / 8); }
          b.heat = (b.heat || 0) + Math.max(0, k) * step * (dry ? 1 : 0.25);
          if (b.heat > ignitionHeat(b, W.T)) this.ignite(b);
        }
      }
    }
    for (let i = this.list.length - 1; i >= 0; i--) this.burn(this.list[i], step, dry);
  }

  /** Set house b alight. */
  ignite(b) {
    if (!flammable(b) || this.list.filter((F) => !F.out).length >= MAX) return null;
    // where the flames come out: windows and the roof, round about
    const n = Math.max(2, Math.min(6, Math.round(b.hw * b.hd / 12)));
    const spots = [];
    for (let i = 0; i < n; i++) {
      const p = fromLocal(b, (Math.random() - 0.5) * b.hw * 1.6, (Math.random() - 0.5) * b.hd * 1.6);
      spots.push({ x: p.x, z: p.z, y: b.y + b.h * (0.55 + Math.random() * 0.45), src: null });
    }
    b.folk ??= b.hw * b.hd >= 9 ? 2 + Math.floor(Math.random() * 4) : 0;
    const F = { b, t: 0, k: 0.12, life: 150 + Math.random() * 120, spots, out: false, outT: 2 + Math.random() * 3, soundT: 0, recruitT: 1, hp0: b.hp };
    b.burning = F;
    this.list.push(F);
    play('fire_crackle', { at: { x: b.x, y: b.y + 2, z: b.z }, ref: 40, vol: 0.8 });
    return F;
  }

  /** A fire's second: it grows (or is beaten down), burns the house, and dies away at the end. */
  burn(F, dt, dry) {
    const g = this.game, b = F.b, fx = g.effects;
    if (F.out) return;
    F.t += dt;
    // people beating at it with water and wet sacks keep it from taking hold
    F.crew = this.crew(F);
    const grow = F.t > F.life ? -0.025 : (dry ? 0.011 : 0.004) * (b.alive ? 1 : 0.5) / (1 + 0.2 * F.crew);
    F.k = Math.min(1, F.k + grow * dt);
    if (F.k <= 0) { this.quench(F, true); return; }
    // the flames: more of them, and bigger, as it takes hold
    const want = Math.max(1, Math.ceil(F.k * F.spots.length));
    F.spots.forEach((s, i) => {
      const y = b.alive ? s.y : b.y + 0.8;
      if (i < want && !s.src) s.src = fx.fireSource(s.x, y, s.z, 0.5, 'black');
      if (s.src) { s.src.size = 0.4 + F.k * (1.2 + Math.min(1, b.hw * b.hd / 60)); s.src.y = y; }
    });
    // it eats the house: blackened, the top falling in, at the end the whole of it
    if (b.alive) {
      const dmg = (F.hp0 || b.hp0) * 0.006 * F.k * dt;
      g.damageBuilding(b, Math.min(55, dmg), new THREE.Vector3(b.x, b.y + b.h * 0.8, b.z), 0);
      scorch(b, Math.min(1, 0.3 + F.k * 0.7));
    } else if (F.life > F.t + 60) F.life = F.t + 60; // a heap of rubble burns down soon
    if (Math.random() < dt * 0.1) g.wildfire.near(b.x, b.z, Math.max(b.hw, b.hd) + 5, 0.15);
    // the roar of it, close by
    F.soundT -= dt;
    const cam = g.camera.position;
    if (F.soundT <= 0 && Math.hypot(cam.x - b.x, cam.z - b.z) < 140) { F.soundT = 5.5; play('building_fire', { at: { x: b.x, y: b.y + b.h, z: b.z }, ref: 40, vol: 0.4 + F.k * 0.6 }); }
    // the townsfolk come to fight it, while it can still be fought
    if ((F.recruitT -= dt) <= 0) { F.recruitT = 1.5; if (F.k < 0.85 && b.alive) this.recruit(F); }
  }

  /** Out: the flames die, it smoulders; what's left is burnt (it won't catch again). */
  quench(F, steam = false) {
    const g = this.game;
    F.out = true; F.k = 0;
    for (const s of F.spots) if (s.src) { s.src.life = s.src.t; s.src = null; }
    if (F.b.burning === F) F.b.burning = null;
    F.b.burnt = true; F.b.heat = 0;
    if (steam && g.effects) { g.effects.smoulder(F.b.x, F.b.z, 40, Math.min(2, F.b.hw / 2)); }
    this.list = this.list.filter((o) => o !== F);
  }

  /** How many are fighting fire F now. */
  crew(F) {
    let n = 0;
    for (const s of this.game.soldiers) if (s.alive && s.mode === 'firefight' && s.fireJob && s.fireJob.F === F) n++;
    return n;
  }

  /** Townsfolk close by come to fight the fire: grown men and women who aren't frightened. */
  recruit(F) {
    const g = this.game, b = F.b;
    let want = Math.min(8, 3 + Math.floor(b.hw * b.hd / 30)) - this.crew(F);
    if (want <= 0) return;
    const cands = [];
    for (const s of g.soldiers) {
      if (!s.civ || !s.alive || s.burning || s.lying || s.supp > 0.8) continue;
      const pe = s.persona;
      if (!pe || pe.age === 'child' || pe.age === 'elder' || pe.temper === 'timid') continue;
      if (!['idle', 'chat', 'watch', 'mob', 'mourn', 'play'].includes(s.mode)) continue;
      const d = gapTo(b, s.x, s.z);
      if (d < 110) cands.push([d, s]);
    }
    cands.sort((a, c) => a[0] - c[0]);
    for (const [, s] of cands) {
      if (want <= 0) break;
      const job = this.post(b);
      if (!job) continue;
      if (s.leaveChat) s.leaveChat();
      s.fireJob = { F, ...job, fetch: 0 };
      s.throwP = 0; s.dest = null;
      s.setMode('firefight');
      if (Math.random() < 0.5) g.civVoice(s, 'fire');
      want--;
    }
  }

  /** Where to stand to throw water on b: a couple of metres out from a wall, and where to fetch
   *  more from (further back). */
  post(b) {
    const g = this.game;
    for (let tries = 0; tries < 8; tries++) {
      const p = edgePoint(b, 2.6), q = fromLocal(b, p.lx + p.ox * 7, p.lz + p.oz * 7);
      if (g.blocked && g.blocked(p.x, p.z, 0.4, { noUnits: true })) continue;
      return { x: p.x, z: p.z, bx: q.x, bz: q.z };
    }
    return null;
  }

  /** A bucket of water thrown on fire F by s: a spray of it, steam, and the fire beaten back. */
  douse(s, F) {
    const g = this.game, fx = g.effects, b = F.b;
    const tx = b.x - s.x, tz = b.z - s.z, l = Math.hypot(tx, tz) || 1;
    if (fx && fx.smoke) {
      for (let i = 0; i < 7; i++) {
        const sp = 4 + Math.random() * 3;
        fx.smoke.spawn({ x: s.x + tx / l * 0.5, y: s.y + 1.5, z: s.z + tz / l * 0.5, vx: tx / l * sp + (Math.random() - 0.5), vy: 2 + Math.random() * 2, vz: tz / l * sp + (Math.random() - 0.5),
          life: 0.7 + Math.random() * 0.5, s0: 0.15, s1: 0.5, color: STEAM, drag: 1.5, rise: -2, spin: 1 });
      }
      for (let i = 0; i < 3; i++) {
        fx.smoke.spawn({ x: s.x + tx / l * 2.6, y: s.y + 1.5 + Math.random() * 1.5, z: s.z + tz / l * 2.6, vx: 0.3, vy: 1.5 + Math.random(), vz: 0.2,
          life: 2.5 + Math.random() * 2, s0: 0.4, s1: 2 + Math.random(), color: STEAM, drag: 0.6, rise: 1.2, spin: 0.3 });
      }
    }
    play('bucket_splash', { at: { x: s.x, y: s.y + 1.5, z: s.z }, ref: 20, vol: 0.8 });
    F.k -= 0.05;
    if (F.k <= 0.02) { F.beaten = true; this.quench(F, true); }
  }

  /** The people inside: they come out one by one as it catches, some of them alight. */
  people(F, dt) {
    const g = this.game, b = F.b;
    if (F.out || !(b.folk > 0) || g.mission && g.mission.noStrays) return;
    if ((F.outT -= dt) > 0) return;
    F.outT = 1.5 + Math.random() * 3;
    // out of the door, or a window if it comes to that (egress.js), some of them alight
    const alight = Math.random() < 0.12 + F.k * 0.45;
    const flee = (s) => { s.threat = { x: b.x, z: b.z }; s.fleeFrom(); s.fleeLeft = 15 + Math.random() * 20; };
    let s = g.egress ? g.egress.leave(b, { x: b.x, z: b.z }, alight ? null : flee, { burning: true }) : null;
    // (no egress, or no way out of it: out of the side that's clear)
    for (let tries = 0; !s && tries < 6; tries++) {
      const p = edgePoint(b, 1.2);
      if (g.blocked(p.x, p.z, 0.4, { noUnits: true })) continue;
      s = g.addCivilian(p.x, p.z, { outfit: g.folkOutfit ? g.folkOutfit() : 'civ' });
      s.heading = Math.atan2(p.x - b.x, p.z - b.z);
      if (!alight) flee(s);
    }
    if (!s) return;
    b.folk--;
    if (alight) this.setAlight(s);
    else g.civVoice(s, Math.random() < 0.5 ? 'fire' : 'scream', true);
  }

  /** A person on fire: running blind, screaming, until they drop and roll (burnt, hurt) or die. */
  setAlight(s) {
    const g = this.game;
    if (!s.alive || s.burning) return;
    const o = s.model;
    g.effects.burn(o, 30, 0.4, 0);
    s.burning = { t: 0, life: 3.5 + Math.random() * 5, fx: g.effects.fires[g.effects.fires.length - 1], zigT: 0 };
    g.civVoice(s, 'scream', true);
  }
}
