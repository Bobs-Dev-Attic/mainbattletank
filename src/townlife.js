// Life in the towns and villages: people living in the houses. Each house has a few people inside;
// now and then one steps out of the door to go about the day, and others wander home and go in. When
// shooting starts close by, the people in the street run for the nearest door; once it has been
// quiet a while they come back out. At night most stay in. Cars, motorbikes and carts stand parked
// by the houses (real vehicles: they can be shot up or crushed). A house shot at sends its people
// out cursing (game.js residents); a house brought down leaves a survivor or two crawling out.
import { CIV_PAINT } from './civmodels.js';

const QUIET = 40; // seconds of quiet before people come back out
const PARKED = { desert: ['pickup', 'pickup', 'motorcycle'], highlands: ['pickup', 'motorcycle', 'horsecart'], coast: ['pickup', 'motorcycle', 'bicycle'], hills: ['pickup', 'bicycle', 'horsecart'] };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class TownLife {
  constructor(game) {
    this.game = game;
    this.houses = [];
    this.parked = [];
    this.t = 0;
    this.alarm = -1e9;
  }

  /** A new mission: people in the houses, cars by them. */
  reset() {
    const g = this.game;
    this.parked = []; this.t = 0; this.alarm = -1e9;
    this.houses = g.mission.noStrays || !g.world.T ? [] : g.world.buildings.filter((b) => !b.wall && !b.tower && b.hw * b.hd > 9);
    for (const b of this.houses) { b.folk = 2 + Math.floor(Math.random() * 4); b.door = null; }
    if (this.houses.length >= 4) this.park();
  }

  clear() { this.houses = []; this.parked = []; }

  /** Where a house's door is: the middle of the side with open ground in front (worked out once). */
  door(b) {
    if (b.door !== null && b.door !== undefined) return b.door;
    const g = this.game, c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
    b.door = false;
    for (const [lx, lz] of [[0, b.hd + 1.3], [b.hw + 1.3, 0], [0, -b.hd - 1.3], [-b.hw - 1.3, 0]].sort(() => Math.random() - 0.5)) {
      const x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
      if (!g.blocked(x, z, 0.5, { noUnits: true })) { b.door = { x, z, out: Math.atan2(x - b.x, z - b.z) }; break; }
    }
    return b.door;
  }

  /** Vehicles parked by the houses, alongside them, out of the road. */
  park() {
    const g = this.game, P = g.player.st, kinds = PARKED[g.world.T.terrain] || PARKED.desert;
    let want = Math.min(10, Math.round(this.houses.length / 5));
    for (let k = 0; k < 80 && want > 0; k++) {
      const b = pick(this.houses), c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
      const side = Math.random() < 0.5 ? 1 : -1, lx = side * (b.hw + 2.6), lz = (Math.random() - 0.5) * b.hd;
      const x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
      if (Math.hypot(x - P.x, z - P.z) < 60 || g.blocked(x, z, 2.2, { noUnits: true })) continue;
      if (this.parked.some((u) => Math.hypot(u.st.x - x, u.st.z - z) < 8) || g.units.some((u) => Math.hypot(u.st.x - x, u.st.z - z) < 6)) continue;
      const kind = pick(kinds);
      const u = g.addUnit(kind, 'civ', x, z, (b.rot || 0) + (Math.random() < 0.5 ? 0 : Math.PI), null, { variant: 'van', paint: pick(CIV_PAINT) });
      u.aiDrives = false; u.aiGuns = false; u.parked = true;
      this.parked.push(u);
      want--;
    }
  }

  /** Shooting near the town (game.js gunfire): people head indoors. */
  noise(pos) {
    if (this.houses.some((b) => Math.abs(b.x - pos.x) < 200 && Math.abs(b.z - pos.z) < 200)) this.alarm = this.game.time;
  }

  /** Everyone outdoors who could go in (not a shepherd, not the dead, not one mobbing the tank). */
  outdoors() { return this.game.soldiers.filter((s) => s.civ && s.alive && !s.shepherd && !s.lying); }

  update(dt) {
    const g = this.game;
    if (!this.houses.length) return;
    for (const u of this.parked) if (u.alive) g.traffic.crush(u);
    // those on their way in: at the door, they're gone inside
    for (const s of g.soldiers) {
      const b = s.goIn;
      if (!b) continue;
      if (!s.alive || !b.alive || s.mode !== 'idle') { s.goIn = null; continue; }
      const d = b.door;
      s.dest = { x: d.x, z: d.z }; s.moveT = 5;
      if (Math.hypot(s.x - d.x, s.z - d.z) < 1.3) this.goInside(s, b);
    }
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 1.5;
    const cam = g.camera.position, night = !!(g.weather && g.weather.night);
    const scared = g.time - this.alarm < QUIET, out = this.outdoors();
    const want = scared ? 0 : Math.round(Math.min(26, this.houses.length * 0.35) * (night ? 0.35 : 1));
    // in they go: running for the nearest door when there's shooting, or wandering home
    const goers = scared ? 4 : out.length > want ? 2 : Math.random() < 0.25 ? 1 : 0;
    for (let n = 0; n < goers; n++) {
      const s = pick(out.filter((o) => !o.goIn && !o.mob && (o.mode === 'idle' || (scared && (o.mode === 'flee' || o.mode === 'hide' || o.mode === 'cower')))) || []);
      if (!s) break;
      const b = this.nearest(s.x, s.z, scared ? 40 : 25);
      if (!b) continue;
      s.goIn = b;
      if (s.mode !== 'idle') { s.cover = null; s.setMode('idle'); }
      s.gait = scared ? 'run' : 'walk';
      s.dest = { x: b.door.x, z: b.door.z };
    }
    // out they come: in the day, when it's quiet, where someone might see them
    if (!scared && out.length < want + (Math.random() < 0.25 ? 1 : 0)) {
      const homes = this.houses.filter((b) => b.alive && b.folk > 0 && (b.x - cam.x) ** 2 + (b.z - cam.z) ** 2 < 260 * 260 && this.door(b));
      const b = pick(homes);
      if (b) this.comeOut(b);
    }
  }

  /** The nearest house with a door within r of (x, z). */
  nearest(x, z, r) {
    let best = null, bd = r;
    for (const b of this.houses) {
      if (!b.alive || Math.abs(b.x - x) > r + 10 || Math.abs(b.z - z) > r + 10 || !this.door(b)) continue;
      const d = Math.hypot(b.door.x - x, b.door.z - z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  goInside(s, b) {
    const g = this.game;
    s.leaveChat?.();
    g.world.scene.remove(s.model);
    g.soldiers = g.soldiers.filter((o) => o !== s);
    for (const o of g.soldiers) if (o.follow === s) o.follow = null;
    b.folk = (b.folk || 0) + 1;
  }

  /** Someone steps out of a house's door into the day. */
  comeOut(b) {
    const g = this.game, d = this.door(b);
    if (!d || b.folk <= 0) return null;
    b.folk--;
    const s = g.addCivilian(d.x, d.z, { outfit: g.folkOutfit() });
    s.heading = d.out;
    s.home = { x: d.x + Math.sin(d.out) * 4, z: d.z + Math.cos(d.out) * 4 };
    s.dest = { x: s.home.x, z: s.home.z }; s.gait = 'walk';
    return s;
  }

  /** A house comes down with people in it: one or two crawl out of the rubble (game.js hurts
   *  them); the rest are lost in it. */
  collapsed(b) {
    const g = this.game, n = Math.min(b.folk || 0, 1 + Math.floor(Math.random() * 2)), out = [];
    if (!n) return out;
    const d = this.door(b) || { x: b.x + b.hw + 1.5, z: b.z, out: Math.PI / 2 };
    for (let i = 0; i < n; i++) {
      b.folk--;
      const s = g.addCivilian(d.x + Math.sin(d.out) * 2.5 + (Math.random() - 0.5) * 3, d.z + Math.cos(d.out) * 2.5 + (Math.random() - 0.5) * 3, { outfit: g.folkOutfit() });
      out.push(s);
    }
    b.folk = 0;
    return out;
  }
}
