// Low-poly effects, pooled and instanced.
//
// Explosions are built in layers: a flash of light; a fireball of faceted polygons whose colour
// runs from white-hot through orange and red to soot as they age (each polygon also shaded from
// a hot core to a darker top); secondary blasts a moment later; a ring of dust thrown out along
// the ground; tumbling shards of metal and rock that bounce on the terrain, some of them trailing
// fire; embers; and a column of black smoke. Where it happened the ground is left with a scorched
// burn scar that smoulders, smoke wisps and glowing embers dying away over a minute or so.
// Also: dust behind the tracks, muzzle flashes, the main gun's blast, tracers, fires on wrecks.
import * as THREE from 'three';
import { groundHeight, groundNormal } from './terrain.js';

const rnd = Math.random;
const AXES = Array.from({ length: 48 }, () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize());

// colour ramps over a particle's life: [t, r, g, b] (above 1: glowing, past tone mapping)
const RAMPS = {
  fire: [[0, 3.2, 2.9, 2.0], [0.12, 2.6, 1.5, 0.45], [0.4, 1.6, 0.55, 0.1], [0.7, 0.55, 0.16, 0.05], [1, 0.14, 0.12, 0.11]],
  ember: [[0, 3.0, 2.0, 0.8], [0.5, 1.9, 0.6, 0.12], [1, 0.35, 0.06, 0.02]],
  soot: [[0, 0.2, 0.18, 0.16], [0.35, 0.3, 0.28, 0.26], [1, 0.58, 0.56, 0.53]],
  hotShard: [[0, 2.4, 1.1, 0.35], [0.25, 0.9, 0.3, 0.08], [0.5, 0.16, 0.14, 0.13], [1, 0.12, 0.11, 0.1]],
};
const RAMP_IDS = { none: 0, fire: 1, ember: 2, soot: 3, hotShard: 4 };
const RAMP_LIST = [null, RAMPS.fire, RAMPS.ember, RAMPS.soot, RAMPS.hotShard];
function ramp(r, t, out) {
  let i = 1;
  while (i < r.length - 1 && r[i][0] < t) i++;
  const a = r[i - 1], b = r[i], k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1)));
  out[0] = a[1] + (b[1] - a[1]) * k; out[1] = a[2] + (b[2] - a[2]) * k; out[2] = a[3] + (b[3] - a[3]) * k;
  return out;
}

/** A puff geometry with a vertex-colour gradient: `bottom` at the base to `top` at the crown. */
function gradientPuff(bottom, top, detail = 0) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    // per face: the face's height picks its shade, so each facet is flat
    const f = Math.floor(i / 3) * 3;
    const y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
    const k = (y + 1) / 2;
    for (let j = 0; j < 3; j++) c[i * 3 + j] = bottom[j] + (top[j] - bottom[j]) * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** A shard: an irregular tetrahedron-ish chunk. */
function shardGeom() {
  const g = new THREE.TetrahedronGeometry(1, 0);
  g.scale(1, 0.45, 0.8);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = 0.7 + ((Math.floor(i / 3) * 37) % 5) * 0.08; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

class Pool {
  constructor(scene, geo, mat, max) {
    this.max = max;
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.c = new Float32Array(max * 3);
    const f = () => new Float32Array(max);
    this.age = f(); this.life = f(); this.s0 = f(); this.s1 = f(); this.drag = f(); this.rise = f(); this.grav = f();
    this.rot = f(); this.spin = f(); this.axis = new Uint8Array(max); this.ramp = new Uint8Array(max);
    this.flags = new Uint8Array(max); // 1: bounces on the ground, 2: trails fire, 4: a shard (keeps its size), 8: resting
    this.trail = f();
    this.n = 0;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.sv = new THREE.Vector3(); this.pv = new THREE.Vector3(); this.tmp = [0, 0, 0];
  }

  /** o: { x, y, z, vx, vy, vz, life, s0, s1, color (THREE.Color, or a base tint for a ramp), drag, rise, grav, spin, ramp, bounce, trail, shard } */
  spawn(o) {
    let i = this.n;
    if (i >= this.max) i = Math.floor(rnd() * this.max); else this.n++;
    const p = this.p, v = this.v;
    p[i * 3] = o.x; p[i * 3 + 1] = o.y; p[i * 3 + 2] = o.z;
    v[i * 3] = o.vx || 0; v[i * 3 + 1] = o.vy || 0; v[i * 3 + 2] = o.vz || 0;
    this.age[i] = 0; this.life[i] = o.life; this.s0[i] = o.s0; this.s1[i] = o.s1 ?? o.s0;
    this.drag[i] = o.drag ?? 1; this.rise[i] = o.rise || 0; this.grav[i] = o.grav || 0;
    this.rot[i] = rnd() * 6.28; this.spin[i] = o.spin ?? 0.5; this.axis[i] = Math.floor(rnd() * AXES.length);
    this.ramp[i] = RAMP_IDS[o.ramp || 'none'];
    this.flags[i] = (o.bounce ? 1 : 0) | (o.trail ? 2 : 0) | (o.shard ? 4 : 0);
    this.trail[i] = 0;
    const c = o.color || WHITE;
    this.c[i * 3] = c.r; this.c[i * 3 + 1] = c.g; this.c[i * 3 + 2] = c.b;
  }

  update(dt, fx) {
    const p = this.p, v = this.v, col = this.mesh.instanceColor.array, arr = this.mesh.instanceMatrix.array;
    let i = 0;
    while (i < this.n) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) { this.kill(i); continue; }
      const t = this.age[i] / this.life[i];
      const fl = this.flags[i];
      if (!(fl & 8)) {
        const d = Math.exp(-this.drag[i] * dt);
        v[i * 3] *= d; v[i * 3 + 2] *= d;
        v[i * 3 + 1] = v[i * 3 + 1] * d + (this.rise[i] - this.grav[i]) * dt;
        p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
        this.rot[i] += this.spin[i] * dt;
        if (fl & 1) {
          // bounce off the ground, losing speed and spin, until it lies still
          const gy = groundHeight(p[i * 3], p[i * 3 + 2]) + this.s0[i] * 0.3;
          if (p[i * 3 + 1] < gy) {
            p[i * 3 + 1] = gy;
            if (v[i * 3 + 1] < 0) {
              v[i * 3 + 1] *= -0.32; v[i * 3] *= 0.55; v[i * 3 + 2] *= 0.55; this.spin[i] *= 0.5;
              if (Math.abs(v[i * 3 + 1]) < 1.2) { this.flags[i] |= 8; this.flags[i] &= ~2; }
              else if (fx && this.s0[i] > 0.25 && rnd() < 0.5) fx.puffAt(p[i * 3], gy, p[i * 3 + 2], 0.5);
            }
          }
        }
        if ((fl & 2) && fx) {
          // a burning piece leaves a trail of fire and smoke
          this.trail[i] += dt;
          if (this.trail[i] > 0.045) { this.trail[i] = 0; fx.trailAt(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], this.s0[i]); }
        }
      }
      // size over life: puffs swell then shrink away; shards keep their size till the end
      let s;
      if (fl & 4) s = this.s0[i] * (t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15);
      else {
        const grow = Math.min(1, t * 5);
        s = (this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(t)) * (t < 0.6 ? grow : 1 - (t - 0.6) / 0.4 * 0.95);
      }
      // a puff right in front of the camera would fill the view: it shrinks away as the camera
      // nears it (the chase camera drives through the tracks' dust)
      if (this.fadeNear && fx && fx.cam) {
        const dx = p[i * 3] - fx.cam.x, dy = p[i * 3 + 1] - fx.cam.y, dz = p[i * 3 + 2] - fx.cam.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) - s;
        if (d < this.fadeNear) s *= Math.max(0, d / this.fadeNear);
      }
      this.q.setFromAxisAngle(AXES[this.axis[i]], this.rot[i]);
      this.sv.setScalar(Math.max(0.001, s));
      this.pv.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      this.m.compose(this.pv, this.q, this.sv);
      this.m.toArray(arr, i * 16);
      const r = RAMP_LIST[this.ramp[i]];
      if (r) {
        ramp(r, t, this.tmp);
        // the spawn colour tints the ramp (1,1,1 for none)
        col[i * 3] = this.tmp[0] * this.c[i * 3]; col[i * 3 + 1] = this.tmp[1] * this.c[i * 3 + 1]; col[i * 3 + 2] = this.tmp[2] * this.c[i * 3 + 2];
      } else { col[i * 3] = this.c[i * 3]; col[i * 3 + 1] = this.c[i * 3 + 1]; col[i * 3 + 2] = this.c[i * 3 + 2]; }
      i++;
    }
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }

  kill(i) {
    const j = --this.n;
    if (i === j) return;
    for (const a of [this.p, this.v, this.c]) { a[i * 3] = a[j * 3]; a[i * 3 + 1] = a[j * 3 + 1]; a[i * 3 + 2] = a[j * 3 + 2]; }
    for (const a of [this.age, this.life, this.s0, this.s1, this.drag, this.rise, this.grav, this.rot, this.spin, this.axis, this.ramp, this.flags, this.trail]) a[i] = a[j];
  }
  clear() { this.n = 0; this.mesh.count = 0; }
}

