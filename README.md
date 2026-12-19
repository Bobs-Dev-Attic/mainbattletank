# Abrams MBT

A low-poly modern main battle tank simulator for Android: command an M1A2 Abrams and its
platoon in a desert valley, from any seat in the tank.

Built with **Three.js** and **Vite**, packaged for Android with **Capacitor**, on the same setup as
[MachineGunner](https://github.com/Bobs-Dev-Attic/MachineGunner) and
[P-51](https://github.com/Bobs-Dev-Attic/p-51), including the automatic updates. No image files:
the tanks, the desert and the town are built from code. Every sound has a synthesized placeholder
until a recording replaces it (see [docs/SOUNDS.md](docs/SOUNDS.md): file names and ComfyUI prompts).

## Crew stations
Take any seat with the tabs at the top right; the computer crew mans the others.

| Station | What you do |
| --- | --- |
| **DRV** Driver | Stick = throttle and steering (neutral steer on the spot with no throttle). Vision-block view with speed, turbine and attitude |
| **GNR** Gunner | Primary sight (3×, 10×, 25×, thermal). Lays the 120 mm gun and the coax M240. Laser rangefinder, ballistic computer (superelevation per round), lead from your tracking rate. On the move, the commander calls out obstacles ahead. SABOT / HEAT / HE, a 5 s loader cycle, 42 rounds |
| **CDR** Commander | The CROWS remote weapon station with the M2 .50, independently stabilized. **DESIG** (hunter-killer) slews the turret onto your line of sight and hands the target to the gunner |
| **LDR** Loader | Head out over the hatch behind the M240 on its skate mount |
| **PLT** Platoon | Tactical map: tap to send the platoon (in WEDGE, LINE, COLUMN or ECHELON), FOLLOW ME, HOLD, WEAPONS FREE / HOLD FIRE, SPEED, and whether your own tank goes too |

A heading-up minimap (400 m) sits on the left of the HUD at every station but the platoon map.
At the weapon stations a pad at the bottom gives orders to the driver: MOVE (tap again for faster),
STOP, BACK, and ◀ ▶ to turn. VIEW switches between the sight and the outside view.

Keyboard in a browser: WASD or arrows, Space fire, C coax, L lase, R ammo, E designate, Z zoom,
T thermal, V view, 1–5 stations, F/G/H driver move/stop/back, `,` `.` turn, P pause.

## Missions
| Mission | |
| --- | --- |
| Practice range | Start here: a driving course through gates, over earth berms and through hollows, with two firing points (stationary and moving vehicles, pop-up infantry). Nobody shoots back |
| Gunnery range | Ten targets from 700 to 2,400 m, two of them moving, against the clock |
| Fire support range | Call in the Paladin guns, MLRS rockets, an A-10, an F-117 and an Apache on target areas downrange; quick reloads, nobody shoots back |
| Tank battle | Three waves of enemy armour down the valley, with the platoon |
| Town assault | Clear a town held by RPG teams, technicals, fighting vehicles and a tank |
| Hold the line | Five minutes holding a ridge; three breakthroughs and you lose |
| Free drive | No enemy: drive, try the stations, knock down walls |

## How it works
- **Tracks** (`src/tracks.js`): each track is a belt wrapped round the drive sprocket, the return
  rollers, the idler and the seven road wheels. Every frame the tangent lines and arcs are worked out
  from where the road wheels are (each rides its own torsion bar over the ground), and every link is
  placed along the belt by arc length, so links climb round the sprocket, sag between the wheels and
  follow the suspension, and the belt circulates at each track's own speed (opposite ways in a
  pivot turn). Wheels and sprockets turn to match. All instanced: one draw call per part.
- **Driving** (`src/vehicle.js`): power-limited acceleration (1,500 hp turbine, 62 t, governed at
  67 km/h), brakes, slopes, skid steering; the hull squats, dives and leans on its suspension.
- **Gunnery** (`src/ballistics.js`): rounds fly with drag and gravity; the fire-control computer
  solves superelevation for the lased range. Armour by face: the Abrams' front shrugs off what its
  sides cannot. Every test is in `test/`.

## Building
```bash
npm install
npm run dev
```
opens the game in a browser. `npm test` runs the unit tests, `npm run lint` the linter.
`dev/viewer.html` (with `npm run dev`) shows one model alone: `?m=abrams|enemy|ifv|truck&cam=x,y,z`.
`npm run build` also re-encodes smaller copies of the recordings into `dist/sfx/` with ffmpeg
(voices mono 48 kbps, loops stereo 96 kbps, the rest mono 64 kbps; `public/sfx/` keeps the
originals; `SFX_RAW=1` skips it). `npm run sounds:doc` rewrites docs/SOUNDS.md; `npm run icons` renders `art/icon.svg` into the app icons.

The Android app is built by CI (`.github/workflows/android.yml`), or locally with Node 24, JDK 21
and the Android SDK: `npm run android:apk`.

### Versions
The version lives in `package.json` and is listed in [CHANGELOG.md](CHANGELOG.md). CI numbers every
build (`build-N`, which becomes the APK's `versionCode`). The menu shows **vX.Y.Z · build N**.

### Automatic updates
Every push to the default branch builds the APK and publishes it as a GitHub release
(`build-N`, with `abrams-mbt-build-N.apk`). The installed game checks for a newer release every
time it starts or comes back to the front (and every half hour on the menu), downloads it in the
background and shows **INSTALL UPDATE**; one tap opens Android's installer (Android always asks you
to confirm). To only download when you ask, set Options → Updates → *Only when I check*.

**Setup (once).** Android only installs an update over the old app if both are signed with the same
key, so CI signs every published build with the key in the repository secret
`ANDROID_DEBUG_KEYSTORE_B64` (Settings → Secrets and variables → Actions). You can use the same
secret value as MachineGunner and P-51, or make a new key:
```bash
keytool -genkeypair -keystore mbt.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
base64 -w0 mbt.keystore
```
Without the secret, pushes to the default branch fail rather than publish a build that couldn't
update installed copies. The Google Play bundle (`play` flavour, version tags only) has no updater;
it is signed with `ANDROID_UPLOAD_KEYSTORE_B64`, `ANDROID_UPLOAD_KEY_PASSWORD` and
`ANDROID_UPLOAD_KEY_ALIAS`.

**Google Play listing.** `docs/STORE.md` has the store text, the answers for the Console's forms
and how to make the upload key; `PRIVACY.md` is the privacy policy. `node scripts/make-store-art.cjs`
renders the store icon, feature graphic and screenshots from the game into `store/` (not kept in
git).

## Code map
| File | Purpose |
| --- | --- |
| `src/main.js` | Start-up, menus, options, the showcase behind the menu, Android life-cycle, the updater's UI |
| `src/game.js` | One battle: the crew stations, fire control, weapons, damage, cameras, thermal sights |
| `src/vehicle.js` | Driving, suspension, turret and stabilizer (pure; unit-tested) |
| `src/tracks.js` | The track belt's geometry and link placement (pure; unit-tested) |
| `src/ballistics.js` | Ammunition, flight, superelevation, armour (pure; unit-tested) |
| `src/terrain.js` | The ground's height, levelled pads, line of sight (pure; unit-tested) |
| `src/models.js` | The Abrams, the enemy tank, IFV, technical and infantry; instanced running gear |
| `src/geom.js` | Geometry helpers; merging parts into one vertex-coloured mesh |
| `src/world.js` | Sky, light, ground, roads, scrub, rocks, palms, the town (destructible), the base |
| `src/units.js` | Vehicles and infantry, and their AI |
| `src/combat.js` | Rounds in flight, hits by armour face, blast |
| `src/squad.js` | The platoon's orders and the command map |
| `src/hud.js` | Sights and instruments for each station |
| `src/effects.js` | Dust, smoke, fire, debris, tracers, muzzle blast, explosions |
| `src/controls.js` | Touch stick, drag, buttons, keyboard |
| `src/missions.js` | The six missions |
| `src/sounds.js`, `src/audio.js` | The sound list (with ComfyUI prompts), recordings or synthesized placeholders |
| `src/updater.js` | Version, update check, background download, install (`AppUpdaterPlugin.java`) |
| `src/storage.js` | Settings and best scores |
