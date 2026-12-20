import { describe, it, expect } from 'vitest';
import { footstep, stepHeard, STEPS, STEP_FOR } from '../src/footsteps.js';

const one = (o) => footstep({ gait: 'walk', surf: 'packed', size: 1, ...o }, () => 0.5);

describe('footsteps', () => {
  it('sound of the ground under them', () => {
    expect(one({ surf: 'road' })[0].id).toBe('step_hard');
    expect(one({ surf: 'sand' })[0].id).toBe('step_sand');
    expect(one({ surf: 'mud' })[0].id).toBe('step_mud');
    expect(one({ surf: 'snow' })[0].id).toBe('step_snow');
    expect(one({ surf: 'rock' })[0].id).toBe('step_gravel');
    expect(one({ surf: 'road', water: 0.3 })[0].id).toBe('step_water');
    expect(one({ surf: 'road', floor: true })[0].id).toBe('step_floor');
    for (const id of Object.values(STEP_FOR)) expect(id).toMatch(/^step_/);
  });
  it('a run is louder than a walk; townsfolk and children lighter than soldiers', () => {
    expect(one({ gait: 'run' })[0].vol).toBeGreaterThan(one({})[0].vol);
    expect(one({ civ: true })[0].vol).toBeLessThan(one({})[0].vol);
    expect(one({ civ: true, child: true })[0].vol).toBeLessThan(one({ civ: true })[0].vol);
    expect(one({ size: 0.6 })[0].rate).toBeGreaterThan(one({})[0].rate); // a small one's step higher
  });
  it('crawling rustles; standing still makes nothing', () => {
    expect(one({ gait: 'crawl' })[0].id).toBe('crawl_rustle');
    expect(footstep({ gait: 'stand' })).toEqual([]);
  });
  it('a running soldier\u2019s kit rattles now and then, a civilian has none', () => {
    const lucky = () => 0.1;
    expect(footstep({ gait: 'run', surf: 'packed' }, lucky).map((f) => f.id)).toContain('kit_rattle');
    expect(footstep({ gait: 'run', surf: 'packed', civ: true }, lucky).map((f) => f.id)).not.toContain('kit_rattle');
    expect(footstep({ gait: 'walk', surf: 'packed' }, lucky).map((f) => f.id)).not.toContain('kit_rattle');
  });
  it('only near ones are heard, fewer from inside the tank, and a crowd stays within the budget', () => {
    expect(stepHeard({}, STEPS.range + 1, false, 0)).toBe(false);
    expect(stepHeard({}, 20, false, 0)).toBe(true);
    expect(stepHeard({}, 20, true, 0)).toBe(false);
    const s = {};
    let n = 0;
    for (let f = 0; f < 60; f++) for (let k = 0; k < 40; k++) if (stepHeard(s, 5, false, f / 30)) n++; // 40 people, 2 s
    expect(n).toBeLessThanOrEqual(STEPS.perSec * 2 + STEPS.perSec / 4 + 1);
    expect(n).toBeGreaterThan(STEPS.perSec * 1.5);
  });
});
