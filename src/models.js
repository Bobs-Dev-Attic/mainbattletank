// The vehicles' low-poly models, built in code: the M1A2 Abrams and the enemy's tank, infantry
// fighting vehicle and technical, plus infantry. Each rigid part is one merged, vertex-coloured
// mesh; the running gear (road wheels, idlers, return rollers, sprockets and every track link)
// is instanced and moves each frame: the wheels ride their suspension and turn, and the tracks
// are laid round them link by link (tracks.js) and circulate as the vehicle drives.
import * as THREE from 'three';
import { Parts, PAINT, BURNT, box, cyl, profile, loft, gear } from './geom.js';
import { beltPath, beltPoint, gearLoop, RUNNING_GEAR } from './tracks.js';

export const C = {
  tan: '#b49c6c', tan2: '#a68f61', tan3: '#c4ad7c', dark: '#3b3a35', black: '#141414', glass: '#1a2733',
  olive: '#5f5b3b', brown: '#6d5a3a', rubber: '#242422', metal: '#7d7a70', steel: '#4a4944', light: '#fff3c0',
  red: '#a8281e', green: '#56603f', green2: '#4a5336', green3: '#6a7350', khaki: '#8a7b57', white: '#d9d2bf',
};

// ------------------------------------------------------------------------------------------------
// Running gear: wheels, sprockets and track links, instanced, for any tracked vehicle.

export function roadWheelGeom(r, w, color, dual = true) {
  const p = new Parts();
  const disc = (xo) => {
    p.add(cyl(r, r, w, 12, 'x', { x: xo }), C.rubber); // rubber tyre
    p.add(cyl(r * 0.8, r * 0.8, w + 0.02, 12, 'x', { x: xo }), color); // the wheel's face
    const outer = xo + Math.sign(xo || 1) * (w / 2 + 0.01);
    p.add(cyl(r * 0.28, r * 0.32, 0.05, 6, 'x', { x: outer }), C.metal); // hub
    for (let k = 0; k < 5; k++) { // bolts, so the turning shows
      const a = (k / 5) * Math.PI * 2;
      p.add(box(0.03, 0.045, 0.045, { x: outer, y: Math.cos(a) * r * 0.52, z: Math.sin(a) * r * 0.52 }), C.dark);
    }
  };
  if (dual) { disc(w / 2 + 0.07); disc(-(w / 2 + 0.07)); } else disc(0);
  return p.geometry();
}

function sprocketGeom(r, teeth, color) {
  const p = new Parts();
  for (const xo of [0.2, -0.2]) p.add(gear(r, teeth, 0.07, 0.07).translate(xo, 0, 0), color);
  p.add(cyl(r * 0.55, r * 0.55, 0.42, 9, 'x'), C.steel);
  p.add(cyl(r * 0.22, r * 0.26, 0.56, 6, 'x'), C.metal);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    p.add(box(0.58, 0.05, 0.05, { y: Math.cos(a) * r * 0.4, z: Math.sin(a) * r * 0.4 }), C.dark);
  }
  return p.geometry();
}

function linkGeom(w, pitch) {
  const p = new Parts();
  const L = pitch * 0.92;
  p.add(box(w, 0.055, L, { y: 0.03 }), C.steel); // the shoe
  p.add(box(w * 0.42, 0.03, L * 0.7, { x: w * 0.27, y: 0.07 }), C.rubber); // rubber pads
  p.add(box(w * 0.42, 0.03, L * 0.7, { x: -w * 0.27, y: 0.07 }), C.rubber);
  p.add(box(0.07, 0.1, L * 0.5, { y: -0.05 }), C.metal); // centre guide horn, between the dual wheels
  p.add(box(0.05, 0.06, pitch, { x: w / 2 - 0.02, y: 0.02 }), C.dark); // end connectors
  p.add(box(0.05, 0.06, pitch, { x: -w / 2 + 0.02, y: 0.02 }), C.dark);
  return p.geometry();
}

/** Running-gear layout from a vehicle spec (the Abrams has its own, measured). */
export function gearFor(spec) {
  if (spec === 'abrams') return RUNNING_GEAR;
  const zs = spec.wheelZ;
  const zmax = Math.max(...zs), zmin = Math.min(...zs);
  return {
    sprocket: { z: zmin - spec.wheelR * 2.2, y: spec.rest + spec.wheelR * 0.95, r: 0.3, teeth: 12 },
    idler: { z: zmax + spec.wheelR * 2.3, y: spec.rest + spec.wheelR * 0.55, r: 0.27 },
    // rear to front, as the belt runs along the top
    returns: [0.2, 0.55, 0.85].map((f) => ({ z: zmin + (zmax - zmin) * f, y: spec.rest + spec.wheelR + 0.38, r: 0.09 })),
    road: zs.map((z) => ({ z, y: spec.rest, r: spec.wheelR })),
    up: spec.up, down: spec.down, pitch: 0.17, thick: 0.08, width: 0.58,
  };
}

export class RunningGear {
  /** cfg: the layout (tracks.js); x: the track centre's distance from the hull's centre line. */
  constructor(cfg, x, color, dual = true) {
    this.cfg = cfg; this.x = x;
    this.group = new THREE.Group();
    this.wheels = new THREE.InstancedMesh(roadWheelGeom(cfg.road[0].r, cfg.width * 0.33, color, dual), PAINT, cfg.road.length * 2 + 2);
    this.returns = new THREE.InstancedMesh(cyl(cfg.returns[0].r, cfg.returns[0].r, cfg.width * 0.8, 8, 'x'), new THREE.MeshStandardMaterial({ color: C.steel, flatShading: true, roughness: 0.8 }), cfg.returns.length * 2);
    this.sprockets = new THREE.InstancedMesh(sprocketGeom(cfg.sprocket.r, cfg.sprocket.teeth || 11, color), PAINT, 2);
    const rest = beltPath(gearLoop(cfg, cfg.road.map((w) => w.y)));
    this.nLinks = Math.round(rest.length / cfg.pitch);
    this.links = new THREE.InstancedMesh(linkGeom(cfg.width, cfg.pitch), PAINT, this.nLinks * 2);
    for (const m of [this.wheels, this.returns, this.sprockets, this.links]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; // their bounds move with the instances; the vehicle culls them
      m.castShadow = true;
      this.group.add(m);
    }
    this.pt = {};
    this.mat = new THREE.Matrix4();
  }

  /** Lay the gear out: road wheel heights (front to rear) and the distance each track has run. */
  update(wheelL, wheelR, trackL, trackR) {
    const cfg = this.cfg;
    let wi = 0, ri = 0;
    for (let side = 0; side < 2; side++) {
      const xs = side === 0 ? this.x : -this.x;
      const wy = side === 0 ? wheelL : wheelR;
      const dist = side === 0 ? trackL : trackR;
      // wheels: road wheels, then the idler
      for (let k = 0; k < cfg.road.length; k++) setRot(this.wheels, wi++, xs, wy[k], cfg.road[k].z, dist / cfg.road[k].r);
      setRot(this.wheels, wi++, xs, cfg.idler.y, cfg.idler.z, dist / cfg.idler.r, cfg.idler.r / cfg.road[0].r);
      for (const w of cfg.returns) setRot(this.returns, ri++, xs, w.y, w.z, dist / w.r);
      setRot(this.sprockets, side, xs, cfg.sprocket.y, cfg.sprocket.z, dist / cfg.sprocket.r);
      // the belt over the wheels as they are now, and the links along it
      const path = beltPath(gearLoop(cfg, wy));
      const sp = path.length / this.nLinks;
      const arr = this.links.instanceMatrix.array;
      const pt = this.pt;
      const base = side * this.nLinks;
      for (let i = 0; i < this.nLinks; i++) {
        beltPoint(path, i * sp + dist, pt);
        // rotation about x turning +z onto the tangent, +y out of the belt
        const c = pt.tz, s = -pt.ty; // cos, sin of the link's angle
        const o = (base + i) * 16;
        arr[o] = 1; arr[o + 1] = 0; arr[o + 2] = 0; arr[o + 3] = 0;
        arr[o + 4] = 0; arr[o + 5] = c; arr[o + 6] = s; arr[o + 7] = 0;
        arr[o + 8] = 0; arr[o + 9] = -s; arr[o + 10] = c; arr[o + 11] = 0;
        arr[o + 12] = xs; arr[o + 13] = pt.y; arr[o + 14] = pt.z; arr[o + 15] = 1;
      }
    }
    this.wheels.instanceMatrix.needsUpdate = true;
    this.returns.instanceMatrix.needsUpdate = true;
    this.sprockets.instanceMatrix.needsUpdate = true;
    this.links.instanceMatrix.needsUpdate = true;
  }

  setMaterial(m) { for (const x of [this.wheels, this.sprockets, this.links]) x.material = m; }
}

export function setRot(im, i, x, y, z, ang, s = 1) {
  const a = im.instanceMatrix.array, o = i * 16;
  const c = Math.cos(ang) * s, sn = Math.sin(ang) * s;
  a[o] = s; a[o + 1] = 0; a[o + 2] = 0; a[o + 3] = 0;
  a[o + 4] = 0; a[o + 5] = c; a[o + 6] = sn; a[o + 7] = 0;
  a[o + 8] = 0; a[o + 9] = -sn; a[o + 10] = c; a[o + 11] = 0;
  a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
}

// ------------------------------------------------------------------------------------------------
// Shared helpers

export function anchor(parent, x, y, z) { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; }

/** A blob shadow under a vehicle (cheap, and it grounds the low-poly look). */
let blobTex = null;
export function blob(w, l) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  m.position.y = 0.04;
  m.renderOrder = -1;
  return m;
}

/** A vehicle model's common shape: root (hull pose) → hull, gear, turret → gun. */
export class VehicleModel {
  constructor() {
    this.root = new THREE.Group();
    this.root.rotation.order = 'YXZ';
    this.hull = new THREE.Group();
    this.root.add(this.hull);
    this.turret = new THREE.Group();
    this.gun = new THREE.Group();
    this.gear = null;
    this.meshes = [];
    this.wrecked = false;
  }
  addMesh(parent, parts) { const m = parts.mesh(PAINT); parent.add(m); this.meshes.push(m); return m; }
  /** Pose from a vehicle state (vehicle.js). */
  pose(st) {
    this.root.position.set(st.x, st.y, st.z);
    this.root.rotation.set(-st.pitch, st.heading, st.roll);
    // firing the gun (or a heavy hit) shakes the whole tank: a sharp jolt that buzzes away
    const sh = st.shake || 0;
    if (sh > 0.01) {
      const k = sh * sh, r = Math.random;
      this.root.position.x += (r() - 0.5) * 0.09 * k; this.root.position.y += (r() - 0.5) * 0.06 * k; this.root.position.z += (r() - 0.5) * 0.09 * k;
      this.root.rotation.x += (r() - 0.5) * 0.024 * k; this.root.rotation.z += (r() - 0.5) * 0.024 * k; this.root.rotation.y += (r() - 0.5) * 0.008 * k;
    }
    this.turret.rotation.y = st.turretYaw;
    this.gun.rotation.x = -st.gunPitch;
  }
  /** Running gear, only when near the camera (it's the costly part). */
  animate(st, near) {
    if (this.gear && near) this.gear.update(st.wheelL, st.wheelR, st.trackL, st.trackR);
    if (this.gear) this.gear.group.visible = near || this.wrecked;
  }
  wreck() {
    this.wrecked = true;
    for (const m of this.meshes) { if (m.material !== BURNT) m.userData.live = m.material; m.material = BURNT; } // (the kill cam's replay puts the paint back for a moment)
    if (this.gear) this.gear.setMaterial(BURNT);
  }
}

