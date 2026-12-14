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

/** The raw, smooth height function (metres). */
export function rawHeight(x, z) {
  const s = WORLD.seed;
  const base = (fbm(x / 700, z / 700, s, 4) - 0.5) * 70; // long rolling swells
  const ridge = Math.pow(1 - Math.abs(fbm(x / 420 + 9, z / 420 - 3, s + 5, 3) * 2 - 1), 3) * 32; // sharp crests
  const bumps = (fbm(x / 90, z / 90, s + 11, 2) - 0.5) * 6; // hull-down folds
  // a broad valley floor along the middle, where the town and the range are
  // (long north to south, so tanks can see each other across it at gunnery ranges)
  const v = Math.exp(-((x * 0.0012) ** 2) - ((z * 0.0007) ** 2) * 0.25);
  let h = base + ridge * (1 - v * 0.9) + bumps * (1 - v * 0.6);
  h = h * (1 - v * 0.92) + v * 2;
  // the edges of the map rise into hills that keep everyone in
  const e = Math.max(Math.abs(x), Math.abs(z)) / HALF;
  if (e > 0.82) h += ((e - 0.82) / 0.18) ** 2 * 120;
  return h;
}

// The sampled grid (filled on first use).
let grid = null;
function ensureGrid() {
  if (grid) return grid;
  grid = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = rawHeight(i * CELL - HALF, j * CELL - HALF);
  // flatten the pads features stand on
  for (const p of FLATS) flatten(p.x, p.z, p.r, p.h ?? rawHeight(p.x, p.z));
  return grid;
}

/** Places levelled for the town, the base and the range. */
export const FLATS = [
  { x: 0, z: 0, r: 230 }, // town
  { x: 0, z: -1050, r: 140, h: null }, // assembly area (the player's base)
  { x: 650, z: -700, r: 120 }, // gunnery range firing line
];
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
export function groundHeight(x, z) {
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
