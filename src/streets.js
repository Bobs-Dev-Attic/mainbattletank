// What a road brings with it: tarmac on the main roads, a line of wooden utility poles alongside
// carrying their sagging wires, and street lights through the towns, lit at night (the ones that
// still work: in Mogadishu, not many). The poles and the lights are props (world.js): a tank
// knocks them flat, a blast or a crater throws them down, and the wires on a fallen pole drop to
// the ground. Everything comes from the theatre's roads (theatres.js): `paved` (which roads
// have tarmac, how wide, what kind), `poles` (which roads have a pole line; all by default) and
// `lamps` (the share of the street lights that work; none, no lights).
import * as THREE from 'three';
import { Parts, box, cyl } from './geom.js';
import { groundHeight, waterLevel, bridgeAt, riverX, RIVER_HALF, FLATS } from './terrain.js';
import { walk, ribbon } from './railway.js';

export const STREETS = {
  poleStep: 42, citySteps: 34, // m between poles: in the open, in a city
  poleH: 8.6, // m: the crossarm's height on the pole
  arm: 0.8, // m from the pole to the outer wires
  sag: 0.9, // m a wire sags in the middle of a span
  lampStep: 28, // m between street lights along a road
  lampReach: 2.1, // m the light's arm reaches out over the road
  lampH: 7.25, // m: the lamp's height
};

// ---- the tarmac ---------------------------------------------------------------------------------

/** A road surface texture: 'worn' (sun-bleached, patched and cracked, sand at the edges, no
 *  lines) or 'country' (grey, a faded dashed centre line). */
