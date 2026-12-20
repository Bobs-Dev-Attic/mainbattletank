// How a vehicle dies depends on what hit it and where. Four ways, roughly as they go in war:
//   catastrophic: the ammunition or the fuel goes up. A huge blast, a tank's turret thrown clear,
//     wheels and tyres torn off, doors blown out and chunks of twisted metal flung about; then a
//     long hard fire, rounds cooking off in it for a while, and a wide black scorch with ash.
//   blowout: an Abrams' ammunition burning off through the blow-out panels on the bustle, venting
//     up and away from the crew, who get out. A jet of flame, then a fire in the turret.
//   burnout: the hit starts a fire (the engine, the fuel lines, the stowage) that takes hold: a
//     smaller blast, a few pieces off, burning for a few minutes, a scorch and ash.
//   knocked out: killed without a fire to speak of. A puff, a piece or two off, flames that die
//     down, and a hull left smoking and smouldering for a long time.
// The pieces are all built here in code: a tyre is a cylinder, a chunk of twisted metal a thin
// plate bent and crumpled at random. They fly, tumble and come to rest by the wreck (game.tossed).
import * as THREE from 'three';
import { knockOff } from './breakage.js';
import { play } from './audio.js';

/** Burnt scrap: dark, dull, its colour from the piece's own vertices (soot, rust, a scrap of
 *  paint, a tyre's rubber and rim). */
const SCRAP = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0 });

/** Which way the vehicle u dies (u.kind, its spec; info: the killing blow's { through, face,
 *  ammo, killAs (to choose it outright) }). rnd: a random number source (for tests). */
export function killKind(u, info = {}, rnd = Math.random) {
  if (info.killAs) return info.killAs; // (a mission's set piece, or a test, says how)
  const a = info.ammo || {}, big = (a.size || 0) >= 73 || (a.splash || 0) >= 7 || info.kind === 'train';
  const face = info.face || 'side', through = !!info.through;
  const over = u.maxHp ? Math.min(1, Math.max(0, -u.hp / u.maxHp)) : 0; // overkill: how far past dead
  if (u.civ && u.civ.variant === 'tanker') return 'catastrophic'; // a tanker of fuel always goes
  if (u.kind === 'abrams') {
    // the crew compartment is kept from the ammunition: it burns out through the panels instead
    if (through && (face === 'side' || face === 'rear' || face === 'top') && rnd() < 0.45) return 'blowout';
    return rnd() < (through ? 0.45 : 0.2) ? 'burnout' : 'knocked';
  }
  if (u.kind === 'enemyTank') {
    // the carousel of rounds round the floor, and charges stowed all about: a penetration through
    // the side or from above often sets them off, and the turret goes
    const p = !through ? 0.05 : (face === 'side' || face === 'top' ? 0.6 : face === 'rear' ? 0.35 : face === 'bottom' ? 0.15 : 0.4) + over * 0.3;
    if (rnd() < p) return 'catastrophic';
    return rnd() < (face === 'rear' ? 0.75 : through ? 0.5 : 0.25) ? 'burnout' : 'knocked';
  }
  if (u.kind === 'ifv') {
    if (rnd() < (through ? 0.5 : 0.15) + over * 0.3) return 'catastrophic'; // thin skin, full of rounds and fuel
    return rnd() < 0.55 ? 'burnout' : 'knocked';
  }
  // soft vehicles: a main-gun round or a shell tears them apart and lights the fuel; small arms
  // mostly leave them shot up and smoking, now and then burning
  if (big) {
    if (rnd() < 0.5 + over * 0.3) return 'catastrophic';
    return rnd() < 0.6 ? 'burnout' : 'knocked';
  }
  return rnd() < 0.35 ? 'burnout' : 'knocked';
}

/** The numbers for each way of dying, by weight of vehicle (heavy: a tank or fighting vehicle). */
export function killFx(kind, heavy) {
  switch (kind) {
    case 'catastrophic': return { blast: heavy ? 2.2 : 1.4, secondary: 3, pieces: heavy ? 8 : 7, wheels: 0.75, doors: 2, chunks: heavy ? 9 : 7, fire: heavy ? 200 : 150, fireSize: heavy ? 1.7 : 1.3, after: 360, scar: heavy ? 8.5 : 6.5, ash: heavy ? 6 : 4.5, pops: heavy ? 9 : 4, turret: heavy };
    case 'blowout': return { blast: 1.1, secondary: 0, pieces: 2, wheels: 0, doors: 0, chunks: 1, fire: 90, fireSize: 1.1, after: 240, scar: 4.5, ash: 2.5, pops: 7, turret: false, vent: true };
    case 'burnout': return { blast: heavy ? 1.1 : 0.8, secondary: 0, pieces: heavy ? 3 : 2, wheels: 0.25, doors: 1, chunks: 2, fire: heavy ? 150 : 110, fireSize: heavy ? 1.2 : 0.9, after: 300, scar: heavy ? 5 : 4, ash: 3, pops: heavy ? 2 : 1, turret: false };
    default: return { blast: 0.5, secondary: 0, pieces: 1, wheels: 0, doors: 0, chunks: 0, fire: 10, fireSize: 0.45, after: 220, scar: 2, ash: 0, pops: 0, turret: false };
  }
}

