// The medevac ("Dustoff"): a Black Hawk with red crosses on white, that flies in low, flares, sets
// down on the landing zone, puts out two medics to bring the wounded aboard, and lifts off with
// them. On the way in, on the ground and climbing out it draws the enemy's fire: rifles and
// machine guns chip at it, an RPG can do real harm, and guns on vehicles worse. Too much and it
// goes down. (The mission in campaigns.js, 'sp_dustoff', decides when it comes and what counts.)
import * as THREE from 'three';
import { groundHeight, lineOfSight } from './terrain.js';
import { play } from './audio.js';

const rnd = Math.random;
const smooth = (t) => t * t * (3 - 2 * t);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** How hard each kind of shooter hits a helicopter in a second of steady fire (it has 100). */
export const FIRE = { rifle: 0.35, mg: 1.1, rpgChance: 0.035, rpg: 32, cannon: 3.5, aa: 6 };
/** How far each can reach it. */
export const REACH = { rifle: 350, mg: 600, rpg: 320, cannon: 1100, aa: 1500 };

/** Damage per second to the helicopter at H from those who can see it: [{ kind, d }]. */
export function fireOn(shooters) {
  let dps = 0;
  for (const s of shooters) {
    const k = s.kind === 'rpg' ? null : s.kind;
    if (k && s.d < REACH[k]) dps += FIRE[k] * (1 - (s.d / REACH[k]) * 0.6);
  }
  return dps;
}

/** A man climbs aboard: off the field, counted as safe (not as a casualty). */
export function board(g, s) {
  s.boarded = true; s.alive = false; s.model.visible = false;
  const i = g.soldiers.indexOf(s);
  if (i >= 0) g.soldiers.splice(i, 1);
}

/** The medevac's medics bring the wounded in: each goes to the nearest one nobody has reached yet,
 *  gets him up, and walks him to the door at his pace; the unhurt crewman (fit) makes his own way.
 *  After 35 s on the ground, any of the wounded still waiting start for it on their own. saved()
 *  is called for each of the wounded who gets aboard. */
export function loadCasualties(g, H, wounded, fit, saved) {
  const door = H.door(), d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const go = (s, p, walk) => {
    s.holdFire = true; s.supp = Math.min(s.supp, 0.3); s.cover = null; s.target = null;
    s.advance = { x: p.x, z: p.z, r: 1.2, walk };
    if (s.mode !== 'idle') s.setMode('idle');
  };
  const waiting = (s) => s.alive && !s.boarded;
  for (const m of H.medics) {
    if (!waiting(m)) continue;
    if (m.patient && !waiting(m.patient)) m.patient = null;
    if (!m.patient) m.patient = wounded.filter((s) => waiting(s) && !s.helped && !H.medics.some((o) => o !== m && o.patient === s)).sort((a, b) => d(a, m) - d(b, m))[0] || null;
    const c = m.patient;
    if (!c) { go(m, door, false); if (d(m, door) < 3.5) board(g, m); continue; }
    if (!c.helped) { go(m, c, false); if (d(m, c) < 2.2) { c.helped = m; c.crew = null; c.calling = 0; } }
    else go(m, { x: c.x + Math.cos(c.heading) * 0.8, z: c.z - Math.sin(c.heading) * 0.8 }, true); // at his side
  }
  for (const s of [...wounded, fit]) {
    if (!s || !waiting(s)) continue;
    if (s === fit || s.helped || H.groundT > 35) { if (s.crew && s !== fit) s.crew = null; go(s, door, true); }
    if (d(s, door) < 3.5) { board(g, s); if (s !== fit) saved(s); }
  }
}

export class Medevac {
  /** lz: { x, z } where it lands; from: { x, z } where it comes from (and goes back to). */
  constructor(game, lz, from) {
    this.game = game; this.lz = lz; this.from = from;
    const m = model();
    this.obj = m.obj; this.rotor = m.rotor; this.tail = m.tail;
    game.world.scene.add(this.obj);
    game.extra.push(this.obj);
    if (game.choppers) game.choppers.add(this); // its engines in the mix (enginesound.js)
    const gl = groundHeight(lz.x, lz.z);
    this.p = { x: from.x, y: Math.max(groundHeight(from.x, from.z), gl) + 60, z: from.z };
    this.heading = Math.atan2(lz.x - from.x, lz.z - from.z);
    this.pitch = 0; this.roll = 0;
    this.state = 'inbound'; this.t = 0; this.hp = 100; this.alive = true;
    this.soundT = 0; this.fireT = 0; this.warned = 0;
    this.medics = []; this.rockets = [];
    // the approach: a point 260 m short of the landing zone, on the line it comes in on
    const dx = lz.x - from.x, dz = lz.z - from.z, l = Math.hypot(dx, dz) || 1;
    this.gate = { x: lz.x - dx / l * 260, z: lz.z - dz / l * 260 };
    this.place();
  }

