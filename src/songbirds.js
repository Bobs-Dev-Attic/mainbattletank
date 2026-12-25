// The everyday birds round the tank by day (wildsound.js has which, where and when): one calling
// now and then from somewhere in the trees, the scrub or the rooftops round the ear; the dawn
// chorus at first light (a loop, with the insects'); and the town pigeons that clatter up off the
// roofs in a flock when a gun goes off near the houses. Gunfire close by and they fall silent.
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import { birdGap, pickBird, dawnChorus, SONGBIRDS as SB } from './wildsound.js';
import { settings } from './storage.js';

const rnd = Math.random;

export class Songbirds {
  constructor(game) { this.game = game; this.reset(); }
  reset() { this.callT = 3 + rnd() * 6; this.pigeonAt = -1e9; this.townT = 0; this.town = false; this.flush = null; }
  clear() {}

  /** Whether there are houses within 60 m of (x, z). */
  nearHouses(x, z) {
    const B = this.game.world.buildings || [];
    return B.some((b) => !b.wall && Math.abs(b.x - x) < 60 && Math.abs(b.z - z) < 60);
  }

  /** o: the insects' conditions (game.insects), with hour and rise. Returns the dawn chorus gain. */
  update(dt, o) {
    const g = this.game, c = g.camera.position;
    if (this.flush && g.time >= this.flush.t) { const f = this.flush; this.flush = null; play('pigeon_flush', { at: f, ref: 30, vol: 0.6, rate: 0.9 + rnd() * 0.2 }); }
    if ((this.townT -= dt) <= 0) { this.townT = 2; this.town = this.nearHouses(c.x, c.z); }
    const p = { ...o, town: this.town, sea: o.terrain === 'coast' && c.z < -430, season: g.seasonKey ?? settings().season };
    if ((this.callT -= dt) <= 0) {
      const gap = birdGap(p);
      this.callT = gap ?? 5;
      const id = gap != null && pickBird(p);
      if (id) {
        const a = rnd() * Math.PI * 2, r = SB.range[0] + rnd() * (SB.range[1] - SB.range[0]);
        const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
        play(id, { at: { x, y: groundHeight(x, z) + 3 + rnd() * 6, z }, ref: id === 'gull_cry' ? 40 : 20, vol: 0.45, rate: 0.92 + rnd() * 0.16 });
      }
    }
    return dawnChorus(p);
  }

  /** A gun or a blast at P: the pigeons go up off the roofs, if it's by day near the houses. */
  scare(P) {
    const g = this.game;
    if (g.night || g.time - this.pigeonAt < SB.pigeonGap || !this.nearHouses(P.x, P.z)) return;
    const c = g.camera.position;
    if (Math.hypot(P.x - c.x, P.z - c.z) > 250) return;
    this.pigeonAt = g.time;
    const a = rnd() * Math.PI * 2, x = P.x + Math.cos(a) * 30, z = P.z + Math.sin(a) * 30;
    this.flush = { t: g.time + 0.3 + rnd() * 0.5, x, y: groundHeight(x, z) + 8, z }; // (a moment after the bang)
  }
}
