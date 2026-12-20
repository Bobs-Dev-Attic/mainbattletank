// What is built in the theatres beyond the desert town: Mogadishu's dense city of walled brick
// compounds, wrecks, burning tyres, rubble and rubbish, and the Balkan villages of red-roofed
// houses among pine woods. Each house is a building (world.js: it takes holes, scorches, crumbles
// and falls); compound walls are buildings too, drawn all together as one instanced mesh.
import * as THREE from 'three';
import { Parts, PAINT, box, cyl, profile } from './geom.js';
import { kept } from './landmarks.js';
import { groundHeight, gridHeight, FLATS, LAKES, riverX, streamPaths, riverLevel, RIVER_HALF, bridges, deckAt, bridgeArches, PARAPET } from './terrain.js';

// Instanced buildings (a city's houses and walls): unit-sized shapes, each instance scaled to its
// building's width, height and depth, tinted its colour. Damage moves or tints the instance.
const unitBox = (() => { const p = new Parts(); p.add(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), '#ffffff'); return p.geometry(); })();

/** Draw a list of buildings as one InstancedMesh of geo (default: a plain box). */
export function instSet(scene, list, shadows, geo = unitBox) {
  const n = Math.max(1, list.length);
  const m = new THREE.InstancedMesh(geo, PAINT, n);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  list.forEach((b, i) => { b.inst = { mesh: m, i }; setInst(b, 1, 1); });
  m.count = list.length;
  m.castShadow = shadows; m.receiveShadow = shadows;
  scene.add(m);
  return m;
}
export const wallSet = instSet;
const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0), tc = new THREE.Color();
/** Show an instanced building at a fraction of its height (0: gone) and a shade. */
export function setInst(b, hFrac, shade) {
  const { mesh, i } = b.inst;
  tq.setFromAxisAngle(yAxis, b.rot);
  tp.set(b.x, b.y, b.z);
  ts.set(hFrac ? b.hw * 2 : 0, hFrac ? b.h * hFrac : 0, hFrac ? b.hd * 2 : 0);
  tm.compose(tp, tq, ts);
  mesh.setMatrixAt(i, tm);
  mesh.setColorAt(i, tc.set(b.color).multiplyScalar(shade));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
}
export const setWall = setInst;

// ------------------------------------------------------------------------------------------------
// Mogadishu

const CITY_COLS = ['#e8e1d2', '#ddd2bb', '#d9c4a0', '#cfa982', '#c9b79c', '#b9c2b0', '#d8b8a4', '#cdbfa6', '#a89a86', '#e2cfa8', '#c49a74', '#d4c9b0', '#bfae94'];
const WALL_COLS = ['#d6c8ae', '#c9b28f', '#bfa585', '#d9cfbd', '#b5a48c', '#a8927a', '#c4a684'];

/** The city's house types, in unit size (1 wide, 1 high, 1 deep; the walls white, to be tinted):
 *  a plain one-storey house, one with a parapet and a water tank, a two-storey house, a ruin. */
function houseType(kind) {
  const p = new Parts();
  const two = kind === 'two', ruin = kind === 'ruin';
  p.add(box(1, ruin ? 0.86 : 0.92, 1, { y: ruin ? 0.43 : 0.46 }), '#ffffff');
  p.add(box(1.01, 0.07, 1.01, { y: 0.035 }), '#7a6a58'); // a grimy plinth
  if (!ruin) p.add(box(1.03, 0.08, 1.03, { y: 0.96 }), '#d8d0c4'); // the parapet
  p.add(box(0.94, 0.01, 0.94, { y: 0.925 }), '#8f8373'); // the roof
  p.add(box(0.14, two ? 0.32 : 0.6, 0.02, { x: -0.18, y: two ? 0.16 : 0.3, z: 0.505 }), '#3a2e24'); // the door
  const rows = two ? [0.3, 0.72] : [0.55];
  for (const y of rows) for (const x of [-0.3, 0.05, 0.32]) {
    if (!two && x === -0.3) continue;
    for (const z of [0.505, -0.505]) p.add(box(0.11, two ? 0.14 : 0.24, 0.02, { x, y, z }), '#241f1a');
    p.add(box(0.02, two ? 0.14 : 0.24, 0.11, { x: 0.505, y, z: x * 0.8 }), '#241f1a');
  }
  if (kind === 'parapet') p.add(cyl(0.07, 0.07, 0.14, 8, 'y', { x: 0.25, y: 1.0, z: 0.2 }), '#e0e0e0');
  if (kind === 'parapet') p.add(box(0.5, 0.01, 0.18, { y: 0.45, z: 0.6, rx: 0.15 }), '#8c8c84'); // a tin awning
  if (ruin) for (let k = 0; k < 6; k++) p.add(new THREE.DodecahedronGeometry(0.12, 0).scale(1.4, 0.6, 1.2).translate((k % 3 - 1) * 0.3, 0.86, (k < 3 ? -1 : 1) * 0.25), '#9a8a74');
  if (ruin) for (let k = 0; k < 5; k++) p.add(box(0.008, 0.14, 0.008, { x: -0.4 + k * 0.2, y: 0.92, z: 0.45, rx: (k % 2 - 0.5) * 0.4 }), '#5a3a2a'); // rusting rebar
  return p.geometry();
}

