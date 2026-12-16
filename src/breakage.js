// Vehicles come apart the way buildings do: a hit knocks pieces off, the skirts, stowage boxes,
// fenders, drums, lights, hatches, antennas, sights, a bumper, a truck's doors and bed sides, and
// they tumble away across the ground; a kill throws several more. Every vehicle model is built
// from boxes and cylinders merged into a few meshes (geom.js Parts); each of those pieces is a run
// of vertices, so a piece is "knocked off" by collapsing its vertices and putting a loose copy of it
// in the world. Nothing in the models had to be split up for this.
import * as THREE from 'three';
import { PAINT, BURNT } from './geom.js';

const MAX_LOOSE = 90; // pieces lying about, all vehicles together (the oldest vanish)

/** The pieces of a model that can come off: clusters of small or thin parts on its outside. */
export function breakables(model) {
  if (model.parts) return model.parts;
  const out = [];
  for (const mesh of model.meshes) {
    const pieces = mesh.geometry.userData.pieces;
    if (!pieces) continue;
    // loose bits (not the hull's body): small in volume or thin as a plate, and not huge
    const cells = new Map();
    for (const p of pieces) {
      const dx = p.max.x - p.min.x, dy = p.max.y - p.min.y, dz = p.max.z - p.min.z;
      const vol = dx * dy * dz, thin = Math.min(dx, dy, dz);
      if (vol > 1.4 || (thin > 0.7 && vol > 0.3) || Math.max(dx, dy, dz) > 4) continue; // (no gun barrels or whole hulls)
      // grouped by where it sits (about 1.2 m cells, and which side), so a skirt panel's seams go with it
      const cx = (p.min.x + p.max.x) / 2, cy = (p.min.y + p.max.y) / 2, cz = (p.min.z + p.max.z) / 2;
      const key = `${Math.floor(cx / 1.2)}_${Math.floor(cy / 1.2)}_${Math.floor(cz / 1.5)}`;
      let c = cells.get(key);
      if (!c) { c = { mesh, list: [], c: new THREE.Vector3(), n: 0 }; cells.set(key, c); }
      c.list.push(p); c.c.x += cx; c.c.y += cy; c.c.z += cz; c.n++;
    }
    for (const c of cells.values()) { c.c.divideScalar(c.n); c.gone = false; out.push(c); }
  }
  model.parts = out;
  return out;
}

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

/** Knock the piece nearest the world point P off the vehicle model (within reach metres). Returns
 *  the loose mesh (or null if there is nothing left to knock off there). */
export function knockOff(model, P, reach, scene, loose, away) {
  const list = breakables(model);
  let best = null, bd = reach * reach;
  for (const c of list) {
    if (c.gone) continue;
    c.mesh.updateWorldMatrix(true, false);
    tmp.copy(c.c).applyMatrix4(c.mesh.matrixWorld);
    const d = tmp.distanceToSquared(P);
    if (d < bd) { bd = d; best = c; }
  }
  if (!best) return null;
  best.gone = true;
  const geo = best.mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, col = geo.attributes.color;
  // a loose copy of the piece, centred on its own middle
  let n = 0;
  for (const p of best.list) n += p.count;
  const P3 = new Float32Array(n * 3), N3 = new Float32Array(n * 3), C3 = new Float32Array(n * 3);
  let o = 0;
  for (const p of best.list) {
    for (let i = p.start; i < p.start + p.count; i++, o++) {
      P3[o * 3] = pos.getX(i) - best.c.x; P3[o * 3 + 1] = pos.getY(i) - best.c.y; P3[o * 3 + 2] = pos.getZ(i) - best.c.z;
      N3[o * 3] = nor.getX(i); N3[o * 3 + 1] = nor.getY(i); N3[o * 3 + 2] = nor.getZ(i);
      C3[o * 3] = col.getX(i); C3[o * 3 + 1] = col.getY(i); C3[o * 3 + 2] = col.getZ(i);
      // and collapse the original into nothing
      pos.setXYZ(i, 0, 0, 0);
    }
  }
  pos.needsUpdate = true;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P3, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N3, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C3, 3));
  const m = new THREE.Mesh(g, model.wrecked ? BURNT : PAINT);
  m.castShadow = false;
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  best.mesh.matrixWorld.decompose(wp, wq, ws);
  m.position.copy(best.c).applyMatrix4(best.mesh.matrixWorld);
  m.quaternion.copy(wq);
  scene.add(m);
  // thrown away from the blow, up and spinning
  tmp2.copy(m.position).sub(P); tmp2.y = 0;
  if (tmp2.lengthSq() < 0.01) tmp2.set(Math.random() - 0.5, 0, Math.random() - 0.5);
  tmp2.normalize();
  const k = away ?? 1;
  const piece = { obj: m, v: new THREE.Vector3(tmp2.x * (2 + Math.random() * 5) * k, 2.5 + Math.random() * 5 * k, tmp2.z * (2 + Math.random() * 5) * k), w: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), loose: true };
  loose.push(piece);
  return piece;
}

/** Cap the pieces lying about: the oldest are taken away. */
export function tidy(loose, scene) {
  let n = 0;
  for (const t of loose) if (t.loose) n++;
  for (let i = 0; n > MAX_LOOSE && i < loose.length; i++) {
    if (!loose[i].loose) continue;
    scene.remove(loose[i].obj); loose[i].obj.geometry.dispose();
    loose.splice(i--, 1); n--;
  }
}
