// The custom battle: a fight made up from the menu. Choose where (the theatre and the ground in
// it), the weather, the season and the hour, who the enemy are and how many, the kind of battle,
// the difficulty, the platoon and its support; this builds the mission from that.
import { FLATS, bridges } from './terrain.js';
import { THEATRES } from './theatres.js';
import { SEASONS } from './seasons.js';
import { CONDITIONS, TIMES } from './conditions.js';
import { enemy, squadOf, aliveRed, playerDead, radioCall } from './missions.js';
import { KIT } from './campaigns.js';

const rnd = Math.random;
const { waves, street, roofGunmen, townsfolk, dogs, platoon, headTo } = KIT;

/** The ground to fight over in each theatre: where the platoon starts (at), where the enemy come
 *  from (from) and what they make for (to); town: the houses to fill with people. Worked out when
 *  the battle starts, once the theatre's world is built (FLATS and bridges() are its own). */
export const GROUNDS = {
  desert: [
    { k: 'open', name: 'OPEN DESERT', note: 'Flat sand and low rises south of the town: long sight lines, nowhere to hide.', at: () => ({ x: 0, z: -760 }), from: () => ({ x: 0, z: 1250 }), to: () => ({ x: 0, z: -600 }) },
    { k: 'town', name: 'THE TOWN', note: 'Hold the south edge of the mud-brick town: they come through the streets.', at: () => ({ x: 0, z: -420 }), from: () => ({ x: 100, z: 1000 }), to: () => ({ x: 0, z: -250 }), town: () => ({ x: 0, z: 0, r: 300 }) },
    { k: 'refinery', name: 'THE REFINERY', note: 'Pipes, tanks and towers north-west of the town, and the open desert beyond.', at: () => ({ x: -630, z: 240 }), from: () => ({ x: -1350, z: 900 }), to: (g) => ({ x: g.world.T.refinery.x + 60, z: g.world.T.refinery.z - 120 }) },
  ],
  mogadishu: [
    { k: 'road', name: 'THE AIRFIELD ROAD', note: 'The road from the airfield to the edge of the city: houses on one side, open ground on the other.', at: () => ({ x: FLATS[1].x - 30, z: FLATS[1].z }), from: () => ({ x: -160, z: 60 }), to: () => ({ x: 380, z: -340 }), town: () => ({ x: 200, z: -250, r: 220 }) },
    { k: 'city', name: 'THE CITY', note: 'In the alleys round the market: close range, rooftops, and nowhere to turn.', at: () => ({ x: 200, z: -300 }), from: () => ({ x: -240, z: 120 }), to: () => ({ x: 60, z: -180 }), town: () => ({ x: 0, z: -100, r: 280 }) },
  ],
  balkans: [
    { k: 'valley', name: 'THE VALLEY', note: 'Fields, hedges and wood lots down the broad valley: a long fight across open farmland.', at: () => ({ x: 0, z: -1000 }), from: () => ({ x: -60, z: 1000 }), to: () => ({ x: 0, z: -700 }) },
    { k: 'village', name: 'THE VILLAGE', note: 'A village at the edge of the forest: houses, orchards and the tree line.', at: () => ({ x: FLATS[0].x + 40, z: FLATS[0].z + 120 }), from: () => ({ x: -40, z: 1150 }), to: () => ({ x: FLATS[0].x + 30, z: FLATS[0].z + 150 }), town: () => ({ x: FLATS[0].x, z: FLATS[0].z, r: 110 }) },
    { k: 'bridge', name: 'THE RIVER', note: 'Hold the near bank of the river: they have to cross by the bridge.', at: () => { const b = bridges()[0]; return { x: b.x - 80, z: b.z0 - 10 }; }, from: () => { const b = bridges()[0]; return { x: b.x + 650, z: b.z0 }; }, to: () => { const b = bridges()[0]; return { x: b.x + 60, z: b.z0 }; } },
    { k: 'pass', name: 'THE MOUNTAIN PASS', note: 'Up in the hills where the road climbs through the pass.', at: () => ({ x: -20, z: 700 }), from: () => ({ x: 0, z: 1280 }), to: () => ({ x: -30, z: 820 }) },
  ],
  afghanistan: [
    { k: 'valley', name: 'THE VALLEY', note: 'The valley floor under bare mountains, the road down the middle.', at: () => ({ x: 20, z: -520 }), from: () => ({ x: 0, z: 1150 }), to: () => ({ x: 10, z: -380 }) },
    { k: 'pass', name: 'THE PASS', note: 'Where the valley narrows between the rocks: a short range, and no way round.', at: () => ({ x: 10, z: 120 }), from: () => ({ x: 0, z: 1100 }), to: () => ({ x: 10, z: 250 }) },
  ],
};