/** Where a city house's door and windows are, as houseType() draws them, in metres (a: along the
 *  wall, y: up from the house's foot): physics.js builds the house from parts to this plan. */
function cityPlan(kind, W, D, H) {
  const two = kind === 'two', ruin = kind === 'ruin';
  const wins = [], wh = (two ? 0.14 : 0.24) * H;
  for (const y of two ? [0.3, 0.72] : [0.55]) for (const x of [-0.3, 0.05, 0.32]) {
    if (!two && x === -0.3) continue;
    for (const side of ['+z', '-z']) wins.push({ side, a: x * W, y: y * H, w: 0.11 * W, h: wh });
    wins.push({ side: '+x', a: x * 0.8 * D, y: y * H, w: 0.11 * D, h: wh });
  }
  return {
    roofY: (ruin ? 0.86 : 0.925) * H, parapet: ruin ? 0 : 0.075 * H, storeys: two ? 2 : 1,
    roof: ruin ? null : 'flat', roofCol: '#8f8373',
    door: { a: -0.18 * W, w: 0.14 * W, h: (two ? 0.32 : 0.6) * H }, wins,
  };
}

export function buildCity(ctx) {
  const { rnd, roadDist, quality, scene, shadows } = ctx;
  const dense = quality === 'low' ? 0.7 : 1;
  const city = FLATS[0];
  const PITCH = 38, LOT = 16;
  const houses = { plain: [], parapet: [], two: [], ruin: [] };
  for (let gx = -12; gx <= 12; gx++) for (let gz = -12; gz <= 12; gz++) {
    const bx = gx * PITCH, bz = gz * PITCH;
    const r = Math.hypot(bx - city.x, bz - city.z);
    if (r > city.r || bz < -560) continue;
    if (rnd() > (r < 300 ? 0.97 : 0.7) * dense) continue;
    const rot = (rnd() - 0.5) * 0.06;
    const c = Math.cos(rot), s = Math.sin(rot);
    if (rnd() < 0.05) { ctx.lots.push({ x: bx, z: bz }); continue; } // an empty lot, heaped with rubble
    // four lots to a block, a house filling most of each, walls along the street sides
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = ox * LOT / 2, lz = oz * LOT / 2;
      const cx = bx + lx * c + lz * s, cz = bz - lx * s + lz * c;
      if (roadDist(cx, cz) < 13) continue;
      if (ctx.kept && kept(ctx.kept, cx, cz, LOT / 2)) continue; // (a stadium, an office block, the car park)
      if (rnd() < 0.04) { ctx.lots.push({ x: cx, z: cz }); continue; }
      const w = 9 + rnd() * 5, d = 8 + rnd() * 5;
      const hx = -ox * (LOT - w) / 2 * rnd(), hz = -oz * (LOT - d) / 2 * rnd();
      const two = rnd() < (r < 180 ? 0.3 : 0.12), ruin = !two && rnd() < 0.07;
      const kind = ruin ? 'ruin' : two ? 'two' : rnd() < 0.45 ? 'parapet' : 'plain';
      const h = two ? 6.3 + rnd() * 0.8 : 3.2 + rnd() * 0.6;
      const x = cx + hx * c + hz * s, z = cz - hx * s + hz * c;
      const turn = rnd() < 0.5 ? 0 : Math.PI; // which way the door faces
      houses[kind].push({ x, z, hw: w / 2, hd: d / 2, rot: rot + turn, h, hp: 650 + w * d * h * 1.6, alive: true, y: groundHeight(x, z) - 0.2, color: CITY_COLS[Math.floor(rnd() * CITY_COLS.length)], brick: true, scene, plan: cityPlan(kind, w, d, h) });
      // the yard wall on the lot's street sides, a gateway in one
      wallsAlong(ctx, cx, cz, LOT / 2 - 0.3, rot, ox, oz);
    }
  }
  for (const k of Object.keys(houses)) {
    if (!houses[k].length) continue;
    instSet(scene, houses[k], shadows, houseType(k));
    for (const b of houses[k]) ctx.buildings.push(b);
  }
}

