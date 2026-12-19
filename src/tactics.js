// How the platoon's wingmen fight, as tankers do. They don't sit in the open and wait for a target
// to walk into view: when the platoon knows of a threat they can't see, they look for a firing
// position that has a clear line to it, and prefer a hull-down one (the ground hides the hull
// and only the turret shows). Once they are firing they halt (the gunnery is better stopped),
// face the threat (the front armour is the thick one), and after a couple of rounds shoot and
// scoot: slip to another firing position so the enemy's return fire finds nothing there.
import { groundHeight, lineOfSight } from './terrain.js';

const HULL = 1.15; // the height of the hull's top above the ground, m

/** From (x, z), can the threat be seen from the turret, and from the hull? */
export function exposure(u, x, z, t) {
  const y = groundHeight(x, z), step = 14;
  const B = u.game && u.game.world && u.game.world.buildings, masks = B && B.masks;
  // the ground, and the houses: a wingman looks for a gap between the buildings, not a wall
  const clear = (h) => lineOfSight(x, y + h, z, t.x, t.y, t.z, step) && !(masks && masks({ x, y: y + h, z }, t));
  return { turret: clear(u.spec.height + 0.3), hull: clear(HULL) };
}

/** The enemy the platoon has seen in the last few seconds, nearest (and most dangerous) first:
 *  [{ unit, x, y, z, d }]. */
export function knownThreats(u, maxRange) {
  const g = u.game, now = g.time, out = [];
  if (!g.squad) return out;
  for (const [e, at] of g.squad.seen) {
    if (!e.alive || now - at > 5 || !e.st || e.side !== 'red') continue;
    const d = Math.hypot(e.st.x - u.st.x, e.st.z - u.st.z);
    if (d > maxRange) continue;
    const w = e.kind === 'enemyTank' ? 1 : e.kind === 'ifv' ? 1.3 : 1.8;
    out.push({ unit: e, x: e.st.x, y: e.st.y + e.spec.height * 0.6, z: e.st.z, d, score: d * w });
  }
  return out.sort((a, b) => a.score - b.score);
}

/** A tank's armour is thickest on the front of its hull: a firing position off its flank, or
 *  behind it, is worth going a little out of the way for (a vehicle's own heading; none for a
 *  point or a soldier). */
export function flankBonus(threat, x, z) {
  const e = threat.unit;
  if (!e || !e.st || !(e.kind === 'enemyTank' || e.kind === 'abrams' || e.kind === 'ifv')) return 0;
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(x - e.st.x, z - e.st.z) - e.st.heading), Math.cos(Math.atan2(x - e.st.x, z - e.st.z) - e.st.heading)));
  return off > 2.2 ? 18 : off > 0.9 ? 12 : 0;
}

/** The best firing position within maxFrom of the anchor, or null. A position is only worth
 *  taking if the turret sees the threat from it; the better ones are hull-down, near, near the
 *  platoon's line, and not out in the open to the threat's friends. opts.minMove: shoot-and-scoot,
 *  nowhere closer than that to where it stands; opts.rings: how far out from it to look. */
export function pickPosition(u, threat, anchor, opts = {}) {
  const st = u.st, g = u.game, maxFrom = opts.maxFrom ?? 80, minMove = opts.minMove ?? 0;
  const others = g.units.filter((o) => o !== u && o.alive && o.side === u.side && o.st);
  const rivals = u.side === 'blue' ? knownThreats(u, 3000).filter((r) => r.unit !== threat.unit).slice(0, 3) : [];
  const hw = u.spec.width * 0.6;
  let best = null, bestScore = -Infinity;
  for (const r of opts.rings || [18, 32, 50, 70]) {
    if (r < minMove * 0.7) continue;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + (opts.spin || 0);
      const x = st.x + Math.sin(a) * r, z = st.z + Math.cos(a) * r;
      const aD = Math.hypot(x - anchor.x, z - anchor.z);
      if (aD > maxFrom) continue;
      const td = Math.hypot(threat.x - x, threat.z - z);
      if (td > u.arms.range * 0.85 || td < 120) continue; // too far to hit, or nose to nose
      if (u.blockedAt(x, z, hw)) continue;
      if (others.some((o) => Math.hypot(o.st.x - x, o.st.z - z) < 14)) continue;
      const e = exposure(u, x, z, threat);
      if (!e.turret) continue;
      let score = (e.hull ? 0 : 40) - r * 0.35 - aD * 0.25;
      score -= Math.abs(td - threat.d) * 0.02; // don't close the range for nothing
      for (const rv of rivals) if (exposure(u, x, z, rv).hull) score -= 12; // in the open to another
      score += flankBonus(threat, x, z);
      if (score > bestScore) { bestScore = score; best = { x, z, hullDown: !e.hull, score }; }
    }
  }
  return best;
}

