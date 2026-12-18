// Living trees. They sway in the wind (a vertex shader on the instanced trees: the crown leans
// downwind and the leaves and fronds flutter, harder in a gust or a storm); a hit sends leaves,
// fronds and twigs flying and may snap a branch; a heavy round splits the trunk, the crown
// tumbling off and the stump staying; a blast or a tank pushes a tree over, and it topples
// (rather than just being there, fallen); trees catch fire from blasts and lightning, burn,
// drop burning fronds, set their neighbours alight and fall. Loose leaves and fronds are blown
// downwind and land. Everything loose is drawn from one small pool.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { Parts, PAINT, cyl, box } from './geom.js';
import { play } from './audio.js';

/** The wind, shared by every tree: { x, z direction, strength } and the clock. */
export const WIND = { time: { value: 0 }, wind: { value: new THREE.Vector3(0.8, 0.6, 1) } };

const SWAY = `
{
#ifdef USE_INSTANCING
  vec3 ip = vec3(instanceMatrix[3]);
  vec3 wl = transpose(mat3(instanceMatrix)) * vec3(uWind.x, 0.0, uWind.y);
  wl = wl / max(length(wl), 1e-4);
#else
  vec3 ip = vec3(0.0); vec3 wl = vec3(1.0, 0.0, 0.0);
#endif
  float g = uWind.z * aSway;
  float ph = ip.x * 0.11 + ip.z * 0.17;
  float gust = 0.65 + 0.35 * sin(uTime * 0.7 + ip.x * 0.013 + ip.z * 0.009);
  float sw = sin(uTime * 1.9 + ph) * 0.6 + sin(uTime * 3.3 + ph * 2.1) * 0.4;
  float h = max(position.y, 0.0);
  float bend = h * h * 0.006 * g * gust * (0.8 + 0.5 * sw);
  transformed.xz += wl.xz * bend;
  transformed.xz += vec2(-wl.z, wl.x) * bend * 0.25 * sin(uTime * 2.3 + ph);
  float fol = smoothstep(2.5, 5.0, position.y);
  transformed.y += sin(uTime * 5.5 + ph + position.x * 3.0 + position.z * 2.0) * (0.04 + length(position.xz) * 0.05) * g * fol;
}`;

