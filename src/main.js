// Start-up, menus, options, the showcase behind the menu (an Abrams driving circles at the
// assembly area), Android life-cycle (pause, back button, keeping the screen on) and the
// automatic updater.
import * as THREE from 'three';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { createWorld } from './world.js';
import { initPhysics } from './physics.js';
import { setTerrain } from './terrain.js';
import { CAMPAIGNS } from './missions.js';
import { Game } from './game.js';
import { createControls } from './controls.js';
import { MISSIONS, MISSION_ORDER } from './missions.js';
import { settings, saveSettings, records, won } from './storage.js';
import { initAudio, setVolume, suspendAudio, resumeAudio, recordingCount, mixLoops, mixOthers, mixAmbience, setListener } from './audio.js';
import { AbramsModel } from './models.js';
import { SPECS, createVehicle, drive, aimTurret } from './vehicle.js';
import { groundHeight, FLATS } from './terrain.js';
import { SEASONS } from './seasons.js';
import { currentBuild, latestRelease, downloadOnly, downloadAndInstall, installDownloaded, canSelfUpdate, updatesOffered, appVersion, installedSigner } from './updater.js';

const $ = (id) => document.getElementById(id);
const native = Capacitor.isNativePlatform();
const Screen = native ? registerPlugin('Screen') : null;
const keepOn = (on) => { if (Screen) Screen.keepOn({ on }).catch(() => {}); };

const S = settings();
const loadMsg = (t) => { $('loading-msg').textContent = t; };

// --- renderer and world --------------------------------------------------------------------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: S.quality !== 'low', powerPreference: 'high-performance' });
const pixelRatio = { low: 1, medium: 1.5, high: 2 }[S.quality] || 1.5;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
window.addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

loadMsg('SHAPING THE DESERT…');
await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
await initPhysics();
const world = createWorld(renderer, S.quality);
// each theatre's world is built the first time it's needed, then kept
const worlds = { desert: world };
async function worldFor(theatre) {
  if (worlds[theatre]) { setTerrain(worlds[theatre].T.terrain); return worlds[theatre]; }
  const cover = document.createElement('div');
  cover.id = 'loading';
  cover.innerHTML = `<b>ABRAMS MBT</b><span>MOVING TO THE THEATRE…</span>`;
  document.body.appendChild(cover);
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  worlds[theatre] = createWorld(renderer, S.quality, theatre);
  cover.remove();
  return worlds[theatre];
}
loadMsg('FUELLING THE TURBINES…');
await new Promise((r) => setTimeout(r, 0));
const controls = createControls();
const game = new Game(renderer, world, controls);
setVolume(S.volume);

// --- screens -------------------------------------------------------------------------------
const screens = ['menu', 'options', 'help', 'pause', 'debrief'];
let optionsFrom = 'menu';
function show(name) {
  for (const s of screens) $(s).classList.toggle('hidden', s !== name);
  document.body.classList.toggle('menu', name === 'menu');
  $('hud').classList.toggle('hidden', name !== null);
}

