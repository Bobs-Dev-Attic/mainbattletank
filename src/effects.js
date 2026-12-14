// Low-poly effects, pooled and instanced: faceted puffs of dust, smoke and fire that grow and
// shrink away, tumbling debris, tracers, muzzle flashes, the main gun's blast (which throws up a
// ring of dust round the tank), explosions with a flash of light, and fires on wrecks.
import * as THREE from 'three';

class Pool {
  constructor(scene, geo, mat, max) {
    this.max = max;
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
    this.age = new Float32Array(max); this.life = new Float32Array(max);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max);
    this.drag = new Float32Array(max); this.rise = new Float32Array(max); this.rot = new Float32Array(max); this.spin = new Float32Array(max);
    this.n = 0;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.sv = new THREE.Vector3(); this.pv = new THREE.Vector3();
  }
  spawn(x, y, z, vx, vy, vz, life, s0, s1, color, drag = 1, rise = 0, spin = 0) {
    let i = this.n;
    if (i >= this.max) { // full: overwrite the oldest-looking slot
      i = Math.floor(Math.random() * this.max);
    } else this.n++;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.age[i] = 0; this.life[i] = life; this.s0[i] = s0; this.s1[i] = s1;
    this.drag[i] = drag; this.rise[i] = rise; this.rot[i] = Math.random() * 6.28; this.spin[i] = spin;
    const c = this.mesh.instanceColor.array;
    c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b;
  }
  update(dt, grav = 0) {
    let i = 0;
    const p = this.p, v = this.v, c = this.mesh.instanceColor.array;
    while (i < this.n) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) { this.kill(i); continue; }
      const t = this.age[i] / this.life[i];
      const d = Math.exp(-this.drag[i] * dt);
      v[i * 3] *= d; v[i * 3 + 1] = v[i * 3 + 1] * d + (this.rise[i] - grav) * dt; v[i * 3 + 2] *= d;
      p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
      this.rot[i] += this.spin[i] * dt;
      // grow quickly, then shrink away (the low-poly way of fading)
      const grow = Math.min(1, t * 4);
      const s = (this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(t)) * (t < 0.6 ? grow : 1 - (t - 0.6) / 0.4 * 0.95);
      this.e.set(this.rot[i], this.rot[i] * 0.7, 0);
      this.q.setFromEuler(this.e);
      this.sv.setScalar(Math.max(0.001, s));
      this.pv.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      this.m.compose(this.pv, this.q, this.sv);
      this.m.toArray(this.mesh.instanceMatrix.array, i * 16);
      i++;
    }
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
    void c;
  }
  kill(i) {
    const j = --this.n;
    if (i === j) return;
    // move the last one into the gap
    for (const a of [this.p, this.v]) { a[i * 3] = a[j * 3]; a[i * 3 + 1] = a[j * 3 + 1]; a[i * 3 + 2] = a[j * 3 + 2]; }
    for (const a of [this.age, this.life, this.s0, this.s1, this.drag, this.rise, this.rot, this.spin]) a[i] = a[j];
    const c = this.mesh.instanceColor.array;
    c[i * 3] = c[j * 3]; c[i * 3 + 1] = c[j * 3 + 1]; c[i * 3 + 2] = c[j * 3 + 2];
  }
  clear() { this.n = 0; this.mesh.count = 0; }
}

const col = (h) => new THREE.Color(h);
const DUST = col('#c7ad80'), DUST2 = col('#b39a70'), SMOKE = col('#6e6a64'), BLACK = col('#2a2826'), WHITE = col('#d8d4cc');
const FIRE = [col('#ffd25a'), col('#ff9a2a'), col('#ff6a1a')];

