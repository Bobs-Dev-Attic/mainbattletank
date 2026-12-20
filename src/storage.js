// Settings and records, kept in localStorage.
const KEY = 'mbt.settings.v1';
const REC = 'mbt.records.v1';

export const DEFAULTS = {
  stickMode: 'fixed', // 'fixed': the stick stays put; 'floating': it centres under the thumb
  invert: false, // stick up = aim up (unless inverted)
  sensitivity: 1, // dragging to aim or look
  difficulty: 'normal', // 'easy' | 'normal' | 'hard': damage taken, the loader's speed
  fcs: 'auto', // 'auto': the laser ranges as you aim and when you fire; 'manual': press LASE
  markers: true, // brackets on spotted enemies
  minimap: true, // the round map on the HUD
  cinematics: true, // the opening fly-over and the kill cam
  quality: 'medium',
  volume: 0.8,
  haptics: true,
  autoUpdate: true, // download new builds in the background and offer to install
  season: 'briefed', // the time of year: 'briefed' (the theatre's own), 'spring', 'summer', 'autumn', 'winter'
  timeOfDay: 'briefed', // the hour a mission starts: 'briefed' (one to suit it, a little different each time), 'dawn', 'morning', 'noon', 'afternoon', 'dusk', 'night'
  conditions: 'briefed', // the weather and the light: 'briefed' (the mission's own), 'clear', 'duststorm', 'sandstorm', 'fog', 'night'
};

let cache = null;

export function settings() {
  if (cache) return cache;
  let s;
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { s = {}; }
  cache = { ...DEFAULTS, ...s };
  return cache;
}

export function saveSettings(patch) {
  cache = { ...settings(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage full or blocked */ }
  return cache;
}

export function records() {
  try { return JSON.parse(localStorage.getItem(REC) || '{}'); } catch { return {}; }
}

const WON = 'mbt.won.v1';
/** The missions won at least once (a campaign's next mission opens when the one before is won). */
export function won() {
  try { return new Set(JSON.parse(localStorage.getItem(WON) || '[]')); } catch { return new Set(); }
}
export function markWon(mission) {
  const w = won();
  if (w.has(mission)) return;
  w.add(mission);
  try { localStorage.setItem(WON, JSON.stringify([...w])); } catch { /* ignore */ }
}

/** Record a mission score; returns true if it beats the best. */
export function recordScore(mission, score) {
  const r = records();
  const best = r[mission] || 0;
  if (score > best) {
    r[mission] = score;
    try { localStorage.setItem(REC, JSON.stringify(r)); } catch { /* ignore */ }
    return true;
  }
  return false;
}