// ------------------------------------------------------------------------------------------------
// M1A2 SEP Abrams

export class AbramsModel extends VehicleModel {
  constructor(bumper = '') {
    super();
    const hp = new Parts();
    // centre hull: lower glacis, nose, the long shallow upper glacis, deck, rear plate, belly
    hp.add(profile([[3.25, 0.48], [3.92, 0.98], [2.4, 1.5], [-3.7, 1.56], [-3.95, 1.46], [-3.95, 0.62], [-3.55, 0.48]], 2.24), C.tan);
    // sponsons over the tracks
    for (const s of [1, -1]) {
      hp.add(profile([[3.88, 1.06], [3.9, 1.14], [2.4, 1.5], [-3.7, 1.56], [-3.92, 1.48], [-3.92, 1.08]], 0.66, { x: s * 1.44 }), C.tan2);
      // side skirts: the ballistic skirt panels, the front one angled forward
      hp.add(profile([[3.38, 0.6], [3.78, 1.1], [2.55, 1.1], [2.5, 0.52]], 0.07, { x: s * 1.81 }), C.tan);
      hp.add(profile([[2.48, 0.52], [2.48, 1.1], [-3.5, 1.1], [-3.5, 0.55]], 0.06, { x: s * 1.8 }), C.tan2);
      for (let k = 0; k < 6; k++) hp.add(box(0.02, 0.5, 0.025, { x: s * 1.84, y: 0.82, z: 2.4 - k * 0.98 }), C.dark); // panel seams
      hp.add(box(0.08, 0.06, 6.0, { x: s * 1.8, y: 1.12, z: -0.5 }), C.tan3); // skirt top rail
      // mudflaps and rear fenders
      hp.add(box(0.62, 0.4, 0.04, { x: s * 1.44, y: 0.95, z: -3.95 }), C.rubber);
      // headlight clusters and tail lights
      hp.add(box(0.22, 0.14, 0.12, { x: s * 1.5, y: 1.2, z: 3.82 }), C.dark);
      hp.add(box(0.08, 0.06, 0.02, { x: s * 1.45, y: 1.22, z: 3.89 }), C.light);
      hp.add(box(0.16, 0.1, 0.05, { x: s * 1.45, y: 1.4, z: -3.97 }), C.red);
      // tow eyes
      hp.add(box(0.1, 0.18, 0.12, { x: s * 0.7, y: 0.78, z: 3.62 }), C.dark);
      hp.add(box(0.1, 0.18, 0.12, { x: s * 0.7, y: 0.7, z: -3.98 }), C.dark);
      // tool stowage boxes along the fenders
      hp.add(box(0.34, 0.2, 1.6, { x: s * 1.5, y: 1.62, z: -2.2 }), C.tan2);
    }
    // driver's hatch and periscopes on the glacis
    hp.add(cyl(0.36, 0.38, 0.08, 8, 'y', { y: 1.47, z: 2.05 }), C.tan2);
    for (const x of [-0.24, 0, 0.24]) hp.add(box(0.16, 0.06, 0.06, { x, y: 1.5, z: 2.42, rx: -0.6 }), C.glass);
    // engine deck: grilles and access doors
    hp.add(box(1.9, 0.03, 1.5, { y: 1.565, z: -2.6 }), C.dark);
    for (let k = 0; k < 6; k++) hp.add(box(1.85, 0.02, 0.06, { y: 1.585, z: -2.0 - k * 0.24 }), C.steel);
    hp.add(box(1.4, 0.02, 0.9, { y: 1.565, z: -1.1 }), C.tan2);
    // turbine exhaust grille on the rear plate
    hp.add(box(1.5, 0.42, 0.04, { y: 1.18, z: -3.97 }), C.black);
    for (let k = 0; k < 4; k++) hp.add(box(1.5, 0.025, 0.05, { y: 1.02 + k * 0.1, z: -3.99 }), C.steel);
    // the turret ring
    hp.add(cyl(1.15, 1.2, 0.1, 14, 'y', { y: 1.58, z: -0.15 }), C.tan2);
    if (bumper) hp.add(box(0.5, 0.08, 0.02, { x: 0.7, y: 0.85, z: 3.6, rx: -0.75 }), C.dark);
    this.addMesh(this.hull, hp);
    this.hull.add(blob(4.6, 9));

    // running gear: the tracks' centres at ±1.43 m
    this.gear = new RunningGear(RUNNING_GEAR, 1.43, C.tan2);
    this.hull.add(this.gear.group);

    // ---- turret ----
    this.turret.position.set(0, 1.6, -0.15);
    this.hull.add(this.turret);
    const tp = new Parts();
    const bot = [[0.42, 2.18], [1.74, 1.35], [1.8, -1.1], [1.52, -2.75], [-1.52, -2.75], [-1.8, -1.1], [-1.74, 1.35], [-0.42, 2.18]];
    const top = [[0.42, 1.98], [1.6, 1.25], [1.66, -1.05], [1.42, -2.62], [-1.42, -2.62], [-1.66, -1.05], [-1.6, 1.25], [-0.42, 1.98]];
    tp.add(loft(bot, top, 0.08, 0.8), C.tan);
    // the undercut below the turret's flanks
    tp.add(loft(bot.map(([x, z]) => [x * 0.82, z * 0.9]), bot, -0.05, 0.08), C.tan2);
    // gun port recess
    tp.add(box(0.86, 0.58, 0.3, { y: 0.4, z: 2.08 }), C.tan2);
    // cheek armour seams
    for (const s of [1, -1]) {
      tp.add(box(0.03, 0.6, 1.2, { x: s * 1.2, y: 0.45, z: 1.75, ry: s * -0.55 }), C.tan3);
      // smoke grenade launchers
      tp.add(box(0.26, 0.24, 0.3, { x: s * 1.62, y: 0.66, z: 1.0, ry: s * 0.4 }), C.tan2);
      for (let k = 0; k < 3; k++) for (let r = 0; r < 2; r++) tp.add(cyl(0.035, 0.035, 0.2, 6, 'z', { x: s * (1.58 + k * 0.07), y: 0.6 + r * 0.1, z: 1.18, ry: s * 0.4 }), C.dark);
      // stowage boxes on the turret sides
      tp.add(box(0.12, 0.38, 1.2, { x: s * 1.75, y: 0.45, z: -1.6 }), C.tan2);
    }
    // GPS (gunner's primary sight) doghouse, right front
    tp.add(box(0.5, 0.34, 0.62, { x: -0.82, y: 0.96, z: 1.25 }), C.tan2);
    tp.add(box(0.4, 0.24, 0.04, { x: -0.82, y: 0.97, z: 1.57 }), C.glass);
    // CITV, left front: a pedestal and the rotating head
    tp.add(cyl(0.16, 0.2, 0.32, 8, 'y', { x: 0.92, y: 0.94, z: 1.05 }), C.tan2);
    tp.add(box(0.42, 0.3, 0.42, { x: 0.92, y: 1.24, z: 1.05 }), C.tan);
    tp.add(box(0.3, 0.18, 0.03, { x: 0.92, y: 1.25, z: 1.27 }), C.glass);
    // commander's cupola (right) and loader's hatch ring (left)
    tp.add(cyl(0.44, 0.46, 0.14, 10, 'y', { x: -0.66, y: 0.86, z: -0.5 }), C.tan2);
    for (let k = 0; k < 6; k++) { const a = -0.8 + k * 0.32; tp.add(box(0.1, 0.06, 0.05, { x: -0.66 + Math.sin(a) * 0.44, y: 0.88, z: -0.5 + Math.cos(a) * 0.44, ry: a }), C.glass); }
    tp.add(cyl(0.38, 0.4, 0.08, 10, 'y', { x: 0.66, y: 0.84, z: -0.35 }), C.tan2);
    // bustle: blow-out panels on the roof, wind sensor and antennas
    for (let k = 0; k < 3; k++) tp.add(box(0.03, 0.01, 1.1, { x: -0.6 + k * 0.6, y: 0.805, z: -1.95 }), C.dark);
    tp.add(cyl(0.02, 0.02, 0.6, 4, 'y', { x: 0.2, y: 1.1, z: -2.3 }), C.dark);
    tp.add(box(0.12, 0.06, 0.12, { x: 0.2, y: 1.42, z: -2.3 }), C.dark);
    for (const s of [1, -1]) tp.add(cyl(0.012, 0.02, 2.6, 4, 'y', { x: s * 1.15, y: 2.1, z: -2.35, rx: -0.12 }), C.black);
    // bustle rack: posts and rails, with stowage
    for (const s of [1, -1]) {
      tp.add(box(0.04, 0.5, 0.04, { x: s * 1.5, y: 0.55, z: -3.35 }), C.steel);
      tp.add(box(0.04, 0.04, 0.7, { x: s * 1.55, y: 0.8, z: -3.0 }), C.steel);
    }
    tp.add(box(3.0, 0.04, 0.04, { y: 0.8, z: -3.36 }), C.steel);
    tp.add(box(3.0, 0.04, 0.04, { y: 0.32, z: -3.36 }), C.steel);
    tp.add(box(2.8, 0.04, 0.6, { y: 0.3, z: -3.05 }), C.steel);
    tp.add(box(0.9, 0.42, 0.5, { x: 0.8, y: 0.54, z: -3.05 }), C.olive);
    tp.add(box(0.7, 0.34, 0.5, { x: -0.1, y: 0.5, z: -3.05 }), C.brown);
    tp.add(box(0.8, 0.46, 0.5, { x: -0.95, y: 0.56, z: -3.05 }), C.olive);
    tp.add(cyl(0.2, 0.2, 0.7, 7, 'x', { x: 0.3, y: 0.85, z: -3.0 }), C.khaki);
    this.addMesh(this.turret, tp);

    // ---- the 120 mm gun ----
    this.gun.position.set(0, 0.42, 2.1);
    this.turret.add(this.gun);
    const gp = new Parts();
    gp.add(box(0.74, 0.56, 0.28, { z: 0.12 }), C.tan); // mantlet face
    gp.add(cyl(0.16, 0.17, 0.5, 10, 'z', { z: 0.45 }), C.tan2);
    for (let k = 0; k < 4; k++) gp.add(cyl(0.125, 0.125, 1.0, 9, 'z', { z: 1.05 + k * 1.02 }), k % 2 ? C.tan : C.tan2); // thermal sleeve
    gp.add(cyl(0.165, 0.165, 0.62, 10, 'z', { z: 2.85 }), C.tan3); // bore evacuator
    gp.add(cyl(0.12, 0.12, 0.6, 9, 'z', { z: 5.05 }), C.tan2);
    gp.add(cyl(0.065, 0.065, 0.02, 8, 'z', { z: 5.36 }), C.black); // the bore
    gp.add(box(0.1, 0.08, 0.14, { y: 0.17, z: 5.1 }), C.dark); // muzzle reference sensor
    gp.add(cyl(0.03, 0.03, 0.42, 6, 'z', { x: -0.27, y: 0.06, z: 0.42 }), C.black); // coax M240
    this.addMesh(this.gun, gp);
    this.muzzle = anchor(this.gun, 0, 0, 5.45);
    this.coax = anchor(this.gun, -0.27, 0.06, 0.7);
    this.gunnerEye = anchor(this.gun, -0.82, 0.58, -0.35); // the GPS head's window

    // ---- CROWS remote weapon station with the M2 .50, on the commander's hatch ----
    this.crows = new THREE.Group();
    this.crows.position.set(-0.66, 0.94, -0.5);
    this.turret.add(this.crows);
    const cb = new Parts();
    cb.add(box(0.5, 0.18, 0.56, { y: 0.09 }), C.tan2);
    cb.add(box(0.1, 0.42, 0.3, { x: 0.24, y: 0.35 }), C.tan);
    cb.add(box(0.1, 0.42, 0.3, { x: -0.24, y: 0.35 }), C.tan);
    this.addMesh(this.crows, cb);
    this.crowsGun = new THREE.Group();
    this.crowsGun.position.set(0, 0.48, 0);
    this.crows.add(this.crowsGun);
    const cg = new Parts();
    cg.add(box(0.15, 0.16, 0.72, { z: 0.05 }), C.dark); // receiver
    cg.add(cyl(0.028, 0.028, 1.15, 6, 'z', { z: 0.95 }), C.black); // barrel
    cg.add(cyl(0.045, 0.045, 0.14, 6, 'z', { z: 1.46 }), C.black); // flash hider
    cg.add(box(0.24, 0.22, 0.3, { x: 0.2, y: -0.02, z: -0.05 }), C.olive); // ammunition can
    cg.add(box(0.2, 0.2, 0.34, { x: -0.2, y: 0.02, z: 0.12 }), C.tan2); // sensor pod
    cg.add(box(0.14, 0.1, 0.02, { x: -0.2, y: 0.04, z: 0.3 }), C.glass);
    this.addMesh(this.crowsGun, cg);
    this.crowsMuzzle = anchor(this.crowsGun, 0, 0, 1.55);
    this.crowsEye = anchor(this.crowsGun, -0.2, 0.06, 0.2);

    // ---- loader's M240 on its skate mount, behind the shield ----
    this.loaderMg = new THREE.Group();
    this.loaderMg.position.set(0.66, 0.88, -0.35);
    this.turret.add(this.loaderMg);
    const ls = new Parts();
    ls.add(box(0.85, 0.42, 0.04, { y: 0.48, z: 0.42 }), C.tan2); // front shield
    ls.add(box(0.26, 0.12, 0.03, { y: 0.62, z: 0.43 }), C.glass); // its vision block
    ls.add(box(0.04, 0.38, 0.4, { x: 0.43, y: 0.46, z: 0.24, ry: -0.35 }), C.tan2); // side wings
    ls.add(box(0.04, 0.38, 0.4, { x: -0.43, y: 0.46, z: 0.24, ry: 0.35 }), C.tan2);
    ls.add(cyl(0.03, 0.03, 0.4, 5, 'y', { y: 0.2, z: 0.15 }), C.dark); // pintle
    this.addMesh(this.loaderMg, ls);
    this.loaderGun = new THREE.Group();
    this.loaderGun.position.set(0, 0.42, 0.15);
    this.loaderMg.add(this.loaderGun);
    const lg = new Parts();
    lg.add(box(0.08, 0.12, 0.6, { z: 0.02 }), C.black);
    lg.add(cyl(0.018, 0.018, 0.62, 5, 'z', { z: 0.6 }), C.black);
    lg.add(box(0.14, 0.12, 0.16, { x: 0.11, y: -0.02, z: 0 }), C.olive);
    lg.add(box(0.05, 0.12, 0.2, { y: -0.08, z: -0.32 }), C.black); // stock
    this.addMesh(this.loaderGun, lg);
    this.loaderMuzzle = anchor(this.loaderGun, 0, 0, 0.93);
    this.loaderEye = anchor(this.loaderMg, 0.18, 1.08, -0.62); // head out, over the shield
    this.driverEye = anchor(this.hull, 0, 1.68, 2.25);
    this.cdrEye = anchor(this.turret, -0.66, 1.75, -0.9);
  }

