// The wild country's sounds: the insects (crickets through a warm night, cicadas sawing in the
// heat, the hum and tick of the meadow by day, a bug droning past the open hatch now and then),
// which fall silent in the cold, the rain and a gale, and hush after gunfire close by and only
// slowly start again; and the birds of prey soaring over open country by day (a buzzard over the
// Balkan hills, a golden eagle over the Afghan mountains, a falcon over the desert, a black kite
// over Mogadishu), each with its call. Pure, so it can be tested without audio.

export const INSECTS = {
  cold: 8, // °C: below this, no insects at all
  cricket: 12, // °C: a warm enough night for crickets
  meadow: 14, // °C: a warm enough day for the meadow's hum
  cicada: 24, // °C: hot enough for cicadas
  hushFor: 4, // s: silent this long after gunfire close by
  backIn: 20, // s: then coming back over this long
  hushRange: 150, // m: gunfire nearer the tank than this hushes them
  flyby: [25, 70], // s: between bugs droning past (warm days, out of the hatch)
};

// where the cicadas sing (the scrub and the olive groves, not the open sand), and the meadow hums
const CICADA = { hills: 1, coast: 0.8, highlands: 0.6, desert: 0.3 };
const MEADOW = { hills: 1, highlands: 0.8, coast: 0.5, desert: 0.2 };

/** How far back the insects have come after the last gunfire close by (0 silent .. 1). */
export function insectQuiet(since) {
  if (since < INSECTS.hushFor) return 0;
  return Math.min(1, (since - INSECTS.hushFor) / INSECTS.backIn);
}

/**
 * The insects' loops: { crickets, cicadas, meadow } gains 0..1. o: { terrain, night, temp (°C),
 * rain 0..1, snow (lying or falling), gale (wind: 1 a breeze), dust (a storm) 0..1, quiet 0..1
 * (insectQuiet) }.
 */
export function insectBed(o) {
  const out = { crickets: 0, cicadas: 0, meadow: 0 };
  const T = o.temp ?? 15;
  if (T < INSECTS.cold || o.snow) return out;
  // the rain, a gale and a storm of sand drown them and still them
  const weather = (1 - Math.min(1, (o.rain || 0) * 1.4)) * (1 - Math.min(1, Math.max(0, (o.gale ?? 1) - 1.2) / 1.2)) * (1 - Math.min(1, (o.dust || 0) * 2));
  const k = weather * (o.quiet ?? 1);
  if (k <= 0) return out;
  const warm = (lo, span) => Math.max(0, Math.min(1, (T - lo) / span));
  if (o.night) out.crickets = 0.35 * warm(INSECTS.cricket, 8) * k;
  else {
    out.cicadas = 0.3 * (CICADA[o.terrain] ?? 0.5) * warm(INSECTS.cicada, 6) * k;
    out.meadow = 0.2 * (MEADOW[o.terrain] ?? 0.5) * warm(INSECTS.meadow, 8) * k;
  }
  return out;
}

/** Whether it's warm, dry and still enough by day for a bug to drone past. */
export function bugWeather(o) {
  return !o.night && (o.temp ?? 15) >= INSECTS.meadow && !o.snow && (o.rain || 0) < 0.2 && (o.gale ?? 1) < 1.5 && (o.dust || 0) < 0.2;
}

/** The bird of prey over each country: its kind and call, how high it soars (m), its circle's
 *  radius (m), its speed (m/s) and wingspan (m). */
export const RAPTOR = {
  hills: { kind: 'buzzard', call: 'buzzard_mew', alt: [50, 110], ring: [40, 90], speed: 11, span: 1.25 },
  highlands: { kind: 'eagle', call: 'eagle_cry', alt: [90, 180], ring: [70, 140], speed: 14, span: 2.1 },
  desert: { kind: 'falcon', call: 'falcon_cry', alt: [60, 130], ring: [35, 70], speed: 16, span: 1.0 },
  coast: { kind: 'kite', call: 'kite_call', alt: [40, 90], ring: [40, 80], speed: 10, span: 1.5 },
};

/** How many birds of prey are about: none at night or in a storm, rain or snow falling; a pair
 *  in the mountains and the hills, otherwise one. */
export function raptorCount(o) {
  if (o.night || (o.rain || 0) > 0.3 || o.snowing || (o.gale ?? 1) >= 2 || (o.dust || 0) > 0.3) return 0;
  return !RAPTOR[o.terrain] ? 0 : o.terrain === 'highlands' || o.terrain === 'hills' ? 2 : 1;
}

