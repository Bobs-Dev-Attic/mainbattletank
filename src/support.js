// Fire support, called from the COMMANDER station: the battalion's guns ("Steel": ARTY) and air
// support (AIR), a choice of three: a pair of A-10s ("Hawg") that strafe the spot with their 30 mm
// cannon, an F-117 ("Ghost") that drops one laser-guided 2,000 lb bomb from high up, or an AH-64
// Apache ("Longbow") that comes and hovers off the spot for half a minute, killing vehicles with
// Hellfires and infantry with its 30 mm chain gun. The commander lases the spot with his sight (the
// gunner's, from the gunner's seat) and calls it in; the request goes up, the battery lays its guns
// or the aircraft come, and the strike comes down there. The spot is marked on the ground, the
// sights and the PLATOON map until then. The jets need the laser kept on the spot as they come in:
// off it, the pilot loses the spot and goes round, and after two tries he gives up; the F-117's
// bomb needs it on till it lands. The Apache finds its own targets once it's there. Each has to
// reload or rearm before the next call, the aircraft each on their own clock, and one aircraft is
// on task at a time. Missions with fire support say so (support: true).
import * as THREE from 'three';
import { groundHeight, lineOfSight } from './terrain.js';
import { play, hasRecording, voiceRemaining } from './audio.js';
import { AMMO } from './ballistics.js';

