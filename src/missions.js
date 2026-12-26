// The missions. Each sets out the platoon and the enemy, says what's to be done, and decides
// when it is won or lost.
import { freeGPU } from './gpu.js';
import { lineOfSight, groundHeight, layBridge, FLATS, WORLD, waterLevel } from './terrain.js';
import { hitBuilding } from './world.js';
import { Parts, PAINT, box, profile } from './geom.js';
import { play, hasRecording } from './audio.js';
import { CAMPAIGNS, CAMPAIGN_MISSIONS } from './campaigns.js';

const rnd = Math.random;

/** How much each run of a mission differs: the platoon's start moves up to `start` metres and turns
 *  up to `turn` radians; enemy vehicles stand anywhere within `enemy` metres of their post, and
 *  infantry within `squad`. The towns, roads and buildings never move (world.js lays them out from
 *  a fixed seed); only who stands where among them does. */
export const SCATTER = { start: 25, turn: 0.15, enemy: 32, squad: 24, folk: 0.3 };

/** Whether a vehicle of radius r can stand at (x, z): on the map, out of water, out of buildings,
 *  walls and props, and on ground no steeper than it could climb. */
export function standable(g, x, z, r = 4) {
  const lim = WORLD.size / 2 - 80;
  if (Math.abs(x) > lim || Math.abs(z) > lim) return false;
  if (waterLevel(x, z) !== null) return false;
  if (g.blocked ? g.blocked(x, z, r, { noUnits: true }) : hitBuilding(g.world.buildings, x, z, r)) return false;
  const d = 5;
  return Math.abs(groundHeight(x + d, z) - groundHeight(x - d, z)) < 3.5 && Math.abs(groundHeight(x, z + d) - groundHeight(x, z - d)) < 3.5;
}

/** (x, z) moved a random distance up to r, to a spot where ok() holds (or left where it is if
 *  there's none, or if it's over water: on a bridge, say, where it was put on purpose). */
export function scatter(g, x, z, r, rad = 4, ok = standable) {
  if (r <= 0 || waterLevel(x, z) !== null) return [x, z];
  for (let k = 0; k < 24; k++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r * (1 - k / 32);
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    if (ok(g, px, pz, rad)) return [px, pz];
  }
  return [x, z];
}

/** The platoon: the player's tank and its wingmen in a wedge behind it (one to six tanks, as the
 *  mission calls for). The wedge starts somewhere a little different each time. */
export function platoon(g, x, z, h, count = 4) {
  const slots = [[0, 0], [-40, -35], [40, -35], [0, -70], [-80, -70], [80, -70]];
  const names = [1, 2, 3, 4, 5, 6].map((n) => (g.net ? g.net.name(n) : `SABRE ${n}`));
  const at = (x0, z0, h0) => slots.slice(0, count).map(([r, f]) => [x0 + Math.sin(h0) * f - Math.cos(h0) * r, z0 + Math.cos(h0) * f + Math.sin(h0) * r]);
  // a shift and a turn of the whole wedge, kept only if no tank that had room to stand loses it
  const base = at(x, z, h), room = base.map(([px, pz]) => standable(g, px, pz, 4));
  let place = base;
  for (let k = 0; k < 30; k++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * SCATTER.start * (1 - k / 40);
    const h1 = h + (rnd() - 0.5) * 2 * SCATTER.turn * (1 - k / 40);
    const c = at(x + Math.cos(a) * d, z + Math.sin(a) * d, h1);
    if (c.every(([px, pz], i) => !room[i] || standable(g, px, pz, 4))) { place = c; h = h1; break; }
  }
  for (let i = 0; i < count; i++) {
    const [ux, uz] = place[i];
    const u = g.addUnit('abrams', 'blue', ux, uz, h, names[i]);
    u.ammoStock = { sabot: 30, heat: 20, he: 10 };
    if (i === 0) g.player = u;
  }
}

/** Somewhere clear of the town's buildings near (x, z). */
export function clear(g, x, z, r = 30) {
  for (let k = 0; k < 30; k++) {
    const px = x + (rnd() - 0.5) * r * 2, pz = z + (rnd() - 0.5) * r * 2;
    if (!hitBuilding(g.world.buildings, px, pz, 6)) return [px, pz];
  }
  return [x, z];
}

