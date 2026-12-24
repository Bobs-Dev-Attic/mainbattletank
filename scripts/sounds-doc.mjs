// Writes docs/SOUNDS.md from the list in src/sounds.js: every sound the game plays, the file
// name it looks for, its length and a prompt for generating it (npm run sounds:doc). And
// docs/placeholder-voices.csv: every spoken line still without a recording, with its words, the
// voice, the language, the sound around it, a translation, how long to say it in, and the whole
// prompt to paste into ComfyUI. And docs/placeholder-sounds.csv: every sound effect still on its
// placeholder, with its length. The sheets list only what is still to make: a recorded sound comes
// off, and an empty sheet goes.
import { writeFileSync, readdirSync, readFileSync, existsSync, rmSync } from 'node:fs';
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
  start or end to them and an even level throughout. The game trims any silence at the ends, evens
  out slow drift and crossfades the end into the start over half a second, but a steadier take
  loops better. It changes the playback rate with speed and load, so record them at a middling pitch.
- **One-shots** should start right on the sound (trim any silence before it).
- **Voices** are optional: the words are shown on screen anyway.
  - **Civilians** (\`civ_*\`) are people in the street: record them natural, with no radio or
    intercom filter, just the street around them.
  - **The crew and the military** on the radio or the tank's intercom (their prompts say so) want
    that filter on the recording. The exception is the lines marked \`radio\` in \`src/sounds.js\`
    (the wingmen's calls and the medevac): the game puts those through a radio itself, so a clean
    take works there too.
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
const MORE = new URL('../docs/more-takes.csv', import.meta.url);
const old = {};
for (const file of [MORE, CSV]) {
  if (!existsSync(file)) continue;
  const [head, ...rows] = parseCsv(readFileSync(file, 'utf8'));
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
/** Write a sheet of what is still wanted; with nothing left to make, take the sheet away. */
function sheet(file, head, rows) {
  if (rows.length) writeFileSync(file, [head, ...rows].join('\n') + '\n');
  else if (existsSync(file)) rmSync(file);
}
const cell = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
/** A spoken line's row of the sheet: id, voice, quote, language, sound, translation, seconds. */
function voiceRow(s) {
  const m = /^(.*?):\s*"([^"]*)"\s*,?\s*(.*)$/.exec(s.prompt);
  if (!m) return null;
  const lang = s.civ ? LANG_OF[s.id.split('_').pop()] || 'English' : 'English';
  const o = old[s.id];
  const voice = o ? o.Voice : m[1].replace(/, speaking [A-Za-z ]+$/, '');
  const quote = o ? o.Quote : m[2];
  const sound = o ? o.Sound : m[3].replace(/\s*\([^)]*\)\s*/g, ' ').trim() || (/intercom/.test(voice) ? 'tank intercom' : '');
  return [s.id, voice, quote, o ? o.Language : lang, sound, o && o.Translation ? o.Translation : s.en || '', speak(quote, s.sec, lang)];
}
/** The whole prompt for a row, ready to paste into ComfyUI: the voice, the language when it isn't
 *  English, the words in quotes, then the sound around them. */
function voicePrompt([, voice, quote, lang, sound]) {
  const speaking = lang && lang !== 'English' && !/speaking /.test(voice) ? `, speaking ${lang}` : '';
  return `${voice}${speaking}: "${quote}"${sound ? `, ${sound}` : ''}`;
}
const lines = [];
for (const s of SOUNDS) {
  if (!s.voice || have[s.id] || s.net) continue; // (the platoon net has its own sheet)
  const row = voiceRow(s);
  if (row) lines.push([...row, voicePrompt(row)].map(cell).join(','));
}
sheet(CSV, 'Id,Voice,Quote,Language,Sound,Translation,Seconds,Prompt', lines);
console.log(`docs/placeholder-voices.csv: ${lines.length} lines without a recording`);

// ---- docs/placeholder-sounds.csv ----
// Every sound effect (not a voice) still on its synthesized placeholder: what to generate, and how
// long. Loops are seamless beds the game repeats and crossfades; one-shots start right on the sound.
const SFX_CSV = new URL('../docs/placeholder-sounds.csv', import.meta.url);
const fx = SOUNDS.filter((s) => !s.voice && !have[s.id])
  .map((s) => [s.id, s.loop ? 'loop' : 'one-shot', s.sec, s.prompt].map((v) => cell(String(v))).join(','));
sheet(SFX_CSV, 'Id,Kind,Seconds,Prompt', fx);
console.log(`docs/placeholder-sounds.csv: ${fx.length} sounds without a recording`);

// ---- docs/more-takes.csv ----
// The civilians' voices that have a recording but too few takes for a crowd, where each is heard
// over and over: under TAKES. Takes: how many there are now; Wanted: how many more to make. New
// takes go in as <id>_04.mp3 and on (or a ComfyUI batch, renumbered on the way in). With none
// short, the sheet is taken away.
const TAKES = 3;
const more = [];
for (const s of SOUNDS) {
  if (!s.id.startsWith('civ_') || !have[s.id] || have[s.id].length >= TAKES) continue;
  const row = s.voice ? voiceRow(s) : [s.id, '', '', '', s.prompt, '', String(s.sec)];
  if (!row) continue;
  more.push([...row, String(have[s.id].length), String(TAKES - have[s.id].length)].map(cell).join(','));
}
sheet(MORE, 'Id,Voice,Quote,Language,Sound,Translation,Seconds,Takes,Wanted', more);
console.log(`docs/more-takes.csv: ${more.length} civilian sounds that want more takes`);

// ---- docs/bearing-callouts.csv ----
// The commander's contact calls still to record, made as one set in one voice: the target words
// ("Hind!") and the 72 bearings ("Bearing zero-four-five!") the game plays straight after them.
// Those already recorded are left off; with all of them done, the sheet is taken away.
const BEARINGS = new URL('../docs/bearing-callouts.csv', import.meta.url);
const calls = SOUNDS.filter((s) => (s.id.startsWith('vo_tgt_') || s.id.startsWith('vo_bearing_')) && !have[s.id])
  .map((s) => { const r = voiceRow(s); return [r[0], r[2], r[1], r[6]].map(cell).join(','); });
sheet(BEARINGS, 'Id,Quote,Voice,Seconds', calls);
console.log(`docs/bearing-callouts.csv: ${calls.length} target words and bearings to record`);

// ---- docs/platoon-radio.csv ----
// The platoon net (0.126.0): every call sign and every line still to record, by speaker. Each tank
// has its own voice: keep one speaker for every row of his voice. The game plays a call sign and a
// line straight after each other as one transmission ("Warhorse Three," + "contact, tank," +
// "left front!"), so trim the silence, and no breath between. With all of them done, the sheet goes.
const NET = new URL('../docs/platoon-radio.csv', import.meta.url);
const WHO = { p: 'P: One, the platoon leader (you)', a: 'A: Two and Five', b: 'B: Three and Six', c: 'C: Four, the platoon sergeant' };
const net = SOUNDS.filter((s) => s.net && !have[s.id])
  .sort((x, y) => x.net.localeCompare(y.net) || (x.id.startsWith('vo_r') ? 1 : 0) - (y.id.startsWith('vo_r') ? 1 : 0))
  .map((s) => { const r = voiceRow(s); const how = /, on the platoon radio, (.*)$/.exec(r[1]); return [s.id, WHO[s.net], r[1].replace(/, on the platoon radio, .*$/, ''), r[2], r[6], how ? how[1] : ''].map(cell).join(','); });
sheet(NET, 'Id,Speaker,Voice,Quote,Seconds,Notes', net);
console.log(`docs/platoon-radio.csv: ${net.length} call signs and platoon lines to record`);
