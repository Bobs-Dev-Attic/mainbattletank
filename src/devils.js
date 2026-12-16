// Dust devils: tall, slow, spinning columns of dust that wander across the desert on a hot clear
// day, a few hundred metres from you, live a minute or two, and fade. Each is two open cones of
// streaky dust turning opposite ways, a swirl of dust at its foot, and it picks up leaves and
// fronds, scrub litter and the like, and whirls them up. Harmless.
import * as THREE from 'three';
import { groundHeight, WORLD } from './terrain.js';

function streakTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  const img = x.createImageData(64, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) {
    // slanted streaks, fading out at the top and the bottom
    const s = Math.sin((i + j * 0.35) * 0.55) * 0.5 + 0.5, n = Math.random();
    const edge = Math.sin(Math.PI * (j / 128)) ** 0.7;
    const k = (j * 64 + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
    img.data[k + 3] = Math.round(255 * Math.min(1, (s * 0.65 + n * 0.45) * edge));
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

export class Devils {
  constructor(world, quality) {
    this.world = world;
    this.list = [];
    this.n = 0;
    this.max = quality === 'low' ? 1 : 3;
    this.on = false;
    this.group = new THREE.Group(); this.group.visible = false;
    world.scene.add(this.group);
    this.tex = streakTexture();
    this.col = new THREE.Color('#cdb487');
  }

  /** A mission's weather: they only come on a clear day (or dusk) in a theatre that has them. */
  set(w) {
    const T = this.world.T;
    this.on = !!T.devils && (!w || w.heat > 0) && !(w && (w.precip || w.night || w.dust));
    this.want = this.on ? Math.min(this.max, T.devils) : 0;
    this.group.visible = this.on;
    for (const d of this.list) this.group.remove(d.mesh);
    this.list = [];
  }

  spawn(cam, spread = 1) {
    const a = Math.random() * Math.PI * 2, r = (140 + Math.random() * 420) * spread;
    const x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r;
    if (Math.abs(x) > WORLD.size * 0.45 || Math.abs(z) > WORLD.size * 0.45) return;
    const H = 38 + Math.random() * 32, R0 = 1.6 + Math.random() * 1.6, R1 = R0 * (3 + Math.random() * 2);
    const mk = (k) => new THREE.Mesh(
      new THREE.CylinderGeometry(R1 * k, R0 * k, H, 14, 1, true),
      new THREE.MeshBasicMaterial({ map: this.tex, color: this.col, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    const mesh = new THREE.Group();
    const a1 = mk(1), a2 = mk(0.72);
    a1.position.y = a2.position.y = H / 2;
    mesh.add(a1, a2);
    mesh.position.set(x, groundHeight(x, z), z);
    this.group.add(mesh);
    const sp = 2 + Math.random() * 2, h = Math.random() * 6.28;
    this.list.push({ mesh, a1, a2, x, z, H, R0, vx: Math.cos(h) * sp, vz: Math.sin(h) * sp, age: 0, life: 70 + Math.random() * 80, spin: 3 + Math.random() * 2, acc: 0, pick: 0 });
  }

  update(dt, game) {
    if (!this.on) return;
    const cam = game.camera.position;
    if (this.list.length < this.want && Math.random() < dt * 0.4) this.spawn(cam);
    const fx = game.effects, tf = this.world.treefx;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const d = this.list[i];
      d.age += dt;
      // it wanders, drifting downwind and meandering
      const w = tf.dir;
      d.vx += ((w.x * 3 - d.vx) * 0.05 + (Math.random() - 0.5) * 0.8) * dt;
      d.vz += ((w.z * 3 - d.vz) * 0.05 + (Math.random() - 0.5) * 0.8) * dt;
      d.x += d.vx * dt; d.z += d.vz * dt;
      const gy = groundHeight(d.x, d.z);
      d.mesh.position.set(d.x, gy - 1, d.z);
      d.a1.rotation.y += d.spin * dt; d.a2.rotation.y -= d.spin * 1.4 * dt;
      d.mesh.rotation.z = -d.vx * 0.012; d.mesh.rotation.x = d.vz * 0.012;
      // it grows in, stays, and thins out; too far from the action it's let go
      const k = Math.min(1, d.age / 8) * Math.min(1, (d.life - d.age) / 10);
      const far = Math.hypot(d.x - cam.x, d.z - cam.z);
      const op = 0.55 * k * (1 - Math.max(0, Math.min(1, (far - 700) / 500)));
      d.a1.material.opacity = op; d.a2.material.opacity = op * 0.8;
      d.mesh.scale.set(0.6 + 0.4 * k, 1, 0.6 + 0.4 * k);
      if (d.age > d.life || far > 1300 || Math.abs(d.x) > WORLD.size * 0.48 || Math.abs(d.z) > WORLD.size * 0.48) {
        this.group.remove(d.mesh);
        for (const a of [d.a1, d.a2]) { a.geometry.dispose(); a.material.dispose(); }
        this.list.splice(i, 1);
        continue;
      }
      if (far > 500) continue;
      // dust whirled off the ground at its foot, and scraps picked up
      d.acc += dt;
      while (d.acc > 0.08) {
        d.acc -= 0.08;
        const a = Math.random() * 6.28, r = d.R0 * (0.6 + Math.random() * 1.8);
        fx.dust(d.x + Math.cos(a) * r, gy, d.z + Math.sin(a) * r, -Math.sin(a) * 7 + d.vx, Math.cos(a) * 7 + d.vz, 1.1 + Math.random());
      }
      d.pick -= dt;
      if (d.pick <= 0) {
        d.pick = 0.5 + Math.random();
        const a = Math.random() * 6.28, r = 2 + Math.random() * 6;
        const pc = tf.piece(Math.random() < 0.7 ? 'leaf' : 'frond', d.x + Math.cos(a) * r, gy + 0.3, d.z + Math.sin(a) * r, 0, 1, 0, '#b8a070');
        pc.devil = d;
      }
    }
    // whirl what the pieces are doing near a devil: round and up
    if (this.list.length) for (const pc of tf.pieces) {
      if (!pc.mesh.visible) continue;
      for (const d of this.list) {
        const dx = pc.mesh.position.x - d.x, dz = pc.mesh.position.z - d.z, r2 = dx * dx + dz * dz;
        if (r2 > 18 * 18 || pc.mesh.position.y > d.mesh.position.y + d.H) continue;
        const r = Math.sqrt(r2) + 0.5;
        if (pc.landed && pc.devil !== d && r > 6) continue;
        pc.landed = false; pc.devil = d;
        pc.v.x += (-dz / r * 12 - dx / r * 2.5 + d.vx - pc.v.x) * dt * 2;
        pc.v.z += (dx / r * 12 - dz / r * 2.5 + d.vz - pc.v.z) * dt * 2;
        pc.v.y += (6 - pc.v.y) * dt * 1.5;
        pc.t = 0;
      }
    }
  }
}
