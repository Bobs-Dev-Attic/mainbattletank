// Models of the civilian road vehicles (traffic.js): a pickup, a box truck and the 18-wheeler (a
// tractor and a long trailer: dry van, tanker or flatbed with a container), made from boxes in
// the same way the military models are. The trailer is one rigid piece with the tractor, as far as
// the physics goes, so the whole rig is a single long vehicle.
import * as THREE from 'three';
import { Parts, PAINT, BURNT, box, cyl, profile } from './geom.js';
import { VehicleModel, C, setRot, roadWheelGeom, blob, anchor } from './models.js';

export const TRAILER_PAINT = ['#e8e6de', '#d7d9dc', '#c9cfd4', '#b44a3a', '#3f6f9e', '#d8c068'];
export const CIV_PAINT = ['#c9c4b4', '#a63a2c', '#2f5a86', '#d8b23a', '#4d6a46', '#8f9296', '#e8e4da', '#6b4a32'];

/** A civilian vehicle: kind 'pickup' | 'boxtruck' | 'semi'; variant (semi only): 'van' | 'tanker' |
 *  'flatbed'; paint the cab's colour. */
export class CivModel extends VehicleModel {
  constructor(spec, kind, variant = 'van', paint = '#a63a2c', trailerPaint = '#e8e6de', armed = false, riderless = false) {
    super();
    this.spec = spec; this.kind = kind; this.variant = variant;
    const hp = new Parts(), rp = new Parts();
    if (kind === 'motorcycle') motorcycle(hp, paint, rp);
    else if (kind === 'bicycle') bicycle(hp, paint, rp);
    else if (kind === 'horsecart' || kind === 'wagon') cart(hp, kind, variant, paint);
    else if (kind === 'humvee') humvee(hp);
    else if (kind === 'pickup') pickup(hp, paint);
    else if (kind === 'boxtruck') boxtruck(hp, paint, trailerPaint);
    else semi(hp, variant, paint, trailerPaint);
    this.addMesh(this.hull, hp);
    // a bike's rider is a piece of his own: gone when it's parked, thrown off when it's hit
    if (rp.list.length && !riderless) this.rider = this.addMesh(this.hull, rp);
    this.hull.add(blob(spec.width + 0.8, spec.length + 1));
    this.hull.add(this.turret); this.turret.add(this.gun);
    this.turret.position.set(0, 2.0, -0.3);
    this.muzzle = anchor(this.gun, 0, 0, 1.1);
    if (armed && kind === 'humvee') {
      // the gunner's ring and a .50 on a pintle
      const tp = new Parts();
      tp.add(cyl(0.55, 0.55, 0.3, 10, 'y', { y: -0.1 }), C.dark);
      tp.add(box(0.7, 0.55, 0.06, { y: 0.25, z: 0.5 }), C.dark); // the shield
      this.turret.add(tp.mesh(PAINT));
      const gp = new Parts();
      gp.add(box(0.14, 0.18, 0.7, { y: 0.1, z: 0.2 }), C.steel);
      gp.add(cyl(0.035, 0.035, 0.9, 6, 'z', { y: 0.12, z: 0.85 }), C.black);
      this.gun.add(gp.mesh(PAINT));
      this.gun.position.set(0, 0.35, 0.1);
    }
    // a cart's last wheel station is the horses', not a wheel; a bike's wheels run on the centre line
    this.nw = spec.horses ? spec.wheelZ.length - 1 : spec.wheelZ.length;
    const n = this.nw * (spec.single ? 1 : 2);
    const ww = spec.single ? 0.07 : kind === 'semi' ? 0.42 : spec.horses ? 0.08 : 0.3;
    this.wheels = new THREE.InstancedMesh(roadWheelGeom(spec.wheelR, ww, spec.horses ? '#6a5036' : spec.single ? C.black : C.steel, kind === 'semi'), PAINT, n);
    if (spec.horses) this.horses(spec.horses);
    this.wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wheels.frustumCulled = false;
    this.wheels.count = n;
    this.hull.add(this.wheels);
  }
  animate(st, near) {
    if (!near) return;
    const S = this.spec;
    let i = 0;
    for (let k = 0; k < this.nw; k++) {
      if (S.single) { setRot(this.wheels, i++, 0, st.wheelL[k], S.wheelZ[k], st.trackL / S.wheelR); continue; }
      setRot(this.wheels, i++, S.wheelX + 0.06, st.wheelL[k], S.wheelZ[k], st.trackL / S.wheelR);
      setRot(this.wheels, i++, -S.wheelX - 0.06, st.wheelR[k], S.wheelZ[k], st.trackR / S.wheelR);
    }
    // the horses' legs swing with the distance run: a walk, then a trot
    if (this.legs) {
      const sw = Math.min(1, Math.abs(st.speed) / 2) * (0.45 + Math.min(0.4, Math.abs(st.speed) * 0.07)), ph = st.trackL * 1.7;
      this.legs.forEach((l, j) => { l.rotation.x = Math.sin(ph + (j % 2 ? Math.PI : 0) + (j > 1 ? 0.5 : 0) + l.userData.ph) * sw; });
    }
    // a bike leans into its turns
    if (S.single) this.hull.rotation.z = -st.yawRate * Math.min(1, Math.abs(st.speed) / 8) * 0.5;
    this.wheels.instanceMatrix.needsUpdate = true;
  }
  /** n horses in the shafts, in front, each with four legs that swing. */
  horses(n) {
    const S = this.spec, z0 = S.wheelZ[S.wheelZ.length - 1];
    this.legs = [];
    for (let h = 0; h < n; h++) {
      const x = n === 1 ? 0 : (h ? -0.45 : 0.45), col = ['#7a5233', '#4a3a2e', '#8a6a48', '#c8b8a0'][Math.floor(Math.random() * 4)];
      for (const [lx, lz] of [[0.16, 0.5], [-0.16, 0.5], [0.16, -0.5], [-0.16, -0.5]]) {
        const g = new THREE.Group(); g.position.set(x + lx, 1.0, z0 + lz); g.userData.ph = Math.random() * 0.2;
        const lp = new Parts();
        lp.add(box(0.1, 1.0, 0.1, { y: -0.5 }), col);
        lp.add(box(0.12, 0.1, 0.13, { y: -0.97 }), '#2a2420');
        g.add(lp.mesh(PAINT)); this.hull.add(g); this.legs.push(g);
      }
    }
  }
  wreck() { super.wreck(); this.wheels.material = BURNT; if (this.legs) for (const l of this.legs) l.children[0].material = BURNT; }
}

