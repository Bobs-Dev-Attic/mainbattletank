import { describe, it, expect } from 'vitest';
import { dogCall, packBark, gallop, bellFor, bellGap, deathCry, ANIMAL } from '../src/animalsound.js';
import { SOUNDS } from '../src/sounds.js';

const ids = new Set(SOUNDS.map((s) => s.id));

describe('animal voices', () => {
  it('a feeding dog growls at someone close, not at someone far', () => {
    expect(dogCall({ mode: 'feed', near: 4 })).toBe('dog_growl');
    expect(dogCall({ mode: 'feed', near: ANIMAL.growl + 5 }, () => 0.9)).toBe('dog_gnaw');
    expect(dogCall({ mode: 'feed', near: ANIMAL.growl + 5, rival: true })).toBe('dog_snarl');
    expect(dogCall({ mode: 'roam', engine: true }, () => 0.1)).toBe('dog_chase');
    expect(dogCall({ mode: 'bolt', engine: true }, () => 0.1)).toBe('dog_bark');
  });
  it('a frightened dog that is not running whines; one running barks', () => {
    expect(dogCall({ mode: 'roam', fear: 2 })).toBe('dog_whine');
    expect(dogCall({ mode: 'bolt', fear: 4 }, () => 0.9)).toBe('dog_bark');
  });
  it('dogs howl only at night', () => {
    expect(dogCall({ mode: 'roam', night: true }, () => 0.1)).toBe('dog_howl');
    expect(dogCall({ mode: 'roam', night: false }, () => 0.1)).toBe('dog_bark');
  });
  it('a second bark from the pack sets them all off, then they hush', () => {
    const p = {};
    expect(packBark(p, 10)).toBe('dog_bark');
    expect(packBark(p, 10.5)).toBe('dog_pack');
    expect(packBark(p, 11)).toBe(null);
    expect(packBark(p, 10.5 + ANIMAL.hush + 0.1)).toBe('dog_bark');
    expect(packBark(p, 30)).toBe('dog_bark'); // long after: a lone bark
  });
  it('herds drum away, cattle heavier and slower than deer', () => {
    expect(gallop('cow').rate).toBeLessThan(gallop('deer').rate);
    expect(gallop('cow').vol).toBeGreaterThan(gallop('goat').vol);
    expect(gallop('dog')).toBe(null);
  });
  it('some goats, sheep, cows and camels wear bells; deer none', () => {
    expect(bellFor('goat', 0.1)).toBeTruthy();
    expect(bellFor('goat', 0.99)).toBe(null);
    expect(bellFor('deer', 0)).toBe(null);
    expect(bellFor('camel', 0.99)).toBe(null);
    expect(bellFor('cow', 0).rate).toBeLessThan(bellFor('goat', 0).rate);
  });
  it('bells clank faster the faster the beast goes', () => {
    const r = () => 0.5;
    expect(bellGap(6, r)).toBeLessThan(bellGap(1, r));
    expect(bellGap(1, r)).toBeLessThan(bellGap(0, r));
  });
  it('a boar squeals when killed; the others give their own cry', () => {
    expect(deathCry('boar', 'boar_grunt')).toBe('boar_squeal');
    expect(deathCry('goat', 'goat_bleat')).toBe('goat_dying');
    expect(deathCry('sheep', 'sheep_bleat')).toBe('sheep_dying');
    expect(deathCry('cow', 'cow_moo')).toBe('cow_dying');
    expect(deathCry('dog', 'dog_yelp')).toBe('dog_dying');
    expect(deathCry('cat', 'cat_meow')).toBe('cat_dying');
    expect(deathCry('chicken', 'chicken_cluck')).toBe('chicken_dying');
    expect(deathCry('donkey', 'donkey_bray')).toBe('donkey_dying');
    expect(deathCry('deer', 'deer_bark')).toBe('deer_bark');
    expect(deathCry(undefined, 'dog_yelp')).toBe('dog_yelp');
  });
  it('every sound they make is in the list', () => {
    for (const id of ['dog_growl', 'dog_whine', 'dog_howl', 'dog_pack', 'dog_bark', 'herd_hooves', 'stock_bell', 'boar_squeal', 'bird_alarm']) expect(ids.has(id), id).toBe(true);
  });
});
