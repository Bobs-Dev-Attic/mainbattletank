import { describe, it, expect } from 'vitest';
import { customOptions, customChoices, customMission, customWaves, GROUNDS, FORCES, STRENGTHS, CUSTOM_DEFAULTS } from '../src/custom.js';
import { THEATRES } from '../src/theatres.js';
import { WEATHER } from '../src/theatres.js';

describe('custom battle', () => {
  it('offers ground in every theatre it lists', () => {
    for (const k of Object.keys(GROUNDS)) {
      expect(THEATRES[k]).toBeTruthy();
      expect(GROUNDS[k].length).toBeGreaterThan(0);
    }
  });
  it('defaults are valid choices', () => {
    expect(customChoices({})).toEqual(CUSTOM_DEFAULTS);
  });
  it('puts back choices that do not fit', () => {
    const c = customChoices({ theatre: 'mogadishu', ground: 'refinery', waves: 9, force: 'nonsense' });
    expect(c.ground).toBe('road');
    expect(c.waves).toBe(1);
    expect(c.force).toBe('armour');
    expect(customChoices({ theatre: 'atlantis' }).theatre).toBe('desert');
  });
  it('every weather it offers exists', () => {
    for (const [k] of customOptions().find((o) => o.key === 'conditions').opts) expect(k === 'clear' || !!WEATHER[k]).toBe(true);
  });
  it('makes a mission for every place, force and kind of battle', () => {
    for (const theatre of Object.keys(GROUNDS)) for (const g of GROUNDS[theatre]) for (const force of Object.keys(FORCES)) for (const kind of ['defend', 'attack', 'meeting']) {
      const m = customMission({ theatre, ground: g.k, force, kind });
      expect(m.theatre).toBe(theatre);
      expect(m.name).toContain(g.name);
      expect(m.brief.length).toBeGreaterThan(40);
      expect(typeof m.setup).toBe('function');
      expect(m.custom.conditions).toBe('clear');
    }
  });
  it('waves grow and carry what the force has', () => {
    const from = { x: 0, z: 1000 }, to = { x: 0, z: -500 };
    for (const force of Object.keys(FORCES)) for (const strength of Object.keys(STRENGTHS)) {
      const list = customWaves(customChoices({ force, strength, waves: 5 }), from, to);
      expect(list).toHaveLength(5);
      const size = (w) => w.kinds.length + w.squads.length + w.hinds;
      for (let i = 1; i < 5; i++) expect(size(list[i])).toBeGreaterThanOrEqual(size(list[i - 1]));
      expect(size(list[0])).toBeGreaterThan(0);
    }
    const ins = customWaves(customChoices({ force: 'insurgents' }), from, to)[0];
    expect(ins.kinds.every((k) => k.startsWith('truck:'))).toBe(true);
    expect(customWaves(customChoices({ force: 'air' }), from, to)[0].hinds).toBeGreaterThan(0);
  });
  it('veteran brings more of them', () => {
    const from = { x: 0, z: 1000 }, to = { x: 0, z: -500 };
    const n = (d) => customWaves(customChoices({ difficulty: d }), from, to)[0].kinds.length;
    expect(n('veteran')).toBeGreaterThan(n('normal'));
  });
});