function pickup(p, paint) {
  p.add(box(1.9, 0.5, 5.2, { y: 0.8 }), paint); // the body
  p.add(profile([[2.6, 0.95], [2.5, 1.15], [1.2, 1.2], [0.9, 1.75], [-0.3, 1.75], [-0.4, 1.1], [-0.4, 0.95]], 1.8), paint); // cab and bonnet
  p.add(box(1.6, 0.4, 0.03, { y: 1.5, z: 1.0, rx: 0.5 }), C.glass);
  p.add(box(1.84, 0.3, 0.04, { y: 1.5, z: -0.35 }), C.glass);
  for (const s of [1, -1]) {
    p.add(box(0.05, 0.45, 2.1, { x: s * 0.95, y: 1.2, z: -1.6 }), paint); // bed sides
    p.add(box(0.2, 0.1, 0.05, { x: s * 0.7, y: 1.0, z: 2.62 }), C.light);
    p.add(box(0.12, 0.08, 0.04, { x: s * 0.8, y: 0.95, z: -2.62 }), C.red);
    p.add(box(0.25, 0.14, 0.12, { x: s * 0.97, y: 1.45, z: 0.4 }), C.dark); // mirrors
  }
  p.add(box(1.9, 0.45, 0.05, { y: 1.2, z: -2.62 }), paint); // tailgate
  p.add(box(1.9, 0.14, 0.14, { y: 0.7, z: 2.66 }), C.dark); // bumper
  p.add(box(0.5, 0.4, 0.3, { x: 0.3, y: 1.1, z: -1.7 }), C.khaki); // a crate in the bed
}

