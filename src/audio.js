// Sound, with WebAudio. Every sound listed in sounds.js plays a recording from public/sfx/ when
// one is there (made in ComfyUI: docs/SOUNDS.md), and otherwise a placeholder synthesized here,
// so the game is complete without any files. Loops (the turbine, the tracks, the turret drive,
// the wind, the crew compartment's hum) run all the time and are mixed by the tank's state;
// one-shots are placed in the world: they fall off with distance, lose their top end far away,
// and arrive late (sound travels 343 m/s, so a distant tank's shot is seen before it's heard).
import { SOUNDS, recordingsFor } from './sounds.js';
import { engineLayers, engineEvents, loudness, pedalMix } from './enginesound.js';
import { trackLayers, trackEvents, OTHER_TRACKS, otherTrack } from './tracksound.js';

/* global __SFX_FILES__ */
const FILES = typeof __SFX_FILES__ !== 'undefined' ? __SFX_FILES__ : [];
const RECS = recordingsFor(FILES);

let ctx = null, master = null, volume = 0.8;
const synth = {}; // id → AudioBuffer (placeholder)
const recs = {}; // id → [AudioBuffer] (recordings, once decoded)
const loops = {}; // id → { src, gain, filt, buf }
const lis = { x: 0, y: 0, z: 0, inside: false };
const META = Object.fromEntries(SOUNDS.map((s) => [s.id, s]));

// ---- placeholder synthesis ---------------------------------------------------------------------
function render(sec, fn, ch = 1) {
  const n = Math.floor(ctx.sampleRate * sec);
  const b = ctx.createBuffer(ch, n, ctx.sampleRate);
  for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = fn(i / ctx.sampleRate, i, c); }
  return b;
}
const TAU = Math.PI * 2;
const noise = () => Math.random() * 2 - 1;

