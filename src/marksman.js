// How well the enemy shoots, by difficulty. A gunner's aim is off by a little that changes every
// second or so (units.js gunnery): more the farther the target, the faster he's moving himself,
// and the faster the target crosses his sight (his lead is a guess). His first round at a target
// is the worst; he watches where it goes and lays the next one closer (bracketing), so the danger
// grows the longer you sit in one gunner's sight. The difficulty scales all of it, and the spread
// of the enemy's rockets, RPGs and rifles and the wobble of its guided missiles with it.

/** The enemy's aim error, as a factor on the gunnery's (Hard: as the enemy shot before 0.148). */
export const ENEMY_AIM = { easy: 2.2, normal: 1.6, hard: 1, veteran: 0.85 };

export function aimSlack(difficulty) {
  return ENEMY_AIM[difficulty] ?? ENEMY_AIM.normal;
}

/** The size of an enemy gunner's aim error (rad, the most it is off either way): d the range,
 *  own his own speed, cross the target's speed, soldier (a man: smaller, harder), skill his
 *  side's, slack the difficulty's, corr his correction on this target (1: the first round). */
export function gunError(d, own, cross, soldier, skill, slack, corr = 1) {
  const base = 0.0012 + d * 0.0000009 + Math.abs(own) * 0.0004 + (soldier ? 0.002 : 0);
  const lead = Math.min(20, Math.abs(cross)) * 0.00025; // the lead on a mover: a guess
  return skill * slack * corr * base + slack * lead;
}

/** After a round: the next one laid closer, down to 0.6 of the first's error. */
export function correct(corr) {
  return Math.max(0.6, (corr ?? 1) * 0.8);
}

/** The chance a round hits a target w wide and h high at range d, the aim off uniformly by up
 *  to e (rad) side to side and 0.7 e up and down. (For the tests and the tuning.) */
export function hitChance(e, d, w = 3.6, h = 2.3) {
  const sx = e * d, sy = 0.7 * e * d;
  const px = sx <= w / 2 ? 1 : w / 2 / sx, py = sy <= h / 2 ? 1 : h / 2 / sy;
  return px * py;
}

// ---------------------------------------------------------------------------------------------
// Unguided rockets (the Hind's S-8s). The pilot's sight works out the elevation for the range
// (the rocket's drop and drag, and his own speed added to it: hind.js solveRocket), but a salvo
// goes where he has the nose: one aiming error, shared by the whole ripple, worse the farther
// off, the faster he's flying and on lower difficulty, the next salvo at the same target better
// (he saw where it went). Each rocket strays on its own around that point, and the ripple walks
// from short to long as the nose rises with each launch. Diving in shallow, an error in elevation
// is a long one in range, so a salvo lands as a long, narrow beaten zone along the line of fire.
// The errors are given in range (a fraction of it) and side to side (rad), not as elevation.

/** A rocket's own dispersion: side to side (rad, sd) and in range (fraction, sd). */
export const ROCKET_SPREAD = { yaw: 0.004, range: 0.025 };

/** The standard deviations of a salvo's aiming error: { yaw (rad), range (fraction) }. */
export function salvoAimSd(d, own, slack, corr = 1) {
  const k = slack * corr;
  return { yaw: k * (0.003 + d * 0.000002 + Math.abs(own) * 0.00004), range: k * (0.02 + Math.abs(own) * 0.0001) };
}

/** Draw a salvo's aiming error: { yaw (rad), range (fraction) }. gauss a standard normal source. */
export function salvoAim(d, own, slack, corr, gauss) {
  const sd = salvoAimSd(d, own, slack, corr);
  return { yaw: gauss() * sd.yaw, range: gauss() * sd.range };
}

/** The walk of rocket i of n in a ripple (a fraction of the range): short to long. */
export function rocketWalk(i, n) {
  return n > 1 ? (i / (n - 1) - 0.5) * 0.08 : 0;
}

