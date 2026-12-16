// Tracks worn into the roads: two wheel ruts along every road, wandering a little and swapping
// sides now and then, and here and there stretches where tanks have been, two broad strips of
// chevron tread. They're ribbons laid just over the ground (so they follow it), drawn in one mesh.
// What the road looks like is world.js; this only adds the wear.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';

function texture(kind) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 64;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 32, 64);
  // soft across, so the edges of a rut fade into the road
  const g = x.createLinearGradient(0, 0, 32, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, 'rgba(0,0,0,0.75)'); g.addColorStop(0.75, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 64);
  if (kind === 'tread') {
    // chevrons cut across the strip: lighter bars where the cleats pressed
    x.globalCompositeOperation = 'destination-out';
    x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 3;
    for (let y = 0; y < 64; y += 8) { x.beginPath(); x.moveTo(5, y + 6); x.lineTo(16, y); x.lineTo(27, y + 6); x.stroke(); }
  } else {
    // a few stones and a scuff in the wheel rut
    x.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(0,0,0,${0.15 + Math.random() * 0.25})`; x.fillRect(6 + Math.random() * 20, Math.random() * 64, 2 + Math.random() * 3, 1 + Math.random() * 2); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * The ribbons for some roads (each a list of [x, z] points): [{ kind: 'rut' | 'tread', pts: [[x, z]...],
 * w }]. Pure geometry, so it can be tested without a renderer. skip(x, z) leaves out a spot.
 */
export function trackLines(roads, rnd, step = 3, skip = () => false) {
  const out = [];
  for (const road of roads) {
    // walk the road in even steps
    const pts = [];
    let carry = 0;
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, az] = road[i], [bx, bz] = road[i + 1], len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-6) continue;
      const dx = (bx - ax) / len, dz = (bz - az) / len;
      for (let s = carry; s < len; s += step) pts.push({ x: ax + dx * s, z: az + dz * s, nx: -dz, nz: dx });
      carry = ((carry - len) % step + step) % step;
    }
    if (pts.length < 2) continue;
    // each wheel line: a lateral offset that drifts, with the odd lane change
    const lines = [[-1.15, 'rut', 0.6], [1.15, 'rut', 0.6]];
    // stretches where a tank has been through: broad strips either side
    let t0 = Math.floor(rnd() * 40);
    while (t0 < pts.length) {
      const n = 25 + Math.floor(rnd() * 70);
      lines.push([-1.55, 'tread', 0.95, t0, t0 + n], [1.55, 'tread', 0.95, t0, t0 + n]);
      t0 += n + 40 + Math.floor(rnd() * 160);
    }
    for (const [off0, kind, w, a = 0, b = pts.length] of lines) {
      let off = off0 + (rnd() - 0.5) * 0.3, run = [];
      const flush = () => { if (run.length > 1) out.push({ kind, w, pts: run }); run = []; };
      for (let i = a; i < Math.min(b, pts.length); i++) {
        const p = pts[i];
        if (kind === 'rut' && rnd() < 0.004) off = -off0 + (rnd() - 0.5) * 0.4; // pulls across
        off += (off0 - off) * 0.05 + (rnd() - 0.5) * 0.08;
        const x = p.x + p.nx * off, z = p.z + p.nz * off;
        if (skip(x, z)) { flush(); continue; }
        run.push([x, z]);
      }
      flush();
    }
  }
  return out;
}

/** Make the mesh: lines from trackLines(), as ribbons lying 6 cm over the ground. */
export class RoadTracks {
  constructor(scene, lines, quality) {
    this.group = new THREE.Group();
    this.mats = {};
    for (const kind of ['rut', 'tread']) {
      this.mats[kind] = new THREE.MeshLambertMaterial({ map: texture(kind), color: '#3b3226', transparent: true, opacity: quality === 'low' ? 0.6 : 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    }
    for (const kind of ['rut', 'tread']) {
      const P = [], U = [], I = [];
      for (const L of lines) {
        if (L.kind !== kind) continue;
        const base = P.length / 3;
        let dist = 0;
        for (let i = 0; i < L.pts.length; i++) {
          const [x, z] = L.pts[i], q = L.pts[Math.min(i + 1, L.pts.length - 1)], p = L.pts[Math.max(i - 1, 0)];
          let dx = q[0] - p[0], dz = q[1] - p[1];
          const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
          if (i) dist += Math.hypot(x - L.pts[i - 1][0], z - L.pts[i - 1][1]);
          const nx = -dz * L.w / 2, nz = dx * L.w / 2;
          for (const s of [-1, 1]) { const px = x + nx * s, pz = z + nz * s; P.push(px, groundHeight(px, pz) + 0.06, pz); U.push(s < 0 ? 0 : 1, dist / 2.5); }
          if (i) { const a = base + (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        }
      }
      if (!P.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, this.mats[kind]);
      m.frustumCulled = false; m.renderOrder = 1;
      this.group.add(m);
    }
    scene.add(this.group);
  }

  /** Wet roads go dark and muddy, snow-covered ones pale. */
  setWeather(wet, snow) {
    for (const m of Object.values(this.mats)) m.color.set(snow > 0.5 ? '#77747a' : wet > 0.3 ? '#262017' : '#3b3226');
  }
}