/** A lot's walls along its two street sides (sx, sz: which sides face the street). */
function wallsAlong(ctx, cx, cz, half, rot, sx, sz) {
  const { rnd, walls } = ctx;
  if (rnd() < 0.15) return; // no wall: the house fronts the street
  const c = Math.cos(rot), s = Math.sin(rot);
  const col = WALL_COLS[Math.floor(rnd() * WALL_COLS.length)];
  const h = 2.1 + rnd() * 0.5;
  const gate = rnd() < 0.5 ? 0 : 1;
  for (const [side, lx0, lz0, a] of [[0, sx * half, 0, Math.PI / 2], [1, 0, sz * half, 0]]) {
    const seg = half; // two segments a side
    for (let k = 0; k < 2; k++) {
      if (side === gate && k === 1) continue; // the gateway
      if (rnd() < 0.08) continue; // already knocked down
      const t = -half + seg * (k + 0.5);
      const wx = lx0 + (a ? 0 : t), wz = lz0 + (a ? t : 0);
      const x = cx + wx * c + wz * s, z = cz - wx * s + wz * c;
      walls.push({ x, z, hw: seg / 2 - 0.05, hd: 0.18, rot: rot + a, h, hp: 160 + rnd() * 60, alive: true, y: groundHeight(x, z) - 0.2, color: col, wall: true, brick: true });
    }
  }
}

/** The clutter of the city's streets: wrecks, tyres, rubble, rubbish, palms. */
export function cityClutter(ctx) {
  const { rnd, roadDist, scatter, decor, quality, fires } = ctx;
  const city = FLATS[0];
  const inCity = (k = 1) => {
    for (let t = 0; t < 30; t++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * city.r * k;
      const x = city.x + Math.cos(a) * d, z = city.z + Math.sin(a) * d;
      if (z < -560 || ctx.hit(x, z, 1.5)) continue;
      return { x, z };
    }
    return null;
  };
  const nearRoad = (lim) => { for (let t = 0; t < 40; t++) { const p = inCity(); if (p && roadDist(p.x, p.z) < lim) return p; } return null; };
  // burnt-out cars and pick-ups, some still burning
  const car = new Parts();
  car.add(box(1.8, 0.7, 4.2, { y: 0.55 }), '#3a3532');
  car.add(box(1.6, 0.6, 2.0, { y: 1.15, z: -0.3 }), '#2a2624');
  for (const [wx, wz] of [[0.85, 1.3], [-0.85, 1.3], [0.85, -1.3], [-0.85, -1.3]]) car.add(cyl(0.32, 0.32, 0.22, 7, 'x', { x: wx, y: 0.32, z: wz }), '#1c1a18');
  car.add(box(1.7, 0.05, 1.2, { y: 0.92, z: 1.4 }), '#5a4636'); // rust
  const wrecks = scatter('wreck', car.geometry(), Math.round(40 * (quality === 'low' ? 0.6 : 1)), () => { const p = rnd() < 0.7 ? nearRoad(10) : inCity(); return p && { ...p, s: 0.9 + rnd() * 0.2 }; }, 1.2);
  // tyres in stacks: the roadblocks, mostly alight
  const ty = new Parts();
  for (let k = 0; k < 4; k++) ty.add(new THREE.TorusGeometry(0.38, 0.15, 5, 8).rotateX(Math.PI / 2).translate((rnd() - 0.5) * 0.3, 0.15 + k * 0.28, (rnd() - 0.5) * 0.3), '#1e1d1b');
  const tyres = scatter('tyres', ty.geometry(), 36, () => { const p = nearRoad(6); return p && { ...p, s: 0.9 + rnd() * 0.4 }; }, 1);
  // heaps of rubble and junk
  const rb = new Parts();
  for (let k = 0; k < 5; k++) rb.add(new THREE.DodecahedronGeometry(1, 0).scale(0.6 + rnd() * 0.9, 0.3 + rnd() * 0.5, 0.6 + rnd() * 0.9).translate((rnd() - 0.5) * 1.6, 0.1, (rnd() - 0.5) * 1.6), rnd() < 0.5 ? '#a8977e' : '#8d7d68');
  rb.add(box(0.15, 0.15, 2.4, { y: 0.6, rx: 0.4, ry: 0.7 }), '#5c4a36');
  scatter('rubble', rb.geometry(), Math.round(110 * (quality === 'low' ? 0.6 : 1)), () => { const p = rnd() < 0.4 && ctx.lots.length ? ctx.lots[Math.floor(rnd() * ctx.lots.length)] : inCity(); return p && { x: p.x + (rnd() - 0.5) * 20, z: p.z + (rnd() - 0.5) * 20, s: 0.8 + rnd() * 1.2 }; }, 1);
  // palms in the yards and along the shore
  const palmG = new Parts();
  palmG.add(cyl(0.16, 0.24, 7, 6, 'y', { y: 3.5, rz: 0.06 }), '#7a6448');
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; palmG.add(box(0.5, 0.06, 2.8, { x: Math.sin(a) * 1.2, y: 6.9, z: Math.cos(a) * 1.2, ry: a, rx: 0.35 }), '#5e7038'); }
  scatter('palm', palmG.geometry(), 110, () => { const p = rnd() < 0.7 ? inCity() : { x: (rnd() - 0.5) * 2400, z: -560 - rnd() * 120 }; return p && roadDist(p.x, p.z) > 7 && { ...p, s: 0.8 + rnd() * 0.4 }; }, 0.5);
  // rubbish everywhere: bags, paper, cans, cloth
  const junk = new Parts();
  junk.add(box(0.5, 0.04, 0.4), '#ffffff');
  const cols = ['#e8e4dc', '#3b3b3b', '#2f5f8f', '#c23a2a', '#e0c050', '#4a8a4a', '#8a6a4a', '#f2f2f2', '#1f1f1f'];
  decor(junk.geometry(), Math.round(1800 * (quality === 'low' ? 0.5 : 1)), () => {
    const p = rnd() < 0.6 ? nearRoad(9) : inCity();
    return p && { x: p.x, z: p.z, s: 0.4 + rnd() * 1.3, color: cols[Math.floor(rnd() * cols.length)], tilt: true };
  });
  // set some of it burning: most of the tyres, a third of the wrecks
  for (const p of tyres) if (rnd() < 0.7) fires.push({ x: p.x, y: p.y + 0.6, z: p.z, size: 0.7, smoke: 'black', prop: p });
  for (const p of wrecks) if (rnd() < 0.33) fires.push({ x: p.x, y: p.y + 1, z: p.z, size: 0.9, smoke: 'black', prop: p });
}

