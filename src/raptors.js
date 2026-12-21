// Birds of prey over open country by day: a buzzard or two wheeling over the Balkan hills, golden
// eagles high over the Afghan mountains, a falcon over the desert, a black kite over Mogadishu.
// Each soars on its own wide circle, which drifts over the country round the tank, calls now and
// then, and every so often folds its wings and stoops at something on the ground, then beats its
// way back up. Gunfire or a blast close by and it calls in alarm and climbs away, to come back in
// a while. None at night or in foul weather; at dusk they go. (wildsound.js has their kinds.)
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import { makeBird } from './scavengers.js';
import { RAPTOR, raptorCount, callGap } from './wildsound.js';

const rnd = Math.random, TAU = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const LOOK = {
  buzzard: { body: '#6b4a30', wing: '#5a3e28', tip: '#2a2018', head: '#7a5a3e', ruff: '#cbb69a' },
  eagle: { body: '#4a3423', wing: '#3e2c1e', tip: '#1e1712', head: '#b08a50', ruff: '#5a4030' },
  falcon: { body: '#7a7468', wing: '#5f5a52', tip: '#2e2c2a', head: '#3a3632', ruff: '#d8d0c0' },
  kite: { body: '#5a4232', wing: '#4a3628', tip: '#221a14', head: '#8a7a68', ruff: '#6a5240' },
};

const CALL_RANGE = 650; // m: calls further from the camera than this aren't played
const STOOP_HEARD = 70; // m: the rush of a stoop is heard this close

class Raptor {
  constructor(game, K) {
    this.game = game; this.K = K; this.kind = K.kind;
    const m = makeBird({ span: K.span, ...LOOK[K.kind] });
    Object.assign(this, { root: m.root, headB: m.head, L: m.L, R: m.R, legs: m.legs });
    m.legs.visible = false;
    game.world.scene.add(this.root);
    this.pickCentre();
    this.alt = K.alt[0] + rnd() * (K.alt[1] - K.alt[0]);
    this.ring = K.ring[0] + rnd() * (K.ring[1] - K.ring[0]);
    this.a = rnd() * TAU; this.dir = rnd() < 0.5 ? 1 : -1;
    this.x = this.cx + Math.cos(this.a) * this.ring; this.z = this.cz + Math.sin(this.a) * this.ring;
    this.y = groundHeight(this.x, this.z) + this.alt;
    this.heading = this.a + this.dir * Math.PI / 2; this.bank = 0; this.pitch = 0; this.flap = 0; this.wingsUp = 0; this.tuck = 0;
    this.mode = 'soar'; this.modeT = 0; this.t = rnd() * 10;
    this.callT = callGap(false); this.stoopT = 25 + rnd() * 50; this.driftT = 20 + rnd() * 20;
  }

  /** A new circle somewhere over the country round the tank. */
  pickCentre() {
    const P = this.game.player ? this.game.player.st : { x: 0, z: 0 }, a = rnd() * TAU, r = 120 + rnd() * 230;
    this.cx = P.x + Math.cos(a) * r; this.cz = P.z + Math.sin(a) * r;
  }

  /** Gunfire or a blast at (fx, fz): up and away, calling. */
  scare(fx, fz) {
    if (this.mode === 'flee' || this.mode === 'leave') return;
    this.mode = 'flee'; this.modeT = 0;
    this.heading = Math.atan2(this.x - fx, this.z - fz) + (rnd() - 0.5) * 0.6;
    this.callT = 0.3 + rnd() * 0.6;
  }

