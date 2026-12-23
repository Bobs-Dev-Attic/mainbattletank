// Wild dogs: packs that roam the streets, nose through the rubbish and go to the dead, bark at
// whatever comes close, and bolt from gunfire, blasts and vehicles. A round or a blast kills one.
import { makeDog, makeBeast, beastLeg } from './models.js';
import { animateLegs } from './gait.js';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import { dogCall, packBark, gallop, bellFor, bellGap, deathCry, stockCall, alertCall, ANIMAL } from './animalsound.js';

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
      if (rnd() < 0.5) this.voice(0.6, 1.1 + rnd() * 0.3);
    }
  }

  /** Shot, or caught by a blast. */
  kill(dir) {
    if (!this.alive) return;
    this.alive = false; this.deadT = 0;
    this.side = (dir && (dir.x * Math.cos(this.heading) - dir.z * Math.sin(this.heading)) > 0) ? -1 : 1;
    play(deathCry(this.kind || 'dog', this.cry || 'dog_yelp'), { at: { x: this.x, y: this.y, z: this.z }, ref: 15, vol: 0.8 });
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
      // (each lies a little differently: the legs set at their own angles)
      this.pose ??= { fl: (rnd() - 0.5) * 0.9, fr: (rnd() - 0.5) * 0.9, bl: (rnd() - 0.5) * 0.9, br: (rnd() - 0.5) * 0.9, head: (rnd() - 0.5) * 0.6 };
      for (const l of ['fl', 'fr', 'bl', 'br']) B[l].rotation.x = ((l[0] === 'f' ? -0.5 : 0.4) + this.pose[l]) * this.fall;
      B.head.rotation.x = (0.3 + this.pose.head) * this.fall;
      if (B.fl2) for (const l of ['fl2', 'fr2', 'bl2', 'br2']) B[l].rotation.x = 0.4 * this.fall; // the knees fold as it goes down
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
    // the gait (gait.js): a walk, a trot or a gallop, the legs bending at the knee
    const s = this.speed;
    animateLegs(this, dt, B, s, 0.42);
    this.ph += dt * (s > 5 ? s * 1.9 : s * 3.2);
    const sniff = this.mode === 'feed' || (s < 0.2 && Math.sin(this.t * 0.7 + this.x) > 0.3);
    B.head.rotation.x = sniff ? 0.7 + Math.sin(this.t * 6) * 0.08 : -0.1 + (s > 5 ? 0.15 : 0);
    B.head.rotation.y = s < 0.2 ? Math.sin(this.t * 0.5) * 0.4 : 0;
    B.tail.rotation.y = Math.sin(this.t * (this.fear > 1 ? 4 : 9)) * (this.fear > 1 ? 0.1 : 0.45);
    B.tail.rotation.x = this.fear > 1 ? 0.6 : -0.2; // tucked when frightened
    this.model.position.set(this.x, this.y + (s > 5 ? Math.abs(Math.sin(this.ph)) * 0.08 : 0), this.z);
    this.model.rotation.set(0, this.heading, 0);
    // barking at whatever comes near
    this.barkT -= dt;
    if (this.barkT <= 0) {
      this.barkT = 4 + rnd() * 12;
      const P = g.player && g.player.st;
      const d = P ? Math.hypot(P.x - this.x, P.z - this.z) : Infinity;
      // a bark carries to the tank close by; a howl in the night much further
      if (d < 60 || (g.night && d < 160)) this.voice(0.5, 0.9 + rnd() * 0.4, d >= 60);
    }
  }

  /** Give voice (animalsound.js): a growl over its food at someone close, a whine when it's
   *  frightened, a howl at night, or a bark, which sets the pack off if another's just barked.
   *  far: only a howl will do (the tank's too far off to hear a bark). */
  voice(vol, rate, far = false) {
    const g = this.game, at = { x: this.x, y: this.y, z: this.z };
    const feed = this.mode === 'feed';
    const rival = feed && g.dogs.some((d) => d !== this && d.alive && !d.kind && d.mode === 'feed' && d.food === this.food);
    const engine = !feed && g.units.some((u) => u.alive && Math.abs(u.st.speed) > 1.5 && Math.abs(u.st.x - this.x) < 40 && Math.abs(u.st.z - this.z) < 40);
    let id = dogCall({ mode: this.mode, fear: this.fear, night: g.night, near: feed ? this.nearest() : Infinity, rival, engine });
    if (far && id !== 'dog_howl') return;
    if (id === 'dog_bark') { id = packBark(this.pack, g.time || 0); if (!id) return; }
    const R = { dog_howl: [45, 0.55], dog_pack: [30, 0.75], dog_growl: [8, 0.6], dog_whine: [8, 0.45], dog_gnaw: [4, 0.5], dog_snarl: [12, 0.7], dog_chase: [25, 0.8] }[id];
    play(id, { at, ref: R ? R[0] : 20, vol: R ? R[1] : vol, rate: id === 'dog_bark' ? rate : 0.92 + rnd() * 0.16 });
  }

  /** How far (m) to the nearest person on foot or vehicle, looking only close by. */
  nearest() {
    const g = this.game, R = ANIMAL.growl;
    let best = Infinity;
    for (const s of g.soldiers) { if (!s.alive || Math.abs(s.x - this.x) > R || Math.abs(s.z - this.z) > R) continue; best = Math.min(best, Math.hypot(s.x - this.x, s.z - this.z)); }
    for (const u of g.units) { if (!u.alive || Math.abs(u.st.x - this.x) > R + 4 || Math.abs(u.st.z - this.z) > R + 4) continue; best = Math.min(best, Math.hypot(u.st.x - this.x, u.st.z - this.z) - 3); }
    return best;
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
      if (this.mode !== 'bolt' && rnd() < 0.35) this.voice(0.6, 1.1 + rnd() * 0.3);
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
// in the undergrowth, that crash off grunting when anything comes close. And the livestock: goats
// and sheep in the hills of the highlands, camels in the desert, that graze round a village, shy of
// an engine but tame about people, and move off a little way rather than bolt for the horizon.

// What each beast does: its gaits (m/s), the distances at which it looks up (warn) and goes (flee)
// from a vehicle moving / standing and from a man on foot, how far it runs, its cry, its size, how
// low it grazes, and whether it bounds.
const KIND = {
  deer: { sp: { bolt: 11, go: 2.5, roam: 1.1 }, warn: [170, 90], flee: [110, 55], foot: 40, run: 120, cry: 'deer_alarm', size: [0.9, 0.2], graze: 1.25, bound: true },
  boar: { sp: { bolt: 7, go: 2.2, roam: 0.9 }, warn: [60, 35], flee: [40, 22], foot: 22, run: 70, cry: 'boar_grunt', size: [0.85, 0.3], graze: 0.55 },
  goat: { sp: { bolt: 7.5, go: 2, roam: 0.9 }, warn: [80, 40], flee: [45, 20], foot: 12, run: 45, cry: 'goat_bleat', alarm: 'goat_scream', size: [0.85, 0.3], graze: 0.9, stock: true, call: 5 },
  sheep: { sp: { bolt: 6, go: 1.8, roam: 0.8 }, warn: [70, 35], flee: [40, 18], foot: 10, run: 40, cry: 'sheep_bleat', alarm: 'sheep_alarm', size: [0.9, 0.25], graze: 0.8, stock: true, call: 7 },
  cow: { sp: { bolt: 5.5, go: 1.6, roam: 0.7 }, warn: [60, 30], flee: [32, 14], foot: 8, run: 35, cry: 'cow_moo', alarm: 'cow_bellow', size: [0.95, 0.15], graze: 0.7, stock: true, call: 8 },
  // a donkey is not much given to bolting: it trots off a short way and turns to look
  donkey: { sp: { bolt: 6, go: 1.6, roam: 0.6 }, warn: [55, 28], flee: [30, 12], foot: 7, run: 25, cry: 'donkey_bray', alarm: 'donkey_alarm', size: [0.9, 0.15], graze: 0.75, stock: true, call: 14 },
  // cats prowl round the houses, keep out of everyone's way, and are off at the sight of a dog
  cat: { sp: { bolt: 7, go: 1.3, roam: 0.5 }, warn: [40, 20], flee: [22, 10], foot: 6, run: 25, cry: 'cat_meow', alarm: 'cat_hiss', size: [0.85, 0.3], graze: 0.3, call: 14, dogs: 10 },
  // chickens peck about the yards, scatter squawking at anything that comes near, and soon settle
  chicken: { sp: { bolt: 4, go: 1, roam: 0.4 }, warn: [35, 18], flee: [20, 9], foot: 3.5, run: 14, cry: 'chicken_cluck', alarm: 'chicken_squawk', size: [0.9, 0.25], graze: 1.1, stock: true, call: 4 },
  camel: { sp: { bolt: 8, go: 1.9, roam: 0.9 }, warn: [90, 45], flee: [50, 22], foot: 14, run: 60, cry: 'camel_groan', alarm: 'camel_bellow', size: [0.95, 0.15], graze: 0.5, stock: true, call: 9 },
};
export const LIVESTOCK = Object.keys(KIND).filter((k) => KIND[k].stock);

export class Beast extends Dog {
  constructor(game, x, z, herd, kind) {
    const buck = (kind === 'deer' && rnd() < 0.35) || (kind === 'chicken' && !herd.rooster && (herd.rooster = true));
    super(game, x, z, herd, () => makeBeast(kind, Math.floor(rnd() * 3), buck));
    this.buck = buck;
    const K = this.K = KIND[kind];
    this.dodges = false; // they go long before a vehicle's near (think)
    this.kind = kind; this.barkT = Infinity; this.mode = 'feed'; this.alertT = 0; this.gruntT = 3 + rnd() * 15;
    this.sp = { ...K.sp, bolt: K.sp.bolt + rnd() * 2 };
    this.cry = K.cry; this.stock = !!K.stock;
    this.model.scale.setScalar(K.size[0] + rnd() * K.size[1]);
    this.bell = bellFor(kind, rnd()); this.bellT = rnd() * 4; // some of the herd wear a bell
  }

  /** Livestock is somebody's living: a kill costs points. */
  kill(dir) {
    const was = this.alive;
    super.kill(dir);
    if (was && this.stock) {
      const g = this.game; g.score -= 40;
      if (g.time - (g.roeAt ?? -99) > 8) { g.roeAt = g.time; g.say('LIVESTOCK KILLED! CHECK FIRE!', 'radio'); }
    }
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
    const a = Math.atan2(dx / l, dz / l) + (rnd() - 0.5) * 0.6, r = this.K.run * (1 + rnd() * 0.8);
    this.dest = { x: this.x + Math.sin(a) * r, z: this.z + Math.cos(a) * r };
    this.mode = 'bolt'; this.alertT = 0; this.fear = Math.max(this.fear, 3);
    // the first to go gives the alarm (a deer's bark, a boar's grunt), and the rest follow
    if (!this.pack.fled || this.game.time - this.pack.fled > 4) {
      this.pack.fled = this.game.time; this.pack.from = { x: fx ?? this.x, z: fz ?? this.z };
      play(this.K.alarm || this.cry, { at: { x: this.x, y: this.y, z: this.z }, ref: 25, vol: 0.7, rate: 0.9 + rnd() * 0.25 });
      this.hooves();
    }
  }

  update(dt) {
    super.update(dt);
    if (!this.alive) return;
    const B = this.bones, s = this.speed;
    // grazing: the head right down to the grass; alert: up high, ears to the noise
    const graze = this.mode === 'feed' && s < 0.3 && this.alertT <= 0;
    const want = this.alertT > 0 ? -0.35 : graze ? this.K.graze + Math.sin(this.t * 3) * 0.05 : s > 5 ? 0.1 : 0;
    this.headX = (this.headX ?? 0) + (want - (this.headX ?? 0)) * Math.min(1, dt * 4);
    B.head.rotation.x = this.headX;
    B.head.rotation.y = this.alertT > 0 ? Math.sin(this.t * 0.8) * 0.2 : B.head.rotation.y;
    if (B.fl2) { const gait = animateLegs(this, dt, B, s, (this.legH ??= beastLeg(this.kind))); if (gait === 1 && this.mode !== 'feed') B.head.rotation.x += Math.sin(this.gp * 2) * 0.06; }
    // a deer bounds: the whole body lifts at each stride
    if (this.K.bound && s > 5) this.model.position.y = this.y + Math.abs(Math.sin(this.ph)) * 0.35;
    // the herd's hooves drumming as it runs; the bells clanking
    if (this.mode === 'bolt' && s > 3 && this.game.time - (this.pack.hoofAt ?? -99) > 2.2) this.hooves();
    if (this.bell && (this.bellT -= dt) <= 0) {
      this.bellT = bellGap(s);
      const cp = this.game.camera.position;
      if ((cp.x - this.x) ** 2 + (cp.z - this.z) ** 2 < ANIMAL.bellRange ** 2) play('stock_bell', { at: { x: this.x, y: this.y + 0.8, z: this.z }, ref: 8, vol: s > 4 ? 0.45 : 0.3, rate: this.bell.rate * (0.95 + rnd() * 0.1) });
    }
    this.gruntT -= dt;
    if ((this.kind === 'boar' || this.K.call) && this.gruntT <= 0) {
      this.gruntT = (this.K.call || 6) + rnd() * 18;
      const cp = this.game.camera.position;
      const near = Math.hypot(cp.x - this.x, cp.z - this.z), id = stockCall(this.kind, this.cry, near, rnd, this.buck, this.game.night);
      const quiet = this.kind === 'chicken' && this.game.night; // roosting
      if (near < (id === 'rooster_crow' ? 120 : 60) && !quiet) play(id, { at: { x: this.x, y: this.y + 1, z: this.z }, ref: id === 'camel_chew' || id === 'cow_chew' || id === 'donkey_grunt' || id === 'cat_mew' ? 4 : id === 'cat_yowl' ? 25 : id === 'rooster_crow' ? 35 : id === 'sheep_flock' || id === 'donkey_bray' ? 25 : 10, vol: 0.4, rate: 0.85 + rnd() * 0.3 });
    }
  }

  /** The herd's hooves as it runs, from this one (once every couple of seconds for the herd). */
  hooves() {
    const h = gallop(this.kind), cp = this.game.camera.position;
    this.pack.hoofAt = this.game.time;
    if (h && (cp.x - this.x) ** 2 + (cp.z - this.z) ** 2 < 180 * 180) play(h.id, { at: { x: this.x, y: this.y, z: this.z }, ref: 20, vol: h.vol, rate: h.rate * (0.95 + rnd() * 0.1) });
  }

  think() {
    const g = this.game, K = this.K;
    if (this.mode === 'bolt') return;
    this.modeT = (this.modeT || 0) + 0.75;
    // the herd follows whichever of them took fright
    if (this.pack.fled && g.time - this.pack.fled < 3) { this.bolt(this.pack.from.x, this.pack.from.z); return; }
    // an engine: deer lift their heads at a long way off, stare a moment, and go; boar only close to
    for (const u of g.units) {
      if (!u.alive) continue;
      const d = Math.hypot(u.st.x - this.x, u.st.z - this.z), moving = Math.abs(u.st.speed) > 1;
      const warn = K.warn[moving ? 0 : 1], flee = K.flee[moving ? 0 : 1];
      if (d < flee || (this.alertT > 0 && this.modeT > 1.5 + rnd() * 1.5 && d < warn)) { this.bolt(u.st.x, u.st.z); return; }
      if (d < warn) {
        if (this.alertT <= 0) {
          this.alertT = 1; this.modeT = 0; this.dest = null; this.heading = Math.atan2(u.st.x - this.x, u.st.z - this.z);
          const a = alertCall(this.kind); // one of the herd gives the warning, not every head that comes up
          if (a && g.time - (this.pack.alertAt ?? -99) > 8) { this.pack.alertAt = g.time; play(a, { at: { x: this.x, y: this.y + 1, z: this.z }, ref: 12, vol: 0.55, rate: 0.9 + rnd() * 0.2 }); }
        }
        return;
      }
    }
    // a cat and a dog
    if (K.dogs) for (const d of g.dogs) {
      if (d.kind || !d.alive || Math.abs(d.x - this.x) > K.dogs || Math.abs(d.z - this.z) > K.dogs) continue;
      if (Math.hypot(d.x - this.x, d.z - this.z) < K.dogs) { this.bolt(d.x, d.z); return; }
    }
    // people on foot
    for (const s of g.soldiers) {
      if (!s.alive || Math.abs(s.x - this.x) > 45 || Math.abs(s.z - this.z) > 45) continue;
      if (Math.hypot(s.x - this.x, s.z - this.z) < K.foot) { this.bolt(s.x, s.z); return; }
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
