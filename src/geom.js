// Geometry helpers for the low-poly models: boxes, cylinders, side profiles extruded across a
// hull, lofted turrets, and a collector that merges every piece of a rigid part into a single
// vertex-coloured mesh (one draw call per part).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();

/** A geometry made ready to merge: non-indexed, position + normal only. */
function clean(g) {
  let n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  if (!n.attributes.normal) n.computeVertexNormals();
  return n;
}

/** Move a geometry: o = {x, y, z, rx, ry, rz, s | sx, sy, sz}. */
export function place(g, o = {}) {
  tmpE.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
  tmpQ.setFromEuler(tmpE);
  const s = o.s ?? 1;
  tmpS.set(o.sx ?? s, o.sy ?? s, o.sz ?? s);
  tmpP.set(o.x || 0, o.y || 0, o.z || 0);
  tmpM.compose(tmpP, tmpQ, tmpS);
  g.applyMatrix4(tmpM);
  return g;
}

export const box = (w, h, d, o) => place(new THREE.BoxGeometry(w, h, d), o);
/** A cylinder along an axis ('x', 'y' or 'z'). */
export function cyl(r1, r2, len, seg, axis = 'y', o = {}) {
  const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  else if (axis === 'z') g.rotateX(Math.PI / 2);
  return place(g, o);
}

/** A side profile, points (z, y) round the outline, extruded across x from -w/2 to w/2. */
export function profile(pts, w, o = {}) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
  // shape (u, v, w) → (x = w/2 - w', y = v, z = u): a proper rotation, so faces stay outward
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, w / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  return place(g, o);
}

/** A plan outline, points (x, z), extruded up from y0 to y1. */
export function plan(pts, y0, y1, o = {}) {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); // shape's +y → -z, extrusion → +y
  g.translate(0, y0, 0);
  return place(g, o);
}

/** A solid lofted between two convex outlines (x, z) of the same count: bottom at y0, top at y1. */
export function loft(bot, top, y0, y1, o = {}) {
  const n = bot.length, pos = [];
  // wind both outlines the same way round (clockwise seen from above), so the faces look out
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += bot[i][0] * bot[j][1] - bot[j][0] * bot[i][1]; }
  if (area > 0) { bot = [...bot].reverse(); top = [...top].reverse(); }
  const B = bot.map(([x, z]) => [x, y0, z]), T = top.map(([x, z]) => [x, y1, z]);
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(B[i], B[j], T[j]); tri(B[i], T[j], T[i]);
  }
  for (let i = 1; i < n - 1; i++) { tri(T[0], T[i], T[i + 1]); tri(B[0], B[i + 1], B[i]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return place(g, o);
}

/** A gear: a toothed disc in the y-z plane (axis x), thickness t. */
export function gear(r, teeth, depth, t) {
  const sh = new THREE.Shape();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r - depth : r;
    const a0 = a - Math.PI / teeth * 0.3, a1 = a + Math.PI / teeth * 0.3;
    if (i === 0) sh.moveTo(Math.cos(a0) * rr, Math.sin(a0) * rr); else sh.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr);
    sh.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
  g.translate(0, 0, -t / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

/** Collects coloured pieces and merges them into one mesh. */
export class Parts {
  constructor() { this.list = []; }
  add(g, color) {
    const c = clean(g);
    const col = new THREE.Color(color);
    const n = c.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    c.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.list.push(c);
    return this;
  }
  geometry() {
    const g = mergeGeometries(this.list, false);
    g.computeBoundingSphere();
    // where each piece sits in the merged vertex list, and its box: breakage.js uses them to knock
    // pieces off a vehicle (the geometry is non-indexed, so a piece is a run of vertices)
    let start = 0;
    g.userData.pieces = this.list.map((c) => {
      c.computeBoundingBox();
      const count = c.attributes.position.count, p = { start, count, min: c.boundingBox.min.clone(), max: c.boundingBox.max.clone() };
      start += count;
      return p;
    });
    return g;
  }
  mesh(mat) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.castShadow = true;
    return m;
  }
}

/** The shared flat-shaded, vertex-coloured material. */
export const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0.05 });
/** A burnt-out wreck. */
export const BURNT = new THREE.MeshStandardMaterial({ color: 0x24201c, flatShading: true, roughness: 1, metalness: 0 });
