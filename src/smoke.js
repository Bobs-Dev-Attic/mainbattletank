// Smoke grenades: the commander fires the tank's launchers and a screen of white smoke blooms a
// short way off, hiding the tank from anyone looking through it. The screen takes a couple of
// seconds to build, stands for about forty and thins out. The platoon uses it too: a wingman who
// is hurt and under fire screens himself and backs off. Nothing sees through it: not the enemy's
// gunners, nor ours (units.js canSee).
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import * as THREE from 'three';

const LIFE = 40, BUILD = 2.5, R = 13, COOL = 5;
const WHITE = new THREE.Color('#e8e8e4');

/** Does a screen of radius r at (cx, cz) lie across the line from a to b? */
export function crosses(ax, az, bx, bz, cx, cz, r) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / l2));
  return Math.hypot(ax + dx * t - cx, az + dz * t - cz) < r;
}

export class Smoke {
  constructor(game) { this.game = game; this.clouds = []; this.cool = 0; this.left = 4; this.t = 0; }

  reset() { this.clouds = []; this.cool = 0; this.left = 4; this.btn(); }

  btn() { this.game.hud.set('smoke-btn', `SMOKE<small>${this.cool > 0 ? `${Math.ceil(this.cool)}S` : this.left ? `${this.left} LEFT` : 'EMPTY'}</small>`); }

  /** The player's tank fires its launchers toward where the gun points. */
  call() {
    const g = this.game, P = g.player.st;
    if (!g.player.alive) return;
    if (this.left <= 0) { g.radioCall('SMOKE: LAUNCHERS EMPTY.', 'vo_smoke_empty'); return; }
    if (this.cool > 0) { g.say(`SMOKE: RELOADING. (${Math.ceil(this.cool)} S)`, 'radio'); return; }
    this.left--; this.cool = COOL;
    this.launch(P.x, P.z, P.heading + P.aimYaw);
    g.radioCall('SMOKE, SMOKE, SMOKE.', 'vo_smoke');
  }

  /** A salvo from (x, z) toward bearing a: three clouds in a fan thirty metres out. */
  launch(x, z, a) {
    for (const d of [-0.6, 0, 0.6]) {
      const cx = x + Math.sin(a + d) * 30, cz = z + Math.cos(a + d) * 30;
      this.clouds.push({ x: cx, z: cz, y: groundHeight(cx, cz), age: 0, acc: 0 });
    }
    play('smoke_launch', { at: { x, y: groundHeight(x, z) + 2, z }, ref: 40, vol: 0.8 });
  }

  /** One round of smoke from the guns lands at (x, z): a single cloud. */
  burst(x, z) {
    this.clouds.push({ x, z, y: groundHeight(x, z), age: 0, acc: 0 });
    play('smoke_launch', { at: { x, y: groundHeight(x, z) + 2, z }, ref: 80, vol: 0.9, rate: 0.7 });
  }

  /** Does the screen block the line between two points on the ground? */
  blocks(ax, az, bx, bz) {
    for (const c of this.clouds) if (c.age > BUILD && c.age < LIFE && crosses(ax, az, bx, bz, c.x, c.z, R * 0.9)) return true;
    return false;
  }

  update(dt) {
    this.t += dt; this.cool = Math.max(0, this.cool - dt);
    const g = this.game, fx = g.effects, w = (g.weather && g.weather.wind) || [1, 0.3];
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.age += dt;
      if (c.age > LIFE) { this.clouds.splice(i, 1); continue; }
      c.x += w[0] * 0.15 * dt; c.z += w[1] * 0.15 * dt; // it drifts with the wind
      // the grenades burn for the first twenty seconds or so, then it only thins
      c.acc += dt * (c.age < 22 ? 9 : c.age < 32 ? 3 : 0);
      while (c.acc >= 1) {
        c.acc -= 1;
        const a = Math.random() * Math.PI * 2, r = Math.random() * R * 0.7;
        fx.smoke.spawn({ x: c.x + Math.cos(a) * r, y: c.y + 0.5, z: c.z + Math.sin(a) * r, vx: w[0] * 0.2, vy: 0.4 + Math.random() * 0.6, vz: w[1] * 0.2, life: 8 + Math.random() * 4, s0: 3, s1: 9 + Math.random() * 5, color: WHITE, drag: 0.4, rise: 0.15, spin: 0.2 });
      }
    }
    this.btn();
  }
}
