// Anti-tank barriers: belts of concrete dragon's teeth (rows of squat pyramids) and Czech
// hedgehogs (three steel beams crossed). A tank can't drive over or through them; it has to go
// round by a gap, or blow them apart (they take a lot of punishing). Drawn as instanced meshes
// and counted as buildings (world.js), so shells, blasts and collisions treat them as such. A
// heavy hit knocks a piece askew, chips it down and blackens it, and a crater under it tips it in;
// at the end concrete teeth are left a heap of rubble and a hedgehog lies thrown flat, and either
// can be driven over.
import * as THREE from 'three';
import { Parts, box } from './geom.js';
import { instSet, setInst } from './city.js';
import { groundHeight } from './terrain.js';


/** One piece of a belt in unit size: two staggered rows of three truncated pyramids. */
function teethGeo() {
  const p = new Parts();
  for (const [row, dz] of [[0, -0.26], [1, 0.26]]) {
    for (let k = 0; k < 3; k++) {
      const g = new THREE.CylinderGeometry(0.07, 0.23, 1, 4, 1).rotateY(Math.PI / 4).translate((k - 1) / 3 + (row ? 0.06 : -0.06), 0.5, dz);
      p.add(g, '#ffffff');
    }
  }
  return p.geometry();
}

/** A Czech hedgehog in unit size: three long beams through the middle, each tilted. */
function hedgehogGeo() {
  const p = new Parts();
  for (let k = 0; k < 3; k++) p.add(box(1.7, 0.12, 0.12, { y: 0.5, rz: 0.62, ry: (k * Math.PI) / 3 }), '#ffffff');
  return p.geometry();
}

const BM = new THREE.Matrix4(), BQ = new THREE.Quaternion(), BT = new THREE.Quaternion(), BP = new THREE.Vector3(), BS = new THREE.Vector3(), BA = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** Draw a barrier piece as it now is: b.tilt (radians) toward b.tiltTo (a world bearing), b.hf (its
 *  height left, 0..1), b.shade, b.sink (how far it's dropped), b.ox/b.oz (how far it's been shoved). */
export function poseBarrier(b) {
  if (!b.inst) return;
  if (!b.tilt && !b.sink && !b.ox && !b.oz) { setInst(b, b.hf ?? 1, b.shade ?? 1); return; }
  BQ.setFromAxisAngle(UP, b.rot);
  // tip over about the horizontal axis square to the way it falls
  BA.set(Math.cos(b.tiltTo || 0), 0, -Math.sin(b.tiltTo || 0));
  BT.setFromAxisAngle(BA, b.tilt || 0);
  BQ.premultiply(BT);
  BP.set(b.x + (b.ox || 0), b.y - (b.sink || 0), b.z + (b.oz || 0));
  BS.set(b.hw * 2, b.h * (b.hf ?? 1), b.hd * 2);
  BM.compose(BP, BQ, BS);
  const { mesh, i } = b.inst;
  mesh.setMatrixAt(i, BM);
  mesh.setColorAt(i, new THREE.Color(b.color).multiplyScalar(b.shade ?? 1));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
}

/** A blow against barrier piece b of dmg, from P (or a crater dug under it, `crater`): it's
 *  knocked askew and chipped down. Returns true once it's done for. */
export function batterBarrier(b, dmg, P, crater = 0) {
  b.hp -= dmg;
  const away = Math.atan2(b.x - P.x, b.z - P.z), hog = b.hw < 1;
  if (dmg >= 40 || crater) {
    const k = Math.min(1, dmg / b.hp0) + crater * 0.5;
    b.tilt = Math.min(hog ? 0.7 : 0.45, (b.tilt || 0) + k * (hog ? 0.9 : 0.35));
    b.tiltTo = away;
    if (hog) { b.ox = (b.ox || 0) + Math.sin(away) * k * 1.5; b.oz = (b.oz || 0) + Math.cos(away) * k * 1.5; }
    else b.hf = Math.max(0.45, 0.45 + 0.55 * Math.max(0, b.hp) / b.hp0);
    b.sink = Math.min(1.2, (b.sink || 0) + crater * 0.6);
  }
  b.shade = 1 - 0.55 * Math.min(1, 1 - Math.max(0, b.hp) / b.hp0);
  if (b.hp <= 0) {
    if (hog) { b.tilt = 1.45; b.tiltTo = away; b.ox = (b.ox || 0) + Math.sin(away) * 2.5; b.oz = (b.oz || 0) + Math.cos(away) * 2.5; b.sink = 0.5; }
    poseBarrier(b);
    return true;
  }
  poseBarrier(b);
  return false;
}

/**
 * Lay the theatre's barriers: spec.barriers, each { kind: 'teeth' | 'hedgehog', from: [x, z],
 * to: [x, z], gap?: a gap every this many pieces (0: none), gapW?: how many pieces wide (4), gapAt?: where the pattern starts }. They go
 * into ctx.buildings as `barrier` buildings.
 */
export function buildBarriers(ctx, spec) {
  const teeth = [], hogs = [];
  for (const L of spec) {
    const [x0, z0] = L.from, [x1, z1] = L.to;
    const len = Math.hypot(x1 - x0, z1 - z0), hog = L.kind === 'hedgehog';
    const step = hog ? 3.2 : 3;
    const n = Math.max(1, Math.round(len / step)), gap = L.gap ?? 5;
    const rot = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) {
      if (gap > 0 && (i + (L.gapAt ?? 2)) % gap < (L.gapW ?? 4)) continue; // (gaps of gapW pieces, every `gap`)
      const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      const b = hog
        ? { x, z, hw: 0.8, hd: 0.8, rot: rot + i * 0.9, h: 1.5, hp: 260, color: '#6b6a5e' }
        : { x, z, hw: step / 2, hd: 1.3, rot, h: 1.1, hp: 750, color: '#d8d4c4' };
      b.alive = true; b.barrier = true; b.scene = ctx.scene; b.hp0 = b.hp; b.y = groundHeight(x, z) - 0.15;
      (hog ? hogs : teeth).push(b);
      ctx.buildings.push(b);
    }
  }
  if (teeth.length) instSet(ctx.scene, teeth, ctx.shadows, teethGeo());
  if (hogs.length) instSet(ctx.scene, hogs, ctx.shadows, hedgehogGeo());
  return teeth.length + hogs.length;
}
