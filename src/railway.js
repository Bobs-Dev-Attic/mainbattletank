// Railways and highways. A railway is a gravel bed with sleepers and two steel rails laid along a
// line over the ground, and a train (a diesel locomotive and a string of wagons) comes down it
// now and then, sounding its horn, and hits whatever is on the line. A highway is a wide paved road
// with its lane lines. Everything is made in code, from the lines the theatre gives (theatres.js:
// `rails` and `highways`, lists of [x, z] points).
import * as THREE from 'three';
import { Parts, PAINT, box, cyl } from './geom.js';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';

// ---- paths ----------------------------------------------------------------------------------------

/** A polyline walked in even steps: [{ x, z, dx, dz, s }] with the distance along it. */
export function walk(pts, step = 3) {
  const out = [];
  let s = 0, carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az);
    if (len < 1e-6) continue;
    const dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let t = carry; t < len; t += step) out.push({ x: ax + dx * t, z: az + dz * t, dx, dz, s: s + t });
    carry = ((carry - len) % step + step) % step;
    s += len;
  }
  return out;
}

/** The point at distance s along a walked path (beyond either end, the line carried straight on). */
export function pathAt(path, s) {
  const n = path.length, step = path[1].s - path[0].s;
  if (s <= path[0].s) { const p = path[0], d = s - p.s; return { x: p.x + p.dx * d, z: p.z + p.dz * d, dx: p.dx, dz: p.dz }; }
  const L = path[n - 1];
  if (s >= L.s) { const d = s - L.s; return { x: L.x + L.dx * d, z: L.z + L.dz * d, dx: L.dx, dz: L.dz }; }
  const i = Math.min(n - 2, Math.floor((s - path[0].s) / step)), a = path[i], b = path[i + 1], t = (s - a.s) / (b.s - a.s || 1);
  const dx = a.dx + (b.dx - a.dx) * t, dz = a.dz + (b.dz - a.dz) * t, l = Math.hypot(dx, dz) || 1;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: dx / l, dz: dz / l };
}