/** An enemy vehicle at its post near (x, z), placed a little differently each run, and turned a
 *  little off the heading it's given (h), or toward the first point of its route. */
/** Is there a way out from (x, z) for a vehicle: clear of houses and walls for 24 m at least two
 *  ways of eight? (Not shut in a walled yard, where it could never drive out.) */
export function roomy(g, x, z) {
  let n = 0;
  for (let k = 0; k < 8 && n < 2; k++) {
    const a = (k * Math.PI) / 4;
    let ok = true;
    for (let r = 3; r <= 24 && ok; r += 3) if (hitBuilding(g.world.buildings, x + Math.sin(a) * r, z + Math.cos(a) * r, 1.6)) ok = false;
    if (ok) n++;
  }
  return n >= 2;
}

export function enemy(g, kind, x, z, route, h, o) {
  const [px, pz] = scatter(g, x, z, SCATTER.enemy, 5, (gg, ax, az, r) => (standable(gg, ax, az, r) || (!hitBuilding(gg.world.buildings, ax, az, 6) && waterLevel(ax, az) === null)) && roomy(gg, ax, az));
  const head = h != null ? h + (rnd() - 0.5) * 0.5 : route && route.length ? Math.atan2(route[0].x - px, route[0].z - pz) : Math.PI + (rnd() - 0.5) * 0.8;
  const u = g.addUnit(kind, 'red', px, pz, head, undefined, o);
  if (route) u.route = route.map((w) => ({ x: w.x + (rnd() - 0.5) * 60, z: w.z + (rnd() - 0.5) * 60, speed: w.speed }));
  return u;
}

/** A squad of n: the first rpgs carry RPGs, the next o.mgs (if any) machine guns, the rest rifles. */
export function squadOf(g, x, z, n, rpgs, o) {
  const out = [], mgs = (o && o.mgs) || 0;
  // the squad they fight as (foottactics.js): irregulars break off sooner against armour
  const squad = { members: out, side: (o && o.side) || 'red', irregular: ['militia', 'irregular'].includes(o && o.outfit) };
  for (let i = 0; i < n; i++) {
    const [px, pz] = clear(g, x, z, (o && o.spread) || SCATTER.squad);
    const s = g.addSoldier(px, pz, i < rpgs, { ...o, mg: i >= rpgs && i < rpgs + mgs });
    s.squad = squad;
    out.push(s);
  }
  return out;
}

/** A head count n, give or take SCATTER.folk of it: a busier street one day, a quieter the next. */
export const vary = (n) => Math.max(n ? 1 : 0, Math.round(n * (1 + (rnd() * 2 - 1) * SCATTER.folk)));

/** Townspeople (Iraqi) in the streets of the desert town. */
export function townsfolk(g, n, outfit = 'civA') {
  n = vary(n);
  for (let i = 0; i < n; i++) {
    const [px, pz] = clear(g, (rnd() - 0.5) * 380, (rnd() - 0.5) * 380, 20);
    g.addCivilian(px, pz, { outfit });
  }
}

export const aliveRed = (g, f = () => true) => g.units.filter((u) => u.side === 'red' && u.alive && f(u)).length + g.hinds.filter((u) => u.alive && f(u)).length + g.soldiers.filter((s) => s.alive && s.side === 'red' && f(s)).length;
// (rolled over: the debrief once it has come to rest on its side)
export const playerDead = (g) => {
  const tanks = g.squad.tanks();
  // lost only when every tank of the platoon is out of the fight (a rolled-over one gets a few seconds to come to rest)
  if (tanks.some((u) => u.alive || (u.overturned && g.time - u.deadAt < 3))) return false;
  const solo = tanks.length < 2, P = g.player;
  return {
    win: false,
    text: !solo ? 'Every tank of the platoon was knocked out. There was no one left to lead.' : P.overturned ? 'Your tank rolled over. The crew climbed out of the hatches, shaken, and the tank is out of the fight.' : 'Your tank was knocked out. The crew bailed out under fire.',
  };
};
export const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;


// a radio call: the text and squelch (or buzzer) now, then the recorded voice where there is one
/** An ambush: these units hold their fire, hidden, until the player's tank comes within r of any
 *  of them, or one is hit, and then all open up together. */
