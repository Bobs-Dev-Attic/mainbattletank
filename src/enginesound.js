// The turbine's moods, worked out from the tank's state: which extra engine loops to mix in (a rough
// or wrecked turbine, one straining in heat or cold) and which one-shots to fire (spooling up or
// down, a gear change, a damaged turbine's surge). Pure, so it can be tested without audio.

export const ENGINE = {
  rough: [0.35, 0.65], // hull damage over which the turbine goes from smooth to fully rough
  wreck: [0.6, 0.85], // ... and from rough to grinding, rattling, wrecked
  strain: [0.3, 0.9], // heat or cold strain (0..1) over which it labours
  up: 0.55, // load crossing up through this: spooling up (it must fall below `down` to re-arm)
  down: 0.35,
  gears: [3, 7, 12], // m/s at which the four-speed transmission changes gear
  gearSlack: 0.6, // m/s either side, so a speed hovering on a change doesn't hunt
  surgeFrom: 0.5, // hull damage from which a damaged turbine coughs and bangs now and then
};

const ramp = (v, [a, b]) => Math.max(0, Math.min(1, (v - a) / (b - a)));

/** How loud each extra engine loop is: { rough, wreck, strain } in 0..1. m: { running, dmg, strain } */
export function engineLayers(m) {
  if (!m.running) return { rough: 0, wreck: 0, strain: 0 };
  const dmg = m.dmg || 0;
  const wreck = ramp(dmg, ENGINE.wreck);
  return { rough: ramp(dmg, ENGINE.rough) * (1 - wreck * 0.5), wreck, strain: ramp(m.strain || 0, ENGINE.strain) };
}

/** The gear for a speed (0 = first). */
export function gearFor(speed, prev) {
  const v = Math.abs(speed), G = ENGINE.gears, k = ENGINE.gearSlack;
  let g = prev ?? G.filter((s) => v > s).length;
  while (g < G.length && v > G[g] + k) g++;
  while (g > 0 && v < G[g - 1] - k) g--;
  return g;
}

/**
 * The engine one-shots due this frame. s: state kept between calls ({} to start); m: { running,
 * rpm 0..1, speed m/s, dmg 0..1 }; t: seconds. Returns sound ids.
 */
export function engineEvents(s, m, t, rnd = Math.random) {
  const out = [];
  if (!m.running) { s.hi = undefined; s.gear = undefined; s.surgeAt = undefined; return out; }
  const r = m.rpm || 0;
  if (s.hi === undefined) s.hi = r >= ENGINE.up;
  else if (!s.hi && r >= ENGINE.up) { s.hi = true; out.push('turbine_spool_up'); }
  else if (s.hi && r <= ENGINE.down) { s.hi = false; out.push('turbine_spool_down'); }
  const g = gearFor(m.speed || 0, s.gear);
  if (s.gear !== undefined && g !== s.gear) out.push('transmission_shift');
  s.gear = g;
  const dmg = m.dmg || 0;
  if (dmg < ENGINE.surgeFrom) s.surgeAt = undefined;
  else if (s.surgeAt === undefined) s.surgeAt = t + 4 + rnd() * 10;
  else if (t >= s.surgeAt) { out.push('turbine_surge'); s.surgeAt = t + (5 + rnd() * 15) * (1.5 - dmg); }
  return out;
}
