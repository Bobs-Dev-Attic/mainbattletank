// The platoon's call signs and the words it uses on the radio. Each mission the platoon takes one
// company call sign (WARHORSE, BULLDOG, ...); the tanks are numbered after it, the player's tank One
// and the wingmen Two to Six: "WARHORSE 3". On the net a wingman starts every call with his call
// sign ("Warhorse Three,") and goes straight on with what he has to say ("contact, tank," + "left
// front!"); the player's orders start with the net call ("Warhorse, Warhorse One,") and go on with
// the order ("form wedge, over."). The call signs are recorded once each, the rest once for each
// voice, and the game strings them together as one transmission (radionet.js).
//
// Each tank has its own voice, the same every mission, so you know who's talking: the player's
// (One) is P; Two and Five are A, Three and Six B, Four (the platoon sergeant) C. A call sign is
// recorded in the voice of the tank that says it, and every wingman's line once in each of A, B, C.
// Pure, so it can be tested without audio.

/** The company call signs a platoon may have: id (for the sound ids), and how it's said. */
export const SIGNS = [
  { id: 'sabre', said: 'Sabre' },
  { id: 'warhorse', said: 'Warhorse' },
  { id: 'bulldog', said: 'Bulldog' },
  { id: 'comanche', said: 'Comanche' },
  { id: 'outlaw', said: 'Outlaw' },
  { id: 'viper', said: 'Viper' },
  { id: 'ironhorse', said: 'Ironhorse' },
  { id: 'mustang', said: 'Mustang' },
  { id: 'reaper', said: 'Reaper' },
  { id: 'gunslinger', said: 'Gunslinger' },
  { id: 'spartan', said: 'Spartan' },
  { id: 'blackjack', said: 'Blackjack' },
  { id: 'dragoon', said: 'Dragoon' },
  { id: 'hammer', said: 'Hammer' },
  { id: 'nomad', said: 'Nomad' },
  { id: 'raider', said: 'Raider' },
];
export const SIGN = Object.fromEntries(SIGNS.map((s) => [s.id, s]));

export const NUMBER_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
/** The wingmen's numbers (the player's tank is One). */
export const WINGS = [2, 3, 4, 5, 6];

/** The voices, for whoever records them: the same speaker for every line in his voice. */
export const VOICES = {
  p: 'male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent',
  a: 'male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl',
  b: 'male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent',
  c: 'male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern',
};
/** Whose voice a tank has, by its number. */
export const voiceOf = (n) => (n === 1 ? 'p' : n === 4 ? 'c' : n % 3 === 2 ? 'a' : 'b');

/** A tank's name on the screen: "WARHORSE 3". */
export const unitName = (sign, n) => `${sign.id.toUpperCase()} ${n}`;
/** The call sign and number in a tank's name, or null if it isn't one of the platoon's. */
export function parseName(name) {
  const m = /^([A-Z]+) ([1-6])$/.exec(name || '');
  const sign = m && SIGN[m[1].toLowerCase()];
  return sign ? { sign, n: +m[2] } : null;
}

/** The sound ids: a wingman's call sign ("Warhorse Three,"), the player's net call ("Warhorse,
 *  Warhorse One,") and a line in one of the voices. */
export const csId = (signId, n) => `vo_cs_${signId}_${n}`;
export const netId = (signId) => `vo_net_${signId}`;
export const lineId = (voice, key) => `vo_r${voice}_${key}`;

/** The platoon's call sign for a mission: one of those whose call signs are all recorded, if any
 *  are, so the radio speaks it; otherwise any. */