  pose(st) {
    super.pose(st);
    this.crows.rotation.y = st.crowsYaw || 0;
    this.crowsGun.rotation.x = -(st.crowsPitch || 0);
    this.loaderMg.rotation.y = st.loaderYaw || 0;
    this.loaderGun.rotation.x = -(st.loaderPitch || 0);
    // the recoil: the gun runs back into the turret and returns
    this.gun.position.z = 2.1 - (st.recoil || 0) * 0.45;
  }
}

// ------------------------------------------------------------------------------------------------
// The enemy's main battle tank: a generic Soviet-pattern design (low hull, cast dome turret,
// six large road wheels, a long 125 mm gun, explosive reactive armour bricks).

function camo(base, k) { const c = new THREE.Color(base); c.offsetHSL(0, 0, (Math.sin(k * 12.9898) * 43758.5453 % 1) * 0.04); return c; }

export class EnemyTankModel extends VehicleModel {
  constructor(spec) {
    super();
    const hp = new Parts();
    hp.add(profile([[2.95, 0.5], [3.45, 0.95], [2.3, 1.45], [-3.25, 1.5], [-3.45, 1.35], [-3.45, 0.6], [-3.1, 0.48]], 2.1), C.green);
    for (const s of [1, -1]) {
      hp.add(profile([[3.35, 1.0], [3.4, 1.06], [2.3, 1.45], [-3.25, 1.5], [-3.45, 1.4], [-3.45, 1.02]], 0.68, { x: s * 1.42 }), C.green2);
      hp.add(profile([[3.0, 0.82], [3.2, 1.03], [-3.2, 1.03], [-3.2, 0.78]], 0.03, { x: s * 1.78 }), C.rubber); // rubber side skirt
      hp.add(cyl(0.3, 0.3, 0.9, 8, 'x', { x: s * 0.55, y: 1.75, z: -3.25 }), C.green3); // fuel drums
      hp.add(box(0.5, 0.25, 1.4, { x: s * 1.45, y: 1.58, z: -1.6 }), C.green3); // fender tanks
    }
    // reactive armour bricks on the glacis
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      hp.add(box(0.36, 0.08, 0.28, { x: -0.8 + c * 0.4, y: 1.29 - r * 0.1 + 0.08, z: 2.5 + r * 0.3, rx: 0.32 }), camo(C.green3, r * 5 + c));
    }
    hp.add(box(1.6, 0.06, 0.06, { y: 0.75, z: 3.3, rx: 0.6 }), C.dark); // dozer blade
    hp.add(box(1.7, 0.04, 1.2, { y: 1.52, z: -2.4 }), C.dark); // engine deck
    hp.add(cyl(1.05, 1.1, 0.1, 12, 'y', { y: 1.52, z: -0.2 }), C.green2);
    this.addMesh(this.hull, hp);
    this.hull.add(blob(4.2, 8));
    this.gear = new RunningGear(gearFor(spec), spec.wheelX, C.green2, true);
    this.hull.add(this.gear.group);

    this.turret.position.set(0, 1.55, -0.2);
    this.hull.add(this.turret);
    const tp = new Parts();
    const ring = (r, n, sx = 1, sz = 1, zo = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.sin(a) * r * sx, Math.cos(a) * r * sz + zo]; });
    tp.add(loft(ring(1.25, 12, 1, 1.15, 0.1), ring(1.1, 12, 1, 1.0, 0.05), 0, 0.35), C.green);
    tp.add(loft(ring(1.1, 12, 1, 1.0, 0.05), ring(0.7, 12, 1, 0.75, -0.05), 0.35, 0.72), C.green);
    // reactive armour on the turret front
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) tp.add(box(0.36, 0.3, 0.22, { x: s * (0.35 + k * 0.22), y: 0.42, z: 1.1 - k * 0.18, ry: s * (0.3 + k * 0.15) }), camo(C.green3, k));
    // commander's cupola with the 12.7 mm machine gun, gunner's sight
    tp.add(cyl(0.38, 0.42, 0.16, 9, 'y', { x: -0.5, y: 0.8, z: -0.1 }), C.green2);
    tp.add(box(0.12, 0.12, 0.6, { x: -0.5, y: 1.0, z: 0.15 }), C.dark);
    tp.add(cyl(0.025, 0.025, 1.0, 5, 'z', { x: -0.5, y: 1.02, z: 0.9 }), C.black);
    tp.add(box(0.3, 0.26, 0.3, { x: 0.45, y: 0.82, z: 0.55 }), C.green2);
    tp.add(box(0.22, 0.16, 0.03, { x: 0.45, y: 0.84, z: 0.71 }), C.glass);
    // snorkel and stowage at the rear
    tp.add(cyl(0.1, 0.1, 1.5, 6, 'x', { y: 0.4, z: -1.3 }), C.green3);
    tp.add(box(1.4, 0.4, 0.3, { y: 0.3, z: -1.35 }), C.green2);
    this.addMesh(this.turret, tp);
    this.gun.position.set(0, 0.36, 1.15);
    this.turret.add(this.gun);
    const gp = new Parts();
    gp.add(cyl(0.24, 0.26, 0.4, 10, 'z', { z: 0.1 }), C.green2);
    gp.add(cyl(0.12, 0.105, 5.2, 8, 'z', { z: 2.9 }), C.green);
    gp.add(cyl(0.155, 0.155, 0.6, 9, 'z', { z: 2.2 }), C.green3); // fume extractor
    gp.add(cyl(0.065, 0.065, 0.02, 8, 'z', { z: 5.51 }), C.black);
    this.addMesh(this.gun, gp);
    this.muzzle = anchor(this.gun, 0, 0, 5.6);
  }
}

