// Writes docs/SOUNDS.md from the list in src/sounds.js: every sound the game plays, the file
// name it looks for, its length and a prompt for generating it (npm run sounds:doc). And
// docs/placeholder-voices.csv: every spoken line still without a recording, with its words, the
// voice, the language, the sound around it, a translation, and how long to say it in. And
// docs/placeholder-sounds.csv: every sound effect still on its placeholder, with its length.
import { writeFileSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { SOUNDS, recordingsFor, CIV_LANGS } from '../src/sounds.js';

const have = recordingsFor(readdirSync(new URL('../public/sfx/', import.meta.url)));
const row = (s) => `| \`${s.id}\` | ${s.loop ? 'loop' : s.voice ? 'voice' : 'one-shot'} | ${s.sec} s | ${have[s.id] ? `✅ ${have[s.id].join(', ')}` : 'placeholder'} | ${s.prompt} |`;
const fresh = SOUNDS.filter((s) => s.since);
const sect = fresh.length ? `
## New and borrowed sounds

Sounds added since the last recording pass, newest first, and what they stand in for until they
have a recording of their own. Where a sound was \`borrowed\` from a recorded sound, that recording
is still what plays for the old use, but the new weapon only sounds like it until you make this one
(recording it, or giving it a take, is what makes it sound right).

| id | since | stood in for | status |
| --- | --- | --- | --- |
${[...fresh].reverse().map((s) => `| \`${s.id}\` | ${s.since} | ${s.was ? `\`${s.was}\`` : s.voice ? 'nothing (silent, the words show on screen)' : 'nothing'} | ${have[s.id] ? '✅ recorded' : 'needs a recording'} |`).join('\n')}
` : '';
const md = `# Sounds

Every sound in the game is synthesized as a placeholder until a recording replaces it. To replace
one, put a file named after its id in \`public/sfx/\`: \`main_gun.mp3\` (or \`.ogg\`, \`.wav\`, \`.flac\`,
\`.m4a\`). For variety, give several takes as \`main_gun_01.mp3\`, \`main_gun_02.mp3\`…: each time the
sound plays, one is picked at random. Rebuild (or restart \`npm run dev\`) and the game uses them;
the menu says how many of the ${SOUNDS.length} sounds are recordings.

Making them in ComfyUI: the prompts below are starting points for a text-to-audio model (Stable
Audio Open, for instance). Tips:
- **Loops** (the turbine, the tracks, the turret drive, the hum, the wind) should be steady, with no
  start or end to them; the game crossfades each loop's last 0.15 s into its start, and changes the
  playback rate with speed and load, so record them at a middling pitch.
- **One-shots** should start right on the sound (trim any silence before it).
- **Voices** are optional: the words are shown on screen anyway. A text-to-speech node with a
  radio/intercom filter works well.
- Mono or stereo, any sample rate. Normalise to about -1 dBFS peak; the game sets the levels.

This table is made from \`src/sounds.js\` by \`npm run sounds:doc\` (run it again to update the
status column after adding files).
${sect}
## All sounds

| id | kind | length | status | prompt |
| --- | --- | --- | --- | --- |
${SOUNDS.map(row).join('\n')}
`;
writeFileSync(new URL('../docs/SOUNDS.md', import.meta.url), md);
console.log(`docs/SOUNDS.md: ${SOUNDS.length} sounds, ${Object.keys(have).length} recorded`);

// ---- docs/placeholder-voices.csv ----
// Rows already in the sheet keep their wording (some were tidied, and the translations were added by
// hand); new lines are filled in from their prompts.
const CSV = new URL('../docs/placeholder-voices.csv', import.meta.url);
function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const old = {};
if (existsSync(CSV)) {
  const [head, ...rows] = parseCsv(readFileSync(CSV, 'utf8'));
  for (const r of rows) if (r[0]) old[r[0]] = Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']));
}
const LANG_OF = Object.fromEntries(Object.entries(CIV_LANGS).map(([k, v]) => [k, v]));
/** About how long to say a line in, s: brisk radio speech, a beat for each pause, never longer
 *  than its slot. */
function speak(quote, sec, lang) {
  const words = quote.split(/\s+/).filter(Boolean).reduce((n, w) => n + Math.max(1, w.split('-').length), 0);
  const pauses = (quote.match(/[.!?,…]/g) || []).length;
  const rate = lang === 'English' ? 3 : 2.6; // words a second
  return Math.min(sec, Math.max(0.6, words / rate + pauses * 0.12 + 0.2)).toFixed(1);
}
const cell = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const lines = [];
for (const s of SOUNDS) {
  if (!s.voice || have[s.id]) continue;
  const m = /^(.*?):\s*"([^"]*)"\s*,?\s*(.*)$/.exec(s.prompt);
  if (!m) continue;
  const lang = s.civ ? LANG_OF[s.id.slice(-2)] || 'English' : 'English';
  const o = old[s.id];
  const voice = o ? o.Voice : m[1].replace(/, speaking [A-Za-z ]+$/, '');
  const quote = o ? o.Quote : m[2];
  const sound = o ? o.Sound : m[3].replace(/\s*\([^)]*\)\s*/g, ' ').trim() || (/intercom/.test(voice) ? 'tank intercom' : '');
  lines.push([s.id, voice, quote, o ? o.Language : lang, sound, o && o.Translation ? o.Translation : s.en || '', speak(quote, s.sec, lang)].map(cell).join(','));
}
writeFileSync(CSV, ['Id,Voice,Quote,Language,Sound,Translation,Seconds', ...lines].join('\n') + '\n');
console.log(`docs/placeholder-voices.csv: ${lines.length} lines without a recording`);

// ---- docs/placeholder-sounds.csv ----
// Every sound effect (not a voice) still on its synthesized placeholder: what to generate, and how
// long. Loops are seamless beds the game repeats and crossfades; one-shots start right on the sound.
const SFX_CSV = new URL('../docs/placeholder-sounds.csv', import.meta.url);
const fx = SOUNDS.filter((s) => !s.voice && !have[s.id])
  .map((s) => [s.id, s.loop ? 'loop' : 'one-shot', s.sec, s.prompt].map((v) => cell(String(v))).join(','));
writeFileSync(SFX_CSV, ['Id,Kind,Seconds,Prompt', ...fx].join('\n') + '\n');
console.log(`docs/placeholder-sounds.csv: ${fx.length} sounds without a recording`);
