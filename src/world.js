// The battlefield of a theatre (theatres.js): sky, sun, haze, the faceted ground (from
// terrain.js), dirt roads, a town (mud brick in the desert, Mogadishu's walled brick compounds,
// a Balkan village: city.js) whose houses fall down when shot or driven into, scrub and trees that
// tanks flatten, rocks, the assembly area and the gunnery range.
import * as THREE from 'three';
import { WORLD, GRID, groundHeight, groundNormal, vertexHeight, FLATS, setTerrain, riverX, fordAt, FORDS, bridges, LAKES, lakeIn } from './terrain.js';
import { surfaceKind } from './ground.js';
import { Parts, PAINT, box, cyl, loft } from './geom.js';
import { trackLines, RoadTracks } from './roadtracks.js';
import { buildStreets } from './streets.js';
import { buildHighways, buildRails } from './railway.js';
import { buildBarriers } from './barriers.js';
import { buildRefinery } from './refinery.js';
import { THEATRES, WEATHER } from './theatres.js';
import { TreeFx, TREE_MAT } from './treefx.js';
import { buildCity, cityClutter, buildVillage, forest, river, lakes, riverLevel, RIVER_HALF, streams, nearStream, sea, wallSet, setWall, bridgeModels } from './city.js';
import { cityLandmarks } from './landmarks.js';
import { resetSections } from './bigbreak.js';

const seeded = (seed) => { let s = seed; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296; };
let rnd = seeded(12345);

let ROADS = THEATRES.desert.roads; // the roads of the world being built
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

function riverMap() {
  const path = [];
  for (let z = -1550; z <= 1550; z += 30) path.push([riverX(z), z]);
  const fords = FORDS.map((z) => {
    const dx = (riverX(z + 1) - riverX(z - 1)) / 2, l = Math.hypot(dx, 1), nx = 1 / l, nz = -dx / l, x = riverX(z), w = RIVER_HALF + 6;
    return { x, z, a: [x - nx * w, z - nz * w], b: [x + nx * w, z + nz * w] };
  });
  // the bridges: a line along each from bank to bank, a little past the water
  const spans = bridges().map((b) => {
    const h = RIVER_HALF + 10, x = b.x, z = b.z0;
    return { x, z, a: [x - b.dx * h, z - b.dz * h], b: [x + b.dx * h, z + b.dz * h], width: b.width };
  });
  return { path, width: RIVER_HALF * 2, fords, bridges: spans };
}