/** Who comes at you. Each wave's vehicles and infantry squads, by its size (1, 2, 3...). */
export const FORCES = {
  armour: { name: 'TANK ARMY', note: 'Tanks, with a few fighting vehicles.', wave: (n) => ({ kinds: [...rep('enemyTank', n + 1), ...rep('ifv', Math.ceil(n / 2))], squads: 0 }) },
  mech: { name: 'MOTOR RIFLES', note: 'Fighting vehicles and the infantry they carry (out of the back short of your tanks), a few tanks behind.', wave: (n) => ({ kinds: [...rep('ifv', n + 1), ...rep('enemyTank', Math.floor(n / 2))], squads: 0 }) },
  insurgents: { name: 'INSURGENTS', note: 'Technicals with machine guns, cannon and recoilless rifles, and gunmen with RPGs.', wave: (n) => ({ kinds: rep('truck', n + 2).map((k, i) => `${k}:${['hmg', 'zu23', 'spg9'][i % 3]}`), squads: n }) },
  air: { name: 'ARMOUR AND GUNSHIPS', note: 'Tanks and fighting vehicles, with Hind gunships over them.', wave: (n) => ({ kinds: [...rep('enemyTank', n), ...rep('ifv', Math.ceil(n / 2))], squads: 0, hinds: 1 + Math.ceil(n / 2) }) },
  mixed: { name: 'EVERYTHING', note: 'Some of everything: tanks, fighting vehicles, technicals, infantry and the odd gunship.', wave: (n, i) => ({ kinds: [...rep('enemyTank', Math.ceil(n / 2) + 1), ...rep('ifv', Math.ceil(n / 2)), 'truck:zu23'], squads: Math.ceil(n / 2), hinds: Math.min(2, Math.floor(i / 2)) }) },
};
function rep(k, n) { return Array.from({ length: Math.max(0, n) }, () => k); }

/** How big each wave is. */
export const STRENGTHS = { light: { name: 'LIGHT', n: 1 }, medium: { name: 'MEDIUM', n: 2 }, heavy: { name: 'HEAVY', n: 3 }, overwhelming: { name: 'OVERWHELMING', n: 5 } };

export const KINDS = {
  defend: { name: 'HOLD THE LINE', note: 'They come at you in waves. Hold your ground and destroy them all.' },
  attack: { name: 'ATTACK', note: 'They are dug in and waiting. Go in and destroy them all.' },
  meeting: { name: 'MEETING ENGAGEMENT', note: 'Both sides on the move: they come on in waves while you advance to meet them.' },
};

export const DIFFICULTIES = {
  easy: { name: 'EASY', note: 'A tougher tank and a quicker loader.' },
  normal: { name: 'NORMAL', note: 'As the campaigns are fought.' },
  hard: { name: 'HARD', note: 'The enemy hurts.' },
  veteran: { name: 'VETERAN', note: 'Every hit counts: the enemy hurts a great deal, and there are more of them.' },
};

const OUTFIT = { desert: undefined, mogadishu: 'militia', balkans: 'balkan', afghanistan: 'soviet' };
const LANG = { desert: 'ar', mogadishu: 'so', balkans: 'bs', afghanistan: 'ps' };

/** Every choice on the custom battle screen: key, label, and its options [value, label, note]. */
export function customOptions(theatre = 'desert') {
  const pairs = (o) => Object.entries(o).map(([k, v]) => [k, v.name, v.note || '']);
  return [
    { key: 'theatre', label: 'LOCATION', opts: Object.keys(GROUNDS).map((k) => [k, THEATRES[k].name, '']) },
    { key: 'ground', label: 'TERRAIN', opts: GROUNDS[theatre].map((g) => [g.k, g.name, g.note]) },
    { key: 'conditions', label: 'WEATHER', opts: CONDITIONS.filter(([k]) => k !== 'briefed').map(([k, l, n]) => [k, l, k === 'clear' ? 'A clear day: you see as far as the ground lets you.' : n]) },
    { key: 'season', label: 'SEASON', opts: [['briefed', 'USUAL', "The theatre's own time of year."], ...Object.entries(SEASONS).map(([k, s]) => [k, s.name, s.note])] },
    { key: 'timeOfDay', label: 'TIME OF DAY', opts: TIMES.filter(([k]) => k !== 'briefed') },
    { key: 'kind', label: 'BATTLE', opts: pairs(KINDS) },
    { key: 'force', label: 'ENEMY', opts: pairs(FORCES) },
    { key: 'strength', label: 'ENEMY STRENGTH', opts: pairs(STRENGTHS) },
    { key: 'waves', label: 'WAVES', opts: [1, 2, 3, 4, 5].map((n) => [n, String(n), n === 1 ? 'One wave: everything at once.' : `${n} waves, each a little bigger than the last.`]) },
    { key: 'difficulty', label: 'DIFFICULTY', opts: pairs(DIFFICULTIES) },
    { key: 'tanks', label: 'YOUR PLATOON', opts: [1, 2, 3, 4].map((n) => [n, n === 1 ? 'ALONE' : `${n} TANKS`, n === 1 ? 'Just your tank.' : `Your tank and ${n - 1} wingm${n === 2 ? 'an' : 'en'}.`]) },
    { key: 'support', label: 'SUPPORT', opts: [['none', 'NONE', 'No fire support, no eyes overhead.'], ['recon', 'RECON DRONE', 'A drone overhead marks what it sees.'], ['full', 'DRONE AND FIRES', 'The drone, artillery and air support on call.']] },
    { key: 'civilians', label: 'CIVILIANS', opts: [['none', 'NONE', 'The people have gone.'], ['few', 'A FEW', 'A few who would not leave: watch your fire.'], ['many', 'MANY', 'The streets full of people: kill too many and the battle is lost.']] },
    { key: 'mines', label: 'MINES', opts: [['none', 'NONE', ''], ['some', 'MINEFIELDS', 'Mines laid across the ground between you: they cost them as much as you.']] },
    { key: 'station', label: 'START AT', opts: [['gunner', 'GUNNER', ''], ['commander', 'COMMANDER', ''], ['driver', 'DRIVER', '']] },
  ];
}

