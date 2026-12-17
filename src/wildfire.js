// Grass fires: a shell, a burning wreck or a flare landing among dry scrub sets it alight, and the
// fire creeps from bush to bush, faster downwind, until it runs out of scrub or comes to rain or
// snow. What burns is left a black scar and smoulders a while. Capped, so it can't take over.
import * as THREE from 'three';

const MAX = 30, STEP = 0.5;

export class Wildfire {
  constructor(game) { this.game = game; this.fires = []; this.acc = 0; }

  clear() { this.fires = []; this.acc = 0; }

  /** Is the ground dry enough to burn? */
  dry() {
    const g = this.game;
    return !(g.weather && g.weather.precip) && !(g.season && g.season.snow > 0.2);
  }

  /** Set a bush alight (a prop from world.props). */
  ignite(p) {
    const g = this.game;
    if (p.kind !== 'bush' || p.lit || this.fires.length >= MAX) return;
    p.lit = true;
    g.world.burn(p);
    const o = new THREE.Object3D();
    o.position.set(p.x, p.y + 0.4, p.z);
    const life = 9 + Math.random() * 9;
    g.effects.burn(o, life, 0.5 + p.s * 0.35, 0);
    this.fires.push({ p, t: 0, life });
  }

  /** Light every bush within r of a point (a wreck or a landed flare), some of them. */
  near(x, z, r, chance = 0.6) {
    if (!this.dry()) return;
    for (const p of this.game.world.propsNear(x, z, r)) if (p.kind === 'bush' && Math.random() < chance) this.ignite(p);
  }

  update(dt) {
    if (!this.fires.length) return;
    const g = this.game;
    this.acc += dt;
    const step = this.acc >= STEP;
    if (step) this.acc -= STEP;
    const wind = (g.weather && g.weather.wind) || [0, 0], ws = Math.hypot(wind[0], wind[1]), dry = this.dry();
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i];
      f.t += dt;
      if (f.t >= f.life) {
        this.fires.splice(i, 1);
        g.effects.scar(f.p.x, f.p.z, f.p.s * 1.8, 0.4);
        g.effects.smoulder(f.p.x, f.p.z, 20 + Math.random() * 20, 0.4);
        if (f.p.state === 'ok') g.world.setProp(f.p, 'flat'); // burnt down to ash
        continue;
      }
      if (!step || f.t < 2) continue;
      if (!dry) { f.life = Math.min(f.life, f.t + 1); continue; } // rain puts it out
      // the fire reaches for its neighbours, downwind most of all
      for (const n of g.world.propsNear(f.p.x, f.p.z, 26)) {
        if (n.kind !== 'bush' || n.lit) continue;
        const dx = n.x - f.p.x, dz = n.z - f.p.z, d = Math.hypot(dx, dz) || 1;
        const down = ws > 0.01 ? (dx * wind[0] + dz * wind[1]) / (d * ws) : 0;
        if (Math.random() < (0.12 + 0.14 * Math.max(0, down)) * Math.max(0, 1 - d / 26)) this.ignite(n);
      }
    }
  }
}
