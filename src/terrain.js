// The battlefield's ground: a seeded height function (rolling desert steppe with ridges, wadis
// and a flat valley floor), sampled once into a grid. The drawn mesh is made of that grid's
// triangles, and groundHeight() interpolates the very same triangles, so tracks and wheels sit
// exactly on what you see. Pure: no three.js (unit-tested).

export const WORLD = {
  size: 3200, // metres, square, centred on the origin
  cells: 128, // grid cells per side (25 m: big flat-shaded facets, the low-poly look)
  seed: 7,
};
const N = WORLD.cells + 1;
const CELL = WORLD.size / WORLD.cells;
const HALF = WORLD.size / 2;

function hash(ix, iz, seed) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const smooth = (t) => t * t * (3 - 2 * t);
function vnoise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = smooth(x - ix), fz = smooth(z - iz);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed), c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz;
}
function fbm(x, z, seed, oct) {
  let s = 0, amp = 1, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { s += vnoise(x * f, z * f, seed + o * 17) * amp; tot += amp; amp *= 0.5; f *= 2.03; }
  return s / tot;
}

// ---- the theatres' ground ------------------------------------------------------------------

/** Sand dunes: long crests across the wind, each with a gentle windward slope and a steeper slip
 *  face, bent and broken up by noise, in patches. Gone from the valley floor where the town and the
 *  range are. Crests are 160 m apart and up to 8 m high: easy going for a tank, but they hide one. */
function dunes(x, z, valley) {
  const c = Math.cos(0.5), s = Math.sin(0.5);
  const u = (x * c + z * s) / 160, w = (-x * s + z * c) / 260;
  const f = u + (fbm(x / 300 + 4, z / 300, 31, 2) - 0.5) * 3 + Math.sin(w * 2.1) * 0.8;
  const t = f - Math.floor(f);
  const saw = t < 0.72 ? Math.pow(t / 0.72, 1.3) : 1 - (t - 0.72) / 0.28; // long rise, short fall
  const patch = smooth(Math.min(1, Math.max(0, (fbm(x / 900 + 2, z / 900, 37, 2) - 0.3) / 0.18)));
  return saw * 8 * patch * Math.pow(1 - valley, 1.5);
}

/** The great dunes: seas of sand in the far desert, crests about 520 m apart and up to 24 m high,
 *  on a different heading from the small dunes, with a long gentle windward face and a steep slip
 *  face. Only well off the valley floor. */
function megaDunes(x, z, valley) {
  const c = Math.cos(0.9), s = Math.sin(0.9);
  const u = (x * c + z * s) / 520, w = (-x * s + z * c) / 700;
  const f = u + (fbm(x / 650 + 8, z / 650 + 2, 53, 2) - 0.5) * 2.4 + Math.sin(w * 1.7) * 0.6;
  const t = f - Math.floor(f);
  const saw = t < 0.74 ? Math.pow(t / 0.74, 1.4) : 1 - (t - 0.74) / 0.26;
  const field = smooth(Math.min(1, Math.max(0, (fbm(x / 1400 + 5, z / 1400 - 7, 59, 2) - 0.42) / 0.16)));
  const k = 0.55 + 0.45 * fbm(x / 400, z / 400, 61, 2); // not every crest as tall as the next
  return saw * 24 * field * k * Math.pow(1 - valley, 2.5);
}

// ---- craters: old shell and bomb holes, a bowl with a low rim of thrown earth --------------------