export function createWorld(renderer, quality, theatre = 'desert') {
  const T = THEATRES[theatre];
  setTerrain(T.terrain);
  rnd = seeded(12345);
  // (the highways and the railway count as roads for the paint, the scatter and the ground's grip)
  ROADS = [...T.roads, ...(T.highways || []).map((h) => h.pts), ...(T.rails || []).map((r) => r.pts)];
  const scene = new THREE.Scene();
  const fogCol = new THREE.Color(T.fog.color);
  scene.fog = new THREE.Fog(fogCol, T.fog.near, Math.min(T.fog.far, quality === 'low' ? 1500 : 2300));
  scene.background = fogCol;

  // ---- sky: a dome shaded from the haze at the horizon to blue overhead ----
  const skyG = new THREE.SphereGeometry(2800, 24, 12);
  const pos = skyG.attributes.position;
  skyG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.count * 3), 3));
  // (glow: the sunrise or sunset low over the horizon on the sun's side, toward g, a direction
  // {x, z}; anti: the pink band opposite it)
  const SKY = { top: new THREE.Color(), hor: new THREE.Color(), glow: new THREE.Color('#ff7d3c'), anti: new THREE.Color('#b77f94'), c: new THREE.Color() };
  const paintSky = (topC, horC, glow = 0, gd = null, anti = 0) => {
    const top = SKY.top.set(topC), hor = SKY.hor.set(horC), c = SKY.c, a = skyG.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 2800;
      c.copy(hor).lerp(top, Math.pow(Math.max(0, y), 0.55));
      if (glow > 0 || anti > 0) {
        const vx = pos.getX(i), vz = pos.getZ(i), l = Math.hypot(vx, vz) || 1, dot = (vx * gd.x + vz * gd.z) / l, low = 1 - Math.min(1, Math.abs(y));
        if (glow > 0) c.lerp(SKY.glow, Math.min(1, glow * (0.25 + 0.75 * Math.pow(Math.max(0, dot), 2.5)) * Math.pow(low, 5)));
        if (anti > 0) c.lerp(SKY.anti, Math.min(1, anti * Math.pow(Math.max(0, -dot), 2) * Math.pow(low, 7)));
      }
      a.setXYZ(i, c.r, c.g, c.b);
    }
    a.needsUpdate = true;
  };
  paintSky(T.sky.top, T.sky.horizon);
  const sky = new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  scene.add(sky);
  // far mountains on the horizon (the Balkans): they ride with the sky, hazed by the weather
  const peaks = T.mountains ? mountains(sky) : null;
  // the night sky: stars, and a moon low in the east
  const starPos = [];
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.asin(0.08 + Math.random() * 0.92), r = 2600;
    starPos.push(Math.cos(e) * Math.sin(a) * r, Math.sin(e) * r, Math.cos(e) * Math.cos(a) * r);
  }
  const starG = new THREE.BufferGeometry();
  starG.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: '#dfe6f2', size: 1.6, sizeAttenuation: false, fog: false, depthWrite: false, transparent: true }));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(55, 24), new THREE.MeshBasicMaterial({ color: '#f1efe2', fog: false, depthWrite: false }));
  moon.position.set(-2000, 900, -1000); // (east-south-east) moon.lookAt(0, 0, 0);
  stars.renderOrder = moon.renderOrder = -9.5;
  stars.visible = moon.visible = false;
  sky.add(stars, moon);
  // the sun's disc, low and swollen and red at sunrise and sunset, white and small overhead
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(48, 24), new THREE.MeshBasicMaterial({ color: '#fff4d6', fog: false, depthWrite: false, transparent: true }));
  sunDisc.renderOrder = -9.6; sunDisc.visible = false;
  sky.add(sunDisc);
  const MOON_DIR = moon.position.clone().normalize();
  // the night's look (theatres.js WEATHER.night), and the colours of sunrise and sunset
  const DUSK = WEATHER.dusk, N8 = WEATHER.night;
  const NIGHT_FOG = new THREE.Color(N8.fog.color), NIGHT_TOP = new THREE.Color(N8.sky[0]), NIGHT_HOR = new THREE.Color(N8.sky[1]);
  const NOON_DIR = new THREE.Vector3(300, 420, 180).normalize();
  const LIGHT = {
    c: new THREE.Color(), fog: new THREE.Color(), top: new THREE.Color(), hor: new THREE.Color(),
    warmFog: new THREE.Color('#d9926a'), warmSun: new THREE.Color('#ff8a48'), moon: new THREE.Color(N8.sunColor),
    twilight: new THREE.Color('#3b4a7a'), discLow: new THREE.Color('#ff6a2a'),
  };
  if (peaks) peaks.paint(T.sky.horizon, T.fog.far);

  // ---- light ----
  const hemi = new THREE.HemisphereLight(...T.hemi);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(...T.sun);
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
  const G = T.ground;
  const sand = new THREE.Color(G.a), sand2 = new THREE.Color(G.b), rock = new THREE.Color(G.rock), scrubC = new THREE.Color(G.low), road = new THREE.Color(G.road), crest = new THREE.Color(G.crest);
  const wet = new THREE.Color('#8f7d5e');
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
    if (T.sea && my < 1.2) col.lerp(wet, Math.min(1, (1.2 - my) / 2));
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
  // the ground as built, to be darkened by rain or whitened by snow (setWeather)
  const baseC = Float32Array.from(Cc);
  let wetNow = 0, snowNow = 0, tintNow = null;
  function paintGround(wet, snow, tint = null) {
    if (wet === wetNow && snow === snowNow && tint === tintNow) return;
    wetNow = wet; snowNow = snow; tintNow = tint;
    const [tr, tg, tb] = tint || [1, 1, 1];
    const a = gGeo.attributes.color, nrm = gGeo.attributes.normal;
    for (let i = 0; i < a.count; i++) {
      const sn = snow * Math.min(1, Math.max(0, (nrm.getY(i) - 0.62) / 0.26)) * 0.92, k = 1 - 0.3 * wet;
      const r = baseC[i * 3] * k * tr, g = baseC[i * 3 + 1] * k * tg, b = baseC[i * 3 + 2] * k * tb, lum = 0.94 + (r + g + b) * 0.06;
      a.setXYZ(i, r + (0.9 * lum - r) * sn, g + (0.93 * lum - g) * sn, b + (0.97 * lum - b) * sn);
    }
    a.needsUpdate = true;
  }
  /** The colour of the ground's facet under (x, z), as painted now (snow and rain included). */
  const gcol = new THREE.Color();
  function groundColorAt(x, z) {
    const fi = (x + HALF) / CELL, fj = (z + HALF) / CELL;
    const i = Math.max(0, Math.min(N - 2, Math.floor(fi))), j = Math.max(0, Math.min(N - 2, Math.floor(fj)));
    const t = 2 * (j * (N - 1) + i) + (fi - i > fj - j ? 0 : 1);
    const a = gGeo.attributes.color;
    return gcol.setRGB(a.getX(t * 3), a.getY(t * 3), a.getZ(t * 3));
  }
  const ground = new THREE.Mesh(gGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.receiveShadow = shadows;
  ground.renderOrder = -5; // (shell holes draw over it, game.js shellholes)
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
  const inTown = (x, z) => Math.hypot(x - FLATS[0].x, z - FLATS[0].z) < FLATS[0].r + 10;
  function scatter(kind, geo, count, place, crush, solid = 0) {
    const list = [];
    // trees sway in the wind (treefx.js): their own material, and a per-tree switch for it
    const tree = kind === 'palm';
    const ig = tree ? geo.clone() : geo;
    if (tree) ig.setAttribute('aSway', new THREE.InstancedBufferAttribute(new Float32Array(count).fill(1), 1));
    const m = new THREE.InstancedMesh(ig, tree ? TREE_MAT : PAINT, count);
    if (tree) m.userData = { plain: geo, style: geo.userData.style || 'palm' };
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
    let n = 0;
    for (let tries = 0; n < count && tries < count * 20; tries++) {
      const r = place();
      if (!r) continue;
      const y = groundHeight(r.x, r.z);
      const turn = rnd() * Math.PI * 2;
      q.setFromAxisAngle(up, r.ry ?? turn); // (a pole or a light faces its road)
      sv.setScalar(r.s); pv.set(r.x, y - 0.05, r.z);
      mtx.compose(pv, q, sv);
      m.setMatrixAt(n, mtx);
      const pr = { kind, mesh: m, i: n, x: r.x, z: r.z, y, s: r.s, rot: q.clone(), r: r.s * (crush || 1), alive: true, state: 'ok', hp: 0, burnt: false };
      pr.hp = pr.hp0 = kind === 'rock' ? 260 * r.s * r.s : kind === 'palm' ? 120 : kind === 'pole' || kind === 'lamp' ? 60 : 30;
      props.push(pr); list.push(pr);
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
    list.mesh = m;
    return list;
  }
  /** Clutter that's only to look at (rubbish, haystacks): instanced, never hit or crushed.
   *  place() returns { x, z, s, color?, tilt? }. */
  function decor(geo, count, place) {
    const m = new THREE.InstancedMesh(geo, PAINT, count);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
    const cc = new THREE.Color();
    let n = 0;
    for (let tries = 0; n < count && tries < count * 10; tries++) {
      const r = place();
      if (!r) continue;
      q.setFromAxisAngle(up, rnd() * Math.PI * 2);
      if (r.tilt) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4)));
      sv.set(r.s, r.tilt ? 1 : r.s, r.s); pv.set(r.x, groundHeight(r.x, r.z) + (r.tilt ? 0.03 : -0.05), r.z);
      mtx.compose(pv, q, sv);
      m.setMatrixAt(n, mtx);
      if (r.color) m.setColorAt(n, cc.set(r.color));
      n++;
    }
    m.count = n;
    scene.add(m);
    return m;
  }
  // the buildings: the town's houses, a city's compounds and walls, a village; and the props
  const buildings = []; // { x, z, hw, hd, rot, h, hp, mesh | inst, rubble, alive }
  const walls = [];
  const fires = []; // fires burning from the start: { x, y, z, size, smoke }
  const ctx = {
    scene, buildings, walls, fires, rnd, roadDist, quality, shadows, scatter, decor, lots: [],
    setProp: (p, state, dir) => setProp(p, state, dir),
    hit: (x, z, r) => !!(hitBuilding(buildings, x, z, r) || hitBuilding(walls, x, z, r) || (T.river && (nearStream(x, z, r) || !!lakeIn(x, z, 1.25 + r / 60)))),
  };
  if (T.river) streams(ctx);
  if (T.town === 'city') { ctx.kept = cityLandmarks(ctx); buildCity(ctx); cityClutter(ctx); }
  else if (T.town === 'village') { buildVillage(ctx); forest(ctx); }
  if (T.flora === 'desert') {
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
    scatter('palm', Object.assign(palmG.geometry(), { userData: { style: 'palm' } }), T.palms === false ? 0 : 80, () => {
      const a = rnd() * Math.PI * 2, d = 60 + rnd() * 220;
      const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9;
      if (roadDist(x, z) < 9) return null;
      return { x, z, s: 0.8 + rnd() * 0.4 };
    }, 0.5);
  } else if (T.flora === 'coast') {
    const bushG = new Parts();
    bushG.add(new THREE.IcosahedronGeometry(0.9, 0).scale(1, 0.6, 1).translate(0, 0.4, 0), '#8a8a50');
    scatter('bush', bushG.geometry(), quality === 'low' ? 200 : 400, () => {
      const x = (rnd() - 0.5) * WORLD.size * 0.85, z = -500 + rnd() * 1800;
      if (roadDist(x, z) < 10 || inTown(x, z)) return null;
      return { x, z, s: 0.6 + rnd() * 1.1 };
    }, 0.9);
    const rockG = new Parts();
    rockG.add(new THREE.DodecahedronGeometry(1, 0).scale(1.3, 0.7, 1), '#a08566');
    scatter('rock', rockG.geometry(), 120, () => {
      const x = (rnd() - 0.5) * WORLD.size * 0.85, z = -450 + rnd() * 1800;
      if (roadDist(x, z) < 12 || inTown(x, z)) return null;
      return { x, z, s: 0.5 + rnd() * 1.4 };
    }, 0, 1.4);
  }
  if (T.sea) sea(scene);
  const stoneBridges = T.river ? bridgeModels(scene) : [];
  if (T.river) { river(scene); lakes(scene); }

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
      q.copy(p.rot).premultiply(tipQ.setFromAxisAngle(tipAxis, p.fallAng ?? Math.PI / 2 * (0.86 + rnd() * 0.08)));
      sv.setScalar(p.s); p.fallAng = undefined;
    } else if (state === 'gone') { sv.setScalar(0.0001); // a tree being felled or split: it's drawn by treefx.js
    } else if (state === 'broken') { q.copy(p.rot); sv.set(p.s * 1.25, p.s * 0.32, p.s * 1.25); pv.y = p.y - 0.1; }
    mtx.compose(pv, q, sv);
    p.mesh.setMatrixAt(p.i, mtx);
    p.mesh.instanceMatrix.needsUpdate = true;
    p.alive = state === 'ok';
    const sway = p.mesh.geometry.attributes.aSway;
    if (sway) { sway.array[p.i] = state === 'ok' ? 1 : 0; sway.needsUpdate = true; }
    if (p.solid) p.solid.r = state === 'broken' ? p.solid.r0 * 0.35 : p.solid.r0;
    if (p.onState) p.onState(p); // (a pole's wires, a street light's glow)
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
      if (c.kind === 'palm') treefx.fell(c, Math.atan2(c.x - x, c.z - z), 1.3);
      else if (c.kind === 'pole') { hit.push(c); continue; } // (rammed: powerlines.js, from game.js)
      else if (c.kind === 'lamp') setProp(c, 'fallen', Math.atan2(c.x - x, c.z - z)); // knocked over
      else setProp(c, 'flat', Math.atan2(c.x - x, c.z - z));
      hit.push(c);
    }
    return hit;
  }

  // ---- the town: mud-brick houses, walls, a water tower ----
  const houseCols = ['#cdb48a', '#c4a77a', '#d8c39d', '#bfa07a', '#d3b892'];
  function house(x, z, w, d, h, rot) {
    const p = new Parts();
    const c = houseCols[Math.floor(rnd() * houseCols.length)];
    p.add(box(w, h, d, { y: h / 2 }), c);
    p.add(box(w + 0.3, 0.4, d + 0.3, { y: h + 0.2 }), new THREE.Color(c).offsetHSL(0, 0, -0.05)); // parapet
    p.add(box(w - 0.4, 0.1, d - 0.4, { y: h + 0.05 }), '#9c8462');
    const doorZ = d / 2 + 0.02, doorX = (rnd() - 0.5) * (w - 2);
    p.add(box(1.1, 2.1, 0.06, { x: doorX, y: 1.05, z: doorZ }), '#4a3a2a');
    // the plan of it, for physics.js to build it from parts when it's hit
    const plan = { roofY: h, parapet: 0.4, storeys: h > 5 ? 2 : 1, roof: 'flat', roofCol: '#9c8462', door: { a: doorX, w: 1.1, h: 2.1 }, wins: [] };
    for (let k = 0; k < Math.floor(w / 3); k++) {
      for (const s of [1, -1]) {
        p.add(box(0.8, 0.8, 0.06, { x: -w / 2 + 1.5 + k * 3, y: h * 0.6, z: s * doorZ }), '#2a2620');
        plan.wins.push({ side: s > 0 ? '+z' : '-z', a: -w / 2 + 1.5 + k * 3, y: h * 0.6, w: 0.8, h: 0.8 });
      }
    }
    if (h > 5) { p.add(box(0.8, 0.8, 0.06, { x: 0, y: h - 1.5, z: doorZ }), '#2a2620'); plan.wins.push({ side: '+z', a: 0, y: h - 1.5, w: 0.8, h: 0.8 }); }
    if (rnd() < 0.3) p.add(cyl(0.5, 0.5, 1.2, 8, 'y', { x: w * 0.25, y: h + 0.6, z: 0 }), '#e0e0e0'); // water tank
    const m = p.mesh(PAINT);
    const y = groundHeight(x, z) - 0.3;
    m.position.set(x, y, z);
    m.rotation.y = rot;
    m.receiveShadow = shadows;
    scene.add(m);
    buildings.push({ x, z, hw: w / 2, hd: d / 2, rot, h, hp: 900 + w * d * h * 2.2, mesh: m, alive: true, y, color: c, brick: true, plan });
  }
  if (T.town === 'mudbrick') for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
    if (rnd() < 0.3) continue;
    const x = gx * 48 + (rnd() - 0.5) * 12, z = gz * 46 + (rnd() - 0.5) * 12;
    if (Math.hypot(x, z) > 225 || roadDist(x, z) < 16) continue;
    const w = 7 + rnd() * 9, d = 7 + rnd() * 8;
    house(x, z, w, d, 3.2 + rnd() * (rnd() < 0.2 ? 6 : 2.5), Math.round(rnd() * 3) * Math.PI / 2 + (rnd() - 0.5) * 0.1);
  }
  // a water tower
  if (T.town === 'mudbrick') {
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
  if (T.base) {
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

  if (T.barriers) buildBarriers(ctx, T.barriers);
  // the oil refinery (refinery.js); its flare stack's tip, for the flame
  if (T.refinery) { const tip = buildRefinery(scene, buildings, T.refinery.x, T.refinery.z); fires.push({ ...tip, size: 1.4, smoke: 'grey', flare: true }); }
  if (T.highways) buildHighways(scene, T.highways);
  const railPaths = T.rails ? buildRails(scene, T.rails).paths : [];
  // the tarmac, the pole lines and the street lights
  const streets = buildStreets(ctx, T);
  // the wheel ruts and tank tracks worn into the roads (not in the river)
  const tracks = new RoadTracks(scene, trackLines(T.roads.filter((_, i) => !(T.paved || []).some((p) => p.road === i)), seeded(777), quality === 'low' ? 5 : 3, (x, z) => !!T.river && Math.abs(x - riverX(z)) < RIVER_HALF + 3), quality);
  // the compound walls, all one instanced mesh, join the buildings
  if (walls.length) { wallSet(scene, walls, shadows); for (const w of walls) buildings.push(w); }
  indexBuildings(buildings);

  /** Put the town and the scrub back as they were, for a new battle. */
  function reset() {
    treefx.reset();
    if (streets && streets.power) streets.power.reset();
    for (const b of buildings) {
      if (b.rubble) { scene.remove(b.rubble); b.rubble = null; }
      b.alive = true; b.hp = b.hp0;
      if (b.mesh) b.mesh.visible = true;
      if (b.holder) b.holder.visible = true;
    }
    for (const p of props) {
      p.hp = p.hp0;
      if (p.state !== 'ok') setProp(p, 'ok');
      if (p.burnt) { p.burnt = false; p.mesh.setColorAt(p.i, new THREE.Color(1, 1, 1)); p.mesh.instanceColor.needsUpdate = true; }
    }
    for (const b of buildings) { resetDamage(scene, b); resetSections(b); }
  }
  for (const b of buildings) b.hp0 = b.hp;
  const treefx = new TreeFx({ scene, setProp, propsNear, burn }, rnd);

  // in a big town, only the houses near enough to see are drawn
  const cull = buildings.length > 120 ? (quality === 'low' ? 420 : 620) : 0;
  let cullT = 0;
  const ORIGIN = { x: 0, y: 0, z: 0 };
  const world = {
    lightDir: NOON_DIR.clone(), light: null, look: null,
    railPaths, roadTracks: tracks, scene, sun, hemi, ground, groundColorAt, crush, buildings, shadows, reset, sky, fogCol, solids, props, propsNear, setProp, burn,
    theatre, roads: T.roads, fires, T, streets, wet: 0, snow: 0, treefx, stoneBridges,
    // the river for the maps: its course, its width, and the fords across it (each a line from
    // bank to bank)
    river: T.river ? riverMap() : null,
    lakes: T.river ? LAKES : [],
    /** A mission's weather (theatres.js WEATHER), or null for the theatre's own. Its look by
     *  day is kept: the time of day (setLight) darkens and colours it. Night and dusk are times
     *  of day here, not weather: their look is the theatre's own, and the clock does the rest. */
    setWeather(w, vis = 1, sea = null) {
      const lw = w && !w.night && w !== DUSK ? w : null; // (what the air looks like by day)
      const f0 = (lw && lw.fog) || T.fog;
      world.look = {
        fog: new THREE.Color(f0.color), near: f0.near * vis, far: f0.far * vis, vis, // (humid air hazes the view: climate.js)
        sunI: T.sun[1] * ((lw && lw.sun) ?? 1), sunColor: new THREE.Color((lw && lw.sunColor) || T.sun[0]),
        hemiI: T.hemi[2] * ((lw && lw.hemi) ?? 1),
        top: (lw && lw.sky && lw.sky[0]) || T.sky.top, hor: (lw && lw.sky && lw.sky[1]) || T.sky.horizon,
        // (how much of the sky the cloud hides: no red sunset behind an overcast)
        cloud: Math.max(0, Math.min(1, (1 - ((lw && lw.sun) ?? 1)) * 1.6)) + (lw && (lw.dust || lw.mist) ? 0.3 : 0),
      };
      // (the thermal sight sees by heat, not light: its picture lit as by the day)
      world.thermalSun = world.look.sunI; world.thermalHemi = world.look.hemiI;
      treefx.setGale((w && w.gale) || 1);
      world.wet = Math.max((w && w.wet) || 0, sea ? sea.wet : 0); world.snow = Math.max((w && w.snow) || 0, sea ? sea.snow : 0); world.glaze = (w && w.glaze) || 0; world.slush = !!(w && w.slush);
      // (as the weather changes, the ground is repainted only once it's noticeably wetter or whiter)
      const P = world.painted;
      if (!P || Math.abs(P[0] - world.wet) > 0.08 || Math.abs(P[1] - world.snow) > 0.08 || P[2] !== sea) {
        world.painted = [world.wet, world.snow, sea];
        paintGround(world.wet, world.snow, sea ? sea.ground : null);
        tracks.setWeather(world.wet, world.snow);
      }
      const lc = sea ? sea.leaf : [1, 1, 1]; TREE_MAT.color.setRGB(lc[0], lc[1], lc[2]);
      world.setLight(world.light);
    },
    /** The time of day (daylight.js): L = { dir (toward the sun), dark, sun, gold }, or null for
     *  the old fixed afternoon sun. */
    setLight(L) {
      world.light = L;
      const K = world.look;
      if (!K) return;
      L = L || { dir: NOON_DIR, dark: 0, sun: 1, gold: 0 };
      const dark = L.dark, warm = L.gold * (1 - Math.min(1, K.cloud)) * (1 - dark * 0.6), c = LIGHT.c;
      // the fog: thickening to the night's, the colour of the sky low down
      const fog = LIGHT.fog.copy(K.fog).lerp(NIGHT_FOG, dark).lerp(LIGHT.warmFog, warm * 0.35 * (1 - dark));
      fogCol.copy(fog); scene.fog.color.copy(fogCol);
      scene.fog.near = K.near + (Math.min(K.near, 25 * K.vis) - K.near) * dark;
      scene.fog.far = Math.min(K.far + (Math.min(K.far, 520 * K.vis) - K.far) * dark, quality === 'low' ? 1500 : 2300);
      // the sun above the horizon; below it the moon gives a little light
      const up = L.dir.y > -0.05;
      const moonI = T.sun[1] * 0.07 * dark * (1 - K.cloud * 0.6);
      const d = up ? L.dir : MOON_DIR;
      world.lightDir.set(d.x, Math.max(0.03, d.y), d.z).normalize();
      sun.intensity = world.sunBase = K.sunI * L.sun + moonI;
      sun.color.copy(up ? c.copy(K.sunColor).lerp(LIGHT.warmSun, Math.min(1, L.gold * 0.9)) : LIGHT.moon);
      hemi.intensity = world.hemiBase = K.hemiI * (1 + (0.14 - 1) * dark) * (0.8 + 0.2 * L.sun);
      // the sky: deepening to night, glowing on the sun's side at sunrise and sunset
      const top = LIGHT.top.set(K.top).lerp(NIGHT_TOP, dark).lerp(LIGHT.twilight, warm * 0.4);
      const hor = LIGHT.hor.set(K.hor).lerp(NIGHT_HOR, dark * 0.92);
      const gd = { x: L.dir.x, z: L.dir.z };
      paintSky(top, hor, warm * 0.85, gd, warm * 0.5);
      if (peaks) peaks.paint(hor, scene.fog.far);
      stars.visible = moon.visible = dark > 0.25;
      stars.material.opacity = Math.min(1, (dark - 0.25) / 0.5) * (1 - K.cloud * 0.8);
      // the sun's disc, where the cloud and the haze let it through
      sunDisc.visible = L.dir.y > -0.03 && K.cloud < 0.6;
      if (sunDisc.visible) {
        sunDisc.position.set(L.dir.x * 2600, L.dir.y * 2600, L.dir.z * 2600); sunDisc.lookAt(0, 0, 0);
        sunDisc.scale.setScalar(1 + L.gold * 0.5);
        sunDisc.material.color.set('#fff4d6').lerp(LIGHT.discLow, Math.min(1, L.gold * 1.1));
        sunDisc.material.opacity = (1 - K.cloud) * Math.min(1, (L.dir.y + 0.03) * 25);
      }
    },
    /** What the ground is at a spot (ground.js SURFACES' key): road, packed, sand, wetsand, grass,
     *  mud or rock. */
    surface(x, z) {
      const h = groundHeight(x, z), rd = roadDist(x, z);
      return surfaceKind({
        rain: world.wet, snow: world.snow > 0.5, glaze: world.glaze > 0.5, slush: world.slush, flora: T.flora, road: rd, ny: groundNormal(x, z)[1], h,
        town: rd < 12 || FLATS.some((f) => (x - f.x) ** 2 + (z - f.z) ** 2 < (f.r + 6) ** 2),
        wet: !!T.sea && h < 1.4,
        water: !!T.river && (Math.abs(x - riverX(z)) < 40 || nearStream(x, z, 4) || !!lakeIn(x, z, 1.1)),
        ford: !!T.river && Math.abs(x - riverX(z)) < 40 && fordAt(z) > 0.45,
      });
    },
    /** Water at a spot (for something at height y, if given): its surface's height and how deep
     *  it is there, or null if dry. The river
     *  (and the streams, which are only ankle deep). */
    water(x, z, y) {
      if (!T.river) return null;
      const h = groundHeight(x, z, y); // (under the bridge's arches, given a height down there)
      if (Math.abs(x - riverX(z)) < RIVER_HALF) {
        const lv = riverLevel(z);
        if (lv > h) return { level: lv, depth: lv - h };
      }
      const L = lakeIn(x, z, 1);
      if (L && L.level > h) return { level: L.level, depth: L.level - h };
      if (nearStream(x, z, 1.5)) return { level: h + 0.22, depth: 0.22 };
      return null;
    },
    /** Called each frame: keep the sky and shadow camera with the viewer. */
    update(cam, focus) {
      sky.position.copy(cam.position);
      if (cull && --cullT <= 0) {
        cullT = 10;
        const c2 = cull * cull, cx = cam.position.x, cz = cam.position.z;
        for (const b of buildings) if (b.mesh) b.mesh.visible = b.alive && (b.big || (b.x - cx) ** 2 + (b.z - cz) ** 2 < c2); // (the big ones stand out over the roofs from far off)
      }
      // the light from where the sun (or the moon) is: with shadows, kept over the viewer
      const D = world.lightDir, F = shadows && focus ? focus : ORIGIN;
      sun.target.position.set(F.x, F.y, F.z);
      sun.position.set(F.x + D.x * 560, F.y + D.y * 560, F.z + D.z * 560);
    },
  };
  return world;
}

/** Files the buildings in a grid by 16 m square, so the ones near a point (buildings.near), or
 *  between two (buildings.masks), are quick to find. */
export function indexBuildings(buildings) {
  const gkey = (gx, gz) => gx * 1000 + gz;
  const BCELL = 16, bgrid = new Map();
  for (const b of buildings) {
    const k = gkey(Math.floor(b.x / BCELL), Math.floor(b.z / BCELL));
    if (!bgrid.has(k)) bgrid.set(k, []);
    bgrid.get(k).push(b);
  }
  const reach = Math.max(4, ...buildings.map((b) => Math.max(b.hw, b.hd)));
  /** The buildings that may be within r of (x, z). */
  buildings.near = (x, z, r) => {
    const out = [], R = r + reach;
    for (let gx = Math.floor((x - R) / BCELL); gx <= Math.floor((x + R) / BCELL); gx++) {
      for (let gz = Math.floor((z - R) / BCELL); gz <= Math.floor((z + R) / BCELL); gz++) {
        const cell = bgrid.get(gkey(gx, gz));
        if (cell) for (const b of cell) out.push(b);
      }
    }
    return out;
  };
  /** Does a standing building (or wall) stand between a and b ({x,y,z})? The one either end is
   *  in, or right against, doesn't count: a soldier at a window, a tank in a street. */
  buildings.masks = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 8));
    const span = Math.ceil(reach / BCELL), seen = new Set();
    for (let i = 0; i <= n; i++) {
      const cx = Math.floor((a.x + dx * i / n) / BCELL), cz = Math.floor((a.z + dz * i / n) / BCELL);
      for (let gx = cx - span; gx <= cx + span; gx++) {
        for (let gz = cz - span; gz <= cz + span; gz++) {
          const k = gkey(gx, gz);
          if (seen.has(k)) continue;
          seen.add(k);
          const cell = bgrid.get(k);
          if (cell) for (const bd of cell) {
            if (!bd.alive || inFootprint(bd, a.x, a.z, 1.5) || inFootprint(bd, b.x, b.z, 1.5)) continue;
            if (hitBuildingSeg(bd, a, b) !== null) return bd;
          }
        }
      }
    }
    return null;
  };
  return buildings;
}

