// Power lines that break. The wooden poles along the roads carry three live wires each, and
// they come down the way real ones do: a pole that is shot, blasted or rammed takes damage, leans
// and wavers, gives way at the foot and goes over, or snaps low down and leaves its top hanging
// in the wires from the poles either side. A pole going over jerks its wires: they hold it, pull
// the next pole over with it, or snap and whip away. Wires are cables (a chain of points under
// gravity), so they sag, swing, drape over the ground and fall when cut.
//
// The wires are live. A wire touching the ground, a broken end lying in the dirt or two wires
// slapping together make a fault: blue-white flashes, sparks and a crackling buzz. Most lines are
// protected: the breaker trips, tries again a few times (another bang each time) and then locks
// out, and the line is dead. Some are not, and stay live. Anyone who touches a live wire, on the
// ground or hanging low, is killed.
//
// A pole is an instanced prop (world.js) until something happens to it; then it is drawn by its
// own mesh and simulated here as a rod: a foot and a top (position-based dynamics), the foot held
// in the ground by a spring that yields, the top held by its wires.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import { WIND } from './treefx.js';

export const POWER = {
  hp: 140, // a pole's strength against rounds and blasts
  stiff: 55, // 1/s²: how hard the ground and the wood spring a standing pole back up
  damp: 1.3, // 1/s: and how fast its wavering dies away
  yieldAt: 0.05, // rad off upright before the ground starts to give (and the pole stays leaning)
  give: 0.42, // rad: leaning further than this, the foot lets go and the pole goes over
  slack: 1.0005, // a wire's length over the distance between its two poles (and its sag)
  rip: 0.4, // the chance a broken-off top's crossarm tears loose from its wires soon after
  tear: [0.7, 0.05], // per second: a wire tears off a pole hanging on it at a slant (a whole pole, a broken top)
  jerk: [6.5, 14], // m/s: how hard a wire can be jerked before it snaps (each wire its own)
  tug: 0.12, // how much of a jerk on a wire pulls on the pole at its other end
  touch: 0.55, // m: this close to a live wire a person is killed (one on the ground: a little more)
  reach: 2.1, // m: a wire hanging lower than this over the ground can be touched
  tries: 3, // a protected line's breaker closes again this many times before it locks out
  life: [25, 90], // s: a line with a fault on it goes dead within this, protected or not (the power is cut)
  seg: 8, // links in a wire
  maxBodies: 48, // poles simulated at once (the oldest still ones are left where they lie)
};

const G = 9.81, SEG = POWER.seg;
const v3 = () => new THREE.Vector3();
const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _X = v3(), _Y = v3(), _Z = v3(), _m = new THREE.Matrix4();
const BLUE = '#cfe4ff';

/** The distance from (px, pz) to the segment a-b in plan, and where along it (0..1). */
export function segDist2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t];
}

export class PowerLines {
  /**
   * scene; lines: the pole lines, each a list of spots { x, z, nx, nz, prop }; spans: { a, b }
   * (two spots); o: { geo(from, to) (a pole's geometry between two heights, in its own units),
   * material, poleH, arm, sag, setProp, rnd }.
   */
  constructor(scene, lines, spans, o) {
    this.scene = scene; this.o = o; this.rnd = o.rnd || Math.random;
    this.H = o.poleH; this.arm = o.arm; this.post = o.post;
    this.bodies = []; this.game = null; this.t = 0; this.zapT = 0;
    this.geos = new Map();
    // a circuit for each line of poles: live, tripped (and closing again soon), locked out
    this.circuits = lines.map(() => ({ state: 'on', prot: this.rnd() < 0.7, tries: 0, t: 0, fault: 0, clear: 0.4 + this.rnd() * 0.9, was: false, life: this.life() }));
    lines.forEach((line, li) => { for (const q of line) if (q.prop) { q.prop.pl = { spot: q, line: li, spans: [], hp: POWER.hp, body: null, stump: null }; } });
    this.spans = spans.map((s, n) => {
      const sp = { n, a: s.a, b: s.b, c: this.circuits[s.a.prop.pl.line], dyn: false, wires: null, jerkA: 0, jerkB: 0 };
      const L = Math.hypot(s.b.x - s.a.x, (s.b.prop.y + o.poleH * s.b.prop.s) - (s.a.prop.y + o.poleH * s.a.prop.s), s.b.z - s.a.z);
      sp.L = L * POWER.slack + 8 * o.sag * o.sag / (3 * Math.max(1, L)); // a sagging wire's length
      s.a.prop.pl.spans.push(sp); s.b.prop.pl.spans.push(sp);
      return sp;
    });
    // all the wires in one set of lines
    this.per = 3 * SEG * 2 * 3;
    this.pos = new Float32Array(Math.max(1, this.spans.length) * this.per);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.wires = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2a2724' }));
    this.wires.frustumCulled = false;
    scene.add(this.wires);
    for (const sp of this.spans) this.drawStatic(sp);
    this.dirty = true;
  }
  attach(game) { this.game = game; }
  /** How long a line stays live once something is wrong with it. */
  life() { return POWER.life[0] + this.rnd() * (POWER.life[1] - POWER.life[0]); }

