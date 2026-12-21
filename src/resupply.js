// Resupply by air. The commander calls for it (RESUP) and a CH-47 Chinook, HAULER 2-6, flies out
// with a pallet of main gun rounds slung under it on four strops. It comes in low, slows to a
// hover over open ground behind the tank, pays the load out down to the ground in its rotor wash,
// lets it go and turns for home. Then the crew have to do the work: the loader and the gunner
// climb down, jog to the pallet, crack the crates and carry the rounds back two or three at a
// time, and hand them up into the turret bustle, round by round, till the racks are full (the
// machine-gun ammunition goes in last). While they're out there's no one to load the main gun,
// and if the tank drives off they drop what they're doing and climb back aboard with whatever
// they've stowed. One delivery at a time, and HAULER needs a while to turn round for the next.
import * as THREE from 'three';
import { groundHeight, waterLevel } from './terrain.js';
import { play } from './audio.js';

const rnd = Math.random, TAU = Math.PI * 2;
const smooth = (t) => t * t * (3 - 2 * t);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const RESUPPLY = {
  full: { sabot: 18, heat: 14, he: 10 }, // a full load of main gun rounds
  mg: { coax: 3600, cal50: 900, m240: 1400 }, // and of machine-gun rounds
  eta: [38, 48], // s from the call till it's over the drop zone
  speed: 45, // m/s inbound
  hover: 24, // m: the hook's height in the hover
  sling: 9, // m of strop under the hook in flight
  lowerT: 7, // s to lower the load to the ground
  perTrip: [3, 4], // rounds a man carries from the pallet each trip
  cooldown: 150, // s after one delivery before HAULER can fly another
  leave: 18, // m the tank may move from where it called before the crew give up and mount
  low: 10, // main gun rounds left at which the commander suggests calling for it
};

/** How many main gun rounds short of a full load: the stock, plus one in the breech. */
export function missing(stock, loaded, full = RESUPPLY.full) {
  let n = 0;
  for (const k in full) n += Math.max(0, full[k] - stock[k] - (loaded === k ? 1 : 0));
  return n;
}

/** The kind of round to stow next: the one furthest below its full load, or null when full. */
export function nextRound(stock, loaded, full = RESUPPLY.full) {
  let best = null, gap = 0;
  for (const k in full) {
    const g = (full[k] - stock[k] - (loaded === k ? 1 : 0)) / full[k];
    if (g > gap + 1e-9) { gap = g; best = k; }
  }
  return best;
}

/** The commander's suggestion: the main gun running low and no delivery under way. */
export function shouldSuggest(stock, loaded, busy) {
  if (busy) return false;
  const left = Object.values(stock).reduce((a, b) => a + b, 0) + (loaded ? 1 : 0);
  return left <= RESUPPLY.low || Object.values(stock).some((v) => v === 0);
}

/** Somewhere a load can be set down: dry, near enough level, clear of buildings and the like (a
 *  vehicle there will move). */
function dropOK(g, x, z) {
  const gy = groundHeight(x, z);
  if (gy < waterLevel(x, z) + 0.3) return false;
  for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) if (Math.abs(groundHeight(x + dx, z + dz) - gy) > 1.6) return false;
  return !(g.blocked && g.blocked(x, z, 6, { noUnits: true }));
}