// the batteries a mission can give the commander: the 155 mm guns ("Steel", M109 Paladins) and the
// rocket launchers ("Rolling Thunder", M270 MLRS: a dozen rockets in a few seconds over a wide patch)
export const BATTERIES = {
  paladin: { id: 'paladin', name: 'ARTY', long: 'M109 PALADIN', call: 'STEEL', lay: [10, 18], flight: 7, rounds: 6, gap: [0.5, 0.9], spread: 28, radius: 16, dmg: 900, reload: 60 },
  mlrs: { id: 'mlrs', name: 'MLRS', long: 'M270 MLRS', call: 'THUNDER', lay: [14, 22], flight: 10, rounds: 12, gap: [0.12, 0.3], spread: 42, radius: 24, dmg: 900, reload: 110 },
};
const AIR = { goRound: 10, tries: 2, speed: 190 };
/** The aircraft: callsign, how long they take to come, to rearm, and what they bring. */
export const AIRCRAFT = {
  a10: { name: 'A-10', call: 'HAWG', inbound: [16, 26], rearm: 90, laser: true },
  f117: { name: 'F-117', call: 'GHOST', inbound: [24, 34], rearm: 150, laser: true },
  apache: { name: 'AH-64', call: 'LONGBOW', inbound: [20, 30], rearm: 120, laser: false },
};
// the A-10's gun run: impacts walked along its line from short of the spot to past it
const GUN = { rounds: 40, from: -55, to: 25, wide: 4, radius: 4, dmg: 300, dur: 1.4 };
// the F-117's bomb: its fall, its blast, and how far off it lands if the laser leaves the spot
export const BOMB = { fall: 9, radius: 34, dmg: 3600, miss: [30, 70] };
// the Apache: how far off the spot it hovers, how high, how long it stays, what it carries
const HELO = { standoff: 700, side: 90, alt: 35, speed: 70, stay: 30, hellfires: 4, bursts: 12, reach: 160 };
const DANGER_CLOSE = 150; // m from a friendly tank
// strike kills are credited to the battery or the aircraft: they score, but the crew doesn't call them
const BYBAT = Object.fromEntries(Object.entries(BATTERIES).map(([k, b]) => [k, { side: 'blue', name: b.call, support: true }]));
const BY = Object.fromEntries(Object.entries(AIRCRAFT).map(([k, a]) => [k, { side: 'blue', name: a.call, support: true }]));
const FOE = { side: 'red', name: 'ENEMY ARTILLERY', support: true };
const STATE = { ready: 'READY', laying: 'LAYING', flight: 'SHOT', inbound: 'INBOUND', run: 'RUN IN', off: 'OFF TARGET', falling: 'BOMB AWAY', station: 'ON STATION', leave: 'RTB' };
const rand = ([a, b]) => a + Math.random() * (b - a);
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class Support {
  constructor(game) {
    this.game = game;
    this.rings = [];
    this.jet = null;
    this.helo = null;
  }

  /** enabled: false, true (the guns and all three aircraft) or { arty: 'paladin' | 'mlrs' | false
   *  or both, ['paladin', 'mlrs'], each on its own button and clock, air: [the aircraft available],
   *  quick: a factor on the reload and rearm times (the fire support range turns them round fast) }. */
  reset(enabled) {
    const foe = this.foe; // (a mission's setup may have set an enemy battery)
    this.clear();
    this.foe = foe;
    this.enabled = !!enabled;
    const cfg = enabled && enabled !== true ? enabled : {};
    this.bats = (Array.isArray(cfg.arty) ? cfg.arty : [cfg.arty || 'paladin']).map((k) => BATTERIES[k]);
    this.bat = this.bats[0];
    this.hasArty = cfg.arty !== false;
    this.quick = cfg.quick || 1;
    this.allowed = cfg.air || Object.keys(AIRCRAFT);
    this.bs = Object.fromEntries(this.bats.map((b) => [b.id, { state: 'ready' }]));
    this.air = { state: 'ready' };
    this.rearm = { a10: 0, f117: 0, apache: 0 };
    this.queue = [];
    document.getElementById('arty-btn').classList.toggle('hidden', !enabled || !this.hasArty);
    document.getElementById('screen-btn').classList.toggle('hidden', !enabled || !this.hasArty || this.bat.id !== 'paladin');
    const rkt = document.getElementById('rkt-btn');
    if (rkt) rkt.classList.toggle('hidden', !enabled || !this.hasArty || this.bats.length < 2);
    this.last = null;
    document.getElementById('air-btn').classList.toggle('hidden', !enabled || !this.allowed.length);
    for (const k in AIRCRAFT) { const b = document.getElementById(`air-${k}`); if (b) b.classList.toggle('hidden', !this.allowed.includes(k)); }
    this.pick(false);
  }

  /** The first battery's fire mission (most missions have only the one). */
  get arty() { return (this.bs && this.bat && this.bs[this.bat.id]) || { state: 'ready' }; }

  /** Show (or hide) the choice of aircraft by the AIR button. */
  pick(on = !this.picking) {
    this.picking = on && this.enabled && this.allowed.length > 0;
    const el = document.getElementById('air-pick');
    if (el) el.classList.toggle('hidden', !this.picking);
  }

  clear() {
    for (const r of this.rings) this.game.world.scene.remove(r);
    this.rings = [];
    if (this.jet) this.game.world.scene.remove(this.jet.obj);
    this.jet = null;
    if (this.helo) this.game.world.scene.remove(this.helo.obj);
    this.helo = null;
    this.foe = null;
  }

  // ---------------------------------------------------------------------------------------------
  // The calls

  /** A radio line, said in turn once the air is clear (the recording if there is one). */
  line(text, id, delay = 0) { this.queue.push({ text, id, at: this.game.time + delay }); }

  /** Call for fire: kind 'arty' with the battery (type: 'paladin', 'mlrs', or none for the first),
   *  or 'air' with the aircraft (type: 'a10', 'f117', 'apache'). */
  call(kind, type, at, shell = 'he') {
    const g = this.game;
    if (!this.enabled) { g.say('NO FIRE SUPPORT ON THIS RANGE.'); return; }
    this.pick(false);
    const B = kind === 'arty' && type ? this.bats.find((b) => b.id === type) : this.bat;
    if (kind === 'arty' ? !this.hasArty || !B : !this.allowed.includes(type)) { g.say('NOT AVAILABLE ON THIS MISSION.'); return; }
    const S = kind === 'arty' ? this.bs[B.id] : this.air, AC = AIRCRAFT[type];
    if (kind === 'arty' && S.state === 'reload') { this.line(`${B.call}: ${B.id === 'mlrs' ? 'LAUNCHER RELOADING' : 'GUNS RELOADING'}. WAIT ONE. (${mmss(S.t)})`, B.id === 'paladin' ? 'vo_arty_wait' : 'vo_mlrs_wait'); return; }
    if (kind === 'air' && this.rearm[type] > 0) { this.line(`${AC.call}: REARMING. NO AIR AVAILABLE. WAIT ONE. (${mmss(this.rearm[type])})`, 'vo_air_wait'); return; }
    if (S.state !== 'ready') { g.say(kind === 'arty' ? 'FIRE MISSION ALREADY UNDER WAY.' : `${AIRCRAFT[S.type].call} IS ALREADY ON TASK.`); return; }
    // from the map the target is a grid reference, not lased: it lands a little wide, and needs no laser held on it
    let spot = at ? { x: at.x + (Math.random() - 0.5) * 50, z: at.z + (Math.random() - 0.5) * 50, map: true } : this.laserSpot();
    if (spot && at) spot.y = groundHeight(spot.x, spot.z);
    if (!at) play('laser', { vol: 0.5 });
    // no return, but a target was fired on a moment ago: repeat it, adjusted a little
    if (!spot && kind === 'arty' && this.last && g.time - this.last.t < 180) {
      const l = this.last;
      spot = { x: l.x + (Math.random() - 0.5) * 30, z: l.z + (Math.random() - 0.5) * 30, map: true };
      spot.y = groundHeight(spot.x, spot.z);
      this.line(`${B.call}, RED ONE. REPEAT, ADJUST FIRE, DROP TWENTY, OVER.`, null);
      at = true; // (no laser on this one)
    }
    if (!spot) { g.say('NO LASER RETURN.'); return; }
    if (at !== true) this.line(at ? 'TARGET MARKED ON THE MAP.' : 'LASING. TARGET MARKED.', at ? null : 'vo_laser_on');
    if (kind === 'arty') {
      const plain = B.id === 'paladin';
      this.line(`${B.call}, RED ONE. FIRE MISSION, TARGET MARKED BY LASER, OVER.`, plain ? 'vo_arty_request' : 'vo_mlrs_request');
      this.line(`RED ONE, ${B.call}. FIRE MISSION, COPY. STAND BY.`, plain ? 'vo_arty_ack' : 'vo_mlrs_ack', 1.2);
      this.last = { x: spot.x, z: spot.z, t: g.time };
      if (shell === 'smoke') this.line('STEEL, RED ONE. SCREEN, SMOKE IN EFFECT, OVER.', null);
      this.bs[B.id] = { state: 'laying', shell, t: rand(B.lay), spot, kills: this.kills(), ring: this.mark(spot, B.spread + B.radius, shell === 'smoke' ? '#cfd8dc' : '#ff6a2a', shell === 'smoke' ? 'SMOKE' : B.name) };
    } else {
      if (type === 'a10') {
        this.line('HAWG, RED ONE. REQUEST AIR STRIKE, TARGET MARKED BY LASER, OVER.', 'vo_air_request');
        this.line('RED ONE, HAWG TWO-ONE. COPY, INBOUND, ONE MINUTE.', 'vo_air_ack', 1.2);
      } else if (type === 'f117') {
        this.line('GHOST, RED ONE. REQUEST PRECISION STRIKE, TARGET MARKED BY LASER, OVER.', 'vo_f117_request');
        this.line('RED ONE, GHOST ONE-SEVEN. COPY. KEEP YOUR LASER ON IT.', 'vo_f117_ack', 1.2);
      } else {
        this.line('LONGBOW, RED ONE. REQUEST CLOSE AIR SUPPORT AT MY LASER SPOT, OVER.', 'vo_apache_request');
        this.line('RED ONE, LONGBOW SIX. COPY, ON OUR WAY.', 'vo_apache_ack', 1.2);
      }
      const r = type === 'a10' ? -GUN.from : type === 'f117' ? BOMB.radius : HELO.reach;
      this.air = { type, state: 'inbound', t: rand(AC.inbound), spot, tries: 0, kills: this.kills(), ring: this.mark(spot, r, '#ffd24a', AC.name) };
      if (type === 'apache') this.launchHelo(spot, this.air.t);
    }
    if (shell !== 'smoke' && this.dangerClose(spot)) this.line('DANGER CLOSE! BUTTON UP!', 'vo_danger_close');
  }

  /** Where the laser strikes: from the commander's sight at his station, else the gunner's. */
  laserSpot() {
    const g = this.game, P = g.player, c = g.crew;
    if (!P.alive) return null;
    let o, d;
    if (c.station === 'commander') {
      const e = P.model.crowsEye; e.updateWorldMatrix(true, false);
      o = new THREE.Vector3().setFromMatrixPosition(e.matrixWorld);
      d = new THREE.Vector3(Math.sin(c.crowsYaw) * Math.cos(c.crowsPitch), Math.sin(c.crowsPitch), Math.cos(c.crowsYaw) * Math.cos(c.crowsPitch));
    } else ({ o, d } = g.sightRay());
    const r = g.rangeAlong(o, d);
    if (!r.range) return null;
    const x = o.x + d.x * r.range, z = o.z + d.z * r.range;
    return { x, z, y: groundHeight(x, z) };
  }

  /** Is the laser still on the spot (within a few metres, more at long range)? */
  held(spot) {
    if (spot.map) return true;
    const p = this.laserSpot();
    if (!p) return false;
    const P = this.game.player.st;
    return Math.hypot(p.x - spot.x, p.z - spot.z) < Math.max(20, Math.hypot(spot.x - P.x, spot.z - P.z) * 0.03);
  }

  dangerClose(spot) {
    return this.game.units.some((u) => u.alive && u.side === 'blue' && Math.hypot(u.st.x - spot.x, u.st.z - spot.z) < DANGER_CLOSE);
  }

  kills() { const k = this.game.kills; return k.enemyTank + k.ifv + k.truck + k.soldier; }

  /** For the picker: each aircraft's state. */
  airLabel(type) {
    if (this.air.state !== 'ready' && this.air.type === type) return STATE[this.air.state];
    return this.rearm[type] > 0 ? mmss(this.rearm[type]) : 'READY';
  }

  // ---------------------------------------------------------------------------------------------
  // The frame

  update(dt) {
    const g = this.game;
    if (!this.enabled) return;
    // the radio: one line at a time, when nobody else is talking
    const q = this.queue[0];
    if (q && g.time >= q.at && voiceRemaining() < 0.05) {
      this.queue.shift();
      g.say(q.text, hasRecording(q.id) ? q.id : 'radio');
    }
    this.updateArty(dt);
    for (const k in this.rearm) {
      if (this.rearm[k] <= 0) continue;
      this.rearm[k] -= dt;
      // back on station once rearmed
      if (this.rearm[k] <= 0) this.line(`${AIRCRAFT[k].call} BACK ON STATION, READY FOR TASKING.`, k === 'a10' ? 'vo_air_ready' : `vo_${k}_ready`);
    }
    this.updateAir(dt);
    this.updateJet(dt);
    this.updateHelo(dt);
    this.updateFoe(dt);
    for (const r of this.rings) r.material.opacity = 0.35 + 0.25 * Math.sin(g.time * 5);
    const A = this.air;
    for (const B of this.bats) { const S = this.bs[B.id]; g.hud.set(B === this.bat ? 'arty-btn' : 'rkt-btn', `${B.name}<small>${S.state === 'reload' ? mmss(S.t) : STATE[S.state]}</small>`); }
    g.hud.set('air-btn', `AIR<small>${A.state !== 'ready' ? `${AIRCRAFT[A.type].name} ${STATE[A.state]}` : this.picking ? 'CHOOSE' : this.allowed.some((k) => this.rearm[k] <= 0) ? 'READY' : mmss(Math.min(...this.allowed.map((k) => this.rearm[k])))}</small>`);
    if (this.picking) for (const k of this.allowed) g.hud.set(`air-${k}`, `${AIRCRAFT[k].name}<small>${this.airLabel(k)}</small>`);
  }

  updateArty(dt) { for (const B of this.bats) this.updateBattery(B, dt); }

  updateBattery(B, dt) {
    const A = this.bs[B.id], plain = B.id === 'paladin', g = this.game;
    if (A.state === 'ready') return;
    A.t -= dt;
    if (A.state === 'laying' && A.t <= 0) {
      // the battery fires: the guns far off behind us, and the shells' time of flight
      this.line(plain ? 'SHOT, OVER.' : 'ROCKETS AWAY, OVER.', plain ? 'vo_arty_shot' : 'vo_mlrs_shot');
      if (plain) for (let i = 0; i < 3; i++) setTimeout(() => this.game.running && play('main_gun_distant', { vol: 0.45, rate: 0.8 }), i * 450);
      else play('mlrs_launch', { vol: 0.55 });
      A.state = 'flight'; A.t = B.flight;
      let t = B.flight;
      A.shells = [];
      for (let i = 0; i < B.rounds; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * B.spread;
        A.shells.push({ t, x: A.spot.x + Math.cos(a) * r, z: A.spot.z + Math.sin(a) * r });
        t += rand(B.gap);
      }
      A.splash = false;
    } else if (A.state === 'flight') {
      // "splash" five seconds before the first lands
      if (!A.splash && A.t <= 5) { A.splash = true; this.line('SPLASH, OVER.', 'vo_arty_splash'); }
      for (const s of A.shells) {
        s.t -= dt;
        if (!s.whistle && s.t <= 1.4 && (plain || Math.random() < 0.3)) { s.whistle = true; play('shell_incoming', { at: { x: s.x, y: groundHeight(s.x, s.z) + 20, z: s.z }, ref: 80 }); }
        if (!s.done && s.t <= 0 && A.shell === 'smoke') { s.done = true; g.smoke.burst(s.x, s.z); }
        if (!s.done && s.t <= 0) { s.done = true; this.impact(s.x, s.z, B.radius, B.dmg, plain ? 1.6 : 1.3, BYBAT[B.id]); }
      }
      if (A.shells.every((s) => s.done)) {
        this.line('ROUNDS COMPLETE, OVER.', 'vo_arty_complete', 1);
        if (this.kills() > A.kills) this.line('GOOD EFFECT ON TARGET. END OF MISSION.', 'vo_arty_effect');
        this.unmark(A.ring);
        this.bs[B.id] = { state: 'reload', t: B.reload * this.quick };
      }
    } else if (A.state === 'reload' && A.t <= 0) {
      this.bs[B.id] = { state: 'ready' };
      this.line(`${B.call} IS READY FOR YOUR FIRE MISSION.`, plain ? 'vo_arty_ready' : 'vo_mlrs_ready');
    }
  }

  updateAir(dt) {
    const A = this.air, g = this.game;
    if (A.state === 'ready') return;
    const AC = AIRCRAFT[A.type], C = AC.call;
    A.t -= dt;
    if (A.state === 'inbound' && A.t <= 0) {
      if (A.type === 'apache') {
        // the Apache is there: it finds its own targets round the spot
        this.line('LONGBOW ON STATION. ENGAGING.', 'vo_apache_on_station');
        A.state = 'station'; A.t = HELO.stay;
        return;
      }
      // the pilot looks for the laser spot on his way in
      if (g.player.alive && this.held(A.spot)) {
        this.line('SPOT. CAPTURED.', 'vo_air_spot');
        this.line('CLEARED HOT!', 'vo_air_cleared');
        if (A.type === 'a10') { A.state = 'run'; A.t = 6; A.rolled = false; this.launchJet(A.spot, A.t, 'a10'); }
        else { A.state = 'falling'; A.t = BOMB.fall; A.fall = BOMB.fall; A.aim = null; this.line('BOMB AWAY. NINE SECONDS.', 'vo_f117_away'); this.launchJet(A.spot, 3, 'f117'); }
      } else if (++A.tries > AIR.tries) {
        this.line(`${C}: NO SPOT. ABORTING, OUT.`);
        this.done(AC.rearm / 2);
      } else {
        this.line('LOST THE SPOT! KEEP YOUR LASER ON!', 'vo_air_lost_spot');
        A.t = AIR.goRound;
      }
    } else if (A.state === 'run') {
      // the A-10: its gun walks a line of 30 mm through the spot as it comes over
      if (!A.rolled && A.t <= 3) { A.rolled = true; this.line('ROLLING IN. GUNS, GUNS, GUNS.', 'vo_a10_guns'); }
      if (A.t <= GUN.dur + 0.3 && !A.gun) {
        A.gun = { n: 0, t: 0 };
        const J = this.jet;
        if (J) play('gau8', { at: J.obj.position, ref: 400, near: true });
      }
      if (A.gun) {
        A.gun.t += dt;
        const want = Math.min(GUN.rounds, Math.floor((A.gun.t / GUN.dur) * GUN.rounds));
        const J = this.jet, dx = J ? J.dx : 0, dz = J ? J.dz : 1;
        for (; A.gun.n < want; A.gun.n++) {
          const k = A.gun.n / (GUN.rounds - 1), along = GUN.from + (GUN.to - GUN.from) * k, across = (Math.random() - 0.5) * 2 * GUN.wide;
          this.gunHit(A.spot.x + dx * along - dz * across, A.spot.z + dz * along + dx * across, BY.a10);
        }
      }
      if (A.t <= 0) { A.state = 'off'; A.t = 3; }
    } else if (A.state === 'falling') {
      // the bomb: the laser has to stay on the spot till it lands, or it goes long
      if (!A.whistle && A.t <= 2) { A.whistle = true; play('shell_incoming', { at: { x: A.spot.x, y: A.spot.y + 30, z: A.spot.z }, ref: 120, rate: 0.7 }); }
      // where it's headed: the spot, or, once the laser's off it, somewhere off it (the bomb cam
      // sees it drift)
      if (!A.lost && A.t > 0.5 && (!g.player.alive || !this.held(A.spot))) {
        A.lost = true;
        const a = Math.random() * Math.PI * 2, r = rand(BOMB.miss);
        A.aim = { x: A.spot.x + Math.cos(a) * r, z: A.spot.z + Math.sin(a) * r };
      }
      if (A.t <= 0) {
        const { x, z } = A.aim || A.spot;
        if (A.lost) this.line('YOU LOST THE SPOT! BOMB WENT LONG!');
        this.impact(x, z, BOMB.radius, BOMB.dmg, 4.2, BY.f117);
        A.state = 'off'; A.t = 3;
      }
    } else if (A.state === 'station') {
      if (A.t <= 0 || !this.helo || this.helo.out) {
        this.line(this.helo && this.helo.out ? 'LONGBOW IS WINCHESTER. RETURNING TO REARM.' : 'LONGBOW: BINGO FUEL. HEADING HOME.', 'vo_apache_off');
        if (this.helo) this.helo.leave = true;
        this.done(AC.rearm);
      }
    } else if (A.state === 'off' && A.t <= 0) {
      if (this.kills() > A.kills) this.line('OFF TARGET, GOOD HITS.', A.type === 'a10' ? 'vo_air_off' : 'vo_f117_off');
      else this.line(`${C}: OFF TARGET.`);
      this.done(AC.rearm);
    }
  }

  /** The aircraft on task is done: it goes to rearm, and AIR is free for another. */
  done(rearm) {
    const A = this.air;
    this.unmark(A.ring);
    this.rearm[A.type] = rearm * this.quick;
    this.air = { state: 'ready' };
  }

  /** One of the A-10's 30 mm rounds lands: a spurt of dust and fire, deadly to whatever it hits. */
  gunHit(x, z, by) {
    const g = this.game;
    const P = new THREE.Vector3(x, groundHeight(x, z) + 0.2, z);
    g.effects.explosion(P, 0.3);
    g.effects.dust(x, P.y, z, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 1.2);
    g.suppress(P, 14, 2, 'blue');
    g.blast(P, GUN.radius, GUN.dmg, by);
  }

  /** An enemy battery somewhere out of sight shells our tanks every minute or two. It can only be
   *  stopped by calling our own guns down on it: the radar gives its grid after the first
   *  barrage, and it shows on the PLATOON map. */
  setBattery(x, z) { this.foe = { x, z, alive: true, located: false, next: 50 + Math.random() * 40, volley: null }; }

  updateFoe(dt) {
    const F = this.foe, g = this.game;
    if (!F || !F.alive || !g.player.alive) return;
    if (!F.volley) {
      F.next -= dt;
      if (F.next > 0) return;
      const P = g.player.st, a = Math.random() * Math.PI * 2, r = Math.random() * 60;
      F.volley = { t: 9, shells: Array.from({ length: 5 }, (_, i) => ({ t: 9 + i * 0.9, x: P.x + Math.cos(a) * r + (Math.random() - 0.5) * 40, z: P.z + Math.sin(a) * r + (Math.random() - 0.5) * 40 })) };
      g.radioCall('INCOMING! ENEMY ARTILLERY! GET OUT OF HERE!', 'vo_enemy_arty');
      play('shell_incoming', { vol: 0.9 });
      return;
    }
    const V = F.volley;
    V.t -= dt;
    for (const s of V.shells) {
      s.t -= dt;
      if (!s.done && s.t <= 0) { s.done = true; this.impact(s.x, s.z, 14, 600, 1.5, FOE); }
    }
    if (V.shells.every((s) => s.done)) {
      F.volley = null; F.next = 70 + Math.random() * 60;
      if (!F.located) { F.located = true; this.line(`COUNTER-BATTERY RADAR: ENEMY GUNS LOCATED, MARKED ON YOUR MAP. CALL FIRE ON THEM!`, null); }
    }
  }

  /** A shell or a bomb lands. */
  impact(x, z, r, dmg, size, by) {
    const g = this.game;
    const F = this.foe;
    if (F && F.alive && by && by.side === 'blue' && Math.hypot(F.x - x, F.z - z) < 60 + r) {
      F.alive = false;
      this.line('COUNTER-BATTERY: EFFECTIVE. THE ENEMY GUNS ARE SILENT.', null, 2);
      g.score += 300;
      for (let k = 0; k < 3; k++) g.effects.explosion(new THREE.Vector3(F.x + (Math.random() - 0.5) * 30, groundHeight(F.x, F.z) + 0.3, F.z + (Math.random() - 0.5) * 30), 1.2);
    }
    const P = new THREE.Vector3(x, groundHeight(x, z) + 0.3, z);
    g.effects.explosion(P, size);
    g.holes.dig(x, z, size * 3.2 + (size >= 4 ? 4 : 0)); // a crater: rim radius 5 m for a shell, 17 for the bomb
    play(size >= 4 ? 'bomb_blast' : size > 2 ? 'explosion_big' : 'explosion_small', { at: P, ref: size > 2 ? 120 : 60 });
    g.nearby(P, size > 2 ? 260 : 150, size > 2 ? 120 : 60);
    g.suppress(P, r * 2.5, 3, 'blue');
    g.blast(P, r, dmg, by);
  }

  // ---------------------------------------------------------------------------------------------
  // What's seen: the marks, and the jet

  mark(spot, r, color, label) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(spot.x, spot.y + 0.6, spot.z);
    m.renderOrder = 5;
    m.userData = { x: spot.x, z: spot.z, y: spot.y, r, color, label };
    this.game.world.scene.add(m);
    this.rings.push(m);
    return m;
  }

  unmark(m) {
    if (!m) return;
    this.game.world.scene.remove(m);
    m.geometry.dispose(); m.material.dispose();
    this.rings = this.rings.filter((r) => r !== m);
  }

  /** For the sights' cues and the platoon map. */
  /** The spots of strikes under way, for the platoon map: { x, z, label }. */
  targets() {
    const out = [];
    if (this.enabled) for (const B of this.bats) { const S = this.bs[B.id]; if (S.spot && S.state !== 'ready' && S.state !== 'reload') out.push({ x: S.spot.x, z: S.spot.z, label: `${B.name} · ${STATE[S.state] || S.state}`, color: '#ff6a2a' }); }
    if (this.enabled && this.air && this.air.spot && this.air.state !== 'ready') out.push({ x: this.air.spot.x, z: this.air.spot.z, label: `${AIRCRAFT[this.air.type].name} · ${STATE[this.air.state] || this.air.state}`, color: '#ffd24a' });
    if (this.foe && this.foe.alive && this.foe.located) out.push({ x: this.foe.x, z: this.foe.z, label: 'ENEMY BATTERY', color: '#ff3a3a' });
    return out;
  }

  marks() {
    return this.rings.map((m) => ({ x: m.userData.x, y: m.userData.y + 4, z: m.userData.z, r: m.userData.r, color: m.userData.color, label: m.userData.label }));
  }

  /** A jet comes in from behind our tank, over the spot at the end of t, and climbs away: the A-10
   *  low, the F-117 high up, black, and hardly heard. */
  launchJet(spot, t, type) {
    const g = this.game, P = g.player.st;
    let dx = spot.x - P.x, dz = spot.z - P.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (this.jet) g.world.scene.remove(this.jet.obj);
    const obj = type === 'f117' ? stealthModel() : jetModel();
    obj.rotation.order = 'YXZ';
    obj.rotation.y = Math.atan2(dx, dz);
    g.world.scene.add(obj);
    this.jet = { obj, spot, dx, dz, t: -t, life: 14, high: type === 'f117' ? 900 : 0, type };
    if (type === 'a10') play('jet_pass', { at: { x: spot.x, y: spot.y + 150, z: spot.z }, ref: 400, near: true });
  }

  updateJet(dt) {
    const J = this.jet;
    if (!J) return;
    J.t += dt;
    if (J.t > J.life) { this.game.world.scene.remove(J.obj); this.jet = null; return; }
    // along the run: over the spot at t = 0, diving in before and climbing out after (or, high up,
    // straight and level)
    const s = J.t * AIR.speed;
    const y = J.high ? J.spot.y + J.high : J.spot.y + 140 + (J.t < 0 ? -J.t * 25 : J.t * J.t * 6);
    J.obj.position.set(J.spot.x + J.dx * s, y, J.spot.z + J.dz * s);
    J.obj.rotation.x = J.high ? 0 : J.t < 0 ? 0.12 : -Math.min(0.5, J.t * 0.12);
  }

  // ---------------------------------------------------------------------------------------------
  // The Apache

  /** It comes up from behind our lines to a hover off the spot, arriving at the end of t. */
  launchHelo(spot, t) {
    const g = this.game, P = g.player.st;
    let dx = spot.x - P.x, dz = spot.z - P.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    // hover short of the spot (no further back than our tank) and off to one side
    const back = Math.min(HELO.standoff, Math.max(150, l - 50)), sd = Math.random() < 0.5 ? -1 : 1;
    const hx = spot.x - dx * back - dz * HELO.side * sd, hz = spot.z - dz * back + dx * HELO.side * sd;
    const run = HELO.speed * t;
    if (this.helo) g.world.scene.remove(this.helo.obj);
    const { obj, rotor, tail } = heloModel();
    obj.rotation.order = 'YXZ';
    g.world.scene.add(obj);
    this.helo = { obj, rotor, tail, spot, hx, hz, sx: hx - dx * run, sz: hz - dz * run, dx, dz, t: -t, dur: t, hellfires: HELO.hellfires, bursts: HELO.bursts, fireT: 2, burst: 0, target: null, leave: false, out: false, soundT: 0 };
    this.helo.obj.position.set(this.helo.sx, this.altAt(this.helo.sx, this.helo.sz), this.helo.sz);
  }

  /** How high it flies over (x, z): clear of the ground beneath and just ahead. */
  altAt(x, z) {
    let h = groundHeight(x, z);
    for (const [ox, oz] of [[30, 0], [-30, 0], [0, 30], [0, -30]]) h = Math.max(h, groundHeight(x + ox, z + oz));
    return h + HELO.alt;
  }

  updateHelo(dt) {
    const H = this.helo, g = this.game;
    if (!H) return;
    H.t += dt;
    const o = H.obj.position;
    H.rotor.rotation.y += dt * 28; H.tail.rotation.x += dt * 60;
    // the beat of its rotors, heard from a way off
    H.soundT -= dt;
    if (H.soundT <= 0) { H.soundT = 3.6; play('heli_rotor', { at: o, ref: 120 }); }
    if (H.leave) {
      // back the way it came, climbing, and gone
      H.leaveT = (H.leaveT || 0) + dt;
      o.x -= H.dx * HELO.speed * dt; o.z -= H.dz * HELO.speed * dt; o.y += dt * 6;
      H.obj.rotation.y = Math.atan2(-H.dx, -H.dz); H.obj.rotation.x = 0.15;
      if (H.leaveT > 18) { g.world.scene.remove(H.obj); this.helo = null; }
      return;
    }
    if (H.t < 0) {
      // inbound, nose down
      const k = 1 + H.t / H.dur;
      const x = H.sx + (H.hx - H.sx) * k, z = H.sz + (H.hz - H.sz) * k;
      o.set(x, o.y + (this.altAt(x, z) - o.y) * Math.min(1, dt * 2), z);
      H.obj.rotation.y = Math.atan2(H.dx, H.dz); H.obj.rotation.x = 0.15 * Math.min(1, -H.t / 3);
      return;
    }
    // on station: a hover, turning to its target
    o.y += (this.altAt(H.hx, H.hz) + Math.sin(H.t * 0.8) * 1.2 - o.y) * Math.min(1, dt * 2);
    o.x += (H.hx - o.x) * Math.min(1, dt); o.z += (H.hz - o.z) * Math.min(1, dt);
    H.obj.rotation.x *= 1 - Math.min(1, dt * 2);
    const t = H.target;
    if (t) {
      const tx = t.st ? t.st.x : t.x, tz = t.st ? t.st.z : t.z, want = Math.atan2(tx - o.x, tz - o.z);
      const d = Math.atan2(Math.sin(want - H.obj.rotation.y), Math.cos(want - H.obj.rotation.y));
      H.obj.rotation.y += Math.max(-dt * 1.2, Math.min(dt * 1.2, d));
    }
    if (this.air.type !== 'apache' || this.air.state !== 'station') return;
    H.fireT -= dt;
    if (H.burst > 0) {
      // the chain gun's burst
      H.burstT -= dt;
      if (H.burstT <= 0) {
        H.burstT = 1 / AMMO.m230.rof; H.burst--;
        if (t && t.alive) this.heloShoot(H, t, 'm230', 0.006);
        if (H.burst === 0) H.fireT = 1.5;
      }
      return;
    }
    if (H.fireT > 0) return;
    // the next target: armour first, then the infantry, round the spot and in sight
    H.target = this.heloTarget(H);
    if (!H.target) { H.fireT = 1; if (!H.hellfires && !H.bursts) H.out = true; return; }
    if (H.target.st) {
      if (H.hellfires > 0) {
        H.hellfires--; H.fireT = 3.5;
        this.heloShoot(H, H.target, 'hellfire', 0);
        this.line('RIFLE.', 'vo_apache_rifle');
        play('atgm_launch', { at: o, ref: 80 });
      } else if (H.bursts > 0) { H.bursts--; H.burst = 15; H.burstT = 0; }
    } else if (H.bursts > 0) { H.bursts--; H.burst = 12; H.burstT = 0; }
    if (!H.hellfires && !H.bursts && H.burst === 0) H.out = true;
  }

  /** The Apache's next target near the spot that it can see: a vehicle while it has Hellfires, else
   *  infantry, closest to the spot first. */
  heloTarget(H) {
    const g = this.game, o = H.obj.position, S = H.spot;
    const seen = (x, y, z) => lineOfSight(o.x, o.y - 1, o.z, x, y, z);
    let best = null, bd = HELO.reach;
    const wantArmour = H.hellfires > 0 || H.bursts > 0;
    if (wantArmour) for (const u of g.units) {
      if (!u.alive || u.side !== 'red') continue;
      const d = Math.hypot(u.st.x - S.x, u.st.z - S.z);
      if (d < bd && seen(u.st.x, u.st.y + 1.5, u.st.z)) { best = u; bd = d; }
    }
    if (best && (H.hellfires > 0 || best.kind === 'truck' || best.kind === 'ifv')) return best;
    if (H.bursts <= 0) return null;
    bd = HELO.reach;
    let man = null;
    for (const s of g.soldiers) {
      if (!s.alive || s.side !== 'red') continue;
      const d = Math.hypot(s.x - S.x, s.z - S.z);
      if (d < bd && seen(s.x, s.y + 1, s.z)) { man = s; bd = d; }
    }
    return man || best;
  }

  /** A Hellfire or a round of 30 mm from the Apache at t, led for its motion. */
  heloShoot(H, t, key, spread) {
    const o = H.obj.position, a = AMMO[key];
    const p = new THREE.Vector3(o.x, o.y - 1.6, o.z);
    let tx = t.st ? t.st.x : t.cx, ty = t.st ? t.st.y + t.spec.height * 0.5 : t.cy, tz = t.st ? t.st.z : t.cz;
    if (t.st) {
      const tof = Math.hypot(tx - p.x, ty - p.y, tz - p.z) / a.v0;
      tx += Math.sin(t.st.heading) * t.st.speed * tof; tz += Math.cos(t.st.heading) * t.st.speed * tof;
    }
    const d = Math.hypot(tx - p.x, tz - p.z);
    // the cannon's rounds drop: aim a little high for them
    if (key === 'm230') ty += 0.5 * 9.81 * (d / a.v0) ** 2;
    const dir = new THREE.Vector3(tx - p.x, ty - p.y, tz - p.z).normalize();
    this.game.combat.fire(BY.apache, key, p, dir, spread);
    this.game.effects.smallFlash(p, dir);
    if (key === 'm230') play('m230_shot', { at: p, ref: 60, vol: 0.7 });
  }
}

