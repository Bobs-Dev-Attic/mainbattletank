// The tracks, worked out from the tank's state: which track loops to mix in and how loud and fast
// (a slow crawl's creak and clank, the steady clatter at a cruise, the roar at full speed; the
// ground under them, hard or soft; a pivot turn's scrubbing squeal; a damaged track slapping
// loose) and which one-shots to fire (the slack running out with a clank as it moves off, a
// grinding skid on a hard stop). And for the other tracked vehicles, one track loop each, heard
// from where they are. Pure, so it can be tested without audio.

export const TRACKS = {
  vmax: 18, // m/s: the speed the layers are scaled to (the Abrams' top speed, about)
  slow: [0.3, 5], // m/s: the crawl layer fades in over the first, out by the second
  mid: [2, 7, 12, 16], // m/s: the cruise layer fades in, is full from 7 to 12, gives way by 16
  fast: [10, 16], // m/s: the full-speed layer fades in over these
  pivot: 0.12, // rad/s of turn from which a slow turn scrubs and squeals
  pivotSlow: 4, // m/s: the squeal is a turn on the spot's, gone by this speed
  moveOff: 0.6, // m/s: from standing (under 0.15 m/s for a second) past this: the slack runs out
  skid: 3.5, // m/s² of braking from 4 m/s or more: the tracks grind and slide
};

// what the ground does to the sound: hard (the steel rings out and clatters) or soft (muffled,
// squelching, hissing)
export const HARD = new Set(['road', 'rock', 'packed', 'gravel', 'ice']);
export const SOFT = new Set(['sand', 'wetsand', 'mud', 'snow', 'slush', 'grass']);

const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));

/**
 * How loud each track loop is (0..1) and how fast it plays. m: { speed m/s, yawRate rad/s, surf
 * (ground.js's surface kind), mobility 0..1 (under 1: a damaged track), alive }.
 * Returns { slow, mid, fast, hard, soft, pivot, loose, rate }.
 */
export function trackLayers(m) {
  const T = TRACKS, v = Math.abs(m.speed || 0), w = Math.abs(m.yawRate || 0);
  const none = { slow: 0, mid: 0, fast: 0, hard: 0, soft: 0, pivot: 0, loose: 0, rate: 1 };
  if (m.alive === false) return none;
  // a turn on the spot runs the tracks too (one forward, one back)
  const run = Math.max(v, w * 1.43); // (half the track base: each track's speed in a pivot)
  if (run < 0.05) return none;
  const slow = ramp(run, 0, T.slow[0]) * (1 - ramp(run, T.slow[0] + 1.5, T.slow[1]));
  const mid = ramp(run, T.mid[0], T.mid[1]) * (1 - ramp(run, T.mid[2], T.mid[3]) * 0.6);
  const fast = ramp(run, T.fast[0], T.fast[1]);
  const moving = Math.min(1, run / 2) * (0.4 + 0.6 * Math.min(1, run / T.vmax));
  const pivot = ramp(w, T.pivot, T.pivot * 3) * (1 - ramp(v, 1, T.pivotSlow));
  return {
    slow, mid, fast,
    hard: HARD.has(m.surf) ? moving : 0,
    soft: SOFT.has(m.surf) ? moving : 0,
    pivot,
    loose: (m.mobility ?? 1) < 1 && run > 0.3 ? Math.min(1, run / 3) : 0,
    rate: 0.55 + Math.min(1.2, run / T.vmax) * 0.9,
  };
}

/**
 * The track one-shots due this frame. s: state kept between calls ({} to start); m: { speed,
 * accel m/s², alive }; dt: the frame (s). Returns sound ids.
 */
export function trackEvents(s, m, dt) {
  const out = [], T = TRACKS, v = Math.abs(m.speed || 0);
  if (m.alive === false) { s.still = 0; s.skid = false; return out; }
  // standing still a moment, then off: the slack in the tracks runs out with a clank
  if (v < 0.15) s.still = (s.still || 0) + dt;
  else if (v > T.moveOff) { if ((s.still || 0) > 1) out.push('track_slack'); s.still = 0; }
  // braking hard from speed: the tracks grind and slide (once, until it's going again)
  const braking = (m.accel || 0) * Math.sign(m.speed || 0) < -T.skid && v > 4;
  if (braking && !s.skid) out.push('track_skid');
  if (braking) s.skid = true;
  else if (v > 4 && (m.accel || 0) * Math.sign(m.speed || 0) > -1) s.skid = false;
  return out;
}

// the other tracked vehicles' tracks: the heavy tanks' (ours, the T-72s, the bridge layer on an
// Abrams' hull) and the lighter, quicker rattle of a BMP's
// (and the running gear of the horse-drawn: a cart's or a wagon's wooden wheels creaking and rattling)
export const OTHER_TRACKS = { abrams: 'heavy_tracks', enemyTank: 'heavy_tracks', avlb: 'heavy_tracks', ifv: 'light_tracks', horsecart: 'cart_creak', wagon: 'cart_creak' };

/** How loud another vehicle's tracks (or wheels) are (0..1 before distance) and how fast they
 *  play, for its speed and turn; vmax: its top speed. */
export function otherTrack(speed, yawRate, vmax = TRACKS.vmax) {
  const run = Math.max(Math.abs(speed || 0), Math.abs(yawRate || 0) * 1.43), k = Math.min(1.2, run / vmax);
  return { gain: Math.min(1, run / Math.min(2.5, vmax * 0.4)) * (0.45 + 0.55 * Math.min(1, k)), rate: 0.6 + k * 0.8 };
}
