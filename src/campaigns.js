// The campaigns: Desert Storm (Iraq and Kuwait, 1991), Somalia (Mogadishu, 1993) and Yugoslavia
// (Bosnia and Kosovo, 1996–99). Each is three missions, fought in its theatre (theatres.js), won
// one after another. The battles are made up; the places and the years are history.
import { groundHeight, FLATS, bridges, bridgeLocal, waterLevel } from './terrain.js';
import { hitBuilding, collapse } from './world.js';
import { Parts, PAINT, box, cyl } from './geom.js';
import { alliedColumn, driveColumn } from './allies.js';
import { play } from './audio.js';
import { nearEnd } from './sappers.js';
import { Medevac, board, loadCasualties } from './medevac.js';
import { townsfolk as desertFolk, platoon as platoonAt, enemy, squadOf, aliveRed, playerDead, mmss, radioCall, ambush, vary } from './missions.js';

const rnd = Math.random;

export const CAMPAIGNS = [
  { id: 'storm', name: 'DESERT STORM · 1991', intro: 'Iraq and Kuwait, February 1991. Through the berm, through the Republican Guard, through the burning oil fields.', missions: ['ds_breach', 'ds_storm', 'ds_oilfield'] },
  { id: 'somalia', name: 'SOMALIA · 1993', intro: 'Mogadishu, October 1993. What if the armour had been there: a city of alleys and rooftops, RPGs on every corner, crowds in the streets.', missions: ['so_market', 'so_crash', 'so_mile'] },
  { id: 'yugo', name: 'YUGOSLAVIA · 1996–99', intro: 'Bosnia and Kosovo with IFOR and KFOR. Keep the peace in the valleys, and fight when it breaks.', missions: ['yu_checkpoint', 'yu_convoy', 'yu_village', 'yu_bridge', 'yu_demolition', 'yu_crossing', 'yu_bridge2', 'yu_pass'] },
  { id: 'afghan', name: 'AFGHANISTAN · 1987', intro: 'The Hindu Kush, 1987. What if American armour had been there: the Soviet 40th Army\'s tanks and fighting vehicles in the valleys, and the Mi-24 Hind gunships hunting overhead. Shoot the helicopters down.', missions: ['af_valley', 'af_hind', 'af_pass', 'af_convoy', 'af_firebase'] },
  { id: 'night', name: 'NIGHT OPERATIONS', intro: 'After dark. Moonlight, gun flashes and fires are all there is to see by: the thermal and night sights, and the commander\'s illumination flares (FLARE, key X), are what you fight with. The roads still have traffic, with its lights on.', missions: ['no_patrol', 'no_raid', 'no_blackout'] },
  { id: 'support', name: 'SUPPORT OPERATIONS', intro: 'The tank is not always the point of the spear. Here it guards the people who are: a supply column on the highway, a rescue team in the city, the engineers who need an oil refinery whole, a foot patrol in the villages, the wounded crew of a tank waiting for a helicopter. Lose them and the mission is lost, however many of the enemy burn.', missions: ['sp_convoy', 'sp_rescue', 'sp_refinery', 'sp_patrol', 'sp_dustoff'] },
  { id: 'ukraine', name: 'UKRAINE · NATO', intro: 'Ukraine, 2023–24: Ukrainian crews in American Abrams, through the minefields of the south and in the frozen tree lines of the east. Then a what-if on NATO\'s eastern flank: the war comes to the border. The battles are made up.', missions: ['ua_belt', 'ua_treeline', 'nato_border'] },
  { id: 'arms', name: 'COMBINED ARMS', intro: 'Each mission gives you one kind of fire support, and not much ammunition for the gun: lase the target from the commander\'s station and call it in.', missions: ['ca_steel', 'ca_thunder', 'ca_hawg', 'ca_ghost', 'ca_longbow'] },
];

// ------------------------------------------------------------------------------------------------
// Helpers

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const headTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

/** Waypoints to reach in order: [{ x, z, r, label }]. */
function waypoints(g, pts) { g.wps = pts; g.wpI = 0; }
function wpStep(g) {
  const w = g.wps[g.wpI];
  if (w && g.player.alive && dist(g.player.st, w) < w.r) {
    g.wpI++;
    const n = g.wps[g.wpI];
    g.say(n ? `${w.label}: REACHED. ON TO ${n.label}.` : `${w.label}: REACHED.`, 'radio');
  }
  return g.wpI >= g.wps.length;
}
const wpMarks = (g) => g.wps.slice(g.wpI, g.wpI + 1).map((w) => ({ x: w.x, z: w.z, r: w.r, label: w.label }));
const wpCue = (g) => { const w = g.wps[g.wpI]; return w && { x: w.x, y: groundHeight(w.x, w.z) + 4, z: w.z, label: w.label }; };

/** Somewhere in the open (not in a building) within r of (x, z). */
function street(g, x, z, r) {
  for (let k = 0; k < 40; k++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    if (!hitBuilding(g.world.buildings, px, pz, 1.2)) return [px, pz];
  }
  return [x, z];
}

/** Gunmen on the roofs of the houses within r of (x, z) (and no nearer than r0). */
function roofGunmen(g, x, z, r, n, rpgShare, outfit, r0 = 0) {
  const roofs = g.world.buildings.filter((b) => b.alive && !b.wall && !b.tower && b.h > 2.8 && Math.hypot(b.x - x, b.z - z) < r && Math.hypot(b.x - x, b.z - z) >= r0);
  const out = [];
  // one group (its RPGs fire their volleys together: infantry.js volley)
  const squad = { members: out, side: 'red', roof: true, irregular: true };
  for (let i = 0; i < n && roofs.length; i++) {
    const b = roofs.splice(Math.floor(rnd() * roofs.length), 1)[0];
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const lx = (rnd() - 0.5) * (b.hw * 2 - 1.4), lz = (rnd() - 0.5) * (b.hd * 2 - 1.4);
    const sd = g.addSoldier(b.x + lx * c + lz * s, b.z - lx * s + lz * c, rnd() < rpgShare, { outfit, perch: b });
    sd.squad = squad;
    out.push(sd);
  }
  return out;
}

/** People in the streets: n civilians round (x, z) (mob: a share who mob the tank), and packs of dogs. */
function townsfolk(g, x, z, r, n, mobShare, outfit = 'civ') {
  n = vary(n);
  for (let i = 0; i < n; i++) {
    const [px, pz] = street(g, x, z, r);
    g.addCivilian(px, pz, { outfit, mob: rnd() < mobShare });
  }
}
function dogs(g, x, z, r, packs) {
  for (let p = 0; p < packs; p++) {
    const [px, pz] = street(g, x, z, r);
    const pack = { x: px, z: pz };
    for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) { const [dx, dz] = street(g, px, pz, 6); g.addDog(dx, dz, pack); }
  }
}

/** Civilian casualties past what can be borne end the mission. */
function roeCheck(g, limit) {
  const k = g.kills.civilian || 0;
  return k >= limit && { win: false, text: `${k} civilians killed by our fire. The mission is called off.` };
}

/** A burning oil well: a wellhead and a roaring column of fire and black smoke. */
function oilWell(g, x, z) {
  const p = new Parts();
  p.add(cyl(0.5, 0.7, 1.4, 8, 'y', { y: 0.7 }), '#3a3632');
  p.add(box(1.6, 0.3, 1.6, { y: 0.15 }), '#2a2622');
  const m = p.mesh(PAINT);
  const y = groundHeight(x, z);
  m.position.set(x, y, z);
  g.world.scene.add(m); g.extra.push(m);
  const f = g.effects.fireSource(x, y + 1.4, z, 2.6 + rnd(), 'black');
  f.far = true;
  g.effects.scar(x, z, 8, 1);
}

/** A helicopter down in the street: the hull on its side, the tail broken off, burning. */
function crashedHelicopter(g, x, z) {
  const p = new Parts();
  p.add(box(2.3, 2.0, 6.5, { y: 1.1, rz: 0.5 }), '#2c302a');
  p.add(box(0.6, 0.8, 5.5, { y: 0.6, z: -6, rx: 0.1, ry: 0.4 }), '#2c302a');
  p.add(box(1.8, 0.4, 1.4, { y: 2.2, z: 1.8, rz: 0.5 }), '#1a2630'); // the cockpit glass
  for (let k = 0; k < 4; k++) p.add(box(0.25, 0.06, 7, { y: 2.6 - k * 0.3, ry: k * 1.4 + 0.3, rx: (rnd() - 0.5) * 0.6 }), '#1e1e1c'); // rotor blades
  const m = p.mesh(PAINT);
  m.position.set(x, groundHeight(x, z), z); m.rotation.y = 0.7;
  g.world.scene.add(m); g.extra.push(m);
  g.effects.fireSource(x, groundHeight(x, z) + 1.2, z, 1.2, 'black');
  g.effects.scar(x, z, 6, 1);
}

/** Waves of vehicles: each wave { t (seconds after the last was beaten), list of kinds, from
 *  (x, z), to (x, z) }. Returns true once all have come and been destroyed. */
function waves(g, list, dt) {
  // each run, a wave comes a little sooner or later (a fifth either way), and from a little to
  // one side or the other of where it came from last time (up to 150 m)
  const soon = (t) => t * (0.8 + rnd() * 0.4);
  g.waveList ??= list; // (for the opening fly-over: where they'll come from)
  g.waveI ??= 0; g.waveT ??= soon(list[0].t);
  const beaten = aliveRed(g, (u) => !!u.st) === 0;
  if (g.waveI < list.length) {
    g.waveT -= dt;
    if (g.waveT <= 0 || (beaten && g.waveI > 0 && g.waveT > 6)) {
      const w = list[g.waveI++];
      // armour attacks in line abreast across its line of advance, each on its own lane, closing
      // up a little toward the objective (not nose to tail down one track)
      const dx = w.to.x - w.from.x, dz = w.to.z - w.from.z, dl = Math.hypot(dx, dz) || 1, lx = dz / dl, lz = -dx / dl;
      let side = (rnd() - 0.5) * 300;
      if (waterLevel(w.from.x + lx * side, w.from.z + lz * side) !== null) side = 0; // (not out of a lake)
      const from = { x: w.from.x + lx * side, z: w.from.z + lz * side };
      // a kind can name a technical's weapon: 'truck:zu23'
      w.kinds.forEach((k, i) => {
        const [kind, variant] = k.split(':'), o = (i - (w.kinds.length - 1) / 2) * 70, back = rnd() * 60;
        const route = [{ x: (from.x + w.to.x) / 2 + lx * o * 0.8, z: (from.z + w.to.z) / 2 + lz * o * 0.8 }, { x: w.to.x + lx * o * 0.5, z: w.to.z + lz * o * 0.5, speed: 0.5 }];
        enemy(g, kind, from.x + lx * o - dx / dl * back, from.z + lz * o - dz / dl * back, route, undefined, { variant });
      });
      for (let i = 0; i < (w.hinds || 0); i++) g.addHind(from.x + (i - (w.hinds - 1) / 2) * 140, from.z + 150, { heading: Math.PI });
      for (const s of w.squads || []) squadOf(g, s.x, s.z, s.n ?? 5, s.rpgs ?? 2, { outfit: s.outfit || w.outfit, mgs: s.mgs ?? 1 }).forEach((sd) => { sd.advance = { x: w.to.x, z: w.to.z, r: 120 }; });
      radioCall(g, w.call, w.voice);
      if (g.waveI < list.length) g.waveT = soon(list[g.waveI].t);
    }
    return false;
  }
  return beaten;
}


/** The player's rounds, few: the mission is for the fire support. */
function lowAmmo(g, n) { Object.assign(g.crew.stock, { sabot: n, heat: n, he: Math.ceil(n / 2) }); }

/** A bridge's centre, and whether enemy armour has got across it: dir +1 if they cross toward
 *  increasing s (east), -1 if toward the west. */
function bridgeCrossed(g, b, dir) {
  return g.units.some((u) => u.side === 'red' && u.alive && u.st && bridgeLocal(b, u.st.x, u.st.z).s * dir > 48);
}

/** The platoon, with any house a tank would start inside of pulled down first (in the city). */
function platoon(g, x, z, h, count) {
  platoonAt(g, x, z, h, count);
  for (const u of g.units) for (const b of g.world.buildings.near(u.st.x, u.st.z, 8)) if (b.alive && hitBuilding([b], u.st.x, u.st.z, u.spec.width)) collapse(g.world.scene, b);
}

/** Drive a column along its road without stopping: in a killing zone, halting is how you die.
 *  Each vehicle keeps its distance from the one in front of it, and waits for one fallen behind. */
function rollColumn(g, list, road, speed) {
  // in order of how far along they are (after a turnaround the list's order is not the road's)
  const left = (u) => { const w = road[u.roadI]; return w ? Math.hypot(w[0] - u.st.x, w[1] - u.st.z) : 0; };
  const alive = list.filter((u) => u.alive).sort((a, b) => b.roadI - a.roadI || left(a) - left(b));
  alive.forEach((u, i) => {
    const w = road[u.roadI];
    if (!w) { u.dest = null; return; }
    if (dist(u.st, { x: w[0], z: w[1] }) < 20) u.roadI++;
    const ahead = alive[i - 1], behind = alive[i + 1];
    const close = (ahead && ahead.roadI >= u.roadI && dist(ahead.st, u.st) < 16) || (behind && dist(behind.st, u.st) > 55);
    // (full throttle to get a loaded truck going, up a rise from a standstill)
    u.dest = { x: w[0], z: w[1], speed: close ? speed * 0.4 : Math.abs(u.st.speed) < 3 ? 1 : speed };
    u.aiDrives = true;
  });
}

/** One of ours knocked out before the mission begins: a burning wreck. */
function downTank(g, u) {
  u.alive = false; u.hp = 0; u.wreckHittable = true; u.deadAt = 0; u.st.mobility = 0;
  u.model.wreck();
  g.effects.burn(u.model.turret, 900, 1.1, 900);
  g.effects.scar(u.st.x, u.st.z, 7, 1);
}

/** Groups waiting in ambush, holding their fire: each opens up when one of `bait` (soldiers or
 *  vehicles) comes within r of it, or the player does, or after a shot close by. */
function sprung(g, groups, bait, call) {
  for (const a of groups) {
    if (a.sprung) continue;
    const near = (p) => Math.hypot(p.x - a.x, p.z - a.z) < a.r;
    const P = g.player && g.player.st;
    // (or once the enemy in it have been shot at, or have opened up anyway)
    const hit = a.units.some((u) => !u.alive || (u.supp || 0) > 1);
    if ((P && near(P)) || bait.some((b) => b.alive && near(b.st || b)) || hit) {
      a.sprung = true;
      for (const u of a.units) u.holdFire = false;
      if (call) radioCall(g, ...call);
    }
  }
}

// ------------------------------------------------------------------------------------------------