/** "m:ss" for a wait. */
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.ceil(s % 60)).padStart(2, '0')}`;

export class Resupply {
  constructor(game) {
    this.game = game;
    this.reset();
  }

  reset() {
    this.clear();
    this.state = 'idle'; this.waitT = 0; this.suggested = false; this.label = '';
  }

  /** Where it is in the job, for the button: READY, INBOUND, LOADING, or the wait. */
  get status() {
    if (this.state === 'idle') return this.waitT > 0 ? mmss(this.waitT) : 'READY';
    if (this.state === 'crew') return 'LOADING';
    return 'INBOUND';
  }

  /** The crew out of the tank (the main gun can't be loaded). */
  get crewOut() { return this.state === 'crew' && this.men.some((m) => m.s && !m.aboard); }

  /** RESUP pressed: ask for a delivery. */
  call() {
    const g = this.game, P = g.player, c = g.crew;
    if (!P || !P.alive) return;
    if (g.mission && g.mission.resupply === false) { g.say('NO RESUPPLY ON THIS MISSION.'); return; }
    if (this.state !== 'idle') { g.say('RESUPPLY IS ALREADY ON THE WAY.'); return; }
    if (this.waitT > 0) { g.radioCall(`HAULER 2-6: TURNING AROUND FOR ANOTHER LIFT. WAIT ONE. (${mmss(this.waitT)})`, 'vo_resupply_wait'); return; }
    if (missing(c.stock, c.loaded) === 0) { g.intercom('LOADER: WE\'RE FULLY STOWED, SIR. NO NEED.', 'vo_resupply_full'); return; }
    const st = P.st, dz = this.dropZone(st);
    if (!dz) { g.radioCall('HAULER 2-6: NO SAFE DROP ZONE AT YOUR POSITION. MOVE TO OPEN GROUND.', 'vo_resupply_nodz'); return; }
    // it flies in from behind our lines: from the side away from the enemy
    const e = g.casevac && g.casevac.enemyCentre ? g.casevac.enemyCentre() : null;
    let dx = e ? dz.x - e.x : -Math.sin(st.heading), dz2 = e ? dz.z - e.z : -Math.cos(st.heading);
    const l = Math.hypot(dx, dz2) || 1; dx /= l; dz2 /= l;
    const eta = RESUPPLY.eta[0] + rnd() * (RESUPPLY.eta[1] - RESUPPLY.eta[0]);
    const r = eta * RESUPPLY.speed;
    this.job = { dz, from: { x: dz.x + dx * r + dz2 * 300, z: dz.z + dz2 * r - dx * 300 }, home: { x: dz.x + dx * 3000, z: dz.z + dz2 * 3000 }, at: { x: st.x, z: st.z }, eta, stowed: 0 };
    this.state = 'flying';
    this.suggested = true;
    g.radioCall(`${g.player.name}: HAULER, THIS IS ${g.player.name}. REQUEST EMERGENCY RESUPPLY, CLASS FIVE, MAIN GUN, AT MY POSITION.`, 'vo_resupply_request');
    if (g.support && g.support.line) {
      g.support.line(`HAULER 2-6: ROGER, ${g.player.name}. WHEELS UP WITH A FULL LOAD. E.T.A. ${Math.round(eta)} SECONDS. POP SMOKE IF YOU NEED TO.`, 'vo_resupply_eta', 3);
    } else setTimeout(() => g.running && g.radioCall(`HAULER 2-6: ROGER, ${g.player.name}. WHEELS UP. E.T.A. ${Math.round(eta)} SECONDS.`, 'vo_resupply_eta'), 3000);
    this.heli = new Chinook(g, this.job.from, dz);
  }

  /** Open, flat ground for the load, behind the tank if it can be. */
  dropZone(st) {
    const g = this.game;
    for (const r of [17, 22, 28]) {
      for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, Math.PI]) {
        const h = st.heading + Math.PI + a, x = st.x + Math.sin(h) * r, z = st.z + Math.cos(h) * r;
        if (dropOK(g, x, z)) return { x, z };
      }
    }
    return null;
  }

  update(dt) {
    const g = this.game, P = g.player;
    if (this.waitT > 0 && this.state === 'idle') this.waitT -= dt;
    if (this.heli) this.heli.update(dt, this);
    if (this.load) this.load.update(dt, this.heli);
    if (this.state === 'crew') this.work(dt);
    const s = this.status;
    if (s !== this.label && g.hud && g.hud.set) { this.label = s; g.hud.set('resup-btn', `RESUP<small>${s}</small>`); }
    // the commander's suggestion, once each time it runs low
    const c = g.crew;
    if (P && P.alive && c && g.time > 20) {
      if (!this.suggested && shouldSuggest(c.stock, c.loaded, this.state !== 'idle')) {
        this.suggested = true;
        g.intercom('LOADER: MAIN GUN ROUNDS RUNNING LOW. CALL HAULER FOR A RESUPPLY (RESUP).', 'vo_resupply_low');
      } else if (this.suggested && this.state === 'idle' && missing(c.stock, c.loaded) < 8) this.suggested = false;
    }
  }

  // ---- the helicopter's part ----------------------------------------------------------------------

  /** The Chinook is over the zone with the load on the ground: it lets go, the crew climb down. */
  released() {
    const g = this.game;
    g.radioCall('HAULER 2-6: LOAD\'S ON THE DECK. RELEASING. HAULER IS R.T.B. GOOD HUNTING.', 'vo_resupply_release');
    this.state = 'crew';
    setTimeout(() => this.game.running && this.game.intercom('COMMANDER: LOADER, GUNNER, GO GET IT. MAKE IT QUICK.', 'vo_resupply_go'), 2500);
    this.startCrew();
  }

  // ---- the crew's part -----------------------------------------------------------------------------

  startCrew() {
    const g = this.game, st = g.player.st;
    this.men = [];
    this.lid = this.lid || bustleLid();
    if (g.player.model.turret && this.lid.parent !== g.player.model.turret) g.player.model.turret.add(this.lid);
    this.lid.visible = true; this.lidOpen = 0; this.lidWant = 0;
    ['LOADER', 'GUNNER'].forEach((name, i) => {
      const side = i ? 1 : -1, a = st.heading + side * Math.PI / 2;
      // down off the deck on his own side
      const s = g.addSoldier(st.x + Math.sin(a) * 2.6, st.z + Math.cos(a) * 2.6, false, { side: 'blue', outfit: 'army' });
      s.holdFire = true; s.name = name; s.crewman = true;
      if (s.bones && s.bones.gun) s.bones.gun.visible = false;
      play('hatch_open', { at: { x: st.x, y: st.y + 2.4, z: st.z }, ref: 6, vol: 0.6 });
      this.men.push({ s, side, task: 'toPallet', t: i * 1.2, carry: 0, kind: null, shell: null });
    });
    this.cracked = false; this.taken = 0; this.tossed = 0; this.doorUp = false; this.latchT = 0;
  }

  /** Where a man stands to hand rounds up into the bustle: at the back of the tank, his side. */
  rearSpot(m) {
    const st = this.game.player.st, sh = Math.sin(st.heading), ch = Math.cos(st.heading), b = 5.3, s = m.side * 0.8;
    return { x: st.x - sh * b + ch * s, z: st.z - ch * b - sh * s };
  }

  /** The pallet, a little to his side of it. */
  palletSpot(m) { const p = this.job.dz; return { x: p.x + m.side * 1.4, z: p.z + 1.2 }; }

  /** The way to p round the tank, not through it: p itself if the line is clear, else the corner of
   *  the hull to go by first. */
  via(s, p) {
    const st = this.game.player.st, sh = Math.sin(st.heading), ch = Math.cos(st.heading);
    const loc = (q) => { const dx = q.x - st.x, dz = q.z - st.z; return { x: dx * ch - dz * sh, z: dx * sh + dz * ch }; };
    const wld = (l) => ({ x: st.x + l.x * ch + l.z * sh, z: st.z - l.x * sh + l.z * ch });
    const hits = (a, b) => { for (let i = 1; i < 12; i++) { const k = i / 12, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; if (Math.abs(x) < 2.3 && Math.abs(z) < 5.3) return true; } return false; };
    const a = loc(s), b = loc(p);
    if (!hits(a, b)) return p;
    let best = p, bd = 1e9;
    for (const c of [{ x: 2.9, z: 5.8 }, { x: -2.9, z: 5.8 }, { x: 2.9, z: -5.8 }, { x: -2.9, z: -5.8 }]) {
      // the corner he's standing on gets him nowhere: on to the next one round
      if (hits(a, c) || Math.hypot(c.x - a.x, c.z - a.z) < 0.6) continue;
      const d = Math.hypot(c.x - a.x, c.z - a.z) + Math.hypot(b.x - c.x, b.z - c.z);
      if (d < bd) { bd = d; best = wld(c); }
    }
    return best;
  }

  /** Straight there at a jog (not the patrol's rushes and spreading out), round the tank. */
  go(s, p, walk = false) {
    p = this.via(s, p);
    s.holdFire = true; s.cover = null; s.target = null; s.supp = Math.min(s.supp || 0, 0.3);
    if (s.mode !== 'idle') s.setMode('idle');
    s.advance = null; s.moveT = 99;
    if (Math.hypot(p.x - s.x, p.z - s.z) > 0.35) { s.dest = { x: p.x, z: p.z }; s.gait = walk ? 'walk' : 'run'; } else s.dest = null;
  }

  work(dt) {
    const g = this.game, P = g.player, c = g.crew, st = P.st;
    // the tank's driven off: drop it all and mount up
    const moved = Math.hypot(st.x - this.job.at.x, st.z - this.job.at.z) > RESUPPLY.leave;
    this.lidOpen += ((this.lidWant > 0 ? 1 : 0) - this.lidOpen) * Math.min(1, dt * 4);
    const doorAt = { x: st.x - Math.sin(st.heading + (st.turretYaw || 0)) * 2.4, y: st.y + 2.4, z: st.z - Math.cos(st.heading + (st.turretYaw || 0)) * 2.4 };
    if (this.lidWant > 0 && !this.doorUp) { this.doorUp = true; play('bustle_open', { at: doorAt, ref: 6, vol: 0.7 }); }
    this.lidWant = Math.max(0, this.lidWant - dt);
    if (this.lidWant <= 0 && this.doorUp) { this.doorUp = false; play('bustle_shut', { at: doorAt, ref: 6, vol: 0.7 }); }
    // the rack latch a moment after each round slides home
    if (this.latchT > 0 && (this.latchT -= dt) <= 0) play('rack_latch', { at: doorAt, ref: 5, vol: 0.6, rate: 0.95 + rnd() * 0.1 });
    if (this.lid) this.lid.rotation.x = -this.lidOpen * 1.4;
    let left = 0;
    for (const m of this.men) {
      const s = m.s;
      if (m.aboard) continue;
      if (!s.alive) { m.aboard = true; this.dropShell(m); continue; }
      left++;
      m.t -= dt;
      const d = (p) => Math.hypot(p.x - s.x, p.z - s.z);
      // caught on something (a track guard, a rock, the other man): sidle on past it
      if (s.dest && !s.moving) {
        m.stuckT = (m.stuckT || 0) + dt;
        if (m.stuckT > 1.5) { const dx = s.dest.x - s.x, dz = s.dest.z - s.z, l = Math.hypot(dx, dz) || 1; s.x += dx / l * 2.5 * dt; s.z += dz / l * 2.5 * dt; s.y = groundHeight(s.x, s.z); }
      } else m.stuckT = 0;
      if (moved && m.task !== 'mount') { m.task = 'mount'; this.dropShell(m); if (!this.toldMove) { this.toldMove = true; g.intercom('LOADER: TANK\'S MOVING! MOUNTING UP!', 'vo_resupply_abort'); } }
      if (m.t > 0) continue;
      switch (m.task) {
        case 'toPallet': {
          const p = this.palletSpot(m);
          this.go(s, p);
          if (d(p) < 1.3) {
            m.task = 'pick'; m.t = 1.4;
            if (this.cracked) play('crate_latch', { at: { x: s.x, y: s.y + 0.5, z: s.z }, ref: 6, vol: 0.6, rate: 0.9 + rnd() * 0.2 });
            s.heading = Math.atan2(this.job.dz.x - s.x, this.job.dz.z - s.z);
            if (!this.cracked) { this.cracked = true; play('ammo_crate', { at: { x: this.job.dz.x, y: groundHeight(this.job.dz.x, this.job.dz.z) + 0.5, z: this.job.dz.z }, ref: 10, vol: 0.8 }); if (this.load) this.load.open(); }
          }
          break;
        }
        case 'pick': { // a round (or two or three) out of the crate and up in his arms
          const kind = nextRound(c.stock, c.loaded), need = missing(c.stock, c.loaded) - this.inArms();
          if (!kind || need <= 0) { m.task = 'mount'; break; }
          m.kind = kind; m.carry = Math.min(need, RESUPPLY.perTrip[0] + Math.floor(rnd() * (RESUPPLY.perTrip[1] - RESUPPLY.perTrip[0] + 1)));
          this.holdShell(m);
          const at = { x: s.x, y: s.y + 0.8, z: s.z };
          play('shell_tube', { at, ref: 6, vol: 0.6, rate: 0.9 + rnd() * 0.2 });
          play('loader_grunt', { at, ref: 5, vol: 0.5, rate: (m.side > 0 ? 0.92 : 1.05) + rnd() * 0.08 });
          // every crate's worth gone, the empty one goes on the pile
          this.taken = (this.taken || 0) + m.carry;
          if (Math.floor(this.taken / 6) > (this.tossed || 0)) { this.tossed = Math.floor(this.taken / 6); play('crate_toss', { at: { x: this.job.dz.x, y: groundHeight(this.job.dz.x, this.job.dz.z) + 0.4, z: this.job.dz.z }, ref: 8, vol: 0.6, rate: 0.9 + rnd() * 0.2 }); }
          m.task = 'carry';
          break;
        }
        case 'carry': {
          const p = this.rearSpot(m);
          this.go(s, p);
          if (d(p) < 1.1) {
            m.task = 'hand'; m.t = 0.3; m.handN = 0; s.heading = Math.atan2(st.x - s.x, st.z - s.z);
            play('hull_climb', { at: { x: s.x, y: s.y + 1, z: s.z }, ref: 6, vol: 0.5, rate: 1.1 + rnd() * 0.1 }); // a boot up on the track guard
          }
          break;
        }
        case 'hand': { // up into the bustle, one round at a time
          const k = nextRound(c.stock, c.loaded) || m.kind;
          if (m.carry > 0 && k) {
            this.lidWant = 1.2;
            this.toss(m);
            c.stock[k]++; m.carry--; this.job.stowed++;
            play('shell_stow', { at: { x: st.x, y: st.y + 2.6, z: st.z }, ref: 6, vol: 0.7, rate: 0.92 + rnd() * 0.16 });
            this.latchT = 0.45;
            m.t = 0.9;
            if (m.carry <= 0) this.dropShell(m, false);
            if (this.job.stowed === 4) g.intercom(`LOADER: ${k === 'sabot' ? 'SABOT' : k === 'heat' ? 'HEAT' : 'H.E.'} GOING IN THE READY RACK. KEEP 'EM COMING.`, 'vo_resupply_stow');
            break;
          }
          this.dropShell(m, false);
          m.task = missing(c.stock, c.loaded) - this.inArms() > 0 ? 'toPallet' : 'mount';
          break;
        }
        case 'mount': { // back to his hatch, and in
          const a = st.heading + m.side * Math.PI / 2, p = { x: st.x + Math.sin(a) * 2.6, z: st.z + Math.cos(a) * 2.6 };
          this.go(s, p);
          m.mountT = (m.mountT || 0) + dt;
          // (and if he can't reach his hatch for long, the tank's waited for him and he's clambered on)
          if (d(p) < 1.4 || moved && d(p) < 4 || m.mountT > 25) {
            m.aboard = true; s.boarded = true; s.alive = false; s.model.visible = false;
            play('hull_climb', { at: { x: s.x, y: s.y + 1, z: s.z }, ref: 6, vol: 0.6, rate: 0.95 + rnd() * 0.1 });
            const i = g.soldiers.indexOf(s); if (i >= 0) g.soldiers.splice(i, 1);
            play('hatch_close', { at: { x: st.x, y: st.y + 2.4, z: st.z }, ref: 6, vol: 0.6 });
          }
          break;
        }
      }
    }
    this.animShells(dt);
    if (left === 0) this.finish(moved);
  }

  /** Rounds still in someone's arms. */
  inArms() { return this.men.reduce((n, m) => n + (m.aboard ? 0 : m.carry), 0); }

  holdShell(m) {
    const s = m.s;
    s.carry = true;
    if (!m.shell) m.shell = roundBundle();
    for (let i = 0; i < m.shell.children.length; i++) m.shell.children[i].visible = i < m.carry;
    const sp = s.bones && s.bones.spine;
    if (sp) { sp.add(m.shell); m.shell.position.set(0, 0.22, 0.3); m.shell.rotation.set(0, 0, 0); }
  }

  dropShell(m, gone = true) {
    m.s.carry = false;
    if (m.shell) m.shell.removeFromParent();
    if (gone) m.carry = 0;
  }

  /** A round lifted from his arms up into the bustle (shown flying the short way up). */
  toss(m) {
    const g = this.game, s = m.s;
    if (m.shell) for (let i = 0; i < m.shell.children.length; i++) m.shell.children[i].visible = i < m.carry - 1;
    const r = roundMesh(), T = g.player.model.turret;
    const from = new THREE.Vector3(s.x, s.y + 1.4, s.z);
    g.world.scene.add(r);
    this.flying = this.flying || [];
    this.flying.push({ r, from, t: 0, T });
  }

  animShells(dt) {
    if (!this.flying) return;
    const to = new THREE.Vector3();
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i];
      f.t += dt / 0.7;
      f.T.updateWorldMatrix(true, false);
      to.set(-0.55, 0.95, -2.3).applyMatrix4(f.T.matrixWorld);
      const k = Math.min(1, f.t), e = smooth(k);
      f.r.position.lerpVectors(f.from, to, e);
      f.r.position.y += Math.sin(Math.PI * k) * 0.6;
      f.r.rotation.set(-Math.PI / 2 * e, Math.atan2(to.x - f.from.x, to.z - f.from.z), 0);
      f.r.scale.setScalar(1 - Math.max(0, k - 0.8) * 4);
      if (k >= 1) { f.r.removeFromParent(); this.flying.splice(i, 1); }
    }
  }

  finish(moved) {
    const g = this.game, c = g.crew;
    const full = missing(c.stock, c.loaded) === 0;
    if (full) Object.assign(c, { ...RESUPPLY.mg });
    const n = this.job.stowed;
    this.state = 'idle'; this.waitT = RESUPPLY.cooldown; this.men = [];
    if (this.lid) this.lid.visible = false;
    if (full) g.intercom(`COMMANDER: RESUPPLY COMPLETE. ${n} ROUNDS STOWED, MACHINE GUNS TOPPED UP. CREW UP, LET'S GO.`, 'vo_resupply_done');
    else if (n) g.intercom(`COMMANDER: ${n} ROUNDS STOWED. ${moved ? 'THAT\'LL HAVE TO DO.' : 'THAT\'S ALL WE COULD GET.'}`, 'vo_resupply_part');
    this.job = null;
  }

  clear() {
    const g = this.game;
    if (this.heli) this.heli.remove();
    if (this.load) this.load.remove();
    for (const m of this.men || []) this.dropShell(m);
    for (const f of this.flying || []) f.r.removeFromParent();
    if (this.lid) this.lid.removeFromParent();
    this.heli = null; this.load = null; this.men = []; this.flying = []; this.job = null;
    if (g && g.resupply === this) this.state = 'idle';
  }
}

