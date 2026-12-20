import { describe, it, expect } from 'vitest';
import { replayLength, replayAt, sightFov, flybyPoint, killerLabel, KillCam, REPLAY, SLOW } from '../src/killcam.js';

describe('kill cam', () => {
  it('plays the last moment slowed', () => {
    expect(replayLength(REPLAY)).toBeGreaterThan(REPLAY);
    expect(replayAt(0, REPLAY)).toBe(0);
    expect(replayAt(replayLength(REPLAY), REPLAY)).toBeCloseTo(REPLAY, 6);
    // a second of watching near the end covers SLOW of a second
    const L = replayLength(REPLAY);
    expect(replayAt(L, REPLAY) - replayAt(L - 1, REPLAY)).toBeCloseTo(SLOW, 6);
  });

  it('zooms in on a distant target and out on a near one', () => {
    expect(sightFov(1500)).toBeLessThan(sightFov(300));
    expect(sightFov(10)).toBeLessThanOrEqual(50);
    expect(sightFov(5000)).toBeGreaterThanOrEqual(2.5);
  });

  it('passes the wreck close by', () => {
    let near = Infinity;
    for (let s = 0; s <= 1; s += 0.01) { const p = flybyPoint(100, 200, 0.7, s); near = Math.min(near, Math.hypot(p.x - 100, p.z - 200)); }
    expect(near).toBeGreaterThan(10);
    expect(near).toBeLessThan(25);
  });

  it('names the killer and range', () => {
    expect(killerLabel({}, { spec: { name: 'T-72' } }, null, 812.4)).toBe('KILLED BY T-72 · 812 M');
    expect(killerLabel({ side: 'red' }, null, { x: 0, z: 0 }, 90)).toBe('KILLED BY ANTI-TANK TEAM · 90 M');
    expect(killerLabel(null, null, null, 0)).toBe('KILLED BY UNKNOWN');
  });

  it('interpolates a recorded pose between frames', () => {
    const u = {};
    const kc = new KillCam({});
    kc.frames = [
      { t: 0, us: [u], poses: Float32Array.from([0, 0, 0, 0, 3, 0, 0, 0]), rounds: [] },
      { t: 1, us: [u], poses: Float32Array.from([10, 2, -4, 0, -3, 0, 1, 0]), rounds: [] },
    ];
    const p = kc.poseOf(u, 0.5);
    expect(p[0]).toBeCloseTo(5); expect(p[1]).toBeCloseTo(1); expect(p[2]).toBeCloseTo(-2);
    // the heading takes the short way round (3 to -3 rad crosses pi, not zero)
    expect(Math.abs(Math.abs(p[4]) - Math.PI)).toBeLessThan(0.05);
    expect(kc.poseOf({}, 0.5)).toBeNull();
  });
});