  update(dt) {
    const g = this.game, K = this.K;
    this.t += dt; this.modeT += dt;
    if (g.night && this.mode !== 'leave') { this.mode = 'leave'; this.modeT = 0; }
    const gy = groundHeight(this.x, this.z);
    let want, sp = K.speed, beat = false;
    switch (this.mode) {
      case 'soar': {
        // round its circle, the circle itself drifting; now and then it stoops
        if ((this.driftT -= dt) <= 0) { this.driftT = 25 + rnd() * 30; const ox = this.cx, oz = this.cz; this.pickCentre(); this.cx = ox + (this.cx - ox) * 0.3; this.cz = oz + (this.cz - oz) * 0.3; }
        this.a = Math.atan2(this.z - this.cz, this.x - this.cx) + this.dir * 0.45;
        want = { x: this.cx + Math.cos(this.a) * this.ring, y: groundHeight(this.cx, this.cz) + this.alt + Math.sin(this.t * 0.2) * 6, z: this.cz + Math.sin(this.a) * this.ring };
        if ((this.stoopT -= dt) <= 0) {
          this.stoopT = 40 + rnd() * 60;
          const a = rnd() * TAU, r = rnd() * this.ring;
          this.prey = { x: this.cx + Math.cos(a) * r, z: this.cz + Math.sin(a) * r };
          this.mode = 'stoop'; this.modeT = 0; this.rushed = false;
        }
        break;
      }
      case 'stoop': { // wings folded, falling on its prey
        const p = this.prey, py = groundHeight(p.x, p.z) + 1;
        want = { x: p.x, y: py, z: p.z }; sp = K.speed * 2.2;
        const cp = g.camera.position;
        if (!this.rushed && (cp.x - this.x) ** 2 + (cp.y - this.y) ** 2 + (cp.z - this.z) ** 2 < STOOP_HEARD ** 2) { this.rushed = true; play('raptor_stoop', { at: { x: this.x, y: this.y, z: this.z }, ref: 15, vol: 0.6 }); }
        if (Math.hypot(p.x - this.x, p.z - this.z) < 3 && this.y - py < 3 || this.modeT > 15) {
          this.mode = 'climb'; this.modeT = 0;
          if ((cp.x - this.x) ** 2 + (cp.z - this.z) ** 2 < 60 * 60) play('wings_flap', { at: { x: this.x, y: this.y, z: this.z }, ref: 10, vol: 0.6, rate: 0.85 });
        }
        break;
      }
      case 'climb': // beating back up to its height
        want = { x: this.x + Math.sin(this.heading) * 30, y: gy + this.alt, z: this.z + Math.cos(this.heading) * 30 }; beat = true; sp = K.speed * 0.8;
        if (this.y > gy + this.alt * 0.7 || this.modeT > 20) { this.mode = 'soar'; this.modeT = 0; }
        break;
      case 'flee': // away and up, calling, then back to its round somewhere else
        want = { x: this.x + Math.sin(this.heading) * 40, y: gy + this.alt * 1.4, z: this.z + Math.cos(this.heading) * 40 }; beat = this.modeT < 4; sp = K.speed * 1.3;
        if (this.modeT > 18) { this.pickCentre(); this.mode = 'soar'; this.modeT = 0; }
        break;
      case 'leave': // dusk: off over the horizon
        want = { x: this.x + Math.sin(this.heading) * 60, y: this.y + 10, z: this.z + Math.cos(this.heading) * 60 };
        if (this.modeT > 45) { this.root.visible = false; return false; }
        break;
    }
    const dx = want.x - this.x, dz = want.z - this.z, dy = want.y - this.y;
    const turn = wrap(Math.atan2(dx, dz) - this.heading), rate = this.mode === 'stoop' ? 2.5 : 0.9;
    this.heading += Math.max(-rate * dt, Math.min(rate * dt, turn * 2 * dt));
    this.bank += (Math.max(-0.7, Math.min(0.7, -turn * 1.4)) - this.bank) * Math.min(1, dt * 2);
    this.x += Math.sin(this.heading) * sp * dt; this.z += Math.cos(this.heading) * sp * dt;
    const climb = this.mode === 'stoop' ? Math.max(-sp, Math.min(0, dy * 0.9)) : Math.max(-3, Math.min(beat ? 5 : 1.5, dy * 0.5));
    this.y += climb * dt;
    this.y = Math.max(this.y, groundHeight(this.x, this.z) + (this.mode === 'stoop' ? 0.8 : 4));
    this.pitch = this.mode === 'stoop' ? 0.9 : -climb * 0.05;
    // its calls
    if ((this.callT -= dt) <= 0) {
      this.callT = callGap(this.mode === 'flee');
      const cp = g.camera.position;
      if (this.mode !== 'leave' && (cp.x - this.x) ** 2 + (cp.z - this.z) ** 2 < CALL_RANGE ** 2) play(K.call, { at: { x: this.x, y: this.y, z: this.z }, ref: 80, vol: 0.5, rate: 0.95 + rnd() * 0.1 });
    }
    // wings: set and still on a soar (the tips flexing), beating on the climb, folded in a stoop
    this.tuck += ((this.mode === 'stoop' ? 1 : 0) - this.tuck) * Math.min(1, dt * 5);
    this.flap = beat ? this.flap + dt * 8 : this.flap;
    this.wingsUp = beat ? Math.sin(this.flap) * 0.8 : 0.08 + Math.sin(this.t * 0.9) * 0.04;
    const r = this.root, w = this.wingsUp;
    r.position.set(this.x, this.y, this.z);
    r.rotation.set(this.pitch, this.heading, this.bank, 'YXZ');
    this.L.g.rotation.set(0, -this.tuck * 1.1, -w); this.R.g.rotation.set(0, this.tuck * 1.1, w);
    this.L.outer.rotation.set(0, -this.tuck * 1.2, -w * 0.4); this.R.outer.rotation.set(0, this.tuck * 1.2, w * 0.4);
    return true;
  }

  remove() { this.game.world.scene.remove(this.root); }
}

export class Raptors {
  constructor(game) { this.game = game; this.birds = []; }

  /** The birds of prey of a mission's country, for its time of day and its weather. */
  reset() {
    this.clear();
    const g = this.game, T = g.world && g.world.T, w = g.weather || {};
    if (!T) return;
    const n = raptorCount({ terrain: T.terrain, night: g.night, rain: w.precip === 'rain' ? w.amt : 0, snowing: w.precip === 'snow', gale: w.gale, dust: w.dust });
    for (let i = 0; i < n; i++) this.birds.push(new Raptor(g, RAPTOR[T.terrain]));
  }

  /** Gunfire or a blast at P: the birds within r go. */
  scare(P, r) { for (const b of this.birds) if (Math.hypot(b.x - P.x, b.z - P.z) < r + 60) b.scare(P.x, P.z); }

  update(dt) {
    for (let i = this.birds.length - 1; i >= 0; i--) if (!this.birds[i].update(dt)) { this.birds[i].remove(); this.birds.splice(i, 1); }
  }

  clear() { for (const b of this.birds) b.remove(); this.birds = []; }
}