// ------------------------------------------------------------------------------------------------
// The bridge layer (AVLB): a turretless tank hull carrying a folded scissor bridge, two 12 m
// treadway halves hinged together. To lay it, the folded bridge swings up over the bow on the
// launching arm, unfolds as it goes over, and comes down flat across the gap: 24 m of bridge.

export const AVLB_HALF = 12; // each half of the scissor bridge, m
export const AVLB_W = 4; // the bridge's width

export class AvlbModel extends VehicleModel {
  constructor(spec) {
    super();
    const hp = new Parts();
    hp.add(profile([[3.3, 0.5], [3.55, 0.95], [2.6, 1.45], [-3.3, 1.5], [-3.5, 1.35], [-3.5, 0.6], [-3.2, 0.48]], 2.2), C.green);
    for (const s of [1, -1]) {
      hp.add(profile([[3.45, 1.0], [3.5, 1.06], [2.6, 1.45], [-3.3, 1.5], [-3.5, 1.4], [-3.5, 1.02]], 0.68, { x: s * 1.45 }), C.green2);
      hp.add(box(0.5, 0.3, 1.6, { x: s * 1.45, y: 1.62, z: -2.2 }), C.green3); // stowage
      hp.add(box(0.14, 0.9, 0.3, { x: s * 0.9, y: 1.85, z: 3.25 }), C.steel); // launching arm cheeks
      hp.add(cyl(0.14, 0.14, 2.2, 6, 'z', { x: s * 0.9, y: 1.55, z: 2.2, rx: -0.2 }), C.metal); // hydraulic rams
    }
    hp.add(box(1.0, 0.5, 1.0, { y: 1.75, z: 1.9 }), C.green2); // driver's and commander's hatch block
    hp.add(box(0.5, 0.1, 0.5, { x: -0.25, y: 2.04, z: 1.9 }), C.dark);
    hp.add(box(1.6, 0.25, 0.4, { y: 1.65, z: 3.3 }), C.steel); // the launch beam across the bow
    hp.add(box(1.8, 0.04, 1.3, { y: 1.52, z: -2.6 }), C.dark); // engine deck
    this.addMesh(this.hull, hp);
    this.hull.add(blob(4.2, 8.4));
    this.gear = new RunningGear(gearFor(spec), spec.wheelX, C.green2, true);
    this.hull.add(this.gear.group);
    // the bridge: the pivot at the bow carries half A; half B hangs on A's far end
    this.pivot = new THREE.Group(); this.hull.add(this.pivot);
    const half = (flip) => {
      const p = new Parts(), L = AVLB_HALF, W = AVLB_W;
      for (const s of [1, -1]) {
        p.add(box(1.3, 0.12, L, { x: s * (W / 2 - 0.65), y: 0.55, z: L / 2 }), C.green3); // treadway
        p.add(box(0.12, 0.55, L, { x: s * (W / 2 - 0.06), y: 0.3, z: L / 2 }), C.green2); // side girder
        p.add(box(0.12, 0.55, L, { x: s * (W / 2 - 1.24), y: 0.3, z: L / 2 }), C.green2);
        p.add(box(1.3, 0.3, 0.6, { x: s * (W / 2 - 0.65), y: 0.3, z: flip ? 0.3 : L - 0.3, rx: flip ? 0.4 : -0.4 }), C.steel); // the ends' ramps
      }
      for (let k = 0; k < 7; k++) p.add(box(W - 0.3, 0.08, 0.15, { y: 0.08, z: 0.8 + k * 1.9 }), C.steel); // cross members
      const g = new THREE.Group(); this.addMesh(g, p); return g;
    };
    this.halfA = half(false); this.pivot.add(this.halfA);
    this.hinge = new THREE.Group(); this.hinge.position.set(0, 0, AVLB_HALF); this.halfA.add(this.hinge);
    this.halfB = half(true); this.hinge.add(this.halfB);
    this.launch(0);
  }

  /** Pose the bridge, p from 0 (folded on the hull) to 1 (laid out flat ahead), droop: how far
   *  the far end sinks at the last (to the far bank's height, m). Rotations are about x: a half's
   *  direction is its angle above the forward horizontal. */
  launch(p, droop = 0) {
    let th, ph;
    if (p < 0.35) { const u = p / 0.35; th = Math.PI * (1 - u * 0.5); ph = Math.PI; } else {
      const u = Math.min(1, (p - 0.35) / 0.65), e = u * u * (3 - 2 * u);
      th = (Math.PI / 2) * (1 - e) - Math.atan2(droop, AVLB_HALF * 2) * e; ph = Math.PI * (1 - e);
    }
    // the group's local +z points along the half: rotate it up by th about x (three.js: -th)
    this.halfA.rotation.x = -th;
    this.hinge.rotation.x = -ph;
    // folded, the halves sit stacked on the deck, A (upside down) under B; at the last the
    // launching arm lowers the near end to the ground ahead of the bow
    const low = p < 0.8 ? 0 : (p - 0.8) / 0.2;
    this.pivot.position.set(0, 2.2 - low * 2.1, 3.4 + low * 0.9);
  }
}

// ------------------------------------------------------------------------------------------------
// The enemy's infantry fighting vehicle: a low, sharp-nosed tracked hull and a small turret with
// a 30 mm cannon and a missile launcher.

export class IfvModel extends VehicleModel {
  constructor(spec) {
    super();
    const hp = new Parts();
    hp.add(profile([[3.2, 0.42], [3.5, 0.72], [1.6, 1.28], [-3.15, 1.45], [-3.3, 1.38], [-3.3, 0.5], [-3.0, 0.4]], 2.0), C.green);
    for (const s of [1, -1]) {
      hp.add(profile([[3.4, 0.9], [1.6, 1.28], [-3.15, 1.45], [-3.3, 1.38], [-3.3, 0.92]], 0.6, { x: s * 1.3 }), C.green2);
      for (let k = 0; k < 4; k++) hp.add(box(0.06, 0.1, 0.1, { x: s * 1.6, y: 1.3, z: -0.4 - k * 0.6 }), C.glass); // firing ports
    }
    for (let k = 0; k < 6; k++) hp.add(box(1.9, 0.03, 0.05, { y: 0.9 + k * 0.06, z: 3.32 - k * 0.32 * 1.1, rx: 0.35 }), C.green3); // ribs on the nose
    hp.add(box(1.2, 0.5, 0.06, { y: 1.0, z: -3.32 }), C.green3); // rear doors
    hp.add(cyl(0.95, 1.0, 0.08, 10, 'y', { y: 1.42, z: 0.3 }), C.green2);
    this.addMesh(this.hull, hp);
    this.hull.add(blob(3.8, 7.5));
    this.gear = new RunningGear(gearFor(spec), spec.wheelX, C.green2, false);
    this.hull.add(this.gear.group);
    this.turret.position.set(0, 1.45, 0.3);
    this.hull.add(this.turret);
    const tp = new Parts();
    const oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [Math.sin(a) * r, Math.cos(a) * r]; });
    tp.add(loft(oct(0.95), oct(0.62), 0, 0.5), C.green);
    tp.add(cyl(0.09, 0.09, 1.1, 6, 'z', { x: 0.3, y: 0.62, z: -0.1 }), C.green3); // missile tube
    tp.add(box(0.2, 0.2, 0.2, { x: -0.35, y: 0.55, z: 0.3 }), C.dark);
    this.addMesh(this.turret, tp);
    this.gun.position.set(0, 0.3, 0.75);
    this.turret.add(this.gun);
    const gp = new Parts();
    gp.add(box(0.3, 0.26, 0.3, { z: 0.05 }), C.green2);
    gp.add(cyl(0.04, 0.04, 2.3, 6, 'z', { z: 1.2 }), C.black);
    gp.add(cyl(0.06, 0.06, 0.2, 6, 'z', { z: 2.3 }), C.black);
    this.addMesh(this.gun, gp);
    this.muzzle = anchor(this.gun, 0, 0, 2.45);
    this.tube = anchor(this.turret, 0.3, 0.62, 0.5); // the missile's launch tube, its mouth
  }
}

// ------------------------------------------------------------------------------------------------
// A technical: a pickup with a heavy machine gun in the bed.

