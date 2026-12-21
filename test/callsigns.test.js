import { describe, it, expect } from 'vitest';
import { SIGNS, WINGS, voiceOf, unitName, parseName, csId, netId, lineId, pickSign, direction, WING_LINES, ORDER_LINES, ORDER_ACK, radioSounds } from '../src/callsigns.js';
import { pickTake } from '../src/radionet.js';
import { SOUNDS } from '../src/sounds.js';

describe('call signs', () => {
  it('a name reads back to its call sign and number', () => {
    const s = SIGNS.find((x) => x.id === 'warhorse');
    expect(unitName(s, 3)).toBe('WARHORSE 3');
    expect(parseName('WARHORSE 3')).toEqual({ sign: s, n: 3 });
    expect(parseName('HAULER 2-6')).toBe(null);
    expect(parseName('NOTASIGN 2')).toBe(null);
  });
  it('each tank keeps its voice', () => {
    expect([1, 2, 3, 4, 5, 6].map(voiceOf)).toEqual(['p', 'a', 'b', 'c', 'a', 'b']);
  });
  it('prefers a call sign that is fully recorded', () => {
    const done = new Set([netId('bulldog'), ...WINGS.map((n) => csId('bulldog', n))]);
    expect(pickSign(() => 0.99, (id) => done.has(id)).id).toBe('bulldog');
    expect(SIGNS).toContain(pickSign(() => 0.5, () => false));
  });
  it('calls directions from the hull, east being -x', () => {
    expect(direction(0, 0, 100)).toBe('front');
    expect(direction(0, -100, 100)).toBe('right_front');
    expect(direction(0, 100, 0)).toBe('left_flank');
    expect(direction(0, 0, -100)).toBe('rear');
    expect(direction(Math.PI / 2, 100, 0)).toBe('front');
  });
});

describe('the platoon net', () => {
  it('plays the first take whose words are recorded, dropping lead-ins that are not', () => {
    const has = (id) => ['b', 'old'].includes(id);
    expect(pickTake([['a', 'b'], ['old']], has)).toEqual(['b']);
    expect(pickTake([['a', 'x'], [null, 'old']], has)).toEqual(['old']);
    expect(pickTake([['a', 'x'], null, undefined], has)).toBe(null);
  });
  it('every piece it can say is in the sound list, once', () => {
    const ids = SOUNDS.map((s) => s.id), set = new Set(ids);
    expect(set.size).toBe(ids.length);
    for (const [id] of radioSounds()) expect(set.has(id)).toBe(true);
    for (const v of ['a', 'b', 'c']) for (const k of Object.keys(WING_LINES)) expect(set.has(lineId(v, k))).toBe(true);
    for (const k of Object.keys(ORDER_LINES)) expect(set.has(lineId('p', `order_${k}`))).toBe(true);
    for (const k of Object.values(ORDER_ACK)) expect(WING_LINES[k]).toBeTruthy();
  });
  it('has a call sign for every tank of every sign, in the right voice', () => {
    const rows = radioSounds(), by = Object.fromEntries(rows.map((r) => [r[0], r]));
    for (const s of SIGNS) {
      expect(by[netId(s.id)][1]).toBe('p');
      for (const n of WINGS) expect(by[csId(s.id, n)][1]).toBe(voiceOf(n));
    }
  });
});
