// Big buildings come apart a piece at a time. An office block, the car park or a stand of the
// stadium (landmarks.js) is built as sections, bays side by side and a storey or two high, all
// in one mesh. Shellfire wears down the section it strikes, and the ones beside it a little; a
// section worn through shatters where it stands into pieces (concrete chunks, dust) and
// components (floor slabs, columns, rebar, window frames, air conditioners, water tanks, seats,
// a stripped car off a deck), and leaves a heap. Whatever stood on it has lost its support and
// comes down a moment later: each section falls whole, tipping as it goes, and breaks up on
// the ground, crushing whoever is under it. Too little left standing, and the rest goes too.
//
// Pure helpers (tested): sectionAt, supported, toLocal. BigBreak does the rest for the game.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Parts, PAINT, box, cyl } from './geom.js';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import { tidy } from './breakage.js';

const rnd = Math.random;

/** A building's sections, merged into one geometry: list [{ i, j, x0, x1, z0, z1, y0, y1, hp,
 *  kind, comps, parts }] (local coordinates, y up from the base). Each keeps its own geometry
 *  (to fall as a piece) and its run of vertices in the merged one (to vanish from it). */
export function sectionGeometry(list) {
  const geos = list.map((s) => s.parts.geometry());
  const g = mergeGeometries(geos, false);
  g.computeBoundingSphere();
  let start = 0;
  list.forEach((s, k) => {
    const n = geos[k].attributes.position.count;
    s.start = start; s.count = n; s.geo = geos[k]; s.hp0 = s.hp; s.state = 'up';
    start += n;
    delete s.parts;
  });
  return g;
}

/** World (x, z) to building-local, as inFootprint reckons it. */
export function toLocal(b, x, z) {
  const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}
/** Building-local (x, z) back to the world. */
export function toWorld(b, lx, lz) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  return { x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c };
}

