// Wild dogs: packs that roam the streets, nose through the rubbish and go to the dead, bark at
// whatever comes close, and bolt from gunfire, blasts and vehicles. A round or a blast kills one.
import { makeDog } from './models.js';
import { groundHeight } from './terrain.js';
import { hitBuilding } from './world.js';
import { play } from './audio.js';

const rnd = Math.random, TAU = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Dog {
  constructor(game, x, z, pack) {
    this.game = game;
    this.x = x; this.z = z; this.y = groundHeight(x, z);
    this.pack = pack; // { x, z }: the pack's ground, shared
    this.heading = rnd() * TAU;
    const m = makeDog(Math.floor(rnd() * 5));
    this.model = m.root; this.mesh = m.mesh; this.bones = m.bones;
    const s = 0.85 + rnd() * 0.35;
    this.model.scale.setScalar(s);
    game.world.scene.add(this.model);
    this.alive = true; this.mode = 'roam'; this.t = rnd() * 10; this.ph = rnd() * TAU;
    this.dest = null; this.speed = 0; this.fear = 0; this.barkT = 3 + rnd() * 10; this.thinkT = 0;
    this.deadT = 0; this.fall = 0;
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
    play('dog_yelp', { at: { x: this.x, y: this.y, z: this.z }, ref: 15, vol: 0.8 });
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
        sp = this.mode === 'bolt' ? 8.5 : this.mode === 'go' ? 3.2 : 1.6;
        const nx = this.x + Math.sin(this.heading) * sp * dt, nz = this.z + Math.cos(this.heading) * sp * dt;
        if (hitBuilding(g.world.buildings, nx, nz, 0.3)) { this.heading += (rnd() < 0.5 ? 1 : -1) * 1.2; sp = 0; }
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
