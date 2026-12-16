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
  constructor(spec, kind, variant = 'van', paint = '#a63a2c', trailerPaint = '#e8e6de', armed = false) {
    super();
    this.spec = spec; this.kind = kind; this.variant = variant;
    const hp = new Parts();
    if (kind === 'humvee') humvee(hp);
    else if (kind === 'pickup') pickup(hp, paint);
    else if (kind === 'boxtruck') boxtruck(hp, paint, trailerPaint);
    else semi(hp, variant, paint, trailerPaint);
    this.addMesh(this.hull, hp);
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
    const n = spec.wheelZ.length * 2;
    this.wheels = new THREE.InstancedMesh(roadWheelGeom(spec.wheelR, kind === 'semi' ? 0.42 : 0.3, C.steel, kind === 'semi'), PAINT, n);
    this.wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wheels.frustumCulled = false;
    this.hull.add(this.wheels);
  }
  animate(st, near) {
    if (!near) return;
    const S = this.spec;
    let i = 0;
    for (let k = 0; k < S.wheelZ.length; k++) {
      setRot(this.wheels, i++, S.wheelX + 0.06, st.wheelL[k], S.wheelZ[k], st.trackL / S.wheelR);
      setRot(this.wheels, i++, -S.wheelX - 0.06, st.wheelR[k], S.wheelZ[k], st.trackR / S.wheelR);
    }
    this.wheels.instanceMatrix.needsUpdate = true;
  }
  wreck() { super.wreck(); this.wheels.material = BURNT; }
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
