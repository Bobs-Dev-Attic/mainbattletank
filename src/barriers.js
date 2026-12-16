// Anti-tank barriers: belts of concrete dragon's teeth (rows of squat pyramids) and Czech
// hedgehogs (three steel beams crossed). A tank can't drive over or through them; it has to go
// round by a gap, or blow them apart (they take a lot of punishing). Drawn as instanced meshes
// and counted as buildings (world.js), so shells, blasts and collisions treat them as such.
import * as THREE from 'three';
import { Parts, box } from './geom.js';
import { instSet } from './city.js';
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
        : { x, z, hw: step / 2, hd: 1.3, rot, h: 1.1, hp: 900, color: '#d8d4c4' };
      b.alive = true; b.barrier = true; b.scene = ctx.scene; b.hp0 = b.hp; b.y = groundHeight(x, z) - 0.15;
      (hog ? hogs : teeth).push(b);
      ctx.buildings.push(b);
    }
  }
  if (teeth.length) instSet(ctx.scene, teeth, ctx.shadows, teethGeo());
  if (hogs.length) instSet(ctx.scene, hogs, ctx.shadows, hedgehogGeo());
  return teeth.length + hogs.length;
}
