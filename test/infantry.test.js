import { describe, it, expect } from 'vitest';
import { poseFor, POSE_KEYS, bodyPoint, coverBehindBox, coverBehindRound, segSeg, Soldier, fallDamage } from '../src/infantry.js';

const STATES = ['stand', 'aim', 'kneelAim', 'crouch', 'walk', 'run', 'crouchRun', 'prone', 'proneHide', 'crawl',
  'woundedCrawl', 'woundedLie', 'jump', 'dive', 'flail', 'buckle', 'down', 'dead'];
const at = (out, k) => out[POSE_KEYS.indexOf(k)];

describe('soldier poses', () => {
  it('gives finite joint angles for every state through a gait cycle', () => {
    const out = new Float32Array(POSE_KEYS.length);
    for (const st of STATES) {
      for (let ph = 0; ph < 7; ph += 0.7) {
        poseFor(st, { ph, t: ph * 3, aim: 0.1, seed: [0.1, 0.9, 0.4, 0.6], lie: -Math.PI / 2 }, out);
        for (const v of out) expect(Number.isFinite(v)).toBe(true);
      }
    }
  });
  it('lies face down when prone or crawling, and kneels low', () => {
    const out = new Float32Array(POSE_KEYS.length);
    poseFor('prone', {}, out);
    expect(at(out, 'pitch')).toBeCloseTo(Math.PI / 2);
    poseFor('crawl', { ph: 1 }, out);
    expect(at(out, 'pitch')).toBeCloseTo(Math.PI / 2);
    poseFor('kneelAim', {}, out);
    expect(at(out, 'lift')).toBeLessThan(-0.3);
    poseFor('dead', { lie: -Math.PI / 2 }, out);
    expect(at(out, 'pitch')).toBeCloseTo(-Math.PI / 2); // on his back
  });
  it('swings the legs in opposition when running', () => {
    const out = new Float32Array(POSE_KEYS.length);
    poseFor('run', { ph: Math.PI / 2 }, out);
    expect(at(out, 'thLX')).toBeLessThan(-0.5);
    expect(at(out, 'thRX')).toBeGreaterThan(0.5);
  });
});

describe('body points', () => {
  it('stands up the y axis, and lies along the heading when pitched forward', () => {
    const up = bodyPoint(10, 2, 5, 0.7, 0, 0, 1.5);
    expect(up.x).toBeCloseTo(10); expect(up.y).toBeCloseTo(3.5); expect(up.z).toBeCloseTo(5);
    const h = Math.PI / 2; // facing +x
    const lying = bodyPoint(0, 0, 0, h, Math.PI / 2, 0, 1.5);
    expect(lying.x).toBeCloseTo(1.5); expect(lying.y).toBeCloseTo(0); expect(lying.z).toBeCloseTo(0);
  });
});

describe('cover', () => {
  const b = { x: 0, z: 0, hw: 5, hd: 4, rot: 0 };
  it('puts the soldier against the far wall of a building, by a corner he can step out from', () => {
    const c = coverBehindBox(b, 0, 100, 8, -10); // threat to the north, soldier to the south-east
    expect(c.z).toBeLessThan(-4); // behind the south wall
    expect(Math.abs(c.x)).toBeLessThan(5);
    expect(c.x).toBeGreaterThan(0); // the corner nearest him
    expect(Math.abs(c.peekX) + Math.abs(c.peekZ)).toBeGreaterThan(1); // a step out past the corner
    expect(c.peekX).toBeGreaterThan(0);
  });
  it('works for a turned building too', () => {
    const r = { ...b, rot: 0.6 };
    const c = coverBehindBox(r, 0, 100, 0, -20);
    // the spot is farther from the threat than the building's centre
    expect(Math.hypot(c.x, c.z - 100)).toBeGreaterThan(100);
  });
  it('hides behind a rock on the side away from the threat', () => {
    const c = coverBehindRound(10, 10, 1.2, 10, 60);
    expect(c.z).toBeLessThan(10 - 1.2);
    expect(c.x).toBeCloseTo(10);
  });
});

describe('segment distance', () => {
  it('finds where two crossing segments come closest', () => {
    const h = segSeg({ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: -1, z: 0.3 }, { x: 0, y: 1, z: 0.3 });
    expect(h.d).toBeCloseTo(0.3);
    expect(h.s).toBeCloseTo(0.5); expect(h.t).toBeCloseTo(0.5);
  });
  it('handles parallel segments and the ends', () => {
    const h = segSeg({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 1 }, { x: 3, y: 0, z: 1 });
    expect(h.d).toBeCloseTo(Math.hypot(1, 1));
  });
});