  // ---- where things are ----------------------------------------------------------------------
  geo(from, to) {
    const k = `${from.toFixed(1)}|${to.toFixed(1)}`;
    if (!this.geos.has(k)) this.geos.set(k, this.o.geo(from, to));
    return this.geos.get(k);
  }
  /** A pole's axes as it stands now: X along its crossarm, Y up the pole. */
  axes(P, X, Y) {
    const b = P.pl.body, q = P.pl.spot;
    if (!b) { X.set(q.nx, 0, q.nz).normalize(); Y.set(0, 1, 0); return; }
    Y.copy(b.T).sub(b.F).normalize();
    X.set(q.nx, 0, q.nz); X.addScaledVector(Y, -X.dot(Y));
    if (X.lengthSq() < 1e-6) X.set(-Y.y, Y.x, 0);
    X.normalize();
  }
  /** Where wire w (-1, 0, 1) is fixed to pole P, into out. */
  attachAt(P, w, out) {
    const b = P.pl.body, q = P.pl.spot, s = P.s;
    if (!b) {
      if (P.state === 'ok') return out.set(q.x + q.nx * w * this.arm * s, P.y + this.H * s, q.z + q.nz * w * this.arm * s);
      return out.set(q.x + q.nx * w * this.arm * s, groundHeight(q.x, q.z) + 0.1, q.z + q.nz * w * this.arm * s);
    }
    this.axes(P, _X, _Y);
    return out.copy(b.T).addScaledVector(_X, w * this.arm * s).addScaledVector(_Y, 0.13 * s);
  }

  // ---- the wires ---------------------------------------------------------------------------
  /** A span hanging between two poles that stand: three curves, worked out. */
  drawStatic(sp) {
    let o = sp.n * this.per;
    const pos = this.pos, A = _a, B = _b;
    for (const w of [-1, 0, 1]) {
      this.attachAt(sp.a.prop, w, A); this.attachAt(sp.b.prop, w, B);
      const down = sp.a.prop.state !== 'ok' && !sp.a.prop.pl.body || sp.b.prop.state !== 'ok' && !sp.b.prop.pl.body;
      const sag = down ? 3 : this.o.sag;
      let px = 0, py = 0, pz = 0;
      for (let s = 0; s <= SEG; s++) {
        const t = s / SEG, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t;
        const y = Math.max(groundHeight(x, z) + 0.06, A.y + (B.y - A.y) * t - sag * 4 * t * (1 - t));
        if (s) { pos[o] = px; pos[o + 1] = py; pos[o + 2] = pz; pos[o + 3] = x; pos[o + 4] = y; pos[o + 5] = z; o += 6; }
        px = x; py = y; pz = z;
      }
    }
    this.dirty = true;
  }
  /** Make a span's wires into cables, starting from where they hang. */
  wake(sp) {
    if (sp.dyn) { for (const w of sp.wires) w.still = 0; return; }
    sp.dyn = true; sp.active = true;
    const r = this.rnd;
    sp.wires = [-1, 0, 1].map((w, i) => {
      const x = new Float32Array((SEG + 1) * 3), v = new Float32Array((SEG + 1) * 3);
      const o = sp.n * this.per + i * SEG * 6;
      for (let s = 0; s < SEG; s++) { x.set(this.pos.subarray(o + s * 6, o + s * 6 + 3), s * 3); }
      x.set(this.pos.subarray(o + (SEG - 1) * 6 + 3, o + (SEG - 1) * 6 + 6), SEG * 3);
      return { sp, w, x, v, p: new Float32Array(x.length), cut: -1, still: 0, str: POWER.jerk[0] + r() * (POWER.jerk[1] - POWER.jerk[0]), ground: false, arcT: r() };
    });
  }
  intact(sp) { return sp.dyn ? sp.wires.reduce((n, w) => n + (w.cut < 0 ? 1 : 0), 0) : 3; }

  /** Wire wi of a span breaks at link k (0 … SEG-1): sparks, a bang if it's live, and the two
   *  ends whip back towards their poles. */
  snapWire(sp, wi, k) {
    this.wake(sp);
    const wr = sp.wires[wi];
    if (wr.cut >= 0) return;
    wr.cut = k;
    sp.c.damaged = true;
    const x = wr.x, v = wr.v, live = sp.c.state === 'on';
    const P = _c.set((x[k * 3] + x[k * 3 + 3]) / 2, (x[k * 3 + 1] + x[k * 3 + 4]) / 2, (x[k * 3 + 2] + x[k * 3 + 5]) / 2);
    for (let j = 0; j <= SEG; j++) {
      // the recoil: each end springs back towards its own pole, fastest at the break
      const side = j <= k ? -1 : 1, d = side < 0 ? k - j : j - k - 1, f = Math.max(0, 1 - d / 4) * 11;
      if (!f || j === 0 || j === SEG) continue;
      const n = side < 0 ? j - 1 : j + 1;
      const dx = x[n * 3] - x[j * 3], dy = x[n * 3 + 1] - x[j * 3 + 1], dz = x[n * 3 + 2] - x[j * 3 + 2], l = Math.hypot(dx, dy, dz) || 1;
      v[j * 3] += dx / l * f; v[j * 3 + 1] += dy / l * f + 2; v[j * 3 + 2] += dz / l * f;
    }
    wr.still = 0;
    for (const q of [sp.a, sp.b]) { const b = q.prop.pl.body; if (b) { b.still = 0; b.frozen = false; } } // (what it held up moves again)
    const fx = this.game && this.game.effects;
    play('wire_snap', { at: P, ref: 40, vol: 0.9 });
    if (fx) fx.sparks(P, { x: 0, y: 1, z: 0 }, live ? 22 : 5);
    if (live) this.flash(P, 1.4);
  }

