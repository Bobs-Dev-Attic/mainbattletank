// The vehicles and infantry on the field, and how the computer drives and fights them: the
// player's wingmen (and the player's own crew at the stations the player isn't manning), and
// the enemy's tanks, fighting vehicles, technicals and infantry. Everyone needs a line of sight
// to see a target; gunners lead and range with the real ballistics, with an error that grows
// with range and with movement.
import * as THREE from 'three';
import { SPECS, createVehicle, drive, aimTurret, gunWorld, hullToWorld } from './vehicle.js';
import { AbramsModel, EnemyTankModel, IfvModel, TruckModel, AvlbModel } from './models.js';
import { CivModel } from './civmodels.js';
import { addLights, hasLights } from './vehiclelights.js';
import { groundHeight, lineOfSight, bridgeLocal } from './terrain.js';
import { Pather, PATH } from './pathing.js';
import { AMMO, superElevation, flightTime } from './ballistics.js';
import { hitBuilding } from './world.js';
import { hazardsNear, WAIT_FOR } from './drivecalls.js';
import { traction, markLife } from './ground.js';
import { play } from './audio.js';
import { moraleSlack } from './climate.js';
import { knownThreats, pickPosition, fireShare, flankPosition } from './tactics.js';
import { angledHeading, needsTurn, boundingPhase, weaveOffset, weavePoint, defilade } from './redtactics.js';
import { aimSlack, gunError, correct, TECH_GUNS, techAimSd, walkIn, gunnerHitChance, IFV_GUN, rangeGuessSd, ifvLaySd, TANK_GUN, tankLaySd, tankLeadSd, acquireTime } from './marksman.js';

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); // (standard normal)
import { standoff, laidOn, breakHeading, openRange, nextFiringSpot, dwellFor, shouldDismount, aheadOfTanks, atgmFor, missileShot } from './vehtactics.js';

let unitSerial = 0; // (each unit's number: which half of its group it bounds with, which way it angles)

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
let uid = 0;

/** Weapons by vehicle kind. */
const ARMS = {
  abrams: { main: 'sabot', reload: 5.5, range: 3000, mg: 'cal50', mgRange: 1200 },
  enemyTank: { main: 'e125', he: 'e125he', reload: 7.5, range: 2200, mg: 'e127', mgRange: 900 },
  ifv: { main: 'e30', burst: 5, reload: 2.6, range: 1600, mg: 'e30', mgRange: 1400 },
  truck: { main: 'e127', burst: 12, reload: 2.2, range: 900, mg: 'e127', mgRange: 900 },
  humvee: { main: 'cal50', burst: 12, reload: 2, range: 1000, mg: 'cal50', mgRange: 1000 },
};
/** A technical's weapon in its bed: the DShK, a twin 23 mm anti-aircraft gun turned on the ground,
 *  or a recoilless rifle that can hurt a tank. */
export const TECHNICALS = {
  hmg: { name: 'Technical', arms: ARMS.truck },
  zu23: { name: 'ZU-23 Technical', arms: { main: 'e23', burst: 10, reload: 2.8, range: 1500, mg: 'e23', mgRange: 1500 } },
  spg9: { name: 'SPG-9 Technical', arms: { main: 'spg9', reload: 10, range: 900, mg: 'e127', mgRange: 0 } },
};
// the paint on a technical: whatever it came in
const TRUCK_PAINT = ['#d9d2bf', '#b8a27a', '#8a3a2a', '#5e6a4a', '#3e5a78', '#9a9488'];

// how wide a track's (or a tyre's) print is, m
const TREAD = { avlb: 0.6, abrams: 0.64, enemyTank: 0.58, ifv: 0.45, truck: 0.3, pickup: 0.25, humvee: 0.3, motorcycle: 0.12, bicycle: 0.06, horsecart: 0.12, wagon: 0.14, boxtruck: 0.3, semi: 0.35 };
const CIVS = new Set(['motorcycle', 'bicycle', 'horsecart', 'wagon', 'humvee', 'pickup', 'boxtruck', 'semi']);
// how much dust each ground throws up behind a vehicle
const DUSTY = { ice: 0, slush: 0, sand: 1.3, packed: 1, road: 0.7, rock: 0.5, gravel: 0.2, grass: 0.25, wetsand: 0, mud: 0 };

export class Unit {
  /** o: { variant (a technical's weapon: 'hmg', 'zu23' or 'spg9'; the enemy's are mixed if not
   *  given), paint }. */
  constructor(game, kind, side, x, z, heading, name, o = {}) {
    this.id = ++uid;
    this.game = game;
    this.kind = kind;
    this.spec = SPECS[kind];
    this.side = side;
    if (kind === 'truck') {
      const r = Math.random();
      this.variant = o.variant || (side === 'red' ? (r < 0.5 ? 'hmg' : r < 0.75 ? 'zu23' : 'spg9') : 'hmg');
      this.paint = o.paint || (side === 'red' ? TRUCK_PAINT[Math.floor(Math.random() * TRUCK_PAINT.length)] : TRUCK_PAINT[0]);
    }
    this.name = name || (this.variant ? TECHNICALS[this.variant].name : this.spec.name);
    this.st = createVehicle(this.spec, x, z, heading, groundHeight);
    this.st.aimYaw = heading;
    if (CIVS.has(kind)) this.civ = { variant: o.variant, paint: o.paint, trailer: o.trailer, armed: !!o.armed };
    this.model = this.civ ? new CivModel(this.spec, kind, o.variant, o.paint, o.trailer, !!o.armed, !!o.riderless) : kind === 'abrams' ? new AbramsModel() : kind === 'enemyTank' ? new EnemyTankModel(this.spec) : kind === 'ifv' ? new IfvModel(this.spec) : kind === 'avlb' ? new AvlbModel(this.spec) : new TruckModel(this.spec, this.variant, this.paint);
    game.world.scene.add(this.model.root);
    if (game.night && hasLights(kind) && (this.civ || side !== 'red')) this.lights = addLights(this.model.root, this.spec); // (lit at night: the traffic and our own trucks; the armies run dark)
    this.hp = this.spec.hp; this.maxHp = this.spec.hp;
    this.alive = true; this.wreckHittable = false;
    this.arms = this.variant ? TECHNICALS[this.variant].arms : ARMS[kind] || ARMS.truck;
    if (kind === 'ifv' && side === 'red') { this.atgm = atgmFor(game.mission && game.mission.theatre); this.atgm.t = 4 + Math.random() * 6; } // (vehtactics.js)
    this.reload = 0; this.burstLeft = 0; this.burstT = 0;
    this.mgT = 0;
    this.input = { throttle: 0, steer: 0, brake: false };
    // AI
    this.ai = { target: null, scanT: Math.random() * 0.6, fireDelay: 0, err: { y: 0, p: 0 }, errT: 0, halt: 0 };
    this.route = null; // [{x, z}] for the enemy, followed in order
    this.routeI = 0;
    this.dest = null; // where the platoon leader sent it {x, z, heading}
    this.holdFire = false;
    this.aiDrives = true; this.aiGuns = kind !== 'avlb'; // (the bridge layer has no gun)
    this.kills = 0;
    this.lastHitBy = null;
    this.dustT = 0;
    this.inert = false; // gunnery-range targets don't move or shoot
    this.model.pose(this.st);
  }

  /** The ground under its wheels: on a bridge's deck if it's up there, the river bed if it's
   *  down under the arches. */
  get ground() { return this._ground ||= (x, z) => groundHeight(x, z, this.st.y); }

  get pos() { return this.st; }

  /** The world position of a point on the hull. */
  world(lx, ly, lz) { return hullToWorld(this.st, lx, ly, lz, {}); }

  update(dt) {
    const g = this.game, st = this.st;
    if (this.lights && !this.alive) { this.lights.parent.remove(this.lights); this.lights = null; }
    if (!this.alive) {
      // a wreck coasts to a stop
      this.input.throttle = 0; this.input.steer = 0; this.input.brake = true;
      if (Math.abs(st.speed) > 0.05 || Math.abs(st.vy) > 0.01 || (st.over && !st.over.done)) drive(st, this.input, dt, this.ground);
      this.rollover(g, st);
      this.model.pose(st);
      return;
    }
    if (!this.inert) {
      this.ai.scanT -= dt;
      if (this.ai.scanT <= 0) { this.ai.scanT = 0.5 + Math.random() * 0.3; if (this.aiGuns) this.scan(); }
      if (this.aiDrives) this.think(dt);
      if (this.aiGuns) this.gunnery(dt);
    }
    // the ground under it (every quarter second): its grip, and the prints the tracks leave
    if ((this.surfT = (this.surfT ?? 0) - dt) <= 0) {
      this.surfT = 0.25;
      this.surf = g.world.surface ? g.world.surface(st.x, st.z) : 'packed';
      const t = traction(this.surf, this.spec.wheeled);
      // in the river: the water drags at the hull, the deeper the more
      this.wet = g.world.water ? g.world.water(st.x, st.z, st.y) : null;
      const d = this.wet ? this.wet.depth : 0;
      st.grip = t.grip * (d > 0.3 ? 0.9 : 1); st.top = t.top * Math.max(0.35, 1 - d * 0.3);
      if (this.wet) this.muddy = 60; // the tracks come out caked: 60 m of muddy prints and clods
    }
    this.wading(g, st, dt);
    this.spray(g, st, dt);
    drive(st, this.input, dt, this.ground);
    this.rollover(g, st);
    this.bumped(g, st, dt);
    this.treads(g, st);
    aimTurret(st, dt);
    st.shake = Math.max(0, (st.shake || 0) - dt * 1.8);
    // the model follows the simulation; the running gear (tracks link by link) only near the camera
    this.model.pose(st);
    const cam = g.camera.position;
    this.model.animate(st, (st.x - cam.x) ** 2 + (st.z - cam.z) ** 2 < 400 * 400);
    this.reload = Math.max(0, this.reload - dt);
    // dust behind the tracks
    const sp = Math.abs(st.speed);
    // exhaust from the rear grille, thicker the harder it works, near the camera only
    if (this.alive && !this.spec.quiet && (st.x - cam.x) ** 2 + (st.z - cam.z) ** 2 < 300 * 300 && !(st.stall > 0)) {
      this.exT = (this.exT || 0) - dt * (1.5 + Math.min(1, sp / 8) * 4);
      if (this.exT <= 0) {
        this.exT = 0.3;
        const p = this.world(0.5, this.spec.height * 0.85, -this.spec.length / 2);
        g.effects.exhaust(p.x, p.y, p.z, -Math.sin(st.heading) * sp * 0.15, -Math.cos(st.heading) * sp * 0.15, Math.min(1, sp / 8));
      }
    }
    const dk = DUSTY[this.surf] ?? 1; // mud and wet sand throw up none
    if (sp > 1.5 && dk > 0) {
      this.dustT -= dt * (sp / 6) * dk;
      if (this.dustT <= 0) {
        this.dustT = 0.12;
        const back = st.speed > 0 ? -this.spec.length / 2 : this.spec.length / 2;
        for (const sx of [1, -1]) {
          const p = this.world(sx * this.spec.wheelX, 0, back);
          g.effects.dust(p.x, p.y, p.z, -Math.sin(st.heading) * st.speed * 0.2, -Math.cos(st.heading) * st.speed * 0.2, 0.7 + sp / 12);
        }
      }
    }
  }