export function ambush(g, units, call, id, r = 190) {
  for (const u of units) u.holdFire = true;
  (g.ambushes ||= []).push({ units, call, id, r, sprung: false });
}

export function radioCall(g, text, id, cue = 'radio') {
  g.say(text, cue);
  if (hasRecording(id)) setTimeout(() => g.running && play(id, { vol: 0.9 }), 450);
}

// ---- the practice range: a driving course through gates, with two firing points ----------
function gateMesh(x, z, h) {
  const p = new Parts();
  for (const s of [1, -1]) p.add(box(0.35, 5, 0.35, { x: s * 7, y: 2.5 }), '#f07a1a');
  for (let k = 0; k < 7; k++) p.add(box(2, 0.9, 0.1, { x: -6 + k * 2, y: 4.6 }), k % 2 ? '#f4f0e6' : '#e0461a');
  const m = p.mesh(PAINT);
  m.position.set(x, groundHeight(x, z), z);
  m.rotation.y = h;
  return m;
}

// the course: gates (dx, dz from the start), the firing points A and B, an earth berm to drive up
// and over ('berm': the gate on its crest), and a hollow to drive down into and climb out of
// ('dip': the gate at its bottom)
const PRACTICE_COURSE = [[0, 90], [-45, 180, 'berm'], [35, 270], [0, 350, 'A'], [70, 450, 'dip'], [-10, 545], [45, 630, 'berm'], [10, 720, 'B'], [-30, 800, 'dip'], [0, 880]];
const BERM = { rise: 4.5, ramp: 26, top: 12, w: 16 }; // a slope of about 1 in 6 up, and down

/** An earth berm across the course at (x, z), its length along heading h: a ramp up, a level crest
 *  and a ramp down. The ground's height has it (terrain.js layBridge), and a mesh draws it. */
function berm(g, x, z, h) {
  const { rise, ramp, top, w } = BERM, L = ramp + top / 2;
  const base = groundHeight(x, z) - 0.62; // (a laid deck sits 0.62 m over its line)
  const dx = Math.sin(h), dz = Math.cos(h);
  let s = -L;
  for (const [len, y0, y1] of [[ramp, base, base + rise], [top, base + rise, base + rise], [ramp, base + rise, base]]) {
    layBridge(x + dx * s, z + dz * s, dx, dz, len, w, y0, y1);
    s += len;
  }
  const p = new Parts();
  // the earth, its sides sloping down a little wider than the track, and a darker crest of tracks
  p.add(profile([[-L - 2, -1.2], [L + 2, -1.2], [L, 0], [top / 2, rise], [-top / 2, rise], [-L, 0]], w + 1.2), '#8c7552');
  p.add(profile([[-top / 2, rise], [top / 2, rise], [top / 2, rise + 0.05], [-top / 2, rise + 0.05]], w * 0.55), '#6f5c40');
  const m = p.mesh(PAINT);
  m.receiveShadow = true;
  m.position.set(x, base + 0.62, z);
  m.rotation.y = h;
  g.world.scene.add(m); g.extra.push(m);
}

function practiceSetup(g) {
  const f = FLATS[2];
  platoon(g, f.x, f.z - 60, 0, 1);
  const P = g.player.st;
  const pr = g.pr = { gate: 0, gates: [], fire: null, t0: 0, fired: 0 };
  let px = P.x, pz = P.z;
  for (const [dx, dz, kind] of PRACTICE_COURSE) {
    const x = f.x + dx, z = f.z - 60 + dz;
    const h = Math.atan2(x - px, z - pz);
    // the ground first, so the gate stands on it
    if (kind === 'berm') berm(g, x, z, h);
    if (kind === 'dip') g.holes.dig(x, z, 16);
    const m = gateMesh(x, z, h);
    m.visible = false;
    g.world.scene.add(m); g.extra.push(m);
    pr.gates.push({ x, z, fp: kind === 'A' || kind === 'B' ? kind : null, kind, m });
    px = x; pz = z;
  }
  pr.gates[0].m.visible = true; pr.gates[1].m.visible = true;
  radioCall(g, 'DRIVE THROUGH THE ORANGE GATES.', 'vo_range_gates');
}