  // ---- the poles -----------------------------------------------------------------------------
  /** Pole P starts to be simulated (it's hidden from the instanced poles and drawn on its own). */
  body(P) {
    const pl = P.pl;
    if (pl.body) { pl.body.still = 0; return pl.body; }
    const F = new THREE.Vector3(P.x, P.y - 0.05, P.z), len = this.H * P.s;
    const mesh = new THREE.Mesh(this.geo(0, this.post), this.o.material);
    mesh.castShadow = true;
    this.scene.add(mesh);
    const b = { P, cut: 0, len, F, T: F.clone().add(_a.set(0, len, 0)), vF: v3(), vT: v3(), pF: v3(), pT: v3(), pin: true, k: POWER.stiff * (0.4 + 0.6 * Math.max(0, pl.hp) / POWER.hp), rest: new THREE.Vector3(0, 1, 0), mesh, still: 0, landed: false, hitT: 0 };
    pl.body = b;
    this.bodies.push(b);
    this.o.setProp(P, 'gone');
    for (const sp of pl.spans) this.wake(sp);
    // too many: the stillest, oldest ones are left as they are (still drawn, no longer moving)
    if (this.bodies.length > POWER.maxBodies) {
      const i = this.bodies.findIndex((o) => o.still > 3 && o !== b);
      if (i >= 0) this.bodies[i].frozen = true;
    }
    return b;
  }
  /** Push a pole's top along (dx, dz) at speed sp m/s (a blast, a hit, a tank). */
  push(P, dx, dz, sp, up = 0) {
    const b = this.body(P), l = Math.hypot(dx, dz) || 1;
    b.vT.x += dx / l * sp; b.vT.z += dz / l * sp; b.vT.y += up;
    b.frozen = false; b.still = 0;
  }
  /** The foot lets go: nothing holds the pole up but its wires. */
  uproot(P) { const b = this.body(P); b.k = 0; }

  /** Pole P snaps at height h (in its own units) and the part above comes free, its broken end
   *  kicked along (kx, kz); the stump stays. */
  snap(P, h, kx = 0, kz = 0) {
    const b = this.body(P);
    if (b.cut > 0 || !b.pin) return; // already broken off
    h = Math.max(0.25, Math.min(this.H - 1.2, h));
    this.axes(P, _X, _Y);
    // the stump, standing (or leaning) as the pole did
    const stump = new THREE.Mesh(this.geo(0, h), this.o.material);
    stump.position.copy(b.F); stump.quaternion.copy(b.mesh.quaternion); stump.scale.setScalar(P.s);
    this.scene.add(stump);
    P.pl.stump = stump;
    const C = _a.copy(b.F).addScaledVector(_Y, h * P.s);
    b.F.copy(C); b.cut = h; b.len = (this.H - h) * P.s; b.pin = false; b.k = 0;
    b.mesh.geometry = this.geo(h, this.post);
    b.vF.set(kx, 0.5, kz);
    if (this.rnd() < POWER.rip) b.rip = 0.3 + this.rnd() * 2.5; // the crossarm will tear loose and it'll drop
    b.vT.x += (this.rnd() - 0.5) * 0.6; b.vT.z += (this.rnd() - 0.5) * 0.6; // (it never comes away quite straight)
    const fx = this.game && this.game.effects;
    play('pole_crack', { at: C, ref: 40 });
    if (fx) { fx.puffAt(C.x, C.y, C.z, 1.4); if (this.game.chips) this.game.chips(C.clone(), new THREE.Color('#8a7456'), 10, 0.12, 6); }
  }

  /** A round strikes pole P at point at, heading dir (radians). */
  hit(P, ammo, at, dir) {
    const pl = P.pl;
    if (!pl) return;
    const heavy = ammo.size >= 85, dx = Math.sin(dir), dz = Math.cos(dir);
    pl.hp -= heavy ? ammo.dmg : ammo.dmg * (ammo.size >= 20 ? 1 : 0.7);
    const hy = (at.y - P.y) / P.s, fx = this.game && this.game.effects;
    if (this.game && this.game.chips) this.game.chips(at.clone ? at.clone() : new THREE.Vector3(at.x, at.y, at.z), new THREE.Color('#7a6448'), heavy ? 10 : 2, heavy ? 0.16 : 0.06, heavy ? 7 : 4);
    // a round through the crossarm: an insulator shatters, and with it a wire may come off
    if (hy > this.H - 0.5 && (heavy || this.rnd() < 0.35)) {
      const w = Math.round(Math.max(-1, Math.min(1, ((at.x - P.x) * P.pl.spot.nx + (at.z - P.z) * P.pl.spot.nz) / (this.arm * P.s))));
      if (fx) fx.sparks(at, { x: 0, y: 1, z: 0 }, 8);
      if (this.live(P)) this.flash(at, 0.8);
      play('arc_bang', { at, ref: 30, vol: 0.5 });
      for (const sp of pl.spans) if (this.rnd() < (heavy ? 0.9 : 0.45)) this.snapWire(sp, w + 1, sp.a.prop === P ? 0 : SEG - 1);
    }
    if (pl.hp <= 0) {
      // shot through: it breaks where it was hit (low down, or it just goes over)
      if (hy > 0.3 && hy < this.H - 1.2) this.snap(P, hy, dx * (heavy ? 5 : 1.5), dz * (heavy ? 5 : 1.5));
      else { this.uproot(P); this.push(P, dx, dz, heavy ? 6 : 2); }
      if (!pl.body || pl.body.pin) play('pole_crack', { at, ref: 40 });
    } else if (heavy || ammo.size >= 20) {
      // knocked: it wavers, and leans a little more each time
      this.push(P, dx, dz, heavy ? 3.5 : 0.6 + ammo.dmg / 60);
    }
  }