/** The platoon's fire distribution, as tank platoons are taught it: no two guns on one target
 *  while others go unengaged (the second round is wasted on a dead tank), and each wingman
 *  takes the targets on his own side of the platoon (the left tank the left of the enemy line,
 *  the right tank the right), so the whole line is under fire at once. A factor on the score. */
export function fireShare(u, t, g) {
  const L = g.player, sq = g.squad;
  let k = 1;
  if (sq.members.some((m) => m !== u && m.alive && m.ai.target === t)) k *= 1.25; // already taken
  if (L && L !== u && L.st) {
    const h = L.st.heading, rx = -Math.cos(h), rz = Math.sin(h); // the platoon's right
    const mine = (u.st.x - L.st.x) * rx + (u.st.z - L.st.z) * rz;
    const tx = t.st ? t.st.x : t.x, tz = t.st ? t.st.z : t.z;
    const theirs = (tx - L.st.x) * rx + (tz - L.st.z) * rz;
    if (Math.abs(mine) > 15 && Math.abs(theirs) > 30) k *= Math.sign(mine) === Math.sign(theirs) ? 0.85 : 1.12;
  }
  return k;
}

/** A flanking move for the platoon's outermost wingman: while the rest of the platoon holds the
 *  enemy's front with fire (the base of fire), one tank swings round to his side, at about the
 *  same range, and takes him in the flank. A point { x, z } it can see the target from, within
 *  maxGo of where it stands and off the target's front, or null. side: +1 to swing to the
 *  platoon's right, -1 to its left (the wingman's own side). */
export function flankPosition(u, t, side, maxGo = 560) {
  const T = t.st, d = Math.hypot(u.st.x - T.x, u.st.z - T.z);
  const b = Math.atan2(u.st.x - T.x, u.st.z - T.z), rr = Math.max(350, d * 0.92);
  const L = u.game.player, h = L && L.st ? L.st.heading : u.st.heading, rx = -Math.cos(h), rz = Math.sin(h);
  const threat = { unit: t, x: T.x, y: T.y + t.spec.height * 0.6, z: T.z };
  const hw = u.spec.width * 0.6;
  let best = null, bestScore = -Infinity;
  for (const s of [1, -1]) {
    // round the arc a set distance each (far off, a few hundred metres is only a small angle)
    for (const arc of [180, 280, 380, 500]) {
      const k = Math.min(1.1, arc / rr);
      if (k < 0.15) continue;
      const a = b + s * k, x = T.x + Math.sin(a) * rr, z = T.z + Math.cos(a) * rr;
      // round to our own side of the line only
      if (((x - u.st.x) * rx + (z - u.st.z) * rz) * side < 20) continue;
      const go = Math.hypot(x - u.st.x, z - u.st.z);
      if (go > maxGo || go < 120) continue;
      if (u.blockedAt(x, z, hw) || u.blockedAt((x + u.st.x) / 2, (z + u.st.z) / 2, hw)) continue;
      const e = exposure(u, x, z, threat);
      if (!e.turret) continue;
      const score = flankBonus(threat, x, z) + (e.hull ? 0 : 15) - go * 0.02;
      if (score > bestScore) { bestScore = score; best = { x, z }; }
    }
  }
  return best;
}
