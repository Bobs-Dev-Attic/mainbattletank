// The time of day: a clock that runs through the mission (an hour of the day every four minutes),
// the sun climbing or setting with it, the light, the sky and the shadows following. A mission
// starts at an hour that suits its briefing (a night raid in the small hours, a dusk mission an
// hour before sunset, a day mission any time from first light to late afternoon), different each
// time it's played. And the weather as briefed varies a little from run to run.

/** Real seconds per hour of the day. */
export const HOUR = 240;

// the latitude of each theatre, degrees north
const LAT = { desert: 30, mogadishu: 2, balkans: 44, afghanistan: 34 };
// the sun's declination by season (none given: the equinox)
const DEC = { summer: 21, winter: -21, spring: 4, autumn: -4 };
const D = Math.PI / 180;

export const latOf = (theatre) => LAT[theatre] ?? 32;
export const decOf = (season) => DEC[season] ?? 0;

/** Where the sun is at an hour (0–24, local solar time): elevation and azimuth (from north,
 *  clockwise), in radians. */
export function sunAt(hour, lat, dec) {
  const H = (hour - 12) * 15 * D, f = lat * D, d = dec * D;
  const se = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  const elev = Math.asin(Math.max(-1, Math.min(1, se)));
  const ce = Math.cos(elev) || 1e-6;
  let az = Math.acos(Math.max(-1, Math.min(1, (Math.sin(d) - Math.sin(elev) * Math.sin(f)) / (ce * Math.cos(f)))));
  if (Math.sin(H) > 0) az = 2 * Math.PI - az; // afternoon: west of south
  return { elev, az };
}

/** The hours of sunrise and sunset (the centre of the sun on the horizon). */
export function sunTimes(lat, dec) {
  const c = -Math.tan(lat * D) * Math.tan(dec * D);
  const h0 = Math.acos(Math.max(-1, Math.min(1, c))) / D / 15;
  return { rise: 12 - h0, set: 12 + h0 };
}

/** A direction toward the sky from elevation and azimuth, in the world's axes: north is +z and
 *  east is −x (as the compass reads a heading). */
export function skyDir(elev, az) {
  return { x: -Math.cos(elev) * Math.sin(az), y: Math.sin(elev), z: Math.cos(elev) * Math.cos(az) };
}

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What the sun's height makes of the light: dark (0 by day, 1 at full night), sun (its strength,
 *  0–1), gold (the warm low light of sunrise and sunset, and the afterglow, 0–1). */
export function lightAt(elev) {
  const deg = elev / D;
  return {
    dark: smooth(2, -12, deg),
    sun: Math.pow(smooth(-1.5, 28, deg), 0.8),
    gold: Math.max(0, 1 - Math.abs(deg - 1.5) / (deg > 1.5 ? 12 : 9)),
  };
}

/** The hour a mission starts. light: 'night', 'dusk', 'dawn' or 'day' (any time from first light
 *  to late afternoon), or a chosen time: 'morning', 'noon', 'afternoon'. r: a random 0–1. */
export function startHour(light, t, r) {
  switch (light) {
    case 'night': return (21 + r * 2.5) % 24; // (dark till the small hours, whatever the season)
    case 'dusk': return t.set - 1 + r * 0.6;
    case 'dawn': return t.rise - 0.8 + r * 0.6;
    case 'morning': return t.rise + 2 + r;
    case 'noon': return 11.5 + r;
    case 'afternoon': return t.set - 3.5 + r;
    default: {
      // a day mission: mostly in full day, now and then at first light or late in the afternoon
      if (r < 0.15) return t.rise - 0.4 + (r / 0.15) * 0.8;
      if (r < 0.85) return t.rise + 1.5 + ((r - 0.15) / 0.7) * (t.set - t.rise - 4.5);
      return t.set - 2.6 + ((r - 0.85) / 0.15) * 1.2;
    }
  }
}

/** The light a mission's weather calls for: night and dusk are times of day, not weather. */
export const lightOf = (weatherKey) => (weatherKey === 'night' ? 'night' : weatherKey === 'dusk' ? 'dusk' : weatherKey === 'mist' || weatherKey === 'fog' || weatherKey === 'densefog' ? 'dawn' : 'day');

// the weather as briefed, and what it may turn out to be on the day: [key, weight]
const VARY = {
  clear: {
    desert: [[null, 70], ['overcast', 10], ['mist', 8], ['duststorm', 12]],
    mogadishu: [[null, 70], ['overcast', 15], ['drizzle', 10], ['mist', 5]],
    balkans: [[null, 50], ['overcast', 20], ['mist', 12], ['drizzle', 10], ['rain', 8]],
    afghanistan: [[null, 60], ['overcast', 20], ['mist', 10], ['flurries', 10]],
  },
  overcast: {
    desert: [['overcast', 70], [null, 15], ['duststorm', 15]],
    mogadishu: [['overcast', 65], ['drizzle', 25], [null, 10]],
    balkans: [['overcast', 55], ['drizzle', 18], ['mist', 12], ['rain', 15]],
    afghanistan: [['overcast', 60], ['flurries', 20], ['mist', 10], [null, 10]],
  },
  rain: { balkans: [['rain', 60], ['drizzle', 20], ['downpour', 20]] },
  snow: { balkans: [['snow', 60], ['flurries', 15], ['wetsnow', 25]], afghanistan: [['snow', 65], ['flurries', 15], ['wetsnow', 20]] },
};

/** The weather on the day, for a mission briefed as weatherKey (null: clear) in a theatre.
 *  Weather the briefing turns on (a sandstorm, a blizzard, the oil fires, the night) stands. */
export function dayWeather(weatherKey, theatre, r) {
  const list = (VARY[weatherKey || 'clear'] || {})[theatre];
  if (!list) return weatherKey;
  let w = r * list.reduce((a, [, n]) => a + n, 0);
  for (const [k, n] of list) if ((w -= n) < 0) return k;
  return weatherKey;
}

/** "0547": an hour of the day as the army writes it. */
export function clockText(hour) {
  const m = Math.floor((((hour % 24) + 24) % 24) * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`;
}