function boxtruck(p, paint, boxPaint) {
  p.add(box(2.3, 0.5, 8.2, { y: 0.9 }), C.dark); // chassis
  p.add(profile([[4.2, 1.0], [4.15, 1.9], [3.8, 2.6], [2.3, 2.7], [2.3, 1.0]], 2.3), paint); // cab
  p.add(box(2.0, 0.8, 0.04, { y: 2.2, z: 4.12, rx: -0.15 }), C.glass);
  p.add(box(2.5, 2.6, 5.5, { y: 2.4, z: -1.4 }), boxPaint); // the box
  p.add(box(2.55, 0.1, 5.55, { y: 3.72 }), '#b9b9b3'); // its roof
  p.add(box(2.1, 2.2, 0.06, { y: 2.3, z: -4.15 }), '#9a9a95'); // rear door
  p.add(box(0.1, 0.1, 0.1, { x: 0.8, y: 0.7, z: 4.1 }), C.light); p.add(box(0.1, 0.1, 0.1, { x: -0.8, y: 0.7, z: 4.1 }), C.light);
  for (const s of [1, -1]) {
    p.add(box(0.05, 0.4, 5.3, { x: s * 1.27, y: 0.95, z: -1.4 }), C.dark); // side guards
    p.add(box(0.12, 0.1, 0.05, { x: s * 0.9, y: 0.95, z: -4.2 }), C.red);
    p.add(box(0.3, 0.5, 0.12, { x: s * 1.3, y: 2.4, z: 3.5 }), C.dark); // mirrors
  }
  p.add(box(2.3, 0.2, 0.15, { y: 0.75, z: 4.25 }), C.dark); // bumper
}

function semi(p, variant, paint, trailerPaint) {
  // the tractor, from z = 9.6 back to 2.2: a flat-nosed cab with a sleeper, stacks, tanks
  p.add(box(2.4, 0.4, 7.3, { y: 0.95, z: 5.9 }), C.dark); // chassis
  p.add(box(2.5, 1.7, 2.4, { y: 1.95, z: 8.3 }), paint); // the cab
  p.add(box(2.5, 1.2, 1.8, { y: 3.3, z: 7.9 }), paint); // roof and sleeper
  p.add(box(2.5, 1.8, 1.8, { y: 2.5, z: 6.4 }), paint); // sleeper
  p.add(box(2.1, 0.9, 0.04, { y: 2.2, z: 9.52 }), C.glass); // windscreen
  p.add(box(2.4, 0.25, 0.3, { y: 0.8, z: 9.6 }), C.steel); // bumper
  p.add(box(2.0, 0.5, 0.06, { y: 1.3, z: 9.54 }), '#6a6c70'); // grille
  for (const s of [1, -1]) {
    p.add(box(0.3, 0.2, 0.1, { x: s * 0.9, y: 1.1, z: 9.6 }), C.light);
    p.add(cyl(0.12, 0.12, 2.6, 6, 'y', { x: s * 1.2, y: 3.2, z: 5.5 }), '#b8b8b2'); // exhaust stacks
    p.add(cyl(0.38, 0.38, 1.6, 10, 'z', { x: s * 1.3, y: 1.0, z: 5.0 }), '#b8b8b2'); // fuel tanks
    p.add(box(0.35, 0.5, 0.16, { x: s * 1.42, y: 2.8, z: 9.0 }), C.dark); // mirrors
    p.add(box(0.05, 0.45, 0.8, { x: s * 1.12, y: 0.85, z: 3.7 }), C.rubber); // mudflaps
  }
  p.add(cyl(0.55, 0.55, 0.12, 10, 'y', { y: 1.22, z: 2.4 }), C.steel); // the fifth wheel
  // the trailer, from z = 1.7 back to -9.8
  if (variant === 'tanker') {
    p.add(cyl(1.25, 1.25, 11.2, 14, 'z', { y: 2.6, z: -4.1 }), trailerPaint);
    p.add(box(0.7, 0.14, 11, { y: 3.9, z: -4.1 }), C.steel); // the walkway
    for (let k = 0; k < 3; k++) p.add(cyl(0.3, 0.3, 0.2, 8, 'y', { y: 3.95, z: -1 - k * 3.2 }), C.steel);
    p.add(box(2.2, 0.35, 11.4, { y: 1.35, z: -4.1 }), C.dark);
  } else if (variant === 'flatbed') {
    p.add(box(2.55, 0.25, 11.6, { y: 1.35, z: -4.0 }), '#4b4a45');
    p.add(box(2.45, 2.5, 5.9, { y: 2.8, z: -1.6 }), trailerPaint); // a container
    p.add(box(2.45, 2.4, 5.0, { y: 2.8, z: -7.4 }), '#6b7a58'); // and another, a different colour
    p.add(box(2.5, 0.08, 5.95, { y: 4.08, z: -1.6 }), '#2b2b2b');
  } else {
    p.add(box(2.55, 3.0, 11.5, { y: 3.0, z: -4.0 }), trailerPaint); // the dry van
    p.add(box(2.6, 0.12, 11.6, { y: 4.55, z: -4.0 }), '#b9b9b3');
    p.add(box(2.3, 2.8, 0.06, { y: 3.0, z: -9.78 }), '#9a9a95'); // rear doors
    p.add(box(0.05, 2.8, 0.08, { y: 3.0, z: -9.82 }), C.dark);
    p.add(box(0.05, 0.6, 3.0, { x: 1.29, y: 3.9, z: -3.0 }), '#2c3e5f'); // a stripe along the side
    p.add(box(0.05, 0.6, 3.0, { x: -1.29, y: 3.9, z: -3.0 }), '#2c3e5f');
  }
  p.add(box(2.4, 0.3, 0.1, { y: 1.0, z: -9.9 }), C.dark); // the underride bar
  for (const s of [1, -1]) {
    p.add(box(0.05, 0.35, 5.5, { x: s * 1.3, y: 1.1, z: -4.0 }), C.steel); // side skirts
    p.add(box(0.12, 0.1, 0.05, { x: s * 1.0, y: 1.0, z: -9.92 }), C.red);
    p.add(box(0.05, 0.45, 0.8, { x: s * 1.12, y: 0.85, z: -9.0 }), C.rubber);
  }
}

