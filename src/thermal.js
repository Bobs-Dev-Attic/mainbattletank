// The thermal sight's display: white-hot (the default), green phosphor, or blue. Each is a hue for
// the same picture: what is hot glows in it, the cold ground is dark in it, and the sight's marks
// are drawn in its ink. The THERMAL control steps through them: off, WHT, HEAT, GRN, BLU, off.
export const HUES = [
  // white-hot thermal: the heat picture
  { id: 'WHT', name: 'THERMAL', mode: 'thermal', hot: '#f4f4f4', warm: '#8c8c8c', bg: '#202020', fog: '#262626', light: '#ffffff', ink: '#ffffff' },
  // heat map: the same heat picture, but with a gradient from cold (blue) through purple and red
  // to orange, yellow and white for the hottest things
  { id: 'HEAT', name: 'HEAT MAP', mode: 'thermal', palette: true, hot: '#f4f4f4', warm: '#8c8c8c', bg: '#202020', fog: '#262626', light: '#ffffff', ink: '#ffb347' },
  // the first generation of night vision: green phosphor, grainy, bright centre, blooming lights
  { id: 'GRN', name: 'NIGHT VISION', mode: 'nv', light: '#5dff6a', ink: '#7dff7a', res: 0.55, hard: false, gain: 6, grain: 0.3, bloom: 0.35, edge: 1, scan: 0 },
  // starlight: cold blue, a fraction of the resolution (big blocks), a scan flicker
  { id: 'BLU', name: 'STARLIGHT', mode: 'nv', light: '#5a9bff', ink: '#8cc4ff', res: 0.2, hard: true, gain: 8, grain: 0.18, bloom: 0.15, edge: 0.35, scan: 0.1 },
];

/** Press THERMAL: from off to white-hot, then green, then blue, then off. Mutates and returns c. */
export function stepThermal(c) {
  if (!c.thermal) { c.thermal = true; c.hue = 0; }
  else if ((c.hue || 0) < HUES.length - 1) c.hue = (c.hue || 0) + 1;
  else c.thermal = false;
  return c;
}

/** A light-amplifying sight (not the heat picture)? */
export const isNV = (c) => !!(c.thermal && hueOf(c).mode === 'nv');
export const hueOf = (c) => HUES[c.hue || 0] || HUES[0];