  /** Gone over: out of action from the moment it tips (game.js), and the crash as it lands on its
   *  side. */
  rollover(g, st) {
    if (!st.over) return;
    if (this.alive && g.overturned) g.overturned(this);
    if (st.over.landed) {
      st.over.landed = false;
      const p = this.world(0, this.spec.height * 0.5, 0);
      for (let k = -1; k <= 1; k++) {
        const q = this.world(st.over.side * -this.spec.width * 0.5, 0, k * this.spec.length * 0.35);
        g.effects.dust(q.x, q.y, q.z, 0, 0, 2.2);
      }
      play('vehicle_rollover', { at: p, ref: 60, vol: 1 });
      if (this === g.player) { g.crew.shake = 1.4; g.vibrate?.([200, 60, 120]); }
    }
  }

  /** Driven into a face too high to climb (drive() stops it): the jolt; and for a computer
   *  driver, backing off and round it if it keeps on pressing. */
  bumped(g, st, dt) {
    this.ai.press = Math.max(0, (this.ai.press || 0) + (st.blocked ? dt * 8 : -dt));
    if (st.blocked > 1 && (g.time - (this.bumpAt ?? -9)) > 0.6) {
      this.bumpAt = g.time;
      const p = this.world(0, 1, Math.sign(st.speed || 1) * -this.spec.length / 2);
      play('crush', { at: p, ref: 40, vol: Math.min(1, st.blocked / 10) });
      if (this === g.player) {
        g.crew.shake = Math.max(g.crew.shake, Math.min(1, st.blocked / 8));
        if (g.time - (this.saidBlocked ?? -99) > 8) { this.saidBlocked = g.time; g.report("DRIVER: CAN'T CLIMB THAT! BACK OFF!", 'vo_cant_climb'); }
      }
    }
  }

  /** Through the river or a stream: the bow wave and spray off both tracks, the splashing; and
   *  coming out, mud flung off the tracks until it's worn off. */
  wading(g, st, dt) {
    const sp = Math.abs(st.speed) + Math.abs(st.yawRate) * 2;
    const cam = g.camera.position, d2 = (st.x - cam.x) ** 2 + (st.z - cam.z) ** 2;
    const vx = Math.sin(st.heading) * st.speed, vz = Math.cos(st.heading) * st.speed;
    if (this.muddy > 0) this.muddy -= Math.abs(st.speed) * dt;
    if (d2 > 500 * 500 || sp < 0.4) return;
    const fwd = st.speed >= 0 ? 1 : -1, half = this.spec.length / 2;
    if (this.wet) {
      const W = this.wet, size = Math.min(1.6, 0.3 + W.depth * 0.45 + sp / 8);
      if ((this.splashT = (this.splashT ?? 0) - dt * (0.6 + sp / 4)) <= 0) {
        this.splashT = 0.1;
        for (const sx of [1, -1]) {
          for (const z of [fwd * half * 0.85, 0]) {
            const p = this.world(sx * this.spec.wheelX, 0, z);
            g.effects.splash(p.x, W.level, p.z, vx, vz, z ? size : size * 0.6);
          }
        }
      }
      if (d2 < 250 * 250 && (this.sloshT = (this.sloshT ?? 0) - dt) <= 0) {
        this.sloshT = 0.55 + Math.random() * 0.3;
        play('water_splash', { at: { x: st.x, y: W.level, z: st.z }, ref: 20, vol: Math.min(1, 0.25 + sp / 8) * Math.min(1, W.depth * 2) });
      }
    } else if (this.muddy > 0 && Math.abs(st.speed) > 2.5 && Math.random() < dt * Math.abs(st.speed) * 0.5) {
      const sx = Math.random() < 0.5 ? 1 : -1, p = this.world(sx * this.spec.wheelX, 0, -fwd * half);
      g.effects.clods(p.x, p.y, p.z, -vx * 0.3, -vz * 0.3, 2);
    }
  }

  /** Mud, snow or slush thrown off the tracks: harder the faster it goes or the harder it spins
   *  on the spot (a pivot turn, or a bogged track clawing at the ground). */
  spray(g, st, dt) {
    const kind = this.surf;
    if (!(kind === 'mud' || kind === 'snow' || kind === 'slush') || this.wet || !this.alive || this.spec.quiet) return;
    const power = Math.min(1, Math.abs(st.speed) / 9 + Math.abs(st.yawRate) * 0.9);
    if (power < 0.15) return;
    const cam = g.camera.position;
    if ((st.x - cam.x) ** 2 + (st.z - cam.z) ** 2 > 220 * 220) return;
    this.sprayT = (this.sprayT ?? 0) - dt * (1 + power * 4);
    if (this.sprayT > 0) return;
    this.sprayT = 0.2;
    const ch = Math.cos(st.heading), sh = Math.sin(st.heading), wx = this.spec.wheelX, half = this.spec.length / 2;
    const fx = Math.sin(st.heading), fz = Math.cos(st.heading);
    const yaw = st.yawRate || 0;
    for (const sx of [1, -1]) {
      // each track throws its muck backwards off the sprocket; in a pivot, one track runs forward
      // and one back, so it's thrown out to the side and back
      const trk = st.speed + sx * -yaw * wx, dir = trk >= 0 ? -1 : 1;
      const px = st.x + sx * wx * ch + dir * half * 0.85 * fx, pz = st.z - sx * wx * sh + dir * half * 0.85 * fz;
      const k = Math.min(1, Math.abs(trk) / 6 + 0.1) * power;
      g.effects.spray(px, groundHeight(px, pz), pz, dir * fx * (2 + 6 * k) + sx * ch * 1.5, dir * fz * (2 + 6 * k) - sx * sh * 1.5, kind, k);
    }
  }