/** The craters of a theatre: { x, z, r } (rim radius in metres, 28 to 58), the same every time. */
function makeCraters(n, spread, keep) {
  let seed = 20231;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const out = [];
  for (let tries = 0; out.length < n && tries < n * 20; tries++) {
    const x = (rnd() - 0.5) * 2 * spread, z = (rnd() - 0.5) * 2 * spread, r = 28 + rnd() * rnd() * 30; // (big ones: the ground is meshed in 25 m cells)
    if (keep(x, z, r)) {
      out.push({ x, z, r });
      // shell holes come in pairs and strings
      if (rnd() < 0.5) out.push({ x: x + (rnd() - 0.5) * r * 3.5, z: z + (rnd() - 0.5) * r * 3.5, r: r * (0.5 + rnd() * 0.3) });
    }
  }
  return out;
}
let CRATERS = [];
/** The crater list for the active theatre. */
export const craters = () => CRATERS;
function craterDelta(x, z) {
  let d = 0;
  for (const c of CRATERS) {
    const dx = x - c.x, dz = z - c.z;
    if (Math.abs(dx) > c.r * 1.9 || Math.abs(dz) > c.r * 1.9) continue;
    const q = Math.hypot(dx, dz) / c.r, depth = c.r * 0.13;
    if (q < 1) d -= depth * (1 - q * q);
    if (q > 0.7 && q < 1.9) d += depth * 0.3 * Math.exp(-(((q - 1.15) / 0.3) ** 2));
  }
  return d;
}

/** The desert: rolling steppe with ridges and wadis, a long flat valley down the middle. */
function desertHeight(x, z) {
  const s = 7;
  const base = (fbm(x / 700, z / 700, s, 4) - 0.5) * 70; // long rolling swells
  const ridge = Math.pow(1 - Math.abs(fbm(x / 420 + 9, z / 420 - 3, s + 5, 3) * 2 - 1), 3) * 32; // sharp crests
  const bumps = (fbm(x / 90, z / 90, s + 11, 2) - 0.5) * 6; // hull-down folds
  // a broad valley floor along the middle, where the town and the range are
  // (long north to south, so tanks can see each other across it at gunnery ranges)
  const v = Math.exp(-((x * 0.0012) ** 2) - ((z * 0.0007) ** 2) * 0.25);
  let h = base + ridge * (1 - v * 0.9) + bumps * (1 - v * 0.6);
  h = h * (1 - v * 0.92) + v * 2;
  return h + dunes(x, z, v) + megaDunes(x, z, v) + edges(x, z, true);
}

/** A coast: a low sandy plain for the city, dunes inland to the north, the sea to the south. */
function coastHeight(x, z) {
  const s = 21;
  const swell = (fbm(x / 500, z / 500, s, 3) - 0.5) * 16;
  const dunes = Math.pow(fbm(x / 160 + 3, z / 160, s + 4, 3), 2) * 14;
  const inland = Math.max(0, (z + 200) / 1400) * 26; // rising toward the north
  let h = 2 + swell * 0.5 + (dunes + swell) * Math.min(1, Math.max(0, (z + 300) / 900)) + inland;
  // the shore: down to the sea floor south of z = -760
  if (z < -700) h = h * Math.max(0, 1 - (-700 - z) / 140) - Math.min(9, (-700 - z) / 22);
  return h + edges(x, z, false);
}

/** Wooded hills: steep ridges either side of a valley, a winding river down it. */
export function riverX(z) { return 70 + Math.sin(z / 380) * 110 + Math.sin(z / 150 + 1) * 25; }
/** Where the river can be forded: gravel bars across it, where the roads cross and a few more
 *  along its course. */
export const FORDS = [-1240, -820, -260, 330, 760, 1320];
/** How much of a ford there is at z: 1 across its middle 30 m or so, fading to 0 about 70 m
 *  either side. */
export function fordAt(z) {
  let f = 0;
  for (const fz of FORDS) f = Math.max(f, Math.min(1, 1.6 * Math.exp(-(((z - fz) / 40) ** 2))));
  return f;
}
/** The valley floor's dip along the river (m), before the channel is cut (riverBed). */
const CHANNEL = 3.4;
/** How deep the river runs, and over a ford's gravel bar (m). */
export const RIVER_DEPTH = 1.4, FORD_DEPTH = 0.4;
/** Half the river's width (m). */
export const RIVER_HALF = 26;
const REACH = 20;
/** The river's water level at z (m): flat 20 m reaches, each a little under the lower of its two
 *  banks, smoothed along the valley. */
