import { describe, it, expect } from 'vitest';
import { replayLength, replayAt, sightFov, flybyPoint, killerLabel, KillCam, REPLAY, SLOW, REWIND, nameOf, fitFov } from '../src/killcam.js';
import { NPOSE } from '../src/infantry.js';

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

describe('the replay controls', () => {
  // a kill cam part way through its automatic replay, twenty seconds on the record
  const setUp = () => {
    const kc = new KillCam({});
    const u = {};
    kc.frames = [0, 10, 20].map((t) => ({ t, us: [u], poses: new Float32Array(8), rounds: [], eye: null }));
    kc.on = { phase: 'replay', w: 1, t0: 15, end: 20, span: 5, first: 0, cams: [{ kind: 'unit', label: 'A' }, { kind: 'orbit', label: 'B' }], cam: 0, manual: false, playing: true, rate: 1 };
    return kc;
  };

  it('takes over from the automatic replay where it had got to', () => {
    const kc = setUp();
    kc.togglePlay(); // the first touch: manual, and this one pauses it
    expect(kc.on.manual).toBe(true);
    expect(kc.on.t).toBeCloseTo(16);
    expect(kc.on.playing).toBe(false);
    kc.tick(1);
    expect(kc.on.t).toBeCloseTo(16); // paused: nothing moves
  });

  it('plays, rewinds, and starts again from the first moment on the record', () => {
    const kc = setUp();
    kc.restart();
    expect(kc.on.t).toBe(0);
    kc.tick(2);
    expect(kc.on.t).toBeCloseTo(2);
    kc.rewind();
    kc.tick(0.5);
    expect(kc.on.t).toBeCloseTo(2 - 0.5 * REWIND);
    kc.tick(5); // can't run back past the start
    expect(kc.on.t).toBe(0);
    expect(kc.on.playing).toBe(false);
  });

  it('stops at the hit, sounds it, and plays from the start after', () => {
    const kc = setUp();
    let hits = 0; kc.onHit = () => hits++;
    kc.restart(); kc.tick(25);
    expect(kc.on.t).toBe(20);
    expect(hits).toBe(1);
    kc.togglePlay();
    expect(kc.on.t).toBe(0);
  });

  it('plays slowed in slow motion', () => {
    const kc = setUp();
    kc.restart(); kc.toggleSlow(); kc.tick(1);
    expect(kc.on.t).toBeCloseTo(SLOW);
  });

  it('steps through the cameras both ways, and ignores a tap to skip', () => {
    const kc = setUp();
    kc.nextCam(1); expect(kc.on.cam).toBe(1);
    kc.nextCam(1); expect(kc.on.cam).toBe(0);
    kc.nextCam(-1); expect(kc.on.cam).toBe(1);
    kc.skip(); expect(kc.on.phase).toBe('replay');
  });
});

describe('camera names', () => {
  it('uses a call sign when there is one, else the type', () => {
    expect(nameOf({ name: 'Viper 2' })).toBe('VIPER 2');
    expect(nameOf({ spec: { name: 'T-72' } })).toBe('T-72');
    expect(fitFov(70, 200)).toBeLessThan(fitFov(70, 50));
  });
});

describe('what the replay records', () => {
  it('writes down enemy vehicles up to 3 km from our tank, and none further', () => {
    const at = (x, z) => ({ side: 'red', model: { root: { position: { x, y: 0, z }, rotation: { x: 0, y: 0, z: 0 } } } });
    const P = { alive: true, st: { x: 0, z: 0 }, model: { root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 } } } };
    const near = at(2900, 0), corner = at(2400, 2400), far = at(3100, 0);
    const g = { player: P, time: 1, units: [P, near, corner, far], combat: { rounds: [] } };
    const kc = new KillCam(g);
    kc.record(0.1);
    const us = kc.frames[0].us;
    expect(us).toContain(near);
    expect(us).not.toContain(corner); // 3.4 km off on the diagonal
    expect(us).not.toContain(far);
  });
});

describe('people on foot in the replay', () => {
  const man = (x, z, o = {}) => ({ side: 'red', bones: {}, pose: new Float32Array(NPOSE).fill(o.p ?? 0), ey: 1.5, ...o,
    model: { parent: {}, visible: true, position: { x, y: 0, z }, rotation: { x: 0, y: o.h ?? 0, z: 0 } } });
  const P = { alive: true, st: { x: 0, z: 0 }, model: { root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 } } } };

  it('records the armed men before the onlookers, only within reach', () => {
    const rifle = man(900, 0), civ = man(50, 0, { civ: true }), far = man(1600, 0);
    const kc = new KillCam({ player: P, time: 1, units: [P], soldiers: [civ, rifle, far], combat: { rounds: [] } });
    kc.record(0.1);
    expect(kc.frames[0].ss).toEqual([rifle, civ]);
  });

  it('plays back where a man was, which way he faced and how he stood', () => {
    const s = man(10, 0);
    const g = { player: P, time: 0, units: [P], soldiers: [s], combat: { rounds: [] } };
    const kc = new KillCam(g);
    kc.record(0.1);
    s.model.position.x = 20; s.model.rotation.y = 1; s.pose.fill(0.6); g.time = 1;
    kc.record(0.1);
    const p = kc.soldierAt(s, 0.5);
    expect(p[0]).toBeCloseTo(15);
    expect(p[4]).toBeCloseTo(0.5);
    expect(p[7]).toBeCloseTo(1.5); // his eyes above his feet
    expect(p[8]).toBeCloseTo(0.3); // half way into the new stance
  });

  it('names a man by what he carries', () => {
    expect(nameOf({ bones: {}, rpg: true })).toBe('RPG GUNNER');
    expect(nameOf({ bones: {} })).toBe('RIFLEMAN');
    expect(killerLabel({}, { bones: {}, rpg: true }, null, 120)).toBe('KILLED BY RPG GUNNER · 120 M');
  });
});
