// Bats and owls (wildsound.js has when they're out). The bats are seen: small dark shapes that
// flit and jink round the ear on warm, still nights, now and then swerving close past it with a
// flutter of wings, and squeaking thinly. The owls are heard, not seen: one or two perched in the
// dark a way off the tank, each calling every so often, silent a while after gunfire close by.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import { OWL, NIGHTWINGS as N, owlCount, owlGap, owlHushed, batCount } from './wildsound.js';

const rnd = Math.random, TAU = Math.PI * 2, MAX_BATS = 16;
const lerp = (r) => r[0] + rnd() * (r[1] - r[0]);

/** A bat's wing (one side), pivoting at the body: a scalloped membrane out along +x. */
function wingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.05); s.lineTo(0.12, 0.07); s.lineTo(0.2, 0.03); s.lineTo(0.17, -0.02);
  s.lineTo(0.13, -0.04); s.lineTo(0.09, -0.02); s.lineTo(0.05, -0.05); s.lineTo(0, -0.04);
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2); // lie flat, the leading edge forward (+z)
  return g;
}

class Bats {
  constructor(game) {
    this.game = game; this.list = []; this.want = 0;
    const mat = new THREE.MeshBasicMaterial({ color: 0x1a1512, side: THREE.DoubleSide });
    const wing = wingGeometry(), body = new THREE.CapsuleGeometry(0.025, 0.06, 2, 6);
    body.rotateX(Math.PI / 2);
    this.body = new THREE.InstancedMesh(body, mat, MAX_BATS);
    this.L = new THREE.InstancedMesh(wing, mat, MAX_BATS);
    this.R = new THREE.InstancedMesh(wing, mat, MAX_BATS);
    for (const m of [this.body, this.L, this.R]) { m.count = 0; m.frustumCulled = false; }
    this.m = new THREE.Matrix4(); this.w = new THREE.Matrix4(); this.q = new THREE.Quaternion();
    this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
    this.mirror = new THREE.Matrix4().makeScale(-1, 1, 1); this.ml = new THREE.Matrix4();
    this.addT = 0; this.squeakT = 4; this.passT = 8; this.flutterT = 0;
  }

  spawn(c) {
    const a = rnd() * TAU, r = lerp(N.batRing), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    const b = { x, z, y: groundHeight(x, z) + lerp(N.batHeight), vx: 0, vy: 0, vz: 0, tT: 0, flap: rnd() * TAU };
    this.target(b, c);
    this.list.push(b);
  }

  /** A new point in the cloud round the ear for a bat to dart at. */
  target(b, c) {
    const a = rnd() * TAU, r = lerp(N.batRing), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    b.tx = x; b.tz = z; b.ty = groundHeight(x, z) + lerp(N.batHeight); b.tT = 0.4 + rnd() * 1.2;
  }