  /** Lay the prints of both tracks (or the tyres) behind it, a strip each 1.2 m run. */
  treads(g, st) {
    const T = g.tracks;
    if (!T) return;
    const ch = Math.cos(st.heading), sh = Math.sin(st.heading), wx = this.spec.wheelX;
    const cam = g.camera.position, near = (st.x - cam.x) ** 2 + (st.z - cam.z) ** 2 < 900 * 900;
    this.tread ||= [null, null];
    for (let k = 0; k < 2; k++) {
      const sx = k ? wx : -wx, x = st.x + sx * ch, z = st.z - sx * sh;
      const l = this.tread[k];
      if (!l) { this.tread[k] = { x, z }; continue; }
      const d2 = (x - l.x) ** 2 + (z - l.z) ** 2;
      if (d2 < 1.44) continue;
      const kind = this.muddy > 0 ? 'mud' : this.surf;
      if (d2 < 25 && near && !(this.wet && this.wet.depth > 0.4)) T.lay(l.x, l.z, x, z, TREAD[this.kind] || 0.6, kind, markLife(kind, (g.weather && g.weather.dust) || 0));
      l.x = x; l.z = z;
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Seeing

  canSee(tx, ty, tz) {
    const st = this.st;
    if (this.game.smoke && this.game.smoke.blocks(st.x, st.z, tx, tz)) return false; // a smoke screen
    const ey = st.y + this.spec.height + 0.3;
    if (!lineOfSight(st.x, ey, st.z, tx, ty, tz)) return false;
    // a house or a compound wall in the way: no shooting into the brickwork at what's behind it
    const B = this.game.world && this.game.world.buildings;
    return !(B && B.masks && B.masks({ x: st.x, y: ey, z: st.z }, { x: tx, y: ty, z: tz }));
  }

  /** Choose a target: the nearest threat in sight and in range. */
  scan() {
    const g = this.game, st = this.st;
    let best = null, bestScore = Infinity;
    const range = this.atgm && this.atgm.left > 0 ? Math.max(this.arms.range, this.atgm.range) : this.arms.range;
    for (const u of g.units) {
      if (!u.alive || u.side === this.side || u.side === 'civ' || u.surrendered || u.inert && this.side === 'red') continue;
      const d = Math.hypot(u.st.x - st.x, u.st.z - st.z);
      if (d > range || !g.seen(u, d, this.side, range)) continue;
      // threats first: tanks, then fighting vehicles
      const w = u.kind === 'abrams' || u.kind === 'enemyTank' ? 1 : u.kind === 'ifv' ? 1.3 : 1.8;
      let score = d * w;
      if (this.side === 'blue' && g.squad) score *= fireShare(this, u, g); // each its own target, in its own sector
      if (score < bestScore && this.canSee(u.st.x, u.st.y + 1.6, u.st.z)) { best = u; bestScore = score; }
    }
    // helicopters (our side shoots at the enemy's)
    if (this.side === 'blue') for (const u of g.hinds) {
      if (!u.alive) continue;
      const d = Math.hypot(u.st.x - st.x, u.st.z - st.z);
      if (d > range || !g.seen(u, d, this.side, range)) continue;
      if (d * 0.8 < bestScore && this.canSee(u.st.x, u.st.y + 1.5, u.st.z)) { best = u; bestScore = d * 0.8; }
    }
    // infantry, for the guns that suit them
    for (const s of g.soldiers) {
      if (!s.alive || s.side === this.side || s.civ || s.surrendered) continue;
      if (s.perch && s.hiding) continue; // back from the roof's edge: not to be seen from the street
      const d = Math.hypot(s.x - st.x, s.z - st.z);
      if (d > Math.min(range, 1100) || !g.seen(s, d, this.side, Math.min(range, 1100))) continue;
      const score = d * (s.rpg ? 1.1 : 2.2);
      if (score < bestScore && this.canSee(s.cx, s.cy + 0.35, s.cz)) { best = s; bestScore = score; }
    }
    if (this.ai.forced && this.ai.forced.alive) best = this.ai.forced; // a designated target
    if (best !== this.ai.target) {
      this.ai.target = best;
      this.ai.fireDelay = this.side === 'blue' ? 2.5 + Math.random() * 1.5 : this.tankGunOn() ? acquireTime(aimSlack(g.difficulty)) : 2 + Math.random() * 2.5; // (a T-72 crew: marksman.js)
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Driving

  /** Would this vehicle be stopped, or hurt, at (x, z)? A barrier, a boulder, a wall or house it can't
   *  go through (a tank ploughs through houses, but a wingman keeps out of them), or ground too
   *  steep to climb. */
  blockedAt(x, z, r) {
    const g = this.game, w = g.world, tank = this.kind === 'abrams' || this.kind === 'enemyTank';
    if (this.side === 'blue' && g.mines && g.mines.blocked(x, z, r)) return true; // the platoon knows the minefields
    const b = hitBuilding(w.buildings, x, z, r);
    if (b && (b.barrier || b.big || !tank || this.side === 'blue')) return true;
    if (!tank && g.phys && g.phys.solidAt(x, z, r, { vehicle: true })) return true;
    for (const p of w.propsNear(x, z, r + 3)) {
      if (p.kind !== 'rock' || !p.solid || p.state === 'flat') continue;
      const q = p.solid;
      if (Math.hypot(q.x - x, q.z - z) < q.r + r && q.r > 0.5) return true;
    }
    // ground too steep to climb: a rise of more than 1.8 m over the last 4 m toward the point
    const dx = x - this.st.x, dz = z - this.st.z, dd = Math.hypot(dx, dz) || 1;
    return groundHeight(x, z) - groundHeight(x - dx / dd * 4, z - dz / dd * 4) > 1.8;
  }

  /** Inputs to drive toward a point; returns the distance left. planned: the point is on a route
   *  the planner has already cleared (pathing.js), so no feeling ahead for walls and barriers,
   *  which would only shy it away from the gap it's making for. */
  steerTo(x, z, speed, arrive = 8, planned = false, careful = false) {
    const st = this.st;
    const dx = x - st.x, dz = z - st.z;
    const d = Math.hypot(dx, dz);
    let want = Math.atan2(dx, dz);
    // feel ahead for what is in the way (buildings, barriers, boulders, a face too steep to climb)
    // and go round it: the way it is turning is kept for a moment so it doesn't dither
    const probe = 12 + Math.abs(st.speed) * 1.5, hw = this.spec.width * 0.6;
    // ours also mind what the route planner doesn't know about: the poles and the street lights,
    // the trees and wrecks, people, our own men, animals, a train (drivecalls.js), even on a route
    const g = this.game, ai = this.ai;
    const hz = this.side === 'blue' ? hazardsNear(g, st.x, st.z, probe + 8, this) : null;
    const hazardAlong = (ang) => {
      if (!hz) return null;
      const h = st.heading + ang;
      for (const f of [0.25, 0.4, 0.55, 0.7, 0.85, 1]) { const k = hz(st.x + Math.sin(h) * probe * f, st.z + Math.cos(h) * probe * f, hw); if (k) return k; }
      return null;
    };
    const clearAlong = (ang) => {
      const h = st.heading + ang;
      // (on a route the straight way is the planner's and clear of those; a swerve off it isn't)
      if (!planned || ang !== 0) for (const f of [0.4, 0.7, 1]) if (this.blockedAt(st.x + Math.sin(h) * probe * f, st.z + Math.cos(h) * probe * f, hw)) return false;
      return !hazardAlong(ang);
    };
    ai.dodgeT = Math.max(0, (ai.dodgeT || 0) - 1 / 30);
    let caution = 1, hold = false;
    const ahead = Math.abs(st.speed) > 0.3 || speed > 0 ? hazardAlong(0) : null;
    if ((!planned || ahead) && !clearAlong(0)) {
      if (!ai.dodgeT) {
        // the side that is nearer the way we want to go, if it's clear
        const pref = Math.sign(wrap(want - st.heading)) || (Math.random() < 0.5 ? -1 : 1);
        ai.dodge = 0;
        for (const ang of [0.5, 0.9, 1.3, 1.7]) {
          if (clearAlong(pref * ang)) { ai.dodge = pref * ang; break; }
          if (clearAlong(-pref * ang)) { ai.dodge = -pref * ang; break; }
        }
        if (!ai.dodge) {
          // no way round: wait for people, animals or a train to go by; push past anything else
          hold = !!ahead && WAIT_FOR.has(ahead);
          ai.dodge = hold ? 0 : pref * 1.7;
        }
        ai.dodgeT = hold ? 0.3 : 1;
        ai.holdFor = hold ? ahead : null;
      }
      want = st.heading + ai.dodge;
      caution = ai.holdFor ? 0 : 0.5;
      hold = !!ai.holdFor;
    } else {
      ai.holdFor = null;
      if (ai.dodgeT > 0 && ai.dodge) {
        // past it: keep the turn a moment longer so the hull's corner clears it
        if (!clearAlong(wrap(want - st.heading))) want = st.heading + ai.dodge * 0.6;
      }
    }
    // keep clear of the others, wrecks too: look a few seconds ahead at where each is going, steer
    // away from a near miss and ease off behind one in front; meeting head on, both bear the same
    // way (each to its own side) and pass
    let give = 1;
    const sh = Math.sin(st.heading), ch = Math.cos(st.heading), vx = sh * st.speed, vz = ch * st.speed;
    for (const u of this.game.units) {
      if (u === this || !u.st) continue;
      const ux = u.st.x - st.x, uz = u.st.z - st.z, ud = Math.hypot(ux, uz);
      if (ud > 55 || ud < 0.1) continue;
      const R = (this.spec.length + (u.spec ? u.spec.length : 6)) * 0.5 + 2.5;
      const sp = u.alive ? u.st.speed : 0, ovx = Math.sin(u.st.heading) * sp, ovz = Math.cos(u.st.heading) * sp;
      const rvx = ovx - vx, rvz = ovz - vz, rv2 = rvx * rvx + rvz * rvz;
      const tc = rv2 > 0.01 ? clamp(-(ux * rvx + uz * rvz) / rv2, 0, 5) : 0;
      const miss = Math.hypot(ux + rvx * tc, uz + rvz * tc), ahead = (ux * sh + uz * ch) / ud;
      if (miss > R || ahead < -0.2) continue;
      const urg = (1 - miss / R) * clamp(1.2 - tc / 5, 0.2, 1);
      const headOn = ahead > 0.6 && Math.cos(u.st.heading - st.heading) < -0.5 && sp > 0.5;
      const side = ux * ch - uz * sh; // which side of our line it's on
      want += (headOn ? 0.55 : -Math.sign(side || 1) * 0.8) * urg; // (want grows toward +side: away is minus)
      // (behind a wreck it creeps on, turning away, or it would wait there for good)
      if (ahead > 0.3) give = Math.min(give, clamp((ud - R * 0.8) / (R * 1.5), 0, 1) + (headOn ? 0.3 : 0) + (u.alive ? 0 : 0.35));
    }
    const err = wrap(want - st.heading);
    this.input.steer = clamp(-err * 2.2, -1, 1);
    const slow = d < arrive * 3 ? clamp(d / (arrive * 3), 0.15, 1) : 1;
    // careful (lining up on a bridge): hardly creeping until the nose is square to the way on
    const square = careful ? clamp(1 - Math.abs(err) / 0.35, 0.05, 1) : 1;
    // a tank pivots toward a point behind it; a wheeled vehicle has to roll to turn, so it drives
    // round in a U-turn (backing off, turning, if it runs into something on the way)
    const turnIn = this.spec.wheeled && Math.abs(err) > 1 ? Math.max(0.25, speed) * give * caution : 0;
    this.input.throttle = d < arrive ? 0 : Math.max(turnIn, speed * slow * caution * give * square * clamp(1 - Math.abs(err) / 1.4, 0, 1));
    this.input.brake = d < arrive || hold;
    if (hold) this.input.throttle = 0;
    return d;
  }

  /** Where to steer for dest: dest itself when the way there is clear, or else the next point of a
   *  route planned round what's in the way (pathing.js). Returns { x, z, goal, through, wait }:
   *  goal is dest moved off anything it can't stand on; through, a point to drive on past; wait,
   *  hold short of a bridge another vehicle is on, coming the other way. */
  nav(dest, dt) {
    const g = this.game, st = this.st, ai = this.ai;
    const P = g.pather ||= new Pather(g);
    if (P.at !== g.time) { P.at = g.time; P.tick(); }
    // the goal: dest, or the nearest spot a vehicle can stand if dest is in a house or the river
    if (!ai.goal || Math.hypot(ai.goal.dx - dest.x, ai.goal.dz - dest.z) > 3) {
      const f = P.nearestFree(dest.x, dest.z, 6) || dest;
      ai.goal = { x: f.x, z: f.z, dx: dest.x, dz: dest.z };
    }
    const goal = ai.goal, d = Math.hypot(goal.x - st.x, goal.z - st.z);
    const plain = { x: goal.x, z: goal.z, goal };
    if (d < 15) { ai.route = null; return plain; }
    // now and then: is the straight way clear? and can we cut past the route's next point?
    let R = ai.route;
    if ((ai.lineT = (ai.lineT ?? 0) - dt) <= 0) {
      ai.lineT = 0.7 + Math.random() * 0.3;
      ai.lineOk = d < PATH.straight && P.clearLine(st.x, st.z, goal.x, goal.z);
      if (R && R.pts.length > 1 && !R.pts[0].bridge && P.clearLine(st.x, st.z, R.pts[1].x, R.pts[1].z)) R.pts.shift();
    }
    if (ai.lineOk) { ai.route = null; return plain; }
    const stale = R && (Math.hypot(R.gx - goal.x, R.gz - goal.z) > 20 || (g.time > R.until && !R.pts.some((q) => q.bridge))); // (not halfway over a bridge)
    if ((!R || stale) && P.budget > 0 && g.time - (ai.planAt ?? -9) > 1.5) {
      P.budget--; ai.planAt = g.time;
      // (a tank of ours: if there's no way round, through walls and houses rather than not at all)
      const p = P.plan(st.x, st.z, goal.x, goal.z, this.kind === 'abrams');
      R = ai.route = p && p.pts.length ? { pts: p.pts, gx: goal.x, gz: goal.z, until: g.time + (p.found ? 14 : 4) } : null;
      if (p && p.forced && this !== g.player && g.time - (ai.forcedSaid ?? -99) > 45) {
        ai.forcedSaid = g.time;
        g.net.wing(this, 'through');
      }
    }
    if (!R) return plain;
    while (R.pts.length > 1 && Math.hypot(R.pts[0].x - st.x, R.pts[0].z - st.z) < (R.pts[0].bridge ? 3 : 7)) R.pts.shift();
    const n = R.pts[0];
    if (R.pts.length === 1 && Math.hypot(n.x - goal.x, n.z - goal.z) < 1) return plain;
    // a bridge is one way at a time: hold short while another vehicle on it comes the other way
    if (n.bridge) {
      // only ever onto a ramp along its middle line: off it (hung up short of the ramp, or nudged
      // aside), plan the way afresh, which lines it up again
      const q = bridgeLocal(n.bridge, st.x, st.z), to = bridgeLocal(n.bridge, n.x, n.z);
      if (Math.sign(q.s) !== Math.sign(to.s) || Math.abs(q.s) < Math.abs(to.s) - 8) {
        if (Math.abs(q.t) > n.bridge.width / 2 - 1.5 && Math.abs(q.s) < P.rampEnd(n.bridge, Math.sign(q.s) || 1) + 12) {
          if (g.time - (ai.planAt ?? -9) > 1.5) { ai.route = null; ai.planAt = -9; }
          return { x: n.x, z: n.z, goal, wait: true };
        }
      }
      const b = n.bridge, me = bridgeLocal(b, st.x, st.z), dir = -Math.sign(me.s);
      if (Math.abs(me.s) > b.half + 6) {
        for (const u of g.units) {
          if (u === this || !u.alive) continue;
          const q = bridgeLocal(b, u.st.x, u.st.z);
          if (Math.abs(q.t) > b.width || Math.abs(q.s) > b.half + 8) continue;
          const along = (Math.sin(u.st.heading) * b.dx + Math.cos(u.st.heading) * b.dz) * u.st.speed;
          if (along * dir < 1) return { x: n.x, z: n.z, goal, wait: true };
        }
      }
    }
    return { x: n.x, z: n.z, goal, through: true, bridge: !!n.bridge || (R.pts[1] && !!R.pts[1].bridge) };
  }

  face(heading) {
    const err = wrap(heading - this.st.heading);
    this.input.throttle = 0;
    this.input.steer = Math.abs(err) > 0.08 ? clamp(-err * 2, -1, 1) : 0;
    this.input.brake = false;
  }

  /** Back up to (x, z) with the front kept toward where it came from (the front armour to the
   *  enemy). Reversing, a tank steers as a car does. The distance left. */
  reverseTo(x, z, speed = 0.5) {
    const st = this.st, d = Math.hypot(x - st.x, z - st.z);
    const err = wrap(Math.atan2(st.x - x, st.z - z) - st.heading);
    this.input.throttle = Math.abs(err) < 0.6 ? -speed : -speed * 0.35;
    this.input.steer = Math.abs(err) > 0.05 ? clamp((st.speed < -0.3 ? err : -err) * 2, -1, 1) : 0;
    this.input.brake = false;
    return d;
  }

  /** The wingman's fighting tactics (tactics.js). True while they have the wheel. */
  tactics(dt) {
    const g = this.game, ai = this.ai;
    if (this.kind !== 'abrams' || this === g.player || this.holdFire || !g.squad) { ai.pos = null; ai.halt = 0; return false; }
    ai.tacT = (ai.tacT || 0) - dt; ai.haltCool = (ai.haltCool || 0) - dt;
    const anchor = this.dest || (ai.anchor ||= { x: this.st.x, z: this.st.z });
    if (this.dest) ai.anchor = null;
    const t = ai.target && ai.target.alive && ai.target.st ? ai.target : null;
    // a missile coming in: smoke between us and its gunner (it blinds him, and the missile goes
    // wide), and the gun onto him
    const mi = this.missileIn;
    if (mi && !mi.guide.lost && mi.guide.by.alive && g.combat.rounds.includes(mi)) {
      const L = mi.guide.by;
      this.missileIn = null;
      if (this.canSee(L.st.x, L.st.y + 1.2, L.st.z)) { ai.target = L; ai.fireDelay = Math.min(ai.fireDelay, 1); }
      if ((this.smokeLeft ??= 2) > 0 && g.time - (ai.smokeAt ?? -99) > 8 && Math.random() < 0.8) {
        g.smoke.launch(this.st.x, this.st.z, Math.atan2(L.st.x - this.st.x, L.st.z - this.st.z));
        this.smokeLeft--; ai.smokeAt = g.time;
        g.net.wing(this, 'smoke');
      }
    } else if (mi) this.missileIn = null;
    // hurt and under fire: pop smoke between us and the enemy, and back away behind it
    if (t && !ai.pos && this.hp < this.maxHp * 0.55 && (this.smokeLeft ??= 2) > 0 && g.time - (ai.smokeAt ?? -99) > 25) {
      const bearing = Math.atan2(t.st.x - this.st.x, t.st.z - this.st.z);
      g.smoke.launch(this.st.x, this.st.z, bearing);
      this.smokeLeft--; ai.smokeAt = g.time;
      const back = bearing + Math.PI;
      if (!this.blockedAt(this.st.x + Math.sin(back) * 60, this.st.z + Math.cos(back) * 60, this.spec.width * 0.6)) {
        ai.pos = { x: this.st.x + Math.sin(back) * 60, z: this.st.z + Math.cos(back) * 60, for: t, until: g.time + 10 };
      }
      g.net.wing(this, 'smoke');
      return true;
    }
    // on the way to a firing position
    if (ai.pos) {
      if (!ai.pos.for.alive || g.time > ai.pos.until) ai.pos = null;
      else {
        const d = this.steerTo(ai.pos.x, ai.pos.z, 0.6, 4);
        if (d < 5) { ai.halt = 4 + Math.random() * 3; ai.shots = 0; ai.pos = null; }
        return true;
      }
    }
    // stopped to fire: the nose toward the threat, a little off square
    if (ai.halt > 0) {
      ai.halt -= dt;
      const tgt = t || (knownThreats(this, this.arms.range)[0] || {}).unit;
      if (!tgt || !tgt.alive) { ai.halt = 0; return false; }
      const bearing = Math.atan2(tgt.st.x - this.st.x, tgt.st.z - this.st.z);
      this.face(bearing + (ai.obl ??= (Math.random() < 0.5 ? -0.3 : 0.3)));
      this.input.brake = Math.abs(this.st.speed) > 0.5;
      if (ai.halt <= 0) ai.haltCool = 7;
      return true;
    }
    if (t) {
      if (this.tryFlank(t)) return true;
      // two rounds from one place and it's time to move
      if ((ai.shots || 0) >= 2 && ai.tacT <= 0) {
        const th = { unit: t, x: t.st.x, y: t.st.y + t.spec.height * 0.6, z: t.st.z, d: Math.hypot(t.st.x - this.st.x, t.st.z - this.st.z) };
        const p = pickPosition(this, th, anchor, { minMove: 25, spin: Math.random() });
        ai.shots = 0; ai.tacT = 5;
        if (p) { ai.pos = { ...p, for: t, until: g.time + 14 }; return true; }
      }
      // about to fire: stop for it
      if (ai.fireDelay < 1.5 && ai.haltCool <= 0 && (t.kind === 'enemyTank' || t.kind === 'ifv')) { ai.halt = 3 + Math.random() * 2; ai.obl = null; }
      return false;
    }
    // a threat the platoon knows of that we can't see: find somewhere with a line to it
    if (ai.tacT <= 0) {
      ai.tacT = 3;
      const th = knownThreats(this, this.arms.range)[0];
      if (th && !this.canSee(th.x, th.y, th.z)) {
        // nothing close: look further out (over the next rise, round the next house) rather than
        // sit blind while the rest of the platoon fights
        // (for armour only: a technical isn't worth leaving the column for)
        const armour = th.unit.kind === 'enemyTank' || th.unit.kind === 'ifv';
        const p = pickPosition(this, th, anchor, { spin: Math.random() }) || (armour ? pickPosition(this, th, anchor, { spin: Math.random(), maxFrom: 220, rings: [100, 140, 180] }) : null);
        if (p) { ai.pos = { ...p, for: th.unit, until: g.time + (Math.hypot(p.x - this.st.x, p.z - this.st.z) > 90 ? 35 : 18) }; return true; }
      }
    }
    return false;
  }

  /** Bounding overwatch (redtactics.js): enemy armour in contact, with others of its kind close
   *  by, moves by halves. 'move' while its half bounds forward, 'watch' while it halts to cover
   *  the other; null alone, out of contact or off its route. */
  bounding() {
    if (!this.route || this.routeI >= this.route.length || (this.kind !== 'enemyTank' && this.kind !== 'ifv')) return null;
    const group = [];
    for (const u of this.game.units) {
      if (!u.alive || u.side !== this.side || (u.kind !== 'enemyTank' && u.kind !== 'ifv') || u.retreat || u.surrendered) continue;
      if (u !== this && Math.hypot(u.st.x - this.st.x, u.st.z - this.st.z) > 250) continue;
      u.ai.uid ??= unitSerial++;
      group.push(u);
    }
    if (group.length < 2 || !group.some((u) => u.ai.target && u.ai.target.alive && !u.holdFire)) return null;
    group.sort((a, b) => a.ai.uid - b.ai.uid);
    return boundingPhase(group.indexOf(this) % 2, this.game.time);
  }

  /** Fire and manoeuvre: with three or more tanks in the platoon and an enemy vehicle holding its
   *  ground against us, the outermost wingman leaves the rest to hold him with fire and swings
   *  round to take him in the flank (one at a time, and not in among the houses). */
  tryFlank(t) {
    const g = this.game, ai = this.ai, sq = g.squad, L = g.player;
    if (!sq || !L || !L.st || (t.kind !== 'enemyTank' && t.kind !== 'ifv') || Math.abs(t.st.speed) > 2) return false;
    // the platoon has been at him a while (whichever of us), and he's still there
    const since = (sq.firstEngaged ||= new WeakMap()).get(t);
    if (since === undefined) { sq.firstEngaged.set(t, g.time); return false; }
    if (g.time - since < 8 || g.time - (sq.flankAt ?? -99) < 60) return false;
    const d = Math.hypot(t.st.x - this.st.x, t.st.z - this.st.z);
    if (d < 400) return false;
    const tanks = sq.tanks().filter((u) => u.alive);
    if (tanks.length < 3) return false;
    const h = L.st.heading, rx = -Math.cos(h), rz = Math.sin(h);
    const lat = (u) => (u.st.x - L.st.x) * rx + (u.st.z - L.st.z) * rz;
    const outer = tanks.filter((u) => u !== L && !u.holdFire).sort((a, b) => Math.abs(lat(b)) - Math.abs(lat(a)))[0];
    if (outer !== this) return false;
    const B = g.world && g.world.buildings;
    if (B && B.near && B.near(this.st.x, this.st.z, 120).some((b) => b.alive)) return false;
    sq.flankAt = g.time; // (tried: not again for a minute, whether or not there was a way round)
    const p = flankPosition(this, t, Math.sign(lat(this)) || 1);
    if (!p) return false;
    ai.pos = { ...p, for: t, until: g.time + 60 }; ai.halt = 0; ai.shots = 0;
    g.net.wing(this, 'flank');
    return true;
  }

  /** Hung up on a corner, a wall, a wreck (no headway in two and a half seconds with the throttle
   *  open): back off, turning, and plan the way afresh. True when it gave up. */
  unstick() {
    const g = this.game, ai = this.ai, st = this.st;
    const mark = (ai.mark ||= { x: st.x, z: st.z, t: g.time });
    if (this.input.throttle < 0.3 || Math.hypot(st.x - mark.x, st.z - mark.z) > 4) { mark.x = st.x; mark.z = st.z; mark.t = g.time; return false; }
    if (g.time - mark.t < 2.5) return false;
    mark.t = g.time; ai.backT = 2; ai.backSteer = Math.random() < 0.5 ? -1 : 1; ai.route = null; ai.planAt = -9; ai.lineT = 0;
    return true;
  }

  /** The nearest of our tanks (an enemy's view: the blue side's) within r, or null; d with it. */
  nearestTank(r) {
    let best = null, bd = r;
    for (const u of this.game.units) {
      if (!u.alive || u.side === this.side || u.kind !== 'abrams' || !u.st) continue;
      const d = Math.hypot(u.st.x - this.st.x, u.st.z - this.st.z);
      if (d < bd) { bd = d; best = u; }
    }
    return best && { u: best, d: bd };
  }

  /** A technical's hit and run (vehtactics.js): stands off from the tanks, fires a few seconds
   *  from a spot and drives on to the next, round their flank, and swerves when a tank's gun
   *  comes onto it. True when it has the wheel (the route waits). */
  vehTactics(dt, t) {
    const g = this.game, ai = this.ai, st = this.st, v = this.variant;
    const [near, far] = standoff(v);
    const foe = this.nearestTank(far + 500);
    const H = (ai.hr ||= { state: 'fire', t: 0, spot: null, breakT: 0, cool: 0, lookT: 0 });
    H.cool -= dt; H.lookT -= dt;
    if (!foe && !(t && t.alive && !this.holdFire)) { H.state = 'fire'; H.t = 0; return false; }
    // the gun's on us: swerve away across the line of fire, flat out
    if (H.lookT <= 0 && H.cool <= 0 && foe) {
      H.lookT = 0.4;
      const gw = gunWorld(foe.u.st);
      H.seen = foe.d < 2400 && this.canSee(foe.u.st.x, foe.u.st.y + 2, foe.u.st.z); // (the tank could see us too)
      if (H.seen && laidOn(foe.u.st.x, foe.u.st.z, gw.yaw, st.x, st.z)) {
        H.state = 'break'; H.breakT = 2.5 + Math.random() * 1.5; H.cool = 9; H.head = breakHeading(st.x, st.z, st.heading, foe.u.st.x, foe.u.st.z);
        H.spot = null;
      }
    }
    if (H.state === 'break') {
      H.breakT -= dt;
      const bx = st.x + Math.sin(H.head) * 60, bz = st.z + Math.cos(H.head) * 60;
      this.steerTo(bx, bz, 1, 2);
      if (H.breakT <= 0) { H.state = g.time - (H.seenT ?? -99) < 12 ? 'move' : 'fire'; H.t = 0; H.spot = null; }
      return true;
    }
    // in a fight now, or a few seconds ago: else it keeps to its route, which brings it on
    if (t && t.alive && !this.holdFire) H.seenT = g.time;
    const recent = g.time - (H.seenT ?? -99) < 12;
    const tgt = foe ? foe.u.st : t && t.st ? t.st : t ? { x: t.x, z: t.z, heading: 0 } : null;
    if (!tgt) return false;
    const d = Math.hypot(tgt.x - st.x, tgt.z - st.z);
    // too close to a tank, and in its sight: open the range, firing on the way (the guns don't
    // stop for the drive); in among the houses, out of its sight, close in is where it wants to be
    if (foe && foe.d < near * 0.85 && H.seen && H.state !== 'open') { H.state = 'open'; H.spot = openRange(st.x, st.z, foe.u.st, v); }
    if (H.state === 'open' || H.state === 'move') {
      // the next spot: in the band, round the flank; but somewhere it can stand (not in a house)
      if (!H.spot || this.blockedAt(H.spot.x, H.spot.z, this.spec.width * 0.6)) {
        let p = null;
        for (let k = 0; k < 4 && !p; k++) {
          const q = nextFiringSpot(st.x, st.z, { x: tgt.x, z: tgt.z, heading: tgt.heading ?? 0 }, v, Math.random(), 0.25 + k * 0.15);
          if (!this.blockedAt(q.x, q.z, this.spec.width * 0.6)) p = q;
        }
        H.spot = p || { x: st.x + Math.sin(st.heading) * 40, z: st.z + Math.cos(st.heading) * 40 };
        H.by = g.time + 25;
      }
      // flat out, by the streets in a town (pathing.js), and weaving across the open: the
      // gunner's lead is never right
      const go = this.nav(H.spot, dt), left = Math.hypot(go.goal.x - st.x, go.goal.z - st.z);
      let gx = go.x, gz = go.z;
      if (!go.through && left > 70) { ai.uid ??= unitSerial++; const q = weavePoint(st.x, st.z, gx, gz, weaveOffset(g.time * 1.6, ai.uid * 2.3) * 0.8, 50); gx = q.x; gz = q.z; }
      this.steerTo(gx, gz, 0.95, go.through ? 0 : 8, !!go.through);
      if (this.unstick()) H.spot = null;
      if (left < 12 || g.time > H.by) { H.state = 'fire'; H.t = dwellFor(v, Math.random()); ai.shots = 0; H.spot = null; }
      return true;
    }
    // firing from a halt, a few seconds (the recoilless rifle: its round), then off again
    if (!recent || (d > far * 1.15 && !foe)) { H.t = 0; return false; } // nothing to fight: on along the route
    H.t -= dt;
    if (!(t && t.alive) && H.t > 1.2) H.t = 1.2; // nothing in sight from here: on to another spot
    this.input.throttle = 0; this.input.steer = 0; this.input.brake = true;
    if (H.t <= 0 || (v === 'spg9' && (ai.shots || 0) >= 1 && this.reload > 1)) { H.state = 'move'; H.spot = null; }
    return true;
  }

  /** Fire the guided missile at t (vehtactics.js; combat.js guide flies it). */
  launchMissile(t) {
    const g = this.game, A = this.atgm, st = this.st;
    const m = this.model.tube || this.model.muzzle;
    m.updateWorldMatrix(true, false);
    const p = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld);
    const dx = t.st.x - p.x, dz = t.st.z - p.z, h = Math.hypot(dx, dz) || 1;
    const pitch = Math.atan2(t.st.y + 1.2 - p.y, h) + 0.04; // (a little up, clear of the ground ahead)
    const dir = new THREE.Vector3((dx / h) * Math.cos(pitch), Math.sin(pitch), (dz / h) * Math.cos(pitch));
    const r = g.combat.fire(this, A.key, p, dir, 0, true);
    r.guide = { by: this, target: t, at: g.time };
    A.left--; A.t = A.reload * (0.9 + Math.random() * 0.3); A.flying = r;
    g.effects.smallFlash(p, dir);
    for (let i = 0; i < 5; i++) g.effects.dust(st.x - dir.x * 4, st.y, st.z - dir.z * 4, -dir.x * 5, -dir.z * 5, 0.8); // the back blast
    play('atgm_launch', { at: p, ref: 100 });
    if (t === g.player) { g.report('MISSILE LAUNCH! MISSILE LAUNCH! BREAK!', 'vo_hind_missile'); play('missile_warning', { vol: 0.8 }); }
    else if (t.side === 'blue') { t.missileIn = r; g.callContact('pc', st.x, st.z); }
  }

  /** A fighting vehicle's troops get out short of the enemy's tanks, and it keeps back behind
   *  its own tanks' line (vehtactics.js). True when it has the wheel. */
  ifvTactics(dt, t) {
    const g = this.game, st = this.st;
    const foe = this.nearestTank(1700);
    if (!this.dismounted && !this.inert && g.dismount) {
      if (shouldDismount(foe ? foe.d : Infinity, this.hp / this.maxHp, st.speed) && (foe || this.hp < this.maxHp)) {
        this.dismounted = true;
        this.ai.dropT = 3.5; // halted while they get out
        g.dismount(this);
      }
    }
    if (this.ai.dropT > 0) { this.ai.dropT -= dt; this.input.throttle = 0; this.input.steer = 0; this.input.brake = true; return true; }
    // the missile: halt, fire, and hold still while the gunner flies it in
    const A = this.atgm;
    if (A) {
      A.t -= dt;
      if (A.flying && (A.flying.guide.lost || !g.combat.rounds.includes(A.flying))) A.flying = null;
      if (A.flying) { this.input.throttle = 0; this.input.steer = 0; this.input.brake = true; return true; }
      if (t && t.alive && t.st && !this.holdFire && t.side !== this.side) {
        const d = Math.hypot(t.st.x - st.x, t.st.z - st.z), armour = t.kind === 'abrams' || t.kind === 'avlb';
        if (missileShot(A, d, armour, this.arms.range, st.speed) && this.canSee(t.st.x, t.st.y + 1.2, t.st.z)) { this.launchMissile(t); return true; }
        // a tank out past the cannon's reach, and a missile to spare: stop to take the shot
        if (armour && A.left > 0 && d > this.arms.range * 0.8 && d < A.range && A.t < 3 && Math.abs(st.speed) > 0.3) { this.input.throttle = 0; this.input.steer = 0; this.input.brake = true; return true; }
      }
    }
    // with its own tanks in the fight, a BMP keeps behind their line and fires past them
    if (t && t.alive && t.st && !this.holdFire && !this.ai.pos && !this.ai.pop) {
      const tanks = [];
      for (const u of g.units) if (u.alive && u.side === this.side && u.kind === 'enemyTank' && !u.retreat && Math.hypot(u.st.x - st.x, u.st.z - st.z) < 450) tanks.push(u.st);
      if (aheadOfTanks(st.x, st.z, t.st.x, t.st.z, tanks)) {
        this.input.throttle = 0; this.input.steer = 0; this.input.brake = true;
        return true;
      }
    }
    return false;
  }

  think(dt) {
    // stuck against something it can't climb: back off, turning, then try again
    if (this.ai.press > 2) { this.ai.press = 0; this.ai.backT = 2.5; this.ai.backSteer = Math.random() < 0.5 ? -1 : 1; }
    if (this.ai.backT > 0) {
      this.ai.backT -= dt;
      this.input.throttle = -0.5; this.input.steer = this.ai.backSteer; this.input.brake = false;
      return;
    }
    if (this.retreat || this.surrendered) this.ai.pop = null;
    // given up (enemymorale.js): stopped where they are
    if (this.surrendered) { this.input.throttle = 0; this.input.steer = 0; this.input.brake = true; return; }
    // broken off: back the way they came at speed (the gun still on us), no stopping to shoot
    if (this.retreat) {
      const d = this.steerTo(this.retreat.x, this.retreat.z, 0.9, 20);
      if (d < 25) { this.input.throttle = 0; this.input.steer = 0; this.input.brake = true; }
      return;
    }
    const t = this.ai.target;
    const engaging = t && !this.holdFire;
    if (this.side === 'blue') {
      if (this.tactics(dt)) return;
      if (this.dest) {
        const go = this.nav(this.dest, dt), goal = go.goal;
        const d = Math.hypot(goal.x - this.st.x, goal.z - this.st.z);
        if (go.wait) { this.input.throttle = 0; this.input.brake = true; this.face(Math.atan2(go.x - this.st.x, go.z - this.st.z)); this.input.throttle = 0; }
        else if (d > 7) this.steerTo(go.x, go.z, go.bridge ? Math.min(0.4, this.dest.speed ?? 0.7) : this.dest.speed ?? 0.7, go.through ? 0 : 6, !!go.through, !!go.bridge);
        else if (this.dest.heading !== undefined) this.face(this.dest.heading);
        else { this.input.throttle = 0; this.input.steer = 0; }
        // the throttle open and going nowhere (hung up on a corner, a wreck, a tree stump): back
        // off, turning, and plan the way afresh
        const ai = this.ai;
        ai.stuckT = this.input.throttle > 0.15 && Math.abs(this.st.speed) < 0.4 && Math.abs(this.st.yawRate || 0) < 0.05 ? (ai.stuckT || 0) + dt : 0;
        if (ai.stuckT > 3) { ai.stuckT = 0; ai.backT = 2; ai.backSteer = Math.random() < 0.5 ? -1 : 1; ai.route = null; ai.planAt = -9; ai.lineT = 0; }
      } else { this.input.throttle = 0; this.input.steer = 0; this.input.brake = true; this.ai.route = null; }
      return;
    }
    // technicals fight hit and run; fighting vehicles put their troops out and keep behind the
    // tanks (vehtactics.js)
    if (this.kind === 'truck' && this.variant && !this.inert && this.vehTactics(dt, t)) return;
    if (this.kind === 'ifv' && this.ifvTactics(dt, t)) return;
    // the enemy's tanks shoot and scoot too: after a couple of rounds from one place they slip to
    // another firing position (hull-down if the ground has one), then go on with the route
    // a badly hurt fighting vehicle screens itself with smoke too, and backs away behind it
    if (this.kind === 'ifv' && engaging && t.st && !this.ai.pos && !this.smoked && this.hp < this.maxHp * 0.5 && this.game.smoke) {
      this.smoked = true;
      const bearing = Math.atan2(t.st.x - this.st.x, t.st.z - this.st.z), back = bearing + Math.PI;
      this.game.smoke.launch(this.st.x, this.st.z, bearing);
      const bx = this.st.x + Math.sin(back) * 50, bz = this.st.z + Math.cos(back) * 50;
      if (!this.blockedAt(bx, bz, this.spec.width * 0.6)) this.ai.pos = { x: bx, z: bz, for: t, until: this.game.time + 10 };
    }
    if (this.kind === 'ifv' && this.ai.pos) {
      if (!this.ai.pos.for.alive || this.game.time > this.ai.pos.until) this.ai.pos = null;
      else { if (this.steerTo(this.ai.pos.x, this.ai.pos.z, 0.6, 4) < 5) this.ai.pos = null; return; }
    }
    // pop-up firing (redtactics.js): back down into the fold behind, wait out the reload hidden,
    // come up again to shoot (the target is out of sight down there, so this goes first)
    if ((this.kind === 'enemyTank' || this.kind === 'ifv') && this.ai.pop) {
      const ai = this.ai, P = ai.pop;
      if (!P.for.alive || this.game.time > P.until) ai.pop = null;
      else if (P.phase === 'back') {
        if (this.reverseTo(P.hide.x, P.hide.z) < 3 || this.game.time > P.backBy) { P.phase = 'wait'; P.waitT = Math.max(0, this.reload) + 1 + Math.random() * 2.5; }
        return;
      } else if (P.phase === 'wait') {
        P.waitT -= dt;
        this.input.throttle = 0; this.input.steer = 0; this.input.brake = true;
        if (P.waitT <= 0) P.phase = 'up';
        return;
      } else {
        if (this.steerTo(P.fire.x, P.fire.z, 0.45, 3) < 3.5) { ai.pop = null; ai.halt = 3 + Math.random() * 2; ai.shots = 0; }
        return;
      }
    }
    if ((this.kind === 'enemyTank' || this.kind === 'ifv') && engaging && t.st) {
      const ai = this.ai;
      ai.tacT = (ai.tacT || 0) - dt; ai.popCool = (ai.popCool || 0) - dt;
      ai.uid ??= unitSerial++;
      // a badly hurt tank screens itself with one salvo of smoke and backs away behind it
      if (!ai.pos && this.hp < this.maxHp * 0.5 && !this.smoked && this.game.smoke) {
        this.smoked = true;
        const bearing = Math.atan2(t.st.x - this.st.x, t.st.z - this.st.z), back = bearing + Math.PI;
        this.game.smoke.launch(this.st.x, this.st.z, bearing);
        const bx = this.st.x + Math.sin(back) * 50, bz = this.st.z + Math.cos(back) * 50;
        if (!this.blockedAt(bx, bz, this.spec.width * 0.6)) ai.pos = { x: bx, z: bz, for: t, until: this.game.time + 10 };
        return;
      }
      if (ai.pos) {
        if (!ai.pos.for.alive || this.game.time > ai.pos.until) ai.pos = null;
        else {
          const d = this.steerTo(ai.pos.x, ai.pos.z, 0.6, 4);
          if (d < 5) { ai.pos = null; ai.halt = 3 + Math.random() * 3; ai.shots = 0; }
          return;
        }
      }
      // after a shot, with a fold in the ground just behind: back down into it, and pop up again
      if ((ai.shots || 0) >= 1 && ai.popCool <= 0 && Math.abs(this.st.speed) < 1.5) {
        ai.popCool = 7;
        const th = { unit: t, x: t.st.x, y: t.st.y + t.spec.height * 0.6, z: t.st.z };
        const hide = Math.random() < 0.75 ? defilade(this, th) : null;
        if (hide) {
          ai.pop = { hide, fire: { x: this.st.x, z: this.st.z }, for: t, phase: 'back', backBy: this.game.time + 12, until: this.game.time + 30 };
          ai.shots = 0; ai.halt = 0;
          return;
        }
      }
      // with company, a tank may swing wide to take the target from the flank, once; with three
      // or more, the flankers go round both sides (a pincer)
      const tanks = this.game.units.filter((u) => u.side === 'red' && u.alive && u.kind === 'enemyTank').length;
      if (this.kind === 'enemyTank' && !this.flanked && (ai.shots || 0) >= 1 && ai.tacT <= 0 && tanks >= 2 && Math.random() < (tanks >= 3 ? 0.5 : 0.35)) {
        this.flanked = true; ai.tacT = 10;
        const dx = this.st.x - t.st.x, dz = this.st.z - t.st.z, d = Math.hypot(dx, dz), a0 = Math.atan2(dx, dz) + (ai.uid % 2 ? 1 : -1) * 1.15, rr = Math.min(d, 380) * 0.9;
        const fx = t.st.x + Math.sin(a0) * rr, fz = t.st.z + Math.cos(a0) * rr;
        if (d > 90 && !this.blockedAt(fx, fz, this.spec.width * 0.6) && !this.blockedAt((fx + this.st.x) / 2, (fz + this.st.z) / 2, this.spec.width * 0.6)) {
          ai.pos = { x: fx, z: fz, for: t, until: this.game.time + 20 }; ai.shots = 0; ai.halt = 0;
          if (t === this.game.player && d < 800) this.game.radioCall('CONTACT! A TANK IS SWINGING WIDE FOR OUR FLANK!', 'vo_flank');
          return;
        }
      }
      if ((ai.shots || 0) >= 2 && ai.tacT <= 0) {
        ai.shots = 0; ai.tacT = 8;
        const th = { unit: t, x: t.st.x, y: t.st.y + t.spec.height * 0.6, z: t.st.z, d: Math.hypot(t.st.x - this.st.x, t.st.z - this.st.z) };
        const p = pickPosition(this, th, { x: this.st.x, z: this.st.z }, { minMove: 25, maxFrom: 90, spin: Math.random() });
        if (p) { ai.pos = { ...p, for: t, until: this.game.time + 12 }; ai.halt = 0; return; }
      }
    } else this.ai.pos = null;
    // the enemy: drive the route; tanks and fighting vehicles halt to shoot
    // bounding overwatch: a group of armour in contact never stops all at once. One half bounds
    // forward, firing on the move, while the other halts and covers it; then they swap
    const bound = this.bounding();
    if (bound === 'watch' && !this.ai.halt) this.ai.halt = 1;
    else if (engaging && bound !== 'move' && (this.kind !== 'truck' || this.variant === 'spg9') && this.ai.fireDelay < 1.5 && !this.ai.halt) {
      this.ai.halt = 3 + Math.random() * 3;
    }
    if (this.ai.halt > 0) {
      this.ai.halt -= dt;
      // halted to shoot, a tank angles its hull to the target: a round meets the front at a slant
      if (this.kind === 'enemyTank' && engaging && t.st) {
        this.ai.uid ??= unitSerial++;
        const want = angledHeading(Math.atan2(t.st.x - this.st.x, t.st.z - this.st.z), this.ai.uid % 2 ? 1 : -1);
        if (needsTurn(this.st.heading, want)) { this.face(want); return; }
      }
      this.input.throttle = 0; this.input.steer = 0; this.input.brake = true;
      return;
    }
    if (this.route && this.routeI < this.route.length) {
      const w = this.route[this.routeI], st = this.st;
      // on the move in a fight (or just hit), armour weaves: the gunner's lead is never right
      // the way there by the streets, round the houses (pathing.js), not straight at it
      const go = this.nav(w, dt);
      if (go.wait) { this.input.throttle = 0; this.input.brake = true; this.face(Math.atan2(go.x - st.x, go.z - st.z)); return; } // (a bridge: one way at a time)
      let gx = go.x, gz = go.z;
      if (!go.through && (this.kind === 'enemyTank' || this.kind === 'ifv' || (this.kind === 'truck' && this.variant)) && (engaging || this.game.time - (this.hitT ?? -99) < 8)) {
        this.ai.uid ??= unitSerial++;
        const q = weavePoint(st.x, st.z, w.x, w.z, weaveOffset(this.game.time, this.ai.uid * 1.7));
        gx = q.x; gz = q.z;
      }
      this.steerTo(gx, gz, w.speed ?? 0.55, go.through ? 0 : 10, !!go.through);
      this.unstick();
      if (Math.hypot(w.x - st.x, w.z - st.z) < 14 || Math.hypot(go.goal.x - st.x, go.goal.z - st.z) < 10) this.routeI++; // (or as near as it can stand)
    } else { this.input.throttle = 0; this.input.steer = 0; this.input.brake = true; }
  }

  // ---------------------------------------------------------------------------------------------
  // Shooting

  /** The muzzle's world position and the gun's direction. */
  muzzle() {
    const m = this.model.muzzle;
    m.updateWorldMatrix(true, false);
    const p = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld);
    const gw = gunWorld(this.st);
    const d = new THREE.Vector3(Math.sin(gw.yaw) * Math.cos(gw.pitch), Math.sin(gw.pitch), Math.cos(gw.yaw) * Math.cos(gw.pitch));
    return { p, d };
  }

  /** The aim (world yaw, pitch) that puts a round on a point, with lead for its motion. */
  solve(tx, ty, tz, tvx, tvz, ammoKey) {
    const st = this.st;
    const ox = st.x, oy = st.y + this.spec.height * 0.8, oz = st.z;
    const a = AMMO[ammoKey];
    let d = Math.hypot(tx - ox, tz - oz);
    const tof = flightTime(a, d);
    tx += tvx * tof; tz += tvz * tof;
    d = Math.hypot(tx - ox, tz - oz);
    return { yaw: Math.atan2(tx - ox, tz - oz), pitch: Math.atan2(ty - oy, d) + superElevation(a, d), d };
  }

  gunnery(dt) {
    const t = this.ai.target;
    if (!t || !t.alive || this.holdFire) {
      this.ai.target = t && t.alive ? t : null;
      // nothing to shoot: the turret back over the front
      if (this.side === 'blue' && !this.ai.target) { this.st.aimYaw = this.st.heading; this.st.aimPitch = 0; }
      return;
    }
    const isSoldier = !t.st;
    const tx = isSoldier ? t.cx : t.st.x, tz = isSoldier ? t.cz : t.st.z;
    const ty = isSoldier ? t.cy : t.st.y + t.spec.height * 0.55;
    const tvx = isSoldier ? 0 : Math.sin(t.st.heading) * t.st.speed, tvz = isSoldier ? 0 : Math.cos(t.st.heading) * t.st.speed;
    const key = this.pickAmmo(t);
    const sol = this.solve(tx, ty, tz, tvx, tvz, key);
    // the gunner's error: a new wobble every so often, bigger with range and movement
    this.ai.errT -= dt;
    if (this.ai.errT <= 0) {
      this.ai.errT = 0.8 + Math.random();
      let e;
      if (this.side === 'red') {
        // the enemy (marksman.js): worse at range, against a mover, on lower difficulty; and his
        // first round at a target the worst, each after it laid closer
        if (this.ai.corrFor !== t) { this.ai.corrFor = t; this.ai.corr = 1; }
        const cross = isSoldier ? 0 : Math.abs(t.st.speed || 0) * Math.abs(Math.sin((t.st.heading || 0) - sol.yaw));
        e = this.techGunOf() || this.ifvGunOn() || this.tankGunOn() ? 0 : gunError(sol.d, this.st.speed, cross, isSoldier, 0.8, aimSlack(this.game.difficulty), this.ai.corr); // (a technical's gun: techGun)
      } else {
        const skill = 0.75 * moraleSlack(this.game.morale ?? 0.75);
        e = skill * (0.0012 + sol.d * 0.0000009 + Math.abs(this.st.speed) * 0.0004 + (isSoldier ? 0.002 : 0));
      }
      this.ai.err.y = (Math.random() - 0.5) * 2 * e; this.ai.err.p = (Math.random() - 0.5) * 2 * e * 0.7;
    }
    this.st.aimYaw = sol.yaw + this.ai.err.y;
    this.st.aimPitch = sol.pitch + this.ai.err.p;
    this.ai.fireDelay -= dt;
    const gw = gunWorld(this.st);
    const onTarget = Math.abs(wrap(gw.yaw - this.st.aimYaw)) < 0.004 && Math.abs(gw.pitch - this.st.aimPitch) < 0.004;
    if (this.ai.fireDelay > 0 || !onTarget) return;
    const arms = this.arms;
    const useMg = isSoldier && this.kind === 'abrams'; // the coax for infantry
    if (sol.d > arms.range) return;
    // the target can slip behind a house or a crest between looks (scan() every half second or
    // so): look again before the trigger, and hold the round rather than put it into the cover
    if ((this.reload <= 0 || useMg || this.burstLeft > 0) && !(isSoldier ? this.canSee(tx, ty + 0.35, tz) : this.canSee(tx, t.st.y + 1.6, tz))) {
      if (this.ai.forced !== t) this.ai.target = null;
      return;
    }
    if (useMg) { this.game.fireMg(this, 'coax', dt, true); return; }
    if (this.techGunOf()) { this.techGun(dt, t, sol.d); return; }
    if (this.ifvGunOn()) { this.ifvGun(dt, t, sol, tx, ty, tz, tvx, tvz); return; }
    if (this.tankGunOn()) { this.tankGun(t, sol, key, tx, ty, tz, tvx, tvz); return; }
    if (arms.burst) {
      // bursts from an autocannon or a heavy machine gun
      if (this.burstLeft > 0) {
        this.burstT -= dt;
        if (this.burstT <= 0) { this.burstT = 1 / AMMO[arms.main].rof; this.burstLeft--; this.game.fireGun(this, arms.main); }
        if (this.burstLeft === 0) { this.reload = arms.reload; if (this.side === 'red') { this.ai.shots = (this.ai.shots || 0) + 1; this.ai.corr = correct(this.ai.corr); this.ai.errT = 0; } }
      } else if (this.reload <= 0) this.burstLeft = arms.burst;
      return;
    }
    if (this.reload <= 0) {
      this.game.fireGun(this, key);
      this.ai.shots = (this.ai.shots || 0) + 1;
      if (this.side === 'red') { this.ai.corr = correct(this.ai.corr); this.ai.errT = 0; } // (he saw where it went)
      this.reload = arms.reload * (0.9 + Math.random() * 0.3) * (this.side === 'blue' ? moraleSlack(this.game.morale ?? 0.75) : 1);
      this.ai.fireDelay = 0.5;
    }
  }

  /** The enemy technical's gun's ways (marksman.js TECH_GUNS), if this is one. */
  techGunOf() {
    return this.kind === 'truck' && this.side === 'red' ? TECH_GUNS[this.variant] || null : null;
  }

  /** A technical's gun: short bursts, off the mark at first and walked on, climbing as it fires;
   *  a belt, then a reload; and silent while its gunner's down. (The turret is laid on the sight's
   *  solution; the errors go on each round as it leaves: game.fireGun's u.shotOff.) */
  techGun(dt, t, d) {
    const g = this.game, W = this.techGunOf(), arms = this.arms, now = g.time;
    const G = this.tg ||= { left: W.belt, readyAt: now + 0.5 + Math.random(), men: 2 };
    if (G.downUntil) {
      if (now < G.downUntil) { this.burstLeft = 0; return; }
      G.downUntil = 0; // (another man's up on the gun)
    }
    const span = (r) => r[0] + Math.random() * (r[1] - r[0]);
    if (this.burstLeft <= 0) {
      if (now < G.readyAt) return;
      if (this.ai.corrFor !== t) { this.ai.corrFor = t; this.ai.corr = 1; }
      const sd = techAimSd(d, this.st.speed, aimSlack(g.difficulty), this.ai.corr, W.rock);
      G.err = { y: gauss() * sd, p: gauss() * sd * 0.8 }; G.age = 0; G.k = 0;
      this.burstLeft = Math.round(span(W.burst)); this.burstT = 0;
    }
    G.age += dt; this.burstT -= dt;
    while (this.burstT <= 0 && this.burstLeft > 0) {
      this.burstT += 1 / AMMO[arms.main].rof;
      this.shotOff = { y: walkIn(G.err.y, G.age), p: walkIn(G.err.p, G.age) + W.climb * G.k++, spread: W.mount };
      g.fireGun(this, arms.main);
      this.shotOff = null;
      this.burstLeft--; G.left -= W.traced;
      if (G.left <= 0) { this.burstLeft = 0; G.left = W.belt; G.readyAt = now + span(W.reload); } // (a new belt: a while, stood up in the open)
    }
    if (this.burstLeft <= 0) {
      G.readyAt = Math.max(G.readyAt, now + span(W.gap));
      this.ai.shots = (this.ai.shots || 0) + 1; this.ai.corr = correct(this.ai.corr);
    }
  }

  /** Is this an enemy tank, its gun worked as the T-72's (marksman.js TANK_GUN)? */
  tankGunOn() {
    return this.kind === 'enemyTank' && this.side === 'red';
  }

  /** The T-72's gun: fire the round in the breech (whichever it is) when laid, off by the lay and
   *  the lead; then the autoloader brings up the next of the kind for the target, from the
   *  carousel or, once that's empty, by hand from the racks. (this.reload is the loading time;
   *  the error goes on at the muzzle, game.fireGun's u.shotOff.) */
  tankGun(t, sol, want, tx, ty, tz, tvx, tvz) {
    const g = this.game, W = TANK_GUN, st = this.st;
    const G = this.tk ||= { car: { ...W.carousel }, racks: { ...W.racks }, loaded: 'ap', loading: null, last: 'ap' };
    if (!G.loaded && G.loading && this.reload <= 0) { G.loaded = G.loading; G.loading = null; }
    if (!G.loaded || this.reload > 0) return;
    const kind = G.loaded, key = W.key[kind];
    // the solution for the round he has, not the one he'd want
    const s2 = key === want ? sol : this.solve(tx, ty, tz, tvx, tvz, key);
    if (this.ai.corrFor !== t) { this.ai.corrFor = t; this.ai.corr = 1; }
    const slack = aimSlack(g.difficulty) * (g.night ? 1.3 : 1);
    const lay = tankLaySd(s2.d, st.speed, slack, this.ai.corr);
    const cross = t.st ? Math.abs(t.st.speed || 0) * Math.abs(Math.sin((t.st.heading || 0) - s2.yaw)) : 0;
    const lead = tankLeadSd(cross, AMMO[key].v0, slack);
    this.shotOff = { y: gauss() * lay + gauss() * lead + wrap(s2.yaw - sol.yaw), p: gauss() * lay * 0.8 + (s2.pitch - sol.pitch), spread: W.spread[kind] };
    g.fireGun(this, key);
    this.shotOff = null;
    G.loaded = null;
    this.ai.shots = (this.ai.shots || 0) + 1; this.ai.corr = correct(this.ai.corr); this.ai.fireDelay = 0.5;
    // the next: the kind for this target, from the carousel if it has one, else from the racks
    const w = want === W.key.he ? 'he' : 'ap', o = w === 'ap' ? 'he' : 'ap';
    const span = (r) => r[0] + Math.random() * (r[1] - r[0]);
    const next = G.car[w] > 0 ? [w, 'car'] : G.car[o] > 0 && G.racks[w] <= 0 ? [o, 'car'] : G.racks[w] > 0 ? [w, 'racks'] : G.racks[o] > 0 ? [o, 'racks'] : null;
    if (!next) return; // (nothing left)
    const [k, from] = next;
    if (from === 'car') { G.car[k]--; this.reload = span(W.load) + (k !== G.last ? span(W.turn) : 0); } else { G.racks[k]--; this.reload = span(W.byHand); }
    G.loading = k; G.last = k;
  }

  /** Is this an enemy IFV, its cannon worked as the BMP-2's (marksman.js IFV_GUN)? */
  ifvGunOn() {
    return this.kind === 'ifv' && this.side === 'red';
  }

  /** The BMP-2's cannon: the belt for the target (a moment to switch the feed), short aimed
   *  bursts at armour, longer fast ones at men close in; the range guessed and corrected burst
   *  by burst; not while the gunner's flying a missile. (Each round's error goes on at the muzzle,
   *  game.fireGun's u.shotOff, the turret laid on the true solution.) */
  ifvGun(dt, t, sol, tx, ty, tz, tvx, tvz) {
    const g = this.game, W = IFV_GUN, now = g.time, st = this.st;
    const G = this.cg ||= { ap: W.ap.rounds, he: W.he.rounds, feed: null, readyAt: now + 0.5 + Math.random() };
    if (this.atgm && this.atgm.flying) { this.burstLeft = 0; return; }
    const armour = t.st && (t.kind === 'abrams' || t.kind === 'enemyTank' || t.kind === 'ifv' || t.kind === 'avlb');
    let belt = armour ? 'ap' : 'he';
    if (G[belt] <= 0) belt = belt === 'ap' ? 'he' : 'ap';
    if (G[belt] <= 0) { this.burstLeft = 0; return; } // (out: only the missiles now)
    if (G.feed !== belt) { if (G.feed) G.readyAt = Math.max(G.readyAt, now + W.feed); G.feed = belt; this.burstLeft = 0; }
    const span = (r) => r[0] + Math.random() * (r[1] - r[0]);
    const mode = !armour && sol.d < W.fastWithin ? W.fast : W.slow;
    if (this.burstLeft <= 0) {
      if (now < G.readyAt) return;
      if (this.ai.corrFor !== t) { this.ai.corrFor = t; this.ai.corr = 1; }
      const slack = aimSlack(g.difficulty) * (g.night ? 1.4 : 1), c = this.ai.corr;
      // his guess at the range: aim as if it were there (the elevation for that range)
      const k = gauss() * rangeGuessSd(sol.d, slack, c);
      const est = this.solve(st.x + (tx - st.x) * (1 + k), ty, st.z + (tz - st.z) * (1 + k), tvx, tvz, W[belt].key);
      const lay = ifvLaySd(st.speed, slack, c);
      G.err = { y: gauss() * lay, p: gauss() * lay * 0.8 + (est.pitch - sol.pitch) };
      G.mode = mode; G.k = 0;
      this.burstLeft = Math.round(span(mode.burst)); this.burstT = 0;
    }
    this.burstT -= dt;
    while (this.burstT <= 0 && this.burstLeft > 0 && G[belt] > 0) {
      this.burstT += 1 / G.mode.rof;
      this.shotOff = { y: G.err.y, p: G.err.p + W.climb * G.k++, spread: W.mount };
      g.fireGun(this, W[belt].key);
      this.shotOff = null;
      this.burstLeft--; G[belt]--;
    }
    if (this.burstLeft <= 0 || G[belt] <= 0) {
      this.burstLeft = 0;
      G.readyAt = Math.max(G.readyAt, now + span(G.mode.gap));
      this.ai.shots = (this.ai.shots || 0) + 1; this.ai.corr = correct(this.ai.corr); // (he saw where it went)
    }
  }

  /** A hit on an enemy technical: the man on its gun may be hit (game.damageUnit). */
  gunnerHit(dmg) {
    if (!this.techGunOf() || !this.alive || Math.random() >= gunnerHitChance(dmg)) return;
    const G = this.tg ||= { left: TECH_GUNS[this.variant].belt, readyAt: 0, men: 2 };
    this.burstLeft = 0;
    if (G.men > 0) { G.men--; G.downUntil = this.game.time + 6 + Math.random() * 6; } else G.downUntil = Infinity; // (no one left to man it)
  }

  pickAmmo(t) {
    if (this.kind === 'abrams') {
      const ks = this.ammoStock;
      const want = !t.st ? 'he' : t.kind === 'abrams' || t.kind === 'enemyTank' ? 'sabot' : 'heat';
      if (!ks) return want;
      for (const k of [want, 'sabot', 'heat', 'he']) if (ks[k] > 0) return k;
      return want;
    }
    if (this.kind === 'enemyTank') return !t.st || t.kind === 'truck' ? 'e125he' : 'e125';
    return this.arms.main;
  }
}

