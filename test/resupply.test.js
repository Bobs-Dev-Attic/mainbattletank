import { describe, it, expect } from 'vitest';
import { RESUPPLY, missing, nextRound, shouldSuggest } from '../src/resupply.js';
import { SOUNDS } from '../src/sounds.js';

const full = () => ({ ...RESUPPLY.full });

describe('resupply', () => {
  it('counts the rounds short of a full load, the one in the breech included', () => {
    expect(missing(full(), null)).toBe(0);
    expect(missing({ sabot: 17, heat: 14, he: 10 }, 'sabot')).toBe(0);
    expect(missing({ sabot: 10, heat: 4, he: 10 }, null)).toBe(18);
    expect(missing({ sabot: 0, heat: 0, he: 0 }, 'heat')).toBe(41);
  });
  it('stows the kind furthest below its load first, and nothing when full', () => {
    expect(nextRound(full(), null)).toBe(null);
    expect(nextRound({ sabot: 18, heat: 2, he: 10 }, null)).toBe('heat');
    expect(nextRound({ sabot: 14, heat: 14, he: 6 }, null)).toBe('he'); // 4 of 10 short beats 4 of 18
    // filled round by round it ends up exactly full
    const s = { sabot: 3, heat: 1, he: 0 };
    let k, n = 0;
    while ((k = nextRound(s, 'sabot'))) { s[k]++; n++; }
    expect(n).toBe(37);
    expect(missing(s, 'sabot')).toBe(0);
  });
  it('suggests calling for it when the main gun runs low, but not while one is coming', () => {
    expect(shouldSuggest(full(), 'sabot', false)).toBe(false);
    expect(shouldSuggest({ sabot: 4, heat: 3, he: 2 }, 'sabot', false)).toBe(true);
    expect(shouldSuggest({ sabot: 12, heat: 0, he: 8 }, null, false)).toBe(true);
    expect(shouldSuggest({ sabot: 1, heat: 0, he: 0 }, null, true)).toBe(false);
  });
  it('has its sounds and radio lines', () => {
    const ids = new Set(SOUNDS.map((s) => s.id));
    for (const id of ['chinook_rotor', 'winch', 'sling_release', 'ammo_crate', 'shell_stow', 'hatch_close', 'vo_resupply_request', 'vo_resupply_eta', 'vo_resupply_release', 'vo_resupply_done']) expect(ids.has(id)).toBe(true);
    for (const s of SOUNDS.filter((x) => x.id.startsWith('vo_resupply'))) expect(s.voice).toBe(true);
  });
});
