// Ground-vehicle dynamics, for the Abrams and every other vehicle on the field. Pure: no
// three.js (unit-tested).
//
// Driving: the driver's stick asks for a speed and a turn rate. A turbine's power limits how fast
// the speed can build (P / m·v), the brakes how fast it can drop, the ground's slope adds or takes
// away gravity's share. Steering is skid steering: the two tracks run at different speeds
// (v ∓ ω·B/2), or opposite ways in a neutral (pivot) turn.
//
// Suspension: each road wheel sits on a torsion bar. Every step the ground is sampled under every
// wheel; a wheel that reaches the ground pushes the hull up in proportion to how far its arm is
// wound up, and the hull's height, pitch and roll follow those forces with damping. Accelerating
// squats the hull, braking dips the nose, turning leans it out. The wheels' heights are kept for
// drawing the running gear and the tracks over them.
//
// Obstacles and rollover: a face ahead higher than the vehicle can climb (a wall, a bridge's
// pier, the side of its embankment) stops it dead. Past its tipping angle, the angle at which its
// centre of gravity passes over the lower track, it rolls over onto its side and stays there.

export const G = 9.81;

/** Vehicle specifications. Wheel positions are (x: side, z: along) in the hull frame. */
export const SPECS = {
  abrams: {
    name: 'M1A2 Abrams', mass: 62000, power: 1.12e6, vmax: 18.6, vrev: 11, accel: 2.4, brake: 4.5,
    yawMax: 0.62, yawAtSpeed: 0.32, trackB: 2.86, cgH: 1.25,
    wheelX: 1.43, wheelZ: [2.33, 1.58, 0.83, 0.08, -0.67, -1.42, -2.17], wheelR: 0.32, rest: 0.4, up: 0.24, down: 0.16,
    zeta: 0.35, hp: 700, // armour: thickness against a round's pen (ballistics.js)
    armor: { front: 1.4, side: 0.65, rear: 0.35, top: 0.3 },
    climb: 1.1, // the highest step it can climb (m)
    turretRate: 0.75, gunRate: 0.5, gunMin: -0.157, gunMax: 0.349, length: 7.9, width: 3.66, height: 2.44,
  },
  enemyTank: {
    name: 'Enemy MBT', mass: 44000, power: 0.62e6, vmax: 15, vrev: 4, accel: 1.8, brake: 4,
    yawMax: 0.5, yawAtSpeed: 0.28, trackB: 2.75, cgH: 1.1,
    wheelX: 1.36, wheelZ: [2.1, 1.3, 0.5, -0.3, -1.1, -1.9], wheelR: 0.36, rest: 0.44, up: 0.2, down: 0.14,
    zeta: 0.35, hp: 420, armor: { front: 0.85, side: 0.4, rear: 0.25, top: 0.2 },
    climb: 1.0, // the highest step it can climb (m)
    turretRate: 0.35, gunRate: 0.2, gunMin: -0.1, gunMax: 0.24, length: 6.9, width: 3.5, height: 2.2,
  },
  ifv: {
    name: 'Enemy IFV', mass: 14000, power: 0.22e6, vmax: 17, vrev: 5, accel: 2.2, brake: 5,
    yawMax: 0.8, yawAtSpeed: 0.4, trackB: 2.6, cgH: 1,
    wheelX: 1.25, wheelZ: [2.2, 1.4, 0.6, -0.2, -1.0, -1.8], wheelR: 0.3, rest: 0.36, up: 0.2, down: 0.14,
    zeta: 0.4, hp: 160, armor: { front: 0.16, side: 0.08, rear: 0.06, top: 0.05 },
    climb: 0.9, // the highest step it can climb (m)
    turretRate: 0.8, gunRate: 0.6, gunMin: -0.1, gunMax: 0.6, length: 6.7, width: 3.1, height: 2.1,
  },
  truck: {
    name: 'Technical', mass: 3500, power: 0.11e6, vmax: 20, vrev: 6, accel: 2.5, brake: 6,
    yawMax: 0.45, yawAtSpeed: 0.3, trackB: 1.7, cgH: 0.9, wheeled: true,
    wheelX: 0.85, wheelZ: [1.55, -1.25], wheelR: 0.42, rest: 0.42, up: 0.15, down: 0.15,
    zeta: 0.4, hp: 45, armor: { front: 0.01, side: 0.01, rear: 0.01, top: 0.01 },
    climb: 0.6, // the highest step it can climb (m)
    turretRate: 1.4, gunRate: 1, gunMin: -0.2, gunMax: 0.8, length: 5.3, width: 1.9, height: 1.9,
  },
};

