// Route planning for the platoon's vehicles. When the way to where they've been told to go isn't
// clear in a straight line, they plan a route over a 6 m grid of the ground: round buildings,
// anti-tank barriers, boulders and the minefields they know of, never into water too deep to
// wade (so over the bridges, laid bridges and fords) or up ground too steep to climb, and
// preferring the gentler ground. A bridge is driven only along its middle line: the route comes
// in square to it well short of the ramp (which has no parapet: a track off its edge rolls a tank
// over), and off the far ramp's foot. If there's no way round at all, one of our tanks goes
// through compound walls and, last of all, houses (the fewest it can), but never a barrier. What's
// learnt about a cell is kept a little while and then looked at again, as walls fall, bridges
// drop and new bridges are laid.
import { groundHeight, gridHeight, waterLevel, bridgeAt, laidAt, bridges, bridgeLocal, deckAt, iceAt, terrainId } from './terrain.js';
import { hitBuilding, inFootprint } from './world.js';

export const PATH = {
  cell: 6, // m
  half: 3.0, // a vehicle's half width and a little room, kept clear of what it can't go through
  wade: 1.0, // deepest water (m) a route goes through
  steep: 0.42, // steepest climb (rise over run) a route takes
  maxNodes: 9000, // the search gives up past this many cells
  forget: 12, // s before a cell is looked at afresh
  straight: 420, // m: beyond this a route is always planned, not driven straight
  wall: 4, // when there's no way round: the cost of a metre through a compound wall,
  house: 15, // and through a house (so a detour of up to some 150 m round one is still taken)
};
const C = PATH.cell, OFF = 1024;
const key = (i, j) => (i + OFF) * 4096 + (j + OFF);
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

/** A binary min-heap of [priority, value]. */
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(p, v) {
    const a = this.a; a.push([p, v]);
    let i = a.length - 1;
    while (i > 0) { const q = (i - 1) >> 1; if (a[q][0] <= a[i][0]) break; [a[q], a[i]] = [a[i], a[q]]; i = q; }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top[1];
  }
}

export class Pather {
  constructor(game) {
    this.game = game;
    this.cells = new Map();
    this.forced = new Map(); // (the same, when a way through walls and houses is allowed)
    this.force = false;
    this.budget = 0;
  }

  reset() { this.cells.clear(); this.forced.clear(); }

  /** Each frame: one route may be planned per frame, and what's known goes stale in time. */
  tick() {
    const g = this.game;
    this.budget = 1;
    if (this.world !== g.world || this.mission !== g.mission) { this.world = g.world; this.mission = g.mission; this.reset(); }
  }

  /** What a cell is: { cost, h } — cost Infinity where a vehicle can't go; h the height to drive on. */
  cell(i, j) {
    const k = key(i, j), t = this.game.time, M = this.force ? this.forced : this.cells;
    const c = M.get(k);
    if (c && t - c.t < PATH.forget) return c;
    const x = i * C, z = j * C;
    const v = { t, cost: this.costAt(x, z), h: groundHeight(x, z) };
    M.set(k, v);
    return v;
  }

  /** The cost of driving through (x, z): 1 on open ground, more through water, Infinity if it can't. */
  costAt(x, z) {
    const g = this.game, w = g.world, r = PATH.half;
    if (Math.abs(x) > 1560 || Math.abs(z) > 1560) return Infinity;
    if (this.force) {
      // no way round: through a compound wall, or as a last resort a house (a tank ploughs through
      // them); never an anti-tank barrier or a tower
      let worst = 1;
      for (const b of w.buildings.near ? w.buildings.near(x, z, r) : w.buildings) {
        if (!b.alive || !inFootprint(b, x, z, r)) continue;
        if (b.barrier || b.tower || b.big) return Infinity; // nor through an office block or the stadium
        worst = Math.max(worst, b.wall ? PATH.wall : PATH.house);
      }
      if (worst > 1) return worst;
    } else if (hitBuilding(w.buildings, x, z, r)) return Infinity;
    if (g.mines && g.mines.blocked(x, z, r)) return Infinity;
    for (const p of w.propsNear(x, z, r + 3)) {
      if (p.kind !== 'rock' || !p.solid || p.state === 'flat') continue;
      if (Math.hypot(p.solid.x - x, p.solid.z - z) < p.solid.r + r && p.solid.r > 0.5) return Infinity;
    }
    const lvl = waterLevel(x, z);
    if (lvl === null) return 1;
    if (laidAt(x, z) !== null) return 1;
    const B = bridgeAt(x, z);
    if (B && B.deck > lvl + 0.5) return B.edge ? Infinity : 1;
    if (iceAt(x, z) !== null) return Infinity; // ice that may not hold a tank
    const depth = lvl - gridHeight(x, z);
    if (depth > PATH.wade) return Infinity;
    return depth > 0.1 ? 1 + depth * 8 : 1;
  }

