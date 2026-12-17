import { describe, it, expect } from 'vitest';
import { crosses } from '../src/smoke.js';

describe('smoke', () => {
  it('blocks a line that passes through the cloud', () => {
    expect(crosses(0, 0, 100, 0, 50, 5, 13)).toBe(true);
  });
  it('lets a line pass that misses it', () => {
    expect(crosses(0, 0, 100, 0, 50, 40, 13)).toBe(false);
  });
  it('does not block when the cloud lies beyond the end of the line', () => {
    expect(crosses(0, 0, 100, 0, 150, 0, 13)).toBe(false);
  });
});
