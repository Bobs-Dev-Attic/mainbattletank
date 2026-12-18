import { describe, it, expect } from 'vitest';
import { SOUNDS, CHAT_TOPICS, REPLY_COUNT, CIV_LANGS, recordingsFor } from '../src/sounds.js';

describe('civilian chit-chat', () => {
  const ids = new Set(SOUNDS.map((s) => s.id));
  it('has every remark and reply in every language, with a meaning', () => {
    for (const v of ['m', 'f', 'e']) {
      expect(CHAT_TOPICS[v].length).toBeGreaterThan(3);
      for (const t of CHAT_TOPICS[v]) for (const l of Object.keys(CIV_LANGS)) {
        const s = SOUNDS.find((x) => x.id === `civ_chat_${t}_${l}`);
        expect(s, `civ_chat_${t}_${l}`).toBeTruthy();
        expect(s.en).toBeTruthy();
        expect(s.prompt).toMatch(/: "[^"]+"/);
      }
    }
    for (let k = 0; k < REPLY_COUNT; k++) for (const sex of ['m', 'f']) for (const l of Object.keys(CIV_LANGS)) expect(ids.has(`civ_reply_${'abcd'[k]}_${sex}_${l}`)).toBe(true);
  });
  it('names its files so takes map back to the right line', () => {
    const files = ['civ_chat_m_market_so_00001.mp3', 'civ_reply_b_f_bs_00003.mp3'];
    const map = recordingsFor(files);
    expect(Object.keys(map).sort()).toEqual(['civ_chat_m_market_so', 'civ_reply_b_f_bs']);
  });
  it('keeps every sound id unique', () => {
    expect(ids.size).toBe(SOUNDS.length);
  });
});
