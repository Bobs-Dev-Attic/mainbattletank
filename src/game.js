// One battle: the player's tank and its crew, the platoon, the enemy, rounds in flight, damage,
// the cameras for each crew station, and the mission's progress.
//
// The player can take any seat in the tank: DRIVER, GUNNER (the 120 mm and the coax),
// COMMANDER (the CROWS remote .50 and hunter-killer designation), LOADER (the M240 on the hatch)
// or the PLATOON command map. The computer crew mans every other seat: the driver follows the
// commander's orders or the platoon's, the gunner engages designated targets (and anything else
// when the platoon's weapons are free), and the loader keeps the gun loaded.
import { otherEngines, aircraft } from './enginesound.js';
import { gpuParts, freeGone } from './gpu.js';
import * as THREE from 'three';
import { Effects } from './effects.js';
import { Combat } from './combat.js';
import { Unit } from './units.js';
import { Hind } from './hind.js';
import { Soldier, Gibs } from './infantry.js';
import { Dog, Beast } from './dogs.js';
import { Thrown, throwVelocity } from './thrown.js';
import { Scavengers } from './scavengers.js';
import { TrackMarks } from './trackmarks.js';
import { Precip } from './weather.js';
import { Mist } from './mist.js';
import { seasonOf, seasonGround, LeafFall } from './seasons.js';
import { Flares } from './flares.js';
import { Smoke } from './smoke.js';
import { Mines } from './mines.js';
import { ShellHoles, pavedAt } from './shellholes.js';
import { Wildfire } from './wildfire.js';
import { Blaze } from './blaze.js';
import { DustVeil } from './duststreaks.js';
import { StormFX } from './stormfx.js';
import { Sappers } from './sappers.js';
import { FootTactics } from './foottactics.js';
import { EnemyMorale, waveFlag } from './enemymorale.js';
import { Avlbs } from './avlb.js';
import { TownLife } from './townlife.js';
import { BridgeFX } from './bridgefx.js';
import { stepThermal, hueOf } from './thermal.js';
import { HeatMapPass } from './heatmap.js';
import { DriveCalls, DriverAvoid } from './drivecalls.js';
import { HeatPass } from './heat.js';
import { Devils } from './devils.js';
import { Trains } from './railway.js';
import { batterBarrier } from './barriers.js';
import { HorseVoices } from './horses.js';
import { RadioNet } from './radionet.js';
import { Egress } from './egress.js';
import { Traffic } from './traffic.js';
import { Depot } from './allies.js';
import { Fauna } from './fauna.js';
import { Raptors } from './raptors.js';
import { Frogs, Snakes, Critters } from './herps.js';
import { NightWings } from './nightwings.js';
import { Resupply } from './resupply.js';
import { Songbirds } from './songbirds.js';
import { insectBed, insectQuiet, bugWeather, INSECTS } from './wildsound.js';
import { knockOff, tidy } from './breakage.js';
import { WEATHER } from './theatres.js';
import { HOUR, latOf, decOf, sunAt, sunTimes, skyDir, lightAt, startHour, lightOf, dayWeather } from './daylight.js';
import { addLights, hasLights } from './vehiclelights.js';
import { Fronts } from './weatherfront.js';
import { Physics, physicsReady } from './physics.js';
import { Squad, wingType } from './squad.js';
import { Recon } from './recon.js';
import { Ice, iceThickness } from './ice.js';
import { RepairCrew } from './crewfx.js';
import { Bailouts } from './bailout.js';
import { Casevac } from './casevac.js';
import { climateOf, moraleBase, moraleSlack } from './climate.js';
import { Support } from './support.js';
import { BombCam } from './bombcam.js';
import { KillCam } from './killcam.js';
import { TurretClash } from './turretclash.js';
import { BigBreak } from './bigbreak.js';
import { Flyover } from './flyover.js';
import { Hud } from './hud.js';
import { MISSIONS, squadOf } from './missions.js';
import { dismountSquad } from './vehtactics.js';
import { aimSlack, RPG, rpgLaySd, rpgRangeGuess, rpgLeadFactor, rpgWindYaw, gaussN } from './marksman.js';
import { AMMO, superElevation, flightTime, armourDamage, flyTo } from './ballistics.js';
import { groundHeight } from './terrain.js';
import { killKind, killFx, wreckFx } from './wrecks.js';
import { DANGER_LIFE } from './footpath.js';
import { hitBuilding, inFootprint, propBlocks, collapse, clearAlong, liftClear, holeIn, scorch, crumble } from './world.js';
import { gunWorld, SPECS } from './vehicle.js';
import { AIR } from './ballistics.js';
import { bearingId, targetId, TARGET_WORDS, CHAT_TOPICS, REPLY_COUNT } from './sounds.js';
import { play, mixLoops, mixAmbience, mixOthers, setListener, freshLoops, hasRecording, voiceRemaining, setDuck, prefetch } from './audio.js';
import { narrationIds } from './narration.js';
import { settings, recordScore, markWon } from './storage.js';
import { makeWave, stepWaves, WAVE } from './shockwave.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ROCK = new THREE.Color('#8f7c62'), WOOD = new THREE.Color('#7a6448'), BRUSH = new THREE.Color('#7d7a46');
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const REPAIR_CAP = 0.8; // a field repair mends the hull no further than this
const STATIONS = ['driver', 'gunner', 'commander', 'loader', 'squad'];
export const STATION_NAMES = { driver: 'DRIVER', gunner: 'GUNNER', commander: 'COMMANDER', loader: 'LOADER', squad: 'PLATOON' };
const ZOOMS = { gunner: [18, 5.5, 2.2], commander: [32, 9], loader: [62], driver: [72] };
const GLASS_C = new THREE.Color('#d8ecf4');
const FRAG = { name: 'fragment', size: 8 };
const TARMAC = new THREE.Color('#3e3e40'); // broken masonry, as it strikes a soldier
const VALUE = { abrams: 0, enemyTank: 500, ifv: 300, truck: 150, hind: 600, soldier: 25 };
const VOICE = {
  vo_gunner_sabot: 'GUNNER, SABOT, TANK!', vo_enemy_armor_north: 'CONTACT! ENEMY ARMOUR, NORTH!', vo_gunner_heat_pc: 'GUNNER, HEAT, PC!', vo_gunner_coax_troops: 'GUNNER, COAX, TROOPS!', vo_no_target: 'GUNNER: NO TARGET', vo_identified: 'IDENTIFIED!', vo_up: 'UP!', vo_fire: 'FIRE!',
  vo_on_the_way: 'ON THE WAY!', vo_target: 'TARGET! CEASE FIRE.', vo_contact: 'CONTACT FRONT!', vo_hit: "WE'RE HIT!",
  vo_driver_move: 'DRIVER, MOVE OUT.', vo_driver_stop: 'DRIVER, STOP.', vo_driver_back: 'DRIVER, BACK UP.',
  vo_roger: 'ROGER, WILCO.', vo_moving: 'MOVING NOW.',
};