function makeSynth() {
  const sr = ctx.sampleRate;
  // loops: frequencies are whole cycles of the buffer's length, so they loop without a click
  const L = 2;
  const cyc = (f) => Math.round(f * L) / L;
  let a = 0, b = 0, c2 = 0;
  synth.turbine_idle = render(L, (t) => {
    a = a * 0.995 + noise() * 0.005; b = b * 0.9 + noise() * 0.1;
    return Math.sin(TAU * cyc(1950) * t) * 0.07 + Math.sin(TAU * cyc(3900) * t) * 0.025 + Math.sin(TAU * cyc(55) * t) * 0.18 + a * 2.6 + b * 0.08;
  });
  a = 0; b = 0;
  synth.turbine_drive = render(L, (t) => {
    a = a * 0.99 + noise() * 0.01; b = b * 0.75 + noise() * 0.25; c2 = c2 * 0.97 + noise() * 0.03;
    return Math.sin(TAU * cyc(2300) * t) * 0.06 + Math.sin(TAU * cyc(4600) * t) * 0.02 + Math.sin(TAU * cyc(72) * t + Math.sin(TAU * 3 * t)) * 0.22 + a * 2.2 + b * 0.16 + c2 * 1.1;
  });
  // the tracks: a link striking the sprocket 12 times a second, with ring and grit
  a = 0;
  synth.tracks = render(1, (t) => {
    const ph = (t * 12) % 1;
    a = a * 0.8 + noise() * 0.2;
    const clank = Math.exp(-ph * 30) * (Math.sin(TAU * 820 * ph) * 0.5 + Math.sin(TAU * 1340 * ph) * 0.3 + noise() * 0.5);
    const squeal = Math.sin(TAU * 2600 * t + Math.sin(TAU * 4 * t) * 2) * 0.03;
    return clank * 0.6 + a * 0.35 + squeal;
  });
  // the tracks' other layers: the clank's rate (links a second) and colour vary; looped over 1 s, so
  // whole numbers of strikes a second loop cleanly
  const trackLoop = (rate, ring, grit, squeal, irregular = 0) => {
    let n = 0, j = 0;
    return render(1, (t) => {
      const ph = (t * rate) % 1;
      if (ph < 1 / (rate * 40) && irregular) j = Math.random() * irregular;
      n = n * 0.8 + noise() * 0.2;
      const u = Math.max(0, ph - j);
      const clank = Math.exp(-u * 26) * (Math.sin(TAU * ring * u) * 0.5 + Math.sin(TAU * ring * 1.63 * u) * 0.3 + noise() * 0.5);
      return clank * 0.6 + n * grit + Math.sin(TAU * squeal * t + Math.sin(TAU * 3 * t) * 3) * 0.03;
    });
  };
  synth.tracks_crawl = trackLoop(4, 640, 0.15, 1900, 0.15);
  synth.tracks_fast = trackLoop(24, 900, 0.55, 3000);
  synth.tracks_hard = trackLoop(14, 1250, 0.25, 0);
  a = 0; b = 0;
  synth.tracks_soft = render(1, (t) => { a = a * 0.96 + noise() * 0.04; b = b * 0.6 + noise() * 0.4; const ph = (t * 12) % 1; return a * 2.2 + b * 0.12 * (0.6 + 0.4 * Math.sin(TAU * 3 * t)) + Math.exp(-ph * 18) * Math.sin(TAU * 180 * ph) * 0.25; });
  a = 0;
  synth.tracks_pivot = render(L, (t) => { a = a * 0.85 + noise() * 0.15; return Math.sin(TAU * cyc(1700) * t + Math.sin(TAU * cyc(5) * t) * 6) * 0.08 * (0.6 + 0.4 * Math.sin(TAU * cyc(1.5) * t)) + a * 0.6 + Math.sin(TAU * cyc(90) * t) * 0.12; });
  synth.track_loose = render(L, (t) => { const ph = (t * 3) % 1, slap = Math.exp(-ph * 14) * (noise() * 0.6 + Math.sin(TAU * 260 * ph) * 0.4); return slap * 0.8 + noise() * 0.04 + Math.sin(TAU * cyc(45) * t) * 0.06 * (1 - ph); });
  synth.track_slack = render(1.5, (t) => clang0(t, 170, 310, 9) * 0.9 + (t > 0.22 ? clang0(t - 0.22, 520, 860, 22) * 0.35 : 0) + (t > 0.35 ? clang0(t - 0.35, 610, 990, 26) * 0.25 : 0));
  a = 0;
  synth.track_skid = render(2.5, (t) => { a = a * 0.7 + noise() * 0.3; const k = Math.min(1, t * 20) * Math.max(0, 1 - t / 2.1); return (a * 0.7 + Math.sin(TAU * (1300 - 400 * t) * t) * 0.08) * k + (t > 2 ? clang0(t - 2, 140, 260, 10) * 0.7 : 0); });
  synth.heavy_tracks = trackLoop(10, 620, 0.35, 2400);
  synth.light_tracks = trackLoop(16, 1100, 0.3, 3400);
  // the horse-drawn: hooves at a walk (four beats a stride, the stride about 1 s), a horse at rest
  // (a snort and a stamp in it), the snort as it starts off; a cart's creaking wooden wheels
  synth.hooves = render(L, (t) => {
    let v = 0;
    for (const [o, f] of [[0, 900], [0.27, 760], [0.5, 950], [0.77, 820]]) { const u = (t - o + 2) % 1; v += Math.exp(-u * 45) * (Math.sin(TAU * f * u) * 0.5 + noise() * 0.45); }
    return v * 0.55 + Math.sin(TAU * cyc(3200) * t) * 0.01 * Math.max(0, Math.sin(TAU * 2 * t));
  });
  a = 0;
  synth.horse_idle = render(L * 2, (t) => {
    a = a * 0.97 + noise() * 0.03;
    const sn = t > 1.4 && t < 1.9 ? noise() * 0.3 * Math.sin(Math.PI * (t - 1.4) / 0.5) : 0;
    const st = t > 3.1 ? Math.exp(-(t - 3.1) * 30) * (Math.sin(TAU * 700 * (t - 3.1)) * 0.4 + noise() * 0.4) : 0;
    const jingle = t > 2.2 && t < 2.6 ? Math.sin(TAU * 4200 * t) * 0.04 * Math.exp(-(t - 2.2) * 8) : 0;
    return a * 0.8 * (0.6 + 0.4 * Math.sin(TAU * 0.25 * t)) + sn + st + jingle;
  });
  a = 0;
  synth.horse_snort = render(1.5, (t) => { a = a * 0.6 + noise() * 0.4; return a * 0.6 * Math.sin(Math.PI * Math.min(1, t / 0.6)) * (t < 0.6 ? 1 : 0) + (t > 0.7 ? Math.sin(TAU * 3900 * t) * 0.04 * Math.exp(-(t - 0.7) * 6) : 0); });
  a = 0;
  synth.cart_creak = render(L, (t) => {
    a = a * 0.9 + noise() * 0.1;
    const ph = (t * 1.5) % 1, creak = Math.exp(-((ph - 0.3) ** 2) * 60) * Math.sin(TAU * (380 + 140 * ph) * t + Math.sin(TAU * 31 * t) * 2) * 0.18;
    const rp = (t * 7) % 1, rattle = Math.exp(-rp * 40) * noise() * 0.25;
    return creak + rattle + a * 0.25;
  });
  // the recon overhead: a quadcopter's four propellers beating against each other, a spotter
  // plane's distant drone
  synth.drone_buzz = render(L, (t) => Math.sin(TAU * cyc(186) * t) * 0.1 + Math.sin(TAU * cyc(191) * t) * 0.1 + Math.sin(TAU * cyc(372) * t) * 0.06 + Math.sin(TAU * cyc(381) * t) * 0.05 + noise() * 0.03);
  a = 0;
  synth.spotter_plane = render(L, (t) => { a = a * 0.95 + noise() * 0.05; const ph = (t * cyc(42)) % 1; return Math.exp(-ph * 6) * Math.sin(TAU * cyc(84) * t) * 0.2 * (0.8 + 0.2 * Math.sin(TAU * 0.5 * t)) + a * 0.8; });
  // a bicycle: the chain's fine whirr and the pedal stroke's pulse; the freewheel's pawls ticking
  a = 0;
  synth.bike_chain = render(L, (t) => { a = a * 0.7 + noise() * 0.3; const ph = (t * cyc(1.5)) % 1; return a * 0.12 * (0.7 + 0.3 * Math.sin(TAU * cyc(3) * t)) + Math.sin(TAU * cyc(1400) * t) * 0.015 + Math.exp(-ph * 30) * noise() * 0.08; });
  synth.bike_freewheel = render(1, (t) => { const ph = (t * 24) % 1; return Math.exp(-ph * 60) * (Math.sin(TAU * 3800 * ph) * 0.35 + noise() * 0.25); });
  // footsteps: a heel strike's thump (body, Hz; how quickly it dies) and the ground's grit after it
  const step = (sec, body, die, grit, gritDie, extra = () => 0) => { let n = 0; return render(sec, (t) => { n = n * 0.6 + noise() * 0.4; return Math.sin(TAU * body * t) * Math.exp(-t * die) * 0.5 + n * grit * Math.exp(-t * gritDie) + extra(t); }); };
  synth.step_hard = step(0.5, 180, 60, 0.6, 45);
  synth.step_dirt = step(0.5, 110, 40, 0.35, 25);
  synth.step_sand = step(0.5, 90, 30, 0.3, 12);
  synth.step_gravel = step(0.5, 140, 50, 0.3, 10, (t) => (Math.random() < 0.004 * Math.exp(-t * 8) ? noise() * 0.8 : 0));
  synth.step_mud = step(0.7, 70, 18, 0.15, 6, (t) => Math.sin(TAU * (260 - 120 * t) * t) * 0.12 * Math.exp(-((t - 0.3) ** 2) * 80));
  synth.step_snow = step(0.6, 120, 35, 0.4, 9, (t) => Math.sin(TAU * 1600 * t) * 0.03 * Math.exp(-t * 12));
  synth.step_water = step(0.7, 90, 25, 0.5, 5);
  synth.step_floor = step(0.5, 210, 35, 0.2, 40, (t) => Math.sin(TAU * 420 * t) * 0.15 * Math.exp(-t * 30));
  a = 0;
  synth.crawl_rustle = render(0.8, (t) => { a = a * 0.5 + noise() * 0.5; return a * 0.3 * Math.sin(Math.PI * t / 0.8); });
  synth.kit_rattle = render(0.6, (t) => { let v = 0; for (const [o, f] of [[0.02, 2300], [0.09, 3100], [0.15, 1800], [0.24, 2700]]) { const u = t - o; if (u > 0) v += Math.sin(TAU * f * u) * Math.exp(-u * 70) * 0.25 + noise() * Math.exp(-u * 120) * 0.2; } return v; });
  synth.dog_growl = render(1.5, (t) => { a = a * 0.9 + noise() * 0.1; return (Math.sign(Math.sin(TAU * (88 + Math.sin(t * 23) * 9) * t)) * 0.18 + a * 1.4) * (0.6 + 0.4 * Math.sin(t * 17)) * Math.min(1, t * 5, (1.5 - t) * 5); });
  synth.dog_whine = render(1.2, (t) => { const w = (u) => (u > 0 && u < 0.45 ? Math.sin(TAU * (1100 + Math.sin(u * 14) * 180) * u) * 0.28 * Math.sin(Math.PI * u / 0.45) : 0); return w(t) + w(t - 0.6) * 0.8; });
  synth.dog_howl = render(3, (t) => Math.sin(TAU * (520 + 180 * Math.sin(Math.PI * t / 3) + Math.sin(t * 30) * 8) * t) * 0.3 * Math.sin(Math.PI * t / 3));
  synth.dog_pack = render(2.5, (t) => { let v = 0; for (const [o, f] of [[0, 520], [0.13, 640], [0.3, 470], [0.45, 600], [0.7, 540], [0.86, 680], [1.1, 500], [1.32, 620], [1.6, 560], [1.85, 650]]) { const u = t - o; if (u > 0 && u < 0.15) v += (Math.sin(TAU * (f - u * 900) * u) * 0.35 + noise() * 0.15) * Math.sin(Math.PI * u / 0.15); } return v; });
  synth.herd_hooves = render(2.5, (t) => { let v = 0; for (let k = 0; k < 24; k++) { const u = t - k * 0.1 - (k % 3) * 0.031; if (u > 0) v += Math.exp(-u * 40) * (Math.sin(TAU * 140 * u) * 0.4 + noise() * 0.3); } return v * 0.6 * Math.sin(Math.PI * t / 2.5); });
  synth.stock_bell = render(1.2, (t) => (Math.sin(TAU * 820 * t) * 0.3 + Math.sin(TAU * 1370 * t) * 0.18 + Math.sin(TAU * 2210 * t) * 0.1 + noise() * 0.2 * Math.exp(-t * 80)) * Math.exp(-t * 6));
  synth.boar_squeal = render(1, (t) => (t < 0.8 ? (Math.sign(Math.sin(TAU * (1500 - t * 600 + Math.sin(t * 50) * 80) * t)) * 0.2 + noise() * 0.1) * Math.sin(Math.PI * t / 0.8) : 0));
  synth.bird_alarm = render(1.5, (t) => { let v = 0; for (let k = 0; k < 14; k++) { const u = t - k * 0.09 - (k % 2) * 0.03; if (u > 0 && u < 0.05) v += Math.sin(TAU * (3400 + (k % 4) * 350 - u * 8000) * u) * 0.25 * Math.sin(Math.PI * u / 0.05); } return v + noise() * 0.06 * Math.exp(-t * 3); });
  synth.crickets = render(L, (t) => { let v = 0; for (const [f, r, o, g] of [[4400, 3, 0, 0.18], [4700, 2.5, 0.13, 0.1], [4150, 3.5, 0.29, 0.06]]) { const ph = (t * cyc(r) + o) % 1; if (ph < 0.18) v += Math.sin(TAU * cyc(f) * t) * g * (Math.sin(TAU * cyc(60) * t) > 0 ? 1 : 0.2); } return v; });
  synth.dawn_chorus = render(L, (t) => { let v = 0; for (const [f, r, o, g] of [[2400, 1, 0, 0.12], [3300, 1.5, 0.37, 0.1], [1800, 0.75, 0.6, 0.12], [4100, 2, 0.2, 0.06], [2900, 1.25, 0.81, 0.08]]) { const ph = (t * cyc(r) + o) % 1; if (ph < 0.25) v += Math.sin(TAU * cyc(f) * t + Math.sin(TAU * cyc(23) * t) * 4) * g * Math.sin(Math.PI * ph / 0.25); } return v; });
  synth.cicadas = render(L, (t) => (Math.sin(TAU * cyc(4800) * t) * 0.12 + noise() * 0.1) * (0.5 + 0.5 * Math.sin(TAU * cyc(190) * t)) * (0.75 + 0.25 * Math.sin(TAU * cyc(1.5) * t)));
  b = 0;
  synth.meadow_insects = render(L, (t) => { b = b * 0.98 + noise() * 0.02; const tick = ((t * cyc(7)) % 1) < 0.03 ? noise() * 0.12 : 0; return Math.sin(TAU * cyc(230) * t + Math.sin(TAU * cyc(3) * t) * 2) * 0.05 + b * 0.5 + tick; });
  synth.insect_flyby = render(1.5, (t) => { const near = Math.exp(-(((t - 0.7) / 0.35) ** 2)); return (Math.sign(Math.sin(TAU * (190 + (0.7 - t) * 60) * t)) * 0.18 + noise() * 0.05) * near; });
  synth.buzzard_mew = render(2, (t) => (t < 1.4 ? Math.sin(TAU * (2600 - t * 900) * t) * 0.25 * Math.sin(Math.PI * t / 1.4) * (0.8 + 0.2 * Math.sin(t * 60)) : 0));
  synth.eagle_cry = render(2, (t) => { let v = 0; for (let k = 0; k < 4; k++) { const u = t - k * 0.32; if (u > 0 && u < 0.18) v += Math.sin(TAU * (2300 + u * 2500) * u) * 0.25 * Math.sin(Math.PI * u / 0.18); } return v; });
  synth.falcon_cry = render(1.5, (t) => { let v = 0; for (let k = 0; k < 6; k++) { const u = t - k * 0.16; if (u > 0 && u < 0.09) v += (Math.sign(Math.sin(TAU * 2100 * u)) * 0.15 + noise() * 0.08) * Math.sin(Math.PI * u / 0.09); } return v; });
  synth.kite_call = render(2, (t) => (t < 1.5 ? Math.sin(TAU * (3000 - t * 700 + Math.sin(t * 70) * 250) * t) * 0.22 * Math.sin(Math.PI * t / 1.5) : 0));
  // the everyday birds (songbirds.js): a note u s into it, f0 sliding to f1 over d s
  const note = (u, f0, f1, d, g) => (u > 0 && u < d ? Math.sin(TAU * (f0 + (f1 - f0) * u / d / 2) * u) * g * Math.sin(Math.PI * u / d) : 0);
  synth.blackbird_song = render(2.5, (t) => { let v = 0; for (const [o, f, e, d] of [[0.1, 1700, 2100, 0.18], [0.32, 2200, 1900, 0.14], [0.5, 1500, 1600, 0.25], [0.8, 2400, 2800, 0.1], [0.95, 2600, 3400, 0.08]]) v += note(t - o, f + Math.sin(t * 40) * 40, e, d, 0.25); return v; });
  synth.cuckoo_call = render(1.5, (t) => note(t - 0.1, 680, 670, 0.22, 0.35) + note(t - 0.42, 560, 540, 0.36, 0.35));
  synth.woodpecker_drum = render(1.5, (t) => { const k = Math.floor(t * 18), u = t - k / 18; return k < 18 ? (Math.sin(TAU * 900 * u) * 0.5 + noise() * 0.3) * Math.exp(-u * 160) * (1 - k / 22) : 0; });
  synth.lark_song = render(3, (t) => (t < 2.8 ? Math.sin(TAU * (3600 + Math.sin(t * 47) * 500 + Math.sin(t * 13) * 300) * t) * 0.18 * (0.5 + 0.5 * Math.sign(Math.sin(t * 60))) * Math.min(1, t * 5, (2.8 - t) * 5) : 0));
  synth.partridge_call = render(2, (t) => { let v = 0; for (let k = 0; k < 6; k++) { const u = t - k * 0.26; if (u > 0 && u < 0.12) v += Math.sign(Math.sin(TAU * (1100 - u * 1800) * u)) * 0.14 * Math.sin(Math.PI * u / 0.12); } return v; });
  synth.dove_coo = render(2.5, (t) => note(t - 0.1, 470, 460, 0.3, 0.3) + note(t - 0.55, 520, 480, 0.55, 0.32) + note(t - 1.25, 450, 430, 0.35, 0.28));
  synth.pigeon_coo = render(2, (t) => (t < 1.6 ? Math.sin(TAU * (330 + Math.sin(t * 9) * 25) * t) * 0.3 * (0.6 + 0.4 * Math.sin(t * 38)) * Math.sin(Math.PI * t / 1.6) : 0));
  synth.sparrow_chatter = render(2, (t) => { let v = 0; for (let k = 0; k < 16; k++) { const o = k * 0.12 + (k % 3) * 0.02; v += note(t - o, 3200 + (k * 397) % 900, 3600 + (k * 211) % 700, 0.05, 0.18); } return v; });
  synth.bulbul_song = render(2, (t) => { let v = 0; for (const [o, f, e] of [[0.1, 1900, 2300], [0.25, 2300, 2000], [0.4, 2100, 2600], [0.62, 1800, 2100]]) v += note(t - o, f, e, 0.13, 0.26); return v; });
  synth.gull_cry = render(2, (t) => { let v = 0; for (let k = 0; k < 3; k++) { const u = t - 0.1 - k * 0.45; if (u > 0 && u < 0.32) v += (Math.sin(TAU * (1700 - u * 1800) * u) + 0.4 * Math.sin(2 * TAU * (1700 - u * 1800) * u)) * 0.2 * Math.sin(Math.PI * u / 0.32); } return v; });
  synth.pigeon_flush = render(2, (t) => { const k = Math.floor(t * 14), u = t - k / 14; return noise() * 0.45 * Math.exp(-u * 40) * Math.exp(-t * 1.6) + noise() * 0.05 * Math.exp(-t * 2); });
  a = 0;
  synth.raptor_stoop = render(1.5, (t) => { a = a * 0.8 + noise() * 0.2; return a * 1.6 * Math.sin(Math.PI * t / 1.5) ** 2; });
  synth.frogs = render(L, (t) => { let v = 0; for (const [r, o, f, g] of [[1.5, 0, 300, 0.2], [2, 0.31, 420, 0.14], [1, 0.62, 250, 0.16], [2.5, 0.17, 520, 0.08]]) { const ph = (t * cyc(r) + o) % 1; if (ph < 0.12) v += Math.sign(Math.sin(TAU * cyc(f) * t)) * g * Math.sin(Math.PI * ph / 0.12) * (Math.sin(TAU * cyc(40) * t) > -0.3 ? 1 : 0.3); } return v * 0.7; });
  synth.frog_plop = render(0.5, (t) => Math.sin(TAU * (900 - t * 1800) * t) * 0.4 * Math.exp(-t * 18) + noise() * 0.15 * Math.exp(-t * 30));
  synth.snake_hiss = render(1.4, (t) => noise() * 0.4 * Math.min(1, t * 10) * Math.min(1, (1.4 - t) * 3));
  synth.viper_rasp = render(1.5, (t) => noise() * 0.35 * (0.4 + 0.6 * Math.max(0, Math.sin(TAU * 14 * t))) * Math.min(1, t * 8, (1.5 - t) * 4));
  a = 0;
  synth.snake_slither = render(1.4, (t) => { a = a * 0.7 + noise() * 0.3; return a * 0.3 * (0.6 + 0.4 * Math.sin(TAU * 3 * t)) * Math.sin(Math.PI * t / 1.4); });
  synth.lizard_scurry = render(0.8, (t) => { let v = 0; for (let k = 0; k < 12; k++) { const u = t - k * 0.05 - (k % 3) * 0.012; if (u > 0) v += noise() * 0.35 * Math.exp(-u * 160); } return v * (t < 0.65 ? 1 : (0.8 - t) / 0.15); });
  synth.lizard_hiss = render(1.2, (t) => noise() * 0.35 * Math.min(1, t * 12) * Math.max(0, 1 - t / 0.9) + (t > 0.5 ? noise() * 0.5 * Math.exp(-(t - 0.5) * 60) : 0));
  synth.gecko_chirp = render(1.2, (t) => { let v = 0; for (let k = 0; k < 6; k++) { const u = t - k * 0.13; if (u > 0 && u < 0.03) v += Math.sin(TAU * 3200 * u) * 0.3 * Math.sin(Math.PI * u / 0.03); } return v; });
  synth.scorpion_hiss = render(0.8, (t) => noise() * 0.25 * (0.5 + 0.5 * Math.sign(Math.sin(TAU * 40 * t))) * Math.sin(Math.PI * t / 0.8));
  synth.scorpion_scuttle = render(1, (t) => { let v = 0; for (let k = 0; k < 20; k++) { const u = t - k * 0.045; if (u > 0) v += noise() * 0.2 * Math.exp(-u * 300); } return v; });
  synth.bat_flutter = render(0.8, (t) => noise() * 0.3 * (0.5 + 0.5 * Math.sin(TAU * 22 * t)) * Math.sin(Math.PI * t / 0.8) ** 2);
  synth.bat_squeak = render(0.6, (t) => { let v = 0; for (let k = 0; k < 3; k++) { const u = t - k * 0.12; if (u > 0 && u < 0.05) v += Math.sin(TAU * (7000 - u * 40000) * u) * 0.18 * Math.sin(Math.PI * u / 0.05); } return v; });
  synth.owl_hoot = render(3, (t) => { const n = (u, d) => (u > 0 && u < d ? Math.sin(Math.PI * u / d) : 0); const e = n(t, 0.45) + n(t - 0.9, 0.15) * 0.6 + n(t - 1.2, 1.4) * (1 + 0.3 * Math.sin(t * 40)); return Math.sin(TAU * (420 - (t > 1.2 ? (t - 1.2) * 30 : 0)) * t) * 0.3 * e; });
  synth.eagle_owl_hoot = render(2.5, (t) => { const n = (u, d) => (u > 0 && u < d ? Math.sin(Math.PI * u / d) : 0); return Math.sin(TAU * 180 * t) * 0.4 * (n(t, 0.35) + n(t - 0.55, 0.6) * 0.8); });
  synth.owl_screech = render(2, (t) => (noise() * 0.5 + Math.sin(TAU * 2600 * t) * 0.15) * 0.4 * Math.sin(Math.PI * Math.min(1, t / 1.6)) * (t < 1.6 ? 1 : 0));
  synth.chinook_rotor = render(4, (t) => { a = a * 0.9 + noise() * 0.1; const p1 = (t * 3.6) % 1, p2 = (t * 3.6 + 0.43) % 1; return a * 2.6 * (Math.exp(-p1 * 6) + Math.exp(-p2 * 6) * 0.8) + Math.sin(TAU * 520 * t) * 0.02 + a * 0.4; });
  synth.winch = render(3, (t) => { b = b * 0.95 + noise() * 0.05; return Math.sin(TAU * (90 + t * 30) * t) * 0.12 * Math.min(1, t * 3) * (1 - t / 3) + (t > 1.2 && t < 1.3 ? noise() * 0.5 : 0) + b * 0.3; });
  synth.sling_release = render(1.5, (t) => Math.sin(TAU * 1400 * t) * 0.4 * Math.exp(-t * 40) + (t > 0.25 ? noise() * 0.35 * Math.exp(-(t - 0.25) * 10) : 0));
  synth.ammo_crate = render(1.5, (t) => (t < 0.05 ? Math.sin(TAU * 2200 * t) * 0.4 : 0) + (t > 0.4 && t < 0.9 ? noise() * 0.12 : 0) + (t > 0.9 ? noise() * 0.5 * Math.exp(-(t - 0.9) * 25) : 0));
  synth.shell_stow = render(1.2, (t) => noise() * 0.15 * (t < 0.5 ? t * 2 : 0) + (t > 0.5 ? Math.sin(TAU * 310 * t) * 0.45 * Math.exp(-(t - 0.5) * 14) + noise() * 0.3 * Math.exp(-(t - 0.5) * 40) : 0));
  synth.hatch_close = render(1, (t) => noise() * 0.06 * (t < 0.3 ? 1 : 0) + (t > 0.3 ? Math.sin(TAU * 420 * t) * 0.5 * Math.exp(-(t - 0.3) * 9) + noise() * 0.4 * Math.exp(-(t - 0.3) * 50) : 0));
  // 0.125.0: horses and camels
  synth.horse_neigh = render(2, (t) => { const f = 520 + Math.sin(t * 4.5) * 160 - t * 120 + Math.sin(t * 70) * 40 * Math.min(1, t); return (Math.sin(TAU * f * t) * 0.22 + Math.sin(TAU * 2 * f * t) * 0.08 + noise() * 0.04) * Math.sin(Math.PI * Math.min(1, t / 1.7)) * (t < 1.7 ? 1 : 0); });
  synth.horse_nicker = render(1.2, (t) => Math.sin(TAU * 110 * t) * 0.25 * Math.max(0, Math.sin(TAU * 14 * t)) * Math.sin(Math.PI * Math.min(1, t / 0.9)) * (t < 0.9 ? 1 : 0));
  synth.horse_blow = render(1.2, (t) => noise() * 0.3 * (0.5 + 0.5 * Math.sign(Math.sin(TAU * 28 * t))) * Math.sin(Math.PI * Math.min(1, t / 1)) * (t < 1 ? 1 : 0));
  synth.horse_harness = render(1.5, (t) => { let v = 0; for (let k = 0; k < 6; k++) { const u = t - k * 0.09 - (k > 2 ? 0.25 : 0); if (u > 0) v += Math.sin(TAU * (2800 + k * 310) * u) * 0.12 * Math.exp(-u * 30); } return v + (t > 1 && t < 1.06 ? noise() * 0.4 : 0); });
  synth.horse_scream = render(2, (t) => { const f = 900 + Math.sin(t * 9) * 250 - t * 200; return (Math.sin(TAU * f * t) * 0.2 + noise() * 0.12) * Math.sin(Math.PI * Math.min(1, t / 1.4)) * (t < 1.4 ? 1 : 0) + (t > 1.2 ? noise() * 0.2 * Math.max(0, Math.sin(t * 40)) * Math.exp(-(t - 1.2) * 4) : 0); });
  synth.horse_dying = render(2.5, (t) => (t < 1.3 ? (Math.sin(TAU * (800 - t * 450) * t) * 0.2 + noise() * 0.1) * Math.sin(Math.PI * t / 1.3) : 0) + (t > 1.5 ? Math.sin(TAU * 60 * t) * 0.5 * Math.exp(-(t - 1.5) * 8) + noise() * 0.3 * Math.exp(-(t - 1.5) * 6) : 0));
  synth.camel_grumble = render(2, (t) => (Math.sign(Math.sin(TAU * (75 + Math.sin(t * 6) * 15) * t)) * 0.12 + noise() * 0.06) * (0.5 + 0.5 * Math.sin(TAU * 7 * t)) * Math.sin(Math.PI * t / 2));
  synth.camel_chew = render(2.5, (t) => { const ph = (t * 1.6) % 1; return noise() * 0.18 * Math.exp(-ph * 10) + noise() * 0.05 * Math.exp(-((ph - 0.5) ** 2) * 80); });
  synth.camel_snort = render(1, (t) => noise() * 0.6 * Math.exp(-t * 9) + (t > 0.3 && t < 0.6 ? Math.sin(TAU * 90 * t) * 0.15 : 0));
  synth.camel_bellow = render(2.5, (t) => (Math.sign(Math.sin(TAU * (130 + Math.sin(t * 3) * 40) * t)) * 0.18 + noise() * 0.1 * Math.max(0, Math.sin(t * 30))) * Math.sin(Math.PI * Math.min(1, t / 2.2)) * (t < 2.2 ? 1 : 0));
  synth.camel_run = render(3, (t) => { let v = 0; for (let k = 0; k < 10; k++) { const u = t - k * 0.3 - (k % 2) * 0.08; if (u > 0) v += (Math.sin(TAU * 55 * u) * 0.35 + noise() * 0.12) * Math.exp(-u * 22); } return v; });
  // goats and sheep: the bleat (a buzzy wavering tone) pitched up for the young, roughened for fright
  const bleatTone = (u, len, f, buzz, wob) => (u > 0 && u < len ? ((buzz ? Math.sign(Math.sin(TAU * (f + Math.sin(u * wob) * f * 0.1) * u)) * 0.2 : Math.sin(TAU * (f + Math.sin(u * wob) * f * 0.1) * u) * 0.3) + noise() * 0.05) * Math.sin(Math.PI * u / len) : 0);
  synth.goat_kid = render(1, (t) => bleatTone(t, 0.45, 700, true, 60) + bleatTone(t - 0.5, 0.35, 650, true, 60) * 0.7);
  synth.goat_snort = render(0.8, (t) => noise() * 0.7 * Math.exp(-t * 14));
  synth.goat_scream = render(1.5, (t) => bleatTone(t, 1.1, 520, true, 30) * 1.4 + noise() * 0.12 * Math.max(0, Math.sin(t * 50)) * Math.exp(-t * 2));
  synth.goat_dying = render(1.8, (t) => bleatTone(t, 0.9, 460 - t * 150, true, 45) + (t > 1.2 && t < 1.4 ? noise() * 0.3 * Math.exp(-(t - 1.2) * 20) : 0));
  synth.sheep_lamb = render(1, (t) => bleatTone(t, 0.5, 560, false, 45) + bleatTone(t - 0.55, 0.4, 520, false, 45) * 0.7);
  synth.sheep_flock = render(3, (t) => { let v = 0; for (let k = 0; k < 7; k++) v += bleatTone(t - k * 0.38 - (k % 3) * 0.11, 0.5, 280 + ((k * 97) % 260), false, 35) * (0.35 + (k % 2) * 0.3); return v; });
  synth.sheep_stamp = render(0.8, (t) => (Math.sin(TAU * 70 * t) * 0.4 + noise() * 0.3) * Math.exp(-t * 30) + (t > 0.25 ? noise() * 0.3 * Math.exp(-(t - 0.25) * 16) : 0));
  synth.sheep_alarm = render(2, (t) => { let v = 0; for (let k = 0; k < 4; k++) v += bleatTone(t - k * 0.42, 0.45, 380 + k * 40, true, 60) * 0.6; for (let k = 0; k < 16; k++) { const u = t - k * 0.12; if (u > 0) v += noise() * 0.18 * Math.exp(-u * 40); } return v; });
  synth.sheep_dying = render(1.8, (t) => bleatTone(t, 1, 330 - t * 100, false, 30) * 0.8 + (t > 1.2 && t < 1.4 ? noise() * 0.25 * Math.exp(-(t - 1.2) * 20) : 0));
  // cattle and donkeys: a moo is a low buzzy tone that rises and sinks; a bray saws between a wheeze in and a honk out
  const mooTone = (u, len, f, amp = 0.25) => (u > 0 && u < len ? (Math.sign(Math.sin(TAU * (f + Math.sin(Math.PI * u / len) * f * 0.25) * u)) * amp + noise() * 0.05) * Math.sin(Math.PI * u / len) : 0);
  const brayTone = (u, cyc, hi) => { if (u < 0 || u > cyc * 0.9) return 0; const ph = (u % 0.45) / 0.45, inhale = ph < 0.4; return inhale ? noise() * 0.18 * Math.sin(Math.PI * ph / 0.4) : Math.sign(Math.sin(TAU * hi * (1 - (ph - 0.4) * 0.5) * u)) * 0.24 * Math.sin(Math.PI * (ph - 0.4) / 0.6); };
  synth.cow_calf = render(1.2, (t) => mooTone(t, 0.9, 260, 0.22));
  synth.cow_low = render(1.5, (t) => (t < 1.1 ? Math.sin(TAU * (95 + Math.sin(t * 3) * 10) * t) * 0.3 * Math.sin(Math.PI * t / 1.1) : 0));
  synth.cow_chew = render(2.5, (t) => { const ph = (t * 1.3) % 1; return noise() * 0.16 * Math.exp(-ph * 9) + (t < 0.15 ? noise() * 0.3 : 0); });
  synth.cow_snort = render(1, (t) => noise() * 0.65 * Math.exp(-t * 8) + (t > 0.5 ? noise() * 0.15 * Math.exp(-(t - 0.5) * 20) : 0));
  synth.cow_bellow = render(2.5, (t) => mooTone(t, 1.3, 160, 0.3) + mooTone(t - 0.8, 1.2, 140, 0.22) + noise() * 0.12 * Math.max(0, Math.sin(t * 25)));
  synth.cow_dying = render(2.5, (t) => mooTone(t, 1.8, 150 - t * 30, 0.3) + (t > 2 && t < 2.3 ? noise() * 0.35 * Math.exp(-(t - 2) * 15) : 0));
  synth.donkey_bray = render(3, (t) => brayTone(t, 2.8, 420));
  synth.donkey_grunt = render(1.2, (t) => (t < 0.3 ? Math.sign(Math.sin(TAU * 90 * t)) * 0.2 * Math.sin(Math.PI * t / 0.3) : 0) + (t > 0.5 && t < 0.9 ? noise() * 0.2 * Math.sin(Math.PI * (t - 0.5) / 0.4) * (0.5 + 0.5 * Math.sin(t * 160)) : 0));
  synth.donkey_snort = render(1, (t) => noise() * 0.6 * Math.exp(-t * 10) + (t > 0.55 && t < 0.65 ? Math.sin(TAU * 70 * t) * 0.4 : 0));
  synth.donkey_alarm = render(2, (t) => brayTone(t, 1.3, 520) * 1.2 + (() => { let v = 0; for (let k = 0; k < 10; k++) { const u = t - k * 0.18; if (u > 0) v += noise() * 0.15 * Math.exp(-u * 40); } return v; })());
  synth.donkey_dying = render(2, (t) => brayTone(t, 1, 380) + (t > 1 && t < 1.8 ? Math.sign(Math.sin(TAU * 110 * t)) * 0.15 * Math.sin(Math.PI * (t - 1) / 0.8) : 0));
  // dogs: a bark is a short burst of buzz and noise; chickens: a cluck is a tiny pitched click
  const barkTone = (u, f, a = 0.3) => (u > 0 && u < 0.14 ? (Math.sign(Math.sin(TAU * f * u)) * a * 0.6 + noise() * a * 0.5) * Math.sin(Math.PI * u / 0.14) : 0);
  const cluck = (u, f, a = 0.25) => (u > 0 && u < 0.08 ? Math.sin(TAU * f * u) * a * Math.exp(-u * 40) + noise() * a * 0.3 * Math.exp(-u * 80) : 0);
  synth.dog_gnaw = render(2.5, (t) => { const ph = (t * 2.2) % 1; return noise() * 0.18 * Math.exp(-ph * 12) * (0.6 + 0.4 * Math.sin(t * 7)) + (Math.abs(t - 1.3) < 0.02 ? noise() * 0.5 : 0); });
  synth.dog_snarl = render(2, (t) => (t < 1.6 ? (Math.sign(Math.sin(TAU * (110 + Math.sin(t * 40) * 30) * t)) * 0.2 + noise() * 0.15) * (0.4 + 0.6 * Math.abs(Math.sin(t * 9))) : 0) + barkTone(t - 0.9, 900, 0.35));
  synth.dog_chase = render(2.5, (t) => { let v = 0; for (let k = 0; k < 11; k++) v += barkTone(t - k * 0.21 - (k % 2) * 0.04, 480 + (k % 3) * 60, 0.3); return v; });
  synth.dog_dying = render(1.5, (t) => barkTone(t, 1100, 0.4) + (t > 0.2 && t < 1.4 ? Math.sin(TAU * (700 - t * 250) * t) * 0.15 * Math.sin(Math.PI * (t - 0.2) / 1.2) : 0));
  synth.chicken_cluck = render(1.5, (t) => { let v = 0; for (let k = 0; k < 6; k++) v += cluck(t - k * 0.22 - (k % 2) * 0.05, 520 + (k % 3) * 70); return v; });
  synth.chicken_bawk = render(2, (t) => { let v = 0; for (let k = 0; k < 4; k++) v += cluck(t - k * 0.2, 600); const u = t - 0.85; return v + (u > 0 && u < 0.45 ? Math.sign(Math.sin(TAU * (800 + u * 400) * u)) * 0.18 * Math.sin(Math.PI * u / 0.45) : 0); });
  synth.rooster_crow = render(3, (t) => { const seg = (u, len, f0, f1) => (u > 0 && u < len ? Math.sign(Math.sin(TAU * (f0 + (f1 - f0) * u / len) * u)) * 0.2 * Math.sin(Math.PI * u / len) : 0); return seg(t, 0.25, 500, 700) + seg(t - 0.28, 0.2, 650, 650) + seg(t - 0.5, 0.25, 700, 750) + seg(t - 0.78, 1.1, 800, 500); });
  synth.chicken_alert = render(1.2, (t) => { let v = 0; for (let k = 0; k < 6; k++) v += cluck(t - k * 0.12, 380, 0.3); const u = t - 0.8; return v + (u > 0 && u < 0.3 ? Math.sin(TAU * 1100 * u) * 0.15 * Math.sin(Math.PI * u / 0.3) : 0); });
  synth.chicken_squawk = render(2, (t) => { let v = noise() * 0.2 * Math.max(0, Math.sin(t * 45)) * Math.exp(-t * 0.8); for (let k = 0; k < 5; k++) { const u = t - k * 0.33; if (u > 0 && u < 0.25) v += Math.sign(Math.sin(TAU * (900 + Math.sin(u * 80) * 200) * u)) * 0.18 * Math.sin(Math.PI * u / 0.25); } return v; });
  synth.chicken_dying = render(1, (t) => (t < 0.2 ? Math.sign(Math.sin(TAU * 950 * t)) * 0.25 * Math.sin(Math.PI * t / 0.2) : 0) + (t > 0.2 ? noise() * 0.2 * Math.max(0, Math.sin(t * 50)) * Math.exp(-(t - 0.2) * 5) : 0));
  // cats: a miaow is a gliding nasal tone; crowds: many detuned voices with noise
  const miaow = (u, len, f0, f1, a = 0.22) => (u > 0 && u < len ? (Math.sin(TAU * (f0 + (f1 - f0) * Math.sin(Math.PI * u / len)) * u) * a + Math.sign(Math.sin(TAU * f0 * 2 * u)) * a * 0.15) * Math.sin(Math.PI * u / len) : 0);
  const voices = (t, n, f, a, wob = 1) => { let v = 0; for (let k = 0; k < n; k++) { const fk = f * (0.8 + (k * 0.137) % 0.5); v += Math.sign(Math.sin(TAU * (fk + Math.sin(t * (2 + k) * wob) * fk * 0.08) * t + k)) * (0.5 + 0.5 * Math.sin(t * (3 + k * 0.7) + k)); } return (v / n) * a + noise() * a * 0.4; };
  synth.cat_meow = render(1.2, (t) => miaow(t, 0.7, 550, 800));
  synth.cat_mew = render(1, (t) => miaow(t, 0.25, 900, 1200, 0.15) + miaow(t - 0.4, 0.22, 950, 1250, 0.13));
  synth.cat_yowl = render(3, (t) => miaow(t, 2.2, 400 + Math.sin(t * 2) * 120, 700, 0.2) + (t > 2.3 ? noise() * 0.35 * Math.exp(-(t - 2.3) * 6) : 0));
  synth.cat_hiss = render(1, (t) => noise() * 0.4 * (t < 0.5 ? Math.sin(Math.PI * t / 0.5) : 0) + (t > 0.55 ? noise() * 0.12 * Math.max(0, Math.sin(t * 60)) * Math.exp(-(t - 0.55) * 5) : 0));
  synth.cat_dying = render(1.2, (t) => miaow(t, 0.45, 900, 1400, 0.28));
  synth.crowd_roar = render(3, (t) => voices(t, 9, 180, 0.25) * Math.min(1, t / 1.2) * (t > 2.5 ? (3 - t) * 2 : 1));
  synth.crowd_chant = render(4, (t) => { const beat = (t * 2.2) % 2, on = beat < 1.3 && (beat % 0.45) < 0.32; return voices(t, 8, 200, 0.22, 0.3) * (on ? 1 : 0.15) + (beat > 1.4 && beat < 1.47 ? noise() * 0.4 : 0); });
  synth.crowd_jeer = render(2.5, (t) => voices(t, 7, 260, 0.2, 2) * Math.exp(-t * 0.6) + (t > 0.3 && t < 1.2 ? Math.sin(TAU * (2200 + t * 600) * t) * 0.1 : 0));
  synth.crowd_grief = render(4, (t) => voices(t, 5, 420, 0.16, 0.5) * (0.6 + 0.4 * Math.sin(t * 1.5)) + voices(t + 7, 4, 150, 0.12));
  // 0.124.0: crows and vultures; loading the resupply
  synth.crow_alarm = render(1.5, (t) => { let v = 0; for (let k = 0; k < 5; k++) { const u = t - k * 0.19 - (k % 2) * 0.05; if (u > 0 && u < 0.2) v += (Math.sign(Math.sin(TAU * (700 - u * 600 + k * 40) * u)) * 0.18 + noise() * 0.1) * Math.sin(Math.PI * u / 0.2); } return v + noise() * 0.2 * Math.exp(-t * 5); });
  synth.crow_flock = render(4, (t) => { let v = 0; for (let k = 0; k < 8; k++) { const u = t - k * 0.47 - Math.sin(k * 3.1) * 0.15; if (u > 0 && u < 0.28) v += (Math.sign(Math.sin(TAU * (560 - u * 400 + (k % 3) * 60) * u)) * 0.12 + noise() * 0.06) * Math.sin(Math.PI * u / 0.28) * (0.5 + 0.5 * Math.sin(k)); } return v; });
  synth.crow_squabble = render(1.5, (t) => (t < 0.6 ? Math.sign(Math.sin(TAU * (380 + Math.sin(t * 60) * 80) * t)) * 0.12 * Math.sin(Math.PI * t / 0.6) : 0) + (t > 0.7 ? noise() * 0.35 * Math.max(0, Math.sin(t * 50)) * Math.exp(-(t - 0.7) * 4) : 0));
  synth.crow_peck = render(1, (t) => { let v = 0; for (let k = 0; k < 4; k++) { const u = t - k * 0.2; if (u > 0) v += noise() * 0.4 * Math.exp(-u * 120); } return v + noise() * 0.04 * Math.sin(Math.PI * t); });
  synth.vulture_takeoff = render(2, (t) => { let v = 0; for (let k = 0; k < 4; k++) { const u = t - k * 0.42; if (u > 0) v += noise() * 0.6 * Math.exp(-u * 9) * Math.min(1, u * 60); } return v; });
  synth.vulture_land = render(1.5, (t) => noise() * 0.4 * Math.sin(Math.PI * Math.min(1, t / 0.8)) * (t < 0.8 ? 1 : 0) + (t > 0.8 ? Math.sin(TAU * 70 * t) * 0.5 * Math.exp(-(t - 0.8) * 18) + noise() * 0.2 * Math.exp(-(t - 0.8) * 10) : 0));
  synth.vulture_grunt = render(1.2, (t) => Math.sign(Math.sin(TAU * (95 + Math.sin(t * 30) * 15) * t)) * 0.16 * Math.sin(Math.PI * Math.min(1, t / 0.7)) * (t < 0.7 ? 1 : 0) + noise() * 0.12 * Math.exp(-t * 3));
  a = 0;
  synth.vulture_whoosh = render(2, (t) => { a = a * 0.9 + noise() * 0.1; return a * 2.2 * Math.sin(Math.PI * t / 2) ** 2; });
  synth.vulture_squabble = render(2.5, (t) => noise() * 0.4 * Math.max(0, Math.sin(t * 7)) * Math.exp(-t * 0.6) + Math.sin(TAU * (520 + Math.sin(t * 25) * 120) * t) * 0.1 * Math.max(0, Math.sin(t * 5 + 2)) + (t > 1 ? noise() * 0.3 * Math.max(0, Math.sin(t * 45)) * Math.exp(-(t - 1) * 2) : 0));
  synth.crate_latch = render(1, (t) => Math.sin(TAU * 2600 * t) * 0.35 * Math.exp(-t * 60) + (t > 0.25 ? Math.sin(TAU * 2400 * t) * 0.35 * Math.exp(-(t - 0.25) * 60) : 0) + (t > 0.5 ? Math.sin(TAU * (180 + t * 60) * t) * 0.08 * Math.exp(-(t - 0.5) * 5) : 0));
  synth.shell_tube = render(1.2, (t) => (t < 0.06 ? noise() * 0.5 : 0) + (t > 0.2 ? noise() * 0.14 * Math.sin(Math.PI * (t - 0.2)) + Math.sin(TAU * 240 * t) * 0.04 * Math.sin(Math.PI * (t - 0.2)) : 0));
  synth.loader_grunt = render(0.8, (t) => (Math.sin(TAU * 130 * t) * 0.2 + noise() * 0.12) * Math.sin(Math.PI * Math.min(1, t / 0.35)) * (t < 0.35 ? 1 : 0));
  synth.hull_climb = render(1.5, (t) => { let v = 0; for (let k = 0; k < 4; k++) { const u = t - k * 0.3; if (u > 0) v += (Math.sin(TAU * 180 * u) * 0.35 + noise() * 0.2) * Math.exp(-u * 30); } return v; });
  synth.bustle_open = render(1.2, (t) => Math.sin(TAU * (300 + t * 200) * t) * 0.06 * (t < 0.7 ? 1 : 0) + noise() * 0.1 * (t < 0.7 ? t : 0) + (t > 0.75 ? Math.sin(TAU * 260 * t) * 0.4 * Math.exp(-(t - 0.75) * 20) : 0));
  synth.bustle_shut = render(1, (t) => Math.sin(TAU * 230 * t) * 0.5 * Math.exp(-t * 12) + noise() * 0.4 * Math.exp(-t * 40) + (t > 0.3 ? Math.sin(TAU * 1900 * t) * 0.25 * Math.exp(-(t - 0.3) * 70) : 0) + (t > 0.4 ? Math.sin(TAU * 1800 * t) * 0.25 * Math.exp(-(t - 0.4) * 70) : 0));
  synth.rack_latch = render(0.5, (t) => Math.sin(TAU * 3200 * t) * 0.4 * Math.exp(-t * 90) + noise() * 0.2 * Math.exp(-t * 150));
  synth.crate_toss = render(1.5, (t) => { let v = 0; for (const [k, a2] of [[0, 0.5], [0.22, 0.3], [0.38, 0.15]]) { const u = t - k; if (u > 0) v += (Math.sin(TAU * 220 * u) * a2 + noise() * a2 * 0.6) * Math.exp(-u * 22); } return v; });
  synth.pallet_thud = render(1.5, (t) => Math.sin(TAU * 55 * t) * 0.6 * Math.exp(-t * 7) + noise() * 0.3 * Math.exp(-t * 12) + (t > 0.2 ? Math.sin(TAU * (160 + Math.sin(t * 20) * 20) * t) * 0.06 * Math.exp(-(t - 0.2) * 4) : 0));
  synth.turret_traverse = render(L, (t) => Math.sin(TAU * cyc(410) * t) * 0.18 + Math.sin(TAU * cyc(820) * t) * 0.08 + Math.sin(TAU * cyc(1230) * t) * 0.04 + noise() * 0.05);
  a = 0;
  synth.interior_hum = render(L, (t) => { a = a * 0.97 + noise() * 0.03; return Math.sin(TAU * 120 * t) * 0.12 + Math.sin(TAU * 240 * t) * 0.05 + a * 1.4; });
  a = 0; b = 0;
  synth.wind = render(L, (t) => { a = a * 0.985 + noise() * 0.015; b = b * 0.9 + noise() * 0.1; return (a * 3 + b * 0.2) * (0.7 + 0.3 * Math.sin(TAU * 0.5 * t)); });
  synth.engine_start = render(5, (t) => {
    const f = 300 + Math.min(1, t / 3.5) ** 1.5 * 1650;
    a = a * 0.99 + noise() * 0.01;
    return (Math.sin(TAU * f * t) * 0.08 + a * 2 * Math.min(1, t / 2)) * Math.min(1, t * 4) * Math.min(1, (5 - t) * 2);
  });

  // the turbine's moods (placeholders): rough, wrecked and straining loops; spool up and down, a gear
  // change, a surge, a cold start
  a = 0; b = 0;
  synth.turbine_rough = render(L, (t) => {
    a = a * 0.99 + noise() * 0.01; b = b * 0.8 + noise() * 0.2;
    const surge = 0.6 + 0.4 * Math.sin(TAU * 1.5 * t) * Math.sin(TAU * 4 * t);
    const sput = Math.sin(TAU * 7 * t) > 0.6 ? 1 : 0.35;
    return (Math.sin(TAU * cyc(2050) * t + Math.sin(TAU * 3 * t) * 6) * 0.07 * surge + a * 2.2 * sput + b * 0.1 + (Math.sin(TAU * 11 * t) > 0.92 ? noise() * 0.25 : 0));
  });
  a = 0; b = 0;
  synth.turbine_wrecked = render(L, (t) => {
    a = a * 0.98 + noise() * 0.02; b = b * 0.6 + noise() * 0.4;
    const grind = Math.sin(TAU * cyc(3100) * t + Math.sin(TAU * cyc(37) * t) * 8) * 0.05 * (0.5 + 0.5 * Math.sin(TAU * 2 * t));
    const rattle = Math.max(0, Math.sin(TAU * 9 * t)) ** 8 * b * 0.6;
    return grind + rattle + a * 1.8 * (0.6 + 0.4 * Math.sin(TAU * 0.5 * t)) + (Math.sin(TAU * 1.5 * t) > 0.8 ? noise() * 0.08 : 0);
  });
  a = 0;
  synth.turbine_strain = render(L, (t) => {
    a = a * 0.95 + noise() * 0.05;
    return Math.sin(TAU * cyc(2700) * t) * 0.06 + Math.sin(TAU * cyc(5400) * t) * 0.02 + Math.sin(TAU * cyc(90) * t) * 0.15 + a * 0.5 + (Math.sin(TAU * 5 * t) > 0.97 ? noise() * 0.15 : 0);
  });
  a = 0;
  synth.turbine_spool_up = render(3, (t) => {
    const k = Math.min(1, t / 1.6), f = 1900 + k * k * 700;
    a = a * 0.98 + noise() * 0.02;
    return (Math.sin(TAU * f * t) * 0.08 + a * (1.5 + k * 2.5)) * Math.min(1, t * 8) * Math.min(1, (3 - t) * 1.5);
  });
  a = 0;
  synth.turbine_spool_down = render(3, (t) => {
    const k = Math.min(1, t / 2), f = 2500 - (1 - (1 - k) ** 2) * 600;
    a = a * 0.98 + noise() * 0.02;
    return (Math.sin(TAU * f * t) * 0.07 + a * (3 - k * 2)) * Math.min(1, t * 8) * Math.min(1, (3 - t) * 1.5);
  });
  a = 0;
  synth.transmission_shift = render(1, (t) => { a = a * 0.85 + noise() * 0.15; return (Math.sin(TAU * 95 * t) * 0.5 + a * 0.8) * Math.exp(-t * 14) * Math.min(1, t * 300) + (t > 0.12 ? Math.sin(TAU * 140 * t) * 0.15 * Math.exp(-(t - 0.12) * 20) : 0); });
  a = 0;
  synth.turbine_surge = render(1.5, (t) => { a = a * 0.9 + noise() * 0.1; return (noise() * Math.exp(-t * 30) * 0.9 + a * 2.5 * Math.exp(-t * 4) + Math.sin(TAU * (1800 - 900 * Math.exp(-t * 3)) * t) * 0.06 * Math.min(1, t * 3)) * Math.min(1, t * 500); });
  a = 0;
  synth.engine_start_cold = render(7, (t) => {
    const crank = t < 3.2 ? Math.max(0, Math.sin(TAU * 6 * t)) * 0.2 * (0.7 + 0.3 * Math.sin(TAU * 0.7 * t)) : 0;
    const cough = t > 3.2 && t < 3.4 ? noise() * 0.6 : 0;
    const k = Math.max(0, Math.min(1, (t - 3.4) / 3)), f = 300 + k ** 1.5 * 1650;
    a = a * 0.99 + noise() * 0.01;
    return (crank * Math.sin(TAU * 220 * t) + cough + (t > 3.4 ? Math.sin(TAU * f * t) * 0.08 + a * 2 * k : 0)) * Math.min(1, t * 4) * Math.min(1, (7 - t) * 2);
  });

  // the other tanks' engines (placeholders): our Abrams' turbine, the enemy's diesel, heard from
  // outside at a distance, with their tracks; and the rev as one moves off
  a = 0; b = 0;
  synth.ally_turbine_idle = render(L, (t) => {
    a = a * 0.99 + noise() * 0.01; b = b * 0.9 + noise() * 0.1;
    return Math.sin(TAU * cyc(1850) * t) * 0.05 + Math.sin(TAU * cyc(60) * t) * 0.15 + a * 2.4 + b * 0.05;
  });
  a = 0; b = 0;
  synth.ally_turbine_drive = render(L, (t) => {
    a = a * 0.99 + noise() * 0.01; b = b * 0.8 + noise() * 0.2;
    const ph = (t * 10) % 1, clank = Math.exp(-ph * 25) * (Math.sin(TAU * 700 * ph) * 0.4 + noise() * 0.4);
    return Math.sin(TAU * cyc(2200) * t) * 0.05 + Math.sin(TAU * cyc(70) * t) * 0.2 + a * 2.4 + clank * 0.35 + b * 0.08;
  });
  a = 0; b = 0;
  synth.enemy_diesel_idle = render(L, (t) => {
    a = a * 0.9 + noise() * 0.1;
    const ph = (t * 30) % 1, fire = Math.exp(-ph * 9) * (0.8 + 0.2 * Math.sin(TAU * 2.5 * t));
    return (Math.sin(TAU * cyc(30) * t) * 0.25 + Math.sin(TAU * cyc(60) * t) * 0.15) * fire + a * 0.3 * fire + Math.sin(TAU * cyc(90) * t) * 0.05;
  });
  a = 0; b = 0;
  synth.enemy_diesel_drive = render(L, (t) => {
    a = a * 0.85 + noise() * 0.15; b = b * 0.97 + noise() * 0.03;
    const ph = (t * 50) % 1, fire = Math.exp(-ph * 7);
    const tp = (t * 9) % 1, clank = Math.exp(-tp * 25) * (Math.sin(TAU * 650 * tp) * 0.4 + noise() * 0.4);
    return (Math.sin(TAU * cyc(50) * t) * 0.3 + Math.sin(TAU * cyc(100) * t) * 0.15) * fire + a * 0.35 * fire + b * 1.5 + clank * 0.35;
  });
  a = 0;
  synth.ally_turbine_spool = render(2.5, (t) => {
    const k = Math.min(1, t / 1.4), f = 1800 + k * k * 600;
    a = a * 0.985 + noise() * 0.015;
    return (Math.sin(TAU * f * t) * 0.06 + a * (1.5 + k * 2.5)) * Math.min(1, t * 8) * Math.min(1, (2.5 - t) * 1.5);
  });
  a = 0;
  synth.enemy_diesel_rev = render(2.5, (t) => {
    const k = Math.min(1, t / 0.8), f = 28 + k * 30;
    a = a * 0.85 + noise() * 0.15;
    const ph = (t * f) % 1, fire = Math.exp(-ph * 6);
    return ((Math.sin(TAU * f * t) * 0.35 + Math.sin(TAU * f * 2 * t) * 0.15) * fire + a * (0.3 + k * 0.4) * fire) * Math.min(1, t * 10) * Math.min(1, (2.5 - t) * 1.2);
  });

  // trucks and technicals (placeholders): a petrol engine's buzz, a Humvee's and a lorry's diesel,
  // their revs, and a lorry's air brakes
  const engine = (fire, k1, tone, tyre, bang) => {
    let n1 = 0, n2 = 0;
    return (t) => {
      n1 = n1 * k1 + noise() * (1 - k1); n2 = n2 * 0.97 + noise() * 0.03;
      const ph = (t * fire) % 1, p = Math.exp(-ph * 6);
      return (Math.sin(TAU * cyc(fire) * t) * 0.22 + Math.sin(TAU * cyc(fire * 2) * t) * tone) * p + n1 * 0.4 * p + n2 * tyre + (bang && Math.sin(TAU * 3 * t) > 0.97 ? noise() * bang : 0);
    };
  };
  synth.technical_idle = render(L, engine(24, 0.7, 0.12, 0, 0.12));
  synth.technical_drive = render(L, engine(70, 0.6, 0.18, 1.2, 0.25));
  synth.humvee_idle = render(L, engine(20, 0.8, 0.08, 0, 0.05));
  synth.humvee_drive = render(L, engine(45, 0.75, 0.12, 1.6, 0));
  synth.truck_diesel_idle = render(L, engine(16, 0.85, 0.1, 0, 0));
  synth.truck_diesel_drive = render(L, engine(32, 0.85, 0.14, 2.2, 0));
  const rev = (sec, f0, f1, k1) => {
    let n1 = 0, ph = 0;
    return render(sec, (t) => {
      const k = Math.min(1, t / (sec * 0.5)), f = f0 + (f1 - f0) * k * (2 - k);
      ph += f / ctx.sampleRate; n1 = n1 * k1 + noise() * (1 - k1);
      const p = Math.exp(-(ph % 1) * 5);
      return ((Math.sin(TAU * ph) * 0.3 + Math.sin(TAU * ph * 2) * 0.12) * p + n1 * (0.3 + k * 0.4) * p) * Math.min(1, t * 10) * Math.min(1, (sec - t) * 1.5);
    });
  };
  synth.technical_rev = rev(2, 30, 95, 0.6);
  // helicopter turbines: a shrill whine over an exhaust's hiss, a faint rotor beat under it
  const heliTurbine = (f, beat, roar) => {
    let n1 = 0, n2 = 0;
    return (t) => {
      n1 = n1 * 0.97 + noise() * 0.03; n2 = n2 * 0.6 + noise() * 0.4;
      const ph = (t * cyc(beat)) % 1;
      return Math.sin(TAU * cyc(f) * t) * 0.06 + Math.sin(TAU * cyc(f * 1.5) * t) * 0.025 + n1 * roar + n2 * 0.06 + n1 * 1.2 * Math.exp(-ph * 8);
    };
  };
  synth.hind_turbine = render(L, heliTurbine(2400, 3.5, 1.6));
  synth.hind_turbine_load = render(L, heliTurbine(2750, 4, 2.4));
  synth.apache_turbine = render(L, heliTurbine(2900, 5, 1.3));
  synth.apache_turbine_load = render(L, heliTurbine(3250, 5.5, 2));
  synth.blackhawk_turbine = render(L, heliTurbine(2200, 2, 0.9));
  synth.blackhawk_turbine_load = render(L, heliTurbine(2600, 4.5, 2));
  const heliSpool = (up) => {
    let n1 = 0, ph = 0, pf = 0;
    return render(5, (t) => {
      const k = Math.min(1, t / 4), e = up ? k * (2 - k) : 1 - k * (2 - k);
      const f = 2200 + 450 * e, beat = 2 + 2.5 * e;
      ph += f / ctx.sampleRate; pf += beat / ctx.sampleRate;
      n1 = n1 * 0.97 + noise() * 0.03;
      return (Math.sin(TAU * ph) * 0.06 + n1 * (1 + e * 1.4) + n1 * 1.4 * Math.exp(-(pf % 1) * 8) * (0.4 + e * 0.6)) * Math.min(1, t * 4) * Math.min(1, (5 - t) * 1.5);
    });
  };
  // jets: the A-10's twin turbofans, a hollow whine over a broad roar; the F-117 a dull distant rumble
  const fan = (f, roar, hiss) => {
    let n1 = 0, n2 = 0;
    return (t) => { n1 = n1 * 0.985 + noise() * 0.015; n2 = n2 * 0.5 + noise() * 0.5; return Math.sin(TAU * cyc(f) * t) * 0.05 + Math.sin(TAU * cyc(f * 1.33) * t) * 0.02 + n1 * roar + n2 * hiss; };
  };
  synth.a10_engine = render(L, fan(1900, 2.2, 0.06));
  synth.a10_engine_power = render(L, fan(2250, 3.2, 0.1));
  synth.f117_engine = render(L, fan(700, 3, 0.02));
  synth.blackhawk_spool_up = heliSpool(true);
  synth.blackhawk_spool_down = heliSpool(false);

  // a motorbike's two-stroke: a buzzing square-ish pulse, nasal and thin
  const twoStroke = (f, k1, grit) => {
    let n1 = 0;
    return (t) => { n1 = n1 * k1 + noise() * (1 - k1); const ph = (t * cyc(f)) % 1; return (ph < 0.35 ? 0.16 : -0.08) * (0.8 + 0.2 * Math.sin(TAU * 1.5 * t)) + Math.sin(TAU * cyc(f * 2) * t) * 0.05 + n1 * grit; };
  };
  synth.moto_idle = render(L, twoStroke(22, 0.6, 0.2));
  synth.moto_drive = render(L, twoStroke(110, 0.4, 0.25));
  synth.moto_rev = rev(2, 40, 160, 0.4);

  synth.humvee_rev = rev(2, 22, 60, 0.75);
  synth.truck_diesel_rev = rev(3, 16, 42, 0.85);
  a = 0;
  synth.truck_air_brake = render(1.5, (t) => { a = a * 0.3 + noise() * 0.7; return (t < 0.35 ? Math.sin(TAU * 2900 * t) * 0.08 * Math.min(1, t * 20) * (1 - t / 0.35) : 0) + (t > 0.4 ? a * 0.5 * Math.exp(-(t - 0.4) * 2.5) * Math.min(1, (t - 0.4) * 60) : 0); });

  // one-shots
  const boom = (sec, k1, k2, low, crack) => {
    let l1 = 0, l2 = 0;
    return render(sec, (t) => {
      const w = noise();
      l1 = l1 * k1 + w * (1 - k1); l2 = l2 * k2 + w * (1 - k2);
      return l1 * 10 * Math.exp(-t * 1.8) + l2 * Math.exp(-t * 9) * crack + Math.sin(TAU * low * t * (1 - t * 0.15)) * Math.exp(-t * 3.5) * 0.7;
    });
  };
  synth.main_gun = boom(3.2, 0.975, 0.6, 34, 1.6);
  synth.main_gun_interior = boom(2.4, 0.985, 0.85, 40, 0.4);
  synth.main_gun_distant = boom(3.2, 0.99, 0.9, 28, 0.2);
  synth.enemy_cannon = boom(2.6, 0.98, 0.8, 38, 0.7);
  synth.explosion_big = boom(4, 0.985, 0.7, 30, 1);
  synth.explosion_small = boom(2.2, 0.97, 0.6, 50, 1);
  let l = 0;
  synth.impact_ground = render(1, (t) => { l = l * 0.9 + noise() * 0.1; return l * 5 * Math.exp(-t * 7) + Math.sin(TAU * 60 * t) * Math.exp(-t * 12) * 0.5; });
  const clang = (f1, f2, dec, nz) => render(1.6, (t) => (Math.sin(TAU * f1 * t) * 0.5 + Math.sin(TAU * f2 * t) * 0.35 + Math.sin(TAU * f1 * 2.76 * t) * 0.15) * Math.exp(-t * dec) + noise() * Math.exp(-t * 40) * nz);
  synth.hit_armor = clang(180, 287, 3, 1.2);
  synth.ricochet = render(1.2, (t) => (Math.sin(TAU * (2400 - t * 1400) * t) * 0.35 + Math.sin(TAU * 900 * t) * 0.2 * Math.exp(-t * 10)) * Math.exp(-t * 3) + noise() * Math.exp(-t * 60) * 0.8);
  synth.bullet_ping = clang(1900, 2650, 30, 0.5);
  synth.bullet_ricochet = render(0.7, (t) => Math.sin(TAU * (3600 - t * 2600) * t) * 0.4 * Math.exp(-t * 4.5) + noise() * Math.exp(-t * 90) * 0.9);
  let bl = 0;
  synth.body_hit = render(0.35, (t) => { bl = bl * 0.8 + noise() * 0.2; return bl * 3 * Math.exp(-t * 30) + Math.sin(TAU * 110 * t) * Math.exp(-t * 28) * 0.8; });
  let fl = 0;
  synth.body_fall = render(0.9, (t) => {
    fl = fl * 0.85 + noise() * 0.15;
    const thud = (u) => (u > 0 ? Math.sin(TAU * 65 * u) * Math.exp(-u * 16) : 0);
    return thud(t) * 0.9 + thud(t - 0.14) * 0.5 + fl * 2.2 * Math.exp(-t * 6) + (t > 0.1 ? Math.sin(TAU * 2300 * t) * 0.06 * Math.exp(-(t - 0.1) * 14) : 0);
  });
  synth.breech_open = render(0.8, (t) => clang0(t, 260, 420, 9) + (t > 0.3 ? clang0(t - 0.3, 900, 1300, 18) * 0.6 : 0));
  synth.load = render(1.4, (t) => (noise() * 0.15 * (t < 0.5 ? t * 2 : 0)) + (t > 0.55 ? clang0(t - 0.55, 210, 330, 8) * 1.2 : 0));
  const shot = (sec, k, low, crackD) => {
    let q1 = 0, q2 = 0;
    return render(sec, (t) => {
      const w = noise();
      q1 = q1 * k + w * (1 - k); q2 = q2 * 0.92 + w * 0.08;
      return q1 * Math.exp(-t * crackD) * 0.9 + Math.sin(TAU * low * t * (1 - t * 2)) * Math.exp(-t * 35) * 0.8 + q2 * Math.exp(-t * 16) * 1.4;
    });
  };
  synth.m2_shot = shot(0.25, 0.5, 85, 70);
  synth.m240_shot = shot(0.16, 0.45, 120, 100);
  // the M2's burst: five heavy rounds at its slower rate, then the echo
  const big = synth.m2_shot.getChannelData(0);
  synth.m2_burst = render(1.4, (t, i) => {
    let v = 0;
    for (let k = 0; k < 5; k++) { const j = i - Math.floor(k * sr / 9); if (j >= 0 && j < big.length) v += big[j]; }
    return v * 0.8 + (t > 0.55 ? noise() * 0.05 * Math.exp(-(t - 0.55) * 5) : 0);
  });
  // a burst: eight rounds at the M240's rate, then the echo
  const one = synth.m240_shot.getChannelData(0);
  synth.m240_burst = render(1.2, (t, i) => {
    let v = 0;
    for (let k = 0; k < 8; k++) { const j = i - Math.floor(k * sr / 12); if (j >= 0 && j < one.length) v += one[j]; }
    return v * 0.8 + (t > 0.6 ? noise() * 0.04 * Math.exp(-(t - 0.6) * 6) : 0);
  });
  synth.autocannon = shot(0.35, 0.7, 70, 40);
  synth.enemy_mg = shot(0.2, 0.7, 110, 60);
  synth.rifle = shot(0.15, 0.6, 160, 90);
  synth.brass = render(0.8, (t) => { let s = 0; for (let k = 0; k < 4; k++) { const tk = t - k * 0.13; if (tk > 0) s += Math.sin(TAU * (3200 + k * 410) * tk) * Math.exp(-tk * 40) * 0.25; } return s; });
  l = 0;
  synth.rpg_launch = render(1.6, (t) => { l = l * 0.7 + noise() * 0.3; return Math.exp(-t * 30) * noise() + l * 0.6 * Math.exp(-t * 1.5) * Math.min(1, t * 10); });
  l = 0;
  synth.round_pass = render(0.6, (t) => { l = l * 0.5 + noise() * 0.5; return l * Math.exp(-((t - 0.15) ** 2) * 200) + noise() * Math.exp(-t * 80) * 0.6; });
  // a falling whistle, rising as it comes down; and a jet's roar swelling and fading as it passes
  synth.shell_incoming = render(1.4, (t) => Math.sin(TAU * (1500 * t - 260 * t * t)) * 0.18 * Math.min(1, t * 2) * (t < 1.35 ? 1 : 0));
  l = 0;
  synth.jet_pass = render(7, (t) => { l = l * 0.92 + noise() * 0.08; const k = Math.exp(-((t - 3) ** 2) / 2.2); return (l * 3 + Math.sin(TAU * (900 - 140 * Math.tanh(t - 3)) * t) * 0.04) * k; });
  // the GAU-8: a continuous tearing roar, a burst of seventy rounds a second; and an Apache's rotor
  // beat, a thump of the blades over its turbine's hum
  l = 0;
  synth.gau8 = render(2.6, (t) => { l = l * 0.6 + noise() * 0.4; const on = t < 1.8 ? Math.min(1, t * 30) : Math.exp(-(t - 1.8) * 4); return (l * 1.6 * (0.7 + 0.3 * Math.sin(TAU * 70 * t)) + Math.sin(TAU * 70 * t) * 0.25) * on; });
  l = 0;
  synth.heli_rotor = render(4, (t) => { l = l * 0.85 + noise() * 0.15; const ph = (t * 5) % 1; return l * 2.5 * Math.exp(-ph * 9) + Math.sin(TAU * 520 * t) * 0.015 + l * 0.3; });
  // a rocket salvo rippling away, a missile's pop and hiss, the twin 23 and the chain gun, a bomb's
  // blast, a Hind's slower and heavier rotor beat, the crash, the missile alarm
  l = 0;
  synth.mlrs_launch = render(4, (t) => { l = l * 0.8 + noise() * 0.2; let v = 0; for (let k = 0; k < 12; k++) { const u = t - k * 0.22; if (u > 0) v += l * Math.exp(-u * 2.2) * Math.min(1, u * 40) * 0.5; } return v; });
  l = 0;
  synth.atgm_launch = render(2.5, (t) => { l = l * 0.75 + noise() * 0.25; return Math.exp(-t * 40) * noise() * 0.8 + l * 0.7 * Math.exp(-t * 1.2) * Math.min(1, t * 12); });
  synth.zu23_shot = shot(0.3, 0.8, 90, 50);
  synth.m230_shot = shot(0.3, 0.7, 80, 45);
  l = 0;
  synth.bomb_blast = render(7, (t) => { l = l * 0.97 + noise() * 0.03; return (l * 9 + Math.sin(TAU * 38 * t) * 0.5) * Math.exp(-t * 0.9) * Math.min(1, t * 60) + noise() * Math.exp(-t * 6) * 0.5; });
  l = 0; a = 0; b = 0;
  synth.rain = render(L * 2, () => { a = a * 0.6 + noise() * 0.4; b = b * 0.97 + noise() * 0.03; return a * 0.35 + b * 1.2; });
  l = 0;
  l = 0;
  synth.ice_crack = render(2, (t) => { l = l * 0.9 + noise() * 0.1; return (noise() * Math.exp(-t * 40) * 0.8 + Math.sin(TAU * (900 - 700 * Math.min(1, t * 2)) * t) * Math.exp(-t * 5) * 0.3 + l * 3 * Math.exp(-t * 2.2) * Math.min(1, (t - 0.12) * 8) * (t > 0.12 ? 1 : 0)) * Math.min(1, t * 300); });
  l = 0;
  synth.engine_stall = render(3, (t) => { const f = 900 * Math.exp(-t * 1.6); return (Math.sin(TAU * f * t) * 0.3 * Math.exp(-t * 1.2) + noise() * 0.15 * Math.exp(-t * 2) * (0.5 + 0.5 * Math.sin(t * 40)) + (t > 1.6 && t < 1.65 ? noise() * 0.4 : 0)) * Math.min(1, t * 30); });
  l = 0;
  synth.repair_work = render(2, (t) => { const hit = (s) => (t > s ? Math.exp(-(t - s) * 40) * Math.sin(TAU * 1250 * (t - s)) * 0.5 : 0); l = l * 0.7 + noise() * 0.3; return hit(0.1) + hit(0.5) * 0.8 + hit(0.9) * 0.9 + (t > 1.3 ? l * 0.25 * Math.exp(-(t - 1.3) * 2) : 0); });
  l = 0;
  synth.barrier_hit = render(1.5, (t) => { l = l * 0.85 + noise() * 0.15; return (Math.sin(TAU * 70 * t) * Math.exp(-t * 9) * 0.7 + l * 1.5 * Math.exp(-t * 6) + noise() * 0.2 * Math.exp(-t * 20) + (t > 0.3 ? noise() * 0.12 * Math.exp(-(t - 0.3) * 8) : 0)) * Math.min(1, t * 400); });
  l = 0;
  synth.dust_devil = render(8, (t) => { l = l * 0.97 + noise() * 0.03; const swell = Math.sin(Math.PI * t / 8) ** 2; return (l * 4 * (0.6 + 0.4 * Math.sin(TAU * 0.9 * t)) + noise() * 0.05 * (0.5 + 0.5 * Math.sin(TAU * 7 * t))) * swell; });
  l = 0;
  synth.train_horn = render(4, (t) => { const env = (t < 1.2 ? 1 : t < 1.5 ? 0 : t < 2.7 ? 1 : t < 3 ? 0 : t < 3.4 ? 1 : 0) * Math.min(1, Math.min(t % 1.5 + 0.05, 3.9 - t) * 10); return (Math.sin(TAU * 311 * t) * 0.35 + Math.sin(TAU * 392 * t) * 0.3 + Math.sin(TAU * 622 * t) * 0.1 + noise() * 0.02) * env; });
  l = 0;
  synth.train_pass = render(10, (t) => { const sw = Math.sin(Math.PI * t / 10) ** 1.5; const clack = Math.exp(-((t * 7.5) % 1) * 18) * Math.sin(TAU * 140 * t) * 0.5; l = l * 0.95 + noise() * 0.05; return (clack + l * 2.2 + Math.sin(TAU * 52 * t) * 0.18) * sw; });
  l = 0;
  l = 0;
  synth.building_fire = render(6, (t) => { l = l * 0.97 + noise() * 0.03; return l * 5 * (0.8 + 0.2 * Math.sin(t * 3.1)) + noise() * 0.05 + (Math.random() < 0.006 ? noise() * 0.8 : 0) + (t > 3.8 && t < 4.6 ? noise() * 0.5 * Math.exp(-(t - 3.8) * 5) : 0); });
  l = 0;
  synth.bucket_splash = render(1.5, (t) => { l = l * 0.8 + noise() * 0.2; return (t < 0.3 ? l * 2 * Math.exp(-t * 8) : 0) + noise() * 0.25 * Math.max(0, Math.min(1, (t - 0.1) * 8)) * Math.exp(-(t - 0.1) * 2.2); });
  synth.train_derail = render(9, (t) => { const shriek = Math.sin(TAU * (2100 + 300 * Math.sin(t * 7)) * t) * 0.18 * Math.max(0, 1 - t / 2.5); l = l * 0.9 + noise() * 0.1; const grind = l * 3 * (t < 7 ? 1 : Math.max(0, 1 - (t - 7) / 2)); let v = shriek + grind; for (let k = 0; k < 7; k++) { const u = t - 0.6 - k * 0.8 - (k % 3) * 0.13; if (u > 0) v += clang0(u, 120 + k * 40, 260 + k * 50, 6) * 0.5 * (1 - k / 9); } return v * Math.min(1, t * 200); });
  l = 0;
  l = 0;
  synth.cookoff_pop = render(1.5, (t) => { l = l * 0.7 + noise() * 0.3; const crack = (s) => (t > s ? noise() * Math.exp(-(t - s) * 40) : 0); return Math.sin(TAU * (70 - t * 30) * t) * 0.7 * Math.exp(-t * 9) + l * 1.6 * Math.exp(-t * 5) + (crack(0.12) + crack(0.21) * 0.7 + crack(0.37) * 0.5) * 0.6 + noise() * 0.15 * Math.exp(-t * 2); });
  l = 0;
  // the kill cam: a reversed sweep down into the replay, and the hit drawn out in slow motion
  synth.killcam_rewind = render(1.6, (t) => { l = l * 0.85 + noise() * 0.15; const sw = Math.min(1, t / 1.3); return (l * 2.2 * (0.4 + sw) * Math.sin(TAU * (900 - 820 * sw) * t * 0.02 + 1) + Math.sin(TAU * (34 + 18 * Math.sin(TAU * 26 * t)) * t) * 0.12 * sw) * Math.min(1, t * 6) * (t < 1.3 ? 1 : Math.exp(-(t - 1.3) * 18)) + (t > 1.3 ? Math.sin(TAU * 55 * (t - 1.3)) * Math.exp(-(t - 1.3) * 14) * 0.7 : 0); });
  l = 0;
  synth.killcam_impact = render(3, (t) => { l = l * 0.96 + noise() * 0.04; return Math.sin(TAU * (48 - t * 9) * t) * 0.8 * Math.exp(-t * 1.4) + l * 4 * Math.exp(-t * 1.1) + Math.sin(TAU * 310 * t) * 0.18 * Math.exp(-t * 2.5) + noise() * 0.5 * Math.exp(-t * 12); });
  synth.turret_strike = render(1.4, (t) => { l = l * 0.8 + noise() * 0.2; const grit = t > 0.12 ? noise() * 0.18 * Math.exp(-(t - 0.12) * 5) * (0.5 + 0.5 * Math.sin(TAU * 23 * t)) : 0; return (Math.sin(TAU * 62 * t) * Math.exp(-t * 11) * 0.8 + Math.sin(TAU * 430 * t) * 0.22 * Math.exp(-t * 7) + l * 1.4 * Math.exp(-t * 9) + grit) * Math.min(1, t * 500); });
  synth.part_break = render(1.2, (t) => { const hit = (s, f) => (t > s ? Math.exp(-(t - s) * 22) * Math.sin(TAU * f * (t - s)) * 0.5 : 0); l = l * 0.6 + noise() * 0.4; return (hit(0, 900) + hit(0.02, 1450) * 0.6 + hit(0.35, 700) * 0.5 + hit(0.55, 1100) * 0.3 + l * 0.5 * Math.exp(-t * 14)) * Math.min(1, t * 400); });
  l = 0;
  synth.thunder_crack = render(5, (t) => { l = l * 0.93 + noise() * 0.07; return (noise() * Math.exp(-t * 30) * 0.9 + l * 6 * (0.5 + 0.5 * Math.abs(Math.sin(t * 9))) * Math.exp(-t * 0.7)) * Math.min(1, t * 400); });
  l = 0;
  synth.thunder_roll = render(8, (t) => { l = l * 0.97 + noise() * 0.03; return l * 9 * Math.sin(Math.PI * Math.min(1, t / 8)) ** 1.5 * (0.6 + 0.4 * Math.abs(Math.sin(t * 5.3))); });
  l = 0;
  synth.wind_gust = render(4, (t) => { l = l * 0.97 + noise() * 0.03; const sw = Math.sin(Math.PI * t / 4) ** 2; return (l * 5 + noise() * 0.12 * sw) * sw * (0.8 + 0.2 * Math.sin(TAU * 0.7 * t)); });
  l = 0;
  synth.thunder_distant = render(9, (t) => { l = l * 0.985 + noise() * 0.015; return l * 10 * Math.sin(Math.PI * t / 9) ** 2 * (0.55 + 0.45 * Math.abs(Math.sin(t * 2.1) * Math.sin(t * 0.9 + 1))); });
  l = 0;
  synth.hind_rotor = render(4, (t) => { l = l * 0.88 + noise() * 0.12; const ph = (t * 3.6) % 1; return l * 3 * Math.exp(-ph * 7) + Math.sin(TAU * 380 * t) * 0.02 + l * 0.4; });
  l = 0;
  // the Hind's Gatling: a ripping buzz at its rate of fire, some 70 rounds a second
  synth.hind_gun = render(1.7, (t) => { l = l * 0.6 + noise() * 0.4; return l * (0.35 + 0.65 * Math.max(0, Math.sin(TAU * 68 * t))) * Math.min(1, t * 60) * Math.min(1, (1.7 - t) * 20); });
  synth.hind_rockets = render(3, (t) => { l = l * 0.7 + noise() * 0.3; return l * 1.2 * (t < 1.6 ? Math.min(1, t * 20) : Math.exp(-(t - 1.6) * 3)) * (0.7 + 0.3 * Math.sin(TAU * 55 * t)); });
  l = 0;
  synth.hind_crash = render(6, (t) => { l = l * 0.9 + noise() * 0.1; const whine = t < 1.5 ? Math.sin(TAU * (900 - 300 * t) * t) * 0.15 : 0; return whine + (t > 1.5 ? l * 7 * Math.exp(-(t - 1.5) * 1.3) * (0.6 + 0.4 * Math.abs(Math.sin(t * 25))) : 0); });
  // 0.72.4: bridges, markets and riders
  l = 0;
  synth.bridge_creak = render(3, (t) => { l = l * 0.96 + noise() * 0.04; const grind = Math.sin(TAU * (55 + Math.sin(t * 2.3) * 12) * t) * 0.25; let c = 0; for (let k = 0; k < 4; k++) { const u = t - 0.4 - k * 0.62; if (u > 0) c += noise() * 0.5 * Math.exp(-u * 45); } return (grind + l * 5 + c) * Math.sin(Math.PI * t / 3); });
  l = 0;
  synth.bridge_fall = render(6, (t) => { l = l * 0.97 + noise() * 0.03; const crack = noise() * Math.exp(-t * 18) * 0.9; let sp = 0; for (let k = 0; k < 6; k++) { const u = t - 0.6 - k * 0.55 - (k % 2) * 0.2; if (u > 0) sp += (noise() * 0.5 + Math.sin(TAU * 60 * u) * 0.5) * Math.exp(-u * 4) * Math.exp(-k * 0.15); } return crack + l * 7 * Math.exp(-t * 0.5) + sp; });
  l = 0;
  synth.big_splash = render(2, (t) => { l = l * 0.85 + noise() * 0.15; return Math.sin(TAU * (90 - t * 30) * t) * 0.6 * Math.exp(-t * 7) + l * 2.5 * Math.exp(-t * 2) * Math.min(1, t * 30); });
  synth.metal_crunch = render(2, (t) => { let v = Math.sin(TAU * 48 * t) * 0.7 * Math.exp(-t * 6); for (let k = 0; k < 5; k++) { const u = t - k * 0.09; if (u > 0) v += clang0(u, 180 + k * 70, 310 + k * 55, 14) * 0.45; } return v; });
  synth.rope_snap = render(1, (t) => noise() * 0.9 * Math.exp(-t * 60) + Math.sin(TAU * (240 - t * 120) * t) * 0.35 * Math.exp(-t * 7));
  synth.plank_break = render(1, (t) => { let v = 0; for (let k = 0; k < 5; k++) { const u = t - k * 0.04; if (u > 0) v += noise() * 0.6 * Math.exp(-u * 70) + Math.sin(TAU * (700 - k * 90) * u) * 0.2 * Math.exp(-u * 30); } return v; });
  synth.stall_crush = render(2, (t) => { let v = noise() * 0.3 * Math.exp(-t * 4); for (let k = 0; k < 9; k++) { const u = t - k * 0.13 - (k % 3) * 0.04; if (u > 0) v += (k % 2 ? noise() * 0.5 * Math.exp(-u * 50) : clang0(u, 600 + k * 120, 950 + k * 80, 40) * 0.4); } return v; });
  l = 0;
  synth.market_chatter = render(6, (t) => { l = l * 0.9 + noise() * 0.1; let v = 0; for (let k = 0; k < 5; k++) v += Math.sin(TAU * (140 + k * 47 + Math.sin(t * (3 + k)) * 25) * t) * Math.max(0, Math.sin(t * (2.1 + k * 0.7) + k)) * 0.07; return (v + l * 0.9) * Math.min(1, t * 2, (6 - t) * 2); });
  synth.bike_bell = render(1, (t) => { const d = (u) => (u > 0 ? (Math.sin(TAU * 2600 * u) * 0.35 + Math.sin(TAU * 4100 * u) * 0.15) * Math.exp(-u * 9) : 0); return d(t) + d(t - 0.22); });
  synth.moped_pass = render(3, (t) => { const f = 110 * (t < 1.5 ? 1.08 : 0.92); const sw = Math.exp(-((t - 1.5) ** 2) * 1.6); return (Math.sign(Math.sin(TAU * f * t)) * 0.18 + noise() * 0.08) * sw; });
  synth.moped_horn = render(0.8, (t) => ((t < 0.25 || (t > 0.38 && t < 0.62)) ? Math.sign(Math.sin(TAU * 420 * t)) * 0.2 : 0));
  // 0.74.0: sappers
  synth.fuse_hiss = render(2, (t) => (t < 0.03 ? noise() * 0.8 : noise() * 0.22 * (0.7 + 0.3 * Math.sin(t * 90 + Math.sin(t * 13) * 4))) * Math.min(1, (2 - t) * 4));
  l = 0;
  synth.demolition = render(6, (t) => { l = l * 0.96 + noise() * 0.04; let v = noise() * Math.exp(-t * 14) + Math.sin(TAU * 38 * t) * Math.exp(-t * 3) * 0.8 + l * 7 * Math.exp(-t * 0.7); for (let k = 0; k < 8; k++) { const u = t - 1 - k * 0.4 - (k % 3) * 0.13; if (u > 0) v += noise() * 0.35 * Math.exp(-u * 20) * Math.exp(-k * 0.2); } return v; });
  // 0.75.0: the bridge layer
  l = 0;
  synth.avlb_launch = render(6, (t) => { l = l * 0.9 + noise() * 0.1; const whine = Math.sin(TAU * (320 + 120 * Math.sin(t * 0.9)) * t) * 0.12; let c = 0; for (let k = 0; k < 4; k++) { const u = t - 0.7 - k * 1.3; if (u > 0) c += clang0(u, 220 + k * 40, 380 + k * 30, 18) * 0.35; } return (whine + l * 0.8 + c) * Math.min(1, t * 3, (6 - t) * 2); });
  synth.bridge_clank = render(2, (t) => Math.sin(TAU * 55 * t) * 0.7 * Math.exp(-t * 5) + clang0(t, 260, 410, 6) * 0.5 + clang0(Math.max(0, t - 0.15), 520, 790, 12) * 0.25);
  synth.missile_warning = render(2, (t) => (Math.floor(t * 8) % 2 === 0 ? Math.sin(TAU * 1400 * t) * 0.35 : 0) * (t < 1.8 ? 1 : 0));
  l = 0;
  synth.collapse = render(3, (t) => { l = l * 0.95 + noise() * 0.05; return l * 6 * Math.exp(-t * 1.2) * (0.6 + 0.4 * Math.abs(Math.sin(t * 17))); });
  synth.brick_debris = render(1.4, (t) => { let v = noise() * 0.25 * Math.exp(-t * 3); for (let k = 0; k < 7; k++) { const u = t - k * 0.11 - (k % 3) * 0.03; if (u > 0) v += clang0(u, 300 + k * 90, 520 + k * 70, 30) * 0.5 * Math.exp(-k * 0.25); } return v; });
  // breaking glass: a bright crash, then shards ringing as they fall and land
  synth.rock_clank = render(0.8, (t) => (Math.sin(TAU * 1250 * t) * 0.45 + Math.sin(TAU * 1980 * t) * 0.3 + Math.sin(TAU * 3400 * t) * 0.15) * Math.exp(-t * 18) + noise() * Math.exp(-t * 70) * 0.7 + (t > 0.12 ? noise() * 0.25 * Math.exp(-(t - 0.12) * 30) : 0));
  synth.bottle_smash = render(1, (t) => { let v = noise() * 0.8 * Math.exp(-t * 28); for (let k = 0; k < 7; k++) { const u = t - 0.03 - k * 0.055; if (u > 0) v += Math.sin(TAU * (2600 + k * 740) * u) * 0.2 * Math.exp(-u * 45); } return v * (1 - Math.exp(-t * 1200)); });
  { let lp = 0; synth.water_splash = render(1.2, (t) => { lp += (noise() - lp) * 0.18; const sl = 0.55 + 0.45 * Math.sin(t * 17 + Math.sin(t * 5) * 2); return (lp * 2.2 + noise() * 0.12) * sl * Math.min(1, t * 12) * Math.min(1, (1.2 - t) * 3); }); }
  synth.rock_clatter = render(0.6, (t) => { const b = (u, a) => (u > 0 ? noise() * a * Math.exp(-u * 60) : 0); return b(t, 0.6) + b(t - 0.13, 0.3) + b(t - 0.22, 0.15); });
  let wh = 0;
  synth.throw_whoosh = render(0.4, (t) => { wh = wh * 0.8 + noise() * 0.2; return wh * 2.2 * Math.sin(Math.PI * Math.min(1, t / 0.3)); });
  synth.glass_break = render(1.2, (t) => { let v = noise() * 0.6 * Math.exp(-t * 22); for (let k = 0; k < 9; k++) { const u = t - 0.05 - k * 0.07 - (k % 4) * 0.025; if (u > 0) v += Math.sin(TAU * (3200 + k * 610) * u) * 0.22 * Math.exp(-u * 40) * Math.exp(-k * 0.18); } return v * (1 - Math.exp(-t * 900)); });
  synth.dog_bark = render(0.8, (t) => { const b = (u) => (u > 0 && u < 0.16 ? (Math.sin(TAU * (520 - u * 900) * u) * 0.6 + noise() * 0.25) * Math.sin(Math.PI * u / 0.16) : 0); return b(t) + b(t - 0.32); });
  synth.wings_flap = render(1.2, (t) => { let v = 0; for (let k = 0; k < 4; k++) { const u = t - k * 0.22; if (u > 0) v += noise() * 0.7 * Math.exp(-u * 18) * Math.min(1, u * 200); } return v; });
  synth.vulture_hiss = render(1.5, (t) => noise() * 0.45 * Math.max(0, Math.sin(t * 9)) * Math.exp(-t * 1.2) + Math.sin(TAU * (210 + Math.sin(t * 40) * 30) * t) * 0.15 * Math.max(0, Math.sin(t * 4 + 1)) * Math.exp(-t * 2));
  synth.crow_caw = render(1.2, (t) => { const c = (u) => (u > 0 && u < 0.3 ? (Math.sign(Math.sin(TAU * (620 - u * 500) * u)) * 0.25 + noise() * 0.15) * Math.sin(Math.PI * u / 0.3) : 0); return c(t) + c(t - 0.5); });
  synth.flies_buzz = render(2.5, (t) => (Math.sin(TAU * (215 + Math.sin(t * 7) * 25) * t) * 0.25 + Math.sin(TAU * (330 + Math.sin(t * 5.3) * 40) * t) * 0.18) * (0.6 + 0.4 * Math.sin(t * 3.7)) * Math.min(1, t * 4, (2.5 - t) * 4) * 0.6);
  synth.deer_alarm = render(0.9, (t) => (t < 0.35 ? (noise() * 0.5 + Math.sin(TAU * (380 - t * 300) * t) * 0.35) * Math.sin(Math.PI * t / 0.35) : 0));
  synth.bird_song = render(2.5, (t) => { let v = 0; for (let k = 0; k < 5; k++) { const u = t - 0.15 - k * 0.32; if (u > 0 && u < 0.22) v += Math.sin(TAU * (2800 + k * 260 + Math.sin(u * 60) * 300) * u) * 0.28 * Math.sin(Math.PI * u / 0.22); } return v; });
  synth.squirrel_chatter = render(1.2, (t) => { let v = 0; for (let k = 0; k < 7; k++) { const u = t - k * 0.13; if (u > 0 && u < 0.05) v += (noise() * 0.35 + Math.sin(TAU * 1900 * u) * 0.3) * Math.sin(Math.PI * u / 0.05); } return v; });
  synth.boar_grunt = render(1.2, (t) => { const gr = (u) => (u > 0 && u < 0.25 ? (Math.sign(Math.sin(TAU * 95 * u)) * 0.3 + noise() * 0.3) * Math.sin(Math.PI * u / 0.25) : 0); return gr(t) + gr(t - 0.4) * 0.7 + gr(t - 0.7) * 0.5; });
  synth.goat_bleat = render(1.2, (t) => { const b = (u, f) => (u > 0 && u < 0.4 ? (Math.sign(Math.sin(TAU * (f + Math.sin(u * 55) * 40) * u)) * 0.22 + noise() * 0.06) * Math.sin(Math.PI * u / 0.4) : 0); return b(t, 420) + b(t - 0.45, 380) * 0.8; });
  synth.sheep_bleat = render(1.5, (t) => { const b = (u) => (u > 0 && u < 0.6 ? Math.sin(TAU * (340 - u * 80 + Math.sin(u * 38) * 30) * u) * 0.3 * Math.sin(Math.PI * u / 0.6) : 0); return b(t) + b(t - 0.7) * 0.8; });
  synth.camel_groan = render(1.8, (t) => (t < 1.4 ? (Math.sign(Math.sin(TAU * (80 + Math.sin(t * 9) * 12) * t)) * 0.3 + noise() * 0.18) * Math.sin(Math.PI * t / 1.4) : 0));
  synth.flare_launch = render(1.6, (t) => (noise() * 0.5 * Math.exp(-t * 14) + Math.sin(TAU * 70 * t) * 0.5 * Math.exp(-t * 9)) + (t > 0.15 ? noise() * 0.12 * Math.min(1, (t - 0.15) * 3) * Math.exp(-(t - 0.15) * 2.5) : 0));
  synth.flare_pop = render(1.4, (t) => noise() * 0.4 * Math.exp(-t * 30) + noise() * 0.1 * Math.min(1, t * 6) * Math.exp(-t * 1.6) * (0.6 + 0.4 * Math.sin(t * 90)));
  synth.smoke_launch = render(1.5, (t) => { const th = [0, 0.09, 0.18, 0.27, 0.36, 0.45].reduce((s, d) => s + (t > d ? Math.sin(TAU * 90 * (t - d)) * 0.45 * Math.exp(-(t - d) * 22) : 0), 0); return th + (t > 0.3 ? noise() * 0.16 * Math.min(1, (t - 0.3) * 4) * Math.exp(-(t - 0.3) * 1.6) : 0); });
  synth.cow_moo = render(1.8, (t) => (t < 1.5 ? (Math.sign(Math.sin(TAU * (120 + Math.sin(t * 5) * 10 - t * 25) * t)) * 0.18 + Math.sin(TAU * 240 * t) * 0.15) * Math.sin(Math.PI * t / 1.5) : 0));
  synth.dog_yelp = render(0.45, (t) => Math.sin(TAU * (1300 - t * 1500) * t) * 0.5 * Math.sin(Math.PI * Math.min(1, t / 0.4)));
  let cr1 = 0, cr2 = 0;
  synth.crowd_shouting = render(3.5, (t) => { cr1 = cr1 * 0.97 + noise() * 0.03; return cr1 * 6 * (0.6 + 0.4 * Math.sin(t * 7.3) * Math.sin(t * 3.1)) * Math.min(1, t * 3, (3.5 - t) * 2); });
  synth.crowd_panic = render(2.8, (t) => { cr2 = cr2 * 0.9 + noise() * 0.1; return cr2 * 2.5 * Math.min(1, t * 4, (2.8 - t) * 2) + Math.sin(TAU * (900 + 300 * Math.sin(t * 9)) * t) * 0.12 * Math.max(0, Math.sin(t * 2.3)); });
  // civilians' wordless sounds: a voice-like tone (a pitch with a vowel's buzz), shaped
  const voc = (f0, t, bright = 1) => { const ph = TAU * f0 * t; return Math.sin(ph) * 0.5 + Math.sin(ph * 2) * 0.25 * bright + Math.sin(ph * 3) * 0.15 * bright + noise() * 0.04; };
  const PITCH = { m: 130, f: 230, kid: 330 };
  for (const [w, f0] of Object.entries(PITCH)) {
    // laughing: "ha-ha-ha-ha", each a little lower
    synth[`civ_laugh_${w}`] = render(1.3, (t) => { const k = Math.floor(t / 0.17), u = t - k * 0.17; return k < 6 && u < 0.11 ? voc(f0 * (1.25 - k * 0.04), t) * Math.sin(Math.PI * u / 0.11) * 0.6 : 0; });
    // crying: sobs, gulping breaths between
    synth[`civ_cry_${w}`] = render(2.8, (t) => { const k = Math.floor(t / 0.7), u = t - k * 0.7; return u < 0.45 ? voc(f0 * (1.3 - u * 0.5), t, 0.6) * Math.sin(Math.PI * u / 0.45) * 0.5 : noise() * 0.06 * Math.sin(Math.PI * (u - 0.45) / 0.25); });
    // a scream: high, trembling, falling away
    synth[`civ_scream_${w}`] = render(1.1, (t) => voc(f0 * 2.6 * (1 + 0.03 * Math.sin(t * 38)) * (1 - t * 0.12), t, 1.4) * Math.min(1, t * 20) * Math.exp(-t * 1.4) * 0.7);
  }
  for (const [w, f0] of [['m', 110], ['f', 200]]) synth[`civ_pain_${w}`] = render(1.8, (t) => voc(f0 * (1.15 - t * 0.12), t, 0.5) * Math.sin(Math.PI * Math.min(1, t / 1.8)) * 0.5);
  // a crew getting out: the hatch's clang; shouts; and the hurt calling for a medic ("Me-dic! Me-dic!")
  synth.hatch_open = render(1.2, (t) => clang0(t, 410, 655, 5) * 0.7 + (t < 0.25 ? Math.sin(TAU * (900 + t * 1400) * t) * 0.06 : 0));
  synth.crew_shout = render(2, (t) => { const k = Math.floor(t / 0.5), u = t - k * 0.5; return u < 0.32 ? voc(150 * (1.5 + (k % 2) * 0.25 - u * 0.4), t, 1.3) * Math.sin(Math.PI * u / 0.32) * 0.55 : 0; });
  synth.crew_medic = render(2.4, (t) => { const k = Math.floor(t / 0.55), u = t - k * 0.55, s2 = u < 0.18 ? 1.25 : 1; return k < 4 && u < 0.4 ? voc(140 * s2 * (1 + 0.02 * Math.sin(t * 30)), t, 1.2) * Math.sin(Math.PI * u / 0.4) * 0.6 : 0; });
  synth.grenade_blast = boom(1.6, 0.9, 0.45, 90, 1.3);
  synth.blackhawk_rotor = render(4, (t) => { l = l * 0.9 + noise() * 0.1; const ph = (t * 4.3) % 1; return l * 3 * Math.exp(-ph * 6) + Math.sin(TAU * 380 * t) * 0.02 + l * 0.4; });
  synth.airframe_hit = render(0.8, (t) => { const k = Math.floor(t / 0.11), u = t - k * 0.11; return k < 5 ? (Math.sin(TAU * (1700 + k * 230) * u) * 0.4 * Math.exp(-u * 45) + noise() * Math.exp(-u * 90) * 0.7) : 0; });
  synth.tree_fall = render(3, (t) => { const crack = noise() * Math.exp(-t * 18) * (Math.random() < 0.3 ? 1.6 : 0.6); const creak = t < 1.4 ? Math.sin(TAU * (180 - t * 60) * t) * 0.08 * (1 + Math.sin(t * 50)) : 0; const crash = t > 1.5 ? noise() * Math.exp(-(t - 1.5) * 3) * 0.6 : 0; return crack + creak + crash; });
  synth.vehicle_rollover = render(2.5, (t) => { l = l * 0.97 + noise() * 0.03; const grind = t < 0.9 ? noise() * 0.25 * Math.sin(Math.PI * t / 0.9) : 0; const thud = t > 0.9 ? (l * 9 + Math.sin(TAU * 45 * t) * 0.6) * Math.exp(-(t - 0.9) * 4) : 0; return grind + thud; });
  // power lines: a pole cracking and falling, a wire snapping, arcs and a shock
  synth.pole_crack = render(1.5, (t) => { const k = Math.floor(t / 0.045); return noise() * Math.exp(-t * 6) * (k % 3 === 0 ? 1.2 : 0.5) * (t < 0.6 ? 1 : 0.4) + Math.sin(TAU * (140 - t * 50) * t) * 0.1 * Math.exp(-t * 2.5); });
  synth.pole_fall = render(2.5, (t) => { l = l * 0.95 + noise() * 0.05; const thud = (l * 7 + Math.sin(TAU * 52 * t) * 0.5) * Math.exp(-t * 5); const glass = t > 0.05 ? noise() * 0.35 * Math.exp(-(t - 0.05) * 14) : 0; const twang = Math.sin(TAU * (95 + 20 * Math.exp(-t * 3)) * t) * 0.18 * Math.exp(-t * 1.6) * (1 + Math.sin(TAU * 7 * t)); return thud + glass + twang; });
  synth.wire_snap = render(1.2, (t) => Math.sin(TAU * (620 - 380 * Math.min(1, t * 2)) * t) * 0.4 * Math.exp(-t * 4) + noise() * 0.5 * Math.exp(-t * 40) + (t > 0.08 && t < 0.5 ? noise() * 0.12 * Math.sin(Math.PI * (t - 0.08) / 0.42) : 0));
  synth.arc_bang = render(1.5, (t) => { const buzz = Math.sign(Math.sin(TAU * 100 * t)) * 0.18 * Math.exp(-t * 3) * (Math.random() < 0.5 ? 1 : 0.3); return noise() * 1.1 * Math.exp(-t * 30) + buzz + noise() * 0.25 * Math.exp(-t * 4) * (Math.random() < 0.15 ? 2 : 0.4); });
  synth.arc_buzz = render(2, (t) => { const on = Math.sin(t * 23) + Math.sin(t * 37) > -0.3 ? 1 : 0.15; return (Math.sign(Math.sin(TAU * 100 * t)) * 0.12 + Math.sin(TAU * 200 * t) * 0.08 + noise() * (Math.random() < 0.08 ? 0.8 : 0.12)) * on * Math.min(1, t * 20, (2 - t) * 5); });
  synth.electrocute = render(1.5, (t) => (t < 0.7 ? (Math.sign(Math.sin(TAU * 60 * t)) * 0.25 + noise() * (Math.random() < 0.2 ? 0.7 : 0.15)) * Math.min(1, t * 40) : 0) + (t > 0.75 ? Math.sin(TAU * 60 * t) * 0.6 * Math.exp(-(t - 0.75) * 12) + noise() * 0.2 * Math.exp(-(t - 0.75) * 20) : 0));
  synth.crew_help = render(2.2, (t) => { const u = t % 1.1; return u < 0.6 ? voc(125 * (1.3 - u * 0.35), t, 0.9) * Math.sin(Math.PI * u / 0.6) * 0.5 : 0; });
  synth.civ_wail_f = render(3.5, (t) => voc(300 * (1 + 0.08 * Math.sin(t * 50)) * (1 + 0.1 * Math.sin(t * 1.5)), t, 1.2) * Math.min(1, t * 4, (3.5 - t) * 2) * 0.5); // a keening trill
  let gb = 0;
  synth.civ_gasp = render(0.5, (t) => { gb = gb * 0.7 + noise() * 0.3; return gb * Math.sin(Math.PI * Math.min(1, t / 0.35)) * 0.8 * (t < 0.35 ? 1 : 0); });
  synth.civ_cough = render(1.1, (t) => { const k = Math.floor(t / 0.35), u = t - k * 0.35; return k < 3 && u < 0.16 ? noise() * Math.exp(-u * 18) * 1.2 + voc(150, t, 0.3) * Math.exp(-u * 25) * 0.3 : 0; });
  synth.fire_crackle = render(2.5, () => noise() * 0.08 + (Math.random() < 0.004 ? 0.9 : 0) * noise());
  synth.crush = render(0.8, (t) => noise() * Math.exp(-t * 6) * 0.6 * (Math.random() < 0.05 ? 2 : 1));
  synth.laser = render(0.35, (t) => Math.sin(TAU * 2200 * t) * 0.25 * (t < 0.12 || (t > 0.18 && t < 0.3) ? 1 : 0));
  synth.radio = render(0.45, (t) => (noise() * 0.3 + Math.sin(TAU * 1400 * t) * 0.1) * (t < 0.06 || t > 0.32 ? 1 : 0.5) * Math.min(1, (0.45 - t) * 30));
  synth.ui_click = render(0.06, (t) => noise() * Math.exp(-t * 150) * 0.6);
  synth.warning = render(0.8, (t) => Math.sign(Math.sin(TAU * 750 * t)) * 0.12 * ((t * 6) % 1 < 0.5 ? 1 : 0));
  void sr;
}
function clang0(t, f1, f2, dec) { return (Math.sin(TAU * f1 * t) * 0.5 + Math.sin(TAU * f2 * t) * 0.3) * Math.exp(-t * dec) + noise() * Math.exp(-t * 60) * 0.5; }

