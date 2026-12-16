// The time of year. It shifts the theatre's own temperature and humidity (so winter freezes the
// water and spring thaws it), tints the ground and the leaves, and sets what lies on the ground:
// spring's mud, winter's snow where it is cold enough. Autumn drops leaves from the trees.
//  dT, hum: offsets to the theatre's climate; wet, snow: what covers the ground; ground, leaf:
//  colour multipliers; haze: a view multiplier (summer heat haze).
export const SEASONS = {
  spring: { name: 'SPRING', note: 'Thaw and rain: bright new leaves, soft ground and mud on the low land.', dT: -3, hum: 12, wet: 0.45, snow: 0, ground: [0.9, 1.08, 0.86], leaf: [0.85, 1.2, 0.8], haze: 1 },
  summer: { name: 'SUMMER', note: 'Hot and dry: dusty going, a shimmering haze and dry, pale ground.', dT: 6, hum: -8, wet: 0, snow: 0, ground: [1.08, 1.02, 0.82], leaf: [1.05, 1.0, 0.85], haze: 0.9 },
  autumn: { name: 'AUTUMN', note: 'Cool and damp: red and gold leaves, and they come down as you pass.', dT: -4, hum: 8, wet: 0.2, snow: 0, ground: [1.05, 0.88, 0.68], leaf: [1.9, 0.85, 0.35], haze: 0.95 },
  winter: { name: 'WINTER', note: 'Bitter cold: bare dark trees, ice on the water and snow lying wherever it is freezing.', dT: -14, hum: 6, wet: 0.1, snow: 0.85, ground: [0.95, 0.97, 1.05], leaf: [0.55, 0.5, 0.45], haze: 1 },
};

/** The season to apply for a setting ('briefed' or unknown: none), or null. */
export function seasonOf(key) { return SEASONS[key] || null; }

/** What the season does to the ground once the air temperature is known: snow only lies where the
 *  day's temperature is near or below freezing, and not at all in a warm theatre's "winter". */
export function seasonGround(s, temp) {
  if (!s) return null;
  const snow = temp <= 1 ? s.snow : temp <= 4 ? s.snow * 0.4 : 0;
  return { wet: snow > 0 ? Math.max(0, s.wet - 0.2) : s.wet, snow, ground: s.ground, leaf: s.leaf };
}

const LEAVES = ['#b5471f', '#c9852a', '#d7a73a', '#8e3a1e'];
/** Autumn leaves drifting from the trees near the camera. */
export class LeafFall {
  constructor() { this.on = false; this.t = 0; }
  set(season) { this.on = season === SEASONS.autumn; this.t = 0; }
  update(dt, cam, world) {
    if (!this.on) return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.12;
    const trees = world.propsNear(cam.x, cam.z, 45).filter((p) => p.kind === 'palm' && p.state === 'ok');
    if (!trees.length) return;
    const p = trees[Math.floor(Math.random() * trees.length)], C = world.treefx.crownAt(p);
    world.treefx.piece('leaf', C.x + (Math.random() - 0.5) * 4, C.y - Math.random() * 2, C.z + (Math.random() - 0.5) * 4,
      (Math.random() - 0.5) * 1.5, -0.4, (Math.random() - 0.5) * 1.5, LEAVES[Math.floor(Math.random() * LEAVES.length)]);
  }
}
