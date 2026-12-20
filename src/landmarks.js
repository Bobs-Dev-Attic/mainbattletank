// The big buildings of a city: Mogadishu's stadium at the end of the airfield road (where the
// column runs to on 4 October), a downtown of concrete office blocks and hotels round the central
// crossroads, and a multi-storey car park among them. Each is a building like the houses
// (world.js: it takes holes, scorches, crumbles and falls), only much bigger and tougher; the
// stadium is a ring of stands, each its own building, with a gap where the road comes in.
import * as THREE from 'three';
import { Parts, PAINT, box, cyl, profile } from './geom.js';
import { groundHeight, FLATS } from './terrain.js';
import { sectionGeometry } from './bigbreak.js';

const CONCRETE = ['#cfc7b8', '#bfb6a6', '#d8d0c0', '#c4b9a2', '#b8b2a6', '#d6cbb2'];
const GLASS = ['#2c3a44', '#30363a', '#2a2622', '#3b4a52'];

/** A rectangle kept for a big building: the houses keep out of it. */
const keep = (x, z, hw, hd, rot, pad = 6) => ({ x, z, hw: hw + pad, hd: hd + pad, rot });

/** Is (x, z) inside one of the kept rectangles (expanded by r)? */
export function kept(list, x, z, r = 0) {
  for (const k of list) {
    const dx = x - k.x, dz = z - k.z, c = Math.cos(k.rot), s = Math.sin(k.rot);
    if (Math.abs(dx * c - dz * s) < k.hw + r && Math.abs(dx * s + dz * c) < k.hd + r) return true;
  }
  return false;
}

/** The stands round an oval pitch (semi-axes a, b to the stands' middle): n segments, the one
 *  nearest the bearing `gate` left out for the way in. [{ x, z, rot, len, phi }] */
export function standRing(cx, cz, a, b, n, gate) {
  const out = [];
  let skip = 0, best = Infinity;
  for (let i = 0; i < n; i++) {
    const phi = (i / n) * Math.PI * 2;
    const d = Math.abs(Math.atan2(Math.sin(phi - gate), Math.cos(phi - gate)));
    if (d < best) { best = d; skip = i; }
  }
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    const phi = (i / n) * Math.PI * 2;
    const x = cx + Math.cos(phi) * a, z = cz + Math.sin(phi) * b;
    // outward: the ellipse's normal; along: the arc to the next segment
    const nx = Math.cos(phi) / a, nz = Math.sin(phi) / b;
    const p2 = (((i + 1) / n) * Math.PI * 2);
    const len = Math.hypot(Math.cos(p2) * a - Math.cos(phi) * a, Math.sin(p2) * b - Math.sin(phi) * b);
    out.push({ x, z, rot: Math.atan2(nx, nz), len, phi });
  }
  return out;
}

/** How many storeys, and how tall, an office block is (3.4 m a storey, a taller ground floor). */
export const blockHeight = (storeys) => 4.4 + (storeys - 1) * 3.4;

/** A big building built as sections (bigbreak.js): one mesh, each section a run of it. */
function addSectioned(ctx, list, b) {
  const g = sectionGeometry(list);
  const m = new THREE.Mesh(g, PAINT);
  const hp = list.reduce((t, sc) => t + (sc.base ? 0 : sc.hp), 0);
  addBuilding(ctx, m, { ...b, hp, sections: list, h0: b.h });
  const B = ctx.buildings[ctx.buildings.length - 1];
  B.orig = g.attributes.position.array.slice();
  for (const sc of list) if (sc.base) sc.state = 'base';
}

/** The bays across a width: [x0, x1] pairs about the middle. */
const bays = (w, n) => Array.from({ length: n }, (_, i) => [-w / 2 + (w * i) / n, -w / 2 + (w * (i + 1)) / n]);

function addBuilding(ctx, m, b) {
  m.position.set(b.x, b.y, b.z);
  m.rotation.y = b.rot;
  m.castShadow = ctx.shadows; m.receiveShadow = ctx.shadows;
  ctx.scene.add(m);
  ctx.buildings.push({ alive: true, big: true, mesh: m, ...b });
}

// ---- the stadium ----

