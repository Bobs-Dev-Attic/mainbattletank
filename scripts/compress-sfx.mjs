// Re-encodes the recordings for the build, so the app download stays small. The originals in
// public/sfx/ are never touched: vite copies them into dist/sfx/, and this replaces those copies
// with smaller ones (vite.config.js runs it after every production build).
//
// Phone speakers and headphones in a tank game don't need studio MP3s, and the game plays every
// sound from one point (no stereo panning), so:
//   voices (vo_*, civ_*)  mono, 32 kHz, 48 kbps
//   loops                 stereo, 96 kbps (the engine and the weather fill the room)
//   everything else       mono, 64 kbps
// A file is only replaced if the new one is smaller. Encoded files are kept in
// node_modules/.cache/sfx/, by content, so a build only encodes what has changed.
//
// SFX_RAW=1 npm run build   skips it (the originals go into the build as they are).
// Without ffmpeg on the machine it warns and skips.

import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, mkdirSync, existsSync, copyFileSync, renameSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOUNDS, recordingsFor } from '../src/sounds.js';

export const PROFILES = {
  voice: ['-ac', '1', '-ar', '32000', '-b:a', '48k'],
  loop: ['-ac', '2', '-b:a', '96k'],
  fx: ['-ac', '1', '-b:a', '64k'],
};
const BY_ID = new Map(SOUNDS.map((s) => [s.id, s]));

/** Which profile a recording's sound id is encoded with. */
export function profileOf(id) {
  const s = BY_ID.get(id);
  if (s?.loop) return 'loop';
  if (s?.voice || /^(vo|civ)_/.test(id)) return 'voice';
  return 'fx';
}

function encode(src, out, args) {
  return new Promise((resolve) => {
    const tmp = `${out}.tmp.mp3`;
    const p = spawn('ffmpeg', ['-v', 'error', '-y', '-i', src, '-map', '0:a:0', '-map_metadata', '-1', ...args, '-c:a', 'libmp3lame', tmp]);
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => resolve(e.message));
    p.on('close', (code) => {
      if (code === 0) { renameSync(tmp, out); resolve(null); } else resolve(err.trim() || `ffmpeg exited ${code}`);
    });
  });
}

/** Re-encodes the MP3s in dir in place. Returns { files, before, after, encoded, failed }. */
export async function compressSfx(dir, { cache = fileURLToPath(new URL('../node_modules/.cache/sfx/', import.meta.url)), log = console.log } = {}) {
  const stats = { files: 0, before: 0, after: 0, encoded: 0, failed: 0 };
  if (!existsSync(dir)) return stats;
  if (spawnSync('ffmpeg', ['-version']).error) {
    // (in CI that would ship a four times bigger app without anyone noticing)
    if (process.env.CI) throw new Error('compress-sfx: ffmpeg not found');
    log('compress-sfx: ffmpeg not found, the recordings go in uncompressed');
    return stats;
  }
  mkdirSync(cache, { recursive: true });
  const files = readdirSync(dir).filter((f) => /\.mp3$/i.test(f)).sort();
  const ids = recordingsFor(files);
  const idOf = {};
  for (const [id, list] of Object.entries(ids)) for (const f of list) idOf[f] = id;
  const jobs = files.filter((f) => idOf[f]).map((f) => {
    const path = join(dir, f), args = PROFILES[profileOf(idOf[f])];
    const key = createHash('sha1').update(readFileSync(path)).update(args.join(' ')).digest('hex');
    return { f, path, args, out: join(cache, `${key}.mp3`) };
  });
  // (files with the same content share one encode: two at once would write the same file)
  const pending = new Map();
  const made = (j) => {
    if (!pending.has(j.out)) pending.set(j.out, existsSync(j.out) ? Promise.resolve(null) : encode(j.path, j.out, j.args).then((err) => { if (!err) stats.encoded++; return err; }));
    return pending.get(j.out);
  };
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const j = jobs[next++];
      const err = await made(j);
      if (err) { stats.failed++; log(`compress-sfx: ${j.f} kept as it is (${err.split('\n')[0]})`); continue; }
      const a = statSync(j.path).size, b = statSync(j.out).size;
      stats.files++; stats.before += a; stats.after += Math.min(a, b);
      if (b < a) copyFileSync(j.out, j.path);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, cpus().length) }, worker));
  const mb = (n) => (n / 1e6).toFixed(1);
  log(`compress-sfx: ${stats.files} recordings, ${mb(stats.before)} MB -> ${mb(stats.after)} MB (${stats.encoded} encoded, the rest from the cache)`);
  return stats;
}

// node scripts/compress-sfx.mjs <dir>: compress a folder of copies by hand
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.argv[2]) { console.log('usage: node scripts/compress-sfx.mjs <folder of copies>'); process.exit(1); }
  if (resolve(process.argv[2]) === fileURLToPath(new URL('../public/sfx', import.meta.url))) { console.log('compress-sfx: not public/sfx: those are the originals'); process.exit(1); }
  await compressSfx(process.argv[2]);
}