// ---- the helicopter and its load ----------------------------------------------------------------

/** The CH-47 Chinook: in low and fast, a hover over the drop zone, the load lowered on its strops,
 *  released, and away. */
class Chinook {
  constructor(game, from, dz) {
    this.game = game; this.dz = dz; this.from = from;
    const m = chinookModel();
    Object.assign(this, m);
    game.world.scene.add(this.obj);
    game.extra.push(this.obj);
    if (game.choppers) game.choppers.add(this);
    const gl = groundHeight(dz.x, dz.z);
    this.p = { x: from.x, y: Math.max(groundHeight(from.x, from.z), gl) + 70, z: from.z };
    this.heading = Math.atan2(dz.x - from.x, dz.z - from.z);
    this.pitch = 0; this.roll = 0; this.alive = true;
    this.state = 'inbound'; this.t = 0; this.soundT = 0; this.sling = RESUPPLY.sling;
    const dx = dz.x - from.x, dzz = dz.z - from.z, l = Math.hypot(dx, dzz) || 1;
    this.gate = { x: dz.x - dx / l * 220, z: dz.z - dzz / l * 220 };
    this.place();
  }

  /** The hook under its belly, in the world. */
  hook() {
    const h = new THREE.Vector3(0, 0.1, 0.4);
    this.obj.updateWorldMatrix(true, false);
    return h.applyMatrix4(this.obj.matrixWorld);
  }