// ------------------------------------------------------------------------------------------------
// The Balkans

const VILLAGE_COLS = ['#efe8da', '#e6dcc4', '#ddd0b4', '#d4c4a2', '#c8c2b6', '#e9e0cc', '#cbb594'];
const ROOF_COLS = ['#a44a32', '#9a3f2c', '#b05a3a', '#8e4a36', '#7a5a4a'];

function villageHouse(ctx, x, z, w, d, rot, o = {}) {
  const { rnd, scene, buildings } = ctx;
  const p = new Parts();
  const c = o.color || VILLAGE_COLS[Math.floor(rnd() * VILLAGE_COLS.length)];
  const h = o.h || (rnd() < 0.4 ? 5.6 : 3.2) + rnd() * 0.4;
  const burnt = o.burnt;
  p.add(box(w, h, d, { y: h / 2 }), burnt ? '#6e675d' : c);
  p.add(box(w + 0.1, 0.5, d + 0.1, { y: 0.25 }), '#8f8a80'); // stone footing
  const doorX = (rnd() - 0.5) * (w - 2);
  p.add(box(1, 2, 0.06, { x: doorX, y: 1, z: d / 2 + 0.02 }), burnt ? '#1c1814' : '#5a3e28');
  // the plan of it, for physics.js to build it from parts when it's hit
  const plan = { roofY: h, parapet: 0, storeys: h > 5 ? 2 : 1, roof: null, door: { a: doorX, w: 1, h: 2 }, wins: [], doorCol: burnt ? '#1c1814' : '#5a3e28' };
  for (let fl = 0; fl < (h > 5 ? 2 : 1); fl++) for (let k = 0; k < Math.max(1, Math.floor(w / 2.8)); k++) for (const s of [1, -1]) {
    p.add(box(0.8, 0.9, 0.06, { x: -w / 2 + 1.3 + k * 2.8, y: 1.6 + fl * 2.6, z: s * (d / 2 + 0.02) }), burnt ? '#141210' : '#3a4450');
    plan.wins.push({ side: s > 0 ? '+z' : '-z', a: -w / 2 + 1.3 + k * 2.8, y: 1.6 + fl * 2.6, w: 0.8, h: 0.9, empty: burnt });
  }
  if (!burnt) {
    const rh = 1.6 + d * 0.12, rc = o.roof || ROOF_COLS[Math.floor(rnd() * ROOF_COLS.length)];
    Object.assign(plan, { roof: 'gable', rh, roofCol: rc, eave: 0.4, ridge: w + 0.5 });
    p.add(profile([[-d / 2 - 0.4, 0], [d / 2 + 0.4, 0], [0, rh]], w + 0.5, { y: h }), rc);
    if (rnd() < 0.6) p.add(box(0.5, 1.2, 0.5, { x: w * 0.25, y: h + rh * 0.6, z: d * 0.15 }), '#8a7a6a'); // chimney
  } else for (let k = 0; k < 4; k++) p.add(box(0.15, 0.15, d * 0.9, { x: (rnd() - 0.5) * w, y: h - 0.2, rx: (rnd() - 0.5) * 0.5 }), '#2a221c'); // charred beams
  const m = p.mesh(PAINT);
  const y = groundHeight(x, z) - 0.3;
  m.position.set(x, y, z); m.rotation.y = rot;
  m.receiveShadow = ctx.shadows; m.castShadow = ctx.shadows;
  scene.add(m);
  const b = { x, z, hw: w / 2, hd: d / 2, rot, h, hp: 800 + w * d * h * 2, mesh: m, alive: true, y, color: burnt ? '#6e675d' : c, brick: true, tower: o.tower, plan };
  buildings.push(b);
  if (burnt) ctx.fires.push({ x, y: y + h * 0.5, z, size: 0.5, smoke: 'grey' });
  return b;
}

