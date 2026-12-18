// Ground mist: soft banks of cloud lying low over the valleys, drifting with the wind. A pool of
// camera-facing puffs (one painted soft disc, made in code) kept in a ring round the camera: a
// puff that drifts too far behind is moved to the far side. Low ground gets the thickest mist, the
// ridges almost none. Only the weather's `mist` (0..1) turns it on.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';

const rnd = Math.random, TAU = Math.PI * 2;
let disc = null;
function softDisc() {
  if (disc) return disc;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (disc = new THREE.CanvasTexture(c));
}

/** How thick mist lies at a height: full in the low ground, thinning up the hillsides. */
export function mistAt(h) { return Math.max(0.12, Math.min(1, 1.15 - h / 40)); }

const RING = 330;

export class Mist {
  constructor(scene, quality) {
    this.scene = scene; this.n = quality === 'low' ? 14 : 34;
    this.puffs = []; this.level = 0; this.wx = 0; this.wz = 0; this.t = 0;
  }

  set(w) {
    const was = this.level || 0;
    this.level = (w && w.mist) || 0;
    const wind = (w && w.wind) || [0.6, 0.3];
    this.wx = wind[0] * 0.4 + 0.5; this.wz = wind[1] * 0.4 + 0.2;
    const col = new THREE.Color((w && w.fog && w.fog.color) || '#c6cbcc').lerp(new THREE.Color('#ffffff'), 0.25);
    if (!this.level) { for (const p of this.puffs) p.sprite.visible = false; return; }
    if (!this.puffs.length) {
      for (let i = 0; i < this.n; i++) {
        const m = new THREE.SpriteMaterial({ map: softDisc(), transparent: true, depthWrite: false, fog: false, opacity: 0 });
        const s = new THREE.Sprite(m); s.renderOrder = 2; this.scene.add(s);
        this.puffs.push({ sprite: s, x: 0, z: 0, size: 0, a: 0, placed: false });
      }
    }
    // (thickening or thinning as the weather changes, the banks stay where they lie)
    for (const p of this.puffs) { p.sprite.material.color.copy(col); p.sprite.visible = true; if (!was) p.placed = false; }
  }

  place(p, cam, far) {
    const a = rnd() * TAU, r = far ? RING * (0.75 + rnd() * 0.25) : 20 + rnd() * RING;
    p.x = cam.x + Math.cos(a) * r; p.z = cam.z + Math.sin(a) * r;
    p.size = 45 + rnd() * 70; p.a = 0.5 + rnd() * 0.5; p.placed = true;
  }

  update(dt, cam) {
    if (!this.level) return;
    this.t += dt;
    for (const p of this.puffs) {
      if (!p.placed) this.place(p, cam, false);
      p.x += this.wx * dt; p.z += this.wz * dt;
      if (Math.hypot(p.x - cam.x, p.z - cam.z) > RING * 1.05) this.place(p, cam, true);
      const h = groundHeight(p.x, p.z), d = Math.hypot(p.x - cam.x, p.z - cam.z);
      // thin right at the camera (so it never whites the view out) and out at the ring's edge
      const edge = Math.min(1, d / 40, (RING * 1.05 - d) / 60);
      p.sprite.position.set(p.x, h + p.size * 0.16 + 1.5, p.z);
      p.sprite.scale.set(p.size, p.size * 0.42, 1);
      p.sprite.material.opacity = 0.42 * this.level * p.a * mistAt(h) * Math.max(0, edge);
    }
  }

  /** Show or hide the banks (a thermal sight sees the ground and the bodies through mist, so it
   *  draws the scene without them; a light-amplifying sight sees them). */
  show(on) { if (this.level) for (const p of this.puffs) p.sprite.visible = on; }

  clear() {
    for (const p of this.puffs) { this.scene.remove(p.sprite); p.sprite.material.dispose(); }
    this.puffs = [];
  }
}