function treeMaterial(char) {
  const m = PAINT.clone();
  if (char) m.color.setScalar(0.28);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = WIND.time; sh.uniforms.uWind = WIND.wind;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind; attribute float aSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWAY}`);
  };
  return m;
}
export const TREE_MAT = treeMaterial(false);
const TREE_CHAR = treeMaterial(true);

/** Per style of tree: how tall the trunk is, how high the crown reaches, the colours of its leaves. */
const STYLE = {
  palm: { trunk: 7, top: 7.5, leaf: ['#5e7038', '#6f7e3f', '#8a8a48'], wood: '#7a6448', big: true },
  pine: { trunk: 3, top: 10, leaf: ['#2f4a30', '#36553a'], wood: '#5a4636', big: false },
  broad: { trunk: 3.4, top: 7.5, leaf: ['#4f6a34', '#5a7a3c', '#8a7a3a'], wood: '#5e4a38', big: false },
};
const CHAR = '#26211c';

const GEO = {
  frond: new THREE.BoxGeometry(0.5, 0.05, 2.4),
  leaf: new THREE.PlaneGeometry(0.28, 0.28),
  branch: new THREE.CylinderGeometry(0.04, 0.07, 1.5, 5).rotateX(Math.PI / 2),
  splinter: new THREE.BoxGeometry(0.07, 0.07, 0.7),
};
const mats = new Map();
const mat = (c) => { let m = mats.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }); mats.set(c, m); } return m; };

const MAX = 110;
const tipAxis = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();

export class TreeFx {
  /** world: { scene, setProp, propsNear, burn }. */
  constructor(world, rnd) {
    this.w = world; this.rnd = rnd;
    this.pieces = []; this.cursor = 0;
    this.falling = []; this.burning = []; this.crowns = []; this.stumps = []; this.kicks = new Map();
    this.gale = 1; this.t = 0; this.gustT = 0; this.fx = null; this.dir = { x: 0.8, z: 0.6 };
    this.wood = new THREE.MeshLambertMaterial({ color: '#7a6448' });
  }
  attach(game) { this.fx = game.effects; }
  setGale(k) { this.gale = k; }

  // ---- loose pieces ----------------------------------------------------------------------
  piece(kind, x, y, z, vx, vy, vz, color) {
    let pc;
    if (this.pieces.length < MAX) {
      pc = { mesh: new THREE.Mesh(GEO[kind], mat(color)), v: new THREE.Vector3(), w: new THREE.Vector3() };
      this.w.scene.add(pc.mesh);
      this.pieces.push(pc);
    } else { pc = this.pieces[this.cursor++ % MAX]; pc.mesh.geometry = GEO[kind]; pc.mesh.material = mat(color); }
    const rnd = this.rnd;
    pc.kind = kind; pc.landed = false; pc.t = 0;
    pc.light = kind === 'leaf' ? 1.5 : kind === 'frond' ? 0.7 : 0;
    pc.mesh.visible = true; pc.mesh.scale.setScalar(1);
    pc.mesh.position.set(x, y, z);
    pc.mesh.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    pc.v.set(vx, vy, vz);
    pc.w.set((rnd() - 0.5) * 12, (rnd() - 0.5) * 12, (rnd() - 0.5) * 12);
    return pc;
  }
  /** Leaves, fronds and twigs thrown off a tree p from around point P, thrown along (dx, dz). */
  burst(p, P, n, dx = 0, dz = 0, power = 1, burnt = false) {
    const st = STYLE[p.mesh.userData.style] || STYLE.palm, rnd = this.rnd;
    const frondy = st.big;
    for (let i = 0; i < n; i++) {
      const r = rnd(), col = burnt ? CHAR : st.leaf[Math.floor(rnd() * st.leaf.length)];
      const kind = r < (frondy ? 0.35 : 0.08) ? 'frond' : r < 0.9 ? 'leaf' : 'branch';
      const s = (2 + rnd() * 4) * power;
      this.piece(kind, P.x + (rnd() - 0.5) * 1.5, P.y + (rnd() - 0.3) * 1.5, P.z + (rnd() - 0.5) * 1.5,
        dx * s * 0.5 + (rnd() - 0.5) * s, 1 + rnd() * 3 * power, dz * s * 0.5 + (rnd() - 0.5) * s, kind === 'branch' ? st.wood : col);
    }
  }
  crownAt(p) { const st = STYLE[p.mesh.userData.style] || STYLE.palm; return { x: p.x, y: p.y + st.top * p.s * 0.85, z: p.z, st }; }

  /** A shock wave has swept from P past radius a to b: trees in the band are shaken hard and shed
   *  leaves and fronds, and loose pieces in it are flung outwards. power 0..1. */
  shock(P, a, b, power) {
    for (const p of this.w.propsNear(P.x, P.z, b + 2)) {
      if (p.kind !== 'palm' || p.state !== 'ok') continue;
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d < a || d >= b) continue;
      const k = power * (1 - Math.min(1, d / 70));
      this.kicks.set(p, Math.max(this.kicks.get(p) || 0, k));
      const dx = (p.x - P.x) / (d || 1), dz = (p.z - P.z) / (d || 1);
      this.burst(p, this.crownAt(p), 3 + Math.round(k * 10), dx, dz, 1 + k * 2, p.burnt);
    }
    for (const pc of this.pieces) {
      if (!pc.mesh.visible) continue;
      const m = pc.mesh.position, d = Math.hypot(m.x - P.x, m.z - P.z);
      if (d < a || d >= b) continue;
      const k = power * (1 - Math.min(1, d / 70)), h = d || 1;
      pc.landed = false; pc.t = 0;
      pc.v.x += (m.x - P.x) / h * 14 * k; pc.v.z += (m.z - P.z) / h * 14 * k; pc.v.y += 4 * k + 1;
    }
  }

  // ---- what happens to a tree ----------------------------------------------------------------
  /** A round strikes tree p at P, heading dir {x, z}: leaves fly; a heavy hit splits or fells it. */
  hit(p, ammo, P, dir) {
    if (p.state !== 'ok') return;
    const heavy = ammo.size >= 85, dx = Math.sin(dir), dz = Math.cos(dir);
    this.burst(p, P, heavy ? 14 : 3, dx, dz, heavy ? 1.6 : 0.8, p.burnt);
    p.hp -= ammo.dmg;
    if (p.hp > 0) { if (heavy || this.rnd() < 0.06) this.burst(p, P, 1, dx, dz, 1, p.burnt); return; }
    const st = STYLE[p.mesh.userData.style] || STYLE.palm;
    const hy = P.y - p.y;
    if (heavy && hy > 1.3 * p.s && hy < st.trunk * p.s * 0.9 && this.rnd() < 0.7) this.split(p, Math.min(hy, st.trunk * p.s - 0.5), dir);
    else this.fell(p, dir, 1.3);
    play('tree_fall', { at: P, ref: 30, vol: 0.8 });
  }

  /** A blast d metres from tree p (radius r): it's stripped, scorched, set alight or felled. */
  blast(p, d, r, dir) {
    if (p.state !== 'ok') return;
    const dx = Math.sin(dir), dz = Math.cos(dir), C = this.crownAt(p);
    this.burst(p, C, Math.round(12 * (1 - d / (r * 1.3))) + 3, dx, dz, 1.8, p.burnt);
    if (d < r * 0.9) { this.fell(p, dir, 1.8); if (this.rnd() < 0.5) this.ignite(p); }
    else if (this.rnd() < 0.5) this.ignite(p);
  }

  /** Tree p goes over, toppling about its foot towards dir. */
  fell(p, dir, power = 1) {
    if (p.state !== 'ok') return;
    const rnd = this.rnd;
    p.fallAng = Math.PI / 2 * (0.86 + rnd() * 0.08);
    this.w.setProp(p, 'gone');
    const m = new THREE.Mesh(p.mesh.userData.plain, p.burnt ? TREE_CHAR : TREE_MAT);
    m.position.set(p.x, p.y - 0.05, p.z); m.scale.setScalar(p.s); m.quaternion.copy(p.rot);
    this.w.scene.add(m);
    this.falling.push({ p, m, dir: dir ?? rnd() * 6.28, a: 0, om: 0.15, power, bounced: 0 });
    const C = this.crownAt(p);
    this.burst(p, C, 6, Math.sin(dir || 0), Math.cos(dir || 0), 1, p.burnt);
  }

  /** A heavy round splits the trunk at height cut: the stump stays, the crown tumbles away. */
  split(p, cut, dir) {
    const rnd = this.rnd, st = STYLE[p.mesh.userData.style] || STYLE.palm, s = p.s;
    this.w.setProp(p, 'gone');
    const col = p.burnt ? CHAR : st.wood;
    // the stump, its top jagged
    const sp = new Parts();
    sp.add(cyl(0.2 * s, 0.26 * s, cut, 6, 'y', { y: cut / 2 }), col);
    sp.add(new THREE.ConeGeometry(0.18 * s, 0.5 * s, 4).translate(0.04, cut + 0.2 * s, 0), new THREE.Color(col).offsetHSL(0, 0, 0.1));
    const stump = sp.mesh(PAINT);
    stump.position.set(p.x, p.y - 0.05, p.z); stump.rotation.y = rnd() * 6;
    this.w.scene.add(stump); this.stumps.push(stump);
    // the crown: what's above the cut
    const cp = new Parts(), th = Math.max(0.3, st.trunk * s - cut);
    cp.add(cyl(0.16 * s, 0.2 * s, th, 6, 'y', { y: th / 2 }), col);
    const bc = p.burnt ? [CHAR, CHAR, CHAR] : st.leaf;
    const lift = (st.trunk * s - cut);
    if (p.mesh.userData.style === 'palm') {
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; cp.add(box(0.5 * s, 0.06, 2.8 * s, { x: Math.sin(a) * 1.2 * s, y: lift - 0.1, z: Math.cos(a) * 1.2 * s, ry: a, rx: 0.35 }), bc[k % bc.length]); }
    } else if (p.mesh.userData.style === 'pine') {
      for (let k = 0; k < 3; k++) { const y = (3 + k * 2) * s - cut; if (y > -0.5) cp.add(new THREE.ConeGeometry((2.4 - k * 0.6) * s, 3.2 * s, 7).translate(0, y, 0), bc[k % bc.length]); }
    } else {
      cp.add(new THREE.IcosahedronGeometry(2.6 * s, 0).scale(1, 0.85, 1).translate(0, 4.6 * s - cut, 0), bc[0]);
      cp.add(new THREE.IcosahedronGeometry(1.7 * s, 0).translate(1.2 * s, 5.6 * s - cut, 0.6 * s), bc[1 % bc.length]);
    }
    const crown = cp.mesh(PAINT);
    const dx = Math.sin(dir), dz = Math.cos(dir), sp0 = 3 + rnd() * 3;
    crown.position.set(p.x, p.y + cut, p.z); crown.rotation.y = rnd() * 6;
    this.w.scene.add(crown);
    this.crowns.push({ m: crown, v: new THREE.Vector3(dx * sp0, 2.5 + rnd() * 2, dz * sp0), a: 0, om: 2 + rnd() * 2, ax: new THREE.Vector3(Math.cos(dir), 0, -Math.sin(dir)), q0: crown.quaternion.clone(), top: lift + 4 * s, done: false });
    // splinters and the leaves it carried
    const P = { x: p.x, y: p.y + cut, z: p.z };
    for (let i = 0; i < 9; i++) this.piece('splinter', P.x, P.y, P.z, dx * 3 + (rnd() - 0.5) * 7, 1 + rnd() * 5, dz * 3 + (rnd() - 0.5) * 7, col);
    this.burst(p, { x: P.x, y: P.y + 1, z: P.z }, 10, dx, dz, 1.4, p.burnt);
    if (this.fx) this.fx.puffAt(P.x, P.y, P.z, 3);
  }

  /** Set a tree alight (at most a dozen burn at a time). */
  ignite(p) {
    if (p.burning || p.state !== 'ok' || p.burnt && this.rnd() < 0.7 || this.burning.length >= 12 || !this.fx) return;
    const C = this.crownAt(p), life = 28 + this.rnd() * 25;
    this.w.burn(p);
    p.burning = { t: 0, life, next: 0.5 };
    this.fx.fireSource(C.x, C.y - 1, C.z, 1.3 * p.s, 'black', life);
    this.burning.push(p);
  }

  // ---- each frame ----------------------------------------------------------------------------
  update(dt, cam) {
    this.t = (this.t + dt) % 4000;
    const rnd = this.rnd, t = this.t;
    // the wind: a slowly turning direction, gusting
    const ang = 0.6 + Math.sin(t * 0.02) * 0.6 + Math.sin(t * 0.07) * 0.2;
    const gust = Math.max(0.35, 0.8 + 0.3 * Math.sin(t * 0.37) * Math.sin(t * 0.11 + 1) + 0.2 * Math.sin(t * 1.3));
    const str = this.gale * gust;
    this.dir.x = Math.cos(ang); this.dir.z = Math.sin(ang);
    WIND.time.value = t; WIND.wind.value.set(this.dir.x, this.dir.z, str);
    // a gust takes leaves and fronds off trees near the camera
    this.gustT -= dt;
    if (this.gustT <= 0) {
      this.gustT = 0.5 / Math.max(0.3, str * str);
      const trees = this.w.propsNear(cam.x, cam.z, 70).filter((p) => p.kind === 'palm' && p.state === 'ok');
      if (trees.length && (str > 1.15 || rnd() < 0.2)) {
        const p = trees[Math.floor(rnd() * trees.length)], C = this.crownAt(p);
        this.burst(p, C, str > 2 ? 3 : 1, this.dir.x, this.dir.z, 1.4 + str, p.burnt);
      }
    }
    // trees shaken by a shock wave: the sway is turned up and dies away
    for (const [p, k] of this.kicks) {
      const sway = p.mesh.geometry.attributes.aSway, nk = k * Math.exp(-dt * 1.4);
      if (nk < 0.03 || p.state !== 'ok') { this.kicks.delete(p); if (sway && p.state === 'ok') { sway.array[p.i] = 1; sway.needsUpdate = true; } continue; }
      this.kicks.set(p, nk);
      if (sway) { sway.array[p.i] = 1 + nk * 5; sway.needsUpdate = true; }
    }
    // loose leaves, fronds and branches
    const wx = this.dir.x * str * 3.5, wz = this.dir.z * str * 3.5;
    for (const pc of this.pieces) {
      const m = pc.mesh;
      if (!m.visible) continue;
      pc.t += dt;
      if (pc.landed) {
        if (pc.t > 40) { m.scale.multiplyScalar(0.94); if (m.scale.x < 0.1) m.visible = false; }
        continue;
      }
      if (pc.light) { pc.v.x += (wx - pc.v.x) * dt * pc.light; pc.v.z += (wz - pc.v.z) * dt * pc.light; pc.v.y -= (pc.kind === 'leaf' ? 2.2 : 5) * dt; pc.v.multiplyScalar(1 - dt * 0.3); } else pc.v.y -= 13 * dt;
      m.position.addScaledVector(pc.v, dt);
      m.rotation.x += pc.w.x * dt; m.rotation.y += pc.w.y * dt; m.rotation.z += pc.w.z * dt;
      const gy = groundHeight(m.position.x, m.position.z) + 0.05;
      if (m.position.y < gy) {
        m.position.y = gy;
        if (pc.light || pc.v.y > -3) { pc.landed = true; pc.t = 0; m.rotation.set(pc.kind === 'leaf' ? -Math.PI / 2 : 0, m.rotation.y, 0); }
        else { pc.v.y *= -0.3; pc.v.x *= 0.5; pc.v.z *= 0.5; pc.w.multiplyScalar(0.5); }
      }
    }
    // trees going over
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i], p = f.p;
      f.om += (1.4 + 7 * Math.sin(Math.min(f.a, 1.4) + 0.15)) * f.power * dt;
      f.a += f.om * dt;
      if (f.a >= p.fallAng) {
        f.a = p.fallAng;
        if (f.bounced < 1) { f.om = -f.om * 0.25; f.bounced++; if (this.fx) this.fx.puffAt(p.x + Math.sin(f.dir) * 5, p.y + 0.5, p.z + Math.cos(f.dir) * 5, 2.2); play('crush', { at: { x: p.x, y: p.y, z: p.z }, ref: 40, vol: 0.6 }); }
        else { f.done = true; }
      }
      tipAxis.set(Math.cos(f.dir), 0, -Math.sin(f.dir));
      f.m.quaternion.copy(p.rot).premultiply(qa.setFromAxisAngle(tipAxis, f.a));
      if (f.done) {
        this.w.scene.remove(f.m);
        this.w.setProp(p, 'fallen', f.dir);
        this.falling.splice(i, 1);
      }
    }
    // crowns tumbling off split trunks
    for (const c of this.crowns) {
      if (c.done) continue;
      c.v.y -= 14 * dt;
      c.m.position.addScaledVector(c.v, dt);
      c.a = Math.min(1.45, c.a + c.om * dt);
      qb.setFromAxisAngle(c.ax, c.a);
      c.m.quaternion.copy(c.q0).premultiply(qb);
      const gy = groundHeight(c.m.position.x, c.m.position.z) + 0.5;
      if (c.m.position.y < gy && c.v.y < 0) {
        if (c.v.y < -4) { c.v.y *= -0.25; c.v.x *= 0.5; c.v.z *= 0.5; if (this.fx) this.fx.puffAt(c.m.position.x, gy, c.m.position.z, 2); play('crush', { at: c.m.position, ref: 40, vol: 0.5 }); }
        else { c.m.position.y = gy; c.done = true; c.a = 1.45; qb.setFromAxisAngle(c.ax, 1.45); c.m.quaternion.copy(c.q0).premultiply(qb); }
      }
    }
    // trees on fire: dropping burning fronds, setting the next one alight, and going over
    for (let i = this.burning.length - 1; i >= 0; i--) {
      const p = this.burning[i], b = p.burning;
      if (!b || p.state !== 'ok') { p.burning = null; this.burning.splice(i, 1); continue; }
      b.t += dt;
      if ((b.next -= dt) <= 0) {
        b.next = 0.8 + rnd();
        const C = this.crownAt(p);
        this.burst(p, C, 2, this.dir.x, this.dir.z, 0.7, true);
        if (rnd() < 0.35) for (const o of this.w.propsNear(p.x, p.z, 9)) if (o.kind === 'palm' && o.state === 'ok' && !o.burning && !o.burnt && rnd() < 0.3) { this.ignite(o); break; }
      }
      if (b.t > b.life * 0.7 && rnd() < dt * 0.25) { p.burning = null; this.burning.splice(i, 1); this.fell(p, Math.atan2(this.dir.x, this.dir.z) + (rnd() - 0.5), 0.9); continue; }
      if (b.t > b.life) { p.burning = null; this.burning.splice(i, 1); }
    }
  }

  /** A new battle: every piece, stump and fire gone. */
  reset() {
    for (const f of this.falling) this.w.scene.remove(f.m);
    for (const c of this.crowns) { this.w.scene.remove(c.m); c.m.geometry.dispose(); }
    for (const s of this.stumps) { this.w.scene.remove(s); s.geometry.dispose(); }
    for (const pc of this.pieces) pc.mesh.visible = false;
    for (const p of this.burning) p.burning = null;
    this.falling = []; this.crowns = []; this.stumps = []; this.burning = []; this.kicks.clear();
  }
}