// The bridge layer: a tank chassis (an M60's) with the scissor bridge on its back (avlb.js).
SPECS.avlb = {
  name: 'AVLB', mass: 56000, power: 0.55e6, vmax: 13, vrev: 4, accel: 1.5, brake: 4,
  yawMax: 0.45, yawAtSpeed: 0.25, trackB: 2.9, cgH: 1.4,
  wheelX: 1.45, wheelZ: [2.4, 1.55, 0.7, -0.15, -1.0, -1.85], wheelR: 0.34, rest: 0.42, up: 0.2, down: 0.14,
  zeta: 0.35, hp: 380, armor: { front: 0.5, side: 0.25, rear: 0.15, top: 0.12 },
  climb: 1.0, turretRate: 0, gunRate: 0, gunMin: 0, gunMax: 0, length: 7.1, width: 3.6, height: 3.0,
};

// Civilian road vehicles (traffic.js): small and large trucks, and the 18-wheeler.
const CIV = { turretRate: 0, gunRate: 0, gunMin: 0, gunMax: 0, wheeled: true, civ: true, armor: { front: 0.01, side: 0.01, rear: 0.01, top: 0.01 } };
SPECS.pickup = {
  ...CIV, name: 'Pickup', mass: 2400, power: 0.12e6, vmax: 27, vrev: 6, accel: 3, brake: 7, yawMax: 0.5, yawAtSpeed: 0.3, trackB: 1.7, cgH: 0.8,
  wheelX: 0.86, wheelZ: [1.6, -1.4], wheelR: 0.38, rest: 0.38, up: 0.15, down: 0.15, zeta: 0.4, hp: 40, climb: 0.5, length: 5.3, width: 2.0, height: 1.8,
};
SPECS.humvee = {
  ...CIV, turretRate: 2.2, gunRate: 1.4, gunMin: -0.2, gunMax: 0.9, name: 'Humvee', mass: 2600, power: 0.14e6, vmax: 29, vrev: 6, accel: 3, brake: 7, yawMax: 0.5, yawAtSpeed: 0.3, trackB: 1.8, cgH: 0.75,
  wheelX: 0.95, wheelZ: [1.45, -1.45], wheelR: 0.4, rest: 0.4, up: 0.15, down: 0.15, zeta: 0.4, hp: 55, climb: 0.6, length: 4.7, width: 2.2, height: 1.9,
};
// Light and slow traffic: a motorcycle, a bicycle (one wheel track: they cannot tip over, they
// lean) and the horse-drawn cart and wagon (the horses are the front "wheel" pair).
const LIGHT = { ...CIV, quiet: false, wheelX: 0.3, cgH: 0.3, trackB: 0.6, up: 0.1, down: 0.1, zeta: 0.5, climb: 0.35 };
SPECS.motorcycle = {
  ...LIGHT, name: 'Motorcycle', mass: 260, power: 0.04e6, vmax: 26, vrev: 2, accel: 3.5, brake: 6, yawMax: 0.7, yawAtSpeed: 0.5,
  wheelZ: [0.65, -0.65], wheelR: 0.33, rest: 0.33, hp: 14, length: 2.1, width: 0.8, height: 1.7, single: true,
};
SPECS.bicycle = {
  ...LIGHT, name: 'Bicycle', mass: 95, power: 0.0006e6, vmax: 6.5, vrev: 1, accel: 1.1, brake: 3.5, yawMax: 0.7, yawAtSpeed: 0.5, quiet: true,
  wheelZ: [0.52, -0.52], wheelR: 0.33, rest: 0.33, hp: 8, length: 1.8, width: 0.6, height: 1.75, single: true,
};
SPECS.horsecart = {
  ...CIV, name: 'Horse Cart', mass: 900, power: 0.012e6, vmax: 5.5, vrev: 1.5, accel: 0.9, brake: 3.5, yawMax: 0.45, yawAtSpeed: 0.3, quiet: true, horses: 1,
  trackB: 1.5, cgH: 0.9, wheelX: 0.75, wheelZ: [-1.0, 2.1], wheelR: 0.5, rest: 0.5, up: 0.15, down: 0.15, zeta: 0.5, hp: 28, climb: 0.5, length: 4.8, width: 1.7, height: 2.1,
};
SPECS.wagon = {
  ...CIV, name: 'Wagon', mass: 1800, power: 0.02e6, vmax: 4.8, vrev: 1.5, accel: 0.7, brake: 3.5, yawMax: 0.35, yawAtSpeed: 0.2, quiet: true, horses: 2,
  trackB: 1.7, cgH: 1.2, wheelX: 0.9, wheelZ: [-1.7, 0.4, 3.4], wheelR: 0.55, rest: 0.55, up: 0.15, down: 0.15, zeta: 0.5, hp: 45, climb: 0.5, length: 7.6, width: 2.2, height: 2.9,
};
SPECS.boxtruck = {
  ...CIV, name: 'Truck', mass: 8500, power: 0.2e6, vmax: 23, vrev: 5, accel: 2.6, brake: 6, yawMax: 0.4, yawAtSpeed: 0.2, trackB: 1.9, cgH: 1.4,
  wheelX: 1.0, wheelZ: [3.0, -2.2], wheelR: 0.5, rest: 0.5, up: 0.15, down: 0.15, zeta: 0.4, hp: 70, climb: 0.55, length: 8.4, width: 2.5, height: 3.6,
};
SPECS.semi = {
  ...CIV, name: '18-Wheeler', mass: 30000, power: 0.45e6, vmax: 25, vrev: 4, accel: 0.9, brake: 5, yawMax: 0.28, yawAtSpeed: 0.12, trackB: 1.9, cgH: 1.5,
  wheelX: 1.0, wheelZ: [7.6, 3.4, 2.1, -6.8, -8.1], wheelR: 0.5, rest: 0.5, up: 0.15, down: 0.15, zeta: 0.45, hp: 110, climb: 0.5, length: 19.6, width: 2.6, height: 4.1,
};