  update(dt, job) {
    if (!this.obj) return;
    const g = this.game, p = this.p, dz = this.dz, gl = groundHeight(dz.x, dz.z), H = RESUPPLY.hover;
    this.t += dt;
    this.rotF.rotation.y += dt * 24; this.rotB.rotation.y -= dt * 24;
    if ((this.soundT -= dt) <= 0) { this.soundT = 3.6; play('chinook_rotor', { at: p, ref: 180, vol: 1.1 }); }
    switch (this.state) {
      case 'inbound': {
        const dx = this.gate.x - p.x, dzz = this.gate.z - p.z, d = Math.hypot(dx, dzz);
        this.heading += wrap(Math.atan2(dx, dzz) - this.heading) * Math.min(1, dt * 1.5);
        p.x += Math.sin(this.heading) * RESUPPLY.speed * dt; p.z += Math.cos(this.heading) * RESUPPLY.speed * dt;
        const want = Math.max(groundHeight(p.x, p.z), gl) + 45;
        p.y += (want - p.y) * Math.min(1, dt * 0.7);
        this.pitch = 0.1; this.roll = 0;
        if (d < 30) {
          this.state = 'final'; this.t = 0; this.a = { x: p.x, y: p.y, z: p.z };
          g.radioCall('HAULER 2-6: SHORT FINAL WITH YOUR LOAD. KEEP YOUR HEADS DOWN.', 'vo_resupply_final');
          if (!job.load) job.load = new SlingLoad(g, this);
        }
        break;
      }
      case 'final': { // slowing to a hover over the zone, nose up in the flare
        const T = 13, k = Math.min(1, this.t / T), e = 1 - (1 - k) ** 2;
        p.x = this.a.x + (dz.x - this.a.x) * e; p.z = this.a.z + (dz.z - this.a.z) * e;
        p.y = this.a.y + (gl + H + this.sling - this.a.y) * smooth(k);
        this.pitch = k < 0.7 ? 0.1 - k * 0.35 : -0.145 + (k - 0.7) * 0.48;
        if (k > 0.6) this.dust(dt, 0.5);
        if (k >= 1) { this.state = 'lower'; this.t = 0; this.pitch = 0; play('winch', { at: p, ref: 30, vol: 0.7 }); }
        break;
      }
      case 'lower': { // down on the hook till the load sits on the ground
        const k = Math.min(1, this.t / RESUPPLY.lowerT);
        p.y = gl + H + this.sling - (H - 0.9) * smooth(k); // (till the pallet sits on the ground)
        this.dust(dt, 0.6 + k * 0.4);
        this.sway(dt);
        if (k >= 1) { this.state = 'release'; this.t = 0; const dz = this.dz; play('pallet_thud', { at: { x: dz.x, y: gl + 0.5, z: dz.z }, ref: 20, vol: 0.9 }); }
        break;
      }
      case 'release': // the hook opens; the strops fall slack
        this.dust(dt, 1);
        if (this.t > 1.2 && !this.let) { this.let = true; play('sling_release', { at: this.hook(), ref: 20, vol: 0.8 }); if (job.load) job.load.drop(); job.released(); }
        if (this.t > 3) { this.state = 'depart'; this.t = 0; }
        break;
      case 'depart': { // up, round, and home
        const k = Math.min(1, this.t / 7);
        p.y += (4 + 10 * k) * dt;
        this.pitch = 0.15 * k;
        if (k > 0.25) {
          this.heading += wrap(Math.atan2(this.from.x - p.x, this.from.z - p.z) - this.heading) * Math.min(1, dt);
          const sp = 8 + 40 * k;
          p.x += Math.sin(this.heading) * sp * dt; p.z += Math.cos(this.heading) * sp * dt;
        }
        if (k < 0.5) this.dust(dt, 0.6);
        if (Math.hypot(p.x - dz.x, p.z - dz.z) > 1200) { this.state = 'gone'; this.remove(); job.heli = null; return; }
        break;
      }
      default: break;
    }
    this.place();
  }

