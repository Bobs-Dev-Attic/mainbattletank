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

// ---- the other vehicles' engines ---------------------------------------------------------------
// Each of the nearest few vehicles gets an engine of its own in the mix, heard from where it is:
// our Abrams a turbine's whine, the enemy's T-72s and BMPs (and our bridge layer, on an M60's hull) a diesel's throb, a technical's tired
// petrol engine, a Humvee's diesel, a lorry's big diesel and the hiss of its air brakes, a motorbike's buzzing two-stroke. Kinds, the
// loops they use, their pitch (a BMP's smaller diesel runs higher, an 18-wheeler's lower), how
// loud they are (vol) and how far off they're heard (range, m). stop: a one-shot as it pulls up.
const TECH = { idle: 'technical_idle', drive: 'technical_drive', rev: 'technical_rev' };
const LORRY = { idle: 'truck_diesel_idle', drive: 'truck_diesel_drive', rev: 'truck_diesel_rev', stop: 'truck_air_brake' };
export const OTHER_ENGINES = {
  abrams: { idle: 'ally_turbine_idle', drive: 'ally_turbine_drive', rev: 'ally_turbine_spool', rate: 1, vol: 1, range: 450 },
  enemyTank: { idle: 'enemy_diesel_idle', drive: 'enemy_diesel_drive', rev: 'enemy_diesel_rev', rate: 1, vol: 1, range: 450 },
  avlb: { idle: 'enemy_diesel_idle', drive: 'enemy_diesel_drive', rev: 'enemy_diesel_rev', rate: 0.92, vol: 0.95, range: 420 }, // an M60's V-12 diesel
  ifv: { idle: 'enemy_diesel_idle', drive: 'enemy_diesel_drive', rev: 'enemy_diesel_rev', rate: 1.25, vol: 0.85, range: 400 },
  truck: { ...TECH, rate: 1, vol: 0.6, range: 250 }, // the enemy's technicals
  pickup: { ...TECH, rate: 1.06, vol: 0.5, range: 220 },
  humvee: { idle: 'humvee_idle', drive: 'humvee_drive', rev: 'humvee_rev', rate: 1, vol: 0.65, range: 280 },
  boxtruck: { ...LORRY, rate: 1.08, vol: 0.75, range: 300 },
  semi: { ...LORRY, rate: 0.9, vol: 0.9, range: 350 },
  motorcycle: { idle: 'moto_idle', drive: 'moto_drive', rev: 'moto_rev', rate: 1, vol: 0.45, range: 200 },
  // a bicycle: the chain whirring over the sprockets as it's pedalled, the freewheel ticking as it
  // coasts (pedal: pedalMix decides which, and it's silent standing)
  bicycle: { idle: 'bike_freewheel', drive: 'bike_chain', pedal: true, rate: 1, vol: 0.3, range: 60, ref: 6 },
  // the horse-drawn: a horse standing (a snort, a stamp, the harness jingling) and its hooves on
  // the move, a snort as it starts off (the cart's creaking wheels: tracksound.js's running gear)
  horsecart: { idle: 'horse_idle', drive: 'hooves', rev: 'horse_snort', rate: 1, vol: 0.4, range: 120, ref: 12 },
  wagon: { idle: 'horse_idle', drive: 'hooves', rev: 'horse_snort', rate: 0.94, vol: 0.5, range: 140, ref: 14 }, // a pair
  // helicopters: their turbines' whine (the rotor's beat is its own sound), at full volume a long
  // way out (ref, m); a Black Hawk spools up to lift off and winds down as it settles at the LZ
  hind: { idle: 'hind_turbine', drive: 'hind_turbine_load', rate: 1, vol: 1, range: 1500, ref: 120 },
  apache: { idle: 'apache_turbine', drive: 'apache_turbine_load', rate: 1, vol: 0.9, range: 1300, ref: 100 },
  // jets: the A-10's turbofans (its gun and its low pass have sounds of their own) and the F-117
  // far overhead; fast enough that their pitch rises coming in and falls going away (doppler)
  a10: { idle: 'a10_engine', drive: 'a10_engine_power', rate: 1, vol: 1.2, range: 3000, ref: 300, doppler: true },
  f117: { idle: 'f117_engine', drive: 'f117_engine', rate: 1, vol: 0.9, range: 3000, ref: 400, doppler: true },
  // the recon overhead (recon.js): HQ's quadcopter drone, the scout helicopter, the spotter plane
  drone: { idle: 'drone_buzz', drive: 'drone_buzz', rate: 1, vol: 0.6, range: 600, ref: 35 },
  scout: { idle: 'apache_turbine', drive: 'apache_turbine_load', rate: 1.22, vol: 0.7, range: 1200, ref: 80 }, // an OH-58's lighter turbine
  spotter: { idle: 'spotter_plane', drive: 'spotter_plane', rate: 1, vol: 0.7, range: 2000, ref: 150 },
  blackhawk: { idle: 'blackhawk_turbine', drive: 'blackhawk_turbine_load', rev: 'blackhawk_spool_up', stop: 'blackhawk_spool_down', rate: 1, vol: 1, range: 1400, ref: 110 },
};
export const OTHER_MAX = 6; // engines heard at once
export const OTHER_RANGE = 3000; // m: the furthest any is heard (each kind has its own range)