  /** As a target for anything aimed at it. */
  get st() { return { x: this.p.x, y: this.p.y, z: this.p.z }; }

  update(dt) {
    if (!this.obj) return;
    const g = this.game, p = this.p, lz = this.lz;
    this.t += dt;
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      if ((r.t -= dt) > 0) continue;
      this.rockets.splice(i, 1);
      if (r.hit) r.at.set(p.x, p.y + 1, p.z); // it's been moving
      g.effects.explosion(r.at, r.hit ? 0.7 : 0.5);
      play('explosion_small', { at: r.at, ref: 60 });
      if (r.hit && this.alive) this.hurt(FIRE.rpg);
      if (!this.obj) return;
    }
    this.rotor.rotation.y += dt * (this.state === 'down' ? 4 : 26);
    this.tail.rotation.x += dt * 60;
    if ((this.soundT -= dt) <= 0 && this.state !== 'down') { this.soundT = 4.4; play('blackhawk_rotor', { at: p, ref: 160, vol: 1.1 }); }
    const gl = groundHeight(lz.x, lz.z);
    switch (this.state) {
      case 'inbound': { // low and fast to the gate
        const dx = this.gate.x - p.x, dz = this.gate.z - p.z, d = Math.hypot(dx, dz);
        const sp = 48;
        this.heading += wrap(Math.atan2(dx, dz) - this.heading) * Math.min(1, dt * 2);
        p.x += Math.sin(this.heading) * sp * dt; p.z += Math.cos(this.heading) * sp * dt;
        const want = Math.max(groundHeight(p.x, p.z), gl) + 35;
        p.y += (want - p.y) * Math.min(1, dt * 0.8);
        this.pitch = 0.12; this.roll = 0;
        if (d < 30) { this.state = 'final'; this.t = 0; this.a = { x: p.x, y: p.y, z: p.z }; if (this.onFinal) this.onFinal(); }
        break;
      }
      case 'final': { // slowing, settling, the nose coming up in the flare, and down on the skids
        const T = 14, k = Math.min(1, this.t / T), e = 1 - (1 - k) ** 2;
        p.x = this.a.x + (lz.x - this.a.x) * e; p.z = this.a.z + (lz.z - this.a.z) * e;
        p.y = gl + (this.a.y - gl) * (1 - smooth(Math.min(1, k * 1.1)));
        this.pitch = k < 0.6 ? 0.1 - k * 0.3 : -0.08 + (k - 0.6) * 0.2;
        if (k > 0.5) this.dust(dt, 1 - (p.y - gl) / 30);
        if (k >= 1) { this.state = 'ground'; this.t = 0; p.y = gl; this.pitch = 0; if (this.onLand) this.onLand(); }
        break;
      }
      case 'ground':
        p.y = gl; this.pitch = 0;
        this.dust(dt, 0.7);
        break;
      case 'lift': { // up, turn for home, and away
        const k = Math.min(1, this.t / 6);
        p.y = gl + 40 * smooth(k);
        this.pitch = 0.15 * k;
        if (k > 0.3) {
          this.heading += wrap(Math.atan2(this.from.x - p.x, this.from.z - p.z) - this.heading) * Math.min(1, dt * 1.2);
          const sp = 10 + 40 * k;
          p.x += Math.sin(this.heading) * sp * dt; p.z += Math.cos(this.heading) * sp * dt;
        }
        if (k < 0.5) this.dust(dt, 0.6);
        if (Math.hypot(p.x - lz.x, p.z - lz.z) > 700) { this.state = 'gone'; this.remove(); return; }
        break;
      }
      case 'falling': { // hit: spinning down
        this.vy -= 9.81 * dt;
        p.y += this.vy * dt; this.heading += this.spin * dt;
        p.x += Math.sin(this.heading) * 6 * dt; p.z += Math.cos(this.heading) * 6 * dt;
        this.roll += dt * 0.6;
        if (p.y <= groundHeight(p.x, p.z)) { p.y = groundHeight(p.x, p.z); this.impact(); }
        break;
      }
      default: break;
    }
    if (this.state === 'final' || this.state === 'ground' || this.state === 'lift' || this.state === 'inbound') this.drawFire(dt);
    this.place();
  }

  /** Rotor wash: dust and sand blown out round it. */
  dust(dt, k) {
    const g = this.game, p = this.p;
    if (k <= 0 || !g.effects.dust) return;
    for (let i = 0; i < 3; i++) {
      if (rnd() > dt * 22 * k) continue;
      const a = rnd() * Math.PI * 2, r = 3 + rnd() * 6;
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      g.effects.dust(x, groundHeight(x, z), z, Math.cos(a) * 6, Math.sin(a) * 6, 1.2);
    }
  }

  /** The enemy shooting at it: everyone of theirs in reach who can see it. */
  drawFire(dt) {
    this.fireT -= dt;
    if (this.fireT > 0) return;
    const step = 0.5;
    this.fireT = step;
    const g = this.game, p = this.p, list = [];
    const sees = (x, y, z) => lineOfSight(x, y, z, p.x, p.y + 1.5, p.z);
    for (const s of g.soldiers) {
      if (!s.alive || s.side !== 'red' || s.surrendered || s.holdFire || s.civ) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d > 600 || !sees(s.x, s.ey, s.z)) continue;
      if (s.rpg) {
        if (d < REACH.rpg && rnd() < FIRE.rpgChance * step) this.rpg(s, d);
      } else list.push({ kind: s.mg ? 'mg' : 'rifle', d });
    }
    for (const u of g.units) {
      if (!u.alive || u.side !== 'red' || u.holdFire || u.surrendered) continue;
      const d = Math.hypot(u.st.x - p.x, u.st.z - p.z);
      const aa = u.variant === 'zu23' || u.variant === 'hmg';
      if (d > (aa ? REACH.aa : REACH.cannon) || !sees(u.st.x, u.st.y + 2.2, u.st.z)) continue;
      list.push({ kind: aa ? 'aa' : 'cannon', d });
    }
    const dmg = fireOn(list) * step;
    if (dmg > 0) {
      this.hurt(dmg);
      if (rnd() < Math.min(0.8, dmg)) { g.effects.sparks({ x: p.x + (rnd() - 0.5) * 2, y: p.y + 1 + rnd(), z: p.z + (rnd() - 0.5) * 4 }, { x: 0, y: 1, z: 0 }, 4); play('airframe_hit', { at: p, ref: 25, vol: 0.6 }); }
    }
  }

  /** An RPG at it: a smoke trail's worth of luck, mostly a miss. */
  rpg(s, d) {
    const p = this.p, hit = rnd() < (this.state === 'ground' ? 0.55 : 0.3) * (1 - d / 400);
    const at = hit ? new THREE.Vector3(p.x, p.y + 1, p.z) : new THREE.Vector3(p.x + (rnd() - 0.5) * 24, 0, p.z + (rnd() - 0.5) * 24);
    if (!hit) at.y = groundHeight(at.x, at.z);
    play('rpg_launch', { at: { x: s.x, y: s.y + 1.5, z: s.z }, ref: 40 });
    this.rockets.push({ at, hit, t: Math.min(1.5, d / 250) });
  }

  hurt(dmg) {
    if (!this.alive) return;
    this.hp -= dmg;
    if (this.hp < 60 && this.warned < 1) { this.warned = 1; if (this.onWarn) this.onWarn(1); }
    if (this.hp < 30 && this.warned < 2) { this.warned = 2; if (this.onWarn) this.onWarn(2); }
    if (this.hp <= 0) this.shotDown();
  }

  shotDown() {
    if (!this.alive) return;
    this.alive = false;
    const g = this.game;
    g.effects.explosion(new THREE.Vector3(this.p.x, this.p.y + 1.5, this.p.z), 1);
    play('hind_crash', { at: this.p, ref: 120 });
    if (this.state === 'ground' || this.p.y - groundHeight(this.p.x, this.p.z) < 2) this.impact();
    else { this.state = 'falling'; this.vy = 0; this.spin = (rnd() < 0.5 ? -1 : 1) * 3; }
    if (this.onDown) this.onDown();
  }

  impact() {
    const g = this.game, p = this.p;
    this.state = 'down';
    this.pitch = 0; this.roll = 0.5;
    g.effects.explosion(new THREE.Vector3(p.x, p.y + 1, p.z), 1.6, { smoulder: 90 });
    g.effects.burn(this.obj, 120, 1.2);
    g.shockwave(new THREE.Vector3(p.x, p.y + 1, p.z), 10, 120, null);
    this.place();
  }

  /** It's on the ground: the medics jump down (blue soldiers who don't shoot). */
  putOutMedics(n = 2) {
    const g = this.game, p = this.p;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, a = this.heading + side * Math.PI / 2;
      const s = g.addSoldier(p.x + Math.sin(a) * 2.2, p.z + Math.cos(a) * 2.2, false, { side: 'blue', outfit: 'army' });
      s.holdFire = true; s.medic = true; s.name = 'MEDIC';
      this.medics.push(s);
    }
    return this.medics;
  }

  /** The door: where a man climbs in. */
  door() { return { x: this.p.x, z: this.p.z }; }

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

