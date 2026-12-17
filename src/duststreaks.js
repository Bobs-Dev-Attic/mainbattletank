// Dust, sand and snow storms on the screen: soft, blurry, horizontal streaks of blown sand (tan) or
// driven snow (white) racing across the view and veiling it, over a thin haze. Three layers of streaks, each drawn once to a canvas
// and slid along by the browser at its own speed (so nothing is worked out per frame but the
// gusting), nearer layers bigger, faster and fainter-edged. Thermal sights see through it.
const TILE = 1024;

/** One tile of streaks: soft lines, each drawn as a few widening, fainter strokes. */
function tile(seed, count, thick, tint) {
  const c = document.createElement('canvas');
  c.width = TILE; c.height = 512;
  const x = c.getContext('2d');
  let s = seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  x.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const y = rnd() * 512, len = 120 + rnd() * 520, x0 = rnd() * TILE, a = 0.1 + rnd() * 0.3, w = thick * (0.4 + rnd() * 1.4);
    for (const [k, f] of [[3, 0.25], [1.8, 0.4], [1, 0.7]]) {
      x.strokeStyle = `rgba(${tint}, ${a * f})`;
      x.lineWidth = w * k;
      for (const dx of [0, -TILE, TILE]) { // (wrapped, so the tile joins up)
        x.beginPath(); x.moveTo(x0 + dx, y + (rnd() - 0.5) * 2); x.lineTo(x0 + dx + len, y + (rnd() - 0.5) * 6); x.stroke();
      }
    }
  }
  return c.toDataURL();
}

export class DustVeil {
  constructor() {
    this.amount = 0; this.t = 0;
    const css = document.createElement('style');
    css.textContent = `@keyframes dustA { to { background-position-x: ${TILE}px; } }
      @keyframes dustB { to { background-position-x: ${TILE * 1.6}px; } }
      @keyframes dustC { to { background-position-x: ${TILE * 2.4}px; } }`;
    document.head.appendChild(css);
    const root = this.root = document.createElement('div');
    root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;display:none;overflow:hidden;background:rgba(190,155,105,0)';
    this.root = root;
    this.sets = {};
    this.layers = [];
    this.kind = '';
    document.body.appendChild(root);
  }

  /** The layers for a palette, drawn the first time it's needed. */
  build(kind) {
    if (!this.sets[kind]) {
      const snow = kind === 'snow';
      const t = snow ? ['240,246,252', '248,251,255', '232,240,248'] : ['214,182,132', '222,190,140', '205,170,118'];
      this.sets[kind] = [
        [tile(11, 46, 1.6, t[0]), 0.7, 'dustA 3.4s', 0.55],
        [tile(23, 34, 3.2, t[1]), 1.1, 'dustB 2.3s', 0.5],
        [tile(37, 20, 6.5, t[2]), 1.8, 'dustC 1.5s', 0.45],
      ].map(([img, size, anim, base]) => {
        const d = document.createElement('div');
        d.style.cssText = `position:absolute;inset:-10% 0;background:url(${img}) repeat;background-size:${TILE * size}px ${512 * size}px;animation:${anim} linear infinite;will-change:background-position`;
        d.dataset.base = base;
        return d;
      });
    }
    return this.sets[kind];
  }

  /** The weather in force (or none): dust storms are tan, blizzards and heavy snow white. */
  set(w) {
    const snow = !!(w && w.whiteout && !w.dust);
    this.amount = w ? (w.dust || w.whiteout || 0) : 0;
    this.haze = snow ? '236,242,248' : '190,155,105';
    const kind = snow ? 'snow' : 'dust';
    if (this.amount > 0 && kind !== this.kind) {
      this.root.replaceChildren(...this.build(kind));
      this.layers = this.build(kind);
      this.kind = kind; this.dirn = '';
    }
    this.root.style.display = this.amount > 0 ? 'block' : 'none';
  }

  update(dt, game) {
    if (this.amount <= 0) return;
    this.t += dt;
    const c = game.crew;
    // the thermal sight sees through the dust
    const thermal = c && c.thermal && c.view === 'inside' && (c.station === 'gunner' || c.station === 'commander');
    const gust = 0.75 + 0.25 * Math.sin(this.t * 0.7) * Math.sin(this.t * 0.23 + 1);
    const k = thermal ? 0.15 : 1;
    this.root.style.background = `rgba(${this.haze},${(0.1 * this.amount * gust * k).toFixed(3)})`;
    // the streaks race across the way the wind crosses the view: left to right or right to left,
    // and fewer of them when it blows head-on (the streaks in the world, stormfx.js, show that)
    const ac = game.storm ? game.storm.across(game.camera) : 1;
    const dirn = ac < 0 ? 'reverse' : 'normal', side = 0.45 + 0.55 * Math.min(1, Math.abs(ac) * 1.4);
    if (dirn !== this.dirn) { this.dirn = dirn; for (const d of this.layers) d.style.animationDirection = dirn; }
    this.layers.forEach((d, i) => { d.style.opacity = (Math.min(1, +d.dataset.base * this.amount * 1.6 * (0.8 + 0.4 * gust * (i + 1) / 3)) * k * side).toFixed(3); });
  }
}
