// Illumination at night: the commander calls for a flare over a spot (lased, or out in front of
// the tank) and the battery's shell bursts high over it, a parachute flare drifting down on the
// wind for about forty seconds, lighting the ground below it as if by day. Anyone standing in
// the glow can be seen by both sides: the enemy's night sight is poor and the flare cancels it.
// Two lights are made at the start (a light added mid-game would make every material rebuild).
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';

const LIFE = 42, RELOAD = 40, RADIUS = 240, BURST = 120;
let glow = null;
function glowTex() {
  if (glow) return glow;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.18, 'rgba(255,238,190,0.8)'); g.addColorStop(1, 'rgba(255,200,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (glow = new THREE.CanvasTexture(c));
}

/** How bright a flare is at age t (0..1 across LIFE): a sharp burst, a long steady burn, a
 *  flicker as it goes out. */
export function flareBright(t) {
  if (t < 0 || t > 1) return 0;
  return Math.min(1, t / 0.04) * (t > 0.85 ? (1 - t) / 0.15 : 1);
}

export class Flares {
  constructor(game) {
    this.game = game; this.list = []; this.cool = 0; this.lights = []; this.on = false; this.t = 0;
  }

  reset(on) {
    this.clear();
    this.on = false; this.cool = 0;
    this.setOn(on);
  }

  /** Flares to call or not: on once it's dark (the flares already up burn on either way). */
  setOn(on) {
    this.on = !!on;
    const btn = document.getElementById('flare-btn');
    if (btn) btn.classList.toggle('hidden', !on);
    if (!on || this.lights.length) return;
    const sc = this.game.world.scene;
    for (let i = 0; i < 2; i++) {
      const l = new THREE.PointLight('#ffe2a8', 0, 520, 1.1);
      sc.add(l); this.lights.push(l);
    }
  }

  clear() {
    const sc = this.game.world && this.game.world.scene;
    for (const f of this.list) if (sc) sc.remove(f.sprite);
    for (const l of this.lights) if (sc) sc.remove(l);
    this.list = []; this.lights = [];
  }

  /** Call for illumination (at: {x, z}, else where the laser falls, else out ahead of the gun). */
  call(at) {
    const g = this.game;
    if (!this.on) { g.say('NO ILLUMINATION NEEDED IN DAYLIGHT.'); return; }
    if (this.cool > 0) { g.say(`FLARE: RELOADING. WAIT ONE. (${Math.ceil(this.cool)} S)`, 'radio'); return; }
    if (this.list.length >= this.lights.length) { g.say('FLARE ALREADY ON THE WAY.', 'radio'); return; }
    let spot = at;
    if (!spot) { const l = g.support.laserSpot(); if (l) spot = { x: l.x, z: l.z }; }
    if (!spot) { const P = g.player.st, a = P.heading + P.aimYaw; spot = { x: P.x + Math.sin(a) * 260, z: P.z + Math.cos(a) * 260 }; }
    this.cool = RELOAD;
    const w = (g.weather && g.weather.wind) || [1.5, 0.5];
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    sprite.scale.set(34, 34, 1); sprite.renderOrder = 3;
    g.world.scene.add(sprite);
    const x = spot.x, z = spot.z;
    this.list.push({ x, z, y: groundHeight(x, z) + BURST, wx: w[0] * 0.6 + 1, wz: w[1] * 0.6, delay: 4 + Math.random() * 2, t: 0, sprite, popped: false });
    g.radioCall('STEEL: ILLUMINATION, SHOT. STAND BY.', 'vo_flare_shot');
    play('flare_launch', { vol: 0.7 });
  }

  /** Is the ground at (x, z) lit by a burning flare? */
  lit(x, z) {
    for (const f of this.list) if (f.popped && flareBright(f.t / LIFE) > 0.3 && (f.x - x) ** 2 + (f.z - z) ** 2 < RADIUS * RADIUS) return true;
    return false;
  }

  update(dt) {
    if (!this.on) return;
    this.t += dt; this.cool = Math.max(0, this.cool - dt);
    const g = this.game;
    g.hud.set('flare-btn', `FLARE<small>${this.cool > 0 ? `${Math.ceil(this.cool)}S` : 'READY'}</small>`);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i];
      if (!f.popped) {
        f.delay -= dt;
        if (f.delay > 0) continue;
        f.popped = true; f.t = 0;
        play('flare_pop', { at: { x: f.x, y: f.y, z: f.z }, ref: 80, vol: 0.8 });
      }
      f.t += dt;
      if (f.t > LIFE) { g.world.scene.remove(f.sprite); this.list.splice(i, 1); continue; }
      // drifting down under its parachute, swinging a little
      f.x += f.wx * dt; f.z += f.wz * dt; f.y = Math.max(groundHeight(f.x, f.z) + 30, f.y - 2.2 * dt);
      const k = flareBright(f.t / LIFE) * (f.t / LIFE > 0.85 ? 0.7 + 0.3 * Math.random() : 1);
      f.sprite.position.set(f.x + Math.sin(f.t * 0.9) * 1.5, f.y, f.z);
      f.sprite.material.opacity = k;
      f.sprite.scale.setScalar(26 + 10 * k);
    }
    this.lights.forEach((l, i) => {
      const f = this.list.filter((q) => q.popped)[i];
      if (!f) { l.intensity = 0; return; }
      l.position.set(f.x, f.y, f.z);
      l.intensity = 700 * flareBright(f.t / LIFE) * (0.92 + 0.08 * Math.random());
    });
  }
}