export const CUSTOM_DEFAULTS = {
  theatre: 'desert', ground: 'open', conditions: 'clear', season: 'briefed', timeOfDay: 'morning', kind: 'defend', force: 'armour',
  strength: 'medium', waves: 3, difficulty: 'normal', tanks: 3, support: 'full', civilians: 'none', mines: 'none', station: 'gunner',
};

/** The choices, with any that no longer exist (or don't fit the theatre) put back to defaults. */
export function customChoices(saved = {}) {
  const c = { ...CUSTOM_DEFAULTS, ...saved };
  if (!GROUNDS[c.theatre]) c.theatre = CUSTOM_DEFAULTS.theatre;
  for (const o of customOptions(c.theatre)) if (!o.opts.some(([v]) => v === c[o.key])) c[o.key] = o.opts[0][0];
  return c;
}

/** The waves of a custom battle: from where, how many and what. */
export function customWaves(c, from, to) {
  const F = FORCES[c.force], base = STRENGTHS[c.strength].n + (c.difficulty === 'veteran' ? 1 : 0), list = [];
  for (let i = 0; i < c.waves; i++) {
    // each wave a little bigger than the one before (all at once: the whole force in one)
    const n = c.waves === 1 ? base + 1 : base + Math.floor(i / 2);
    const w = F.wave(n, i);
    list.push({
      t: i === 0 ? 15 : 90, kinds: w.kinds, hinds: w.hinds || 0, from: { x: from.x + (i % 2 ? 1 : -1) * 60 * Math.min(i, 2), z: from.z }, to,
      squads: rep(0, w.squads).map((_, j) => ({ x: from.x + (j - (w.squads - 1) / 2) * 50, z: from.z + Math.sign(to.z - from.z || 1) * 220, n: 5 + Math.min(3, n), rpgs: 2, mgs: 1 })),
      call: i === 0 ? 'CONTACT! ENEMY TO OUR FRONT!' : i === c.waves - 1 ? 'THEIR LAST WAVE, EVERYTHING THEY HAVE!' : `WAVE ${i + 1} COMING IN!`,
      voice: i === 0 ? 'vo_contact' : 'vo_enemy_armor_north',
    });
  }
  return list;
}

/** A briefing for the fly-over, from the choices. */
function briefOf(c, G) {
  const T = THEATRES[c.theatre].name, F = FORCES[c.force].name.toLowerCase();
  const strength = STRENGTHS[c.strength].name.toLowerCase();
  const verb = c.kind === 'attack' ? `They are dug in ahead: go in and destroy them.` : c.kind === 'meeting' ? `They are coming on in ${c.waves === 1 ? 'one wave' : `${c.waves} waves`}: advance and meet them.` : `They will come at you in ${c.waves === 1 ? 'one wave' : `${c.waves} waves`}: hold your ground and destroy them.`;
  return `${T}, a custom battle. ${G.note} The enemy: ${F}, ${strength}. ${verb}`;
}

