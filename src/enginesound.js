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

// ---- the other tanks' engines ------------------------------------------------------------------
// Each of the nearest few armoured vehicles gets an engine of its own in the mix, heard from where
// it is: our Abrams a turbine's whine, the enemy's T-72s and BMPs a diesel's throb. Kinds, the
// loops they use and their pitch (a BMP's smaller diesel runs higher).
export const OTHER_ENGINES = {
  abrams: { idle: 'ally_turbine_idle', drive: 'ally_turbine_drive', rev: 'ally_turbine_spool', rate: 1 },
  enemyTank: { idle: 'enemy_diesel_idle', drive: 'enemy_diesel_drive', rev: 'enemy_diesel_rev', rate: 1 },
  ifv: { idle: 'enemy_diesel_idle', drive: 'enemy_diesel_drive', rev: 'enemy_diesel_rev', rate: 1.25 },
};
export const OTHER_MAX = 4; // engines heard at once
export const OTHER_RANGE = 450; // m: beyond this a tank's engine is lost in the rest

/**
 * The vehicles whose engines are heard: the nearest few running ones within range, not the
 * player's own (its engine is the cab's loops). Returns [{ u, d, eng }], nearest first.
 */
export function otherEngines(units, player, at, max = OTHER_MAX, range = OTHER_RANGE) {
  const out = [];
  for (const u of units) {
    const eng = OTHER_ENGINES[u.kind];
    if (!eng || u === player || !u.alive || !u.st || u.st.stall > 0) continue;
    const d = Math.hypot(u.st.x - at.x, u.st.z - at.z);
    if (d < range) out.push({ u, d, eng });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, max);
}
