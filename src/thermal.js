// The thermal sight's display: white-hot (the default), green phosphor, or blue. Each is a hue for
// the same picture: what is hot glows in it, the cold ground is dark in it, and the sight's marks
// are drawn in its ink. The THERMAL control steps through them: off, WHT, GRN, BLU, off.
export const HUES = [
  { id: 'WHT', hot: '#f4f4f4', warm: '#8c8c8c', bg: '#202020', fog: '#262626', light: '#ffffff', ink: '#ffffff' },
  { id: 'GRN', hot: '#9cff80', warm: '#2f8a2c', bg: '#041a08', fog: '#06240c', light: '#7dff7a', ink: '#7dff7a' },
  { id: 'BLU', hot: '#8cc8ff', warm: '#2f68b4', bg: '#06101e', fog: '#081a30', light: '#78b4ff', ink: '#8cc4ff' },
];

/** Press THERMAL: from off to white-hot, then green, then blue, then off. Mutates and returns c. */
export function stepThermal(c) {
  if (!c.thermal) { c.thermal = true; c.hue = 0; }
  else if ((c.hue || 0) < HUES.length - 1) c.hue = (c.hue || 0) + 1;
  else c.thermal = false;
  return c;
}

export const hueOf = (c) => HUES[c.hue || 0] || HUES[0];