export function buildVillage(ctx) {
  const { rnd, roadDist, scene } = ctx;
  const v = FLATS[0];
  let n = 0;
  for (let t = 0; t < 400 && n < 34; t++) {
    const a = rnd() * Math.PI * 2, d = 18 + Math.sqrt(rnd()) * (v.r - 10);
    const x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d;
    if (roadDist(x, z) < 11 || ctx.hit(x, z, 6) || Math.abs(x - riverX(z)) < 30) continue;
    const w = 7 + rnd() * 4, dd = 6 + rnd() * 3;
    villageHouse(ctx, x, z, w, dd, Math.atan2(v.x - x, v.z - z) + (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.3, { burnt: rnd() < 0.15 });
    n++;
  }
  // the church and its tower
  {
    const cx = v.x + 10, cz = v.z + 10;
    villageHouse(ctx, cx, cz, 9, 16, 0.2, { h: 7, color: '#ece6d6', roof: '#6a6460' });
    const p = new Parts();
    p.add(box(4, 17, 4, { y: 8.5 }), '#e4ddcc');
    p.add(profile([[-2.3, 0], [2.3, 0], [0, 4]], 4.6, { y: 17 }), '#5a5652');
    p.add(box(1.2, 2, 0.06, { y: 14, z: 2.02 }), '#2a2620');
    const m = p.mesh(PAINT);
    const tx = cx + Math.sin(0.2) * -10, tz = cz + Math.cos(0.2) * -10;
    const y = groundHeight(tx, tz) - 0.3;
    m.position.set(tx, y, tz); m.rotation.y = 0.2;
    scene.add(m);
    ctx.buildings.push({ x: tx, z: tz, hw: 2, hd: 2, rot: 0.2, h: 17, hp: 900, mesh: m, alive: true, y, color: '#e4ddcc', tower: true, brick: true });
  }
  // farms up and down the valley, and the one at its head
  for (const f of FLATS.slice(3)) for (let k = 0; k < 5; k++) {
    const x = f.x + (rnd() - 0.5) * f.r * 1.4, z = f.z + (rnd() - 0.5) * f.r * 1.4;
    if (roadDist(x, z) > 9 && !ctx.hit(x, z, 6)) villageHouse(ctx, x, z, 8 + rnd() * 5, 6 + rnd() * 3, rnd() * 3, { color: k > 2 ? '#7a5e44' : undefined, roof: k > 2 ? '#5a4a3c' : undefined });
  }
  for (let t = 0, m = 0; t < 200 && m < 16; t++) {
    const z = -900 + rnd() * 1900, x = riverX(z) + (rnd() < 0.5 ? -1 : 1) * (60 + rnd() * 160);
    if (roadDist(x, z) < 10 || ctx.hit(x, z, 8) || Math.abs(x) > 700) continue;
    villageHouse(ctx, x, z, 7 + rnd() * 3, 6 + rnd() * 2, rnd() * 3, { burnt: rnd() < 0.25 }); m++;
  }
  // haystacks
  const hay = new Parts();
  hay.add(new THREE.ConeGeometry(1.6, 3.2, 7).translate(0, 1.6, 0), '#b8a05a');
  ctx.decor(hay.geometry(), 60, () => { const z = -1000 + rnd() * 2000, x = riverX(z) + (rnd() - 0.5) * 500; return roadDist(x, z) > 8 && !ctx.hit(x, z, 4) && { x, z, s: 0.8 + rnd() * 0.4 }; });
}

/** Pines on the slopes, broadleaf trees down in the valley (both behave like the palms: felled,
 *  blown over, burnt), green scrub and grey rock. */
export function forest(ctx) {
  const { rnd, roadDist, scatter, quality } = ctx;
  const styled = (parts, style) => Object.assign(parts.geometry(), { userData: { style } });
  const pine = new Parts();
  pine.add(cyl(0.18, 0.26, 3, 6, 'y', { y: 1.5 }), '#5a4636');
  for (let k = 0; k < 3; k++) pine.add(new THREE.ConeGeometry(2.4 - k * 0.6, 3.2, 7).translate(0, 3 + k * 2, 0), k % 2 ? '#2f4a30' : '#36553a');
  const k = quality === 'low' ? 0.55 : 1;
  scatter('palm', styled(pine, 'pine'), Math.round(1600 * k), () => {
    const x = (rnd() - 0.5) * 2900, z = (rnd() - 0.5) * 2900;
    const y = groundHeight(x, z);
    if (y < 14 + rnd() * 20 || roadDist(x, z) < 9 || ctx.hit(x, z, 6) || Math.hypot(x - FLATS[0].x, z - FLATS[0].z) < FLATS[0].r) return null;
    return { x, z, s: 0.8 + rnd() * 0.6 };
  }, 0.5);
  const tree = new Parts();
  tree.add(cyl(0.2, 0.3, 3.4, 6, 'y', { y: 1.7 }), '#5e4a38');
  tree.add(new THREE.IcosahedronGeometry(2.6, 0).scale(1, 0.85, 1).translate(0, 4.6, 0), '#4f6a34');
  tree.add(new THREE.IcosahedronGeometry(1.7, 0).translate(1.2, 5.6, 0.6), '#5a7a3c');
  scatter('palm', styled(tree, 'broad'), Math.round(260 * k), () => {
    const z = (rnd() - 0.5) * 2800, x = riverX(z) + (rnd() - 0.5) * 520;
    if (roadDist(x, z) < 9 || ctx.hit(x, z, 6) || Math.abs(x - riverX(z)) < 22) return null;
    return { x, z, s: 0.8 + rnd() * 0.5 };
  }, 0.5);
  // woods: thick stands of pine and beech on the hillsides and down the side valleys, with clearings
  const woods = [];
  for (let t = 0; t < 400 && woods.length < 46; t++) {
    const x = (rnd() - 0.5) * 2700, z = (rnd() - 0.5) * 2700;
    if (groundHeight(x, z) < 8 || Math.abs(x - riverX(z)) < 60 || roadDist(x, z) < 40 || FLATS.some((f) => Math.hypot(x - f.x, z - f.z) < f.r + 50)) continue;
    woods.push({ x, z, r: 30 + rnd() * 55, pine: rnd() });
  }
  const inWood = (pine) => {
    const w = woods[Math.floor(rnd() * woods.length)], a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * w.r;
    const x = w.x + Math.cos(a) * d, z = w.z + Math.sin(a) * d;
    if ((rnd() < w.pine) !== pine || roadDist(x, z) < 9 || ctx.hit(x, z, 4) || FLATS.some((f) => Math.hypot(x - f.x, z - f.z) < f.r + 10)) return null;
    return { x, z, s: 0.75 + rnd() * 0.6 };
  };
  if (woods.length) {
    scatter('palm', styled(pine, 'pine'), Math.round(1100 * k), () => inWood(true), 0.5);
    scatter('palm', styled(tree, 'broad'), Math.round(900 * k), () => inWood(false), 0.5);
  }
  const bush = new Parts();
  bush.add(new THREE.IcosahedronGeometry(0.9, 0).scale(1, 0.7, 1).translate(0, 0.5, 0), '#4f6a34');
  bush.add(new THREE.IcosahedronGeometry(0.6, 0).translate(0.5, 0.45, 0.3), '#5c7a3e');
  scatter('bush', bush.geometry(), Math.round(700 * k), () => {
    const x = (rnd() - 0.5) * 2800, z = (rnd() - 0.5) * 2800;
    return roadDist(x, z) > 8 && !ctx.hit(x, z, 3) && { x, z, s: 0.6 + rnd() * 1.1 };
  }, 0.9);
  const rock = new Parts();
  rock.add(new THREE.DodecahedronGeometry(1, 0).scale(1.3, 0.7, 1), '#8c8a80');
  scatter('rock', rock.geometry(), Math.round(260 * k), () => {
    const x = (rnd() - 0.5) * 2800, z = (rnd() - 0.5) * 2800;
    return roadDist(x, z) > 10 && !ctx.hit(x, z, 4) && { x, z, s: 0.5 + rnd() * 1.6 };
  }, 0, 1.4);
}

/** The river down the Balkan valley: a ribbon of water in its channel. */
export { riverLevel, RIVER_HALF } from './terrain.js';

export function river(scene) {
  // each reach coloured by how deep it runs: dark green-blue in the channel, paler and browner
  // over a ford's gravel, so the crossings can be picked out
  const pos = [], col = [];
  const STEP = 20, W = RIVER_HALF;
  const deep = new THREE.Color('#44676f'), shallow = new THREE.Color('#6f8f8a'), c = new THREE.Color();
  for (let z = -1550; z < 1550; z += STEP) {
    const x0 = riverX(z), x1 = riverX(z + STEP), y = riverLevel(z + 1);
    pos.push(x0 - W, y, z, x1 - W, y, z + STEP, x1 + W, y, z + STEP, x0 - W, y, z, x1 + W, y, z + STEP, x0 + W, y, z);
    const zm = z + STEP / 2, depth = y - groundHeight(riverX(zm), zm);
    c.copy(shallow).lerp(deep, Math.max(0, Math.min(1, (depth - 0.5) / 0.8)));
    for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.88 }));
  scene.add(m);
  return m;
}

