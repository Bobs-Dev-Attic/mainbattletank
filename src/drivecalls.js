// The commander's eyes on the road. With the player in the gunner's seat, looking down the gun
// sight while the tank is on the move, the commander watches the ground ahead and calls out
// what's in the way: a house, a wall, a barrier belt, a boulder, deep water, ice, a steep bank or
// a drop, rails, a bridge, a vehicle or a wreck, people. He looks along where the tank is
// heading (its turn included) as far as it will go in about five seconds, calls the nearest
// thing, and doesn't call the same thing twice in a row. Close enough that the tank had better
// stop, the call is urgent.
import { groundHeight, gridHeight, waterLevel, bridgeAt, laidAt, iceAt, terrainId } from './terrain.js';
import { hitBuilding } from './world.js';
import { hasRecording } from './audio.js';
import { HAZARD_LINES } from './sounds.js';

/** Each hazard: the words shown, and the commander's line for it (sounds.js HAZARD_LINES). */
export const HAZARDS = Object.fromEntries(Object.entries(HAZARD_LINES).map(([k, [words]]) => [k, { text: words.toUpperCase(), id: `vo_hz_${k}` }]));

export const CALLS = {
  every: 0.4, // s between looks
  minSpeed: 1.2, // m/s: slower than this, nothing to call
  ahead: 5, // s of travel looked ahead
  near: 16, far: 75, // m: the shortest and longest look
  step: 2, // m between samples
  half: 1.9, // m: the tank's half width
  gap: 2.5, // s between any two calls
  again: 22, // s before the same thing is called again
  kindAgain: 6, // s before the same kind of thing is called again
};

/** How far a tank at speed v (m/s) needs to stop, and some room. */
export const stopDistance = (v) => (v * v) / 6 + 8;

export class DriveCalls {
  constructor(game) { this.game = game; this.reset(); }

  reset() { this.t = 0; this.last = -1e9; this.seen = new Map(); this.kinds = new Map(); }

  update(dt) {
    const g = this.game, P = g.player, c = g.crew;
    if (!P || !P.alive || g.ended || c.station !== 'gunner') return;
    if ((this.t -= dt) > 0) return;
    this.t = CALLS.every;
    const st = P.st, v = st.speed;
    if (Math.abs(v) < CALLS.minSpeed) return;
    const hit = this.scan(st);
    if (!hit) return;
    const now = g.time;
    if (now - this.last < CALLS.gap) return;
    if (now - (this.seen.get(hit.key) ?? -1e9) < CALLS.again) return;
    if (now - (this.kinds.get(hit.kind) ?? -1e9) < CALLS.kindAgain) return;
    this.last = now; this.seen.set(hit.key, now); this.kinds.set(hit.kind, now);
    const H = HAZARDS[hit.kind], urgent = hit.d < stopDistance(Math.abs(v));
    if (urgent) g.report(`COMMANDER: ${H.text}`, H.id); // (the warning buzzer, if not recorded)
    else g.say(`COMMANDER: ${H.text}`, hasRecording(H.id) ? H.id : null);
  }

  /** The nearest hazard along the way the tank is going: { kind, key, d } or null. */
  scan(st) {
    const g = this.game, w = g.world, dir = Math.sign(st.speed), v = Math.abs(st.speed);
    const look = Math.max(CALLS.near, Math.min(CALLS.far, v * CALLS.ahead));
    let h = st.heading, x = st.x, z = st.z, prevG = groundHeight(x, z);
    const turn = (st.yawRate || 0) / Math.max(v, 1); // radians per metre
    const others = g.units.filter((u) => u !== g.player && Math.hypot(u.st.x - st.x, u.st.z - st.z) < look + 12);
    const people = g.soldiers.filter((s) => s.civ && s.alive && Math.hypot(s.x - st.x, s.z - st.z) < look + 6);
    for (let d = CALLS.step; d <= look; d += CALLS.step) {
      h += turn * CALLS.step * dir;
      x += Math.sin(h) * CALLS.step * dir; z += Math.cos(h) * CALLS.step * dir;
      const at = (kind, key) => ({ kind, key: `${kind}:${key}`, d });
      const cell = `${Math.round(x / 30)},${Math.round(z / 30)}`;
      if (d >= 6) {
        const b = hitBuilding(w.buildings, x, z, CALLS.half);
        if (b) return at(b.barrier ? 'barrier' : b.wall ? 'wall' : 'building', w.buildings.indexOf(b));
        if (g.mines && g.mines.fields && g.mines.fields.length && g.mines.blocked(x, z, CALLS.half)) return at('mines', cell);
        for (const p of w.propsNear ? w.propsNear(x, z, CALLS.half + 3) : []) {
          if (p.kind !== 'rock' || !p.solid || p.state === 'flat' || p.solid.r < 0.5) continue;
          if (Math.hypot(p.solid.x - x, p.solid.z - z) < p.solid.r + CALLS.half) return at('rock', `${Math.round(p.solid.x)},${Math.round(p.solid.z)}`);
        }
      }
      for (const u of others) {
        if (Math.hypot(u.st.x - x, u.st.z - z) > CALLS.half + 2.2) continue;
        if (!u.alive) return at('wreck', g.units.indexOf(u));
        if (u.side === 'civ' || u.side === g.player.side) return at('vehicle', g.units.indexOf(u));
      }
      for (const s of people) if (Math.hypot(s.x - x, s.z - z) < CALLS.half + 1.2) return at('people', cell);
      // the water: a bridge, the ice, a ford or too deep
      const B = terrainId() === 'hills' && bridgeAt(x, z); // (the river's bridges are in the hills)
      if (B) return at('bridge', `${Math.round(x / 200)},${Math.round(z / 200)}`);
      const lvl = waterLevel(x, z);
      if (lvl !== null && laidAt(x, z) === null) {
        if (iceAt(x, z) !== null) return at('ice', cell);
        const depth = lvl - gridHeight(x, z);
        if (depth > 1.0) return at('deep', cell);
        if (depth > 0.3) return at('ford', cell);
      }
      // the lie of the ground: a bank too steep, or a drop
      const gy = groundHeight(x, z), rise = (gy - prevG) / CALLS.step;
      if (rise > 0.5) return at('steep', cell);
      if (rise < -0.6) return at('drop', cell);
      prevG = gy;
      if (v > 5 && g.trains && g.trains.railNear(x, z, 2)) return at('rails', cell);
    }
    return null;
  }
}
