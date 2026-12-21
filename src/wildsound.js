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