/** The standing section nearest a local point (inside it, if any is). */
export function sectionAt(b, lx, ly, lz) {
  let best = null, bd = Infinity;
  for (const s of b.sections) {
    if (s.state !== 'up') continue;
    const dx = Math.max(s.x0 - lx, 0, lx - s.x1), dy = Math.max(s.y0 - ly, 0, ly - s.y1), dz = Math.max(s.z0 - lz, 0, lz - s.z1);
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

/** Is a section held up: on the ground, or on a standing section under it? */
export function supported(b, s) {
  if (s.j === 0) return true;
  return b.sections.some((t) => t.state === 'up' && t.j === s.j - 1 && t.x0 < s.x1 - 0.1 && t.x1 > s.x0 + 0.1 && t.z0 < s.z1 - 0.1 && t.z1 > s.z0 + 0.1);
}

/** The height of what's still standing at a local point (0: nothing). */
export function heightAt(b, lx, lz) {
  let h = 0;
  for (const s of b.sections) if (s.state === 'up' && lx >= s.x0 - 0.3 && lx <= s.x1 + 0.3 && lz >= s.z0 - 0.3 && lz <= s.z1 + 0.3) h = Math.max(h, s.y1);
  return h;
}

/** Put a building's sections back up (a new battle). */
export function resetSections(b) {
  if (!b.sections) return;
  const pos = b.mesh.geometry.attributes.position;
  pos.array.set(b.orig);
  pos.needsUpdate = true;
  for (const s of b.sections) { s.state = s.base ? 'base' : 'up'; s.hp = s.hp0; s.fallAt = 0; for (const h of s.holes || []) h.visible = true; s.holes = []; }
  b.h = b.h0;
}

// ---- components: the recognisable bits a broken section throws out ----------------------------

const STEEL = '#3a3632', GLASS = '#26323a';
function component(kind, col) {
  const p = new Parts(), c = new THREE.Color(col);
  let rest;
  switch (kind) {
    case 'slab': { const w = 1.6 + rnd() * 2, d = 1.2 + rnd() * 1.6; p.add(box(w, 0.28, d), c.clone().offsetHSL(0, 0, -0.05)); p.add(box(0.06, 0.06, d + 0.5, { x: w * 0.3, y: 0.02 }), STEEL); rest = 0.14; break; }
    case 'column': p.add(box(0.5, 2.4 + rnd() * 1.2, 0.5), c); p.add(box(0.05, 0.6, 0.05, { y: 1.6 }), STEEL); rest = 0.25; break;
    case 'beam': p.add(box(0.4, 0.5, 3 + rnd() * 2), c); rest = 0.2; break;
    case 'rebar': for (let k = 0; k < 4; k++) p.add(box(0.04, 0.04, 2.6 + rnd(), { x: (k - 1.5) * 0.12, z: (rnd() - 0.5) * 0.4, ry: (rnd() - 0.5) * 0.4, rx: (rnd() - 0.5) * 0.3 }), STEEL); rest = 0.04; break;
    case 'window': p.add(box(1.5, 1.2, 0.06), GLASS); for (const y of [-0.6, 0.6]) p.add(box(1.6, 0.08, 0.1, { y }), '#5a5550'); for (const x of [-0.78, 0.78]) p.add(box(0.08, 1.3, 0.1, { x }), '#5a5550'); rest = 0.06; break;
    case 'ac': p.add(box(0.9, 0.6, 0.5), '#cfcac0'); p.add(cyl(0.2, 0.2, 0.05, 8, 'z', { z: 0.26 }), '#3a3a3a'); rest = 0.25; break;
    case 'desk': p.add(box(1.4, 0.06, 0.7, { y: 0.36 }), '#6a5038'); for (const x of [-0.6, 0.6]) p.add(box(0.06, 0.72, 0.6, { x }), '#4a3a2a'); rest = 0.36; break;
    case 'tank': p.add(cyl(0.8, 0.8, 1.6, 8, 'y'), '#d8d8d0'); rest = 0.8; break;
    case 'barrier': p.add(box(3 + rnd() * 2, 1, 0.25), '#b4aea2'); rest = 0.12; break;
    case 'car': p.add(box(1.8, 0.7, 4.2, { y: 0.1 }), ['#4a4440', '#6a5a4a', '#3a4a5a', '#7a2a22'][Math.floor(rnd() * 4)]); p.add(box(1.6, 0.5, 2, { y: 0.65, z: -0.2 }), GLASS); rest = 0.45; break;
    case 'terrace': p.add(box(3 + rnd() * 2, 0.5, 1.3), c); p.add(box(3, 0.12, 1.1, { y: 0.31 }), '#5a7a9a'); rest = 0.25; break;
    case 'seats': for (let k = 0; k < 5; k++) p.add(box(0.45, 0.4, 0.45, { x: (k - 2) * 0.5 }), rnd() < 0.5 ? '#5a7a9a' : '#7a8f9e'); rest = 0.2; break;
    case 'roofsheet': p.add(box(3 + rnd() * 2, 0.08, 2 + rnd() * 2), '#8a8a86'); rest = 0.04; break;
    default: p.add(new THREE.DodecahedronGeometry(0.5 + rnd() * 0.5, 0).scale(1, 0.6, 1), c); rest = 0.3;
  }
  const m = p.mesh(PAINT);
  m.castShadow = true;
  return { m, rest };
}

/** What a section of each kind is made of, beyond concrete. */
const COMPS = {
  office: ['slab', 'slab', 'column', 'beam', 'rebar', 'window', 'window', 'window', 'ac', 'desk'],
  officeTop: ['slab', 'tank', 'ac', 'rebar', 'window', 'beam'],
  deck: ['slab', 'slab', 'column', 'column', 'rebar', 'barrier', 'car'],
  stand: ['terrace', 'terrace', 'seats', 'seats', 'rebar', 'column'],
  standRoof: ['roofsheet', 'roofsheet', 'beam', 'terrace', 'seats', 'rebar'],
  stair: ['slab', 'column', 'rebar', 'beam'],
};

const MAX_FALLING = 10;

export class BigBreak {
  constructor(game) {
    this.g = game;
    this.falling = [];
  }

  clear() {
    for (const f of this.falling) this.g.world.scene.remove(f.obj);
    this.falling.length = 0;
  }

  /** Shellfire on a big building: the section struck takes it, those beside a share. */
  damage(b, dmg, P, hole) {
    const L = toLocal(b, P.x, P.z), ly = P.y - b.y;
    const s = sectionAt(b, L.x, ly, L.z);
    if (!s) return;
    s.hp -= dmg;
    for (const t of b.sections) {
      if (t === s || t.state !== 'up') continue;
      if (Math.abs(t.i - s.i) + Math.abs(t.j - s.j) === 1) t.hp -= dmg * 0.2;
    }
    b.hp = b.sections.reduce((a, t) => a + (t.state === 'up' ? Math.max(0, t.hp) : 0), 0);
    if (hole && b.holes && b.holes.length) (s.holes ||= []).push(b.holes[b.holes.length - 1]);
    if (s.hp <= 0) this.shatter(b, s, P);
    // neighbours worn through by the splash go too
    for (const t of b.sections) if (t.state === 'up' && t.hp <= 0) this.shatter(b, t, P);
  }

  /** A tank driving into a big building: the ground-floor section it hits takes the blow; if
   *  it's gone (or goes), the way is open. Returns true if the tank may carry on. */
  ram(u, b, speed) {
    const st = u.st, f = Math.sign(speed) || 1;
    const reach = u.spec.length / 2;
    const fx = st.x + Math.sin(st.heading) * f * reach, fz = st.z + Math.cos(st.heading) * f * reach;
    const L = toLocal(b, fx, fz), C = toLocal(b, st.x, st.z);
    const open = (q) => heightAt(b, q.x, q.z) < 1.5;
    if (open(L) && open(C)) return true;
    const now = this.g.time;
    if (Math.abs(speed) > 1.5 && now - (u.ramT || -9) > 0.6) {
      u.ramT = now;
      const s = sectionAt(b, L.x, 1, L.z);
      if (s && s.j === 0) {
        const dmg = 40 * speed * speed * (u.spec.mass ? u.spec.mass / 60000 : 1);
        s.hp -= dmg;
        const P = new THREE.Vector3(fx, st.y + 1.2, fz);
        this.g.chips(P, new THREE.Color(b.color), 8, 0.2, 4);
        this.g.effects.dust(fx, st.y + 1, fz, 0, 0, 2);
        if (s.hp <= 0) { this.shatter(b, s, P); return true; }
      }
    }
    return false;
  }

  /** Bring the whole building down (a big bomb, or nothing much left of it). */
  fell(b, P) {
    for (const s of b.sections) if (s.state === 'up' && !s.fallAt) s.fallAt = this.g.time + 0.1 + s.j * 0.18 + rnd() * 0.3;
    if (P) play('collapse', { at: P, ref: 80, vol: 1 });
  }

  /** Take a section out of the building's mesh. */
  hide(b, s) {
    s.state = 'gone';
    const pos = b.mesh.geometry.attributes.position, a = pos.array;
    for (let k = s.start * 3; k < (s.start + s.count) * 3; k++) a[k] = 0;
    pos.needsUpdate = true;
    for (const h of s.holes || []) h.visible = false;
  }

  /** A section worn through: it shatters where it stands. */
  shatter(b, s, P) {
    if (s.state !== 'up') return;
    this.hide(b, s);
    const c = { x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2, z: (s.z0 + s.z1) / 2 };
    const W = toWorld(b, c.x, c.z);
    const at = new THREE.Vector3(W.x, b.y + c.y, W.z);
    this.burst(b, s, at, P || at, 1, b.y + s.y0);
    this.after(b, at);
  }

  /** Everything that follows a section going: what stood on it comes down, the people on the
   *  roof above it fall, and with too little left the rest of the building goes too. */
  after(b, at) {
    const g = this.g, now = g.time;
    for (const t of b.sections) if (t.state === 'up' && !t.fallAt && !supported(b, t)) t.fallAt = now + 0.2 + rnd() * 0.35;
    const up = b.sections.filter((t) => t.state === 'up').length;
    if (up && up / b.sections.length < 0.3) this.fell(b, null);
    let top = 0;
    for (const t of b.sections) if (t.state === 'up') top = Math.max(top, t.y1);
    b.h = Math.max(0.5, top);
    b.hp = b.sections.reduce((a, t) => a + (t.state === 'up' ? Math.max(0, t.hp) : 0), 0);
    if (!up && b.alive) {
      b.alive = false;
      b.mesh.visible = false;
    }
    // the people on top of it
    for (const sd of g.soldiers) {
      if (!sd.perch || sd.perch.b !== b) continue;
      const L = toLocal(b, sd.x, sd.z);
      if (heightAt(b, L.x, L.z) < sd.perch.y - b.y - 1.5) sd.fallFromRoof();
    }
    if (at) g.residents && g.residents(b);
  }

  /** Pieces and components out of a section's volume (pushed away from P), dust, a heap. base:
   *  the height the section's bottom is at (where it stood, or where it came down). */
  burst(b, s, at, P, power, base) {
    const g = this.g, fx = g.effects, col = new THREE.Color(b.color);
    const w = s.x1 - s.x0, d = s.z1 - s.z0, h = s.y1 - s.y0;
    const big = Math.min(1.5, Math.sqrt(w * d * h) / 25);
    // concrete chunks
    const n = Math.round(10 + 14 * big);
    for (let k = 0; k < n; k++) {
      const lx = s.x0 + rnd() * w, lz = s.z0 + rnd() * d, W = toWorld(b, lx, lz), y = base + rnd() * h;
      const dx = W.x - P.x, dz = W.z - P.z, l = Math.hypot(dx, dz) || 1, sp = (2 + rnd() * 5) * power;
      fx.bricks.spawn({ x: W.x, y, z: W.z, vx: dx / l * sp, vy: 1 + rnd() * 4 * power, vz: dz / l * sp, life: 6 + rnd() * 6, s0: 0.25 + rnd() * 0.55, color: col.clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.12), drag: 0.1, grav: 13, spin: 2 + rnd() * 4, bounce: true, shard: true });
    }
    // components
    const kinds = COMPS[s.kind] || COMPS.office;
    const m = Math.round(4 + 4 * big);
    for (let k = 0; k < m; k++) {
      const { m: obj, rest } = component(kinds[Math.floor(rnd() * kinds.length)], b.color);
      const lx = s.x0 + rnd() * w, lz = s.z0 + rnd() * d, W = toWorld(b, lx, lz);
      obj.position.set(W.x, base + rnd() * h, W.z);
      obj.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      const dx = W.x - P.x, dz = W.z - P.z, l = Math.hypot(dx, dz) || 1, sp = (1 + rnd() * 4) * power;
      g.world.scene.add(obj);
      g.tossed.push({ obj, v: new THREE.Vector3(dx / l * sp, 1 + rnd() * 3 * power, dz / l * sp), w: new THREE.Vector3(rnd() * 3, rnd() * 2, rnd() * 3), rest, bounce: 0.15, loose: true });
    }
    tidy(g.tossed, g.world.scene);
    // the dust of it
    for (let k = 0; k < 6 + 6 * big; k++) {
      const W = toWorld(b, s.x0 + rnd() * w, s.z0 + rnd() * d);
      fx.dust(W.x, base + rnd() * h, W.z, (rnd() - 0.5) * 3, (rnd() - 0.5) * 3, 2 + big * 2);
    }
    this.heap(b, s);
    play(big > 0.6 ? 'collapse' : 'brick_debris', { at, ref: 60, vol: 0.7 + 0.3 * Math.min(1, big) });
  }

  /** A heap of what a section was, on the ground under it. */
  heap(b, s) {
    const p = new Parts(), w = s.x1 - s.x0, d = s.z1 - s.z0;
    const n = 3 + Math.round(Math.min(4, (w * d) / 60));
    const hh = Math.min(2.5, 0.5 + (s.y1 - s.y0) * 0.12);
    for (let k = 0; k < n; k++) {
      p.add(new THREE.DodecahedronGeometry(1, 0).scale(w * (0.2 + rnd() * 0.2), hh * (0.5 + rnd() * 0.6), d * (0.2 + rnd() * 0.2)).translate(s.x0 + w * (0.2 + rnd() * 0.6), 0.1, s.z0 + d * (0.2 + rnd() * 0.6)), new THREE.Color(b.color).offsetHSL(0, 0, -0.06 - rnd() * 0.1));
    }
    const m = p.mesh(PAINT);
    m.position.set(b.x, b.y + 0.3, b.z);
    m.rotation.y = b.rot;
    this.g.world.scene.add(m);
    (b.debris ||= []).push(m);
  }

  /** A section with nothing under it drops whole, tipping, and breaks up on the ground. */
  drop(b, s) {
    if (s.state !== 'up') return;
    const c = { x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2, z: (s.z0 + s.z1) / 2 };
    const W = toWorld(b, c.x, c.z);
    this.hide(b, s);
    if (this.falling.length >= MAX_FALLING) { this.shatter2(b, s, new THREE.Vector3(W.x, b.y + c.y, W.z)); return; }
    const pivot = new THREE.Group();
    pivot.rotation.order = 'YXZ';
    pivot.position.set(W.x, b.y + c.y, W.z);
    pivot.rotation.y = b.rot;
    const m = new THREE.Mesh(s.geo, PAINT);
    m.position.set(-c.x, -c.y, -c.z);
    m.castShadow = true;
    pivot.add(m);
    this.g.world.scene.add(pivot);
    // it leans away from the building's middle as it goes
    const out = Math.hypot(c.x, c.z) > 1 ? 1 : 0;
    this.falling.push({ b, s, obj: pivot, vy: -0.5, wx: (c.z > 0 ? 1 : -1) * out * (0.3 + rnd() * 0.4), wz: (c.x > 0 ? -1 : 1) * out * (0.3 + rnd() * 0.4), half: (s.y1 - s.y0) / 2 });
    play('collapse', { at: pivot.position, ref: 70, vol: 0.8 });
    // what stood on it follows it down a moment later
    const now = this.g.time;
    for (const t of b.sections) if (t.state === 'up' && !t.fallAt && !supported(b, t)) t.fallAt = now + 0.15 + rnd() * 0.25;
  }

  /** It hits the ground (the section has already left the mesh). */
  shatter2(b, s, at) {
    const base = groundHeight(at.x, at.z) + 0.3, h = Math.min(4, s.y1 - s.y0);
    this.burst(b, { ...s, y0: 0, y1: h }, at, new THREE.Vector3(at.x, base - 5, at.z), 0.7, base);
    this.crush(b, s);
    this.after(b, null);
  }

  /** Whoever is under a falling section. */
  crush(b, s) {
    const g = this.g;
    const inside = (x, z, r) => { const L = toLocal(b, x, z); return L.x > s.x0 - r && L.x < s.x1 + r && L.z > s.z0 - r && L.z < s.z1 + r; };
    const k = Math.min(1, (s.y1 - s.y0) * (s.x1 - s.x0) * (s.z1 - s.z0) / 1500);
    for (const u of g.units) {
      if (!u.alive || !inside(u.st.x, u.st.z, 1)) continue;
      g.damageUnit(u, 60 + 260 * k, null, { through: false, face: 'top', ammo: { size: 0 }, p: new THREE.Vector3(u.st.x, u.st.y + 2, u.st.z) });
    }
    for (const sd of g.soldiers) {
      if (!sd.alive || sd.air || !inside(sd.x, sd.z, 0.5)) continue;
      g.hurtSoldier(sd, 40, null, { dir: { x: 0, y: -1, z: 0 }, loc: rnd(), ammo: { size: 0, dmg: 40 }, p: { x: sd.cx, y: sd.cy, z: sd.cz } });
    }
  }

  update(dt) {
    const g = this.g, now = g.time;
    // sections due to fall (their support gone)
    if (this.world !== g.world) { this.world = g.world; this.bigs = g.world.buildings.filter((b) => b.sections); }
    for (const b of this.bigs) {
      if (!b.alive) continue;
      for (const s of b.sections) if (s.state === 'up' && s.fallAt && now >= s.fallAt) this.drop(b, s);
    }
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i], o = f.obj;
      f.vy -= 9.81 * dt;
      o.position.y += f.vy * dt;
      o.rotation.x += f.wx * dt; o.rotation.z += f.wz * dt;
      const gy = groundHeight(o.position.x, o.position.z) + 0.3;
      if (o.position.y - f.half * 0.6 < gy) {
        g.world.scene.remove(o);
        this.falling.splice(i, 1);
        this.shatter2(f.b, f.s, o.position.clone());
        g.effects.impact && g.effects.impact(o.position, 'ground', 2);
      }
    }
  }
}
