import { describe, it, expect } from 'vitest';
import { CAMPAIGNS, MISSIONS } from '../src/missions.js';
import { hasLights } from '../src/vehiclelights.js';

describe('night operations', () => {
  const night = CAMPAIGNS.find((c) => c.id === 'night');
  it('is a campaign of missions that all exist and are set at night', () => {
    expect(night.missions.length).toBeGreaterThanOrEqual(3);
    for (const k of night.missions) {
      const m = MISSIONS[k];
      expect(m, k).toBeTruthy();
      expect(m.weather).toBe('night');
      expect(typeof m.setup).toBe('function');
      expect(typeof m.update).toBe('function');
      expect(typeof m.objective).toBe('function');
    }
  });
  it('lights the traffic but not the armies\' tanks', () => {
    for (const k of ['pickup', 'semi', 'humvee', 'truck', 'motorcycle']) expect(hasLights(k)).toBe(true);
    for (const k of ['abrams', 'enemyTank', 'ifv']) expect(hasLights(k)).toBe(false);
  });
});
