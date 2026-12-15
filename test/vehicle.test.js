import { describe, it, expect } from 'vitest';
import { SPECS, createVehicle, drive, aimTurret, gunWorld, hullToWorld } from '../src/vehicle.js';

const flat = () => 0;
const run = (st, inp, sec, ground = flat) => { for (let t = 0; t < sec; t += 1 / 60) drive(st, inp, 1 / 60, ground); };

describe('Abrams driving', () => {
  it('sits on its wheels at rest on flat ground', () => {
    const st = createVehicle(SPECS.abrams, 0, 0, 0, flat);
    run(st, {}, 2);
    expect(st.y).toBeCloseTo(0, 1);
    expect(Math.abs(st.pitch)).toBeLessThan(0.01);
    for (const w of st.wheelL) expect(w).toBeCloseTo(SPECS.abrams.rest, 1);
  });

  it('reaches about 30 km/h in around 7 s and is governed at 67 km/h', () => {
    const st = createVehicle(SPECS.abrams, 0, 0, 0, flat);
    let t = 0;
    while (st.speed < 32 / 3.6 && t < 30) { drive(st, { throttle: 1 }, 1 / 60, flat); t += 1 / 60; }
    expect(t).toBeGreaterThan(3.5);
    expect(t).toBeLessThan(9);
    run(st, { throttle: 1 }, 60);
    expect(st.speed * 3.6).toBeGreaterThan(64);
    expect(st.speed * 3.6).toBeLessThan(69);
  });

  it('moves forward along its heading', () => {
    const st = createVehicle(SPECS.abrams, 0, 0, Math.PI / 2, flat);
    run(st, { throttle: 0.5 }, 5);
    expect(st.x).toBeGreaterThan(10);
    expect(Math.abs(st.z)).toBeLessThan(0.5);
  });

  it('squats when accelerating and dips its nose when braking', () => {
    const st = createVehicle(SPECS.abrams, 0, 0, 0, flat);
    run(st, { throttle: 1 }, 1.2);
    expect(st.pitch).toBeGreaterThan(0.005);
    run(st, { throttle: 1 }, 10);
    run(st, { throttle: 0, brake: true }, 0.6);
    expect(st.pitch).toBeLessThan(-0.005);
  });

  it('pivots on the spot with the tracks running opposite ways', () => {
    const st = createVehicle(SPECS.abrams, 0, 0, 0, flat);
    run(st, { steer: 1 }, 3);
    expect(st.heading).toBeLessThan(-0.8); // steering right turns clockwise from above
    expect(Math.hypot(st.x, st.z)).toBeLessThan(0.5);
    expect(Math.sign(st.vL)).toBe(-Math.sign(st.vR));
  });

  it('pitches nose up climbing a slope and the wheels follow a bump', () => {
    const ramp = (x, z) => Math.max(0, z) * 0.25;
    const st = createVehicle(SPECS.abrams, 0, 10, 0, ramp);
    run(st, {}, 2, ramp);
    expect(st.pitch).toBeGreaterThan(0.2);
    const bump = (x, z) => (Math.abs(z - 0.08) < 0.4 ? 0.15 : 0);
    const b = createVehicle(SPECS.abrams, 0, 0, 0, bump);
    run(b, {}, 2, bump);
    expect(b.wheelL[3]).toBeGreaterThan(b.wheelL[0] + 0.08);
  });
});

describe('turret and stabilizer', () => {
  it('slews to the aim at its rate and holds it while the hull turns', () => {
    const st = createVehicle(SPECS.abrams, 0, 0, 0, flat);
    st.aimYaw = 1;
    for (let i = 0; i < 60; i++) aimTurret(st, 1 / 60);
    expect(st.turretYaw).toBeCloseTo(SPECS.abrams.turretRate, 1);
    for (let i = 0; i < 300; i++) { drive(st, { steer: 1 }, 1 / 60, flat); aimTurret(st, 1 / 60); }
    const y = gunWorld(st).yaw;
    expect(Math.atan2(Math.sin(y), Math.cos(y))).toBeCloseTo(1, 2);
  });

  it('maps hull points to the world consistently', () => {
    const st = createVehicle(SPECS.abrams, 5, 7, Math.PI / 2, flat);
    const p = hullToWorld(st, 0, 0, 2);
    expect(p.x).toBeCloseTo(7, 1);
    expect(p.z).toBeCloseTo(7, 1);
    const l = hullToWorld(st, 1, 0, 0);
    expect(l.z).toBeCloseTo(6, 1); // +x (left) at heading 90° is toward -z
  });
});

describe('on and off the ground', () => {
  it('keeps its tracks on a slope it drives down at speed', () => {
    const slope = 0.25; // about 14°, falling ahead
    const ground = (_x, z) => -Math.max(0, z) * Math.tan(slope);
    const st = createVehicle(SPECS.abrams, 0, -40, 0, ground);
    let worst = 0;
    for (let i = 0; i < 300; i++) {
      drive(st, { throttle: 1, steer: 0 }, 0.05, ground);
      if (st.z > 20) worst = Math.max(worst, st.y - ground(st.x, st.z));
    }
    expect(st.z).toBeGreaterThan(100);
    expect(worst).toBeLessThan(0.5);
  });

  it('falls off a ledge under gravity, not floating down', () => {
    const ground = (_x, z) => (z < 0 ? 0 : -6); // a 6 m drop
    const st = createVehicle(SPECS.abrams, 0, -30, 0, ground);
    let tOff = null, tDown = null;
    for (let i = 0; i < 400 && tDown === null; i++) {
      drive(st, { throttle: 1, steer: 0 }, 0.05, ground);
      if (tOff === null && st.z > 4) tOff = i;
      if (tOff !== null && st.y < -5.5) tDown = i;
    }
    // 6 m takes about 1.1 s to fall; floating down at the old 1.8 m/s took over 3 s
    expect(tDown).not.toBeNull();
    expect((tDown - tOff) * 0.05).toBeLessThan(2);
  });
});
