// The campaigns: Desert Storm (Iraq and Kuwait, 1991), Somalia (Mogadishu, 1993) and Yugoslavia
// (Bosnia and Kosovo, 1996–99). Each is three missions, fought in its theatre (theatres.js), won
// one after another. The battles are made up; the places and the years are history.
import { groundHeight, FLATS } from './terrain.js';
import { hitBuilding, collapse } from './world.js';
import { Parts, PAINT, box, cyl } from './geom.js';
import { townsfolk as desertFolk, platoon as platoonAt, enemy, squadOf, aliveRed, playerDead, mmss, radioCall } from './missions.js';

const rnd = Math.random;

export const CAMPAIGNS = [
  { id: 'storm', name: 'DESERT STORM · 1991', intro: 'Iraq and Kuwait, February 1991. Through the berm, through the Republican Guard, through the burning oil fields.', missions: ['ds_breach', 'ds_storm', 'ds_oilfield'] },
  { id: 'somalia', name: 'SOMALIA · 1993', intro: 'Mogadishu, October 1993. What if the armour had been there: a city of alleys and rooftops, RPGs on every corner, crowds in the streets.', missions: ['so_market', 'so_crash', 'so_mile'] },
  { id: 'yugo', name: 'YUGOSLAVIA · 1996–99', intro: 'Bosnia and Kosovo with IFOR and KFOR. Keep the peace in the valleys, and fight when it breaks.', missions: ['yu_checkpoint', 'yu_convoy', 'yu_village'] },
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

/** Gunmen on the roofs of the houses within r of (x, z). */
function roofGunmen(g, x, z, r, n, rpgShare, outfit) {
  const roofs = g.world.buildings.filter((b) => b.alive && !b.wall && !b.tower && b.h > 2.8 && Math.hypot(b.x - x, b.z - z) < r);
  const out = [];
  for (let i = 0; i < n && roofs.length; i++) {
    const b = roofs.splice(Math.floor(rnd() * roofs.length), 1)[0];
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const lx = (rnd() - 0.5) * (b.hw * 2 - 1.4), lz = (rnd() - 0.5) * (b.hd * 2 - 1.4);
    out.push(g.addSoldier(b.x + lx * c + lz * s, b.z - lx * s + lz * c, rnd() < rpgShare, { outfit, perch: b }));
  }
  return out;
}

/** People in the streets: n civilians round (x, z) (mob: a share who mob the tank), and packs of dogs. */
function townsfolk(g, x, z, r, n, mobShare, outfit = 'civ') {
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
  g.waveI ??= 0; g.waveT ??= list[0].t;
  const beaten = aliveRed(g, (u) => !!u.st) === 0;
  if (g.waveI < list.length) {
    g.waveT -= dt;
    if (g.waveT <= 0 || (beaten && g.waveI > 0 && g.waveT > 6)) {
      const w = list[g.waveI++];
      const route = [{ x: (w.from.x + w.to.x) / 2, z: (w.from.z + w.to.z) / 2 }, { x: w.to.x, z: w.to.z, speed: 0.5 }];
      // a kind can name a technical's weapon: 'truck:zu23'
      w.kinds.forEach((k, i) => { const [kind, variant] = k.split(':'); enemy(g, kind, w.from.x + (i - w.kinds.length / 2) * 70, w.from.z + rnd() * 80, route, undefined, { variant }); });
      for (const s of w.squads || []) squadOf(g, s.x, s.z, s.n ?? 5, s.rpgs ?? 2, { outfit: s.outfit || w.outfit, mgs: s.mgs ?? 1 }).forEach((sd) => { sd.advance = { x: w.to.x, z: w.to.z, r: 120 }; });
      radioCall(g, w.call, w.voice);
      if (g.waveI < list.length) g.waveT = list[g.waveI].t;
    }
    return false;
  }
  return beaten;
}

/** The platoon, with any house a tank would start inside of pulled down first (in the city). */
function platoon(g, x, z, h, count) {
  platoonAt(g, x, z, h, count);
  for (const u of g.units) for (const b of g.world.buildings.near(u.st.x, u.st.z, 8)) if (b.alive && hitBuilding([b], u.st.x, u.st.z, u.spec.width)) collapse(g.world.scene, b);
}

// ------------------------------------------------------------------------------------------------

export const CAMPAIGN_MISSIONS = {
  // ---- Desert Storm -------------------------------------------------------------------------
  ds_breach: {
    name: 'THE BREACH',
    brief: '24 February 1991, G-Day. The engineers have cut the berm. Destroy the dug-in tanks and fighting vehicles behind it, then push north through the town to the objective.',
    theatre: 'desert', weather: 'dusk', station: 'gunner', support: true,
    setup(g) {
      platoon(g, 0, -980, 0);
      for (const [x, z] of [[-1100, 900], [900, 1250], [1250, 250], [-1300, -200]]) { const f = g.effects.fireSource(x, groundHeight(x, z) + 2, z, 3.5, 'black'); f.far = true; }
      // the dug-in line: hulls down, turrets south
      // the dug-in line: hulls down, turrets south, holding their fire till we close or they're found
      for (const [k, x, z] of [['enemyTank', -260, -230], ['enemyTank', -90, -260], ['ifv', 60, -240], ['enemyTank', 200, -250], ['ifv', 330, -210], ['enemyTank', 450, -180]]) enemy(g, k, x, z, null, Math.PI).holdFire = true;
      for (const [x, z] of [[-180, -220], [120, -230], [380, -200]]) squadOf(g, x, z, 5, 2);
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
    theatre: 'desert', weather: 'sandstorm', station: 'gunner', support: true,
    setup(g) {
      platoon(g, 150, -520, 0.3);
      g.squad.mode = 'hold'; g.squad.formation = 'line';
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
    theatre: 'desert', weather: 'oilfires', station: 'gunner', support: true,
    setup(g) {
      platoon(g, -350, -720, 0.5);
      for (let k = 0; k < 12; k++) oilWell(g, -250 + rnd() * 1000, 50 + rnd() * 900);
      for (let k = 0; k < 6; k++) {
        const x = -150 + rnd() * 800, z = 150 + rnd() * 700;
        enemy(g, k < 4 ? 'enemyTank' : 'ifv', x, z, [{ x: x + (rnd() - 0.5) * 300, z: z + (rnd() - 0.5) * 300, speed: 0.3 }, { x, z, speed: 0.3 }]);
      }
      for (let k = 0; k < 3; k++) squadOf(g, -100 + rnd() * 700, 200 + rnd() * 600, 5, 2);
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
    theatre: 'mogadishu', station: 'commander', support: true,
    setup(g) {
      const c = FLATS[1];
      platoon(g, c.x - 30, c.z, headTo(c.x, c.z, 520, -380));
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
    theatre: 'mogadishu', station: 'gunner', support: true,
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
    theatre: 'mogadishu', station: 'commander', support: true,
    setup(g) {
      platoon(g, -160, 60, headTo(-160, 60, -420, 220));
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
    theatre: 'balkans', weather: 'overcast', station: 'gunner', support: true,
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
    brief: 'Bosnia, 1996. Escort the aid convoy (four white trucks) up the valley road to the village. Ambushes are likely; the trucks halt when armour is close ahead. Two must get through.',
    theatre: 'balkans', weather: 'overcast', station: 'commander', support: true,
    setup(g) {
      platoon(g, 0, -1010, 0, 2);
      g.road = [[0, -700], [10, -380], [-40, -100], [-170, 120]];
      g.trucks = [];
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
      if (danger !== g.halted) { g.halted = danger; g.say(danger ? 'CONVOY HALTED: ARMOUR AHEAD!' : 'CONVOY MOVING.', 'radio'); }
      alive.forEach((u) => {
        const w = g.road[u.roadI];
        if (!w) { u.dest = null; return; }
        if (dist(u.st, { x: w[0], z: w[1] }) < 18) u.roadI++;
        u.dest = danger ? null : { x: w[0], z: w[1], speed: 0.42 };
        u.aiDrives = true;
      });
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
    theatre: 'balkans', weather: 'overcast', station: 'gunner', support: true, lang: 'sq', // Kosovo
    setup(g) {
      platoon(g, -60, -320, headTo(-60, -320, FLATS[0].x, FLATS[0].z));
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
};