const CONDITIONS = [
  ['briefed', 'AS BRIEFED', 'Each mission\'s own weather and light.'],
  ['clear', 'CLEAR', 'A clear day, whatever the briefing said.'],
  ['duststorm', 'DUST STORM', 'The wind up and dust blowing: you see half as far, and so do they.'],
  ['sandstorm', 'SANDSTORM', 'A wall of sand: a few hundred metres at best. Use the thermal sight.'],
  ['mist', 'MIST', 'A light morning haze, with banks of mist lying in the low ground: you see well on the ridges, less in the valleys.'],
  ['fog', 'FOG', 'Thick fog: they loom out of it at close range. Use the thermal sight.'],
  ['densefog', 'DENSE FOG', 'Visibility a few tens of metres, banks piled in the hollows: they are on you before you see them. Use the thermal sight.'],
  ['freezingfog', 'FREEZING FOG', 'Fog that freezes to rime on everything: a white-grey world, cold, and under a hundred metres of view.'],
  ['rain', 'RAIN', 'A wet grey day: the ground turns to mud and the tracks bog down; they see you a little less well.'],
  ['drizzle', 'DRIZZLE', 'A fine, slow mist of rain: damp, a little hazy, and quiet.'],
  ['downpour', 'DOWNPOUR', 'Heavy driving rain in long streaks: mud, a loud hull, and half the view.'],
  ['sleet', 'SLEET', 'Rain and wet snow together, lying as slush: slippery, and you see a little less.'],
  ['freezingrain', 'FREEZING RAIN', 'Rain that freezes where it lands: every surface glazed with ice, and the going very slippery.'],
  ['hail', 'HAIL', 'Stones of ice among the rain, white on the ground: dark cloud and a hammering on the hull.'],
  ['thunderstorm', 'THUNDERSTORM', 'Black cloud and lashing rain, lightning and thunder. The flashes show everything for an instant.'],
  ['snow', 'SNOW', 'Snow falling and lying: white ground, slippery going, and your tracks show dark behind you.'],
  ['flurries', 'FLURRIES', 'A few big flakes drifting down, nothing lying: you can see well.'],
  ['wetsnow', 'HEAVY WET SNOW', 'Big flakes falling fast and sticking: slush underfoot, and a third of the view.'],
  ['blizzard', 'BLIZZARD', 'Driving snow and a hundred metres of view. Use the thermal sight.'],
  ['night', 'NIGHT', 'Moonlight and gun flashes. Your thermal sight sees as by day; theirs is far worse, until you fire.'],
];
function buildConditions() {
  const box = $('cond-chips'), cur = settings().conditions || 'briefed';
  box.innerHTML = '';
  for (const [k, label, note] of CONDITIONS) {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = k === cur ? 'on' : '';
    b.addEventListener('click', () => { saveSettings({ conditions: k }); buildConditions(); });
    box.appendChild(b);
    if (k === cur) $('cond-note').textContent = note;
  }
}

const TIMES = [
  ['briefed', 'AS BRIEFED', 'Each mission at an hour that suits it, different every time: night raids in the small hours, dusk missions an hour before sunset, the rest any time from first light to late afternoon. The clock runs: an hour passes every four minutes.'],
  ['dawn', 'DAWN', 'Starting in the dark before sunrise: the sky pales, the sun comes up red and the shadows run long.'],
  ['morning', 'MORNING', 'A couple of hours after sunrise: low, raking light and long shadows.'],
  ['noon', 'NOON', 'The sun high overhead: hard light and short shadows.'],
  ['afternoon', 'AFTERNOON', 'Late afternoon, running on into sunset and dusk if the fight goes on.'],
  ['dusk', 'DUSK', 'An hour before sunset: the light going gold and red, then dark. Use the thermal sight.'],
  ['night', 'NIGHT', 'Starting late in the evening, dark until the small hours.'],
];
function buildTimes() {
  const box = $('tod-chips'), cur = settings().timeOfDay || 'briefed';
  box.innerHTML = '';
  for (const [k, label, note] of TIMES) {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = k === cur ? 'on' : '';
    b.addEventListener('click', () => { saveSettings({ timeOfDay: k }); buildTimes(); });
    box.appendChild(b);
    if (k === cur) $('tod-note').textContent = note;
  }
}

function buildSeasons() {
  const box = $('season-chips'), cur = settings().season || 'briefed';
  box.innerHTML = '';
  const all = [['briefed', { name: 'AS BRIEFED', note: "The theatre's own time of year." }], ...Object.entries(SEASONS)];
  for (const [k, s] of all) {
    const b = document.createElement('button');
    b.textContent = s.name;
    b.className = k === cur ? 'on' : '';
    b.addEventListener('click', () => { saveSettings({ season: k }); buildSeasons(); });
    box.appendChild(b);
    if (k === cur) $('season-note').textContent = s.note;
  }
}

