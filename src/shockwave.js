// The shock of a blast, spreading. Close in, a blast hurts, throws and flattens whoever is on foot
// at once (Soldier.blast). Beyond that its shock wave rolls on outward at the speed of sound, and
// reaches people a moment later the further off they are: near, it knocks them off their feet;
// further, it staggers them back a step; further still, they only flinch and turn to it. Either
// way it frightens them: soldiers get their heads down, civilians run or drop (their suppression).
// Pure, so it can be tested without the game.

export const WAVE = {
  speed: 343, // m/s
  inner: 1.7, // × the blast's radius: inside this, Soldier.blast has done it all already
  reach: 5, // × the blast's radius: how far the shock is felt
  min: 25, // m: the least reach of any blast worth a wave
  minR: 4, // m: a blast smaller than this makes no wave (a grenade's crack, not a shell's)
};

/** How far a blast of radius r is felt. */
export const waveReach = (r) => Math.max(WAVE.min, r * WAVE.reach);

/** The shock's strength d m from a blast of radius r: 1 at the edge of the blast's own reach,
 *  falling to 0 at the wave's reach (0 inside the blast's own reach: Soldier.blast has that). */
export function waveStrength(r, d) {
  const a = r * WAVE.inner, b = waveReach(r);
  if (d < a || d >= b) return 0;
  return 1 - (d - a) / (b - a);
}

/** What the shock does to someone standing: 'down' (knocked off their feet), 'stagger' (a step
 *  back) or 'flinch'. roll: a random 0..1 (the closer, the likelier to go down). */
export function shockEffect(k, roll) {
  if (k > 0.6 && roll < k) return 'down';
  if (k > 0.2) return 'stagger';
  return 'flinch';
}

/** A blast's wave, starting now: { x, y, z, r, t0, done (m the front has passed), reach }. */
export function makeWave(P, r, now) {
  return { x: P.x, y: P.y || 0, z: P.z, r, t0: now, done: 0, reach: waveReach(r) };
}

/**
 * Move the waves on to now, and call hit(person, wave, k) for each person (alive, with x, z) the
 * front has reached since the last step. Spent waves are dropped. Returns the waves still going.
 */
export function stepWaves(waves, people, now, hit) {
  const out = [];
  for (const w of waves) {
    const front = Math.min(w.reach, (now - w.t0) * WAVE.speed);
    if (front > w.done) {
      for (const p of people) {
        if (!p.alive) continue;
        const d = Math.hypot(p.x - w.x, p.z - w.z);
        if (d < w.done || d >= front) continue;
        const k = waveStrength(w.r, d);
        if (k > 0) hit(p, w, k);
      }
      w.done = front;
    }
    if (w.done < w.reach) out.push(w);
  }
  return out;
}