/** The lakes' water: a disc each at its level. */
export function lakes(scene) {
  const out = [];
  for (const L of LAKES) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#46707a', transparent: true, opacity: 0.9 }));
    m.scale.set(L.rx, 1, L.rz); m.rotation.y = L.rot; m.position.set(L.x, L.level, L.z);
    scene.add(m); out.push(m);
  }
  return out;
}

/** The stone bridges over the river (terrain.js BRIDGES): three arches on two piers, the deck
 *  level over the water and ramping down to the banks either side, a parapet each side and the
 *  road's setts on top. Its elevation is drawn as one outline, holed for the arches, and
 *  extruded across the bridge's width. */
export function bridgeModels(scene) {
  const cap = new THREE.MeshLambertMaterial({ color: '#cbc3b0', flatShading: true });
  const setts = new THREE.MeshLambertMaterial({ color: '#57534c', flatShading: true });
  const out = [];
  bridges().forEach((b, bi) => {
    const at = (s) => ({ x: b.x + b.dx * s, z: b.z0 + b.dz * s });
    const ground = (s) => { const p = at(s); return gridHeight(p.x, p.z); };
    // how far the ramps run before they meet the ground, each way
    const end = (sg) => { let s = b.half; while (s < b.half + 70 && deckAt(b, sg * s) > ground(sg * s) - 0.2) s += 1; return sg * s; };
    const s0 = end(-1), s1 = end(1);
    const L = riverLevel(b.z), span = RIVER_HALF + 2;
    let bed = Infinity;
    for (let s = -span; s <= span; s += 2) bed = Math.min(bed, ground(s));
    const foot = (s) => (Math.abs(s) < span + 2 ? Math.min(ground(s), bed) - 0.8 : ground(s) - 0.8);
    const crown = b.top - 1.4, spring = L + 0.4;
    const g = new THREE.Group();
    // built in sections, so that a span can be knocked down on its own (bridgefx.js): the ramps
    // either end, and the three spans over the water, split at the middle of each pier
    const cuts = [s0, -span - 1.5, -span / 3, span / 3, span + 1.5, s1];
    const sections = [];
    for (let k = 0; k < cuts.length - 1; k++) {
      const sa = cuts[k], sb = cuts[k + 1], top = [];
      for (let s = sa; s < sb - 0.01; s += 2) top.push(s);
      top.push(sb);
      const sh = new THREE.Shape();
      sh.moveTo(sa, foot(sa));
      for (const s of top) sh.lineTo(s, deckAt(b, s));
      for (let i = top.length - 1; i >= 0; i--) sh.lineTo(top[i], foot(top[i]));
      // the arch (or none, on the ramps) under this section
      for (const [a, c] of bridgeArches()) {
        if (a < sa - 0.01 || c > sb + 0.01) continue;
        const hole = new THREE.Path(), w = (c - a) / 2, m = (a + c) / 2;
        hole.moveTo(a, bed - 0.4); hole.lineTo(c, bed - 0.4); hole.lineTo(c, spring);
        for (let i = 1; i < 10; i++) { const th = (i / 10) * Math.PI; hole.lineTo(m + Math.cos(th) * w, spring + Math.sin(th) * (crown - spring)); }
        hole.lineTo(a, spring); hole.closePath();
        sh.holes.push(hole);
      }
      const stone = new THREE.MeshLambertMaterial({ color: '#a29b8c', flatShading: true });
      const sec = new THREE.Group();
      sec.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: b.width, bevelEnabled: false }).translate(0, 0, -b.width / 2), stone));
      const band = (lo, hi, depth, z, mat, along) => {
        const p = new THREE.Shape();
        p.moveTo(along[0], deckAt(b, along[0]) + lo);
        for (const s of along) p.lineTo(s, deckAt(b, s) + hi);
        for (let i = along.length - 1; i >= 0; i--) p.lineTo(along[i], deckAt(b, along[i]) + lo);
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth, bevelEnabled: false }).translate(0, 0, z), mat);
        sec.add(m);
        return m;
      };
      // the parapets, along the level deck over the river (the ramps are open: mind the edges)
      const la = Math.max(sa, -b.half), lb = Math.min(sb, b.half), parapets = [];
      if (lb - la > 0.5) {
        const level = [];
        for (let s = la; s < lb - 0.01; s += 2) level.push(s);
        level.push(lb);
        parapets.push(band(-0.1, PARAPET.h, PARAPET.w, b.width / 2 - PARAPET.w, cap, level));
        parapets.push(band(-0.1, PARAPET.h, PARAPET.w, -b.width / 2, cap, level));
      }
      band(-0.05, 0.04, b.width - 0.4, -b.width / 2 + 0.2, setts, top);
      for (const m of sec.children) { m.castShadow = true; m.receiveShadow = true; }
      g.add(sec);
      sections.push({ bridge: bi, a: sa, c: sb, group: sec, stone, parapets, span: k >= 1 && k <= 3, bed, deck: deckAt(b, (sa + sb) / 2) });
    }
    // the axis (dx, dz) along the shape's x, the width across: x → axis, z → its left
    g.rotation.y = Math.atan2(-b.dz, b.dx);
    g.position.set(b.x, 0, b.z0);
    scene.add(g);
    out.push({ b, group: g, sections, water: L });
  });
  return out;
}