export function riverLevel(z) {
  const z0 = Math.floor((z + 1550) / REACH) * REACH - 1550 + REACH / 2;
  let lv = 0;
  for (let k = -2; k <= 2; k++) {
    const zz = z0 + k * 20, x = riverX(zz);
    lv += Math.min(rawHeight(x - 34, zz), rawHeight(x + 34, zz));
  }
  return lv / 5 - 0.7;
}
/** How deep the river is meant to run at z: shallow over the fords. */
export function riverDepth(z) {
  return RIVER_DEPTH - (RIVER_DEPTH - FORD_DEPTH) * fordAt(z);
}
/** The bridges over the river (the Balkans): a stone road bridge of three arches. z: where it
 *  crosses; off: its middle's distance across from the river's line (m); half: the level deck's
 *  half length; width; rise: the deck over the water. Resolved on first use with its centre
 *  (x, z), its axis (dx, dz) square to the river, and the deck's height (top), for the
 *  terrain in use. */
export const BRIDGES = [
  { z: 600, off: 5, half: 30, width: 9, rise: 4.5 }, // north of the checkpoint, on its own road
  { z: -500, off: 0, half: 30, width: 9, rise: 5 }, // to the south, off the main road into the western hills
];
const RAMP = 0.15; // the approaches' slope
function bridgeOf(b) {
  if (b.for !== active) { // the river's level depends on the ground it runs through
    b.for = active;
    const sl = (riverX(b.z + 1) - riverX(b.z - 1)) / 2, l = Math.hypot(1, sl);
    b.dx = 1 / l; b.dz = -sl / l;
    b.x = riverX(b.z) + b.dx * b.off; b.z0 = b.z + b.dz * b.off;
    b.top = riverLevel(b.z) + b.rise;
  }
  return b;
}
export function bridges() { return BRIDGES.map(bridgeOf); }
/** A span knocked down (bridgefx.js): no deck between a and c (s along bridge i) any more. */
export function dropSpan(i, a, c) { (BRIDGES[i].fallen ||= []).push([a, c]); }
/** Every bridge whole again (a new mission). */
export function mendBridges() { for (const B of BRIDGES) B.fallen = []; LAID.length = 0; }
/** Bridges laid by the bridge layer (avlb.js): from (x, z) along (dx, dz) for len m, w wide, its
 *  deck from height y0 at the near end to y1 at the far end. */
export const LAID = [];
export function layBridge(x, z, dx, dz, len, w, y0, y1) { LAID.push({ x, z, dx, dz, len, w, y0, y1 }); }
/** The laid bridge's deck at (x, z), or null: and nothing under it (y well below) is on it. */
export function laidAt(x, z, y) {
  for (const L of LAID) {
    const rx = x - L.x, rz = z - L.z, s = rx * L.dx + rz * L.dz, t = -rx * L.dz + rz * L.dx;
    if (s < 0 || s > L.len || Math.abs(t) > L.w / 2) continue;
    const deck = L.y0 + (L.y1 - L.y0) * (s / L.len) + 0.62;
    if (y !== undefined && y < deck - 1.6) continue;
    return deck;
  }
  return null;
}
/** Along a bridge's axis: s (m from its middle) and t (m across), from a point. */
export function bridgeLocal(b, x, z) {
  const rx = x - b.x, rz = z - b.z0;
  return { s: rx * b.dx + rz * b.dz, t: -rx * b.dz + rz * b.dx };
}
/** The deck's height at s along a bridge: level over the river, sloping down its approaches. */
export function deckAt(b, s) { return b.top - Math.max(0, Math.abs(s) - b.half) * RAMP; }
/** The openings under a bridge, as ranges of s: three arches over the water. Between them stand
 *  the piers, and beyond them the abutments and the earth-filled ramps, all solid. */
