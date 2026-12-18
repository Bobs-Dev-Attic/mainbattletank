# Abrams MBT: working notes

## Every change
1. Bump `version` in `package.json` (patch for fixes and small additions, minor for new features
   or missions).
2. Add a section for that version at the top of `CHANGELOG.md`, written for players. CI makes it
   the release notes, and the menu shows it as WHAT'S NEW (read from the changelog at build time),
   with the version and build next to the title.
3. Run `npm run lint` and `npm test`, then commit and push. Every change gets its own commit.
4. Open a pull request to `main` and merge it once its checks pass, so the update is published.

Pushes to `main` publish a numbered GitHub release that installed copies update from (see
README, "Automatic updates"). The APK must be signed with the key in the
`ANDROID_DEBUG_KEYSTORE_B64` secret, or updates won't install.

## Constraints
- Landscape only: `android:screenOrientation="sensorLandscape"`; the browser build locks or asks
  to rotate.
- No image files: models and textures are made in code.
- Sounds: every id in `src/sounds.js` has a synthesized placeholder in `src/audio.js`; the user
  makes recordings in ComfyUI and drops them in `public/sfx/` as `<id>.mp3` (or `<id>_NN.mp3`).
  A new sound needs an entry in `src/sounds.js` (with a prompt), a placeholder, and
  `npm run sounds:doc`. The build re-encodes smaller copies into `dist/sfx/` with ffmpeg
  (`scripts/compress-sfx.mjs`); the files in `public/sfx/` are the user's originals: never
  re-encode or overwrite them.
- Capacitor's CLI needs Node 24.