/** Targets for a firing point: hulks out in the desert, one moving, and pop-up infantry. */
function practiceTargets(g, gate, second) {
  const P = g.player.st;
  const eye = (x, z) => lineOfSight(P.x, groundHeight(P.x, P.z) + 3, P.z, x, groundHeight(x, z) + 1.5, z);
  const out = [];
  const kinds = second ? ['enemyTank', 'truck', 'ifv'] : ['truck', 'enemyTank', 'ifv'];
  for (let i = 0; i < 3; i++) {
    let x = 0, z = 0;
    for (let tries = 0; tries < 60; tries++) {
      const d = (second ? 900 : 600) + i * 350 + rnd() * 100, a = (rnd() - 0.5) * 0.8;
      x = gate.x + Math.sin(a) * d; z = gate.z + Math.cos(a) * d;
      if (Math.hypot(x, z) > 300 && eye(x, z)) break;
    }
    const u = g.addUnit(kinds[i], 'red', x, z, rnd() * 6.28);
    u.inert = true;
    if (second && i === 1) {
      // a mover, crossing left to right and back
      u.inert = false; u.aiGuns = false;
      u.route = [];
      for (let k = 0; k < 16; k++) u.route.push({ x: x + (k % 2 ? 220 : -220), z, speed: 0.3 });
    }
    out.push(u);
  }
  // pop-up infantry targets for the machine guns, 250–400 m out
  for (let i = 0; i < (second ? 5 : 3); i++) {
    const a = (rnd() - 0.5) * 0.7, d = 250 + rnd() * 150;
    const s = g.addSoldier(gate.x + Math.sin(a) * d, gate.z + Math.cos(a) * d, false);
    s.inert = true;
    out.push(s);
  }
  return out;
}

function practiceUpdate(g) {
  const pr = g.pr, P = g.player.st;
  if (pr.fire) {
    if (pr.fire.some((t) => t.alive)) return null;
    pr.fire = null;
    radioCall(g, 'TARGETS DOWN. TAKE THE DRIVER\'S SEAT AND DRIVE ON.', 'vo_range_clear');
    pr.gates[pr.gate].m.visible = true;
    if (pr.gates[pr.gate + 1]) pr.gates[pr.gate + 1].m.visible = true;
    return null;
  }
  const gt = pr.gates[pr.gate];
  if (!gt) return null;
  if (Math.hypot(P.x - gt.x, P.z - gt.z) < 11) {
    gt.m.visible = false;
    play('radio', { vol: 0.4 });
    pr.gate++;
    if (gt.fp) {
      pr.fire = practiceTargets(g, gt, gt.fp === 'B');
      g.crew.drv = 'stop';
      radioCall(g, `FIRING POINT ${gt.fp}: STOP. GUNNER'S SEAT (GNR): MAIN GUN ON THE VEHICLES, COAX ON THE INFANTRY.`, 'vo_range_fire');
      return null;
    }
    if (pr.gate >= pr.gates.length) {
      const acc = g.shots ? g.hits / g.shots : 0;
      g.score += Math.round(Math.max(0, 600 - g.time) * 4 + acc * 800);
      return { win: true, text: `Course complete in ${mmss(g.time)}: ${g.shots} main gun rounds, ${g.hits} hits. Ready for the gunnery range.` };
    }
    pr.gates[pr.gate].m.visible = true;
    if (pr.gates[pr.gate + 1]) pr.gates[pr.gate + 1].m.visible = true;
    const nx = pr.gates[pr.gate];
    if (nx.kind === 'berm') radioCall(g, 'BERM AHEAD: SQUARE ON, STEADY UP THE SLOPE, EASE OFF OVER THE CREST AND DOWN.', 'vo_range_berm');
    else if (nx.kind === 'dip') radioCall(g, 'HOLLOW AHEAD: SLOW DOWN INTO IT, THEN POWER UP AND OUT.', 'vo_range_dip');
  }
  return null;
}

