// The showcase behind the menu: a run of short scenes of an Abrams at work, each with its own
// shot, hour and weather, fading from one to the next. A patrol at noon, a column of three
// rolling out at dawn, a gunnery shoot, overwatch at dusk, a night prowl lit by its own gun,
// a charge through a dust storm (rain in the Balkans, snow in the Afghan hills), a crane shot
// over the morning mist. The desert to begin with; once the player has fought in another
// country, its world comes into the run too.
import * as THREE from 'three';
import { AbramsModel } from './models.js';
import { SPECS, createVehicle, drive, aimTurret, gunWorld } from './vehicle.js';
import { groundHeight, groundNormal, setTerrain, FLATS } from './terrain.js';
import { hitBuilding } from './world.js';
import { WEATHER } from './theatres.js';
import { sunAt, skyDir, lightAt, latOf } from './daylight.js';
import { play, setListener, mixLoops, mixOthers, mixAmbience } from './audio.js';

const TAU = Math.PI * 2;

/** The scenes: how long each runs (s), its hour, and its weather in each kind of country (a
 *  key of theatres.js WEATHER, or null for clear). */
export const SCENES = [
  { id: 'patrol', len: 20, hour: 12.5, weather: {} },
  { id: 'column', len: 18, hour: 6.4, weather: {} },
  { id: 'gunnery', len: 18, hour: 15.5, weather: { hills: 'overcast' } },
  { id: 'overwatch', len: 16, hour: 18.6, weather: { desert: 'dusk', coast: 'dusk' } },
  { id: 'night', len: 18, hour: 20.1, weather: { any: 'night' } },
  { id: 'storm', len: 14, hour: 13, weather: { desert: 'duststorm', hills: 'rain', highlands: 'snow', coast: 'overcast' } },
  { id: 'mist', len: 16, hour: 7.2, weather: { desert: 'mist', hills: 'mist', highlands: 'mist', coast: 'mist' } },
];

/** The scene after the one at index prev (or the first, -1): any but the same again. */
export function nextScene(prev, rnd = Math.random) {
  if (prev < 0) return 0;
  const i = Math.floor(rnd() * (SCENES.length - 1));
  return i >= prev ? i + 1 : i;
}

/** A scene's weather in a kind of country: a WEATHER key or null. */
export function sceneWeather(sc, terrain) { return sc.weather.any ?? sc.weather[terrain] ?? null; }

/** The light at an hour in a theatre (world.setLight's L). */
export function sceneLight(hour, theatre) {
  const { elev, az } = sunAt(hour, latOf(theatre), 0);
  return { ...lightAt(elev), dir: skyDir(elev, az) };
}

/** How dark the screen is between scenes: black at the cut, clear 1 s either side. */
export function fadeAt(t, len) { return Math.max(0, 1 - Math.min(t, len - t) / 0.9); }

export class Showcase {
  /** game: the Game (its camera, effects and render); worlds: the theatres' worlds built so far. */
  constructor(game, worlds) {
    this.game = game; this.worlds = worlds;
    this.models = [new AbramsModel(), new AbramsModel(), new AbramsModel()];
    this.tanks = []; this.i = -1; this.t = 0;
    this.fade = document.createElement('div');
    this.fade.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;opacity:1';
    const cv = document.getElementById('game');
    if (cv) cv.after(this.fade);
    this.v = new THREE.Vector3();
  }

  /** Back to the menu: start the run again (in the world the menu is in). */
  reset() { this.i = -1; this.begin(); }

  /** Into a battle: the tanks away, the street lights as they were. */
  hide() {
    for (const m of this.models) m.root.visible = false;
    this.fade.style.opacity = 0;
    if (this.world && this.world.streets) this.world.streets.setNight(false);
  }

  /** A world for the next scene: mostly the one we're in, now and then another already built. */
  pickWorld() {
    const ws = Object.values(this.worlds), cur = this.game.world;
    if (ws.length < 2 || Math.random() < 0.5) return cur;
    return ws[Math.floor(Math.random() * ws.length)];
  }