function stadium(ctx, cx, cz, gate) {
  const A = 72, B = 56, DEPTH = 15, H = 13;
  const ring = standRing(cx, cz, A, B, 22, gate);
  const y0 = groundHeight(cx, cz) - 0.3;
  // the main stand (the one facing the gate) has a roof over it
  // where the terraces are split, lower tier from upper: halfway back, at the height they reach there
  const ym = 1.4 + (DEPTH / 2) / (DEPTH - 1) * (H - 2.4);
  for (const s of ring) {
    const L = s.len + 0.6;
    const main = Math.abs(Math.atan2(Math.sin(s.phi - gate - Math.PI), Math.cos(s.phi - gate - Math.PI))) < 0.7;
    const list = [];
    for (const [i, [x0, x1]] of bays(L, 2).entries()) {
      const bl = x1 - x0, cx = (x0 + x1) / 2;
      // the lower tier: the front terraces and the concrete under the upper ones
      const lo = new Parts();
      lo.add(profile([[-DEPTH / 2, 0], [-DEPTH / 2, 1.4], [0, ym], [DEPTH / 2, ym], [DEPTH / 2, 0]], bl, { x: cx }), '#a49c8e');
      // the outside: a concrete wall with a stairway's opening
      lo.add(box(bl, 2.2, 0.3, { x: cx, y: 1.1, z: DEPTH / 2 + 0.15 }), '#8c8476');
      lo.add(box(2, 2, 0.06, { x: cx, y: 1, z: DEPTH / 2 + 0.32 }), '#2a2420');
      // the upper tier, and the roof over the main stand
      const up = new Parts();
      up.add(profile([[0, ym], [DEPTH / 2 - 1, H - 1], [DEPTH / 2, H], [DEPTH / 2, ym]], bl, { x: cx }), '#a49c8e');
      // the seats: faded painted bands down the terraces
      for (let k = 0; k < 4; k++) {
        const t = 0.15 + k * 0.22, z = -DEPTH / 2 + t * (DEPTH - 1), y = 1.4 + t * (H - 2.4);
        (z < 0 ? lo : up).add(box(bl, 0.12, 1.2, { x: cx, y: y + 0.35, z, rx: -0.75 }), k % 2 ? '#5a7a9a' : '#7a8f9e');
      }
      if (main) {
        up.add(box(bl, 0.4, DEPTH + 3, { x: cx, y: H + 4.5, z: -1.5, rx: -0.06 }), '#8a8a86');
        up.add(box(0.5, 5, 0.5, { x: i ? x1 - 1 : x0 + 1, y: H + 2, z: DEPTH / 2 - 0.5 }), '#6a6a66');
      }
      list.push({ i, j: 0, x0, x1, z0: -DEPTH / 2, z1: DEPTH / 2, y0: 0, y1: ym, hp: 1500, kind: 'stand', parts: lo });
      list.push({ i, j: 1, x0, x1, z0: 0, z1: DEPTH / 2, y0: ym, y1: main ? H + 4.7 : H, hp: 1300, kind: main ? 'standRoof' : 'stand', parts: up });
    }
    const y = groundHeight(s.x, s.z) - 0.3;
    addSectioned(ctx, list, { x: s.x, z: s.z, hw: L / 2, hd: DEPTH / 2, rot: s.rot, h: main ? H + 4.5 : H, hp: 5600, y, color: '#a49c8e', stand: true });
  }
  // the floodlight towers, outside the four corners
  // (clear of the way in: either side of it, and either side of the far end)
  for (const phi of [gate + 0.95, gate - 0.95, gate + Math.PI + 0.85, gate + Math.PI - 0.85]) {
    const x = cx + Math.cos(phi) * (A + 16), z = cz + Math.sin(phi) * (B + 16);
    const p = new Parts();
    p.add(cyl(0.7, 1.1, 34, 6, 'y', { y: 17 }), '#8d8a80');
    p.add(box(6, 3.2, 0.6, { y: 35, rx: -0.3 }), '#5a5a58');
    for (let i = 0; i < 6; i++) p.add(box(0.7, 0.7, 0.1, { x: -2.2 + (i % 3) * 2.2, y: 34.2 + Math.floor(i / 3) * 1.4, z: 0.36, rx: -0.3 }), '#e8e4d0');
    const y = groundHeight(x, z) - 0.2;
    addBuilding(ctx, p.mesh(PAINT), { x, z, hw: 1.4, hd: 1.4, rot: Math.atan2(cx - x, cz - z), h: 36, hp: 900, y, color: '#8d8a80', tower: true });
  }
  // the pitch: worn grass and sand, the lines long gone
  const pitch = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(A - 8, 1, B - 8), new THREE.MeshLambertMaterial({ color: '#8f9058' }));
  pitch.position.set(cx, y0 + 0.36, cz);
  pitch.receiveShadow = ctx.shadows;
  ctx.scene.add(pitch);
  return [keep(cx, cz, A + DEPTH / 2 + 18, B + DEPTH / 2 + 18, 0, 4)];
}

