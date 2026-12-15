// Fire support, called from the COMMANDER station: the battalion's guns ("Steel": ARTY) and a pair
// of A-10s ("Hawg": AIR). The commander lases the spot with his sight (the gunner's, from the
// gunner's seat) and calls it in; the request goes up, the battery lays its guns or the jets come
// round, and the shells or the bomb come down there. The spot is marked on the ground, the sights
// and the PLATOON map until then. The jets need the laser kept on the spot as they come in: off it,
// the pilot loses the spot and goes round, and after two tries he gives up. Each has to reload or
// rearm before the next call. Missions with fire support say so (support: true).
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { play, hasRecording, voiceRemaining } from './audio.js';

const ARTY = { lay: [10, 18], flight: 7, rounds: 6, gap: [0.5, 0.9], spread: 28, radius: 16, dmg: 900, reload: 60 };
const AIR = { inbound: [16, 26], radius: 26, dmg: 2400, rearm: 90, goRound: 10, tries: 2, speed: 190 };
const DANGER_CLOSE = 150; // m from a friendly tank
// strike kills are credited to the battery or the jets: they score, but the crew doesn't call them
const STEEL = { side: 'blue', name: 'STEEL', support: true };
const HAWG = { side: 'blue', name: 'HAWG', support: true };
const STATE = { ready: 'READY', laying: 'LAYING', flight: 'SHOT', inbound: 'INBOUND', run: 'RUN IN', off: 'OFF TARGET' };
const rand = ([a, b]) => a + Math.random() * (b - a);
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class Support {
  constructor(game) {
    this.game = game;
    this.rings = [];
    this.jet = null;
  }

  reset(enabled) {
    this.clear();
    this.enabled = enabled;
    this.arty = { state: 'ready' };
    this.air = { state: 'ready' };
    this.queue = [];
    for (const id of ['arty-btn', 'air-btn']) document.getElementById(id).classList.toggle('hidden', !enabled);
  }

  clear() {
    for (const r of this.rings) this.game.world.scene.remove(r);
    this.rings = [];
    if (this.jet) this.game.world.scene.remove(this.jet.obj);
    this.jet = null;
  }

  // ---------------------------------------------------------------------------------------------
  // The calls

  /** A radio line, said in turn once the air is clear (the recording if there is one). */
  line(text, id, delay = 0) { this.queue.push({ text, id, at: this.game.time + delay }); }

  call(kind) {
    const g = this.game;
    if (!this.enabled) { g.say('NO FIRE SUPPORT ON THIS RANGE.'); return; }
    const S = kind === 'arty' ? this.arty : this.air;
    if (S.state === 'reload') {
      if (kind === 'arty') this.line(`STEEL: GUNS RELOADING. WAIT ONE. (${mmss(S.t)})`, 'vo_arty_wait');
      else this.line(`HAWG: NO AIR AVAILABLE. WAIT ONE. (${mmss(S.t)})`, 'vo_air_wait');
      return;
    }
    if (S.state !== 'ready') { g.say(kind === 'arty' ? 'FIRE MISSION ALREADY UNDER WAY.' : 'HAWG IS ALREADY INBOUND.'); return; }
    const spot = this.laserSpot();
    play('laser', { vol: 0.5 });
    if (!spot) { g.say('NO LASER RETURN.'); return; }
    this.line('LASING. TARGET MARKED.', 'vo_laser_on');
    if (kind === 'arty') {
      this.line('STEEL, RED ONE. FIRE MISSION, TARGET MARKED BY LASER, OVER.', 'vo_arty_request');
      this.line('RED ONE, STEEL. FIRE MISSION, COPY. STAND BY.', 'vo_arty_ack', 1.2);
      this.arty = { state: 'laying', t: rand(ARTY.lay), spot, kills: this.kills(), ring: this.mark(spot, ARTY.spread + ARTY.radius, '#ff6a2a') };
    } else {
      this.line('HAWG, RED ONE. REQUEST AIR STRIKE, TARGET MARKED BY LASER, OVER.', 'vo_air_request');
      this.line('RED ONE, HAWG TWO-ONE. COPY, INBOUND, ONE MINUTE.', 'vo_air_ack', 1.2);
      this.air = { state: 'inbound', t: rand(AIR.inbound), spot, tries: 0, kills: this.kills(), ring: this.mark(spot, AIR.radius, '#ffd24a') };
    }
    if (this.dangerClose(spot)) this.line('DANGER CLOSE! BUTTON UP!', 'vo_danger_close');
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
    const p = this.laserSpot();
    if (!p) return false;
    const P = this.game.player.st;
    return Math.hypot(p.x - spot.x, p.z - spot.z) < Math.max(20, Math.hypot(spot.x - P.x, spot.z - P.z) * 0.03);
  }

  dangerClose(spot) {
    return this.game.units.some((u) => u.alive && u.side === 'blue' && Math.hypot(u.st.x - spot.x, u.st.z - spot.z) < DANGER_CLOSE);
  }

  kills() { const k = this.game.kills; return k.enemyTank + k.ifv + k.truck + k.soldier; }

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
    this.updateAir(dt);
    this.updateJet(dt);
    for (const r of this.rings) r.material.opacity = 0.35 + 0.25 * Math.sin(g.time * 5);
    const label = (S) => (S.state === 'reload' ? mmss(S.t) : STATE[S.state]);
    g.hud.set('arty-btn', `ARTY<small>${label(this.arty)}</small>`);
    g.hud.set('air-btn', `AIR<small>${label(this.air)}</small>`);
  }

  updateArty(dt) {
    const A = this.arty;
    if (A.state === 'ready') return;
    A.t -= dt;
    if (A.state === 'laying' && A.t <= 0) {
      // the battery fires: the guns far off behind us, and the shells' time of flight
      this.line('SHOT, OVER.', 'vo_arty_shot');
      for (let i = 0; i < 3; i++) setTimeout(() => this.game.running && play('main_gun_distant', { vol: 0.45, rate: 0.8 }), i * 450);
      A.state = 'flight'; A.t = ARTY.flight;
      let t = ARTY.flight;
      A.shells = [];
      for (let i = 0; i < ARTY.rounds; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * ARTY.spread;
        A.shells.push({ t, x: A.spot.x + Math.cos(a) * r, z: A.spot.z + Math.sin(a) * r });
        t += rand(ARTY.gap);
      }
      A.splash = false;
    } else if (A.state === 'flight') {
      // "splash" five seconds before the first lands
      if (!A.splash && A.t <= 5) { A.splash = true; this.line('SPLASH, OVER.', 'vo_arty_splash'); }
      for (const s of A.shells) {
        s.t -= dt;
        if (!s.whistle && s.t <= 1.4) { s.whistle = true; play('shell_incoming', { at: { x: s.x, y: groundHeight(s.x, s.z) + 20, z: s.z }, ref: 80 }); }
        if (!s.done && s.t <= 0) { s.done = true; this.impact(s.x, s.z, ARTY.radius, ARTY.dmg, 1.6, STEEL); }
      }
      if (A.shells.every((s) => s.done)) {
        this.line('ROUNDS COMPLETE, OVER.', 'vo_arty_complete', 1);
        if (this.kills() > A.kills) this.line('GOOD EFFECT ON TARGET. END OF MISSION.', 'vo_arty_effect');
        this.unmark(A.ring);
        this.arty = { state: 'reload', t: ARTY.reload };
      }
    } else if (A.state === 'reload' && A.t <= 0) {
      this.arty = { state: 'ready' };
      this.line('STEEL IS READY FOR YOUR FIRE MISSION.', 'vo_arty_ready');
    }
  }

  updateAir(dt) {
    const A = this.air, g = this.game;
    if (A.state === 'ready') return;
    A.t -= dt;
    if (A.state === 'inbound' && A.t <= 0) {
      // the pilot looks for the laser spot on his way in
      if (g.player.alive && this.held(A.spot)) {
        this.line('SPOT. CAPTURED.', 'vo_air_spot');
        this.line('CLEARED HOT!', 'vo_air_cleared');
        A.state = 'run'; A.t = 6; A.rolled = false;
        this.launchJet(A.spot, A.t);
      } else if (++A.tries > AIR.tries) {
        this.line('HAWG TWO-ONE: NO SPOT. ABORTING, OUT.');
        this.unmark(A.ring);
        this.air = { state: 'reload', t: AIR.rearm / 2 };
      } else {
        this.line('LOST THE SPOT! KEEP YOUR LASER ON!', 'vo_air_lost_spot');
        A.t = AIR.goRound;
      }
    } else if (A.state === 'run') {
      if (!A.rolled && A.t <= 3) { A.rolled = true; this.line('ROLLING IN, WEAPON AWAY.', 'vo_air_rolling'); }
      if (A.t <= 0) {
        this.impact(A.spot.x, A.spot.z, AIR.radius, AIR.dmg, 3.2, HAWG);
        A.state = 'off'; A.t = 3;
      }
    } else if (A.state === 'off' && A.t <= 0) {
      if (this.kills() > A.kills) this.line('OFF TARGET, GOOD HITS.', 'vo_air_off');
      else this.line('HAWG: OFF TARGET.');
      this.unmark(A.ring);
      this.air = { state: 'reload', t: AIR.rearm };
    } else if (A.state === 'reload' && A.t <= 0) {
      this.air = { state: 'ready' };
      this.line('HAWG FLIGHT BACK ON STATION, READY FOR TASKING.', 'vo_air_ready');
    }
  }

  /** A shell or a bomb lands. */
  impact(x, z, r, dmg, size, by) {
    const g = this.game;
    const P = new THREE.Vector3(x, groundHeight(x, z) + 0.3, z);
    g.effects.explosion(P, size);
    play(size > 2 ? 'explosion_big' : 'explosion_small', { at: P, ref: size > 2 ? 120 : 60 });
    g.nearby(P, size > 2 ? 260 : 150, size > 2 ? 120 : 60);
    g.suppress(P, r * 2.5, 3, 'blue');
    g.blast(P, r, dmg, by);
  }

  // ---------------------------------------------------------------------------------------------
  // What's seen: the marks, and the jet

  mark(spot, r, color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(spot.x, spot.y + 0.6, spot.z);
    m.renderOrder = 5;
    m.userData = { x: spot.x, z: spot.z, y: spot.y, r, color };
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
  marks() {
    return this.rings.map((m) => ({ x: m.userData.x, y: m.userData.y + 4, z: m.userData.z, r: m.userData.r, color: m.userData.color, label: m === this.arty.ring ? 'ARTY' : 'AIR' }));
  }

  /** The A-10 comes in from behind our tank, low over the spot when the bomb lands, and climbs away. */
  launchJet(spot, t) {
    const g = this.game, P = g.player.st;
    let dx = spot.x - P.x, dz = spot.z - P.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (this.jet) g.world.scene.remove(this.jet.obj);
    const obj = jetModel();
    obj.rotation.order = 'YXZ';
    obj.rotation.y = Math.atan2(dx, dz);
    g.world.scene.add(obj);
    this.jet = { obj, spot, dx, dz, t: -t, life: 14 };
    play('jet_pass', { at: { x: spot.x, y: spot.y + 150, z: spot.z }, ref: 400, near: true });
  }

  updateJet(dt) {
    const J = this.jet;
    if (!J) return;
    J.t += dt;
    if (J.t > J.life) { this.game.world.scene.remove(J.obj); this.jet = null; return; }
    // along the run: over the spot at t = 0, diving in before and climbing out after
    const s = J.t * AIR.speed;
    const y = J.spot.y + 140 + (J.t < 0 ? -J.t * 25 : J.t * J.t * 6);
    J.obj.position.set(J.spot.x + J.dx * s, y, J.spot.z + J.dz * s);
    J.obj.rotation.x = J.t < 0 ? 0.12 : -Math.min(0.5, J.t * 0.12);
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