// ---- the fire support range: target areas downrange for the guns, the rockets and the aircraft -----
const FS_KINDS = [['paladin', 'STEEL'], ['mlrs', 'THUNDER'], ['a10', 'HAWG'], ['f117', 'GHOST'], ['apache', 'LONGBOW']];
// each area: bearing off the tank's front, range, what's in it, and a hint of what suits it
const FS_AREAS = [
  { a: -0.38, d: 1000, label: 'TRUCK PARK · ARTY', trucks: 4, spread: 40 },
  { a: 0.32, d: 1350, label: 'TRENCH LINE · MLRS', men: 10, trucks: 2, spread: 70 },
  { a: 0.02, d: 1700, label: 'ARMOUR COLUMN · A-10', column: ['enemyTank', 'ifv', 'enemyTank', 'ifv'] },
  { a: -0.12, d: 2200, label: 'COMMAND POST · F-117', hq: 1, trucks: 1, spread: 20 },
  { a: 0.5, d: 1900, label: 'TANK LAAGER · APACHE', tanks: 3, spread: 70 },
];

function fsTargets(g) {
  const P = g.player.st, F = g.fs;
  const eye = (x, z) => lineOfSight(P.x, groundHeight(P.x, P.z) + 3, P.z, x, groundHeight(x, z) + 1.5, z);
  F.wave++;
  F.targets = [];
  F.areas = [];
  for (const A of FS_AREAS) {
    let x = 0, z = 0;
    for (let tries = 0; tries < 80; tries++) {
      const a = A.a + (rnd() - 0.5) * (tries < 40 ? 0.08 : 0.3), d = A.d * (tries < 40 ? 1 : 0.7 + rnd() * 0.5);
      x = P.x + Math.sin(a) * d; z = P.z + Math.cos(a) * d;
      if (Math.hypot(x, z) > 250 && eye(x, z)) break;
    }
    F.areas.push({ x, z, r: (A.spread || 120) + 20, label: A.label });
    const at = (r) => [x + (rnd() - 0.5) * 2 * r, z + (rnd() - 0.5) * 2 * r];
    const hulk = (kind, px, pz, o) => { const u = g.addUnit(kind, 'red', px, pz, rnd() * 6.28, undefined, o); u.inert = true; F.targets.push(u); return u; };
    for (let i = 0; i < (A.trucks || 0); i++) hulk('truck', ...at(A.spread));
    for (let i = 0; i < (A.tanks || 0); i++) hulk('enemyTank', ...at(A.spread));
    for (let i = 0; i < (A.hq || 0); i++) { const u = hulk('truck', x, z, { variant: 'hmg' }); u.name = 'COMMAND'; }
    for (let i = 0; i < (A.men || 0); i++) { const [px, pz] = at(A.spread); const s = g.addSoldier(px, pz, false); s.inert = true; F.targets.push(s); }
    if (A.column) {
      // a column driving slowly back and forth across the range, a target for the A-10's gun run
      const h = Math.atan2(x - P.x, z - P.z) + Math.PI / 2;
      A.column.forEach((kind, i) => {
        const u = g.addUnit(kind, 'red', x - Math.sin(h) * i * 30, z - Math.cos(h) * i * 30, h);
        u.aiGuns = false; u.holdFire = true;
        u.route = [];
        for (let k = 0; k < 24; k++) u.route.push({ x: x + Math.sin(h) * (k % 2 ? -200 : 200), z: z + Math.cos(h) * (k % 2 ? -200 : 200), speed: 0.25 });
        F.targets.push(u);
      });
    }
  }
}

