// The horses' voices, for every horse-drawn cart and wagon (on the road or parked in a village):
// a whinny across the fields now and then, a soft nicker and a shake of the harness while it stands,
// a shrill scream when a gun goes off or a blast lands near or a tank rumbles right past, and the
// scream of a horse hit when its cart is shot up. Their hooves and their idle breathing are the
// cart's engine sounds (enginesound.js).
import { play } from './audio.js';
import { HORSE, horseCall } from './animalsound.js';

const rnd = Math.random;

export class HorseVoices {
  constructor(game) { this.game = game; this.state = new Map(); this.screamAt = -99; }

  reset() { this.state.clear(); this.screamAt = -99; }

  /** This cart's own memory: when it next calls, when it was last frightened, whether it's dead. */
  of(u) {
    let s = this.state.get(u);
    if (!s) { s = { callT: HORSE.firstCall * rnd(), spookAt: -99, dead: false }; this.state.set(u, s); }
    return s;
  }

  /** A shot or a blast at P (r: how far it frightens): the horses near it scream and toss their heads. */
  scare(P, r) {
    const g = this.game;
    for (const u of g.units) {
      if (!u.spec || !u.spec.horses || !u.alive || u.disabled) continue;
      const d = Math.hypot(u.st.x - P.x, u.st.z - P.z);
      if (d < Math.min(r, HORSE.spook)) this.spook(u);
    }
  }

  spook(u) {
    const g = this.game, s = this.of(u);
    if (g.time - s.spookAt < HORSE.spookGap) return;
    s.spookAt = g.time;
    const at = { x: u.st.x + Math.sin(u.st.heading) * u.spec.length * 0.45, y: u.st.y + 1.6, z: u.st.z + Math.cos(u.st.heading) * u.spec.length * 0.45 };
    // one scream at a time over the whole valley; the others just jangle their harness
    if (g.time - this.screamAt > 3) { this.screamAt = g.time; play('horse_scream', { at, ref: 30, vol: 0.8, rate: 0.92 + rnd() * 0.16 }); }
    play('horse_harness', { at, ref: 10, vol: 0.6, rate: 1.1 + rnd() * 0.15 });
  }

  update(dt) {
    const g = this.game, cp = g.camera.position;
    for (const u of g.units) {
      if (!u.spec || !u.spec.horses) continue;
      const s = this.of(u), st = u.st;
      const at = { x: st.x + Math.sin(st.heading) * u.spec.length * 0.45, y: st.y + 1.6, z: st.z + Math.cos(st.heading) * u.spec.length * 0.45 };
      // its cart shot up: the horses' last cry
      if ((!u.alive || u.disabled) && !s.dead) {
        s.dead = true;
        play('horse_dying', { at, ref: 25, vol: 0.85, rate: 0.95 + rnd() * 0.1 });
        continue;
      }
      if (s.dead) continue;
      // a tank grinding past close
      for (const o of g.units) {
        if (o === u || !o.alive || !(o.kind === 'abrams' || o.kind === 'enemyTank' || o.kind === 'ifv' || o.kind === 'avlb')) continue;
        if (Math.abs(o.st.speed || 0) > 2 && Math.hypot(o.st.x - st.x, o.st.z - st.z) < HORSE.tankNear) { this.spook(u); break; }
      }
      if ((s.callT -= dt) > 0) continue;
      s.callT = HORSE.callGap[0] + rnd() * (HORSE.callGap[1] - HORSE.callGap[0]);
      const near = Math.hypot(cp.x - at.x, cp.z - at.z);
      if (near > HORSE.hear) continue;
      const id = horseCall({ moving: Math.abs(st.speed) > 0.5, near, pair: u.spec.horses > 1 }, rnd);
      if (id) play(id, { at, ref: id === 'horse_neigh' ? 25 : 8, vol: id === 'horse_neigh' ? 0.6 : 0.45, rate: (u.spec.horses > 1 ? 0.94 : 1) * (0.94 + rnd() * 0.12) });
    }
  }
}
