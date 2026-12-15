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

export const G = 9.81;

/** Vehicle specifications. Wheel positions are (x: side, z: along) in the hull frame. */
export const SPECS = {
  abrams: {
    name: 'M1A2 Abrams', mass: 62000, power: 1.12e6, vmax: 18.6, vrev: 11, accel: 2.4, brake: 4.5,
    yawMax: 0.62, yawAtSpeed: 0.32, trackB: 2.86, cgH: 1.25,
    wheelX: 1.43, wheelZ: [2.33, 1.58, 0.83, 0.08, -0.67, -1.42, -2.17], wheelR: 0.32, rest: 0.4, up: 0.24, down: 0.16,
    zeta: 0.35, hp: 700, // armour: thickness against a round's pen (ballistics.js)
    armor: { front: 1.4, side: 0.65, rear: 0.35, top: 0.3 },
    turretRate: 0.75, gunRate: 0.5, gunMin: -0.157, gunMax: 0.349, length: 7.9, width: 3.66, height: 2.44,
  },
  enemyTank: {
    name: 'Enemy MBT', mass: 44000, power: 0.62e6, vmax: 15, vrev: 4, accel: 1.8, brake: 4,
    yawMax: 0.5, yawAtSpeed: 0.28, trackB: 2.75, cgH: 1.1,
    wheelX: 1.36, wheelZ: [2.1, 1.3, 0.5, -0.3, -1.1, -1.9], wheelR: 0.36, rest: 0.44, up: 0.2, down: 0.14,
    zeta: 0.35, hp: 420, armor: { front: 0.85, side: 0.4, rear: 0.25, top: 0.2 },
    turretRate: 0.35, gunRate: 0.2, gunMin: -0.1, gunMax: 0.24, length: 6.9, width: 3.5, height: 2.2,
  },
  ifv: {
    name: 'Enemy IFV', mass: 14000, power: 0.22e6, vmax: 17, vrev: 5, accel: 2.2, brake: 5,
    yawMax: 0.8, yawAtSpeed: 0.4, trackB: 2.6, cgH: 1,
    wheelX: 1.25, wheelZ: [2.2, 1.4, 0.6, -0.2, -1.0, -1.8], wheelR: 0.3, rest: 0.36, up: 0.2, down: 0.14,
    zeta: 0.4, hp: 160, armor: { front: 0.16, side: 0.08, rear: 0.06, top: 0.05 },
    turretRate: 0.8, gunRate: 0.6, gunMin: -0.1, gunMax: 0.6, length: 6.7, width: 3.1, height: 2.1,
  },
  truck: {
    name: 'Technical', mass: 3500, power: 0.11e6, vmax: 20, vrev: 6, accel: 2.5, brake: 6,
    yawMax: 0.45, yawAtSpeed: 0.3, trackB: 1.7, cgH: 0.9, wheeled: true,
    wheelX: 0.85, wheelZ: [1.55, -1.25], wheelR: 0.42, rest: 0.42, up: 0.15, down: 0.15,
    zeta: 0.4, hp: 45, armor: { front: 0.01, side: 0.01, rear: 0.01, top: 0.01 },
    turretRate: 1.4, gunRate: 1, gunMin: -0.2, gunMax: 0.8, length: 5.3, width: 1.9, height: 1.9,
  },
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
  st.y = ground(st.x, st.z);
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
  const mob = st.mobility;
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
  st.x += Math.sin(st.heading) * hv * dt;
  st.z += Math.cos(st.heading) * hv * dt;
  // engine load for the sound: idle, plus what the tracks are asking
  const load = Math.min(1, Math.abs(a - slopeA) / S.accel * 0.6 + Math.abs(st.speed) / S.vmax * 0.5 + Math.abs(st.yawRate) / S.yawMax * 0.3);
  st.rpm += (load - st.rpm) * Math.min(1, dt * 2.5);
  suspension(st, ground, dt, a, st.speed * st.yawRate);
}

/** The torsion bars, the hull's bounce, pitch and roll. aLong: forward acceleration; aLat:
 *  lateral (centripetal, toward +x when turning left). */
export function suspension(st, ground, dt, aLong, aLat) {
  const S = st.spec, n = S.wheelZ.length;
  const ch = Math.cos(st.heading), sh = Math.sin(st.heading);
  // ground under every wheel (sampled once per step)
  for (let k = 0; k < n; k++) {
    const z = S.wheelZ[k];
    st.ground.L[k] = ground(st.x + S.wheelX * ch + z * sh, st.z - S.wheelX * sh + z * ch);
    st.ground.R[k] = ground(st.x - S.wheelX * ch + z * sh, st.z + S.wheelX * sh + z * ch);
  }
  // the hull as a mass on 2n springs, per unit mass: stiffness so that the wheels sit at rest
  // under 1 g
  const k1 = G / (2 * n * S.down);
  const Ip = (S.length * S.length) / 12 + 0.5, Ir = (S.width * S.width) / 12 + 0.3;
  const sub = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / sub;
  const cv = 2 * S.zeta * Math.sqrt(2 * n * k1);
  for (let s = 0; s < sub; s++) {
    let F = -G, Tp = aLong * S.cgH, Tr = aLat * S.cgH;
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
          f = k1 * comp;
          if (wy > S.rest + S.up) f += k1 * 12 * (wy - S.rest - S.up); // bump stop
        }
        // wheel drawn where it is: on the ground, within its travel
        wArr[k] = clamp(wy, S.rest - S.down, S.rest + S.up);
        F += f; Tp += f * z; Tr += f * xs;
      }
    }
    // damping (on the hull's motion)
    F -= cv * st.vy;
    Tp -= cv * Ip * 0.9 * st.pitchVel;
    Tr -= cv * Ir * 1.3 * st.rollVel;
    st.vy += F * h;
    st.y += st.vy * h;
    st.pitchVel += (Tp / Ip) * h;
    st.rollVel += (Tr / Ir) * h;
    st.pitch += st.pitchVel * h;
    st.roll += st.rollVel * h;
  }
  // hard limits, for sanity on cliffs
  st.pitch = clamp(st.pitch, -0.7, 0.7);
  st.roll = clamp(st.roll, -0.6, 0.6);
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