  /** Can a vehicle go from cell a to its neighbour b, and at what cost per metre? */
  step(a, b, len) {
    if (b.cost === Infinity) return Infinity;
    const rise = Math.abs(b.h - a.h) / (len * C);
    if (rise > PATH.steep) return Infinity;
    return b.cost * (1 + rise * 4);
  }

  free(x, z) { return this.cell(Math.round(x / C), Math.round(z / C)).cost < Infinity; }

  /** Is the straight run from a to b clear, sampled every few metres? Every cell round each
   *  sample must be open, so a run through a narrow gap has to line up square with it. */
  clearLine(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / (C * 0.6)));
    let prev = null;
    for (let k = 1; k <= n; k++) {
      const x = ax + (bx - ax) * (k / n), z = az + (bz - az) * (k / n);
      const fi = x / C, fj = z / C, i0 = Math.floor(fi + 1e-6), j0 = Math.floor(fj + 1e-6), i1 = Math.ceil(fi - 1e-6), j1 = Math.ceil(fj - 1e-6);
      if (this.onRamp(x, z)) return false; // (onBridges lines a crossing up)
      if (this.cell(i0, j0).cost === Infinity || this.cell(i1, j0).cost === Infinity || this.cell(i0, j1).cost === Infinity || this.cell(i1, j1).cost === Infinity) return false;
      const c = this.cell(Math.round(fi), Math.round(fj));
      if (c.cost > 1.5 && k < n) return false; // (water to be crossed: let the planner pick the ford)
      if (prev && Math.abs(c.h - prev.h) / (d / n) > PATH.steep) return false;
      prev = c;
    }
    return true;
  }

  /** The nearest cell to (x, z) a vehicle can stand on, as a point, or null. */
  nearestFree(x, z, reach = 8) {
    const i0 = Math.round(x / C), j0 = Math.round(z / C);
    if (this.cell(i0, j0).cost < Infinity) return { x, z };
    for (let r = 1; r <= reach; r++) {
      let best = null, bd = Infinity;
      for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) {
        if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || this.cell(i, j).cost === Infinity) continue;
        const d = Math.hypot(i * C - x, j * C - z);
        if (d < bd) { bd = d; best = { x: i * C, z: j * C }; }
      }
      if (best) return best;
    }
    return null;
  }

  /** A route from (ax, az) to (bx, bz): a list of points, the last the goal; null if there is none.
   *  force: if there's no way round, through walls and houses (the fewest it can), not barriers. */
  plan(ax, az, bx, bz, force = false) {
    const r = this.search(ax, az, bx, bz);
    if ((r && r.found) || !force) return r;
    this.force = true;
    try {
      const f = this.search(ax, az, bx, bz);
      if (f && f.found) f.forced = true;
      return f && f.found ? f : r;
    } finally { this.force = false; }
  }

  search(ax, az, bx, bz) {
    const si = Math.round(ax / C), sj = Math.round(az / C);
    const goal = this.nearestFree(bx, bz);
    if (!goal) return null;
    const gi = Math.round(goal.x / C), gj = Math.round(goal.z / C);
    const hx = (i, j) => { const dx = Math.abs(i - gi), dz = Math.abs(j - gj); return (Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz)) * C; };
    const open = new Heap(), gs = new Map(), from = new Map();
    const s = key(si, sj), gk = key(gi, gj);
    gs.set(s, 0); open.push(hx(si, sj), [si, sj]);
    let n = 0, found = false, best = s, bestH = hx(si, sj);
    while (open.size && n++ < PATH.maxNodes * (this.force ? 3 : 1)) {
      const [i, j] = open.pop(), k = key(i, j);
      if (k === gk) { found = true; break; }
      const g0 = gs.get(k), a = this.cell(i, j);
      const h0 = hx(i, j);
      if (h0 < bestH) { bestH = h0; best = k; }
      for (const [di, dj, len] of DIRS) {
        const ni = i + di, nj = j + dj;
        const b = this.cell(ni, nj);
        let m = this.step(a, b, len);
        // the cell we start on may be one we're grazing (a wall's corner): let us drive off it
        if (m === Infinity && k === s && b.cost < Infinity) m = b.cost;
        if (m === Infinity) continue;
        // no cutting a corner past a blocked cell
        if (di && dj && (this.cell(i + di, j).cost === Infinity || this.cell(i, j + dj).cost === Infinity)) continue;
        const nk = key(ni, nj), ng = g0 + len * C * m;
        if (ng < (gs.get(nk) ?? Infinity)) { gs.set(nk, ng); from.set(nk, k); open.push(ng + hx(ni, nj), [ni, nj]); }
      }
    }
    // no way found in the cells searched: go as near as we got, and try again from there
    const end = found ? gk : best;
    if (end === s) return null;
    const cells = [];
    for (let k = end; k !== undefined && k !== s; k = from.get(k)) cells.push(k);
    cells.reverse();
    const pts = cells.map((k) => ({ x: (Math.floor(k / 4096) - OFF) * C, z: ((k % 4096) - OFF) * C }));
    if (found) pts[pts.length - 1] = { x: goal.x, z: goal.z };
    return { pts: this.smooth(ax, az, pts), found };
  }

  /** Pull the string tight: skip points while the straight run past them is clear; then put the
   *  points on a bridge on its middle line, and add one at each end of its deck to line up on. */
  smooth(ax, az, pts) {
    const out = [];
    let cx = ax, cz = az, i = 0;
    while (i < pts.length) {
      let j = i;
      while (j + 1 < pts.length && j - i < 40 && this.clearLine(cx, cz, pts[j + 1].x, pts[j + 1].z)) j++;
      out.push(pts[j]);
      cx = pts[j].x; cz = pts[j].z; i = j + 1;
    }
    return this.onBridges(ax, az, out);
  }

  /** The bridge (and where along it) whose ramps or deck (x, z) is on or beside, or null: a
   *  ramp has no parapet and drops away at its sides, so it's only driven along its middle line. */
  onRamp(x, z) {
    if (terrainId() !== 'hills') return null;
    const bs = bridges();
    for (let n = 0; n < bs.length; n++) {
      const b = bs[n], q = bridgeLocal(b, x, z);
      if (Math.abs(q.t) > b.width * 1.5 || Math.abs(q.s) > b.half + 80) continue;
      if (bridgeAt(b.x, b.z0) === null) continue; // (its middle span down)
      if (Math.abs(q.s) < this.rampEnd(b, Math.sign(q.s) || 1) + 10) return { b, s: q.s, t: q.t };
    }
    return null;
  }

  /** How far from a bridge's middle (s, on side sg) its ramp comes down to the ground. */
  rampEnd(b, sg) {
    const ck = 'ramp' + sg;
    if (b[ck] !== undefined && b[ck + 'For'] === b.top) return b[ck];
    b[ck + 'For'] = b.top;
    return (b[ck] = this.rampFoot(b, sg));
  }

  rampFoot(b, sg) {
    for (let s = b.half; s < b.half + 70; s += 1) {
      if (deckAt(b, s) <= gridHeight(b.x + b.dx * sg * s, b.z0 + b.dz * sg * s) + 0.3) return s;
    }
    return b.half + 70;
  }

  /** A leg crossing a bridge: come in on its middle line well short of the ramp, so the hull is
   *  square to it before it climbs (a ramp has no parapet, and a track off its edge rolls a tank
   *  over); then the foot of the ramp; across; and off the far ramp's foot. */
  onBridges(ax, az, pts) {
    if (terrainId() !== 'hills') return pts;
    const bs = bridges().filter((b) => bridgeAt(b.x, b.z0) !== null); // (not one whose middle is down)
    if (!bs.length) return pts;
    const ends = bs.map((b) => [this.rampEnd(b, -1), this.rampEnd(b, 1)]);
    // near a bridge's ramps (beside them too): the grid's route may climb a ramp from the side
    const near = (n, p) => { const b = bs[n], q = bridgeLocal(b, p.x, p.z); return Math.abs(q.t) < 20 && Math.abs(q.s) < ends[n][q.s < 0 ? 0 : 1] + 22; };
    const res = [];
    const put = (q) => { const l = res[res.length - 1] || { x: ax, z: az }; if (Math.hypot(q.x - l.x, q.z - l.z) > 3) res.push(q); };
    const at = (b, s) => ({ x: b.x + b.dx * s, z: b.z0 + b.dz * s, bridge: b });
    // starting on a ramp or the deck: off it along the middle line, the way the route goes on
    const here = this.onRamp(ax, az);
    let skip = -1;
    if (here && pts.length) {
      const n = bs.indexOf(here.b), last = pts[pts.length - 1], on = bridgeLocal(here.b, last.x, last.z);
      if (n >= 0) {
        const sg = Math.sign(on.s - here.s) || 1, e = ends[n][sg < 0 ? 0 : 1] + 4;
        if (Math.abs(on.s) > e || Math.sign(on.s) !== sg) { put(at(here.b, sg * e)); skip = n; }
      }
    }
    let px = ax, pz = az;
    pts.forEach((p, i) => {
      for (let n = 0; n < bs.length; n++) {
        const b = bs[n], A = bridgeLocal(b, px, pz), Bp = bridgeLocal(b, p.x, p.z);
        if (Math.sign(A.s) === Math.sign(Bp.s)) continue;
        const k = A.s / (A.s - Bp.s), t = A.t + (Bp.t - A.t) * k; // where the leg crosses the middle
        if (Math.abs(t) > b.width || skip === n) continue;
        // the way on to it ends short of its ramps: from there, come in on its middle line well out
        // from the ramp's foot, so the hull is square to it before it climbs (a ramp has no
        // parapet, and a track off its edge rolls a tank over); its foot; across; off the far foot
        while (res.length && !res[res.length - 1].bridge && near(n, res[res.length - 1])) res.pop();
        const from = res[res.length - 1] || { x: ax, z: az }, F = bridgeLocal(b, from.x, from.z);
        const sg = Math.sign(A.s), e0 = ends[n][sg < 0 ? 0 : 1], e1 = ends[n][sg < 0 ? 1 : 0];
        const square = Math.abs(F.t) < b.width / 2 - 1.5 && Math.abs(F.s) < e0 + 42 && Math.sign(F.s) === sg; // (on the lead-in already)
        if (!square) put(at(b, sg * Math.max(e0 + 24, Math.min(e0 + 40, Math.abs(F.s) - 4))));
        if (!(square && Math.abs(F.s) < e0 + 2)) put(at(b, sg * (e0 + 2)));
        put(at(b, -sg * (e1 + 4)));
        skip = n;
      }
      // past a crossing, points still near that bridge (down its far ramp) are left out
      if (skip >= 0 && i < pts.length - 1 && near(skip, p)) { px = p.x; pz = p.z; return; }
      skip = -1;
      put(p);
      px = p.x; pz = p.z;
    });
    return res;
  }

}
