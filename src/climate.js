// The air: temperature and humidity set by the theatre and the day's weather, and what they do.
//  - visibility: humid air hazes the view, and where the temperature is near the dew point it
//    mists up (a shorter fog, and the enemy sees no further than we do);
//  - the thermal sight: the colder the air the better the contrast, heat and wet air absorb it;
//  - ballistics: the density of the air changes the drag on a round (ballistics.js AIR), which the
//    fire-control computer, working to standard air, does not know about;
//  - morale: bitter cold, stifling heat and wet misery wear the crews down (game.js).
// Pure (unit-tested).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Air density relative to standard (15 °C, 50% humidity): thinner when hot, a touch thinner again
 *  when humid (water vapour is lighter than air). */
export function airDensity(temp, hum) {
  const base = 288.15 / (temp + 273.15);
  return base * (1 - 0.012 * (hum / 100) * clamp(temp, 0, 40) / 30);
}

/** theatre: { temp, hum }; weather: the WEATHER entry (dT: degrees off the theatre's, hum: its own
 *  humidity), or none. */
export function climateOf(base, weather, season) {
  const b = base || { temp: 18, hum: 50 };
  const temp = Math.round(b.temp + (season ? season.dT : 0) + ((weather && weather.dT) || 0));
  const hum = Math.round(clamp((weather && weather.hum) ?? b.hum + (season ? season.hum : 0), 5, 100));
  // haze from the humidity, and mist where the air is within two degrees of its dew point
  const spread = (100 - hum) / 5; // temperature minus dew point, near enough
  let vis = 1 - clamp((hum - 65) / 35, 0, 1) * 0.4;
  if (spread < 2) vis *= 0.7 + 0.15 * spread;
  const thermal = clamp(1 + (15 - temp) / 60, 0.75, 1.3) * (1 - 0.3 * clamp((hum - 60) / 40, 0, 1));
  const rho = airDensity(temp, hum);
  // dust: dry air and hot, baked ground raise plenty; damp air and wet ground keep it down
  let dust = clamp(1.45 - hum / 70, 0.08, 1.5) * (temp > 24 ? 1 + clamp((temp - 24) / 40, 0, 0.25) : temp < 2 ? 0.5 : 1);
  if (weather && (weather.precip || weather.wet || weather.snow)) dust *= 0.15;
  // exhaust: cold, damp air makes it a thick white plume; hot dry air thins it to nothing much
  const exhaust = clamp(0.55 + (16 - temp) / 22 + clamp((hum - 50) / 100, 0, 0.35), 0.4, 2.2);
  return { dust: Math.round(dust * 100) / 100, exhaust: Math.round(exhaust * 100) / 100, temp, hum, vis: Math.round(vis * 100) / 100, thermal: Math.round(thermal * 100) / 100, rho, dew: Math.round(temp - spread) };
}

/** What the crews' morale settles at in this weather (0 to 1; 0.75 is a comfortable day). */
export function moraleBase(c, weather) {
  let m = 0.75;
  if (c.temp < 5) m -= clamp((5 - c.temp) / 40, 0, 0.25);
  if (c.temp > 32) m -= clamp((c.temp - 32) / 30, 0, 0.2);
  if (c.hum > 80 && c.temp > 25) m -= 0.08;
  if (weather && (weather.wet || weather.snow)) m -= 0.05;
  if (weather && weather.night) m -= 0.03;
  return clamp(m, 0.3, 0.9);
}

/** Words for the display. */
export const moraleWord = (m) => (m > 0.8 ? 'HIGH' : m > 0.62 ? 'GOOD' : m > 0.45 ? 'FAIR' : m > 0.3 ? 'LOW' : 'BROKEN');

/** How much worse (above 1) or better the crews work at this morale. */
export const moraleSlack = (m) => 1 + (0.75 - m) * 0.6;
