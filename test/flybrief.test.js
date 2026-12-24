import { describe, it, expect } from 'vitest';
import { sentences, briefParts, captions, briefAt, readTime } from '../src/flyover.js';

describe('the briefing told over the fly-over', () => {
  it('splits a brief into sentences, not inside numbers or names', () => {
    expect(sentences('One F-117 can put a 2,000 lb bomb on it. Lase the spot. Use the Mi-24 trick.')).toHaveLength(3);
  });

  it('takes the place and date off the front, and picks out the orders', () => {
    const p = briefParts('Mogadishu, 3 October 1993. Drive from the airfield into the city. Gunmen on the rooftops, RPGs in the alleys: watch your fire.');
    expect(p.when).toBe('Mogadishu, 3 October 1993');
    expect(p.story).toHaveLength(2);
    expect(p.orders).toEqual(['Drive from the airfield into the city.', 'Watch your fire.']);
  });

  it('does not take an ordinary first sentence for a dateline', () => {
    expect(briefParts('The Hinds are out. Shoot them down.').when).toBe('');
    expect(briefParts('Bosnia. Hold the bridge.').when).toBe('Bosnia');
  });

  it('falls back on the last sentence when nothing is put as an order', () => {
    expect(briefParts('A column is coming. Your platoon holds the bridge till dawn.').orders).toEqual(['Your platoon holds the bridge till dawn.']);
  });

  it('reads the sentences out one after another, done before landing, typed in as it goes', () => {
    const story = ['A short one.', 'A much longer sentence that takes a good deal more time to read out.'];
    const T = 20, caps = captions(story, T);
    expect(caps[0].t1).toBeCloseTo(caps[1].t0);
    expect(caps[1].t1).toBeLessThan(T);
    expect(caps[1].t1 - caps[1].t0).toBeGreaterThan(caps[0].t1 - caps[0].t0);
    expect(briefAt(caps, 1).card).toBe(true);
    const mid = briefAt(caps, caps[1].t0 + 0.3);
    expect(mid.full).toBe(story[1]);
    expect(mid.caption.length).toBeGreaterThan(0);
    expect(mid.caption.length).toBeLessThan(story[1].length);
    expect(briefAt(caps, T - 0.5).caption).toBe(story[1]); // the last stays up to the end
    expect(readTime(story)).toBeGreaterThan(4);
  });
});

describe('the narration recorded', () => {
  it('keeps each sentence up for as long as it is said', () => {
    const story = ['Short.', 'Also short.'];
    const caps = captions(story, 60, [9, 0]);
    expect(caps[0].t1 - caps[0].t0).toBeGreaterThan(caps[1].t1 - caps[1].t0);
    expect(readTime(story, [9, 0])).toBeGreaterThanOrEqual(9.5);
  });
});
