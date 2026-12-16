// Track marks: the prints tracks and tyres leave in the ground, laid as a chain of short strips
// behind each track and kept for the whole battle (the oldest give way when the pool is full).
// Deep and dark in mud, plain in sand, faint dusty prints on a road that fade in a minute or two,
// and in a sandstorm the sand drifts over them. One mesh, one draw call: each strip is a quad in a
// big buffer, and the fading is worked out on the graphics card from when it was laid.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { SURFACES } from './ground.js';

/** The tread: the track's grousers across the strip (six to a strip), a gap down the middle
 *  where the guide teeth run, the edges ragged. White, with the print in the alpha. */
function treadTexture() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 36;
  const x = c.getContext('2d');
  const img = x.createImageData(32, 36);
  for (let j = 0; j < 36; j++) for (let i = 0; i < 32; i++) {
    const bar = (j % 6) < 4 ? 1 : 0.45; // a grouser, then the shallower pad between
    const mid = Math.abs(i - 15.5) < 2 ? 0.35 : 1; // the guide teeth's groove
    const edge = Math.min(1, Math.min(i, 31 - i) / 3 + 0.2);
    const k = (j * 32 + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
    img.data[k + 3] = Math.round(255 * bar * mid * edge * (0.85 + Math.random() * 0.15));
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  return t;
}

/** A boot print: an oval sole with a notch between it and the heel. White, the print in the alpha. */
function bootTexture() {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 32;
  const x = c.getContext('2d');
  const img = x.createImageData(16, 32);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 16; i++) {
    const u = (i - 7.5) / 7.5;
    const inSole = j >= 13 && j < 31 && u * u + ((j - 22) / 9.5) ** 2 < 1.1 * (1 - 0.18 * (j < 18 ? 1 : 0));
    const inHeel = j >= 2 && j < 11 && u * u * 1.5 + ((j - 6.5) / 4.8) ** 2 < 1;
    const k = (j * 16 + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
    img.data[k + 3] = inSole || inHeel ? Math.round(255 * (0.8 + Math.random() * 0.2)) : 0;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter;
  return t;
}

export class TrackMarks {
  /** opts.boot: boot prints rather than tank tread, from a smaller pool. */
  constructor(scene, quality, opts = {}) {
    const N = this.N = opts.boot ? (quality === 'low' ? 1500 : 4000) : quality === 'low' ? 8000 : 20000;
    const g = this.geo = new THREE.BufferGeometry();
    this.pos = new THREE.Float32BufferAttribute(new Float32Array(N * 12), 3);
    this.col = new THREE.Float32BufferAttribute(new Float32Array(N * 16), 4);
    this.life = new THREE.Float32BufferAttribute(new Float32Array(N * 8), 2);
    for (const a of [this.pos, this.col, this.life]) a.setUsage(THREE.DynamicDrawUsage);
    const uv = new Float32Array(N * 8), nrm = new Float32Array(N * 12), idx = new Uint32Array(N * 6);
    for (let q = 0; q < N; q++) {
      uv.set([0, 0, 1, 0, 0, 1, 1, 1], q * 8);
      for (let k = 0; k < 4; k++) nrm[q * 12 + k * 3 + 1] = 1;
      const v = q * 4;
      idx.set([v, v + 2, v + 1, v + 1, v + 2, v + 3], q * 6);
    }
    g.setAttribute('position', this.pos);
    g.setAttribute('color', this.col);
    g.setAttribute('aLife', this.life);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.setDrawRange(0, 0);
    const mat = new THREE.MeshLambertMaterial({
      map: opts.boot ? bootTexture() : treadTexture(), vertexColors: true, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide,
    });
    this.uTime = { value: 0 };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aLife;\nuniform float uTime;\nvarying float vFade;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aLife.y > 0.0 ? clamp(1.0 - (uTime - aLife.x) / aLife.y, 0.0, 1.0) : 1.0;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFade;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;');
    };
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 0.5;
    scene.add(this.mesh);
    this.n = 0; // strips laid
    this.time = 0;
    this.c = new THREE.Color();
  }

  /** A strip of print from a to b, w wide, in the given surface (ground.js); life: seconds it
   *  lasts (0: for good). */
  lay(ax, az, bx, bz, w, kind, life, fade = 1) {
    const S = SURFACES[kind] || SURFACES.packed;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    const px = -dz / L * w / 2, pz = dx / L * w / 2;
    const q = this.n++ % this.N;
    const P = this.pos.array, o = q * 12;
    const put = (k, x, z) => { P[o + k * 3] = x; P[o + k * 3 + 1] = groundHeight(x, z) + 0.05; P[o + k * 3 + 2] = z; };
    put(0, ax - px, az - pz); put(1, ax + px, az + pz); put(2, bx - px, bz - pz); put(3, bx + px, bz + pz);
    this.c.set(S.mark);
    const C = this.col.array, a = S.alpha * fade * (0.9 + Math.random() * 0.1);
    for (let k = 0; k < 4; k++) C.set([this.c.r, this.c.g, this.c.b, a], q * 16 + k * 4);
    const T = this.life.array;
    for (let k = 0; k < 4; k++) { T[q * 8 + k * 2] = this.time; T[q * 8 + k * 2 + 1] = life; }
    this.pos.addUpdateRange(q * 12, 12); this.pos.needsUpdate = true;
    this.col.addUpdateRange(q * 16, 16); this.col.needsUpdate = true;
    this.life.addUpdateRange(q * 8, 8); this.life.needsUpdate = true;
    this.geo.setDrawRange(0, Math.min(this.n, this.N) * 6);
  }

  update(dt) { this.time += dt; this.uTime.value = this.time; }

  /** A new battle: no marks. */
  clear() { this.n = 0; this.geo.setDrawRange(0, 0); }
}
