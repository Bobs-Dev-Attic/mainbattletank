// How the enemy's tanks fight (units.js uses these). Besides the shoot-and-scoot and the swing
// round a flank they already had, they fight the way tank crews are taught to:
// - Bounding overwatch: a group of armour in contact moves in two halves. One half bounds
//   forward, firing on the move and weaving, while the other halts and covers it with fire.
//   Then they swap.
// - Angling the hull: halted to shoot, a tank turns its hull 20-30 degrees off the line to its
//   target, so a round coming in meets the front armour at a slant.
// - Pop-up firing from defilade: after a shot, a tank with a fold in the ground behind it backs
//   down into it (front still to the enemy), waits out its reload hidden, and comes up again to
//   fire. The return fire finds nothing there.
// - Evasive driving: on the move under fire it weaves, so the gunner's lead is never right.
// - A pincer: with three or more tanks, the flankers go round both sides, not one.
import { exposure } from './tactics.js';

export const BOUND = 14; // s each half of the group moves before it halts and the other moves
export const ANGLE = 0.42; // rad: the hull's angle off the line to the target when halted
export const WEAVE = { amp: 16, rate: 0.5 }; // m to each side, rad/s

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The heading to hold halted to shoot at a target bearing `bearing`: the front toward it but
 *  angled, to the side the unit has been given (side: +1 or -1). */
export function angledHeading(bearing, side) {
  return wrap(bearing + ANGLE * (side < 0 ? -1 : 1));
}

/** Is the hull far enough off the angled heading to turn it (rad)? A little slack, so a tank
 *  isn't forever correcting. */
export function needsTurn(heading, want, slack = 0.22) {
  return Math.abs(wrap(want - heading)) > slack;
}

/** Bounding overwatch: is this half of the group moving now, or covering? `half` is 0 or 1;
 *  `t` the game clock. */
export function boundingPhase(half, t) {
  return Math.floor(t / BOUND) % 2 === half ? 'move' : 'watch';
}

/** The weave: how far to one side of its line a unit drives now (m). */
export function weaveOffset(t, phase) {
  return Math.sin(t * WEAVE.rate + phase) * WEAVE.amp;
}

/** Where to steer for, weaving on the way from (x, z) to (tx, tz): a point `ahead` metres on
 *  (or the goal, if nearer), `off` metres to the side of the line. */
export function weavePoint(x, z, tx, tz, off, ahead = 60) {
  const d = Math.hypot(tx - x, tz - z) || 1, k = Math.min(1, ahead / d);
  const rx = (tz - z) / d, rz = -(tx - x) / d;
  return { x: x + (tx - x) * k + rx * off, z: z + (tz - z) * k + rz * off };
}

/** Somewhere just behind a unit, away from the threat, where nothing of it can be seen from
 *  there (the turret too): a fold in the ground to back down into between shots. Null if the
 *  ground behind is open. */
export function defilade(u, threat) {
  const st = u.st, away = Math.atan2(st.x - threat.x, st.z - threat.z), hw = u.spec.width * 0.6;
  let best = null;
  for (const r of [10, 16, 24, 34]) {
    for (const da of [0, 0.35, -0.35, 0.7, -0.7]) {
      const a = away + da, x = st.x + Math.sin(a) * r, z = st.z + Math.cos(a) * r;
      if (u.blockedAt && u.blockedAt(x, z, hw)) continue;
      const e = exposure(u, x, z, threat);
      if (e.turret || e.hull) continue;
      const score = -r - Math.abs(da) * 10;
      if (!best || score > best.score) best = { x, z, score };
    }
    if (best) return best; // the nearest ring that has one
  }
  return null;
}
