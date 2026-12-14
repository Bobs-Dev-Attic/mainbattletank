// The battlefield: sky, sun, haze, the faceted desert ground (from terrain.js), dirt roads, a
// mud-brick town whose houses fall down when shot or driven into, scrub and palms that tanks
// flatten, rocks, the assembly area and the gunnery range.
import * as THREE from 'three';
import { WORLD, GRID, groundHeight, vertexHeight, FLATS } from './terrain.js';
import { Parts, PAINT, box, cyl, loft } from './geom.js';

const rnd = (() => { let s = 12345; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296; })();

export const ROADS = [
  [[0, -1080], [0, -600], [60, -300], [0, 0], [-40, 400], [0, 1200]],
  [[-1300, 60], [-600, 20], [0, 0], [700, -80], [1300, -40]],
  [[0, -600], [400, -650], [650, -700]],
];
function roadDist(x, z) {
  let best = 1e9;
  for (const r of ROADS) for (let i = 0; i < r.length - 1; i++) {
    const [ax, az] = r[i], [bx, bz] = r[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

export function createWorld(renderer, quality) {
  const scene = new THREE.Scene();
  const fogCol = new THREE.Color('#cdbfa2');
  scene.fog = new THREE.Fog(fogCol, 300, quality === 'low' ? 1500 : 2300);
  scene.background = fogCol;

  // ---- sky: a dome shaded from the haze at the horizon to blue overhead ----
  const skyG = new THREE.SphereGeometry(2800, 24, 12);
  const sc = [], top = new THREE.Color('#5f8cbf'), hor = new THREE.Color('#d8cdb4');
  const pos = skyG.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, pos.getY(i) / 2800);
    const c = hor.clone().lerp(top, Math.pow(t, 0.55));
    sc.push(c.r, c.g, c.b);
  }
  skyG.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const sky = new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  scene.add(sky);

  // ---- light ----
  const hemi = new THREE.HemisphereLight('#e4ecf4', '#8a7450', 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d8', 2.7);
  sun.position.set(300, 420, 180);
  scene.add(sun, sun.target);
  const shadows = quality === 'high';
  if (shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera;
    s.left = s.bottom = -60; s.right = s.top = 60; s.near = 10; s.far = 1200;
    sun.shadow.bias = -0.0008;
  }

  // ---- the ground ----
  const N = GRID.N, CELL = GRID.CELL, HALF = GRID.HALF;
  const P = [], Cc = [];
  const sand = new THREE.Color('#c9ad78'), sand2 = new THREE.Color('#bda06b'), rock = new THREE.Color('#9b8464'), scrubC = new THREE.Color('#a59a68'), road = new THREE.Color('#a68a62'), crest = new THREE.Color('#d6bd8c');
  const col = new THREE.Color();
  const tri = (ax, az, bx, bz, cx, cz) => {
    const ay = vertexHeightAt(ax, az), by = vertexHeightAt(bx, bz), cy = vertexHeightAt(cx, cz);
    P.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    // the facet's colour: slope, height, a little noise, roads
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const ny = Math.abs(uz * vx - ux * vz) / Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    const mx = (ax + bx + cx) / 3, mz = (az + bz + cz) / 3, my = (ay + by + cy) / 3;
    const n = rnd();
    col.copy(n < 0.5 ? sand : sand2);
    if (my < -8) col.lerp(scrubC, Math.min(1, (-8 - my) / 10));
    if (my > 25) col.lerp(crest, Math.min(1, (my - 25) / 30) * 0.6);
    if (ny < 0.9) col.lerp(rock, Math.min(1, (0.9 - ny) * 5));
    const rd = roadDist(mx, mz);
    if (rd < 14) col.lerp(road, 1 - rd / 14);
    col.offsetHSL(0, 0, (n - 0.5) * 0.04);
    for (let k = 0; k < 3; k++) Cc.push(col.r, col.g, col.b);
  };
  const vertexHeightAt = (x, z) => vertexHeight(Math.round((x + HALF) / CELL), Math.round((z + HALF) / CELL));
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const x0 = i * CELL - HALF, z0 = j * CELL - HALF, x1 = x0 + CELL, z1 = z0 + CELL;
    // split along (i, j)–(i+1, j+1), as groundHeight() does
    tri(x0, z0, x1, z1, x1, z0);
    tri(x0, z0, x0, z1, x1, z1);
  }
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  gGeo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  gGeo.computeVertexNormals();
  const ground = new THREE.Mesh(gGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.receiveShadow = shadows;
  scene.add(ground);

  // ---- scrub, rocks and palms (instanced) ----
  // Every one is a prop that can be damaged: tanks flatten scrub and palms and crush small rocks;
  // blasts scorch and flatten scrub and blow palms over; rounds chip and shatter rocks and fell
  // palms. { kind, mesh, i, x, y, z, s, rot, r (crush radius), hp, state, solid }
  const props = [];
  const crushables = []; // the scrub and palms (props)
  const solids = []; // rocks, as spheres, for the chase camera and for rounds: { x, y, z, r, prop }
  const PCELL = 40, grid = new Map(); // props by 40 m square, to find the ones near a point quickly
  const gkey = (gx, gz) => gx * 1000 + gz;
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const inTown = (x, z) => Math.hypot(x, z) < 240;
  function scatter(kind, geo, count, place, crush, solid = 0) {
    const m = new THREE.InstancedMesh(geo, PAINT, count);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
    let n = 0;
    for (let tries = 0; n < count && tries < count * 20; tries++) {
      const r = place();
      if (!r) continue;
      const y = groundHeight(r.x, r.z);
      q.setFromAxisAngle(up, rnd() * Math.PI * 2);
      sv.setScalar(r.s); pv.set(r.x, y - 0.05, r.z);
      mtx.compose(pv, q, sv);
      m.setMatrixAt(n, mtx);
      const pr = { kind, mesh: m, i: n, x: r.x, z: r.z, y, s: r.s, rot: q.clone(), r: r.s * (crush || 1), alive: true, state: 'ok', hp: 0, burnt: false };
      pr.hp = pr.hp0 = kind === 'rock' ? 260 * r.s * r.s : kind === 'palm' ? 120 : 30;
      props.push(pr);
      const k = gkey(Math.floor(r.x / PCELL), Math.floor(r.z / PCELL));
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(pr);
      if (crush) crushables.push(pr);
      if (solid) { pr.solid = { x: r.x, y, z: r.z, r: r.s * solid, r0: r.s * solid, prop: pr }; solids.push(pr.solid); }
      n++;
    }
    m.count = n;
    m.castShadow = shadows;
    scene.add(m);
    return m;
  }
  const bushG = new Parts();
  bushG.add(new THREE.IcosahedronGeometry(0.9, 0).scale(1, 0.6, 1).translate(0, 0.4, 0), '#7d7a46');
  bushG.add(new THREE.IcosahedronGeometry(0.6, 0).scale(1, 0.7, 1).translate(0.5, 0.35, 0.3), '#8b8550');
  scatter('bush', bushG.geometry(), quality === 'low' ? 350 : 700, () => {
    const x = (rnd() - 0.5) * WORLD.size * 0.85, z = (rnd() - 0.5) * WORLD.size * 0.85;
    if (roadDist(x, z) < 10) return null;
    return { x, z, s: 0.6 + rnd() * 1.1 };
  }, 0.9);
  const rockG = new Parts();
  rockG.add(new THREE.DodecahedronGeometry(1, 0).scale(1.3, 0.7, 1), '#8f7c62');
  scatter('rock', rockG.geometry(), quality === 'low' ? 150 : 300, () => {
    const x = (rnd() - 0.5) * WORLD.size * 0.85, z = (rnd() - 0.5) * WORLD.size * 0.85;
    if (roadDist(x, z) < 12 || inTown(x, z)) return null;
    return { x, z, s: 0.5 + rnd() * 1.6 };
  }, 0, 1.4);
  const palmG = new Parts();
  palmG.add(cyl(0.16, 0.24, 7, 6, 'y', { y: 3.5, rz: 0.06 }), '#7a6448');
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; palmG.add(box(0.5, 0.06, 2.8, { x: Math.sin(a) * 1.2, y: 6.9, z: Math.cos(a) * 1.2, ry: a, rx: 0.35 }), '#5e7038'); }
  scatter('palm', palmG.geometry(), 80, () => {
    const a = rnd() * Math.PI * 2, d = 60 + rnd() * 220;
    const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9;
    if (roadDist(x, z) < 9) return null;
    return { x, z, s: 0.8 + rnd() * 0.4 };
  }, 0.5);

  /** The props within r of (x, z). */
  function propsNear(x, z, r) {
    const out = [];
    for (let gx = Math.floor((x - r) / PCELL); gx <= Math.floor((x + r) / PCELL); gx++) {
      for (let gz = Math.floor((z - r) / PCELL); gz <= Math.floor((z + r) / PCELL); gz++) {
        const cell = grid.get(gkey(gx, gz));
        if (cell) for (const p of cell) if ((p.x - x) ** 2 + (p.z - z) ** 2 < (r + p.s * 2) ** 2) out.push(p);
      }
    }
    return out;
  }

  const xAxis = new THREE.Vector3(1, 0, 0), tipAxis = new THREE.Vector3(), tipQ = new THREE.Quaternion();
  /** Show a prop in its state: 'ok', 'flat' (crushed), 'fallen' (a palm toppled toward `dir`),
   *  'broken' (a shattered rock, now a low heap of rubble). Burnt ones are charred. */
  function setProp(p, state, dir) {
    p.state = state;
    pv.set(p.x, p.y - 0.05, p.z);
    if (state === 'ok') { q.copy(p.rot); sv.setScalar(p.s); }
    else if (state === 'flat') { q.copy(p.rot).multiply(tipQ.setFromAxisAngle(xAxis, Math.PI / 2 * 0.95)); sv.set(p.s, p.s * 0.35, p.s); pv.y = p.y; }
    else if (state === 'fallen') {
      // tip over about a level axis at right angles to the push, pivoting on the foot
      const a = dir ?? rnd() * Math.PI * 2;
      tipAxis.set(Math.cos(a), 0, -Math.sin(a));
      q.copy(p.rot).premultiply(tipQ.setFromAxisAngle(tipAxis, Math.PI / 2 * (0.86 + rnd() * 0.08)));
      sv.setScalar(p.s);
    } else if (state === 'broken') { q.copy(p.rot); sv.set(p.s * 1.25, p.s * 0.32, p.s * 1.25); pv.y = p.y - 0.1; }
    mtx.compose(pv, q, sv);
    p.mesh.setMatrixAt(p.i, mtx);
    p.mesh.instanceMatrix.needsUpdate = true;
    p.alive = state === 'ok';
    if (p.solid) p.solid.r = state === 'broken' ? p.solid.r0 * 0.35 : p.solid.r0;
  }
  function burn(p) {
    if (p.burnt) return;
    p.burnt = true;
    p.mesh.setColorAt(p.i, new THREE.Color(0.22, 0.19, 0.16));
    p.mesh.instanceColor.needsUpdate = true;
  }

  /** Flatten scrub and palms under a vehicle, and crush the small rocks; returns what it crushed. */
  function crush(x, z, r) {
    const hit = [];
    for (const c of propsNear(x, z, r + 2)) {
      if (c.state !== 'ok' || Math.hypot(c.x - x, c.z - z) > r + c.r) continue;
      if (c.kind === 'rock') { if (c.s < 1.05) { setProp(c, 'broken'); hit.push(c); } continue; }
      setProp(c, c.kind === 'palm' ? 'fallen' : 'flat', Math.atan2(c.x - x, c.z - z));
      hit.push(c);
    }
    return hit;
  }

  // ---- the town: mud-brick houses, walls, a water tower ----
  const buildings = []; // { x, z, hw, hd, rot, h, hp, mesh, rubble, alive }
  const houseCols = ['#cdb48a', '#c4a77a', '#d8c39d', '#bfa07a', '#d3b892'];
  function house(x, z, w, d, h, rot) {
    const p = new Parts();
    const c = houseCols[Math.floor(rnd() * houseCols.length)];
    p.add(box(w, h, d, { y: h / 2 }), c);
    p.add(box(w + 0.3, 0.4, d + 0.3, { y: h + 0.2 }), new THREE.Color(c).offsetHSL(0, 0, -0.05)); // parapet
    p.add(box(w - 0.4, 0.1, d - 0.4, { y: h + 0.05 }), '#9c8462');
    const doorZ = d / 2 + 0.02;
    p.add(box(1.1, 2.1, 0.06, { x: (rnd() - 0.5) * (w - 2), y: 1.05, z: doorZ }), '#4a3a2a');
    for (let k = 0; k < Math.floor(w / 3); k++) {
      for (const s of [1, -1]) p.add(box(0.8, 0.8, 0.06, { x: -w / 2 + 1.5 + k * 3, y: h * 0.6, z: s * doorZ }), '#2a2620');
    }
    if (h > 5) p.add(box(0.8, 0.8, 0.06, { x: 0, y: h - 1.5, z: doorZ }), '#2a2620');
    if (rnd() < 0.3) p.add(cyl(0.5, 0.5, 1.2, 8, 'y', { x: w * 0.25, y: h + 0.6, z: 0 }), '#e0e0e0'); // water tank
    const m = p.mesh(PAINT);
    const y = groundHeight(x, z) - 0.3;
    m.position.set(x, y, z);
    m.rotation.y = rot;
    m.receiveShadow = shadows;
    scene.add(m);
    buildings.push({ x, z, hw: w / 2, hd: d / 2, rot, h, hp: 900 + w * d * h * 2.2, mesh: m, alive: true, y, color: c });
  }
  for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
    if (rnd() < 0.3) continue;
    const x = gx * 48 + (rnd() - 0.5) * 12, z = gz * 46 + (rnd() - 0.5) * 12;
    if (Math.hypot(x, z) > 225 || roadDist(x, z) < 16) continue;
    const w = 7 + rnd() * 9, d = 7 + rnd() * 8;
    house(x, z, w, d, 3.2 + rnd() * (rnd() < 0.2 ? 6 : 2.5), Math.round(rnd() * 3) * Math.PI / 2 + (rnd() - 0.5) * 0.1);
  }
  // a water tower
  {
    const p = new Parts();
    for (const [lx, lz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.add(box(0.3, 14, 0.3, { x: lx * 1.8, y: 7, z: lz * 1.8 }), '#8d8a80');
    p.add(cyl(3, 3, 4, 10, 'y', { y: 16 }), '#c8c3b4');
    p.add(cyl(3.2, 0.3, 1.4, 10, 'y', { y: 18.7 }), '#a9a496');
    const m = p.mesh(PAINT);
    m.position.set(120, groundHeight(120, 90), 90);
    scene.add(m);
    buildings.push({ x: 120, z: 90, hw: 2.2, hd: 2.2, rot: 0, h: 18, hp: 500, mesh: m, alive: true, y: m.position.y, color: '#c8c3b4', tower: true });
  }

  // ---- the assembly area: HESCO barriers, tents, a flag ----
  const base = FLATS[1];
  {
    const p = new Parts();
    const by = groundHeight(base.x, base.z);
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2;
      if (Math.abs(Math.sin(a) - 1) < 0.08) continue; // the gate, north
      if (Math.abs(a - Math.PI / 2) < 0.2) continue;
      const r = 120;
      p.add(box(9, 2.2, 1.6, { x: base.x + Math.cos(a) * r, y: by + 1.1, z: base.z + Math.sin(a) * r, ry: -a + Math.PI / 2 }), k % 2 ? '#b79f74' : '#ad9468');
    }
    for (let k = 0; k < 4; k++) {
      p.add(loft([[-3, -5], [3, -5], [3, 5], [-3, 5]], [[-0.3, -5], [0.3, -5], [0.3, 5], [-0.3, 5]], by, by + 3.2, { x: base.x - 55 + k * 12, z: base.z - 60 }), '#8a8460');
    }
    p.add(cyl(0.08, 0.08, 10, 5, 'y', { x: base.x + 30, y: by + 5, z: base.z - 50 }), '#999');
    p.add(box(2.2, 1.3, 0.03, { x: base.x + 31.1, y: by + 9.2, z: base.z - 50 }), '#3d4a7a');
    const m = p.mesh(PAINT);
    scene.add(m);
  }

  /** Put the town and the scrub back as they were, for a new battle. */
  function reset() {
    for (const b of buildings) {
      if (b.rubble) { scene.remove(b.rubble); b.rubble = null; }
      b.alive = true; b.mesh.visible = true; b.hp = b.hp0;
    }
    for (const p of props) {
      p.hp = p.hp0;
      if (p.state !== 'ok') setProp(p, 'ok');
      if (p.burnt) { p.burnt = false; p.mesh.setColorAt(p.i, new THREE.Color(1, 1, 1)); p.mesh.instanceColor.needsUpdate = true; }
    }
    for (const b of buildings) resetDamage(scene, b);
  }
  for (const b of buildings) b.hp0 = b.hp;

  const world = {
    scene, sun, hemi, ground, crush, buildings, shadows, reset, sky, fogCol, solids, props, propsNear, setProp, burn,
    /** Called each frame: keep the sky and shadow camera with the viewer. */
    update(cam, focus) {
      sky.position.copy(cam.position);
      if (shadows && focus) {
        sun.target.position.set(focus.x, focus.y, focus.z);
        sun.position.set(focus.x + 300, focus.y + 420, focus.z + 180);
      }
    },
  };
  return world;
}

/** Is a point inside a building's footprint (expanded by r)? Returns the building. */
export function hitBuilding(buildings, x, z, r = 0) {
  for (const b of buildings) {
    if (!b.alive) continue;
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx) > b.hw + b.hd + r + 1 || Math.abs(dz) > b.hw + b.hd + r + 1) continue;
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (Math.abs(lx) < b.hw + r && Math.abs(lz) < b.hd + r) return b;
  }
  return null;
}

