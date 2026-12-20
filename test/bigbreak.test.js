import { describe, it, expect } from 'vitest';
import { sectionAt, supported, heightAt, toLocal, toWorld } from '../src/bigbreak.js';

// a block 2 bays wide (x -10..0, 0..10), 3 levels of 7 m
const block = () => {
  const sections = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) sections.push({ i, j, x0: -10 + i * 10, x1: i * 10, z0: -6, z1: 6, y0: j * 7, y1: (j + 1) * 7, state: 'up', hp: 100 });
  return { x: 50, z: -20, rot: 0.7, hw: 10, hd: 6, sections };
};
const at = (b, i, j) => b.sections.find((s) => s.i === i && s.j === j);

describe('big building sections', () => {
  it('turns world points into the building frame and back', () => {
    const b = block(), L = toLocal(b, 57, -14), W = toWorld(b, L.x, L.z);
    expect(W.x).toBeCloseTo(57); expect(W.z).toBeCloseTo(-14);
  });
  it('finds the section a shell struck, or the nearest one standing', () => {
    const b = block();
    expect(sectionAt(b, 4, 9, 6)).toBe(at(b, 1, 1));
    expect(sectionAt(b, -12, 1, 0)).toBe(at(b, 0, 0)); // just off the end wall
    at(b, 1, 1).state = 'gone';
    const s = sectionAt(b, 4, 9, 6);
    expect(s).not.toBe(at(b, 1, 1));
    expect(Math.abs(s.i - 1) + Math.abs(s.j - 1)).toBe(1);
  });
  it('holds a section up only on the one beneath it', () => {
    const b = block();
    expect(supported(b, at(b, 0, 2))).toBe(true);
    at(b, 0, 1).state = 'gone';
    expect(supported(b, at(b, 0, 2))).toBe(false); // its neighbour's floor doesn't hold it
    expect(supported(b, at(b, 1, 2))).toBe(true);
    expect(supported(b, at(b, 0, 0))).toBe(true); // on the ground
  });
  it('knows how high it still stands over a point', () => {
    const b = block();
    expect(heightAt(b, -5, 0)).toBe(21);
    for (const j of [0, 1, 2]) at(b, 0, j).state = 'gone';
    expect(heightAt(b, -5, 0)).toBe(0);
    expect(heightAt(b, 5, 0)).toBe(21);
  });
});