export function bridgeArches() {
  const span = RIVER_HALF + 2;
  return [[-span, -span / 3 - 1.5], [-span / 3 + 1.5, span / 3 - 1.5], [span / 3 + 1.5, span]];
}
export const PARAPET = { h: 1.3, w: 0.5 }; // along the level deck over the river; the ramps have none
/** What a bridge is at (x, z), for something at height y (if given): its deck or ramp's height
 *  there, and whether that's along a parapet; or null off the bridge, or if y is down in the
 *  river under an arch, well below the deck. */
export function bridgeAt(x, z, y) {
  for (const B of BRIDGES) {
    const b = bridgeOf(B), { s, t } = bridgeLocal(b, x, z);
    if (Math.abs(t) > b.width / 2 || Math.abs(s) > b.half + 70) continue;
    if (B.fallen && B.fallen.some(([a, c]) => s > a && s < c)) return null; // a gap where a span fell
    const deck = deckAt(b, s);
    if (y !== undefined && y < deck - 1.6 && bridgeArches().some(([a, c]) => s > a && s < c)) return null;
    return { deck, edge: Math.abs(s) <= b.half && Math.abs(t) > b.width / 2 - PARAPET.w };
  }
  return null;
}

/** Cut the channel into the sampled ground: a flat bed at its depth under the water, sloping up
 *  to the banks, which stand clear of the water. */
function riverBed() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF, rd = Math.abs(x - riverX(z));
    if (rd > RIVER_HALF + 14 || Math.abs(z) > 1540) continue;
    const L = riverLevel(z), D = riverDepth(z), k = j * N + i;
    if (rd < RIVER_HALF - 6) grid[k] = L - D;
    else if (rd < RIVER_HALF + 4) grid[k] = L - D * (RIVER_HALF + 4 - rd) / 10;
    else grid[k] = Math.max(grid[k], L + 0.3);
  }
}
function hillsHeight(x, z) {
  const s = 33;
  const base = (fbm(x / 650, z / 650, s, 4) - 0.45) * 150;
  const ridge = Math.pow(1 - Math.abs(fbm(x / 380 + 4, z / 380 - 7, s + 5, 3) * 2 - 1), 2.5) * 70;
  const bumps = (fbm(x / 80, z / 80, s + 11, 2) - 0.5) * 9;
  const v = Math.exp(-((x * 0.0017) ** 2));
  let h = (base + ridge + bumps) * (1 - v * 0.88) + v * 5 + Math.max(0, base) * v * 0.1;
  // the river's channel
  const rd = Math.abs(x - riverX(z));
  h -= Math.exp(-((rd / 16) ** 2)) * CHANNEL;
  // the hills at the map's edge: a broken ridgeline, high and low, not a wall
  return h + edges(x, z, true) * (0.45 + 1.1 * fbm(x / 260 + 9, z / 260 - 3, s + 21, 3));
}

/** The highlands (Afghanistan): a long dry valley between steep rocky ranges, pinched to a narrow
 *  pass about z = 420, with side valleys and foothills; the road runs down its middle. */
export function passHalf(z) { return 300 - 215 * Math.exp(-(((z - 420) / 170) ** 2)); }
function highlandsHeight(x, z) {
  const s = 51;
  const half = passHalf(z) + (fbm(z / 300, 0, s + 3, 2) - 0.5) * 120;
  const out = Math.max(0, (Math.abs(x) - half) / 260); // 0 on the floor, 1 well up the wall
  const wall = 1 - Math.exp(-out * out * 3.2);
  const crag = Math.pow(1 - Math.abs(fbm(x / 210 + 2, z / 210 - 5, s + 5, 3) * 2 - 1), 2) * 75;
  const rough = (fbm(x / 520, z / 520, s, 4) - 0.45) * 90;
  const bumps = (fbm(x / 70, z / 70, s + 11, 2) - 0.5) * 7;
  let h = 3 + wall * (150 + crag + Math.max(0, rough)) + bumps * (0.35 + wall) + rough * 0.08 * (1 - wall);
  h += Math.sin(z / 260 + x / 400) * 3 * (1 - wall);
  return h + edges(x, z, true) * (0.5 + fbm(x / 240 + 9, z / 240 - 3, s + 21, 2));
}