// ------------------------------------------------------------------------------------------------
// Burn scars: jagged scorched patches on the ground, darkest in the middle and fading at the
// ragged edge (vertex colours with alpha).

function scarGeom() {
  const n = 14, pos = [], col = [];
  const ring1 = [], ring2 = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const r1 = 0.45 + rnd() * 0.2, r2 = 0.85 + rnd() * 0.35;
    ring1.push([Math.cos(a) * r1, Math.sin(a) * r1]);
    ring2.push([Math.cos(a + 0.1) * r2, Math.sin(a + 0.1) * r2]);
  }
  const C = [0.03, 0.025, 0.02, 0.92], M = [0.07, 0.06, 0.045, 0.75], E = [0.22, 0.17, 0.11, 0];
  const v = (x, z, c) => { pos.push(x, 0, z); col.push(...c); };
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    v(0, 0, C); v(ring1[j][0], ring1[j][1], M); v(ring1[k][0], ring1[k][1], M);
    v(ring1[k][0], ring1[k][1], M); v(ring1[j][0], ring1[j][1], M); v(ring2[k][0], ring2[k][1], E);
    v(ring1[j][0], ring1[j][1], M); v(ring2[j][0], ring2[j][1], E); v(ring2[k][0], ring2[k][1], E);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** A brick: a long block, faces shaded a little apart (scaled up, a broken block of wall). */
