// How a gunman on a roof fights (infantry.js thinkPerch), the way street fighters on the
// rooftops of Mogadishu, Grozny and Fallujah did:
//
//  • BACK FROM THE EDGE. Between shots he keeps well back from the parapet, crouched, where no
//    one in the street can see him (the tanks' gunners don't know he's there).
//  • NEVER TWICE FROM THE SAME SPOT. He crawls up to the edge to fire, a few seconds, then back,
//    and the next time he comes up somewhere else along it, or round the corner on the side edge:
//    the return fire finds an empty edge.
//  • THE RPG WAITS FOR A GOOD SHOT. A rooftop RPG gunner stays hidden until a vehicle comes close,
//    where he looks down on its thin top armour and above where its gun can elevate to, or turns
//    its back on him; a long wait with a target in range and he takes the shot he has.
//  • THE SIGNAL. When the RPGs nearby fire a volley (foottactics.js), the rooftop RPGs come up
//    and fire with them.
//  • GO TO GROUND. Rounds striking round him, he gets back from the edge and stays down longer.

export const INSET = 0.7; // m in from the roof's edge he stands to fire
export const BACK = 3.2; // m back from the edge he hides
export const TOP_ATTACK = 220; // m: close enough for an RPG to look down on a vehicle
export const REAR_SHOT = 330; // m: a vehicle with its back to him, this close, is worth a shot
export const RPG_PATIENCE = 40; // s an RPG gunner waits for the good shot before taking any

/** A point on the roof of b (x, z, hw, hd, rot) in its own frame (lx along hw, lz along hd). */
export function roofWorld(b, lx, lz) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  return { x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c };
}
export function roofLocal(b, x, z) {
  const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot);
  return { lx: dx * c - dz * s, lz: dx * s + dz * c };
}

/** The edge of the roof that faces (tx, tz): { axis ('x' or 'z'), sign, half, along (the half
 *  length of the edge) }. */
export function facingEdge(b, tx, tz, alt = false) {
  const d = roofLocal(b, tx, tz);
  const ux = d.lx / Math.max(0.5, b.hw), uz = d.lz / Math.max(0.5, b.hd);
  // alt: the other edge that faces the threat a little (round the corner from the main one)
  const xEdge = (Math.abs(ux) >= Math.abs(uz)) !== alt;
  return xEdge
    ? { axis: 'x', sign: Math.sign(d.lx) || 1, half: b.hw, along: b.hd }
    : { axis: 'z', sign: Math.sign(d.lz) || 1, half: b.hd, along: b.hw };
}

/** Where to fire from: on the edge facing (tx, tz) (alt: the side edge round the corner), INSET
 *  in, slid along it (slide −1..1). */
export function edgeSpot(b, tx, tz, slide, alt = false) {
  const e = facingEdge(b, tx, tz, alt), a = Math.max(0, e.along - INSET) * Math.max(-1, Math.min(1, slide));
  const n = e.sign * Math.max(0, e.half - INSET);
  return e.axis === 'x' ? roofWorld(b, n, a) : roofWorld(b, a, n);
}

/** Where to hide: back from that edge (BACK m, or as far as a small roof allows), at the same
 *  point along it. */
export function hideSpot(b, tx, tz, slide, alt = false) {
  const e = facingEdge(b, tx, tz, alt), a = Math.max(0, e.along - INSET) * Math.max(-1, Math.min(1, slide));
  const room = Math.max(0, 2 * (e.half - INSET));
  const n = e.sign * (Math.max(0, e.half - INSET) - Math.min(BACK, room));
  return e.axis === 'x' ? roofWorld(b, n, a) : roofWorld(b, a, n);
}

/** A new place along the edge, well away from the last (slides are −1..1). */
export function nextSlide(last, r) {
  let s = r * 2 - 1;
  if (Math.abs(s - last) < 0.9) s = last > 0 ? last - 0.9 - r * 0.3 : last + 0.9 + r * 0.3;
  return Math.max(-1, Math.min(1, s));
}

/** Is a vehicle at distance d worth an RPG from a roof? aspect: the angle (rad) between the way
 *  the vehicle faces and the way to the gunman (π: its back to him); waited: how long he's held
 *  his fire with it in range. */
export function rpgGoodShot(d, aspect, waited) {
  if (d > 380) return false;
  return d < TOP_ATTACK || (aspect > 2.0 && d < REAR_SHOT) || waited > RPG_PATIENCE;
}

/** The angle between the way a vehicle at (x, z) faces (heading) and the way to (px, pz). */
export function aspectTo(x, z, heading, px, pz) {
  const a = Math.atan2(px - x, pz - z) - heading;
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
}