  /** A spot on open, fairly level ground, clear of the buildings, near one of the levelled places
   *  (where there is something to see) or out in the country. */
  spot(world) {
    for (let k = 0; k < 60; k++) {
      let x, z;
      if (k < 30 && FLATS.length && Math.random() < 0.5) {
        const f = FLATS[Math.floor(Math.random() * FLATS.length)], a = Math.random() * TAU, r = f.r + 30 + Math.random() * 80;
        x = f.x + Math.cos(a) * r; z = f.z + Math.sin(a) * r;
      } else { x = (Math.random() - 0.5) * 1400; z = (Math.random() - 0.5) * 1400; }
      if (groundNormal(x, z)[1] < 0.97 || hitBuilding(world.buildings, x, z, 30)) continue;
      if (world.water && world.water(x, z)) continue;
      return { x, z };
    }
    const b = FLATS[1] || { x: 0, z: 0 };
    return { x: b.x + 30, z: b.z + 10 };
  }

  /** The next scene (or scene number force). */
  begin(force) {
    const g = this.game;
    this.i = force ?? nextScene(this.i);
    const sc = this.sc = SCENES[this.i];
    const w = this.pickWorld();
    if (w !== g.world) { setTerrain(w.T.terrain); g.setWorld(w); }
    this.world = w;
    for (const m of this.models) if (m.root.parent !== w.scene) w.scene.add(m.root);
    // its weather and its hour
    const wk = sceneWeather(sc, w.T.terrain);
    w.setWeather(wk ? WEATHER[wk] : null, 1);
    const L = sceneLight(sc.hour, w.theatre || 'desert');
    w.setLight(L);
    this.dark = L.dark;
    if (w.streets) w.streets.setNight(L.dark > 0.5);
    // the tanks
    const p = this.spot(w), h = Math.random() * TAU, n = sc.id === 'column' ? 3 : 1;
    this.tanks = [];
    for (let k = 0; k < 3; k++) {
      const m = this.models[k];
      m.root.visible = k < n;
      if (k >= n) continue;
      const x = p.x - Math.sin(h) * 22 * k, z = p.z - Math.cos(h) * 22 * k;
      const st = createVehicle(SPECS.abrams, x, z, h, groundHeight);
      st.aimYaw = h; st.loaderYaw = 0.4;
      this.tanks.push({ st, m });
    }
    this.t = 0; this.fireT = 2.5 + Math.random() * 2; this.seed = Math.random() * 100;
    this.cam0 = null;
  }

  /** The main gun: the blast, the recoil, the boom across the country. */
  fire(T) {
    const g = this.game, st = T.st;
    T.m.muzzle.updateWorldMatrix(true, false);
    const p = new THREE.Vector3().setFromMatrixPosition(T.m.muzzle.matrixWorld), gw = gunWorld(st);
    const d = new THREE.Vector3(Math.sin(gw.yaw) * Math.cos(gw.pitch), Math.sin(gw.pitch), Math.cos(gw.yaw) * Math.cos(gw.pitch));
    g.effects.mainGunBlast(p, d, groundHeight(p.x, p.z));
    st.recoil = 1; st.pitchVel -= 0.7 * Math.cos(st.turretYaw); st.rollVel -= 0.7 * Math.sin(st.turretYaw);
    play('main_gun_distant', { at: p, ref: 40, vol: 0.6 });
  }

