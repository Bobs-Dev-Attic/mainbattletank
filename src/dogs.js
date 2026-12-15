// Wild dogs: packs that roam the streets, nose through the rubbish and go to the dead, bark at
// whatever comes close, and bolt from gunfire, blasts and vehicles. A round or a blast kills one.
import { makeDog, makeBeast } from './models.js';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';

const rnd = Math.random, TAU = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Dog {
  constructor(game, x, z, pack, make) {
    this.game = game;
    this.x = x; this.z = z; this.y = groundHeight(x, z);
    this.pack = pack; // { x, z }: the pack's ground, shared
    this.heading = rnd() * TAU;
    const m = make ? make() : makeDog(Math.floor(rnd() * 5));
    this.sp = { bolt: 8.5, go: 3.2, roam: 1.6 };
    this.model = m.root; this.mesh = m.mesh; this.bones = m.bones;
    const s = 0.85 + rnd() * 0.35;
    this.model.scale.setScalar(s);
    game.world.scene.add(this.model);
    this.alive = true; this.mode = 'roam'; this.t = rnd() * 10; this.ph = rnd() * TAU;
    this.dest = null; this.speed = 0; this.fear = 0; this.barkT = 3 + rnd() * 10; this.thinkT = 0;
    this.deadT = 0; this.fall = 0;
    this.dodges = true; this.dodgeT = 0; // watches for vehicles bearing down on it
  }

  get cx() { return this.x; }
  get cy() { return this.y + 0.5 * this.model.scale.y; }
  get cz() { return this.z; }

  /** Gunfire or a blast nearby, from (fx, fz). */
  scare(amount, fx, fz) {
    if (!this.alive) return;
    this.fear = Math.min(6, this.fear + amount);
    if (this.fear > 0.8 && this.mode !== 'bolt') {
      const dx = this.x - (fx ?? this.x + rnd() - 0.5), dz = this.z - (fz ?? this.z + rnd() - 0.5), l = Math.hypot(dx, dz) || 1;
      this.dest = { x: this.x + dx / l * (40 + rnd() * 30), z: this.z + dz / l * (40 + rnd() * 30) };
      this.mode = 'bolt';
      if (rnd() < 0.5) play('dog_bark', { at: { x: this.x, y: this.y, z: this.z }, ref: 20, vol: 0.6, rate: 1.1 + rnd() * 0.3 });
    }
  }

  /** Shot, or caught by a blast. */
  kill(dir) {
    if (!this.alive) return;
    this.alive = false; this.deadT = 0;
    this.side = (dir && (dir.x * Math.cos(this.heading) - dir.z * Math.sin(this.heading)) > 0) ? -1 : 1;
    play(this.cry || 'dog_yelp', { at: { x: this.x, y: this.y, z: this.z }, ref: 15, vol: 0.8 });
    this.game.effects.blood({ x: this.x, y: this.y + 0.5, z: this.z }, dir || { x: 0, y: 1, z: 0 }, 1);
  }

  update(dt) {
    const g = this.game, B = this.bones;
    this.t += dt;
    if (!this.alive) {
      // down on its side, then still; after a while gone
      this.deadT += dt;
      this.fall = Math.min(1, this.fall + dt * 4);
      this.model.rotation.set(0, this.heading, this.side * Math.PI / 2 * this.fall);
      this.model.position.set(this.x, this.y + 0.12 * this.fall, this.z);
      for (const l of ['fl', 'fr', 'bl', 'br']) B[l].rotation.x = (l[0] === 'f' ? -0.5 : 0.4) * this.fall;
      B.head.rotation.x = 0.3 * this.fall;
      if (this.deadT > 40) this.model.visible = false;
      return;
    }
    this.fear = Math.max(0, this.fear - dt * 0.4);
    if (this.dodges) { this.dodgeT -= dt; if (this.dodgeT <= 0) this.dodge(); }
    this.thinkT -= dt;
    if (this.thinkT <= 0) { this.thinkT = 0.5 + rnd() * 0.5; this.think(); }
    // moving
    let sp = 0;
    if (this.dest) {
      const dx = this.dest.x - this.x, dz = this.dest.z - this.z, d = Math.hypot(dx, dz);
      if (d < 1) { this.dest = null; if (this.mode === 'bolt') this.mode = 'roam'; }
      else {
        const want = Math.atan2(dx, dz);
        this.heading += clamp(wrap(want - this.heading), -6 * dt, 6 * dt);
        sp = this.mode === 'bolt' ? this.sp.bolt : this.mode === 'go' ? this.sp.go : this.sp.roam;
        const nx = this.x + Math.sin(this.heading) * sp * dt, nz = this.z + Math.cos(this.heading) * sp * dt;
        if (!g.blocked(this.x, this.z, 0.25) && g.blocked(nx, nz, 0.3)) { this.heading += (rnd() < 0.5 ? 1 : -1) * 1.2; sp = 0; }
        else { this.x = nx; this.z = nz; }
      }
    }
    this.speed += (sp - this.speed) * Math.min(1, dt * 6);
    this.y = groundHeight(this.x, this.z);
    // the gait: legs in diagonal pairs, a trot or a gallop
    const s = this.speed;
    this.ph += dt * (s > 5 ? s * 1.9 : s * 3.2);
    const A = s < 0.2 ? 0 : s > 5 ? 0.85 : 0.5;
    const sw = Math.sin(this.ph) * A, sw2 = s > 5 ? Math.sin(this.ph + 0.6) * A : -sw;
    B.fl.rotation.x = sw; B.br.rotation.x = s > 5 ? sw2 : sw;
    B.fr.rotation.x = s > 5 ? sw : -sw; B.bl.rotation.x = s > 5 ? sw2 : -sw;
    const sniff = this.mode === 'feed' || (s < 0.2 && Math.sin(this.t * 0.7 + this.x) > 0.3);
    B.head.rotation.x = sniff ? 0.7 + Math.sin(this.t * 6) * 0.08 : -0.1 + (s > 5 ? 0.15 : 0);
    B.head.rotation.y = s < 0.2 ? Math.sin(this.t * 0.5) * 0.4 : 0;
    B.tail.rotation.y = Math.sin(this.t * (this.fear > 1 ? 4 : 9)) * (this.fear > 1 ? 0.1 : 0.45);
    B.tail.rotation.x = this.fear > 1 ? 0.6 : -0.2; // tucked when frightened
    B.body.rotation.x = s > 5 ? Math.sin(this.ph * 2) * 0.06 : 0;
    this.model.position.set(this.x, this.y + (s > 5 ? Math.abs(Math.sin(this.ph)) * 0.08 : 0), this.z);
    this.model.rotation.set(0, this.heading, 0);
    // barking at whatever comes near
    this.barkT -= dt;
    if (this.barkT <= 0) {
      this.barkT = 4 + rnd() * 12;
      const P = g.player && g.player.st;
      if (P && Math.hypot(P.x - this.x, P.z - this.z) < 60) play('dog_bark', { at: { x: this.x, y: this.y, z: this.z }, ref: 20, vol: 0.5, rate: 0.9 + rnd() * 0.4 });
    }
  }

  /** Watch the vehicles every few frames: one moving that will reach this dog (it's in the strip
   *  the vehicle sweeps, close enough ahead for its speed) and the dog breaks across its path, the
   *  way it's already off to, well clear of it, and barks as it goes. */
  dodge() {
    this.dodgeT = 0.1;
    for (const u of this.game.units) {
      const st = u.st, v = st.speed;
      if (Math.abs(v) < 0.8) continue;
      const d = Math.sign(v), fx = Math.sin(st.heading) * d, fz = Math.cos(st.heading) * d;
      const rx = this.x - st.x, rz = this.z - st.z;
      if (Math.abs(rx) > 80 || Math.abs(rz) > 80) continue;
      const along = rx * fx + rz * fz, across = rx * fz - rz * fx;
      const reach = 8 + Math.abs(v) * 1.8, half = u.spec.width * 0.5 + 3.5 + Math.min(4, Math.abs(v) * 0.15);
      if (along < -u.spec.length * 0.5 || along > reach || Math.abs(across) > half) continue;
      const side = across >= 0 ? 1 : -1, run = half - Math.abs(across) + 8 + rnd() * 8;
      this.dest = { x: this.x + fz * side * run + fx * 2, z: this.z - fx * side * run + fz * 2 };
      if (this.mode !== 'bolt' && rnd() < 0.35) play('dog_bark', { at: { x: this.x, y: this.y, z: this.z }, ref: 20, vol: 0.6, rate: 1.1 + rnd() * 0.3 });
      this.mode = 'bolt'; this.fear = Math.max(this.fear, 2.5); this.food = null;
      return;
    }
  }

  think() {
    const g = this.game;
    if (this.mode === 'bolt') return;
    // a vehicle coming: get out of its way
    for (const u of g.units) {
      if (Math.abs(u.st.speed) < 1) continue;
      const d = Math.hypot(u.st.x - this.x, u.st.z - this.z);
      if (d < 18) { this.scare(1.5, u.st.x, u.st.z); return; }
    }
    // the dead draw them
    if (this.mode !== 'feed' || !this.food || this.food.model.visible === false) {
      this.food = null;
      for (const s of g.soldiers) {
        if (s.alive || !s.model.visible || s.air) continue;
        if (Math.hypot(s.x - this.x, s.z - this.z) < 45 && rnd() < 0.5) { this.food = s; break; }
      }
    }
    if (this.food) {
      const d = Math.hypot(this.food.cx - this.x, this.food.cz - this.z);
      if (d > 1.2) { this.mode = 'go'; this.dest = { x: this.food.cx + (rnd() - 0.5), z: this.food.cz + (rnd() - 0.5) }; }
      else { this.mode = 'feed'; this.dest = null; }
      return;
    }
    this.mode = 'roam';
    if (!this.dest && rnd() < 0.3) {
      // the pack's ground drifts, and they with it
      if (rnd() < 0.05) { this.pack.x += (rnd() - 0.5) * 40; this.pack.z += (rnd() - 0.5) * 40; }
      const a = rnd() * TAU, r = 3 + rnd() * 14;
      this.dest = { x: this.pack.x + Math.cos(a) * r, z: this.pack.z + Math.sin(a) * r };
    }
  }
}