// ---- pieces made in code --------------------------------------------------------------------

const rgb = (h) => new THREE.Color(h);
const SOOT = [rgb('#1a1714'), rgb('#26221d'), rgb('#33291f'), rgb('#4a3424'), rgb('#5c4a3a')];

function colorAttr(g, pick) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = pick(i); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** A chunk of twisted metal about s metres across: a thin plate, bent over and crumpled, burnt
 *  black and rusty brown with a scrap of the paint left on it. */
export function twistedMetal(s, paint, rnd = Math.random) {
  const g = new THREE.BoxGeometry(s, 0.05 + rnd() * 0.04, s * (0.4 + rnd() * 0.6), 4, 1, 3);
  const p = g.attributes.position, bend = (rnd() - 0.5) * 2.4, twist = (rnd() - 0.5) * 1.6;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // folded about its middle, twisted along its length, and dented all over
    const fx = x / s;
    y += Math.abs(fx) * bend * s * 0.5 + fx * z * twist;
    y += (rnd() - 0.5) * s * 0.12; x += (rnd() - 0.5) * s * 0.08; z += (rnd() - 0.5) * s * 0.08;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  const tint = paint || SOOT[3];
  return colorAttr(g.toNonIndexed(), () => (rnd() < 0.18 ? tint : SOOT[Math.floor(rnd() * SOOT.length)]));
}

/** A tyre on its rim: radius r, width w, its axle along x. */
export function tyre(r, w) {
  const g = new THREE.CylinderGeometry(r, r, w, 14, 1).rotateZ(Math.PI / 2).toNonIndexed();
  const p = g.attributes.position;
  return colorAttr(g, (i) => (Math.hypot(p.getY(i), p.getZ(i)) < r * 0.6 ? SOOT[4] : SOOT[0]));
}

const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

/** Tear wheel i (an instance of the model's instanced wheels) off: hidden on the vehicle, and a
 *  loose tyre in its place, thrown out from the blast at P. */
function tearWheel(model, i, P, scene, loose, r, w, kick) {
  const W = model.wheels;
  W.updateWorldMatrix(true, false);
  W.getMatrixAt(i, M);
  M.premultiply(W.matrixWorld).decompose(V, Q, S);
  if (S.x < 0.01) return null; // (already gone)
  model.wheelsGone ||= new Set();
  model.wheelsGone.add(i);
  if (!model.keepsWheelsOff) {
    // the model puts its wheels back each frame it's near the camera: keep the torn ones off
    model.keepsWheelsOff = true;
    const animate = model.animate.bind(model);
    model.animate = (st, near) => { animate(st, near); for (const k of model.wheelsGone) W.setMatrixAt(k, ZERO); W.instanceMatrix.needsUpdate = true; };
  }
  W.setMatrixAt(i, ZERO); W.instanceMatrix.needsUpdate = true;
  const m = new THREE.Mesh(tyre(r, w), SCRAP);
  m.position.copy(V); m.quaternion.copy(Q);
  scene.add(m);
  const dx = V.x - P.x, dz = V.z - P.z, l = Math.hypot(dx, dz) || 1;
  const piece = { obj: m, v: new THREE.Vector3((dx / l) * (4 + Math.random() * 6) * kick, 5 + Math.random() * 7 * kick, (dz / l) * (4 + Math.random() * 6) * kick),
    w: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 12), loose: true, rest: w * 0.5, flat: true, bounce: 0.35 };
  loose.push(piece);
  return piece;
}

/** Everything a kill does to the vehicle u and the ground round it. g: the game (its effects,
 *  scene, tossed pieces); kind: from killKind; P: the centre of it (THREE.Vector3). */