/** The edges of the map rise into hills that keep everyone in (except into the sea). */
function edges(x, z, south) {
  const e = Math.max(Math.abs(x), south ? Math.abs(z) : z > 0 ? z : 0) / HALF;
  return e > 0.82 ? ((e - 0.82) / 0.18) ** 2 * 120 : 0;
}

/** Each theatre's ground and the places levelled on it: the first is the town (or city or
 *  village), the second the player's base. */
const PROFILES = {
  desert: { height: desertHeight, flats: [
    { x: 0, z: 0, r: 230 }, // town
    { x: 0, z: -1050, r: 140, h: null }, // assembly area (the player's base)
    { x: 650, z: -700, r: 120 }, // gunnery range firing line
    { x: -750, z: 650, r: 125 }, // the oil refinery
  ] },
  coast: { height: coastHeight, flats: [
    { x: 0, z: 0, r: 430, h: 3 }, // the city
    { x: 820, z: -420, r: 110, h: 3 }, // the compound by the airfield
    { x: -760, z: 360, r: 90, h: 6 }, // the stadium
  ] },
  hills: { height: hillsHeight, flats: [
    { x: -170, z: 120, r: 120 }, // the village
    { x: 0, z: -1080, r: 120 }, // the base
    { x: 10, z: -380, r: 55 }, // the checkpoint
    { x: -40, z: 900, r: 80 }, // a farm at the head of the valley
  ] },
};
PROFILES.highlands = { height: highlandsHeight, flats: [
  { x: 0, z: 0, r: 140 }, // the village (the town of Afghan mud-brick houses)
  { x: 0, z: -1080, r: 120 }, // the base
  { x: 10, z: -380, r: 60 }, // a roadside post
  { x: 0, z: 900, r: 90 }, // the head of the valley
] };
let profile = PROFILES.desert, active = 'desert';
const craterCache = {};
/** The craters for a theatre: plenty in the desert, fewer round a town, none in the river valley. */
function craterSet(id) {
  if (craterCache[id]) return craterCache[id];
  const fl = PROFILES[id].flats, N = { desert: 32, coast: 14, hills: 14, highlands: 12 }[id] || 20;
  return (craterCache[id] = makeCraters(N, WORLD.size * 0.4, (x, z, r) => {
    for (const p of fl) if (Math.hypot(x - p.x, z - p.z) < p.r * 1.8 + r) return false;
    if (id === 'hills' && Math.abs(x - riverX(z)) < 90 + r) return false; // out of the river
    if (id === 'hills' && LAKES.some((L) => lakeNorm(L, x, z) < 1.6)) return false; // and the lakes
    if (id === 'coast' && z < -500) return false; // (the shore)
    return Math.abs(x) > 40 || Math.abs(z) > 40; // the road through the middle stays clear
  }));
}
CRATERS = craterSet('desert');

// ---- shell holes: craters dug during a mission, on top of the sampled ground --------------------