/** How loud an engine is d m off, as the mix plays it: full within its ref distance, falling away
 *  beyond (a jet's carries far further than a car's). */
export function loudness(eng, d) {
  const ref = eng.ref || 25;
  return eng.vol / (1 + Math.max(0, d - ref) / ref);
}

/**
 * The vehicles whose engines are heard: the loudest few running ones (by loudness(): the nearest,
 * a tank counting for more than a car, a jet carrying furthest), each within its range, not the
 * player's own (its engine is the cab's loops). Returns [{ u, d, eng, loud }], loudest first.
 */
export function otherEngines(units, player, at, max = OTHER_MAX, range = OTHER_RANGE) {
  const out = [];
  for (const u of units) {
    const eng = OTHER_ENGINES[u.kind];
    if (!eng || u === player || !u.alive || u.disabled || !u.st || u.st.stall > 0) continue;
    if (eng.pedal && Math.abs(u.st.speed || 0) < 0.1) continue; // a bicycle standing: nothing to hear
    const dy = at.y === undefined || u.st.y === undefined ? 0 : u.st.y - at.y;
    const d = Math.hypot(u.st.x - at.x, dy, u.st.z - at.z);
    if (d < Math.min(range, eng.range)) out.push({ u, d, eng, loud: loudness(eng, d) });
  }
  return out.sort((a, b) => b.loud - a.loud).slice(0, max);
}

/** A helicopter's engine load (0..1): ground idle when it is down on its skids, flight power in
 *  the air, more the faster it goes. */
export function heliLoad(flying, speed, vmax = 60) {
  return flying ? Math.min(1, 0.6 + 0.4 * Math.abs(speed || 0) / vmax) : 0.15;
}

/**
 * The aircraft: the helicopters in the air (or on the ground with their engines running) and the
 * support jet on its run, as things the engine mix can hear: { id, kind, alive, st: { x, y, z,
 * speed }, rpm }. Each keeps one such record.
 */
export function aircraft(g) {
  const out = [];
  for (const h of g.hinds || []) {
    if (!h.alive) continue;
    h.rpm = heliLoad(true, h.st.speed, 62);
    out.push(h);
  }
  const H = g.support && g.support.helo;
  if (H && H.obj) out.push(follow(H, 'apache', H.obj.position, true));
  // the jet: an A-10 throttled back diving in on the target, full power climbing out after
  const J = g.support && g.support.jet;
  if (J && J.obj && OTHER_ENGINES[J.type]) {
    const e = follow(J, J.type, J.obj.position, true);
    e.rpm = J.type === 'a10' ? (J.t < 0 ? 0.5 : 1) : 0.6;
    out.push(e);
  }
  // the recon circling overhead
  const R = g.recon, RK = { drone: 'drone', helo: 'scout', plane: 'spotter' }[R && R.on && R.kind];
  if (RK && R.obj) {
    if (R.engine && R.engine.kind !== RK) R.engine = null; // (a new mission's: a voice of its own)
    out.push(follow(R, RK, R.obj.position, true));
  }
  for (const m of g.choppers || []) {
    if (!m.obj || !m.alive || m.state === 'falling' || m.state === 'down' || m.state === 'gone') continue;
    out.push(follow(m, 'blackhawk', m.p, m.state !== 'ground'));
  }
  return out;
}
let heliId = 0;
/** The engine's record for an aircraft that isn't a unit, kept on it, its speed from how far it
 *  moved since the last frame. */
function follow(obj, kind, p, flying) {
  const e = obj.engine ||= { id: `heli${++heliId}`, kind, alive: true, st: { x: p.x, y: p.y, z: p.z, speed: 0 }, rpm: 0 };
  const now = performance.now() / 1000, dt = e.t ? now - e.t : 0;
  if (dt > 0) e.st.speed += (Math.hypot(p.x - e.st.x, p.z - e.st.z) / dt - e.st.speed) * Math.min(1, dt * 3);
  e.t = now; e.st.x = p.x; e.st.y = p.y; e.st.z = p.z;
  e.rpm = heliLoad(flying, e.st.speed);
  return e;
}

/** A bicycle's sound: silent standing; pedalled (the chain) while it holds or gains speed, coasting
 *  (the freewheel ticking) as it slows; both quicker the faster it goes. Returns { gain 0..1, rpm
 *  (0 coasting, 1 pedalling: the mix's idle/drive crossfade), rate }. */
export function pedalMix(speed, accel, vmax = 6.5) {
  const v = Math.abs(speed || 0);
  return { gain: Math.min(1, v / 0.8), rpm: (accel || 0) * Math.sign(speed || 1) < -0.15 ? 0 : 1, rate: 0.55 + Math.min(1.3, v / vmax) * 0.75 };
}