  /** A little hunting about over the spot while the load goes down. */
  sway() { this.roll = Math.sin(this.t * 1.3) * 0.03; }

  dust(dt, k) {
    const g = this.game, p = this.p, gl = groundHeight(p.x, p.z);
    if (k <= 0 || !g.effects.dust || p.y - gl > 45) return;
    const near = 1 - (p.y - gl) / 45;
    for (let i = 0; i < 4; i++) {
      if (rnd() > dt * 26 * k * near) continue;
      const a = rnd() * TAU, r = 4 + rnd() * 9;
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      g.effects.dust(x, groundHeight(x, z), z, Math.cos(a) * 7, Math.sin(a) * 7, 1.4);
    }
  }

  place() {
    const o = this.obj, p = this.p;
    o.position.set(p.x, p.y, p.z);
    o.rotation.set(0, 0, 0);
    o.rotateY(this.heading); o.rotateX(this.pitch); o.rotateZ(this.roll);
  }

  remove() {
    const g = this.game;
    if (this.obj) { g.world.scene.remove(this.obj); this.obj = null; }
    if (g.choppers) g.choppers.delete(this);
  }
}

/** The load: a pallet of crated rounds in a cargo net, hung from the hook on four strops, swinging a
 *  little in flight; on the ground, the strops slack and the crates opened up. */