const DENTS = [];
/** The profile of a hole of rim radius r at distance d from its centre: a bowl and a low rim. */
export function dentProfile(r, d) {
  const q = d / r, depth = Math.min(3, r * 0.2);
  let h = 0;
  if (q < 1) h -= depth * (1 - q * q);
  if (q > 0.7 && q < 1.9) h += depth * 0.3 * Math.exp(-(((q - 1.15) / 0.3) ** 2));
  return h;
}
function dentDelta(x, z) {
  let d = 0;
  for (const c of DENTS) {
    const dx = x - c.x, dz = z - c.z;
    if (Math.abs(dx) > c.r * 1.9 || Math.abs(dz) > c.r * 1.9) continue;
    d += dentProfile(c.r, Math.hypot(dx, dz));
  }
  return d;
}
/** Dig a hole: the ground height (groundHeight) now has it. */
export function addDent(x, z, r) { DENTS.push({ x, z, r }); }
/** Fill the oldest hole back in. */
export function dropDent() { DENTS.shift(); }
export function clearDents() { DENTS.length = 0; }

/** The raw, smooth height function (metres), for the active theatre. */
export function rawHeight(x, z) { return profile.height(x, z) + craterDelta(x, z); }

// The sampled grids (each filled on first use).
let grid = null;
const grids = {};
function ensureGrid() {
  if (grid) return grid;
  grid = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = rawHeight(i * CELL - HALF, j * CELL - HALF);
  // flatten the pads features stand on
  for (const p of FLATS) flatten(p.x, p.z, p.r, p.h ?? rawHeight(p.x, p.z));
  if (active === 'hills') { riverBed(); lakeBeds(); }
  grids[active] = grid;
  return grid;
}

/** Places levelled for the active theatre (the town, the base…). */
export const FLATS = [...PROFILES.desert.flats];

/** Switch the ground to a theatre's: 'desert', 'coast' or 'hills'. */
export function setTerrain(id) {
  if (!PROFILES[id] || id === active) return;
  active = id; profile = PROFILES[id];
  CRATERS = craterSet(id);
  FLATS.length = 0; FLATS.push(...profile.flats);
  grid = grids[id] || null;
}
export const terrainId = () => active;

function flatten(cx, cz, r, h) {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF;
    const d = Math.hypot(x - cx, z - cz);
    if (d > r * 1.6) continue;
    const t = d < r ? 1 : 1 - smooth((d - r) / (r * 0.6));
    grid[j * N + i] = grid[j * N + i] * (1 - t) + h * t;
  }
}

/** Height of a grid vertex. */
export function vertexHeight(i, j) {
  ensureGrid();
  i = Math.max(0, Math.min(N - 1, i)); j = Math.max(0, Math.min(N - 1, j));
  return grid[j * N + i];
}

/** The drawn ground's height at (x, z): the triangle under the point, exactly as meshed.
 *  Each cell is split along its (i, j)–(i+1, j+1) diagonal. */
export function groundHeight(x, z, y) {
  let h = gridHeight(x, z) + (DENTS.length ? dentDelta(x, z) : 0);
  if (LAID.length) {
    const d = laidAt(x, z, y);
    if (d !== null && d >= h - 0.3) h = d;
  }
  if (active !== 'hills') return h;
  // a bridge is solid: its deck, its ramps' earth fill and its piers stand up out of the ground
  // as high as the deck, the parapets higher still; only under the arches does something down in
  // the river (y well below the deck) keep to the bed
  const B = bridgeAt(x, z, y);
  if (B && B.deck >= h - 0.2) h = Math.max(h, B.deck + (B.edge ? PARAPET.h : 0));
  // frozen river: standing on the ice, not the bed (ice.js)
  if (ICE.on) {
    const li = iceAt(x, z);
    if (li !== null && li > h && (y === undefined || y > li - 0.8)) h = li;
  }
  return h;
}

// ---- the lakes (the Balkans) ----------------------------------------------------------------
/** Three lakes in the side valleys: an ellipse (rx, rz, turned by rot) each, the water at a level
 *  worked out from the ground round it (its lowest rim), the bed dipping to LAKE_DEPTH at the
 *  middle. They freeze like the river (ice.js). */