describe('civilians', () => {
  it('come in every age, both sexes, sensible sizes, and dress for their place', async () => {
    const { makePersona } = await import('../src/infantry.js');
    const ages = new Set(), sexes = new Set(), tempers = new Set();
    for (let i = 0; i < 400; i++) {
      const s = {};
      const p = makePersona(s, { outfit: 'civB' });
      ages.add(p.age); sexes.add(p.sex); tempers.add(p.temper);
      expect(s.size).toBeGreaterThan(0.5); expect(s.size).toBeLessThan(1.1);
      expect(s.girth).toBeGreaterThan(0.8); expect(s.girth).toBeLessThan(1.35);
      expect(s.kind).toBe(p.sex === 'f' ? 'civBF' : 'civB');
      if (p.age === 'child') { expect(s.size).toBeLessThan(0.75); expect(p.hp).toBeLessThan(1); }
      if (p.age === 'elder') expect(s.runPace).toBeLessThan(0.65);
      expect(p.nerve).toBeGreaterThan(0);
    }
    expect([...ages].sort()).toEqual(['adult', 'child', 'elder', 'teen']);
    expect(sexes.size).toBe(2);
    expect(tempers.size).toBe(5);
  });
  it('a mob is angry', async () => {
    const { makePersona } = await import('../src/infantry.js');
    const s = {};
    const p = makePersona(s, { mob: true });
    if (p.age !== 'child' && p.age !== 'elder') expect(p.temper).toBe('angry');
    expect(s.mob).toBe(true);
  });
});

describe('the dead', () => {
  it('hang limp when thrown, where the living flail', () => {
    const swing = (dead) => {
      let lo = 9, hi = -9; const out = new Float32Array(POSE_KEYS.length);
      for (let t = 0; t < 4; t += 0.05) { poseFor('flail', { t, seed: [0.1, 0.9, 0.4, 0.6], dead }, out); lo = Math.min(lo, at(out, 'uaLX')); hi = Math.max(hi, at(out, 'uaLX')); }
      return hi - lo;
    };
    expect(swing(true)).toBeLessThan(swing(false) * 0.3);
  });
});

describe('the dead on a roof', () => {
  // a body lying on a flat roof, without the rest of the soldier (only what deadUpdate touches)
  const body = (b) => {
    const s = Object.create(Soldier.prototype);
    Object.assign(s, { game: { effects: { mark() {} } }, alive: false, state: 'dead', blend: 0, deadT: 0, sink: 0, stained: true, flinch: 0, x: b.x, y: b.y + b.h + 0.05, z: b.z, heading: 0, perch: { b, y: b.y + b.h + 0.05 } });
    s.launched = null;
    s.launch = (kind) => { s.launched = kind; };
    s.setState = (st) => { s.state = st; };
    return s;
  };
  const house = () => ({ x: 0, z: 0, hw: 4, hd: 4, rot: 0, y: 0, h: 6, alive: true });
  it('stays put while the roof holds', () => {
    const b = house(), s = body(b);
    s.deadUpdate(0.1);
    expect(s.y).toBeCloseTo(6.05);
    expect(s.perch).not.toBe(null);
  });
  it('goes down with the house when it falls', () => {
    const b = house(), s = body(b);
    b.alive = false;
    s.deadUpdate(0.1);
    expect(s.perch).toBe(null);
    expect(s.launched).toBe('thrown');
    expect(s.state).toBe('dead');
  });
  it('sinks with the top of the house when it crumbles', () => {
    const b = house(), s = body(b);
    b.crumbled = true;
    for (let i = 0; i < 30; i++) s.deadUpdate(0.1);
    expect(s.y).toBeCloseTo(6.05 - 6 * 0.28);
  });
});

describe('fall damage', () => {
  it('is nothing for a stumble, a bad landing off a storey, deadly off three', () => {
    expect(fallDamage(1.5)).toBe(0);
    expect(fallDamage(3.5)).toBeGreaterThan(1.5);
    expect(fallDamage(3.5)).toBeLessThan(5);
    expect(fallDamage(10.5)).toBeGreaterThan(12);
  });
  it('hurts the wounded more', () => {
    expect(fallDamage(6, 'leg')).toBeGreaterThan(fallDamage(6));
    expect(fallDamage(NaN)).toBe(0);
  });
});