/** A plain grey A-10 shape: fuselage, straight wings, twin tail fins and engine pods. */
function jetModel() {
  const mat = new THREE.MeshLambertMaterial({ color: '#7c8288' });
  const g = new THREE.Group();
  const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); };
  box(1.4, 1.5, 16, 0, 0, 0); // fuselage
  box(17.5, 0.3, 2.6, 0, -0.3, 1); // wings
  box(1.2, 1.2, 3.2, -1.4, 0.9, -3.5); box(1.2, 1.2, 3.2, 1.4, 0.9, -3.5); // engines
  box(5.5, 0.25, 1.8, 0, 0.9, -7); // tailplane
  box(0.25, 2.4, 1.6, -2.6, 1.8, -7); box(0.25, 2.4, 1.6, 2.6, 1.8, -7); // fins
  g.scale.setScalar(1.2);
  return g;
}

/** The F-117: a flat black arrowhead of facets, its V tail. */
function stealthModel() {
  const mat = new THREE.MeshLambertMaterial({ color: '#16171a', flatShading: true });
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(7, 20, 4), mat);
  body.rotation.x = Math.PI / 2; body.rotation.y = Math.PI / 4; body.scale.set(1, 1, 0.18);
  g.add(body);
  for (const s of [1, -1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 2.4), mat);
    fin.position.set(s * 1.6, 1.4, -8); fin.rotation.z = s * 0.7;
    g.add(fin);
  }
  return g;
}