export const LAKES = [
  { x: 380, z: 250, rx: 72, rz: 50, rot: 0.4 },
  { x: -220, z: 1160, rx: 62, rz: 44, rot: -0.3 },
  { x: 210, z: -770, rx: 58, rz: 42, rot: 0.8 },
];
export const LAKE_DEPTH = 1.8;
/** How far out from the lake's middle a point is, in lake radii (1 at the shore). */
export function lakeNorm(L, x, z) {
  const dx = x - L.x, dz = z - L.z, c = Math.cos(L.rot), s = Math.sin(L.rot);
  return Math.hypot((dx * c + dz * s) / L.rx, (-dx * s + dz * c) / L.rz);
}
function lakeLevels() {
  for (const L of LAKES) {
    let lv = Infinity;
    for (let a = 0; a < 16; a++) {
      const t = a / 16 * Math.PI * 2, u = Math.cos(t) * L.rx * 1.08, v = Math.sin(t) * L.rz * 1.08, c = Math.cos(L.rot), s = Math.sin(L.rot);
      lv = Math.min(lv, rawHeight(L.x + u * c - v * s, L.z + u * s + v * c));
    }
    L.level = lv + 0.1;
  }
}
/** Hollow the lakes out of the sampled ground, and raise their banks clear of the water. */
function lakeBeds() {
  lakeLevels();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF, k = j * N + i;
    for (const L of LAKES) {
      const s = lakeNorm(L, x, z);
      if (s > 1.3) continue;
      if (s < 0.75) grid[k] = L.level - 0.15 - LAKE_DEPTH * (1 - (s / 0.75) ** 2);
      else if (s < 1) grid[k] = L.level - 0.15 + 0.25 * (s - 0.75) / 0.25;
      else grid[k] = Math.max(grid[k], L.level + 0.25);
    }
  }
}
/** The lake a point is in (within k lake radii: 1 is the shore), or null. */
export function lakeIn(x, z, k = 1) {
  if (active !== 'hills') return null;
  ensureGrid();
  for (const L of LAKES) if (lakeNorm(L, x, z) < k) return L;
  return null;
}
/** The height of the water at (x, z): the river's or a lake's, or null away from water. */
export function waterLevel(x, z) {
  if (active !== 'hills') return null;
  if (Math.abs(x - riverX(z)) < RIVER_HALF) return riverLevel(z);
  const L = lakeIn(x, z, 1);
  return L ? L.level : null;
}

/** The river's ice (ice.js): on when it has frozen, the tiles broken so far. */
export const ICE = { on: false, broken: new Set() };
export const TILE = 6;
export const iceKey = (x, z) => (Math.floor(x / TILE) + 512) * 2048 + Math.floor(z / TILE) + 512;
/** The height of the ice at (x, z), or null where there is none (no river, not frozen, broken). */
export function iceAt(x, z) {
  if (!ICE.on || active !== 'hills') return null;
  const xc = (Math.floor(x / TILE) + 0.5) * TILE, zc = (Math.floor(z / TILE) + 0.5) * TILE;
  if (ICE.broken.has(iceKey(x, z))) return null;
  if (Math.abs(xc - riverX(zc)) < RIVER_HALF) return riverLevel(zc) + 0.06;
  const L = lakeIn(xc, zc, 0.96);
  return L ? L.level + 0.06 : null;
}

/** The sampled ground alone, without the bridges. */
export function gridHeight(x, z) {
  ensureGrid();
  let fx = (x + HALF) / CELL, fz = (z + HALF) / CELL;
  fx = Math.max(0, Math.min(N - 1.0001, fx)); fz = Math.max(0, Math.min(N - 1.0001, fz));
  const i = Math.floor(fx), j = Math.floor(fz);
  const u = fx - i, v = fz - j;
  const h00 = grid[j * N + i], h11 = grid[(j + 1) * N + i + 1];
  if (u >= v) { const h10 = grid[j * N + i + 1]; return h00 + (h10 - h00) * u + (h11 - h10) * v; }
  const h01 = grid[(j + 1) * N + i];
  return h00 + (h11 - h01) * u + (h01 - h00) * v;
}