export class TruckModel extends VehicleModel {
  /** variant: the weapon in the bed ('hmg', 'zu23', 'spg9'); paint: the body's colour. */
  constructor(spec, variant = 'hmg', paint = C.white) {
    super();
    this.spec = spec;
    const hp = new Parts();
    hp.add(box(1.85, 0.5, 5.1, { y: 0.85 }), paint); // body
    hp.add(profile([[2.55, 0.95], [2.45, 1.2], [1.4, 1.25], [1.15, 1.85], [-0.1, 1.85], [-0.2, 1.1], [-0.2, 0.95]], 1.8), paint); // cab
    hp.add(box(1.7, 0.45, 0.03, { y: 1.55, z: 1.28, rx: 0.5 }), C.glass);
    hp.add(box(1.82, 0.32, 0.04, { y: 1.55, z: -0.18 }), C.glass);
    for (const s of [1, -1]) {
      hp.add(box(0.03, 0.5, 2.4, { x: s * 0.92, y: 1.25, z: -1.4 }), paint); // bed sides
      hp.add(box(0.03, 0.32, 1.0, { x: s * 0.92, y: 1.52, z: 0.55 }), C.glass);
      hp.add(box(0.2, 0.1, 0.05, { x: s * 0.7, y: 1.0, z: 2.56 }), C.light);
    }
    hp.add(box(1.85, 0.5, 0.03, { y: 1.25, z: -2.6 }), paint);
    hp.add(box(1.86, 0.18, 0.1, { y: 0.72, z: 2.58 }), C.dark); // bumper
    const gp = new Parts();
    if (variant === 'zu23') {
      // a ZU-23-2 bolted into the bed: its low mount, the twin barrels, and its gunner sitting on it
      hp.add(cyl(0.45, 0.5, 0.25, 8, 'y', { y: 1.15, z: -1.4 }), C.green3);
      this.turret.position.set(0, 1.55, -1.4);
      const tp = new Parts();
      tp.add(box(0.95, 0.12, 0.9), C.green3); // the carriage
      for (const s of [1, -1]) tp.add(box(0.06, 0.55, 0.45, { x: s * 0.45, y: 0.3 }), C.green3); // its cheeks
      tp.add(box(0.35, 0.08, 0.35, { x: 0.5, y: 0.35, z: -0.45 }), C.dark); // the seat
      tp.add(box(0.36, 0.48, 0.26, { x: 0.5, y: 0.66, z: -0.45 }), C.khaki); // the gunner
      tp.add(box(0.2, 0.22, 0.2, { x: 0.5, y: 1.0, z: -0.42 }), '#a07a5a');
      this.addMesh(this.turret, tp);
      this.gun.position.set(0, 0.5, 0);
      for (const s of [1, -1]) {
        gp.add(box(0.14, 0.2, 0.9, { x: s * 0.13, z: 0.05 }), C.green3); // the receivers
        gp.add(cyl(0.03, 0.03, 1.9, 6, 'z', { x: s * 0.13, z: 1.45 }), C.black); // the barrels
        gp.add(cyl(0.045, 0.045, 0.16, 6, 'z', { x: s * 0.13, z: 2.35 }), C.black); // flash hiders
        gp.add(box(0.2, 0.25, 0.25, { x: s * 0.32, y: -0.05, z: -0.1 }), C.dark); // ammunition boxes
      }
      this.muzzle = anchor(this.gun, 0, 0, 2.45);
    } else if (variant === 'spg9') {
      // an SPG-9 recoilless rifle on its tripod, its loader standing behind it
      hp.add(cyl(0.04, 0.04, 0.7, 5, 'y', { y: 1.45, z: -1.2 }), C.dark);
      hp.add(box(0.4, 0.55, 0.3, { x: 0.5, y: 1.65, z: -2.1 }), C.khaki);
      hp.add(box(0.22, 0.24, 0.22, { x: 0.5, y: 2.06, z: -2.1 }), '#a07a5a');
      this.turret.position.set(0, 1.85, -1.2);
      this.gun.position.set(0, 0, 0);
      gp.add(cyl(0.075, 0.075, 2.1, 8, 'z', { z: 0.15 }), C.green3); // the tube
      gp.add(cyl(0.13, 0.08, 0.35, 8, 'z', { z: -1.05 }), C.green3); // the venturi at the back
      gp.add(box(0.12, 0.16, 0.25, { x: -0.13, y: 0.05, z: -0.05 }), C.dark); // the sight
      this.muzzle = anchor(this.gun, 0, 0, 1.25);
    } else {
      // a DShK on a pintle in the bed, and its gunner standing at it
      hp.add(cyl(0.05, 0.05, 0.9, 5, 'y', { y: 1.5, z: -1.3 }), C.dark);
      hp.add(box(0.4, 0.55, 0.3, { y: 1.65, z: -1.85 }), C.khaki);
      hp.add(box(0.22, 0.24, 0.22, { y: 2.06, z: -1.85 }), '#a07a5a');
      this.turret.position.set(0, 1.95, -1.3);
      this.gun.position.set(0, 0, 0);
      gp.add(box(0.12, 0.14, 0.7), C.dark);
      gp.add(cyl(0.025, 0.025, 1.1, 5, 'z', { z: 0.85 }), C.black);
      gp.add(box(0.5, 0.35, 0.03, { y: 0.05, z: 0.3 }), C.steel);
      this.muzzle = anchor(this.gun, 0, 0, 1.4);
    }
    this.addMesh(this.hull, hp);
    this.hull.add(blob(2.6, 6));
    this.hull.add(this.turret);
    this.turret.add(this.gun);
    this.addMesh(this.gun, gp);
    // wheels, instanced
    this.wheels = new THREE.InstancedMesh(roadWheelGeom(spec.wheelR, 0.3, C.steel, false), PAINT, 4);
    this.wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wheels.frustumCulled = false;
    this.hull.add(this.wheels);
  }
  animate(st, near) {
    if (!near) return;
    let i = 0;
    for (let k = 0; k < 2; k++) {
      setRot(this.wheels, i++, this.spec.wheelX + 0.08, st.wheelL[k], this.spec.wheelZ[k], st.trackL / this.spec.wheelR);
      setRot(this.wheels, i++, -this.spec.wheelX - 0.08, st.wheelR[k], this.spec.wheelZ[k], st.trackR / this.spec.wheelR);
    }
    this.wheels.instanceMatrix.needsUpdate = true;
  }
  wreck() { super.wreck(); this.wheels.material = BURNT; }
}

// ------------------------------------------------------------------------------------------------
// Infantry: a jointed figure, skinned to a small skeleton so it can walk, run, kneel, crawl, fall
// and be thrown, and still be one draw call. Every part rides one bone rigidly. The bones' pivots
// are in the figure's own space (feet at the origin, facing +z, its left at +x).

export const SOLDIER_BONES = {
  hips: { at: [0, 0.93, 0] },
  spine: { at: [0, 1.02, 0], parent: 'hips' },
  head: { at: [0, 1.46, 0], parent: 'spine' },
  gun: { at: [-0.1, 1.33, 0.06], parent: 'spine' },
  uaL: { at: [0.25, 1.4, 0], parent: 'spine' }, faL: { at: [0.25, 1.11, 0], parent: 'uaL' },
  uaR: { at: [-0.25, 1.4, 0], parent: 'spine' }, faR: { at: [-0.25, 1.11, 0], parent: 'uaR' },
  thL: { at: [0.1, 0.9, 0], parent: 'hips' }, shL: { at: [0.1, 0.48, 0], parent: 'thL' },
  thR: { at: [-0.1, 0.9, 0], parent: 'hips' }, shR: { at: [-0.1, 0.48, 0], parent: 'thR' },
};
const BONE_NAMES = Object.keys(SOLDIER_BONES);
const BOOT = '#3a3226';
const SHIRTS = ['#d9d2c0', '#8a2e26', '#2f4f6f', '#c9b04a', '#3f5f3f', '#6a4a7a', '#e8e4dc', '#b0703a'];
const PANTS = ['#3a3a40', '#6a5a40', '#2a3a5a', '#4a4a3a', '#5a3a30', '#8a8070'];
const DULL = ['#5a5a52', '#6a5a48', '#3f4a5a', '#7a6a5a', '#4a4038', '#8a7a68'];
const BRIGHT = ['#d8602a', '#c8283a', '#e8b030', '#2a8a5a', '#6a3a8a', '#2a6aa8', '#e07aa0', '#8aa83a'];
const SCARVES = ['#3a2a5a', '#c84a2a', '#2a5a8a', '#e0c060', '#1e1e1e', '#8a2a4a', '#e8e0d0', '#4a7a3a'];
/** Who the figure is: the army's soldiers, the Balkan militias, Somalia's gunmen, and civilians
 *  (unarmed). v picks a variant (clothes). */
export function outfitOf(kind, v = 0) {
  switch (kind) {
    // Soviet motor-rifle troops: khaki, a steel helmet, webbing
    case 'soviet': return { cloth: '#6f6b4a', trouser: '#625e44', vest: '#4e4a35', pack: true, head: 'helmet', hat: '#58583e', skin: '#c9a283' };
    // Afghan fighters: a pakol or turban, a long shirt, a waistcoat
    case 'mujahid': return { cloth: ['#8a8068', '#6a5f48', '#9a9078', '#5a5a48'][v % 4], trouser: ['#8a8068', '#6a5f48', '#4a4a3e'][v % 3], vest: v % 2 ? '#4a4030' : null, head: v % 2 ? 'wrap' : 'hair', hat: ['#c8b89a', '#3a3428', '#e0d8c4'][v % 3], skin: '#a07a58', hair: '#1a1410' };
    case 'balkan': return { cloth: '#55603f', trouser: '#4c563a', vest: '#3f4632', pack: true, head: 'helmet', hat: '#4a5336', skin: '#c49a7a' };
    // Balkan paramilitaries: odd bits of camouflage, jeans and tracksuits, a black wool hat or none
    case 'irregular': return { cloth: ['#4f5a3a', '#5a5a52', '#3a3e34', '#6a5a40', '#2e3440'][v % 5], trouser: ['#2a3a5a', '#3a3a40', '#4c563a', '#1e1e24'][v % 4], vest: v % 3 === 0 ? '#3f4632' : null, head: v % 3 === 2 ? 'hair' : 'helmet', hat: '#1e1e1e', skin: '#c49a7a', hair: '#3a2a1e' };
    case 'militia': return { cloth: SHIRTS[v % SHIRTS.length], trouser: PANTS[v % PANTS.length], vest: v % 3 === 0 ? '#4a4030' : null, head: v % 2 ? 'wrap' : 'hair', hat: v % 4 === 1 ? '#c8b89a' : '#e0d8c4', skin: '#4a3022' };
    case 'civ': return { cloth: SHIRTS[(v * 3) % SHIRTS.length], trouser: PANTS[(v * 5) % PANTS.length], head: v % 3 === 0 ? 'wrap' : 'hair', hat: ['#d8c0a0', '#6a3a5a', '#2a4a7a', '#e0d8c4'][v % 4], skin: '#4a3022', robe: v % 3 === 0, unarmed: true };
    case 'civB': return { cloth: DULL[v % DULL.length], trouser: DULL[(v + 2) % DULL.length], head: v % 4 === 0 ? 'wrap' : 'hair', hat: '#6a6058', skin: '#c49a7a', robe: v % 4 === 0, unarmed: true, hair: '#4a3628' };
    // Somali women: a headscarf and a long, bright dress
    case 'civF': return { cloth: BRIGHT[v % BRIGHT.length], trouser: BRIGHT[v % BRIGHT.length], head: 'scarf', hat: SCARVES[v % SCARVES.length], skin: '#4a3022', robe: true, unarmed: true };
    // Balkan women: a skirt and cardigan; a headscarf, or long hair
    case 'civBF': return { cloth: DULL[(v + 3) % DULL.length], trouser: DULL[(v + 1) % DULL.length], head: v % 3 === 0 ? 'scarf' : 'long', hat: ['#7a3a3a', '#4a4a6a', '#6a6a5a'][v % 3], skin: '#d0a888', robe: true, unarmed: true, hair: ['#3a2a1e', '#6a4a2e', '#2a2420'][v % 3] };
    // Iraqi men: a dishdasha, and a keffiyeh or bare-headed
    case 'civA': return { cloth: ['#e8e4dc', '#bdb6a8', '#8a8478', '#d8cfbe'][v % 4], trouser: ['#e8e4dc', '#bdb6a8', '#8a8478', '#d8cfbe'][v % 4], head: v % 2 ? 'keffiyeh' : 'hair', hat: v % 4 === 1 ? '#c8c0b8' : '#e8e0d8', skin: '#a8805e', robe: true, unarmed: true, hair: '#1a1410' };
    // Iraqi women: the black abaya
    case 'civAF': return { cloth: '#1c1a1a', trouser: '#1c1a1a', head: 'scarf', hat: '#151414', skin: '#a8805e', robe: true, unarmed: true };
    default: return { cloth: '#7c6f4e', trouser: C.khaki, vest: '#62573c', pack: true, head: 'helmet', hat: C.green2, skin: '#a07a5a' };
  }
}