/** The AH-64: its body and the cockpit's stepped canopy, the tail boom, stub wings with Hellfire
 *  rails and rocket pods, the chin gun, and the rotors (which turn). Olive drab. */
function heloModel() {
  const mat = new THREE.MeshLambertMaterial({ color: '#3b4233' }), dark = new THREE.MeshLambertMaterial({ color: '#1e2119' });
  const glass = new THREE.MeshLambertMaterial({ color: '#4a5a60' });
  const obj = new THREE.Group();
  const box = (w, h, d, x, y, z, m = mat, p = obj) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); p.add(b); return b; };
  box(1.3, 1.7, 6.5, 0, 0, 0.6); // fuselage
  box(1.0, 0.8, 2.6, 0, 1.0, 2.2, glass); // the canopy
  box(0.9, 0.9, 1.5, 0, -0.2, 4.4); // the nose and its sensors
  box(0.6, 0.6, 0.6, 0, -0.5, 5.2, dark);
  box(0.5, 0.7, 7.5, 0, 0.3, -5.8); // the tail boom
  box(0.15, 2.2, 1.1, 0, 1.3, -9.4); // the fin
  box(3.2, 0.12, 0.8, 0, 0.1, -9.0); // the tailplane
  box(4.8, 0.15, 1.0, 0, -0.1, 0.8); // the stub wings
  for (const s of [1, -1]) {
    box(0.45, 0.45, 1.6, s * 2.0, -0.45, 0.9, dark); // rails and pods
    box(0.45, 0.45, 1.6, s * 1.4, -0.45, 0.9, dark);
    box(0.7, 0.7, 2.0, s * 0.85, 0.8, -0.3); // the engines
  }
  box(0.1, 0.1, 1.2, 0, -1.0, 3.6, dark); // the chin gun
  box(0.3, 0.9, 0.3, 0, 1.2, 0.5, dark); // the mast
  const rotor = new THREE.Group(); rotor.position.set(0, 1.75, 0.5); obj.add(rotor);
  box(14.6, 0.06, 0.55, 0, 0, 0, dark, rotor); box(0.55, 0.06, 14.6, 0, 0, 0, dark, rotor);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(7.3, 24), new THREE.MeshBasicMaterial({ color: '#222', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; rotor.add(disc);
  const tail = new THREE.Group(); tail.position.set(0.3, 1.5, -9.4); obj.add(tail);
  box(0.05, 2.8, 0.3, 0, 0, 0, dark, tail); box(0.05, 0.3, 2.8, 0, 0, 0, dark, tail);
  return { obj, rotor, tail };
}
