// Writes docs/SOUNDS.md from the list in src/sounds.js: every sound the game plays, the file
// name it looks for, its length and a prompt for generating it (npm run sounds:doc).
import { writeFileSync, readdirSync } from 'node:fs';
import { SOUNDS, recordingsFor } from '../src/sounds.js';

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
