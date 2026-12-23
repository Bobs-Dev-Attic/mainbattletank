// The animals' voices, beyond a single bark or bleat: a dog growling over its meal at whoever
// comes close, whining when it's frightened, howling in the dark; a pack going off all together;
// the drum of a herd's hooves as it runs (light and quick for deer and goats, heavy for cattle
// and camels); the bells on the goats, sheep and cows, clanking as they graze and jangling as they
// run; a boar's squeal when it's hit; a flock's alarm chatter as it bursts from the trees. Pure, so
// it can be tested without audio.

export const ANIMAL = {
  growl: 9, // m: someone on foot or a vehicle this close to a feeding dog gets growled at
  chorus: 1.5, // s: a second dog of the pack barking within this of the first sets them all off
  hush: 6, // s: and then the pack's quiet a while
  bellRange: 70, // m: bells further from the ear than this aren't played
};

// a herd's running hooves: how quick (rate) and how loud, by kind
const GALLOP = {
  deer: { rate: 1.2, vol: 0.55 },
  boar: { rate: 1.05, vol: 0.5 },
  goat: { rate: 1.25, vol: 0.45 },
  sheep: { rate: 1.1, vol: 0.5 },
  cow: { rate: 0.75, vol: 0.75 },
  donkey: { rate: 0.95, vol: 0.6 },
  camel: { rate: 0.8, vol: 0.7, id: 'camel_run' }, // soft padded feet, not hooves
};

// the bells: who wears them (the share of the herd) and their pitch
const BELL = { goat: { share: 0.4, rate: 1.3 }, sheep: { share: 0.35, rate: 1.1 }, cow: { share: 0.5, rate: 0.72 }, camel: { share: 0.3, rate: 0.58 }, donkey: { share: 0.2, rate: 0.9 } };

/** A dog's call when it's barking anyway (a timer, a fright): o: { mode, fear, night, near (m to the
 *  nearest person or vehicle), rival (another dog at the same body), engine (a vehicle moving close
 *  by) }. A dog over its food growls at someone close, snarls at another dog that shares it, and
 *  otherwise gnaws; a frightened one that isn't running whines; one that isn't frightened goes for a
 *  passing vehicle, barking madly; at night it may howl; otherwise it barks. */
export function dogCall(o, rnd = Math.random) {
  if (o.mode === 'feed') {
    if ((o.near ?? Infinity) < ANIMAL.growl) return 'dog_growl';
    return o.rival ? 'dog_snarl' : 'dog_gnaw';
  }
  if (o.mode !== 'bolt' && (o.fear || 0) > 1) return 'dog_whine';
  if (o.engine && o.mode !== 'bolt' && rnd() < 0.6) return 'dog_chase';
  if (o.night && o.mode !== 'bolt' && rnd() < 0.3) return 'dog_howl';
  return 'dog_bark';
}

/** One dog of a pack (pack: shared {}) barking at time t: 'dog_bark', or 'dog_pack' when it's the
 *  second to go off in a moment (the whole pack, together), or null while the pack's hushed after
 *  a chorus (they're all in it already). */
export function packBark(pack, t) {
  if (t < (pack.hushUntil ?? -Infinity)) return null;
  if (t - (pack.barkAt ?? -Infinity) < ANIMAL.chorus) {
    pack.hushUntil = t + ANIMAL.hush;
    return 'dog_pack';
  }
  pack.barkAt = t;
  return 'dog_bark';
}

/** A herd's hooves as it bolts: { id, rate, vol }, or null for a kind that has none. */
export function gallop(kind) {
  const G = GALLOP[kind];
  return G ? { id: G.id || 'herd_hooves', rate: G.rate, vol: G.vol } : null;
}

/** Whether a beast of this kind wears a bell (decided once, with roll 0..1), and its pitch. */
export function bellFor(kind, roll) {
  const B = BELL[kind];
  return B && roll < B.share ? { rate: B.rate } : null;
}

/** How long (s) until a bell next clanks: a slow clank now and then grazing, a quick jangle when
 *  it walks on, constantly when it runs. */