// the HMMWV: a wide, low, desert-tan utility vehicle with a canvas-topped back and a roof hatch
function humvee(p) {
  const tan = '#b49c6c', dk = '#8f7c55';
  p.add(box(2.15, 0.55, 4.6, { y: 0.78 }), tan);
  p.add(box(2.1, 0.5, 1.5, { y: 0.95, z: 1.65 }), tan); // the bonnet
  p.add(box(2.1, 0.75, 2.3, { y: 1.45, z: -0.3 }), tan); // the cab
  p.add(box(2.0, 0.4, 0.04, { y: 1.55, z: 0.86, rx: 0.35 }), C.glass);
  p.add(box(2.0, 0.65, 1.9, { y: 1.35, z: -1.9 }), dk); // the canvas back
  p.add(box(0.6, 0.3, 0.6, { y: 1.95, z: -0.3 }), C.dark); // roof hatch ring
  for (const s of [1, -1]) {
    p.add(box(0.3, 0.14, 0.1, { x: s * 0.8, y: 0.95, z: 2.4 }), C.light);
    p.add(box(0.25, 0.25, 0.1, { x: s * 1.12, y: 1.45, z: 0.95 }), C.dark); // mirrors
    p.add(box(0.22, 0.45, 0.8, { x: s * 1.12, y: 0.55, z: 0 }), dk); // wheel arches
    p.add(box(0.12, 0.08, 0.04, { x: s * 0.8, y: 0.95, z: -2.32 }), C.red);
  }
  p.add(box(0.5, 0.5, 0.4, { x: 0.4, y: 1.0, z: -3.0 }), C.dark); // spare wheel and jerrycan
  p.add(box(2.2, 0.16, 0.16, { y: 0.62, z: 2.38 }), C.dark);
  p.add(box(0.1, 1.2, 0.1, { x: 1.0, y: 2.3, z: -2.2 }), C.dark); // antenna
}

