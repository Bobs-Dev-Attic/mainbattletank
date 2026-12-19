// Renders the Google Play store graphics into store/ (not kept in git; see docs/STORE.md): the
// 512 × 512 icon from art/icon.svg, a 1024 × 500 feature graphic and eight 1920 × 1080 screenshots,
// all taken from the game itself. Starts its own dev server. Needs Playwright with a Chromium (not
// a project dependency):
//   node scripts/make-store-art.cjs
/* global window, document */ // (inside page.evaluate: the game's page)
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const out = path.join(root, 'store');
const PORT = 5197;
const URL_ = `http://localhost:${PORT}/`;

// The screenshots: a mission, a crew station and view, how long to let it play, and where the
// outside camera sits (orbit yaw from behind, pitch, distance). `pre` runs once the mission has
// started, `post` just before the frame is drawn; both get the game as g.
const HOUSE_FIRE = `
  const P = g.player.st;
  const { flammable } = await import('/src/blaze.js');
  const hs = g.world.buildings.filter((b) => flammable(b) && b.hw * b.hd > 12).map((b) => [Math.hypot(b.x - P.x, b.z - P.z), b]).sort((a, c) => a[0] - c[0]);
  const b = hs[1][1]; window.B = b;
  const u = g.units.find((v) => v.side === 'red' && !v.air);
  u.st.x = b.x + Math.cos(b.rot) * (b.hw + 3.5); u.st.z = b.z - Math.sin(b.rot) * (b.hw + 3.5);
  g.destroy(u, null);
  for (let k = 0; k < 90; k++) g.update(1 / 30); // the wreck's blast over before the townsfolk come
  for (const s of g.soldiers.filter((s) => s.civ && s.alive).slice(0, 25)) { const a = Math.random() * 6.28, r = 14 + Math.random() * 20; s.x = b.x + Math.sin(a) * r; s.z = b.z + Math.cos(a) * r; s.home = { x: s.x, z: s.z }; s.dest = null; }
  g.blaze.recruit = () => {}; // let it take hold for the picture
  const F = g.blaze.ignite(b); if (F) F.k = 0.5;`;
const LOOK_AT_HOUSE = `
  const b = window.B, c = g.camera;
  c.position.set(b.x + 26, b.y + 13, b.z + 22); c.lookAt(b.x, b.y + 4, b.z); c.updateMatrixWorld();`;
const SHOTS = [
  { m: 'ds_oilfield', station: 'commander', view: 'outside', t: 15, yaw: 2.5, pitch: 0.18, dist: 20 },
  { m: 'so_market', station: 'commander', view: 'outside', t: 40, pre: HOUSE_FIRE, post: LOOK_AT_HOUSE },
  { m: 'yu_checkpoint', station: 'commander', view: 'outside', t: 15, yaw: -2.2, pitch: 0.2, dist: 18 },
  { m: 'af_hind', station: 'commander', view: 'outside', t: 25, yaw: 2.8, pitch: 0.12, dist: 20 },
  { m: 'no_patrol', station: 'gunner', thermal: true, t: 15, tod: 'briefed' },
  { m: 'yu_pass', station: 'commander', view: 'outside', t: 15, yaw: -0.7, pitch: 0.22, dist: 20 },
  { m: 'battle', station: 'commander', view: 'outside', t: 40, yaw: 2.9, pitch: 0.15, dist: 18 },
  { m: 'ds_storm', station: 'commander', view: 'outside', t: 15, yaw: 2.2, pitch: 0.15, dist: 16 },
];
// The feature graphic: a wide, low look at the tank among the burning oil wells, no HUD, the title.
const FEATURE = { m: 'ds_oilfield', station: 'commander', view: 'outside', t: 15, yaw: 2.3, pitch: 0.1, dist: 19, hud: false,
  post: 'g.camera.rotateY(0.62); g.camera.updateMatrixWorld();' }; // the tank to the right of the title

