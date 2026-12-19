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
    m.renderOrder = -4.95; // (after the ground, before shell holes, so a hole shows through it)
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
    b.frustumCulled = false; b.renderOrder = -4.95; group.add(b);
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
    path.ties = T; path.tieAt = ties;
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

/** How much each car takes before it is wrecked, and how thick its steel is (as armour). */
const CAR_HP = { loco: 700, tank: 200, box: 300, flat: 300, hopper: 340 };
const CAR_ARMOR = { loco: 0.03, tank: 0.01, box: 0.015, flat: 0.015, hopper: 0.02 };
const rnd = Math.random;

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
    const cars = [{ len: LOCO, kind: 'loco', geo: locomotive('#c8a02a') }];
    const kinds = ['box', 'tank', 'flat', 'hopper'];
    for (let k = 0; k < n; k++) { const kind = kinds[Math.floor(rnd() * 4)]; cars.push({ len: WAGON, kind, geo: wagon(kind, LIVERY[Math.floor(rnd() * LIVERY.length)]) }); }
    let off = 0;
    for (const c of cars) {
      c.off = off + c.len / 2; off += c.len + 0.8; c.mesh = c.geo.mesh(PAINT); c.mesh.visible = false; c.mesh.castShadow = false; this.group.add(c.mesh);
      c.hp = CAR_HP[c.kind]; c.p = { x: 0, y: 0, z: 0, hd: 0, roll: 0 };
    }
    const L = path[path.length - 1].s;
    return { path, cars, length: off, L, state: 'wait', t: 12 + rnd() * 25, s: 0, dir: -1, speed: 0, hornT: 0, rumbleT: 0 };
  }

  update(dt) {
    const g = this.game, cam = g.camera.position;
    this.crossings(dt);
    this.fuses(dt);
    for (const T of this.list) {
      if (T.state === 'crash') { this.slide(T, dt); continue; }
      if (T.state === 'wreck') { this.wreckWait(T, dt); continue; }
      if (T.state === 'wait') {
        T.t -= dt;
        if (T.t <= 0) { T.state = 'run'; T.dir = -T.dir || 1; T.speed = T.cruise = 12 + Math.random() * 6; T.s = T.dir > 0 ? -2 : T.L + 2; for (const c of T.cars) c.mesh.visible = true; T.hornT = 0; }
        continue;
      }
      // a stretch of bent rail ahead: the driver brings it down to a crawl over it
      let lim = T.cruise ?? T.speed;
      let onBreak = false;
      for (const bs of T.path.brokenS || []) { const ahead = (bs - T.s) * T.dir; if (ahead > -T.length && ahead < 90) lim = Math.min(lim, 4); if (ahead > -3 && ahead < 2) onBreak = true; }
      // onto broken rails too fast to stop (they were torn up just ahead of it): off it comes
      if (onBreak && T.speed > 7) { this.derail(T, 0); continue; }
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
        const P = c.p; P.x = m.x; P.y = c.mesh.position.y; P.z = m.z; P.hd = hd; P.roll = 0;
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
      if (T.state !== 'run') continue; // it came off the rails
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

  /** A crater dug at (x, z), rim radius r: the rails across it are torn and twisted down into it,
   *  the sleepers thrown about. A train coming fast onto the break comes off the rails. */
  crater(x, z, r) {
    const near = this.railNear(x, z, r + 2.5);
    if (!near) return;
    const path = near.path, step = path[1].s - path[0].s, n = Math.ceil((r + 1) / step);
    const hd = Math.atan2(path[near.i].dx, path[near.i].dz) + Math.PI / 2;
    for (let j = Math.max(0, near.i - n); j <= Math.min(path.length - 1, near.i + n); j++) {
      const d = Math.hypot(path[j].x - x, path[j].z - z);
      if (d > r + 1.5) continue;
      for (let k = 0; k < (d < r * 0.6 ? 3 : 1); k++) this.bend(path, j, hd + (rnd() - 0.5) * 2);
    }
    // the sleepers in the hole: thrown out of line, tilted, dropped into it
    const Ti = path.ties;
    if (Ti) {
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), ps = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
      path.tieOrig ||= new Map();
      path.tieAt.forEach((p, i) => {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d > r * 1.1) return;
        if (!path.tieOrig.has(i)) { const o = new THREE.Matrix4(); Ti.getMatrixAt(i, o); path.tieOrig.set(i, o); }
        const a = Math.atan2(p.x - x, p.z - z), out = rnd() * r * 0.5;
        const tx = p.x + Math.sin(a) * out, tz = p.z + Math.cos(a) * out;
        e.set((rnd() - 0.5) * 1.2, Math.atan2(p.dx, p.dz) + (rnd() - 0.5) * 1.6, (rnd() - 0.5) * 0.8);
        q.setFromEuler(e);
        ps.set(tx, groundHeight(tx, tz) + 0.15, tz);
        if (d < r * 0.3 && rnd() < 0.5) sc.set(0, 0, 0); else sc.set(1, 1, 1); // (some blown to bits)
        m4.compose(ps, q, sc); Ti.setMatrixAt(i, m4);
      });
      Ti.instanceMatrix.needsUpdate = true;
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
          // something heavy struck at speed: the locomotive is thrown off the rails, and the rest follow
          if (!u.trainTried && T.speed > 7 && u.spec.mass >= 14000) {
            u.trainTried = true;
            if (rnd() < (u.spec.mass >= 40000 ? 0.75 : 0.4)) { T.cars[0].hp -= 200; this.derail(T, 0); return; }
          }
        }
        // thrown clear, sideways to the line
        const c = T.pos[0], nx = Math.cos(c.hd), nz = -Math.sin(c.hd), sgn = Math.sign((st.x - c.x) * nx + (st.z - c.z) * nz) || 1;
        st.x += nx * sgn * 6 * dt; st.z += nz * sgn * 6 * dt;
      }
    }
    for (const s of g.soldiers) if (s.alive && !s.air && near(s.x, s.z, 0.4)) g.hurtSoldier(s, 500, null, { dir: { x: 0, y: 0.5, z: 0 }, loc: 0.5 });
  }

  // ---- shot at, wrecked, derailed ------------------------------------------------------------------

  /** The cars of every train that is out on the map: [{ T, i, c }]. */
  *carsOut() {
    for (const T of this.list) if (T.state !== 'wait') for (let i = 0; i < T.cars.length; i++) yield { T, i, c: T.cars[i] };
  }

  /** The first car the segment a→b strikes: { kind: 'train', T, car, t }, or null. A car is a box
   *  3 m wide and 4.6 high; one on its side is lower and wider. */
  rayHit(a, b) {
    let best = null;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, half = Math.hypot(b.x - a.x, b.z - a.z) / 2;
    for (const { T, i, c } of this.carsOut()) {
      const P = c.p;
      if (Math.abs(P.x - mx) > half + c.len && Math.abs(P.z - mz) > half + c.len) continue;
      if (Math.hypot(P.x - mx, P.z - mz) > half + c.len / 2 + 2) continue;
      const side = Math.abs(P.roll) > 0.7, co = Math.cos(P.hd), si = Math.sin(P.hd);
      const toL = (q) => { const dx = q.x - P.x, dz = q.z - P.z; return { x: dx * co - dz * si, y: q.y - P.y, z: dx * si + dz * co }; };
      const A = toL(a), B = toL(b);
      let t0 = 0, t1 = 1;
      const slab = (p, d, lo, hi) => {
        if (Math.abs(d) < 1e-9) return p >= lo && p <= hi;
        let ta = (lo - p) / d, tb = (hi - p) / d;
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        return t0 <= t1;
      };
      const hw = side ? 2.3 : 1.5;
      if (!slab(A.x, B.x - A.x, -hw, hw) || !slab(A.z, B.z - A.z, -c.len / 2, c.len / 2) || !slab(A.y, B.y - A.y, side ? -1.4 : 0.4, side ? 1.6 : 4.6)) continue;
      if (!best || t0 < best.t) best = { kind: 'train', T, car: i, t: t0 };
    }
    return best;
  }

  /** A round strikes a car (hit from rayHit): through its thin steel, by how hard it hits. */
  hitBy(hit, ammo, P, by) {
    const c = hit.T.cars[hit.car], arm = CAR_ARMOR[c.kind];
    const dmg = ammo.pen >= arm ? ammo.dmg : ammo.dmg * (ammo.pen / arm) ** 2 * 0.25;
    this.damage(hit.T, hit.car, dmg, P, by);
  }

  /** Damage car i of train T: a holed tank car leaks and catches, and at nothing left it's wrecked. */
  damage(T, i, dmg, P, by) {
    const c = T.cars[i], g = this.game;
    if (c.dead || dmg <= 0) return;
    c.hp -= dmg;
    if (by && by.side === 'blue') T.hitBy = by;
    // a tank car holed by a heavy round: burning fuel pours out, and before long the whole car goes up
    if (c.kind === 'tank' && dmg >= 40 && c.hp > 0 && !c.leak) {
      c.leak = 4 + rnd() * 8;
      g.effects.burn(c.mesh, 30, 0.8, 20);
    }
    if (c.hp <= 0) this.wreckCar(T, i, by);
  }

  /** A blast at P: the cars within reach take its share. Those it wrecks go up a moment later, so a
   *  train's cars set each other off one after another rather than all at once. */
  blast(P, r, dmg, by) {
    for (const { T, i, c } of this.carsOut()) {
      if (c.dead) continue;
      const d = Math.max(0, Math.hypot(c.p.x - P.x, c.p.z - P.z) - c.len / 2);
      if (d > r) continue;
      const k = dmg * 0.5 * (1 - d / r);
      if (c.hp - k > 0) c.hp -= k;
      else (this.queue ||= []).push({ T, i, by, t: 0.25 + rnd() * 0.9 });
    }
  }

  /** The fuses burning: cars a blast has wrecked, and holed tank cars, go up when their time comes. */
  fuses(dt) {
    const q = this.queue || [];
    for (let k = q.length - 1; k >= 0; k--) {
      if ((q[k].t -= dt) > 0) continue;
      const { T, i, by } = q.splice(k, 1)[0];
      if (T.state !== 'wait' && !T.cars[i].dead) this.wreckCar(T, i, by);
    }
    for (const { T, i, c } of this.carsOut()) if (c.leak && !c.dead && (c.leak -= dt) <= 0) this.wreckCar(T, i, T.hitBy);
  }

  /** Car i is wrecked: the locomotive's fuel and a tank car's load go up in a fireball; anything
   *  else burns. A train still on the rails comes off them. */
  wreckCar(T, i, by) {
    const g = this.game, fx = g.effects, c = T.cars[i];
    if (c.dead) return;
    c.dead = true; c.hp = 0; c.leak = 0;
    if (c.mesh.material === PAINT) { c.mesh.material = PAINT.clone(); c.mesh.material.color.setRGB(0.32, 0.3, 0.28); }
    const P = new THREE.Vector3(c.p.x, c.p.y + 2.5, c.p.z);
    if (c.kind === 'tank') {
      // a tank car of fuel: a huge fireball, a blast that throws men flat across the yard, and a fire
      fx.explosion(P, 3.4, { secondary: 4, smoulder: 240 });
      fx.burn(c.mesh, 240, 2.6, 240);
      g.blast(P, 22, 420, by);
      play('explosion_big', { at: P, ref: 200, vol: 1 });
      g.nearby(P, 300, 220);
    } else if (c.kind === 'loco') {
      fx.explosion(P, 2.4, { secondary: 2, smoulder: 180 });
      fx.burn(c.mesh, 200, 1.8, 180);
      g.blast(P, 12, 220, by);
      play('explosion_big', { at: P, ref: 140, vol: 1 });
      g.nearby(P, 200, 140);
    } else {
      fx.explosion(P, 1.3, { secondary: 1 });
      fx.burn(c.mesh, 150, c.kind === 'flat' ? 0.9 : 1.2, 120);
      g.blast(P, 7, 120, by);
      play('explosion_big', { at: P, ref: 90, vol: 0.8 });
      g.nearby(P, 120, 80);
    }
    c.fire = true; c.fireAt = g.time;
    // a civilian train: our fire wrecking it is a crime
    if (by && by.side === 'blue' && !T.counted) {
      T.counted = true;
      g.kills.civilian = (g.kills.civilian || 0) + 1;
      g.score -= 200;
      if (g.time - (g.roeAt ?? -99) > 8) { g.roeAt = g.time; g.radioCall('CIVILIAN VEHICLE DESTROYED! CHECK FIRE!', 'vo_roe_civ_vehicle'); }
    }
    if (T.state === 'run') this.derail(T, i);
  }

  /** The train comes off the rails at car i0: that car digs in and slews round, the ones behind
   *  run on into it and fold up, cars roll over onto their sides, and the whole lot ploughs along
   *  in a storm of dust and sparks until it stops. */
  derail(T, i0) {
    const v0 = Math.max(T.speed, 3);
    T.state = 'crash'; T.crashT = 0; T.v0 = v0; T.dustT = 0; T.pos = null;
    const head = T.cars[0].p;
    play('train_derail', { at: { x: head.x, y: 3, z: head.z }, ref: 180, vol: 1 });
    this.game.nearby(head, 200, 120);
    T.cars.forEach((c, i) => {
      const k = i - i0, P = c.p, s = (i % 2 ? 1 : -1) * (rnd() < 0.8 ? 1 : -1);
      c.v = { x: Math.sin(P.hd) * v0, z: Math.cos(P.hd) * v0 };
      // the car that left the rails stops hard; those ahead are dragged off after it; those behind
      // have nothing to stop them but the cars in front
      c.mu = k === 0 ? 7 + rnd() * 3 : k < 0 ? 4 + rnd() * 2 : 1.6 + rnd() * 1.6;
      c.yawRate = (rnd() - 0.5) * 0.4 + (k >= 0 ? s * (0.25 + rnd() * 0.45) * Math.min(1, v0 / 12) : 0);
      c.tip = rnd() < (k === 0 ? 0.85 : Math.abs(k) < 3 ? 0.55 : 0.3) ? (rnd() < 0.5 ? -1 : 1) : 0;
      c.tipAt = 0.3 + Math.abs(k) * 0.25 + rnd() * 0.8;
      c.hitT = new Map();
      // a tank car near the break may split open and go up as it tumbles
      if (c.kind === 'tank' && !c.dead && Math.abs(k) <= 2 && rnd() < 0.6) (this.queue ||= []).push({ T, i, by: T.hitBy, t: 0.6 + rnd() * 2.5 });
    });
  }

  /** The derailed train sliding to a stop. */
  slide(T, dt) {
    const g = this.game, fx = g.effects;
    T.crashT += dt;
    let moving = false;
    const cars = T.cars;
    for (const c of cars) {
      const v = Math.hypot(c.v.x, c.v.z);
      if (v > 0.05) {
        moving = true;
        const nv = Math.max(0, v - c.mu * dt), k = nv / v;
        c.v.x *= k; c.v.z *= k;
        c.p.x += c.v.x * dt; c.p.z += c.v.z * dt;
        c.p.hd += c.yawRate * dt * Math.min(1, v / 4);
      }
      c.yawRate *= Math.max(0, 1 - 0.8 * dt);
      if (c.tip && T.crashT > c.tipAt) c.p.roll += (c.tip * 1.5 - c.p.roll) * Math.min(1, dt * 2.2);
    }
    // a car running into the one ahead: shoved aside, both slewing round (the train folding up)
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j], dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz) || 0.01;
      const min = (a.len + b.len) / 2 * (j === i + 1 ? 0.72 : 0.42);
      if (d >= min) continue;
      const push = (min - d) / 2, nx = dx / d, nz = dz / d;
      a.p.x -= nx * push; a.p.z -= nz * push; b.p.x += nx * push; b.p.z += nz * push;
      const rv = (b.v.x - a.v.x) * nx + (b.v.z - a.v.z) * nz;
      if (rv < 0) {
        // they share what's left of the speed, and the blow turns them
        a.v.x += nx * rv * 0.5; a.v.z += nz * rv * 0.5; b.v.x -= nx * rv * 0.5; b.v.z -= nz * rv * 0.5;
        const kick = Math.min(0.8, -rv * 0.08) * (Math.sign(Math.sin(b.p.hd - a.p.hd)) || (j % 2 ? 1 : -1));
        a.yawRate -= kick; b.yawRate += kick;
        if (-rv > 4) { fx.sparks(new THREE.Vector3(a.p.x + nx * a.len / 2, a.p.y + 1.5, a.p.z + nz * a.len / 2), { x: 0, y: 1, z: 0 }, 10); play('metal_crunch', { at: { x: b.p.x, y: 2, z: b.p.z }, ref: 80, vol: 1 }); }
      }
    }
    // the cars on the ground, the dust and sparks they throw up, and what they plough into
    T.dustT -= dt;
    const puff = T.dustT <= 0;
    if (puff) T.dustT = 0.07;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i], P = c.p, v = Math.hypot(c.v.x, c.v.z);
      P.y = groundHeight(P.x, P.z) + 0.2 + 1.45 * Math.abs(Math.sin(P.roll));
      c.mesh.position.set(P.x, P.y, P.z);
      c.mesh.rotation.set(0, P.hd, 0);
      c.mesh.rotateZ(P.roll);
      if (v < 1) continue;
      if (puff) {
        const e = (rnd() - 0.5) * c.len;
        fx.dust(P.x + Math.sin(P.hd) * e, P.y, P.z + Math.cos(P.hd) * e, c.v.x * 0.3, c.v.z * 0.3, 1.5 + v / 8);
        if (rnd() < 0.5) fx.sparks(new THREE.Vector3(P.x + Math.sin(P.hd) * e, groundHeight(P.x, P.z) + 0.4, P.z + Math.cos(P.hd) * e), { x: -c.v.x / v, y: 0.6, z: -c.v.z / v }, 6);
      }
      this.plough(c, v, dt);
    }
    if (!moving && T.crashT > 2) this.settle(T);
  }

  /** A sliding car strikes what's in its way: vehicles are smashed and shoved, people killed. */
  plough(c, v, dt) {
    const g = this.game, P = c.p, co = Math.cos(P.hd), si = Math.sin(P.hd), hw = Math.abs(P.roll) > 0.7 ? 2.3 : 1.6;
    const inside = (x, z, r) => { const dx = x - P.x, dz = z - P.z; return Math.abs(dx * co - dz * si) < hw + r && Math.abs(dx * si + dz * co) < c.len / 2 + r; };
    for (const u of g.units) {
      if (u.air || !inside(u.st.x, u.st.z, u.spec.width * 0.45)) continue;
      const t = c.hitT.get(u) ?? 0;
      if (g.time - t > 0.8 && u.alive) { c.hitT.set(u, g.time); g.damageUnit(u, Math.min(u.spec.hp * 0.8, v * 18), null, { kind: 'train', through: true, face: 'side', ammo: { size: 0 }, p: { x: u.st.x, y: u.st.y + 1, z: u.st.z } }); }
      u.st.x += c.v.x * dt * 0.9; u.st.z += c.v.z * dt * 0.9; // carried along before it
    }
    for (const s of g.soldiers) if (s.alive && !s.air && inside(s.x, s.z, 0.4)) g.hurtSoldier(s, 500, null, { dir: { x: c.v.x / v, y: 0.4, z: c.v.z / v }, loc: 0.5 });
  }

  /** The wreck at rest: the locomotive's fuel and the tank cars may yet go up, fires take hold,
   *  and whoever was on the footplate climbs down out of the cab, if they can. */
  settle(T) {
    const g = this.game, fx = g.effects;
    T.state = 'wreck'; T.wreckT = 0;
    T.cars.forEach((c, i) => {
      fx.scar(c.p.x, c.p.z, c.len * 0.4, 0.6);
      if (c.dead) return;
      if (c.kind === 'loco' && rnd() < 0.55) (this.queue ||= []).push({ T, i, by: T.hitBy, t: 1 + rnd() * 4 });
      else if (c.kind === 'tank' && rnd() < 0.4) (this.queue ||= []).push({ T, i, by: T.hitBy, t: 3 + rnd() * 20 });
      else if (rnd() < 0.3) { c.fire = true; c.fireAt = this.game.time; fx.burn(c.mesh, 120 + rnd() * 120, 0.8 + rnd() * 0.6, 120); }
    });
    // the driver and his mate
    const L = T.cars[0];
    if (g.traffic) g.traffic.getOut({ x: L.p.x, z: L.p.z, heading: L.p.hd, width: 3, length: L.len * 0.3, off: L.len * 0.3 }, 2, { killed: L.dead ? 0.7 : 0.3, hurt: 0.7, delay: 2, wail: true });
  }

  /** A wreck lies across the line until the mission ends, or until long after, once nobody's near. */
  wreckWait(T, dt) {
    T.wreckT += dt;
    if (T.wreckT < 600) return;
    const cam = this.game.camera.position;
    if (T.cars.every((c) => Math.hypot(c.p.x - cam.x, c.p.z - cam.z) > 450)) this.clearTrain(T, 60 + rnd() * 60);
  }

  /** Is a body of radius r at (x, z) inside a derailed car? With push, the shove {x, z} that puts
   *  it outside, by the nearer side, or null. */
  solid(x, z, r, push = false) {
    if (!this.list.some((T) => T.state === 'crash' || T.state === 'wreck')) return push ? null : false;
    for (const { T, c } of this.carsOut()) {
      if (T.state === 'run') continue;
      const P = c.p, dx = x - P.x, dz = z - P.z;
      if (Math.abs(dx) > c.len && Math.abs(dz) > c.len) continue;
      const co = Math.cos(P.hd), si = Math.sin(P.hd), hw = (Math.abs(P.roll) > 0.7 ? 2.3 : 1.5) + r, hl = c.len / 2 + r;
      const lx = dx * co - dz * si, lz = dx * si + dz * co;
      if (Math.abs(lx) >= hw || Math.abs(lz) >= hl) continue;
      if (!push) return true;
      // out across (local x is (cos, -sin) in the world) or along (sin, cos), whichever is nearer
      if (hw - Math.abs(lx) < hl - Math.abs(lz)) { const m = (hw - Math.abs(lx)) * Math.sign(lx || 1); return { x: co * m, z: -si * m }; }
      const m = (hl - Math.abs(lz)) * Math.sign(lz || 1);
      return { x: si * m, z: co * m };
    }
    return push ? null : false;
  }

  /** The derailed and wrecked cars, as boxes on the ground: [{ x, z, heading, length, width }]. */
  wrecks() {
    const out = [];
    for (const { T, c } of this.carsOut()) if (T.state !== 'run') out.push({ x: c.p.x, z: c.p.z, heading: c.p.hd, length: c.len, width: Math.abs(c.p.roll) > 0.7 ? 4.4 : 3 });
    return out;
  }

  /** The cars of a train coming down the line, as boxes: [{ x, z, heading, length, width, speed }]. */
  running() {
    const out = [];
    for (const T of this.list) if (T.state === 'run' && T.pos) for (let i = 0; i < T.cars.length; i++) { const P = T.cars[i].p; out.push({ x: P.x, z: P.z, heading: P.hd, length: T.cars[i].len, width: 3, speed: T.speed }); }
    return out;
  }

  reset() {
    // the rails straight again (a new mission)
    for (const path of this.paths || []) {
      if (!path.orig || !path.rails) continue;
      for (const [n, m] of path.orig) path.rails.setMatrixAt(n, m);
      path.rails.instanceMatrix.needsUpdate = true;
      path.orig.clear(); path.broken.clear(); path.brokenS = [];
    }
    for (const path of this.paths || []) {
      if (!path.tieOrig || !path.ties) continue;
      for (const [i, m] of path.tieOrig) path.ties.setMatrixAt(i, m);
      path.ties.instanceMatrix.needsUpdate = true;
      path.tieOrig.clear();
    }
    for (const T of this.list) this.clearTrain(T, 12 + Math.random() * 25);
    this.queue = [];
  }

  /** A train back to new, off the map, waiting t seconds to come again. */
  clearTrain(T, t) {
    T.state = 'wait'; T.t = t; T.pos = null; T.hitBy = null;
    for (const c of T.cars) {
      c.mesh.visible = false; c.hp = CAR_HP[c.kind]; c.dead = false; c.v = null; c.leak = 0; c.fire = false;
      if (c.mesh.material !== PAINT) { c.mesh.material.dispose(); c.mesh.material = PAINT; }
    }
  }
}