export function bellGap(speed, rnd = Math.random) {
  const s = Math.abs(speed);
  if (s > 4) return 0.35 + rnd() * 0.25;
  if (s > 0.3) return 1.2 + rnd() * 1.5;
  return 4 + rnd() * 8;
}

/** The cry of a beast hit and killed: a boar squeals, the livestock cry out; the others give
 *  their own cry. */
const DYING = { dog: 'dog_dying', chicken: 'chicken_dying', cat: 'cat_dying', boar: 'boar_squeal', goat: 'goat_dying', sheep: 'sheep_dying', cow: 'cow_dying', donkey: 'donkey_dying' };
export function deathCry(kind, cry) {
  return DYING[kind] || cry;
}

/** A grazing beast's own call, now and then (near: m from the ear). A camel grumbles and gurgles,
 *  gives its long groan, and, close enough to hear, chews its cud. Among the goats a kid cries for its
 *  mother now and then; among the sheep a lamb does, and from further off it is the whole flock
 *  baaing at once. Cattle low softly to themselves, chew loudly close to, and a calf bawls now and
 *  then; a donkey grunts and snorts as it grazes, and brays. Hens cluck, and now and then one sings
 *  over an egg; a rooster (male) crows. A cat miaows, a kitten mews close to, and at night the toms
 *  yowl at each other. The others give their one call. */
export function stockCall(kind, cry, near, rnd = Math.random, male = false, night = false) {
  if (kind === 'cat') { const r = rnd(); return night && r < 0.5 ? 'cat_yowl' : near < 15 && r < 0.65 ? 'cat_mew' : cry; }
  if (kind === 'chicken') { const r = rnd(); return male && r < 0.35 ? 'rooster_crow' : r < 0.12 ? 'chicken_bawk' : cry; }
  if (kind === 'cow') { const r = rnd(); return near < 14 && r < 0.3 ? 'cow_chew' : r < 0.2 ? 'cow_calf' : r < 0.5 ? 'cow_low' : cry; }
  if (kind === 'donkey') return near < 14 && rnd() < 0.4 ? 'donkey_grunt' : cry;
  if (kind === 'goat') return rnd() < 0.25 ? 'goat_kid' : cry;
  if (kind === 'sheep') { const r = rnd(); return near > 35 && r < 0.4 ? 'sheep_flock' : r < 0.2 ? 'sheep_lamb' : cry; }
  if (kind !== 'camel') return cry;
  if (near < 14 && rnd() < 0.45) return 'camel_chew';
  return rnd() < 0.55 ? 'camel_grumble' : cry;
}

/** The sound a beast makes when it first lifts its head to stare at an engine: a camel, goat, cow or
 *  donkey snorts, a ewe stamps a foot, hens give their warning tuk-tuk; the others are silent. */
const ALERT = { camel: 'camel_snort', goat: 'goat_snort', sheep: 'sheep_stamp', cow: 'cow_snort', donkey: 'donkey_snort', chicken: 'chicken_alert' };
export function alertCall(kind) { return ALERT[kind] || null; }

/** The horses of the carts and wagons (horses.js). */
export const HORSE = {
  callGap: [14, 40], // s between one horse's calls
  firstCall: 20, // s: the first comes within this of a cart appearing
  hear: 90, // m: calls further from the ear aren't played
  spook: 70, // m: a shot or blast within this frightens it (or the alarm's own radius, if less)
  spookGap: 6, // s: and it won't scream again for this long
  tankNear: 18, // m: a tank moving past this close frightens it
};

/** A horse's call: o: { moving, near (m from the ear), pair (a wagon's two) }. A whinny that
 *  carries is the likeliest from far off; close to, a standing horse nickers or shakes its harness. */
export function horseCall(o, rnd = Math.random) {
  const r = rnd();
  if (o.near > 35) return r < (o.pair ? 0.5 : 0.4) ? 'horse_neigh' : null;
  if (o.moving) return r < 0.3 ? 'horse_neigh' : r < 0.7 ? 'horse_harness' : 'horse_blow';
  return r < 0.25 ? 'horse_neigh' : r < 0.55 ? 'horse_nicker' : r < 0.8 ? 'horse_harness' : 'horse_blow';
}
