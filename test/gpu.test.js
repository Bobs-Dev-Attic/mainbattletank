import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { gpuParts, freeGone, freeGPU } from '../src/gpu.js';

const mesh = () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
const disposed = (geo) => { let d = false; geo.addEventListener('dispose', () => { d = true; }); return () => d; };

describe('freeing graphics memory', () => {
  it('frees what left the scene and keeps what stayed', () => {
    const scene = new THREE.Scene(), stay = mesh(), go = mesh();
    scene.add(stay, go);
    const before = gpuParts(scene);
    const stayGone = disposed(stay.geometry), goGone = disposed(go.geometry);
    scene.remove(go);
    expect(freeGone(before, scene)).toBe(1);
    expect(goGone()).toBe(true);
    expect(stayGone()).toBe(false);
  });
  it('frees a whole model tree', () => {
    const root = new THREE.Group(), a = mesh(), b = mesh();
    root.add(a); a.add(b);
    const aGone = disposed(a.geometry), bGone = disposed(b.geometry);
    freeGPU(root);
    expect(aGone() && bGone()).toBe(true);
  });
});
