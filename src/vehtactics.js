// How the enemy's technicals and fighting vehicles fight (units.js uses these; the tanks have
// theirs in redtactics.js).
//
// TECHNICALS (pickups with a DShK, a ZU-23 or an SPG-9 in the bed), the way militias in Chad,
// Somalia, Libya and Syria used them against armour:
//  • STAND OFF. A pickup's sheet steel stops nothing: it keeps out of a tank's easy range and
//    fights from the edge of its own (the ZU-23 farthest, the recoilless rifle closest).
//  • HIT AND RUN. It halts to fire only a few seconds (the SPG-9 one round), then drives off
//    fast to another firing spot before the tank's gun comes round on it, the ground or a house
//    hiding it if there is one near, and each move working it a little farther round the tank's
//    flank, so a swarm of them ends up all round it.
//  • THE GUN'S ON US. Its crew watches the tank's gun: laid on them, they swerve away at full
//    speed, across the line of fire, where the gunner's lead is wrong.
//
// FIGHTING VEHICLES (BMPs) as Soviet-trained crews were taught:
//  • THE TROOPS GET OUT before the vehicle gets close to tanks (or once it's hit): a squad drops
//    off the back and fights on foot (foottactics.js), and the vehicle backs them with its gun.
//  • BEHIND THE TANKS. With its own tanks in the fight, a BMP keeps back behind their line and
//    fires past them; its thin armour has no business in front.
//  • SHOOT, THEN MOVE. After a couple of bursts from one place it backs into a fold in the ground
//    or slips to another firing position (as the tanks do).
//  • THE MISSILE. Against tanks out past its cannon's reach it halts and fires its wire-guided
//    anti-tank missile (the BMP-1's AT-3 Sagger, the BMP-2's AT-5 Spandrel), and its gunner flies
//    it all the way in, keeping the target in his sight: a slow missile, many seconds in the air.
//    Kill the BMP, get out of its sight, or blind it with smoke, and the missile goes wild; and it
//    won't go through an Abrams' front armour, only the side or the back.
import { flankPoint } from './foottactics.js';

/** m: the band a technical fights from against a tank, by its weapon: [near, far]. */
export const STANDOFF = { hmg: [550, 880], zu23: [800, 1400], spg9: [300, 760] };
/** s: how long it stays halted firing in one place (the SPG-9: its one round). */
export const DWELL = { hmg: [4, 7], zu23: [5, 8], spg9: [2, 3] };
export const LAID_ON = 0.04; // rad: a tank's gun this close to the bearing on it: it's laid on
export const DISMOUNT_AT = 750; // m from enemy armour: the troops get out
export const OVERWATCH = 120; // m behind its own tanks' line a BMP keeps

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function standoff(variant) { return STANDOFF[variant] || STANDOFF.hmg; }

/** Is a gun at (gx, gz), pointing gunYaw, laid on (x, z)? (Within LAID_ON, or a little more
 *  close in, where a technical is wider than the angle.) */
export function laidOn(gx, gz, gunYaw, x, z, tol = LAID_ON) {
  const d = Math.hypot(x - gx, z - gz);
  const t = Math.max(tol, Math.atan2(3, Math.max(1, d)));
  return Math.abs(wrap(Math.atan2(x - gx, z - gz) - gunYaw)) < t;
}

/** The heading to swerve on, laid on from (gx, gz): square across the line of fire, on whichever
 *  side is the smaller turn from the heading it's on now, and a little away from the gun. */
export function breakHeading(x, z, heading, gx, gz) {
  const away = Math.atan2(x - gx, z - gz);
  const a = wrap(away + Math.PI * 0.4), b = wrap(away - Math.PI * 0.4);
  return Math.abs(wrap(a - heading)) <= Math.abs(wrap(b - heading)) ? a : b;
}

/** Where a technical at (x, z) too close to a tank at (tx, tz) opens the range to: the middle of
 *  its band, out along the line from the tank, swung a little round toward the tank's flank. */
export function openRange(x, z, tank, variant) {
  const [near, far] = standoff(variant);
  return flankPoint(tank, { x, z }, (near + far) / 2, 0.35);
}

/** The next firing spot for a hit-and-run: in the band (nearer or farther by rnd 0..1), worked
 *  a step farther round the target's flank (from (x, z), where it is now). */