// ------------------------------------------------------------------------------------------------
// The wild things of the Balkan woods: herds of roe deer grazing at the edge of the trees, that lift
// their heads at the sound of an engine, stare, and bound away for the woods; and wild boar rooting
// in the undergrowth, that crash off grunting when anything comes close.

export class Beast extends Dog {
  constructor(game, x, z, herd, kind) {
    super(game, x, z, herd, () => makeBeast(kind, Math.floor(rnd() * 3), kind === 'deer' && rnd() < 0.35));
    this.dodges = false; // they go long before a vehicle's near (think)
    this.kind = kind; this.barkT = Infinity; this.mode = 'feed'; this.alertT = 0; this.gruntT = 3 + rnd() * 15;
    this.sp = kind === 'deer' ? { bolt: 11 + rnd() * 2, go: 2.5, roam: 1.1 } : { bolt: 7 + rnd(), go: 2.2, roam: 0.9 };
    this.cry = kind === 'deer' ? 'deer_alarm' : 'boar_grunt';
    this.model.scale.setScalar(kind === 'deer' ? 0.9 + rnd() * 0.2 : 0.85 + rnd() * 0.3);
  }

  /** Gunfire, a blast: away, far, for the trees. */
  scare(amount, fx, fz) {
    if (!this.alive) return;
    this.fear = Math.min(6, this.fear + amount);
    if (this.mode === 'bolt' || this.fear < 0.3) return;
    this.bolt(fx, fz);
  }

