// The vehicles and infantry on the field, and how the computer drives and fights them: the
// player's wingmen (and the player's own crew at the stations the player isn't manning), and
// the enemy's tanks, fighting vehicles, technicals and infantry. Everyone needs a line of sight
// to see a target; gunners lead and range with the real ballistics, with an error that grows
// with range and with movement.
import * as THREE from 'three';
import { SPECS, createVehicle, drive, aimTurret, gunWorld, hullToWorld } from './vehicle.js';
import { AbramsModel, EnemyTankModel, IfvModel, TruckModel, makeSoldier } from './models.js';
import { groundHeight, lineOfSight } from './terrain.js';
import { AMMO, superElevation, flightTime } from './ballistics.js';
import { hitBuilding } from './world.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
let uid = 0;

/** Weapons by vehicle kind. */
const ARMS = {
  abrams: { main: 'sabot', reload: 5.5, range: 3000, mg: 'cal50', mgRange: 1200 },
  enemyTank: { main: 'e125', he: 'e125he', reload: 7.5, range: 2200, mg: 'e127', mgRange: 900 },
  ifv: { main: 'e30', burst: 5, reload: 2.6, range: 1600, mg: 'e30', mgRange: 1400 },
  truck: { main: 'e127', burst: 12, reload: 2.2, range: 900, mg: 'e127', mgRange: 900 },
};

export class Unit {
  constructor(game, kind, side, x, z, heading, name) {
    this.id = ++uid;
    this.game = game;
    this.kind = kind;
    this.spec = SPECS[kind];
    this.side = side;
    this.name = name || this.spec.name;
    this.st = createVehicle(this.spec, x, z, heading, groundHeight);
    this.st.aimYaw = heading;
    this.model = kind === 'abrams' ? new AbramsModel() : kind === 'enemyTank' ? new EnemyTankModel(this.spec) : kind === 'ifv' ? new IfvModel(this.spec) : new TruckModel(this.spec);
    game.world.scene.add(this.model.root);
    this.hp = this.spec.hp; this.maxHp = this.spec.hp;
    this.alive = true; this.wreckHittable = false;
    this.arms = ARMS[kind];
    this.reload = 0; this.burstLeft = 0; this.burstT = 0;
    this.mgT = 0;
    this.input = { throttle: 0, steer: 0, brake: false };
    // AI
    this.ai = { target: null, scanT: Math.random() * 0.6, fireDelay: 0, err: { y: 0, p: 0 }, errT: 0, halt: 0 };
    this.route = null; // [{x, z}] for the enemy, followed in order
    this.routeI = 0;
    this.dest = null; // where the platoon leader sent it {x, z, heading}
    this.holdFire = false;
    this.aiDrives = true; this.aiGuns = true;
    this.kills = 0;
    this.lastHitBy = null;
    this.dustT = 0;
    this.inert = false; // gunnery-range targets don't move or shoot
    this.model.pose(this.st);
  }

  get pos() { return this.st; }

  /** The world position of a point on the hull. */
  world(lx, ly, lz) { return hullToWorld(this.st, lx, ly, lz, {}); }

