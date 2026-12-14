// Track geometry, in the side plane of the hull (z forward, y up). A track is a closed belt
// wrapped round a loop of wheels: the drive sprocket at the rear, the return rollers along the
// top, the idler at the front and the road wheels along the bottom, which ride up and down on
// their torsion bars. The belt runs round the outside of every wheel; this works out its tangent
// lines and arcs each frame from where the wheels are, then places the links along it by arc
// length, so they climb over the sprocket teeth, sag between the road wheels and follow the
// suspension, and the whole belt circulates as the track turns. Pure (unit-tested).

/**
 * The belt's path round a loop of wheels.
 * @param {{z:number,y:number,r:number}[]} wheels in belt order: clockwise seen from the left
 *   (+x) side with z to the right: along the top from rear to front, down round the idler, back
 *   along the bottom, up round the sprocket.
 * @returns {{segs: object[], length: number}} arcs and straight runs, each with its length.
 */
export function beltPath(wheels) {
  // A road wheel pushed up inside the belt (by a bump, past its neighbours) can't have the belt
  // wrapped round it: the belt passes under it at a kink, held there by the bump. Those wheels
  // become points at their bottom, and the belt is worked out again.
  let loop = wheels;
  for (let pass = 0; pass < 3; pass++) {
    const r = wrap(loop);
    if (!r.concave.length) return r;
    loop = loop.map((w, k) => (r.concave.includes(k) && w.r > 0 ? { z: w.z, y: w.y - w.r, r: 0 } : w));
  }
  return wrap(loop);
}

function wrap(wheels) {
  const n = wheels.length;
  // the tangent line leaving each wheel for the next: with the belt on the outside (left of the
  // direction of travel), its contact points are c + r·nrm on both wheels.
  const tans = [];
  for (let k = 0; k < n; k++) {
    const a = wheels[k], b = wheels[(k + 1) % n];
    const dz = b.z - a.z, dy = b.y - a.y;
    const L = Math.hypot(dz, dy) || 1e-6;
    const th = Math.atan2(dy, dz);
    const phi = th + Math.acos(Math.max(-1, Math.min(1, (a.r - b.r) / L)));
    const nz = Math.cos(phi), ny = Math.sin(phi);
    tans.push({ phi, p1: { z: a.z + a.r * nz, y: a.y + a.r * ny }, p2: { z: b.z + b.r * nz, y: b.y + b.r * ny } });
  }
  const segs = [], concave = [];
  let length = 0;
  for (let k = 0; k < n; k++) {
    const w = wheels[k];
    const tin = tans[(k - 1 + n) % n], tout = tans[k];
    // the belt wraps clockwise from where it arrives to where it leaves
    let sweep = tin.phi - tout.phi;
    sweep = ((sweep % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    if (sweep > Math.PI * 1.5) { sweep = 0; if (w.r > 0) concave.push(k); }
    if (sweep > 1e-5 && w.r > 0) {
      const len = sweep * w.r;
      segs.push({ arc: true, cz: w.z, cy: w.y, r: w.r, a0: tin.phi, sweep, len, start: length });
      length += len;
    }
    const lz = tout.p2.z - tout.p1.z, ly = tout.p2.y - tout.p1.y;
    const len = Math.hypot(lz, ly);
    if (len > 1e-6) {
      segs.push({ arc: false, z0: tout.p1.z, y0: tout.p1.y, tz: lz / len, ty: ly / len, len, start: length });
      length += len;
    }
  }
  return { segs, length, concave };
}

/** The point and direction at arc length s along the belt: {z, y, tz, ty} (unit tangent). */
export function beltPoint(path, s, out = {}) {
  const L = path.length;
  s = ((s % L) + L) % L;
  const segs = path.segs;
  // binary search for the segment
  let lo = 0, hi = segs.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (segs[m].start <= s) lo = m; else hi = m - 1; }
  const g = segs[lo];
  const u = s - g.start;
  if (g.arc) {
    const a = g.a0 - u / g.r; // clockwise
    const c = Math.cos(a), sn = Math.sin(a);
    out.z = g.cz + g.r * c; out.y = g.cy + g.r * sn;
    out.tz = sn; out.ty = -c; // d/da of (cos, sin) times -1 (clockwise)
  } else {
    out.z = g.z0 + g.tz * u; out.y = g.y0 + g.ty * u;
    out.tz = g.tz; out.ty = g.ty;
  }
  return out;
}

/** Angle about the x axis that turns a link's +z onto the tangent (tz, ty): its +y then points
 *  out of the belt. */
export const linkAngle = (tz, ty) => Math.atan2(-ty, tz);

/** The M1's running gear on one side (hull frame, metres): rest positions. Road wheels drop
 *  to `down` below rest and rise `up` above it. */
export const RUNNING_GEAR = {
  sprocket: { z: -3.28, y: 0.78, r: 0.34, teeth: 11 },
  idler: { z: 3.22, y: 0.66, r: 0.31 },
  returns: [{ z: -1.55, y: 1.06, r: 0.11 }, { z: 1.05, y: 1.06, r: 0.11 }],
  road: [2.33, 1.58, 0.83, 0.08, -0.67, -1.42, -2.17].map((z) => ({ z, y: 0.4, r: 0.32 })),
  up: 0.24, down: 0.16,
  pitch: 0.19, // link length (the T158 track's 7.6 in)
  thick: 0.08, // the belt's thickness under the wheels
  width: 0.635,
};

/** Wheels in belt order for given road-wheel heights (hull frame). */
export function gearLoop(G, roadY) {
  const loop = [G.sprocket, ...G.returns.map((w) => ({ ...w })), G.idler];
  // road wheels front to rear along the bottom
  for (let k = 0; k < G.road.length; k++) loop.push({ z: G.road[k].z, y: roadY[k], r: G.road[k].r });
  return loop;
}
