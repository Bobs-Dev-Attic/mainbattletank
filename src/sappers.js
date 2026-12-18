// Enemy engineers who blow the bridges. A sapper team (a man with the charge and two riflemen to
// cover him) runs down to its own end of a stone bridge; the riflemen take up positions at the
// bank and shoot at anything that comes, and the sapper goes out along the deck to the span, kneels
// and sets the charge. That takes a while, and if he's shot one of the others runs out to finish it.
// Once it's set, the fuse burns for half a minute (a blinking light on the deck, and the team running
// for it) and the span goes up and comes down into the river (bridgefx.js). Kill the sapper before
// the charge is set, or put an HE round on the charge to knock it into the river.
import * as THREE from 'three';
import { play } from './audio.js';
import { groundHeight } from './terrain.js';

export const SET_TIME = 14; // seconds kneeling at the span to set the charge
export const FUSE = 30; // seconds from set to bang

const CHARGE_GEO = new THREE.BoxGeometry(0.9, 0.45, 0.6);
const CHARGE_MAT = new THREE.MeshLambertMaterial({ color: '#4a4a2c', flatShading: true });
const LIGHT_MAT = new THREE.MeshBasicMaterial({ color: '#ff2a1a' });
const LIGHT_GEO = new THREE.SphereGeometry(0.09, 6, 4);

/** Which end of a stone bridge is nearer a point, and the spot just off that end on the bank. */
export function nearEnd(B, x, z) {
  const b = B.b, first = B.sections[0].a, last = B.sections[B.sections.length - 1].c;
  const rx = x - b.x, rz = z - b.z0, s = rx * b.dx + rz * b.dz;
  return s >= (first + last) / 2 ? { sign: 1, end: last } : { sign: -1, end: first };
}

/** The span a team from that end goes for: the one nearest their own bank, still standing. */
export function targetSpan(B, sign) {
  const spans = B.sections.filter((s) => s.span && !s.down);
  if (!spans.length) return null;
  spans.sort((p, q) => (sign > 0 ? q.c - p.c : p.a - q.a));
  return spans[0];
}

export class Sappers {
  constructor(game) { this.game = game; this.teams = []; this.charges = []; this.blown = 0; this.stopped = 0; }

  reset() {
    for (const c of this.charges) this.game.world.scene.remove(c.mesh);
    this.teams = []; this.charges = []; this.blown = 0; this.stopped = 0;
  }

  /** A world point on a bridge: s along it, t across it, at height y. */
  at(B, s, y, t = 0) {
    const b = B.b;
    return { x: b.x + b.dx * s - b.dz * t, y, z: b.z0 + b.dz * s + b.dx * t };
  }

  /** Send a team for bridge B from (x, z), out of sight somewhere on the enemy's bank. */
  send(B, x, z, o = {}) {
    const g = this.game, { sign, end } = nearEnd(B, x, z), span = targetSpan(B, sign);
    if (!span) return null;
    const mid = (span.a + span.c) / 2, side = Math.random() < 0.5 ? 1 : -1;
    const bank = this.at(B, end + sign * 10, 0, 0);
    const spot = this.at(B, mid, span.deck, side * (B.b.width / 2 - 1.1));
    const team = { B, span, sign, bank, spot, men: [], state: 'approach', setT: 0, said: false, outfit: o.outfit || 'balkan' };
    for (let i = 0; i < 3; i++) {
      const s = g.addSoldier(x + (Math.random() - 0.5) * 6, z + (Math.random() - 0.5) * 6, false, { side: 'red', outfit: team.outfit });
      s.sapper = { team, role: i === 0 ? 'charge' : 'cover' };
      s.gait = 'run';
      team.men.push(s);
    }
    this.teams.push(team);
    return team;
  }

  /** The man carrying the charge now: the first still alive with role 'charge', or a rifleman
   *  who takes it up when he falls. */
  carrier(team) {
    let c = team.men.find((s) => s.alive && s.sapper && s.sapper.role === 'charge');
    if (!c) {
      c = team.men.find((s) => s.alive && s.sapper);
      if (c) { c.sapper.role = 'charge'; c.setMode('sapper'); }
    }
    return c;
  }