/** The mission for the choices c (see customChoices). */
export function customMission(saved) {
  const c = customChoices(saved);
  const G = GROUNDS[c.theatre].find((x) => x.k === c.ground) || GROUNDS[c.theatre][0];
  const outfit = c.force === 'insurgents' ? (c.theatre === 'mogadishu' ? 'militia' : 'irregular') : OUTFIT[c.theatre];
  const civLimit = c.civilians === 'many' ? 12 : 25;
  return {
    name: `CUSTOM: ${G.name}`,
    brief: briefOf(c, G),
    theatre: c.theatre, station: c.station, lang: LANG[c.theatre],
    recon: c.support === 'none' ? null : 'drone', support: c.support === 'full',
    custom: { conditions: c.conditions, timeOfDay: c.timeOfDay, season: c.season === 'briefed' ? null : c.season, difficulty: c.difficulty },
    choices: c,
    setup(g) {
      const at = G.at(g), from = G.from(g), to = G.to(g);
      g.cb = { at, from, to };
      // (for the opening fly-over: where the fight is, and where they come from)
      g.mission.intel = [{ x: to.x, z: to.z, label: G.name }, { x: from.x, z: from.z, label: `EXPECTED ENEMY: ${FORCES[c.force].name}`, prio: 2 }];
      platoon(g, at.x, at.z, headTo(at.x, at.z, from.x, from.z), c.tanks);
      g.squad.formation = 'line';
      g.squad.mode = c.kind === 'defend' ? 'hold' : 'follow';
      const town = G.town && G.town(g);
      const folk = { none: 0, few: 10, many: 40 }[c.civilians];
      if (folk) {
        const tc = town || { x: (at.x + from.x) / 2, z: (at.z + from.z) / 2, r: 200 };
        townsfolk(g, tc.x, tc.z, tc.r, folk, c.civilians === 'many' ? 0.15 : 0, c.theatre === 'balkans' ? 'civB' : c.theatre === 'afghanistan' ? 'civA' : 'civ');
        dogs(g, tc.x, tc.z, tc.r, c.civilians === 'many' ? 3 : 1);
      }
      if (c.mines === 'some') {
        // two belts across the way between: the enemy's own, and ours
        for (const f of [0.35, 0.6]) g.mines.field(at.x + (from.x - at.x) * f, at.z + (from.z - at.z) * f, 30, 22);
      }
      if (c.kind === 'attack') {
        // the whole force dug in round the objective, waiting
        const list = customWaves({ ...c, waves: 1, strength: c.waves >= 4 ? 'heavy' : c.strength }, from, to);
        const obj = { x: at.x + (from.x - at.x) * 0.7, z: at.z + (from.z - at.z) * 0.7 };
        g.cb.obj = obj;
        const face = headTo(obj.x, obj.z, at.x, at.z);
        for (const w of list) {
          w.kinds.forEach((k) => {
            const [kind, variant] = k.split(':');
            const [x, z] = street(g, obj.x + (rnd() - 0.5) * 360, obj.z + (rnd() - 0.5) * 200, 40);
            enemy(g, kind, x, z, null, face, { variant });
          });
          for (let i = 0; i < w.hinds; i++) g.addHind(obj.x + (i - 0.5) * 200, obj.z + 200, { heading: face });
          for (const s of w.squads) squadOf(g, ...street(g, obj.x + (rnd() - 0.5) * 240, obj.z + (rnd() - 0.5) * 120, 40), s.n, s.rpgs, { outfit, mgs: s.mgs });
          if (town && c.force !== 'armour') roofGunmen(g, town.x, town.z, town.r, 4 + STRENGTHS[c.strength].n * 2, 0.4, outfit);
        }
        g.cb.attackSet = true;
      }
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (c.civilians !== 'none' && (g.kills.civilian || 0) >= civLimit) return { win: false, text: `${g.kills.civilian} civilians killed by our fire. The battle is called off.` };
      if (c.kind === 'attack') {
        if (!g.cb.said) { g.cb.said = true; radioCall(g, 'ENEMY DUG IN AHEAD. MOVE UP AND DESTROY THEM!', 'vo_contact'); }
        return aliveRed(g) === 0 ? { win: true, text: 'The position is ours. Every enemy vehicle and gun is destroyed.' } : null;
      }
      const list = (g.cb.list ||= customWaves(c, g.cb.from, c.kind === 'meeting' ? g.cb.at : g.cb.to).map((w) => ({ ...w, outfit })));
      if (waves(g, list, dt) && aliveRed(g) === 0) return { win: true, text: c.kind === 'meeting' ? 'We met them head on and broke them. The field is ours.' : 'Every wave broken. The line held.' };
      return null;
    },
    objective: (g) => (c.kind === 'attack' ? `ATTACK  ·  ENEMY ${aliveRed(g)}` : `WAVE ${g.waveI || 0}/${c.waves}  ·  ENEMY ${aliveRed(g)}`),
    marks: (g) => (g.cb ? [c.kind === 'attack' ? { x: g.cb.obj.x, z: g.cb.obj.z, r: 180, label: 'THE OBJECTIVE' } : { x: g.cb.to.x, z: g.cb.to.z, r: 100, label: c.kind === 'meeting' ? 'THEIR AXIS' : 'THE LINE' }] : []),
  };
}
