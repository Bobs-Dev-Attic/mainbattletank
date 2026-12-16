// What the ground is made of, under a vehicle: a road, hard-packed dirt, soft sand, wet sand on
// the shore, a meadow, mud by the water, a ford's gravel, bare rock on a steep face. Each has its
// grip (how much of the engine's pull and the brakes the tracks can put down, and how sharply they
// turn), the top speed it allows (soft ground drags), and the mark tracks leave in it: their
// colour, how dark, and how long they last (0: until newer marks take their place). Pure
// (unit-tested).

export const SURFACES = {
  road: { name: 'ROAD', grip: 1, top: 1, mark: '#5d574c', alpha: 0.28, life: 150 },
  packed: { name: 'HARD DIRT', grip: 0.94, top: 0.97, mark: '#5f4f3b', alpha: 0.42, life: 0 },
  sand: { name: 'SAND', grip: 0.72, top: 0.84, mark: '#8a7152', alpha: 0.6, life: 0, drifts: true },
  wetsand: { name: 'WET SAND', grip: 0.8, top: 0.88, mark: '#55493a', alpha: 0.62, life: 0 },
  grass: { name: 'GRASS', grip: 0.84, top: 0.92, mark: '#46402a', alpha: 0.6, life: 0 },
  gravel: { name: 'GRAVEL', grip: 0.9, top: 0.95, mark: '#565044', alpha: 0.3, life: 0 },
  mud: { name: 'MUD', grip: 0.55, top: 0.68, mark: '#33291e', alpha: 0.8, life: 0 },
  snow: { name: 'SNOW', grip: 0.7, top: 0.85, mark: '#7b8892', alpha: 0.55, life: 0 },
  slush: { name: 'SLUSH', grip: 0.62, top: 0.78, mark: '#4c5256', alpha: 0.6, life: 0 },
  ice: { name: 'ICE', grip: 0.3, top: 0.6, mark: '#8fa0aa', alpha: 0.35, life: 0 },
  rock: { name: 'ROCK', grip: 0.9, top: 0.95, mark: '#4c4a46', alpha: 0.16, life: 90 },
};

/**
 * The surface at a spot, from what the world knows about it.
 * @param {{flora:string, road:number, ny:number, h:number, town:boolean, wet:boolean, water:boolean, ford:boolean}} q
 *   flora: the theatre's ('desert', 'coast', 'forest'); road: metres to the nearest road's
 *   centre; ny: the ground's normal's up component (1 flat); h: height (m); town: in a town or
 *   on a levelled site; wet: on the sea's shore; rain: 0..1 how wet the weather is; snow: it's lying; water: by a stream or the river; ford: on a
 *   ford's gravel bar.
 */
export function surfaceKind(q) {
  const k = dryKind(q);
  // freezing rain glazes everything (but the river); slush is wet snow lying
  if (q.glaze && !q.water && !q.ford) return 'ice';
  // snow lies over everything but bare rock and the river; rain turns sand and dirt to mud
  if (q.snow && k !== 'rock' && !q.water && !q.ford) return q.slush ? 'slush' : 'snow';
  if (q.rain > 0.5) { if (k === 'sand') return 'wetsand'; if (k === 'packed' || k === 'grass') return 'mud'; }
  return k;
}
function dryKind(q) {
  if (q.road < 5) return 'road';
  if (q.ny < 0.86) return 'rock';
  if (q.ford) return 'gravel';
  if (q.water) return 'mud';
  if (q.wet) return 'wetsand';
  if (q.town) return 'packed';
  if (q.flora === 'forest') return q.h < -6 ? 'mud' : 'grass';
  if (q.flora === 'desert' && q.h < -8) return 'packed'; // the wadi's floor, baked hard
  return 'sand';
}

/** What a surface does to a vehicle: tracks spread their weight, wheels dig in (a truck bogs
 *  down in sand and mud far worse than a tank). */
export function traction(kind, wheeled = false) {
  const s = SURFACES[kind] || SURFACES.packed;
  return wheeled ? { grip: s.grip ** 1.6, top: s.top ** 2 } : { grip: s.grip, top: s.top };
}

/** How long a mark lasts (s; 0: until it's overwritten): sand drifts over them in a storm. */
export function markLife(kind, dust = 0) {
  const s = SURFACES[kind] || SURFACES.packed;
  if (s.drifts && dust > 0) return 240 / dust;
  return s.life;
}
