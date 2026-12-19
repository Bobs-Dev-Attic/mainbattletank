// Shell holes: where artillery and bombs land they dig a crater in the ground, a scorched bowl
// with a low rim of thrown earth. The ground's height (terrain.js addDent) has the hole, so tanks
// sink into it and tilt, and a mesh draws it: the ground is meshed in coarse 25 m cells, so the
// bowl is drawn over it, with the ground's depth wiped out underneath first so the bowl, which
// lies below the ground, shows through.
import * as THREE from 'three';
import { groundHeight, addDent, dropDent, clearDents, dentProfile } from './terrain.js';
import { hitBuilding } from './world.js';

const MAX = 60, SEG = 24;
const RINGS = [0, 0.2, 0.4, 0.55, 0.7, 0.8, 0.9, 1, 1.08, 1.16, 1.25, 1.4, 1.6, 1.9];
const WIPE = new THREE.ShaderMaterial({
  vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
  fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }',
  colorWrite: false, depthTest: false, depthWrite: true,
});
const DARK = new THREE.Color('#33291f'), EARTH = new THREE.Color('#76624a'), TAR = new THREE.Color('#47474a');

/** Is (x, z) on (or within pad of) a paved road or highway of theatre T? The lines are kept on T. */
export function pavedAt(T, x, z, pad = 0) {
  if (!T) return false;
  const lines = T._pavedLines ||= [
    ...(T.highways || []).map((h) => ({ pts: h.pts, hw: (h.width || 12) / 2 })),
    ...(T.paved || []).map((p) => ({ pts: (T.roads || [])[p.road] || [], hw: p.width / 2 })),
  ];
  for (const L of lines) {
    for (let i = 0; i < L.pts.length - 1; i++) {
      const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < L.hw + pad) return true;
    }
  }
  return false;
}

export class ShellHoles {
  constructor(game) { this.game = game; this.list = []; }

  clear() {
    for (const h of this.list) this.remove(h);
    this.list = [];
    clearDents();
  }

  remove(h) {
    this.game.world.scene.remove(h.mesh);
    // (a group: the bowl and its wipe share one geometry)
    h.mesh.children[0]?.geometry.dispose();
  }

  /** Dig a hole of rim radius r at (x, z), unless a building or the sea is there. */
  dig(x, z, r) {
    const g = this.game, w = g.world;
    r = Math.min(16, Math.max(1.6, r));
    const hb = hitBuilding(w.buildings, x, z, r * 0.4); // (the rim may run up to a wall)
    if (hb && !hb.barrier) return;
    const paved = pavedAt(w.T, x, z, r * 0.3);
    if (this.list.length >= MAX) { this.remove(this.list.shift()); dropDent(); }
    const k = this.list.length;
    const pos = [], col = [], idx = [], c = new THREE.Color();
    for (let i = 0; i < RINGS.length; i++) {
      for (let j = 0; j < SEG; j++) {
        const a = (j / SEG) * Math.PI * 2, d = RINGS[i] * r;
        const vx = x + Math.cos(a) * d, vz = z + Math.sin(a) * d;
        pos.push(vx - x, groundHeight(vx, vz) + dentProfile(r, d) - groundHeight(x, z), vz - z);
        const q = RINGS[i];
        const tone = paved && pavedAt(w.T, vx, vz) ? TAR : w.groundColorAt(vx, vz), earth = c.copy(EARTH).lerp(tone, 0.35).clone();
        if (q < 1) c.copy(DARK).lerp(earth, Math.max(0, (q - 0.45) / 0.55)); else c.copy(earth).lerp(tone, Math.min(1, (q - 1) / 0.9));
        c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.04);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < RINGS.length - 1; i++) for (let j = 0; j < SEG; j++) {
      const a = i * SEG + j, b = i * SEG + (j + 1) % SEG, c2 = (i + 1) * SEG + j, d2 = (i + 1) * SEG + (j + 1) % SEG;
      idx.push(a, b, c2, b, d2, c2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const bowl = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const wipe = new THREE.Mesh(geo, WIPE);
    for (const m of [bowl, wipe]) { m.frustumCulled = false; }
    const root = new THREE.Group();
    root.position.set(x, groundHeight(x, z), z);
    // (draw order: the ground, then each hole's wipe and bowl in turn, newest last)
    wipe.renderOrder = -4.9 + k * 0.02; bowl.renderOrder = wipe.renderOrder + 0.01;
    bowl.receiveShadow = w.shadows;
    root.add(wipe, bowl);
    w.scene.add(root);
    addDent(x, z, r);
    // a barrier on its edge tips in, the rails are torn up, the tarmac thrown about (game.js)
    if (g.cratered) g.cratered(x, z, r);
    // what stood where the ground went: scrub is flattened, rocks broken, palms thrown down
    for (const p of w.propsNear(x, z, r * 1.9)) {
      if (p.state !== 'ok' || Math.hypot(p.x - x, p.z - z) > r * 1.9) continue;
      if (p.kind === 'rock') g.breakRock(p);
      else if (p.kind === 'palm') w.treefx.fell(p, Math.atan2(p.x - x, p.z - z), 1.3);
      else if (p.kind === 'pole' && w.streets && w.streets.power) { w.streets.power.uproot(p); w.streets.power.push(p, p.x - x, p.z - z, 3); }
      else if (p.kind === 'pole' || p.kind === 'lamp') w.setProp(p, 'fallen', Math.atan2(p.x - x, p.z - z));
      else w.setProp(p, 'flat');
    }
    this.list.push({ mesh: root, x, z, r });
    // a parked vehicle over the new hole has the ground fall away: wake it so it settles
    for (const u of g.units) if (u.alive && u.st && Math.hypot(u.st.x - x, u.st.z - z) < r * 1.9 + 6) u.st.vy = -0.02;
  }
}