function brickGeom() {
  const g = new THREE.BoxGeometry(1, 0.5, 0.48).toNonIndexed();
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = 0.8 + ((Math.floor(i / 6) * 37) % 5) * 0.05; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** A small ragged spot, opaque in the middle and fading at the edge (tinted per instance). */
function markGeom() {
  const n = 9, pos = [], col = [];
  const ring = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, r = 0.7 + rnd() * 0.5; ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    pos.push(0, 0, 0, ring[j][0], 0, ring[j][1], ring[k][0], 0, ring[k][1]);
    col.push(1, 1, 1, 0.95, 1, 1, 1, 0.1, 1, 1, 1, 0.1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

const col = (h) => new THREE.Color(h);
const BLOOD_C = new THREE.Color('#4a0e0a');
const WHITE = new THREE.Color(1, 1, 1);
const SNOW_W = col('#f2f6fa'), SLUSH_C = col('#7d7f7a');
const SPRAY = col('#eef3f2'), MUDWATER = col('#a08a66'), MUD = col('#46392a'), MUD2 = col('#5a4a36');
const DUST = col('#c7ad80'), DUST2 = col('#b39a70'), SMOKE = col('#6e6a64'), BLACK = col('#2a2826'), GREY = col('#d8d4cc'), EXH = col('#8a8680'), EXH_COLD = col('#d4d6d8');
const METAL = [col('#3a3a36'), col('#55524a'), col('#2a2824'), col('#6d6a5e')];

export class Effects {
  constructor(scene, quality, busy = false) {
    this.scene = scene;
    this.q = quality === 'low' ? 0.5 : quality === 'high' ? 1 : 0.75;
    this.dustK = 1; this.exhaustK = 1; // set per mission from the climate
    const more = busy ? 1.7 : 1; // a burning city needs more smoke and fire
    // smoke and dust: lighter at the crown, darker underneath
    // smoke and dust are see-through: solid puffs of sand-coloured dust look like boulders
    const haze = new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: true, transparent: true, opacity: 0.52, depthWrite: false });
    this.smoke = new Pool(scene, gradientPuff([0.62, 0.62, 0.62], [1.1, 1.1, 1.1]), haze, Math.round(1000 * more));
    this.smoke.fadeNear = 6;
    this.cam = null; // the camera's position, for fading puffs right in front of it
    // fire: a hot core low down, redder at the top
    this.fire = new Pool(scene, gradientPuff([1, 1, 0.9], [1, 0.55, 0.35]), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), Math.round(500 * more));
    this.debris = new Pool(scene, shardGeom(), new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: true }), 400);
    // bricks and broken blocks of masonry, tumbling and bouncing
    this.bricks = new Pool(scene, brickGeom(), new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: true }), Math.round(500 * more));
    this.sources = []; // fires that keep burning: { x, y, z, size, smoke, acc, sacc }
    this.embers = new Pool(scene, new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), 300);
    // the scars
    this.scars = new THREE.InstancedMesh(scarGeom(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 90);
    this.scars.count = 0; this.scars.frustumCulled = false; this.scars.renderOrder = 1;
    scene.add(this.scars);
    this.scarN = 0;
    // small marks: bullet pocks on the ground and on walls, blood on the sand
    const MARKS = 600;
    this.marks = new THREE.InstancedMesh(markGeom(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), MARKS);
    this.marks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 3), 3);
    this.marks.count = 0; this.marks.frustumCulled = false; this.marks.renderOrder = 1;
    scene.add(this.marks);
    this.markN = 0; this.markOwner = new Array(MARKS).fill(null);
    this.smoulders = []; // { x, y, z, t, life, size, acc, eacc }
    this.pending = []; // delayed secondary blasts { t, p, size, go (called as it goes off) }
    // tracers: stretched glowing boxes, rebuilt every frame from the live rounds
    this.tracers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), 400);
    this.tracers.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(400 * 3), 3);
    this.tracers.frustumCulled = false;
    this.tracers.count = 0;
    scene.add(this.tracers);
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
      this.lights.push({ l, t: 0, life: 1, peak: 0, flicker: false });
    }
    this.fires = []; // burning wrecks: { obj (Object3D), t, life, acc, size }
    this.m = new THREE.Matrix4(); this.qq = new THREE.Quaternion(); this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.z = new THREE.Vector3(0, 0, 1); this.up = new THREE.Vector3(0, 1, 0);
  }

  // ---- small things -----------------------------------------------------------------------------

  dust(x, y, z, vx, vz, size = 1) {
    // the air decides how much: dry and hot, a lot; damp or wet, a little (dustK, from the climate)
    if (rnd() > this.q * Math.min(1, this.dustK)) return;
    size *= 0.7 + 0.3 * Math.min(1.5, this.dustK);
    this.smoke.spawn({ x, y: y + 0.3, z, vx: vx + (rnd() - 0.5) * 1.5, vy: 0.5 + rnd() * 0.8, vz: vz + (rnd() - 0.5) * 1.5, life: 1.4 + rnd() * 1.4, s0: 0.35 * size, s1: 1.4 * size, color: rnd() < 0.5 ? DUST : DUST2, drag: 1.2, rise: 0.25, spin: 0.4 });
  }

  /** Exhaust off a tank's rear grille: a thin grey haze when it is warm and dry, a thick white
   *  plume in cold, damp air; more when the engine is working hard (power 0..1). */
  exhaust(x, y, z, vx, vz, power = 0.5) {
    const k = this.exhaustK, cold = Math.min(1, Math.max(0, (k - 0.8) / 1.2));
    if (rnd() > this.q * Math.min(1, 0.35 + k * 0.4)) return;
    this.smoke.spawn({ x, y, z, vx: vx + (rnd() - 0.5) * 0.6, vy: 0.6 + rnd() * 0.5, vz: vz + (rnd() - 0.5) * 0.6,
      life: 0.9 + rnd() * 0.8 + cold * 1.2, s0: 0.25 + power * 0.2, s1: (0.9 + power * 0.8) * (0.6 + k * 0.5),
      color: cold > 0.4 ? EXH_COLD : EXH, drag: 1.3, rise: 0.5 + cold * 0.4, spin: 0.3 });
  }

  /** Water thrown up by a vehicle in a river or stream: muddy spray and drops off the tracks, a
   *  white mist over the bow wave. (vx, vz): the vehicle's velocity; size about 0.3 to 1.6. */
  splash(x, y, z, vx, vz, size = 1) {
    const n = Math.max(2, Math.round((5 + 8 * size) * this.q));
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, out = 0.8 + rnd() * 2.6 * size;
      this.debris.spawn({ x: x + (rnd() - 0.5) * 0.8, y: y + 0.05, z: z + (rnd() - 0.5) * 0.8,
        vx: vx * 0.6 + Math.cos(a) * out, vy: 2 + rnd() * 4 * size, vz: vz * 0.6 + Math.sin(a) * out,
        life: 0.5 + rnd() * 0.5, s0: 0.08 + rnd() * 0.14 * size, color: rnd() < 0.6 ? MUDWATER : SPRAY, grav: 9.8, drag: 0.5, spin: 6, shard: true });
    }
    // a little white mist off the bow wave
    if (rnd() < 0.35 * this.q) {
      this.smoke.spawn({ x, y: y + 0.4, z, vx: vx * 0.4 + (rnd() - 0.5), vy: 0.8 + rnd() * 0.6, vz: vz * 0.4 + (rnd() - 0.5),
        life: 0.4 + rnd() * 0.4, s0: 0.2 * size, s1: 0.7 * size, color: SPRAY, drag: 2.5, rise: 0.1, spin: 0.3 });
    }
    // the mud stirred up from the bed, a brown cloud spreading on the water behind
    if (rnd() < 0.5 * this.q) {
      // (sunk so only a low cap shows above the surface, even at its widest)
      this.smoke.spawn({ x: x + (rnd() - 0.5), y: y - 2 * size + 0.05, z: z + (rnd() - 0.5), vx: vx * 0.15, vy: 0, vz: vz * 0.15,
        life: 3 + rnd() * 2.5, s0: 0.7 * size, s1: 2 * size, color: rnd() < 0.5 ? MUDWATER : MUD2, drag: 1.5, rise: 0, spin: 0.15 });
    }
  }

  /** Spray thrown off spinning tracks in mud, snow or slush: wet clods and drops in mud, a white
   *  powder cloud with flakes in snow, a grey-brown slop in slush. (vx, vz): the way it's thrown;
   *  power 0..1 how hard the tracks are digging. */
  spray(x, y, z, vx, vz, kind, power = 0.5) {
    const snow = kind === 'snow', slush = kind === 'slush';
    const n = Math.max(1, Math.round((2 + 6 * power) * this.q));
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, out = 0.6 + rnd() * 2.2 * power;
      this.debris.spawn({ x: x + (rnd() - 0.5) * 0.6, y: y + 0.15, z: z + (rnd() - 0.5) * 0.6,
        vx: vx + Math.cos(a) * out, vy: 2.5 + rnd() * 4.5 * power, vz: vz + Math.sin(a) * out,
        life: 0.6 + rnd() * 0.7, s0: (snow ? 0.05 : 0.07) + rnd() * 0.1 * power,
        color: snow ? SNOW_W : slush ? SLUSH_C : rnd() < 0.5 ? MUD : MUD2, grav: snow ? 6 : 9.8, drag: snow ? 1 : 0.5, spin: 6, shard: true });
    }
    if (rnd() < (snow ? 0.8 : 0.3) * power * this.q) {
      this.smoke.spawn({ x, y: y + 0.3, z, vx: vx * 0.7 + (rnd() - 0.5) * 1.5, vy: 1 + rnd() * 1.4 * power, vz: vz * 0.7 + (rnd() - 0.5) * 1.5,
        life: 0.7 + rnd() * 0.8, s0: 0.3 * (0.5 + power), s1: (snow ? 1.6 : 0.9) * (0.5 + power), color: snow ? SNOW_W : slush ? SLUSH_C : MUD2, drag: 2, rise: 0.2, spin: 0.4 });
    }
  }

  /** Clods of mud flung up off a muddy track, landing and lying where they fall. */
  clods(x, y, z, vx, vz, n = 2) {
    for (let k = 0; k < n; k++) {
      if (rnd() > this.q) continue;
      this.debris.spawn({ x: x + (rnd() - 0.5) * 0.5, y: y + 0.4, z: z + (rnd() - 0.5) * 0.5,
        vx: vx + (rnd() - 0.5) * 2, vy: 2 + rnd() * 3, vz: vz + (rnd() - 0.5) * 2,
        life: 2.5 + rnd() * 2, s0: 0.06 + rnd() * 0.09, color: rnd() < 0.5 ? MUD : MUD2, grav: 9.8, drag: 0.4, spin: 5, shard: true, bounce: true });
    }
  }

  /** A puff of dust where a shard lands. */
  puffAt(x, y, z, size) {
    if (rnd() > this.q) return;
    this.smoke.spawn({ x, y, z, vx: (rnd() - 0.5) * 2, vy: 1 + rnd(), vz: (rnd() - 0.5) * 2, life: 0.9 + rnd() * 0.6, s0: 0.2 * size, s1: 0.9 * size, color: DUST2, drag: 2, rise: 0.2 });
  }

  /** A burning shard's trail. */
  trailAt(x, y, z, s) {
    this.fire.spawn({ x, y, z, life: 0.45 + rnd() * 0.3, s0: 0.35 + s * 0.9, s1: 0.15, ramp: 'fire', drag: 2, rise: 1.5, spin: 3 });
    if (rnd() < 0.5 * this.q) this.smoke.spawn({ x, y, z, vy: 0.5, life: 1.4 + rnd(), s0: 0.2, s1: 0.9 + s, ramp: 'soot', drag: 1, rise: 1.2, spin: 0.5 });
  }

  flash(pos, dir, scale = 1, light = true) {
    const f = this.flashes.find((x) => !x.g.visible) || this.flashes[0];
    f.g.position.copy(pos);
    f.g.quaternion.setFromUnitVectors(this.z, dir);
    f.g.scale.setScalar(scale * (0.8 + rnd() * 0.4));
    f.g.rotateZ(rnd() * 3);
    f.g.visible = true;
    f.t = scale > 1.5 ? 0.09 : 0.04;
    if (light) this.light(pos, scale > 1.5 ? 9 : 2, 0.12, '#ffc070');
  }

  light(pos, peak, life, color, flicker = false) {
    const L = this.lights.reduce((a, b) => (a.l.intensity <= b.l.intensity ? a : b));
    L.l.position.copy(pos); L.l.color.set(color); L.peak = peak; L.life = life; L.t = 0; L.flicker = flicker;
    L.l.distance = 40 + peak * 8;
  }

  /** The 120 mm firing: flash, smoke from the muzzle, and the blast raising dust round the tank. */
  mainGunBlast(muzzle, dir, groundY) {
    this.flash(muzzle, dir, 3.2);
    // a short tongue of fire out of the muzzle
    for (let i = 0; i < 6; i++) {
      const s = rnd();
      this.fire.spawn({ x: muzzle.x + dir.x * s * 2.5, y: muzzle.y + dir.y * s * 2.5, z: muzzle.z + dir.z * s * 2.5, vx: dir.x * 30 * s, vy: dir.y * 30 * s, vz: dir.z * 30 * s, life: 0.12 + rnd() * 0.08, s0: 0.9 - s * 0.4, s1: 0.4, ramp: 'fire', drag: 8, spin: 6 });
    }
    for (let i = 0; i < 18 * this.q + 4; i++) {
      const s = rnd();
      this.smoke.spawn({ x: muzzle.x + dir.x * s * 3, y: muzzle.y + dir.y * s * 3, z: muzzle.z + dir.z * s * 3,
        vx: dir.x * (8 + s * 30) + (rnd() - 0.5) * 6, vy: dir.y * 10 + rnd() * 2, vz: dir.z * (8 + s * 30) + (rnd() - 0.5) * 6,
        life: 1.2 + rnd() * 1.5, s0: 0.6, s1: 2.4 + rnd() * 1.5, color: rnd() < 0.5 ? GREY : SMOKE, drag: 2.5, rise: 0.4, spin: 0.5 });
    }
    // a ring of dust kicked up from the ground under the muzzle
    for (let i = 0; i < 24 * this.q + 4; i++) {
      const a = rnd() * Math.PI * 2, sp = 6 + rnd() * 10;
      this.smoke.spawn({ x: muzzle.x - dir.x * 2 + Math.cos(a) * 2, y: groundY + 0.4, z: muzzle.z - dir.z * 2 + Math.sin(a) * 2,
        vx: Math.cos(a) * sp + dir.x * 6, vy: 0.8 + rnd() * 1.5, vz: Math.sin(a) * sp + dir.z * 6,
        life: 1.5 + rnd() * 2, s0: 0.6, s1: 2.6 + rnd() * 1.6, color: rnd() < 0.5 ? DUST : DUST2, drag: 1.6, rise: 0.25, spin: 0.3 });
    }
  }

  smallFlash(pos, dir) { this.flash(pos, dir, 0.45, false); }

  /** A round arriving: on the ground, on armour, or a small spurt. */
  impact(p, kind, size = 1) {
    const q = this.q;
    if (kind === 'ground') {
      for (let i = 0; i < (6 + size * 10) * q + 1; i++) {
        this.smoke.spawn({ x: p.x, y: p.y, z: p.z, vx: (rnd() - 0.5) * 4 * size, vy: 3 + rnd() * 6 * size, vz: (rnd() - 0.5) * 4 * size, life: 1 + rnd() * 1.5, s0: 0.3 * size, s1: (1 + rnd()) * size * 1.4, color: rnd() < 0.5 ? DUST : DUST2, drag: 1.5, grav: 2, spin: 0.5 });
      }
      for (let i = 0; i < 5 * size * q; i++) this.debris.spawn({ x: p.x, y: p.y + 0.2, z: p.z, vx: (rnd() - 0.5) * 9, vy: 4 + rnd() * 8, vz: (rnd() - 0.5) * 9, life: 3, s0: 0.08 + rnd() * 0.12 * size, color: DUST2, drag: 0.2, grav: 14, spin: 8, bounce: true, shard: true });
      if (size > 1) this.scar(p.x, p.z, 1.2 * size, 0.5);
    } else if (kind === 'armor') {
      // sparks and a puff
      for (let i = 0; i < 10 * q + 2; i++) this.embers.spawn({ x: p.x, y: p.y, z: p.z, vx: (rnd() - 0.5) * 16, vy: rnd() * 9, vz: (rnd() - 0.5) * 16, life: 0.3 + rnd() * 0.3, s0: 0.05 * size, ramp: 'ember', drag: 0.5, grav: 12, spin: 10, shard: true });
      this.smoke.spawn({ x: p.x, y: p.y, z: p.z, vy: 1, life: 1.2, s0: 0.3 * size, s1: 1.4 * size, color: SMOKE, drag: 1, rise: 0.5, spin: 0.3 });
      if (size > 1) this.light(p, 3, 0.1, '#ffd080');
    } else if (kind === 'small') {
      this.smoke.spawn({ x: p.x, y: p.y, z: p.z, vy: 1.5, life: 0.5, s0: 0.1, s1: 0.35, color: DUST, drag: 2 });
    }
  }

  /** A small round striking: 'ground' (a spurt of dirt), 'wall' (dust and chips the colour of
   *  the wall), 'rock' (chips and sparks). n: the surface's normal. */
  bulletHit(p, n, kind, color) {
    const q = this.q;
    if (kind === 'ground') {
      for (let i = 0; i < 2 + 2 * q; i++) {
        this.smoke.spawn({ x: p.x, y: p.y + 0.05, z: p.z, vx: n.x * 2 + (rnd() - 0.5) * 1.2, vy: 2 + rnd() * 3, vz: n.z * 2 + (rnd() - 0.5) * 1.2, life: 0.6 + rnd() * 0.7, s0: 0.08, s1: 0.35 + rnd() * 0.3, color: rnd() < 0.5 ? DUST : DUST2, drag: 2.2, grav: 2, spin: 0.6 });
      }
      for (let i = 0; i < 3 * q; i++) this.debris.spawn({ x: p.x, y: p.y + 0.05, z: p.z, vx: (rnd() - 0.5) * 3, vy: 2 + rnd() * 3.5, vz: (rnd() - 0.5) * 3, life: 1.5, s0: 0.025 + rnd() * 0.03, color: DUST2, drag: 0.3, grav: 14, spin: 10, bounce: true, shard: true });
    } else {
      const c = color || DUST;
      this.smoke.spawn({ x: p.x + n.x * 0.1, y: p.y, z: p.z + n.z * 0.1, vx: n.x * 2.5, vy: 0.4, vz: n.z * 2.5, life: 0.35 + rnd() * 0.3, s0: 0.04, s1: 0.22, color: c, drag: 4, spin: 0.5 });
      for (let i = 0; i < 2 + 2 * q; i++) this.debris.spawn({ x: p.x + n.x * 0.05, y: p.y, z: p.z + n.z * 0.05, vx: n.x * (2 + rnd() * 3) + (rnd() - 0.5) * 2, vy: n.y * 3 + 1 + rnd() * 2, vz: n.z * (2 + rnd() * 3) + (rnd() - 0.5) * 2, life: 1.8, s0: 0.03 + rnd() * 0.04, color: c, drag: 0.3, grav: 14, spin: 10, bounce: true, shard: true });
      if (kind === 'rock') this.sparks(p, n, 4);
    }
  }

  /** Sparks off metal or stone, thrown out along dir. */
  sparks(p, dir, n = 6) {
    const l = Math.hypot(dir.x, dir.y, dir.z) || 1;
    for (let i = 0; i < n * this.q + 1; i++) {
      const sp = 4 + rnd() * 9;
      this.embers.spawn({ x: p.x, y: p.y, z: p.z, vx: dir.x / l * sp + (rnd() - 0.5) * 5, vy: dir.y / l * sp + rnd() * 3, vz: dir.z / l * sp + (rnd() - 0.5) * 5, life: 0.12 + rnd() * 0.25, s0: 0.025 + rnd() * 0.02, ramp: 'ember', drag: 0.6, grav: 10, spin: 14, shard: true });
    }
  }

  /** A soldier hit: a dark spray, more of it (and bits) for heavier hits. */
  blood(p, dir, amount = 1) {
    const l = Math.hypot(dir.x, dir.y || 0, dir.z) || 1, dx = dir.x / l, dy = (dir.y || 0) / l, dz = dir.z / l;
    for (let i = 0; i < 1 + amount * 2 * this.q; i++) {
      this.smoke.spawn({ x: p.x, y: p.y, z: p.z, vx: dx * 2.5 + (rnd() - 0.5) * 1.5, vy: dy * 2.5 + rnd(), vz: dz * 2.5 + (rnd() - 0.5) * 1.5, life: 0.35 + rnd() * 0.35, s0: 0.06, s1: 0.22 + amount * 0.08, color: BLOOD_C, drag: 3, grav: 3, spin: 1 });
    }
    if (amount >= 1.5) {
      for (let i = 0; i < amount * 2 * this.q; i++) this.debris.spawn({ x: p.x, y: p.y, z: p.z, vx: dx * 3 + (rnd() - 0.5) * 3, vy: 1 + rnd() * 3, vz: dz * 3 + (rnd() - 0.5) * 3, life: 2 + rnd() * 2, s0: 0.03 + rnd() * 0.04, color: BLOOD_C, drag: 0.4, grav: 13, spin: 8, bounce: true, shard: true });
    }
  }

  /** A small mark on a surface: a bullet pock or a stain. n: the surface's normal (null: the
   *  ground's); owner: what it is on (a building), so it can go when that falls. */
  mark(p, n, size, color, owner = null) {
    const i = this.markN++ % this.marks.instanceMatrix.count;
    if (!n) { const g = groundNormal(p.x, p.z); this.v1.set(g[0], g[1], g[2]); } else this.v1.set(n.x, n.y, n.z).normalize();
    this.qq.setFromUnitVectors(this.up, this.v1);
    this.qq.multiply(new THREE.Quaternion().setFromAxisAngle(this.up, rnd() * 6.28));
    this.v2.set(p.x + this.v1.x * 0.03, (n ? p.y : groundHeight(p.x, p.z)) + this.v1.y * 0.04, p.z + this.v1.z * 0.03);
    this.m.compose(this.v2, this.qq, new THREE.Vector3(size, 1, size));
    this.marks.setMatrixAt(i, this.m);
    this.marks.setColorAt(i, color);
    this.markOwner[i] = owner;
    this.marks.count = Math.min(this.marks.instanceMatrix.count, Math.max(this.marks.count, i + 1));
    this.marks.instanceMatrix.needsUpdate = true;
    this.marks.instanceColor.needsUpdate = true;
  }

  /** Take away the marks on something (a building that has come down). */
  clearMarks(owner) {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    let any = false;
    for (let i = 0; i < this.marks.count; i++) if (this.markOwner[i] === owner) { this.marks.setMatrixAt(i, zero); this.markOwner[i] = null; any = true; }
    if (any) this.marks.instanceMatrix.needsUpdate = true;
  }

  // ---- explosions ---------------------------------------------------------------------------------

  /**
   * A dynamic explosion. size: 0.5 (a shell) … 2 (an ammunition cook-off). o: { color (debris tint),
   * secondary (more blasts after), scar (default true), smoulder (seconds) }.
   */
  explosion(p, size = 1, o = {}) {
    const q = this.q;
    o = o && o.isColor ? { color: o } : o || {};
    const gy = groundHeight(p.x, p.z);
    this.light(p, 9 * size, 0.45 + size * 0.2, '#ffa040');
    // the fireball: fast polygons thrown out, slowing, rising, cooling from white through red to soot
    const nFire = Math.round((16 + 14 * size) * q) + 4;
    for (let i = 0; i < nFire; i++) {
      const a = rnd() * Math.PI * 2, e = rnd() * 1.3, sp = (4 + rnd() * 10) * size;
      this.fire.spawn({ x: p.x + (rnd() - 0.5) * size, y: p.y + 0.4, z: p.z + (rnd() - 0.5) * size,
        vx: Math.cos(a) * Math.cos(e) * sp, vy: Math.sin(e) * sp + 2, vz: Math.sin(a) * Math.cos(e) * sp,
        life: 0.5 + rnd() * 0.7 * size, s0: (0.5 + rnd() * 0.5) * size, s1: (1.6 + rnd() * 1.4) * size,
        ramp: 'fire', drag: 3.2, rise: 3, spin: 2 + rnd() * 4 });
    }
    // the shockwave: dust thrown flat along the ground
    for (let i = 0; i < (14 + 10 * size) * q; i++) {
      const a = (i / 20) * Math.PI * 2 + rnd() * 0.3, sp = (10 + rnd() * 8) * size;
      this.smoke.spawn({ x: p.x + Math.cos(a) * size, y: gy + 0.4, z: p.z + Math.sin(a) * size, vx: Math.cos(a) * sp, vy: 0.5 + rnd(), vz: Math.sin(a) * sp,
        life: 1.4 + rnd() * 1.2, s0: 0.5 * size, s1: (2 + rnd() * 1.5) * size, color: rnd() < 0.5 ? DUST : DUST2, drag: 2.6, rise: 0.4, spin: 0.4 });
    }
    // the smoke: a billowing cloud of many smaller puffs, rolling out and up
    for (let i = 0; i < (22 + 16 * size) * q; i++) {
      const a = rnd() * Math.PI * 2, out = rnd() * 6 * size;
      this.smoke.spawn({ x: p.x + (rnd() - 0.5) * 2.5 * size, y: p.y + 0.5 + rnd() * 1.5 * size, z: p.z + (rnd() - 0.5) * 2.5 * size,
        vx: Math.cos(a) * out, vy: 2 + rnd() * 8 * size, vz: Math.sin(a) * out,
        life: 2.5 + rnd() * 3.5, s0: 0.5 * size, s1: (1.2 + rnd() * 2.2) * size, ramp: 'soot', drag: 1.4, rise: 1.2 + rnd(), spin: 0.3 + rnd() * 0.6 });
    }
    // and it keeps burning a moment, feeding fire up into the cloud
    if (size >= 0.8) {
      const o3 = new THREE.Object3D(); o3.position.set(p.x, p.y, p.z);
      this.burn(o3, 1.2 + size, size * 0.9, 0);
    }
    // shards: metal and rock, tumbling, bouncing, some trailing fire
    const tints = o.color ? [o.color, ...METAL] : METAL;
    for (let i = 0; i < (10 + 14 * size) * q; i++) {
      const a = rnd() * Math.PI * 2, up = 5 + rnd() * 14 * size, out = 3 + rnd() * 12 * size;
      const burning = rnd() < 0.3;
      this.debris.spawn({ x: p.x, y: p.y + 0.6, z: p.z, vx: Math.cos(a) * out, vy: up, vz: Math.sin(a) * out,
        life: 5 + rnd() * 6, s0: (0.08 + rnd() * rnd() * 0.5) * size, color: tints[Math.floor(rnd() * tints.length)],
        ramp: burning ? 'hotShard' : 'none', drag: 0.15, grav: 15, spin: 4 + rnd() * 10, bounce: true, trail: burning, shard: true });
    }
    // embers: bright specks thrown high, glowing out as they fall
    for (let i = 0; i < (12 + 12 * size) * q; i++) {
      const a = rnd() * Math.PI * 2, sp = 4 + rnd() * 10 * size;
      this.embers.spawn({ x: p.x, y: p.y + 0.8, z: p.z, vx: Math.cos(a) * sp, vy: 4 + rnd() * 10 * size, vz: Math.sin(a) * sp,
        life: 1.2 + rnd() * 1.8, s0: 0.05 + rnd() * 0.06, ramp: 'ember', drag: 0.6, grav: 8, spin: 12, bounce: true, shard: true });
    }
    // a couple of secondary blasts a moment later
    const sec = o.secondary ?? (size >= 1.2 ? 2 : 0);
    for (let k = 0; k < sec; k++) this.pending.push({ t: 0.18 + rnd() * 0.5 + k * 0.25, p: { x: p.x + (rnd() - 0.5) * 3, y: p.y + rnd() * 1.5, z: p.z + (rnd() - 0.5) * 3 }, size: size * (0.4 + rnd() * 0.25) });
    if (o.scar !== false) {
      this.scar(p.x, p.z, (o.color ? 3.6 : 2.6) * size + (o.color ? 2 : 1)); // a vehicle's fire scorches wider than its hull
      this.smoulder(p.x, p.z, o.smoulder ?? 30 + 30 * size, size);
    }
  }

  /** A fire that keeps burning (tyres, a wreck, an oil well): flames, and a column of smoke,
   *  'black' or 'grey'. size: about 0.5 (a tyre pile) … 3 (an oil well). life: seconds (default
   *  for ever). Returns the source, so it can be put out. */
  fireSource(x, y, z, size = 1, smoke = 'black', life = Infinity) {
    const f = { x, y, z, size, smoke, acc: Math.random(), sacc: Math.random(), t: 0, life };
    this.sources.push(f);
    return f;
  }

  /** Bricks and blocks of masonry thrown out: n of them from P, coloured like the wall, flying
   *  mostly along dir (or every way) at up to speed m/s. big: the share that are large chunks. */
  bricksFrom(P, color, n, speed = 8, dir = null, big = 0.2) {
    const q = this.q;
    for (let i = 0; i < n * (0.4 + q * 0.6); i++) {
      const chunk = rnd() < big;
      let vx = (rnd() - 0.5) * speed * 1.4, vz = (rnd() - 0.5) * speed * 1.4;
      if (dir) { vx = vx * 0.5 + dir.x * speed * (0.5 + rnd()); vz = vz * 0.5 + dir.z * speed * (0.5 + rnd()); }
      const c = this.v1.set(color.r, color.g, color.b).multiplyScalar(0.75 + rnd() * 0.35);
      this.bricks.spawn({ x: P.x + (rnd() - 0.5) * (chunk ? 1.5 : 0.8), y: P.y + (rnd() - 0.5), z: P.z + (rnd() - 0.5) * (chunk ? 1.5 : 0.8),
        vx, vy: 2 + rnd() * speed * (chunk ? 0.5 : 0.9), vz,
        life: 7 + rnd() * 8, s0: chunk ? 0.45 + rnd() * 0.6 : 0.18 + rnd() * 0.12, color: new THREE.Color(c.x, c.y, c.z),
        drag: 0.12, grav: 13, spin: chunk ? 3 + rnd() * 4 : 6 + rnd() * 10, bounce: true, shard: true });
    }
  }

  /** Leave a scorched patch on the ground. strength: how dark (0..1). */
  scar(x, z, r, strength = 1) {
    const i = this.scarN++ % this.scars.instanceMatrix.count;
    const n = groundNormal(x, z);
    this.v1.set(n[0], n[1], n[2]);
    this.qq.setFromUnitVectors(this.up, this.v1);
    this.qq.multiply(new THREE.Quaternion().setFromAxisAngle(this.up, rnd() * 6.28));
    this.v2.set(x, groundHeight(x, z) + 0.12, z);
    this.m.compose(this.v2, this.qq, new THREE.Vector3(r * (0.8 + rnd() * 0.4), 1, r * (0.8 + rnd() * 0.4)));
    this.scars.setMatrixAt(i, this.m);
    this.scars.setColorAt(i, new THREE.Color(1, 1, 1).multiplyScalar(0.6 + (1 - strength) * 0.8));
    this.scars.count = Math.min(this.scars.instanceMatrix.count, Math.max(this.scars.count, i + 1));
    this.scars.instanceMatrix.needsUpdate = true;
    if (this.scars.instanceColor) this.scars.instanceColor.needsUpdate = true;
  }

  /** Make the ground smoulder: wisps of smoke and glowing embers, dying away. */
  smoulder(x, z, life, size = 1) {
    if (this.smoulders.length > 24) this.smoulders.shift();
    this.smoulders.push({ x, z, y: groundHeight(x, z), t: 0, life, size, acc: 0, eacc: 0 });
  }

  /** Keep a wreck burning: obj is followed. After the flames it smoulders a long while. */
  burn(obj, life = 60, size = 1, after = 90) { this.fires.push({ obj, t: 0, life, acc: 0, size, after }); }

  /** Draw the tracers of the live rounds: [{p, v, ammo}]. */
  drawTracers(rounds, camPos) {
    let n = 0;
    const arr = this.tracers.instanceMatrix.array, ca = this.tracers.instanceColor.array;
    const sv = this.v2;
    for (const r of rounds) {
      if (!r.tracer || n >= 400 || r.age < 0.012) continue;
      const sp = Math.hypot(r.v.x, r.v.y, r.v.z);
      this.v1.set(r.v.x / sp, r.v.y / sp, r.v.z / sp);
      const len = Math.min(sp * 0.03, r.big ? 9 : 6);
      const d = Math.hypot(r.p.x - camPos.x, r.p.y - camPos.y, r.p.z - camPos.z);
      const w = (r.big ? 0.16 : 0.07) * Math.max(1, d / 120);
      this.qq.setFromUnitVectors(this.z, this.v1);
      sv.set(r.p.x - this.v1.x * len / 2, r.p.y - this.v1.y * len / 2, r.p.z - this.v1.z * len / 2);
      this.m.compose(sv, this.qq, new THREE.Vector3(w, w, len));
      this.m.toArray(arr, n * 16);
      const c = r.tracerCol;
      ca[n * 3] = c.r * 2.2; ca[n * 3 + 1] = c.g * 2.2; ca[n * 3 + 2] = c.b * 2.2;
      n++;
    }
    this.tracers.count = n;
    this.tracers.instanceMatrix.needsUpdate = true;
    this.tracers.instanceColor.needsUpdate = true;
  }

  update(dt, camPos) {
    if (camPos) this.cam = camPos;
    // secondary blasts that are due
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const b = this.pending[i];
      b.t -= dt;
      if (b.t <= 0) { this.pending.splice(i, 1); this.explosion(b.p, b.size, { secondary: 0, scar: false }); if (b.go) b.go(b.p); }
    }
    // fires that keep burning; far away from the camera they only smoulder unseen
    for (let i = this.sources.length - 1; i >= 0; i--) {
      const f = this.sources[i];
      f.t += dt;
      if (f.t > f.life) { this.sources.splice(i, 1); continue; }
      if (!f.far && this.cam && (f.x - this.cam.x) ** 2 + (f.z - this.cam.z) ** 2 > 1100 * 1100) continue;
      const S = f.size;
      f.acc += dt; f.sacc += dt;
      while (f.acc > 0.11 / Math.max(0.6, S)) {
        f.acc -= 0.11 / Math.max(0.6, S);
        this.fire.spawn({ x: f.x + (rnd() - 0.5) * S, y: f.y, z: f.z + (rnd() - 0.5) * S, vx: (rnd() - 0.5) * 0.6, vy: 1.5 + S, vz: (rnd() - 0.5) * 0.6,
          life: 0.5 + rnd() * 0.5 * S, s0: 0.35 * S + 0.2, s1: 0.9 * S * (0.6 + rnd() * 0.5), ramp: 'fire', drag: 1, rise: 2.5 + S, spin: 2.5 });
      }
      // the smoke billows up and spreads, leaning away on the wind
      const every = (f.smoke === 'black' ? 0.38 : 0.55) / Math.max(0.7, Math.sqrt(S));
      while (f.sacc > every) {
        f.sacc -= every;
        if (rnd() > this.q + 0.2) continue;
        this.smoke.spawn({ x: f.x + (rnd() - 0.5) * S, y: f.y + 0.5 * S, z: f.z + (rnd() - 0.5) * S, vx: 1.6 + rnd() * 1.2, vy: 1.6 + S * 0.8, vz: 0.5 + (rnd() - 0.5) * 0.8,
          life: 9 + rnd() * 5 + S * 2, s0: 0.6 * S + 0.4, s1: (4 + rnd() * 3.5) * (0.6 + S * 0.55), ramp: f.smoke === 'black' ? 'soot' : 'none', color: f.smoke === 'black' ? null : GREY, drag: 0.25, rise: 1.2 + S * 0.4, spin: 0.2 });
      }
      if (rnd() < dt * 2 * S) this.embers.spawn({ x: f.x, y: f.y + 0.4, z: f.z, vx: (rnd() - 0.5) * 2, vy: 2 + rnd() * 3, vz: (rnd() - 0.5) * 2, life: 1.4, s0: 0.05, ramp: 'ember', drag: 0.4, grav: 1, spin: 10, shard: true });
    }
    this.smoke.update(dt, this);
    this.fire.update(dt, this);
    this.debris.update(dt, this);
    this.bricks.update(dt, this);
    this.embers.update(dt, this);
    for (const f of this.flashes) if (f.g.visible && (f.t -= dt) <= 0) f.g.visible = false;
    for (const L of this.lights) {
      L.t += dt;
      const k = L.t < L.life ? 1 - L.t / L.life : 0;
      L.l.intensity = L.peak * 40 * k * (L.flicker ? 0.6 + rnd() * 0.4 : 1);
    }
    // smouldering ground: smoke wisps and flickering embers, thinning out as it cools
    for (let i = this.smoulders.length - 1; i >= 0; i--) {
      const s = this.smoulders[i];
      s.t += dt;
      if (s.t > s.life) { this.smoulders.splice(i, 1); continue; }
      const k = 1 - s.t / s.life;
      s.acc += dt * k; s.eacc += dt * k;
      const r = 1.2 * s.size + 0.6;
      while (s.acc > 0.35) {
        s.acc -= 0.35;
        if (rnd() > this.q) continue;
        this.smoke.spawn({ x: s.x + (rnd() - 0.5) * r * 2, y: s.y + 0.2, z: s.z + (rnd() - 0.5) * r * 2, vx: 0.4 + rnd() * 0.3, vy: 0.6, vz: 0.2,
          life: 4 + rnd() * 3, s0: 0.2 * s.size, s1: (0.9 + rnd() * 0.8) * s.size * (0.4 + k * 0.6), ramp: 'soot', drag: 0.5, rise: 0.7, spin: 0.2 });
      }
      while (s.eacc > 0.12) {
        s.eacc -= 0.12;
        if (rnd() > 0.6) continue;
        this.fire.spawn({ x: s.x + (rnd() - 0.5) * r * 1.6, y: s.y + 0.15, z: s.z + (rnd() - 0.5) * r * 1.6, vy: 0.4,
          life: 0.4 + rnd() * 0.6, s0: (0.1 + rnd() * 0.2) * s.size * (0.3 + k), s1: 0.05, ramp: 'ember', drag: 1, rise: 0.6, spin: 2 });
      }
    }
    // burning wrecks: flames, then a long smoulder
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i];
      f.t += dt; f.acc += dt;
      if (f.t > f.life) {
        this.fires.splice(i, 1);
        f.obj.getWorldPosition(this.v1);
        if (f.after) this.smoulder(this.v1.x, this.v1.z, f.after, f.size * 0.8);
        continue;
      }
      const k = 1 - f.t / f.life;
      f.obj.getWorldPosition(this.v1);
      if (k > 0.3 && rnd() < dt * 3) this.light(this.v1, 1.5 * f.size, 0.6, '#ff8a30', true);
      while (f.acc > 0.1) {
        f.acc -= 0.1;
        if (rnd() < this.q) this.smoke.spawn({ x: this.v1.x + (rnd() - 0.5), y: this.v1.y + 0.5, z: this.v1.z + (rnd() - 0.5), vx: 0.8, vy: 2 + rnd(), vz: 0.4, life: 4 + rnd() * 3, s0: 0.4 * f.size, s1: (1.2 + rnd() * 1.6) * f.size * (0.5 + k * 0.5), ramp: 'soot', drag: 0.6, rise: 1.4, spin: 0.3 });
        if (k > 0.25 && rnd() < 0.8) this.fire.spawn({ x: this.v1.x + (rnd() - 0.5) * 1.4, y: this.v1.y + 0.2, z: this.v1.z + (rnd() - 0.5) * 1.4, vy: 2, life: 0.5 + rnd() * 0.5, s0: 0.4 * f.size, s1: 1.0 * f.size * k, ramp: 'fire', drag: 1, rise: 2.5, spin: 2.5 });
        if (rnd() < 0.15 * k) this.embers.spawn({ x: this.v1.x, y: this.v1.y + 0.5, z: this.v1.z, vx: (rnd() - 0.5) * 3, vy: 3 + rnd() * 3, vz: (rnd() - 0.5) * 3, life: 1.5, s0: 0.05, ramp: 'ember', drag: 0.4, rise: 0, grav: 2, spin: 10, shard: true });
      }
    }
  }

  clear() {
    this.smoke.clear(); this.fire.clear(); this.debris.clear(); this.embers.clear(); this.bricks.clear();
    this.sources.length = 0;
    this.fires.length = 0; this.smoulders.length = 0; this.pending.length = 0;
    this.tracers.count = 0; this.scars.count = 0; this.scarN = 0;
    this.marks.count = 0; this.markN = 0; this.markOwner.fill(null);
    for (const L of this.lights) L.l.intensity = 0;
  }
}

export { BLACK };