/** Ground normal at (x, z) (the facet's), as [nx, ny, nz]. */
export function groundNormal(x, z) {
  const e = 0.5;
  const hx = groundHeight(x + e, z) - groundHeight(x - e, z);
  const hz = groundHeight(x, z + e) - groundHeight(x, z - e);
  const n = [-hx, 2 * e, -hz];
  const l = Math.hypot(n[0], n[1], n[2]);
  return [n[0] / l, n[1] / l, n[2] / l];
}

/** Whether the straight line between two points clears the ground (eye heights included). */
export function lineOfSight(ax, ay, az, bx, by, bz, step = 12) {
  const d = Math.hypot(bx - ax, bz - az);
  const n = Math.max(2, Math.ceil(d / step));
  for (let k = 1; k < n; k++) {
    const t = k / n;
    const y = ay + (by - ay) * t;
    if (groundHeight(ax + (bx - ax) * t, az + (bz - az) * t) > y - 0.2) return false;
  }
  return true;
}

export const GRID = { N, CELL, HALF };

/** The Balkan valley's streams: each runs from a spring high on a hillside down the fall of the
 *  ground (and on towards the river where the ground gives it no lead) to the river. Lists of
 *  points { x, z } a few metres apart, source first. Empty in other theatres. */
const streamCache = {};
export function streamPaths() {
  if (active !== 'hills') return [];
  if (streamCache[active]) return streamCache[active];
  const out = [], seed = 91;
  const g = (x, z) => groundHeight(x, z);
  const SPRINGS = [];
  for (let k = 0; k < 18; k++) SPRINGS.push([(k % 2 ? 1 : -1) * (380 + hash(k, 5, seed) * 280), -1150 + k * 135]);
  SPRINGS.forEach(([sx, sz], k) => {
    if (out.length >= 7) return;
    let x = riverX(sz) + sx + (hash(k, 1, seed) - 0.5) * 120, z = sz + (hash(k, 2, seed) - 0.5) * 120;
    // up the slope to a spring well up the hill
    for (let i = 0; i < 40 && g(x, z) < 45; i++) x += Math.sign(x - riverX(z)) * 10;
    const pts = [{ x, z }];
    let hx = Math.sign(riverX(z) - x), hz = 0;
    for (let i = 0; i < 500; i++) {
      const e = 10, gx = (g(x + e, z) - g(x - e, z)) / (2 * e), gz = (g(x, z + e) - g(x, z - e)) / (2 * e);
      const rx = Math.sign(riverX(z) - x);
      // downhill, a pull towards the river, the last heading (no sharp turns) and a meander
      const wob = (vnoise(i / 9, k * 7, seed) - 0.5) * 1.2;
      const pull = 0.5 + i * 0.012; // the further it has run, the surer its way to the river
      let dx = -gx * 8 + rx * pull + hx * 1.6 + wob * -hz, dz = -gz * 8 + hz * 1.6 + wob * hx;
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      hx = dx; hz = dz;
      x += dx * 6; z += dz * 6;
      pts.push({ x, z });
      if (Math.abs(x - riverX(z)) < 16 || Math.abs(z) > 1450) break;
    }
    // keep it if it ran down to the river, never far uphill, clear of the village, base and checkpoint
    let rise = 0;
    for (let i = 1; i < pts.length; i++) rise += Math.max(0, g(pts[i].x, pts[i].z) - g(pts[i - 1].x, pts[i - 1].z));
    const clear = pts.every((p) => FLATS.every((f) => Math.hypot(p.x - f.x, p.z - f.z) > f.r + 25));
    if (pts.length > 20 && Math.abs(x - riverX(z)) < 16 && rise < 25 && clear) out.push(pts);
  });
  return (streamCache[active] = out);
}