// ---- damage to buildings: shell holes, scorching, a partial collapse, then the heap ----------

let holeGeo = null;
const HOLE_MAT = new THREE.MeshBasicMaterial({ color: '#1e1812', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
function holeGeometry() {
  if (holeGeo) return holeGeo;
  // a ragged hole: a jagged outline, darkest inside a lighter broken rim
  const sh = new THREE.Shape();
  const n = 11;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, r = 0.35 + rnd() * 0.25;
    if (k) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  holeGeo = new THREE.ShapeGeometry(sh);
  return holeGeo;
}

/** Punch a shell hole in a building where P struck it (size in metres). */
export function holeIn(b, P, size) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  const dx = P.x - b.x, dz = P.z - b.z;
  let lx = dx * c - dz * s, lz = dx * s + dz * c;
  const sy = b.mesh.scale.y;
  let ly = (P.y - b.y) / sy;
  const h = b.h;
  const m = new THREE.Mesh(holeGeometry(), HOLE_MAT);
  if (ly > h - 0.3) { m.position.set(lx, h + 0.46, lz); m.rotation.set(-Math.PI / 2, 0, rnd() * 6); }
  else {
    ly = Math.max(0.6, Math.min(h - 0.5, ly));
    lx = Math.max(-b.hw, Math.min(b.hw, lx)); lz = Math.max(-b.hd, Math.min(b.hd, lz));
    // the nearest wall
    if (b.hw - Math.abs(lx) < b.hd - Math.abs(lz)) m.position.set(Math.sign(lx || 1) * (b.hw + 0.03), ly, lz), m.rotation.set(0, Math.sign(lx || 1) * Math.PI / 2, rnd() * 6);
    else m.position.set(lx, ly, Math.sign(lz || 1) * (b.hd + 0.03)), m.rotation.set(0, lz < 0 ? Math.PI : 0, rnd() * 6);
  }
  m.scale.set(size * (0.8 + rnd() * 0.4), size * (0.8 + rnd() * 0.4) / sy, 1);
  b.mesh.add(m);
  (b.holes ||= []).push(m);
  if (b.holes.length > 16) b.mesh.remove(b.holes.shift());
}

/** Darken a building with its damage (frac 0..1: how far it is toward falling). */
export function scorch(b, frac) {
  if (b.mesh.material === PAINT) b.mesh.material = PAINT.clone();
  b.mesh.material.color.setScalar(1 - 0.5 * Math.min(1, frac));
}

/** Badly damaged: the upper part crumbles off and lies in a heap beside it. */
export function crumble(scene, b) {
  if (b.crumbled) return;
  b.crumbled = true;
  b.mesh.scale.y = b.tower ? 0.85 : 0.72;
  const p = new Parts();
  const side = rnd() < 0.5 ? 1 : -1;
  for (let k = 0; k < 4; k++) {
    p.add(new THREE.DodecahedronGeometry(1, 0).scale(1 + rnd() * b.hw * 0.4, 0.5 + rnd() * 0.8, 1 + rnd()).translate((rnd() - 0.5) * b.hw * 1.6, 0.2, side * (b.hd + 0.8 + rnd())), new THREE.Color(b.color).offsetHSL(0, 0, -0.06 - rnd() * 0.08));
  }
  const m = p.mesh(PAINT);
  m.position.set(b.x, b.y + 0.3, b.z);
  m.rotation.y = b.rot;
  scene.add(m);
  (b.debris ||= []).push(m);
}

/** A building as built: no holes, no scorch, standing whole. */
function resetDamage(scene, b) {
  for (const h of b.holes || []) b.mesh.remove(h);
  b.holes = [];
  for (const d of b.debris || []) scene.remove(d);
  b.debris = [];
  if (b.mesh.material !== PAINT) b.mesh.material = PAINT;
  b.mesh.scale.y = 1;
  b.crumbled = false;
}

/** Knock a building down: it slumps into a rubble heap. */
export function collapse(scene, b) {
  if (!b.alive) return;
  b.alive = false;
  b.mesh.visible = false;
  const p = new Parts();
  const n = b.tower ? 4 : 7;
  for (let k = 0; k < n; k++) {
    p.add(new THREE.DodecahedronGeometry(1, 0).scale(b.hw * (0.5 + rnd() * 0.5), 0.6 + rnd() * b.h * 0.18, b.hd * (0.5 + rnd() * 0.5)).translate((rnd() - 0.5) * b.hw, 0.2, (rnd() - 0.5) * b.hd), new THREE.Color(b.color).offsetHSL(0, 0, -0.08 - rnd() * 0.08));
  }
  const m = p.mesh(PAINT);
  m.position.set(b.x, b.y + 0.3, b.z);
  m.rotation.y = b.rot;
  scene.add(m);
  b.rubble = m;
}

/**
 * How far along the line from a (what the camera looks at) to b (where it wants to be) the view
 * is clear of the ground, rocks and buildings: 0..1. The chase camera stops short of the first
 * thing in the way, so it never ends up inside a rock or a wall.
 */
export function clearAlong(world, a, b, pad = 0.6) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  // the rocks near the line (a cheap box test first)
  const near = [];
  const minx = Math.min(a.x, b.x) - 6, maxx = Math.max(a.x, b.x) + 6, minz = Math.min(a.z, b.z) - 6, maxz = Math.max(a.z, b.z) + 6;
  for (const s of world.solids) {
    if (s.x < minx || s.x > maxx || s.z < minz || s.z > maxz) continue;
    // a rock the tank itself is in (tanks roll over the small ones) doesn't count
    if ((a.x - s.x) ** 2 + (a.y - s.y) ** 2 + (a.z - s.z) ** 2 < (s.r + pad) ** 2) continue;
    near.push(s);
  }
  const steps = Math.ceil(len / 0.5);
  for (let k = 1; k <= steps; k++) {
    const t = k / steps;
    const x = a.x + dx * t, y = a.y + dy * t, z = a.z + dz * t;
    let hit = y < groundHeight(x, z) + pad;
    for (const s of near) if (!hit && (x - s.x) ** 2 + (y - s.y) ** 2 + (z - s.z) ** 2 < (s.r + pad) ** 2) hit = true;
    if (!hit) { const bd = hitBuilding(world.buildings, x, z, pad); if (bd && y < bd.y + bd.h + 0.8) hit = true; }
    if (hit) return Math.max(0, (k - 1) / steps);
  }
  return 1;
}

/** Lift a camera point up and over any rock it's right next to, so none fills the view. */
export function liftClear(world, p, gap = 1.2) {
  for (const s of world.solids) {
    const dx = p.x - s.x, dz = p.z - s.z;
    if (Math.abs(dx) > s.r + gap || Math.abs(dz) > s.r + gap) continue;
    const d = Math.hypot(dx, dz);
    if (d < s.r + gap) {
      // the rocks are flattened domes: taller near the middle
      const top = s.y + s.r * 0.55 * Math.sqrt(Math.max(0, 1 - (d / (s.r + gap)) ** 2)) + gap;
      if (p.y < top) p.y = top;
    }
  }
}
