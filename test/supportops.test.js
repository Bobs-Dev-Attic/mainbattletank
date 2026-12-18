import { describe, it, expect } from 'vitest';
import { CAMPAIGNS, MISSIONS } from '../src/missions.js';
import { THEATRES } from '../src/theatres.js';
import { FLATS } from '../src/terrain.js';
import { SOUNDS } from '../src/sounds.js';
import { SPECS } from '../src/vehicle.js';

describe('support operations', () => {
  const sp = CAMPAIGNS.find((c) => c.id === 'support');
  it('is a campaign of four missions that all exist', () => {
    expect(sp.missions).toEqual(['sp_convoy', 'sp_rescue', 'sp_refinery', 'sp_patrol', 'sp_dustoff']);
    for (const k of sp.missions) {
      const m = MISSIONS[k];
      expect(m, k).toBeTruthy();
      for (const f of ['setup', 'update', 'objective', 'marks']) expect(typeof m[f], `${k}.${f}`).toBe('function');
      expect(THEATRES[m.theatre], k).toBeTruthy();
    }
  });
  it('puts the refinery on levelled ground in the desert, with a road to it', () => {
    const r = THEATRES.desert.refinery;
    expect(FLATS.some((f) => Math.hypot(f.x - r.x, f.z - r.z) < 5 && f.r >= 110)).toBe(true);
    const end = THEATRES.desert.roads.at(-1).at(-1);
    expect(Math.hypot(end[0] - r.x, end[1] - r.z)).toBeLessThan(110);
  });
  it('has a radio line for every call the missions make', () => {
    const ids = new Set(SOUNDS.map((s) => s.id));
    const src = Object.values(MISSIONS).filter((m) => sp.missions.some((k) => MISSIONS[k] === m)).map((m) => m.update.toString() + m.setup.toString()).join('\n');
    const used = [...src.matchAll(/'(vo_sp_[a-z_]+)'/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(10);
    for (const id of used) expect(ids.has(id), id).toBe(true);
  });
  it('gives a loaded truck the pull to climb a desert rise', () => {
    // a 16 % grade takes about 1.6 m/s² just to hold; the truck needs more than that to climb
    expect(SPECS.boxtruck.accel).toBeGreaterThan(9.81 * Math.sin(Math.atan(0.2)));
  });
});