export class Game {
  constructor(renderer, world, controls) {
    this.renderer = renderer;
    this.world = world;
    this.controls = controls;
    this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.25, 5000);
    window.addEventListener('resize', () => { this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); });
    this.effects = world.fx = new Effects(world.scene, settings().quality, world.buildings.length > 120);
    this.combat = new Combat(this);
    this.ambushes = [];
    this.units = []; this.soldiers = []; this.tossed = []; this.dogs = []; this.hinds = []; this.depots = []; this.choppers = new Set();
    this.gibs = world.gibs = new Gibs(world.scene, this.effects);
    this.tracks = world.tracks = new TrackMarks(world.scene, settings().quality);
    this.prints = world.prints = new TrackMarks(world.scene, settings().quality, { boot: true });
    this.precip = world.precip = new Precip(world.scene, settings().quality);
    this.mist = world.mist = new Mist(world.scene, settings().quality);
    this.leafFall = new LeafFall();
    this.devils = world.devils = new Devils(world, settings().quality);
    this.trains = world.trains = new Trains(this, world.railPaths || [], world.scene);
    this.traffic = new Traffic(this); this.traffic.setWorld(world); this.horses = new HorseVoices(this); this.net ||= new RadioNet(this);
    this.egress ||= new Egress(this);
    this.bridgefx?.setWorld(world);
    this.fauna = new Fauna(this);
    this.raptors = new Raptors(this);
    this.frogs = new Frogs(this); this.snakes = new Snakes(this); this.critters = new Critters(this);
    this.nightwings?.clear(); this.nightwings = new NightWings(this); this.songbirds = new Songbirds(this);
    this.thrown = new Thrown(this);
    this.bailouts = new Bailouts(this);
    this.casevac = new Casevac(this);
    this.resupply = new Resupply(this);
    this.scav = new Scavengers(this);
    this.phys = world.phys = physicsReady() ? new Physics(world.scene, settings().quality) : null;
    if (this.phys) this.phys.host = this;
    this.squad = new Squad(this);
    this.recon = new Recon(this);
    this.ice = new Ice(this);
    this.fixers = new RepairCrew(this);
    this.hud = new Hud(this);
    this.support = new Support(this);
    this.flares = new Flares(this);
    this.smoke = new Smoke(this);
    this.mines = new Mines(this);
    this.driveCalls = new DriveCalls(this);
    this.driverAvoid = new DriverAvoid(this, this.driveCalls);
    this.holes = new ShellHoles(this);
    this.wildfire = new Wildfire(this);
    this.blaze = new Blaze(this);
    this.dustVeil = new DustVeil();
    this.storm = null;
    this.town = new TownLife(this);
    this.bridgefx = new BridgeFX(this); this.bridgefx.setWorld(this.world);
    this.sappers = new Sappers(this);
    this.redMorale = new EnemyMorale(this);
    this.footTactics = new FootTactics(this);
    this.avlbs = new Avlbs(this);
    this.bombcam = new BombCam(this);
    this.killcam = new KillCam(this);
    this.clash = new TurretClash(this);
    this.bigbreak = new BigBreak(this);
    this.killcam.onHit = () => play('killcam_impact', { vol: 1.6 });
    this.flyover = new Flyover(this);
    this.running = false; this.paused = false; this.ended = false;
    this.onEnd = null; this.onPause = null;
    this.player = null;
    this.HOT = new THREE.MeshBasicMaterial({ color: '#f4f4f4' });
    this.WARM = new THREE.MeshBasicMaterial({ color: '#8c8c8c' });
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3();
    this.v = new THREE.Vector3(); this.v2 = new THREE.Vector3();
  }

  // ---------------------------------------------------------------------------------------------
  // Set-up

  /** Fight in another theatre's world (each keeps its own effects and severed limbs). */
  setWorld(world) {
    if (world === this.world) return;
    this.clear();
    this.world = world;
    this.effects = world.fx ||= new Effects(world.scene, settings().quality, world.buildings.length > 120);
    this.gibs = world.gibs ||= new Gibs(world.scene, this.effects);
    this.tracks = world.tracks ||= new TrackMarks(world.scene, settings().quality);
    this.prints = world.prints ||= new TrackMarks(world.scene, settings().quality, { boot: true });
    this.precip = world.precip ||= new Precip(world.scene, settings().quality);
    this.mist = world.mist ||= new Mist(world.scene, settings().quality);
    this.leafFall = new LeafFall();
    this.devils = world.devils ||= new Devils(world, settings().quality);
    this.trains = world.trains ||= new Trains(this, world.railPaths || [], world.scene);
    this.trains.game = this;
    this.traffic = new Traffic(this); this.traffic.setWorld(world); this.horses = new HorseVoices(this); this.net ||= new RadioNet(this);
    this.egress ||= new Egress(this);
    this.bridgefx?.setWorld(world);
    this.fauna = new Fauna(this);
    this.raptors = new Raptors(this);
    this.frogs = new Frogs(this); this.snakes = new Snakes(this); this.critters = new Critters(this);
    this.nightwings?.clear(); this.nightwings = new NightWings(this); this.songbirds = new Songbirds(this);
    this.phys = world.phys ||= physicsReady() ? new Physics(world.scene, settings().quality) : null;
    if (this.phys) this.phys.host = this;
  }

  clear() {
    // what the battle put in the scene, to free on the graphics card once it is all gone
    const before = gpuParts(this.world.scene);
    this.after = null; setDuck(1, 0.05);
    for (const u of this.units) this.world.scene.remove(u.model.root);
    for (const h of this.hinds) this.world.scene.remove(h.model.root);
    for (const s of this.soldiers) this.world.scene.remove(s.model);
    for (const t of this.tossed) this.world.scene.remove(t.obj);
    for (const m of this.extra || []) this.world.scene.remove(m);
    for (const d of this.dogs || []) this.world.scene.remove(d.model);
    this.ambushes = [];
    this.units = []; this.soldiers = []; this.tossed = []; this.extra = []; this.dogs = []; this.hinds = []; this.choppers = new Set(); this.waves = [];
    this.gibs.clear();
    this.thrown.clear();
    this.bailouts.clear();
    this.casevac.clear();
    this.scav.clear();
    this.combat.clear();
    this.support.clear();
    this.flares.clear();
    this.smoke.clouds = [];
    this.mines.clear();
    this.driveCalls.reset();
    this.driverAvoid.reset();
    this.holes.clear();
    this.wildfire.clear();
    this.blaze.clear();
    this.bombcam.reset();
    this.effects.clear();
    this.tracks.clear();
    this.prints.clear();
    this.precip.set(null);
    this.dustVeil.set(null);
    if (this.storm) this.storm.set(null);
    this.mist.set(null);
    this.devils.set(null);
    this.trains.reset();
    this.traffic.clear();
    this.town.clear();
    this.fauna.clear();
    this.raptors.clear();
    this.snakes.clear(); this.frogs.reset(); this.critters.clear(); this.nightwings.clear(); this.resupply?.clear();
    this.depots = [];
    this.recon.clear();
    this.ice.clear();
    this.fixers.clear();
    if (this.phys) this.phys.clear();
    this.world.reset();
    freeGone(before, this.world.scene);
    this.player = null;
    this.renderer.domElement.style.filter = '';
  }

  addUnit(kind, side, x, z, heading, name, o) {
    const u = new Unit(this, kind, side, x, z, heading, name, o);
    this.units.push(u);
    return u;
  }
  /** An enemy Mi-24 Hind helicopter (hind.js). */
  /** A supply point of our own, where a stopped tank is repaired and rearmed (allies.js). */
  addDepot(x, z, h, left) { const d = new Depot(this, x, z, h, left); this.depots.push(d); return d; }
  addHind(x, z, o) { const h = new Hind(this, x, z, o); this.hinds.push(h); return h; }
  /** A fighting vehicle's squad gets out of the back and fights on foot (units.js ifvTactics). */
  dismount(u) {
    const n = this.soldiers.reduce((k, s) => k + (s.alive && s.side === u.side && !s.civ ? 1 : 0), 0);
    if (n > 70) return null; // (enough on foot already)
    const q = dismountSquad(this.mission.theatre || 'desert');
    const h = u.st.heading, x = u.st.x - Math.sin(h) * 5, z = u.st.z - Math.cos(h) * 5;
    const out = squadOf(this, x, z, q.n, q.rpgs, { outfit: q.outfit, mgs: q.mgs, side: u.side, spread: 3.5 }); // (out of the back doors)
    if (u.side === 'red') this.callContact('troops', x, z);
    return out;
  }

  addSoldier(x, z, rpg, o) { const s = new Soldier(this, x, z, rpg, (o && o.side) || 'red', o); this.soldiers.push(s); return s; }
  addCivilian(x, z, o = {}) {
    const s = new Soldier(this, x, z, false, 'civ', { outfit: 'civ', ...o, civ: true });
    // a village where some speak another language than the mission's (mission.langMix: { ru: 0.4 })
    const mix = this.mission && this.mission.langMix;
    if (mix) for (const [l, p] of Object.entries(mix)) if (Math.random() < p) { s.lang = l; break; }
    this.soldiers.push(s);
    return s;
  }
  /** Wild dogs in every town and village: a pack or two in each cluster of houses the mission
   *  hasn't already given dogs, none right by the tank at the start. */
  strays() {
    const B = this.world.buildings.filter((b) => !b.wall && b.hw * b.hd > 9), P = this.player.st;
    if (this.mission.noStrays) return;
    let packs = Math.min(7, Math.max(2, Math.ceil(B.length / 20)));
    const near = (x, z, r) => this.dogs.some((d) => (d.x - x) ** 2 + (d.z - z) ** 2 < r * r);
    for (let k = 0; k < 60 && packs > 0 && B.length; k++) {
      const b = B[Math.floor(Math.random() * B.length)];
      const a = Math.random() * Math.PI * 2, r = Math.max(b.hw, b.hd) + 3 + Math.random() * 6;
      const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r;
      if (Math.hypot(x - P.x, z - P.z) < 80 || near(x, z, 130) || this.blocked(x, z, 0.5, { noUnits: true })) continue;
      const pack = { x, z };
      for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
        const dx = x + (Math.random() - 0.5) * 5, dz = z + (Math.random() - 0.5) * 5;
        if (!this.blocked(dx, dz, 0.4, { noUnits: true })) this.addDog(dx, dz, pack);
      }
      packs--;
    }
  }

  /** Deer and wild boar in the Balkan hills: herds at the edges of the woods, away from the
   *  villages, the roads and the tank. And livestock where there are villages (a donkey or two at every
   *  one, chickens in the yards and cats round the houses): goats and sheep in
   *  the highlands, camels and goats in the desert, goats on the coast, grazing in the open
   *  ground within a few hundred metres of the houses. */
  wildlife() {
    const T = this.world.T;
    if (!T) return;
    const P = this.player.st;
    const wild = T.terrain === 'hills' ? [['deer', 6, [3, 7]], ['boar', 3, [3, 6]]] : [];
    const stock = this.mission.noStrays ? [] : { highlands: [['cat', 4, [1, 2]], ['chicken', 4, [5, 9]], ['goat', 3, [5, 10]], ['sheep', 3, [6, 12]], ['donkey', 2, [1, 3]]], desert: [['cat', 3, [1, 2]], ['chicken', 2, [4, 8]], ['camel', 2, [2, 4]], ['goat', 2, [4, 8]], ['donkey', 1, [1, 3]]], coast: [['cat', 6, [1, 2]], ['chicken', 4, [5, 9]], ['goat', 2, [3, 6]], ['cow', 2, [3, 6]], ['donkey', 2, [1, 3]]], hills: [['cat', 5, [1, 2]], ['chicken', 4, [5, 9]], ['sheep', 2, [6, 12]], ['cow', 2, [4, 8]], ['donkey', 1, [1, 2]]] }[T.terrain] || [];
    const B = this.world.buildings.filter((b) => !b.wall && b.hw * b.hd > 9);
    for (const [kind, herds, size] of [...wild, ...stock]) {
      const farm = stock.some((e) => e[0] === kind);
      let made = 0;
      for (let k = 0; k < 200 && made < herds; k++) {
        let x = (Math.random() - 0.5) * 2400, z = (Math.random() - 0.5) * 2400;
        if (farm) {
          if (!B.length) break;
          const b = B[Math.floor(Math.random() * B.length)], a = Math.random() * Math.PI * 2, r = kind === 'chicken' ? 10 + Math.random() * 18 : kind === 'cat' ? 4 + Math.random() * 16 : 50 + Math.random() * 150; // chickens in the yards, cats by the walls
          x = b.x + Math.cos(a) * r; z = b.z + Math.sin(a) * r;
        }
        if (Math.hypot(x - P.x, z - P.z) < (farm ? (kind === 'chicken' || kind === 'cat' ? 40 : 90) : 220) || groundHeight(x, z) < (farm ? 0.5 : 6) || this.blocked(x, z, 1, { noUnits: true })) continue;
        if (!farm && this.world.buildings.some((b) => Math.abs(b.x - x) < 150 && Math.abs(b.z - z) < 150)) continue;
        if (farm && this.world.buildings.some((b) => Math.abs(b.x - x) < (kind === 'chicken' || kind === 'cat' ? b.hw + 2 : 14) && Math.abs(b.z - z) < (kind === 'chicken' || kind === 'cat' ? b.hd + 2 : 14))) continue;
        const herd = { x, z }, n = size[0] + Math.floor(Math.random() * (size[1] - size[0] + 1));
        for (let i = 0; i < n; i++) {
          const sp = kind === 'chicken' ? 7 : kind === 'cat' ? 4 : 14, dx = x + (Math.random() - 0.5) * sp, dz = z + (Math.random() - 0.5) * sp;
          if (!this.blocked(dx, dz, 0.5, { noUnits: true })) this.dogs.push(new Beast(this, dx, dz, herd, kind));
        }
        // a herdsman stays with each flock or herd, moving as it moves
        if (farm && kind !== 'chicken' && kind !== 'cat') { const s = this.addCivilian(x + 4, z + 3, { outfit: { desert: 'civA', highlands: 'civA', coast: 'civ', hills: 'civB' }[T.terrain] || 'civ' }); s.shepherd = herd; }
        made++;
      }
    }
  }

  /** The outfit of the place's people. */
  folkOutfit() { return { desert: 'civA', highlands: 'civA', coast: 'civ', hills: 'civB' }[this.world.T.terrain] || 'civ'; }

  /** More life in the towns: people about their business by the houses (in twos and threes, in
   *  the yards and the streets), topping up the crowd to a number that fits the size of the place. */
  townLife() {
    if (this.mission.noStrays || !this.world.T) return;
    const B = this.world.buildings.filter((b) => !b.wall && !b.tower && b.hw * b.hd > 9), P = this.player.st;
    if (B.length < 4) return;
    const have = this.soldiers.filter((s) => s.civ && !s.shepherd).length;
    let want = Math.min(26, Math.round(B.length * 0.35)) - have;
    for (let k = 0; k < 120 && want > 0; k++) {
      const b = B[Math.floor(Math.random() * B.length)], a = Math.random() * Math.PI * 2, r = Math.max(b.hw, b.hd) + 2 + Math.random() * 7;
      const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r;
      if (Math.hypot(x - P.x, z - P.z) < 70 || this.blocked(x, z, 0.5, { noUnits: true })) continue;
      const n = Math.min(want, 1 + Math.floor(Math.random() * 3));
      for (let i = 0; i < n; i++) {
        const dx = x + (Math.random() - 0.5) * 4, dz = z + (Math.random() - 0.5) * 4;
        if (!this.blocked(dx, dz, 0.5, { noUnits: true })) { this.addCivilian(dx, dz, { outfit: this.folkOutfit() }); want--; }
      }
    }
  }

  /** A house is shot at or blasted: the people in it come running out, cursing, and then run for
   *  it. The angry shake their fists (and may throw a stone) first; the rest just shout and go. Each
   *  house has only so many people in it, and they come out as it's hit again. */
  residents(b) {
    if (!b.alive || b.wall || b.tower || b.hw * b.hd < 9 || this.mission.noStrays || b.burning) return; // (a burning house empties itself: blaze.js)
    if (this.time - (b.outAt ?? -99) < 5) return;
    const pl = this.player && this.player.st;
    if (!pl || Math.hypot(b.x - pl.x, b.z - pl.z) > 220) return;
    b.outAt = this.time;
    b.folk ??= 2 + Math.floor(Math.random() * 4);
    if (b.folk <= 0) return;
    const n = Math.min(b.folk, 1 + Math.floor(Math.random() * 2));
    b.folk -= n;
    const then = (s) => {
      // out, and they let the tank have it, or run
      s.threat = { x: pl.x, z: pl.z };
      const angry = s.persona.temper === 'angry' || s.persona.temper === 'curious' && Math.random() < 0.4;
      if (!(angry && s.startPelt(1, 'flee'))) { s.fleeFrom(); s.fleeLeft = 30 + Math.random() * 25; }
    };
    for (let i = 0; i < n; i++) {
      // out of the door, running, or out of a window on the far side (egress.js)
      const s = this.egress.leave(b, { x: pl.x, z: pl.z }, then);
      if (!s) { b.folk++; continue; }
      this.civVoice(s, Math.random() < 0.5 ? 'angry' : 'run', true);
    }
  }

  addDog(x, z, pack) { const d = new Dog(this, x, z, pack); this.dogs.push(d); return d; }

  /** The dead lie a couple of minutes (long enough for the birds), but not too many at once: past
   *  forty, the longest dead go first. */
  lay(dt) {
    this.layT = (this.layT || 0) - dt;
    if (this.layT > 0) return;
    this.layT = 2;
    const dead = this.soldiers.filter((s) => !s.alive && s.model.visible && s.deadT < 140);
    if (dead.length <= 40) return;
    dead.sort((a, b) => b.deadT - a.deadT);
    for (let i = 0; i < dead.length - 40; i++) dead[i].deadT = 140;
  }

  /** The light at this hour (daylight.js): the sun's place, the sky, the shadows; and once it is
   *  dark enough, the night's ways (the street lights on, the trucks' headlights, flares to
   *  call). first: at the mission's start, before anything is placed. */
  daylight(first) {
    const C = this.clock;
    C.t = 0.5;
    const { elev, az } = sunAt(C.hour, C.lat, C.dec);
    const L = { ...lightAt(elev), dir: skyDir(elev, az) };
    this.dark = L.dark;
    if (first) { this.world.light = L; this.night = L.dark > 0.5; return; }
    this.world.setLight(L);
    // (a little either side, so dawn and dusk don't flicker it on and off)
    const night = this.night ? L.dark > 0.4 : L.dark > 0.6;
    if (night === this.night) return;
    this.night = night;
    if (this.world.streets) this.world.streets.setNight(night);
    this.flares.setOn(night);
    for (const u of this.units) {
      if (!u.alive || !hasLights(u.kind) || !(u.civ || u.side !== 'red')) continue;
      if (night && !u.lights) u.lights = addLights(u.model.root, u.spec);
      else if (!night && u.lights) { u.lights.parent.remove(u.lights); u.lights = null; }
    }
    this.intercom(night ? 'CREW: LIGHT\'S GOING. THERMALS FROM HERE ON.' : 'CREW: FIRST LIGHT.', night ? 'vo_night' : 'vo_dawn');
  }

  /** The weather changing (weatherfront.js): w, a blend part way from the old to the new;
   *  settled: it has come. The air, the sky, the ground, the rain or snow or dust, the haze. */
  applyWeather(w, settled) {
    this.weather = w;
    this.climate = climateOf(this.world.T.climate, w, this.season);
    AIR.rho = this.climate.rho;
    this.effects.dustK = this.climate.dust; this.effects.exhaustK = this.climate.exhaust;
    // what has fallen stays: the ground doesn't dry in minutes, and snow lies till it's above freezing
    const L = (this.lying ||= { wet: (this.world.wet || 0), snow: (this.world.snow || 0) });
    L.wet = Math.max(L.wet * 0.985, w ? w.wet || 0 : 0);
    L.snow = this.climate.temp > 2 ? Math.max(w ? w.snow || 0 : 0, L.snow - 0.01) : Math.max(L.snow, w ? w.snow || 0 : 0);
    this.world.setWeather({ ...w, wet: L.wet, snow: L.snow }, this.climate.vis * (this.season ? this.season.haze : 1), this.sea);
    this.precip.blend(w);
    this.dustVeil.set(w);
    this.storm.set(w);
    this.mist.set(w);
    if (settled) { this.devils.set(w); this.moraleBase = moraleBase(this.climate, w); }
  }

  /** Can a unit of this side make out u at distance d? Darkness, dust and fog shorten the range
   *  (our side's thermal sights see much further than the enemy's); a gun's flash gives a firer
   *  away at once. */
  seen(u, d, side, range) {
    const w = this.weather, lit = this.flares && this.flares.lit(u.st ? u.st.x : u.x, u.st ? u.st.z : u.z);
    // (the dark, by the clock: at full night as far as a night mission's; and the weather's own)
    const see = ((w && !w.night && w.see) || 1) * (1 - 0.7 * (this.dark || 0));
    const f = (see < 1 && !lit ? (side === 'blue' ? Math.min(1, see * 3) : see) : 1) * (this.climate ? this.climate.vis : 1);
    if (d <= range * f) return true;
    return this.time - (u.firedAt ?? -1e9) < 4 && d <= range * Math.min(1, f * 3);
  }

  /** A rock or a bottle thrown at vehicle u by civilian s: a lob from the raised hand, roughly
   *  on target (a child's throw is weaker and wilder). */
  throwAt(s, u, kind) {
    const st = u.st, kid = s.persona && s.persona.age === 'child', r = Math.hypot(st.x - s.x, st.z - s.z);
    const err = (kid ? 0.1 : 0.06) * r, rx = Math.cos(s.heading), rz = -Math.sin(s.heading);
    const p = { x: s.ex + rx * 0.2 * s.size, y: s.ey + 0.3 * s.size, z: s.ez + rz * 0.2 * s.size };
    const t = { x: st.x + (Math.random() - 0.5) * 2 * err, y: st.y + 1 + Math.random() * 1.4, z: st.z + (Math.random() - 0.5) * 2 * err };
    this.thrown.throw(kind, p, throwVelocity(p, t, (kid ? 9 : 12.5) * (0.9 + Math.random() * 0.2)));
  }

  /** A civilian running from the shooting: screams now and then (not every one of them). */
  panic(s) {
    if (this.time - (this.panicAt ?? -9) < 2.5) return;
    this.panicAt = this.time;
    play('crowd_panic', { at: { x: s.x, y: s.y + 1, z: s.z }, ref: 25, vol: 0.8 });
  }
  /** A civilian's voice: what ('chatter', 'laugh', 'cry', 'scream', 'pain', 'wail', 'gasp',
   *  'cough', and the spoken 'run', 'help', 'child', 'angry', 'look', 'god', 'elder', 'kids'), in
   *  the voice of who they are (man, woman, child; pitched to the person) and the place's
   *  language. Each kind is heard only so often; an unrecorded line falls back to a cry or a scream. */
  civVoice(s, what, force) {
    const pe = s.persona;
    if (!pe) return;
    const cp = this.camera.position;
    if ((s.x - cp.x) ** 2 + (s.z - cp.z) ** 2 > 140 * 140) return;
    const gap = { fire: 2.5, chatter: 1.6, laugh: 1.5, cry: 2.5, scream: 0.6, pain: 1.8, help: 3, run: 1.5, child: 3, angry: 2, look: 4, god: 3, elder: 5, kids: 2, wail: 3, gasp: 1, cough: 2 }[what] ?? 2;
    this.civAt ||= {};
    if (!force && this.time - (this.civAt[what] ?? -99) < gap) return;
    const who = pe.age === 'child' ? 'kid' : pe.sex;
    const lang = s.lang || this.mission.lang || this.world.T.lang || 'so'; // (s.lang: a refugee among the locals)
    let id = { laugh: `civ_laugh_${who}`, cry: `civ_cry_${who}`, scream: `civ_scream_${who}`, pain: `civ_pain_${pe.sex}`, wail: 'civ_wail_f', gasp: 'civ_gasp', cough: 'civ_cough' }[what];
    if (!id) {
      id = what === 'chatter' ? (pe.age === 'child' ? `civ_kids_${lang}` : this.chatLine(s, pe, lang)) : `civ_${what}_${lang}`;
      if (!hasRecording(id)) id = { fire: `civ_scream_${who}`, run: `civ_scream_${who}`, help: `civ_pain_${pe.sex}`, god: 'civ_gasp', child: `civ_scream_${who}`, kids: 'civ_laugh_kid' }[what];
      if (!id) return;
    }
    this.civAt[what] = this.time;
    play(id, { at: { x: s.x, y: s.cy, z: s.z }, ref: 12, vol: 0.85, rate: pe.voice });
  }

  /** What a grown-up in a street conversation says next: an answer to what the last one said
   *  (now and then), or a remark of their own on something they haven't talked about yet. Only
   *  recorded lines are picked; with none, the plain chatter line for their voice. */
  chatLine(s, pe, lang) {
    const c = s.chat, voice = pe.sex === 'f' ? 'f' : 'm';
    const said = c ? (c.said ||= new Set()) : new Set();
    let id = null;
    if (c && c.lastBy && c.lastBy !== s && this.time - c.lastAt < 6 && Math.random() < 0.55) {
      const k = 'abcd'[Math.floor(Math.random() * REPLY_COUNT)];
      if (hasRecording(`civ_reply_${k}_${voice}_${lang}`)) id = `civ_reply_${k}_${voice}_${lang}`;
    }
    if (!id) {
      const topics = voice === 'm' && pe.age === 'elder' ? [...CHAT_TOPICS.e, ...CHAT_TOPICS.e, ...CHAT_TOPICS.m] : CHAT_TOPICS[voice];
      const pool = topics.map((t) => `civ_chat_${t}_${lang}`).filter((x) => hasRecording(x) && !said.has(x));
      id = pool.length ? pool[Math.floor(Math.random() * pool.length)] : `civ_chatter_${pe.sex}_${lang}`;
      said.add(id);
    }
    if (c) { c.lastBy = s; c.lastAt = this.time; }
    return id;
  }

  /** A mob shouting round the tank; a big one (eight or more) takes up a chant now and then. */
  crowdNoise(s) {
    if (this.time - (this.crowdAt ?? -9) < 3.5) return;
    this.crowdAt = this.time;
    const n = this.soldiers.reduce((k, o) => k + (o.civ && o.alive && o.mode === 'mob' && Math.abs(o.x - s.x) < 50 && Math.abs(o.z - s.z) < 50 ? 1 : 0), 0);
    const id = n >= 8 && Math.random() < 0.4 ? 'crowd_chant' : 'crowd_shouting';
    play(id, { at: { x: s.x, y: s.y + 1, z: s.z }, ref: 25, vol: 0.8 });
  }

  /** A mob gathering on the tank: a roar goes up (not every time one more joins it). */
  crowdRoar(s) {
    if (this.time - (this.roarAt ?? -99) < 25) return;
    this.roarAt = this.time; this.crowdAt = this.time;
    play('crowd_roar', { at: { x: s.x, y: s.y + 1, z: s.z }, ref: 30, vol: 0.85 });
  }

  /** A stone or a bottle hits the tank in front of a mob: they whoop and jeer. */
  crowdJeer(P) {
    if (this.time - (this.jeerAt ?? -99) < 6) return;
    const s = this.soldiers.find((o) => o.civ && o.alive && o.mode === 'mob' && Math.abs(o.x - P.x) < 40 && Math.abs(o.z - P.z) < 40);
    if (!s) return;
    this.jeerAt = this.time; this.crowdAt = this.time;
    play('crowd_jeer', { at: { x: s.x, y: s.y + 1, z: s.z }, ref: 25, vol: 0.8 });
  }

  /** A civilian killed with others about: a moment later the wailing and the shouting. */
  grieve(s) {
    if (this.time - (this.griefAt ?? -99) < 20) return;
    const n = this.soldiers.reduce((k, o) => k + (o !== s && o.civ && o.alive && Math.abs(o.x - s.x) < 40 && Math.abs(o.z - s.z) < 40 ? 1 : 0), 0);
    if (n < 3) return;
    this.griefAt = this.time;
    this.griefDue = { t: this.time + 1.5 + Math.random(), x: s.x, y: s.y + 1, z: s.z };
  }

  start(key) {
    this.clear();
    const S = settings();
    this.mission = MISSIONS[key];
    this.missionKey = key;
    this.score = 0; this.kills = { enemyTank: 0, ifv: 0, truck: 0, soldier: 0, civilian: 0 }; this.shots = 0; this.hits = 0;
    this.time = 0; this.ended = false; this.paused = false; this.running = true;
    this.after = null; setDuck(1, 0.05);
    this.repair = null; this.hitAt = -99;
    this.msgs = [];
    this.crew = {
      station: 'gunner', view: 'inside',
      stock: { sabot: 18, heat: 14, he: 10 }, loaded: 'sabot', next: 'sabot', loadT: 0,
      range: 0, rangeAge: 99, trackRate: 0, lastAimYaw: 0,
      coax: 3600, cal50: 900, m240: 1400,
      zoom: { gunner: 0, commander: 0, loader: 0, driver: 0 }, thermal: false,
      crowsYaw: 0, crowsPitch: 0, loaderYaw: 0.3, loaderPitch: 0,
      drv: 'stop', drvSpeed: 0.5, drvTurn: 0,
      lookYaw: 0, lookPitch: 0, orbitYaw: 0, orbitPitch: 0.28, orbitDist: 17,
      shake: 0, hurt: 0, designated: null, fcs: S.fcs,
    };
    // a custom battle brings its own weather, hour, season and difficulty (custom.js)
    const own = this.mission.custom || {};
    this.difficulty = own.difficulty || S.difficulty;
    this.assistDmg = { easy: 0.5, hard: 1.25, veteran: 1.6 }[this.difficulty] ?? 1;
    // the weather, and the fires already burning when we get there
    // the conditions: as the mission was briefed, or as chosen on the menu
    const cond = own.conditions || settings().conditions || 'briefed', theatre = this.mission.theatre || 'desert';
    // (as briefed, the weather on the day varies a little: a clear day may come up overcast)
    const wk = cond === 'briefed' ? dayWeather(this.mission.weather || null, theatre, Math.random()) : cond === 'clear' ? null : cond;
    this.weather = wk ? WEATHER[wk] : null;
    // the hour the mission starts, and the light it gives (daylight.js); the clock runs from there
    this.seasonKey = own.season || settings().season;
    const tod = own.timeOfDay || settings().timeOfDay || 'briefed', lat = latOf(theatre), dec = decOf(this.seasonKey);
    const light = tod === 'briefed' ? lightOf(wk) : (wk === 'night' ? 'night' : tod);
    this.clock = { hour: startHour(light, sunTimes(lat, dec), Math.random()), lat, dec, t: 0 };
    this.daylight(true);
    if (this.world.streets) this.world.streets.setNight(this.night); // the street lights
    // the air: temperature and humidity, and what they do (climate.js)
    this.season = seasonOf(this.seasonKey);
    this.climate = climateOf(this.world.T.climate, this.weather, this.season);
    this.sea = seasonGround(this.season, this.climate.temp);
    AIR.rho = this.climate.rho;
    this.effects.dustK = this.climate.dust; this.effects.exhaustK = this.climate.exhaust;
    this.moraleBase = moraleBase(this.climate, this.weather);
    this.morale = this.moraleBase;
    this.moraleSaid = 0;
    this.world.setWeather(this.weather, this.climate.vis * (this.season ? this.season.haze : 1), this.sea);
    this.leafFall.set(this.season);
    this.ice.set(iceThickness(this.climate.temp));
    this.precip.set(this.weather);
    this.dustVeil.set(this.weather);
    if (!this.world.storm) this.world.storm = new StormFX(this.world.scene, settings().quality);
    this.storm = this.world.storm;
    this.storm.set(this.weather);
    this.mist.set(this.weather);
    this.devils.set(this.weather);
    // the weather may change as the mission goes on (as briefed only; night raids keep the night)
    this.lying = null;
    (this.fronts ||= new Fronts(this)).reset(wk === 'dusk' ? null : wk, theatre, cond === 'briefed' && wk !== 'night');
    this.world.treefx.attach(this);
    if (this.world.streets) this.world.streets.power.attach(this);
    for (const f of this.world.fires) this.effects.fireSource(f.x, f.y, f.z, f.size, f.smoke);
    // each mission's own state starts afresh
    this.civAt = {}; this.dangers = []; this.killcam.clear(); this.bigbreak.clear();
    for (const k of ['wave', 'waveI', 'waveT', 'waveList', 'pushed', 'lineAwake', 'halted', 'wps', 'wpI', 'site', 'trucks', 'road', 'timeLimit']) this[k] = undefined;
    // the bridges whole again before the mission sets its scene (it may start with one down)
    this.bridgefx.reset();
    this.sappers.reset();
    this.redMorale.reset();
    this.footTactics.reset();
    this.avlbs.reset();
    this.egress.reset();
    this.net.reset(this.mission.callsign); // the platoon's call sign, before its tanks are named
    // the fly-over's narration loads first of all (it's the first thing heard)
    { const n = narrationIds(key); prefetch([n.when, ...n.story]); }
    this.mission.setup(this);
    if (this.depots.length) {
      const m0 = this.mission.marks;
      this.mission = { ...this.mission, marks: (q) => [...(m0 ? m0(q) : []), ...q.depots.map((d) => d.mark())] };
    }
    this.fauna.reset();
    this.raptors.reset();
    this.snakes.reset(); this.frogs.reset(); this.critters.reset(); this.nightwings.reset(); this.songbirds.reset(); this.resupply.reset();
    this.horses.reset();
    this.traffic.reset(Math.ceil((this.mission.traffic ?? this.world.T.traffic ?? 0) * 1.6));
    if (!this.player) throw new Error('mission made no player');
    this.strays();
    this.wildlife();
    this.town.reset();
    this.townLife();
    const st = this.player.st;
    this.crew.crowsYaw = st.heading; this.crew.lastAimYaw = st.aimYaw;
    this.player.ammoStock = this.crew.stock;
    this.player.aiGuns = false; this.player.aiDrives = false;
    this.squad.reset();
    if (this.mission.holdFire) this.squad.weaponsFree = false;
    this.recon.set(this.mission.recon);
    this.support.reset(this.mission.support || false);
    this.flares.reset(this.night);
    this.smoke.reset();
    this.setStation(this.mission.station || 'gunner');
    freshLoops();
    play('engine_start', { vol: 0.8 });
    this.say(this.mission.brief.split('.')[0].toUpperCase() + '.', 'radio');
    // the fly-over over what lies ahead (flyover.js), once the mission's first step has set it all out
    this.flyover.on = null;
    this.introPending = settings().cinematics !== false && !this.mission.drill;
    const C = this.climate;
    if (C.temp <= -5) setTimeout(() => this.running && this.say(`CREW: ${C.temp}°C OUT THERE. KEEP MOVING OR THE ENGINE WILL FREEZE.${this.ice.thick > 0 ? ' THE RIVER AND THE LAKES ARE FROZEN, ' + Math.round(this.ice.thick * 100) + ' CM OF ICE.' : ''}`), 4000);
    else if (this.ice.thick > 0 && C.temp > -5) setTimeout(() => this.running && this.say(`CREW: THE RIVER AND THE LAKES HAVE FROZEN, ABOUT ${Math.round(this.ice.thick * 100)} CM OF ICE. DON'T TRUST IT.`), 4000);
    else if (C.temp >= 38) setTimeout(() => this.running && this.say(`CREW: ${C.temp}°C. WATCH THE ENGINE TEMPERATURE.`), 4000);
    else if (C.vis < 0.75) setTimeout(() => this.running && this.say(`CREW: ${C.hum}% HUMIDITY. THE AIR IS THICK, VISIBILITY IS DOWN.`), 4000);
  }

  setStation(s) {
    if (!STATIONS.includes(s)) return;
    const c = this.crew;
    c.station = s;
    document.getElementById('hud').dataset.station = s;
    if (s === 'squad') c.view = 'inside';
    c.lookYaw = 0; c.lookPitch = 0; c.orbitYaw = 0;
    // a station's guns start where its sight is pointing
    this.hud.station(s);
    play('ui_click', { vol: 0.5 });
  }

  // ---------------------------------------------------------------------------------------------
  // Who leads, and repairs

  /** Take over another tank of the platoon: the crew, the sights and the platoon's lead move to it,
   *  and the tank we leave carries on under its computer crew. */
  switchPlayer(u) {
    const old = this.player, c = this.crew;
    if (!u || u === old || !u.alive) return false;
    this.repair = null; this.fixers.stop(true);
    if (old) {
      old.aiDrives = true; old.aiGuns = true; old.holdFire = false;
      if (old.alive) old.ammoStock = { ...c.stock };
      old.ai.forced = null;
    }
    Object.assign(c.stock, u.ammoStock);
    u.ammoStock = c.stock;
    u.dest = null; u.ai.target = null; u.ai.forced = null;
    u.aiDrives = false; u.aiGuns = false;
    this.player = u;
    c.drv = 'stop'; c.drvSpeed = 0; c.designated = null;
    c.crowsYaw = u.st.heading; c.lastAimYaw = u.st.aimYaw; c.lookYaw = 0; c.lookPitch = 0; c.orbitYaw = 0;
    c.hurt = 0; c.shake = 0.3;
    this.camSnap = true;
    this.say(`NOW LEADING ${u.name}.`, 'radio');
    this.squad.buttons();
    return true;
  }

  /** The weather on the crews: morale drifts to what the day allows and sags with losses; and a
   *  damaged tank in great heat overheats, in hard cold freezes, and stalls until it has
   *  cooled or thawed (repairing helps, and so does keeping a cold one moving). */
  airAndCrews(dt) {
    const C = this.climate;
    if (!C || this.ended) return;
    this.morale += (this.moraleBase - this.morale) * Math.min(1, dt * 0.01);
    const band = this.morale < 0.3 ? 4 : this.morale < 0.45 ? 3 : this.morale < 0.62 ? 2 : 1;
    if (band > this.moraleSaid && band >= 3 && this.running) this.radioCall(band === 4 ? "CREW: WE CAN'T TAKE MUCH MORE OF THIS!" : 'CREW: MORALE IS LOW.', band === 4 ? 'vo_crew_morale_broken' : 'vo_crew_morale_low');
    this.moraleSaid = band;
    for (const u of this.squad.tanks()) {
      if (!u.alive) continue;
      const st = u.st, dmg = 1 - u.hp / u.maxHp;
      u.strain = u.strain || 0;
      if (st.stall > 0) {
        st.stall -= dt; u.strain = Math.max(0, u.strain - dt * 0.06);
        if (st.stall <= 0) { st.stall = 0; if (u === this.player) { this.radioCall('DRIVER: ENGINE IS BACK. WE ARE MOVING.', 'vo_engine_back'); play(C.temp <= -2 ? 'engine_start_cold' : 'engine_start', { vol: 0.7 }); } }
        continue;
      }
      const moving = Math.abs(st.speed) > 1;
      const hot = C.temp >= 33 ? (C.temp - 30) / 10 : 0, cold = C.temp <= -2 ? (-C.temp + 2) / 15 : 0;
      if (dmg < 0.35 || (!hot && !cold)) { u.strain = Math.max(0, u.strain - dt * 0.04); continue; }
      if (hot) u.strain += (moving ? 1 : -1.2) * hot * dmg * dt * 0.03;
      else u.strain += (moving ? -0.8 : 1) * cold * dmg * dt * 0.03;
      u.strain = Math.max(0, Math.min(1, u.strain));
      if (u.strain > 0.7 && !u.warned) {
        u.warned = true;
        const t = hot ? 'ENGINE TEMPERATURE IS CLIMBING. EASE OFF!' : 'THE OIL IS THICKENING. KEEP HER MOVING!';
        if (u === this.player) this.report(`DRIVER: ${t}`, hot ? 'vo_engine_warn_hot' : 'vo_engine_warn_cold'); else this.say(`${u.name}: ${hot ? 'ENGINE RUNNING HOT' : 'ENGINE ICING UP'}.`, 'radio');
      }
      if (u.strain < 0.4) u.warned = false;
      if (u.strain >= 1) {
        st.stall = hot ? 14 : 18; u.strain = 0.8; u.warned = false;
        if (u === this.player) this.report(hot ? 'DRIVER: ENGINE HAS OVERHEATED! SHUTTING DOWN TO COOL!' : 'DRIVER: THE ENGINE HAS FROZEN! TRYING TO RESTART!', hot ? 'vo_engine_overheated' : 'vo_engine_frozen');
        else this.say(`${u.name}: ${hot ? 'OVERHEATED' : 'FROZEN UP'}, STOPPED FOR A MINUTE.`, 'radio');
        play('engine_stall', { at: { x: st.x, y: st.y, z: st.z }, ref: 60, vol: 1 });
        this.effects.burn(u.model.turret, 6, 0.3);
      }
    }
  }

  /** Morale takes a knock (or a lift). */
  /** Our fire killed men who had surrendered: a war crime. */
  shotPow() {
    this.kills.pow = (this.kills.pow || 0) + 1;
    this.score -= 300; this.moraleHit(-0.05);
    if (this.time - (this.roeAt ?? -99) > 8) { this.roeAt = this.time; this.radioCall('CEASE FIRE! CEASE FIRE! THEY WERE SURRENDERING!', 'vo_check_fire_pow'); }
  }
  moraleHit(d) { this.morale = Math.max(0.1, Math.min(1, this.morale + d)); }

  /** The next tank of the platoon still fighting, after ours. */
  cycleLead() {
    const t = this.squad.tanks().filter((u) => u.alive), i = t.indexOf(this.player);
    if (t.length < 2 || i < 0) { this.say('NO OTHER TANK LEFT TO LEAD FROM.'); return; }
    this.switchPlayer(t[(i + 1) % t.length]);
  }

  /** Our tank is out and others are not: after a moment the platoon's nearest tank is ours. */
  succession() {
    const P = this.player;
    if (P.alive || this.ended || this.after || this.killcam.on || this.time - P.deadAt < (P.overturned ? 3.5 : 2.5)) return;
    const t = this.squad.tanks().filter((u) => u.alive);
    if (!t.length) return;
    t.sort((a, b) => Math.hypot(a.st.x - P.st.x, a.st.z - P.st.z) - Math.hypot(b.st.x - P.st.x, b.st.z - P.st.z));
    this.say(`${P.name} IS OUT. YOU HAVE ${t[0].name}.`, 'radio');
    this.switchPlayer(t[0]);
  }

  /** Whether the crew can do anything for the tank, and how far a field repair goes. */
  repairNeeds(P) {
    return { hull: P.hp < P.maxHp * REPAIR_CAP - 1, track: P.st.mobility < 1, turret: P.spec.turretRate < SPECS[P.kind].turretRate };
  }

  /** The order to repair: only while the tank is stopped and not under fire. */
  orderRepair() {
    const P = this.player, c = this.crew;
    if (this.repair) { this.repair = null; this.fixers.stop(); this.say('CREW: STOPPING THE REPAIRS.'); return; }
    if (!P.alive) return;
    const n = this.repairNeeds(P);
    if (!n.hull && !n.track && !n.turret) { this.say(P.hp >= P.maxHp - 1 ? 'CREW: NOTHING TO FIX.' : 'CREW: THAT IS AS GOOD AS WE CAN GET IT IN THE FIELD.'); return; }
    if (Math.abs(P.st.speed) > 0.8) { this.radioCall('DRIVER: WE HAVE TO STOP FIRST.', 'vo_crew_stop_first'); return; }
    if (this.time - this.hitAt < 5) { this.radioCall('CREW: NOT WHILE WE ARE UNDER FIRE!', 'vo_crew_under_fire'); return; }
    if (c.drv === 'squad') c.drv = 'stop';
    this.repair = { t: 0, unit: P };
    this.fixers.start(P);
    this.radioCall('CREW: ON IT. HOLD STILL.', 'vo_crew_on_it');
    this.squad.buttons();
  }

  stopRepair(text) {
    if (!this.repair) return;
    this.repair = null;
    this.fixers.stop(!text.includes('DONE'));
    this.say(text);
    this.squad.buttons();
  }

  repairs(dt) {
    const R = this.repair, P = this.player;
    if (!R) return;
    if (!P.alive || R.unit !== P) { this.repair = null; this.fixers.stop(true); return; }
    if (Math.abs(P.st.speed) > 1.2 || this.crew.drv === 'squad') { this.stopRepair('CREW: REPAIRS ABANDONED. WE ARE MOVING.'); return; }
    R.t += dt;
    P.strain = Math.max(0, (P.strain || 0) - dt * 0.08); // the crew sees to the engine too
    const n = this.repairNeeds(P);
    if (n.hull) P.hp = Math.min(P.maxHp * REPAIR_CAP, P.hp + P.maxHp * 0.02 * dt);
    if (n.track && R.t > 10) { P.st.mobility = 1; this.radioCall('DRIVER: THE TRACK IS BACK ON.', 'vo_crew_track_back'); }
    if (n.turret && R.t > 16) { P.spec = { ...P.spec, turretRate: SPECS[P.kind].turretRate }; this.radioCall('GUNNER: TURRET DRIVE IS WORKING.', 'vo_crew_turret_ok'); }
    const m = this.repairNeeds(P);
    if (!m.hull && !m.track && !m.turret) { this.repair = null; this.fixers.stop(); this.radioCall(`CREW: REPAIRS DONE. HULL AT ${Math.round(100 * P.hp / P.maxHp)}%.`, 'vo_crew_repairs_done'); this.squad.buttons(); }
    else if (Math.floor((R.t - dt) / 0.5) !== Math.floor(R.t / 0.5)) this.squad.buttons();
  }

  // ---------------------------------------------------------------------------------------------
  // The crew's words (spoken if recorded, always shown)

  say(text, sound) {
    this.msgs.push({ text, t: 0 });
    if (this.msgs.length > 4) this.msgs.shift();
    if (sound === 'radio') play('radio', { vol: 0.6 });
    else if (sound) play(sound, { vol: 0.9 });
  }
  voice(id) { this.say(VOICE[id] || id, id); }
  /** A crew report: shown now, spoken (if recorded, else the warning buzzer) once the line
   *  playing has finished, so it doesn't cut it off. */
  report(text, id) {
    this.msgs.push({ text, t: 0 });
    if (this.msgs.length > 4) this.msgs.shift();
    if (!hasRecording(id)) { play('warning', { vol: 0.9 }); return; }
    setTimeout(() => { if (this.running) play(id, { vol: 0.9 }); }, (voiceRemaining() + 0.1) * 1000);
  }
  /** The rest of the platoon on the radio: spoken once the line playing has finished, if
   *  recorded, else the squelch. */
  radioCall(text, id) { if (hasRecording(id)) this.report(text, id); else this.say(text, 'radio'); }
  /** A line on the intercom: spoken if it has a recording, else shown with no sound. */
  intercom(text, id) { if (hasRecording(id)) this.report(text, id); else this.say(text); }

  // ---------------------------------------------------------------------------------------------
  // The frame

  update(dt) {
    if (!this.running || this.paused) { this.render(); return; }
    if (this.killcam.on && this.killcam.on.manual) {
      // the battle waits while the replay is being watched with its controls (killcam.js)
      this.controls.takeEvents();
      this.killcam.tick(dt);
      if (this.killcam.on) { this.cameraUpdate(dt); this.hud.update(dt); this.render(); return; }
    }
    if (this.flyover.on) {
      // the battle waits while the bird flies
      this.controls.takeEvents();
      this.cameraUpdate(dt);
      this.hud.update(dt);
      this.render();
      return;
    }
    this.time += dt;
    this.footBudget = 4; // way-round searches for people on foot this frame (footpath.js)
    this.clock.hour = (this.clock.hour + dt / HOUR) % 24;
    this.fronts.update(dt);
    if ((this.clock.t -= dt) <= 0) this.daylight();
    const c = this.crew, P = this.player, st = P.st;
    const inp = this.controls.read(dt);
    for (const e of this.controls.takeEvents()) if (!this.after) this.event(e);

    if (P.alive && !this.after) this.crewStations(dt, inp);
    else if (P.alive) { P.aiDrives = true; P.aiGuns = true; P.holdFire = false; } // the crew carries on without us
    this.traffic.update(dt);
    this.horses.update(dt);
    this.net.update(dt);
    if (this.griefDue && this.time >= this.griefDue.t) { play('crowd_grief', { at: this.griefDue, ref: 30, vol: 0.85 }); this.griefDue = null; }
    this.egress.update(dt);
    this.town.update(dt);
    this.bridgefx.update(dt);
    this.sappers.update(dt);
    this.redMorale.update(dt);
    this.avlbs.update(dt);
    for (const d of this.depots) d.update(dt);
    this.fauna.update(dt);
    this.raptors.update(dt);
    this.snakes.update(dt);
    for (const u of this.units) { u.update(dt); if (u.flag) waveFlag(u, this.time); }
    for (const h of this.hinds) h.update(dt);
    this.footTactics.update(dt);
    for (const s of this.soldiers) s.update(dt);
    this.separate();
    for (const d of this.dogs) d.update(dt);
    for (const s of this.soldiers) if (s.shepherd && s.alive && (s.mode === 'idle' || s.mode === 'chat')) s.home = s.shepherd; // the herdsman moves with his herd
    this.gibs.update(dt);
    this.thrown.update(dt);
    this.bailouts.update(dt);
    this.casevac.update(dt);
    this.resupply.update(dt);
    this.scav.update(dt);
    this.lay(dt);
    if (this.phys) this.phys.update(dt, this.units);
    // a sandstorm: dust streaming past
    if (this.weather && this.weather.dust) {
      const cp = this.camera.position;
      if (Math.random() < 0.6 * this.weather.dust) {
        const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 50, x = cp.x + Math.cos(a) * r, z = cp.z + Math.sin(a) * r;
        this.effects.dust(x, groundHeight(x, z), z, -9, -5, 1.4);
      }
    }
    // the crackle of a fire close by
    if ((this.crackleT = (this.crackleT ?? 0) - dt) <= 0) {
      this.crackleT = 2 + Math.random() * 2;
      const cp = this.camera.position;
      for (const f of this.effects.sources) if ((f.x - cp.x) ** 2 + (f.z - cp.z) ** 2 < 900) { play('fire_crackle', { at: f, ref: 10, vol: 0.7 }); break; }
    }
    this.squad.update();
    this.support.update(dt);
    this.flares.update(dt);
    this.smoke.update(dt);
    this.mines.update();
    this.driveCalls.update(dt);
    this.wildfire.update(dt);
    this.blaze.update(dt);
    this.bombcam.update(dt);
    this.collisions(dt);
    this.combat.update(dt);
    this.updateTossed(dt);
    this.bigbreak.update(dt);
    // the loader
    if (c.loadT > 0 && P.alive && !this.resupply.crewOut) { // (no loading with the loader out fetching rounds)
      c.loadT -= dt;
      if (c.loadT <= 0) {
        c.loaded = c.next; c.stock[c.next]--; c.loadT = 0;
        if (!hasRecording('load')) play('load', { vol: 0.7 }); // the placeholder is only the breech closing
        // the loader calls the round: "HE up!" (a recording for the type, else the plain "Up!")
        const typed = `vo_up_${c.loaded}`;
        this.say(`${AMMO[c.loaded].name} UP!`, hasRecording(typed) ? typed : 'vo_up');
        // and warns when that round is running low (once, at three left), or has run out
        const left = c.stock[c.loaded], kind = c.loaded, name = AMMO[kind].name;
        if (left === 3 || left === 0) {
          setTimeout(() => {
            if (!this.running || !this.player.alive) return;
            const id = `vo_${kind}_${left === 3 ? 'low' : 'out'}`;
            this.say(left === 3 ? `${name} LOW: 3 LEFT` : `${name} OUT: LAST ROUND UP`, hasRecording(id) ? id : null);
          }, 2800);
        }
      }
    }
    P.reload = c.loaded ? 0 : Math.max(0.1, c.loadT);
    c.rangeAge += dt;
    c.shake = Math.max(0, c.shake - dt * 3);
    c.hurt = Math.max(0, c.hurt - dt);
    st.recoil = Math.max(0, (st.recoil || 0) - dt * 2.2);
    for (const m of this.msgs) m.t += dt;
    this.msgs = this.msgs.filter((m) => m.t < 4);
    this.succession();
    this.airAndCrews(dt);
    this.fixers.update(dt);
    this.ice.update(dt);
    this.recon.update(dt);
    if (c.station === 'squad') this.squad.buttons();
    this.repairs(dt);
    // the mission
    for (const a of this.ambushes || []) {
      if (a.sprung) continue;
      const P = this.player.st, live = a.units.filter((u) => u.alive);
      if (live.some((u) => Math.hypot((u.st ? u.st.x : u.x) - P.x, (u.st ? u.st.z : u.z) - P.z) < a.r) || live.length < a.units.length || live.some((u) => u.hp < u.maxHp)) {
        a.sprung = true;
        for (const u of live) u.holdFire = false;
        this.radioCall(a.call, a.id || null);
      }
    }
    const r = this.ended ? null : this.mission.update(this, dt);
    if (r) this.finish(r);
    this.killcam.record(dt);
    this.killcam.tick(dt);
    if (this.introPending) { this.introPending = false; this.flyover.begin(); }
    this.effects.drawTracers(this.combat.rounds, this.camera.position);
    this.effects.update(dt, this.camera.position);
    this.tracks.update(dt);
    this.prints.update(dt);
    this.precip.update(dt, this);
    if (this.storm) this.storm.update(dt, this);
    this.dustVeil.update(dt, this);
    this.mist.update(dt, this.camera.position);
    this.world.treefx.update(dt, this.camera.position);
    if (this.world.streets) this.world.streets.power.update(dt, this);
    this.leafFall.update(dt, this.camera.position, this.world);
    this.devils.update(dt, this);
    this.trains.update(dt);
    if (this.waves && this.waves.length) this.waves = stepWaves(this.waves, this.soldiers, this.time, (s, w, k) => s.model.visible && s.shock(w, k));
    this.cameraUpdate(dt);
    // sound
    const inside = c.view === 'inside' && c.station !== 'squad' && c.station !== 'loader';
    setListener(this.camera.position.x, this.camera.position.y, this.camera.position.z, inside);
    mixLoops({ running: P.alive && !(st.stall > 0), dmg: 1 - P.hp / P.maxHp, strain: P.strain || 0, rpm: st.rpm, speed: st.speed, yawRate: st.yawRate, accel: st.accel, surf: P.surf, mobility: st.mobility, alive: P.alive, dt, slew: st.turretSlew, inside, open: c.station === 'loader' || c.view === 'outside', rain: this.precip.level, snowy: this.weather && this.weather.snow ? 1 : 0 });
    mixOthers(otherEngines([...this.units, ...aircraft(this)], P, this.camera.position), inside);
    this.insects(dt, inside);
    this.hud.update(dt, inp);
    this.render();
  }

  event(e) {
    const c = this.crew, P = this.player;
    if (e === 'pause') { if (this.onPause) this.onPause(); return; }
    if (e.startsWith('st:')) { this.setStation(e.slice(3)); return; }
    if (!P.alive) return;
    switch (e) {
      case 'view': if (c.station !== 'squad') { c.view = c.view === 'inside' ? 'outside' : 'inside'; play('ui_click', { vol: 0.4 }); } break;
      case 'zoom': { const z = ZOOMS[c.station]; if (z) { c.zoom[c.station] = (c.zoom[c.station] + 1) % z.length; play('ui_click', { vol: 0.4 }); } break; }
      case 'thermal': stepThermal(c); play('ui_click', { vol: 0.4 }); break;
      case 'lase': this.lase(); break;
      case 'ammo': this.cycleAmmo(); break;
      case 'fire': if (c.station === 'gunner') this.gunnerFire(); break;
      case 'designate': this.designate(); break;
      case 'arty': this.support.call('arty'); break;
      case 'rkt': this.support.call('arty', this.support.bats[1] && this.support.bats[1].id); break;
      case 'screen': this.support.call('arty', undefined, undefined, 'smoke'); break;
      case 'flare': this.flares.call(); break;
      case 'smoke': this.smoke.call(); break;
      case 'air': this.support.pick(); play('ui_click', { vol: 0.4 }); break;
      case 'resupply': this.resupply.call(); break;
      case 'drv:fwd': this.driverStep(1); break;
      case 'drv:stop': c.drv = 'stop'; this.voice('vo_driver_stop'); break;
      case 'drv:back': this.driverStep(-1); break;
      default: if (e.startsWith('sq:')) this.squad.command(e.slice(3)); else if (e.startsWith('mp:')) this.squad.mapCmd(e.slice(3)); else if (e.startsWith('air:')) this.support.call('air', e.slice(4));
    }
  }

  /** The commander's MOVE (+1) and BACK (−1): a speed lever in 10% notches. From a stop, MOVE
   *  sets off at 30%, and each tap after adds 10%; BACK takes 10% off, stops the tank at the
   *  bottom, and from a stop backs up, faster with each tap (MOVE then eases the reverse off). */
  driverStep(d) {
    const c = this.crew;
    const was = c.drv === 'fwd' ? c.drvSpeed : c.drv === 'back' ? -c.drvSpeed : 0;
    let v = was === 0 ? d * 0.3 : Math.round((was + d * 0.1) * 10) / 10;
    if (was !== 0 && Math.sign(v) !== Math.sign(was)) v = 0; // passing through zero stops it first
    v = Math.max(-1, Math.min(1, v));
    const mode = v > 0 ? 'fwd' : v < 0 ? 'back' : 'stop';
    if (mode !== c.drv) this.voice(mode === 'fwd' ? 'vo_driver_move' : mode === 'back' ? 'vo_driver_back' : 'vo_driver_stop');
    else play('ui_click', { vol: 0.4 });
    c.drv = mode; c.drvSpeed = Math.abs(v);
  }

  // ---------------------------------------------------------------------------------------------
  // The crew at their stations

  crewStations(dt, inp) {
    const c = this.crew, P = this.player, st = P.st;
    const station = c.station;
    // --- driver ---
    if (station === 'driver') {
      P.aiDrives = false;
      P.input.throttle = -inp.sy;
      P.input.steer = inp.sx;
      P.input.brake = Math.abs(inp.sy) < 0.05 && Math.abs(st.speed) < 0.5;
      c.drv = 'stop'; // leaving the seat, the driver stops unless told otherwise
    } else if (c.drv === 'squad') {
      P.aiDrives = true;
    } else {
      P.aiDrives = false;
      c.drvTurn = inp.turn;
      P.input.steer = c.drvTurn;
      P.input.throttle = c.drv === 'fwd' ? c.drvSpeed : c.drv === 'back' ? -c.drvSpeed : 0;
      P.input.brake = c.drv === 'stop' && !c.drvTurn;
      // the driver keeps her off what would hurt her: steers round it, or stops (drivecalls.js)
      const own = this.driverAvoid.update(dt);
      if (own !== null) P.input.steer = own;
      if (c.drv === 'stop') { P.input.throttle = 0; P.input.brake = !c.drvTurn; }
    }
    // --- gunner ---
    const zoomG = ZOOMS.gunner[c.zoom.gunner];
    if (station === 'gunner') {
      P.aiGuns = false;
      const k = zoomG / 18;
      const rate = (v) => Math.sign(v) * (Math.abs(v) ** 2) * 0.7 * k + v * 0.08 * k;
      st.aimYaw -= rate(inp.sx) * dt + inp.lookDX * (zoomG * Math.PI / 180) * 0.9;
      st.aimPitch = clamp(st.aimPitch - rate(inp.sy) * 0.6 * dt - inp.lookDY * (zoomG * Math.PI / 180) * 0.6, -0.2, 0.36);
      if (inp.mg) this.fireMg(P, 'coax', dt);
      // with automatic fire control the laser follows the sight
      if (c.fcs === 'auto' && c.rangeAge > 0.35) this.lase(true);
    } else {
      // the computer gunner: designated targets, and anything when weapons are free
      P.aiGuns = !!(P.ai.forced && P.ai.forced.alive) || this.squad.weaponsFree;
      P.holdFire = !P.aiGuns;
      if (P.ai.forced && !P.ai.forced.alive) { P.ai.forced = null; this.voice('vo_target'); }
      if (P.aiGuns) { st.fcsElev = 0; st.fcsLead = 0; }
    }
    // the stabilizer's tracking rate, which the fire control leads with
    const yr = wrap(st.aimYaw - c.lastAimYaw) / Math.max(dt, 1e-3);
    c.trackRate += (yr - c.trackRate) * Math.min(1, dt * 4);
    c.lastAimYaw = st.aimYaw;
    // --- commander: the CROWS, stabilized in the world ---
    const turretWorld = st.heading + st.turretYaw;
    if (station === 'commander') {
      const z = ZOOMS.commander[c.zoom.commander], k = z / 32;
      const rate = (v) => Math.sign(v) * (Math.abs(v) ** 2) * 1.1 * k + v * 0.1 * k;
      c.crowsYaw -= rate(inp.sx) * dt + inp.lookDX * (z * Math.PI / 180) * 0.9;
      c.crowsPitch = clamp(c.crowsPitch - rate(inp.sy) * 0.6 * dt - inp.lookDY * (z * Math.PI / 180) * 0.6, -0.3, 1.0);
      if (inp.fire) this.fireMg(P, 'cal50', dt);
    } else {
      // stowed over the gun
      c.crowsYaw += wrap(turretWorld - c.crowsYaw) * Math.min(1, dt * 2);
      c.crowsPitch += (0 - c.crowsPitch) * Math.min(1, dt * 2);
    }
    const tilt = st.pitch * Math.cos(st.turretYaw) + st.roll * Math.sin(st.turretYaw);
    st.crowsYaw = wrap(c.crowsYaw - turretWorld);
    st.crowsPitch = c.crowsPitch - tilt;
    // --- loader: the M240 on its skate mount (relative to the turret, within its arc) ---
    if (station === 'loader') {
      const rate = (v) => Math.sign(v) * (Math.abs(v) ** 2) * 1.6 + v * 0.2;
      c.loaderYaw = clamp(c.loaderYaw - rate(inp.sx) * dt - inp.lookDX * 1.0, -0.6, 2.2);
      c.loaderPitch = clamp(c.loaderPitch - rate(inp.sy) * 0.6 * dt - inp.lookDY * 0.7, -0.25, 0.8);
      if (inp.fire) this.fireMg(P, 'loader', dt);
    }
    st.loaderYaw = c.loaderYaw; st.loaderPitch = c.loaderPitch;
    // --- free look (driver and outside views) ---
    if ((station === 'driver' && c.view === 'inside') || c.view === 'outside') {
      if (c.view === 'outside') {
        c.orbitYaw -= inp.lookDX * 3; c.orbitPitch = clamp(c.orbitPitch + inp.lookDY * 1.5, 0.02, 1.2);
        if (!inp.looking) c.orbitYaw *= Math.exp(-dt * 0.6);
      } else {
        c.lookYaw = clamp(c.lookYaw - inp.lookDX * 2, -1.4, 1.4); c.lookPitch = clamp(c.lookPitch - inp.lookDY, -0.4, 0.5);
        if (!inp.looking) { c.lookYaw *= Math.exp(-dt * 2); c.lookPitch *= Math.exp(-dt * 2); }
      }
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Fire control

  /** What the sight's line hits: range in metres (0: nothing within 5 km). */
  rangeAlong(o, d) {
    let t, hit = 0;
    for (let s = 4; s < 5000; s += Math.max(4, s * 0.01)) {
      if (o.y + d.y * s < groundHeight(o.x + d.x * s, o.z + d.z * s)) {
        let lo = s - Math.max(4, s * 0.01), hi = s;
        for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (o.y + d.y * m < groundHeight(o.x + d.x * m, o.z + d.z * m)) hi = m; else lo = m; }
        hit = hi; break;
      }
    }
    const far = hit || 5000;
    const b = { x: o.x + d.x * far, y: o.y + d.y * far, z: o.z + d.z * far };
    const h = this.combat.trace({ owner: this.player, side: 'blue', ammo: AMMO.sabot }, o, b);
    if (h && h.kind !== 'ground') t = h.t * far;
    else t = hit;
    return { range: t, target: h && h.kind === 'vehicle' ? h.unit : null };
  }

  sightRay() {
    const st = this.player.st;
    const e = this.player.model.gunnerEye;
    e.updateWorldMatrix(true, false);
    const o = new THREE.Vector3().setFromMatrixPosition(e.matrixWorld);
    const d = new THREE.Vector3(Math.sin(st.aimYaw) * Math.cos(st.aimPitch), Math.sin(st.aimPitch), Math.cos(st.aimYaw) * Math.cos(st.aimPitch));
    return { o, d };
  }

  lase(quiet = false) {
    const c = this.crew, st = this.player.st;
    const { o, d } = this.sightRay();
    const r = this.rangeAlong(o, d);
    c.rangeAge = 0;
    if (!quiet) play('laser', { vol: 0.5 });
    if (!r.range) { c.range = 0; st.fcsElev = 0; st.fcsLead = 0; return; }
    c.range = Math.round(r.range);
    this.applyFcs();
  }

  /** Superelevation for the range and the round, and lead from how fast the sight is tracking. */
  applyFcs() {
    const c = this.crew, st = this.player.st;
    if (!c.range) return;
    const a = AMMO[c.loaded || c.next];
    st.fcsElev = superElevation(a, c.range);
    const tof = flightTime(a, c.range);
    st.fcsLead = clamp(c.trackRate * tof, -0.05, 0.05);
  }

  cycleAmmo() {
    const c = this.crew;
    const order = ['sabot', 'heat', 'he'];
    for (let k = 1; k <= 3; k++) {
      const n = order[(order.indexOf(c.next) + k) % 3];
      if (c.stock[n] > 0) { c.next = n; break; }
    }
    // the loader swaps the round in the breech for the new choice
    if (c.loaded && c.loaded !== c.next) { c.stock[c.loaded]++; c.loaded = null; c.loadT = 4; play('breech_open', { vol: 0.6 }); this.loadSound(4); }
    else if (!c.loaded && c.loadT > 0) c.loadT = Math.max(c.loadT, 3);
    play('ui_click', { vol: 0.5 });
    this.say(`${AMMO[c.next].name} INDEXED`);
  }

  gunnerFire() {
    const c = this.crew;
    if (!c.loaded) { play('ui_click', { vol: 0.3, rate: 0.6 }); return; }
    if (c.fcs === 'auto') this.lase(true);
    this.fireGun(this.player, c.loaded);
  }

  designate() {
    const c = this.crew, P = this.player;
    // hunter-killer: the gun slews onto the commander's line of sight
    P.st.aimYaw = c.crowsYaw; P.st.aimPitch = c.crowsPitch;
    const e = P.model.crowsEye; e.updateWorldMatrix(true, false);
    const o = new THREE.Vector3().setFromMatrixPosition(e.matrixWorld);
    const d = new THREE.Vector3(Math.sin(c.crowsYaw) * Math.cos(c.crowsPitch), Math.sin(c.crowsPitch), Math.cos(c.crowsYaw) * Math.cos(c.crowsPitch));
    let best = null, ba = 0.035;
    for (const u of [...this.units, ...this.soldiers]) {
      if (!u.alive || u.side === 'blue' || u.civ) continue;
      const x = u.st ? u.st.x : u.x, y = u.st ? u.st.y + 1.4 : u.y + 1, z = u.st ? u.st.z : u.z;
      this.v.set(x - o.x, y - o.y, z - o.z);
      const dist = this.v.length();
      const ang = Math.acos(clamp(this.v.dot(d) / dist, -1, 1));
      if (ang < ba && P.canSee(x, y, z)) { best = u; ba = ang; }
    }
    play('ui_click', { vol: 0.6 });
    if (best) {
      P.ai.forced = best; P.ai.target = best;
      c.designated = best;
      const tank = best.kind === 'enemyTank', pc = best.kind === 'ifv' || best.kind === 'truck';
      if (best.st) { this.crew.next = tank ? 'sabot' : 'heat'; }
      // the fire command: "Gunner, sabot, tank!", "Gunner, HEAT, PC!", "Gunner, coax, troops!"
      // (each if recorded), else "Fire!"
      const cmd = tank ? 'vo_gunner_sabot' : pc ? 'vo_gunner_heat_pc' : !best.st ? 'vo_gunner_coax_troops' : 'vo_fire';
      this.voice(cmd === 'vo_gunner_sabot' || hasRecording(cmd) ? cmd : 'vo_fire');
      // and where he is, as the commander calls it: bearing (compass, 0 north, clockwise), range in metres, elevation (the target's height above the datum, metres)
      const bx = best.st ? best.st.x : best.x, by = best.st ? best.st.y : best.y, bz = best.st ? best.st.z : best.z;
      const brg = Math.round(((Math.atan2(-(bx - P.st.x), bz - P.st.z) * 180 / Math.PI) + 360) % 360) % 360;
      const rng = Math.round(Math.hypot(bx - P.st.x, bz - P.st.z) / 5) * 5;
      this.say(`GUNNER, ${tank ? 'TANK' : pc ? (best.kind === 'ifv' ? 'PC' : 'TRUCK') : 'TROOPS'}. BEARING ${String(brg).padStart(3, '0')}, RANGE ${rng}, ELEVATION ${Math.round(by)}.`);
      // the gunner answers when the commander has finished, and fires a moment into his answer
      const answer = Math.max(1.1, voiceRemaining() + 0.15);
      P.ai.fireDelay = answer + 1.2;
      setTimeout(() => { if (this.running && P.alive) this.voice('vo_identified'); }, answer * 1000);
    } else this.voice('vo_no_target');
  }

  // ---------------------------------------------------------------------------------------------
  // Weapons

  /** The commander calling out fire at us, on the intercom: what it is, then which way, to the
   *  nearest 5° ("Hind! Bearing zero-four-five!"), from the recorded word for the target and the
   *  recorded bearing, one straight after the other. Without a recording of the word it's
   *  "Contact front!" before the bearing. Once in 45 s, or 12 s for a new kind of target; never
   *  over the crew talking, or for fire far away. type: a key of TARGET_WORDS, or null. */
  callContact(type, x, z) {
    const P = this.player && this.player.alive && this.player.st;
    if (!P || Math.hypot(x - P.x, z - P.z) > 2200) return;
    const since = this.time - (this.contactAt ?? -1e9);
    if (!(since > 45 || since < 0 || (type && type !== this.contactType && since > 12))) return;
    if (voiceRemaining() >= 0.3) return;
    this.contactAt = this.time; this.contactType = type;
    const id = bearingId(((-Math.atan2(x - P.x, z - P.z) * 180 / Math.PI) % 360 + 360) % 360);
    const tid = type && targetId(type), word = type ? `${TARGET_WORDS[type][0]}, ` : '';
    const text = `${word}BEARING ${id.slice(-3)}!`;
    if (tid && hasRecording(tid)) {
      this.say(text, tid);
      if (hasRecording(id)) play(id, { vol: 0.9, chain: true });
      return;
    }
    this.voice('vo_contact');
    setTimeout(() => { if (this.running) this.say(text, hasRecording(id) ? id : null); }, (voiceRemaining() + 0.15) * 1000);
  }

  /** Fire a vehicle's main gun (or one round of its burst weapon). */
  fireGun(u, key) {
    const c = this.crew;
    const mine = u === this.player;
    // an enemy gun opening up: "Armor! Bearing two-seven-five!"
    if (u.side === 'red' && u.st) this.callContact(u.kind === 'enemyTank' ? 'armor' : u.kind === 'ifv' ? 'pc' : u.kind === 'truck' ? 'technical' : null, u.st.x, u.st.z);
    if (mine) {
      if (!c.loaded) return false;
      if (this.repair) this.stopRepair('CREW: REPAIRS STOPPED. FIRING.');
      key = c.loaded;
      c.loaded = null;
      if (c.stock[c.next] <= 0) { for (const k of ['sabot', 'heat', 'he']) if (c.stock[k] > 0) { c.next = k; break; } }
      if (c.stock[c.next] > 0) { c.loadT = 5.2 * (this.difficulty === 'easy' ? 0.7 : 1) * moraleSlack(this.morale); this.loadSound(c.loadT); }
      this.shots++;
      c.shake = 1;
      // the gunner names the round when there's a recording for it ("Sabot, on the way!")
      const typed = `vo_on_the_way_${key}`;
      this.say(`${AMMO[key].name}, ON THE WAY!`, hasRecording(typed) ? typed : 'vo_on_the_way');
      setTimeout(() => play('breech_open', { vol: 0.6 }), 450);
    }
    const a = AMMO[key];
    const { p, d } = u.muzzle();
    const big = a.size >= 85;
    // a technical's gun: this round's error off the mark, and the gun's own shake (units.js techGun)
    const off = u.shotOff;
    if (off) {
      const c = Math.cos(off.y), s = Math.sin(off.y), x = d.x * c + d.z * s, z = -d.x * s + d.z * c;
      d.set(x, d.y + off.p, z).normalize();
    }
    // a wingman opening up (main gun or coax) calls it on the platoon radio, and his target is marked
    if (!mine && u.side === 'blue' && this.squad && u.ai && u.ai.target && this.squad.members.includes(u)) this.squad.engaging(u, u.ai.target);
    const spread = off ? off.spread : (big ? (mine ? 0.00012 : 0.0003) : 0.002) + (big ? u.gunBent || 0 : 0); // a tube knocked out of true throws wide
    const r = this.combat.fire(u, key, p, d, spread);
    if (mine) r.counts = true;
    if (big) {
      this.effects.mainGunBlast(p, d, groundHeight(p.x, p.z));
      u.st.recoil = 1;
      // the whole tank jolts and the hull rocks back on its suspension from the recoil
      u.st.shake = 1;
      u.st.pitchVel -= 0.7 * Math.cos(u.st.turretYaw);
      u.st.rollVel -= 0.7 * Math.sin(u.st.turretYaw);
      if (mine) this.vibrate([70, 30, 45]);
      else this.nearby(p, 80, 25);
      // the muzzle blast knocks down anyone standing in front of the gun
      this.shockwave({ x: p.x + d.x * 5, y: p.y + d.y * 5 - 1, z: p.z + d.z * 5 }, 7, 0, u);
      const inside = mine && this.crew.view === 'inside' && this.crew.station !== 'loader' && this.crew.station !== 'squad';
      if (inside) play('main_gun_interior', { vol: 1 });
      else play(u.kind === 'abrams' ? (mine ? 'main_gun' : 'main_gun_distant') : 'enemy_cannon', { at: p, ref: mine ? 1000 : 60, near: mine });
    } else if (key === 'spg9') {
      // the recoilless rifle: a flash, and its back-blast kicking up the dust behind the truck
      this.effects.smallFlash(p, d);
      for (let i = 0; i < 8; i++) this.effects.dust(p.x - d.x * 3, groundHeight(p.x, p.z), p.z - d.z * 3, -d.x * 6 + (Math.random() - 0.5) * 3, -d.z * 6 + (Math.random() - 0.5) * 3, 0.9);
      play('rpg_launch', { at: p, ref: 50 });
      this.nearby(p, 40, 20);
    } else {
      this.effects.smallFlash(p, d);
      play(key === 'e23' ? 'zu23_shot' : u.kind === 'ifv' ? 'autocannon' : 'enemy_mg', { at: p, ref: 50, vol: 0.8 });
    }
    return true;
  }

  /** The loader at work, heard through the turret: a recording of the whole drill (the round out of
   *  the rack, rammed home, the breech slamming shut), timed so it ends as the round is up. */
  loadSound(t) {
    if (!hasRecording('load')) return;
    clearTimeout(this.loadTimer);
    const dur = 5.1, rate = Math.min(1.4, Math.max(1, dur / t)), wait = Math.max(0, t - dur / rate);
    this.loadTimer = setTimeout(() => { if (this.running && !this.paused && this.crew.loadT > 0) play('load', { vol: 0.7, rate }); }, wait * 1000);
  }

  /** Machine guns at their rate of fire: 'coax', 'cal50' (CROWS) or 'loader'. */
  fireMg(u, which, dt) {
    u.mgAcc ||= {};
    const key = which === 'cal50' ? 'cal50' : 'mg762';
    const a = AMMO[key];
    const mine = u === this.player;
    const stockKey = which === 'cal50' ? 'cal50' : which === 'coax' ? 'coax' : 'm240';
    u.mgAcc[which] = (u.mgAcc[which] || 0) + dt * a.rof;
    u.mgN ||= 0;
    while (u.mgAcc[which] >= 1) {
      u.mgAcc[which] -= 1;
      if (mine) { if (this.crew[stockKey] <= 0) return; this.crew[stockKey]--; }
      const m = u.model;
      const anc = which === 'cal50' ? m.crowsMuzzle : which === 'loader' ? m.loaderMuzzle : m.coax;
      anc.updateWorldMatrix(true, false);
      const p = new THREE.Vector3().setFromMatrixPosition(anc.matrixWorld);
      const d = new THREE.Vector3(0, 0, 1).transformDirection(anc.matrixWorld);
      if (which === 'coax') {
        // the coax is boresighted with the main gun: it shoots where the gun points, with its own drop
        const gw = gunWorld(u.st);
        const range = mine && this.crew.range ? this.crew.range : 600;
        const pitch = gw.pitch - (u.st.fcsElev || 0) + superElevation(a, range);
        d.set(Math.sin(gw.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(gw.yaw) * Math.cos(pitch));
      }
      u.mgN++;
      this.combat.fire(u, key, p, d, which === 'loader' ? 0.004 : 0.0025, u.mgN % 4 === 0);
      if (u.mgN % 2 === 0) this.effects.smallFlash(p, d);
      if (mine) { u.st.shake = Math.max(u.st.shake || 0, which === 'cal50' ? 0.3 : 0.18); if (u.mgN % 3 === 0) this.vibrate(12); }
      const where = mine ? { vol: 0.55 } : { at: p, ref: 40, vol: 0.6 };
      const burst = which === 'cal50' ? 'm2_burst' : 'm240_burst';
      if (hasRecording(burst)) {
        // recorded bursts, one after another while the trigger is held (the slower M2's further
        // apart); a released trigger lets the last one ring out with its echo, and a new press
        // starts a burst at once
        u.mgSound ||= {};
        const s = u.mgSound[which] ||= { next: 0, last: -1 };
        if (this.time - s.last > 0.12 || this.time >= s.next) {
          play(burst, where);
          s.next = this.time + (which === 'cal50' ? 0.5 : 0.4) + Math.random() * 0.08;
        }
        s.last = this.time;
      } else play(which === 'cal50' ? 'm2_shot' : 'm240_shot', where);
      if (mine && u.mgN % 20 === 0) play('brass', { vol: 0.3 });
    }
  }

  fireRpg(s, t) {
    // (the gunner's aim: marksman.js RPG) the sight set for his guess at the range, a lead by eye
    // for the rocket's flight at that range, an allowance (or none) for the wind, and his hold
    const p = new THREE.Vector3(s.ex, s.ey - 0.05, s.ez), st = t.st, A = AMMO.rpg;
    const slack = (s.side === 'red' ? aimSlack(this.difficulty) : 1) * (this.night && !(this.flares && this.flares.lit(st.x, st.z)) ? 1.3 : 1);
    const d = Math.hypot(st.x - s.x, st.z - s.z), guess = rpgRangeGuess(d, slack, gaussN());
    const elev = superElevation(A, guess), tof = flyTo(A, elev, guess).time, lf = rpgLeadFactor(slack, gaussN()) * tof;
    const sp = st.speed || 0, tx = st.x + Math.sin(st.heading || 0) * sp * lf, ty = st.y + 1.3, tz = st.z + Math.cos(st.heading || 0) * sp * lf;
    let yaw = Math.atan2(tx - s.x, tz - s.z);
    const w = (this.weather && this.weather.wind) || [0, 0], cross = w[0] * Math.cos(yaw) - w[1] * Math.sin(yaw);
    const lay = rpgLaySd(slack, s.supp, !!s.wound);
    yaw += rpgWindYaw(cross, Math.min(1, Math.max(0, RPG.windKnow + gaussN() * 0.35))) + gaussN() * lay;
    const pitch = Math.atan2(ty - p.y, Math.hypot(tx - s.x, tz - s.z)) + elev + gaussN() * lay * 0.8;
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    this.combat.fire({ side: s.side, st: null }, 'rpg', p, dir, RPG.spread);
    if (s.side === 'red') this.callContact('rpg', s.x, s.z);
    this.effects.smallFlash(p, dir);
    for (let i = 0; i < 6; i++) this.effects.dust(s.x - dir.x * 2, s.y, s.z - dir.z * 2, -dir.x * 4, -dir.z * 4, 0.7);
    play('rpg_launch', { at: p, ref: 40 });
  }

  /** A rifle's shot, or (mg) one of a machine gun's burst: every fourth a tracer. */
  fireRifle(s, t, spread = 0.01, mg = false) {
    if (s.side === 'red') spread *= Math.sqrt(aimSlack(this.difficulty)); // (marksman.js; a man's aim is more his own)
    const p = new THREE.Vector3(s.ex + Math.sin(s.heading) * 0.6, s.ey - 0.1, s.ez + Math.cos(s.heading) * 0.6);
    const dir = new THREE.Vector3(t.st.x - p.x, t.st.y + 1.5 - p.y, t.st.z - p.z).normalize();
    const tracer = mg && (s.burst % 4 === 0);
    this.combat.fire({ side: s.side, st: null }, mg ? 'pk' : 'rifle', p, dir, spread, tracer);
    if (s.side === 'red' && t === this.player) this.callContact(mg ? 'mg' : 'troops', s.x, s.z);
    play('rifle', { at: p, ref: mg ? 40 : 30, vol: mg ? 0.6 : 0.5 });
  }

  // ---------------------------------------------------------------------------------------------
  // Damage

  /** Buzz the phone (Android), if vibration is on. */
  vibrate(pattern) {
    if (settings().haptics && navigator.vibrate) { try { navigator.vibrate(pattern); } catch { /* not allowed */ } }
  }

  /** A blast near the player's tank is felt through the hull. */
  nearby(p, range, ms) {
    const st = this.player && this.player.st;
    if (!st) return;
    const d = Math.hypot(p.x - st.x, p.z - st.z);
    if (d < range) {
      const k = 1 - d / range;
      this.crew.shake = Math.max(this.crew.shake, k * 0.8);
      st.shake = Math.max(st.shake || 0, k * 0.5);
      this.vibrate(Math.round(ms * k) + 10);
    }
  }

  damageUnit(u, dmg, by, info) {
    if (!u.alive) return;
    if (u === this.player) dmg *= this.assistDmg;
    if (u.side === 'blue' && u !== this.player) dmg *= 0.7;
    u.hp -= dmg;
    if (by) u.lastHitBy = by;
    if (dmg > 2) u.hitT = this.time;
    if (dmg > 2 && u.gunnerHit) u.gunnerHit(dmg); // (a technical's gunner, stood up in the open)
    // a wingman hit but still going says so
    if (u.side === 'blue' && u !== this.player && u.kind === 'abrams' && u.hp > 0 && dmg > 2 && this.time - (u.hitSaid ?? -99) > 40) { u.hitSaid = this.time; this.net.wing(u, 'damaged', { drop: true }); }
    if (by === this.player) this.hits++;
    if (u === this.player && dmg > 2) {
      const c = this.crew;
      this.hitAt = this.time;
      this.stopRepair('CREW: WE ARE HIT! REPAIRS ABANDONED!');
      c.hurt = Math.min(1, dmg / 120); c.shake = Math.max(c.shake, Math.min(1.2, dmg / 100));
      u.st.shake = Math.max(u.st.shake || 0, Math.min(1, dmg / 60));
      this.vibrate(dmg > 40 ? [160, 40, 90] : 40);
      if (dmg > 40) {
        this.voice('vo_hit');
        play('hit_armor', { vol: 1 });
        // something inside may break
        if (info.through && Math.random() < 0.5) {
          if (Math.random() < 0.5 && u.st.mobility > 0.5) { u.st.mobility = 0.45; this.report('DRIVER: TRACK DAMAGED!', 'vo_track_damaged'); }
          else if (u.spec.turretRate > 0.4) { u.spec = { ...u.spec, turretRate: 0.3 }; this.report('GUNNER: TURRET DRIVE DAMAGED!', 'vo_turret_damaged'); }
        }
      } else if (dmg > 2 && info.ammo.size >= 85) play('ricochet', { vol: 0.8 });
    }
    // a real blow knocks pieces off: skirts, stowage, lights, hatches, a truck's doors and bed sides
    if (dmg > 3) this.breakVehicle(u, info && info.p ? info.p : new THREE.Vector3(u.st.x, u.st.y + 1.2, u.st.z), dmg);
    if (u.hp <= 0) this.destroy(u, by, info);
  }

  /** The gun tube or the turret bustle (part) strikes building b at P, moving at v m/s
   *  (turretclash.js): the wall is knocked in, the tank takes its share. */
  turretStrike(u, b, pt, part, v) {
    const P = new THREE.Vector3(pt.x, pt.y, pt.z), gun = part === 'gun', k = Math.min(1, v / 4);
    const mine = u === this.player;
    // the building: a 60-tonne turret swinging round is a battering ram; the tube punches holes
    const dmg = (gun ? 7 : 12) * v;
    if (b.alive) this.damageBuilding(b, dmg, P, v > 1.2 ? (gun ? 0.35 : 0.6) * k : 0);
    else if (b.house && this.phys) {
      // a house already in its parts: the blow knocks the bricks round it loose
      this.phys.blast(P, 0.5 + 0.5 * k, 2 + 4 * k);
      b.hp -= dmg;
      if (b.hp <= 0) this.houseDown(b, P);
    }
    this.chips(P, new THREE.Color(b.color || '#b0a590'), 3 + Math.round(5 * k), 0.08 + 0.1 * k, 3 + v);
    this.effects.dust(P.x, P.y, P.z, 0, 0, 1 + k);
    if (v > 1) this.effects.sparks(P, { x: 0, y: 1, z: 0 }, 3 + Math.round(4 * k));
    play('turret_strike', { at: P, ref: 30, vol: 0.4 + 0.6 * k });
    // the tank: a scrape never kills it, but it costs
    u.hp = Math.max(1, u.hp - (gun ? 0.6 : 1.2) * v);
    if (mine) { this.crew.shake = Math.max(this.crew.shake, 0.25 + 0.4 * k); u.st.shake = Math.max(u.st.shake || 0, 0.3 * k); }
    const now = this.time;
    const tell = (text, id) => { if (mine && now - (this.clashSaid || -99) > 5) { this.clashSaid = now; this.report(text, id); } };
    if (gun) {
      // the tube knocked out of true: the rounds go wide until it's seen to at a supply point
      const was = u.gunBent || 0;
      u.gunBent = Math.min(0.0016, was + 0.00012 * v);
      if (u.gunBent >= 0.0006 && was < 0.0006) tell('GUNNER: THE GUN HIT THE WALL! TUBE IS OUT OF TRUE!', 'vo_gun_struck');
      else tell('DRIVER: WATCH THE GUN!', 'vo_watch_gun');
    } else {
      // stowage torn off the rack; a hard knock strains the turret drive
      this.breakVehicle(u, P, 6 + 8 * v);
      if (v > 2.5 && Math.random() < 0.35 && u.spec.turretRate > 0.4) { u.spec = { ...u.spec, turretRate: 0.3 }; tell('GUNNER: TURRET DRIVE DAMAGED!', 'vo_turret_damaged'); }
      else tell('LOADER: BUSTLE HIT THE WALL!', 'vo_bustle_hit');
    }
  }

  /** Something the turret can't knock aside (a vehicle, a boulder, a tree, a pole: turretclash.js)
   *  stops it: a clunk through the hull, and the gunner says so. */
  turretStop(u, what, pt) {
    const P = new THREE.Vector3(pt.x, pt.y, pt.z);
    play('turret_strike', { at: P, ref: 25, vol: 0.35 });
    if (u !== this.player) return;
    this.crew.shake = Math.max(this.crew.shake, 0.2);
    if (this.time - (this.clashSaid || -99) > 5) { this.clashSaid = this.time; this.report(`GUNNER: TRAVERSE BLOCKED. ${what === 'VEHICLE' ? 'WE\'RE FOULED ON A VEHICLE' : `${what} IN THE WAY`}!`, 'vo_traverse_blocked'); }
  }

  /** The commander sees the turret about to swing the gun (or the bustle) into something. */
  turretWarn(u, what, side, part) {
    if (u !== this.player) return;
    this.report(`COMMANDER: GUNNER, HOLD TRAVERSE! ${part === 'gun' ? 'GUN TUBE' : 'BUSTLE'} WILL HIT THE ${what}, ${side}!`, 'vo_hold_traverse');
  }

  /** Knock pieces off a vehicle near the world point P: more of them the harder the blow against
   *  what the vehicle is made of; `more` adds some for a kill's explosion. */
  breakVehicle(u, P, dmg, more = 0) {
    const k = Math.min(1, dmg / u.maxHp);
    if (!more && Math.random() > Math.min(1, 0.2 + k * 5)) return;
    const n = Math.min(8, 1 + Math.floor(k * 7) + more);
    let got = 0;
    for (let i = 0; i < n; i++) {
      const piece = knockOff(u.model, P, 1.6 + k * 5 + more * 0.8, this.world.scene, this.tossed, 1 + k * 3);
      if (!piece) break;
      got++;
      if (i < 2) this.effects.sparks(piece.obj.position, { x: 0, y: 1, z: 0 }, 6);
    }
    if (got) {
      this.effects.puffAt(P.x, P.y, P.z, 1.2);
      play('part_break', { at: P, ref: 40, vol: 0.7 + k });
    }
    tidy(this.tossed, this.world.scene);
  }

  /** A vehicle rolled over (vehicle.js): out of action, its crew climbing out; no score to anyone. */
  overturned(u) {
    if (!u.alive) return;
    u.alive = false; u.overturned = true; u.wreckHittable = true; u.deadAt = this.time;
    u.st.mobility = 0;
    if (this.crew.designated === u) this.crew.designated = null;
    if (u === this.player) { this.report("WE'RE GOING OVER! HOLD ON!", 'vo_rollover'); return; }
    if (u.side === 'civ' && this.traffic) { this.traffic.crashOut(u, null, true); return; }
    if (u.side === 'blue') this.net.wing(u, 'rolled', { old: 'vo_wing_hit', ttl: 12 });
  }

  destroy(u, by, info = {}) {
    u.alive = false; u.hp = 0; u.wreckHittable = true; u.deadAt = this.time;
    u.model.wreck();
    const p = u.model.turret.getWorldPosition(new THREE.Vector3());
    // how it dies (wrecks.js): what hit it and where decide between a catastrophic blast, an
    // ammunition blow-out, a fire that burns it out, or a kill that only leaves it smoking
    const kind = u.killKind = killKind(u, info);
    const F = killFx(kind, u.kind === 'enemyTank' || u.kind === 'abrams' || u.kind === 'ifv');
    u.burnFor = F.fire;
    if (kind !== 'knocked') this.wildfire.near(u.st.x, u.st.z, kind === 'catastrophic' ? 14 : 9); // a burning wreck sets the scrub round it alight
    this.nearby(p, kind === 'catastrophic' ? 250 : 150, kind === 'catastrophic' ? 160 : 90);
    this.shockwave(p, kind === 'catastrophic' ? 14 : kind === 'knocked' ? 7 : 11, kind === 'catastrophic' ? 180 : kind === 'knocked' ? 40 : 120, by); // the infantry round it
    play(kind === 'knocked' ? 'explosion_small' : 'explosion_big', { at: p, ref: 80 });
    u.st.mobility = 0;
    wreckFx(this, u, kind, p);
    tidy(this.tossed, this.world.scene);
    const cooked = kind === 'catastrophic';
    this.bailouts.start(u, { cooked, by }); // whoever lived through it comes out of the hatches
    if (u.side === 'civ') {
      // a civilian vehicle: shooting it is a crime, and a tanker of fuel goes up
      if (u.civ.variant === 'tanker') { this.effects.explosion(p, 2.2, { smoulder: 90 }); this.effects.burn(u.model.hull, 240, 1.9, 400); this.shockwave(p, 16, 200, by); }
      // a bike's rider (and passenger) thrown off
      if (u.model.rider && u.model.rider.visible) { u.model.rider.visible = false; this.thrownOff(u, by); }
      // nobody in a parked car: shooting it up is damage to property, not a casualty
      if (u.parked) { if (by && by.side === 'blue') this.score -= 40; return; }
      // whoever lived through it climbs out, most of them hurt
      if (this.traffic) this.traffic.crashOut(u, by);
      if (by && by.side === 'blue') {
        this.kills.civilian = (this.kills.civilian || 0) + 1;
        this.score -= 200;
        if (this.time - (this.roeAt ?? -99) > 8) { this.roeAt = this.time; this.radioCall(u.kind === 'humvee' ? 'FRIENDLY VEHICLE DESTROYED! CHECK FIRE!' : 'CIVILIAN VEHICLE DESTROYED! CHECK FIRE!', u.kind === 'humvee' ? 'vo_roe_friendly_vehicle' : 'vo_roe_civ_vehicle'); }
      }
      return;
    }
    if (u.side === 'pow') { if (by && by.side === 'blue') this.shotPow(); return; } // they had given up
    if (u === this.player) {
      this.report('THE TANK IS KNOCKED OUT! BAIL OUT!', 'vo_knocked_out');
      // the last seconds again, from whoever did it, then a pass round the wreck (killcam.js)
      if (settings().cinematics !== false && this.killcam.start(by, info.from)) { setDuck(0.45, 0.6); play('killcam_rewind', { vol: 1.6 }); this.killcam.on.then = () => setDuck(1, 1); }
      return;
    }
    if (u.side === 'red') {
      this.redMorale.loss(u);
      if (u.kind === 'hind') this.radioCall('HIND DOWN! SPLASH ONE!', 'vo_hind_down');
      this.kills[u.kind] = (this.kills[u.kind] || 0) + 1;
      this.score += VALUE[u.kind];
      if (by && by.side === 'blue') this.moraleHit(u.kind === 'enemyTank' || u.kind === 'hind' ? 0.04 : 0.015);
      if (by === this.player) { this.score += 50; if (this.crew.designated === u) this.crew.designated = null; if (this.player.ai.forced === u) this.player.ai.forced = null; this.voice('vo_target'); }
      else if (by && by.side === 'blue' && !by.support && by.kind === 'abrams' && u.kind !== 'hind') this.net.kill(by, wingType(u));
      else if (by && by.side === 'blue' && !by.support && u.kind !== 'hind') this.radioCall(`${by.name}: TARGET DESTROYED`, 'vo_wing_kill');
    } else if (u.side === 'blue') {
      if (u.kind === 'abrams') this.net.lost(u, kind === 'catastrophic');
      else this.radioCall(`${u.name} IS HIT AND OUT OF ACTION!`, 'vo_wing_hit');
    }
    if (u.side === 'blue' && u.kind === 'abrams') { this.moraleHit(u === this.player ? -0.15 : -0.12); this.redMorale.gain(0.08); }
  }

  /** A round strikes a soldier. info: { dir, loc (where on him, 0 feet … 1 head), ammo, p }. */
  hurtSoldier(s, dmg, by, info) {
    if (!s.alive) return;
    if (s.takeHit(dmg, info)) this.soldierKilled(s, by);
  }

  soldierKilled(s, by) {
    this.witness(s, by);
    for (const d of this.dogs) if (d.alive && Math.abs(d.x - s.x) < 30 && Math.abs(d.z - s.z) < 30) d.scare(1.5, s.x, s.z); // a death nearby scatters the dogs
    if (s.civ) {
      this.grieve(s);
      // the rules of engagement: our own fire killing civilians costs dear
      if (by && by.side === 'blue') {
        this.kills.civilian = (this.kills.civilian || 0) + 1;
        this.score -= 150;
        if (this.time - (this.roeAt ?? -99) > 8) { this.roeAt = this.time; this.radioCall('CIVILIAN CASUALTIES! CHECK FIRE!', 'vo_roe_civ'); }
      }
      return;
    }
    if (s.side === 'blue') {
      // one of ours: shooting our own side is a crime
      if (by && by.side === 'blue') { this.score -= 250; if (this.time - (this.roeAt ?? -99) > 8) { this.roeAt = this.time; this.radioCall('FRIENDLY FIRE! CHECK FIRE!', 'vo_roe_friendly'); } }
      else this.radioCall(s.crew ? 'A TANK CREWMAN IS DOWN!' : 'A SUPPORT SOLDIER IS DOWN!', s.crew ? 'vo_crew_down' : 'vo_support_down');
      return;
    }
    if (s.side === 'pow') { if (by && by.side === 'blue') this.shotPow(); return; } // a prisoner
    this.redMorale.loss(s);
    this.kills.soldier++;
    this.score += VALUE.soldier;
    if (by === this.player) this.score += 5;
  }

  /** Someone shot down: the civilians who see it take fright, and his own side close by get down.
   *  The threat is whoever did it (by: a vehicle or a soldier), or else where he fell. */
  witness(s, by) {
    const from = by ? (by.st ? { x: by.st.x, z: by.st.z } : { x: by.x, z: by.z }) : { x: s.x, z: s.z };
    for (const o of this.soldiers) {
      if (o === s || !o.alive) continue;
      const d = Math.hypot(o.x - s.x, o.z - s.z);
      if (o.civ && d < 20) o.suppress(3.5 * (1 - d / 20) + 0.5, from.x, from.z);
      else if (!o.civ && o.side === s.side && d < 12) o.suppress(1.5 * (1 - d / 12), from.x, from.z);
    }
  }

  /** Gunfire or a blast at P: close enough to the tank and the insects fall silent a while. */
  hush(P) {
    const S = this.player && this.player.st;
    if (S && Math.abs(P.x - S.x) < INSECTS.hushRange && Math.abs(P.z - S.z) < INSECTS.hushRange) this.hushAt = this.time;
  }

  /** The insects (wildsound.js): their loops, by the country, the hour, the heat and the weather,
   *  and now and then a bug droning past the open hatch. */
  insects(dt, inside) {
    const W = this.weather || {}, o = {
      terrain: this.world.T && this.world.T.terrain, night: this.night, temp: this.climate ? this.climate.temp : 15,
      rain: this.precip ? this.precip.level : 0, snow: !!(W.snow || W.precip === 'snow'), gale: W.gale, dust: W.dust,
      quiet: insectQuiet(this.time - (this.hushAt ?? -1e9)),
      hour: this.clock && this.clock.hour, rise: this.clock && sunTimes(this.clock.lat, this.clock.dec).rise,
      snowing: !!(W.precip === 'snow' && this.precip && this.precip.level > 0.1),
    };
    const bed = insectBed(o);
    bed.frogs = this.frogs.update(dt, o); // (wildsound.js, herps.js)
    this.critters.update(dt, o);
    this.nightwings.update(dt, o, inside); // bats and owls (nightwings.js)
    bed.dawn = this.songbirds.update(dt, o); // the everyday birds (songbirds.js)
    mixAmbience(bed, inside);
    if (inside || !bugWeather(o) || o.quiet < 1) return;
    if ((this.bugT = (this.bugT ?? 10) - dt) > 0) return;
    this.bugT = INSECTS.flyby[0] + Math.random() * (INSECTS.flyby[1] - INSECTS.flyby[0]);
    const c = this.camera.position, a = Math.random() * Math.PI * 2;
    play('insect_flyby', { at: { x: c.x + Math.cos(a) * 1.5, y: c.y, z: c.z + Math.sin(a) * 1.5 }, ref: 2, vol: 0.45, rate: 0.85 + Math.random() * 0.3 });
  }

  /** Guns firing (a round leaving the muzzle at pos): civilians who hear it close by flinch, and
   *  enough of it frightens them (a main gun far more than a rifle). */
  gunfire(pos, ammo) {
    const big = ammo.size >= 85, R = big ? 140 : ammo.size >= 12 ? 70 : 45, amt = big ? 2.2 : ammo.size >= 12 ? 0.12 : 0.07;
    this.scav.scare(pos, R);
    this.horses.scare(pos, R);
    this.fauna.scare(pos, R);
    this.raptors.scare(pos, R);
    this.nightwings.scare(pos);
    this.songbirds.scare(pos);
    this.hush(pos);
    this.town.noise(pos);
    // dogs (and the wild things) bolt from shooting nearby, the more the louder
    const da = big ? 2.5 : ammo.size >= 12 ? 0.9 : 0.5;
    for (const d of this.dogs) {
      if (!d.alive || Math.abs(d.x - pos.x) > R || Math.abs(d.z - pos.z) > R) continue;
      const dd = Math.hypot(d.x - pos.x, d.z - pos.z);
      if (dd < R) d.scare(da * (1 - dd / R), pos.x, pos.z);
    }
    for (const o of this.soldiers) {
      if (!o.civ || !o.alive) continue;
      const dx = o.x - pos.x, dz = o.z - pos.z;
      if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
      const d = Math.hypot(dx, dz);
      if (d < R) o.suppress(amt * (1 - d / R) * (o.persona.temper === 'timid' ? 1.6 : o.persona.temper === 'angry' ? 0.6 : 1), pos.x, pos.z);
    }
  }

  /** A blast's shock against the infantry: hurts, throws, knocks flat, pins down. */
  /** A blast at P (a shell, a bomb, a vehicle going up): remembered for a while, so the
   *  townsfolk keep away from where things have been landing (infantry.js fleeFrom), and whoever
   *  is on foot near it throws themselves flat. */
  blastAt(P, rad) {
    const now = this.time, D = this.dangers ||= [];
    while (D.length && now - D[0].t > DANGER_LIFE) D.shift();
    if (D.some((d) => now - d.t < 0.4 && Math.hypot(d.x - P.x, d.z - P.z) < 4)) return; // (the same one)
    D.push({ x: P.x, z: P.z, t: now, r: rad });
    if (D.length > 32) D.shift();
    const R = Math.max(rad * 2.2, 16);
    for (const s of this.soldiers) {
      if (!s.civ || !s.alive) continue;
      const d = Math.hypot(s.x - P.x, s.z - P.z);
      if (d < R) s.hitTheDirt(P, d / R);
    }
  }

  shockwave(P, r, dmg, by) {
    if (r >= 6) this.blastAt(P, r);
    this.town.market.blast(P, r);
    for (const d of this.dogs) {
      if (!d.alive) continue;
      const dd = Math.hypot(d.x - P.x, d.z - P.z);
      if (dd < r * 0.8 && dmg > 0) d.kill({ x: d.x - P.x, y: 1, z: d.z - P.z }); else if (dd < r * 3) d.scare(3, P.x, P.z);
    }
    for (const s of this.soldiers) {
      if (!s.model.visible) continue;
      const d = Math.hypot(s.cx - P.x, s.cy - P.y, s.cz - P.z);
      if (d < r * 1.7) { const was = s.alive; if (s.blast(P, r, d, dmg) && was) this.soldierKilled(s, by); }
    }
    // and its shock rolls on outward, reaching those further off a moment later (shockwave.js)
    if (r >= WAVE.minR) (this.waves ||= []).push(makeWave(P, r, this.time));
  }

  /** Lightning strikes the ground at P: a vehicle it hits is damaged (and the crew shaken), one
   *  near it is burnt by the arc, whoever's on foot close by is killed or thrown, and the people
   *  about are terrified. The shock wave (weather.js) does the rest as it spreads. */
  lightningStrike(P) {
    for (const u of [...this.units, ...this.hinds]) {
      if (!u.alive) continue;
      const d = Math.hypot(u.st.x - P.x, u.st.z - P.z);
      if (u.air && d > 8) continue;
      const reach = 4 + u.spec.width / 2;
      if (d < reach) {
        this.damageUnit(u, 130 + Math.random() * 130, null, { through: true, face: 'top', ammo: AMMO.he, p: P });
        if (u === this.player) { this.crew.shake = 1.2; this.crew.hurt = Math.max(this.crew.hurt || 0, 0.5); }
        if (u.alive) this.effects.burn(u.model.turret, 14, 0.7, 30);
      } else if (d < 16) this.damageUnit(u, 30 * (1 - d / 16), null, { through: true, face: 'top', ammo: AMMO.he, p: P });
    }
    this.shockwave(P, 5, 400, null); // killed outright within a few metres
    this.suppress(P, 25, 6, null, P);
    this.effects.explosion(P, 0.7, { secondary: 0, scar: true });
    const near = Math.hypot(this.camera.position.x - P.x, this.camera.position.z - P.z) < 160;
    if (near) { this.crew.shake = Math.max(this.crew.shake || 0, 0.5); play('thunder_crack', { vol: 1 }); }
  }

  /** Rounds striking near soldiers of the other side (side: the shooter's) pin them down. */
  suppress(P, rad, amt, side, from) {
    if (rad >= 8) this.blastAt(P, rad);
    this.scav.scare(P, rad * 3 + 12);
    this.horses.scare(P, rad * 3 + 12);
    this.fauna.scare(P, rad * 3 + 12);
    this.raptors.scare(P, rad * 3 + 12);
    this.nightwings.scare(P);
    this.songbirds.scare(P);
    this.hush(P);
    for (const d of this.dogs) if (d.alive && Math.abs(d.x - P.x) < rad * 2 && Math.abs(d.z - P.z) < rad * 2) d.scare(amt, from && from.x, from && from.z);
    for (const s of this.soldiers) {
      if (!s.alive || s.side === side) continue;
      const d = Math.hypot(s.cx - P.x, s.cy - P.y, s.cz - P.z);
      // townsfolk aren't used to it: rounds striking anywhere near them are terrifying
      const r = s.civ ? Math.max(rad * 3, 14) : rad, k = s.civ ? (s.persona.temper === 'timid' ? 1.6 : s.persona.temper === 'angry' ? 0.7 : 1) : 1;
      if (d < r) s.suppress(amt * k * (1 - d / r), from && from.x, from && from.z);
    }
  }

  // ---------------------------------------------------------------------------------------------
  // What a person (or dog) on foot can't walk through

  /** Is a body of radius r at (x, z) up against something solid: a building, a ruin's walls or
   *  standing brickwork (physics.js), a vehicle, a rock too big to step over, a tree trunk, a
   *  wreck, a stack of tyres? o.noUnits: vehicles don't count. */
  blocked(x, z, r, o = {}) {
    const W = this.world;
    if (hitBuilding(W.buildings, x, z, r)) return true;
    if (this.phys && this.phys.solidAt(x, z, r)) return true;
    for (const p of W.propsNear(x, z, r + 0.5)) if (propBlocks(p, x, z, r)) return true;
    if (this.trains && this.trains.solid(x, z, r)) return true;
    if (!o.noUnits) {
      for (const u of this.units) {
        const st = u.st, dx = x - st.x, dz = z - st.z;
        if (dx * dx + dz * dz > 80) continue;
        const fx = Math.sin(st.heading), fz = Math.cos(st.heading);
        if (Math.abs(dx * fx + dz * fz) < u.spec.length / 2 + r && Math.abs(dx * fz - dz * fx) < u.spec.width / 2 + r) return true;
      }
    }
    return false;
  }

  /** People don't walk through one another, or stand inside a vehicle that crept up on them:
   *  each pair that's too close is eased apart, and anyone in a hull is put beside it. */
  separate() {
    const up = [];
    for (const s of this.soldiers) if (s.alive && !s.air && !s.perch && !s.lying) up.push(s);
    for (let i = 0; i < up.length; i++) {
      const a = up[i];
      for (let j = i + 1; j < up.length; j++) {
        const b = up[j], dx = b.x - a.x, dz = b.z - a.z, min = 0.28 * (a.size + b.size);
        if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
        const d = Math.hypot(dx, dz);
        if (d >= min) continue;
        const k = (min - d) / 2, nx = d > 1e-3 ? dx / d : Math.cos(i), nz = d > 1e-3 ? dz / d : Math.sin(i);
        this.nudge(a, -nx * k, -nz * k);
        this.nudge(b, nx * k, nz * k);
      }
      // inside a hull: out by the nearer side
      for (const u of this.units) {
        const st = u.st, dx = a.x - st.x, dz = a.z - st.z;
        if (dx * dx + dz * dz > 80) continue;
        const fx = Math.sin(st.heading), fz = Math.cos(st.heading), hl = u.spec.length / 2 + 0.2, hw = u.spec.width / 2 + 0.2;
        const along = dx * fx + dz * fz, across = dx * fz - dz * fx;
        if (Math.abs(along) >= hl || Math.abs(across) >= hw) continue;
        if (hw - Math.abs(across) < hl - Math.abs(along)) { const m = (hw - Math.abs(across) + 0.02) * Math.sign(across || 1); a.x += fz * m; a.z -= fx * m; }
        else { const m = (hl - Math.abs(along) + 0.02) * Math.sign(along || 1); a.x += fx * m; a.z += fz * m; }
        a.y = a.floorAt(a.x, a.z);
      }
    }
  }

  /** Move a person by (dx, dz), unless that would put them into something solid. */
  nudge(s, dx, dz) {
    const x = s.x + dx, z = s.z + dz;
    if (this.blocked(x, z, 0.2, { noUnits: true }) && !this.blocked(s.x, s.z, 0.2, { noUnits: true })) return;
    s.x = x; s.z = z; s.y = s.floorAt(x, z);
  }

  /** A vehicle drives over a soldier. */
  runOver(s, u) {
    if (!s.alive) return;
    s.crushed();
    this.soldierKilled(s, u);
  }

  blast(P, r, dmg, by, exclude) {
    this.shockwave(P, r, dmg, by);
    this.ice.blast(P, r, dmg);
    this.bridgefx.blast(P, r, dmg, by);
    this.bridgefx.footBlast(P, r);
    this.sappers.blast(P, r);
    if (this.phys) this.phys.blast(P, Math.min(r * 0.5, 6), 3 + dmg / 50); // brickwork already down
    // buildings: the blast's share, by how close the nearest wall is
    for (const b of this.world.buildings) {
      if (!b.alive) continue;
      const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = P.x - b.x, dz = P.z - b.z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      const d = Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, Math.abs(lz) - b.hd));
      if (d < r) this.damageBuilding(b, dmg * 0.8 * (1 - d / r), P, d < r * 0.5 && d > 0.05 ? 1.6 : 0);
    }
    this.damageProps(P, r, dmg);
    if (this.trains) this.trains.blast(P, r, dmg, by);
    for (const u of [...this.units, ...this.hinds]) {
      if (!u.alive || u === exclude || (by && u.side === by.side)) continue;
      if (u.air && Math.abs(u.st.y - P.y) > r + 4) continue; // a helicopter overhead isn't touched by a blast on the ground
      const d = Math.hypot(u.st.x - P.x, u.st.z - P.z);
      if (d < r + 2) {
        const top = u.spec.armor.top;
        const k = armourDamage({ pen: 0.25, dmg: dmg * 0.6 }, top) * (1 - d / (r + 2));
        if (k > 0.5) this.damageUnit(u, k, by, { through: false, face: 'top', ammo: AMMO.he, p: P });
      }
    }
  }

  /** Damage a building: a hole where a shell struck (hole: its size), chips of masonry, the walls
   *  darkening; past 60 % the top crumbles off; at nothing left it falls into a heap. */
  damageBuilding(b, dmg, P, hole = 0) {
    if (!b.alive) return;
    if (b.barrier) { this.barrierHit(b, dmg, P); return; }
    // a shell, or a burst or two of machine-gun fire, and the people inside come out
    b.hitAcc = (b.hitAcc || 0) + dmg;
    if (b.hitAcc >= 8) { b.hitAcc = 0; this.residents(b); }
    if (b.wall && this.phys) {
      // a wall: a shell (or enough bullets) and it turns to brickwork, the bricks at the hit flying
      b.hp -= dmg;
      if (dmg >= 25 || b.hp <= 0) this.wallBreak(b, P, Math.max(dmg, 30));
      else this.effects.bricksFrom(P, new THREE.Color(b.color), 1, 3, null, 0);
      return;
    }
    if (b.sections) {
      // a big building: it comes apart a section at a time (bigbreak.js)
      if (hole) holeIn(b, P, hole);
      this.bigbreak.damage(b, dmg, P, hole);
      scorch(b, 1 - Math.max(0, b.hp) / b.hp0);
      if (dmg > 20) this.chips(P, new THREE.Color(b.color), Math.min(14, 3 + dmg / 40), 0.12 + Math.min(0.25, dmg / 2000));
      return;
    }
    if (this.phys && b.plan && !b.tower && (hole || dmg >= 60 || b.hp <= dmg)) {
      // a house: a shell and it's built from its parts, and the parts round the hit fly
      b.hp -= dmg;
      if (this.houseHit(b, P, dmg)) return;
      b.hp += dmg;
    }
    b.hp -= dmg;
    const frac = 1 - Math.max(0, b.hp) / b.hp0;
    if (hole) holeIn(b, P, hole);
    scorch(b, frac);
    if (dmg > 20) {
      this.chips(P, new THREE.Color(b.color), Math.min(14, 3 + dmg / 40), 0.12 + Math.min(0.25, dmg / 2000));
      // bricks blown out of the wall where a shell struck
      if (b.brick && hole) { const dx = P.x - b.x, dz = P.z - b.z, l = Math.hypot(dx, dz) || 1; this.effects.bricksFrom(P, new THREE.Color(b.color), 6 + dmg / 40, 6, { x: dx / l, z: dz / l }, 0.2); }
    }
    if (b.hp <= 0) this.knockDown(b, P);
    else if (frac > 0.6 && !b.crumbled) {
      crumble(this.world.scene, b);
      for (const sd of this.soldiers) if (sd.perch && sd.perch.b === b) { if (sd.alive && Math.random() < 0.6) sd.fallFromRoof(); else sd.dropWithRoof(); }
      this.effects.clearMarks(b);
      for (let i = 0; i < 10; i++) this.effects.dust(b.x + (Math.random() - 0.5) * b.hw * 2, b.y + b.h * 0.8, b.z + (Math.random() - 0.5) * b.hd * 2, 0, 0, 1.8);
      play('collapse', { at: P, ref: 40, vol: 0.6 });
    }
  }

  /** An anti-tank barrier struck (barriers.js): chips of concrete (sparks off a hedgehog's steel),
   *  the piece knocked askew; at the end concrete teeth are a heap of rubble and a hedgehog is
   *  thrown down flat: either way, no longer in the way. crater: dug out from under it. */
  barrierHit(b, dmg, P, crater = 0) {
    const fx = this.effects, hog = b.hw < 1, at = P || new THREE.Vector3(b.x, b.y + 1, b.z);
    if (dmg > 15) {
      if (hog) fx.sparks(at, { x: 0, y: 1, z: 0 }, 8);
      else this.chips(at, new THREE.Color(b.color), Math.min(12, 2 + dmg / 60), 0.15 + Math.min(0.2, dmg / 3000));
    }
    if (!batterBarrier(b, dmg, at, crater)) return;
    if (hog) {
      b.alive = false;
      fx.dust(b.x, b.y + 0.5, b.z, 0, 0, 1.5);
      play('metal_crunch', { at, ref: 50, vol: 0.9 });
    } else {
      collapse(this.world.scene, b);
      b.rubble.scale.y = 0.5;
      this.chips(new THREE.Vector3(b.x, b.y + 0.6, b.z), new THREE.Color(b.color), 16, 0.3, 8);
      for (let i = 0; i < 6; i++) fx.dust(b.x + (Math.random() - 0.5) * b.hw * 2, b.y + 0.5, b.z + (Math.random() - 0.5) * b.hd * 2, 0, 0, 1.8);
      play('brick_debris', { at, ref: 40, vol: 0.8 });
    }
  }

  /** A crater dug at (x, z), rim radius r (shellholes.js): barriers on its edge tip into it and are
   *  battered, the railway is torn up, and a paved road's tarmac is thrown about in lumps. */
  cratered(x, z, r) {
    const W = this.world, P = new THREE.Vector3(x, groundHeight(x, z) + 0.5, z);
    for (const b of W.buildings.near ? W.buildings.near(x, z, r + 3) : W.buildings) {
      if (!b.alive || !b.barrier) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      if (d < r + b.hw + 0.5) this.barrierHit(b, 120 * r * (1 - d / (r + b.hw + 0.5)), P, 1 - d / (r + b.hw + 0.5));
    }
    if (this.trains) this.trains.crater(x, z, r);
    if (pavedAt(W.T, x, z, r * 0.6)) this.effects.bricksFrom(P, TARMAC, 6 + r * 3, 5 + r, null, 0.4);
  }

  /** A wall turns to brickwork and the bricks round P fly (dmg: how hard it was hit; push: a
   *  vehicle's {x, z} velocity, driving through). */
  wallBreak(b, P, dmg, push) {
    const at = P || new THREE.Vector3(b.x, b.y + b.h / 2, b.z);
    this.effects.clearMarks(b);
    this.phys.convert(b);
    this.phys.blast(at, push ? 1.4 : Math.min(3, 0.8 + dmg / 120), push ? 1.5 : Math.min(14, 3 + dmg / 30), push);
    for (let i = 0; i < 4; i++) this.effects.dust(at.x + (Math.random() - 0.5) * 2, at.y - 1, at.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 1.3);
    play('brick_debris', { at, ref: 30 });
    // anyone right by it is battered by the bricks
    for (const sd of this.soldiers) {
      if (sd.alive && hitBuilding([{ ...b, alive: true }], sd.x, sd.z, 1.3)) this.hurtSoldier(sd, 4 + Math.random() * 6, null, { dir: { x: sd.x - at.x, y: 0, z: sd.z - at.z }, loc: Math.random(), ammo: FRAG, p: { x: sd.cx, y: sd.cy, z: sd.cz } });
    }
  }

  /** A house is built from its parts (physics.js) and blasted at P: holes in its walls, its
   *  glass blown out; had it taken all it could, it comes down. False: it can't be. */
  houseHit(b, P, dmg) {
    const H = this.phys.convertHouse(b);
    if (!H) return false;
    const at = P || new THREE.Vector3(b.x, b.y + b.h / 2, b.z);
    this.effects.clearMarks(b);
    this.phys.blast(at, Math.min(3.2, 1.5 + dmg / 200), Math.min(14, 4 + dmg / 40));
    if (b.hp <= 0) this.houseDown(b, at);
    return true;
  }

  /** A motorbike or bicycle knocked out: its rider is flung off, hurt (or worse), and anyone left
   *  standing runs for it. (The vehicle's loss is what's counted against us, not the rider twice.) */
  thrownOff(u, by) {
    const st = u.st, n = u.kind === 'motorcycle' && Math.random() < 0.3 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = st.heading + (Math.random() - 0.5) * 1.6, r = 1.5 + Math.random() * 2;
      const x = st.x + Math.sin(a) * r, z = st.z + Math.cos(a) * r;
      if (this.blocked(x, z, 0.4, { noUnits: true })) continue;
      const s = this.addCivilian(x, z, { outfit: this.folkOutfit() });
      s.heading = a;
      this.hurtSoldier(s, 3 + Math.random() * 9, null, { dir: { x: Math.sin(a), y: 0, z: Math.cos(a) }, loc: Math.random(), ammo: FRAG, p: { x: s.cx, y: s.cy, z: s.cz } });
      if (s.alive && by) { s.threat = { x: by.st ? by.st.x : st.x, z: by.st ? by.st.z : st.z }; }
    }
  }

  /** A house down with people in it: one or two crawl out of the rubble, hurt. */
  survivors(b) {
    for (const sd of this.town.collapsed(b)) {
      this.hurtSoldier(sd, 2 + Math.random() * 3, null, { dir: { x: sd.x - b.x, y: 0, z: sd.z - b.z }, loc: 0.1 + Math.random() * 0.3, ammo: FRAG, p: { x: sd.cx, y: sd.cy, z: sd.cz } });
      if (sd.alive) this.civVoice(sd, 'wail');
    }
  }

  /** A house built from parts comes right down. */
  houseDown(b, at) {
    const H = b.house;
    if (!H || H.wrecked) return;
    H.wrecked = true;
    this.phys.wreckHouse(H, at);
    const col = new THREE.Color(b.color), fx = this.effects;
    for (let i = 0; i < 20; i++) fx.dust(b.x + (Math.random() - 0.5) * b.hw * 2, b.y + Math.random() * b.h, b.z + (Math.random() - 0.5) * b.hd * 2, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2.4);
    this.chips(new THREE.Vector3(b.x, b.y + b.h * 0.6, b.z), col, 16, 0.3, 8);
    fx.smoulder(b.x, b.z, 25, 0.8);
    play('brick_debris', { at, ref: 40, vol: 0.8 });
    this.survivors(b);
    for (const sd of this.soldiers) {
      if (!sd.alive || !inFootprint(b, sd.x, sd.z, 1.8)) continue;
      if (sd.perch && sd.perch.b === b) sd.fallFromRoof();
      this.hurtSoldier(sd, 12 * (0.5 + Math.random()), null, { dir: { x: sd.x - b.x, y: 0, z: sd.z - b.z }, loc: Math.random(), ammo: FRAG, p: { x: sd.cx, y: sd.cy, z: sd.cz } });
    }
  }

  // ---- what the physics tells the game (physics.js: host) ----

  /** A pane of glass breaks: a shower of glittering shards, and the sound of it. */
  glassBreaks(pc, dir) {
    const fx = this.effects, ax = new THREE.Vector3(1, 0, 0).applyQuaternion(pc.q), nz = new THREE.Vector3(0, 0, 1).applyQuaternion(pc.q);
    const along = pc.w > pc.t ? pc.w : pc.t, out = pc.w > pc.t ? nz : ax, side = pc.w > pc.t ? ax : nz;
    const s = dir ? Math.sign(dir.x * out.x + dir.z * out.z) || 1 : (Math.random() < 0.5 ? 1 : -1);
    const n = Math.min(26, 6 + along * pc.h * 10) * fx.q;
    for (let i = 0; i < n; i++) {
      const u = (Math.random() - 0.5) * along, v = (Math.random() - 0.5) * pc.h, k = 1 + Math.random() * 3;
      fx.debris.spawn({ x: pc.p.x + side.x * u, y: pc.p.y + v, z: pc.p.z + side.z * u, vx: out.x * s * k + (Math.random() - 0.5), vy: Math.random() * 1.5, vz: out.z * s * k + (Math.random() - 0.5),
        life: 1.5 + Math.random() * 2, s0: 0.05 + Math.random() * 0.07, color: GLASS_C, drag: 0.3, grav: 12, spin: 10 + Math.random() * 10, bounce: true, shard: true });
    }
    play('glass_break', { at: pc.p, ref: 22, vol: 0.8, rate: 0.9 + Math.random() * 0.25 });
  }

  /** A brick the physics can't spare a body for: it flies as debris instead. */
  chunk(p, v, color, size) {
    this.effects.bricks.spawn({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, life: 5 + Math.random() * 6, s0: size, color: color.clone(), drag: 0.1, grav: 13, spin: 3 + Math.random() * 5, bounce: true, shard: true });
  }

  /** A roof falls in: whoever's on it falls with it, in a cloud of dust. */
  roofFalls(H) {
    const b = H.b;
    for (const sd of this.soldiers) if (sd.perch && sd.perch.b === b) sd.fallFromRoof(); // the dead too
    for (let i = 0; i < 12; i++) this.effects.dust(b.x + (Math.random() - 0.5) * b.hw * 2, b.y + b.h * (0.3 + Math.random() * 0.7), b.z + (Math.random() - 0.5) * b.hd * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 2);
    play('collapse', { at: new THREE.Vector3(b.x, b.y + b.h / 2, b.z), ref: 45, vol: 0.8 });
  }

  /** A slab of roof is knocked through: whoever stood on it drops. */
  roofHole(H, pc) {
    for (const sd of this.soldiers) {
      if (!sd.perch || sd.perch.b !== H.b) continue; // the dead drop through too
      if (Math.abs(sd.x - pc.p.x) < pc.w / 2 + 0.4 && Math.abs(sd.z - pc.p.z) < Math.max(pc.w, pc.t) / 2 + 0.4) sd.fallFromRoof();
    }
  }

  knockDown(b, P) {
    if (b.sections) { this.bigbreak.fell(b, P); return; }
    if (b.wall && this.phys) { this.wallBreak(b, P, 200); return; }
    if (this.phys && b.plan && !b.tower) {
      if (b.house) { this.houseDown(b, P || new THREE.Vector3(b.x, b.y + 2, b.z)); return; }
      b.hp = Math.min(b.hp, 0);
      if (this.houseHit(b, P, 400)) return;
    }
    collapse(this.world.scene, b);
    this.survivors(b);
    this.effects.clearMarks(b);
    const at = P || new THREE.Vector3(b.x, b.y + 2, b.z);
    const col = new THREE.Color(b.color), fx = this.effects;
    // the blow comes from P: bricks and blocks fly away from it
    const dx = b.x - at.x, dz = b.z - at.z, dl = Math.hypot(dx, dz) || 1, dir = { x: dx / dl, z: dz / dl };
    if (b.wall) {
      // a wall bursts into bricks and broken blocks
      for (let k = -1; k <= 1; k++) {
        const c = Math.cos(b.rot), s = Math.sin(b.rot);
        fx.bricksFrom({ x: b.x + k * b.hw * 0.6 * c, y: b.y + b.h * 0.5, z: b.z - k * b.hw * 0.6 * s }, col, 14, 7, dir, 0.25);
      }
      for (let i = 0; i < 8; i++) fx.dust(b.x + (Math.random() - 0.5) * b.hw * 2, b.y + Math.random() * b.h, b.z + (Math.random() - 0.5) * b.hw * 2, dir.x * 3, dir.z * 3, 1.6);
      play('brick_debris', { at, ref: 30 });
    } else {
      for (let i = 0; i < 24; i++) fx.dust(b.x + (Math.random() - 0.5) * b.hw * 2, b.y + Math.random() * b.h, b.z + (Math.random() - 0.5) * b.hd * 2, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2.4);
      this.chips(new THREE.Vector3(b.x, b.y + b.h * 0.6, b.z), col, 24, 0.35, 10);
      {
        // the house comes apart: blocks of wall and a shower of bricks, from all up its height
        for (let k = 0; k < 4; k++) fx.bricksFrom({ x: b.x + (Math.random() - 0.5) * b.hw * 1.6, y: b.y + b.h * (0.3 + Math.random() * 0.6), z: b.z + (Math.random() - 0.5) * b.hd * 1.6 }, col, 16, 6 + b.h, Math.random() < 0.5 ? dir : null, 0.35);
      }
      fx.smoulder(b.x, b.z, 25, 0.8);
      play('collapse', { at, ref: 50 });
      if (b.brick) play('brick_debris', { at, ref: 40, vol: 0.8 });
    }
    // anyone right by it is buried or battered by the falling masonry
    for (const sd of this.soldiers) {
      if (!sd.alive) continue;
      if (hitBuilding([b], sd.x, sd.z, b.wall ? 1.2 : 1.8) || (sd.perch && sd.perch.b === b)) {
        if (sd.perch && sd.perch.b === b) sd.fallFromRoof();
        this.hurtSoldier(sd, (b.wall ? 6 : 12) * (0.5 + Math.random()), null, { dir: { x: sd.x - b.x, y: 0, z: sd.z - b.z }, loc: Math.random(), ammo: FRAG, p: { x: sd.cx, y: sd.cy, z: sd.cz } });
      }
    }
  }

  /** A heavy round striking masonry: a spray of broken brick out of the wall, which wounds and kills
   *  troops close by, in cover or not. At a corner it sweeps round both walls, carries farther and
   *  knocks the corner out. Returns true if it struck a corner. */
  masonryBurst(b, P, ammo, by) {
    if (b.tower) return false;
    const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = P.x - b.x, dz = P.z - b.z;
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    const corner = Math.abs(lx) > b.hw - 1.6 && Math.abs(lz) > b.hd - 1.6;
    const R = (ammo.splash > 2 ? 10 : 7.5) * (corner ? 1.35 : 1);
    const base = (ammo.splash > 2 ? 16 : 13) * (corner ? 1.5 : 1);
    const col = new THREE.Color(b.color);
    this.chips(P, col, corner ? 30 : 18, corner ? 0.3 : 0.22, corner ? 14 : 10);
    for (let i = 0; i < (corner ? 10 : 5); i++) this.effects.dust(P.x + (Math.random() - 0.5) * 2, P.y - 1 + Math.random(), P.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, 1.4);
    play('impact_ground', { at: P, ref: 30 });
    if (corner) play('crush', { at: P, ref: 30, vol: 0.8 });
    for (const sd of this.soldiers) {
      if (!sd.alive) continue;
      const d = Math.hypot(sd.cx - P.x, sd.cy - P.y, sd.cz - P.z);
      if (d > R) continue;
      const k = 1 - d / R, l = d || 1;
      const dir = { x: (sd.cx - P.x) / l, y: 0.15, z: (sd.cz - P.z) / l };
      // a few fragments find him; the nearer, the more and the harder
      const n = 1 + Math.floor(k * 2 + Math.random() * k * 2);
      for (let i = 0; i < n && sd.alive; i++) {
        this.hurtSoldier(sd, base * k * (0.5 + Math.random()), by, { dir, loc: 0.15 + Math.random() * 0.8, ammo: FRAG, p: { x: sd.cx, y: sd.cy, z: sd.cz } });
      }
      if (sd.alive) {
        sd.suppress(1 + 3 * k, P.x, P.z);
        if (k > 0.55 && !sd.lying && !sd.air) sd.knockDown(dir.x * 3.5 * k, 1.4, dir.z * 3.5 * k);
      }
    }
    return corner;
  }

  /** Chunks flung from something hit: masonry, rock, wood. */
  chips(P, color, n, size, speed = 6) {
    const fx = this.effects;
    for (let i = 0; i < n * fx.q; i++) {
      fx.debris.spawn({ x: P.x, y: P.y, z: P.z, vx: (Math.random() - 0.5) * speed * 1.6, vy: 2 + Math.random() * speed, vz: (Math.random() - 0.5) * speed * 1.6,
        life: 3 + Math.random() * 3, s0: size * (0.4 + Math.random()), color, drag: 0.2, grav: 14, spin: 6 + Math.random() * 8, bounce: true, shard: true });
    }
    fx.puffAt(P.x, P.y, P.z, 1 + size * 4);
  }

  /** A round strikes a rock or a palm (dir: the round's heading). */
  hitProp(p, ammo, P, dir) {
    const heavy = ammo.size >= 85;
    if (p.kind === 'rock') {
      this.chips(P, ROCK, heavy ? 10 : 2, heavy ? 0.25 : 0.07, heavy ? 8 : 4);
      if (heavy) play('impact_ground', { at: P, ref: 30 });
      p.hp -= heavy ? ammo.dmg : ammo.dmg * 0.4;
      if (p.hp <= 0 && p.state !== 'broken') this.breakRock(p);
    } else if (p.kind === 'palm') {
      this.chips(P, WOOD, heavy ? 8 : 2, heavy ? 0.2 : 0.06);
      this.world.treefx.hit(p, ammo, P, dir);
    } else if (p.kind === 'pole' && this.world.streets) this.world.streets.power.hit(p, ammo, P, dir);
  }

  breakRock(p) {
    this.world.setProp(p, 'broken');
    const P = new THREE.Vector3(p.x, p.y + p.s * 0.5, p.z);
    this.chips(P, ROCK, 10 + p.s * 8, 0.15 + p.s * 0.15, 7);
    for (let i = 0; i < 6 + p.s * 4; i++) this.effects.dust(p.x + (Math.random() - 0.5) * p.s * 2, p.y, p.z + (Math.random() - 0.5) * p.s * 2, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 0.8 + p.s * 0.6);
    play('impact_ground', { at: P, ref: 30 });
  }

  /** A blast among the scrub, palms and rocks: scrub scorched, flattened and smouldering, palms
   *  blown over, rocks cracked and shattered. */
  damageProps(P, r, dmg) {
    if (this.world.streets) this.world.streets.power.blast(P, r, dmg); // the poles and their wires
    for (const p of this.world.propsNear(P.x, P.z, r * 1.3)) {
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      if (p.kind === 'bush') {
        if (d < r * 1.2 && !p.burnt) {
          if (this.wildfire.dry()) this.wildfire.ignite(p); else this.world.burn(p);
          if (Math.random() < 0.5) this.effects.smoulder(p.x, p.z, 8 + Math.random() * 12, 0.3 + p.s * 0.2);
        }
        if (d < r * 0.7 && p.state === 'ok') this.world.setProp(p, 'flat');
      } else if (p.kind === 'palm') {
        if (d < r * 1.3) this.world.treefx.blast(p, d, r, Math.atan2(p.x - P.x, p.z - P.z));
      } else if (p.kind === 'lamp' && p.state === 'ok') {
        if (d < r * 0.9) this.world.setProp(p, 'fallen', Math.atan2(p.x - P.x, p.z - P.z)); // blown over
      } else if (p.kind === 'rock' && p.state !== 'broken') {
        p.hp -= dmg * Math.max(0, 1 - d / (r * 1.3));
        if (p.hp <= 0) this.breakRock(p);
      }
    }
  }

  updateTossed(dt) {
    for (const t of this.tossed) {
      if (!t.v) continue;
      t.v.y -= 9.81 * dt;
      t.obj.position.addScaledVector(t.v, dt);
      t.obj.rotation.x += t.w.x * dt; t.obj.rotation.y += t.w.y * dt; t.obj.rotation.z += t.w.z * dt;
      const gy = groundHeight(t.obj.position.x, t.obj.position.z), rest = t.rest ?? 0.4;
      if (t.obj.position.y < gy + rest && t.v.y < 0) {
        t.obj.position.y = gy + rest;
        const hard = -t.v.y;
        if (hard > 3) this.effects.impact(t.obj.position, 'ground', Math.min(2, hard / 5));
        if (hard > 4) play('impact_ground', { at: t.obj.position, ref: 40, vol: Math.min(1, hard / 12) });
        // a bounce and a tumble along the ground, losing speed each time, then still
        if (t.bounce && hard > 2.5) {
          t.v.y = hard * t.bounce; t.v.x *= 0.55; t.v.z *= 0.55; t.w.multiplyScalar(0.6);
        } else {
          t.v = null;
          // (a tyre comes to rest lying on its side)
          if (t.flat) { t.obj.rotation.set(0, t.obj.rotation.y, Math.PI / 2 + (Math.random() - 0.5) * 0.3); }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Collisions: vehicles against each other and buildings; scrub flattened

  collisions(dt) {
    const us = this.units;
    for (let i = 0; i < us.length; i++) {
      const a = us[i], A = a.st;
      // the gun tube and the turret bustle against buildings (turretclash.js)
      if (a.kind === 'abrams' || a.kind === 'enemyTank') this.clash.update(a, dt);
      // buildings: tanks drive through them, the rest are stopped
      const b = hitBuilding(this.world.buildings, A.x, A.z, a.spec.width * 0.5);
      if (!b && this.phys && a.kind !== 'abrams' && a.kind !== 'enemyTank' && Math.abs(A.speed) > 0.05) {
        // what's left of a house stops anything lighter than a tank: its nose on the wall, it
        // backs off as it would off a building
        const f = Math.sign(A.speed), reach = a.spec.length / 2 - a.spec.width / 2;
        const nx = A.x + Math.sin(A.heading) * f * reach, nz = A.z + Math.cos(A.heading) * f * reach;
        if (this.phys.solidAt(nx, nz, a.spec.width * 0.5, { vehicle: true }) || this.phys.solidAt(A.x, A.z, a.spec.width * 0.5, { vehicle: true })) {
          A.x -= Math.sin(A.heading) * f * Math.max(0.3, Math.abs(A.speed) * dt * 1.5);
          A.z -= Math.cos(A.heading) * f * Math.max(0.3, Math.abs(A.speed) * dt * 1.5);
          A.speed *= -0.2;
        }
      }
      if (b) {
        if (b.barrier) {
          // anti-tank barriers: nothing drives over or through them, it has to go round
          const back = Math.sign(A.speed) || 1;
          A.x -= Math.sin(A.heading) * back * Math.max(0.4, Math.abs(A.speed) * dt * 1.8);
          A.z -= Math.cos(A.heading) * back * Math.max(0.4, Math.abs(A.speed) * dt * 1.8);
          if (Math.abs(A.speed) > 2 && a === this.player) this.crew.shake = 0.5;
          if (Math.abs(A.speed) > 2) play('barrier_hit', { at: { x: A.x, y: A.y, z: A.z }, ref: 40, vol: 0.9 });
          A.speed *= -0.2;
        } else if (b.wall && this.phys && Math.abs(A.speed) > 1.5) {
          // driving into a wall: it turns to brickwork, and the hull ploughs the bricks out ahead
          const f = Math.sign(A.speed), fx = Math.sin(A.heading) * f, fz = Math.cos(A.heading) * f;
          this.wallBreak(b, new THREE.Vector3(A.x + fx * a.spec.length * 0.5, A.y + 1, A.z + fz * a.spec.length * 0.5), 0, { x: fx * Math.abs(A.speed) * 1.5, z: fz * Math.abs(A.speed) * 1.5 });
          A.speed *= a.kind === 'truck' ? 0.7 : 0.9;
          if (a === this.player) { this.crew.shake = 0.5; play('crush', { vol: 0.8 }); }
        } else if (this.phys && b.plan && !b.tower && (a.kind === 'abrams' || a.kind === 'enemyTank') && Math.abs(A.speed) > 1.2 && this.phys.convertHouse(b)) {
          // a tank driving into a house: it's built from its parts, and the hull ploughs through
          // them (physics.js), the walls bursting into bricks ahead of it
          this.effects.clearMarks(b);
          A.speed *= 0.85;
          if (a === this.player) { this.crew.shake = 0.7; play('crush', { vol: 0.9 }); }
        } else if (b.sections && this.bigbreak.ram(a, b, A.speed)) {
          // a big building: through where it's down (or where the hull has just broken in)
          if (a === this.player && Math.abs(A.speed) > 1.5) { this.crew.shake = 0.6; play('crush', { vol: 0.8 }); }
        } else if (b.sections) {
          const back = Math.sign(A.speed) || 1;
          A.x -= Math.sin(A.heading) * back * Math.max(0.3, Math.abs(A.speed) * dt * 1.5);
          A.z -= Math.cos(A.heading) * back * Math.max(0.3, Math.abs(A.speed) * dt * 1.5);
          if (a === this.player && Math.abs(A.speed) > 2) { this.crew.shake = 0.7; play('barrier_hit', { vol: 0.8 }); }
          A.speed *= -0.2;
        } else if (((a.kind === 'abrams' || a.kind === 'enemyTank') && Math.abs(A.speed) > 2.2 && !b.tower) || (b.wall && Math.abs(A.speed) > 3)) {
          this.knockDown(b, new THREE.Vector3(A.x, A.y + 2, A.z));
          A.speed *= 0.6;
          if (a === this.player) { this.crew.shake = 0.8; play('crush', { vol: 0.9 }); }
        } else {
          // push back out along the way it came
          const back = Math.sign(A.speed) || 1;
          A.x -= Math.sin(A.heading) * back * Math.max(0.3, Math.abs(A.speed) * dt * 1.5);
          A.z -= Math.cos(A.heading) * back * Math.max(0.3, Math.abs(A.speed) * dt * 1.5);
          A.speed *= -0.2;
        }
      }
      if (a.alive && Math.abs(A.speed) > 0.5) {
        for (const p of this.world.crush(A.x, A.z, a.spec.width * 0.6)) {
          if (p.kind === 'pole') { if (this.world.streets) this.world.streets.power.ram(p, A.speed, A.heading, a.kind === 'abrams' || a.kind === 'enemyTank'); continue; }
          if (p.kind === 'rock') this.chips(new THREE.Vector3(p.x, p.y + 0.3, p.z), ROCK, 6, 0.12, 4);
          else this.chips(new THREE.Vector3(p.x, p.y + 0.8, p.z), p.kind === 'palm' || p.kind === 'pole' ? WOOD : BRUSH, 4, 0.1, 3);
          if (a === this.player) play('crush', { vol: p.kind === 'bush' ? 0.3 : 0.7 });
        }
      }
      // a derailed train's cars: as solid as a building, for anything lighter than a tank to stop
      // against; a tank shoves its way along them
      const tw = this.trains && !a.air ? this.trains.solid(A.x, A.z, a.spec.width * 0.5, true) : null;
      if (tw) {
        A.x += tw.x; A.z += tw.z;
        if (Math.abs(A.speed) > 2) { if (a === this.player) { this.crew.shake = 0.5; play('crush', { vol: 0.6 }); } A.speed *= a.spec.mass > 30000 ? 0.7 : -0.2; }
      }
      for (let j = i + 1; j < us.length; j++) {
        const B = us[j].st;
        const ra = a.spec.length * 0.42, rb = us[j].spec.length * 0.42;
        const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz);
        if (d < ra + rb && d > 0.01) {
          // two circles each, fore and aft, would be truer; one each is enough to keep them apart
          const push = (ra + rb - d) * 0.5;
          const ma = a.spec.mass, mb = us[j].spec.mass, k = mb / (ma + mb);
          A.x -= dx / d * push * 2 * k; A.z -= dz / d * push * 2 * k;
          B.x += dx / d * push * 2 * (1 - k); B.z += dz / d * push * 2 * (1 - k);
        }
      }
      // the map's edge
      A.x = clamp(A.x, -1450, 1450); A.z = clamp(A.z, -1450, 1450);
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Cameras

  cameraUpdate(dt) {
    const c = this.crew, P = this.player, st = P.st, m = P.model, cam = this.camera;
    m.root.updateMatrixWorld(true);
    const inside = c.view === 'inside';
    let fov = 60;
    const at = (o) => o.getWorldPosition(this.v);
    const dirOf = (yaw, pitch) => this.v2.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    cam.up.set(0, 1, 0);
    let near = null;
    if (this.flyover.on) {
      fov = this.flyover.camera(dt); near = this.flyover.on ? this.flyover.on.near : 0.25;
    } else if (this.killcam.on) {
      const k = this.killcam.camera(dt);
      fov = k.fov; near = k.near;
    } else if (this.after) {
      this.aftermathCam(dt);
      fov = 55;
    } else if (c.station === 'squad') {
      // over the platoon, looking down: the command map is drawn over it
      const cx = st.x, cz = st.z;
      cam.position.lerp(this.v.set(cx - 90, st.y + 240, cz - 160), Math.min(1, dt * 2));
      cam.lookAt(cx, st.y, cz + 40);
      fov = 50;
    } else if (!inside) {
      const base = c.station === 'driver' ? st.heading : c.station === 'commander' ? c.crowsYaw : c.station === 'loader' ? st.heading + st.turretYaw + c.loaderYaw : st.aimYaw;
      const yaw = base + Math.PI + c.orbitYaw;
      const dist = c.orbitDist;
      const tgt = this.v.set(st.x, st.y + 2.4, st.z);
      const pos = this.v2.set(st.x + Math.sin(yaw) * Math.cos(c.orbitPitch) * dist, st.y + 2.4 + Math.sin(c.orbitPitch) * dist, st.z + Math.cos(yaw) * Math.cos(c.orbitPitch) * dist);
      const gy = groundHeight(pos.x, pos.z) + 1.2;
      if (pos.y < gy) pos.y = gy;
      // pull in in front of any rock, wall or rise between the tank and the camera
      const f = clearAlong(this.world, tgt, pos);
      if (f < 1) pos.lerpVectors(tgt, pos, Math.max(0.12, f));
      if (this.camSnap) { cam.position.copy(pos); this.camSnap = false; } else cam.position.lerp(pos, Math.min(1, dt * 8));
      // the smoothing mustn't carry it through one either
      const f2 = clearAlong(this.world, tgt, cam.position);
      if (f2 < 1) cam.position.lerpVectors(tgt, cam.position, Math.max(0.12, f2));
      liftClear(this.world, cam.position);
      cam.lookAt(tgt);
      fov = 58;
    } else if (c.station === 'driver') {
      cam.position.copy(at(m.driverEye));
      cam.lookAt(this.v.copy(cam.position).add(dirOf(st.heading + c.lookYaw, st.pitch + c.lookPitch - 0.05)));
      fov = ZOOMS.driver[0];
    } else if (c.station === 'gunner') {
      cam.position.copy(at(m.gunnerEye));
      cam.lookAt(this.v.copy(cam.position).add(dirOf(st.aimYaw, st.aimPitch)));
      fov = ZOOMS.gunner[c.zoom.gunner];
    } else if (c.station === 'commander') {
      cam.position.copy(at(m.crowsEye));
      cam.lookAt(this.v.copy(cam.position).add(dirOf(c.crowsYaw, c.crowsPitch)));
      fov = ZOOMS.commander[c.zoom.commander];
    } else if (c.station === 'loader') {
      cam.position.copy(at(m.loaderEye));
      const yaw = st.heading + st.turretYaw + c.loaderYaw;
      const tilt = st.pitch * Math.cos(st.turretYaw + c.loaderYaw) + st.roll * Math.sin(st.turretYaw + c.loaderYaw);
      cam.lookAt(this.v.copy(cam.position).add(dirOf(yaw, c.loaderPitch + tilt - 0.1)));
      fov = ZOOMS.loader[0];
    }
    if (c.shake > 0 && near === null && !this.after) {
      const s = c.shake * c.shake * (inside ? 0.012 : 0.02) * (fov / 40);
      cam.rotateX((Math.random() - 0.5) * s); cam.rotateY((Math.random() - 0.5) * s);
    }
    // through a sight the tank's own gun and roof are not in view: start drawing beyond them
    near ??= inside && !this.after && (c.station === 'gunner' || c.station === 'commander') ? 7 : 0.25;
    if (Math.abs(cam.fov - fov) > 0.01 || cam.near !== near) { cam.fov = fov; cam.near = near; cam.updateProjectionMatrix(); }
    this.world.update(cam, st);
  }

  // ---------------------------------------------------------------------------------------------

  render() {
    const c = this.crew;
    // (the thermal sight only while we look through it: not over the kill cam or the camera
    // that circles the field after a lost battle)
    const sight = c && c.thermal && c.view === 'inside' && (c.station === 'gunner' || c.station === 'commander') && !this.after && !this.killcam.on && !this.flyover.on;
    const replay = this.killcam.pose();
    const el = this.renderer.domElement;
    const want = sight && !hueOf(c).palette ? 'grayscale(1) contrast(1.25)' : '';
    if (el.style.filter !== want) el.style.filter = want;
    // heat haze and mirage: a hot desert day (the scene goes through a texture to get them)
    const low = sight || settings().quality === 'low';
    const heat = low ? 0 : (this.world.T.heat || 0) * (this.weather ? this.weather.heat || 0 : 1);
    const devs = low ? [] : this.devils.shimmer();
    if (sight) this.drawThermal(this.camera);
    else if (heat > 0 || devs.length) (this.heatPass ||= new HeatPass(this.renderer, settings().quality)).render(this.world.scene, this.camera, performance.now() / 1000, heat, devs);
    else this.renderer.render(this.world.scene, this.camera);
    if (replay) this.killcam.unpose();
    this.bombcam.render(this.renderer);
  }

  /** A material for a body at temperature t (0 cold .. 1 hottest), for the heat map: about the
   *  grey it must be for the palette (heatmap.js) to colour it at t. Twelve levels, cached. */
  temp(t) {
    const i = Math.max(0, Math.min(11, Math.round(t * 11))), m = (this.TEMPS ||= [])[i];
    if (m) return m;
    // (mostly its own glow, with a little of the light on it, so a hot body shows its shape: the
    // sunlit side and the engine deck a shade hotter than the rest)
    const g = Math.min(1, Math.pow(i / 11 / 1.1, 1 / 0.65));
    return (this.TEMPS[i] = new THREE.MeshLambertMaterial({ emissive: new THREE.Color().setRGB(g * 0.8, g * 0.8, g * 0.8), color: new THREE.Color().setRGB(g * 0.45, g * 0.45, g * 0.45) }));
  }

  /** A hot body's material as the thermal sight sees it at distance d through fog that hides the
   *  cold ground by `far`: its own heat carries further than the ground's faint contrast (long-wave
   *  infrared gets through haze, mist and light fog far better than the eye; only thick fog cuts
   *  it right down), so it isn't fogged with the scene but fades on its own curve: whole to 1.4
   *  times `far`, to nothing at 3.5 times. Eight levels per material, cached. */
  heatThrough(mat, d, far, fogCol) {
    const hot = far * 3.5, k = Math.max(0, Math.min(1, 1 - Math.max(0, d - hot * 0.4) / (hot * 0.6)));
    const q = Math.round(k * 7);
    const key = `${mat.uuid}|${mat.color.getHex()}|${q}|${fogCol.getHex()}`, C = (this.HEATFOG ||= new Map());
    let m = C.get(key);
    if (m) return m;
    const f = q / 7;
    m = mat.clone();
    m.fog = false;
    m.color.copy(fogCol).lerp(mat.color, f);
    if (m.emissive) m.emissive.copy(fogCol).lerp(mat.emissive, f);
    if (m.emissive && m.color) m.color.multiplyScalar(f); // (a Lambert body: its glow carries it)
    C.set(key, m);
    return m;
  }

  /** The scene as a thermal sight sees it, from cam (the sights, and the bomb cam's seeker). */
  drawThermal(cam) {
    // thermal: anything warm glows white (or orange and yellow on the heat map); the cold desert stays dark
    const pal = !!hueOf(this.crew).palette;
    const hue = hueOf(this.crew); // (the bomb's seeker shows the same look as the sights)
    this.HOT.color.set(hue.hot); this.WARM.color.set(hue.warm);
    const saved = [], lights = [this.world.hemi.color.getHex(), this.world.sun.color.getHex()];
    this.world.hemi.color.set(hue.light); this.world.sun.color.set(hue.light);
    const swap = (mesh, mat) => { saved.push([mesh, mesh.material]); mesh.material = mat; };
    // how far the cold ground shows through the fog (below), and the hot things further still
    const sc0 = this.world.scene.fog, tf = (this.weather && !this.weather.night && this.weather.thermalFar) || 1.8;
    const tFar = sc0.far * (tf + (Math.max(tf, 6) - tf) * (this.dark || 0)) * (this.climate ? this.climate.thermal : 1);
    const tFog = (this.THERMAL_FOG ||= new THREE.Color()).set(hue.fog), cp = cam.position;
    const heat = (mat, x, z) => this.heatThrough(mat, Math.hypot(x - cp.x, z - cp.z), tFar, tFog);
    const dark = []; // (headlight beams and glare are light, not heat: the sight doesn't see them)
    const streets = this.world.streets;
    if (streets && streets.glow.visible) { dark.push(streets.glow); streets.glow.visible = false; } // (nor the street lights' glow)
    for (const u of this.units) {
      if (u.lights && u.lights.visible) { dark.push(u.lights); u.lights.visible = false; }
      if (u === this.player) continue;
      // a wreck stays hot while it burns, then cools
      const mat = pal ? this.temp(u.alive ? 0.72 + 0.2 * Math.min(1, Math.abs(u.st.speed) / 12) : 0.72 - 0.42 * Math.min(1, (this.time - (u.deadAt ?? -1e9)) / (u.burnFor ?? 90)))
        : u.alive || this.time - (u.deadAt ?? -1e9) < (u.burnFor ?? 90) ? this.HOT : this.WARM;
      const mh = heat(mat, u.st.x, u.st.z);
      for (const m of u.model.meshes) swap(m, mh);
      if (u.model.gear) for (const g of [u.model.gear.wheels, u.model.gear.links, u.model.gear.sprockets]) swap(g, mh);
    }
    // soldiers glow; the dead cool over a minute or so
    for (const s of this.soldiers) {
      if (!s.model.visible || !(s.alive || this.time - s.diedAt < 70)) continue;
      swap(s.model.userData.body, heat(pal ? this.temp(s.alive ? 0.62 : 0.62 - 0.36 * Math.min(1, (this.time - s.diedAt) / 70)) : s.alive || this.time - s.diedAt < 25 ? this.HOT : this.WARM, s.x, s.z));
    }
    for (const d of this.dogs) if (d.model.visible && d.alive) swap(d.mesh, heat(pal ? this.temp(0.58) : this.HOT, d.x, d.z));
    // the cold ground and sky go dark; only the warm things glow. Long-wave infrared passes
    // through smoke, dust and haze, so the sight sees through them: fire, embers and hot
    // fragments still show, the smoke itself doesn't
    const W = this.world, sc = W.scene;
    const keep = [W.hemi.intensity, W.sun.intensity, sc.background, sc.fog.color.getHex(), sc.fog.near, sc.fog.far];
    // at night the sight sees as well as by day: the picture is the heat, not the light
    W.hemi.intensity = W.thermalHemi ?? W.hemi.intensity; W.sun.intensity = W.thermalSun ?? W.sun.intensity;
    // (the heat map lifts the cool ground into the violet of its ramp, the sun's warmth on each
    // slope giving it relief; the sky stays the coldest thing in the picture)
    W.hemi.intensity *= pal ? 0.48 : 0.28; W.sun.intensity *= pal ? 0.45 : 0.12; W.sky.visible = false;
    sc.background = (this.THERMAL_SKY ||= new THREE.Color()).set(hue.bg); sc.fog.color.set(hue.fog);
    // (at night the sight's picture carries further than the eye's: the fog's dark, not thick)
    sc.fog.near *= 2; sc.fog.far = tFar;
    this.effects.smoke.mesh.visible = false;
    this.mist.show(false); // (heat shows through mist)
    if (hue.palette) (this.heatMap ||= new HeatMapPass(this.renderer)).render(() => this.renderer.render(sc, cam), performance.now() / 1000);
    else this.renderer.render(sc, cam);
    this.effects.smoke.mesh.visible = true;
    this.mist.show(true);
    W.hemi.intensity = keep[0]; W.sun.intensity = keep[1]; W.sky.visible = true; sc.background = keep[2]; sc.fog.color.setHex(keep[3]);
    sc.fog.near = keep[4]; sc.fog.far = keep[5];
    W.hemi.color.setHex(lights[0]); W.sun.color.setHex(lights[1]);
    for (const [m, mat] of saved) m.material = mat;
    for (const l of dark) l.visible = true;
  }

  /** A lost mission: the camera lifts off and circles high over what happened, the tank (what's
   *  left of it) and the fighting round it, while the battle goes on without us, the sound turned
   *  down, and the debrief comes up over it. */
  aftermathCam(dt) {
    const A = this.after, P = this.player, st = P.st, cam = this.camera;
    A.t += dt;
    // the middle of it: our tank, drawn toward the fighting near it
    let cx = 0, cz = 0, n = 0;
    for (const u of this.units) {
      if (!u.alive || u === P || Math.hypot(u.st.x - st.x, u.st.z - st.z) > 300) continue;
      cx += u.st.x; cz += u.st.z; n++;
    }
    const wx = n ? 0.35 : 0, tx = st.x + (n ? (cx / n - st.x) * wx : 0), tz = st.z + (n ? (cz / n - st.z) * wx : 0);
    A.fx += (tx - A.fx) * Math.min(1, dt * 0.8); A.fz += (tz - A.fz) * Math.min(1, dt * 0.8);
    const fy = groundHeight(A.fx, A.fz);
    // up and round: the orbit widens and climbs as it goes, then settles
    const k = 1 - Math.exp(-A.t / 4);
    const ang = A.a0 + A.t * 0.14, R = 40 + 90 * k, H = 15 + 135 * k + Math.sin(A.t * 0.35) * 8;
    const pos = this.v2.set(A.fx + Math.sin(ang) * R, Math.max(fy + 25, fy + H), A.fz + Math.cos(ang) * R);
    if (this.camSnap) { cam.position.copy(pos); this.camSnap = false; } else cam.position.lerp(pos, Math.min(1, dt * 1.6));
    cam.lookAt(A.fx, fy + 2, A.fz);
  }

  finish(r) {
    this.ended = true; // the battle goes on behind the debrief
    if (!r.win && !this.killcam.on) setDuck(0.3, 1.2);
    if (!r.win) {
      // not paused behind the debrief: the camera flies round the scene, the sound turned down
      const cam = this.camera, P = this.player.st;
      this.after = { t: 0, fx: P.x, fz: P.z, a0: Math.atan2(cam.position.x - P.x, cam.position.z - P.z) };
    }
    const best = recordScore(this.missionKey, this.score);
    if (r.win) markWon(this.missionKey);
    const end = () => this.onEnd && this.onEnd({ ...r, score: this.score, kills: this.kills, best, mission: this.mission.name, shots: this.shots, hits: this.hits, time: this.time });
    // a kill cam still running plays out first; then the camera circles a while before the debrief
    if (this.killcam.on) this.killcam.on.then = () => { if (!r.win) { this.after.t = 0; setDuck(0.3, 1.2); } setTimeout(end, 2500); };
    else setTimeout(end, r.win ? 1600 : 3500);
  }
}

export { STATIONS };