function buildMenu() {
  buildConditions();
  buildSeasons();
  buildTimes();
  const rec = records(), done = won();
  const list = $('missions');
  list.innerHTML = '';
  const head = (title, sub) => {
    const h = document.createElement('div');
    h.className = 'camp-h';
    h.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`;
    list.appendChild(h);
  };
  const entry = (k) => {
    const m = MISSIONS[k];
    const b = document.createElement('button');
    b.className = 'mission';
    const tag = rec[k] ? `<em>BEST ${rec[k]}</em>` : k === 'practice' && !Object.keys(rec).length ? '<em class="new">START HERE</em>' : done.has(k) ? '<em>WON</em>' : '';
    b.innerHTML = `<div><b>${m.name}</b><span>${m.brief}</span></div>${tag}`;
    b.addEventListener('click', () => startMission(k));
    list.appendChild(b);
  };
  head('TRAINING AND BATTLES');
  for (const k of MISSION_ORDER) entry(k);
  for (const c of CAMPAIGNS) {
    head(c.name, c.intro);
    for (const k of c.missions) entry(k);
  }
  const rc = recordingCount();
  $('sfx-note').textContent = rc.have
    ? `Sound: ${rc.have} of ${rc.of} sounds are recordings; the rest are synthesized placeholders.`
    : `Sound: all ${rc.of} sounds are synthesized placeholders until recordings are added (docs/SOUNDS.md).`;
}

let mode = 'menu'; // 'menu' | 'battle'
let lastMission = 'practice';
async function startMission(k) {
  initAudio();
  lastMission = k;
  game.setWorld(await worldFor(MISSIONS[k].theatre || 'desert'));
  showcase.model.root.visible = false;
  show(null);
  mode = 'battle';
  game.start(k);
  game.camSnap = true;
  keepOn(true);
}
function toMenu() {
  game.running = false;
  game.paused = false;
  mode = 'menu';
  keepOn(false);
  // the menu comes up whatever happens: a fault tidying the battle away must not leave the
  // player stuck on the debrief with a button that does nothing
  const tryTo = (f) => { try { f(); } catch (e) { console.error('toMenu', e); } };
  tryTo(() => game.clear());
  tryTo(() => { setTerrain('desert'); game.setWorld(world); });
  tryTo(buildMenu);
  show('menu');
  tryTo(resetShowcase);
}
function pause() {
  if (mode !== 'battle' || game.ended) return;
  game.paused = true;
  keepOn(false);
  show('pause');
}
function resume() {
  game.paused = false;
  keepOn(true);
  show(null);
}
game.onPause = () => (game.paused ? resume() : pause());
game.onEnd = (r) => {
  keepOn(false);
  $('db-title').textContent = r.win ? 'MISSION COMPLETE' : 'MISSION FAILED';
  $('db-title').style.color = r.win ? '#e8c45a' : '#ff6a50';
  $('db-text').textContent = r.text;
  const k = r.kills;
  const acc = r.shots ? ` · MAIN GUN ${r.hits}/${r.shots} HITS` : '';
  const next = nextMission(lastMission);
  $('db-next').classList.toggle('hidden', !(r.win && next));
  $('db-stats').innerHTML = `${r.mission}<br>SCORE ${r.score}${r.best && r.score > 0 ? '  ·  NEW BEST!' : ''}<br>TANKS ${k.enemyTank} · IFVS ${k.ifv} · TECHNICALS ${k.truck} · INFANTRY ${k.soldier}${k.hind ? ` · HINDS ${k.hind}` : ""}${k.civilian ? ` · CIVILIANS ${k.civilian}` : ''}${acc}`;
  // a win freezes the battle behind the debrief; after a loss it goes on, the camera flying round it
  game.paused = !!r.win;
  $('debrief').classList.toggle('live', !r.win);
  show('debrief');
};

$('resume-btn').addEventListener('click', resume);
$('restart-btn').addEventListener('click', () => startMission(lastMission));
$('quit-btn').addEventListener('click', toMenu);
$('db-retry').addEventListener('click', () => startMission(lastMission));
$('db-menu').addEventListener('click', toMenu);
$('db-next').addEventListener('click', () => { const n = nextMission(lastMission); if (n) startMission(n); });
/** The campaign mission after k, if any. */
function nextMission(k) {
  for (const c of CAMPAIGNS) { const i = c.missions.indexOf(k); if (i >= 0) return c.missions[i + 1] || null; }
  return null;
}
$('help-btn').addEventListener('click', () => show('help'));
$('help-back').addEventListener('click', () => show('menu'));
$('options-btn').addEventListener('click', () => { optionsFrom = 'menu'; openOptions(); });
$('pause-options').addEventListener('click', () => { optionsFrom = 'pause'; openOptions(); });

// --- options -------------------------------------------------------------------------------
const bool = [(v) => v === '1', (v) => (v ? '1' : '0')];
const OPT = [
  ['o-diff', 'difficulty', String, String],
  ['o-fcs', 'fcs', String, String],
  ['o-markers', 'markers', ...bool],
  ['o-minimap', 'minimap', ...bool],
  ['o-cine', 'cinematics', ...bool],
  ['o-stickmode', 'stickMode', String, String],
  ['o-invert', 'invert', ...bool],
  ['o-sens', 'sensitivity', Number, String],
  ['o-quality', 'quality', String, String],
  ['o-vol', 'volume', Number, String],
  ['o-haptics', 'haptics', ...bool],
  ['o-auto', 'autoUpdate', ...bool],
];
function openOptions() {
  const s = settings();
  for (const [id, key, , to] of OPT) $(id).value = to(s[key]);
  $('o-note').textContent = '';
  show('options');
}
for (const [id, key, from] of OPT) {
  $(id).addEventListener('change', () => {
    const v = from($(id).value);
    saveSettings({ [key]: v });
    if (key === 'volume') setVolume(v);
    if (key === 'quality') $('o-note').textContent = 'The new graphics setting takes effect next time the game starts.';
    if (key === 'fcs' && game.crew) game.crew.fcs = v;
  });
}
$('o-vol').addEventListener('input', () => setVolume(Number($('o-vol').value)));
$('options-back').addEventListener('click', () => show(optionsFrom));

// --- the showcase behind the menu: an Abrams driving a slow figure of eight -----------------
const showcase = { t: 0, model: new AbramsModel(), st: null };
world.scene.add(showcase.model.root);
function resetShowcase() {
  const b = FLATS[1];
  showcase.st = createVehicle(SPECS.abrams, b.x + 30, b.z + 10, 0.6, groundHeight);
  showcase.model.root.visible = true;
  showcase.t = 0;
}
function drawShowcase(dt) {
  const s = showcase.st;
  showcase.t += dt;
  const steer = Math.sin(showcase.t * 0.18) * 0.55;
  drive(s, { throttle: 0.28, steer }, dt, groundHeight);
  s.aimYaw = s.heading + Math.sin(showcase.t * 0.25) * 0.9; s.aimPitch = 0.03;
  s.crowsYaw = Math.sin(showcase.t * 0.4) * 0.7; s.loaderYaw = 0.4;
  aimTurret(s, dt);
  showcase.model.pose(s);
  showcase.model.animate(s, true);
  if (Math.random() < Math.abs(s.speed) * dt * 3) {
    const back = showcase.model.root.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 3, 0.2, -3.8));
    game.effects.dust(back.x, back.y, back.z, 0, 0, 0.8);
  }
  const a = showcase.t * 0.09 + 2.4;
  const cam = game.camera;
  cam.fov = 42;
  cam.position.set(s.x + Math.cos(a) * 17, s.y + 3.2 + Math.sin(showcase.t * 0.2) * 1.2, s.z + Math.sin(a) * 17);
  cam.up.set(0, 1, 0);
  cam.lookAt(s.x - 3, s.y + 1.2, s.z);
  cam.updateProjectionMatrix();
  game.effects.update(dt, game.camera.position);
  world.update(cam, s);
  setListener(cam.position.x, cam.position.y, cam.position.z, false);
  mixLoops({ running: true, rpm: s.rpm * 0.6, speed: s.speed, yawRate: s.yawRate, surf: 'packed', slew: s.turretSlew, inside: false, open: true, events: false });
  mixOthers([], false);
  mixAmbience({}, false);
}

// --- Android ---------------------------------------------------------------------------------
if (native) {
  App.addListener('pause', () => { pause(); suspendAudio(); });
  App.addListener('resume', () => { resumeAudio(); if (mode === 'menu') checkUpdates(false); });
  App.addListener('backButton', () => {
    if (mode === 'battle') {
      if (!$('debrief').classList.contains('hidden')) { toMenu(); return; }
      if (game.paused) resume(); else pause();
      return;
    }
    if (!$('options').classList.contains('hidden')) { show(optionsFrom); return; }
    if (!$('help').classList.contains('hidden')) { show('menu'); return; }
    App.minimizeApp();
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); suspendAudio(); } else resumeAudio(); });
// the first touch anywhere unlocks the sound and, in a browser, goes full screen locked to
// landscape (the Android app is locked to landscape by its manifest)
// a tap during the opening fly-over skips it; during the kill cam it skips on to the pass round the wreck, or past it
window.addEventListener('pointerdown', () => { if (game.flyover && game.flyover.on) game.flyover.skip(); else if (game.killcam && game.killcam.on) game.killcam.skip(); });
window.addEventListener('pointerdown', () => {
  initAudio();
  if (!native) lockLandscape();
}, { once: true });
async function lockLandscape() {
  try {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement && matchMedia('(pointer: coarse)').matches) await document.documentElement.requestFullscreen();
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch { /* not allowed here (desktop, iOS): the rotate screen asks instead */ }
}

// --- updates -------------------------------------------------------------------------------
// The sideloaded Android build checks GitHub for a newer build on every launch and whenever it
// comes back to the front. With automatic updates on (the default) it downloads the new APK in
// the background straight away; then one tap on INSTALL UPDATE hands it to Android's installer
// (Android always asks the player to confirm an install). In a browser the button links to the
// release page. The Google Play build has no updater: Play updates it.
const upd = { busy: false, rel: null, downloaded: false, keyChanged: false };
let myBuild = 0;
const verText = (v, b) => `v${v || '?'} · build ${b}`;
function showVersion() {
  const t = verText(appVersion, myBuild || 'dev');
  $('version').textContent = t;
  $('ver-tag').textContent = t;
  $('title-ver').textContent = t;
}
function updMsg(t, isNew = false) { $('update-msg').textContent = t; $('update-msg').classList.toggle('new', isNew); }

async function checkUpdates(manual) {
  if (upd.busy) return;
  myBuild = await currentBuild();
  showVersion();
  if (manual) updMsg('Checking…');
  try {
    const rel = await latestRelease();
    if (rel && rel.build > myBuild && (rel.url || !canSelfUpdate)) {
      if (upd.rel && upd.rel.build !== rel.build) upd.downloaded = false; // an even newer one
      upd.rel = rel;
      const signer = canSelfUpdate ? await installedSigner() : '';
      if (signer && rel.signer && signer !== rel.signer) {
        upd.keyChanged = true;
        updMsg(`${verText(rel.version, rel.build)} is signed with a different key: download it, uninstall this copy, then install it.`, true);
        $('update-btn').textContent = 'DOWNLOAD';
        $('update-btn').classList.remove('hidden');
        return;
      }
      if (upd.downloaded) { readyToInstall(); return; }
      if (canSelfUpdate && settings().autoUpdate) { downloadUpdate(true); return; }
      updMsg(`New version: ${verText(rel.version, rel.build)}`, true);
      $('update-btn').textContent = canSelfUpdate ? 'DOWNLOAD & INSTALL' : 'GET IT';
      $('update-btn').classList.remove('hidden');
    } else updMsg(manual ? 'Up to date' : '');
  } catch {
    updMsg(manual ? 'Could not reach the update server' : '');
  }
}

function readyToInstall() {
  updMsg(`Update ready: ${verText(upd.rel.version, upd.rel.build)}`, true);
  $('update-btn').textContent = 'INSTALL UPDATE';
  $('update-btn').classList.remove('hidden');
}

async function downloadUpdate(background) {
  if (upd.busy || !upd.rel) return;
  upd.busy = true;
  $('update-bar').classList.remove('hidden');
  updMsg(`Downloading ${verText(upd.rel.version, upd.rel.build)}…`, true);
  const bar = (f) => { $('update-bar').firstElementChild.style.width = `${Math.round(f * 100)}%`; };
  try {
    if (background) {
      // download only; installing needs the player's tap
      const r = await downloadOnly(upd.rel, bar);
      upd.downloaded = r;
      $('update-bar').classList.add('hidden');
      upd.busy = false;
      if (r) readyToInstall();
      return;
    }
    const r = await downloadAndInstall(upd.rel, bar);
    if (canSelfUpdate) upd.downloaded = true;
    $('update-bar').classList.add('hidden');
    afterInstall(r);
  } catch {
    $('update-bar').classList.add('hidden');
    updMsg('Download failed: tap to try again', true);
    $('update-btn').textContent = 'DOWNLOAD & INSTALL';
    $('update-btn').classList.remove('hidden');
  }
  upd.busy = false;
}

function afterInstall(r) {
  if (r === 'permission') { updMsg('Allow "Install unknown apps" for Abrams MBT, then tap INSTALL UPDATE', true); $('update-btn').textContent = 'INSTALL UPDATE'; }
  else if (r === 'installing') { updMsg('Confirm the install: the game restarts updated', true); $('update-btn').textContent = 'INSTALL UPDATE'; }
}

$('update-check').addEventListener('click', () => checkUpdates(true));
$('update-btn').addEventListener('click', async () => {
  if (!upd.rel || upd.busy) return;
  if (upd.keyChanged || !canSelfUpdate) { window.open(upd.rel.url || upd.rel.page, '_blank'); return; }
  if (upd.downloaded) {
    upd.busy = true;
    try { afterInstall(await installDownloaded()); } catch { upd.downloaded = false; updMsg('The download was lost: tap to fetch it again', true); }
    upd.busy = false;
    return;
  }
  downloadUpdate(false);
});
if (updatesOffered) {
  checkUpdates(false);
  // keep looking while the game stays open on the menu
  setInterval(() => { if (mode === 'menu') checkUpdates(false); }, 30 * 60 * 1000);
} else {
  $('update-msg').remove(); $('update-check').remove(); $('update-btn').remove();
  currentBuild().then((b) => { myBuild = b; showVersion(); });
}
showVersion();

// --- what's new: this version's notes from CHANGELOG.md -----------------------------------------
/* global __CHANGES__ */
{
  const notes = typeof __CHANGES__ !== 'undefined' ? __CHANGES__ : [];
  $('whatsnew-title').textContent = `WHAT'S NEW IN v${appVersion}`;
  if (notes.length) for (const n of notes) { const li = document.createElement('li'); li.textContent = n.replace(/\*\*/g, ''); $('whatsnew-list').appendChild(li); }
  else $('whatsnew').remove();
}

// --- main loop -----------------------------------------------------------------------------
buildMenu();
resetShowcase();
show('menu');
$('loading').remove();
window.__mbt = { game, get world() { return game.world; }, startMission, toMenu, worlds };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'battle') game.update(dt);
  else { drawShowcase(dt); game.render(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