/** The figure's parts, each with the bone it rides: [geometry, colour, bone]. arm: true (an RPG),
 *  'mg' (a machine gun) or false (a rifle). */
function soldierParts(arm, o = outfitOf('army')) {
  const rpg = arm === true;
  const out = [];
  const add = (g, c, b) => out.push([g, c, b]);
  add(box(0.36, 0.2, 0.22, { y: 0.93 }), o.robe ? o.cloth : o.trouser, 'hips');
  add(box(0.42, 0.46, 0.25, { y: 1.24 }), o.cloth, 'spine');
  if (o.vest) add(box(0.45, 0.22, 0.3, { y: 1.13 }), o.vest, 'spine'); // the vest and its pouches
  if (o.pack) add(box(0.3, 0.3, 0.12, { y: 1.22, z: -0.18 }), o.vest || o.cloth, 'spine'); // a small pack
  add(box(0.19, 0.22, 0.21, { y: 1.58, z: 0.01 }), o.skin, 'head');
  if (o.head === 'helmet') add(box(0.27, 0.11, 0.29, { y: 1.71 }), o.hat, 'head');
  else if (o.head === 'wrap') { add(box(0.22, 0.12, 0.24, { y: 1.7 }), o.hat, 'head'); add(box(0.08, 0.2, 0.05, { y: 1.55, z: -0.13 }), o.hat, 'head'); }
  else if (o.head === 'scarf') { // a headscarf, round the face and down over the shoulders
    add(box(0.24, 0.27, 0.23, { y: 1.6, z: -0.02 }), o.hat, 'head');
    add(box(0.36, 0.24, 0.16, { y: 1.4, z: -0.06 }), o.hat, 'spine');
  } else if (o.head === 'keffiyeh') { add(box(0.23, 0.11, 0.25, { y: 1.71 }), o.hat, 'head'); add(box(0.24, 0.28, 0.08, { y: 1.55, z: -0.12 }), o.hat, 'head'); add(box(0.22, 0.03, 0.24, { y: 1.67 }), '#1a1a1a', 'head'); }
  else if (o.head === 'long') { add(box(0.21, 0.07, 0.23, { y: 1.69 }), o.hair || '#1a1410', 'head'); add(box(0.21, 0.3, 0.07, { y: 1.53, z: -0.1 }), o.hair || '#1a1410', 'head'); }
  else add(box(0.2, 0.06, 0.22, { y: 1.69 }), o.hair || '#1a1410', 'head'); // short hair
  for (const [sx, s] of [[0.25, 'L'], [-0.25, 'R']]) {
    add(box(0.11, 0.3, 0.12, { x: sx, y: 1.26 }), o.cloth, 'ua' + s);
    add(box(0.1, 0.27, 0.1, { x: sx, y: 0.98 }), o.unarmed && !o.robe ? o.skin : o.cloth, 'fa' + s);
    add(box(0.09, 0.09, 0.09, { x: sx, y: 0.8 }), o.skin, 'fa' + s);
    const lx = sx * 0.4;
    add(box(0.15, 0.44, 0.17, { x: lx, y: 0.69 }), o.robe ? o.cloth : o.trouser, 'th' + s);
    add(box(0.13, 0.4, 0.15, { x: lx, y: 0.29 }), o.robe ? o.cloth : o.trouser, 'sh' + s);
    add(box(0.15, 0.11, 0.27, { x: lx, y: 0.055, z: 0.04 }), o.unarmed ? '#2a2420' : BOOT, 'sh' + s);
  }
  if (o.robe) add(box(0.4, 0.5, 0.26, { y: 0.62 }), o.cloth, 'hips'); // a long robe, or a skirt
  if (o.unarmed) return out;
  // the weapon rides its own bone, so it can be shouldered, carried or laid along the ground
  if (rpg) {
    add(cyl(0.05, 0.05, 1.1, 6, 'z', { x: -0.1, y: 1.45, z: 0.08 }), C.green3, 'gun');
    add(cyl(0.1, 0.04, 0.3, 6, 'z', { x: -0.1, y: 1.45, z: 0.75 }), C.green2, 'gun');
    add(box(0.04, 0.12, 0.05, { x: -0.1, y: 1.36, z: 0.2 }), C.black, 'gun');
  } else if (arm === 'mg') {
    // a PK: a longer, heavier gun, its belt box, the bipod folded under the barrel, and a belt of
    // rounds slung over the shoulder
    add(box(0.07, 0.11, 0.7, { x: -0.1, y: 1.3, z: 0.3 }), C.black, 'gun');
    add(cyl(0.022, 0.022, 0.55, 5, 'z', { x: -0.1, y: 1.32, z: 0.92 }), C.black, 'gun');
    add(box(0.1, 0.13, 0.12, { x: -0.03, y: 1.2, z: 0.36 }), C.green3, 'gun');
    add(box(0.03, 0.03, 0.4, { x: -0.1, y: 1.24, z: 0.95 }), C.black, 'gun');
    add(box(0.44, 0.06, 0.27, { y: 1.3, rz: 0.6 }), '#a08040', 'spine');
  } else {
    add(box(0.05, 0.09, 0.82, { x: -0.1, y: 1.3, z: 0.38 }), C.black, 'gun');
    add(box(0.045, 0.15, 0.06, { x: -0.1, y: 1.2, z: 0.42 }), C.black, 'gun'); // magazine
  }
  return out;
}

const soldierGeoms = {};
export function soldierGeom(rpg, kind = 'army', v = 0, grey = false) {
  const k = `${kind}:${v}:${rpg === 'mg' ? 'mg' : rpg ? 'rpg' : 'rifle'}${grey ? ':grey' : ''}`;
  if (soldierGeoms[k]) return soldierGeoms[k];
  const p = new Parts();
  const o = outfitOf(kind, v);
  if (grey) o.hair = '#c8c4bc'; // an old man's, or woman's, grey hair
  for (const [g, c, b] of soldierParts(rpg, o)) {
    p.add(g, c);
    const n = p.list[p.list.length - 1].attributes.position.count, bi = BONE_NAMES.indexOf(b);
    const idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { idx[i * 4] = bi; w[i * 4] = 1; }
    p.list[p.list.length - 1].setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    p.list[p.list.length - 1].setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4));
  }
  return (soldierGeoms[k] = p.geometry());
}

/** A soldier: { root (Group: place and turn it), mesh (SkinnedMesh), bones: { name: Bone } }. */
export function makeSoldier(rpg, kind = 'army', v = 0, grey = false) {
  const bones = {};
  for (const n of BONE_NAMES) {
    const d = SOLDIER_BONES[n], b = new THREE.Bone();
    const pa = d.parent ? SOLDIER_BONES[d.parent].at : [0, 0, 0];
    b.position.set(d.at[0] - pa[0], d.at[1] - pa[1], d.at[2] - pa[2]);
    b.name = n;
    bones[n] = b;
    if (d.parent) bones[d.parent].add(b);
  }
  const mesh = new THREE.SkinnedMesh(soldierGeom(rpg, kind, v, grey), PAINT);
  mesh.add(bones.hips);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(BONE_NAMES.map((n) => bones[n])));
  mesh.castShadow = true;
  // a fixed bound that holds every pose (the figure moves with its group)
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0.4), 2.2);
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.add(mesh);
  root.userData.body = mesh;
  return { root, mesh, bones };
}

/** A severed limb, built about its joint (the shoulder or the hip), for flying off on its own:
 *  'armL', 'armR', 'legL', 'legR'. */
const limbGeoms = {};
export function limbGeom(limb, kind = 'army') {
  const key = limb + ':' + kind;
  if (limbGeoms[key]) return limbGeoms[key];
  const s = limb.endsWith('L') ? 'L' : 'R', arm = limb.startsWith('arm');
  const bones = arm ? ['ua' + s, 'fa' + s] : ['th' + s, 'sh' + s];
  const at = SOLDIER_BONES[bones[0]].at;
  const p = new Parts();
  for (const [g, c, b] of soldierParts(false, outfitOf(kind))) if (bones.includes(b)) p.add(g.clone().translate(-at[0], -at[1], -at[2]), c);
  // the torn end
  p.add(box(arm ? 0.12 : 0.16, 0.04, arm ? 0.13 : 0.18, { y: -0.01 }), '#5a1410');
  return (limbGeoms[key] = p.geometry());
}

// ------------------------------------------------------------------------------------------------
// A dog: lean, short-haired, skinned like the soldiers (one draw call).

export const DOG_BONES = {
  body: { at: [0, 0.48, 0] },
  head: { at: [0, 0.6, 0.3], parent: 'body' }, tail: { at: [0, 0.56, -0.3], parent: 'body' },
  fl: { at: [0.08, 0.42, 0.22], parent: 'body' }, fr: { at: [-0.08, 0.42, 0.22], parent: 'body' },
  bl: { at: [0.08, 0.42, -0.22], parent: 'body' }, br: { at: [-0.08, 0.42, -0.22], parent: 'body' },
  // the lower legs, hinged at the knee or hock (only the wild beasts and livestock use them)
  fl2: { at: [0.08, 0.2, 0.22], parent: 'fl' }, fr2: { at: [-0.08, 0.2, 0.22], parent: 'fr' },
  bl2: { at: [0.08, 0.2, -0.22], parent: 'bl' }, br2: { at: [-0.08, 0.2, -0.22], parent: 'br' },
};
const DOG_NAMES = Object.keys(DOG_BONES);
const DOG_COLS = [['#b8925e', '#8a6a42'], ['#6a5038', '#4a3828'], ['#d8c8a8', '#a8987a'], ['#2a2622', '#1a1816'], ['#a0703a', '#e0d0b0']];
const dogGeoms = {};
function dogGeom(v) {
  if (dogGeoms[v]) return dogGeoms[v];
  const [a, b] = DOG_COLS[v % DOG_COLS.length];
  const parts = [
    [box(0.2, 0.22, 0.62, { y: 0.52 }), a, 'body'],
    [box(0.18, 0.16, 0.2, { y: 0.48, z: 0.2 }), b, 'body'], // chest
    [box(0.15, 0.15, 0.22, { y: 0.66, z: 0.4 }), a, 'head'],
    [box(0.09, 0.08, 0.14, { y: 0.62, z: 0.56 }), b, 'head'], // snout
    [box(0.04, 0.09, 0.04, { x: 0.05, y: 0.77, z: 0.36 }), b, 'head'], [box(0.04, 0.09, 0.04, { x: -0.05, y: 0.77, z: 0.36 }), b, 'head'], // ears
    [box(0.04, 0.04, 0.28, { y: 0.6, z: -0.44, rx: -0.5 }), a, 'tail'],
  ];
  // two-piece legs: a thigh down to the knee (the hock, behind), then the lower leg and paw
  for (const [l, x, z] of [['fl', 0.08, 0.22], ['fr', -0.08, 0.22], ['bl', 0.08, -0.22], ['br', -0.08, -0.22]]) {
    const col = l[0] === 'f' ? a : b, hind = l[0] === 'b';
    parts.push([box(hind ? 0.075 : 0.065, 0.22, hind ? 0.095 : 0.075, { x, y: 0.31, z }), col, l]);
    parts.push([box(0.045, 0.19, 0.05, { x, y: 0.105, z }), col, l + '2']);
    parts.push([box(0.06, 0.035, 0.11, { x, y: 0.018, z: z + 0.025 }), '#2a2622', l + '2']); // the paw
  }
  const p = new Parts();
  for (const [g, c, bn] of parts) {
    p.add(g, c);
    const n = p.list[p.list.length - 1].attributes.position.count, bi = DOG_NAMES.indexOf(bn);
    const idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { idx[i * 4] = bi; w[i * 4] = 1; }
    p.list[p.list.length - 1].setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    p.list[p.list.length - 1].setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4));
  }
  return (dogGeoms[v] = p.geometry());
}
// ------------------------------------------------------------------------------------------------
// Wild beasts of the Balkan woods, on the dog's skeleton (body, head, tail, four legs) so they run
// the same way: roe deer (a buck carries antlers) and wild boar.

