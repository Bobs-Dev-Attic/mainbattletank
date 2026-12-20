import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/audio.js', () => ({ play: () => {} }));
const { killKind, killFx, twistedMetal, tyre } = await import('../src/wrecks.js');

// a fixed series of random numbers
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const count = (u, info, n = 400) => {
  const out = {};
  for (let i = 0; i < n; i++) { const k = killKind(u, info, Math.random); out[k] = (out[k] || 0) + 1; }
  return out;
};

describe('how a vehicle dies', () => {
  it('a tanker of fuel always goes up', () => {
    expect(killKind({ kind: 'truck', civ: { variant: 'tanker' }, hp: 0, maxHp: 100 }, {}, seq(0.99))).toBe('catastrophic');
  });

  it("an Abrams' ammunition burns out through the panels instead of blowing the turret off", () => {
    const c = count({ kind: 'abrams', hp: 0, maxHp: 1000 }, { through: true, face: 'side' });
    expect(c.catastrophic).toBeUndefined();
    expect(c.blowout).toBeGreaterThan(100);
  });

  it('a T-72 penetrated through the side goes up far more often than one worn down by near misses', () => {
    const side = count({ kind: 'enemyTank', hp: 0, maxHp: 1000 }, { through: true, face: 'side', ammo: { size: 120 } });
    const worn = count({ kind: 'enemyTank', hp: 0, maxHp: 1000 }, { through: false, face: 'front', ammo: { size: 120, splash: 14 } });
    expect(side.catastrophic || 0).toBeGreaterThan((worn.catastrophic || 0) * 4);
  });

  it('a truck shot up with a machine gun is mostly left smoking; a tank round tears it apart', () => {
    const mg = count({ kind: 'truck', hp: 0, maxHp: 100 }, { ammo: { size: 12.7 } });
    const gun = count({ kind: 'truck', hp: 0, maxHp: 100 }, { ammo: { size: 120, splash: 7 } });
    expect(mg.catastrophic).toBeUndefined();
    expect(gun.catastrophic).toBeGreaterThan(150);
  });

  it('a catastrophic kill throws more and burns longer than one that only knocks it out', () => {
    const big = killFx('catastrophic', true), small = killFx('knocked', true);
    expect(big.blast).toBeGreaterThan(small.blast);
    expect(big.chunks).toBeGreaterThan(small.chunks);
    expect(big.fire).toBeGreaterThan(small.fire);
    expect(big.scar).toBeGreaterThan(small.scar);
    expect(big.turret).toBe(true);
    expect(killFx('catastrophic', false).wheels).toBeGreaterThan(0.5); // a truck's tyres torn off
  });
});

describe('pieces made in code', () => {
  it('twisted metal is a coloured, bent plate about the size asked for', () => {
    const g = twistedMetal(1, null);
    expect(g.attributes.color.count).toBe(g.attributes.position.count);
    g.computeBoundingBox();
    const b = g.boundingBox;
    expect(b.max.x - b.min.x).toBeGreaterThan(0.8);
    expect(b.max.x - b.min.x).toBeLessThan(1.5);
  });

  it('a tyre is round on its axle', () => {
    const g = tyre(0.5, 0.3);
    g.computeBoundingBox();
    const b = g.boundingBox;
    expect(b.max.x - b.min.x).toBeCloseTo(0.3, 2);
    expect(b.max.y - b.min.y).toBeCloseTo(1, 1);
  });
});

describe('a helicopter shot down', () => {
  it('wrecks without a hull of its own: the fire burns on its body', async () => {
    const THREE = await import('three');
    const { wreckFx } = await import('../src/wrecks.js');
    const root = new THREE.Group(), turret = new THREE.Group(); root.add(turret);
    const u = { kind: 'hind', spec: { length: 17, width: 2 }, model: { root, turret, meshes: [] }, st: { x: 0, y: 30, z: 0 } };
    for (const kind of ['catastrophic', 'burnout', 'knocked']) {
      const burns = [];
      const g = { effects: { explosion() {}, burn: (o) => burns.push(o), mark() {}, scar() {}, pending: [] }, world: { scene: new THREE.Scene() }, tossed: [] };
      expect(() => wreckFx(g, u, kind, new THREE.Vector3(0, 30, 0))).not.toThrow();
      expect(burns[0]).toBe(root);
    }
  });
});
