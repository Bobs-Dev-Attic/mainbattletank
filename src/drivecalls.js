// The commander's eyes on the road. With the player in the gunner's seat, looking down the gun
// sight while the tank is on the move, the commander watches the ground ahead and calls out
// what's in the way: a house, a wall, a barrier belt, a boulder, a telephone pole or a street
// light, deep water, ice, a steep bank or a drop, rails (and a train coming), a bridge, a vehicle
// or a wreck, people, our own troops, animals. He looks along
// where the tank is heading (its turn included) as far as it will go in about five seconds, calls
// the nearest thing, and doesn't call the same thing twice in a row. Close enough that the tank had better
// stop, the call is urgent.
import { groundHeight, gridHeight, waterLevel, bridgeAt, laidAt, iceAt, terrainId } from './terrain.js';
import { hitBuilding, propBlocks } from './world.js';
import { hasRecording } from './audio.js';
import { HAZARD_LINES, BLOCKED_LINES } from './sounds.js';

/** Each hazard: the words shown, and the commander's line for it (sounds.js HAZARD_LINES). */
export const HAZARDS = Object.fromEntries(Object.entries(HAZARD_LINES).map(([k, [words]]) => [k, { text: words.toUpperCase(), id: `vo_hz_${k}` }]));

/** What the commander calls out (not the trees of a wood, or a stack of tyres). */
const CALLED = new Set(Object.keys(HAZARD_LINES));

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
  train: 160, // m: a train this near a crossing on the way is coming through
};

/** Whether a street light, a tree, a burnt-out car or a stack of tyres stands within r of (x, z):
 *  the trunk or the post for the light and the trees (propBlocks has the others). */