  update(dt) {
    const g = this.game, st = this.st;
    if (!this.alive) {
      // a wreck coasts to a stop
      this.input.throttle = 0; this.input.steer = 0; this.input.brake = true;
      if (Math.abs(st.speed) > 0.05 || Math.abs(st.vy) > 0.01) drive(st, this.input, dt, groundHeight);
      this.model.pose(st);
      return;
    }
    if (!this.inert) {
      this.ai.scanT -= dt;
      if (this.ai.scanT <= 0) { this.ai.scanT = 0.5 + Math.random() * 0.3; if (this.aiGuns) this.scan(); }
      if (this.aiDrives) this.think(dt);
      if (this.aiGuns) this.gunnery(dt);
    }
    drive(st, this.input, dt, groundHeight);
    aimTurret(st, dt);
    st.shake = Math.max(0, (st.shake || 0) - dt * 1.8);
    // the model follows the simulation; the running gear (tracks link by link) only near the camera
    this.model.pose(st);
    const cam = g.camera.position;
    this.model.animate(st, (st.x - cam.x) ** 2 + (st.z - cam.z) ** 2 < 400 * 400);
    this.reload = Math.max(0, this.reload - dt);
    // dust behind the tracks
    const sp = Math.abs(st.speed);
    if (sp > 1.5) {
      this.dustT -= dt * (sp / 6);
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

  // ---------------------------------------------------------------------------------------------
  // Seeing

  canSee(tx, ty, tz) {
    const st = this.st;
    return lineOfSight(st.x, st.y + this.spec.height + 0.3, st.z, tx, ty, tz);
  }

  /** Choose a target: the nearest threat in sight and in range. */
  scan() {
    const g = this.game, st = this.st;
    let best = null, bestScore = Infinity;
    const range = this.arms.range;
    for (const u of g.units) {
      if (!u.alive || u.side === this.side || u.inert && this.side === 'red') continue;
      const d = Math.hypot(u.st.x - st.x, u.st.z - st.z);
      if (d > range) continue;
      // threats first: tanks, then fighting vehicles
      const w = u.kind === 'abrams' || u.kind === 'enemyTank' ? 1 : u.kind === 'ifv' ? 1.3 : 1.8;
      const score = d * w;
      if (score < bestScore && this.canSee(u.st.x, u.st.y + 1.6, u.st.z)) { best = u; bestScore = score; }
    }
    // infantry, for the guns that suit them
    for (const s of g.soldiers) {
      if (!s.alive || s.side === this.side) continue;
      const d = Math.hypot(s.x - st.x, s.z - st.z);
      if (d > Math.min(range, 1100)) continue;
      const score = d * (s.rpg ? 1.1 : 2.2);
      if (score < bestScore && this.canSee(s.x, s.y + 1.2, s.z)) { best = s; bestScore = score; }
    }
    if (this.ai.forced && this.ai.forced.alive) best = this.ai.forced; // a designated target
    if (best !== this.ai.target) { this.ai.target = best; this.ai.fireDelay = this.side === 'blue' ? 2.5 + Math.random() * 1.5 : 2 + Math.random() * 2.5; }
  }

  // ---------------------------------------------------------------------------------------------
  // Driving

  /** Inputs to drive toward a point; returns the distance left. */
  steerTo(x, z, speed, arrive = 8) {
    const st = this.st;
    const dx = x - st.x, dz = z - st.z;
    const d = Math.hypot(dx, dz);
    let want = Math.atan2(dx, dz);
    // feel ahead for buildings and steer round them
    const probe = 10 + Math.abs(st.speed) * 1.2;
    const px = st.x + Math.sin(st.heading) * probe, pz = st.z + Math.cos(st.heading) * probe;
    const b = this.kind === 'abrams' || this.kind === 'enemyTank' ? null : hitBuilding(this.game.world.buildings, px, pz, 3);
    if (b) {
      const side = Math.sign((b.x - st.x) * Math.cos(st.heading) - (b.z - st.z) * Math.sin(st.heading)) || 1;
      want = st.heading + side * 0.9;
    }
    // keep clear of the others
    for (const u of this.game.units) {
      if (u === this) continue;
      const ux = u.st.x - st.x, uz = u.st.z - st.z;
      const ud = Math.hypot(ux, uz);
      if (ud < 14 && ud > 0.1) {
        const ahead = (ux * Math.sin(st.heading) + uz * Math.cos(st.heading)) / ud;
        if (ahead > 0.5) want += Math.sign(ux * Math.cos(st.heading) - uz * Math.sin(st.heading)) * 0.6 * (1 - ud / 14);
      }
    }
    const err = wrap(want - st.heading);
    this.input.steer = clamp(-err * 2.2, -1, 1);
    const slow = d < arrive * 3 ? clamp(d / (arrive * 3), 0.15, 1) : 1;
    this.input.throttle = d < arrive ? 0 : speed * slow * clamp(1 - Math.abs(err) / 1.4, 0, 1);
    this.input.brake = d < arrive;
    return d;
  }

  face(heading) {
    const err = wrap(heading - this.st.heading);
    this.input.throttle = 0;
    this.input.steer = Math.abs(err) > 0.08 ? clamp(-err * 2, -1, 1) : 0;
    this.input.brake = false;
  }

  think(dt) {
    const t = this.ai.target;
    const engaging = t && !this.holdFire;
    if (this.side === 'blue') {
      if (this.dest) {
        const d = Math.hypot(this.dest.x - this.st.x, this.dest.z - this.st.z);
        if (d > 7) this.steerTo(this.dest.x, this.dest.z, this.dest.speed ?? 0.7, 6);
        else if (this.dest.heading !== undefined) this.face(this.dest.heading);
        else { this.input.throttle = 0; this.input.steer = 0; }
      } else { this.input.throttle = 0; this.input.steer = 0; this.input.brake = true; }
      return;
    }
    // the enemy: drive the route; tanks and fighting vehicles halt to shoot
    if (engaging && this.kind !== 'truck' && this.ai.fireDelay < 1.5) {
      this.ai.halt = 3 + Math.random() * 3;
    }
    if (this.ai.halt > 0) {
      this.ai.halt -= dt;
      this.input.throttle = 0; this.input.steer = 0; this.input.brake = true;
      return;
    }
    if (this.route && this.routeI < this.route.length) {
      const w = this.route[this.routeI];
      const d = this.steerTo(w.x, w.z, w.speed ?? 0.55, 10);
      if (d < 14) this.routeI++;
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
    const tx = isSoldier ? t.x : t.st.x, tz = isSoldier ? t.z : t.st.z;
    const ty = isSoldier ? t.y + 1 : t.st.y + t.spec.height * 0.55;
    const tvx = isSoldier ? 0 : Math.sin(t.st.heading) * t.st.speed, tvz = isSoldier ? 0 : Math.cos(t.st.heading) * t.st.speed;
    const key = this.pickAmmo(t);
    const sol = this.solve(tx, ty, tz, tvx, tvz, key);
    // the gunner's error: a new wobble every so often, bigger with range and movement
    this.ai.errT -= dt;
    if (this.ai.errT <= 0) {
      this.ai.errT = 0.8 + Math.random();
      const skill = this.side === 'blue' ? 0.75 : 0.8;
      const e = skill * (0.0012 + sol.d * 0.0000009 + Math.abs(this.st.speed) * 0.0004 + (isSoldier ? 0.002 : 0));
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
    if (useMg) { this.game.fireMg(this, 'coax', dt, true); return; }
    if (arms.burst) {
      // bursts from an autocannon or a heavy machine gun
      if (this.burstLeft > 0) {
        this.burstT -= dt;
        if (this.burstT <= 0) { this.burstT = 1 / AMMO[arms.main].rof; this.burstLeft--; this.game.fireGun(this, arms.main); }
        if (this.burstLeft === 0) this.reload = arms.reload;
      } else if (this.reload <= 0) this.burstLeft = arms.burst;
      return;
    }
    if (this.reload <= 0) {
      this.game.fireGun(this, key);
      this.reload = arms.reload * (0.9 + Math.random() * 0.3);
      this.ai.fireDelay = 0.5;
    }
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

// ------------------------------------------------------------------------------------------------
// Infantry

export class Soldier {
  constructor(game, x, z, rpg, side = 'red') {
    this.game = game;
    this.x = x; this.z = z; this.y = groundHeight(x, z);
    this.heading = Math.random() * Math.PI * 2;
    this.rpg = rpg; this.side = side;
    this.hp = rpg ? 12 : 10; this.alive = true;
    this.model = makeSoldier(rpg);
    this.model.position.set(x, this.y, z);
    game.world.scene.add(this.model);
    this.fireT = 2 + Math.random() * 4;
    this.moveT = 4 + Math.random() * 8;
    this.dest = null;
    this.target = null;
    this.scanT = Math.random();
    this.deadT = 0;
    this.kneel = Math.random() < 0.5;
    this.home = { x, z };
    this.inert = false;
  }

  update(dt) {
    const g = this.game;
    if (!this.alive) {
      // fall, lie a while, then sink away
      this.deadT += dt;
      const m = this.model;
      m.rotation.x = Math.min(Math.PI / 2, this.deadT * 4) * -1;
      if (this.deadT > 20) m.position.y -= dt * 0.1;
      if (this.deadT > 30) m.visible = false;
      return;
    }
    if (this.inert) { this.model.position.set(this.x, this.y, this.z); return; } // a practice target
    this.scanT -= dt;
    if (this.scanT <= 0) {
      this.scanT = 0.7;
      let best = null, bd = this.rpg ? 450 : 600;
      for (const u of g.units) {
        if (!u.alive || u.side === this.side || u.inert) continue;
        const d = Math.hypot(u.st.x - this.x, u.st.z - this.z);
        if (d < bd && lineOfSight(this.x, this.y + 1.5, this.z, u.st.x, u.st.y + 1.5, u.st.z)) { best = u; bd = d; }
      }
      this.target = best;
    }
    // move about between cover now and then; run from a tank bearing down
    this.moveT -= dt;
    if (this.moveT <= 0) {
      this.moveT = 6 + Math.random() * 10;
      const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 14;
      this.dest = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r };
    }
    for (const u of g.units) {
      if (!u.alive) continue;
      const dx = this.x - u.st.x, dz = this.z - u.st.z, d = Math.hypot(dx, dz);
      if (d < 9 && Math.abs(u.st.speed) > 0.5) this.dest = { x: this.x + dx / d * 12, z: this.z + dz / d * 12 };
    }
    let moving = false;
    if (this.dest) {
      const dx = this.dest.x - this.x, dz = this.dest.z - this.z, d = Math.hypot(dx, dz);
      if (d < 0.6) this.dest = null;
      else {
        const sp = 3.2;
        this.x += dx / d * sp * dt; this.z += dz / d * sp * dt;
        this.heading = Math.atan2(dx, dz);
        moving = true;
        if (hitBuilding(g.world.buildings, this.x, this.z, 0.3)) { this.x -= dx / d * sp * dt; this.z -= dz / d * sp * dt; this.dest = null; }
      }
    }
    this.y = groundHeight(this.x, this.z);
    const t = this.target;
    if (t && !moving) {
      this.heading = Math.atan2(t.st.x - this.x, t.st.z - this.z);
      this.fireT -= dt;
      if (this.fireT <= 0) {
        const d = Math.hypot(t.st.x - this.x, t.st.z - this.z);
        if (this.rpg) {
          if (d < 380) { g.fireRpg(this, t); this.fireT = 14 + Math.random() * 8; } else this.fireT = 2;
        } else { g.fireRifle(this, t); this.fireT = 0.25 + (Math.random() < 0.2 ? 2.5 : 0); }
      }
    }
    const m = this.model;
    m.position.set(this.x, this.y - (this.kneel && !moving ? 0.45 : 0) + (moving ? Math.abs(Math.sin(performance.now() / 90)) * 0.08 : 0), this.z);
    m.rotation.y = this.heading;
  }
}