// ---- office blocks and hotels ----

function officeBlock(ctx, x, z, rot, w, d, storeys) {
  const rnd = ctx.rnd, h = blockHeight(storeys);
  const col = CONCRETE[Math.floor(rnd() * CONCRETE.length)], glass = GLASS[Math.floor(rnd() * GLASS.length)];
  const dark = new THREE.Color(col).offsetHSL(0, 0, -0.12), light = new THREE.Color(col).offsetHSL(0, 0, 0.04);
  // decided once for the whole block: which storeys are burnt out, what's on the roof, old holes
  const burnt = Array.from({ length: storeys }, () => rnd() < 0.12);
  const soot = burnt.map(() => (rnd() - 0.5) * w * 0.5);
  const motor = { x: w * 0.2, w: Math.min(6, w * 0.3), d: Math.min(5, d * 0.3) };
  const tanks = [0, 1].map((k) => -w * 0.25 + k * 2);
  const aerial = rnd() < 0.6;
  const scars = [];
  for (let k = 0; k < 3; k++) if (rnd() < 0.5) scars.push({ x: (rnd() - 0.5) * (w - 3), y: 6 + rnd() * (h - 9), z: (rnd() < 0.5 ? 1 : -1) * (d / 2 + 0.02) });
  // the sections: bays of about 8 m, two storeys to a level (the ground floor's level the tallest)
  const nb = Math.max(2, Math.min(4, Math.round(w / 8)));
  const levels = [];
  for (let k = 0; k < storeys; k += 2) levels.push([k ? blockHeight(k) : 0, blockHeight(Math.min(storeys, k + 2))]);
  const list = [];
  const inBay = (px, x0, x1) => px >= x0 && px < x1;
  for (const [i, [x0, x1]] of bays(w, nb).entries()) {
    const bw = x1 - x0, cx = (x0 + x1) / 2, edge0 = i === 0 ? 0.15 : 0, edge1 = i === nb - 1 ? 0.15 : 0;
    levels.forEach(([y0, y1], j) => {
      const p = new Parts(), top = j === levels.length - 1;
      p.add(box(bw, y1 - y0, d, { x: cx, y: (y0 + y1) / 2 }), col);
      // a darker, recessed ground floor (shopfronts, the entrance), a canopy over the door
      if (y0 < 4.2) {
        const t = Math.min(4.2, y1);
        p.add(box(bw + 0.1, t - y0, d + 0.1, { x: cx, y: (y0 + t) / 2 }), dark);
        if (inBay(0, x0, x1)) { p.add(box(6, 0.3, 2.4, { y: 3.6, z: d / 2 + 1.2 }), '#6a6258'); p.add(box(3.2, 2.8, 0.1, { y: 1.4, z: d / 2 + 0.06 }), '#1c1a18'); }
      }
      // the window bands, one to a storey; some burnt out and blackened
      for (let k = 1; k < storeys; k++) {
        const y = 4.4 + (k - 1) * 3.4 + 1.6;
        if (y < y0 || y >= y1) continue;
        p.add(box(bw + 0.06, 1.3, d + 0.06, { x: cx, y }), burnt[k] ? '#141210' : glass);
        const sx = soot[k];
        if (burnt[k] && inBay(sx, x0, x1)) p.add(box(Math.min(w * 0.4, bw), 1.6, d + 0.1, { x: Math.max(x0 + w * 0.2, Math.min(x1 - w * 0.2, sx)), y: y + 1.4 }), '#3a3430');
      }
      for (const sc of scars) if (inBay(sc.x, x0, x1) && sc.y >= y0 && sc.y < y1) p.add(box(1.8, 1.4, 0.2, { x: sc.x, y: sc.y, z: sc.z }), '#1a1714');
      if (top) {
        // the roof: a parapet, the lift motor room, water tanks, an aerial
        p.add(box(bw + edge0 + edge1, 0.8, d + 0.3, { x: cx + (edge1 - edge0) / 2, y: h + 0.4 }), light);
        p.add(box(bw - (i === 0 ? 0.3 : 0) - (i === nb - 1 ? 0.3 : 0), 0.1, d - 0.6, { x: cx, y: h + 0.1 }), '#77706a');
        if (inBay(motor.x, x0, x1)) p.add(box(motor.w, 2.6, motor.d, { x: motor.x, y: h + 1.3 }), col);
        for (const tx of tanks) if (inBay(tx, x0, x1)) p.add(cyl(0.8, 0.8, 1.6, 8, 'y', { x: tx, y: h + 0.8, z: -d * 0.25 }), '#d8d8d0');
        if (aerial && inBay(-w * 0.3, x0, x1)) p.add(cyl(0.08, 0.12, 9, 4, 'y', { x: -w * 0.3, y: h + 4.5, z: d * 0.3 }), '#555');
      }
      list.push({ i, j, x0, x1, z0: -d / 2, z1: d / 2, y0, y1, kind: top ? 'officeTop' : 'office', parts: p });
    });
  }
  const hp = 4000 + w * d * h * 1.2;
  for (const sc of list) sc.hp = hp / list.length;
  const y = groundHeight(x, z) - 0.3;
  addSectioned(ctx, list, { x, z, hw: w / 2, hd: d / 2, rot, h, hp, y, color: col, office: true });
}

