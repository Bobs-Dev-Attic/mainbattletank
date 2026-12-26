// How the enemy's men on foot fight as a squad, not each on his own (each man's own drills, cover,
// peeking out to shoot, going to ground under fire, are in infantry.js):
//
//  • FIRE AND MOVEMENT. In contact, a squad splits in two. The base of fire, its machine gun and
//    half the riflemen, stays in cover and keeps up fire on the enemy; the manoeuvre team rushes
//    forward in short bounds, a pair at a time, from cover to cover ("I'm up, he sees me, I'm
//    down"), while the rest of it covers them. Then the next pair goes.
//  • THE MACHINE GUN AS THE BASE OF FIRE. It never bounds: it lies behind its gun and fires to
//    keep heads down while the others move.
//  • TANK HUNTING FROM THE FLANK. Against armour the manoeuvre team, with the RPGs, works round to
//    the tank's side, into RPG range, where its armour is thin and its gun isn't pointing.
//  • THE RPG VOLLEY. RPG gunners of a squad that can all fire at the same vehicle wait a moment
//    for each other and fire together, so the crew can't answer them one at a time.
//  • PICK UP THE LAUNCHER. When an RPG gunner falls, the nearest rifleman runs to him and takes it.
//  • BREAK CONTACT. A squad that has lost most of its men, or (irregulars) a tank right on top of
//    it with no RPG left to fight it, pulls back to cover farther off.

const rnd = Math.random;

export const BOUND = { len: [16, 26], cycle: [4, 6] }; // m a rush covers; s between rushes
export const RPG_STAND = 220; // m from a tank the RPG team works round to
export const VOLLEY_WAIT = 1.5; // s the first RPG gunner waits for the others

/** The spot `range` m from a target (x, z, heading) toward its flank (square on and a little
 *  behind), on the side nearer to `from`; but no more than maxTurn round from the bearing `from`
 *  is on now, so the team closes in as it works round (each look, a little farther round). */
export function flankPoint(t, from, range = RPG_STAND, maxTurn = 0.9) {
  const rx = Math.cos(t.heading), rz = -Math.sin(t.heading); // the target's right
  const side = (from.x - t.x) * rx + (from.z - t.z) * rz >= 0 ? 1 : -1;
  const bx = -Math.sin(t.heading) * 0.35, bz = -Math.cos(t.heading) * 0.35;
  const want = Math.atan2(rx * side + bx, rz * side + bz), now = Math.atan2(from.x - t.x, from.z - t.z);
  const turn = Math.atan2(Math.sin(want - now), Math.cos(want - now));
  const a = now + Math.max(-maxTurn, Math.min(maxTurn, turn));
  return { x: t.x + Math.sin(a) * range, z: t.z + Math.cos(a) * range };
}

/** The end of a rush of `len` m from (x, z) toward goal (no farther than the goal). */
export function boundStep(from, goal, len) {
  const dx = goal.x - from.x, dz = goal.z - from.z, d = Math.hypot(dx, dz);
  if (d <= len) return { x: goal.x, z: goal.z };
  return { x: from.x + (dx / d) * len, z: from.z + (dz / d) * len };
}

/** Split a squad's men into the base of fire (the machine guns and every other rifleman) and the
 *  manoeuvre team (the RPGs and the rest). */
export function teamsOf(men) {
  const base = [], move = [];
  let k = 0;
  for (const s of men) {
    if (s.mg) base.push(s);
    else if (s.rpg) move.push(s);
    else (k++ % 2 ? move : base).push(s);
  }
  // a squad of riflemen and RPGs only still keeps someone back to cover the others
  if (!base.length && move.length > 1) base.push(move.find((s) => !s.rpg) || move.pop());
  return { base, move: move.filter((s) => !base.includes(s)) };
}

/** Should the squad break contact? lost: the fraction of its men down; armourClose: a tank within
 *  close range; rpgs: how many RPGs it has left. */
export function shouldBreak(lost, irregular, armourClose, rpgs) {
  return lost >= 0.6 || (irregular && armourClose && rpgs === 0);
}

const isVehicle = (t) => t && t.st && !t.soldier;

export class FootTactics {
  constructor(game) { this.game = game; this.t = 0; }
  reset() { this.t = 0; }

  update(dt) {
    if ((this.t -= dt) > 0) return;
    const step = 0.5 - this.t;
    this.t = 0.5;
    const seen = new Set();
    for (const s of this.game.soldiers) if (s.squad && s.squad.side === 'red' && !seen.has(s.squad)) { seen.add(s.squad); this.think(s.squad, step); }
  }