/** The UH-60: the cabin with its doors slid back, the cockpit's glass, the engines on the roof, the
 *  long tail boom, the fin and its tail rotor, the four blades, the skids (a Black Hawk has wheels,
 *  but they'd hardly show), and red crosses on white on the doors and the nose. Olive drab. */
function model() {
  const mat = new THREE.MeshLambertMaterial({ color: '#3d4434' }), dark = new THREE.MeshLambertMaterial({ color: '#1d2019' });
  const glass = new THREE.MeshLambertMaterial({ color: '#46565c' }), white = new THREE.MeshLambertMaterial({ color: '#e8e6dc' }), red = new THREE.MeshLambertMaterial({ color: '#b3211b' });
  const obj = new THREE.Group();
  const box = (w, h, d, x, y, z, m = mat, p = obj) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; p.add(b); return b; };
  box(2.3, 1.9, 4.6, 0, 1.6, 0.4); // the cabin
  box(2.0, 1.5, 2.0, 0, 1.55, 3.6); // the cockpit
  box(1.9, 0.9, 1.9, 0, 2.05, 3.75, glass); // its windscreen and side glass
  box(1.4, 0.9, 1.0, 0, 1.3, 5.0); // the nose
  box(2.0, 1.4, 2.6, 0, 1.55, 0.6, dark); // the open doorways (inside, dark)
  box(1.9, 0.6, 3.0, 0, 2.85, 0.6); // engines and gearbox on the roof
  box(0.8, 0.9, 7.8, 0, 2.2, -5.6); // the tail boom
  box(0.25, 2.4, 1.4, 0, 3.1, -9.5); // the fin
  box(3.0, 0.12, 0.9, 0, 2.0, -9.2); // the stabilator
  for (const s of [1, -1]) {
    box(0.12, 0.12, 4.2, s * 1.1, 0.12, 0.8, dark); // skids
    box(0.1, 0.6, 0.1, s * 1.1, 0.45, 2.2, dark); box(0.1, 0.6, 0.1, s * 1.1, 0.45, -0.6, dark);
    // a red cross on white on each side of the cabin
    box(0.04, 1.0, 1.0, s * 1.17, 1.75, -1.15, white);
    box(0.06, 0.7, 0.22, s * 1.18, 1.75, -1.15, red); box(0.06, 0.22, 0.7, s * 1.18, 1.75, -1.15, red);
  }
  box(0.9, 0.7, 0.04, 0, 1.35, 5.52, white); box(0.6, 0.18, 0.06, 0, 1.35, 5.54, red); box(0.18, 0.55, 0.06, 0, 1.35, 5.54, red); // on the nose
  box(0.25, 0.6, 0.25, 0, 3.3, 0.6, dark); // the mast
  const rotor = new THREE.Group(); rotor.position.set(0, 3.65, 0.6); obj.add(rotor);
  box(16.4, 0.06, 0.55, 0, 0, 0, dark, rotor); box(0.55, 0.06, 16.4, 0, 0, 0, dark, rotor);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(8.2, 24), new THREE.MeshBasicMaterial({ color: '#222', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; rotor.add(disc);
  const tail = new THREE.Group(); tail.position.set(0.25, 3.3, -9.6); obj.add(tail);
  box(0.05, 3.0, 0.3, 0, 0, 0, dark, tail); box(0.05, 0.3, 3.0, 0, 0, 0, dark, tail);
  return { obj, rotor, tail };
}
