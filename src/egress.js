// Out of a house: the people inside a house that's shot at, or burning, come out through its door,
// running, from just inside it. When the door is on the side the fire is coming from, the door is
// blocked, or the house is burning or coming down round them, some climb out of a window on the
// far side instead, and from upstairs, if it comes to that, they jump (and may hurt a leg).
// openings() and chooseExit() are pure; Egress runs them in the game.
import { play } from './audio.js';

const SIDES = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] };

/** A point on house b's wall (side, a: along it), off out from the face: world x, z, the way out. */
export function wallPoint(b, side, a, off = 0) {
  const [nx, nz] = SIDES[side], c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
  const lx = nx ? nx * (b.hw + off) : a, lz = nz ? nz * (b.hd + off) : a;
  return { x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c, ox: nx * c + nz * s, oz: -nx * s + nz * c };
}

/** House b's door and windows from its plan (city.js, world.js), in the world: x, z on the wall's
 *  face, ox, oz the way out, sill the height of the bottom of the opening over the ground. */
export function openings(b, ground = 0) {
  const P = b.plan;
  if (!P) return [];
  const foot = (b.y ?? ground) - ground, top = b.crumbled ? (b.h || P.roofY) * 0.7 : Infinity;
  const out = [];
  if (P.door) out.push({ kind: 'door', side: '+z', sill: 0, ...wallPoint(b, '+z', P.door.a) });
  for (const w of P.wins || []) {
    if (w.y + w.h / 2 > top) continue; // that storey has come down
    out.push({ kind: 'window', side: w.side, sill: Math.max(0, foot + w.y - w.h / 2), glass: !w.empty, ...wallPoint(b, w.side, w.a) });
  }
  return out;
}

/** How someone leaves house b, with danger at `threat` ({x, z}, or null): { kind: 'door' |
 *  'window', ... the opening } or null if there's no way out. o: clear(x, z) (is the ground there
 *  free to stand on), burning, frac (how far the house is gone, 0..1), rnd. */
export function chooseExit(b, threat, o = {}) {
  const rnd = o.rnd || Math.random, clear = o.clear || (() => true), ops = openings(b, o.ground);
  const facing = (p) => {
    if (!threat) return 0;
    const dx = threat.x - p.x, dz = threat.z - p.z, l = Math.hypot(dx, dz) || 1;
    return (p.ox * dx + p.oz * dz) / l;
  };
  const outside = (p, r) => clear(p.x + p.ox * r, p.z + p.oz * r);
  const door = ops.find((p) => p.kind === 'door' && outside(p, 1.4));
  let pWin = 0.12;
  if (!door) pWin = 1;
  else if (facing(door) > 0.35) pWin = 0.6;
  if (o.burning) pWin = Math.max(pWin, 0.45);
  if ((o.frac || 0) > 0.6) pWin = Math.max(pWin, 0.5);
  if (door && rnd() >= pWin) return door;
  const wins = ops.filter((p) => p.kind === 'window' && outside(p, 1.6));
  if (!wins.length) return door || null;
  // the low windows first, the ones facing away from the danger first; upstairs only when it's bad
  const desperate = !door || o.burning || (o.frac || 0) > 0.6;
  const low = wins.filter((p) => p.sill < 2.2), high = wins.filter((p) => p.sill >= 2.2);
  const pool = low.length ? (desperate && high.length && rnd() < 0.35 ? high : low) : desperate ? high : [];
  if (!pool.length) return door || null;
  const away = pool.filter((p) => facing(p) < 0.35), from = away.length ? away : pool.sort((p, q) => facing(p) - facing(q)).slice(0, 1);
  return from[Math.floor(rnd() * from.length)];
}

/** The game's side: people on their way out, and the jumpers. */
export class Egress {
  constructor(game) { this.game = game; this.out = []; }
  reset() { this.out = []; }

  /** Someone leaves house b (towards whatever `then` does with them once they're out): returns
   *  the civilian, or null. threat: {x, z} or null. o: { burning, frac, outfit }. */
  leave(b, threat, then, o = {}) {
    const g = this.game;
    let exit = chooseExit(b, threat, {
      clear: (x, z) => !g.blocked(x, z, 0.5, { noUnits: true }),
      burning: o.burning, frac: o.frac ?? (b.hp0 ? 1 - Math.max(0, b.hp) / b.hp0 : 0),
      ground: (b.y ?? 0) + 0.3,
    });
    // (a house without a plan: the door townlife.js found for it)
    if (!exit && !b.plan && g.town && g.town.door(b)) { const d = b.door; exit = { kind: 'door', x: d.x - Math.sin(d.out) * 1.3, z: d.z - Math.cos(d.out) * 1.3, ox: Math.sin(d.out), oz: Math.cos(d.out), sill: 0 }; }
    if (!exit) return null;
    const outfit = o.outfit || (g.folkOutfit ? g.folkOutfit() : 'civ');
    const head = Math.atan2(exit.ox, exit.oz);
    if (exit.kind === 'door') {
      // from just inside the doorway, running out and on a few steps
      const s = g.addCivilian(exit.x - exit.ox * 0.7, exit.z - exit.oz * 0.7, { outfit });
      s.heading = head; s.gait = 'run';
      this.out.push({ s, to: { x: exit.x + exit.ox * 3, z: exit.z + exit.oz * 3 }, t: 4, then });
      return s;
    }
    // over the sill and down: a scramble from the ground floor, a jump from upstairs
    const s = g.addCivilian(exit.x + exit.ox * 0.45, exit.z + exit.oz * 0.45, { outfit });
    s.heading = head;
    s.y += exit.sill;
    const hi = exit.sill >= 2.2;
    s.launch('jump', exit.ox * (hi ? 2.6 : 1.8), hi ? 1.4 : 1.8, exit.oz * (hi ? 2.6 : 1.8));
    if (exit.glass && (hi || Math.random() < 0.4)) play('glass_break', { at: { x: exit.x, y: s.y + 1, z: exit.z }, ref: 25, vol: 0.6 });
    this.out.push({ s, to: null, t: 8, then, window: true });
    return s;
  }

  update(dt) {
    if (!this.out.length) return;
    this.out = this.out.filter((e) => {
      const s = e.s;
      if (!s.alive) return false;
      e.t -= dt;
      if (e.to) {
        if (e.t > 0 && Math.hypot(s.x - e.to.x, s.z - e.to.z) > 0.8) { s.dest = { x: e.to.x, z: e.to.z }; s.gait = 'run'; return true; }
      } else if (e.t > 0 && (s.air || s.mode === 'down')) return true; // still coming down, or getting up
      if (e.then) e.then(s);
      return false;
    });
  }
}
