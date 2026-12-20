// Being shot at. A round cracking past close by (or striking near) makes whoever it passes duck at
// once (a quick drop of the head and shoulders, the hands coming up) and frightens them: soldiers
// get down or into cover and fire back less, civilians run, hide or drop flat (suppression). The
// bigger the round, the further off it's felt and the more it frightens. Pure, so it can be tested
// without the game.

/** By the round's calibre (mm): how far from its path it's felt (m), and how hard right beside it. */
export const CRACK = [
  { from: 85, reach: 9, hard: 1.5 }, // a tank gun's round going by
  { from: 20, reach: 8, hard: 0.9 }, // cannon (the IFV's, the A-10's, a gunship's)
  { from: 12, reach: 7, hard: 0.6 }, // heavy machine gun
  { from: 0, reach: 6, hard: 0.38 }, // rifle and machine gun
];

const tier = (size) => CRACK.find((c) => size >= c.from);

/** How far from its path a round of this calibre is felt. */
export const crackReach = (size) => tier(size).reach;

/** How much it frightens someone d m from its path (0 beyond the reach). */
export function crackAmount(size, d) {
  const c = tier(size);
  if (d >= c.reach) return 0;
  return c.hard * (1 - d / c.reach) + 0.1;
}

/** How hard someone ducks (0..1) at fright of this much: a civilian more than a soldier (who
 *  expects it), and nothing at the faintest of it. */
export function duckFor(amount, civ) {
  if (amount < 0.15) return 0;
  return Math.min(1, (civ ? 0.55 : 0.35) + amount * 0.45);
}
