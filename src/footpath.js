// A way round on foot: when the straight line to where someone is going runs into a house, a
// wall, a wreck or a parked truck, an A* search over a small grid (1.5 m cells) round the two
// ends finds the way through the streets and gaps between them. The vehicles' planner (pathing.js)
// works on a coarse grid made for a tank's width; this one is for a person, who fits through an
// alley or a gap in a wall a tank never could. Searches are rationed per frame (game.footBudget).

const CELL = 1.5, MARGIN = 14, MAX_SIDE = 64;
export const DANGER_LIFE = 25; // s a blast is remembered for (where not to run: game.blastAt)

/** The way to run from (x, z): away from the threat at th (if any) and from the blasts of the
 *  last little while close by (the nearer and the more recent, the stronger the push). A unit
 *  vector { x, z }, or null if nothing pushes. */
export function awayFrom(x, z, th, dangers, now) {
  let ux = 0, uz = 0;
  if (th) { const dx = x - th.x, dz = z - th.z, l = Math.hypot(dx, dz) || 1; ux += dx / l; uz += dz / l; }
  for (const d of dangers || []) {
    const age = now - d.t;
    if (age > DANGER_LIFE) continue;
    const dx = x - d.x, dz = z - d.z, l = Math.hypot(dx, dz);
    if (l > 70 || l < 0.01) continue;
    const w = (1 - age / DANGER_LIFE) * 25 / (l + 5);
    ux += (dx / l) * w; uz += (dz / l) * w;
  }
  const l = Math.hypot(ux, uz);
  return l > 1e-6 ? { x: ux / l, z: uz / l } : null;
}

/** How close (x, z) is to a recent blast, as a share of that blast's reach (0 well clear …
 *  1 or more inside it). */
export function dangerAt(x, z, dangers, now) {
  let k = 0;
  for (const d of dangers || []) {
    if (now - d.t > DANGER_LIFE) continue;
    k = Math.max(k, (d.r * 1.5) / (Math.hypot(x - d.x, z - d.z) + 0.1));
  }
  return k;
}

/** Is the straight walk from a to b clear (probed every metre)? blocked(x, z) is the test. */
export function clearWalk(blocked, ax, az, bx, bz, step = 1) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / step);
  for (let i = 1; i <= n; i++) {
    const f = i / n;
    if (blocked(ax + (bx - ax) * f, az + (bz - az) * f)) return false;
  }
  return true;
}

/** Waypoints [{ x, z }] from (ax, az) to (bx, bz), the last one the goal itself, or null if
 *  there's no way round within the search window. blocked(x, z, r): is anything solid within r
 *  of (x, z) (r left out: a person's own width)? */
export function footPath(blocked, ax, az, bx, bz) {
  const x0 = Math.min(ax, bx) - MARGIN, z0 = Math.min(az, bz) - MARGIN;
  const nx = Math.min(MAX_SIDE, Math.ceil((Math.max(ax, bx) + MARGIN - x0) / CELL));
  const nz = Math.min(MAX_SIDE, Math.ceil((Math.max(az, bz) + MARGIN - z0) / CELL));
  const ci = (x) => Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / CELL)));
  const cj = (z) => Math.max(0, Math.min(nz - 1, Math.floor((z - z0) / CELL)));
  const si = ci(ax), sj = cj(az), gi = ci(bx), gj = cj(bz);
  const N = nx * nz, solid = new Int8Array(N).fill(-1); // -1 unknown, 0 free, 1 solid
  const isSolid = (i, j) => {
    const k = j * nx + i;
    // (the whole cell, not just its middle, or a thin wall between two cells' middles is missed)
    if (solid[k] < 0) solid[k] = blocked(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL, CELL * 0.5) ? 1 : 0;
    return solid[k] === 1;
  };
  const g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const h = (i, j) => Math.hypot(i - gi, j - gj);
  // a small binary heap of [f, k]
  const heap = [];
  const push = (f, k) => { heap.push([f, k]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
  const s = sj * nx + si, goal = gj * nx + gi;
  g[s] = 0; push(h(si, sj), s);
  let best = s, bestH = h(si, sj), it = 0;
  while (heap.length && it++ < 2500) {
    const [, k] = pop();
    if (done[k]) continue;
    done[k] = 1;
    if (k === goal) { best = k; bestH = 0; break; }
    const i = k % nx, j = (k / nx) | 0;
    const hk = h(i, j);
    if (hk < bestH) { bestH = hk; best = k; }
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const kk = b * nx + a;
      if (done[kk] || (kk !== goal && isSolid(a, b))) continue;
      if (di && dj && (isSolid(i + di, j) || isSolid(i, j + dj))) continue; // no squeezing past a corner
      const ng = g[k] + (di && dj ? 1.414 : 1);
      if (ng < g[kk]) { g[kk] = ng; from[kk] = k; push(ng + h(a, b), kk); }
    }
  }
  if (bestH > 0) return null; // (no way to the goal: the caller does something else)
  // back from the goal, then thin the cells down to the corners where the way turns
  const cells = [];
  for (let k = best; k >= 0 && k !== s; k = from[k]) cells.push(k);
  cells.reverse();
  const pts = cells.map((k) => ({ x: x0 + ((k % nx) + 0.5) * CELL, z: z0 + (((k / nx) | 0) + 0.5) * CELL }));
  pts[pts.length - 1] = { x: bx, z: bz };
  const out = [];
  let ox = ax, oz = az;
  for (let i = 0; i < pts.length; i++) {
    const next = pts[i + 1];
    // keep a point only where the walk on from the last one kept can't see past it
    if (!next || !clearWalk(blocked, ox, oz, next.x, next.z, 0.75)) { out.push(pts[i]); ox = pts[i].x; oz = pts[i].z; }
  }
  return out;
}