/** Where along the segment a→b ({x,y,z}) it enters building bd's box (0..1), or null. */
export function hitBuildingSeg(bd, a, b) {
  const c = Math.cos(bd.rot), s = Math.sin(bd.rot);
  const L = (p) => { const dx = p.x - bd.x, dz = p.z - bd.z; return { x: dx * c - dz * s, y: p.y - bd.y, z: dx * s + dz * c }; };
  const A = L(a), B = L(b);
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[A.x, B.x - A.x, -bd.hw, bd.hw], [A.z, B.z - A.z, -bd.hd, bd.hd], [A.y, B.y - A.y, 0, bd.h + 0.6]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return null; continue; }
    let ta = (lo - p) / d, tb = (hi - p) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}

/** Is a point inside a building's footprint (expanded by r)? Returns the building. */
export function hitBuilding(buildings, x, z, r = 0) {
  for (const b of buildings.near ? buildings.near(x, z, r) : buildings) if (b.alive && inFootprint(b, x, z, r)) return b;
  return null;
}

/** Is (x, z) within building b's footprint (expanded by r), standing or not? */
export function inFootprint(b, x, z, r = 0) {
  const dx = x - b.x, dz = z - b.z;
  if (Math.abs(dx) > b.hw + b.hd + r + 1 || Math.abs(dz) > b.hw + b.hd + r + 1) return false;
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.abs(lx) < b.hw + r && Math.abs(lz) < b.hd + r;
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
  if (b.wall) return; // a wall: it'll come down soon enough
  // an instanced house has no mesh of its own: its holes go on a holder standing where it is
  if (b.inst && !b.holder) {
    b.holder = new THREE.Group();
    b.holder.position.set(b.x, b.y, b.z); b.holder.rotation.y = b.rot;
    b.scene.add(b.holder);
  }
  const parent = b.holder || b.mesh;
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  const dx = P.x - b.x, dz = P.z - b.z;
  let lx = dx * c - dz * s, lz = dx * s + dz * c;
  const sy = b.mesh ? b.mesh.scale.y : 1;
  let ly = (P.y - b.y) / sy;
  const h = b.h;
  const m = new THREE.Mesh(holeGeometry(), HOLE_MAT);
  if (ly > h - 0.3) { m.position.set(lx, h + (b.inst ? 0.05 : 0.46), lz); m.rotation.set(-Math.PI / 2, 0, rnd() * 6); }
  else {
    ly = Math.max(0.6, Math.min(h - 0.5, ly));
    lx = Math.max(-b.hw, Math.min(b.hw, lx)); lz = Math.max(-b.hd, Math.min(b.hd, lz));
    // the nearest wall
    if (b.hw - Math.abs(lx) < b.hd - Math.abs(lz)) m.position.set(Math.sign(lx || 1) * (b.hw + 0.03), ly, lz), m.rotation.set(0, Math.sign(lx || 1) * Math.PI / 2, rnd() * 6);
    else m.position.set(lx, ly, Math.sign(lz || 1) * (b.hd + 0.03)), m.rotation.set(0, lz < 0 ? Math.PI : 0, rnd() * 6);
  }
  m.scale.set(size * (0.8 + rnd() * 0.4), size * (0.8 + rnd() * 0.4) / sy, 1);
  parent.add(m);
  (b.holes ||= []).push(m);
  if (b.holes.length > 16) parent.remove(b.holes.shift());
}