  /** Drive a sapper (called from his think): true if the sapper has him this frame. */
  drive(s, dt) {
    const team = s.sapper.team, role = s.sapper.role;
    if (team.state === 'done') { s.sapper = null; s.home = { x: s.x, z: s.z }; return false; }
    if (role === 'cover') {
      // riflemen: run to the bank end, then fight from there like anyone else
      const d = Math.hypot(team.bank.x - s.x, team.bank.z - s.z);
      if (d > 8) { s.mode = 'sapper'; s.dest = { x: team.bank.x + (Math.random() - 0.5) * 8, z: team.bank.z + (Math.random() - 0.5) * 8 }; s.gait = 'run'; s.stance = 'stand'; s.move(dt); return true; }
      s.sapper.role = 'posted'; s.home = { x: s.x, z: s.z }; s.mode = 'idle';
      return false;
    }
    if (role === 'posted') return false;
    // the man with the charge
    s.mode = 'sapper';
    if (team.state === 'fuse') {
      // run for it: back off the bridge, the way he came
      const back = team.bank;
      if (Math.hypot(back.x - s.x, back.z - s.z) < 4) { s.sapper.role = 'posted'; s.home = { x: s.x, z: s.z }; s.mode = 'idle'; return false; }
      s.dest = { x: back.x, z: back.z }; s.gait = 'run'; s.stance = 'stand'; s.move(dt);
      return true;
    }
    const sp = team.spot, d = Math.hypot(sp.x - s.x, sp.z - s.z);
    if (d > 1.2) {
      // out along the deck: via the bank end, at a crouching run once he's on the bridge
      const onBridge = Math.hypot(team.bank.x - s.x, team.bank.z - s.z) < 9 || team.state === 'onspan';
      if (onBridge) team.state = 'onspan';
      const to = onBridge ? sp : team.bank;
      s.dest = { x: to.x, z: to.z }; s.gait = 'run'; s.stance = 'stand';
      if (onBridge && !team.said) { team.said = true; this.game.say('SAPPERS ON THE BRIDGE! THEY\'RE GOING TO BLOW IT!', 'radio'); play('vo_sappers', {}); }
      s.move(dt);
      return true;
    }
    // at the span: kneel and set it
    s.dest = null; s.gait = 'walk'; s.stance = 'crouch';
    s.heading = Math.atan2(team.bank.x - s.x, team.bank.z - s.z);
    team.state = 'setting';
    team.setT += dt * (s.supp > 3 ? 0.5 : 1); // under heavy fire, fumbling
    if (team.setT >= SET_TIME) this.arm(team);
    return true;
  }

  /** The charge is set: the fuse is burning. */
  arm(team) {
    const g = this.game, P = team.spot, y = groundHeight(P.x, P.z);
    const mesh = new THREE.Group();
    const box = new THREE.Mesh(CHARGE_GEO, CHARGE_MAT); box.position.y = 0.22; mesh.add(box);
    const light = new THREE.Mesh(LIGHT_GEO, LIGHT_MAT); light.position.set(0.3, 0.5, 0); mesh.add(light);
    mesh.position.set(P.x, y, P.z);
    g.world.scene.add(mesh);
    this.charges.push({ team, mesh, light, t: FUSE, P: { x: P.x, y: y + 0.3, z: P.z } });
    team.state = 'fuse';
    g.say('CHARGE IS SET ON THE BRIDGE! HIT IT, OR GET CLEAR!', 'radio'); play('vo_charge_set', {});
    play('fuse_hiss', { at: { x: P.x, y: y + 0.3, z: P.z }, ref: 20, vol: 1 });
  }

  /** A blast near a burning charge knocks it into the river: the fuse is out. */
  blast(P, r) {
    for (let i = this.charges.length - 1; i >= 0; i--) {
      const c = this.charges[i];
      if (Math.hypot(P.x - c.P.x, P.y - c.P.y, P.z - c.P.z) > Math.max(3, r * 0.6)) continue;
      this.game.world.scene.remove(c.mesh);
      this.charges.splice(i, 1);
      c.team.state = 'done'; this.stopped++;
      this.game.radioCall('THE CHARGE IS OFF THE BRIDGE! GOOD SHOT!', 'vo_sappers_charge');
      play('water_splash', { at: c.P, ref: 30, vol: 0.8 });
    }
  }

  update(dt) {
    const g = this.game;
    // teams with nobody left are finished
    for (let i = this.teams.length - 1; i >= 0; i--) {
      const team = this.teams[i];
      if (team.state === 'fuse' || team.state === 'done') { if (team.state === 'done') this.teams.splice(i, 1); continue; }
      if (team.span.down) { team.state = 'done'; continue; }
      if (!this.carrier(team)) {
        team.state = 'done'; this.stopped++;
        g.radioCall('SAPPERS DOWN. THE BRIDGE IS SAFE FOR NOW.', 'vo_sappers_down');
      } else if (team.state === 'setting' && !team.men.some((s) => s.alive && s.sapper && s.sapper.role === 'charge' && Math.hypot(team.spot.x - s.x, team.spot.z - s.z) < 1.5)) {
        team.state = 'onspan'; // the one setting it fell: the next has to get out there and start over
        team.setT *= 0.5;
      }
    }
    for (let i = this.charges.length - 1; i >= 0; i--) {
      const c = this.charges[i];
      c.t -= dt;
      const fast = c.t < 8;
      c.light.visible = Math.sin(g.time * (fast ? 22 : 7)) > 0;
      if (c.t > 0) continue;
      // bang
      g.world.scene.remove(c.mesh);
      this.charges.splice(i, 1);
      c.team.state = 'done'; this.blown++;
      g.effects.explosion(new THREE.Vector3(c.P.x, c.P.y, c.P.z), 2.4, { smoulder: 20 });
      play('demolition', { at: c.P, ref: 150, vol: 1 });
      g.shockwave?.(c.P, 16, 300, null);
      if (!c.team.span.down) g.bridgefx.collapse(c.team.B, c.team.span, null);
    }
  }

  /** For the HUD: the worst thing going on (a fuse burning, a charge being set). */
  status() {
    const c = this.charges.reduce((m, x) => (!m || x.t < m.t ? x : m), null);
    if (c) return `CHARGE ${Math.ceil(c.t)}s`;
    const t = this.teams.find((x) => x.state === 'setting');
    if (t) return `SAPPER SETTING ${Math.round((t.setT / SET_TIME) * 100)}%`;
    const o = this.teams.find((x) => x.state === 'onspan');
    return o ? 'SAPPERS ON THE BRIDGE' : '';
  }
}