  update(dt) {
    const g = this.game, sc = this.sc;
    if (!sc) return this.begin();
    this.t += dt;
    if (this.t > sc.len) return this.begin();
    this.fade.style.opacity = fadeAt(this.t, sc.len).toFixed(3);
    const t = this.t + this.seed, lead = this.tanks[0], s = lead.st;
    // what the tanks do
    let ctl = { throttle: 0, steer: 0 };
    switch (sc.id) {
      case 'patrol': ctl = { throttle: 0.28, steer: Math.sin(t * 0.18) * 0.55 }; s.aimYaw = s.heading + Math.sin(t * 0.25) * 0.9; break;
      case 'column': ctl = { throttle: 0.4, steer: Math.sin(t * 0.07) * 0.12 }; s.aimYaw = s.heading; break;
      case 'gunnery': s.aimYaw = s.heading + 0.5 + Math.sin(t * 0.3) * 0.6; s.aimPitch = 0.02; break;
      case 'overwatch': s.aimYaw = s.heading + Math.sin(t * 0.12) * 1.2; s.aimPitch = 0.01; break;
      case 'night': ctl = { throttle: 0.16, steer: Math.sin(t * 0.1) * 0.25 }; s.aimYaw = s.heading + 0.6 + Math.sin(t * 0.2) * 0.5; break;
      case 'storm': ctl = { throttle: 0.9, steer: Math.sin(t * 0.15) * 0.1 }; s.aimYaw = s.heading; break;
      case 'mist': ctl = { throttle: 0.22, steer: 0.3 }; s.aimYaw = s.heading - 0.4; break;
    }
    s.crowsYaw = Math.sin(t * 0.4) * 0.7;
    for (const T of this.tanks) {
      if (T !== lead) { T.st.aimYaw = T.st.heading + (T === this.tanks[1] ? 0.4 : -0.4); }
      drive(T.st, ctl, dt, groundHeight);
      aimTurret(T.st, dt);
      T.st.recoil = Math.max(0, (T.st.recoil || 0) - dt * 2.2);
      T.m.pose(T.st); T.m.animate(T.st, true);
      if (Math.random() < Math.abs(T.st.speed) * dt * (sc.id === 'storm' ? 8 : 3)) {
        const back = T.m.root.localToWorld(this.v.set((Math.random() - 0.5) * 3, 0.2, -3.8));
        g.effects.dust(back.x, back.y, back.z, 0, 0, sc.id === 'storm' ? 1.4 : 0.8);
      }
    }
    if ((sc.id === 'gunnery' || sc.id === 'night') && this.t > 2 && this.t < sc.len - 2 && (this.fireT -= dt) <= 0) {
      this.fireT = sc.id === 'night' ? 6 + Math.random() * 4 : 4 + Math.random() * 3;
      if (Math.abs(s.turretSlew || 0) < 0.05) this.fire(lead);
    }
    this.shoot(sc.id, s);
    g.effects.update(dt, g.camera.position);
    this.world.update(g.camera, s);
    const c = g.camera.position;
    setListener(c.x, c.y, c.z, false);
    mixLoops({ running: true, rpm: s.rpm * 0.6, speed: s.speed, yawRate: s.yawRate, surf: 'packed', slew: s.turretSlew, inside: false, open: true, events: false });
    mixOthers([], false);
    mixAmbience({}, false);
  }

  /** The camera for each scene. */
  shoot(id, s) {
    const cam = this.game.camera, k = this.t, sh = Math.sin(s.heading), ch = Math.cos(s.heading);
    const side = (d, back, up) => [s.x + ch * d - sh * back, s.y + up, s.z - sh * d - ch * back];
    let pos, look = [s.x, s.y + 1.2, s.z], fov = 42;
    switch (id) {
      case 'patrol': { const a = k * 0.09 + 2.4; pos = [s.x + Math.cos(a) * 17, s.y + 3.2 + Math.sin(k * 0.2) * 1.2, s.z + Math.sin(a) * 17]; look = [s.x - 3, s.y + 1.2, s.z]; break; }
      case 'column': { // low alongside the column, drifting back down the line
        pos = side(20, -10 + k * 2.2, 1.8); const T2 = this.tanks[1].st; look = [(s.x + T2.x) / 2, s.y + 1.4, (s.z + T2.z) / 2]; fov = 38; break;
      }
      case 'gunnery': pos = side(-11, -15 + k * 0.25, 1.1); look = [s.x + sh * 1.5, s.y + 1.6, s.z + ch * 1.5]; fov = 40; break;
      case 'overwatch': pos = side(5 - k * 0.3, 26 + k * 0.4, 0.8 + k * 0.05); fov = 24; look = [s.x, s.y + 1.6, s.z]; break;
      case 'night': { const a = -k * 0.07 + 1; pos = [s.x + Math.cos(a) * 14, s.y + 2.2, s.z + Math.sin(a) * 14]; break; }
      case 'storm': { // on the ground ahead, the tank charging past
        if (!this.cam0) { const g = side(6, -60, 0); this.cam0 = [g[0], groundHeight(g[0], g[2]) + 1.1, g[2]]; }
        pos = this.cam0; fov = 34; look = [s.x, s.y + 1.4, s.z]; break;
      }
      case 'mist': { const a = k * 0.05; pos = [s.x + Math.cos(a) * 30, s.y + 16 - k * 0.4, s.z + Math.sin(a) * 30]; fov = 46; break; }
    }
    pos[1] = Math.max(pos[1], groundHeight(pos[0], pos[2]) + 0.6);
    cam.fov = fov;
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(look[0], look[1], look[2]);
    cam.updateProjectionMatrix();
  }
}