/** Darken a building with its damage (frac 0..1: how far it is toward falling). */
export function scorch(b, frac) {
  if (b.inst) { setWall(b, b.crumbled ? (b.wall ? 0.55 : 0.72) : 1, 1 - 0.45 * Math.min(1, frac)); return; }
  if (b.mesh.material === PAINT) b.mesh.material = PAINT.clone();
  b.mesh.material.color.setScalar(1 - 0.5 * Math.min(1, frac));
}

/** Badly damaged: the upper part crumbles off and lies in a heap beside it. */
export function crumble(scene, b) {
  if (b.crumbled) return;
  b.crumbled = true;
  if (b.inst) { setWall(b, b.wall ? 0.55 : 0.72, 0.75); if (b.wall) return; } else b.mesh.scale.y = b.tower ? 0.85 : 0.72;
  if (b.holder) for (const h of b.holes || []) if (h.position.y > b.h * 0.72) h.visible = false;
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
  for (const h of b.holes || []) (b.holder || b.mesh).remove(h);
  b.holes = [];
  for (const d of b.debris || []) scene.remove(d);
  b.debris = [];
  if (b.inst) { b.crumbled = false; setWall(b, 1, 1); return; }
  if (b.mesh.material !== PAINT) b.mesh.material = PAINT;
  b.mesh.scale.y = 1;
  b.crumbled = false;
}

