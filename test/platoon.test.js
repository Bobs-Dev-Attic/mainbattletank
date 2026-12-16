import { describe, it, expect } from 'vitest';
import { playerDead } from '../src/missions.js';

const tank = (alive, extra = {}) => ({ kind: 'abrams', alive, deadAt: 0, ...extra });
const game = (tanks, player = tanks[0], time = 100) => ({ time, player, squad: { tanks: () => tanks } });

describe('losing the mission', () => {
  it('is not lost while any tank of the platoon is still fighting', () => {
    expect(playerDead(game([tank(false), tank(true), tank(false)]))).toBe(false);
  });
  it('is lost once every tank is out', () => {
    const r = playerDead(game([tank(false), tank(false)]));
    expect(r.win).toBe(false);
    expect(r.text).toMatch(/Every tank/);
  });
  it('gives a rolled-over tank a few seconds before calling it', () => {
    expect(playerDead(game([tank(false, { overturned: true, deadAt: 99 })]))).toBe(false);
    expect(playerDead(game([tank(false, { overturned: true, deadAt: 90 })])).win).toBe(false);
  });
  it('a lone tank keeps the old debrief', () => {
    expect(playerDead(game([tank(false)])).text).toMatch(/Your tank/);
  });
});
