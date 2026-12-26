// Rounds and their flight: muzzle velocity, drag (a = -k·v·|v|), gravity, and what they do on
// arrival. The fire-control computer's sum: the gun's superelevation for a lased range, and the
// time of flight it leads a moving target by. Pure (unit-tested).

export const GRAV = 9.81;

/** The air the rounds fly through: its density relative to standard (climate.js). The fire-control
 *  computer works to standard air, so a hot, cold or humid day throws the long shots off. */
export const AIR = { rho: 1 };
function standard(f) { const r = AIR.rho; AIR.rho = 1; try { return f(); } finally { AIR.rho = r; } }

/** pen: armour it defeats (see SPECS armour in vehicle.js); dmg: damage when it does;
 *  splash: blast radius (m) against soft targets. */
export const AMMO = {
  sabot: { name: 'SABOT', long: 'M829A4 APFSDS', v0: 1650, k: 2.6e-5, pen: 1.25, dmg: 640, splash: 0, size: 120, tracer: '#ffd27a' },
  heat: { name: 'HEAT', long: 'M830A1 MPAT', v0: 1410, k: 9e-5, pen: 0.85, dmg: 460, splash: 7, size: 120, tracer: '#ffb060' },
  he: { name: 'HE', long: 'M1147 AMP', v0: 1150, k: 1.4e-4, pen: 0.3, dmg: 360, splash: 14, size: 120, tracer: '#ff9a50' },
  cal50: { name: '.50 CAL', long: 'M2HB .50 BMG', v0: 890, k: 6.5e-4, pen: 0.06, dmg: 14, splash: 0, size: 12.7, tracer: '#ff5040', rof: 9.5 },
  mg762: { name: '7.62', long: 'M240 7.62 mm', v0: 840, k: 9e-4, pen: 0.02, dmg: 7, splash: 0, size: 7.62, tracer: '#ff4a3a', rof: 12 },
  // the enemy's
  e125: { name: '125', long: '125 mm APFSDS', v0: 1700, k: 3e-5, pen: 0.9, dmg: 380, splash: 0, size: 125, tracer: '#c8ff9a' },
  e125he: { name: '125HE', long: '125 mm HE-FRAG', v0: 850, k: 1.6e-4, pen: 0.25, dmg: 260, splash: 12, size: 125, tracer: '#c8ff9a' },
  e30: { name: '30', long: '30 mm', v0: 970, k: 5e-4, pen: 0.14, dmg: 30, splash: 1.5, size: 30, tracer: '#b4ff7a', rof: 5 },
  // the BMP-2's high-explosive belt: for men, trucks and the like (units.js ifvGun)
  e30he: { name: '30 HE', long: '30 mm HE', v0: 960, k: 5.5e-4, pen: 0.02, dmg: 22, splash: 3, size: 30, tracer: '#b4ff7a', rof: 9 },
  // the Hind's YakB Gatling: some 70 rounds a second; each round traced stands for four (its dmg theirs)
  yakb: { name: 'YakB-12.7', long: 'YakB-12.7 12.7 mm', v0: 810, k: 7e-4, pen: 0.05, dmg: 30, splash: 0, size: 12.7, tracer: '#b4ff7a', rof: 18 },
  e127: { name: 'DShK', long: '12.7 mm', v0: 840, k: 7e-4, pen: 0.05, dmg: 10, splash: 0, size: 12.7, tracer: '#b4ff7a', rof: 9 },
  // (the ZU-23-2's two barrels, some 2,000 rounds a minute between them: each traced round stands for one from each)
  e23: { name: 'ZU-23', long: 'twin 23 mm', v0: 970, k: 6e-4, pen: 0.1, dmg: 22, splash: 1.2, size: 23, tracer: '#b4ff7a', rof: 16 },
  spg9: { name: 'SPG-9', long: '73 mm recoilless', v0: 435, k: 1.5e-4, pen: 0.75, dmg: 320, splash: 4, size: 73, tracer: '#ffaa66', grav: 0.6 },
  // the Hind's: S-8 rockets, the AT-6 Spiral missile (it won't go through our front armour)
  s8: { name: 'S-8', long: 'S-8 80 mm rocket', v0: 520, k: 1.2e-4, pen: 0.5, dmg: 70, splash: 4, size: 80, tracer: '#ffcc88', grav: 0.15 },
  // (radio-command guided, like the BMPs': flown down the gunner's line of sight to the target)
  at6: { name: 'AT-6', long: 'AT-6 Spiral', v0: 330, k: 0, pen: 1.2, dmg: 440, splash: 3, size: 100, tracer: '#ffe0a0', grav: 0, guided: 1.0, life: 10 },
  // the BMPs' wire-guided missiles (units.js, combat.js guide): slow, steered all the way in by the
  // gunner (guided: the most they turn, rad/s), a long time in the air (life, s); neither goes
  // through an Abrams' front
  at3: { name: 'AT-3', long: 'AT-3 Sagger', v0: 120, k: 0, pen: 0.8, dmg: 420, splash: 3, size: 125, tracer: '#ffd080', grav: 0, guided: 0.45, life: 26 },
  at5: { name: 'AT-5', long: 'AT-5 Spandrel', v0: 200, k: 0, pen: 1.1, dmg: 460, splash: 3, size: 135, tracer: '#ffd890', grav: 0, guided: 0.8, life: 20 },
  // the Apache's
  hellfire: { name: 'HELLFIRE', long: 'AGM-114 Hellfire', v0: 425, k: 0, pen: 1.6, dmg: 900, splash: 5, size: 100, tracer: '#fff0c0', grav: 0 },
  m230: { name: '30MM', long: 'M230 30 mm HEDP', v0: 805, k: 6e-4, pen: 0.12, dmg: 40, splash: 2.5, size: 30, tracer: '#ffd27a', rof: 10 },
  // (the PG-7V: thrown out of the tube at 115 m/s, its motor lights a few metres out and drives it
  // to some 295 m/s; it blows itself up at some 4.3 s, about 920 m out)
  rpg: { name: 'RPG', long: 'RPG', v0: 115, k: 7e-4, pen: 0.7, dmg: 300, splash: 3, size: 85, tracer: '#ffaa66', burn: [0.05, 0.55], thrust: 410, life: 4.3, selfDestruct: true },
  pk: { name: 'PK', long: 'PK 7.62 mm', v0: 825, k: 9e-4, pen: 0.015, dmg: 3, splash: 0, size: 7.62, tracer: '#ff8a50', rof: 11 },
  rifle: { name: 'rifle', long: 'rifle', v0: 715, k: 1e-3, pen: 0.01, dmg: 2, splash: 0, size: 7.62, tracer: null },
};

