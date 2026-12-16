// Dust devils: tall, slow, spinning columns that wander across the desert on a hot clear day, a
// few hundred metres from you, live a minute or two, and fade. The swirl itself is a shimmer, hot
// air twisting the picture (heat.js draws it from `shimmer()` below); what you can actually see
// is the stuff it carries: spiralling dust and flecks of debris, in a cone narrow at the foot and
// wide at the top. It also picks up leaves and fronds and whirls them up. Harmless.
import * as THREE from 'three';
import { groundHeight, WORLD } from './terrain.js';
import { play } from './audio.js';

const PUFFS = 90, FLECKS = 70; // per devil

function puffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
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
    // the cone: soft dust puffs (facing the camera) and tumbling flecks, instanced for every devil
    this.puffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: puffTexture(), color: '#d2bc92', transparent: true, opacity: 0.5, depthWrite: false }), PUFFS * this.max);
    this.flecks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.35, 0.6),
      new THREE.MeshBasicMaterial({ color: '#8a7552' }), FLECKS * this.max);
    for (const m of [this.puffs, this.flecks]) { m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(m); }
    this.m4 = new THREE.Matrix4(); this.qa = new THREE.Quaternion(); this.qb = new THREE.Quaternion(); this.e = new THREE.Euler(); this.sv = new THREE.Vector3(); this.sc = new THREE.Vector3();
  }

  /** A mission's weather: they only come on a clear day (or dusk) in a theatre that has them. */
  set(w) {
    const T = this.world.T;
    this.on = !!T.devils && (!w || w.heat > 0) && !(w && (w.precip || w.night || w.dust));
    this.want = this.on ? Math.min(this.max, T.devils) : 0;
    this.group.visible = this.on;
    this.list = [];
    this.puffs.count = this.flecks.count = 0;
  }

  spawn(cam, spread = 1) {
    const a = Math.random() * Math.PI * 2, r = (140 + Math.random() * 420) * spread;
    const x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r;
    if (Math.abs(x) > WORLD.size * 0.45 || Math.abs(z) > WORLD.size * 0.45) return;
    const H = 38 + Math.random() * 32, R0 = 1.6 + Math.random() * 1.6, R1 = R0 * (3 + Math.random() * 2);
    const bits = [];
    for (let i = 0; i < PUFFS + FLECKS; i++) bits.push({ h: Math.random(), a: Math.random() * 6.28, j: 0.6 + Math.random() * 0.8, w: 0.7 + Math.random() * 0.6, t: Math.random() * 6.28 });
    const mesh = { position: new THREE.Vector3(x, groundHeight(x, z), z) };
    const sp = 2 + Math.random() * 2, h = Math.random() * 6.28;
    if (Math.hypot(x - cam.x, z - cam.z) < 500) play('dust_devil', { at: { x, y: mesh.position.y + 3, z }, ref: 80, vol: 0.8 });
    this.list.push({ mesh, bits, k: 0, x, z, H, R0, R1, vx: Math.cos(h) * sp, vz: Math.sin(h) * sp, age: 0, life: 70 + Math.random() * 80, spin: 3 + Math.random() * 2, acc: 0, pick: 0 });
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
      // it grows in, stays, and thins out; too far from the action it's let go
      const k = Math.min(1, d.age / 8) * Math.min(1, (d.life - d.age) / 10);
      const far = Math.hypot(d.x - cam.x, d.z - cam.z);
      d.k = k * (1 - Math.max(0, Math.min(1, (far - 700) / 500)));
      if (d.age > d.life || far > 1300 || Math.abs(d.x) > WORLD.size * 0.48 || Math.abs(d.z) > WORLD.size * 0.48) {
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
    this.cone(dt, game.camera);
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

  /** Lay out the spiralling dust and debris of every devil: each bit climbs the column, turning
   *  faster the nearer the axis, on a radius that widens with height, so together they make the
   *  cone. */
  cone(dt, camera) {
    let np = 0, nf = 0;
    const { m4, qa, qb, e, sv, sc } = this;
    for (const d of this.list) {
      if (d.k <= 0.01) continue;
      for (let i = 0; i < d.bits.length; i++) {
        const b = d.bits[i];
        b.h += dt * (0.05 + b.w * 0.03) * (d.spin / 4);
        if (b.h > 1) { b.h -= 1; b.a = Math.random() * 6.28; }
        const rad = (d.R0 + (d.R1 - d.R0) * Math.pow(b.h, 1.3)) * b.j * (0.5 + 0.5 * d.k);
        b.a += dt * d.spin * (1.6 - b.h) * 1.4 / (0.6 + rad * 0.25);
        const px = d.x + Math.cos(b.a) * rad, pz = d.z + Math.sin(b.a) * rad;
        const py = groundHeight(d.x, d.z) + b.h * d.H;
        if (i < PUFFS) {
          // soft puffs thin out toward the top
          sv.set(px, py, pz); qa.copy(camera.quaternion);
          const s = (1.4 + b.h * 4.5) * b.w * d.k;
          sc.set(s, s, 1);
          m4.compose(sv, qa, sc); this.puffs.setMatrixAt(np++, m4);
        } else {
          e.set(b.t + b.a * 2, b.a * 3, b.t * 0.5);
          qb.setFromEuler(e); sv.set(px, py, pz);
          const s = (0.18 + b.w * 0.2) * d.k;
          sc.set(s, s, s);
          m4.compose(sv, qb, sc); this.flecks.setMatrixAt(nf++, m4);
        }
      }
    }
    this.puffs.count = np; this.flecks.count = nf;
    this.puffs.instanceMatrix.needsUpdate = this.flecks.instanceMatrix.needsUpdate = true;
  }

  /** The columns of shimmering air for the heat pass: foot and top of each, its widths, how strong. */
  shimmer() {
    return this.on ? this.list.filter((d) => d.k > 0.02) : [];
  }
}