/** Play a mission in the page and draw one frame of it (see SHOTS). */
async function scene(page, sc) {
  await page.evaluate(async (sc) => {
    const run = (code, g) => new Function('g', `return (async () => {\n${code}\n})()`)(g);
    // the hour (the game's own time-of-day option): daylight unless the scene says otherwise
    const { saveSettings } = await import('/src/storage.js');
    saveSettings({ timeOfDay: sc.tod || 'morning' });
    await window.__mbt.startMission(sc.m);
    const g = window.__mbt.game;
    if (!g.__draw) { g.__draw = g.render; g.render = () => {}; } // step quickly, draw once
    if (sc.station) g.setStation(sc.station);
    g.crew.view = sc.view || 'inside';
    if (sc.thermal != null) g.crew.thermal = sc.thermal;
    if (sc.pre) await run(sc.pre, g);
    for (let k = 0; k < 30 * (sc.t || 4); k++) g.update(1 / 30);
    if (sc.yaw != null) g.crew.orbitYaw = sc.yaw;
    if (sc.pitch != null) g.crew.orbitPitch = sc.pitch;
    if (sc.dist != null) g.crew.orbitDist = sc.dist;
    g.camSnap = true; g.cameraUpdate(1 / 30);
    if (sc.post) await run(sc.post, g);
    for (const id of ['msgs', 'ver-tag']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
    if (sc.hud === false) { // the picture alone: hide everything but the 3D view
      const view = g.renderer.domElement;
      for (const e of document.body.querySelectorAll('*')) if (e !== view && !e.contains(view)) e.style.visibility = 'hidden';
    }
    g.__draw.call(g);
  }, sc);
  await page.waitForTimeout(300);
}

async function waitFor(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`dev server did not start at ${url}`);
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    // The icon: the launcher artwork, full square (Play rounds the corners itself).
    const svg = fs.readFileSync(path.join(root, 'art/icon.svg'), 'utf8')
      .replace(/viewBox="[^"]*"/, 'viewBox="16 16 76 76"').replace(/ width="108" height="108"/, ' width="100%" height="100%"');
    const ip = await b.newPage({ viewport: { width: 512, height: 512 } });
    await ip.setContent(`<html><body style="margin:0;width:512px;height:512px">${svg}</body></html>`);
    await ip.screenshot({ path: path.join(out, 'icon-512.png') });
    console.log('store/icon-512.png');

    await waitFor(URL_, 60000);
    const open = async (w, h) => {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      p.on('pageerror', (e) => console.log('page error: ' + e.message));
      await p.goto(URL_);
      await p.waitForFunction('!!window.__mbt', null, { timeout: 90000 });
      await p.waitForTimeout(1500);
      return p;
    };

    // Screenshots: 960 × 540 at 2× = 1920 × 1080.
    // STORE_ONLY=2,5,feature renders just those (1-based screenshot numbers)
    const only = process.env.STORE_ONLY ? process.env.STORE_ONLY.split(',') : null;
    const p = await open(960, 540);
    for (const [i, sc] of SHOTS.entries()) {
      if (only && !only.includes(String(i + 1))) continue;
      await scene(p, sc);
      await p.screenshot({ path: path.join(out, `shot-${i + 1}.png`) });
      console.log(`store/shot-${i + 1}.png  ${sc.m}`);
    }
    await p.close();

    // Feature graphic: 512 × 250 at 2× = 1024 × 500, with the title over it.
    if (only && !only.includes('feature')) return;
    const f = await open(512, 250);
    await scene(f, FEATURE);
    await f.evaluate(() => {
      const t = document.createElement('div');
      t.style.cssText = 'position:fixed;left:26px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;z-index:999;pointer-events:none;';
      t.innerHTML = '<div style="font:bold 34px/1 \'Trebuchet MS\',sans-serif;letter-spacing:6px;color:#e8c45a;text-shadow:0 2px 10px #000,0 0 2px #000">ABRAMS MBT</div>'
        + '<div style="margin-top:8px;font:bold 12px \'Trebuchet MS\',sans-serif;letter-spacing:3px;color:#ecebdc;text-shadow:0 1px 6px #000">M1A2 MAIN BATTLE TANK SIMULATOR</div>';
      document.body.appendChild(t);
    });
    await f.screenshot({ path: path.join(out, 'feature-1024x500.png') });
    console.log('store/feature-1024x500.png');
  } finally {
    await b.close();
    vite.kill();
  }
})();