export const CAMPAIGN_MISSIONS = {
  // ---- Desert Storm -------------------------------------------------------------------------
  ds_breach: {
    name: 'THE BREACH',
    brief: '24 February 1991, G-Day. The engineers have cut the berm. Destroy the dug-in tanks and fighting vehicles behind it, then push north through the town to the objective.',
    theatre: 'desert', traffic: 0, weather: 'dusk', station: 'gunner', recon: 'plane', support: true,
    setup(g) {
      platoon(g, 0, -980, 0);
      g.addDepot(-70, -1040, 0);
      for (const [x, z] of [[-1100, 900], [900, 1250], [1250, 250], [-1300, -200]]) { const f = g.effects.fireSource(x, groundHeight(x, z) + 2, z, 3.5, 'black'); f.far = true; }
      // the dug-in line: hulls down, turrets south
      // the dug-in line: hulls down, turrets south, holding their fire till we close or they're found
      for (const [k, x, z] of [['enemyTank', -260, -230], ['enemyTank', -90, -260], ['ifv', 60, -240], ['enemyTank', 200, -250], ['ifv', 330, -210], ['enemyTank', 450, -180]]) enemy(g, k, x, z, null, Math.PI).holdFire = true;
      for (const [x, z] of [[-180, -220], [120, -230], [380, -200]]) squadOf(g, x, z, 5, 2);
      // minefields the engineers missed, either side of the lane north
      g.mines.field(-170, -600, 38, 28); g.mines.field(230, -520, 34, 24);
      desertFolk(g, 18); // the town on the way north
      waypoints(g, [{ x: 0, z: 420, r: 70, label: 'OBJECTIVE NORTH' }]);
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (!g.lineAwake && (g.time > 25 || g.player.st.z > -800 || g.shots > 0)) { g.lineAwake = true; for (const u of g.units) if (u.side === 'red') u.holdFire = false; }
      const armour = aliveRed(g, (u) => !!u.st);
      if (armour === 0 && !g.pushed) { g.pushed = true; radioCall(g, 'THE LINE IS BROKEN. PUSH NORTH TO THE OBJECTIVE.', 'vo_ds_push'); }
      if (g.pushed && wpStep(g)) return { win: true, text: 'Through the breach and on the objective by nightfall.' };
      return null;
    },
    objective: (g) => (g.pushed ? `PUSH NORTH  ·  ${mmss(g.time)}` : `DUG-IN ARMOUR: ${aliveRed(g, (u) => !!u.st)}`),
    marks: (g) => (g.pushed ? wpMarks(g) : [{ x: 100, z: -230, r: 320, label: 'THE DUG-IN LINE', color: '#ff6a50' }]),
    cue: (g) => (g.pushed ? wpCue(g) : null),
  },

  ds_storm: {
    name: 'SANDSTORM',
    brief: '26 February 1991. A Republican Guard brigade counterattacks out of a sandstorm. You can barely see 400 m: use the thermal sight (THM), which sees through the dust, and hold the line.',
    theatre: 'desert', traffic: 0, weather: 'sandstorm', station: 'gunner', recon: 'helo', support: true,
    setup(g) {
      platoon(g, 150, -520, 0.3, 3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
      // the engineers' minefields across the northern approaches: the Guard will drive into them
      g.support.setBattery(330, 1350); // their guns, far back: after the first barrage the radar marks them
      g.mines.field(180, -250, 40, 26); g.mines.field(60, -100, 36, 22); g.mines.field(340, -60, 40, 24);
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (waves(g, [
        { t: 12, kinds: ['enemyTank', 'enemyTank', 'ifv'], from: { x: 700, z: 900 }, to: { x: 150, z: -450 }, call: 'CONTACT! T-72S OUT OF THE DUST, NORTH-EAST!', voice: 'vo_ds_contact' },
        { t: 70, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv'], from: { x: 200, z: 1100 }, to: { x: 150, z: -450 }, call: 'SECOND WAVE, NORTH! MORE ARMOUR!', voice: 'vo_ds_wave' },
        { t: 70, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv'], from: { x: -500, z: 1000 }, to: { x: 150, z: -450 }, call: 'THEIR LAST WAVE, NORTH-WEST! EVERYTHING THEY HAVE!', voice: 'vo_ds_wave' },
      ], dt)) return { win: true, text: 'The counterattack broke on the line. The Guard brigade is finished.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ARMOUR ${aliveRed(g, (u) => !!u.st)}`,
    marks: () => [{ x: 150, z: -500, r: 120, label: 'THE LINE' }],
  },

  ds_oilfield: {
    name: 'THE OIL FIELDS',
    brief: '27 February 1991. The retreating army has set the wells alight; the sky is black at noon. Clear the Guard tanks hiding among the burning wellheads.',
    theatre: 'desert', traffic: 0, weather: 'oilfires', station: 'gunner', recon: 'plane', support: true,
    setup(g) {
      platoon(g, -350, -720, 0.5, 6);
      g.addDepot(-420, -770, 0.5);
      for (let k = 0; k < 12; k++) oilWell(g, -250 + rnd() * 1000, 50 + rnd() * 900);
      const hid = [];
      for (let k = 0; k < 6; k++) {
        const x = -150 + rnd() * 800, z = 150 + rnd() * 700;
        hid.push(enemy(g, k < 4 ? 'enemyTank' : 'ifv', x, z, [{ x: x + (rnd() - 0.5) * 300, z: z + (rnd() - 0.5) * 300, speed: 0.3 }, { x, z, speed: 0.3 }]));
      }
      for (let k = 0; k < 3; k++) hid.push(...squadOf(g, -100 + rnd() * 700, 200 + rnd() * 600, 5, 2));
      // they sit among the burning wells and say nothing till we are on top of them
      ambush(g, hid, 'AMBUSH! THEY WERE HIDING IN THE SMOKE! CONTACT ALL ROUND!', null, 230);
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (aliveRed(g) <= 2) return { win: true, text: 'The oil fields are clear. Kuwait is free; the fires will burn for months.' };
      return null;
    },
    objective: (g) => `ENEMY IN THE FIELD: ${aliveRed(g)}`,
    marks: () => [{ x: 250, z: 500, r: 520, label: 'THE OIL FIELD', color: '#ff6a50' }],
  },

  // ---- Somalia ------------------------------------------------------------------------------
  so_market: {
    name: 'THE MARKET ROAD',
    brief: 'Mogadishu, 3 October 1993. Drive from the airfield compound into the city by the main road, through the market to the crossroads. Gunmen on the rooftops, RPGs in the alleys, crowds in the street: watch your fire.',
    theatre: 'mogadishu', station: 'commander', recon: 'helo', support: true,
    setup(g) {
      const c = FLATS[1];
      platoon(g, c.x - 30, c.z, headTo(c.x, c.z, 520, -380), 2);
      g.squad.formation = 'column';
      const route = [[520, -380], [200, -300], [0, -120], [-160, 60]];
      for (const [x, z] of route) {
        squadOf(g, ...street(g, x, z, 90), 5, 2, { outfit: 'militia', mgs: 1 });
        roofGunmen(g, x, z, 140, 7, 0.45, 'militia');
      }
      squadOf(g, ...street(g, -60, -40, 60), 6, 3, { outfit: 'militia', mgs: 1 });
      for (const [x, z] of [[100, -200], [-100, 0], [-240, 120]]) { const [px, pz] = street(g, x, z, 50); enemy(g, 'truck', px, pz, [{ x: px + (rnd() - 0.5) * 200, z: pz + (rnd() - 0.5) * 200, speed: 0.4 }]); }
      townsfolk(g, 0, -120, 120, 30, 0.6);
      townsfolk(g, 0, 0, 380, 40, 0.1);
      dogs(g, 0, 0, 350, 5);
      waypoints(g, [
        { x: 520, z: -380, r: 45, label: 'THE AIRFIELD ROAD' }, { x: 200, z: -300, r: 45, label: 'THE CITY EDGE' },
        { x: 0, z: -120, r: 40, label: 'THE MARKET' }, { x: -160, z: 60, r: 40, label: 'THE CROSSROADS' },
      ]);
    },
    update(g) {
      return playerDead(g) || roeCheck(g, 10) || (wpStep(g) && { win: true, text: 'At the crossroads. The road through the market is open, for now.' }) || null;
    },
    objective: (g) => `${(g.wps[g.wpI] || {}).label || 'DONE'}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/10`,
    marks: wpMarks, cue: wpCue,
  },

  so_crash: {
    name: 'THE CRASH SITE',
    brief: 'A helicopter is down at the crossroads and the crew are pinned. Hold the ground round it for five minutes while the militia come from every street.',
    theatre: 'mogadishu', station: 'gunner', recon: 'helo', support: true,
    setup(g) {
      const site = { x: -160, z: 60 };
      crashedHelicopter(g, site.x + 8, site.z + 14);
      platoon(g, site.x - 10, site.z - 20, 0, 3);
      g.squad.mode = 'hold';
      g.site = site; g.timeLimit = 300; g.waveT = 8;
      roofGunmen(g, site.x, site.z, 160, 14, 0.5, 'militia');
      townsfolk(g, site.x, site.z, 260, 40, 0.3);
      dogs(g, site.x, site.z, 250, 3);
    },
    update(g, dt) {
      const dead = playerDead(g) || roeCheck(g, 10);
      if (dead) return dead;
      g.waveT -= dt;
      if (g.waveT <= 0 && g.time < g.timeLimit - 30) {
        g.waveT = 40;
        // they come from two streets at a time
        for (let k = 0; k < 2; k++) {
          const a = rnd() * Math.PI * 2, d = 230 + rnd() * 100;
          const [x, z] = street(g, g.site.x + Math.cos(a) * d, g.site.z + Math.sin(a) * d, 30);
          squadOf(g, x, z, 6 + Math.floor(g.time / 80), 2, { outfit: 'militia' }).forEach((s) => { s.advance = { x: g.site.x, z: g.site.z, r: 60 }; });
        }
        if (rnd() < 0.5) { const [x, z] = street(g, g.site.x + 280, g.site.z, 40); enemy(g, 'truck', x, z, [{ x: g.site.x + 40, z: g.site.z, speed: 0.5 }]); }
        radioCall(g, 'MORE OF THEM, CONVERGING ON THE CRASH SITE!', 'vo_so_converging');
      }
      if (g.time >= g.timeLimit) return { win: true, text: 'The crew are out. The column is coming through to get you all.' };
      return null;
    },
    objective: (g) => `HOLD ${mmss(Math.max(0, g.timeLimit - g.time))}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/10`,
    marks: (g) => [{ x: g.site.x, z: g.site.z, r: 50, label: 'THE CRASH SITE' }],
  },

  so_mile: {
    name: 'THE RUN TO THE STADIUM',
    brief: 'Morning, 4 October. Break out from the crash site and lead the column through the city to the safety of the stadium. Every rooftop on the way has a gunman.',
    theatre: 'mogadishu', station: 'commander', recon: 'helo', support: true,
    setup(g) {
      platoon(g, -160, 60, headTo(-160, 60, -420, 220), 3);
      g.squad.formation = 'column';
      const route = [[-300, 140], [-420, 220], [-600, 300]];
      for (const [x, z] of route) {
        roofGunmen(g, x, z, 120, 9, 0.5, 'militia');
        squadOf(g, ...street(g, x, z, 70), 6, 3, { outfit: 'militia', mgs: 1 });
      }
      for (const [x, z] of [[-380, 180], [-540, 280]]) { const [px, pz] = street(g, x, z, 40); enemy(g, 'truck', px, pz, null, 0); }
      townsfolk(g, -400, 200, 220, 40, 0.15);
      dogs(g, -400, 200, 220, 3);
      waypoints(g, [
        { x: -300, z: 140, r: 40, label: 'THE FIRST BLOCK' }, { x: -420, z: 220, r: 40, label: 'THE SECOND ROAD' },
        { x: -600, z: 300, r: 45, label: 'THE LAST STREET' }, { x: -760, z: 360, r: 60, label: 'THE STADIUM' },
      ]);
    },
    update(g) {
      return playerDead(g) || roeCheck(g, 10) || (wpStep(g) && { win: true, text: 'Into the stadium. Everyone is out of the city.' }) || null;
    },
    objective: (g) => `${(g.wps[g.wpI] || {}).label || 'DONE'}  ·  ${mmss(g.time)}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/10`,
    marks: wpMarks, cue: wpCue,
  },

  // ---- Yugoslavia ---------------------------------------------------------------------------
  yu_checkpoint: {
    name: 'CHECKPOINT ALPHA',
    brief: 'Bosnia, 1996. Your section holds the checkpoint on the valley road; refugees are on the move. A militia that hasn\'t heard of the peace is coming down the valley with armour. Mind the civilians.',
    theatre: 'balkans', weather: 'overcast', station: 'gunner', recon: 'scouts', support: true,
    setup(g) {
      const c = FLATS[2];
      platoon(g, c.x, c.z, 0, 2);
      g.squad.mode = 'hold';
      townsfolk(g, c.x, c.z + 30, 40, 12, 0, 'civB');
      townsfolk(g, FLATS[0].x, FLATS[0].z, 100, 16, 0, 'civB');
      dogs(g, FLATS[0].x, FLATS[0].z, 80, 1);
    },
    update(g, dt) {
      const dead = playerDead(g) || roeCheck(g, 6);
      if (dead) return dead;
      const c = FLATS[2];
      if (waves(g, [
        { t: 35, kinds: ['enemyTank', 'truck:zu23', 'enemyTank', 'ifv', 'truck:hmg'], from: { x: -60, z: 850 }, to: { x: c.x, z: c.z + 40 }, squads: [{ x: -120, z: 500 }, { x: 60, z: 520, outfit: 'irregular', n: 4, rpgs: 1 }], outfit: 'balkan', call: 'ARMOUR COMING DOWN THE VALLEY ROAD! WEAPONS FREE!', voice: 'vo_yu_armour' },
        { t: 110, kinds: ['enemyTank', 'enemyTank', 'truck:spg9', 'enemyTank', 'ifv', 'truck:zu23', 'ifv'], from: { x: 40, z: 1000 }, to: { x: c.x, z: c.z + 40 }, squads: [{ x: -200, z: 400 }, { x: 150, z: 450 }, { x: -40, z: 380, outfit: 'irregular', n: 6, rpgs: 3, mgs: 1 }], outfit: 'balkan', call: 'MORE OF THEM, AND INFANTRY ON THE SLOPES!', voice: 'vo_yu_more' },
      ], dt)) return { win: true, text: 'The checkpoint held. The valley road stays open.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/2  ·  ENEMY ${aliveRed(g)}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/6`,
    marks: () => [{ x: FLATS[2].x, z: FLATS[2].z, r: 55, label: 'CHECKPOINT ALPHA' }],
  },

  yu_convoy: {
    name: 'THE VALLEY ROAD',
    brief: 'Bosnia, 1996. Escort the aid convoy (four white trucks) up the valley road to the village. Two of our armed Humvees go with it. Ambushes are likely; the trucks halt when armour is close ahead. Two must get through.',
    theatre: 'balkans', weather: 'overcast', station: 'commander', recon: 'scouts', support: true,
    setup(g) {
      platoon(g, 0, -1010, 0, 2);
      g.road = [[0, -700], [10, -380], [-40, -100], [-170, 120]];
      g.trucks = [];
      // two of our armed Humvees go with them, one in front and one behind
      g.escort = [...alliedColumn(g, g.road, 7, -1018, 0, [{ kind: 'humvee', armed: true, name: 'ESCORT 1' }]), ...alliedColumn(g, g.road, 7, -1150, 0, [{ kind: 'humvee', armed: true, name: 'ESCORT 2' }])];
      g.eState = {};
      for (let i = 0; i < 4; i++) {
        const u = g.addUnit('truck', 'blue', 4, -1050 - i * 22, 0, `AID ${i + 1}`);
        u.convoy = true; u.aiGuns = false; u.model.turret.visible = false; u.roadI = 0;
        g.trucks.push(u);
      }
      // the ambushes: RPG teams up the slopes, armour hidden at the bends
      for (const [x, z] of [[-150, -560], [160, -320], [-170, -60], [100, 20]]) squadOf(g, x, z, 5, 3, { outfit: 'balkan', mgs: 1 });
      for (const [x, z] of [[120, -620], [-120, -200]]) squadOf(g, x, z, 4, 1, { outfit: 'irregular', mgs: 2 });
      // technicals waiting off the road: a ZU-23 up the slope, an SPG-9 at a bend
      enemy(g, 'truck', 150, -450, null, -1.6, { variant: 'zu23' });
      enemy(g, 'truck', -110, -150, null, 1.4, { variant: 'spg9' });
      enemy(g, 'enemyTank', -260, -240, null, 1.2);
      enemy(g, 'ifv', 140, -80, null, -1.5);
      enemy(g, 'enemyTank', -330, 260, null, 2.2);
      townsfolk(g, FLATS[0].x, FLATS[0].z, 100, 14, 0, 'civB');
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      const alive = g.trucks.filter((u) => u.alive);
      if (alive.length < 2) return { win: false, text: 'The convoy is lost. The village goes without.' };
      // the trucks drive the road, halting while armour is close ahead of the lead
      const lead = alive.reduce((a, b) => (b.roadI > a.roadI ? b : a));
      const danger = g.units.some((u) => u.side === 'red' && u.alive && dist(u.st, lead.st) < 320);
      if (danger !== g.halted) { g.halted = danger; g.radioCall(danger ? 'CONVOY HALTED: ARMOUR AHEAD!' : 'CONVOY MOVING.', danger ? 'vo_convoy_halt' : 'vo_convoy_move'); }
      alive.forEach((u) => {
        const w = g.road[u.roadI];
        if (!w) { u.dest = null; return; }
        if (dist(u.st, { x: w[0], z: w[1] }) < 18) u.roadI++;
        u.dest = danger ? null : { x: w[0], z: w[1], speed: 0.42 };
        u.aiDrives = true;
      });
      driveColumn(g, g.escort, g.road, g.eState, 0.45);
      const there = alive.filter((u) => dist(u.st, FLATS[0]) < 80).length;
      if (there >= 2) return { win: true, text: `${there} trucks reached the village. The aid gets through.` };
      return null;
    },
    objective: (g) => `TRUCKS ${g.trucks.filter((u) => u.alive).length}/4  ·  AT THE VILLAGE ${g.trucks.filter((u) => u.alive && dist(u.st, FLATS[0]) < 80).length}/2`,
    marks: () => [{ x: FLATS[0].x, z: FLATS[0].z, r: 80, label: 'THE VILLAGE' }],
  },

  yu_village: {
    name: 'THE VILLAGE ON THE HILL',
    brief: 'Kosovo, 1999. A paramilitary unit with armour holds the village and is burning it. Clear it, and spare the people still hiding there.',
    theatre: 'balkans', weather: 'overcast', station: 'gunner', recon: 'scouts', support: true, lang: 'sq', // Kosovo
    setup(g) {
      platoon(g, -60, -320, headTo(-60, -320, FLATS[0].x, FLATS[0].z), 1);
      const v = FLATS[0];
      enemy(g, 'enemyTank', v.x + 60, v.z - 70, null, Math.PI);
      enemy(g, 'enemyTank', v.x - 90, v.z - 20, null, Math.PI);
      enemy(g, 'ifv', v.x + 20, v.z + 40, null, Math.PI);
      enemy(g, 'ifv', v.x - 30, v.z - 90, null, Math.PI);
      for (let k = 0; k < 4; k++) squadOf(g, v.x + (rnd() - 0.5) * 160, v.z + (rnd() - 0.5) * 160, 5, 2, { outfit: k % 2 ? 'irregular' : 'balkan', mgs: 1 });
      enemy(g, 'truck', v.x + 110, v.z + 20, null, -Math.PI / 2, { variant: 'zu23' });
      enemy(g, 'truck', v.x - 40, v.z - 130, null, Math.PI, { variant: 'spg9' });
      enemy(g, 'truck', v.x - 120, v.z + 60, [{ x: v.x - 20, z: v.z - 200, speed: 0.4 }], undefined, { variant: 'hmg' });
      townsfolk(g, v.x, v.z, 110, 24, 0, 'civB');
      dogs(g, v.x, v.z, 100, 2);
      // the burning has started
      for (const b of g.world.buildings.filter((b) => Math.hypot(b.x - v.x, b.z - v.z) < 120).slice(0, 5)) g.effects.fireSource(b.x, b.y + b.h, b.z, 1.4, 'black');
    },
    update(g) {
      const dead = playerDead(g) || roeCheck(g, 8);
      if (dead) return dead;
      if (aliveRed(g) <= 2) return { win: true, text: 'The village is clear. The people come out of the cellars.' };
      return null;
    },
    objective: (g) => `ENEMY ${aliveRed(g)}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/8`,
    marks: () => [{ x: FLATS[0].x, z: FLATS[0].z, r: 130, label: 'THE VILLAGE', color: '#ff6a50' }],
  },

  // ---- Combined arms: one kind of fire support each -------------------------------------------
  ca_steel: {
    name: 'STEEL RAIN',
    brief: 'The Guard has dug a company of tanks in along a ridge, and you have only a few rounds for the gun. Your battalion\'s 155 mm guns (Paladins, "Steel") are the answer: lase them from the commander\'s station (CDR) and call in ARTY. Artillery only.',
    theatre: 'desert', traffic: 0, weather: 'dusk', station: 'commander', support: { arty: 'paladin', air: [] },
    setup(g) {
      platoon(g, 0, -980, 0, 2);
      g.squad.mode = 'hold';
      lowAmmo(g, 5);
      for (const [x, z] of [[-420, 330], [-260, 360], [-110, 340], [60, 370], [220, 340], [370, 360], [-30, 470], [150, 450]]) enemy(g, 'enemyTank', x, z, null, Math.PI).holdFire = true;
      for (const [x, z] of [[-200, 380], [100, 400]]) squadOf(g, x, z, 5, 2);
      for (const [x, z] of [[0, 300], [-300, 300]]) enemy(g, 'ifv', x, z, null, Math.PI).holdFire = true;
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (!g.lineAwake && (g.shots > 4 || g.player.st.z > -300)) { g.lineAwake = true; for (const u of g.units) if (u.side === 'red') u.holdFire = false; }
      if (aliveRed(g, (u) => !!u.st) <= 1) return { win: true, text: 'The ridge is a graveyard of burning tanks. Steel did the work.' };
      return null;
    },
    objective: (g) => `DUG-IN ARMOUR: ${aliveRed(g, (u) => !!u.st)}  ·  ${g.support.arty.state === 'ready' ? 'STEEL READY' : 'STEEL ' + g.support.arty.state.toUpperCase()}`,
    marks: () => [{ x: 0, z: 380, r: 380, label: 'THE RIDGE', color: '#ff6a50' }],
  },

  ca_thunder: {
    name: 'ROLLING THUNDER',
    brief: 'A whole Guard battalion is massing in the open, tanks and troop carriers nose to tail, waiting for the order to attack. A single MLRS salvo, a dozen rockets over a wide patch, can break it up before it moves. Call in ARTY (the rocket launcher). MLRS only.',
    theatre: 'desert', traffic: 0, weather: 'dusk', station: 'commander', support: { arty: 'mlrs', air: [] },
    setup(g) {
      platoon(g, 100, -980, 0, 2);
      g.squad.mode = 'hold';
      lowAmmo(g, 4);
      g.moveAt = 260;
      g.mass = [];
      for (let k = 0; k < 16; k++) {
        const a = k * 2.4, d = 12 + (k % 5) * 12;
        g.mass.push(enemy(g, k % 4 === 3 ? 'ifv' : k % 7 === 6 ? 'truck' : 'enemyTank', 250 + Math.cos(a) * d, 280 + Math.sin(a) * d, null, Math.PI + (rnd() - 0.5) * 0.4));
      }
      for (const u of g.mass) u.holdFire = true;
      squadOf(g, 230, 300, 6, 2); squadOf(g, 280, 250, 6, 2);
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      // if the salvo isn't called in time, they move out against us
      if (!g.moved && (g.time > g.moveAt || g.shots > 4)) {
        g.moved = true;
        for (const u of g.mass) if (u.alive) { u.holdFire = false; u.route = [{ x: 100 + (rnd() - 0.5) * 120, z: -700, speed: 0.55 }]; }
        radioCall(g, 'THEY\'RE MOVING OUT! THE BATTALION IS ADVANCING!', 'vo_ds_wave');
      }
      if (aliveRed(g, (u) => !!u.st) <= 2) return { win: true, text: 'The salvo caught the battalion in the open. Thunder rolled over them and the attack never started.' };
      return null;
    },
    objective: (g) => `BATTALION: ${aliveRed(g, (u) => !!u.st)}  ·  ${g.moved ? 'ADVANCING' : `THEY MOVE IN ${mmss(Math.max(0, g.moveAt - g.time))}`}`,
    marks: () => [{ x: 250, z: 280, r: 120, label: 'THE ASSEMBLY AREA', color: '#ff6a50' }],
  },

  ca_hawg: {
    name: 'WARTHOG',
    brief: 'A counterattack, three waves of armour down the valley, and your platoon is thin. The A-10 is your answer: lase a target and call in AIR, and the Warthog walks its cannon through the column. Keep your laser on the spot as it comes in. A-10 only.',
    theatre: 'desert', traffic: 0, weather: 'dusk', station: 'commander', support: { arty: false, air: ['a10'] },
    setup(g) {
      platoon(g, 0, -560, 0, 3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
      lowAmmo(g, 6);
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (waves(g, [
        { t: 15, kinds: ['enemyTank', 'enemyTank', 'ifv', 'truck:hmg'], from: { x: 150, z: 900 }, to: { x: 0, z: -420 }, call: 'ARMOUR ON THE VALLEY ROAD! CALL IN THE HAWG!', voice: 'vo_ds_contact' },
        { t: 70, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv', 'truck:zu23'], from: { x: -250, z: 1000 }, to: { x: 0, z: -420 }, call: 'SECOND WAVE, NORTH-WEST!', voice: 'vo_ds_wave' },
        { t: 70, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv', 'ifv'], from: { x: 300, z: 1100 }, to: { x: 0, z: -420 }, call: 'LAST WAVE! EVERYTHING THEY HAVE!', voice: 'vo_ds_wave' },
      ], dt)) return { win: true, text: 'The counterattack is broken. The Hawg did the heavy work.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ${aliveRed(g)}  ·  ${g.support.rearm.a10 > 0 ? 'HAWG REARMING ' + mmss(g.support.rearm.a10) : g.support.air.state === 'ready' ? 'HAWG READY' : 'HAWG ON TASK'}`,
    marks: () => [{ x: 0, z: -520, r: 100, label: 'THE LINE' }],
  },

  ca_ghost: {
    name: 'NIGHTHAWK',
    brief: 'Night. An enemy command post, three command vehicles in a cluster in the town, is under tanks and guns. One F-117 can put a single 2,000 lb laser-guided bomb on it: lase the spot, call it in, and keep the laser on it till the bomb lands. Use the thermal sight (THM). F-117 only.',
    theatre: 'desert', traffic: 0, weather: 'night', station: 'gunner', support: { arty: false, air: ['f117'] },
    setup(g) {
      platoon(g, 0, -820, 0, 2);
      g.squad.mode = 'hold';
      lowAmmo(g, 5);
      g.hq = [];
      for (const [x, z] of [[70, 80], [95, 100], [60, 115]]) { const u = enemy(g, 'truck', x, z, null, 0, { variant: 'hmg' }); u.name = 'COMMAND'; u.holdFire = true; g.hq.push(u); }
      for (const [x, z] of [[20, 60], [130, 90], [60, 150], [100, 40]]) enemy(g, x % 2 ? 'enemyTank' : 'ifv', x, z, null, Math.PI).holdFire = true;
      for (const [x, z] of [[40, 90], [110, 120]]) squadOf(g, x, z, 5, 2);
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (!g.awake && (g.shots > 3 || g.hq.some((u) => !u.alive))) { g.awake = true; for (const u of g.units) if (u.side === 'red') u.holdFire = false; }
      if (g.hq.every((u) => !u.alive)) return { win: true, text: 'The command post is gone. Nighthawk put one bomb exactly where it was needed.' };
      if (g.support.rearm.f117 > 0 && g.support.air.state === 'ready' && g.time > 30 && g.hq.some((u) => u.alive) && !g.said2) { g.said2 = true; radioCall(g, 'GHOST IS REARMING. HOLD THE SPOT, CALL HIM AGAIN WHEN READY.', null); }
      return null;
    },
    objective: (g) => `COMMAND VEHICLES: ${g.hq.filter((u) => u.alive).length}/3  ·  ${g.support.rearm.f117 > 0 ? 'GHOST REARMING ' + mmss(g.support.rearm.f117) : g.support.air.state === 'ready' ? 'GHOST READY' : 'GHOST ON TASK'}`,
    marks: () => [{ x: 75, z: 100, r: 70, label: 'COMMAND POST', color: '#ff6a50' }],
  },

  ca_longbow: {
    name: 'LONGBOW',
    brief: 'Technicals and armour are pouring down the valley road into an ambush. Call in the Apache: it comes in, hovers off your laser spot for half a minute and finds its own targets, Hellfires for vehicles and the 30 mm for infantry. Apache only.',
    theatre: 'balkans', weather: 'overcast', station: 'commander', support: { arty: false, air: ['apache'] },
    setup(g) {
      const c = FLATS[2];
      platoon(g, c.x, c.z, 0, 2);
      g.squad.mode = 'hold';
      lowAmmo(g, 6);
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const c = FLATS[2];
      if (waves(g, [
        { t: 20, kinds: ['truck:hmg', 'truck:zu23', 'enemyTank', 'truck:spg9', 'ifv'], from: { x: -60, z: 850 }, to: { x: c.x, z: c.z + 40 }, squads: [{ x: -100, z: 520, outfit: 'irregular', n: 5, rpgs: 2, mgs: 1 }], outfit: 'balkan', call: 'ARMOUR COMING DOWN THE VALLEY ROAD! CALL IN LONGBOW!', voice: 'vo_yu_armour' },
        { t: 90, kinds: ['enemyTank', 'enemyTank', 'truck:zu23', 'ifv', 'ifv', 'truck:hmg'], from: { x: 40, z: 1000 }, to: { x: c.x, z: c.z + 40 }, squads: [{ x: 120, z: 450 }, { x: -40, z: 400, outfit: 'irregular', n: 6, rpgs: 3, mgs: 1 }], outfit: 'balkan', call: 'MORE OF THEM, AND INFANTRY ON THE SLOPES!', voice: 'vo_yu_more' },
      ], dt)) return { win: true, text: 'The valley road is a junkyard. Longbow earned its pay.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/2  ·  ENEMY ${aliveRed(g)}  ·  ${g.support.rearm.apache > 0 ? 'LONGBOW REARMING ' + mmss(g.support.rearm.apache) : g.support.air.state === 'ready' ? 'LONGBOW READY' : 'LONGBOW ON TASK'}`,
    marks: () => [{ x: FLATS[2].x, z: FLATS[2].z, r: 55, label: 'CHECKPOINT ALPHA' }],
  },

  // ---- Defend the bridges and the pass ---------------------------------------------------------
  yu_bridge: {
    name: 'THE STONE BRIDGE',
    brief: 'Bosnia. The old stone bridge north of the checkpoint is the only crossing for twenty kilometres. A militia with armour is coming down off the eastern hills to take it. Hold the west bank: if enemy armour gets across, the valley is open.',
    theatre: 'balkans', weather: 'rain', station: 'gunner', recon: 'scouts', support: true,
    setup(g) {
      const b = (g.bridge = bridges()[0]);
      const x = b.x - 70, z = b.z0 - 20;
      platoon(g, x, z, Math.PI / 2, 3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const b = g.bridge;
      if (bridgeCrossed(g, b, -1)) return { win: false, text: 'Enemy armour is across the bridge. The west bank is lost.' };
      const to = { x: b.x - 55, z: b.z0 };
      if (waves(g, [
        { t: 25, kinds: ['enemyTank', 'truck:hmg', 'enemyTank', 'ifv'], from: { x: b.x + 520, z: b.z0 - 30 }, to, squads: [{ x: b.x + 380, z: b.z0 + 40, outfit: 'balkan', n: 5, rpgs: 2 }], outfit: 'balkan', call: 'ARMOUR ON THE FAR BANK! THEY\'RE MAKING FOR THE BRIDGE!', voice: 'vo_bridge_contact' },
        { t: 100, kinds: ['enemyTank', 'enemyTank', 'truck:spg9', 'ifv', 'truck:zu23'], from: { x: b.x + 560, z: b.z0 + 40 }, to, squads: [{ x: b.x + 400, z: b.z0 - 20, outfit: 'irregular', n: 6, rpgs: 3, mgs: 1 }], outfit: 'irregular', call: 'SECOND GROUP COMING DOWN TO THE BRIDGE!', voice: 'vo_bridge_more' },
        { t: 100, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv', 'truck:hmg'], from: { x: b.x + 600, z: b.z0 }, to, outfit: 'balkan', call: 'THIRD WAVE, THE BIGGEST YET!', voice: 'vo_bridge_more' },
      ], dt)) return { win: true, text: 'The bridge is held. Nothing crossed.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ${aliveRed(g)}  ·  HOLD THE BRIDGE`,
    marks: (g) => [{ x: g.bridge.x, z: g.bridge.z0, r: 50, label: 'THE STONE BRIDGE' }],
  },

  yu_demolition: {
    name: 'THE DEMOLITION',
    brief: 'Bosnia. The militia is pulling back over the stone bridge, and their engineers have orders to blow it behind them. IFOR needs that bridge standing. Sapper teams will run out onto the spans with charges: kill them before the charge is set, or put an HE round on a charge once it is. Four teams are expected. Don\'t lose a span.',
    theatre: 'balkans', weather: 'overcast', station: 'gunner', recon: 'scouts', support: true,
    setup(g) {
      const b = (g.bridge = bridges()[0]);
      platoon(g, b.x - 260, b.z0 - 15, Math.PI / 2, 3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
      g.demo = { B: g.bridgefx.stone.find((B) => Math.abs(B.b.z0 - b.z0) < 1 && Math.abs(B.b.x - b.x) < 1) || g.bridgefx.stone[0], next: 18, sent: 0, of: 4 };
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const D = g.demo, b = g.bridge;
      if (D.B.sections.some((s) => s.span && s.down)) return { win: false, text: 'They blew the bridge. The advance stops at the river.' };
      // the sapper teams, one after another, from the far bank
      if (D.sent < D.of && (D.next -= dt) <= 0) {
        D.sent++; D.next = 50 + rnd() * 15;
        const e = nearEnd(D.B, b.x + 400, b.z0), p = g.sappers.at(D.B, e.end + e.sign * (80 + rnd() * 30), 0, (rnd() - 0.5) * 60);
        g.sappers.send(D.B, p.x, p.z, { outfit: rnd() < 0.5 ? 'balkan' : 'irregular' });
        if (D.sent === 1) radioCall(g, 'ENEMY ENGINEERS MOVING DOWN TO THE BRIDGE! STOP THEM!', 'vo_sappers');
      }
      // and a rearguard to cover them
      waves(g, [
        { t: 10, kinds: ['enemyTank', 'truck:hmg', 'ifv'], from: { x: b.x + 520, z: b.z0 - 40 }, to: { x: b.x + 120, z: b.z0 }, squads: [{ x: b.x + 160, z: b.z0 + 30, outfit: 'balkan', n: 5, rpgs: 2 }], outfit: 'balkan', call: 'ARMOUR ON THE FAR BANK, COVERING THE BRIDGE!', voice: 'vo_bridge_contact' },
        { t: 110, kinds: ['enemyTank', 'truck:zu23', 'ifv'], from: { x: b.x + 560, z: b.z0 + 40 }, to: { x: b.x + 140, z: b.z0 }, squads: [{ x: b.x + 180, z: b.z0 - 30, outfit: 'irregular', n: 5, rpgs: 2, mgs: 1 }], outfit: 'irregular', call: 'MORE OF THEM COMING DOWN TO THE BRIDGE!', voice: 'vo_bridge_more' },
      ], dt);
      const busy = g.sappers.teams.length || g.sappers.charges.length;
      if (D.sent >= D.of && !busy && aliveRed(g, (u) => !!u.st) === 0) return { win: true, text: 'The bridge stands. The engineers never got their charges off.' };
      return null;
    },
    objective: (g) => {
      const D = g.demo, st = g.sappers.status();
      return `SAPPER TEAMS ${D ? D.sent : 0}/${D ? D.of : 4}  ·  STOPPED ${g.sappers.stopped}  ·  ENEMY ${aliveRed(g)}${st ? '  ·  ' + st : ''}`;
    },
    marks: (g) => [{ x: g.bridge.x, z: g.bridge.z0, r: 50, label: 'SAVE THE BRIDGE' }],
  },

  yu_crossing: {
    name: 'THE GAP',
    brief: 'Bosnia. The militia blew the middle span of the lower bridge, and is dug in on the far bank. An AVLB bridge layer is coming up behind you to put a 24 m bridge across the gap. It has no gun and thin armour, and it has to drive out onto the bridge in full view: cover it, knock out whatever is shooting at it, and once the bridge is in, cross and clear the far bank.',
    theatre: 'balkans', weather: 'overcast', station: 'gunner', recon: 'drone', support: true,
    setup(g) {
      const b = (g.bridge = bridges()[1]);
      const B = g.bridgefx.stone.find((x) => Math.abs(x.b.z0 - b.z0) < 1 && Math.abs(x.b.x - b.x) < 1) || g.bridgefx.stone[1];
      const span = B.sections.filter((s) => s.span)[1]; // the middle one
      g.bridgefx.wrecked(B, span);
      platoon(g, b.x + 110, b.z0 + 10, -Math.PI / 2, 3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
      g.gap = { B, span, sendT: 25, job: null, crossed: false };
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const G = g.gap, b = g.bridge;
      if (!G.job && (G.sendT -= dt) <= 0) {
        G.job = g.avlbs.send(G.B, G.span, b.x + 210, b.z0 + 6);
        radioCall(g, 'BRIDGE LAYER COMING UP THE ROAD BEHIND YOU. KEEP THEIR HEADS DOWN!', 'vo_avlb_coming');
      }
      if (G.job && !G.job.u.alive && !G.job.laid) return { win: false, text: 'The bridge layer is burning. There is no way across the river.' };
      waves(g, [
        { t: 5, kinds: ['enemyTank', 'truck:spg9', 'ifv'], from: { x: b.x - 450, z: b.z0 - 30 }, to: { x: b.x - 110, z: b.z0 }, squads: [{ x: b.x - 90, z: b.z0 + 35, outfit: 'balkan', n: 6, rpgs: 3, mgs: 1 }, { x: b.x - 80, z: b.z0 - 40, outfit: 'irregular', n: 5, rpgs: 2 }], outfit: 'balkan', call: 'ENEMY ON THE FAR BANK, DUG IN ROUND THE BRIDGE!', voice: 'vo_bridge_contact' },
        { t: 120, kinds: ['enemyTank', 'enemyTank', 'truck:zu23', 'ifv'], from: { x: b.x - 560, z: b.z0 + 40 }, to: { x: b.x - 120, z: b.z0 }, squads: [{ x: b.x - 300, z: b.z0 - 20, outfit: 'irregular', n: 6, rpgs: 3, mgs: 1 }], outfit: 'irregular', call: 'MORE OF THEM COMING DOWN TO THE FAR BANK!', voice: 'vo_bridge_more' },
      ], dt);
      // across, and the far bank clear
      const P = g.player.st;
      if (G.job && G.job.laid && bridgeLocal(b, P.x, P.z).s < -45) {
        if (!G.crossed) { G.crossed = true; g.radioCall('ACROSS THE RIVER! CLEAR THE BANK!', 'vo_crossed'); }
        if (g.waveI >= 2 && aliveRed(g, (u) => !!u.st) === 0) return { win: true, text: 'Over the gap and the far bank is ours. The engineers will have a proper bridge up by morning.' };
      }
      return null;
    },
    objective: (g) => {
      const G = g.gap, j = G && G.job;
      const st = !j ? 'BRIDGE LAYER ON THE WAY' : j.laid ? (G.crossed ? 'ACROSS' : 'BRIDGE IN: CROSS') : j.state === 'launch' ? `LAUNCHING ${Math.round(j.p * 100)}%` : 'BRIDGE LAYER MOVING UP';
      return `${st}  ·  ENEMY ${aliveRed(g)}`;
    },
    marks: (g) => [{ x: g.bridge.x, z: g.bridge.z0, r: 40, label: 'THE GAP' }],
  },

  yu_bridge2: {
    name: 'THE LOWER BRIDGE',
    brief: 'The militia has swung south and is coming for the lower bridge, out of the western hills. This time you have the guns (ARTY) and the A-10 and Apache to help. Hold the east bank; don\'t let anything cross.',
    theatre: 'balkans', weather: 'thunderstorm', station: 'commander', recon: 'drone', support: { arty: 'paladin', air: ['a10', 'apache'] },
    setup(g) {
      const b = (g.bridge = bridges()[1]);
      platoon(g, b.x + 70, b.z0 + 15, -Math.PI / 2, 3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const b = g.bridge;
      if (bridgeCrossed(g, b, 1)) return { win: false, text: 'Enemy armour is across the lower bridge. The east bank is lost.' };
      const to = { x: b.x + 55, z: b.z0 };
      if (waves(g, [
        { t: 25, kinds: ['truck:zu23', 'enemyTank', 'enemyTank', 'ifv'], from: { x: b.x - 500, z: b.z0 - 20 }, to, squads: [{ x: b.x - 380, z: b.z0 + 30, outfit: 'balkan', n: 5, rpgs: 2 }], outfit: 'balkan', call: 'ARMOUR COMING DOWN THE WESTERN ROAD, FOR THE LOWER BRIDGE!', voice: 'vo_bridge_contact' },
        { t: 100, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'truck:spg9', 'ifv'], from: { x: b.x - 560, z: b.z0 + 30 }, to, squads: [{ x: b.x - 400, z: b.z0 - 30, outfit: 'irregular', n: 6, rpgs: 3, mgs: 1 }], outfit: 'irregular', call: 'SECOND GROUP IS COMING! USE THE GUNS AND THE AIR!', voice: 'vo_bridge_more' },
        { t: 100, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv', 'truck:hmg'], from: { x: b.x - 600, z: b.z0 }, to, outfit: 'balkan', call: 'THIRD WAVE! EVERYTHING THEY HAVE LEFT!', voice: 'vo_bridge_more' },
      ], dt)) return { win: true, text: 'The lower bridge is held. The valley stays shut.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ${aliveRed(g)}  ·  HOLD THE BRIDGE`,
    marks: (g) => [{ x: g.bridge.x, z: g.bridge.z0, r: 50, label: 'THE LOWER BRIDGE' }],
  },

  yu_pass: {
    name: 'THE HIGH PASS',
    brief: 'The valley road climbs to a narrow pass at its northern end. A column is coming through it, armour, trucks and infantry, and the pass is the one place it can be stopped. Hold the choke point at the head of the valley; if they break through to the south, it is over.',
    theatre: 'balkans', weather: 'snow', station: 'gunner', recon: 'drone', support: true,
    setup(g) {
      platoon(g, -20, 760, Math.PI, 3);
      g.addDepot(-70, 690, Math.PI);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (g.units.some((u) => u.side === 'red' && u.alive && u.st && u.st.z < 640)) return { win: false, text: 'The column has broken through the pass and is loose in the valley.' };
      const to = { x: -30, z: 820 };
      if (waves(g, [
        { t: 25, kinds: ['enemyTank', 'truck:hmg', 'enemyTank', 'truck:zu23'], from: { x: 0, z: 1280 }, to, squads: [{ x: -20, z: 1150, outfit: 'balkan', n: 5, rpgs: 2 }], outfit: 'balkan', call: 'COLUMN IN THE PASS! HOLD THE CHOKE POINT!', voice: 'vo_pass_contact' },
        { t: 90, kinds: ['enemyTank', 'enemyTank', 'ifv', 'truck:spg9', 'ifv'], from: { x: 10, z: 1300 }, to, squads: [{ x: 30, z: 1120, outfit: 'irregular', n: 6, rpgs: 3, mgs: 1 }], outfit: 'irregular', call: 'MORE VEHICLES BEHIND THEM, COMING UP THE PASS!', voice: 'vo_pass_more' },
        { t: 90, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv', 'truck:hmg', 'truck:zu23'], from: { x: -10, z: 1320 }, to, outfit: 'balkan', call: 'THE REST OF THE COLUMN! HOLD THE PASS!', voice: 'vo_pass_more' },
      ], dt)) return { win: true, text: 'The column broke on the pass. The valley is safe.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ${aliveRed(g)}  ·  HOLD THE PASS`,
    marks: () => [{ x: -30, z: 820, r: 90, label: 'THE CHOKE POINT' }],
  },

  // ---- Afghanistan ----------------------------------------------------------------------------
  af_valley: {
    name: 'THE VALLEY OF TANKS',
    brief: 'The Hindu Kush, 1987. A Soviet motor-rifle regiment is coming down the valley road with T-72s and BMPs and its infantry behind. Hold the valley floor from the rocks above the road and break them.',
    theatre: 'afghanistan', station: 'gunner', recon: 'drone', support: true,
    setup(g) {
      platoon(g, 20, -520, 0, 3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
      townsfolk(g, 0, 0, 120, 8, 0, 'civA');
      // mines laid on the valley road by the mujahideen: the regiment's column will find them
      g.mines.field(12, 250, 26, 20); g.mines.field(2, -60, 26, 18);
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const to = { x: 10, z: -380 };
      if (waves(g, [
        { t: 20, kinds: ['enemyTank', 'enemyTank', 'ifv', 'truck:hmg'], from: { x: 0, z: 1150 }, to, squads: [{ x: 0, z: 900, outfit: 'soviet', n: 6, rpgs: 1, mgs: 1 }], outfit: 'soviet', call: 'CONTACT! SOVIET ARMOUR IN THE VALLEY!', voice: 'vo_af_contact' },
        { t: 80, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv'], from: { x: 20, z: 1250 }, to, squads: [{ x: 30, z: 1000, outfit: 'soviet', n: 6, rpgs: 1, mgs: 1 }], outfit: 'soviet', call: 'SECOND ECHELON, THE REST OF THE REGIMENT!', voice: 'vo_af_contact' },
        { t: 80, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv', 'ifv', 'truck:zu23'], from: { x: -20, z: 1300 }, to, squads: [{ x: -20, z: 1050, outfit: 'soviet', n: 7, rpgs: 2, mgs: 1 }], outfit: 'soviet', call: 'THEIR LAST WAVE! EVERYTHING THEY HAVE!', voice: 'vo_af_contact' },
      ], dt)) return { win: true, text: 'The regiment is broken on the valley floor. The road is closed.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ${aliveRed(g)}`,
    marks: () => [{ x: 10, z: -450, r: 100, label: 'THE LINE' }],
  },

  af_hind: {
    name: 'HIND HUNT',
    brief: 'The Hinds are out. Mi-24 gunships hunt tanks in this valley with rockets, a guided missile and a heavy machine gun, and they stand off a few hundred metres to do it. They are thinly armoured: one hit from the main gun brings a Hind down. Shoot down all of them.',
    theatre: 'afghanistan', weather: 'overcast', station: 'gunner', support: { arty: false, air: ['apache'] },
    setup(g) {
      platoon(g, 0, -200, 0, 1);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
      g.hindWave = 0; g.hindT = 12;
      for (const [x, z] of [[-90, -40], [120, 40]]) enemy(g, 'truck', x, z, null, 0, { variant: 'zu23' }).holdFire = false;
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const plan = [[2, 'TWO HINDS, LOW, FROM THE NORTH! THEY\'RE COMING FOR US!'], [3, 'THREE MORE HINDS! BREAK THEM UP!'], [3, 'THE LAST FLIGHT! EVERYTHING THEY HAVE LEFT!']];
      g.hindT -= dt;
      const aliveH = g.hinds.filter((h) => h.alive).length;
      if (g.hindWave < plan.length && (g.hindT <= 0 || (aliveH === 0 && g.hindT > 8))) {
        const [n, call] = plan[g.hindWave++];
        for (let i = 0; i < n; i++) g.addHind((i - (n - 1) / 2) * 260 + (rnd() - 0.5) * 60, 1250 + rnd() * 120, { heading: Math.PI });
        radioCall(g, call, 'vo_hind_inbound');
        g.hindT = 80;
      }
      if (g.hindWave >= plan.length && g.hinds.every((h) => !h.alive)) return { win: true, text: 'Eight Hinds down. The skies over the valley are clear.' };
      return null;
    },
    objective: (g) => `HINDS DOWN ${g.hinds.filter((h) => !h.alive).length}/8  ·  AIRBORNE ${g.hinds.filter((h) => h.alive).length}  ·  WAVE ${g.hindWave}/3`,
    marks: () => [],
  },

  af_pass: {
    name: 'THE LION\'S PASS',
    brief: 'The valley narrows to a pass, and the Soviets must come through it. Hold the south end. Tanks and BMPs will come up the road with Hinds overhead: kill the gunships first, then the armour. Don\'t let anything through.',
    theatre: 'afghanistan', station: 'gunner', recon: 'drone', support: true,
    setup(g) {
      platoon(g, 10, 170, Math.PI, 3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (g.units.some((u) => u.side === 'red' && u.alive && u.st && u.st.z < 60)) return { win: false, text: 'Soviet armour is through the pass and loose in the valley.' };
      const to = { x: 10, z: 250 };
      if (waves(g, [
        { t: 20, kinds: ['enemyTank', 'enemyTank', 'ifv', 'ifv'], from: { x: 0, z: 1100 }, to, hinds: 1, squads: [{ x: 10, z: 900, outfit: 'soviet', n: 6, rpgs: 1, mgs: 1 }], outfit: 'soviet', call: 'ARMOUR IN THE PASS, AND A HIND OVERHEAD!', voice: 'vo_hind_inbound' },
        { t: 90, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'truck:zu23'], from: { x: 0, z: 1200 }, to, hinds: 2, squads: [{ x: 0, z: 950, outfit: 'soviet', n: 7, rpgs: 2, mgs: 1 }], outfit: 'soviet', call: 'SECOND FLIGHT OF HINDS, AND MORE ARMOUR!', voice: 'vo_hind_inbound' },
        { t: 90, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv', 'ifv'], from: { x: 0, z: 1300 }, to, hinds: 2, outfit: 'soviet', call: 'THE LAST ASSAULT! HOLD THE PASS!', voice: 'vo_af_contact' },
      ], dt)) return { win: true, text: 'The assault broke on the pass. Nothing came through.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ${aliveRed(g)}  ·  HINDS ${g.hinds.filter((h) => h.alive).length}`,
    marks: () => [{ x: 10, z: 420, r: 110, label: 'THE PASS' }],
  },

  af_convoy: {
    name: 'THE SUPPLY ROAD',
    brief: 'A Soviet supply convoy is coming down the valley road through the pass: six trucks, tanks and BMPs as escort, a pair of Hinds overhead. Ambush it as it comes through. Destroy every truck before any gets away south.',
    lang: 'ps', theatre: 'afghanistan', station: 'commander', recon: 'drone', support: true,
    setup(g) {
      platoon(g, -150, 230, 0, 3);
      g.squad.mode = 'hold';
      g.road = [{ x: 30, z: 420 }, { x: 0, z: 150 }, { x: -10, z: -100 }, { x: 20, z: -380 }, { x: 0, z: -700 }, { x: 0, z: -1000 }];
      g.convoy = [];
      for (let i = 0; i < 6; i++) {
        const u = g.addUnit('truck', 'red', 5, 1080 + i * 26, Math.PI, 'SUPPLY', { variant: 'hmg', paint: '#5e6a4a' });
        u.convoy = true; u.aiGuns = false; u.model.turret.visible = false;
        u.route = [{ x: 0, z: 700, speed: 0.42 }, ...g.road.map((w) => ({ x: w.x, z: w.z, speed: 0.42 }))];
        g.convoy.push(u);
      }
      for (const z of [1160, 1130, 1230]) { const u = enemy(g, z === 1230 ? 'ifv' : 'enemyTank', 12, z, [{ x: 0, z: 700, speed: 0.42 }, ...g.road.map((w) => ({ x: w.x, z: w.z, speed: 0.42 }))], Math.PI); u.name = 'ESCORT'; }
      g.hindT = 70;
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      g.hindT -= dt;
      if (!g.hindsOut && g.hindT <= 0) { g.hindsOut = true; for (const x of [-120, 140]) g.addHind(x, 1200, { heading: Math.PI }); radioCall(g, 'HINDS! THE CONVOY HAS GUNSHIP COVER!', 'vo_hind_inbound'); }
      const trucks = g.convoy.filter((u) => u.alive);
      if (trucks.some((u) => u.st.z < -820)) return { win: false, text: 'A supply truck got through to the south. The garrison is resupplied.' };
      if (!trucks.length) return { win: true, text: 'The convoy is burning from end to end. The garrison goes hungry.' };
      return null;
    },
    objective: (g) => `TRUCKS ${g.convoy.filter((u) => u.alive).length}/6  ·  ENEMY ${aliveRed(g)}`,
    marks: () => [{ x: 10, z: 420, r: 120, label: 'THE PASS', color: '#ff6a50' }],
  },

  af_firebase: {
    name: 'OPERATION MAGISTRAL',
    brief: 'The Soviets hold the village at the centre of the valley as a firebase: dug-in tanks, BMPs, technicals and infantry on the roofs, and the Hinds are parked there. Drive up the valley, break the firebase and shoot down the gunships when they lift. Spare the villagers.',
    lang: 'ps', theatre: 'afghanistan', weather: 'snow', station: 'gunner', recon: 'drone', support: true,
    setup(g) {
      platoon(g, 0, -760, 0, 6);
      g.addDepot(-60, -820, 0);
      for (const [k, x, z] of [['enemyTank', -70, 70], ['enemyTank', 80, 90], ['enemyTank', 10, 140], ['ifv', -110, 20], ['ifv', 120, 30], ['ifv', -20, 20]]) enemy(g, k, x, z, null, Math.PI).holdFire = true;
      enemy(g, 'truck', 60, 60, null, Math.PI, { variant: 'zu23' }).holdFire = true;
      enemy(g, 'truck', -60, 100, null, Math.PI, { variant: 'hmg' }).holdFire = true;
      for (const [x, z] of [[-40, 40], [60, 20], [0, 110]]) squadOf(g, x, z, 5, 2, { outfit: 'soviet', mgs: 1 });
      roofGunmen(g, 0, 40, 160, 6, 0.4, 'soviet');
      townsfolk(g, 0, 0, 140, 14, 0, 'civA');
      dogs(g, 0, 0, 120, 2);
      g.hindsOut = false;
      waypoints(g, [{ x: 0, z: 60, r: 70, label: 'THE FIREBASE' }]);
    },
    update(g) {
      const dead = playerDead(g) || roeCheck(g, 8);
      if (dead) return dead;
      if (!g.alerted && (g.shots > 0 || g.player.st.z > -420)) {
        g.alerted = true;
        for (const u of g.units) if (u.side === 'red') u.holdFire = false;
      }
      if (g.alerted && !g.hindsOut) {
        g.hindsOut = true;
        for (const x of [-60, 70, 0]) g.addHind(x, 120 + (x ? 0 : 60), { heading: 0, alt: 40 });
        radioCall(g, 'THE HINDS ARE LIFTING OFF! GUNSHIPS AT THE FIREBASE!', 'vo_hind_inbound');
      }
      if (g.hindsOut && aliveRed(g) <= 2) return { win: true, text: 'The firebase is ours and the Hinds are down. The valley is open from end to end.' };
      return null;
    },
    objective: (g) => `ENEMY ${aliveRed(g)}  ·  HINDS ${g.hinds.filter((h) => h.alive).length}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/8`,
    marks: () => [{ x: 0, z: 60, r: 170, label: 'THE FIREBASE', color: '#ff6a50' }],
  },

  // ---- Night operations ---------------------------------------------------------------------
  no_patrol: {
    name: 'NIGHT PATROL',
    brief: 'Bosnia, 1996, an hour past midnight. Lead the patrol up the valley road to the village without lights. The road has traffic, lit up like a Christmas tree; the ambushes will not be. Use the thermal and night sights, and call a FLARE from the commander\'s station over anything you cannot make out.',
    theatre: 'balkans', weather: 'night', station: 'commander', recon: 'scouts',
    setup(g) {
      platoon(g, 0, -1010, 0, 2);
      g.squad.formation = 'column';
      // waiting in the dark: armour hull down at the bends, RPG teams on the slopes, holding fire till we are close
      for (const [x, z] of [[-150, -560], [160, -320], [-170, -60]]) squadOf(g, x, z, 5, 3, { outfit: 'balkan', mgs: 1 });
      enemy(g, 'enemyTank', -260, -240, null, 1.2).holdFire = true;
      enemy(g, 'ifv', 140, -80, null, -1.5).holdFire = true;
      enemy(g, 'truck', 150, -450, null, -1.6, { variant: 'zu23' }).holdFire = true;
      enemy(g, 'truck', -110, -150, null, 1.4, { variant: 'spg9' }).holdFire = true;
      townsfolk(g, FLATS[0].x, FLATS[0].z, 100, 10, 0, 'civB');
      waypoints(g, [{ x: 0, z: -700, r: 50, label: 'THE FORD ROAD' }, { x: 10, z: -380, r: 50, label: 'THE BEND' }, { x: -40, z: -100, r: 50, label: 'THE SLOPES' }, { x: FLATS[0].x, z: FLATS[0].z, r: 60, label: 'THE VILLAGE' }]);
    },
    update(g) {
      const dead = playerDead(g) || roeCheck(g, 6);
      if (dead) return dead;
      if (!g.awake && (g.shots > 0 || dist(g.player.st, { x: 0, z: -300 }) < 330)) { g.awake = true; for (const u of g.units) if (u.side === 'red') u.holdFire = false; }
      if (wpStep(g)) return { win: true, text: 'The patrol reached the village. Whoever was waiting in the dark was not waiting for a flare.' };
      return null;
    },
    objective: (g) => `${(g.wps[g.wpI] || {}).label || 'DONE'}  ·  ENEMY ${aliveRed(g)}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/6`,
    marks: wpMarks, cue: wpCue,
  },

  no_raid: {
    name: 'THE FUEL DEPOT',
    brief: 'Iraq, 1991, night. An enemy fuel depot lies in the desert ahead: four tanker trucks under the guns of a tank company. Take out the tankers; each one burns like a torch. The enemy\'s night sights are poor, but a flare lights you up too.',
    theatre: 'desert', traffic: 0, weather: 'night', station: 'gunner', recon: 'plane', support: true,
    setup(g) {
      platoon(g, 0, -900, 0, 2);
      g.squad.mode = 'hold';
      g.depot = [];
      for (const [x, z] of [[-60, 120], [-20, 140], [30, 110], [75, 150]]) { const u = enemy(g, 'truck', x, z, null, 0, { variant: 'hmg' }); u.name = 'TANKER'; u.holdFire = true; g.depot.push(u); }
      for (const [x, z] of [[-140, 60], [140, 70], [10, 220], [-70, 230], [100, 230]]) enemy(g, x % 2 ? 'enemyTank' : 'ifv', x, z, null, Math.PI).holdFire = true;
      for (const [x, z] of [[-30, 90], [60, 100], [20, 180]]) squadOf(g, x, z, 5, 2);
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      if (!g.awake && (g.shots > 3 || g.depot.some((u) => !u.alive))) { g.awake = true; for (const u of g.units) if (u.side === 'red') u.holdFire = false; }
      if (g.depot.every((u) => !u.alive)) return { win: true, text: 'The depot is a lake of fire. The enemy division will not be moving tomorrow.' };
      return null;
    },
    objective: (g) => `TANKERS: ${g.depot.filter((u) => u.alive).length}/4  ·  ENEMY ${aliveRed(g)}`,
    marks: () => [{ x: 10, z: 130, r: 90, label: 'FUEL DEPOT', color: '#ff6a50' }],
  },

  no_blackout: {
    name: 'BLACKOUT',
    brief: 'Mogadishu, a night in October. The power is out, the streets are black, and the militia know them. Drive to the crossroads through the dark city: rooftop gunmen, RPGs in the alleys, and crowds you cannot see. A flare shows the street; so does a burning wreck.',
    theatre: 'mogadishu', weather: 'night', station: 'commander', recon: 'helo',
    setup(g) {
      const c = FLATS[1];
      platoon(g, c.x - 30, c.z, headTo(c.x, c.z, 520, -380), 2);
      g.squad.formation = 'column';
      const route = [[520, -380], [200, -300], [0, -120], [-160, 60]];
      for (const [x, z] of route) {
        squadOf(g, ...street(g, x, z, 90), 4, 2, { outfit: 'militia', mgs: 1 });
        roofGunmen(g, x, z, 140, 6, 0.45, 'militia');
      }
      for (const [x, z] of [[100, -200], [-100, 0]]) { const [px, pz] = street(g, x, z, 50); enemy(g, 'truck', px, pz, null); }
      townsfolk(g, 0, -120, 120, 16, 0.4);
      dogs(g, 0, 0, 350, 4);
      // fires in the streets, the only light there is
      for (const [x, z] of [[300, -330], [90, -190], [-60, -40]]) { const [px, pz] = street(g, x, z, 40); g.effects.fireSource(px, groundHeight(px, pz) + 0.8, pz, 1.6, 'black'); }
      waypoints(g, [{ x: 520, z: -380, r: 45, label: 'THE AIRFIELD ROAD' }, { x: 200, z: -300, r: 45, label: 'THE CITY EDGE' }, { x: 0, z: -120, r: 40, label: 'THE MARKET' }, { x: -160, z: 60, r: 40, label: 'THE CROSSROADS' }]);
    },
    update(g) {
      return playerDead(g) || roeCheck(g, 8) || (wpStep(g) && { win: true, text: 'At the crossroads. The dark city did its worst, and the armour came through.' }) || null;
    },
    objective: (g) => `${(g.wps[g.wpI] || {}).label || 'DONE'}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/8`,
    marks: wpMarks, cue: wpCue,
  },

  // ---- Support operations ------------------------------------------------------------------
  sp_convoy: {
    name: 'THE HIGHWAY',
    brief: 'Iraq, 1991. A supply column (four trucks, an armed Humvee at each end) has to get down the highway from east to west, past the town. It will not stop: halting in an ambush is how a column dies. Technicals and RPG teams are out in the dunes. Stay with it and kill what comes for it. Two trucks must get through.',
    theatre: 'desert', traffic: 0, station: 'commander', recon: 'plane', support: true,
    setup(g) {
      g.road = [[700, -655], [300, -646], [0, -640], [-350, -648], [-700, -655], [-1000, -649]];
      g.column = alliedColumn(g, g.road, 925, -650, -Math.PI / 2, [
        { kind: 'humvee', armed: true, name: 'ESCORT 1' },
        { kind: 'boxtruck', name: 'SUPPLY 1' }, { kind: 'boxtruck', name: 'SUPPLY 2' },
        { kind: 'boxtruck', name: 'SUPPLY 3' }, { kind: 'boxtruck', name: 'SUPPLY 4' },
        { kind: 'humvee', armed: true, name: 'ESCORT 2' },
      ], 30);
      g.trucks = g.column.filter((u) => u.kind === 'boxtruck');
      for (const u of g.trucks) u.aiGuns = false;
      platoon(g, 870, -615, -Math.PI / 2, 2);
      g.squad.formation = 'column';
      // RPG teams dug in along the road, waiting
      g.ambushes = [[480, -590], [120, -712], [-260, -588], [-620, -716]].map(([x, z]) => {
        const units = squadOf(g, x, z, 5, 2, { mgs: 1 });
        for (const u of units) u.holdFire = true;
        return { x, z, r: 230, units };
      });
      // and the technicals that come out of the dunes as the column passes
      g.raids = [
        { at: 760, kinds: ['truck:hmg', 'truck:zu23'], from: [620, -1020], to: [420, -665], call: ['ESCORT ONE, CONTACT SOUTH! TECHNICALS COMING OUT OF THE DUNES!', 'vo_sp_technicals'] },
        { at: 380, kinds: ['truck:spg9', 'truck:hmg', 'ifv'], from: [-60, -990], to: [60, -650], call: ['MORE OF THEM, WITH A BMP! THEY\'RE GOING FOR THE TRUCKS!', 'vo_sp_more'] },
        { at: -120, kinds: ['truck:zu23', 'enemyTank', 'truck:hmg'], from: [-620, -1010], to: [-460, -660], call: ['ARMOUR ON THE ROAD AHEAD, SOUTH-WEST! GET OUT IN FRONT OF US!', 'vo_sp_armour_ahead'] },
        { at: -480, kinds: ['truck:hmg', 'truck:spg9'], from: [-1150, -420], to: [-850, -650], call: ['TECHNICALS NORTH-WEST! THEY\'RE TRYING TO CUT THE ROAD!', 'vo_sp_cutting'] },
      ];
      g.raidI = 0;
    },
    update(g) {
      const dead = playerDead(g);
      if (dead) return dead;
      const trucks = g.trucks.filter((u) => u.alive);
      if (trucks.length < 2) return { win: false, text: 'The column is burning on the highway. The supplies are not getting through.' };
      rollColumn(g, g.column, g.road, 0.42);
      sprung(g, g.ambushes, g.column, ['AMBUSH, AMBUSH! WE\'RE TAKING FIRE! KEEP THE TRUCKS MOVING!', 'vo_sp_ambush']);
      const lead = g.column.filter((u) => u.alive).reduce((a, b) => (b.st.x < a.st.x ? b : a), trucks[0]);
      const r = g.raids[g.raidI];
      if (r && lead.st.x < r.at) {
        g.raidI++;
        r.kinds.forEach((k, i) => { const [kind, variant] = k.split(':'); enemy(g, kind, r.from[0] + (i - 1) * 50, r.from[1], [{ x: r.to[0], z: r.to[1], speed: 0.8 }], undefined, { variant }); });
        radioCall(g, ...r.call);
      }
      const end = { x: g.road[g.road.length - 1][0], z: g.road[g.road.length - 1][1] };
      const home = trucks.filter((u) => dist(u.st, end) < 100).length;
      if (home === trucks.length) return { win: true, text: `${home} of the trucks are through. The forward units get their fuel and ammunition.` };
      return null;
    },
    objective: (g) => `TRUCKS ${g.trucks.filter((u) => u.alive).length}/4 (2 MUST GET THROUGH)  ·  ENEMY ${aliveRed(g)}`,
    marks: (g) => [{ x: -1000, z: -649, r: 60, label: 'THE COLUMN\'S DESTINATION', color: '#60c0ff' }, ...g.trucks.filter((u) => u.alive).slice(0, 1).map((u) => ({ x: u.st.x, z: u.st.z, r: 30, label: 'THE COLUMN', color: '#60c0ff' }))],
  },

  sp_rescue: {
    name: 'THE AID WORKERS',
    brief: 'Mogadishu, 1993. Four aid workers and the three UN soldiers guarding them are pinned down at the market crossroads, and the militia are closing in. Fight your way to them first; then the rescue column (two armed Humvees and a truck) comes in from the airfield. Keep the road open, cover them while they climb aboard, and see the truck home. At least four must come out alive.',
    theatre: 'mogadishu', station: 'commander', recon: 'helo', support: true,
    setup(g) {
      const A = FLATS[1];
      g.site = { x: 0, z: -120 };
      g.road = [[A.x - 20, A.z], [520, -380], [200, -300], [22, -138]];
      platoon(g, 620, -395, headTo(620, -395, 200, -300), 2);
      g.squad.formation = 'column';
      // the people to bring out: the guards fight, the aid workers keep their heads down
      g.rescuees = [];
      for (let i = 0; i < 7; i++) {
        const [x, z] = street(g, g.site.x, g.site.z, 14);
        const aid = i < 4;
        const s = g.addSoldier(x, z, false, { side: 'blue', outfit: aid ? 'civ' : 'army' });
        if (aid) { s.holdFire = true; s.bones.gun.visible = false; s.name = 'AID WORKER'; }
        // holed up behind walls at the crossroads: hard to hit till they break cover for the truck
        const take = s.takeHit.bind(s);
        s.takeHit = (dmg, info) => take(g.phase === 'board' || g.phase === 'out' ? dmg : dmg * 0.2, info);
        g.rescuees.push(s);
      }
      for (const [x, z] of [[300, -330], [200, -300], [100, -210], [0, -120]]) {
        const atSite = x === g.site.x && z === g.site.z;
        // (round the crossroads itself the militia start a street or two off, and close in)
        roofGunmen(g, x, z, 120, 5, 0.5, 'militia', atSite ? 75 : 0);
        const sq = squadOf(g, ...street(g, x + (atSite ? 110 : 40), z + (atSite ? 90 : 40), atSite ? 30 : 50), 5, 2, { outfit: 'militia', mgs: 1 });
        if (atSite) sq.forEach((m) => { m.advance = { x: g.site.x, z: g.site.z, r: 60 }; });
      }
      for (const [x, z] of [[150, -260], [-60, -60]]) { const [px, pz] = street(g, x, z, 40); enemy(g, 'truck', px, pz, null); }
      townsfolk(g, 100, -200, 220, 30, 0.2);
      dogs(g, 100, -200, 220, 2);
      g.phase = 'reach'; g.waveT = 40; g.loaded = 0;
      waypoints(g, [{ x: g.site.x, z: g.site.z, r: 45, label: 'THE AID WORKERS' }]);
    },
    update(g, dt) {
      const dead = playerDead(g) || roeCheck(g, 10);
      if (dead) return dead;
      const left = g.rescuees.filter((s) => s.alive).length;
      if (left + g.loaded < 4) return { win: false, text: 'Too many of them are dead. The rescue came too late.' };
      // the militia keep coming at the crossroads till the truck is away
      g.waveT -= dt;
      if (g.waveT <= 0 && g.phase !== 'out') {
        g.waveT = 45;
        const a = rnd() * Math.PI * 2, d = 240 + rnd() * 80;
        const [x, z] = street(g, g.site.x + Math.cos(a) * d, g.site.z + Math.sin(a) * d, 30);
        squadOf(g, x, z, 5 + Math.floor(g.time / 120), 2, { outfit: 'militia', mgs: 1 }).forEach((s) => { s.advance = { x: g.site.x, z: g.site.z, r: 50 }; });
        radioCall(g, 'MORE OF THEM, COMING DOWN EVERY STREET! HURRY, PLEASE!', 'vo_sp_converging');
      }
      if (g.phase === 'reach') {
        if (wpStep(g)) {
          g.phase = 'column';
          g.column = alliedColumn(g, g.road, FLATS[1].x - 20, FLATS[1].z, -Math.PI / 2, [
            { kind: 'humvee', armed: true, name: 'RESCUE 1' }, { kind: 'boxtruck', name: 'RESCUE TRUCK' }, { kind: 'humvee', armed: true, name: 'RESCUE 2' },
          ], 22);
          g.truck = g.column[1]; g.truck.aiGuns = false;
          radioCall(g, 'RESCUE ONE. WE SEE YOU AT THE CROSSROADS. WE\'RE ROLLING FROM THE AIRFIELD: KEEP THAT ROAD OPEN FOR US!', 'vo_sp_rolling');
        }
        return null;
      }
      if (!g.truck.alive) return { win: false, text: 'The rescue truck is burning in the street. No one is coming out today.' };
      if (g.phase === 'column') {
        rollColumn(g, g.column, g.road, 0.45);
        if (dist(g.truck.st, g.site) < 90 && Math.abs(g.truck.st.speed) < 1) {
          g.phase = 'board'; g.boardT = 0;
          radioCall(g, 'TRUCK\'S AT THE CROSSROADS! EVERYBODY ABOARD: MOVE, MOVE!', 'vo_sp_boarding');
        }
        return null;
      }
      if (g.phase === 'board') {
        g.boardT += dt;
        for (const u of g.column) u.dest = null;
        const rides = g.column.filter((u) => u.alive);
        for (const s of g.rescuees) {
          if (!s.alive) continue;
          // they stop shooting and run for it: into the truck or either Humvee, whichever is nearest
          s.holdFire = true; s.supp = Math.min(s.supp, 0.3); s.cover = null;
          const v = rides.reduce((a, b) => (dist(b.st, s) < dist(a.st, s) ? b : a));
          s.advance = { x: v.st.x, z: v.st.z, r: 2.5 };
          if (s.mode === 'incover' || s.mode === 'engage' || s.mode === 'tocover') s.setMode('idle');
          if (dist(v.st, s) < v.spec.length / 2 + 3.5) { board(g, s); g.loaded++; }
        }
        if (!g.rescuees.some((s) => s.alive) || g.boardT > 90) {
          g.phase = 'out';
          g.road = [...g.road].reverse();
          for (const u of g.column) u.roadI = 1; // (the first point is where they stand)
          g.column.reverse();
          radioCall(g, `THAT'S EVERYONE WE CAN GET. RESCUE ONE MOVING OUT, BACK TO THE AIRFIELD! (${g.loaded} ABOARD)`, 'vo_sp_out');
          waypoints(g, [{ x: FLATS[1].x, z: FLATS[1].z, r: 70, label: 'THE AIRFIELD' }]);
        }
        return null;
      }
      rollColumn(g, g.column, g.road, 0.5);
      if (g.loaded < 4) return { win: false, text: 'Too few of them made it aboard.' };
      if (dist(g.truck.st, FLATS[1]) < 80) return { win: true, text: `The truck is in at the airfield with ${g.loaded} aboard. Everyone you could reach is out.` };
      return null;
    },
    objective: (g) => {
      const left = g.rescuees.filter((s) => s.alive).length;
      const what = { reach: 'REACH THE AID WORKERS', column: 'COVER THE RESCUE COLUMN', board: 'COVER THE BOARDING', out: 'ESCORT THE TRUCK HOME' }[g.phase];
      return `${what}  ·  ALIVE ${left + g.loaded}/7 (4 NEEDED)  ·  ABOARD ${g.loaded}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/10`;
    },
    marks: (g) => [
      { x: g.site.x, z: g.site.z, r: 40, label: 'THE AID WORKERS', color: '#60c0ff' },
      ...(g.truck && g.truck.alive ? [{ x: g.truck.st.x, z: g.truck.st.z, r: 25, label: 'RESCUE TRUCK', color: '#60c0ff' }] : []),
      ...(g.phase === 'out' ? [{ x: FLATS[1].x, z: FLATS[1].z, r: 70, label: 'THE AIRFIELD' }] : []),
    ],
    cue: (g) => (g.phase === 'reach' || g.phase === 'out' ? wpCue(g) : g.truck && g.truck.alive && { x: g.truck.st.x, y: g.truck.st.y + 4, z: g.truck.st.z, label: 'RESCUE TRUCK' }),
  },

  sp_refinery: {
    name: 'THE REFINERY',
    brief: 'Iraq, 1991. The enemy holds the oil refinery north-west of the town: tanks and BMPs among the storage tanks, technicals and infantry. The engineers need it working. Take it, but mind your fire: if three of the six storage tanks go up, the whole place burns. Then hold it, because they will want it back.',
    theatre: 'desert', traffic: 0, station: 'gunner', recon: 'plane', support: true,
    setup(g) {
      const C = g.world.T.refinery;
      g.ref = C;
      g.fuel = g.world.buildings.filter((b) => b.refinery === 'tank');
      platoon(g, -630, 240, headTo(-630, 240, C.x, C.z), 3);
      const at = (lx, lz) => [C.x + lx, C.z + lz];
      for (const [k, lx, lz, o] of [['enemyTank', 45, 10], ['enemyTank', -75, 20], ['enemyTank', 0, 120], ['ifv', 75, 45], ['ifv', -40, -60], ['ifv', 90, -85], ['truck', -95, -60, { variant: 'zu23' }], ['truck', 30, -75, { variant: 'hmg' }]]) {
        enemy(g, k, ...at(lx, lz), null, headTo(C.x + lx, C.z + lz, -630, 240), o).holdFire = true;
      }
      for (const [lx, lz] of [[5, 0], [-35, 65], [55, 25], [-60, -40]]) for (const s of squadOf(g, ...at(lx, lz), 5, 2, { mgs: 1 })) s.holdFire = true;
      g.phase = 'take';
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const C = g.ref;
      // a storage tank that's destroyed bursts into flame
      for (const b of g.fuel) {
        if (b.alive || b.burst) continue;
        b.burst = true;
        const top = { x: b.x, y: b.y + b.h * 0.6, z: b.z };
        g.effects.explosion(top, 4);
        g.effects.fireSource(b.x, b.y + 1.5, b.z, 3.2, 'black');
        g.effects.scar(b.x, b.z, b.hw + 4, 1);
        play('explosion_big', { at: top, ref: 120, vol: 1 });
        const n = g.fuel.filter((f) => f.burst).length;
        radioCall(g, n === 1 ? 'STORAGE TANK\'S GOING UP! CHECK YOUR FIRE ROUND THE TANKS: WE NEED THIS PLACE STANDING!' : `ANOTHER TANK'S BURNING! WATCH YOUR FIRE! (${n} OF SIX GONE)`, n === 1 ? 'vo_sp_tank_hit' : 'vo_sp_tank_another');
      }
      if (g.fuel.filter((f) => f.burst).length >= 3) return { win: false, text: 'The refinery is burning out of control. There is nothing left worth holding.' };
      if (g.phase === 'take') {
        if (!g.alerted && (g.shots > 0 || dist(g.player.st, C) < 420)) {
          g.alerted = true;
          for (const u of g.units) if (u.side === 'red') u.holdFire = false;
          for (const s of g.soldiers) if (s.side === 'red') s.holdFire = false;
          radioCall(g, 'THEY\'VE SEEN US! THE WHOLE REFINERY\'S WAKING UP!', 'vo_sp_alert');
        }
        if (aliveRed(g) <= 1 && dist(g.player.st, C) < 160) {
          g.phase = 'hold'; g.waveI = 0; g.waveT = 25;
          radioCall(g, 'REFINERY SECURED, GOOD WORK. ENEMY ARMOUR MOVING UP FROM THE WEST: COUNTERATTACK. HOLD THE REFINERY.', 'vo_sp_counter');
        }
        return null;
      }
      if (waves(g, [
        { t: 25, kinds: ['enemyTank', 'ifv', 'enemyTank', 'truck:zu23'], from: { x: -1350, z: 700 }, to: { x: C.x - 60, z: C.z }, squads: [{ x: -1150, z: 560, n: 6, rpgs: 3 }], call: 'TANKS WEST OF THE REFINERY, COMING IN FAST!', voice: 'vo_sp_west' },
        { t: 70, kinds: ['enemyTank', 'enemyTank', 'ifv', 'truck:spg9', 'ifv'], from: { x: -1300, z: 1000 }, to: { x: C.x - 40, z: C.z + 60 }, squads: [{ x: -1100, z: 900, n: 6, rpgs: 3 }], call: 'SECOND WAVE! MORE ARMOUR, NORTH-WEST!', voice: 'vo_sp_second' },
      ], dt)) return { win: true, text: `The refinery held, with ${6 - g.fuel.filter((f) => f.burst).length} of its six storage tanks whole. The engineers move in tomorrow.` };
      return null;
    },
    objective: (g) => `${g.phase === 'take' ? 'TAKE THE REFINERY' : `HOLD IT · WAVE ${g.waveI || 0}/2`}  ·  ENEMY ${aliveRed(g)}  ·  STORAGE TANKS LOST ${g.fuel.filter((f) => f.burst).length}/3`,
    marks: (g) => [{ x: g.ref.x, z: g.ref.z, r: 115, label: 'THE REFINERY', color: g.phase === 'take' ? '#ff6a50' : '#60c0ff' }],
  },

  sp_patrol: {
    name: 'THE FOOT PATROL',
    brief: 'Kosovo, 1999. A KFOR foot patrol of eight is walking from the checkpoint up the valley road to the village square, showing the flag. Your tank is their overwatch: stay back, watch the slopes and the houses, and kill whatever opens up on them. The people in the village are not the enemy. At least four of the patrol must reach the square.',
    theatre: 'balkans', weather: 'overcast', station: 'commander', recon: 'scouts', support: true,
    setup(g) {
      platoon(g, 10, -450, 0, 2);
      g.patrol = squadOf(g, 0, -330, 8, 0, { side: 'blue', outfit: 'army', mgs: 2 });
      for (const s of g.patrol) s.holdFire = true;
      g.legs = [{ x: -40, z: -100, label: 'THE BEND' }, { x: -140, z: 40, label: 'THE VILLAGE EDGE' }, { x: -175, z: 125, label: 'THE SQUARE' }];
      g.legI = 0;
      for (const s of g.patrol) s.advance = { ...g.legs[0], r: 14, walk: true };
      // waiting for them: riflemen and RPGs on the slopes and in the houses, a technical and a BMP
      const group = (x, z, units) => { for (const u of units) u.holdFire = true; return { x, z, r: 190, units }; };
      g.ambushes = [
        group(-160, -190, squadOf(g, -160, -190, 5, 2, { outfit: 'irregular', mgs: 1 })),
        group(90, -40, [...squadOf(g, 90, -40, 4, 1, { outfit: 'irregular', mgs: 1 }), enemy(g, 'truck', 140, -10, null, -1.7, { variant: 'hmg' })]),
        group(-240, 50, squadOf(g, -240, 50, 6, 2, { outfit: 'balkan', mgs: 1 })),
        group(-170, 120, [...roofGunmen(g, -170, 120, 110, 6, 0.35, 'balkan'), enemy(g, 'ifv', -320, 230, null, 2.4)]),
      ];
      townsfolk(g, FLATS[0].x, FLATS[0].z, 100, 18, 0, 'civB');
      dogs(g, FLATS[0].x, FLATS[0].z, 80, 1);
      g.alive0 = 8;
    },
    update(g, dt) {
      const dead = playerDead(g) || roeCheck(g, 8);
      if (dead) return dead;
      const alive = g.patrol.filter((s) => s.alive);
      if (alive.length < 4) return { win: false, text: 'The patrol has lost too many men. It is pulled back, and the village sees it.' };
      if (alive.length < g.alive0) { g.alive0 = alive.length; radioCall(g, `MAN DOWN! I'VE GOT A MAN DOWN! (${alive.length} LEFT)`, 'vo_sp_man_down'); }
      sprung(g, g.ambushes, g.patrol, ['CONTACT, CONTACT! WE\'RE PINNED DOWN: WE NEED YOU ON THAT FIRE!', 'vo_sp_patrol_contact']);
      // the patrol holds its fire walking (no shooting at shadows on a far hillside); when an
      // ambush near it opens up, it fights back, and walks on once that one is beaten
      const fight = g.ambushes.filter((a) => a.sprung && a.units.some((u) => u.alive && !u.surrendered));
      for (const s of alive) s.holdFire = !fight.some((a) => a.units.some((u) => u.alive && Math.hypot((u.st || u).x - s.x, (u.st || u).z - s.z) < 320));
      // the patrol goes on to the next point once most of it is there
      // (a man hit in the leg can't keep up: the medics will come for him; the rest go on)
      const walking = alive.filter((s) => s.mode !== 'wounded' && s.mode !== 'down');
      const leg = g.legs[g.legI];
      const there = walking.filter((s) => Math.hypot(s.x - leg.x, s.z - leg.z) < 22).length;
      g.legT = (g.legT || 0) + dt;
      if (walking.length && (there >= Math.ceil(walking.length * 0.6) || (g.legT > 45 && there >= Math.ceil(walking.length * 0.4)))) {
        g.legI++; g.legT = 0;
        const next = g.legs[g.legI];
        if (!next) return { win: true, text: `The patrol is in the square with ${alive.length} of its eight. The flag is shown; the village saw who came, and who protected them.` };
        g.say(`PATROL: AT ${leg.label}. MOVING ON TO ${next.label}.`, 'radio');
      }
      // and keeps walking for it (a man who stopped to fight picks it up again when it's quiet)
      const go = g.legs[g.legI];
      for (const s of alive) if (!s.advance || s.advance.x !== go.x) s.advance = { ...go, r: 10, walk: true };
      return null;
    },
    objective: (g) => `PATROL ${g.patrol.filter((s) => s.alive).length}/8 (4 NEEDED)  ·  NEXT ${(g.legs[g.legI] || {}).label || 'DONE'}  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/8`,
    marks: (g) => [...(g.legs[g.legI] ? [{ x: g.legs[g.legI].x, z: g.legs[g.legI].z, r: 22, label: g.legs[g.legI].label, color: '#60c0ff' }] : [])],
    cue: (g) => { const s = g.patrol.find((p) => p.alive); return s && { x: s.x, y: groundHeight(s.x, s.z) + 3, z: s.z, label: 'THE PATROL' }; },
  },
  sp_dustoff: {
    callsign: 'sabre', // the brief names SABRE 4
    name: 'DUSTOFF',
    brief: 'Iraq, 1991. SABRE 4 ran onto a mine out in the open desert and is burning. Its crew got out, three of them badly hurt, and the enemy has seen the smoke. A medevac helicopter is on its way. Get to them, hold the ground round the wreck till it comes, then keep the landing zone clear while it sets down, its medics bring the wounded aboard, and it lifts off. At least two of the wounded must be flown out.',
    theatre: 'desert', traffic: 0, station: 'gunner', recon: 'plane', support: true, casevac: false, // (its own medevac)
    setup(g) {
      const W = g.site = { x: 260, z: -240 };
      g.lz = { x: W.x - 8, z: W.z - 30 };
      platoon(g, 250, -880, 0, 2);
      // SABRE 4: knocked out, burning, the crew round it
      const u = g.addUnit('abrams', 'blue', W.x, W.z, 0.4, 'SABRE 4');
      downTank(g, u);
      g.wounded = []; g.saved = 0; g.lost = 0;
      const spots = [[2.9, 1.2], [3.3, -1.6], [-3.1, 0.4], [-3.6, -2.4]];
      spots.forEach(([r, f], i) => {
        const p = u.world(r, 0, f);
        const s = g.addSoldier(p.x, p.z, false, { side: 'blue', outfit: 'army' });
        const hurt = i < 3;
        s.crew = { u, fate: hurt ? 'wounded' : 'fight', hurt, landed: true, callT: 2 + i * 2.5 };
        if (hurt) { s.hp = 4 + rnd() * 2; s.wound = 'leg'; s.setMode('casualty'); g.wounded.push(s); } else g.fit = s;
        s.heading = rnd() * Math.PI * 2;
      });
      // they've seen the smoke: a section already walking in from the north
      squadOf(g, W.x + 60, W.z + 520, 6, 2, { mgs: 1 }).forEach((s) => { s.advance = { x: W.x, z: W.z, r: 140, walk: true }; });
      enemy(g, 'truck', W.x + 420, W.z + 380, [{ x: W.x + 120, z: W.z + 160, speed: 0.4 }], undefined, { variant: 'hmg' });
      g.phase = 'reach'; g.etaT = 150; g.holdT = 0;
      g.dustWaves = [
        { at: 15, call: 'TROOPS IN THE OPEN, WEST! THEY\'RE GOING FOR THE WRECK!', voice: 'vo_dustoff_contact', squads: [[-520, 120, 6]], kinds: ['truck:hmg'], from: [-700, 200] },
        { at: 50, call: 'BMPS COMING DOWN FROM THE NORTH!', voice: 'vo_dustoff_contact', squads: [[40, 600, 5]], kinds: ['ifv', 'ifv'], from: [0, 900] },
        { at: 90, call: 'MORE OF THEM, EAST! AN ANTI-AIRCRAFT GUN WITH THEM: KILL IT BEFORE THE BIRD COMES IN!', voice: 'vo_dustoff_aa', squads: [[560, 60, 6]], kinds: ['truck:zu23'], from: [750, 150] },
        { at: 130, call: 'ARMOUR, NORTH-EAST! A T-72 AND A BMP!', voice: 'vo_dustoff_contact', squads: [], kinds: ['enemyTank', 'ifv'], from: [650, 850] },
      ];
      waypoints(g, [{ x: W.x, z: W.z, r: 120, label: 'SABRE 4' }]);
      radioCall(g, 'SABRE 4 HAS HIT A MINE! THE CREW IS OUT, THREE WOUNDED. DUSTOFF IS SPINNING UP: GET TO THEM AND HOLD THAT GROUND!', 'vo_dustoff_down');
    },
    update(g, dt) {
      const dead = playerDead(g);
      if (dead) return dead;
      const W = g.site, H = g.helo;
      const hurt = g.wounded.filter((s) => s.alive && !s.boarded).length;
      if (hurt + g.saved < 2) return { win: false, text: 'The wounded are dead. The helicopter has no one left to come for.' };
      if (H && !H.alive) return { win: false, text: 'The medevac was shot down on the landing zone. No one is getting out by air today.' };
      if (g.phase === 'reach') {
        if (wpStep(g)) { g.phase = 'hold'; radioCall(g, `DUSTOFF TWO-ONE IS AIRBORNE. ETA ${mmss(g.etaT)}. KEEP THEM ALIVE TILL THEN.`, 'vo_dustoff_eta'); }
        return null;
      }
      // the enemy keep coming while you wait
      g.holdT += dt;
      for (const w of g.dustWaves) {
        if (w.done || g.holdT < w.at) continue;
        w.done = true;
        for (const [dx, dz, n] of w.squads) squadOf(g, W.x + dx, W.z + dz, n, 2, { mgs: 1 }).forEach((s) => { s.advance = { x: W.x, z: W.z, r: 90 }; });
        const route = [{ x: W.x + w.from[0] * 0.4, z: W.z + w.from[1] * 0.4, speed: 0.5 }];
        w.kinds.forEach((k, i) => { const [kind, variant] = k.split(':'); enemy(g, kind, W.x + w.from[0] + i * 40, W.z + w.from[1], route, undefined, { variant }); });
        radioCall(g, w.call, w.voice);
      }
      if (g.phase === 'hold') {
        g.etaT -= dt;
        if (g.etaT <= 0) {
          g.phase = 'inbound';
          g.helo = new Medevac(g, g.lz, { x: g.lz.x - 300, z: g.lz.z - 2300 });
          g.helo.onFinal = () => radioCall(g, 'DUSTOFF TWO-ONE, SHORT FINAL. KEEP THEIR HEADS DOWN!', 'vo_dustoff_final');
          g.helo.onLand = () => { g.phase = 'load'; g.helo.putOutMedics(2); radioCall(g, 'DUSTOFF IS DOWN! MEDICS ARE OUT. GET THEM ABOARD!', 'vo_dustoff_land'); };
          g.helo.onWarn = (k) => radioCall(g, k === 1 ? 'DUSTOFF TAKING FIRE! CLEAR THAT LZ!' : 'DUSTOFF IS HIT BAD! WE CAN\'T TAKE MUCH MORE OF THIS!', 'vo_dustoff_fire');
          radioCall(g, 'DUSTOFF TWO-ONE INBOUND FROM THE SOUTH, LOW. ONE MINUTE.', 'vo_dustoff_inbound');
        }
        return null;
      }
      H.update(dt);
      if (g.phase === 'inbound') return null;
      if (g.phase === 'load') {
        H.groundT = (H.groundT || 0) + dt;
        loadCasualties(g, H, g.wounded, g.fit, () => g.saved++);
        const left = g.wounded.filter((s) => s.alive && !s.boarded).length;
        const out = H.medics.filter((m) => m.alive && !m.boarded).length;
        if ((left === 0 && out === 0 && (!g.fit || !g.fit.alive || g.fit.boarded)) || H.groundT > 120) {
          for (const m of [...H.medics, g.fit]) if (m && m.alive && !m.boarded) board(g, m);
          g.phase = 'lift'; H.state = 'lift'; H.t = 0;
          radioCall(g, `DUSTOFF LIFTING! WE HAVE ${g.saved} OF YOUR WOUNDED. THANKS FOR THE COVER!`, 'vo_dustoff_lift');
        }
        return null;
      }
      if (H.state === 'gone') return g.saved >= 2 ? { win: true, text: `The medevac is away with ${g.saved} of SABRE 4's wounded. They'll be in surgery inside the hour.` } : { win: false, text: 'Too few of the wounded made it aboard.' };
      return null;
    },
    objective: (g) => {
      const left = g.wounded.filter((s) => s.alive && !s.boarded).length;
      const what = { reach: 'REACH SABRE 4', hold: `HOLD TILL DUSTOFF  ·  ETA ${mmss(Math.max(0, g.etaT))}`, inbound: 'DUSTOFF INBOUND: CLEAR THE LZ', load: 'COVER THE LOADING', lift: 'COVER THE LIFT-OFF' }[g.phase];
      return `${what}  ·  WOUNDED ${left + g.saved}/3 (2 NEEDED)  ·  ABOARD ${g.saved}${g.helo && g.helo.alive ? `  ·  DUSTOFF ${Math.max(0, Math.round(g.helo.hp))}%` : ''}`;
    },
    marks: (g) => [
      { x: g.site.x, z: g.site.z, r: 30, label: 'SABRE 4', color: '#60c0ff' },
      { x: g.lz.x, z: g.lz.z, r: 18, label: 'LZ', color: '#60ff90' },
    ],
    cue: (g) => (g.phase === 'reach' ? wpCue(g) : g.helo && g.helo.obj && g.phase !== 'load' ? { x: g.helo.p.x, y: g.helo.p.y + 4, z: g.helo.p.z, label: 'DUSTOFF' } : { x: g.lz.x, y: groundHeight(g.lz.x, g.lz.z) + 3, z: g.lz.z, label: 'LZ' }),
  },

  // ---- Ukraine · NATO ---------------------------------------------------------------------------
  ua_belt: {
    name: 'THROUGH THE BELT',
    brief: 'Southern Ukraine, summer 2023. Your Ukrainian Abrams platoon leads the assault. The engineers have cleared one lane up the road through the mine belt, and the fields either side are sown thick. Stay in the lane, break the strongpoint at the crossroads, then take the village and hold it against the counterattack.',
    theatre: 'balkans', station: 'gunner', recon: 'drone', support: true, lang: 'uk',
    setup(g) {
      platoon(g, 0, -1000, 0, 3);
      g.addDepot(-60, -1060, 0);
      g.squad.formation = 'column';
      // the belt: the fields either side of the cleared lane up the road, and one across the
      // bend ahead for anyone who strays from it
      g.mines.field(60, -720, 42, 30); g.mines.field(-30, -690, 16, 10);
      g.mines.field(70, -600, 34, 22); g.mines.field(-45, -560, 14, 8);
      // the strongpoint at the crossroads: hulls down, turrets south, holding fire till we come
      g.strong = [];
      for (const [k, x, z] of [['enemyTank', -40, -330], ['ifv', 60, -350], ['enemyTank', 90, -300], ['truck', -80, -360]]) {
        const u = enemy(g, k, x, z, null, Math.PI, k === 'truck' ? { variant: 'zu23' } : undefined);
        u.holdFire = true; g.strong.push(u);
      }
      for (const [x, z] of [[-20, -360], [70, -330]]) g.strong.push(...squadOf(g, x, z, 5, 2, { outfit: 'soviet', mgs: 1 }));
      for (const s of g.strong) s.holdFire = true;
      // and in the village
      const v = FLATS[0];
      enemy(g, 'enemyTank', v.x + 70, v.z - 40, null, Math.PI);
      enemy(g, 'ifv', v.x - 50, v.z - 60, null, Math.PI);
      squadOf(g, v.x + 20, v.z - 30, 6, 2, { outfit: 'soviet', mgs: 1 });
      roofGunmen(g, v.x, v.z, 110, 4, 0.5, 'soviet');
      townsfolk(g, v.x, v.z, 100, 10, 0, 'civB');
      dogs(g, v.x, v.z, 80, 1);
      waypoints(g, [{ x: 10, z: -520, r: 45, label: 'END OF THE LANE' }]);
      g.stage = 'lane';
    },
    intel: [{ x: 40, z: -660, label: 'THE MINE BELT', prio: 4 }],
    update(g, dt) {
      const dead = playerDead(g) || roeCheck(g, 6);
      if (dead) return dead;
      const P = g.player.st, v = FLATS[0];
      if (!g.awake && (P.z > -620 || g.shots > 0 || g.time > 90)) { g.awake = true; for (const u of g.strong) u.holdFire = false; }
      if (g.stage === 'lane' && wpStep(g)) { g.stage = 'strong'; radioCall(g, 'THROUGH THE BELT. STRONGPOINT AT THE CROSSROADS, AHEAD!', 'vo_ua_belt_through'); }
      const strongLeft = g.strong.filter((u) => u.alive && !u.surrendered && !!u.st).length;
      if (g.stage !== 'lane' && g.stage !== 'counter' && g.stage !== 'won' && strongLeft === 0 && !g.strongDone) {
        g.strongDone = true; g.stage = 'village';
        radioCall(g, 'CROSSROADS CLEAR! ON TO THE VILLAGE!', 'vo_ua_crossroads');
        waypoints(g, [{ x: v.x, z: v.z, r: 80, label: 'THE VILLAGE' }]);
      }
      if (g.stage === 'village') {
        const inVillage = g.units.filter((u) => u.side === 'red' && u.alive && !u.surrendered && dist(u.st, v) < 220).length;
        if (dist(P, v) < 140 && inVillage === 0) {
          g.stage = 'counter';
          radioCall(g, 'VILLAGE IS OURS. DRONE SEES ARMOUR FROM THE NORTH, COUNTERATTACK! HOLD THE VILLAGE!', 'vo_ua_counter');
          g.waveT = undefined; g.waveI = undefined; g.waveList = undefined;
        }
      }
      if (g.stage === 'counter' && waves(g, [
        { t: 20, kinds: ['enemyTank', 'enemyTank', 'ifv', 'ifv'], hinds: 1, from: { x: -60, z: 1000 }, to: { x: v.x + 40, z: v.z + 60 }, squads: [{ x: -80, z: 760, outfit: 'soviet', n: 6, rpgs: 2, mgs: 1 }], outfit: 'soviet', call: 'ARMOUR AND A HELICOPTER FROM THE NORTH! HERE THEY COME!', voice: 'vo_ua_counter_contact' },
      ], dt)) { g.stage = 'won'; return { win: true, text: 'Through the belt, the crossroads broken and the village held. The line has moved a kilometre south to north.' }; }
      return null;
    },
    objective: (g) => ({ lane: 'STAY IN THE CLEARED LANE', strong: `STRONGPOINT: ${g.strong.filter((u) => u.alive && !u.surrendered && !!u.st).length} VEHICLES`, village: 'CLEAR THE VILLAGE', counter: `HOLD THE VILLAGE  ·  ENEMY ${aliveRed(g)}`, won: 'DONE' }[g.stage] + `  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/6`),
    marks: (g) => (g.stage === 'lane' ? [...wpMarks(g), { x: 40, z: -660, r: 90, label: 'MINES', color: '#ffb040' }]
      : g.stage === 'strong' ? [{ x: 20, z: -335, r: 110, label: 'THE STRONGPOINT', color: '#ff6a50' }]
        : [{ x: FLATS[0].x, z: FLATS[0].z, r: 120, label: 'THE VILLAGE', color: g.stage === 'village' ? '#ff6a50' : '#60c0ff' }]),
    cue: (g) => (g.stage === 'lane' || g.stage === 'village' ? wpCue(g) : null),
  },

  ua_treeline: {
    name: 'THE TREE LINE',
    brief: 'Eastern Ukraine, winter 2024. The village at the edge of the forest is the last before the town, and the few people left in it would not leave. Wave after wave of armour and infantry will come down the valley road out of the north. Hold the tree line; nothing gets into the village.',
    theatre: 'balkans', weather: 'snow', station: 'commander', recon: 'drone', support: true, lang: 'uk', langMix: { ru: 0.45 }, // (many in the east speak Russian at home)
    setup(g) {
      const v = FLATS[0];
      platoon(g, v.x + 40, v.z + 120, headTo(v.x + 40, v.z + 120, -40, 900), 3);
      g.addDepot(v.x - 20, v.z - 40, 0);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
      // our infantry dug in on the village edge
      g.ours = squadOf(g, v.x + 10, v.z + 150, 6, 0, { side: 'blue', outfit: 'army', mgs: 2 });
      townsfolk(g, v.x, v.z, 90, 7, 0, 'civB');
      dogs(g, v.x, v.z, 80, 1);
    },
    update(g, dt) {
      const dead = playerDead(g) || roeCheck(g, 5);
      if (dead) return dead;
      const v = FLATS[0];
      if (g.units.some((u) => u.side === 'red' && u.alive && !u.surrendered && u.st && dist(u.st, v) < 70)) return { win: false, text: 'Enemy armour is in the village. The tree line is lost.' };
      const to = { x: v.x + 30, z: v.z + 150 };
      if (waves(g, [
        { t: 25, kinds: ['enemyTank', 'ifv', 'ifv'], from: { x: -40, z: 1150 }, to, squads: [{ x: -60, z: 900, outfit: 'soviet', n: 6, rpgs: 2, mgs: 1 }], outfit: 'soviet', call: 'MOVEMENT ON THE ROAD FROM THE NORTH! ARMOUR AND INFANTRY!', voice: 'vo_ua_tree_contact' },
        { t: 90, kinds: ['enemyTank', 'enemyTank', 'ifv', 'ifv', 'truck:zu23'], from: { x: 20, z: 1250 }, to, squads: [{ x: 0, z: 950, outfit: 'soviet', n: 7, rpgs: 3, mgs: 1 }, { x: -200, z: 800, outfit: 'soviet', n: 5, rpgs: 2 }], outfit: 'soviet', call: 'SECOND ASSAULT, BIGGER! INFANTRY ON FOOT IN THE TREES!', voice: 'vo_ua_tree_more' },
        { t: 90, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv', 'ifv'], hinds: 2, from: { x: -20, z: 1300 }, to, squads: [{ x: -40, z: 1000, outfit: 'soviet', n: 8, rpgs: 3, mgs: 2 }], outfit: 'soviet', call: 'EVERYTHING THEY HAVE, AND TWO HELICOPTERS! HOLD THE LINE!', voice: 'vo_ua_tree_last' },
      ], dt)) return { win: true, text: 'The tree line held through three assaults. The village is still ours, and so are its people.' };
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ${aliveRed(g)}  ·  OUR INFANTRY ${g.ours.filter((s) => s.alive).length}/6  ·  CIVILIANS KILLED ${g.kills.civilian || 0}/5`,
    marks: () => [{ x: FLATS[0].x + 30, z: FLATS[0].z + 150, r: 90, label: 'THE TREE LINE', color: '#60c0ff' }, { x: FLATS[0].x, z: FLATS[0].z, r: 70, label: 'THE VILLAGE' }],
  },

  nato_border: {
    name: 'THE BORDER BRIDGE',
    brief: 'NATO\'s eastern flank, a what-if. The war has spilled over the border, and a column is coming for the river bridge. Refugees are still crossing it, westward. Your US platoon and an allied infantry section hold the west bank until the brigade comes up: let the refugees over, and let nothing with a gun across. The guns (ARTY) and the Apaches are yours.',
    theatre: 'balkans', weather: 'rain', station: 'gunner', recon: 'drone', support: { arty: 'paladin', air: ['apache', 'a10'] }, lang: 'pl', // Polish villagers; the refugees speak Ukrainian
    setup(g) {
      const b = (g.bridge = bridges()[0]);
      platoon(g, b.x - 80, b.z0 - 10, Math.PI / 2, 4);
      g.addDepot(b.x - 200, b.z0 - 60, Math.PI / 2);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
      // the allied section, dug in at the west end of the bridge
      g.ours = squadOf(g, b.x - 55, b.z0 + 12, 7, 1, { side: 'blue', outfit: 'army', mgs: 2 });
      // the refugees, still coming over from the east bank: along the deck and on west
      const along = (d) => ({ x: b.x + b.dx * d, z: b.z0 + b.dz * d });
      const east = Math.sign(b.dx) || 1;
      g.refPath = [along(42 * east), along(-42 * east), along(-240 * east)];
      g.refugees = [];
      for (let i = 0; i < 14; i++) {
        const p = along((50 + rnd() * 140) * east), side = (rnd() - 0.5) * 12;
        const c = g.addCivilian(p.x - b.dz * side, p.z + b.dx * side, { outfit: 'civB' });
        c.leg = 0; c.lang = 'uk'; g.refugees.push(c);
      }
      g.refT = 0;
    },
    update(g, dt) {
      const dead = playerDead(g) || roeCheck(g, 4);
      if (dead) return dead;
      const b = g.bridge;
      if (bridgeCrossed(g, b, -1)) return { win: false, text: 'Enemy armour is over the bridge. The border is broken.' };
      // the refugees walk on west over the bridge, a few steps at a time (and pick it up again
      // when they've got over a scare)
      g.refT -= dt;
      if (g.refT <= 0) {
        g.refT = 2;
        for (const c of g.refugees) {
          if (!c.alive || c.mode !== 'idle') continue;
          const w = g.refPath[c.leg];
          if (!w) continue;
          const dx = w.x - c.x, dz = w.z - c.z, d = Math.hypot(dx, dz);
          if (d < 6) { c.leg++; continue; }
          const k = Math.min(1, 7 / d);
          c.home = { x: c.x + dx * k, z: c.z + dz * k }; c.dest = { ...c.home }; c.gait = 'walk'; c.moveT = 3;
        }
      }
      const to = { x: b.x + 60, z: b.z0 };
      if (waves(g, [
        { t: 40, kinds: ['ifv', 'enemyTank', 'ifv', 'truck:zu23'], from: { x: b.x + 650, z: b.z0 - 20 }, to, squads: [{ x: b.x + 450, z: b.z0 + 20, outfit: 'soviet', n: 6, rpgs: 2, mgs: 1 }], outfit: 'soviet', call: 'COLUMN ON THE EAST ROAD, HEADING FOR THE BRIDGE! WEAPONS FREE ON ANYTHING ARMED!', voice: 'vo_nato_contact' },
        { t: 100, kinds: ['enemyTank', 'enemyTank', 'ifv', 'ifv', 'enemyTank'], hinds: 1, from: { x: b.x + 700, z: b.z0 + 40 }, to, squads: [{ x: b.x + 480, z: b.z0 - 30, outfit: 'soviet', n: 7, rpgs: 3, mgs: 1 }], outfit: 'soviet', call: 'SECOND ECHELON, TANKS AND A GUNSHIP! CALL THE GUNS IN ON THEM!', voice: 'vo_nato_more' },
        { t: 100, kinds: ['enemyTank', 'enemyTank', 'enemyTank', 'enemyTank', 'ifv', 'ifv'], hinds: 2, from: { x: b.x + 750, z: b.z0 }, to, outfit: 'soviet', call: 'THEIR MAIN BODY! THE BRIGADE IS TEN MINUTES OUT, HOLD THAT BRIDGE!', voice: 'vo_nato_last' },
      ], dt)) {
        radioCall(g, 'BRIGADE IS UP. YOU HELD THE BRIDGE. WELL DONE.', 'vo_nato_relief');
        const safe = g.refugees.filter((c) => c.alive).length;
        return { win: true, text: `The bridge held until the brigade came up. ${safe} of the 14 refugees on it reached the west bank alive.` };
      }
      return null;
    },
    objective: (g) => `WAVE ${g.waveI || 0}/3  ·  ENEMY ${aliveRed(g)}  ·  REFUGEES ${g.refugees.filter((c) => c.alive).length}/14  ·  HOLD THE BRIDGE`,
    marks: (g) => [{ x: g.bridge.x, z: g.bridge.z0, r: 50, label: 'THE BORDER BRIDGE', color: '#60c0ff' }],
  },
};

/** What a custom battle (custom.js) builds with. */
export const KIT = { waves, street, roofGunmen, townsfolk, dogs, platoon, headTo, dist };