/** Seconds until a bird of prey calls again: often when it's been disturbed, otherwise now and
 *  then. */
export function callGap(alarmed, rnd = Math.random) {
  return alarmed ? 2 + rnd() * 3 : 14 + rnd() * 26;
}

// ---- frogs and snakes --------------------------------------------------------------------------
// Frogs along the Balkan river, its lakes and streams: a croaking chorus on warm nights (and a
// little by day), louder in the rain, that falls silent when something comes crashing down to the
// water, and a plop or two as they jump in. Snakes basking in the open in the warm: an adder in the
// Balkan grass, a cobra in the Afghan hills, a saw-scaled viper in the desert, a puff adder in the
// scrub round Mogadishu, that hiss (or the viper rasps its scales) at whatever comes close, and
// slither off into cover.

export const FROGS = {
  cold: 10, // °C: too cold below this
  near: 25, // m from the water: the chorus at full strength within this
  far: 160, // m: and nothing beyond this
  hushNear: 30, // m: a vehicle moving this close to the water silences them
  plop: 22, // m: frogs jump in when a vehicle or someone on foot comes within this of the water
};

/** The frogs' chorus 0..1. o: { dist (m from the ear to the water), night, temp (°C), rain 0..1,
 *  snow, quiet 0..1 (insectQuiet), hush 0..1 (1: something has just come down to the water) }. */
export function frogChorus(o) {
  const T = o.temp ?? 15;
  if (T < FROGS.cold || o.snow || !Number.isFinite(o.dist)) return 0;
  const near = 1 - Math.max(0, Math.min(1, (o.dist - FROGS.near) / (FROGS.far - FROGS.near)));
  const warm = Math.min(1, (T - FROGS.cold) / 8);
  // they call at night, a few by day; the rain sets them all off
  const k = (o.night ? 1 : 0.2) * (1 + Math.min(1, o.rain || 0) * 0.6);
  return Math.min(0.6, 0.4 * near * warm * k) * (o.quiet ?? 1) * (1 - (o.hush || 0));
}

/** The snake of each country: its kind, warning sound, length (m) and colours. */
export const SNAKE = {
  hills: { kind: 'adder', warn: 'snake_hiss', len: 0.65, body: '#6e6a60', mark: '#2a2722', rears: false },
  highlands: { kind: 'cobra', warn: 'snake_hiss', len: 1.6, body: '#4a3a2a', mark: '#2a2018', rears: true },
  desert: { kind: 'viper', warn: 'viper_rasp', len: 0.6, body: '#c2a878', mark: '#7a6040', rears: false },
  coast: { kind: 'puffadder', warn: 'snake_hiss', len: 1, body: '#8a7350', mark: '#3a2c1c', rears: false },
};

/** How many snakes are out: only in the warm (and by day, or a hot night), none in the rain. */
export function snakeCount(o) {
  const T = o.temp ?? 15;
  if (!SNAKE[o.terrain] || T < 15 || (o.rain || 0) > 0.2 || o.snow || (o.night && T < 24)) return 0;
  return T >= 25 ? 6 : 4;
}

/** What a snake does about something d m away (moving: a vehicle on the move; foot: a man on
 *  foot): 'warn' (hiss, rear, hold its ground a moment), 'flee', or null. */
export function snakeAlarm(d, moving, foot) {
  if (foot) return d < 2.5 ? 'warn' : d < 6 ? 'flee' : null;
  if (moving) return d < 9 ? 'warn' : d < 28 ? 'flee' : null;
  return d < 12 ? 'flee' : null;
}

// ---- lizards and scorpions ---------------------------------------------------------------------
// Lizards basking on the warm ground by day (a green lizard in the Balkans, a rock agama in the
// Afghan hills, a spiny-tailed lizard in the desert that hisses and lashes its tail when it's
// cornered, a red-headed agama doing its push-ups round Mogadishu) that skitter off at a step or
// an engine; geckos chirping from the walls of the towns on warm nights; and scorpions out on the
// sand and the stones after dark (a few by day), that raise their sting, rasp, and scuttle off.

/** The lizard of each country: its kind, size (1: a hand long), colours (body, head), whether it
 *  bobs its head (an agama's push-ups) and its warning when cornered (or none: it just runs). */
