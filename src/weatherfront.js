// Weather that changes during a mission: cloud builds and it comes on to rain, the rain eases and
// it clears, a dust storm blows up into a sandstorm and blows itself out, the morning mist burns
// off once the sun is up, snow thickens or thins to flurries. A change is forecast on the radio,
// comes on over a couple of minutes (the cloud first, then the rain), and may be followed by
// another. Only the weather as briefed changes: weather picked on the menu stays as picked.
import { WEATHER } from './theatres.js';
import { play } from './audio.js';

// what each weather may turn into, by theatre ('*': any), with weights; null is a clear sky
const CHANGES = {
  clear: { desert: [['overcast', 2], ['duststorm', 3]], mogadishu: [['overcast', 3], ['drizzle', 1]], balkans: [['overcast', 4], ['drizzle', 1]], afghanistan: [['overcast', 3], ['flurries', 1]] },
  overcast: { desert: [[null, 3], ['duststorm', 2]], mogadishu: [[null, 2], ['drizzle', 3], ['rain', 1]], balkans: [[null, 2], ['drizzle', 3], ['rain', 3]], afghanistan: [[null, 2], ['flurries', 2], ['snow', 1]] },
  drizzle: { '*': [['rain', 3], ['overcast', 2]] },
  rain: { balkans: [['downpour', 2], ['thunderstorm', 1], ['drizzle', 2], ['overcast', 1]], '*': [['downpour', 1], ['drizzle', 2], ['overcast', 1]] },
  downpour: { '*': [['rain', 1]] },
  thunderstorm: { '*': [['rain', 1]] },
  mist: { '*': [[null, 3], ['overcast', 1]] },
  fog: { '*': [['mist', 1]] },
  densefog: { '*': [['fog', 1]] },
  duststorm: { desert: [['sandstorm', 2], [null, 3]] },
  flurries: { '*': [['snow', 2], ['overcast', 1]] },
  snow: { afghanistan: [['blizzard', 1], ['flurries', 2], ['wetsnow', 1]], '*': [['wetsnow', 1], ['flurries', 2]] },
  wetsnow: { '*': [['snow', 1]] },
  blizzard: { '*': [['snow', 1]] },
  sleet: { '*': [['rain', 1], ['wetsnow', 1]] },
};

/** What weather `key` (null: clear) may turn into in a theatre: a key, null (clear), or
 *  undefined if it doesn't change (the sandstorm, the oil fires and the night hold). */
export function nextWeather(key, theatre, r) {
  const by = CHANGES[key || 'clear'];
  const list = by && (by[theatre] || by['*']);
  if (!list) return undefined;
  let w = r * list.reduce((a, [, n]) => a + n, 0);
  for (const [k, n] of list) if ((w -= n) < 0) return k;
  return list[list.length - 1][0];
}

const lerp = (a, b, t) => a + (b - a) * t;
const hex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => hex(rgb(a).map((v, i) => lerp(v, rgb(b)[i], t)));
const NUM = ['dT', 'hum', 'gale', 'sun', 'hemi', 'dust', 'mist', 'see', 'thermalFar', 'wet', 'snow', 'whiteout', 'heat', 'glaze', 'slush'];
const BASE = { gale: 1, sun: 1, hemi: 1, see: 1, thermalFar: 1.8, dT: 0, dust: 0, mist: 0, wet: 0, snow: 0, whiteout: 0, heat: 0, glaze: 0, slush: 0 };

/** Weather a, part way (t, 0–1) to b: the sky and the air go over evenly; the precipitation
 *  comes on late and goes off early (cloud before rain, and clearing after it); the lightning
 *  only once it's mostly storm. T: the theatre (its own sky and haze stand for a clear day). */
export function blendWeather(a, b, t, T) {
  if (t <= 0) return a; if (t >= 1) return b;
  const A = a || {}, B = b || {}, o = {};
  for (const k of NUM) {
    const va = A[k] ?? (k === 'hum' ? T.climate?.hum ?? 50 : BASE[k]), vb = B[k] ?? (k === 'hum' ? T.climate?.hum ?? 50 : BASE[k]);
    o[k] = lerp(va, vb, t);
  }
  const fa = A.fog || T.fog, fb = B.fog || T.fog;
  o.fog = { color: mix(fa.color, fb.color, t), near: lerp(fa.near, fb.near, t), far: lerp(fa.far, fb.far, t) };
  const sa = A.sky || [T.sky.top, T.sky.horizon], sb = B.sky || [T.sky.top, T.sky.horizon];
  o.sky = [mix(sa[0], sb[0], t), mix(sa[1], sb[1], t)];
  if (A.sunColor || B.sunColor) o.sunColor = mix(A.sunColor || T.sun[0], B.sunColor || T.sun[0], t);
  const wa = A.wind || [0, 0], wb = B.wind || [0, 0];
  o.wind = [lerp(wa[0], wb[0], t), lerp(wa[1], wb[1], t)];
  // the precipitation: the old fading out by halfway, the new coming in from halfway on (or,
  // the same kind both sides, simply getting heavier or lighter)
  if (A.precip && A.precip === B.precip) {
    o.precip = A.precip; o.amt = lerp(A.amt ?? 1, B.amt ?? 1, t); o.look = t < 0.5 ? A.look : B.look;
  } else if (B.precip && t > 0.5) {
    o.precip = B.precip; o.amt = (B.amt ?? 1) * (t - 0.5) * 2; o.look = B.look;
  } else if (A.precip && t < 0.5) {
    o.precip = A.precip; o.amt = (A.amt ?? 1) * (1 - t * 2); o.look = A.look;
  }
  if (!o.precip) { o.precip = undefined; o.amt = 0; }
  o.lightning = (A.lightning && t < 0.4) || (B.lightning && t > 0.6);
  return o;
}