const SKIN = ['#e0b898', '#c49a7a', '#a8805e', '#7a5638'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** A seated or standing rider from the hips up, at (y, z): jacket, head, helmet or hat. */
function rider(p, y, z, lean, helmet, jacket) {
  p.add(box(0.34, 0.55, 0.22, { y: y + 0.3, z, rx: lean }), jacket);
  p.add(box(0.2, 0.22, 0.2, { y: y + 0.78, z: z + lean * 0.5 }), pick(SKIN));
  p.add(box(0.24, 0.12, 0.24, { y: y + 0.9, z: z + lean * 0.5 }), helmet);
}

function motorcycle(p, paint, rp) {
  p.add(box(0.18, 0.22, 0.95, { y: 0.55, z: -0.05 }), C.dark); // frame and engine
  p.add(box(0.26, 0.24, 0.5, { y: 0.78, z: 0.22 }), paint); // the tank
  p.add(box(0.26, 0.1, 0.65, { y: 0.78, z: -0.35 }), C.black); // the seat
  p.add(box(0.06, 0.7, 0.06, { x: 0.08, y: 0.65, z: 0.62, rx: 0.25 }), C.steel); p.add(box(0.06, 0.7, 0.06, { x: -0.08, y: 0.65, z: 0.62, rx: 0.25 }), C.steel); // forks
  p.add(box(0.7, 0.04, 0.04, { y: 1.02, z: 0.55 }), C.steel); // handlebars
  p.add(box(0.14, 0.14, 0.1, { y: 0.92, z: 0.72 }), C.light); // headlight
  p.add(box(0.1, 0.04, 0.5, { y: 0.66, z: 0.8 }), paint); // front fender
  p.add(box(0.1, 0.04, 0.4, { y: 0.66, z: -0.8 }), paint);
  p.add(box(0.06, 0.06, 0.8, { x: 0.15, y: 0.35, z: -0.5 }), '#9a9a95'); // exhaust
  p.add(box(0.08, 0.05, 0.04, { y: 0.62, z: -1.04 }), C.red);
  rider(rp, 0.8, -0.2, -0.25, pick(['#141414', '#a8281e', '#d8d4c4']), pick(['#3a3a3a', '#5a4a30', '#2a3a5a']));
  // now and then a passenger riding pillion behind
  if (Math.random() < 0.3) rider(rp, 0.85, -0.62, -0.15, pick(['#4a3a2a', '#d8d4c4', '#2a2a2a']), pick(['#7a4a3a', '#5a6a7a', '#c8b898']));
  rp.add(box(0.12, 0.12, 0.5, { x: 0.22, y: 0.95, z: 0.22, rx: 0.4 }), C.dark); // arms to the bars
  rp.add(box(0.12, 0.12, 0.5, { x: -0.22, y: 0.95, z: 0.22, rx: 0.4 }), C.dark);
  rp.add(box(0.14, 0.5, 0.14, { x: 0.22, y: 0.7, z: -0.15, rx: -0.3 }), '#3a3a3a'); rp.add(box(0.14, 0.5, 0.14, { x: -0.22, y: 0.7, z: -0.15, rx: -0.3 }), '#3a3a3a');
}

function bicycle(p, paint, rp) {
  const tube = (len, y, z, rx, c = paint) => p.add(box(0.04, 0.04, len, { y, z, rx }), c);
  tube(0.9, 0.65, 0.0, 0); // top tube
  tube(0.8, 0.5, -0.12, 0.7); // down tube
  tube(0.6, 0.5, -0.25, -0.9); // seat stay
  tube(0.55, 0.45, -0.3, 0.1, C.steel); // chain stay
  p.add(box(0.04, 0.62, 0.04, { y: 0.7, z: 0.5, rx: 0.3 }), C.steel); // fork
  p.add(box(0.5, 0.03, 0.03, { y: 1.02, z: 0.45 }), C.steel); // bars
  p.add(box(0.12, 0.04, 0.26, { y: 0.97, z: -0.35 }), C.black); // saddle
  p.add(box(0.04, 0.2, 0.04, { y: 0.88, z: -0.3 }), C.steel);
  p.add(box(0.1, 0.03, 0.1, { y: 0.3, z: 0.02 }), C.dark);
  // the rider, upright and pedalling
  rp.add(box(0.3, 0.5, 0.2, { y: 1.3, z: -0.3, rx: 0.35 }), pick(['#5a6a7a', '#7a4a3a', '#3a5a3a', '#8a7a5a']));
  rp.add(box(0.19, 0.21, 0.19, { y: 1.72, z: -0.15 }), pick(SKIN));
  rp.add(box(0.22, 0.08, 0.22, { y: 1.85, z: -0.15 }), pick(['#4a3a2a', '#2a2a2a', '#c8b898']));
  rp.add(box(0.1, 0.1, 0.55, { x: 0.15, y: 1.15, z: 0.1, rx: 0.5 }), C.dark); rp.add(box(0.1, 0.1, 0.55, { x: -0.15, y: 1.15, z: 0.1, rx: 0.5 }), C.dark);
  rp.add(box(0.12, 0.6, 0.12, { x: 0.12, y: 0.65, z: -0.12, rx: 0.25 }), '#3a3a3a'); rp.add(box(0.12, 0.6, 0.12, { x: -0.12, y: 0.65, z: -0.05, rx: -0.2 }), '#3a3a3a');
  // a sack or a crate of shopping on the rack, sometimes
  if (Math.random() < 0.4) rp.add(box(0.3, 0.25, 0.3, { y: 0.68, z: -0.62 }), pick(['#c8b088', '#8a6a3a', '#d8d0b8']));
  p.add(box(0.3, 0.04, 0.3, { y: 0.52, z: -0.62 }), C.steel); // a rear rack
}

/** A horse cart or a wagon (the horses are the model's own; see CivModel.horses). */
function cart(p, kind, variant, paint) {
  const wagon = kind === 'wagon', wood = '#7a5a3a', dk = '#5a4228';
  const z0 = wagon ? -0.6 : -0.7, L = wagon ? 4.6 : 2.4, W = wagon ? 1.9 : 1.5;
  p.add(box(W, 0.12, L, { y: wagon ? 1.0 : 0.85, z: z0 }), wood); // the bed
  p.add(box(0.1, 0.1, L + 0.3, { x: 0.5, y: 0.75, z: z0 }), dk); p.add(box(0.1, 0.1, L + 0.3, { x: -0.5, y: 0.75, z: z0 }), dk); // frame rails
  const bo = wagon ? 1.0 : 0.85;
  for (const s of [1, -1]) { p.add(box(0.06, 0.4, L, { x: s * (W / 2), y: bo + 0.3, z: z0 }), wood); }
  p.add(box(W, 0.4, 0.06, { y: bo + 0.3, z: z0 - L / 2 }), wood);
  p.add(box(W, 0.4, 0.06, { y: bo + 0.3, z: z0 + L / 2 }), wood);
  // the shafts or the pole, up to the horses
  const front = wagon ? 3.4 : 2.1;
  if (wagon) p.add(box(0.1, 0.1, front - z0 - L / 2 + 0.4, { y: 0.9, z: (front + z0 + L / 2) / 2 - 0.2 }), dk);
  else for (const s of [1, -1]) p.add(box(0.05, 0.05, front - (z0 + L / 2) + 0.4, { x: s * 0.4, y: 1.05, z: (front + z0 + L / 2) / 2 - 0.2 }), dk);
  // what it carries
  const load = variant === 'hay' || variant === 'sacks' || variant === 'barrels' || variant === 'canvas' ? variant : (wagon ? 'canvas' : pick(['hay', 'sacks', 'barrels']));
  if (load === 'canvas' && wagon) {
    p.add(box(W - 0.1, 1.5, L - 0.2, { y: bo + 1.0, z: z0 }), '#d8cdb0'); // the canvas tilt
    p.add(box(W - 0.5, 0.3, L - 0.3, { y: bo + 1.9, z: z0 }), '#d0c4a6');
  } else if (load === 'hay') {
    p.add(box(W - 0.1, 1.0, L - 0.3, { y: bo + 0.6, z: z0 }), '#b8a050');
    p.add(box(W - 0.4, 0.4, L - 0.6, { y: bo + 1.3, z: z0 }), '#a89040');
  } else if (load === 'sacks') {
    for (let i = 0; i < 6; i++) p.add(box(0.5, 0.4, 0.7, { x: (i % 2 ? 0.3 : -0.3), y: bo + 0.35 + (i > 3 ? 0.4 : 0), z: z0 - 0.7 + (i >> 1) * 0.7 }), ['#c8b898', '#a89878', '#b8a888'][i % 3]);
  } else {
    for (let i = 0; i < 4; i++) p.add(cyl(0.3, 0.3, 0.8, 8, 'y', { x: (i % 2 ? 0.35 : -0.35), y: bo + 0.5, z: z0 - 0.5 + (i >> 1) * 0.8 }), '#6a4a2a');
  }
  // the driver on the box seat
  const sz = z0 + L / 2 - 0.3;
  p.add(box(W - 0.3, 0.06, 0.35, { y: bo + 0.7, z: sz }), dk);
  p.add(box(0.34, 0.5, 0.22, { x: 0.25, y: bo + 1.0, z: sz }), pick(['#5a4a3a', '#6a6a50', '#4a5a6a', '#7a3a3a']));
  p.add(box(0.2, 0.21, 0.2, { x: 0.25, y: bo + 1.42, z: sz }), pick(SKIN));
  p.add(box(0.34, 0.07, 0.34, { x: 0.25, y: bo + 1.56, z: sz }), pick(['#3a3a3a', '#6a5a3a', '#c8b898']));
  p.add(box(0.12, 0.12, 0.5, { x: 0.25, y: bo + 0.85, z: sz + 0.3 }), '#3a3a3a');
  void paint;
}