/** Advance a round one step: p, v are {x,y,z}. */
export function stepRound(p, v, ammo, dt, age = Infinity) {
  const s = Math.hypot(v.x, v.y, v.z);
  // a rocket's motor, while it burns (ammo.burn: [from, to] s after launch): thrust along its flight
  if (ammo.burn && age >= ammo.burn[0] && age < ammo.burn[1] && s > 0) {
    const a = ammo.thrust * dt / s;
    v.x += v.x * a; v.y += v.y * a; v.z += v.z * a;
  }
  const d = ammo.k * AIR.rho * s;
  v.x -= v.x * d * dt;
  v.y -= (v.y * d + GRAV * (ammo.grav ?? 1)) * dt;
  v.z -= v.z * d * dt;
  p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
}

/** Fly a round in the vertical plane at elevation `ang` until it has gone `range` metres
 *  downrange: { drop (metres below the line of sight), time }. */
export function flyTo(ammo, ang, range, dt = 0.004) {
  const p = { x: 0, y: 0, z: 0 }, v = { x: 0, y: Math.sin(ang) * ammo.v0, z: Math.cos(ang) * ammo.v0 };
  let t = 0;
  while (p.z < range && t < 30) {
    stepRound(p, v, ammo, dt, t);
    t += dt;
    if (v.z <= 0) break;
  }
  return { y: p.y, time: t };
}

/** The angle above the line of sight that lands the round on a target `range` metres away at
 *  the same height (the ballistic computer's superelevation). */
export function superElevation(ammo, range) {
  if (range <= 0) return 0;
  return standard(() => solveElevation(ammo, range));
}

function solveElevation(ammo, range) {
  let a0 = 0, a1 = 0.01;
  let f0 = flyTo(ammo, a0, range).y, f1 = flyTo(ammo, a1, range).y;
  for (let i = 0; i < 12 && Math.abs(f1) > 0.01; i++) {
    const a2 = a1 - f1 * (a1 - a0) / (f1 - f0 || 1e-9);
    a0 = a1; f0 = f1; a1 = Math.max(-0.2, Math.min(0.6, a2));
    f1 = flyTo(ammo, a1, range).y;
  }
  return a1;
}

/** Time of flight to a range (s). */
export const flightTime = (ammo, range) => standard(() => flyTo(ammo, solveElevation(ammo, range), range).time);

/** What a round does to armour of a given thickness: full damage once through, otherwise only
 *  spall and shock. */
export function armourDamage(ammo, armour) {
  if (ammo.pen >= armour) return ammo.dmg;
  const r = ammo.pen / armour;
  return ammo.dmg * r * r * 0.25;
}