export function nextFiringSpot(x, z, target, variant, rnd, step = 0.4) {
  const [near, far] = standoff(variant), d = Math.hypot(x - target.x, z - target.z);
  const r = Math.max(near, Math.min(far, Math.max(near, Math.min(far, d)) * (0.9 + rnd * 0.2)));
  return flankPoint(target, { x, z }, r, step);
}

/** How long to stay halted firing (s): rnd 0..1. */
export function dwellFor(variant, rnd) {
  const [a, b] = DWELL[variant] || DWELL.hmg;
  return a + (b - a) * rnd;
}

/** Should a BMP's troops get out now? dFoe: to the nearest enemy armour (Infinity: none known);
 *  hurt: its hp fraction; moving: its speed. */
export function shouldDismount(dFoe, hurt, speed) {
  return dFoe < DISMOUNT_AT || (hurt < 0.75 && dFoe < 1600) || (dFoe < 1100 && Math.abs(speed) < 0.5);
}

/** Is a BMP at (x, z) out in front of its own tanks' line toward the target (tx, tz)? tanks:
 *  [{ x, z }] of its own side's tanks near it. */
export function aheadOfTanks(x, z, tx, tz, tanks) {
  if (!tanks.length) return false;
  const d = Math.hypot(tx - x, tz - z);
  const line = Math.min(...tanks.map((t) => Math.hypot(tx - t.x, tz - t.z)));
  return d < line + OVERWATCH * 0.5;
}

/** The soldiers of a BMP's squad for a theatre: { outfit, n, rpgs, mgs }. */
export function dismountSquad(theatre) {
  const outfit = { mogadishu: 'militia', balkans: 'balkan', afghanistan: 'soviet' }[theatre];
  return { outfit, n: 6, rpgs: 1, mgs: 1 };
}

/** A BMP's guided missile for a theatre: { key (ballistics.js AMMO), left (rounds carried),
 *  range (m), reload (s) }. The BMP-2's Spandrel in Afghanistan, the BMP-1's Sagger elsewhere. */
export function atgmFor(theatre) {
  return theatre === 'afghanistan'
    ? { key: 'at5', left: 4, range: 3200, min: 300, reload: 16 }
    : { key: 'at3', left: 4, range: 2800, min: 450, reload: 22 };
}

/** Should a BMP fire its missile at a vehicle d m off? A: its atgmFor (with t: reload left);
 *  armour: is the target a tank (the missile is for tanks, the cannon for the rest, unless it's
 *  out of the cannon's reach); gunRange: its cannon's; speed: its own. */
export function missileShot(A, d, armour, gunRange, speed) {
  if (!A || A.left <= 0 || A.t > 0 || Math.abs(speed) > 1.2) return false;
  if (d < A.min || d > A.range) return false;
  return armour || d > gunRange;
}

/** One step of command guidance: the velocity v of a missile at p turned toward aim, by no more
 *  than turn rad/s, at its own speed. Returns the new { x, y, z }. */
export function steer(v, p, aim, turn, dt) {
  const sp = Math.hypot(v.x, v.y, v.z) || 1;
  const ux = v.x / sp, uy = v.y / sp, uz = v.z / sp;
  const dx = aim.x - p.x, dy = aim.y - p.y, dz = aim.z - p.z, d = Math.hypot(dx, dy, dz) || 1;
  const wx = dx / d, wy = dy / d, wz = dz / d;
  const ang = Math.acos(Math.max(-1, Math.min(1, ux * wx + uy * wy + uz * wz)));
  if (ang < 1e-6) return { x: wx * sp, y: wy * sp, z: wz * sp };
  // round the great circle from u toward w by at most turn·dt (slerp)
  const k = Math.min(1, (turn * dt) / ang), sn = Math.sin(ang);
  const a = sn < 1e-6 ? 1 - k : Math.sin((1 - k) * ang) / sn, b = sn < 1e-6 ? k : Math.sin(k * ang) / sn;
  let nx = ux * a + wx * b, ny = uy * a + wy * b, nz = uz * a + wz * b;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  return { x: nx * sp, y: ny * sp, z: nz * sp };
}

/** How far off the target (m, either way) a guided missile's gunner holds his cross on Hard, at
 *  range d from where he fired: more the farther it is; the hand-flown Sagger worst. */
export function guideWander(key, d) {
  if (key === 'at3') return 0.4 + Math.min(1.6, d / 500);
  if (key === 'at6') return 0.5 + d / 1500;
  return 0.3 + d / 2500; // the Spandrel
}
