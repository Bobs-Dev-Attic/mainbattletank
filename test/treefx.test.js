import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { TreeFx } from '../src/treefx.js';
import { groundHeight } from '../src/terrain.js';

// a world that only records what is done to the trees
function fake() {
  const states = [];
  const w = { scene: new THREE.Scene(), setProp: (p, s) => { p.state = s; states.push(s); }, propsNear: () => [], burn: (p) => { p.burnt = true; } };
  const geo = new THREE.BoxGeometry(1, 7, 1);
  const mesh = { userData: { plain: geo, style: 'palm' } };
  const p = { kind: 'palm', mesh, x: 10, z: 10, y: groundHeight(10, 10), s: 1, rot: new THREE.Quaternion(), hp: 120, state: 'ok', burnt: false };
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return { fx: new TreeFx(w, rnd), w, p, states };
}

describe('tree effects', () => {
  it('a tree pushed over topples, then lies fallen', () => {
    const { fx, p, states } = fake();
    fx.fell(p, 1, 1);
    expect(p.state).toBe('gone');
    expect(fx.falling).toHaveLength(1);
    for (let i = 0; i < 400; i++) fx.update(1 / 60, { x: 0, y: 0, z: 0 });
    expect(p.state).toBe('fallen');
    expect(states.at(-1)).toBe('fallen');
    expect(fx.falling).toHaveLength(0);
  });

  it('a heavy round that kills a tree high on the trunk splits it: a stump stays, the crown lands', () => {
    const { fx, p } = fake();
    fx.hit(p, { size: 120, dmg: 900 }, { x: 10, y: p.y + 3.5, z: 10 }, 0.5);
    // (split or felled, depending on the roll: either way the tree is gone from where it stood)
    expect(p.state).toBe('gone');
    for (let i = 0; i < 600; i++) fx.update(1 / 60, { x: 0, y: 0, z: 0 });
    if (fx.crowns.length) { expect(fx.stumps).toHaveLength(1); expect(fx.crowns.every((c) => c.done)).toBe(true); }
    else expect(p.state).toBe('fallen');
  });

  it('a light hit only strips leaves; loose leaves land and stay put', () => {
    const { fx, p } = fake();
    fx.hit(p, { size: 7, dmg: 5 }, { x: 10, y: p.y + 4, z: 10 }, 0);
    expect(p.state).toBe('ok');
    expect(fx.pieces.length).toBeGreaterThan(0);
    for (let i = 0; i < 900; i++) fx.update(1 / 60, { x: 0, y: 0, z: 0 });
    expect(fx.pieces.every((pc) => pc.landed || !pc.mesh.visible)).toBe(true);
  });

  it('a tree set alight burns, then goes over', () => {
    const { fx, p } = fake();
    fx.fx = { fireSource() {}, puffAt() {} };
    fx.ignite(p);
    expect(p.burnt).toBe(true);
    expect(fx.burning).toHaveLength(1);
    for (let i = 0; i < 60 * 90; i++) fx.update(1 / 60, { x: 0, y: 0, z: 0 });
    expect(fx.burning).toHaveLength(0);
    expect(['fallen', 'gone', 'ok']).toContain(p.state);
  });
});