  /** A blast of radius r at C (dmg at the centre): poles near it are damaged, thrown over or
   *  snapped, wires cut. */
  blast(C, r, dmg) {
    const fx = this.game && this.game.effects;
    for (const b of this.bodies) { b.still = 0; b.frozen = false; }
    const n = (this.blastN = (this.blastN || 0) + 1);
    for (const sp of this.spans) {
      // poles
      for (const q of [sp.a, sp.b]) {
        const P = q.prop;
        if (P.pl.blasted === n) continue;
        const d = Math.hypot(P.x - C.x, P.z - C.z);
        if (d > r * 1.3) continue;
        P.pl.blasted = n;
        const k = Math.max(0, 1 - d / (r * 1.3)), dx = P.x - C.x, dz = P.z - C.z;
        P.pl.hp -= dmg * k;
        if (P.pl.hp <= 0 && (!P.pl.body || P.pl.body.pin)) {
          if (this.rnd() < 0.5 && d < r) { this.snap(P, 0.4 + this.rnd() * 2.6, dx / (d || 1) * 8 * k, dz / (d || 1) * 8 * k); }
          else { this.uproot(P); this.push(P, dx, dz, 3 + 9 * k); play('pole_crack', { at: { x: P.x, y: P.y + 1, z: P.z }, ref: 40 }); }
        } else if (k > 0.1) this.push(P, dx, dz, 9 * k * k + 0.8);
      }
      // wires: a blast close under them cuts them
      if (!sp.dyn && Math.min(Math.hypot(sp.a.x - C.x, sp.a.z - C.z), Math.hypot(sp.b.x - C.x, sp.b.z - C.z)) > sp.L + r) continue;
      const [d] = segDist2D(C.x, C.z, sp.a.x, sp.a.z, sp.b.x, sp.b.z);
      if (d > r * 0.7) continue;
      this.wake(sp);
      for (let i = 0; i < 3; i++) {
        const wr = sp.wires[i];
        // the link nearest the blast
        let best = -1, bd = 1e9;
        for (let s = 0; s < SEG; s++) { const e = Math.hypot((wr.x[s * 3] + wr.x[s * 3 + 3]) / 2 - C.x, (wr.x[s * 3 + 1] + wr.x[s * 3 + 4]) / 2 - C.y, (wr.x[s * 3 + 2] + wr.x[s * 3 + 5]) / 2 - C.z); if (e < bd) { bd = e; best = s; } }
        if (bd < r * 0.55 && this.rnd() < 0.85 - bd / r) this.snapWire(sp, i, best);
        else if (bd < r * 1.2) { for (let s = 1; s < SEG; s++) { const j = s * 3, e = Math.hypot(wr.x[j] - C.x, wr.x[j + 2] - C.z) || 1, f = Math.max(0, 1 - e / (r * 1.2)) * 9; wr.v[j] += (wr.x[j] - C.x) / e * f; wr.v[j + 1] += f * 0.6; wr.v[j + 2] += (wr.x[j + 2] - C.z) / e * f; } wr.still = 0; }
      }
      if (fx) fx.sparks(C, { x: 0, y: 1, z: 0 }, 2);
    }
  }

  /** A vehicle at speed sp (m/s, along its heading h) drives into pole P. */
  ram(P, sp, h, heavy) {
    const pl = P.pl;
    if (!pl || (pl.body && (pl.body.ramT || 0) > this.t - 0.6)) return;
    const dx = Math.sin(h), dz = Math.cos(h), s = Math.abs(sp);
    const b = this.body(P);
    b.ramT = this.t;
    if (!b.pin) return;
    if (!heavy && s < 4) { this.push(P, dx, dz, s * 0.5); pl.hp -= 20 * s; return; } // a car or a cart: a knock
    pl.hp -= (heavy ? 60 : 30) * s;
    if (s > 2.4 && (pl.hp <= 0 || this.rnd() < 0.55)) {
      // sheared off low down, the bottom of it thrown along ahead of the hull
      this.snap(P, 0.3 + this.rnd() * 0.9, dx * s * 0.9, dz * s * 0.9);
    } else {
      // pushed over: the ground gives way round the foot
      this.uproot(P); this.push(P, dx, dz, 0.8 + s * 0.55);
      play('pole_crack', { at: { x: P.x, y: P.y + 0.5, z: P.z }, ref: 40, vol: 0.7 });
    }
  }

  // ---- the line's power ----------------------------------------------------------------------
  live(P) { return this.circuits[P.pl.line].state === 'on'; }
  flash(P, k = 1) {
    const fx = this.game && this.game.effects;
    if (!fx) return;
    fx.light(P instanceof THREE.Vector3 ? P.clone() : new THREE.Vector3(P.x, P.y, P.z), 5 * k, 0.12 + 0.1 * k, BLUE, true);
  }
  /** An arc where a live wire meets the ground (or another wire): sparks, a flash, the crackle. */
  arc(x, y, z, big) {
    const fx = this.game && this.game.effects, P = _d.set(x, y + 0.05, z);
    if (fx) { fx.sparks(P, { x: (this.rnd() - 0.5), y: 1, z: (this.rnd() - 0.5) }, big ? 16 : 6); if (big || this.rnd() < 0.4) fx.puffAt(x, y + 0.1, z, 0.35); }
    this.flash(P, big ? 1.3 : 0.6);
    play(big ? 'arc_bang' : 'arc_buzz', { at: P, ref: big ? 60 : 25, vol: big ? 1 : 0.7, rate: 0.9 + this.rnd() * 0.25 });
  }