class SlingLoad {
  constructor(game, heli) {
    this.game = game; this.heli = heli;
    const m = loadModel();
    this.obj = m.obj; this.lids = m.lids;
    game.world.scene.add(this.obj);
    game.extra.push(this.obj);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2a2a22' }));
    this.lines.frustumCulled = false;
    game.world.scene.add(this.lines);
    game.extra.push(this.lines);
    this.swing = { a: 0, v: 0.3, b: 0, w: 0.2 };
    this.down = false; this.t = 0;
  }

  update(dt, heli) {
    this.t += dt;
    if (this.down) return;
    if (!heli || !heli.obj) return;
    const h = heli.hook(), L = RESUPPLY.sling, S = this.swing;
    // a pendulum each way, damped
    S.v += (-9.81 / L * Math.sin(S.a) - S.v * 0.3) * dt + (heli.state === 'final' ? -heli.pitch * dt * 0.8 : 0); S.a += S.v * dt;
    S.w += (-9.81 / L * Math.sin(S.b) - S.w * 0.3) * dt; S.b += S.w * dt;
    let x = h.x + Math.sin(heli.heading) * Math.sin(S.a) * L + Math.cos(heli.heading) * Math.sin(S.b) * L;
    let z = h.z + Math.cos(heli.heading) * Math.sin(S.a) * L - Math.sin(heli.heading) * Math.sin(S.b) * L;
    let y = h.y - L * Math.cos(S.a) * Math.cos(S.b) - 1.1;
    const gy = groundHeight(x, z);
    if (y <= gy) { y = gy; S.v *= 0.5; S.w *= 0.5; x = x * 0.5 + h.x * 0.5; z = z * 0.5 + h.z * 0.5; }
    this.obj.position.set(x, y, z);
    this.obj.rotation.set(0, heli.heading, 0);
    this.strops(h, y <= gy + 0.01);
  }

