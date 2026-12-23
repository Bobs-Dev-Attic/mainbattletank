import { describe, it, expect } from 'vitest';
import { insectBed, insectQuiet, bugWeather, raptorCount, callGap, RAPTOR, INSECTS, dawnChorus, birdGap, pickBird, BIRDS } from '../src/wildsound.js';
import { SOUNDS } from '../src/sounds.js';

const ids = new Set(SOUNDS.map((s) => s.id));

describe('insects', () => {
  it('crickets at night, cicadas and the meadow by day', () => {
    const n = insectBed({ terrain: 'hills', night: true, temp: 22 }), d = insectBed({ terrain: 'hills', night: false, temp: 30 });
    expect(n.crickets).toBeGreaterThan(0); expect(n.cicadas).toBe(0); expect(n.meadow).toBe(0);
    expect(d.crickets).toBe(0); expect(d.cicadas).toBeGreaterThan(0); expect(d.meadow).toBeGreaterThan(0);
  });
  it('none in the cold or the snow; no cicadas on a mild day', () => {
    expect(Object.values(insectBed({ terrain: 'highlands', night: false, temp: 4 })).every((v) => v === 0)).toBe(true);
    expect(Object.values(insectBed({ terrain: 'hills', night: true, temp: 20, snow: true })).every((v) => v === 0)).toBe(true);
    const mild = insectBed({ terrain: 'hills', night: false, temp: 18 });
    expect(mild.cicadas).toBe(0); expect(mild.meadow).toBeGreaterThan(0);
  });
  it('the rain, a gale and a sandstorm still them', () => {
    const calm = insectBed({ terrain: 'coast', temp: 30 }).cicadas;
    expect(insectBed({ terrain: 'coast', temp: 30, rain: 1 }).cicadas).toBe(0);
    expect(insectBed({ terrain: 'coast', temp: 30, gale: 3 }).cicadas).toBe(0);
    expect(insectBed({ terrain: 'coast', temp: 30, dust: 1 }).cicadas).toBe(0);
    expect(insectBed({ terrain: 'coast', temp: 30, rain: 0.3 }).cicadas).toBeLessThan(calm);
  });
  it('the desert has fewer cicadas than the hills', () => {
    expect(insectBed({ terrain: 'desert', temp: 35 }).cicadas).toBeLessThan(insectBed({ terrain: 'hills', temp: 35 }).cicadas);
  });
  it('gunfire hushes them, and they come back slowly', () => {
    expect(insectQuiet(1)).toBe(0);
    expect(insectQuiet(INSECTS.hushFor + INSECTS.backIn / 2)).toBeCloseTo(0.5);
    expect(insectQuiet(1e9)).toBe(1);
    expect(insectBed({ terrain: 'hills', temp: 30, quiet: 0 }).meadow).toBe(0);
  });
  it('bugs drone past only on warm, dry, still days', () => {
    expect(bugWeather({ temp: 25 })).toBe(true);
    expect(bugWeather({ temp: 25, night: true })).toBe(false);
    expect(bugWeather({ temp: 5 })).toBe(false);
    expect(bugWeather({ temp: 25, rain: 0.6 })).toBe(false);
    expect(bugWeather({ temp: 25, gale: 2 })).toBe(false);
  });
});

describe('birds of prey', () => {
  it('one or two by day in fair weather, none at night or in a storm', () => {
    expect(raptorCount({ terrain: 'highlands' })).toBe(2);
    expect(raptorCount({ terrain: 'desert' })).toBe(1);
    expect(raptorCount({ terrain: 'hills', night: true })).toBe(0);
    expect(raptorCount({ terrain: 'hills', rain: 0.8 })).toBe(0);
    expect(raptorCount({ terrain: 'desert', dust: 1 })).toBe(0);
    expect(raptorCount({ terrain: 'nowhere' })).toBe(0);
  });
  it('an alarmed bird calls far more often', () => {
    expect(callGap(true, () => 1)).toBeLessThan(callGap(false, () => 0));
  });
  it('each country has its own, with a call in the list, and the eagle soars highest', () => {
    for (const K of Object.values(RAPTOR)) expect(ids.has(K.call), K.call).toBe(true);
    expect(RAPTOR.highlands.alt[1]).toBeGreaterThan(RAPTOR.hills.alt[1]);
  });
  it('every insect sound is in the list', () => {
    for (const id of ['crickets', 'cicadas', 'meadow_insects', 'insect_flyby', 'raptor_stoop']) expect(ids.has(id), id).toBe(true);
  });
});

describe('the everyday birds', () => {
  it('sing a dawn chorus at first light, not at noon or in the rain', () => {
    expect(dawnChorus({ hour: 6.2, rise: 6, quiet: 1 })).toBeGreaterThan(0.3);
    expect(dawnChorus({ hour: 12, rise: 6, quiet: 1 })).toBe(0);
    expect(dawnChorus({ hour: 6.2, rise: 6, rain: 0.8 })).toBe(0);
    expect(dawnChorus({ hour: 6.2, rise: 6, quiet: 0 })).toBe(0);
  });
  it('call by day only, and fall silent after gunfire', () => {
    expect(birdGap({ terrain: 'hills' })).toBeGreaterThan(0);
    expect(birdGap({ terrain: 'hills', night: true })).toBe(null);
    expect(birdGap({ terrain: 'hills', quiet: 0.5 })).toBe(null);
    expect(birdGap({ terrain: 'hills', gale: 2 })).toBe(null);
  });
  it('are the country\'s own birds, by where the ear is', () => {
    const seen = (o) => new Set(Array.from({ length: 400 }, (_, i) => pickBird(o, () => (i + 0.5) / 400)));
    expect(seen({ terrain: 'coast', sea: true })).toContain('gull_cry');
    expect(seen({ terrain: 'coast' })).not.toContain('gull_cry');
    expect(seen({ terrain: 'hills', town: true })).toContain('sparrow_chatter');
    expect(seen({ terrain: 'hills', town: true })).not.toContain('woodpecker_drum');
    expect(seen({ terrain: 'hills', season: 'winter' })).not.toContain('cuckoo_call');
    expect(seen({ terrain: 'highlands' })).toContain('partridge_call');
    for (const list of Object.values(BIRDS)) for (const [id] of list) expect(SOUNDS.some((s) => s.id === id)).toBe(true);
  });
});
