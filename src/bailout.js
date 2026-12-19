// Crews bailing out. When a tank or a fighting vehicle is knocked out, not everyone inside dies:
// a few seconds after the blast a hatch flies open, and one by one the men who lived haul
// themselves out, scramble across the deck and jump (or fall) off it. What becomes of each:
//   enemy crews: some fight on, with rifles and a grenade or two for anyone of ours who comes
//     close; some are hurt and crawl for cover; some get clear and then die on the ground; and
//     some come out with their hands up.
//   our crews (the player's tank and the platoon's): mostly hurt, sat by the wreck calling for a
//     medic and waving an arm; some unhurt, who take cover with their carbines; some who die.
import * as THREE from 'three';
import { play } from './audio.js';

const rnd = Math.random;

/** The crew of each kind of vehicle. */
export const CREW = { abrams: 4, enemyTank: 3, ifv: 3 };
/** Hatches, in the hull's frame: [right (m), up (share of the height), forward (share of half the
 *  length)]: the commander's, the loader's (the gunner follows the commander out), the driver's. */
const HATCHES = {
  abrams: [[0.55, 1, -0.05], [-0.55, 1, -0.05], [0, 0.66, 0.8]],
  enemyTank: [[0.45, 1, 0.05], [-0.45, 1, 0.05], [0, 0.66, 0.8]],
  ifv: [[0.45, 0.95, 0.2], [-0.45, 0.95, 0.2], [0.5, 0.9, -0.75]],
};
/** How many in each vehicle come out alive, on average (our Abrams' ammunition is behind
 *  blow-out panels; the others carry theirs round the crew). */
const LIVE = { blue: 0.6, red: 0.4 };

const LID_G = new THREE.BoxGeometry(0.62, 0.06, 0.62).translate(0, 0, -0.31);
const LID_M = new THREE.MeshLambertMaterial({ color: '#2f2e2a' });

/** What becomes of a crewman who got out. side 'blue' or 'red'; morale 0..1 (the enemy's). */
export function fateOf(side, morale = 0.5) {
  const r = rnd();
  if (side === 'blue') return r < 0.5 ? 'wounded' : r < 0.82 ? 'fight' : 'dies';
  const give = 0.12 + (1 - morale) * 0.3;
  return r < give ? 'surrender' : r < give + 0.3 ? 'fight' : r < give + 0.58 ? 'wounded' : 'dies';
}

/** How many of a crew of n come out: at least one from the player's own tank. */
export function survivors(n, side, own = false) {
  let k = 0;
  for (let i = 0; i < n; i++) if (rnd() < LIVE[side === 'blue' ? 'blue' : 'red']) k++;
  return own ? Math.max(1, k) : k;
}

export class Bailouts {
  constructor(game) { this.game = game; this.queue = []; this.lines = []; this.saidAt = {}; }

  /** u has just been knocked out (game.destroy). info.cooked: the ammunition went up (the turret
   *  thrown): nobody lives through that. */
  start(u, info = {}) {
    const g = this.game, n = CREW[u.kind];
    if (!n || info.cooked || (u.side !== 'blue' && u.side !== 'red')) return;
    const own = u === g.player;
    const k = survivors(n, u.side, own);
    if (!k) return;
    const from = info.by && info.by.st ? { x: info.by.st.x, z: info.by.st.z } : null;
    const hatches = HATCHES[u.kind];
    // away from whoever shot it, if we know: the far side of the hull
    let side = rnd() < 0.5 ? 1 : -1;
    if (from) { const r = u.world(1, 0, 0), dx = r.x - u.st.x, dz = r.z - u.st.z; side = (from.x - u.st.x) * dx + (from.z - u.st.z) * dz > 0 ? -1 : 1; }
    const fates = [];
    for (let i = 0; i < k; i++) fates.push(fateOf(u.side, g.redMorale ? g.redMorale.m : 0.5));
    if (own && !fates.includes('wounded') && !fates.includes('dies')) fates[0] = 'wounded'; // someone's always hurt
    let at = g.time + 1.4 + rnd() * 1.6;
    fates.forEach((fate, i) => {
      this.queue.push({ at, u, fate, hatch: hatches[i % hatches.length], side: i % 3 === 2 ? -side : side, from, first: i < hatches.length, own });
      at += 0.9 + rnd() * 1.4;
    });
    u.bailing = { wounded: fates.filter((f) => f === 'wounded' || f === 'dies').length, out: k };
  }

