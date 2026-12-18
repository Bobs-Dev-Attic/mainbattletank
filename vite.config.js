import { defineConfig } from 'vite';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compressSfx } from './scripts/compress-sfx.mjs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// The sound recordings present in public/sfx/ (made in ComfyUI: see docs/SOUNDS.md). The game
// plays a recording wherever one exists and synthesizes a placeholder for the rest, so only the
// files listed here are ever fetched. Restart `npm run dev` after adding files.
const sfxDir = new URL('./public/sfx/', import.meta.url);
const SFX = existsSync(sfxDir) ? readdirSync(sfxDir).filter((f) => /\.(mp3|ogg|wav|flac|m4a)$/i.test(f)).sort() : [];

// What's new: this version's section of CHANGELOG.md, shown on the menu.
function changes(version) {
  const md = readFileSync(new URL('./CHANGELOG.md', import.meta.url), 'utf8');
  const out = [];
  let on = false;
  for (const line of md.split('\n')) {
    if (line.startsWith('## ')) { if (on) break; on = line.slice(3).trim().split(' ')[0] === version; continue; }
    if (!on) continue;
    if (line.startsWith('- ')) out.push(line.slice(2).trim());
    else if (line.trim() && out.length) out[out.length - 1] += ` ${line.trim()}`;
  }
  return out;
}

export default defineConfig({
  plugins: [{
    // Smaller copies of the recordings in the build; public/sfx/ keeps the originals
    // (scripts/compress-sfx.mjs). SFX_RAW=1 skips it.
    name: 'compress-sfx',
    apply: 'build',
    async closeBundle() {
      if (process.env.SFX_RAW) return;
      await compressSfx(fileURLToPath(new URL('./dist/sfx/', import.meta.url)));
    },
  }],
  base: './', // relative asset paths so the bundle works inside the Android WebView
  define: {
    // Build number baked into the web bundle (CI run number; 0 for local builds).
    __BUILD__: JSON.stringify(Number(process.env.BUILD_NUMBER || 0)),
    // Version from package.json (see CHANGELOG.md).
    __VERSION__: JSON.stringify(pkg.version),
    __SFX_FILES__: JSON.stringify(SFX),
    __CHANGES__: JSON.stringify(changes(pkg.version)),
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1500,
    // three.js in a chunk of its own: it changes only on an upgrade, so the browser keeps it
    // cached while the game's own code changes from build to build.
    rolldownOptions: {
      output: { advancedChunks: { groups: [{ name: 'vendor', test: /node_modules[\\/](three)[\\/]/ }] } },
    },
  },
});