function carPark(ctx, x, z, rot) {
  const rnd = ctx.rnd, W = 40, D = 28, DECKS = 4, STEP = 3.1, h = DECKS * STEP + 1, NB = 4;
  const CARS = ['#4a4440', '#6a5a4a', '#3a4a5a', '#7a2a22'];
  // the cars left behind on each deck, stripped
  const cars = [];
  for (let k = 0; k < DECKS; k++) for (let i = 0; i < 4; i++) if (rnd() < 0.6) cars.push({ k, x: (rnd() - 0.5) * (W - 8), z: (rnd() < 0.5 ? -1 : 1) * (D / 2 - 4), c: CARS[i % 4] });
  const list = [];
  // what never comes down: the ground slab, the ramp, the cars on the ground floor
  const base = new Parts();
  base.add(box(W, 0.35, D, { y: 0.18 }), '#7a756c');
  base.add(box(6, 0.3, 16, { x: W / 2 + 3.2, y: STEP / 2, z: 0, rx: Math.atan2(STEP, 16) }), '#8f8a80');
  for (const c of cars) if (!c.k) base.add(box(1.8, 1.1, 4.2, { x: c.x, y: 0.9, z: c.z }), c.c);
  list.push({ base: true, i: -1, j: -1, x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2, y0: 0, y1: 0.4, hp: Infinity, parts: base });
  // the decks: each bay of each deck a section, its columns and the slab they hold up
  for (const [i, [x0, x1]] of bays(W, NB).entries()) {
    const bw = x1 - x0, cx = (x0 + x1) / 2;
    for (let k = 0; k < DECKS; k++) {
      const p = new Parts(), y = k * STEP, top = (k + 1) * STEP;
      for (let px = -W / 2 + 2; px <= W / 2 - 2; px += 9) if (px >= x0 && px < x1) for (const pz of [-D / 2 + 1.5, 0, D / 2 - 1.5]) p.add(box(0.6, STEP, 0.6, { x: px, y: y + STEP / 2, z: pz }), '#a8a296');
      p.add(box(bw, 0.35, D, { x: cx, y: top + 0.18 }), '#9a958c');
      // the barrier walls round the deck
      for (const sz of [1, -1]) p.add(box(bw, 1, 0.25, { x: cx, y: top + 0.85, z: sz * D / 2 }), '#b4aea2');
      if (i === 0) p.add(box(0.25, 1, D, { x: -W / 2, y: top + 0.85 }), '#b4aea2');
      if (i === NB - 1) p.add(box(0.25, 1, D, { x: W / 2, y: top + 0.85 }), '#b4aea2');
      for (const c of cars) if (c.k === k + 1 && c.x >= x0 && c.x < x1) p.add(box(1.8, 1.1, 4.2, { x: c.x, y: top + 0.9, z: c.z }), c.c);
      list.push({ i, j: k, x0, x1, z0: -D / 2, z1: D / 2, y0: y + 0.35, y1: top + 1.35, hp: 875, kind: 'deck', parts: p });
    }
  }
  // the stair tower at a corner, in two lifts
  const sh = (h + 2) / 2;
  for (let k = 0; k < 2; k++) {
    const p = new Parts();
    p.add(box(5, sh, 5, { x: -W / 2 + 2.5, y: sh * k + sh / 2, z: -D / 2 + 2.5 }), '#c2b8a4');
    list.push({ i: NB, j: k, x0: -W / 2, x1: -W / 2 + 5, z0: -D / 2, z1: -D / 2 + 5, y0: sh * k, y1: sh * (k + 1), hp: 900, kind: 'stair', parts: p });
  }
  const y = groundHeight(x, z) - 0.2;
  addSectioned(ctx, list, { x, z, hw: W / 2 + 6, hd: D / 2, rot, h, hp: 14000, y, color: '#a8a296', garage: true });
  return keep(x, z, W / 2 + 6, D / 2, rot);
}