// ---------------------------------------------------------------------------------------------
// The Hind's chin gun (the Mi-24V's YakB-12.7, a four-barrel 12.7 mm Gatling in a turret under
// the nose, worked by the gunner in the front seat: hind.js gunWork). He lays it with his sight
// (which works out the lead and the drop), but each burst starts off his mark, more the farther
// off, the faster the helicopter's going and on lower difficulty, and he walks the stream of
// tracer onto the target over the next half second or so; the next burst at it starts better.
// The gun shakes in its mount, so the stream has a spread of its own.

/** The stream's own spread, as combat.fire's spread (sd about 0.58 of it): about 4.6 mils. */
export const GUN_SPREAD = 0.008;

/** The standard deviation (rad, each way) of where a burst starts off the gunner's mark. */
export function gunAimSd(d, own, slack, corr = 1) {
  return slack * corr * (0.004 + d * 0.000003 + Math.abs(own) * 0.0001);
}

/** A burst's error t seconds in: walked onto the mark, down to a quarter of where it began. */
export function walkIn(e, t) {
  return e * (0.25 + 0.75 * Math.exp(-t / 0.5));
}

// ---------------------------------------------------------------------------------------------
// A technical's gun (units.js techGun): a DShK 12.7 mm on a pintle in a pickup's bed, or a twin
// ZU-23-2 bolted down there, worked by a man standing up in the open. Short bursts, as he was
// taught (and as the barrel and the truck allow); a belt of 50 for the DShK, and a box of 50
// for each of the ZU's barrels, then a long pause while he reloads, standing up in the open. Each
// burst starts off his mark, more the farther off, and much more if the truck is moving, its bed
// pitching under him; he walks the tracer on, but the gun climbs as it fires. And he's exposed:
// a hit on the truck can kill or wound him, and the gun is silent till another man climbs up.

/** traced: rounds each traced one stands for; belt: rounds to a belt or box; reload, burst
 *  (traced rounds), gap (s): [least, most]; mount: combat.fire's spread (the gun shaking on its
 *  mount); climb: rad a round (it rises as it fires); rock: rad of error per m/s of the truck. */
export const TECH_GUNS = {
  hmg: { traced: 1, belt: 50, reload: [12, 18], burst: [4, 12], gap: [0.8, 2], mount: 0.007, climb: 0.0007, rock: 0.0015 },
  zu23: { traced: 2, belt: 100, reload: [22, 32], burst: [5, 12], gap: [1.5, 3], mount: 0.005, climb: 0.0003, rock: 0.0012 },
};

/** The standard deviation (rad, each way) of where a technical's burst starts off the mark. */
export function techAimSd(d, own, slack, corr, rock) {
  return slack * corr * (0.005 + d * 0.000004) + Math.min(20, Math.abs(own)) * rock * Math.sqrt(slack);
}

/** The chance that a hit of dmg on a technical knocks out the man on its gun. */
export function gunnerHitChance(dmg) {
  return Math.min(0.7, dmg / 60);
}

// ---------------------------------------------------------------------------------------------
// An enemy IFV's cannon (the BMP-2's 2A42 30 mm: units.js ifvGun). Two belts on a dual feed,
// armour-piercing for vehicles and high explosive for the rest, 160 and 340 rounds; a slow
// rate (some 300 a minute) for aimed bursts of two to five at armour, the fast one (550) at
// close soft targets. The gunner has a sight with a stadiametric scale and no rangefinder: his
// range is a guess, worse at night and the farther off, so his first burst falls short or goes
// over, and he corrects from where the tracer went (each burst at a target closer). His lay on
// the target is good halted (a stabilized sight), poor on the move (an old stabilizer).

export const IFV_GUN = {
  ap: { key: 'e30', rounds: 160 }, he: { key: 'e30he', rounds: 340 },
  slow: { rof: 5, burst: [2, 5], gap: [1.2, 2.4] }, fast: { rof: 9, burst: [4, 8], gap: [1, 2] },
  fastWithin: 600, feed: 1.5, mount: 0.0025, climb: 0.0003,
};

/** The standard deviation of the gunner's range guess, as a fraction of the range. */
export function rangeGuessSd(d, slack, corr = 1) {
  return slack * corr * (0.05 + Math.min(0.1, d * 0.00003));
}