  /** The four strops from the hook to the corners of the pallet (slack: lying across the load). */
  strops(h, slack) {
    const a = this.lines.geometry.attributes.position, o = this.obj;
    o.updateWorldMatrix(true, false);
    const c = new THREE.Vector3();
    [[0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].forEach(([x, z], i) => {
      c.set(x, 1.05, z).applyMatrix4(o.matrixWorld);
      const top = slack ? { x: o.position.x + x * 0.3, y: o.position.y + 1.25, z: o.position.z + z * 0.3 } : h;
      a.setXYZ(i * 2, top.x, top.y, top.z); a.setXYZ(i * 2 + 1, c.x, c.y, c.z);
    });
    a.needsUpdate = true;
  }

  /** Let go: it settles where it is, the strops lying over it. */
  drop() {
    this.down = true;
    const o = this.obj;
    o.position.y = groundHeight(o.position.x, o.position.z);
    this.strops(null, true);
    this.game.effects.dust(o.position.x, o.position.y, o.position.z, 0, 0, 1.6);
  }

  /** The crates cracked open. */
  open() { for (const l of this.lids) { l.rotation.x = -1.9; } }

  remove() {
    this.obj.removeFromParent();
    this.lines.removeFromParent();
  }
}

// ---- models ---------------------------------------------------------------------------------------

const OLIVE = new THREE.MeshLambertMaterial({ color: '#4a4f3a' });
const DARK = new THREE.MeshLambertMaterial({ color: '#1f211b' });
const GLASS = new THREE.MeshLambertMaterial({ color: '#3d4c52' });
const CRATE = new THREE.MeshLambertMaterial({ color: '#56603f' });
const WOOD = new THREE.MeshLambertMaterial({ color: '#8a7048' });
const BRASS = new THREE.MeshLambertMaterial({ color: '#b08a3a' });
const TUBE = new THREE.MeshLambertMaterial({ color: '#3a3c30' });
const TAN = new THREE.MeshLambertMaterial({ color: '#b49c6c' });

function box(w, h, d, x, y, z, m, p) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; p.add(b); return b; }