export const LIZARD = {
  hills: { kind: 'greenlizard', size: 1.3, body: '#4a8a3a', head: '#3a6a2a', bobs: false, warn: null },
  highlands: { kind: 'rockagama', size: 1.2, body: '#7a6a58', head: '#9a8a70', bobs: true, warn: null },
  desert: { kind: 'spinytail', size: 2.4, body: '#c8a860', head: '#8a6a40', bobs: false, warn: 'lizard_hiss' },
  coast: { kind: 'agama', size: 1.2, body: '#3a4a7a', head: '#d0602a', bobs: true, warn: null },
};

/** The scorpion of each country (none in the Balkan hills): its colour and size (1: a finger). */
export const SCORPION = {
  highlands: { kind: 'scorpion', size: 1.1, body: '#3a3020' },
  desert: { kind: 'deathstalker', size: 1, body: '#c8b070' },
  coast: { kind: 'scorpion', size: 1.2, body: '#5a4830' },
};

/** How many lizards are out: by day in the warm, none in the rain or the snow. */
export function lizardCount(o) {
  const T = o.temp ?? 15;
  if (!LIZARD[o.terrain] || o.night || T < 12 || (o.rain || 0) > 0.2 || o.snow) return 0;
  return T >= 24 ? 8 : 5;
}

/** How many scorpions are out: mostly at night, in the warm, never in the rain. */
export function scorpionCount(o) {
  const T = o.temp ?? 15;
  if (!SCORPION[o.terrain] || T < 16 || (o.rain || 0) > 0.2 || o.snow) return 0;
  return o.night ? 6 : 2;
}

/** What a lizard or a scorpion does about something d m away (moving: a vehicle on the move;
 *  foot: someone on foot; warns: it has a warning): 'warn', 'flee' or null. */
export function critterAlarm(kind, d, moving, foot, warns) {
  if (kind === 'scorpion') {
    if (foot) return d < 1.5 ? 'warn' : d < 4 ? 'flee' : null;
    return d < (moving ? 12 : 4) ? 'flee' : null;
  }
  if (foot) return warns && d < 2 ? 'warn' : d < 6 ? 'flee' : null;
  return d < (moving ? 22 : 8) ? 'flee' : null;
}

/** Seconds until a gecko next chirps from a wall near the ear, or null when there are none (not
 *  night, too cool, or no geckos in that country). */
export function geckoGap(o, rnd = Math.random) {
  if (!o.night || (o.temp ?? 15) < 18 || (o.rain || 0) > 0.3 || !SCORPION[o.terrain]) return null;
  return 4 + rnd() * 10;
}

// ---- bats and owls -----------------------------------------------------------------------------
// Bats out hunting the insects on warm, still nights, flitting and jinking round the tank (a soft
// flutter as one swerves past the ear, a thin squeak now and then); and an owl or two calling
// from the dark: a tawny owl's hoots over the Balkan woods, an eagle owl's deep booms from the
// rocks of the Afghan hills and the desert, a barn owl's shriek over Mogadishu. Gunfire close by
// and the owls fall silent a while.

/** The owl of each country: its kind and its call. */
export const OWL = {
  hills: { kind: 'tawny', call: 'owl_hoot', n: 2 },
  highlands: { kind: 'eagleowl', call: 'eagle_owl_hoot', n: 1 },
  desert: { kind: 'eagleowl', call: 'eagle_owl_hoot', n: 1 },
  coast: { kind: 'barnowl', call: 'owl_screech', n: 1 },
};

export const NIGHTWINGS = {
  owlRange: 400, // m: owls further from the ear than this aren't heard
  owlPerch: [60, 250], // m from the tank
  owlHush: 60, // s an owl keeps quiet after gunfire close by
  owlScare: 300, // m: gunfire this close hushes an owl
  batRing: [15, 40], // m round the ear the bats hunt
  batHeight: [3, 15], // m above the ground
  flutter: 3, // m: a bat this close to the ear is heard going past
};

/** How many owls call: at night, but not in a gale or heavy rain. */
export function owlCount(o) {
  const K = OWL[o.terrain];
  if (!K || !o.night || o.gale || (o.rain || 0) > 0.5) return 0;
  return K.n;
}

/** Seconds until an owl calls again. */
export function owlGap(rnd = Math.random) { return 8 + rnd() * 17; }

/** Whether an owl is still silent, `since` s after gunfire near it. */
export function owlHushed(since) { return since < NIGHTWINGS.owlHush; }

