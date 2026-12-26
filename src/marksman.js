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
