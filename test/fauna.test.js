import { describe, it, expect } from 'vitest';
import { Fauna } from '../src/fauna.js';
import { SOUNDS } from '../src/sounds.js';

describe('forest wildlife', () => {
  it('does nothing where there are no woods', () => {
    const f = new Fauna({ world: { T: { flora: 'desert' }, scene: { remove() {} } }, player: { st: { x: 0, z: 0 } } });
    f.reset();
    expect(f.birds.length).toBe(0);
    f.update(0.1); // and is harmless to update
    f.scare({ x: 0, z: 0 }, 50);
  });
  it('has sounds for the birds and the squirrels', () => {
    const ids = (SOUNDS || []).map((s) => s.id);
    expect(ids).toContain('bird_song');
    expect(ids).toContain('squirrel_chatter');
  });
});
