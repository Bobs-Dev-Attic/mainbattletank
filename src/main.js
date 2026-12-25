// Start-up, menus, options, the showcase behind the menu (scenes of an Abrams at work:
// showcase.js), Android life-cycle (pause, back button, keeping the screen on) and the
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
import { initAudio, setVolume, suspendAudio, resumeAudio, recordingCount } from './audio.js';
import { Showcase } from './showcase.js';
import { SEASONS } from './seasons.js';
import { CONDITIONS, TIMES } from './conditions.js';
import { customOptions, customChoices, customMission } from './custom.js';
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
const screens = ['menu', 'custom', 'options', 'help', 'pause', 'debrief'];
let optionsFrom = 'menu';
function show(name) {
  for (const s of screens) $(s).classList.toggle('hidden', s !== name);
  document.body.classList.toggle('menu', name === 'menu');
  $('hud').classList.toggle('hidden', name !== null);
}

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
  head('CUSTOM BATTLE', 'Your own fight: choose the place, the ground, the weather, the enemy and the odds.');
  {
    const b = document.createElement('button');
    b.className = 'mission';
    const c = customChoices(settings().custom);
    b.innerHTML = `<div><b>CUSTOM BATTLE</b><span>${customMission(c).brief}</span></div><em class="new">SET UP</em>`;
    b.addEventListener('click', openCustom);
    list.appendChild(b);
  }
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
  // a custom battle is made afresh from its choices each time
  if (k === 'custom') MISSIONS.custom = customMission(settings().custom);
  lastMission = k;
  game.setWorld(await worldFor(MISSIONS[k].theatre || 'desert'));
  showcase.hide();
  show(null);
  mode = 'battle';
  game.start(k);
  game.camSnap = true;
  keepOn(true);
}
function toMenu() {
  game.running = false;
  if (game.killcam) game.killcam.clear();
  $('replay').classList.add('hidden');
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

// --- the custom battle ----------------------------------------------------------------------
function openCustom() { buildCustom(); show('custom'); }
function buildCustom() {
  const c = customChoices(settings().custom), box = $('cb-rows');
  box.innerHTML = '';
  for (const o of customOptions(c.theatre)) {
    const row = document.createElement('div');
    row.className = 'cb-row' + (o.opts.length > 6 ? ' wide' : '');
    row.innerHTML = `<h3>${o.label}</h3><div class="chips"></div><div class="small-note"></div>`;
    for (const [v, label, note] of o.opts) {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = v === c[o.key] ? 'on' : '';
      b.addEventListener('click', () => { saveSettings({ custom: customChoices({ ...c, [o.key]: v }) }); buildCustom(); });
      row.querySelector('.chips').appendChild(b);
      if (v === c[o.key]) row.querySelector('.small-note').textContent = note;
    }
    box.appendChild(row);
  }
  $('cb-sum').textContent = customMission(c).brief;
}
$('cb-back').addEventListener('click', () => { buildMenu(); show('menu'); });
$('cb-go').addEventListener('click', () => startMission('custom'));
$('cb-random').addEventListener('click', () => {
  // a battle picked at random: the place first, then everything else to suit it
  const pick = (a) => a[Math.floor(Math.random() * a.length)][0];
  const theatre = pick(customOptions().find((o) => o.key === 'theatre').opts), c = { theatre };
  for (const o of customOptions(theatre)) if (o.key !== 'theatre' && o.key !== 'difficulty' && o.key !== 'station') c[o.key] = pick(o.opts);
  const now = customChoices(settings().custom);
  saveSettings({ custom: customChoices({ ...c, difficulty: now.difficulty, station: now.station }) });
  buildCustom();
});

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

// --- the showcase behind the menu: scenes of an Abrams at work (showcase.js) ---------------
const showcase = new Showcase(game, worlds);
const resetShowcase = () => showcase.reset();
const drawShowcase = (dt) => showcase.update(dt);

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
// the replay's controls (killcam.js): a touch on them doesn't count as a tap to skip
const RP = { restart: (k) => k.restart(), rewind: (k) => k.rewind(), play: (k) => k.togglePlay(), slow: (k) => k.toggleSlow(), prev: (k) => k.nextCam(-1), next: (k) => k.nextCam(1), done: (k) => { k.takeOver(); k.stop(); } };
for (const b of document.querySelectorAll('#replay [data-rp]')) {
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', () => { if (game.killcam && game.killcam.on) RP[b.dataset.rp](game.killcam); });
}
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
window.__mbt = { game, get world() { return game.world; }, startMission, toMenu, worlds, showcase };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'battle') game.update(dt);
  else { drawShowcase(dt); game.render(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