// ---- recordings --------------------------------------------------------------------------------
const loadQueue = []; // [id, file] still to fetch and decode
/** Whether a sound has a recording in public/sfx/ (loaded yet or not). */
export const hasFile = (id) => !!RECS[id];
/** Load these sounds' first takes next, ahead of the rest (a mission's radio lines, say). */
export function prefetch(ids) {
  const want = new Set(ids), front = [], seen = new Set();
  for (let i = loadQueue.length - 1; i >= 0; i--) {
    const [id] = loadQueue[i];
    if (want.has(id) && !recs[id]) { front.push(loadQueue[i]); loadQueue.splice(i, 1); }
  }
  // one take of each first, then their others
  front.reverse();
  const firsts = front.filter(([id]) => !seen.has(id) && seen.add(id)), rest = front.filter((e) => !firsts.includes(e));
  loadQueue.unshift(...firsts, ...rest);
}
async function loadRecordings() {
  // first one take of every sound (the loops and the main gun before the rest), then the other
  // takes; four at a time. A sound switches from its placeholder as soon as one take is in.
  const first = (id) => (META[id] && META[id].loop ? 0 : id === 'main_gun' ? 1 : 2);
  const ids = Object.keys(RECS).sort((x, y) => first(x) - first(y));
  const queue = loadQueue;
  for (const id of ids) queue.push([id, RECS[id][0]]);
  for (const id of ids) for (const f of RECS[id].slice(1)) queue.push([id, f]);
  const worker = async () => {
    while (queue.length) {
      const [id, f] = queue.shift();
      try {
        const res = await fetch(`sfx/${f}`);
        if (!res.ok) continue;
        let buf = await ctx.decodeAudioData(await res.arrayBuffer());
        if (META[id] && META[id].loop) buf = seamless(buf);
        const had = !!recs[id];
        (recs[id] ||= []).push(buf);
        if (!had && loops[id]) restartLoop(id); // swap the placeholder loop for the recording
      } catch { /* a file that won't decode: keep the placeholder */ }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

/** Make a recording run round without a seam. The generated takes start with a few hundredths
 *  of a second of silence, and drift louder or quieter from start to end, which a short loop
 *  (4–5 s) makes into a dip or a pulse every time it goes round. So: trim the silence off both
 *  ends, even out the slow drift (not the faster rhythm of the tracks or the turbine's whine), and
 *  join it where the tail best matches the head, crossfading over half a second at constant
 *  loudness (a plain crossfade of two stretches of engine noise dips 3 dB in the middle). */
function seamless(buf) {
  const sr = buf.sampleRate, C = buf.numberOfChannels, ch = [];
  for (let c = 0; c < C; c++) ch.push(buf.getChannelData(c));
  // 1. the silence at each end
  let a = buf.length, z = 0;
  for (const d of ch) {
    let i = 0; while (i < d.length && Math.abs(d[i]) < 1e-3) i++;
    let j = d.length - 1; while (j > i && Math.abs(d[j]) < 1e-3) j--;
    a = Math.min(a, i); z = Math.max(z, j);
  }
  const len = z - a + 1;
  if (len < sr) return buf; // (too short to work on)
  // 2. the drift: the level in 1 s steps, each brought to the whole take's, the gain eased between
  const W = sr, nw = Math.max(1, Math.round(len / W)), lv = [];
  let all = 0;
  for (let w = 0; w < nw; w++) {
    const i0 = a + Math.floor(w * len / nw), i1 = a + Math.floor((w + 1) * len / nw);
    let e = 0; for (const d of ch) for (let i = i0; i < i1; i++) e += d[i] * d[i];
    all += e; lv.push(Math.sqrt(e / ((i1 - i0) * C)));
  }
  const mean = Math.sqrt(all / (len * C));
  const gw = lv.map((r) => Math.max(0.5, Math.min(2, mean / (r || mean))));
  const gain = (i) => { const x = (i + 0.5) / len * nw - 0.5, k = Math.max(0, Math.min(nw - 1, Math.floor(x))), f = Math.max(0, Math.min(1, x - k)); return gw[k] * (1 - f) + gw[Math.min(nw - 1, k + 1)] * f; };
  const g = new Float32Array(len); for (let i = 0; i < len; i++) g[i] = gain(i);
  const y = ch.map((d) => { const o = new Float32Array(len); for (let i = 0; i < len; i++) o[i] = d[a + i] * g[i]; return o; });
  // 3. where to join: the end point in the last second or so where what follows sounds most like the
  // head (same phase of the turbine's whine, of the tracks' clatter), searched coarse then fine
  const fade = Math.min(Math.floor(sr * 0.5), Math.floor(len / 4)), D = 16, Wc = Math.floor(sr * 0.25 / D);
  const mono = new Float32Array(len); for (const o of y) for (let i = 0; i < len; i++) mono[i] += o[i];
  const lo = Math.max(fade, len - fade - sr), hi = len - fade;
  const head = new Float32Array(Wc); for (let k = 0; k < Wc; k++) head[k] = mono[k * D];
  const corr = (m, step, w) => { let xy = 0, xx = 0, yy = 0; for (let k = 0; k < w; k++) { const p = step === D ? head[k] : mono[k * step], q = mono[m + k * step]; xy += p * q; xx += p * p; yy += q * q; } return xy / Math.sqrt(xx * yy + 1e-12); };
  let n = hi, best = -2;
  for (let m = lo; m <= hi; m += D) { const r = corr(m, D, Wc); if (r > best) { best = r; n = m; } }
  const n0 = n, Wf = Math.floor(sr * 0.05 / 2);
  let fine = -2;
  for (let m = Math.max(lo, n0 - D); m <= Math.min(hi, n0 + D); m++) { const r = corr(m, 2, Wf); if (r > fine) { fine = r; n = m; } }
  // 4. the crossfade, tail into head: equal power, eased by how alike the two are (two alike
  // stretches add up louder than two unlike ones), so it neither dips nor swells
  const rho = Math.max(-0.5, Math.min(1, best));
  const out = ctx.createBuffer(C, n, sr);
  for (let c = 0; c < C; c++) {
    const s = y[c], o = out.getChannelData(c);
    o.set(s.subarray(0, n));
    for (let i = 0; i < fade; i++) { const t = (i / fade) * Math.PI / 2; o[i] = (s[i] * Math.sin(t) + s[n + i] * Math.cos(t)) / Math.sqrt(1 + rho * Math.sin(2 * t)); }
  }
  return out;
}

const pick = (id) => { const r = recs[id]; return r ? r[Math.floor(Math.random() * r.length)] : synth[id]; };

// Sounds that borrow another's recordings until they have their own: the main gun heard from
// inside the turret, far away, or the enemy's cannon are the main gun's recordings, muffled,
// pitched and filtered. (A recording of their own, when added, takes over.)
const BORROW = {
  main_gun_interior: { id: 'main_gun', cut: 700, rate: 0.85, vol: 1.2 },
  main_gun_distant: { id: 'main_gun', cut: 2200, rate: 0.92, vol: 1 },
  enemy_cannon: { id: 'main_gun', cut: 3800, rate: 1.1, vol: 0.9 },
};
/** The buffer to play for an id, and any muffling it needs: { buf, cut, rate, vol }. */
function resolve(id) {
  if (recs[id]) return { buf: pick(id), cut: 20000, rate: 1, vol: 1 };
  const b = BORROW[id];
  if (b && recs[b.id]) return { buf: pick(b.id), cut: b.cut, rate: b.rate, vol: b.vol };
  return { buf: synth[id], cut: 20000, rate: 1, vol: 1 };
}

/** A new battle: every loop picks a fresh take from its recordings, for variety. */
export function freshLoops() {
  if (!ctx) return;
  for (const id of LOOP_IDS) if (recs[id] && recs[id].length > 1) restartLoop(id);
}
export const hasRecording = (id) => !!recs[id];
/** How long a recording runs (s): its longest take; 0 with none (or not decoded yet). */
export const recordingLength = (id) => (recs[id] ? Math.max(...recs[id].map((b) => b.duration)) : 0);

// ---- loops -------------------------------------------------------------------------------------
const engineState = {}, trackState = {};
const TRACK_LOOPS = ['tracks', 'tracks_crawl', 'tracks_fast', 'tracks_hard', 'tracks_soft', 'tracks_pivot', 'track_loose'];
const INSECT_LOOPS = ['crickets', 'cicadas', 'meadow_insects', 'frogs', 'dawn_chorus'];
const LOOP_IDS = ['turbine_idle', 'turbine_drive', 'turbine_rough', 'turbine_wrecked', 'turbine_strain', ...TRACK_LOOPS, 'turret_traverse', 'interior_hum', 'wind', 'rain', ...INSECT_LOOPS];
function startLoop(id) {
  const gain = ctx.createGain(); gain.gain.value = 0;
  const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 18000;
  gain.connect(filt).connect(master);
  loops[id] = { gain, filt, src: null };
  restartLoop(id);
}
function restartLoop(id) {
  const L = loops[id];
  if (L.src) { try { L.src.stop(); } catch { /* already stopped */ } }
  const s = ctx.createBufferSource();
  s.buffer = pick(id); s.loop = true;
  s.connect(L.gain);
  s.start(0, Math.random() * s.buffer.duration * 0.5);
  L.src = s;
}

/**
 * Mix the loops from the tank's state (call every frame):
 * { rpm 0..1, speed m/s, slew rad/s, inside (a crew view), open (hatch open: wind), running,
 *   dmg 0..1 (hull damage), strain 0..1 (heat or cold) }
 */
export function mixLoops(m) {
  if (!ctx) return;
  const t = ctx.currentTime, k = 0.08;
  const run = m.running ? 1 : 0;
  const inside = m.inside ? 1 : 0;
  // the turbine: idle and load crossfaded, rising in pitch with the load
  set('turbine_idle', run * (1 - m.rpm * 0.7) * (inside ? 0.35 : 0.7), 0.9 + m.rpm * 0.25);
  set('turbine_drive', run * m.rpm * (inside ? 0.5 : 0.9), 0.85 + m.rpm * 0.3);
  // a damaged turbine runs rough, then wrecked; one in great heat or cold labours
  const lay = engineLayers(m), loud = inside ? 0.45 : 0.8;
  set('turbine_rough', lay.rough * loud, 0.9 + m.rpm * 0.25);
  set('turbine_wrecked', lay.wreck * loud, 0.9 + m.rpm * 0.2);
  set('turbine_strain', lay.strain * loud * 0.8, 0.95 + m.rpm * 0.2);
  // and the one-shots: spooling up or down, a gear change, a surge
  if (m.events !== false) for (const id of engineEvents(engineState, m, t)) play(id, { vol: (inside ? 0.5 : 0.85) * (id === 'transmission_shift' ? 0.6 : 1), cut: inside ? 2200 : undefined });
  // the tracks (tracksound.js): a crawl's creak, a cruise's clatter, the roar at full speed, the
  // ground under them, a pivot turn's squeal, a damaged track slapping; and the slack running out
  // as it moves off, a grinding skid on a hard stop
  const sp = Math.min(1, Math.abs(m.speed) / 15);
  const tr = trackLayers(m), tv = inside ? 0.7 : 1;
  set('tracks_crawl', tr.slow * 0.55 * tv, 0.85 + tr.rate * 0.2);
  set('tracks', tr.mid * 0.75 * tv, tr.rate);
  set('tracks_fast', tr.fast * 0.8 * tv, 0.8 + tr.rate * 0.25);
  set('tracks_hard', tr.hard * 0.45 * tv, tr.rate);
  set('tracks_soft', tr.soft * 0.45 * tv, 0.8 + tr.rate * 0.25);
  set('tracks_pivot', tr.pivot * 0.6 * tv, 0.9 + tr.pivot * 0.2);
  set('track_loose', tr.loose * 0.7 * tv, tr.rate);
  if (m.events !== false) for (const id of trackEvents(trackState, m, m.dt || 1 / 60)) play(id, { vol: inside ? 0.5 : 0.8, cut: inside ? 2200 : undefined });
  set('turret_traverse', Math.min(1, m.slew / 0.5) * (inside ? 0.45 : 0.1), 0.8 + Math.min(1, m.slew) * 0.4);
  set('interior_hum', inside * 0.22, 1);
  set('wind', ((m.open ? 0.25 : 0.05) + sp * 0.1 + (m.snowy ? 0.2 : 0)) * (1 - inside * 0.7), 1);
  set('rain', (m.rain || 0) * (inside ? 0.3 : 0.7), 1);
  loops.rain.filt.frequency.setTargetAtTime(inside ? 1800 : 16000, t, 0.1);
  loops.wind.filt.frequency.setTargetAtTime(inside ? 1800 : 16000, t, 0.1);
  // the hull muffles the outside
  for (const id of ['turbine_idle', 'turbine_drive', 'turbine_rough', 'turbine_wrecked', 'turbine_strain', ...TRACK_LOOPS]) loops[id].filt.frequency.setTargetAtTime(inside ? 2200 : 16000, t, 0.1);
  function set(id, g, rate) {
    const L = loops[id];
    L.gain.gain.setTargetAtTime(g, t, k);
    if (L.src) L.src.playbackRate.setTargetAtTime(rate, t, k);
  }
}

/** The insects (wildsound.js insectBed) and the frogs: { crickets, cicadas, meadow, frogs } gains;
 *  {} to silence them.
 *  Through the hull, faint and dull. */
export function mixAmbience(bed, inside) {
  if (!ctx) return;
  const t = ctx.currentTime, k = inside ? 0.25 : 1;
  for (const [id, key] of [['crickets', 'crickets'], ['cicadas', 'cicadas'], ['meadow_insects', 'meadow'], ['frogs', 'frogs'], ['dawn_chorus', 'dawn']]) {
    const L = loops[id];
    L.gain.gain.setTargetAtTime((bed[key] || 0) * k, t, 0.6);
    L.filt.frequency.setTargetAtTime(inside ? 1500 : 16000, t, 0.1);
  }
}

// ---- the other vehicles' engines ----------------------------------------------------------------
// One voice for each of the nearest few vehicles (enginesound.js picks them): its idle and drive loops
// crossfaded by its load, quieter and duller with distance and through the hull.
const others = new Map();
function otherVoice(eng, tracks) {
  const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 8000;
  filt.connect(master);
  const loop = (id) => {
    const gain = ctx.createGain(); gain.gain.value = 0; gain.connect(filt);
    const src = ctx.createBufferSource(); src.buffer = pick(id); src.loop = true;
    src.connect(gain); src.start(0, Math.random() * src.buffer.duration);
    return { gain, src };
  };
  return { filt, idle: loop(eng.idle), drive: loop(eng.drive), tracks: tracks ? loop(tracks) : null, ev: {}, dop: 1 };
}
/** Mix the other vehicles' engines (call every frame): list from otherEngines(); [] to silence them. */
export function mixOthers(list, inside) {
  if (!ctx) return;
  const t = ctx.currentTime, keep = new Set();
  for (const { u, d, eng } of list) {
    keep.add(u.id);
    let o = others.get(u.id);
    if (!o) { o = otherVoice(eng, OTHER_TRACKS[u.kind]); others.set(u.id, o); }
    const st = u.st, bike = eng.pedal ? pedalMix(st.speed, st.accel, u.spec && u.spec.vmax) : null;
    const rpm = bike ? bike.rpm : u.rpm ?? Math.max(st.rpm || 0, Math.min(1, Math.abs(st.speed || 0) * 1.5 / ((u.spec && u.spec.vmax) || 18)));
    const ref = eng.ref || 25, vol = loudness(eng, d) * (inside ? 0.45 : 1) * (bike ? bike.gain : 1);
    o.idle.gain.gain.setTargetAtTime(vol * (bike ? 1 - rpm : (1 - rpm * 0.8) * 0.55), t, 0.15);
    o.drive.gain.gain.setTargetAtTime(vol * rpm * 0.85, t, 0.15);
    // something fast (a jet) rises in pitch coming in and falls going away
    if (eng.doppler && o.lastT !== undefined && t > o.lastT) {
      const vr = (d - o.lastD) / (t - o.lastT);
      o.dop += (Math.max(0.7, Math.min(1.5, 343 / (343 + vr))) - o.dop) * Math.min(1, (t - o.lastT) * 4);
    }
    o.lastD = d; o.lastT = t;
    o.idle.src.playbackRate.setTargetAtTime(eng.rate * o.dop * (bike ? bike.rate : 0.92 + rpm * 0.15), t, 0.15);
    o.drive.src.playbackRate.setTargetAtTime(eng.rate * o.dop * (bike ? bike.rate : 0.85 + rpm * 0.3), t, 0.15);
    // a tracked vehicle's tracks (a cart's wheels): with its speed, and as it turns
    if (o.tracks) {
      const k = otherTrack(st.speed, st.yawRate, u.spec && u.spec.vmax);
      o.tracks.gain.gain.setTargetAtTime(vol * k.gain * 0.6, t, 0.15);
      o.tracks.src.playbackRate.setTargetAtTime(k.rate, t, 0.15);
    }
    o.filt.frequency.setTargetAtTime(Math.min(inside ? 2200 : 16000, d > 60 ? Math.max(700, 14000 - d * 28) : 16000), t, 0.2);
    for (const id of engineEvents(o.ev, { running: true, rpm, speed: st.speed }, t)) {
      const at = { x: st.x, y: st.y, z: st.z };
      if (id === 'turbine_spool_up' && eng.rev) play(eng.rev, { at, ref, vol: 0.9 * eng.vol, rate: eng.rate });
      else if (id === 'turbine_spool_down' && eng.stop) play(eng.stop, { at, ref, vol: 0.8 * eng.vol });
    }
  }
  for (const [k, o] of others) {
    if (keep.has(k)) continue;
    for (const L of [o.idle, o.drive, o.tracks]) { if (!L) continue; L.gain.gain.setTargetAtTime(0, t, 0.12); try { L.src.stop(t + 0.7); } catch { /* already stopped */ } }
    setTimeout(() => { try { o.filt.disconnect(); } catch { /* gone */ } }, 900);
    others.delete(k);
  }
}

/** The mix as it stands (for checks): each loop's volume and cut-off, and each other vehicle's
 *  voices' volumes and cut-off. */
export function mixLevels() {
  const L = {}, O = {};
  for (const [id, l] of Object.entries(loops)) L[id] = { vol: l.gain.gain.value, cut: l.filt.frequency.value };
  for (const [k, o] of others) O[k] = { vol: o.idle.gain.gain.value + o.drive.gain.gain.value + (o.tracks ? o.tracks.gain.gain.value : 0), cut: o.filt.frequency.value };
  return { loops: L, others: O };
}

// ---- one-shots ---------------------------------------------------------------------------------
/** How the hull muffles a voice outside: lowpass cut-off (Hz) and volume. */
export const HULL_VOICE = { cut: 550, vol: 0.4 };
/** ... and how it muffles and quietens everything else outside (but not what's on the tank itself,
 *  within `near` m: a round striking the armour rings loud inside). */
export const HULL = { near: 6, cut: 3500, vol: 0.55 };

/** What the hull does to a sound d m from a crew member inside: { vol (× its volume), cut (lowpass
 *  Hz) }. civ: a person's voice. Outside the tank (or the hatch open) nothing: { vol 1, cut ∞ }. */
export function throughHull(d, inside, civ) {
  if (!inside) return { vol: 1, cut: Infinity };
  if (civ) return { vol: HULL_VOICE.vol, cut: HULL_VOICE.cut };
  if (d < HULL.near) return { vol: 1, cut: HULL.cut };
  return { vol: HULL.vol, cut: HULL.cut };
}

export function setListener(x, y, z, inside) { lis.x = x; lis.y = y; lis.z = z; lis.inside = inside; }
/** Where the ear is: { x, y, z, inside } (the camera; inside the tank or not). */
export const listenerAt = () => lis;

/**
 * Play a sound. o: { vol, rate, at: {x,y,z} (a place in the world), ref (m at which it's at full
 * volume), near (no travel delay) }.
 */
let tally = null;
/** Count the one-shots played from now (for checking): returns the counts, kept up to date; off
 *  with false. */
export function tallyPlays(on = true) { tally = on ? {} : null; return tally; }

export function play(id, o = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const R = resolve(id);
  const buf = R.buf;
  if (!buf) return;
  let vol = (o.vol ?? 1) * R.vol, delay = 0, cut = R.cut;
  if (o.at) {
    const d = Math.hypot(o.at.x - lis.x, o.at.y - lis.y, o.at.z - lis.z);
    const ref = o.ref ?? 30;
    vol *= 1 / (1 + Math.max(0, d - ref) / ref);
    if (vol < 0.01) return;
    if (!o.near && d > 80) delay = d / 343;
    cut = Math.min(cut, d > 200 ? Math.max(900, 14000 - d * 9) : 20000);
    // heard from inside the tank: everything outside duller and quieter; people a murmur, the
    // words lost (out of the hatch or in the outside view they're clear)
    const H = throughHull(d, lis.inside, META[id] && META[id].civ);
    cut = Math.min(cut, H.cut); vol *= H.vol;
  }
  if (o.cut) cut = Math.min(cut, o.cut);
  if (tally) tally[id] = (tally[id] || 0) + 1;
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.playbackRate.value = (o.rate ?? 1) * R.rate * (0.96 + Math.random() * 0.08);
  const g = ctx.createGain(); g.gain.value = vol;
  let node = s;
  if (cut < 19000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; node.connect(f); node = f; }
  if (META[id] && META[id].radio) node = radioBand(node);
  node.connect(g).connect(master);
  // o.chain: straight on from the end of the words of the crew line playing, skipping the silence
  // at the end of that one and at the start of this one ("Hind!" + "Bearing zero-four-five!")
  const rate = s.playbackRate.value;
  const [lead, tail] = o.chain ? quiet(buf) : [0, buf.duration];
  if (o.chain) delay = Math.max(delay, voiceWords - ctx.currentTime + 0.03);
  s.start(ctx.currentTime + delay, lead);
  // o.dur: only so long (a burst of fire shorter than its recording), then a quick fade
  if (o.dur) {
    const end = ctx.currentTime + delay + o.dur;
    g.gain.setValueAtTime(vol, Math.max(ctx.currentTime, end - 0.06)); g.gain.linearRampToValueAtTime(0, end);
    try { s.stop(end + 0.02); } catch { /* already over */ }
  }
  if (META[id] && META[id].radio) radioAir(s, ctx.currentTime + delay, (buf.duration - lead) / rate, vol, o.chain);
  // one intercom: a new crew or radio line cuts off the one before (a chained one starts after it)
  if (META[id] && META[id].voice && !o.at) {
    if (voiceSrc && !o.chain) { try { voiceSrc.stop(ctx.currentTime + 0.05); } catch { /* already over */ } }
    voiceSrc = s;
    voiceEnd = ctx.currentTime + delay + (buf.duration - lead) / rate;
    voiceWords = ctx.currentTime + delay + ((o.chain ? tail : quiet(buf)[1]) - lead) / rate;
  }
}
let voiceSrc = null, voiceEnd = 0, voiceWords = 0;
/** Cuts off the voice line that's being said (a skipped fly-over's narration). */
export function hushVoice() {
  if (voiceSrc && ctx) { try { voiceSrc.stop(ctx.currentTime + 0.05); } catch { /* already over */ } }
  voiceSrc = null; voiceEnd = 0; voiceWords = 0;
}

// ---- the radio: a line marked radio (sounds.js) is played as if over a military set: the voice
// squeezed into a narrow band and driven a little hard, a hiss under it, and the squelch breaking
// as the key is pressed and released ----
let hissBuf = null, crunch = null;
// drive: how hard the voice is pushed into the radio's distortion; level: brings the line back to
// the loudness it has without the radio (the presence boost adds some)
const RADIO = { drive: 1.8, level: 0.62 };
/** A voice through the radio's band: no bass or top, a nasal middle, a touch of distortion. */
function radioBand(node) {
  const f = (type, freq, o = {}) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; if (o.q) b.Q.value = o.q; if (o.gain) b.gain.value = o.gain; return b; };
  if (!crunch) { crunch = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; crunch[i] = Math.tanh(x * RADIO.drive) / RADIO.drive; } } // as loud as it was, the peaks squashed
  const ws = ctx.createWaveShaper(); ws.curve = crunch; ws.oversample = '2x';
  const out = ctx.createGain(); out.gain.value = RADIO.level;
  node.connect(f('highpass', 380, { q: 0.9 })).connect(f('peaking', 1700, { q: 1.1, gain: 6 })).connect(ws).connect(f('lowpass', 3000, { q: 0.9 })).connect(f('highpass', 300)).connect(out);
  return out;
}
/** The air round a radio line: a squelch burst as it opens, hiss while he talks, a burst as it
 *  closes. Stops with the line if a newer one cuts it off. A line chained on to the one before
 *  ("Sabre Two," + "contact, armor!") is the same transmission: no squelch at the join, the
 *  hiss runs on, and the key comes up at the end of the second. */
let lastAir = null;
function radioAir(src, at, dur, vol, chain) {
  if (!hissBuf) { hissBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hissBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = noise(); }
  const band = () => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 2200; b.Q.value = 0.7; return b; };
  const n = ctx.createBufferSource(); n.buffer = hissBuf; n.loop = true;
  const g = ctx.createGain(), v = vol * 0.07, end = at + dur;
  const join = chain && lastAir && lastAir.end > ctx.currentTime && lastAir.end + 0.3 > at;
  if (join) {
    // the line before keeps its hiss up to this one's start, then hands over: no key-up
    const p = lastAir;
    try { const from = Math.max(ctx.currentTime, Math.min(at, p.end) - 0.001); p.g.gain.cancelScheduledValues(from); p.g.gain.setValueAtTime(p.v, from); p.g.gain.setValueAtTime(p.v, at); p.g.gain.linearRampToValueAtTime(0, at + 0.05); p.n.stop(at + 0.06); } catch { /* already over */ }
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.05);
  } else {
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * 0.5, at + 0.01); g.gain.linearRampToValueAtTime(v, at + 0.08); // key down: the squelch breaks
  }
  g.gain.setValueAtTime(v, end); g.gain.linearRampToValueAtTime(vol * 0.45, end + 0.01); g.gain.linearRampToValueAtTime(0, end + 0.12); // key up
  n.connect(band()).connect(g).connect(master);
  n.start(at, Math.random() * 0.5); n.stop(end + 0.13);
  lastAir = { g, n, v, end };
  src.addEventListener('ended', () => { if (ctx.currentTime < end - 0.05) { try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(0, ctx.currentTime + 0.02); n.stop(ctx.currentTime + 0.03); } catch { /* already over */ } } });
}
/** Where the sound in a buffer starts and ends, s (the silence before and after it trimmed). */
function quiet(buf) {
  if (buf.quiet) return buf.quiet;
  const d = buf.getChannelData(0), n = d.length, th = 0.02;
  let a = 0, b = n - 1;
  while (a < n && Math.abs(d[a]) < th) a++;
  while (b > a && Math.abs(d[b]) < th) b--;
  buf.quiet = a >= n ? [0, buf.duration] : [Math.max(0, a / buf.sampleRate - 0.01), Math.min(buf.duration, (b + 1) / buf.sampleRate + 0.04)];
  return buf.quiet;
}
/** Seconds until the crew line now playing has finished (0 if none). */
export function voiceRemaining() { return ctx ? Math.max(0, voiceEnd - ctx.currentTime) : 0; }

// ---- set-up ------------------------------------------------------------------------------------
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
  master = ctx.createGain();
  master.gain.value = volume * duck;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.25;
  master.connect(comp).connect(ctx.destination);
  makeSynth();
  for (const id of LOOP_IDS) startLoop(id);
  loadRecordings();
}
let duck = 1; // the battle's sound turned down (1: not): the aftermath of a lost mission
function applyGain(tc = 0) {
  if (!master) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  if (tc > 0) master.gain.setTargetAtTime(volume * duck, t, tc); else master.gain.setValueAtTime(volume * duck, t);
}
export function setVolume(v) { volume = v; applyGain(); }
/** Turn the whole mix down to f of the volume setting (1 puts it back), over about tc seconds. */
export function setDuck(f, tc = 0.8) { duck = f; applyGain(tc); }
export function suspendAudio() { if (ctx && ctx.state === 'running') ctx.suspend(); }
export function resumeAudio() { if (ctx && ctx.state === 'suspended') ctx.resume(); }
/** How many of the game's sounds have recordings (for the options screen). */
export const recordingCount = () => ({ have: Object.keys(RECS).length, of: SOUNDS.length });
