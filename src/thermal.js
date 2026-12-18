// The thermal sight's display: white-hot (the default) or the heat map. Each is a look for the
// same picture: what is hot glows in it, the cold ground is dark in it, and the sight's marks are
// drawn in its ink. The THERMAL control steps through them: off, WHT, HEAT, off.
export const HUES = [
  // white-hot thermal: the heat picture
  { id: 'WHT', name: 'THERMAL', mode: 'thermal', hot: '#f4f4f4', warm: '#8c8c8c', bg: '#202020', fog: '#262626', light: '#ffffff', ink: '#ffffff' },
  // heat map ("ironbow"): the same heat picture in colour, the cold ground and sky deep blue and
  // purple, warm bodies orange and yellow, the hottest (engines, fires, the gun) white
  { id: 'HEAT', name: 'HEAT MAP', mode: 'thermal', palette: true, hot: '#f4f4f4', warm: '#8c8c8c', bg: '#202020', fog: '#262626', light: '#ffffff', ink: '#ffb347' },
];

/** Press THERMAL: from off to white-hot, then the heat map, then off. Mutates and returns c. */
export function stepThermal(c) {
  if (!c.thermal) { c.thermal = true; c.hue = 0; }
  else if ((c.hue || 0) < HUES.length - 1) c.hue = (c.hue || 0) + 1;
  else c.thermal = false;
  return c;
}

export const hueOf = (c) => HUES[c.hue || 0] || HUES[0];
