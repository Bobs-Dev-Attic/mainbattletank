// Footsteps: each pace of a soldier or a civilian near enough to hear, by what they're walking on
// (a road's hard slap, dirt's scuff, sand's soft crunch, gravel, the suck of mud, snow's squeak,
// a splash in the stream, boards and concrete indoors and on the roofs) and how they're going (a
// walk, a run, crouched, crawling on their bellies). Soldiers in boots and kit are louder than
// townsfolk in sandals, children lighter still, and a running soldier's kit rattles. A budget
// keeps a crowd scattering from turning into a roar. Pure, so it can be tested without audio.

export const STEPS = {
  range: 30, // m: footsteps further from the ear than this aren't played
  insideRange: 12, // m: ... and from inside the tank, only those this close
  perSec: 22, // the most footsteps played a second, all told
  ref: 4, // m: full volume within this
};

/** The footstep sound for a surface (ground.js's kinds), or for water and floors. */
export const STEP_FOR = {
  road: 'step_hard', ice: 'step_hard',
  packed: 'step_dirt', grass: 'step_dirt',
  sand: 'step_sand', wetsand: 'step_sand',
  gravel: 'step_gravel', rock: 'step_gravel',
  mud: 'step_mud',
  snow: 'step_snow', slush: 'step_snow',
  water: 'step_water', floor: 'step_floor',
};

const GAIT = { walk: 0.35, run: 0.6, crouchRun: 0.5, crawl: 0.3, woundedCrawl: 0.25 };

/**
 * The sounds of one pace: [{ id, vol, rate }], nothing if it makes none. o: { surf (ground.js's
 * kind), water (depth there, m), floor (up off the ground: indoors, a roof, a stair), gait, civ,
 * child, size (1: a grown man) }. rnd: random 0..1.
 */
export function footstep(o, rnd = Math.random) {
  const g = GAIT[o.gait];
  if (!g) return [];
  const size = o.size || 1;
  let vol = g * (o.civ ? 0.7 : 1) * (o.child ? 0.6 : 1);
  const rate = (0.92 + rnd() * 0.16) / Math.sqrt(size);
  if (o.gait === 'crawl' || o.gait === 'woundedCrawl') return [{ id: 'crawl_rustle', vol, rate }];
  const where = (o.water || 0) > 0.05 ? 'water' : o.floor ? 'floor' : o.surf;
  const id = STEP_FOR[where] || 'step_dirt';
  if (o.gait === 'run') vol *= 1.1;
  const out = [{ id, vol, rate }];
  // a soldier running: his webbing, magazines and canteen rattling now and then
  if (!o.civ && (o.gait === 'run' || o.gait === 'crouchRun') && rnd() < 0.3) out.push({ id: 'kit_rattle', vol: 0.35, rate: 0.95 + rnd() * 0.1 });
  return out;
}

/** Whether a footstep d m from the ear is heard and played (inside: from inside the tank), taking
 *  one from the budget s ({} to start) at time t (s). */
export function stepHeard(s, d, inside, t) {
  if (d > (inside ? STEPS.insideRange : STEPS.range)) return false;
  // the budget fills at perSec a second, to at most a quarter second's worth
  s.tokens = Math.min(STEPS.perSec / 4, (s.tokens ?? STEPS.perSec / 4) + Math.max(0, t - (s.t ?? t)) * STEPS.perSec);
  s.t = t;
  if (s.tokens < 1) return false;
  s.tokens -= 1;
  return true;
}