function tarmac(kind) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = kind === 'worn' ? '#6f6a62' : '#5a5b5e'; x.fillRect(0, 0, 64, 128);
  for (let k = 0; k < 600; k++) { x.fillStyle = `rgba(${k % 2 ? '255,255,255' : '0,0,0'},${0.03 + Math.random() * 0.06})`; x.fillRect(Math.random() * 64, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  if (kind === 'worn') {
    // patches of newer and older tarmac, cracks, and the sand blown over the edges
    for (let k = 0; k < 5; k++) { x.fillStyle = `rgba(${k % 2 ? '30,28,26' : '120,112,98'},0.25)`; x.fillRect(8 + Math.random() * 40, Math.random() * 120, 6 + Math.random() * 14, 4 + Math.random() * 12); }
    x.strokeStyle = 'rgba(20,18,16,0.5)'; x.lineWidth = 1;
    for (let k = 0; k < 6; k++) { x.beginPath(); let px = 10 + Math.random() * 44, py = Math.random() * 128; x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (Math.random() - 0.5) * 12; py += Math.random() * 10; x.lineTo(px, py); } x.stroke(); }
    const g = x.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(176,150,112,0.85)'); g.addColorStop(0.14, 'rgba(176,150,112,0)'); g.addColorStop(0.86, 'rgba(176,150,112,0)'); g.addColorStop(1, 'rgba(176,150,112,0.85)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 128);
  } else {
    x.fillStyle = 'rgba(0,0,0,0.12)'; // the tyre lines
    for (const u of [0.25, 0.75]) x.fillRect(u * 64 - 4, 0, 8, 128);
    x.fillStyle = 'rgba(220,218,206,0.55)'; // a faded centre line
    for (let y = 0; y < 128; y += 64) x.fillRect(31, y, 2, 30);
    x.fillStyle = 'rgba(110,104,90,0.6)'; x.fillRect(0, 0, 3, 128); x.fillRect(61, 0, 3, 128); // the crumbling edges
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Where a road or a pole may go: not in the river or a lake, nor on a bridge. */
function dry(x, z, T) {
  if (T.river && Math.abs(x - riverX(z)) < RIVER_HALF + 5) return false;
  if (waterLevel(x, z) !== null) return false;
  return !(T.river && bridgeAt(x, z));
}

/** Lay the tarmac of the theatre's paved roads (broken where they meet the river). */
function pave(scene, T) {
  const group = new THREE.Group(), mats = {};
  for (const P of T.paved || []) {
    const mat = mats[P.kind] ||= new THREE.MeshLambertMaterial({ map: tarmac(P.kind), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    let run = [];
    const flush = () => {
      if (run.length > 1) { const m = new THREE.Mesh(ribbon(run, P.width, 0.08, P.width * 2.2), mat); m.frustumCulled = false; m.receiveShadow = true; group.add(m); }
      run = [];
    };
    for (const p of walk(T.roads[P.road], 4)) { if (dry(p.x, p.z, T)) run.push(p); else flush(); }
    flush();
  }
  scene.add(group);
  return group;
}

// ---- the poles and the lights ------------------------------------------------------------------

/** A wooden utility pole, unit size: the post, a crossarm across (along x), three insulators. */
function poleGeo(wood) {
  const p = new Parts();
  p.add(cyl(0.12, 0.17, 9.2, 6, 'y', { y: 4.6 }), wood);
  p.add(box(2 * STREETS.arm + 0.3, 0.12, 0.12, { y: STREETS.poleH - 0.1 }), wood);
  for (const k of [-1, 0, 1]) p.add(cyl(0.05, 0.06, 0.18, 5, 'y', { x: k * STREETS.arm, y: STREETS.poleH + 0.04 }), '#d4d2c8');
  p.add(box(0.5, 0.06, 0.06, { y: STREETS.poleH - 0.5, rz: 0.7, x: 0.18 }), wood); // a brace
  return p.geometry();
}

/** A street light, unit size: a steel post, an arm reaching out along x, the lamp at its end. */
function lampGeo() {
  const p = new Parts(), R = STREETS.lampReach;
  p.add(cyl(0.07, 0.11, 7.6, 6, 'y', { y: 3.8 }), '#7b7d7e');
  p.add(box(R, 0.08, 0.08, { x: R / 2, y: 7.45 }), '#7b7d7e');
  p.add(box(0.7, 0.16, 0.32, { x: R, y: STREETS.lampH + 0.08 }), '#55585a');
  p.add(box(0.56, 0.03, 0.24, { x: R, y: STREETS.lampH - 0.01 }), '#efe4c2');
  return p.geometry();
}

let glowTex = null;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.2, 'rgba(255,214,150,0.6)'); g.addColorStop(1, 'rgba(255,190,110,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}

/** The rotation about y that turns a model's x axis to point along (wx, wz). */
const faceX = (wx, wz) => Math.atan2(-wz, wx);

/**
 * Build the theatre's streets: the tarmac, the pole lines with their wires, the street lights.
 * ctx: world.js's build context (scene, rnd, roadDist, hit, scatter, quality). Returns
 * { setNight(on), glow (the lights' glow, to hide from the thermal sight), wires, poles, lamps }.
 */
export function buildStreets(ctx, T) {
  const { scene, rnd, roadDist, quality } = ctx;
  pave(scene, T);
  const halfW = (i) => { const P = (T.paved || []).find((p) => p.road === i); return P ? P.width / 2 : 4; };
  const base = T.base && FLATS[1];
  const ok = (x, z, clear, r = 1.2) => Math.abs(x) < 1500 && Math.abs(z) < 1500 && dry(x, z, T) && roadDist(x, z) > clear && !ctx.hit(x, z, r) && !(base && Math.hypot(x - base.x, z - base.z) < base.r + 20);

  // the pole lines: along each road, a few metres off it on one side, a pole every so often
  const lines = [];
  const lowQ = quality === 'low' ? 1.3 : 1;
  const poleRoads = T.poles ?? T.roads.map((_, i) => i);
  const along = (pts, off, side, step) => {
    const line = [];
    for (const p of walk(pts, step)) {
      const nx = -p.dz * side, nz = p.dx * side, x = p.x + nx * off, z = p.z + nz * off;
      if (!ok(x, z, off - 2.5)) { if (line.length) lines.push(line.splice(0)); continue; }
      line.push({ x, z, nx: -p.dz, nz: p.dx, s: p.s });
    }
    if (line.length) lines.push(line);
  };
  const step = (T.town === 'city' ? STREETS.citySteps : STREETS.poleStep) * lowQ;
  for (const i of poleRoads) along(T.roads[i], halfW(i) + 4.5, i % 2 ? 1 : -1, step);
  for (const h of T.highways || []) along(h.pts, (h.width || 12) / 2 + 5, 1, STREETS.poleStep * 1.1 * lowQ);
  const spots = lines.flat();
  const wood = T.town === 'city' ? '#5e5548' : T.town === 'village' ? '#5a4632' : '#6b5640';
  let k = 0;
  const poles = ctx.scatter('pole', poleGeo(wood), spots.length, () => {
    const p = spots[k++];
    return p && { x: p.x, z: p.z, s: 0.95 + rnd() * 0.1, ry: faceX(p.nx, p.nz) };
  }, 0.35);
  spots.forEach((p, i) => { p.prop = poles[i]; });

  // the wires: three along each span between two poles in a line, sagging; dropped to the
  // ground beside a pole that has been knocked down
  const spans = [];
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    if (!a.prop || !b.prop || b.s - a.s > step * 1.6) continue;
    spans.push({ a, b });
  }
  const SEG = 8, per = 3 * SEG * 2 * 3;
  const pos = new Float32Array(Math.max(1, spans.length) * per);
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#2a2724' }));
  wires.frustumCulled = false;
  scene.add(wires);
  const end = (q, w) => {
    const P = q.prop, o = w * STREETS.arm * P.s;
    if (P.state === 'ok') return [q.x + q.nx * o, P.y + STREETS.poleH * P.s, q.z + q.nz * o, false];
    return [q.x + q.nx * o, groundHeight(q.x, q.z) + 0.1, q.z + q.nz * o, true];
  };
  function drawSpan(n) {
    const { a, b } = spans[n];
    let o = n * per;
    for (const w of [-1, 0, 1]) {
      const [ax, ay, az, af] = end(a, w), [bx, by, bz, bf] = end(b, w), sag = af || bf ? 3 : STREETS.sag;
      let prev = null;
      for (let s = 0; s <= SEG; s++) {
        const t = s / SEG, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const y = Math.max(groundHeight(x, z) + 0.06, ay + (by - ay) * t - sag * 4 * t * (1 - t));
        if (prev) { pos.set(prev, o); pos.set([x, y, z], o + 3); o += 6; }
        prev = [x, y, z];
      }
    }
  }
  spans.forEach((_, n) => drawSpan(n));
  wg.attributes.position.needsUpdate = true;
  // when a pole goes down (or is put back up), its spans are drawn again
  for (const [n, s] of spans.entries()) for (const q of [s.a, s.b]) (q.prop.spans ||= []).push(n);
  for (const P of poles) P.onState = (p) => { for (const n of p.spans || []) drawSpan(n); wg.attributes.position.needsUpdate = true; };

  // the street lights: along the roads through the town, every so often, sides in turn, the arm
  // reaching out over the road
  const lampSpots = [];
  if (T.lamps) {
    const town = FLATS[0];
    T.roads.forEach((pts, i) => {
      let side = 1;
      for (const p of walk(pts, STREETS.lampStep)) {
        side = -side;
        if (Math.hypot(p.x - town.x, p.z - town.z) > town.r + 30) continue;
        const nx = -p.dz * side, nz = p.dx * side, off = halfW(i) + 1.1, x = p.x + nx * off, z = p.z + nz * off;
        if (!ok(x, z, off - 0.8, 0.6)) continue;
        lampSpots.push({ x, z, wx: -nx, wz: -nz, works: rnd() < T.lamps });
      }
    });
  }
  k = 0;
  const lamps = ctx.scatter('lamp', lampGeo(), lampSpots.length, () => {
    const p = lampSpots[k++];
    return p && { x: p.x, z: p.z, s: 1, ry: faceX(p.wx, p.wz) };
  }, 0.3);
  // their light at night: a glow at each lamp that works, and a pool of light on the road under it
  const lit = lampSpots.map((p, i) => ({ ...p, prop: lamps[i] })).filter((p) => p.works && p.prop);
  const gpos = new Float32Array(Math.max(1, lit.length) * 3);
  const glowPts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(gpos, 3)),
    new THREE.PointsMaterial({ map: glow(), size: 3.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glowPts.frustumCulled = false;
  const pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), Math.max(1, lit.length));
  pool.count = lit.length;
  const glowGroup = new THREE.Group(); glowGroup.add(glowPts, pool); glowGroup.visible = false;
  scene.add(glowGroup);
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q4 = new THREE.Quaternion(), sc = new THREE.Vector3();
  const R = STREETS.lampReach;
  function drawLight(i) {
    const p = lit[i], on = p.prop.state === 'ok';
    const hx = p.x + p.wx * R, hz = p.z + p.wz * R;
    gpos.set(on ? [hx, p.prop.y + STREETS.lampH - 0.1, hz] : [0, -1000, 0], i * 3);
    m4.compose(v.set(hx, groundHeight(hx, hz) + 0.12, hz), q4, sc.setScalar(on ? 5.5 : 0.0001));
    pool.setMatrixAt(i, m4);
  }
  lit.forEach((p, i) => {
    drawLight(i);
    p.prop.onState = () => { drawLight(i); glowPts.geometry.attributes.position.needsUpdate = true; pool.instanceMatrix.needsUpdate = true; };
  });
  glowPts.geometry.attributes.position.needsUpdate = true; pool.instanceMatrix.needsUpdate = true;

  return {
    poles, lamps, wires, glow: glowGroup,
    /** Night or day: the working lights on or off. */
    setNight(on) { glowGroup.visible = !!on && lit.length > 0; },
  };
}