export function wreckFx(g, u, kind, P) {
  const heavy = u.kind === 'enemyTank' || u.kind === 'abrams' || u.kind === 'ifv';
  const F = killFx(kind, heavy), fx = g.effects, scene = g.world.scene, model = u.model;
  const body = model.hull || model.root; // (a helicopter is one body, with no hull of its own)
  const tint = u.kind === 'abrams' ? rgb('#b49c6c') : u.kind === 'enemyTank' || u.kind === 'ifv' ? rgb('#56603f') : rgb('#8a8070');
  fx.explosion(P, F.blast, { color: tint, secondary: F.secondary, smoulder: kind === 'knocked' ? 20 : 60 });
  // the fire: long and hard, or a few flames that die down to a long smoulder
  fx.burn(kind === 'blowout' && model.turret ? model.turret : body, F.fire, F.fireSize, F.after);
  if (kind === 'blowout') {
    // the panels blow and the rounds vent up out of the bustle in a roaring jet
    const vent = new THREE.Object3D();
    model.turret.add(vent); vent.position.set(0, 0.9, -2.4);
    fx.burn(vent, 9 + Math.random() * 5, 2.2, 0);
  }
  // the ground: scorched black round it, ash grey in the middle once it has burnt out
  fx.scar(P.x, P.z, F.scar, kind === 'knocked' ? 0.55 : 1);
  if (F.ash) for (let k = 0; k < 6 + F.ash * 2; k++) {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * F.ash;
    fx.mark({ x: P.x + Math.cos(a) * d, y: P.y, z: P.z + Math.sin(a) * d }, null, 0.6 + Math.random() * 1.4, ASH[Math.floor(Math.random() * ASH.length)]);
  }
  // rounds and tanks of fuel going off in the fire for a while after
  for (let k = 0; k < F.pops; k++) {
    fx.pending.push({ t: 2 + Math.random() * (kind === 'blowout' ? 10 : 18), p: { x: P.x + (Math.random() - 0.5) * 2, y: P.y + 0.5 + Math.random(), z: P.z + (Math.random() - 0.5) * 2 }, size: 0.25 + Math.random() * 0.3,
      go: (at) => play('cookoff_pop', { at, ref: 50, vol: 0.7 + Math.random() * 0.3 }) });
  }
  const loose = g.tossed;
  // pieces knocked off the vehicle itself: stowage, skirts, lights; doors from round the cab
  for (let k = 0; k < F.pieces; k++) knockOff(model, P, 3 + F.blast * 2, scene, loose, 1 + F.blast * 1.5);
  if (F.doors && model.hull) {
    const L = (u.spec.length || 5) / 2, Wd = (u.spec.width || 2.4) / 2;
    for (let k = 0; k < F.doors; k++) {
      const side = k % 2 ? 1 : -1;
      const at = new THREE.Vector3(side * Wd, 1.3, L * 0.35);
      model.hull.localToWorld(at);
      const piece = knockOff(model, at, 1.6, scene, loose, 2 + F.blast * 2);
      if (piece) piece.bounce = 0.3;
    }
  }
  // tyres torn off and thrown
  if (F.wheels && model.wheels && model.wheels.isInstancedMesh && !model.gear) {
    const n = model.wheels.count, r = u.spec.wheelR || 0.45, w = u.spec.single ? 0.12 : 0.3;
    for (let i = 0; i < n; i++) if (Math.random() < F.wheels) tearWheel(model, i, P, scene, loose, r, w, F.blast);
  }
  // twisted metal flung about
  for (let k = 0; k < F.chunks; k++) {
    const m = new THREE.Mesh(twistedMetal(0.35 + Math.random() * (heavy ? 1.1 : 0.7), tint), SCRAP);
    m.position.set(P.x + (Math.random() - 0.5) * 2, P.y + 0.6 + Math.random(), P.z + (Math.random() - 0.5) * 2);
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    scene.add(m);
    const a = Math.random() * Math.PI * 2, out = (3 + Math.random() * 9) * (0.6 + F.blast * 0.4);
    loose.push({ obj: m, v: new THREE.Vector3(Math.cos(a) * out, 4 + Math.random() * 9 * F.blast, Math.sin(a) * out),
      w: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14), loose: true, rest: 0.06, bounce: 0.3 });
  }
  // a tank's turret thrown clear by the blast
  if (F.turret && model.turret && model.turret.parent && (u.kind === 'enemyTank' || u.kind === 'ifv')) throwTurret(g, model, P);
}

const ASH = [rgb('#6f6b66'), rgb('#817d77'), rgb('#5e5a55'), rgb('#928d85')];

/** The turret torn off its ring and thrown up, tumbling, to land upside down or on its side. */
export function throwTurret(g, model, P) {
  const t = model.turret;
  t.updateWorldMatrix(true, false);
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion();
  t.matrixWorld.decompose(wp, wq, new THREE.Vector3());
  t.parent.remove(t);
  t.position.copy(wp); t.quaternion.copy(wq);
  g.world.scene.add(t);
  g.tossed.push({ obj: t, v: new THREE.Vector3((Math.random() - 0.5) * 7, 12 + Math.random() * 9, (Math.random() - 0.5) * 7),
    w: new THREE.Vector3(Math.random() * 3, Math.random() * 2, Math.random() * 3), rest: 0.5, bounce: 0.2 });
  g.effects.explosion(P, 1.6, { secondary: 1, scar: false });
}
