import { describe, it, expect } from 'vitest';
import { fireOn, FIRE, REACH } from '../src/medevac.js';
import { CAMPAIGNS, CAMPAIGN_MISSIONS } from '../src/campaigns.js';

describe('the medevac', () => {
  it('takes more fire from guns than rifles, and none from out of reach', () => {
    expect(fireOn([])).toBe(0);
    expect(fireOn([{ kind: 'rifle', d: REACH.rifle + 10 }])).toBe(0);
    expect(fireOn([{ kind: 'aa', d: 400 }])).toBeGreaterThan(fireOn([{ kind: 'mg', d: 400 }]));
    expect(fireOn([{ kind: 'mg', d: 200 }])).toBeGreaterThan(fireOn([{ kind: 'rifle', d: 200 }]));
    expect(fireOn([{ kind: 'rifle', d: 50 }])).toBeGreaterThan(fireOn([{ kind: 'rifle', d: 300 }]));
  });
  it('a squad of riflemen alone takes most of a minute to bring it down', () => {
    const dps = fireOn(Array.from({ length: 6 }, () => ({ kind: 'rifle', d: 150 })));
    expect(100 / dps).toBeGreaterThan(40);
    expect(FIRE.rpg).toBeLessThan(50); // two RPG hits don't quite do it, three do
  });
  it('is a mission in the support campaign', () => {
    expect(CAMPAIGNS.find((c) => c.id === 'support').missions).toContain('sp_dustoff');
    expect(CAMPAIGN_MISSIONS.sp_dustoff.name).toBe('DUSTOFF');
  });
});