/** Knock a building down: it slumps into a rubble heap. */
export function collapse(scene, b) {
  if (!b.alive) return;
  b.alive = false;
  if (b.inst) { setWall(b, 0, 1); if (b.holder) b.holder.visible = false; } else b.mesh.visible = false;
  const p = new Parts();
  const n = b.tower ? 4 : b.wall ? 3 : 7;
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

/** Does prop p stop a body of radius r at (x, z)? Big rocks, tree trunks, wrecks and
 *  tyre stacks do; bushes, rubble, small rocks and anything flattened don't. */
export function propBlocks(p, x, z, r) {
  if (p.state !== 'ok') return false;
  const dx = x - p.x, dz = z - p.z;
  if (p.kind === 'palm') return dx * dx + dz * dz < (0.25 * p.s + r) ** 2;
  if (p.kind === 'tyres') return dx * dx + dz * dz < (0.55 * p.s + r) ** 2;
  if (p.kind !== 'rock' && p.kind !== 'wreck') return false;
  if (p.kind === 'rock' && p.s < 0.9) return false;
  // in its own frame: a rock is an oval 1.3 × 1 (times its size), a wreck a car 1.8 × 4.2
  const yaw = 2 * Math.atan2(p.rot.y, p.rot.w), c = Math.cos(yaw), s = Math.sin(yaw);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  if (p.kind === 'wreck') return Math.abs(lx) < 0.9 * p.s + r && Math.abs(lz) < 2.1 * p.s + r;
  return (lx / (1.3 * p.s + r)) ** 2 + (lz / (p.s + r)) ** 2 < 1;
}

/** A range of far mountains all round the horizon: two ridgelines, the far one high and snow-capped,
 *  the near one lower and wooded, flat-shaded and hazed towards the horizon's colour. A child of
 *  the sky dome, so they stay on the horizon wherever you go. */
function mountains(sky) {
  const rows = [
    { r: 2550, lo: 260, hi: 820, base: '#5f6d7b', snow: '#e4e8ec', seed: 3, n: 140 },
    { r: 2350, lo: 90, hi: 330, base: '#4a5a4c', snow: null, seed: 11, n: 160 },
  ];
  const pos = [], tone = [];
  const wave = (a, sd) => { let h = 0; for (let k = 1; k <= 5; k++) h += Math.sin(a * (k * 3 + sd) + sd * k * 1.7) / k; return h; };
  for (const R of rows) {
    const top = [];
    for (let i = 0; i <= R.n; i++) {
      const a = (i / R.n) * Math.PI * 2, w = (wave(a, R.seed) + 2.2) / 4.4;
      const jag = 0.7 + 0.6 * Math.abs(Math.sin(i * 2.3 + R.seed) * Math.cos(i * 0.71 + R.seed * 3)); // crags and saddles
      top.push(R.lo * (0.6 + 0.5 * Math.abs(Math.sin(i * 0.37 + R.seed))) + (R.hi - R.lo) * Math.pow(Math.max(0, Math.min(1, w)), 1.6) * jag);
    }
    for (let i = 0; i < R.n; i++) {
      const a0 = (i / R.n) * Math.PI * 2, a1 = ((i + 1) / R.n) * Math.PI * 2;
      const p = (a, y, rr = R.r) => [Math.sin(a) * rr, y, Math.cos(a) * rr];
      const am = (a0 + a1) / 2, ym = Math.max(top[i], top[i + 1]) * 0.55;
      const b0 = p(a0, -120), b1 = p(a1, -120), t0 = p(a0, top[i]), t1 = p(a1, top[i + 1]), mid = p(am, ym, R.r - 40);
      // two faces: the facets catch the light differently
      const quads = [[b0, b1, mid], [b0, mid, t0], [mid, b1, t1], [mid, t1, t0]];
      quads.forEach((tri, k) => {
        for (const v of tri) {
          pos.push(...v);
          const snowy = R.snow && v[1] > R.hi * 0.62;
          tone.push([R, snowy, 0.85 + ((i * 7 + k * 3) % 5) * 0.05, Math.max(0, v[1]) / R.hi]);
        }
      });
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  m.renderOrder = -9;
  sky.add(m);
  const c = new THREE.Color(), hz = new THREE.Color(), base = new THREE.Color(), snow = new THREE.Color();
  return {
    mesh: m,
    /** Haze them towards the horizon colour; in thick weather they fade out altogether. */
    paint(horizon, far) {
      hz.set(horizon);
      const clear = Math.max(0, Math.min(1, (far - 900) / 1400)); // 1 on a clear day
      const a = g.attributes.color;
      tone.forEach(([R, snowy, shade, up], i) => {
        base.set(R.base).multiplyScalar(shade);
        if (snowy) snow.set(R.snow).multiplyScalar(0.9 + shade * 0.1), base.lerp(snow, 0.85);
        const haze = 1 - clear * (R.snow ? 0.45 : 0.62) * (0.55 + up * 0.45);
        c.copy(base).lerp(hz, haze);
        a.setXYZ(i, c.r, c.g, c.b);
      });
      a.needsUpdate = true;
    },
  };
}