const BEAST = {
  deer: {
    bones: { body: [0, 0.74, 0], head: [0, 0.9, 0.45], tail: [0, 0.82, -0.5], fl: [0.1, 0.68, 0.38], fr: [-0.1, 0.68, 0.38], bl: [0.1, 0.7, -0.38], br: [-0.1, 0.7, -0.38] },
    cols: [['#8b5a34', '#6b4428', '#cfae84'], ['#94663d', '#70492b', '#d6b991'], ['#7a5233', '#5e3f26', '#c4a27a']],
    parts: (a, b, c, buck) => {
      const P = [
        [box(0.3, 0.36, 0.95, { y: 0.8 }), a, 'body'], [box(0.26, 0.1, 0.7, { y: 0.61 }), c, 'body'], // the pale belly
        [box(0.24, 0.22, 0.1, { y: 0.84, z: -0.49 }), '#ece2d0', 'body'], // the white rump
        [box(0.13, 0.42, 0.15, { y: 1.08, z: 0.56, rx: 0.6 }), a, 'head'], // the neck
        [box(0.13, 0.15, 0.3, { y: 1.28, z: 0.72 }), a, 'head'], [box(0.08, 0.08, 0.1, { y: 1.24, z: 0.89 }), '#2a221c', 'head'], // head, muzzle
        [box(0.04, 0.12, 0.06, { x: 0.07, y: 1.4, z: 0.64, rz: -0.5 }), b, 'head'], [box(0.04, 0.12, 0.06, { x: -0.07, y: 1.4, z: 0.64, rz: 0.5 }), b, 'head'], // ears
      ];
      if (buck) P.push([box(0.025, 0.24, 0.025, { x: 0.04, y: 1.5, z: 0.7, rz: -0.15 }), '#cbbb9a', 'head'], [box(0.025, 0.24, 0.025, { x: -0.04, y: 1.5, z: 0.7, rz: 0.15 }), '#cbbb9a', 'head']);
      return P;
    },
    leg: { w: 0.06, h: 0.68 },
  },
  cow: {
    bones: { body: [0, 1.05, 0], head: [0, 1.2, 0.72], tail: [0, 1.25, -0.78], fl: [0.2, 0.85, 0.52], fr: [-0.2, 0.85, 0.52], bl: [0.2, 0.85, -0.5], br: [-0.2, 0.85, -0.5] },
    cols: [['#ebe6dc', '#26221f', '#d8d0c2'], ['#8a5a34', '#4a2f1c', '#a87848'], ['#3a322c', '#1e1a17', '#5a4e44']],
    parts: (a, b, c) => [
      [box(0.62, 0.62, 1.5, { y: 1.15 }), a, 'body'], [box(0.4, 0.12, 0.9, { y: 0.82 }), c, 'body'],
      [box(0.5, 0.3, 0.5, { y: 1.3, z: 0.2 }), b, 'body'], // a dark patch (a hump on the zebu)
      [box(0.3, 0.5, 0.3, { y: 1.3, z: 0.75, rx: 0.5 }), a, 'head'], [box(0.3, 0.32, 0.46, { y: 1.3, z: 0.98 }), a, 'head'], [box(0.26, 0.14, 0.16, { y: 1.18, z: 1.24 }), '#d8b8a8', 'head'],
      [box(0.04, 0.2, 0.04, { x: 0.15, y: 1.55, z: 0.92, rz: -0.5 }), '#e6dcc0', 'head'], [box(0.04, 0.2, 0.04, { x: -0.15, y: 1.55, z: 0.92, rz: 0.5 }), '#e6dcc0', 'head'], // horns
      [box(0.2, 0.08, 0.14, { x: 0.28, y: 1.42, z: 0.86 }), b, 'head'], [box(0.2, 0.08, 0.14, { x: -0.28, y: 1.42, z: 0.86 }), b, 'head'],
      [box(0.05, 0.7, 0.05, { y: 1.0, z: -0.8, rx: 0.08 }), b, 'tail'],
    ],
    leg: { w: 0.12, h: 0.85 },
  },
  goat: {
    bones: { body: [0, 0.6, 0], head: [0, 0.78, 0.4], tail: [0, 0.78, -0.4], fl: [0.08, 0.5, 0.3], fr: [-0.08, 0.5, 0.3], bl: [0.08, 0.5, -0.3], br: [-0.08, 0.5, -0.3] },
    cols: [['#d9d2c4', '#8a8174', '#efe9dc'], ['#3a2f28', '#241d18', '#5a4a3c'], ['#8a6a48', '#5c442c', '#c8b08c']],
    parts: (a, b, c) => [
      [box(0.26, 0.3, 0.7, { y: 0.66 }), a, 'body'], [box(0.22, 0.08, 0.5, { y: 0.5 }), c, 'body'],
      [box(0.11, 0.3, 0.12, { y: 0.84, z: 0.4, rx: 0.5 }), a, 'head'], [box(0.12, 0.14, 0.24, { y: 0.98, z: 0.5 }), a, 'head'],
      [box(0.05, 0.1, 0.05, { y: 0.84, z: 0.6 }), c, 'head'], // the beard
      [box(0.025, 0.2, 0.03, { x: 0.04, y: 1.1, z: 0.45, rx: -0.5 }), '#4a4034', 'head'], [box(0.025, 0.2, 0.03, { x: -0.04, y: 1.1, z: 0.45, rx: -0.5 }), '#4a4034', 'head'], // horns
      [box(0.07, 0.04, 0.1, { x: 0.12, y: 1.0, z: 0.42, rz: -0.4 }), b, 'head'], [box(0.07, 0.04, 0.1, { x: -0.12, y: 1.0, z: 0.42, rz: 0.4 }), b, 'head'],
      [box(0.04, 0.1, 0.04, { y: 0.88, z: -0.38, rx: -0.5 }), a, 'tail'],
    ],
    leg: { w: 0.05, h: 0.5 },
  },
  sheep: {
    bones: { body: [0, 0.55, 0], head: [0, 0.7, 0.42], tail: [0, 0.65, -0.4], fl: [0.1, 0.4, 0.28], fr: [-0.1, 0.4, 0.28], bl: [0.1, 0.4, -0.28], br: [-0.1, 0.4, -0.28] },
    cols: [['#e8e2d4', '#3a3028', '#d6cfbe'], ['#d8d0be', '#5a4a3a', '#c4bba6'], ['#4a423a', '#2a241e', '#5a5046']],
    parts: (a, b, c) => [
      [box(0.4, 0.4, 0.78, { y: 0.62 }), a, 'body'], [box(0.34, 0.1, 0.6, { y: 0.8 }), c, 'body'], // the fleece
      [box(0.12, 0.22, 0.12, { y: 0.74, z: 0.42, rx: 0.5 }), b, 'head'], [box(0.13, 0.15, 0.22, { y: 0.84, z: 0.5 }), b, 'head'],
      [box(0.06, 0.04, 0.1, { x: 0.1, y: 0.84, z: 0.42, rz: -0.5 }), b, 'head'], [box(0.06, 0.04, 0.1, { x: -0.1, y: 0.84, z: 0.42, rz: 0.5 }), b, 'head'],
      [box(0.08, 0.1, 0.08, { y: 0.66, z: -0.44 }), c, 'tail'],
    ],
    leg: { w: 0.05, h: 0.4 },
  },
  // a street cat: tabby, ginger or black, the tail carried up
  cat: {
    bones: { body: [0, 0.2, 0], head: [0, 0.27, 0.19], tail: [0, 0.26, -0.17], fl: [0.045, 0.16, 0.12], fr: [-0.045, 0.16, 0.12], bl: [0.045, 0.16, -0.12], br: [-0.045, 0.16, -0.12] },
    cols: [['#8a7a62', '#5a4a3a', '#c8b89a'], ['#c8803a', '#9a5a22', '#ecd2a6'], ['#262422', '#161514', '#3a3633']],
    parts: (a, b, c) => [
      [box(0.14, 0.13, 0.32, { y: 0.22 }), a, 'body'], [box(0.11, 0.04, 0.24, { y: 0.16 }), c, 'body'],
      [box(0.03, 0.02, 0.24, { y: 0.29, z: -0.02 }), b, 'body'], // the darker back
      [box(0.14, 0.13, 0.12, { y: 0.31, z: 0.22 }), a, 'head'], [box(0.07, 0.05, 0.04, { y: 0.28, z: 0.29 }), c, 'head'], // a round head, muzzle
      [box(0.04, 0.06, 0.025, { x: 0.045, y: 0.395, z: 0.21 }), a, 'head'], [box(0.04, 0.06, 0.025, { x: -0.045, y: 0.395, z: 0.21 }), a, 'head'], // ears
      [box(0.025, 0.025, 0.34, { y: 0.4, z: -0.27, rx: -1.1 }), b, 'tail'], // the tail carried high
    ],
    leg: { w: 0.03, h: 0.16 }, paws: true,
  },
  // a hen (or, with buck, a rooster: a big comb and a dark sickle tail) on two legs
  chicken: {
    bones: { body: [0, 0.28, 0], head: [0, 0.4, 0.1], tail: [0, 0.34, -0.12], fl: [0.04, 0.18, 0], fr: [-0.04, 0.18, 0], bl: [0.04, 0.18, 0], br: [-0.04, 0.18, 0] },
    cols: [['#eeeae0', '#d6d0c2', '#f4f0e6'], ['#8a4a24', '#5a2e16', '#a8642e'], ['#2a2826', '#1a1a1a', '#3a3632']],
    parts: (a, b, c, rooster) => [
      [box(0.16, 0.16, 0.24, { y: 0.28 }), a, 'body'], [box(0.14, 0.12, 0.1, { y: 0.27, z: 0.11 }), c, 'body'], // body, breast
      [box(0.03, 0.1, 0.18, { x: 0.09, y: 0.29 }), b, 'body'], [box(0.03, 0.1, 0.18, { x: -0.09, y: 0.29 }), b, 'body'], // wings
      [box(0.08, 0.1, 0.09, { y: 0.44, z: 0.13 }), a, 'head'], [box(0.03, 0.025, 0.05, { y: 0.43, z: 0.19 }), '#e0b040', 'head'], // head, beak
      [box(0.02, rooster ? 0.08 : 0.04, rooster ? 0.1 : 0.06, { y: rooster ? 0.52 : 0.5, z: 0.13 }), '#c8282a', 'head'], [box(0.02, rooster ? 0.06 : 0.03, 0.02, { y: 0.38, z: 0.17 }), '#c8282a', 'head'], // comb, wattle
      rooster ? [box(0.04, 0.24, 0.12, { y: 0.42, z: -0.17, rx: -0.5 }), '#1e3a2a', 'tail'] : [box(0.04, 0.13, 0.08, { y: 0.38, z: -0.14, rx: -0.4 }), b, 'tail'],
    ],
    leg: { w: 0.02, h: 0.18 }, legs: 2, legCol: '#d8a838',
  },
  donkey: {
    bones: { body: [0, 0.95, 0], head: [0, 1.15, 0.58], tail: [0, 1.05, -0.58], fl: [0.12, 0.75, 0.42], fr: [-0.12, 0.75, 0.42], bl: [0.12, 0.75, -0.42], br: [-0.12, 0.75, -0.42] },
    cols: [['#8a8178', '#4a443e', '#d8d2c6'], ['#7a6450', '#3e3228', '#d0c4b0'], ['#5a524a', '#2e2a26', '#c8c0b4']],
    parts: (a, b, c) => [
      [box(0.4, 0.44, 1.1, { y: 1.0 }), a, 'body'], [box(0.34, 0.1, 0.8, { y: 0.76 }), c, 'body'], // the pale belly
      [box(0.04, 0.04, 0.9, { y: 1.23 }), b, 'body'], // the dark stripe down the back
      [box(0.18, 0.5, 0.2, { y: 1.27, z: 0.62, rx: 0.55 }), a, 'head'], [box(0.05, 0.46, 0.08, { y: 1.34, z: 0.55, rx: 0.55 }), b, 'head'], // neck, upright mane
      [box(0.18, 0.2, 0.42, { y: 1.44, z: 0.86, rx: 0.35 }), a, 'head'], [box(0.17, 0.15, 0.14, { y: 1.33, z: 1.04, rx: 0.35 }), c, 'head'], // head, pale muzzle
      [box(0.05, 0.3, 0.07, { x: 0.07, y: 1.68, z: 0.76, rz: -0.25 }), a, 'head'], [box(0.05, 0.3, 0.07, { x: -0.07, y: 1.68, z: 0.76, rz: 0.25 }), a, 'head'], // the long ears
      [box(0.04, 0.48, 0.04, { y: 0.82, z: -0.62, rx: 0.1 }), b, 'tail'], [box(0.07, 0.12, 0.07, { y: 0.56, z: -0.65 }), b, 'tail'], // tail and tuft
    ],
    leg: { w: 0.08, h: 0.75 },
  },
  camel: {
    bones: { body: [0, 1.3, 0], head: [0, 1.9, 0.75], tail: [0, 1.4, -0.8], fl: [0.16, 1.1, 0.55], fr: [-0.16, 1.1, 0.55], bl: [0.16, 1.1, -0.55], br: [-0.16, 1.1, -0.55] },
    cols: [['#b08a5a', '#8a6a44', '#c8a674'], ['#a07c50', '#7a5c3a', '#bc9a68'], ['#c2a070', '#94764c', '#d6b886']],
    parts: (a, b, c) => [
      [box(0.5, 0.55, 1.3, { y: 1.3 }), a, 'body'], [box(0.36, 0.4, 0.4, { y: 1.75, z: -0.1 }), b, 'body'], // the hump
      [box(0.2, 0.2, 0.7, { y: 1.5, z: 0.6, rx: 0.5 }), a, 'head'], [box(0.2, 0.8, 0.2, { y: 1.9, z: 0.8, rx: -0.4 }), a, 'head'], // neck
      [box(0.18, 0.2, 0.36, { y: 2.3, z: 1.05 }), c, 'head'], [box(0.14, 0.1, 0.12, { y: 2.22, z: 1.28 }), '#3a2e22', 'head'],
      [box(0.05, 0.08, 0.05, { x: 0.08, y: 2.45, z: 0.95 }), b, 'head'], [box(0.05, 0.08, 0.05, { x: -0.08, y: 2.45, z: 0.95 }), b, 'head'],
      [box(0.05, 0.4, 0.05, { y: 1.2, z: -0.9, rx: 0.1 }), b, 'tail'],
    ],
    leg: { w: 0.13, h: 1.1 },
  },
  boar: {
    bones: { body: [0, 0.5, 0], head: [0, 0.55, 0.42], tail: [0, 0.6, -0.48], fl: [0.12, 0.42, 0.32], fr: [-0.12, 0.42, 0.32], bl: [0.12, 0.42, -0.32], br: [-0.12, 0.42, -0.32] },
    cols: [['#3d342c', '#2a241f', '#4d4238'], ['#4a3e33', '#30281f', '#5a4c3f'], ['#5a4a3a', '#3a3026', '#6a5a48']],
    parts: (a, b, c) => [
      [box(0.38, 0.46, 0.95, { y: 0.62 }), a, 'body'], [box(0.1, 0.12, 0.85, { y: 0.89 }), b, 'body'], // the bristled ridge
      [box(0.3, 0.32, 0.32, { y: 0.6, z: 0.6, rx: 0.25 }), c, 'head'], [box(0.16, 0.14, 0.18, { y: 0.48, z: 0.8 }), b, 'head'], // head, snout
      [box(0.03, 0.08, 0.03, { x: 0.07, y: 0.5, z: 0.86, rx: -0.6 }), '#eee6d4', 'head'], [box(0.03, 0.08, 0.03, { x: -0.07, y: 0.5, z: 0.86, rx: -0.6 }), '#eee6d4', 'head'], // tusks
      [box(0.06, 0.1, 0.05, { x: 0.1, y: 0.8, z: 0.5 }), b, 'head'], [box(0.06, 0.1, 0.05, { x: -0.1, y: 0.8, z: 0.5 }), b, 'head'],
      [box(0.03, 0.03, 0.2, { y: 0.66, z: -0.55, rx: 0.6 }), b, 'tail'],
    ],
    leg: { w: 0.08, h: 0.42 },
  },
};
const beastGeoms = {};
function beastGeom(kind, v, buck) {
  const key = kind + v + (buck ? 'b' : '');
  if (beastGeoms[key]) return beastGeoms[key];
  const S = BEAST[kind], [a, b, c] = S.cols[v % S.cols.length];
  const parts = S.parts(a, b, c, buck);
  // two-piece legs: the thigh, then the lower leg and hoof from the knee (or hock) down
  for (const l of S.legs === 2 ? ['fl', 'fr'] : ['fl', 'fr', 'bl', 'br']) {
    const [x, y, z] = S.bones[l], w = S.leg.w, h = S.leg.h, col = S.legCol || (l[0] === 'f' ? a : b);
    parts.push([box(w * 1.25, h / 2, w * 1.3, { x, y: y - h / 4, z }), col, l]);
    parts.push([box(w * 0.8, Math.max(0.02, h / 2 - 0.05), w * 0.85, { x, y: y - h * 0.75 + 0.03, z }), col, l + '2']);
    parts.push(S.legCol || S.paws ? [box(S.paws ? w * 1.3 : 0.05, S.paws ? 0.025 : 0.015, S.paws ? w * 1.8 : 0.07, { x, y: S.paws ? 0.012 : 0.008, z: z + 0.015 }), S.paws ? c : col, l + '2'] : [box(w * 0.95, 0.06, w * 1.05, { x, y: y - h + 0.03, z: z + 0.01 }), '#2a221c', l + '2']); // the hoof, or a bird's foot
  }
  const p = new Parts();
  for (const [g, col, bn] of parts) {
    p.add(g, col);
    const geo = p.list[p.list.length - 1], n = geo.attributes.position.count, bi = DOG_NAMES.indexOf(bn);
    const idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { idx[i * 4] = bi; w[i * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4));
  }
  return (beastGeoms[key] = p.geometry());
}
/** How long a beast's legs are, m. */
export const beastLeg = (kind) => BEAST[kind].leg.h;
export function makeBeast(kind, v, buck) {
  const S = BEAST[kind], bones = {};
  for (const n of DOG_NAMES) {
    const kn = n.length === 3 ? S.bones[n.slice(0, 2)] : null; // a lower leg: the knee, half way down
    const at = kn ? [kn[0], kn[1] - S.leg.h / 2, kn[2]] : S.bones[n], pa = DOG_BONES[n].parent ? S.bones[DOG_BONES[n].parent] : [0, 0, 0], bn = new THREE.Bone();
    bn.position.set(at[0] - pa[0], at[1] - pa[1], at[2] - pa[2]);
    bones[n] = bn;
    if (DOG_BONES[n].parent) bones[DOG_BONES[n].parent].add(bn);
  }
  const mesh = new THREE.SkinnedMesh(beastGeom(kind, v, buck), PAINT);
  mesh.add(bones.body);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(DOG_NAMES.map((n) => bones[n])));
  mesh.castShadow = true;
  mesh.boundingSphere = kind === 'camel' ? new THREE.Sphere(new THREE.Vector3(0, 1.4, 0.3), 2.2) : new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.6);
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.add(mesh);
  return { root, mesh, bones };
}

export function makeDog(v) {
  const bones = {};
  for (const n of DOG_NAMES) {
    const d = DOG_BONES[n], bn = new THREE.Bone();
    const pa = d.parent ? DOG_BONES[d.parent].at : [0, 0, 0];
    bn.position.set(d.at[0] - pa[0], d.at[1] - pa[1], d.at[2] - pa[2]);
    bones[n] = bn;
    if (d.parent) bones[d.parent].add(bn);
  }
  const mesh = new THREE.SkinnedMesh(dogGeom(v), PAINT);
  mesh.add(bones.body);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(DOG_NAMES.map((n) => bones[n])));
  mesh.castShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 1.2);
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.add(mesh);
  return { root, mesh, bones };
}