/** How many bats are out: on mild, dry, still nights, more in the heat. */
export function batCount(o) {
  const T = o.temp ?? 15;
  if (!o.night || T < 10 || (o.rain || 0) > 0.1 || o.snow || o.gale) return 0;
  return T >= 20 ? 14 : 8;
}

// ---- the everyday birds ------------------------------------------------------------------------
// The small birds of each country, heard round the tank by day: a dawn chorus at first light; a
// blackbird, a cuckoo and a woodpecker in the Balkan woods; larks singing high over open ground;
// chukar partridges calling from the Afghan rocks; doves cooing, pigeons and sparrows round the
// houses; bulbuls in the gardens of Mogadishu and gulls along its shore. Gunfire close by and they
// fall silent (as the insects do), and come back slowly; none at night, in the rain or a gale.

/** Each country's birds: [sound, weight, where] (where: 'town' near the houses, 'open' away from
 *  them, 'sea' by the shore, 'spring' only in spring and summer, or any). */
export const BIRDS = {
  hills: [['blackbird_song', 3], ['cuckoo_call', 2, 'spring'], ['woodpecker_drum', 2, 'open'], ['lark_song', 2, 'open'], ['sparrow_chatter', 2, 'town'], ['pigeon_coo', 1, 'town']],
  highlands: [['partridge_call', 3, 'open'], ['lark_song', 2, 'open'], ['dove_coo', 2], ['bulbul_song', 1, 'town'], ['sparrow_chatter', 2, 'town'], ['pigeon_coo', 1, 'town']],
  desert: [['lark_song', 3, 'open'], ['dove_coo', 3], ['sparrow_chatter', 2, 'town'], ['pigeon_coo', 1, 'town']],
  coast: [['dove_coo', 3], ['bulbul_song', 3], ['gull_cry', 3, 'sea'], ['sparrow_chatter', 2, 'town'], ['pigeon_coo', 2, 'town']],
};

export const SONGBIRDS = {
  range: [25, 90], // m from the ear a bird calls
  dawn: [-0.6, 1.4], // h either side of sunrise the dawn chorus sings (strongest just after it)
  pigeons: 60, // m: gunfire this near the houses (by day) puts the pigeons up
  pigeonGap: 25, // s between flocks of pigeons going up
};

/** Whether the birds sing: by day, not in the rain, the falling snow, a gale or a sand storm. */
const singing = (o) => !o.night && (o.rain || 0) < 0.4 && !o.snowing && (o.gale ?? 1) < 1.6 && (o.dust || 0) < 0.3;

/** The dawn chorus 0..1. o: { hour, rise (sunrise, h), night, rain, snowing, gale, dust, quiet
 *  (insectQuiet), temp }: it swells at first light and fades through the first hour of the day;
 *  a thin one in the cold. */
export function dawnChorus(o) {
  if (!Number.isFinite(o.hour) || !Number.isFinite(o.rise)) return 0;
  const d = o.hour - o.rise, [a, b] = SONGBIRDS.dawn;
  if (d < a || d > b || (o.rain || 0) >= 0.4 || o.snowing || (o.gale ?? 1) >= 1.6 || (o.dust || 0) >= 0.3) return 0;
  const shape = d < 0.2 ? (d - a) / (0.2 - a) : 1 - (d - 0.2) / (b - 0.2);
  const cold = (o.temp ?? 15) < 0 ? 0.4 : 1;
  return Math.max(0, Math.min(1, shape)) * 0.4 * cold * (o.quiet ?? 1);
}

/** Seconds until the next bird calls near the ear, or null when none do. */
export function birdGap(o, rnd = Math.random) {
  if (!BIRDS[o.terrain] || !singing(o) || (o.quiet ?? 1) < 1) return null;
  const busy = o.season === 'winter' ? 2 : 1; // fewer in the winter
  return (6 + rnd() * 14) * busy;
}

/** Which bird calls: one of the country's, by where the ear is (o.town: near the houses, o.sea:
 *  by the shore) and the season. Null if none fits. */
export function pickBird(o, rnd = Math.random) {
  const list = (BIRDS[o.terrain] || []).filter(([, , w]) => !w || (w === 'town' ? o.town : w === 'open' ? !o.town : w === 'sea' ? o.sea : o.season !== 'autumn' && o.season !== 'winter'));
  let n = list.reduce((s, b) => s + b[1], 0) * rnd();
  for (const b of list) if ((n -= b[1]) < 0) return b[0];
  return null;
}