  bolt(fx, fz) {
    const dx = this.x - (fx ?? this.x + rnd() - 0.5), dz = this.z - (fz ?? this.z + rnd() - 0.5), l = Math.hypot(dx, dz) || 1;
    const a = Math.atan2(dx / l, dz / l) + (rnd() - 0.5) * 0.6, r = this.kind === 'deer' ? 120 + rnd() * 100 : 70 + rnd() * 50;
    this.dest = { x: this.x + Math.sin(a) * r, z: this.z + Math.cos(a) * r };
    this.mode = 'bolt'; this.alertT = 0; this.fear = Math.max(this.fear, 3);
    // the first to go gives the alarm (a deer's bark, a boar's grunt), and the rest follow
    if (!this.pack.fled || this.game.time - this.pack.fled > 4) {
      this.pack.fled = this.game.time; this.pack.from = { x: fx ?? this.x, z: fz ?? this.z };
      play(this.cry, { at: { x: this.x, y: this.y, z: this.z }, ref: 25, vol: 0.7, rate: 0.9 + rnd() * 0.25 });
    }
  }

  update(dt) {
    super.update(dt);
    if (!this.alive) return;
    const B = this.bones, s = this.speed;
    // grazing: the head right down to the grass; alert: up high, ears to the noise
    const graze = this.mode === 'feed' && s < 0.3 && this.alertT <= 0;
    const want = this.alertT > 0 ? -0.35 : graze ? (this.kind === 'deer' ? 1.25 : 0.55) + Math.sin(this.t * 3) * 0.05 : s > 5 ? 0.1 : 0;
    this.headX = (this.headX ?? 0) + (want - (this.headX ?? 0)) * Math.min(1, dt * 4);
    B.head.rotation.x = this.headX;
    B.head.rotation.y = this.alertT > 0 ? Math.sin(this.t * 0.8) * 0.2 : B.head.rotation.y;
    // a deer bounds: the whole body lifts at each stride
    if (this.kind === 'deer' && s > 5) this.model.position.y = this.y + Math.abs(Math.sin(this.ph)) * 0.35;
    this.gruntT -= dt;
    if (this.kind === 'boar' && this.gruntT <= 0) {
      this.gruntT = 6 + rnd() * 18;
      const cp = this.game.camera.position;
      if ((cp.x - this.x) ** 2 + (cp.z - this.z) ** 2 < 60 * 60) play('boar_grunt', { at: { x: this.x, y: this.y, z: this.z }, ref: 10, vol: 0.4, rate: 0.85 + rnd() * 0.3 });
    }
  }