export function createVehicle(spec, x, z, heading, ground) {
  const n = spec.wheelZ.length;
  const st = {
    spec, x, z, heading, y: ground(x, z), vy: 0,
    speed: 0, yawRate: 0, accel: 0,
    pitch: 0, roll: 0, pitchVel: 0, rollVel: 0,
    vL: 0, vR: 0, trackL: 0, trackR: 0, // track surface speeds and distances run
    wheelL: new Float32Array(n).fill(spec.rest), wheelR: new Float32Array(n).fill(spec.rest),
    ground: { L: new Float32Array(n), R: new Float32Array(n) },
    rpm: 0, // engine load 0..1, for the sound
    turretYaw: 0, gunPitch: 0, // relative to the hull
    aimYaw: heading, aimPitch: 0, // world: where the stabilizer holds the gun
    stabilized: true,
    turretSlew: 0, // how fast the turret is moving, for the sound
    mobility: 1, // 0 when the tracks or engine are knocked out
  };
  settle(st, ground);
  return st;
}

/** Put a vehicle on the ground at rest. */
export function settle(st, ground) {
  // start it lying along the ground under its wheels, so the springs have little to do
  const S = st.spec, n = S.wheelZ.length, ch = Math.cos(st.heading), sh = Math.sin(st.heading);
  const at = (lx, lz) => ground(st.x + lx * ch + lz * sh, st.z - lx * sh + lz * ch);
  const zf = S.wheelZ[0], zb = S.wheelZ[n - 1];
  const fl = at(S.wheelX, zf), fr = at(-S.wheelX, zf), bl = at(S.wheelX, zb), br = at(-S.wheelX, zb);
  st.roll = clamp(Math.atan2((fl + bl - fr - br) / 2, 2 * S.wheelX), -0.6, 0.6);
  st.pitch = clamp(Math.atan2((fl + fr - bl - br) / 2, zf - zb), -0.6, 0.6);
  st.y = (fl + fr + bl + br) / 4;
  st.gPrevOk = false;
  for (let i = 0; i < 40; i++) suspension(st, ground, 0.05, 0, 0);
  st.vy = 0; st.pitchVel = 0; st.rollVel = 0;
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * One step of driving.
 * @param inp {throttle -1..1 (a speed demand), steer -1..1 (right +), brake}
 */
export function drive(st, inp, dt, ground) {
  const S = st.spec;
  if (st.over) { overturn(st, ground, dt); return; }
  const mob = st.stall > 0 ? 0 : st.mobility; // (stalled: the engine overheated or froze, game.js)
  // the speed asked for, and the turn
  const thr = clamp(inp.throttle || 0, -1, 1) * mob;
  const steer = clamp(inp.steer || 0, -1, 1) * mob;
  // the ground (ground.js): soft sand and mud drag the top speed down and the tracks slip, so
  // the pull, the brakes and the turn all lose some of their bite
  const grip = st.grip ?? 1, top = st.top ?? 1;
  const want = inp.brake ? 0 : (thr >= 0 ? thr * S.vmax : thr * S.vrev) * top;
  const v = st.speed;
  // gravity along the hull's pitch
  const slopeA = -G * Math.sin(st.pitch);
  // turning scrubs speed (skid steering's losses)
  const turnLoss = Math.abs(st.yawRate) * 0.8;
  let a;
  if (Math.abs(want) > Math.abs(v) - 0.05 && Math.sign(want || 1) === Math.sign(v || want || 1)) {
    // speeding up: power-limited, tapering into the governor
    const pa = Math.min(S.accel, S.power / (S.mass * Math.max(2, Math.abs(v)))) * grip;
    const gap = Math.abs(want) - Math.abs(v);
    a = Math.sign(want || 1) * Math.min(pa, gap * 2.5) + slopeA;
    a -= Math.sign(v) * turnLoss;
  } else {
    // slowing down, or reversing direction: the brakes
    const gap = want - v;
    const br = S.brake * (0.4 + 0.6 * grip);
    a = clamp(gap * 3, -br, br) + slopeA * 0.3;
  }
  // rolling resistance, and the tracks hold a tank on a slope when stopped
  if (Math.abs(v) < 0.3 && Math.abs(want) < 0.05) { a = -v * 6; }
  st.accel = a;
  st.speed = v + a * dt;
  // the yaw: a neutral turn on the spot is quickest; at speed the turn rate falls
  const sp = Math.abs(st.speed) / S.vmax;
  const wMax = (S.yawMax * (1 - sp) + S.yawAtSpeed * sp) * (0.55 + 0.45 * grip);
  let wantW = -steer * wMax;
  if (S.wheeled) wantW = -steer * Math.min(wMax, Math.abs(st.speed) / 6) * Math.sign(st.speed || 0); // a truck needs to roll to turn
  else if (st.speed < -0.3) wantW = -wantW * 0.8; // reversing: steer as a car would
  const yr = 2.5 * grip; // on a loose surface the hull is slow to answer the steering, and slides on
  st.yawRate += clamp(wantW - st.yawRate, -yr * dt, yr * dt);
  st.heading += st.yawRate * dt;
  // tracks: the left one is on the +x side
  st.vL = st.speed - st.yawRate * S.trackB / 2;
  st.vR = st.speed + st.yawRate * S.trackB / 2;
  st.trackL += st.vL * dt;
  st.trackR += st.vR * dt;
  // move, along the ground (the hull's pitch slows the horizontal speed)
  const hv = st.speed * Math.cos(st.pitch);
  st.blocked = 0;
  if (Math.abs(hv) > 0.01 && faceAhead(st, ground, Math.sign(hv)) > S.climb) {
    // a face too high to climb: stopped dead, with a jolt back off it
    st.blocked = Math.abs(st.speed);
    st.speed *= -0.15;
  } else {
    st.x += Math.sin(st.heading) * hv * dt;
    st.z += Math.cos(st.heading) * hv * dt;
  }
  // engine load for the sound: idle, plus what the tracks are asking
  const load = Math.min(1, Math.abs(a - slopeA) / S.accel * 0.6 + Math.abs(st.speed) / S.vmax * 0.5 + Math.abs(st.yawRate) / S.yawMax * 0.3);
  st.rpm += (load - st.rpm) * Math.min(1, dt * 2.5);
  suspension(st, ground, dt, a, st.speed * st.yawRate);
}

const GRATE = 8; // m/s: the fastest the ground under a wheel is taken to rise or fall

/** The torsion bars, the hull's bounce, pitch and roll. aLong: forward acceleration; aLat:
 *  lateral (centripetal, toward +x when turning left). */
export function suspension(st, ground, dt, aLong, aLat) {
  const S = st.spec, n = S.wheelZ.length;
  const ch = Math.cos(st.heading), sh = Math.sin(st.heading);
  // ground under every wheel (sampled once per step), and how fast it's rising or falling under
  // it as the vehicle moves: what the dampers work against
  const gL = st.ground.L, gR = st.ground.R;
  const pL = st.gPrevL ||= new Float32Array(n), pR = st.gPrevR ||= new Float32Array(n);
  const fresh = !st.gPrevOk || dt <= 0;
  let gHeave = 0, gPitch = 0, gRoll = 0, zz = 0;
  for (let k = 0; k < n; k++) {
    const z = S.wheelZ[k];
    gL[k] = ground(st.x + S.wheelX * ch + z * sh, st.z - S.wheelX * sh + z * ch);
    gR[k] = ground(st.x - S.wheelX * ch + z * sh, st.z + S.wheelX * sh + z * ch);
    if (!fresh) {
      // (a step up a wall's face is a jolt, not a launch)
      const rl = clamp((gL[k] - pL[k]) / dt, -GRATE, GRATE), rr = clamp((gR[k] - pR[k]) / dt, -GRATE, GRATE);
      gHeave += rl + rr; gPitch += (rl + rr) * z; gRoll += (rl - rr) * S.wheelX; zz += z * z;
    }
    pL[k] = gL[k]; pR[k] = gR[k];
  }
  st.gPrevOk = true;
  // the ground plane's own motion under the hull: rising, pitching, rolling (least squares)
  gHeave /= 2 * n;
  gPitch = zz > 0 ? Math.atan(gPitch / (2 * zz)) : 0;
  gRoll = Math.atan(gRoll / (2 * n * S.wheelX * S.wheelX));
  // the hull as a mass on 2n springs, per unit mass: stiffness so that the wheels sit at rest
  // under 1 g
  const k1 = G / (2 * n * S.down);
  const Ip = (S.length * S.length) / 12 + 0.5, Ir = (S.width * S.width) / 12 + 0.3;
  const sub = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / sub;
  const cv = 2 * S.zeta * Math.sqrt(2 * n * k1);
  for (let s = 0; s < sub; s++) {
    let F = -G, Tp = aLong * S.cgH, Tr = aLat * S.cgH;
    st.touchL = 0; st.touchR = 0;
    const sp = Math.sin(st.pitch), sr = Math.sin(st.roll);
    for (let side = 0; side < 2; side++) {
      const xs = side === 0 ? S.wheelX : -S.wheelX;
      const gArr = side === 0 ? st.ground.L : st.ground.R;
      const wArr = side === 0 ? st.wheelL : st.wheelR;
      for (let k = 0; k < n; k++) {
        const z = S.wheelZ[k];
        const hullY = st.y + z * sp + xs * sr; // the hull frame's ground plane over the wheel
        const wy = gArr[k] - hullY + S.rest; // where the wheel's centre must be to touch the ground
        let comp = wy - (S.rest - S.down);
        let f = 0;
        if (comp > 0) {
          if (side === 0) st.touchL++; else st.touchR++;
          f = k1 * comp;
          if (wy > S.rest + S.up) f += k1 * 12 * (wy - S.rest - S.up); // bump stop
        }
        // wheel drawn where it is: on the ground, within its travel
        wArr[k] = clamp(wy, S.rest - S.down, S.rest + S.up);
        F += f; Tp += f * z; Tr += f * xs;
      }
    }
    // the dampers: they act through the wheels on the ground, against the hull's motion relative
    // to the ground under them (so it follows a slope down as readily as up); in the air there's
    // nothing for them to push on, and it falls
    const cf = Math.min(1, (st.touchL + st.touchR) / n);
    if (cf > 0) {
      const springs = F + G;
      const damp = -cv * cf * (st.vy - gHeave);
      F = -G + Math.max(0, springs + damp); // the ground pushes; it can't pull
      Tp -= cv * cf * Ip * 0.9 * (st.pitchVel - gPitch);
      Tr -= cv * cf * Ir * 1.3 * (st.rollVel - gRoll);
    }
    st.vy += F * h;
    st.y += st.vy * h;
    st.pitchVel += (Tp / Ip) * h;
    st.rollVel += (Tr / Ir) * h;
    st.pitch += st.pitchVel * h;
    st.roll += st.rollVel * h;
  }
  // hard limits, for sanity on cliffs; and past the tipping angle it goes over
  if (Math.abs(st.pitch) > 0.8) { st.pitch = clamp(st.pitch, -0.8, 0.8); st.pitchVel = 0; }
  if (!st.over && tipping(st, dt)) startOver(st);
  const tip = tipAngle(S);
  // (off the ground, as over a crest, it leans no further than it ever did)
  const lim = st.touchL + st.touchR > 0 ? tip + 0.25 : 0.6;
  if (!st.over && Math.abs(st.roll) > lim) { st.roll = clamp(st.roll, -lim, lim); st.rollVel = 0; }
}

/** The roll at which a vehicle's centre of gravity passes over its lower track: past it, it goes
 *  over. */
export const tipAngle = (S) => Math.atan2(S.wheelX, S.cgH);

/** Whether it's going over now: (1) one track on an edge and the other out over a drop too deep
 *  to land on before it's past its tipping angle (off the side of an embankment, or riding one
 *  track up one); (2) past its tipping angle, its high track off the ground and the low one
 *  bearing; (3) held past it for half a second, half its wheels on the ground. A jump's landing, or
 *  a moment's lean over a crest, is none of these: the springs hold it. */
function tipping(st, dt) {
  const S = st.spec, n = S.wheelZ.length, tip = tipAngle(S), r = Math.abs(st.roll);
  st.tipT = r > tip + 0.1 && st.touchL + st.touchR >= n ? (st.tipT || 0) + dt : 0;
  if (st.tipT > 0.5) return true;
  if (r < 0.5 || Math.abs(st.vy) > 2) return false;
  // +roll lifts the left (+x) side
  const hi = st.roll > 0 ? 'L' : 'R', lo = hi === 'L' ? 'R' : 'L';
  const touch = (k) => (k === 'L' ? st.touchL : st.touchR);
  const mean = (a) => a.reduce((x, y) => x + y, 0) / n;
  const gHi = mean(st.ground[hi]), gLo = mean(st.ground[lo]);
  if (touch(lo) === 0 && touch(hi) >= n / 2 && gHi - gLo > 2 * S.wheelX * Math.sin(tip)) return true;
  if (r > tip && touch(hi) === 0 && touch(lo) >= n / 2) return true;
  return false;
}

/** A face just past the bow (dir 1) or stern (dir -1), across the hull's width: how high the
 *  ground there stands above the hull's own footing, where it rises abruptly (a wall, not a
 *  slope); else 0. */
export function faceAhead(st, ground, dir) {
  const S = st.spec, ch = Math.cos(st.heading), sh = Math.sin(st.heading);
  const lz = dir * (S.length / 2 + 0.2), sp = Math.sin(st.pitch), sr = Math.sin(st.roll);
  let rise = 0;
  for (const lx of [-S.width * 0.42, 0, S.width * 0.42]) {
    const at = (z) => ground(st.x + lx * ch + z * sh, st.z - lx * sh + z * ch);
    const g = at(lz);
    // a sudden face: the ground just short of it well below (looked for over a metre, as one met
    // at an angle may be narrow)
    if (g - Math.min(at(lz - dir * 0.3), at(lz - dir * 0.6), at(lz - dir * 1)) < 0.6) continue;
    rise = Math.max(rise, g - (st.y + lz * sp + lx * sr));
  }
  return rise;
}

/** It's going over: from here it pivots on its lower edge and falls onto its side. */
function startOver(st) {
  const S = st.spec, side = Math.sign(st.roll) || 1, ch = Math.cos(st.heading), sh = Math.sin(st.heading);
  // +roll lifts the left (+x) side, so it goes over on its right edge; the edge where it is now,
  // which drops to the ground if there's nothing under it (off an embankment's side)
  const w = S.width / 2, r = Math.abs(st.roll), lx = -side * w * Math.cos(r);
  st.over = { side, px: st.x + lx * ch, pz: st.z - lx * sh, py: st.y - w * Math.sin(r), vy: Math.min(0, st.vy), done: false, landed: false };
  st.rollVel = side * Math.max(0.6, Math.abs(st.rollVel));
  st.mobility = 0;
}

/** The fall onto its side, then lying there. */
function overturn(st, ground, dt) {
  const S = st.spec, o = st.over;
  st.speed *= Math.max(0, 1 - dt * 3);
  st.yawRate *= Math.max(0, 1 - dt * 3);
  st.pitch *= Math.max(0, 1 - dt * 1.5);
  st.vL = st.vR = 0; st.rpm += (0 - st.rpm) * Math.min(1, dt * 2);
  if (!o.done) {
    // gravity topples it: faster the further over it is
    st.rollVel += o.side * (2 + 6 * Math.abs(Math.sin(st.roll))) * dt;
    st.roll += st.rollVel * dt;
    if (Math.abs(st.roll) >= Math.PI / 2) {
      st.roll = o.side * Math.PI / 2; st.rollVel = 0; o.done = true; o.landed = true;
    }
  }
  // the hull swings about the pivot: its centre line over toward it, and up by half its width
  const r = Math.abs(st.roll), ch = Math.cos(st.heading), sh = Math.sin(st.heading), w = S.width / 2;
  const off = o.side * w * Math.cos(r);
  // sliding on as it falls
  const hv = st.speed * dt;
  o.px += Math.sin(st.heading) * hv; o.pz += Math.cos(st.heading) * hv;
  st.x = o.px + off * ch; st.z = o.pz - off * sh;
  // the edge falls until it meets the ground
  const gy = ground(o.px, o.pz);
  if (o.py > gy + 0.01) { o.vy -= G * dt; o.py = Math.max(gy, o.py + o.vy * dt); } else { o.py = gy; o.vy = 0; }
  st.y = o.py + w * Math.sin(r);
  st.vy = 0;
  for (let k = 0; k < S.wheelZ.length; k++) { st.wheelL[k] = S.rest - S.down; st.wheelR[k] = S.rest - S.down; }
}

/** Slew the turret and gun toward the stabilizer's aim (world yaw/pitch). Returns the slew rate. */
export function aimTurret(st, dt) {
  const S = st.spec;
  // the fire-control computer's lead and superelevation go on top of the line of sight
  const wantYaw = st.aimYaw + (st.fcsLead || 0) - st.heading;
  let d = wantYaw - st.turretYaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const step = clamp(d, -S.turretRate * dt, S.turretRate * dt);
  st.turretYaw += step;
  st.turretYaw = Math.atan2(Math.sin(st.turretYaw), Math.cos(st.turretYaw));
  st.turretSlew = Math.abs(step) / Math.max(dt, 1e-4);
  // the gun: the stabilizer takes out the hull's pitch and roll along the gun's line
  const tilt = hullTiltAlong(st, st.turretYaw);
  const wantPitch = clamp(st.aimPitch + (st.fcsElev || 0) - tilt, S.gunMin, S.gunMax);
  const dp = clamp(wantPitch - st.gunPitch, -S.gunRate * dt, S.gunRate * dt);
  st.gunPitch += dp;
  st.turretSlew += Math.abs(dp) / Math.max(dt, 1e-4) * 0.5;
  return st.turretSlew;
}

/** How far the hull tips the line at a turret angle up (radians). */
export const hullTiltAlong = (st, ty) => st.pitch * Math.cos(ty) + st.roll * Math.sin(ty);

/** The gun's world yaw and pitch as it actually points. */
export function gunWorld(st) {
  return { yaw: st.heading + st.turretYaw, pitch: st.gunPitch + hullTiltAlong(st, st.turretYaw) };
}

/** Hull frame → world, for a point (lx, ly, lz). Small-angle pitch/roll, as the suspension uses. */
export function hullToWorld(st, lx, ly, lz, out = {}) {
  const ch = Math.cos(st.heading), sh = Math.sin(st.heading);
  const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch), cr = Math.cos(st.roll), sr = Math.sin(st.roll);
  // roll about z (left side up for +roll), then pitch about x (nose up for +pitch), then yaw
  const x1 = lx * cr - ly * sr, y1 = lx * sr + ly * cr, z1 = lz;
  const y2 = y1 * cp + z1 * sp, z2 = -y1 * sp + z1 * cp;
  out.x = st.x + x1 * ch + z2 * sh;
  out.y = st.y + y2;
  out.z = st.z - x1 * sh + z2 * ch;
  return out;
}