export function pickSign(rnd = Math.random, recorded = () => false) {
  const done = SIGNS.filter((s) => recorded(netId(s.id)) && WINGS.every((n) => recorded(csId(s.id, n))));
  const pool = done.length ? done : SIGNS;
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

/** Where something is from a tank, the way a crew calls it: from its hull's heading h (forward is
 *  (sin h, cos h); east is -x) to (dx, dz). */
export function direction(h, dx, dz) {
  const fwd = dx * Math.sin(h) + dz * Math.cos(h), right = -dx * Math.cos(h) + dz * Math.sin(h);
  const a = Math.atan2(right, fwd) * 180 / Math.PI, side = a < 0 ? 'left' : 'right', b = Math.abs(a);
  if (b < 22.5) return 'front';
  if (b < 67.5) return `${side}_front`;
  if (b < 135) return `${side}_flank`;
  return 'rear';
}

// ---- what the wingmen say: key → [the words on the screen, the words said, how] ----------------
// A contact call is three pieces: the call sign, "contact, tank," and the direction ("left front!").
const T = { armor: ['TANK', 'tank'], pc: ['PC', 'P-C'], technical: ['TECHNICAL', 'technical'], hind: ['HIND', 'Hind'], rpg: ['RPG TEAM', 'R-P-G team'], troops: ['DISMOUNTS', 'dismounts'] };
export const TARGET_TYPES = Object.keys(T);
export const TYPE_WORDS = Object.fromEntries(Object.entries(T).map(([k, [w]]) => [k, w]));
export const DIRS = { front: ['DIRECT FRONT', 'direct front!'], left_front: ['LEFT FRONT', 'left front!'], right_front: ['RIGHT FRONT', 'right front!'], left_flank: ['LEFT FLANK', 'left flank!'], right_flank: ['RIGHT FLANK', 'right flank!'], rear: ['REAR', 'rear!'] };
const KILL = { armor: 'Tank destroyed.', pc: 'P-C destroyed.', technical: 'Technical destroyed.', hind: 'Hind down! Splash one!', rpg: 'R-P-G team down.', troops: 'Dismounts down.' };

export const WING_LINES = {
  ...Object.fromEntries(TARGET_TYPES.map((k) => [`spot_${k}`, [`CONTACT, ${T[k][0]},`, `contact, ${T[k][1]},`, 'alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up']])),
  ...Object.fromEntries(Object.entries(DIRS).map(([k, [w, s]]) => [`dir_${k}`, [w, s, 'clipped, finishing a contact report straight after "contact, tank," so no breath before']])),
  ...Object.fromEntries(TARGET_TYPES.map((k) => [`eng_${k}`, [`ENGAGING ${T[k][0]}!`, `engaging ${T[k][1]}!`, 'firm, his gun about to fire']])),
  eng_any: ['IDENTIFIED, ON THE WAY!', 'identified, on the way!', 'firm, his gunner firing'],
  ...Object.fromEntries(TARGET_TYPES.map((k) => [`kill_${k}`, [KILL[k].toUpperCase(), KILL[k], 'steady, satisfied, a kill']])),
  kill_any: ['TARGET DESTROYED.', 'target destroyed.', 'steady, a kill'],
  ...Object.fromEntries(WINGS.map((n) => [`lost_${n}`, [`${n} IS HIT! NO MOVEMENT!`, `${NUMBER_WORDS[n]}'s hit! ${NUMBER_WORDS[n]}'s hit! No movement!`, 'shouting, shocked, another tank of the platoon just blown up beside him']])),
  bail: ["WE'RE HIT! BAILING OUT!", "we're hit, we're hit! Bailing out!", 'shouting, alarmed, his own tank knocked out, the crew getting out'],
  rolled: ["WE'VE ROLLED OVER! WE'RE OUT OF THE FIGHT!", "we've rolled over! We're out of the fight!", 'shaken, urgent'],
  damaged: ["WE'RE HIT! STILL IN THE FIGHT.", "we're hit! Still in the fight.", 'tense, breathing hard, his tank just took a round but kept going'],
  through: ["NO WAY ROUND. GOING THROUGH THE BUILDINGS.", 'no way round. Going through the buildings.', 'matter-of-fact, engine revving'],
  smoke: ['POPPING SMOKE! BACKING OUT!', 'popping smoke! Backing out!', 'urgent, his tank hurt'],
  flank: ['MOVING TO THE FLANK. COVER ME.', 'moving to the flank. Cover me.', 'calm but quick, engine noise'],
  set: ['SET.', 'set.', 'calm, he has halted in a firing position covering the others'],
  ack_roger: ['ROGER.', 'roger.', 'calm, acknowledging an order'],
  ack_wilco: ['WILCO.', 'wilco.', 'calm, acknowledging an order'],
  ack_hold: ['ROGER, HOLDING.', 'roger, holding.', 'calm, acknowledging an order to halt'],
  ack_moving: ['ROGER, MOVING.', 'roger, moving.', 'acknowledging an order to move, engine revving'],
  ack_free: ['ROGER, WEAPONS FREE.', 'roger, weapons free.', 'firm, acknowledging'],
  ack_tight: ['ROGER, WEAPONS TIGHT.', 'roger, weapons tight.', 'calm, acknowledging'],
};

// ---- the player's orders on the net, after "Warhorse, Warhorse One," ----------------------------
export const ORDER_LINES = {
  wedge: ['FORM WEDGE.', 'form wedge, over.'],
  line: ['FORM LINE.', 'form line, over.'],
  column: ['FORM COLUMN.', 'form column, over.'],
  echelon: ['FORM ECHELON.', 'form echelon, over.'],
  follow: ['FOLLOW ME.', 'follow me, over.'],
  hold: ['HALT. HOLD PRESENT POSITIONS.', 'halt, hold present positions, over.'],
  move: ['MOVE TO THE MARKED GRID.', 'move to the marked grid, over.'],
  objective: ['MOVE TO THE OBJECTIVE.', 'move out to the objective, over.'],
  free: ['WEAPONS FREE.', 'weapons free, I say again, weapons free, over.'],
  tight: ['WEAPONS TIGHT. HOLD YOUR FIRE.', 'weapons tight, hold your fire, over.'],
  fast: ['PICK UP THE PACE.', 'pick up the pace, over.'],
  normal: ['NORMAL SPEED.', 'normal speed, over.'],
  slow: ['SLOW IT DOWN.', 'slow it down, over.'],
  bound: ['BOUNDING OVERWATCH.', 'bounding overwatch, over.'],
};
/** Which acknowledgement an order wants from the first wingman to answer. */
export const ORDER_ACK = { follow: 'ack_moving', move: 'ack_moving', objective: 'ack_moving', hold: 'ack_hold', free: 'ack_free', tight: 'ack_tight' };

/** Every recording these need: [id, voice, words said, how, seconds], for the sound list. */
export function radioSounds() {
  const out = [];
  for (const s of SIGNS) {
    out.push([netId(s.id), 'p', `${s.said}, ${s.said} One,`, 'the net call to his whole platoon before an order; the order follows straight on, so no breath after', 1.4]);
    for (const n of WINGS) out.push([csId(s.id, n), voiceOf(n), `${s.said} ${NUMBER_WORDS[n]},`, 'just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after', 1]);
  }
  for (const v of ['a', 'b', 'c']) for (const [k, [, said, how]] of Object.entries(WING_LINES)) out.push([lineId(v, k), v, said, how, Math.max(0.8, Math.min(3, said.split(/\s+/).length * 0.38 + 0.4))]);
  for (const [k, [, said]] of Object.entries(ORDER_LINES)) out.push([lineId('p', `order_${k}`), 'p', said, 'an order to his platoon, following the net call straight on', Math.max(1, Math.min(3.5, said.split(/\s+/).length * 0.38 + 0.4))]);
  return out;
}