/** A flat strip along a path, `w` wide, `lift` over the ground; v along runs once per `vlen` metres. */
export function ribbon(path, w, lift, vlen) {
  const P = [], U = [], I = [];
  path.forEach((p, i) => {
    const nx = -p.dz * w / 2, nz = p.dx * w / 2;
    for (const k of [-1, 1]) { const x = p.x + nx * k, z = p.z + nz * k; P.push(x, groundHeight(x, z) + lift, z); U.push(k < 0 ? 0 : 1, p.s / vlen); }
    if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

// ---- highways -------------------------------------------------------------------------------------

function asphalt() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#4b4b4d'; x.fillRect(0, 0, 64, 128);
  for (let k = 0; k < 500; k++) { x.fillStyle = `rgba(${k % 2 ? '255,255,255' : '0,0,0'},${0.03 + Math.random() * 0.05})`; x.fillRect(Math.random() * 64, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  // the two tyre lines, darker, in each lane
  x.fillStyle = 'rgba(0,0,0,0.12)';
  for (const u of [0.18, 0.32, 0.68, 0.82]) x.fillRect(u * 64 - 3, 0, 6, 128);
  x.fillStyle = '#d8d6cc'; // edge lines
  x.fillRect(3, 0, 2, 128); x.fillRect(59, 0, 2, 128);
  x.fillStyle = '#d9b83a'; // a dashed centre line
  for (let y = 0; y < 128; y += 64) x.fillRect(31, y, 2, 32);
  const t = new THREE.CanvasTexture(c);
  t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The paved highways of a theatre: { pts, width } each. */
export function buildHighways(scene, list) {
  const tex = asphalt();
  const mat = new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const group = new THREE.Group();
  for (const h of list) {
    const m = new THREE.Mesh(ribbon(walk(h.pts, 4), h.width || 12, 0.09, 24), mat);
    m.frustumCulled = false; m.receiveShadow = true;
    group.add(m);
  }
  scene.add(group);
  return group;
}

// ---- the permanent way ----------------------------------------------------------------------------

const TIE_STEP = 0.8, RAIL_GAUGE = 1.435;

/** The railways of a theatre: { pts } each. Returns their walked paths too. */
export function buildRails(scene, list) {
  const group = new THREE.Group(), paths = [];
  const bed = new THREE.MeshLambertMaterial({ color: '#8d8a82', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const steel = new THREE.MeshStandardMaterial({ color: '#6a6c70', roughness: 0.5, metalness: 0.6 });
  const wood = new THREE.MeshLambertMaterial({ color: '#4a3a2a' });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3();
  for (const r of list) {
    const path = walk(r.pts, 3);
    paths.push(path);
    const b = new THREE.Mesh(ribbon(path, 4.4, 0.16, 8), bed);
    b.frustumCulled = false; group.add(b);
    // sleepers and rails, instanced
    const ties = [], rails = [];
    for (let s = path[0].s; s < path[path.length - 1].s; s += TIE_STEP) ties.push(pathAt(path, s));
    for (const p of path) rails.push(p);
    const T = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.14, 0.26), wood, ties.length);
    ties.forEach((p, i) => {
      // a sleeper lies across the line: its long side (x) along the line's normal
      q.setFromAxisAngle(up, Math.atan2(p.dx, p.dz));
      ps.set(p.x, groundHeight(p.x, p.z) + 0.26, p.z);
      m4.compose(ps, q, sc); T.setMatrixAt(i, m4);
    });
    T.frustumCulled = false; group.add(T);
    const R = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.17, 3.15), steel, rails.length * 2);
    rails.forEach((p, i) => {
      q.setFromAxisAngle(up, Math.atan2(p.dx, p.dz));
      for (const k of [-1, 1]) {
        const x = p.x + -p.dz * RAIL_GAUGE / 2 * k, z = p.z + p.dx * RAIL_GAUGE / 2 * k;
        ps.set(x, groundHeight(x, z) + 0.4, z);
        m4.compose(ps, q, sc); R.setMatrixAt(i * 2 + (k < 0 ? 0 : 1), m4);
      }
    });
    R.frustumCulled = false; group.add(R);
    path.rails = R; path.broken = new Map(); // (point index → how badly bent)
  }
  scene.add(group);
  return { group, paths };
}

// ---- trains ---------------------------------------------------------------------------------------

const WAGON = 13, LOCO = 17, WHEELS = ['#2b2a28'];

function wheelsFor(p, len) {
  for (const z of [len * 0.32, -len * 0.32]) for (const s of [1, -1]) {
    p.add(box(0.12, 0.8, 1.8, { x: s * 0.72, y: 0.55, z }), WHEELS[0]);
    p.add(box(0.5, 0.1, 2.4, { x: s * 0.72, y: 0.95, z }), '#3a3836');
  }
  p.add(box(2.6, 0.25, len, { y: 1.1 }), '#2f2e2c'); // the underframe
}

/** A diesel locomotive, 17 m: a long hood, a cab, a fan on the roof. Front is +z. */
function locomotive(paint) {
  const p = new Parts();
  wheelsFor(p, LOCO);
  p.add(box(3.0, 2.1, 12, { y: 2.3, z: -1.8 }), paint); // the long hood
  p.add(box(3.1, 3.4, 3.4, { y: 3.0, z: 5.2 }), paint); // the cab
  p.add(box(2.4, 0.9, 0.05, { y: 3.9, z: 6.92 }), '#26343f'); // its windscreen
  p.add(box(3.15, 0.3, 3.5, { y: 4.85, z: 5.2 }), '#2d2d2d');
  p.add(box(3.05, 0.35, 12.1, { y: 3.5, z: -1.8 }), '#e7c230'); // a warning stripe along the top
  for (let k = 0; k < 2; k++) p.add(cyl(0.9, 0.9, 0.3, 10, 'y', { y: 3.8, z: -5 + k * 3.2 }), '#2a2a2a'); // roof fans
  p.add(box(2.4, 0.5, 0.3, { y: 1.5, z: 8.6 }), '#3a3a3a'); // the pilot (cowcatcher)
  p.add(box(0.4, 0.3, 0.15, { x: 1.0, y: 2.4, z: 7 }), '#fff2c0'); p.add(box(0.4, 0.3, 0.15, { x: -1.0, y: 2.4, z: 7 }), '#fff2c0'); // headlights
  return p;
}

/** Wagon kinds, 13 m: boxcar, tank car, flatcar with a tank on it, open hopper. */
function wagon(kind, paint) {
  const p = new Parts();
  wheelsFor(p, WAGON);
  if (kind === 'box') {
    p.add(box(2.9, 3.1, 12.2, { y: 2.8 }), paint);
    p.add(box(0.1, 2.4, 2.2, { x: 1.46, y: 2.7 }), '#2b2724'); p.add(box(0.1, 2.4, 2.2, { x: -1.46, y: 2.7 }), '#2b2724'); // sliding doors
    p.add(box(3.0, 0.12, 12.3, { y: 4.4 }), '#3a3836');
  } else if (kind === 'tank') {
    p.add(cyl(1.5, 1.5, 11.6, 14, 'z', { y: 3.0 }), paint);
    p.add(cyl(0.5, 0.5, 0.5, 8, 'y', { y: 4.6 }), '#3a3836');
    p.add(box(0.6, 0.12, 11.2, { y: 4.6 }), '#3a3836');
  } else if (kind === 'flat') {
    p.add(box(2.9, 0.25, 12.5, { y: 1.5 }), '#4b4a45');
    p.add(box(2.4, 2.4, 8.4, { y: 2.85 }), paint); // a container
    p.add(box(2.45, 0.08, 8.5, { y: 4.1 }), '#2b2b2b');
  } else {
    p.add(box(2.9, 1.9, 11.6, { y: 2.9 }), paint); // hopper
    p.add(box(2.5, 0.2, 11.2, { y: 3.95 }), '#2e2a26');
    for (let k = -2; k <= 2; k++) p.add(box(2.4, 0.12, 0.7, { y: 4.1, z: k * 2.2 }), '#27231f');
  }
  return p;
}

const LIVERY = ['#8a3a2a', '#3e5a78', '#5e6a4a', '#9a9488', '#b8a27a', '#2e4a3a'];

/**
 * The trains: one per railway, running end to end at 12–18 m/s every minute or two, in alternate
 * directions. They sound a horn as they come, and run over whatever is on the line.
 */
export class Trains {
  constructor(game, paths, scene) {
    this.game = game;
    this.paths = paths;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.list = paths.map((path, i) => this.make(path, i));
  }

  make(path, i) {
    const n = 6 + (i * 3) % 5, rnd = Math.random;
    const cars = [{ len: LOCO, geo: locomotive('#c8a02a') }];
    const kinds = ['box', 'tank', 'flat', 'hopper'];
    for (let k = 0; k < n; k++) cars.push({ len: WAGON, geo: wagon(kinds[Math.floor(rnd() * 4)], LIVERY[Math.floor(rnd() * LIVERY.length)]) });
    let off = 0;
    for (const c of cars) { c.off = off + c.len / 2; off += c.len + 0.8; c.mesh = c.geo.mesh(PAINT); c.mesh.visible = false; c.mesh.castShadow = false; this.group.add(c.mesh); }
    const L = path[path.length - 1].s;
    return { path, cars, length: off, L, state: 'wait', t: 12 + rnd() * 25, s: 0, dir: -1, speed: 0, hornT: 0, rumbleT: 0 };
  }

  update(dt) {
    const g = this.game, cam = g.camera.position;
    this.crossings(dt);
    for (const T of this.list) {
      if (T.state === 'wait') {
        T.t -= dt;
        if (T.t <= 0) { T.state = 'run'; T.dir = -T.dir || 1; T.speed = T.cruise = 12 + Math.random() * 6; T.s = T.dir > 0 ? -2 : T.L + 2; for (const c of T.cars) c.mesh.visible = true; T.hornT = 0; }
        continue;
      }
      // a stretch of bent rail ahead: the driver brings it down to a crawl over it
      let lim = T.cruise ?? T.speed;
      for (const bs of T.path.brokenS || []) { const ahead = (bs - T.s) * T.dir; if (ahead > -T.length && ahead < 90) lim = Math.min(lim, 4); }
      T.speed += Math.max(-2.5 * dt, Math.min(1.2 * dt, lim - T.speed));
      T.s += T.dir * T.speed * dt;
      // the head runs ahead, the wagons follow it down the line
      const pos = [];
      for (const c of T.cars) {
        const sc = T.s - T.dir * c.off, a = pathAt(T.path, sc + c.len * 0.4), b = pathAt(T.path, sc - c.len * 0.4), m = pathAt(T.path, sc);
        const ax = (a.x - b.x), az = (a.z - b.z), ya = groundHeight(a.x, a.z), yb = groundHeight(b.x, b.z);
        const hd = Math.atan2(ax * T.dir, az * T.dir);
        c.mesh.position.set(m.x, groundHeight(m.x, m.z) + 0.2, m.z);
        c.mesh.rotation.set(0, hd, 0);
        c.mesh.rotateX(-Math.atan2(ya - yb, Math.hypot(ax, az) || 1) * T.dir);
        pos.push({ x: m.x, z: m.z, r: c.len / 2, hd });
      }
      T.pos = pos;
      const head = pos[0], d = Math.hypot(head.x - cam.x, head.z - cam.z);
      // the horn as it comes, and the rumble of it going by
      if (d < 700) {
        T.hornT -= dt; T.rumbleT -= dt;
        if (T.hornT <= 0) { T.hornT = 22; play('train_horn', { at: { x: head.x, y: 4, z: head.z }, ref: 120, vol: 1 }); }
        if (T.rumbleT <= 0) { T.rumbleT = 9; play('train_pass', { at: { x: head.x, y: 2, z: head.z }, ref: 60, vol: 0.9 }); }
      }
      this.hit(T, dt);
      // off the far end: it waits, then goes back the other way
      const tail = T.s - T.dir * T.length;
      if ((T.dir > 0 && tail > T.L + 4) || (T.dir < 0 && tail < -4)) { T.state = 'wait'; T.t = 70 + Math.random() * 90; for (const c of T.cars) c.mesh.visible = false; T.pos = null; }
    }
  }

  /** The rails near (x, z): { path, i } of the nearest point of a line within r, or null. */
  railNear(x, z, r) {
    const out = null, key = (a, b) => a * 100000 + b;
    if (!this.grid) {
      this.grid = new Map();
      this.paths.forEach((path, pi) => path.forEach((p, i) => {
        const k = key(Math.floor(p.x / 12), Math.floor(p.z / 12));
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push([pi, i]);
      }));
    }
    let best = out, bd = r;
    const cx = Math.floor(x / 12), cz = Math.floor(z / 12);
    for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
      for (const [pi, i] of this.grid.get(key(a, b)) || []) {
        const p = this.paths[pi][i], d = Math.abs((x - p.x) * -p.dz + (z - p.z) * p.dx); // across the line
        if (d < bd && Math.hypot(x - p.x, z - p.z) < 3.5) { bd = d; best = { path: this.paths[pi], i, d }; }
      }
    }
    return best;
  }

  /** A tracked vehicle driving over the line: 60 tonnes on the rails bends and presses them down
   *  where it crosses, and the jolt costs the vehicle a little (more the faster it goes; going
   *  over fast it may throw a track). Wheels just bump across. */
  crossings(dt) {
    const g = this.game;
    if (!this.paths.length) return;
    for (const u of g.units) {
      if (!u.alive || u.spec.wheeled || u.kind === 'hind') continue;
      if ((u.railT = (u.railT ?? Math.random() * 0.1) - dt) > 0) continue;
      u.railT = 0.08;
      const st = u.st, near = this.railNear(st.x, st.z, 4.5);
      if (!near) { u.onRail = false; continue; }
      if (u.onRail || near.d > 1.6 || Math.abs(st.speed) < 0.4) continue;
      u.onRail = true;
      this.bend(near.path, near.i, st.heading);
      const v = Math.abs(st.speed), dmg = (6 + v * 1.5) * (u === g.player ? g.assistDmg ?? 1 : 1);
      u.hp -= dmg;
      play('metal_crunch', { at: { x: st.x, y: st.y + 0.5, z: st.z }, ref: 40, vol: Math.min(1, 0.5 + v / 20) });
      st.shake = Math.max(st.shake || 0, Math.min(1, 0.25 + v / 25));
      const thrown = v > 9 && Math.random() < (v - 9) / 25 && st.mobility > 0.5;
      if (thrown) st.mobility = 0.7;
      if (u === g.player) {
        g.crew.shake = Math.max(g.crew.shake, Math.min(1, 0.3 + v / 20));
        g.vibrate && g.vibrate(v > 6 ? [60, 30, 60] : 40);
        if (thrown) g.report('DRIVER: TRACK DAMAGED ON THE RAILS!', 'vo_track_damaged');
        else if (v > 6 && g.time - (this.saidAt ?? -99) > 30) { this.saidAt = g.time; g.radioCall('DRIVER: OVER THE RAILS. SLOW DOWN FOR THEM NEXT TIME.', 'vo_rails'); }
      }
      if (u.hp <= 0) g.destroy(u, null, { kind: 'rail' });
    }
  }

  /** Bend the rails round point i of a line: pressed down and kinked, a little more each time. */
  bend(path, i, heading) {
    const R = path.rails;
    if (!R) return;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), ps = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    for (let j = Math.max(0, i - 1); j <= Math.min(path.length - 1, i + 1); j++) {
      const p = path[j], k0 = path.broken.get(j) || 0, k = Math.min(3, k0 + (j === i ? 1 : 0.5));
      path.broken.set(j, k);
      const sgn = Math.sign(Math.sin(heading - Math.atan2(p.dx, p.dz))) || 1; // pushed the way the vehicle was going
      for (const side of [-1, 1]) {
        const n = j * 2 + (side < 0 ? 0 : 1);
        if (!path.orig) path.orig = new Map();
        if (!path.orig.has(n)) { const o = new THREE.Matrix4(); R.getMatrixAt(n, o); path.orig.set(n, o); }
        const x = p.x + -p.dz * RAIL_GAUGE / 2 * side + -p.dz * 0.22 * k * sgn, z = p.z + p.dx * RAIL_GAUGE / 2 * side + p.dx * 0.22 * k * sgn;
        ps.set(x, groundHeight(x, z) + 0.4 - 0.11 * k, z);
        e.set(0.06 * k * side, Math.atan2(p.dx, p.dz) + 0.13 * k * sgn * (j - i || 1), 0.12 * k * side);
        q.setFromEuler(e);
        m4.compose(ps, q, sc); R.setMatrixAt(n, m4);
      }
    }
    R.instanceMatrix.needsUpdate = true;
    (path.brokenS ||= []).push(path[i].s);
  }

  /** What's on the line is hit: a vehicle takes a terrible blow (and is shoved off), a man is killed. */
  hit(T, dt) {
    const g = this.game;
    if (!T.pos) return;
    const near = (x, z, r) => T.pos.some((c) => {
      const dx = x - c.x, dz = z - c.z;
      const s = Math.sin(c.hd), co = Math.cos(c.hd);
      return Math.abs(dx * co - dz * s) < 1.6 + r && Math.abs(dx * s + dz * co) < c.r + r;
    });
    for (const u of g.units) {
      if (!u.alive && Math.abs(u.st.speed) < 0.05) continue;
      const st = u.st;
      if (near(st.x, st.z, u.spec.width * 0.45)) {
        u.trainT = (u.trainT || 0) - dt;
        if (u.trainT <= 0 && u.alive) {
          u.trainT = 1;
          g.damageUnit(u, u.spec.hp * 0.7, null, { kind: 'train' });
          if (u === g.player) { g.crew.shake = 1.5; g.radioCall('THE TRAIN HIT US!', 'vo_train_hit'); }
        }
        // thrown clear, sideways to the line
        const c = T.pos[0], nx = Math.cos(c.hd), nz = -Math.sin(c.hd), sgn = Math.sign((st.x - c.x) * nx + (st.z - c.z) * nz) || 1;
        st.x += nx * sgn * 6 * dt; st.z += nz * sgn * 6 * dt;
      }
    }
    for (const s of g.soldiers) if (s.alive && !s.air && near(s.x, s.z, 0.4)) g.hurtSoldier(s, 500, null, { dir: { x: 0, y: 0.5, z: 0 }, loc: 0.5 });
  }

  reset() {
    // the rails straight again (a new mission)
    for (const path of this.paths || []) {
      if (!path.orig || !path.rails) continue;
      for (const [n, m] of path.orig) path.rails.setMatrixAt(n, m);
      path.rails.instanceMatrix.needsUpdate = true;
      path.orig.clear(); path.broken.clear(); path.brokenS = [];
    }
    for (const T of this.list) { T.state = 'wait'; T.t = 12 + Math.random() * 25; T.pos = null; for (const c of T.cars) c.mesh.visible = false; } }
}