  update(dt, o, inside) {
    const g = this.game, c = g.camera.position;
    this.want = batCount(o);
    // they come out (and go) one at a time
    if ((this.addT -= dt) <= 0) {
      this.addT = 0.6 + rnd();
      if (this.list.length < this.want) this.spawn(c);
      else if (this.list.length > this.want) this.list.pop();
    }
    // now and then one swerves close past the ear
    if (this.list.length && (this.passT -= dt) <= 0 && !inside) {
      this.passT = 6 + rnd() * 10;
      const b = this.list[Math.floor(rnd() * this.list.length)], a = rnd() * TAU;
      b.tx = c.x + Math.cos(a) * 1.5; b.tz = c.z + Math.sin(a) * 1.5; b.ty = c.y + (rnd() - 0.3); b.tT = 2.5;
    }
    let near = null, nd = 1e9;
    this.flutterT -= dt;
    for (const b of this.list) {
      if ((b.tT -= dt) <= 0 || Math.hypot(b.tx - b.x, b.tz - b.z) < 1.5) this.target(b, c);
      // darting: steer hard at the point, a top speed of about 8 m/s
      const k = Math.min(1, dt * 6);
      const dx = b.tx - b.x, dy = b.ty - b.y, dz = b.tz - b.z, d = Math.hypot(dx, dy, dz) || 1;
      b.vx += (dx / d * 8 - b.vx) * k; b.vy += (dy / d * 4 - b.vy) * k; b.vz += (dz / d * 8 - b.vz) * k;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.y = Math.max(b.y, groundHeight(b.x, b.z) + 1.2);
      // strays left behind by a tank on the move catch up again
      if (Math.hypot(b.x - c.x, b.z - c.z) > 90) { this.list.splice(this.list.indexOf(b), 1); this.spawn(c); break; }
      b.flap += dt * 38;
      const e = Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z);
      if (e < N.flutter && this.flutterT <= 0) {
        this.flutterT = 4 + rnd() * 4;
        play('bat_flutter', { at: { x: b.x, y: b.y, z: b.z }, ref: 1.5, vol: 0.5, rate: 0.9 + rnd() * 0.25 });
      }
      if (e < nd) { nd = e; near = b; }
    }
    if (near && nd < 40 && (this.squeakT -= dt) <= 0) {
      this.squeakT = 3 + rnd() * 6;
      play('bat_squeak', { at: { x: near.x, y: near.y, z: near.z }, ref: 3, vol: 0.3, rate: 0.9 + rnd() * 0.3 });
    }
    this.draw();
  }

  draw() {
    const { m, w, q, e, p, one } = this;
    this.list.forEach((b, i) => {
      const yaw = Math.atan2(b.vx, b.vz), pitch = -Math.atan2(b.vy, Math.hypot(b.vx, b.vz) + 0.01);
      q.setFromEuler(e.set(pitch, yaw, 0, 'YXZ'));
      m.compose(p.set(b.x, b.y, b.z), q, one);
      this.body.setMatrixAt(i, m);
      const f = Math.sin(b.flap) * 0.9;
      // both wings beat together: the left one is the right one mirrored
      w.makeRotationZ(f); this.R.setMatrixAt(i, this.ml.multiplyMatrices(m, w));
      this.L.setMatrixAt(i, this.ml.multiplyMatrices(m, this.mirror).multiply(w));
    });
    for (const k of [this.body, this.L, this.R]) { k.count = this.list.length; k.instanceMatrix.needsUpdate = true; }
  }

  /** Into the mission's scene, none out yet. */
  reset() {
    this.list = []; this.draw();
    for (const k of [this.body, this.L, this.R]) this.game.world.scene.add(k);
  }

  clear() { this.list = []; this.draw(); for (const k of [this.body, this.L, this.R]) k.removeFromParent(); }
}

class Owls {
  constructor(game) { this.game = game; this.list = []; }

  perch() {
    const P = this.game.player ? this.game.player.st : { x: 0, z: 0 }, a = rnd() * TAU, r = lerp(N.owlPerch);
    const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
    return { x, z, y: groundHeight(x, z) + 6 + rnd() * 8, callT: 2 + owlGap(), hushAt: -1e9 };
  }

  update(dt, o) {
    const g = this.game, K = OWL[o.terrain], n = owlCount(o), c = g.camera.position, P = g.player && g.player.st;
    while (this.list.length < n) this.list.push(this.perch());
    this.list.length = Math.min(this.list.length, n);
    for (let i = 0; i < this.list.length; i++) {
      let w = this.list[i];
      // left far behind by the tank: another owl, somewhere nearer
      if (P && Math.hypot(w.x - P.x, w.z - P.z) > N.owlRange) w = this.list[i] = this.perch();
      if ((w.callT -= dt) > 0) continue;
      w.callT = owlGap();
      if (owlHushed(g.time - w.hushAt)) continue;
      if (Math.hypot(w.x - c.x, w.z - c.z) < N.owlRange) play(K.call, { at: { x: w.x, y: w.y, z: w.z }, ref: 60, vol: 0.55, rate: 0.95 + rnd() * 0.1 });
    }
  }

  scare(P) { for (const w of this.list) if (Math.hypot(w.x - P.x, w.z - P.z) < N.owlScare) w.hushAt = this.game.time; }
  reset() { this.list = []; }
  clear() { this.list = []; }
}

export class NightWings {
  constructor(game) { this.game = game; this.bats = new Bats(game); this.owls = new Owls(game); }
  /** o: the insects' conditions (game.insects); inside: the ear is in the hull (no bat comes past). */
  update(dt, o, inside) { this.bats.update(dt, o, inside); this.owls.update(dt, o); }
  /** Gunfire or a blast at P. */
  scare(P) { this.owls.scare(P); }
  reset() { this.bats.reset(); this.owls.reset(); }
  clear() { this.bats.clear(); this.owls.clear(); }
}
