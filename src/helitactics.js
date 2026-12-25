// How attack helicopters fight armour: the drills an Mi-24 crew, or any gunship crew, was taught.
//
//  • NAP OF THE EARTH. Going in and coming out, it flies a few metres off the ground, down the low
//    ground, where the hills, the trees and the houses hide it from the tanks' sights.
//  • POP-UP FROM A BATTLE POSITION. A spot behind cover a missile's range from the target: it
//    hovers there masked, rises only until it can see the target, fires a guided missile, holds
//    the target till the missile hits, sinks back, and slides along the ridge to another spot
//    before it shows itself again (never twice from the same place).
//  • RUNNING (DIVING) FIRE, the Soviet way in Afghanistan. From a start point off to one side it
//    climbs, then dives on the target firing rocket salvos and the gun, breaks hard away low, runs
//    out, and comes back from another direction.
//  • THE WHEEL ("carousel"). A pair or a flight circles the target and they dive in turn, one
//    after another, so the target is never out of somebody's fire.
//  • PAIRS. They fly as a lead and a wingman: the wingman takes its own position off the lead's
//    flank, and attacks while the lead is breaking away.
//  • FROM THE FLANK. A tank's armour and its gun face its front: they come at the side and rear.
//  • THREAT REACTION. Hit, it breaks away hard and low; badly hit, it runs for cover, lies low,
//    and only comes back after a while.
//  • EXPOSURE. It never hangs in the open in view of the tanks for more than a few seconds.

const TAU = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The tactic for a sortie. Soviet crews in Afghanistan were taught running fire and the wheel;
 *  the pop-up from a battle position was everyone's drill against tanks. A wheel needs company. */
export function chooseTactic(r, { pair = false, soviet = true } = {}) {
  const w = soviet ? { popup: 0.35, dive: 0.4, wheel: 0.25 } : { popup: 0.6, dive: 0.25, wheel: 0.15 };
  if (!pair) { w.popup += w.wheel * 0.6; w.dive += w.wheel * 0.4; w.wheel = 0; }
  const sum = w.popup + w.dive + w.wheel;
  let x = r * sum;
  for (const k of ['popup', 'dive', 'wheel']) { if ((x -= w[k]) < 0) return k; }
  return 'popup';
}

/** How much better a bearing (from the target out to the helicopter) is for an attack, given the
 *  way the target faces: 0 dead ahead (its front armour and its gun), up to 1 on its flank and rear. */
export function flankScore(targetHeading, bearing) {
  const off = Math.abs(wrap(bearing - targetHeading)); // 0 ahead, PI behind
  return Math.min(1, Math.sin(off) * 0.9 + (off > Math.PI / 2 ? 0.3 : 0));
}

/** A battle position for a pop-up attack on (tx, tz): a spot between min and max metres from it
 *  where a helicopter at hide metres off the ground can't see it (nor be seen) but can at no more
 *  than popMax; on the target's flank if may be, not far from where it is now, and not on top of
 *  the spots its friends are using. o: { from {x, z}, heading (the target's), min, max, hide,
 *  popMax, avoid [{x, z}], los(x, y, z, tx, ty, tz), gh(x, z), rnd, tries }.
 *  Returns { x, z, pop (the height to rise to), masked } or null. */
export function battlePosition(tx, tz, o) {
  const { from, min = 1200, max = 2100, hide = 8, popMax = 60, avoid = [], los, gh, rnd = Math.random, tries = 28 } = o;
  const ty = gh(tx, tz) + 1.8, base = Math.atan2(from.x - tx, from.z - tz);
  let best = null, bs = -Infinity;
  for (let i = 0; i < tries; i++) {
    // mostly round the side it's coming from, some way either side
    const a = base + (rnd() - 0.5) * Math.PI * 1.3, d = min + rnd() * (max - min);
    const x = tx + Math.sin(a) * d, z = tz + Math.cos(a) * d, g = gh(x, z);
    const masked = !los(x, g + hide, z, tx, ty, tz);
    let pop = null;
    for (const h of [hide + 6, 18, 26, 36, 48, popMax]) if (h <= popMax && los(x, g + h, z, tx, ty, tz)) { pop = h; break; }
    if (pop == null) continue; // can't see it from here at any height worth flying
    const far = Math.hypot(x - from.x, z - from.z);
    const crowd = avoid.reduce((s, p) => s + Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 300), 0);
    const s = (masked ? 2 : 0) + flankScore(o.heading ?? 0, a) * 1.2 - pop / 60 - far / 2500 - crowd * 1.5;
    if (s > bs) { bs = s; best = { x, z, pop, masked }; }
  }
  return best;
}

/** A start point for a diving attack: far out from the target at an angle off its front, turned
 *  from the last attack's direction (never twice down the same line). */
export function diveStart(tx, tz, heading, lastBearing, r, dist = 2600) {
  const side = r < 0.5 ? -1 : 1;
  const a = lastBearing == null ? heading + side * (Math.PI / 2 + r * 0.8) : lastBearing + side * (1 + r * 0.9);
  return { x: tx + Math.sin(a) * dist, z: tz + Math.cos(a) * dist, bearing: wrap(a) };
}

/** Where member i of n stands on the wheel round (cx, cz) at radius R, at time t (s), circling at
 *  speed v (m/s). */
export function wheelSlot(cx, cz, R, i, n, t, v = 42) {
  const a = (t * v) / R + (i / n) * TAU;
  return { x: cx + Math.sin(a) * R, z: cz + Math.cos(a) * R, a };
}

/** Pair up the helicopters that have no partner: each with the nearest free one within r. The first
 *  of a pair leads. Leaves an odd one alone. */
export function pairUp(list, r = 600) {
  const free = list.filter((h) => h.alive && !(h.wing && h.wing.alive) && !(h.lead && h.lead.alive));
  for (const h of free) { if (h.lead && !h.lead.alive) h.lead = null; if (h.wing && !h.wing.alive) h.wing = null; }
  for (let i = 0; i < free.length; i++) {
    const a = free[i];
    if (a.lead || a.wing) continue;
    let best = null, bd = r;
    for (let j = i + 1; j < free.length; j++) {
      const b = free[j];
      if (b.lead || b.wing) continue;
      const d = Math.hypot(a.st.x - b.st.x, a.st.z - b.st.z);
      if (d < bd) { bd = d; best = b; }
    }
    if (best) { a.wing = best; best.lead = a; }
  }
}