function propBlocksAt(p, x, z, r) {
  if (p.kind === 'lamp') return Math.hypot(p.x - x, p.z - z) < 0.3 + r;
  if (p.kind === 'palm') return Math.hypot(p.x - x, p.z - z) < 0.3 * (p.s || 1) + r;
  return propBlocks(p, x, z, r);
}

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
    const hit = this.scan(st, { only: CALLED });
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

  /** The nearest hazard along the way the tank is going: { kind, key, d } or null. o (optional):
   *  { off: a heading this far from the hull's (radians), turn: radians per metre in place of
   *  the hull's turn, look: m to look, only: a Set of the kinds to look for, half: the half width
   *  to keep clear (m) }. */
  scan(st, o = {}) {
    const g = this.game, w = g.world, dir = Math.sign(st.speed) || 1, v = Math.abs(st.speed);
    const half = o.half ?? CALLS.half;
    const look = o.look ?? Math.max(CALLS.near, Math.min(CALLS.far, v * CALLS.ahead));
    let h = st.heading + (o.off || 0), x = st.x, z = st.z, prevG = groundHeight(x, z);
    const turn = o.turn ?? (st.yawRate || 0) / Math.max(v, 1); // radians per metre
    const others = g.units.filter((u) => u !== g.player && Math.hypot(u.st.x - st.x, u.st.z - st.z) < look + 12);
    const near = (x, z, r) => Math.hypot(x - st.x, z - st.z) < look + r;
    const people = g.soldiers.filter((s) => s.civ && s.alive && near(s.x, s.z, 6));
    // our own men, and the enemy who've given up
    const troops = g.soldiers.filter((s) => !s.civ && s.alive && (s.side === g.player.side || s.surrendered) && near(s.x, s.z, 6));
    const beasts = (g.dogs || []).filter((a) => a.alive && near(a.x, a.z, 6)); // dogs, cats, the stock and the deer
    // the trains out on the line: their cars, and their heads (a train bearing down on a crossing)
    const cars = [], heads = [];
    for (const T of (g.trains && g.trains.list) || []) if (T.state === 'run' && T.pos) { cars.push(...T.pos); heads.push(T.pos[0]); }
    for (let d = CALLS.step; d <= look; d += CALLS.step) {
      h += turn * CALLS.step * dir;
      x += Math.sin(h) * CALLS.step * dir; z += Math.cos(h) * CALLS.step * dir;
      const at = (kind, key) => (!o.only || o.only.has(kind) ? { kind, key: `${kind}:${key}`, d } : null);
      const cell = `${Math.round(x / 30)},${Math.round(z / 30)}`;
      if (d >= 6) {
        const b = hitBuilding(w.buildings, x, z, half);
        if (b) { const r = at(b.barrier ? 'barrier' : b.wall ? 'wall' : 'building', w.buildings.indexOf(b)); if (r) return r; }
        if (g.mines && g.mines.fields && g.mines.fields.length && g.mines.blocked(x, z, half)) { const r = at('mines', cell); if (r) return r; }
        for (const p of w.propsNear ? w.propsNear(x, z, half + 3) : []) {
          // a telephone pole still standing (snapped, it brings the live wires down)
          if (p.kind === 'pole' && p.state === 'ok' && Math.hypot(p.x - x, p.z - z) < 0.35 + half) { const r = at('pole', `${Math.round(p.x)},${Math.round(p.z)}`); if (r) return r; }
          if (p.state === 'ok' && p.kind !== 'rock' && p.kind !== 'pole') {
            const k = p.kind === 'lamp' ? 'lamp' : p.kind === 'palm' ? 'tree' : p.kind === 'wreck' ? 'wreck' : p.kind === 'tyres' ? 'tyres' : null;
            if (k && propBlocksAt(p, x, z, half)) { const r = at(k, `${Math.round(p.x)},${Math.round(p.z)}`); if (r) return r; }
            continue;
          }
          if (p.kind !== 'rock' || !p.solid || p.state === 'flat' || p.solid.r < 0.5) continue;
          if (Math.hypot(p.solid.x - x, p.solid.z - z) < p.solid.r + half) { const r = at('rock', `${Math.round(p.solid.x)},${Math.round(p.solid.z)}`); if (r) return r; }
        }
      }
      for (const u of others) {
        if (Math.hypot(u.st.x - x, u.st.z - z) > half + 2.2) continue;
        if (!u.alive) { const r = at('wreck', g.units.indexOf(u)); if (r) return r; }
        if (u.side === 'civ' || u.side === g.player.side) { const r = at('vehicle', g.units.indexOf(u)); if (r) return r; }
      }
      for (const s of people) if (Math.hypot(s.x - x, s.z - z) < half + 1.2) { const r = at('people', cell); if (r) return r; }
      for (const s of troops) if (Math.hypot(s.x - x, s.z - z) < half + 1.2) { const r = at('troops', cell); if (r) return r; }
      for (const a of beasts) if (Math.hypot(a.x - x, a.z - z) < half + 1.5) { const r = at('animal', cell); if (r) return r; }
      for (const c of cars) if (Math.hypot(c.x - x, c.z - z) < c.r + half) { const r = at('train', cell); if (r) return r; }
      if (heads.length && g.trains.railNear(x, z, half + 1) && heads.some((hd) => Math.hypot(hd.x - x, hd.z - z) < CALLS.train)) { const r = at('train', cell); if (r) return r; }
      // the water: a bridge, the ice, a ford or too deep
      const B = terrainId() === 'hills' && bridgeAt(x, z); // (the river's bridges are in the hills)
      if (B) { const r = at('bridge', `${Math.round(x / 200)},${Math.round(z / 200)}`); if (r) return r; }
      const lvl = waterLevel(x, z);
      if (lvl !== null && laidAt(x, z) === null) {
        if (iceAt(x, z) !== null) { const r = at('ice', cell); if (r) return r; }
        const depth = lvl - gridHeight(x, z);
        if (depth > 1.0) { const r = at('deep', cell); if (r) return r; }
        if (depth > 0.3) { const r = at('ford', cell); if (r) return r; }
      }
      // the lie of the ground: a bank too steep, or a drop
      const gy = groundHeight(x, z), rise = (gy - prevG) / CALLS.step;
      if (rise > 0.5) { const r = at('steep', cell); if (r) return r; }
      if (rise < -0.6) { const r = at('drop', cell); if (r) return r; }
      prevG = gy;
      if (v > 5 && g.trains && g.trains.railNear(x, z, 2)) { const r = at('rails', cell); if (r) return r; }
    }
    return null;
  }
}