/** The standard deviation (rad, each way) of his lay on the target: halted, or on the move. */
export function ifvLaySd(own, slack, corr = 1) {
  return slack * corr * 0.0008 + Math.min(15, Math.abs(own)) * 0.0006 * Math.sqrt(slack);
}

// ---------------------------------------------------------------------------------------------
// An enemy tank's main gun (the T-72's 125 mm: units.js tankGun). An autoloader's carousel of 22
// rounds, armour-piercing darts and high explosive, loaded in some 7 to 9 s, a few seconds more
// when it has to turn the carousel round to the other kind; once that's empty, the rest from the
// hull racks by hand, slowly. The round in the breech is the one fired, whatever the target. The
// sight has a laser rangefinder, so the range is near enough; the error is in the lay, worse on
// the move and at night (an infrared sight), and in the lead on a crossing target, which the
// gunner puts on by eye from the reticle. His first round at a target is his worst; he sees
// where it went and lays the next closer. Finding a target and getting a first round off takes
// a T-72 crew longer than ours.

export const TANK_GUN = {
  carousel: { ap: 14, he: 8 }, racks: { ap: 10, he: 8 },
  load: [6.5, 9], turn: [0, 4], byHand: [20, 30],
  spread: { ap: 0.0003, he: 0.0008 }, key: { ap: 'e125', he: 'e125he' },
};

/** The standard deviation (rad, each way) of a T-72 gunner's lay on the target. */
export function tankLaySd(d, own, slack, corr = 1) {
  return slack * corr * (0.0006 + d * 0.0000002) + Math.min(15, Math.abs(own)) * 0.0004 * Math.sqrt(slack);
}

/** The standard deviation (rad) of his lead on a target crossing at cross m/s, for a round of
 *  muzzle velocity v0: he puts it on by eye, some 30% off either way. */
export function tankLeadSd(cross, v0, slack) {
  return 0.3 * Math.min(20, Math.abs(cross)) / v0 * Math.sqrt(slack);
}

/** How long a T-72 crew takes from finding a target to its first round (s). */
export function acquireTime(slack, r = Math.random()) {
  return (4 + r * 4) * Math.sqrt(slack);
}

// ---------------------------------------------------------------------------------------------
// An RPG-7 gunner (game.js fireRpg). He guesses the range with his sight's stadia scale, sets the
// sight for it, and leads a moving vehicle by eye from the lead marks, for a rocket that takes
// over a second to go 300 m; the rocket's fins turn it INTO a crosswind as its motor burns, which
// he allows for if he thinks of it. His hold wavers with the launcher on his shoulder, more under
// fire or wounded. He carries a few rockets; when they are gone he lays the launcher down.

export const RPG = { load: [2, 4], reload: [6, 9], lay: 0.0042, stadia: 0.12, lead: 0.5, windTurn: 0.0012, windKnow: 0.5, spread: 0.0006 };

/** The sd (rad, each way) of his hold, by difficulty (slack), suppression and a wound. */
export function rpgLaySd(slack, supp = 0, wounded = false) {
  return slack * RPG.lay * (1 + 0.35 * Math.min(3, supp || 0)) * (wounded ? 1.6 : 1);
}

/** His guess at a range d by the stadia scale (normal draw z). */
export function rpgRangeGuess(d, slack, z) {
  return Math.max(30, d * (1 + z * RPG.stadia * Math.sqrt(slack)));
}

/** The factor on the true lead he gives (normal draw z): near one on average, half off. */
export function rpgLeadFactor(slack, z) {
  return Math.max(0, 1 + z * RPG.lead * Math.sqrt(slack));
}

/** The yaw (rad, +: towards the right of the line of fire) the rocket turns by in a crosswind of
 *  cross m/s blowing towards the right, less what the gunner allows for (know: 0 none, 1 all). */
export function rpgWindYaw(cross, know = 0) {
  return -RPG.windTurn * cross * (1 - know);
}

/** How many rockets an RPG gunner carries, the one in the launcher counted. */
export function rpgLoad(r = Math.random()) {
  return RPG.load[0] + Math.floor(r * (RPG.load[1] - RPG.load[0] + 1));
}

/** A standard normal draw. */
export function gaussN() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}