export const MISSIONS = {
  practice: {
    name: 'PRACTICE RANGE',
    brief: 'Start here. Drive the course through the orange gates, up and over the earth berms and down through the hollows, and at the two firing points shoot the targets: vehicles with the main gun, infantry with the coax. Nobody shoots back.',
    station: 'driver',
    drill: true, // (no enemy morale: the targets are hulks)
    setup: practiceSetup,
    update: practiceUpdate,
    objective: (g) => g.pr.fire ? `FIRING POINT: ${g.pr.fire.filter((t) => t.alive).length} TARGETS LEFT  ·  ${mmss(g.time)}` : `GATE ${Math.min(g.pr.gate + 1, g.pr.gates.length)} OF ${g.pr.gates.length}  ·  ${mmss(g.time)}`,
    marks: (g) => g.pr.gates.slice(g.pr.gate, g.pr.gate + 1).map((gt) => ({ x: gt.x, z: gt.z, r: 25, label: gt.fp ? `FIRING POINT ${gt.fp}` : 'NEXT GATE' })),
    cue: (g) => { if (g.pr.fire) return null; const gt = g.pr.gates[g.pr.gate]; return gt && { x: gt.x, y: groundHeight(gt.x, gt.z) + 3, z: gt.z, label: gt.fp ? `FIRING POINT ${gt.fp}` : `GATE ${g.pr.gate + 1}` }; },
  },

  range: {
    name: 'GUNNERY RANGE',
    brief: 'Qualify on the range. Ten targets from 700 to 2,400 metres, some of them moving. Lase, fire, and watch the fall of shot.',
    station: 'gunner',
    drill: true,
    setup(g) {
      const f = FLATS[2];
      platoon(g, f.x, f.z, 0, 1);
      const P = g.player.st;
      g.rangeStart = { x: P.x, z: P.z };
      g.targets = [];
      const eye = (x, z) => lineOfSight(P.x, groundHeight(P.x, P.z) + 3, P.z, x, groundHeight(x, z) + 1.5, z);
      const spots = [];
      for (let tries = 0; spots.length < 10 && tries < 400; tries++) {
        const d = 700 + (spots.length / 9) * 1700 + rnd() * 120;
        const a = (rnd() - 0.5) * 0.9;
        const x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d;
        if (Math.hypot(x, z) < 300 || !eye(x, z)) continue;
        spots.push([x, z]);
      }
      spots.forEach(([x, z], i) => {
        const kind = i % 3 === 0 ? 'truck' : i % 3 === 1 ? 'enemyTank' : 'ifv';
        const u = g.addUnit(kind, 'red', x, z, rnd() * 6.28);
        u.inert = true;
        if (i === 4 || i === 7) {
          // movers: they drive back and forth across the range
          u.inert = false; u.aiGuns = false;
          const h = Math.PI / 2;
          u.route = [];
          for (let k = 0; k < 12; k++) u.route.push({ x: x + Math.sin(h) * (k % 2 ? 250 : -250), z: z + Math.cos(h) * (k % 2 ? 250 : -250), speed: 0.35 });
        }
        g.targets.push(u);
      });
      g.timeLimit = 300;
    },
    update(g) {
      if (g.time > g.timeLimit) return { win: aliveRed(g) <= 3, text: aliveRed(g) <= 3 ? 'Time. Qualified, but slowly.' : 'Time is up. Unqualified: back to the simulator.' };
      if (aliveRed(g) === 0) {
        const acc = g.shots ? g.hits / g.shots : 0;
        g.score += Math.round(Math.max(0, g.timeLimit - g.time) * 5 + acc * 1000);
        return { win: true, text: `All targets destroyed in ${mmss(g.time)}, ${g.shots} rounds. ${acc > 0.8 ? 'Distinguished!' : acc > 0.6 ? 'Superior.' : 'Qualified.'}` };
      }
      return null;
    },
    objective: (g) => `TARGETS ${aliveRed(g)} LEFT  ·  TIME ${mmss(Math.max(0, g.timeLimit - g.time))}`,
    marks: (g) => [{ x: g.rangeStart.x, z: g.rangeStart.z, r: 60, label: 'FIRING LINE' }],
  },

  fires: {
    name: 'FIRE SUPPORT RANGE',
    brief: 'Learn to call for fire. From the commander\'s station, lase a target area and call in the Paladin guns (ARTY), the MLRS rockets, or an A-10, F-117 or Apache (AIR); or pick the spot on the PLATOON map. Use each of the five once and clear the range. Nobody shoots back, and everything reloads quickly here.',
    station: 'commander',
    drill: true,
    holdFire: true, // the crew starts on HOLD FIRE: the targets are for the fire support
    support: { arty: ['paladin', 'mlrs'], air: ['a10', 'f117', 'apache'], quick: 0.25 },
    setup(g) {
      const f = FLATS[2];
      platoon(g, f.x, f.z, 0, 1);
      g.fs = { used: {}, wave: 0, next: 0 };
      fsTargets(g);
      radioCall(g, 'RED ONE, RANGE CONTROL. THE RANGE IS HOT. CALL YOUR FIRE MISSIONS FROM THE COMMANDER\'S SEAT.', 'vo_range_hot');
    },
    update(g) {
      const S = g.support, F = g.fs;
      for (const B of S.bats) if (S.bs[B.id].state !== 'ready' && S.bs[B.id].state !== 'reload') F.used[B.id] = true;
      if (S.air.state !== 'ready' && S.air.type) F.used[S.air.type] = true;
      const all = FS_KINDS.every(([k]) => F.used[k]);
      const busy = S.bats.some((B) => !['ready', 'reload'].includes(S.bs[B.id].state)) || S.air.state !== 'ready';
      const left = F.targets.filter((t) => t.alive).length;
      if (all && left === 0 && !busy) {
        g.score += Math.round(Math.max(0, 900 - g.time) * 3);
        return { win: true, text: `Range cleared in ${mmss(g.time)}, with ${F.wave} ${F.wave === 1 ? 'set' : 'sets'} of targets. You have called the guns, the rockets and all three aircraft.` };
      }
      // the targets are all down but there are kinds of support still to try: range control sets out more
      if (left === 0 && !busy && g.time > F.next) {
        F.next = g.time + 5;
        fsTargets(g);
        radioCall(g, `RANGE CONTROL: NEW TARGETS SET OUT. STILL TO CALL: ${FS_KINDS.filter(([k]) => !F.used[k]).map(([, n]) => n).join(', ')}.`, null);
      }
      return null;
    },
    objective: (g) => `${FS_KINDS.map(([k, n]) => (g.fs.used[k] ? '✓' : '·') + n).join(' ')}  ·  TARGETS ${g.fs.targets.filter((t) => t.alive).length}`,
    marks: (g) => g.fs.areas.map((a) => ({ x: a.x, z: a.z, r: a.r, label: a.label, color: '#ff6a50' })),
  },

  battle: {
    name: 'TANK BATTLE',
    support: true,
    brief: 'Enemy armour is coming down the valley from the north in three waves. Meet it with the platoon and destroy it.',
    station: 'gunner',
    // (for the opening fly-over: the waves come down from the north)
    intel: [{ x: 0, z: 0, label: 'THE VALLEY' }, { x: 0, z: 1200, label: 'EXPECTED ENEMY APPROACH: ARMOUR FROM THE NORTH', prio: 2 }],
    setup(g) {
      platoon(g, 0, -760, 0);
      g.wave = 0; g.waveT = 6;
      g.squad.formation = 'line';
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      g.waveT -= dt;
      if (g.wave < 3 && (g.waveT <= 0 || (aliveRed(g) === 0 && g.waveT > 4))) {
        g.wave++;
        g.waveT = 120;
        const n = 2 + g.wave;
        const cx = (rnd() - 0.5) * 900;
        const route = [{ x: cx * 0.6, z: 500 }, { x: cx * 0.3, z: 0, speed: 0.5 }, { x: 0, z: -600 }, { x: 0, z: -1000 }];
        for (let i = 0; i < n; i++) enemy(g, 'enemyTank', cx + (i - n / 2) * 70, 1250 + rnd() * 100, route);
        for (let i = 0; i < g.wave; i++) enemy(g, 'ifv', cx + (i - 1) * 90, 1400, route);
        g.say(`WAVE ${g.wave}: ${n} TANKS AND ${g.wave} IFVS, NORTH!`, 'radio');
        setTimeout(() => g.running && g.voice(hasRecording('vo_enemy_armor_north') ? 'vo_enemy_armor_north' : 'vo_contact'), 1500);
      }
      if (g.wave >= 3 && aliveRed(g) === 0) return { win: true, text: 'The enemy armour is destroyed. The valley is ours.' };
      return null;
    },
    objective: (g) => `WAVE ${g.wave}/3  ·  ENEMY ${aliveRed(g)}`,
    marks: () => [{ x: 0, z: 1250, r: 300, label: 'ENEMY ASSEMBLY', color: '#ff6a50' }],
  },

  town: {
    name: 'TOWN ASSAULT',
    support: true,
    brief: 'Clear the town. Infantry with RPGs, technicals and fighting vehicles hold it, and there may be a tank. Use HE and the machine guns on the infantry.',
    station: 'commander',
    setup(g) {
      platoon(g, 0, -620, 0, 3);
      g.squad.formation = 'wedge';
      for (const [x, z] of [[-60, -150], [80, -120], [0, 60], [-150, 40], [140, 90], [-40, 180], [60, -40]]) squadOf(g, x, z, 4, 1 + (rnd() < 0.5 ? 1 : 0));
      townsfolk(g, 26); // the people who live there, still in the streets
      for (const [x, z] of [[-30, -200], [120, 20], [-120, 140]]) enemy(g, 'truck', x, z, [{ x: x + 40, z: z - 60, speed: 0.3 }], 0);
      for (const [x, z] of [[40, 160], [-170, -60]]) enemy(g, 'ifv', x, z, null, Math.PI);
      enemy(g, 'enemyTank', 10, 260, null, Math.PI);
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      const left = aliveRed(g);
      if (left <= 2) return { win: true, text: 'The town is cleared. The infantry can move in.' };
      return null;
    },
    objective: (g) => `ENEMY IN TOWN: ${aliveRed(g)}`,
    marks: () => [{ x: 0, z: 0, r: 240, label: 'OBJECTIVE: THE TOWN' }],
  },

  defend: {
    name: 'HOLD THE LINE',
    support: true,
    brief: 'Hold the ridge south of the town for five minutes. Do not let the enemy reach the base behind you.',
    intel: [{ x: 0, z: 300, label: 'THE TOWN' }, { x: 0, z: 1200, label: 'EXPECTED ENEMY APPROACH: FROM THE NORTH', prio: 2 }],
    station: 'gunner',
    setup(g) {
      platoon(g, 0, -600, 0);
      g.squad.mode = 'hold';
      g.squad.formation = 'line';
      for (const u of g.units) { u.dest = null; }
      g.waveT = 3; g.timeLimit = 300; g.breach = 0;
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      g.waveT -= dt;
      if (g.waveT <= 0 && g.time < g.timeLimit - 20) {
        g.waveT = 38;
        const side = [-700, 0, 700][Math.floor(rnd() * 3)];
        const route = [{ x: side * 0.6, z: 300 }, { x: side * 0.2, z: -400, speed: 0.6 }, { x: 0, z: -1050 }];
        const k = rnd();
        for (let i = 0; i < 2 + Math.floor(g.time / 100); i++) enemy(g, k < 0.4 ? 'enemyTank' : k < 0.75 ? 'ifv' : 'truck', side + (i - 1) * 60, 1300, route);
        const dir = side < 0 ? 'east' : side > 0 ? 'west' : 'centre';
        radioCall(g, `ENEMY ADVANCING, ${dir.toUpperCase()}!`, `vo_enemy_${dir}`);
      }
      // an enemy that reaches the base is through the line: it counts against you and leaves the field
      for (const u of g.units) {
        if (u.side === 'red' && u.alive && Math.hypot(u.st.x, u.st.z + 1050) < 160) {
          g.breach++; u.alive = false; g.world.scene.remove(u.model.root); freeGPU(u.model.root);
          radioCall(g, 'ENEMY VEHICLE THROUGH THE LINE!', 'vo_breakthrough', 'warning');
        }
      }
      g.units = g.units.filter((u) => u.alive || u.model.root.parent);
      if (g.breach >= 3) return { win: false, text: 'The enemy broke through to the base.' };
      if (g.time >= g.timeLimit) return { win: true, text: 'Relief has arrived. The line held.' };
      return null;
    },
    objective: (g) => `HOLD ${mmss(Math.max(0, g.timeLimit - g.time))}  ·  BREACHES ${g.breach}/3`,
    marks: () => [{ x: 0, z: -1050, r: 160, label: 'BASE' }, { x: 0, z: -600, r: 120, label: 'HOLD HERE' }],
  },

  free: {
    name: 'FREE DRIVE',
    support: true,
    brief: 'No enemy, no clock. Drive the Abrams anywhere, try every crew station, knock down a few walls.',
    station: 'driver',
    setup(g) {
      platoon(g, 0, -1000, 0);
      g.squad.mode = 'follow';
      for (const [x, z] of [[300, -400], [-350, -200], [500, 300]]) { const u = g.addUnit('enemyTank', 'red', x, z, rnd() * 6); u.inert = true; }
    },
    update(g) { return playerDead(g) || null; },
    objective: () => 'FREE DRIVE  ·  THREE OLD HULKS TO SHOOT',
    marks: () => [],
  },
};

export const MISSION_ORDER = ['practice', 'range', 'fires', 'battle', 'town', 'defend', 'free'];
Object.assign(MISSIONS, CAMPAIGN_MISSIONS);
export { CAMPAIGNS };