// ---- the driver's own eyes ---------------------------------------------------------------------
// With the player at the gun (or anywhere but the driver's seat), the driver isn't blind: he keeps
// the tank off what would hurt it, and what it would hurt. When the way the tank is going runs into
// a house, a wall, a barrier, a boulder, a telephone pole or a street light, a tree, a wreck or
// another vehicle, people, our own troops or prisoners, animals, a mined lane, deep water or a
// drop, he looks either side for a clear line (the side you're already turning to
// first, then the nearer angle) and steers round it, then hands the steering back. If there's no
// way round and it's close, he stops the tank and says what's in the way (sounds.js
// BLOCKED_LINES); your next order moves her on. A tree or a stack of tyres he goes round if he
// can, and drives through if he can't. A train coming he doesn't try to beat: he holds short.

export const AVOID = {
  every: 0.2, // s between looks
  hold: 1.5, // s he keeps to the side he chose once the way is clear (so he doesn't dither)
  angles: [0.2, 0.35, 0.5, 0.7, 0.95, 1.25], // radians off the hull's heading he tries, each side
  margin: 8, // m past the obstacle a detour has to be clear for
  half: 2.8, // m: the half width he keeps clear (the hull, and room for the gun and the bustle)
  sayGap: 10, // s between his saying he's going round
  // the things that would hurt the tank (or that it would hurt)
  kinds: new Set(['building', 'wall', 'barrier', 'rock', 'pole', 'lamp', 'tree', 'tyres', 'deep', 'drop', 'mines', 'vehicle', 'wreck', 'people', 'troops', 'animal', 'train']),
  // what he goes round if he can, but drives on through if he can't (a tank shrugs off a tree)
  soft: new Set(['tree', 'tyres']),
  // what he doesn't try to go round: he holds short of it
  holdFor: new Set(['train']),
};

/** The first clear detour: tries each angle on the preferred side (1 or -1) and then the other,
 *  nearest first. clear(a) says if heading a off the hull's is clear. Returns the angle or null. */
export function pickDetour(clear, prefer = 1) {
  for (const a of AVOID.angles) for (const s of [prefer, -prefer]) if (clear(a * s)) return a * s;
  return null;
}

/** The steering (vehicle.js: -1..1, right +) that turns the hull toward a heading a radians off
 *  its own (left +), going forward (dir 1) or back (-1). */
export const steerToward = (a, dir) => -Math.sign(a) * Math.min(1, Math.abs(a) / 0.35) * (dir < 0 ? -1 : 1);

export class DriverAvoid {
  constructor(game, calls) { this.game = game; this.calls = calls; this.reset(); }
  reset() { this.t = 0; this.cur = null; this.side = 0; this.until = -1e9; this.saidAt = -1e9; }

  /** Whether the driver is driving on the player's orders (not his own seat, not the platoon's). */
  active() {
    const g = this.game, P = g.player, c = g.crew;
    return P && P.alive && !g.ended && c.station !== 'driver' && c.drv !== 'squad' && !P.aiDrives && (c.drv === 'fwd' || c.drv === 'back');
  }

  /** The steering he puts on, or null to leave it as ordered. May stop the tank. He looks again
   *  every moment, even while going round, so a detour doesn't run him into something else. */
  update(dt) {
    const g = this.game;
    if (!this.active()) { this.cur = null; this.side = 0; return null; }
    if ((this.t -= dt) > 0) return this.cur;
    this.t = AVOID.every;
    this.cur = this.look();
    if (this.cur === null && g.time > this.until) this.side = 0; // (round it: forget which side)
    return this.cur;
  }