  update(dt) {
    const g = this.game;
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i];
      if (g.time < q.at) continue;
      this.queue.splice(i, 1);
      this.out(q);
    }
    for (let i = this.lines.length - 1; i >= 0; i--) if (g.time >= this.lines[i].at) { g.radioCall(this.lines[i].msg, this.lines[i].id); this.lines.splice(i, 1); }
    void dt;
  }

  /** One man out of the hatch. */
  out(q) {
    const g = this.game, u = q.u, spec = u.spec;
    if (!u.model || !u.model.root.parent) return; // the battle's over and cleared
    const h = [q.hatch[0], q.hatch[1] * spec.height, q.hatch[2] * spec.length / 2];
    const e = [q.side * (spec.width / 2 + 0.1), spec.height * 0.5, h[2] + (rnd() - 0.5) * 0.8];
    if (q.first) this.openHatch(u, h);
    const H = u.world(h[0], h[1], h[2]);
    const blue = u.side === 'blue';
    const s = g.addSoldier(H.x, H.z, false, { side: blue ? 'blue' : 'red', outfit: blue ? 'army' : u.outfit || crewOutfit(g) });
    const hurt = q.fate === 'wounded' || q.fate === 'dies';
    s.crew = { u, fate: q.fate, hurt, from: q.from, nades: q.fate === 'fight' && !blue ? 1 + (rnd() < 0.4 ? 1 : 0) : 0, bleedT: 4 + rnd() * 14, own: q.own };
    if (hurt) { s.hp = 2 + rnd() * 3; s.wound = 'leg'; }
    else if (rnd() < 0.25) s.wound = 'arm';
    s.startBail(u, h, e, { fall: hurt && rnd() < 0.7, limp: hurt });
    play('crew_shout', { at: H, ref: 25, vol: 0.8, rate: 0.9 + rnd() * 0.2 });
    if (blue && hurt && !this.saidAt[u.name]) {
      this.saidAt[u.name] = g.time;
      const w = u.bailing ? u.bailing.wounded : 1;
      const msg = q.own ? `THE CREW IS OUT: ${w} WOUNDED! MEDIC!` : `${u.name}: CREW IS OUT, ${w} WOUNDED! WE NEED A MEDIC!`;
      this.lines.push({ at: g.time + 2.5, msg, id: q.own ? 'vo_bail_own' : 'vo_bail_wing' });
      if (g.casevac) g.casevac.request(u); // sometimes a helicopter is sent for them (casevac.js)
    }
  }

  /** A hatch thrown open: the lid swung up, a gout of smoke from inside, the clang of it. */
  openHatch(u, h) {
    const root = u.model.root, H = u.world(h[0], h[1], h[2]);
    const lid = new THREE.Mesh(LID_G, LID_M);
    root.updateMatrixWorld(true);
    lid.position.copy(root.worldToLocal(new THREE.Vector3(H.x, H.y + 0.03, H.z)));
    lid.rotation.set(-1.9 - rnd() * 0.4, rnd() * 0.6 - 0.3, 0);
    root.add(lid);
    const g = this.game;
    g.effects.puffAt(H.x, H.y + 0.3, H.z, 1.1);
    play('hatch_open', { at: H, ref: 20, vol: 0.9 });
  }

  /** One of ours, hurt, calls out (and the arm goes up). */
  call(s) {
    const g = this.game, cp = g.camera.position;
    s.calling = 2.4;
    if ((s.x - cp.x) ** 2 + (s.z - cp.z) ** 2 > 250 * 250) return;
    play(rnd() < 0.6 ? 'crew_medic' : 'crew_help', { at: { x: s.x, y: s.y + 1, z: s.z }, ref: 30, vol: 1, rate: 0.95 + rnd() * 0.1 });
  }

  /** An enemy crewman came out with his hands up. */
  gaveUp(s) {
    const g = this.game, m = g.redMorale;
    if (m) m.surrendered++;
    if (g.time - (this.surrAt ?? -99) > 15) { this.surrAt = g.time; g.radioCall('THE CREW IS BAILING OUT WITH THEIR HANDS UP! CEASE FIRE ON THEM!', 'vo_enemy_surrender_vehicle'); }
    void s;
  }

  /** Where a crewman still fighting would lob a grenade: one of ours on foot within 28 m, or a
   *  vehicle within 18 m. */
  grenadeTarget(s) {
    const g = this.game;
    let best = null, bd = 28;
    for (const o of g.soldiers) {
      if (!o.alive || o.side !== 'blue') continue;
      const d = Math.hypot(o.x - s.x, o.z - s.z);
      if (d > 6 && d < bd) { bd = d; best = { x: o.x, y: o.y, z: o.z }; }
    }
    if (!best) for (const u of g.units) {
      if (!u.alive || u.side !== 'blue') continue;
      const d = Math.hypot(u.st.x - s.x, u.st.z - s.z);
      if (d > 6 && d < Math.min(bd, 18)) { bd = d; best = { x: u.st.x, y: u.st.y + (u.spec.height || 2), z: u.st.z }; }
    }
    return best;
  }

  clear() { this.queue = []; this.lines = []; this.saidAt = {}; }
}

/** The crews' uniform: whatever the infantry in this theatre wear (as enemymorale.js). */
function crewOutfit(g) {
  const T = g.world && g.world.T;
  return T && T.terrain === 'coast' ? 'militia' : T && T.terrain === 'hills' ? 'balkan' : 'army';
}
