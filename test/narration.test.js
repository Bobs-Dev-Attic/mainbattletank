// The fly-over's narration (src/narration.js) is the missions' briefs, read for the fly-over
// (flyover.js briefParts): each sentence is its own recording. When a brief changes, this fails;
// run `npm run narration` to write the file again (new sentences get new lines to record).
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import { MISSIONS } from '../src/missions.js';
import { briefParts } from '../src/flyover.js';
import { NARRATION, narrationIds } from '../src/narration.js';
import { SOUND_IDS, SOUNDS } from '../src/sounds.js';

const want = {};
for (const [id, m] of Object.entries(MISSIONS)) if (m.brief) { const p = briefParts(m.brief); want[id] = { when: p.when, story: p.story }; }

if (process.env.UPDATE_NARRATION) {
  const body = Object.entries(want).map(([id, p]) => `  ${id}: {\n    when: ${JSON.stringify(p.when)},\n    story: [\n${p.story.map((t) => `      ${JSON.stringify(t)},`).join('\n')}\n    ],\n  },`).join('\n');
  const file = new URL('../src/narration.js', import.meta.url);
  const src = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, src.replace(/export const NARRATION = \{[\s\S]*?\n\};/, `export const NARRATION = {\n${body}\n};`));
}

describe('the fly-over narration', () => {
  it('matches every mission\'s brief (npm run narration writes it again)', () => {
    expect(NARRATION).toEqual(want);
  });

  it('has a voice line for every sentence and dateline', () => {
    const ids = narrationIds('so_market');
    expect(ids.when).toBe('vo_brief_so_market_when');
    expect(ids.story).toEqual(['vo_brief_so_market_s1', 'vo_brief_so_market_s2']);
    for (const m of Object.keys(NARRATION)) {
      const { when, story } = narrationIds(m);
      if (NARRATION[m].when) expect(SOUND_IDS.has(when)).toBe(true);
      for (const id of story) expect(SOUND_IDS.has(id)).toBe(true);
    }
    const line = SOUNDS.find((s) => s.id === 'vo_brief_so_market_s2');
    expect(line.voice).toBe(true);
    expect(line.prompt).toContain('"Gunmen on the rooftops');
    expect((line.prompt.match(/"/g) || []).length).toBe(2); // the words in one pair of quotes
  });
});
