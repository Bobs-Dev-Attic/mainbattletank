import { describe, it, expect } from 'vitest';
import { trackLayers, trackEvents, otherTrack, OTHER_TRACKS, TRACKS } from '../src/tracksound.js';
import { OTHER_ENGINES } from '../src/enginesound.js';

const at = (speed, o = {}) => trackLayers({ speed, surf: 'packed', mobility: 1, ...o });

describe('the tracks', () => {
  it('are silent standing still, and when the tank is dead', () => {
    const L = at(0);
    expect(L.slow + L.mid + L.fast + L.hard + L.soft + L.pivot + L.loose).toBe(0);
    const D = at(10, { alive: false });
    expect(D.mid + D.fast).toBe(0);
  });
  it('creak at a crawl, clatter at a cruise and roar at full speed', () => {
    const crawl = at(1.5), cruise = at(9), flat = at(18);
    expect(crawl.slow).toBeGreaterThan(crawl.mid);
    expect(cruise.mid).toBe(1);
    expect(cruise.slow).toBe(0);
    expect(flat.fast).toBe(1);
    expect(flat.fast).toBeGreaterThan(flat.mid);
    expect(flat.rate).toBeGreaterThan(cruise.rate);
    expect(cruise.rate).toBeGreaterThan(crawl.rate);
  });
  it('sound of the ground: ringing on a road, muffled in sand, mud and snow', () => {
    expect(at(8, { surf: 'road' }).hard).toBeGreaterThan(0);
    expect(at(8, { surf: 'road' }).soft).toBe(0);
    for (const surf of ['sand', 'mud', 'snow']) {
      expect(at(8, { surf }).soft).toBeGreaterThan(0);
      expect(at(8, { surf }).hard).toBe(0);
    }
  });
  it('squeal in a pivot turn on the spot, not in a gentle turn at speed', () => {
    const pivot = at(0, { yawRate: 0.6 });
    expect(pivot.pivot).toBe(1);
    expect(pivot.slow + pivot.mid).toBeGreaterThan(0); // the tracks run as it turns
    expect(at(12, { yawRate: 0.3 }).pivot).toBe(0);
  });
  it('slap loose once a track is damaged and it still moves', () => {
    expect(at(4, { mobility: 0.45 }).loose).toBeGreaterThan(0.9);
    expect(at(4).loose).toBe(0);
    expect(at(0, { mobility: 0.45 }).loose).toBe(0);
  });
  it('clank taut moving off after a stop, and grind on a hard stop, once each', () => {
    const s = {}, ev = [];
    const step = (speed, accel = 0) => ev.push(...trackEvents(s, { speed, accel }, 0.1));
    for (let i = 0; i < 15; i++) step(0);
    step(0.3); step(1); step(2);
    expect(ev.filter((e) => e === 'track_slack').length).toBe(1);
    for (let i = 0; i < 20; i++) step(12, 0.5);
    step(11, -4.5); step(9, -4.5); step(7, -4.5);
    expect(ev.filter((e) => e === 'track_skid').length).toBe(1);
    // a short stop isn't a stand: no slack clank
    step(0.1); step(0.1); step(2);
    expect(ev.filter((e) => e === 'track_slack').length).toBe(1);
    // reversing and braking counts the same
    const r = {}, er = [];
    for (let i = 0; i < 20; i++) er.push(...trackEvents(r, { speed: -6, accel: 0 }, 0.1));
    er.push(...trackEvents(r, { speed: -5, accel: TRACKS.skid + 1 }, 0.1));
    expect(er).toContain('track_skid');
  });
  it('every tracked vehicle has tracks and an engine, louder and quicker the faster it goes', () => {
    for (const k of ['abrams', 'enemyTank', 'ifv', 'avlb']) {
      expect(OTHER_TRACKS[k]).toBeTruthy();
      expect(OTHER_ENGINES[k]).toBeTruthy();
    }
    expect(OTHER_TRACKS.truck).toBeUndefined();
    expect(otherTrack(0, 0).gain).toBe(0);
    expect(otherTrack(10, 0).gain).toBeGreaterThan(otherTrack(2, 0).gain);
    expect(otherTrack(10, 0).rate).toBeGreaterThan(otherTrack(2, 0).rate);
    expect(otherTrack(0, 0.5).gain).toBeGreaterThan(0); // pivoting
  });
});

describe('the horse-drawn and the recon overhead', () => {
  it('a cart or wagon is heard: a horse standing or its hooves going, and its wheels creaking', () => {
    for (const k of ['horsecart', 'wagon']) {
      expect(OTHER_ENGINES[k].idle).toBe('horse_idle');
      expect(OTHER_ENGINES[k].drive).toBe('hooves');
      expect(OTHER_TRACKS[k]).toBe('cart_creak');
    }
    // the creak follows a cart's own pace (top speed 5.5 m/s): clear at a walk, quicker at a trot
    const walk = otherTrack(1.5, 0, 5.5), trot = otherTrack(5, 0, 5.5);
    expect(walk.gain).toBeGreaterThan(0.3);
    expect(trot.gain).toBeGreaterThan(walk.gain);
    expect(trot.rate).toBeGreaterThan(walk.rate);
    expect(otherTrack(0, 0, 5.5).gain).toBe(0);
  });
});