export class Effects {
  constructor(scene, quality) {
    this.scene = scene;
    this.q = quality === 'low' ? 0.5 : quality === 'high' ? 1 : 0.75;
    const puffG = new THREE.IcosahedronGeometry(1, 0);
    this.smoke = new Pool(scene, puffG, new THREE.MeshLambertMaterial({ flatShading: true }), 900);
    this.fire = new Pool(scene, puffG, new THREE.MeshBasicMaterial({ toneMapped: false }), 300);
    this.debris = new Pool(scene, new THREE.BoxGeometry(1, 0.6, 0.8), new THREE.MeshLambertMaterial({ flatShading: true }), 300);
    // tracers: stretched glowing boxes, rebuilt every frame from the live rounds
    this.tracers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), 400);
    this.tracers.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(400 * 3), 3);
    this.tracers.frustumCulled = false;
    this.tracers.count = 0;
    scene.add(this.tracers);
    this.tn = 0;
    // muzzle flashes: a star of cones
    const fg = new THREE.ConeGeometry(0.5, 2, 5).translate(0, 1, 0).rotateX(Math.PI / 2);
    this.flashMat = new THREE.MeshBasicMaterial({ color: '#ffd890', toneMapped: false, fog: false });
    this.flashes = [];
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(fg, this.flashMat); m.rotation.z = (k / 4) * Math.PI; m.scale.set(1, 0.4 + k * 0.1, 1 - k * 0.15); g.add(m); }
      g.visible = false;
      scene.add(g);
      this.flashes.push({ g, t: 0 });
    }
    // a few lights for flashes and fires
    this.lights = [];
    for (let i = 0; i < 3; i++) {
      const l = new THREE.PointLight('#ffb060', 0, 60, 1.5);
      scene.add(l);
      this.lights.push({ l, t: 0, life: 1, peak: 0 });
    }
    this.fires = []; // burning wrecks: { obj (Object3D), t, life, acc }
    this.m = new THREE.Matrix4(); this.qq = new THREE.Quaternion(); this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.z = new THREE.Vector3(0, 0, 1);
  }

  dust(x, y, z, vx, vz, size = 1) {
    if (Math.random() > this.q) return;
    const c = Math.random() < 0.5 ? DUST : DUST2;
    this.smoke.spawn(x, y + 0.3, z, vx + (Math.random() - 0.5) * 1.5, 0.6 + Math.random(), vz + (Math.random() - 0.5) * 1.5, 1.6 + Math.random() * 1.6, 0.4 * size, 1.8 * size, c, 1.2, 0.3, 0.4);
  }

  flash(pos, dir, scale = 1, light = true) {
    const f = this.flashes.find((x) => !x.g.visible) || this.flashes[0];
    f.g.position.copy(pos);
    f.g.quaternion.setFromUnitVectors(this.z, dir);
    f.g.scale.setScalar(scale * (0.8 + Math.random() * 0.4));
    f.g.rotation.z += Math.random() * 3;
    f.g.visible = true;
    f.t = scale > 1.5 ? 0.09 : 0.04;
    if (light) this.light(pos, scale > 1.5 ? 9 : 2, 0.12, '#ffc070');
  }

  light(pos, peak, life, color) {
    const L = this.lights.reduce((a, b) => (a.l.intensity <= b.l.intensity ? a : b));
    L.l.position.copy(pos); L.l.color.set(color); L.peak = peak; L.life = life; L.t = 0;
    L.l.distance = 40 + peak * 8;
  }

  /** The 120 mm firing: flash, smoke from the muzzle, and the blast raising dust round the tank. */
  mainGunBlast(muzzle, dir, groundY) {
    this.flash(muzzle, dir, 3.2);
    for (let i = 0; i < 18 * this.q + 4; i++) {
      const s = Math.random();
      this.smoke.spawn(muzzle.x + dir.x * s * 3, muzzle.y + dir.y * s * 3, muzzle.z + dir.z * s * 3,
        dir.x * (8 + s * 30) + (Math.random() - 0.5) * 6, dir.y * 10 + Math.random() * 2, dir.z * (8 + s * 30) + (Math.random() - 0.5) * 6,
        1.2 + Math.random() * 1.5, 0.6, 2.4 + Math.random() * 1.5, Math.random() < 0.5 ? WHITE : SMOKE, 2.5, 0.4, 0.5);
    }
    // a ring of dust kicked up from the ground under the muzzle
    for (let i = 0; i < 24 * this.q + 4; i++) {
      const a = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 10;
      this.smoke.spawn(muzzle.x - dir.x * 2 + Math.cos(a) * 2, groundY + 0.4, muzzle.z - dir.z * 2 + Math.sin(a) * 2,
        Math.cos(a) * sp + dir.x * 6, 0.8 + Math.random() * 1.5, Math.sin(a) * sp + dir.z * 6,
        1.5 + Math.random() * 2, 0.6, 2.6 + Math.random() * 1.6, Math.random() < 0.5 ? DUST : DUST2, 1.6, 0.25, 0.3);
    }
  }

  smallFlash(pos, dir) { this.flash(pos, dir, 0.45, false); }

  /** A round arriving: on the ground, on armour, or a big blast. */
  impact(p, kind, size = 1) {
    const q = this.q;
    if (kind === 'ground') {
      for (let i = 0; i < (6 + size * 10) * q + 1; i++) {
        this.smoke.spawn(p.x, p.y, p.z, (Math.random() - 0.5) * 4 * size, 3 + Math.random() * 6 * size, (Math.random() - 0.5) * 4 * size, 1 + Math.random() * 1.5, 0.3 * size, (1 + Math.random()) * size * 1.4, Math.random() < 0.5 ? DUST : DUST2, 1.5, -2, 0.5);
      }
      for (let i = 0; i < 4 * size * q; i++) this.debris.spawn(p.x, p.y + 0.2, p.z, (Math.random() - 0.5) * 8, 4 + Math.random() * 8, (Math.random() - 0.5) * 8, 1.2, 0.12 * size, 0.1 * size, DUST2, 0.2, 0, 8);
    } else if (kind === 'armor') {
      // sparks and a puff
      for (let i = 0; i < 10 * q + 2; i++) this.fire.spawn(p.x, p.y, p.z, (Math.random() - 0.5) * 14, Math.random() * 8, (Math.random() - 0.5) * 14, 0.25 + Math.random() * 0.2, 0.08 * size, 0.04, FIRE[i % 3], 0.5, -10);
      this.smoke.spawn(p.x, p.y, p.z, 0, 1, 0, 1.2, 0.3 * size, 1.4 * size, SMOKE, 1, 0.5, 0.3);
      if (size > 1) this.light(p, 3, 0.1, '#ffd080');
    } else if (kind === 'small') {
      this.smoke.spawn(p.x, p.y, p.z, 0, 1.5, 0, 0.5, 0.1, 0.35, DUST, 2, 0, 0);
    }
  }

  explosion(p, size = 1, color = null) {
    const q = this.q;
    this.light(p, 8 * size, 0.35, '#ffa040');
    for (let i = 0; i < (14 + 10 * size) * q; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2, sp = (3 + Math.random() * 7) * size;
      this.fire.spawn(p.x, p.y + 0.5, p.z, Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp + 2, Math.sin(a) * Math.cos(e) * sp, 0.4 + Math.random() * 0.5, 0.6 * size, 2.2 * size, FIRE[i % 3], 3, 2, 1);
    }
    for (let i = 0; i < (16 + 10 * size) * q; i++) {
      this.smoke.spawn(p.x + (Math.random() - 0.5) * 2 * size, p.y + 1, p.z + (Math.random() - 0.5) * 2 * size, (Math.random() - 0.5) * 6 * size, 3 + Math.random() * 6 * size, (Math.random() - 0.5) * 6 * size, 2.5 + Math.random() * 3, 1 * size, (3 + Math.random() * 3) * size, Math.random() < 0.6 ? BLACK : SMOKE, 1.2, 1.2, 0.3);
    }
    for (let i = 0; i < 10 * size * q; i++) {
      this.debris.spawn(p.x, p.y + 1, p.z, (Math.random() - 0.5) * 16 * size, 6 + Math.random() * 12 * size, (Math.random() - 0.5) * 16 * size, 2 + Math.random(), 0.25 * size, 0.2 * size, color || BLACK, 0.1, 0, 6);
    }
  }

  /** Keep a wreck burning: obj is followed. */
  burn(obj, life = 60, size = 1) { this.fires.push({ obj, t: 0, life, acc: 0, size }); }

  /** Draw the tracers of the live rounds: [{p, v, ammo}]. */
  drawTracers(rounds, camPos) {
    let n = 0;
    const arr = this.tracers.instanceMatrix.array, ca = this.tracers.instanceColor.array;
    for (const r of rounds) {
      if (!r.tracer || n >= 400 || r.age < 0.012) continue;
      const sp = Math.hypot(r.v.x, r.v.y, r.v.z);
      this.v1.set(r.v.x / sp, r.v.y / sp, r.v.z / sp);
      const len = Math.min(sp * 0.03, r.big ? 9 : 6);
      const d = Math.hypot(r.p.x - camPos.x, r.p.y - camPos.y, r.p.z - camPos.z);
      const w = (r.big ? 0.16 : 0.07) * Math.max(1, d / 120);
      this.qq.setFromUnitVectors(this.z, this.v1);
      this.v2.set(r.p.x - this.v1.x * len / 2, r.p.y - this.v1.y * len / 2, r.p.z - this.v1.z * len / 2);
      this.m.compose(this.v2, this.qq, new THREE.Vector3(w, w, len));
      this.m.toArray(arr, n * 16);
      const c = r.tracerCol;
      ca[n * 3] = c.r * 2.2; ca[n * 3 + 1] = c.g * 2.2; ca[n * 3 + 2] = c.b * 2.2;
      n++;
    }
    this.tracers.count = n;
    this.tracers.instanceMatrix.needsUpdate = true;
    this.tracers.instanceColor.needsUpdate = true;
  }

  update(dt) {
    this.smoke.update(dt, 0);
    this.fire.update(dt, 0);
    this.debris.update(dt, 14);
    for (const f of this.flashes) if (f.g.visible && (f.t -= dt) <= 0) f.g.visible = false;
    for (const L of this.lights) {
      L.t += dt;
      L.l.intensity = L.t < L.life ? L.peak * 40 * (1 - L.t / L.life) : 0;
    }
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i];
      f.t += dt; f.acc += dt;
      if (f.t > f.life) { this.fires.splice(i, 1); continue; }
      const k = 1 - f.t / f.life;
      f.obj.getWorldPosition(this.v1);
      while (f.acc > 0.12) {
        f.acc -= 0.12;
        if (Math.random() < this.q) this.smoke.spawn(this.v1.x + (Math.random() - 0.5), this.v1.y + 0.5, this.v1.z + (Math.random() - 0.5), 0.8, 2 + Math.random(), 0.4, 4 + Math.random() * 3, 0.5 * f.size, (2 + Math.random() * 2) * f.size * (0.5 + k * 0.5), BLACK, 0.6, 1.4, 0.2);
        if (k > 0.3 && Math.random() < 0.7) this.fire.spawn(this.v1.x + (Math.random() - 0.5) * 1.2, this.v1.y + 0.2, this.v1.z + (Math.random() - 0.5) * 1.2, 0, 2, 0, 0.5 + Math.random() * 0.4, 0.4 * f.size, 0.9 * f.size * k, FIRE[Math.floor(Math.random() * 3)], 1, 2.5, 2);
      }
    }
  }

  clear() {
    this.smoke.clear(); this.fire.clear(); this.debris.clear();
    this.fires.length = 0; this.tracers.count = 0;
    for (const L of this.lights) L.l.intensity = 0;
  }
}