  look() {
    const g = this.game, st = g.player.st, v = Math.abs(st.speed), dir = Math.sign(st.speed) || (g.crew.drv === 'back' ? -1 : 1);
    if (v < CALLS.minSpeed) return null;
    const look = Math.max(CALLS.near, Math.min(45, v * 4));
    const hit = this.calls.scan(st, { only: AVOID.kinds, look, half: AVOID.half });
    if (!hit) return null;
    if (AVOID.holdFor.has(hit.kind)) { if (hit.d < stopDistance(v) + 12) this.stop(hit.kind); return null; }
    const ahead = { only: AVOID.kinds, turn: 0, look: Math.min(look, hit.d) + AVOID.margin, half: AVOID.half };
    if (!this.calls.scan(st, ahead)) return 0; // (only the turn takes it there: he holds her straight)
    // the side he's already going round on, else the side you're turning to, else either
    const prefer = this.side || (g.crew.drvTurn ? -Math.sign(g.crew.drvTurn) : Math.random() < 0.5 ? 1 : -1);
    const a = pickDetour((off) => !this.calls.scan(st, { ...ahead, off }), prefer);
    if (a === null) {
      if (hit.d < stopDistance(v) + 4 && !AVOID.soft.has(hit.kind)) this.stop(hit.kind);
      return null;
    }
    this.side = Math.sign(a); this.until = g.time + AVOID.hold;
    if (g.time - this.saidAt > AVOID.sayGap) { this.saidAt = g.time; g.intercom('DRIVER: GOING ROUND IT.', 'vo_driver_around'); }
    return steerToward(a, dir);
  }

  /** No way round: he stops the tank and says what's in the way. Your next order moves her on. */
  stop(kind) {
    const g = this.game, L = BLOCKED_LINES[kind];
    g.crew.drv = 'stop';
    g.intercom(`DRIVER: ${(L ? L[0] : "Can't get round it. Stopping.").toUpperCase()}`, `vo_drv_stop_${kind}`);
  }
}

// ---- the platoon's drivers ---------------------------------------------------------------------
// The other tanks of the platoon (and our other vehicles) keep off the same things: units.js asks
// what's at a point along the way it's feeling ahead. The houses, barriers, boulders and the
// ground it already minds itself (blockedAt); these are the rest, which its route planner doesn't
// know about.

/** What would be hit at (x, z) within r: a kind from AVOID.kinds, or null. Built once a look
 *  (hazardsNear) for the ground round (cx, cz) out to R. */
export function hazardsNear(g, cx, cz, R, self) {
  const w = g.world, near = (x, z) => Math.hypot(x - cx, z - cz) < R;
  const side = self ? self.side : 'blue';
  const people = g.soldiers.filter((s) => s.alive && near(s.x, s.z) && (s.civ || s.side === side || s.surrendered));
  const beasts = (g.dogs || []).filter((a) => a.alive && near(a.x, a.z));
  const cars = [], heads = [];
  for (const T of (g.trains && g.trains.list) || []) if (T.state === 'run' && T.pos) { cars.push(...T.pos); heads.push(T.pos[0]); }
  return (x, z, r) => {
    for (const p of w.propsNear ? w.propsNear(x, z, r + 3) : []) {
      if (p.state !== 'ok') continue;
      if (p.kind === 'pole' && Math.hypot(p.x - x, p.z - z) < 0.35 + r) return 'pole';
      const k = p.kind === 'lamp' ? 'lamp' : p.kind === 'palm' ? 'tree' : p.kind === 'wreck' ? 'wreck' : p.kind === 'tyres' ? 'tyres' : null;
      if (k && propBlocksAt(p, x, z, r)) return k;
    }
    for (const s of people) if (Math.hypot(s.x - x, s.z - z) < r + 1.2) return s.civ ? 'people' : 'troops';
    for (const a of beasts) if (Math.hypot(a.x - x, a.z - z) < r + 1.5) return 'animal';
    for (const c of cars) if (Math.hypot(c.x - x, c.z - z) < c.r + r) return 'train';
    if (heads.length && g.trains.railNear(x, z, r + 1) && heads.some((h) => Math.hypot(h.x - x, h.z - z) < CALLS.train)) return 'train';
    return null;
  };
}

/** The kinds a vehicle waits for rather than pushing past when there's no way round (people and
 *  animals move off; a train goes by). */
export const WAIT_FOR = new Set(['people', 'troops', 'animal', 'train']);