/** The streams down the side valleys (terrain.js streamPaths): a ribbon of water laid on the
 *  ground, narrow at the spring and wider where it meets the river, with stones and reeds along
 *  its banks. */
export function streams(ctx) {
  const { scene, rnd, decor } = ctx, pos = [];
  const paths = streamPaths();
  for (const pts of paths) {
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const w = (0.6 + 1.6 * (i / n)) * (1 + 0.15 * Math.sin(i * 0.7)), w1 = (0.6 + 1.6 * ((i + 1) / n)) * (1 + 0.15 * Math.sin((i + 1) * 0.7));
      const edge = (k, ww) => {
        const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
        const nx = dz / l * ww, nz = -dx / l * ww, p = pts[k];
        return [[p.x + nx, groundHeight(p.x + nx, p.z + nz) + 0.22, p.z + nz], [p.x - nx, groundHeight(p.x - nx, p.z - nz) + 0.22, p.z - nz]];
      };
      const [a0, b0] = edge(i, w), [a1, b1] = edge(i + 1, w1);
      pos.push(...a0, ...b0, ...a1, ...b0, ...b1, ...a1);
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#557b84', transparent: true, opacity: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  scene.add(m);
  // along the banks: stones, and reeds and rushes where it runs slower
  const along = () => { const pts = paths[Math.floor(rnd() * paths.length)], k = Math.floor(rnd() * pts.length), p = pts[k], a = rnd() * Math.PI * 2, r = 0.8 + rnd() * 2.4; return { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, k: k / pts.length }; };
  const stone = new Parts();
  stone.add(new THREE.DodecahedronGeometry(0.35, 0).scale(1.3, 0.6, 1), '#8f8d86');
  decor(stone.geometry(), 600, () => { const p = along(); return { x: p.x, z: p.z, s: 0.5 + rnd() * 1.2, color: rnd() < 0.5 ? '#8f8d86' : '#a4a198' }; });
  const reed = new Parts();
  for (let k = 0; k < 5; k++) reed.add(new THREE.ConeGeometry(0.06, 1.1 + k * 0.12, 3).translate(Math.cos(k * 1.3) * 0.18, 0.55 + k * 0.06, Math.sin(k * 1.3) * 0.18), k % 2 ? '#6d7f45' : '#7d8c50');
  decor(reed.geometry(), 500, () => { const p = along(); return p.k > 0.35 && { x: p.x, z: p.z, s: 0.7 + rnd() * 0.6 }; });
  return m;
}

/** Is (x, z) within r of a stream? (to keep trees and houses out of it) */
export function nearStream(x, z, r) {
  for (const pts of streamPaths()) {
    for (let i = 0; i < pts.length; i += 2) if (Math.abs(pts[i].x - x) < r + 6 && Math.abs(pts[i].z - z) < r + 6 && Math.hypot(pts[i].x - x, pts[i].z - z) < r + 3) return true;
  }
  return false;
}

/** The sea off the city's shore. */
export function sea(scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3400, 1100).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3f7c91' }));
  m.position.set(0, -0.4, -1250);
  scene.add(m);
  return m;
}