  think(q, dt) {
    const men = q.members.filter((s) => s.alive && !s.surrendered && !s.routed && !s.inert && !s.holdFire && !s.perch && !s.crew && !s.bail && !s.sapper && !s.broken && s.mode !== 'down' && s.mode !== 'wounded');
    if (!men.length) return;
    // what the squad is fighting: the vehicle most of them are shooting at, or else whatever is
    const votes = new Map();
    for (const s of men) if (s.target && s.target.alive) votes.set(s.target, (votes.get(s.target) || 0) + (isVehicle(s.target) ? 2 : 1));
    let T = null, tv = 0;
    for (const [t, v] of votes) if (v > tv) { T = t; tv = v; }
    // under fire with nothing in sight: where it's coming from (the vehicle there, if there is one)
    if (!T) {
      const th = men.find((s) => s.threat && s.supp > 0.3)?.threat;
      if (th) {
        let bd = 40;
        for (const u of this.game.units) if (u.alive && u.side !== 'red' && u.side !== 'civ' && !u.inert) { const d = Math.hypot(u.st.x - th.x, u.st.z - th.z); if (d < bd) { bd = d; T = u; } }
      }
    }
    const contact = T || men.some((s) => s.supp > 0.5);
    if (!contact) { for (const s of men) if (s.order && s.order.kind !== 'pickup') s.order = null; return; }
    const cx = men.reduce((a, s) => a + s.x, 0) / men.length, cz = men.reduce((a, s) => a + s.z, 0) / men.length;

    // break contact
    const alive = q.members.filter((s) => s.alive).length, lost = 1 - alive / q.members.length;
    const armourClose = isVehicle(T) && Math.hypot(T.st.x - cx, T.st.z - cz) < 70;
    const rpgs = men.filter((s) => s.rpg).length;
    if (!q.broke && shouldBreak(lost, q.irregular, armourClose, rpgs)) {
      q.broke = true;
      for (const s of men) { s.order = null; s.fallBack(); s.brokenT = 14 + rnd() * 10; }
      return;
    }

    // a fallen RPG gunner's launcher: the nearest rifleman goes for it
    for (const b of q.members) {
      if (b.alive || !b.rpg || b.launcherTaken || (b.claimed && b.claimed.alive && b.claimed.order && b.claimed.order.kind === 'pickup')) continue;
      let best = null, bd = 35;
      for (const s of men) {
        if (s.rpg || s.mg || (s.order && s.order.kind === 'pickup')) continue;
        const d = Math.hypot(s.x - b.x, s.z - b.z);
        if (d < bd) { bd = d; best = s; }
      }
      if (best) { best.order = { kind: 'pickup', body: b }; b.claimed = best; }
    }

    // fire and movement
    const free = men.filter((s) => !(s.order && s.order.kind === 'pickup'));
    const { base, move } = teamsOf(free);
    for (const s of base) s.order = { kind: 'cover' };
    // where the manoeuvre team is making for: round the tank's flank into RPG range, or on to the
    // squad's objective, or close with the enemy infantry
    const adv = free.find((s) => s.advance)?.advance;
    let goal = null;
    if (isVehicle(T) && move.some((s) => s.rpg)) goal = flankPoint({ x: T.st.x, z: T.st.z, heading: T.st.heading || 0 }, { x: cx, z: cz });
    else if (adv) goal = { x: adv.x, z: adv.z, r: adv.r || 35 };
    else if (T && !isVehicle(T)) { const d = Math.hypot(T.st.x - cx, T.st.z - cz); if (d > 90) goal = boundStep({ x: cx, z: cz }, T.st, d - 70); }
    q.boundT = (q.boundT ?? 1) - dt;
    if (q.boundT <= 0 && goal) {
      q.boundT = BOUND.cycle[0] + rnd() * (BOUND.cycle[1] - BOUND.cycle[0]);
      q.wave = 1 - (q.wave || 0);
      move.forEach((s, i) => {
        const far = Math.hypot(goal.x - s.x, goal.z - s.z) > (goal.r || 25);
        // an RPG gunner out of range, or with a house in his rocket's way, keeps closing whatever;
        // the others go by pairs, in turn
        const outOfRange = s.rpg && isVehicle(s.target) && (Math.hypot(s.target.st.x - s.x, s.target.st.z - s.z) > 360 || (s.masked || 0) > 0);
        if (far && (i % 2 === q.wave || outOfRange) && s.supp < 4.5 && ['incover', 'engage', 'prone', 'idle'].includes(s.mode)) {
          const p = boundStep(s, goal, BOUND.len[0] + rnd() * (BOUND.len[1] - BOUND.len[0]));
          s.order = { kind: 'bound', x: p.x + (rnd() - 0.5) * 8, z: p.z + (rnd() - 0.5) * 8 };
        } else if (!s.order || s.order.kind !== 'bound') s.order = { kind: 'cover' };
      });
    } else if (!goal) for (const s of move) if (!s.order) s.order = { kind: 'cover' };
    q.goal = goal;
  }
}