  /** Someone touches a live wire. */
  zap(s, x, y, z) {
    const g = this.game;
    this.arc(x, y, z, true);
    play('electrocute', { at: { x: s.x, y: (s.cy ?? 1), z: s.z }, ref: 20 });
    if (g.effects) g.effects.puffAt(s.x, (s.cy ?? s.y ?? 1) + 0.3, s.z, 0.6);
    s.shocked = true;
    s.hp = -1;
    const a = Math.atan2(s.x - x, s.z - z);
    s.die({ x: Math.sin(a), y: 0, z: Math.cos(a) }, 1.1);
    if (g.soldierKilled) g.soldierKilled(s, null);
  }

  // ---- each frame ----------------------------------------------------------------------------
  update(dt, game = this.game) {
    if (!this.spans.length) return;
    dt = Math.min(dt, 1 / 20);
    this.t += dt;
    const n = 3, h = dt / n;
    if (game) this.contact(game);
    for (let i = 0; i < n; i++) { this.stepBodies(h); this.stepWires(h); }
    this.afterStep(dt);
    for (const b of this.bodies) this.place(b);
    for (const sp of this.spans) if (sp.dyn && sp.active) { this.drawDyn(sp); sp.active = false; }
    this.power(dt, game);
    if (this.dirty) { this.wires.geometry.attributes.position.needsUpdate = true; this.dirty = false; }
  }

  /** Vehicles against poles that are already leaning or down. */
  contact(game) {
    if (!this.bodies.length) return;
    for (const u of game.units) {
      if (!u.alive || !u.st || Math.abs(u.st.speed) < 0.8) continue;
      const r = u.spec.width * 0.6;
      for (const b of this.bodies) {
        if (Math.abs(b.F.x - u.st.x) > 14 || Math.abs(b.F.z - u.st.z) > 14) continue;
        const [d, t] = segDist2D(u.st.x, u.st.z, b.F.x, b.F.z, b.T.x, b.T.z);
        if (d > r) continue;
        const y = b.F.y + (b.T.y - b.F.y) * t;
        if (y - groundHeight(u.st.x, u.st.z) > 3.5) continue;
        if (b.pin && b.cut === 0) this.ram(b.P, u.st.speed, u.st.heading, u.kind === 'abrams' || u.kind === 'enemyTank');
        else if (y - groundHeight(u.st.x, u.st.z) < 0.6) { if ((b.rolledT || 0) < this.t - 1.5) { b.rolledT = this.t; if (u === game.player) play('crush', { vol: 0.6 }); } }
        else { b.vT.x += Math.sin(u.st.heading) * Math.abs(u.st.speed) * 0.3; b.vT.z += Math.cos(u.st.heading) * Math.abs(u.st.speed) * 0.3; b.still = 0; b.frozen = false; }
      }
    }
  }

  stepBodies(h) {
    const [wx, wz, ws] = [WIND.wind.value.x, WIND.wind.value.y, WIND.wind.value.z];
    for (const b of this.bodies) {
      if (b.frozen || b.still > 2) continue; // (asleep: lying still, or hanging still)
      b.pF.copy(b.F); b.pT.copy(b.T); b.held = false;
      // the top: gravity, the wind on a leaning pole, the ground's spring at the foot
      b.vT.y -= G * h;
      if (b.pin && b.k > 0) {
        _a.copy(b.F).addScaledVector(b.rest, b.len).sub(b.T);
        b.vT.addScaledVector(_a, b.k * h);
        b.vT.multiplyScalar(1 - POWER.damp * h);
        const gust = 0.6 + 0.4 * Math.sin(this.t * 1.7 + b.P.x);
        b.vT.x += wx * ws * gust * 0.5 * h; b.vT.z += wz * ws * gust * 0.5 * h;
      } else b.vT.multiplyScalar(1 - 0.12 * h);
      b.T.addScaledVector(b.vT, h);
      if (!b.pin) { b.vF.y -= G * h; b.vF.multiplyScalar(1 - 0.12 * h); b.F.addScaledVector(b.vF, h); }
      for (let it = 0; it < 3; it++) {
        // the pole is rigid
        _a.copy(b.T).sub(b.F);
        const l = _a.length() || 1, e = (l - b.len) / l;
        if (b.pin) b.T.addScaledVector(_a, -e);
        else { b.T.addScaledVector(_a, -e / 2); b.F.addScaledVector(_a, e / 2); }
        // its wires hold the top up: a rope to each pole either side (as long as a wire is left)
        for (const sp of b.P.pl.spans) {
          if (!this.intact(sp)) continue;
          const other = sp.a.prop === b.P ? sp.b.prop : sp.a.prop;
          this.attachAt(other, 0, _b);
          _a.copy(b.T).sub(_b);
          const d = _a.length();
          if (d <= sp.L) continue;
          const c = d - sp.L;
          b.T.addScaledVector(_a, -c / d);
          b.held = true;
          const jerk = c / h;
          if (sp.a.prop === b.P) sp.jerkA = Math.max(sp.jerkA, jerk); else sp.jerkB = Math.max(sp.jerkB, jerk);
          // and pull on the pole at the other end
          if (jerk > 1.2) {
            const ob = other.pl.body || (jerk > 4 && other.state === 'ok' ? this.body(other) : null);
            if (ob && ob !== b) { ob.vT.addScaledVector(_a, jerk * POWER.tug * h * 6 / d); ob.still = 0; ob.frozen = false; }
          }
        }
        // the ground
        for (const [X, V] of b.pin ? [[b.T, b.vT]] : [[b.T, b.vT], [b.F, b.vF]]) {
          const gy = groundHeight(X.x, X.z) + 0.15;
          if (X.y < gy) { X.y = gy; if (V === b.vT && !b.landed && V.y < -3) this.landed(b, -V.y); }
        }
        _a.copy(b.F).add(b.T).multiplyScalar(0.5);
        const gm = groundHeight(_a.x, _a.z) + 0.15;
        if (_a.y < gm) { b.T.y += gm - _a.y; if (!b.pin) b.F.y += gm - _a.y; }
      }
      // velocities from where they went; scraping along the ground slows them
      b.vT.copy(b.T).sub(b.pT).divideScalar(h);
      if (!b.pin) b.vF.copy(b.F).sub(b.pF).divideScalar(h);
      for (const [X, V] of [[b.T, b.vT], [b.F, b.vF]]) if (X.y < groundHeight(X.x, X.z) + 0.2) { V.x *= 1 - 6 * h; V.z *= 1 - 6 * h; if (V.y > 0) V.y *= 0.3; }
    }
  }

