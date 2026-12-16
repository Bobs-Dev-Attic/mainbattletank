// The crew at their repairs: when the player orders it (game.js orderRepair) two of the tank's crew
// climb out of the hatches, walk to the work (one at the track, one at the engine deck) and kneel
// there hammering and heaving, with sparks flying; when the job is done, or the tank has to move,
// they climb back in.
import { makeSoldier } from './models.js';
import { poseFor, applyPose, NPOSE } from './infantry.js';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';

const TAU = Math.PI * 2;

export class RepairCrew {
  constructor(game) {
    this.game = game;
    this.men = [];
  }

  /** Two men out of u's hatches. */
  start(u) {
    this.stop(true);
    this.unit = u;
    const spec = u.spec;
    // where each works, in the hull's own frame: [right, forward], facing across the tank
    const jobs = [
      { at: [spec.width / 2 + 0.85, 0.4], face: -Math.PI / 2, job: 0 }, // the near track
      { at: [0, -spec.length / 2 - 0.9], face: 0, job: 1 }, // the engine deck, from behind
    ];
    this.men = jobs.map((j, i) => {
      const m = makeSoldier(false, 'army', i);
      this.game.world.scene.add(m.root);
      return { ...m, ...j, t: i * 0.7, ph: Math.random() * TAU, P: new Float32Array(NPOSE), seed: [Math.random(), Math.random(), Math.random(), Math.random()], phase: 'out', k: 0 };
    });
  }

  /** fast: gone at once (the tank is moving off). Otherwise they walk back and climb in. */
  stop(fast = false) {
    for (const m of this.men) {
      if (fast) { this.game.world.scene.remove(m.root); m.gone = true; } else { m.phase = 'back'; m.k = 0; }
    }
    if (fast) this.men = [];
  }

  update(dt) {
    const u = this.unit;
    if (!this.men.length || !u) return;
    const st = u.st, spec = u.spec;
    for (const m of this.men) {
      m.t += dt;
      const hx = u.world(0, spec.height, 0.5), spotW = u.world(m.at[0], 0, m.at[1]);
      const sx = spotW.x, sz = spotW.z, sy = groundHeight(sx, sz);
      m.k = Math.min(1, m.k + dt / 2.2);
      const e = m.k * m.k * (3 - 2 * m.k);
      let x, y, z, state, heading;
      if (m.phase === 'out' || m.phase === 'back') {
        const f = m.phase === 'out' ? e : 1 - e;
        x = hx.x + (sx - hx.x) * f; z = hx.z + (sz - hx.z) * f;
        // down from the hatch in the first part of the walk, and back up at the end
        const d = Math.min(1, f * 2.2);
        y = (hx.y) + (sy - hx.y) * d;
        state = 'walk'; m.ph += dt * 7;
        heading = Math.atan2(sx - hx.x, sz - hx.z) * (m.phase === 'out' ? 1 : 1) + (m.phase === 'back' ? Math.PI : 0);
        if (m.phase === 'out' && m.k >= 1) { m.phase = 'work'; }
        if (m.phase === 'back' && m.k >= 1) { m.gone = true; this.game.world.scene.remove(m.root); continue; }
      } else {
        x = sx; z = sz; y = sy; state = 'repair';
        heading = st.heading + m.face;
        // sparks off the work, now and then
        if (Math.random() < dt * 3 && this.game.effects.sparks) {
          const w = u.world(m.at[0] * 0.7, 0.5, m.at[1] + (m.job ? 0 : 0.3));
          this.game.effects.sparks({ x: w.x, y: w.y, z: w.z }, { x: 0, y: 1, z: 0 }, 5);
          if (!m.sndT || this.game.time - m.sndT > 1.6) { m.sndT = this.game.time; play('repair_work', { at: { x: w.x, y: w.y, z: w.z }, ref: 20, vol: 0.8 }); }
        }
      }
      poseFor(state, { ph: m.ph, t: m.t, seed: m.seed, job: m.job }, m.P);
      applyPose(m.P, m.bones, m.root, x, y, z, heading);
    }
    this.men = this.men.filter((m) => !m.gone);
  }

  clear() { this.stop(true); this.unit = null; }
}
