import { describe, it, expect } from 'vitest';
import { LIVESTOCK } from '../src/dogs.js';
import { SOUNDS } from '../src/sounds.js';

describe('livestock', () => {
  it('has goats, sheep, camels, cattle and donkeys, each with a cry in the sound list', () => {
    expect([...LIVESTOCK].sort()).toEqual(['camel', 'cow', 'donkey', 'goat', 'sheep']);
    const ids = SOUNDS.map((s) => s.id);
    for (const id of ['goat_bleat', 'sheep_bleat', 'camel_groan', 'cow_moo', 'donkey_bray']) expect(ids).toContain(id);
  });
});