  /** A pole's top hits the ground at speed v. */
  landed(b, v) {
    b.landed = true;
    const g = this.game, T = b.T;
    play('pole_fall', { at: T, ref: 45, vol: Math.min(1, 0.4 + v / 12) });
    if (!g) return;
    if (g.effects) { for (let i = 0; i < 4; i++) { const k = i / 3; g.effects.puffAt(b.F.x + (T.x - b.F.x) * k, T.y + 0.2, b.F.z + (T.z - b.F.z) * k, 1.4); } }
    if (g.chips) g.chips(T.clone(), new THREE.Color('#d4d2c8'), 6, 0.05, 4); // the insulators
    // anyone it comes down on
    for (const s of g.soldiers || []) {
      if (!s.alive || s.air || s.perch) continue;
      const [d] = segDist2D(s.x, s.z, b.F.x, b.F.z, T.x, T.z);
      if (d < 0.7 && g.hurtSoldier) g.hurtSoldier(s, 6 + v * 1.5, null, { dir: { x: 0, y: -1, z: 0 }, loc: 0.9, ammo: { name: 'pole', size: 30 }, p: { x: s.x, y: (s.cy ?? 1), z: s.z } });
    }
  }

  stepWires(h) {
    const A = _a, B = _b;
    for (const sp of this.spans) {
      if (!sp.dyn) continue;
      for (const wr of sp.wires) {
        if (wr.still > 2 && !this.moved(sp)) continue;
        sp.active = true;
        const x = wr.x, v = wr.v, p = wr.p, seg = sp.L / SEG;
        this.attachAt(sp.a.prop, wr.w, A); this.attachAt(sp.b.prop, wr.w, B);
        p.set(x);
        for (let j = 1; j < SEG; j++) {
          const i = j * 3;
          v[i + 1] -= G * h;
          const dr = 1 - 0.5 * h;
          v[i] *= dr; v[i + 1] *= dr; v[i + 2] *= dr;
          x[i] += v[i] * h; x[i + 1] += v[i + 1] * h; x[i + 2] += v[i + 2] * h;
        }
        x[0] = A.x; x[1] = A.y; x[2] = A.z; x[SEG * 3] = B.x; x[SEG * 3 + 1] = B.y; x[SEG * 3 + 2] = B.z;
        for (let it = 0; it < 6; it++) {
          for (let k = 0; k < SEG; k++) {
            if (k === wr.cut) continue;
            const i = k * 3, j = i + 3;
            const dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2], d = Math.hypot(dx, dy, dz);
            if (d <= seg) continue; // a cable only pulls
            const e = (d - seg) / d, fi = k === 0 ? 0 : k + 1 === SEG ? 1 : 0.5, fj = k + 1 === SEG ? 0 : k === 0 ? 1 : 0.5;
            x[i] += dx * e * fi; x[i + 1] += dy * e * fi; x[i + 2] += dz * e * fi;
            x[j] -= dx * e * fj; x[j + 1] -= dy * e * fj; x[j + 2] -= dz * e * fj;
          }
          for (let j = 1; j < SEG; j++) {
            const i = j * 3, gy = groundHeight(x[i], x[i + 2]) + 0.05;
            if (x[i + 1] < gy) x[i + 1] = gy;
          }
        }
        let mv = 0;
        wr.ground = false;
        for (let j = 1; j < SEG; j++) {
          const i = j * 3;
          v[i] = (x[i] - p[i]) / h; v[i + 1] = (x[i + 1] - p[i + 1]) / h; v[i + 2] = (x[i + 2] - p[i + 2]) / h;
          if (x[i + 1] < groundHeight(x[i], x[i + 2]) + 0.12) { v[i] *= 1 - 8 * h; v[i + 1] = Math.min(0, v[i + 1]); v[i + 2] *= 1 - 8 * h; wr.ground = true; }
          mv = Math.max(mv, Math.abs(v[i]) + Math.abs(v[i + 1]) + Math.abs(v[i + 2]));
        }
        wr.still = mv < 0.25 ? wr.still + h : 0;
      }
    }
  }
  /** Has either end of this span moved (so its wires must be worked out again)? */
  moved(sp) {
    for (const q of [sp.a, sp.b]) { const b = q.prop.pl.body; if (b && !b.frozen && b.still < 1) return true; }
    return false;
  }

  /** After the physics: jerked wires snap; still poles settle; leaning poles give way. */
  afterStep(dt) {
    for (const sp of this.spans) {
      const j = Math.max(sp.jerkA, sp.jerkB);
      if (j > POWER.jerk[0] && sp.dyn) {
        // the weakest wire left goes first, at the end being pulled
        const ws = sp.wires.filter((w) => w.cut < 0).sort((a, b) => a.str - b.str);
        if (ws.length && ws[0].str < j) {
          const end = sp.jerkA >= sp.jerkB ? 0 : SEG - 1;
          this.snapWire(sp, sp.wires.indexOf(ws[0]), this.rnd() < 0.7 ? end : 1 + Math.floor(this.rnd() * (SEG - 2)));
        }
      }
      sp.jerkA = sp.jerkB = 0;
    }
    for (const b of this.bodies) {
      if (b.frozen) continue;
      const sp = b.vT.length() + (b.pin ? 0 : b.vF.length());
      b.still = sp < 0.2 ? b.still + dt : 0;
      // a crossarm tearing loose: its wires pop off one after another
      if (b.rip && (b.rip -= dt) <= 0) {
        const sp = b.P.pl.spans.filter((o) => this.intact(o))[0];
        if (sp) { const ws = sp.wires.filter((w) => w.cut < 0); this.snapWire(sp, sp.wires.indexOf(ws[0]), sp.a.prop === b.P ? 0 : SEG - 1); b.rip = 0.1 + this.rnd() * 0.5; } else b.rip = 0;
      }
      // hanging on its wires at a slant: one by one they tear off it
      if (b.held && (!b.pin || b.k === 0)) {
        _a.copy(b.T).sub(b.F).normalize();
        const ang = Math.acos(Math.min(1, Math.abs(_a.y))), left = b.P.pl.spans.reduce((n, o) => n + this.intact(o), 0);
        // (the fewer wires left holding it, the harder each one is pulled)
        if (left && this.rnd() < POWER.tear[b.cut > 0 ? 1 : 0] * dt * Math.min(1.5, Math.max(0, (ang - 0.1) / 0.3)) * 3 / left) {
          const sp = b.P.pl.spans.filter((o) => this.intact(o))[0];
          if (sp) { this.wake(sp); const ws = sp.wires.filter((w) => w.cut < 0); this.snapWire(sp, sp.wires.indexOf(ws[Math.floor(this.rnd() * ws.length)]), sp.a.prop === b.P ? 0 : SEG - 1); }
        }
      }
      if (b.pin && b.k > 0) {
        // the ground yields: it stays leaning the way it was pushed, and past a point lets go
        _a.copy(b.T).sub(b.F).normalize();
        const off = Math.acos(Math.max(-1, Math.min(1, _a.dot(b.rest))));
        if (off > POWER.yieldAt) b.rest.lerp(_a, (off - POWER.yieldAt) / off).normalize();
        if (b.rest.y < Math.cos(POWER.give)) {
          b.k = 0;
          play('pole_crack', { at: b.F, ref: 30, vol: 0.5 });
        }
      }
    }
  }

  /** Draw a simulated pole where it is. */
  place(b) {
    if (b.frozen && b.placed) return;
    b.placed = true;
    this.axes(b.P, _X, _Y);
    _Z.crossVectors(_X, _Y);
    _m.makeBasis(_X, _Y, _Z);
    b.mesh.quaternion.setFromRotationMatrix(_m);
    b.mesh.position.copy(b.F).addScaledVector(_Y, -b.cut * b.P.s);
    b.mesh.scale.setScalar(b.P.s);
  }

  drawDyn(sp) {
    let o = sp.n * this.per;
    const pos = this.pos;
    for (const wr of sp.wires) {
      const x = wr.x;
      for (let k = 0; k < SEG; k++) {
        const i = k * 3, j = k === wr.cut ? i : i + 3;
        pos[o] = x[i]; pos[o + 1] = x[i + 1]; pos[o + 2] = x[i + 2];
        pos[o + 3] = x[j]; pos[o + 4] = x[j + 1]; pos[o + 5] = x[j + 2];
        o += 6;
      }
    }
    this.dirty = true;
  }

  /** The power in the lines: faults, breakers, arcs, and anyone who touches a live wire. */
  power(dt, game) {
    const faults = new Map();
    for (const sp of this.spans) {
      if (!sp.dyn || sp.c.state !== 'on') continue;
      const list = faults.get(sp.c) || [];
      for (const wr of sp.wires) {
        const x = wr.x;
        // a broken end on the ground arcs hard; a whole wire lying on the ground less so
        if (wr.cut >= 0) {
          for (const j of [wr.cut, wr.cut + 1]) {
            if (j === 0 || j === SEG) continue;
            if (x[j * 3 + 1] < groundHeight(x[j * 3], x[j * 3 + 2]) + 0.3) list.push({ wr, j, big: true });
          }
        } else if (wr.ground) {
          for (let j = 1; j < SEG; j++) if (x[j * 3 + 1] < groundHeight(x[j * 3], x[j * 3 + 2]) + 0.12) { list.push({ wr, j, big: false }); break; }
        }
      }
      // two wires swinging into each other
      const m = SEG / 2 * 3, [w0, w1, w2] = sp.wires;
      for (const [a, b] of [[w0, w1], [w1, w2]]) {
        if (Math.hypot(a.x[m] - b.x[m], a.x[m + 1] - b.x[m + 1], a.x[m + 2] - b.x[m + 2]) < 0.12 && a.x[m + 1] > groundHeight(a.x[m], a.x[m + 2]) + 1) list.push({ wr: a, j: SEG / 2, big: true, clash: true });
      }
      if (list.length) faults.set(sp.c, list);
    }
    for (const c of this.circuits) {
      const list = faults.get(c);
      if (list) c.damaged = true;
      // a damaged line doesn't stay live for ever: the power is cut, or the wire burns clear
      if (c.damaged && c.state !== 'dead' && (c.life -= dt) <= 0) {
        if (c.state === 'on' && list) { const f = list[0], i = f.j * 3; this.arc(f.wr.x[i], f.wr.x[i + 1], f.wr.x[i + 2], true); }
        c.state = 'dead';
        continue;
      }
      if (c.state === 'off') {
        c.t -= dt;
        if (c.t <= 0) { c.state = 'on'; c.fault = 0; c.was = false; } // the breaker closes again
        continue;
      }
      if (c.state !== 'on') continue;
      if (!list) { c.fault = 0; c.was = false; continue; }
      // a fault: a bang as it starts, then crackling where it touches
      if (!c.was) { const f = list[0], i = f.j * 3; this.arc(f.wr.x[i], f.wr.x[i + 1], f.wr.x[i + 2], true); c.was = true; }
      for (const f of list) {
        if ((f.wr.arcT -= dt) > 0) continue;
        f.wr.arcT = f.big ? 0.08 + this.rnd() * 0.5 : 0.4 + this.rnd() * 1.6;
        const i = f.j * 3;
        this.arc(f.wr.x[i], f.wr.x[i + 1], f.wr.x[i + 2], f.clash || (f.big && this.rnd() < 0.15));
      }
      c.fault += dt;
      if (c.prot && c.fault > c.clear) {
        // the breaker trips; it tries again a few times, then locks out and the line is dead
        c.tries++;
        c.state = c.tries > POWER.tries ? 'dead' : 'off';
        c.t = 1.5 + this.rnd() * 3.5;
        c.clear = 0.3 + this.rnd() * 0.8;
      }
    }
    // anyone touching a live wire (looked at a few times a second)
    this.zapT -= dt;
    if (!game || this.zapT > 0) return;
    this.zapT = 0.15;
    const people = (game.soldiers || []).filter((s) => s.alive), dogs = (game.dogs || []).filter((d) => d.alive);
    for (const sp of this.spans) {
      if (!sp.dyn || sp.c.state !== 'on') continue;
      // only those near the span
      const x0 = Math.min(sp.a.x, sp.b.x) - 12, x1 = Math.max(sp.a.x, sp.b.x) + 12, z0 = Math.min(sp.a.z, sp.b.z) - 12, z1 = Math.max(sp.a.z, sp.b.z) + 12;
      const near = people.filter((s) => s.x > x0 && s.x < x1 && s.z > z0 && s.z < z1), nearDogs = dogs.filter((d) => d.x > x0 && d.x < x1 && d.z > z0 && d.z < z1);
      if (!near.length && !nearDogs.length) continue;
      for (const wr of sp.wires) {
        const x = wr.x;
        for (let k = 0; k < SEG; k++) {
          if (k === wr.cut) continue;
          const i = k * 3;
          const ga = groundHeight(x[i], x[i + 2]), gb = groundHeight(x[i + 3], x[i + 5]);
          if (Math.min(x[i + 1] - ga, x[i + 4] - gb) > POWER.reach) continue;
          for (const s of near) {
            if (!s.alive || s.air || s.perch || s.bail || (s.model && !s.model.visible)) continue;
            if (Math.abs(s.x - x[i]) > 7 && Math.abs(s.x - x[i + 3]) > 7) continue;
            const [d, t] = segDist2D(s.x, s.z, x[i], x[i + 2], x[i + 3], x[i + 5]);
            const y = x[i + 1] + (x[i + 4] - x[i + 1]) * t - (ga + (gb - ga) * t);
            if (y > POWER.reach || d > POWER.touch + (y < 0.3 ? 0.35 : 0)) continue;
            this.zap(s, s.x, ga + (gb - ga) * t + Math.max(0.05, Math.min(y, 1.5)), s.z);
          }
          for (const dg of nearDogs) {
            if (!dg.alive) continue;
            const [d, t] = segDist2D(dg.x, dg.z, x[i], x[i + 2], x[i + 3], x[i + 5]);
            if (d < 0.5 && x[i + 1] + (x[i + 4] - x[i + 1]) * t - (ga + (gb - ga) * t) < 0.6) { this.arc(dg.x, ga, dg.z, true); dg.kill({ x: 0, y: 0, z: 0 }); }
          }
        }
      }
    }
  }

  /** A new battle: every pole back up, every wire whole, every line live. */
  reset() {
    for (const b of this.bodies) this.scene.remove(b.mesh);
    for (const sp of this.spans) { sp.dyn = false; sp.wires = null; sp.jerkA = sp.jerkB = 0; }
    for (const sp of this.spans) for (const q of [sp.a, sp.b]) {
      const pl = q.prop.pl;
      if (pl.stump) { this.scene.remove(pl.stump); pl.stump = null; }
      pl.body = null; pl.hp = POWER.hp;
    }
    this.bodies = [];
    for (const c of this.circuits) Object.assign(c, { state: 'on', tries: 0, t: 0, fault: 0, was: false, damaged: false, life: this.life() });
    for (const sp of this.spans) this.drawStatic(sp);
    this.wires.geometry.attributes.position.needsUpdate = true;
  }
  /** A pole was set to a state by something else (put back up by world.reset, or thrown down by
   *  a crater opening under it): its spans are drawn again. */
  onState(P) {
    if (!P.pl || P.pl.body) return;
    for (const sp of P.pl.spans) if (!sp.dyn) this.drawStatic(sp);
    this.wires.geometry.attributes.position.needsUpdate = true;
  }
}