/** The CH-47: the long boxy fuselage, the rear ramp, the cockpit glass, the two rotor pylons (low at
 *  the nose, tall at the tail), two three-bladed rotors turning opposite ways, the engine pods
 *  either side of the aft pylon, the four wheels. Olive drab. */
function chinookModel() {
  const obj = new THREE.Group();
  box(2.6, 2.6, 12.5, 0, 2.0, 0, OLIVE, obj); // the fuselage
  box(2.4, 1.6, 1.6, 0, 1.8, 7.0, OLIVE, obj); // the nose
  box(2.3, 1.0, 1.4, 0, 2.7, 6.8, GLASS, obj); // the cockpit glass
  box(2.0, 1.2, 1.2, 0, 1.4, 7.9, OLIVE, obj); // the chin
  box(2.4, 0.3, 2.2, 0, 1.0, -7.1, OLIVE, obj); // the ramp
  box(1.4, 1.2, 2.6, 0, 3.6, 5.2, OLIVE, obj); // the forward pylon
  box(1.6, 3.0, 3.6, 0, 4.2, -5.0, OLIVE, obj); // the aft pylon
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 3.4, 8), OLIVE); e.rotation.x = Math.PI / 2; e.position.set(s * 1.75, 4.0, -4.8); obj.add(e); // engines
    box(0.5, 1.4, 4.0, s * 1.45, 0.9, 0.4, OLIVE, obj); // the side fuel pods
    box(0.25, 0.7, 0.7, s * 1.3, 0.35, 3.8, DARK, obj); box(0.25, 0.7, 0.7, s * 1.3, 0.35, -3.4, DARK, obj); // wheels
    box(0.06, 0.9, 1.1, s * 1.31, 2.3, 4.6, DARK, obj); // the cabin windows
  }
  box(0.3, 0.3, 0.3, 0, 0.6, 0.4, DARK, obj); // the hook
  const rotor = (y, z) => {
    const r = new THREE.Group(); r.position.set(0, y, z); obj.add(r);
    for (let k = 0; k < 3; k++) { const b = box(9.2, 0.06, 0.6, 4.6, 0, 0, DARK, new THREE.Group()); const g = b.parent; g.rotation.y = k * TAU / 3; r.add(g); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(9.2, 24), new THREE.MeshBasicMaterial({ color: '#222', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    disc.rotation.x = -Math.PI / 2; r.add(disc);
    box(0.4, 0.6, 0.4, 0, -0.3, 0, DARK, r);
    return r;
  };
  return { obj, rotF: rotor(4.4, 5.6), rotB: rotor(6.0, -5.6) };
}

/** A pallet with six crates of rounds, banded, in a cargo net (the strops are separate lines). */
function loadModel() {
  const obj = new THREE.Group(), lids = [];
  box(1.8, 0.15, 1.8, 0, 0.08, 0, WOOD, obj);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = -0.58 + i * 0.58, z = -0.42 + j * 0.84, y = 0.16;
    box(0.5, 0.42, 0.78, x, y + 0.21, z, CRATE, obj);
    box(0.52, 0.04, 0.8, x, y + 0.36, z, DARK, obj); // its band
    // its lid, hinged along one long edge
    const h = new THREE.Group(); h.position.set(x, y + 0.44, z - 0.39); obj.add(h);
    box(0.5, 0.04, 0.78, 0, 0.02, 0.39, CRATE, h);
    lids.push(h);
  }
  box(1.7, 0.42, 0.02, 0, 0.79, 0, DARK, obj).material = new THREE.MeshBasicMaterial({ color: '#2a2a22', wireframe: true }); // the net over the top
  return { obj, lids };
}

/** A 120 mm round in its fibre tube: dark, a brass base showing. */
function roundMesh() {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.95, 8), TUBE); t.rotation.z = Math.PI / 2; g.add(t);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 8), BRASS); b.rotation.z = Math.PI / 2; b.position.x = 0.5; g.add(b);
  return g;
}

/** Up to three rounds across a man's arms. */
function roundBundle() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const r = roundMesh(); r.position.set(0, i * 0.15 - 0.05, 0); g.add(r); }
  return g;
}

/** The hatch in the top of the turret bustle (on the loader's side) the rounds go in through. */
function bustleLid() {
  const h = new THREE.Group(); h.position.set(-0.55, 0.82, -1.9);
  box(0.8, 0.05, 0.75, 0, 0.025, -0.375, TAN, h);
  h.visible = false;
  return h;
}