/** The bearing (radians, atan2(dx, dz)) from (x, z) toward the nearest road. */
function towardRoad(roadDist, x, z) {
  const e = 3, gx = roadDist(x + e, z) - roadDist(x - e, z), gz = roadDist(x, z + e) - roadDist(x, z - e);
  return Math.atan2(-gx, -gz);
}

/** Mogadishu's big buildings. Returns the rectangles the houses must keep out of. */
export function cityLandmarks(ctx) {
  const { rnd, roadDist } = ctx;
  const kept = [];
  // the stadium, where the airfield road ends; its way in faces the road
  const st = FLATS[2];
  if (st) kept.push(...stadium(ctx, st.x, st.z, Math.atan2(220 - st.z, -420 - st.x)));
  // downtown: office blocks and hotels fronting the roads round the central crossroads
  const C = { x: 0, z: -120 };
  const blocks = [];
  const fits = (x, z, hw, hd) => !kept.some((k) => Math.hypot(k.x - x, k.z - z) < Math.max(k.hw, k.hd) + Math.max(hw, hd)) && !blocks.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + Math.max(hw, hd) + 8);
  let tries = 0;
  const want = ctx.quality === 'low' ? 6 : 9;
  // first, the car park (a big footprint, placed while there's room)
  while (tries++ < 200) {
    const a = rnd() * Math.PI * 2, r = 70 + rnd() * 120, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    const rd = roadDist(x, z);
    if (rd < 30 || rd > 42 || z < -540) continue;
    const rot = towardRoad(roadDist, x, z);
    if (!fits(x, z, 26, 14)) continue;
    kept.push(carPark(ctx, x, z, rot));
    blocks.push({ x, z, r: 26 });
    break;
  }
  tries = 0;
  while (blocks.length < want + 1 && tries++ < 600) {
    const a = rnd() * Math.PI * 2, r = 40 + rnd() * 240, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    const w = 16 + rnd() * 12, d = 12 + rnd() * 8;
    const rd = roadDist(x, z);
    // fronting a road: its face a pavement's width back from the road's edge
    if (rd < d / 2 + 9 || rd > d / 2 + 16 || z < -540) continue;
    const rot = towardRoad(roadDist, x, z);
    if (!fits(x, z, w / 2, d / 2)) continue;
    // taller near the crossroads
    const storeys = Math.max(3, Math.round((9 - r / 45) * (0.7 + rnd() * 0.5)));
    officeBlock(ctx, x, z, rot, w, d, storeys);
    blocks.push({ x, z, r: Math.max(w, d) / 2 });
    kept.push(keep(x, z, w / 2, d / 2, rot));
  }
  return kept;
}