  think() {
    const g = this.game, deer = this.kind === 'deer';
    if (this.mode === 'bolt') return;
    this.modeT = (this.modeT || 0) + 0.75;
    // the herd follows whichever of them took fright
    if (this.pack.fled && g.time - this.pack.fled < 3) { this.bolt(this.pack.from.x, this.pack.from.z); return; }
    // an engine: deer lift their heads at a long way off, stare a moment, and go; boar only close to
    for (const u of g.units) {
      if (!u.alive) continue;
      const d = Math.hypot(u.st.x - this.x, u.st.z - this.z), moving = Math.abs(u.st.speed) > 1;
      const warn = deer ? (moving ? 170 : 90) : (moving ? 60 : 35), flee = deer ? (moving ? 110 : 55) : (moving ? 40 : 22);
      if (d < flee || (this.alertT > 0 && this.modeT > 1.5 + rnd() * 1.5 && d < warn)) { this.bolt(u.st.x, u.st.z); return; }
      if (d < warn) {
        if (this.alertT <= 0) { this.alertT = 1; this.modeT = 0; this.dest = null; this.heading = Math.atan2(u.st.x - this.x, u.st.z - this.z); }
        return;
      }
    }
    // people on foot
    for (const s of g.soldiers) {
      if (!s.alive || Math.abs(s.x - this.x) > 45 || Math.abs(s.z - this.z) > 45) continue;
      if (Math.hypot(s.x - this.x, s.z - this.z) < (deer ? 40 : 22)) { this.bolt(s.x, s.z); return; }
    }
    this.alertT = 0;
    if (this.fear > 0.5) return;
    // grazing, a few steps on, grazing again; the herd drifts slowly over its ground
    if (this.dest) { this.mode = 'roam'; return; }
    if (rnd() < 0.12) {
      if (rnd() < 0.05) { this.pack.x += (rnd() - 0.5) * 30; this.pack.z += (rnd() - 0.5) * 30; }
      const a = rnd() * TAU, r = 2 + rnd() * 12;
      this.dest = { x: this.pack.x + Math.cos(a) * r, z: this.pack.z + Math.sin(a) * r };
      this.mode = 'roam';
    } else this.mode = 'feed';
  }
}