const SAY = {
  overcast: 'CLOUD BUILDING FROM THE WEST',
  drizzle: 'LIGHT RAIN MOVING IN', rain: 'RAIN MOVING IN', downpour: 'HEAVY RAIN COMING THROUGH', thunderstorm: 'THUNDERSTORMS MOVING IN',
  duststorm: 'WIND GETTING UP, DUST STORM COMING', sandstorm: 'SANDSTORM ROLLING IN. YOU WILL LOSE VISIBILITY, USE THERMALS',
  mist: 'FOG THINNING TO MIST', fog: 'FOG LIFTING A LITTLE',
  flurries: 'SNOW FLURRIES COMING', snow: 'SNOW MOVING IN', wetsnow: 'HEAVY WET SNOW COMING', blizzard: 'BLIZZARD COMING. VISIBILITY WILL DROP, USE THERMALS',
  clear: 'IT\'S CLEARING', clearAfterMist: 'THE MIST IS BURNING OFF',
};

/** A mission's changing weather. */
export class Fronts {
  constructor(game) { this.game = game; this.on = false; }

  /** key: the weather it starts in; changing: whether it may change (as briefed only). */
  reset(key, theatre, changing) {
    this.key = key; this.theatre = theatre; this.on = changing; this.front = null; this.tick = 0;
    this.game.gusty = false; this.rumble = undefined;
    // the first change, if any, a few minutes in (an hour of the day or so, by the clock)
    this.next = changing && Math.random() < 0.7 ? 150 + Math.random() * 300 : Infinity;
  }

  update(dt) {
    if (!this.on) return;
    const g = this.game, F = this.front;
    if (!F) {
      if ((this.next -= dt) > 0) return;
      // (mist and fog don't lift in the dark: they wait for the sun)
      if ((this.key === 'mist' || this.key === 'fog' || this.key === 'densefog') && (g.dark || 0) > 0.2) { this.next = 20; return; }
      const to = nextWeather(this.key, this.theatre, Math.random());
      if (to === undefined) { this.on = false; return; }
      this.front = { from: this.key, to, t: -40, len: 100 + Math.random() * 80 };
      const k = to === null ? (this.key === 'mist' || this.key === 'fog' ? 'clearAfterMist' : 'clear') : to;
      g.radioCall(`WEATHER: ${SAY[k] || 'THE WEATHER IS CHANGING'}.`, 'vo_wx_' + k.toLowerCase()); // (the forecast, forty seconds ahead of it)
      return;
    }
    F.t += dt;
    const k0 = Math.max(0, F.t / F.len), stormy = (to) => to && (WEATHER[to].precip || WEATHER[to].dust || WEATHER[to].whiteout);
    // the wind gets up ahead of rain, snow or dust; a storm's thunder rolls in from far off first
    g.gusty = stormy(F.to) && k0 < 0.7;
    if (F.to === 'thunderstorm' && k0 < 0.6 && (this.rumble = (this.rumble ?? 4) - dt) <= 0) {
      this.rumble = 12 + Math.random() * 14;
      play('thunder_distant', { vol: 0.3 + 0.55 * Math.min(1, (F.t + 40) / (F.len * 0.6 + 40)) });
    }
    if (F.t < 0 || (this.tick -= dt) > 0) return;
    this.tick = 2;
    const k = Math.min(1, F.t / F.len), T = g.world.T;
    g.applyWeather(blendWeather(F.from ? WEATHER[F.from] : null, F.to ? WEATHER[F.to] : null, k, T), k >= 1);
    if (k < 1) return;
    // it has come; perhaps another change later
    this.key = F.to; this.front = null; g.gusty = false; this.rumble = undefined;
    this.next = Math.random() < 0.5 ? 180 + Math.random() * 300 : Infinity;
  }
}
