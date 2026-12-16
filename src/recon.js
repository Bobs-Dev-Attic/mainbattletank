// Eyes above (and ahead of) the platoon: what each mission has depends on its era. Early ones have
// scouts out ahead on the ground, then a scout helicopter or a spotter aeroplane circling high,
// and the later ones HQ's drone. Whatever it sees that nobody has called yet is read out over the
// radio like the wingmen's calls (type, bearing, range, elevation from our tank), and goes on the
// PLATOON map.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';

const KINDS = {
  drone: { call: 'HQ: DRONE SEES', alt: 120, radius: 170, reach: 1500, rate: 0.25, scale: 1.6 },
  helo: { call: 'OVERWATCH: HELICOPTER SEES', alt: 70, radius: 260, reach: 1800, rate: 0.16 },
  plane: { call: 'EAGLE: SPOTTER SEES', alt: 320, radius: 650, reach: 2400, rate: 0.07 },
  scouts: { call: 'SCOUTS: SEE', alt: 0, radius: 0, reach: 900, rate: 0 },
};
const NAMES = { enemyTank: 'TANK', ifv: 'PC', truck: 'TECHNICAL', hind: 'HIND' };
const mat = () => new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.7 });

function model(kind) {
  const g = new THREE.Group(), m = mat();
  const add = (geo, x = 0, y = 0, z = 0, mm = m) => { const o = new THREE.Mesh(geo, mm); o.position.set(x, y, z); g.add(o); return o; };
  const blur = new THREE.MeshBasicMaterial({ color: 0x9aa0a6, transparent: true, opacity: 0.35 });
  const rotors = [];
  if (kind === 'drone') {
    add(new THREE.BoxGeometry(1.6, 0.5, 2.6));
    for (const [x, z] of [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) {
      const arm = add(new THREE.BoxGeometry(0.15, 0.1, 0.15), x / 2, 0, z / 2);
      arm.scale.set(Math.hypot(x, z) * 6.5, 1, 1); arm.rotation.y = Math.atan2(-z, x);
      rotors.push(add(new THREE.CylinderGeometry(0.9, 0.9, 0.04, 14), x, 0.2, z, blur));
    }
  } else if (kind === 'helo') {
    add(new THREE.BoxGeometry(1.6, 1.7, 4.2));
    add(new THREE.BoxGeometry(0.3, 0.3, 4.5), 0, 0.5, -4.2); // the tail boom
    add(new THREE.BoxGeometry(0.1, 1.2, 0.8), 0, 1, -6.2);
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 10), 0, 1.5, 0.6); // the mast sight
    rotors.push(add(new THREE.CylinderGeometry(4.5, 4.5, 0.04, 20), 0, 1.3, 0, blur));
  } else {
    add(new THREE.CylinderGeometry(0.5, 0.35, 9, 8).rotateX(Math.PI / 2)); // the fuselage
    add(new THREE.BoxGeometry(16, 0.2, 1.8), 0, 0.2, 0.5); // the wing
    add(new THREE.BoxGeometry(5, 0.15, 1.1), 0, 0.2, -4); // the tailplane
    add(new THREE.BoxGeometry(0.15, 1.8, 1.2), 0, 0.9, -4);
    rotors.push(add(new THREE.CylinderGeometry(1.5, 1.5, 0.04, 14).rotateX(Math.PI / 2), 0, 0, 4.6, blur));
  }
  g.userData.rotors = rotors;
  return g;
}

export class Recon {
  constructor(game) {
    this.game = game;
    this.on = false;
    this.obj = null;
    this.called = new WeakSet();
    this.at = null; // where its eyes are: { x, z }
  }

  /** kind: 'drone', 'helo', 'plane', 'scouts', or nothing. */
  set(kind) {
    this.clear();
    this.cfg = KINDS[kind];
    this.kind = kind;
    this.on = !!this.cfg;
    if (!this.on) return;
    this.called = new WeakSet();
    this.callT = 6; this.troopT = 0;
    this.ang = Math.random() * 6.28;
    const P = this.game.player.st;
    this.at = { x: P.x, z: P.z };
    if (kind !== 'scouts') {
      this.obj = model(kind);
      if (this.cfg.scale) this.obj.scale.setScalar(this.cfg.scale);
      this.obj.position.set(P.x, groundHeight(P.x, P.z) + this.cfg.alt, P.z);
      this.game.world.scene.add(this.obj);
    }
  }

  clear() {
    if (this.obj) this.game.world.scene.remove(this.obj);
    this.obj = null; this.on = false; this.at = null;
  }

  update(dt) {
    if (!this.on) return;
    const g = this.game, P = g.player.st, C = this.cfg;
    if (this.obj) {
      // circling over our tank, keeping its height above the ground it flies over
      this.ang += dt * C.rate;
      const tx = P.x + Math.sin(this.ang) * C.radius, tz = P.z + Math.cos(this.ang) * C.radius;
      const ty = groundHeight(tx, tz) + C.alt;
      const o = this.obj.position, k = Math.min(1, dt * 0.8);
      o.x += (tx - o.x) * k; o.z += (tz - o.z) * k; o.y += (ty - o.y) * k;
      this.obj.rotation.y = Math.atan2(Math.cos(this.ang), -Math.sin(this.ang)) + Math.PI;
      this.obj.rotation.z = this.kind === 'plane' ? -0.25 : 0.08;
      for (const r of this.obj.userData.rotors) r.rotation.y += dt * 60;
      this.at.x = o.x; this.at.z = o.z;
    } else {
      // scouts: out ahead of the platoon, a few hundred metres on its heading
      const tx = P.x + Math.sin(P.heading) * 320, tz = P.z + Math.cos(P.heading) * 320;
      this.at.x += (tx - this.at.x) * Math.min(1, dt * 0.2); this.at.z += (tz - this.at.z) * Math.min(1, dt * 0.2);
    }
    this.callT -= dt; this.troopT -= dt;
    if (this.callT > 0 || !g.player.alive) return;
    const A = this.at;
    const pos = (e) => (e.st ? e.st : e);
    const dist = (e) => Math.hypot(pos(e).x - A.x, pos(e).z - A.z);
    // scouts see by line of sight from the ground; the air looks straight down
    const sees = (e) => dist(e) < C.reach && (this.obj || g.player.canSee(pos(e).x, (pos(e).y ?? 0) + 1.5, pos(e).z) || dist(e) < 500);
    const cand = [...g.units, ...g.hinds].filter((e) => e.side === 'red' && e.alive && !e.convoy && !this.called.has(e) && sees(e));
    cand.sort((a, b) => dist(a) - dist(b));
    const e = cand[0];
    if (e) { this.say(NAMES[e.kind] || 'VEHICLE', e); this.callT = 6; return; }
    if (this.troopT <= 0) {
      const s = g.soldiers.find((q) => q.side === 'red' && q.alive && !this.called.has(q) && sees(q));
      if (s) {
        const n = g.soldiers.filter((q) => q.side === 'red' && q.alive && Math.hypot(q.x - s.x, q.z - s.z) < 60);
        for (const q of n) this.called.add(q);
        this.say(`${n.length} TROOPS`, s);
        this.troopT = 15; this.callT = 6;
        return;
      }
    }
    this.callT = 2;
  }

  /** The call over the radio, and the contact on the map. */
  say(what, e) {
    const g = this.game, P = g.player.st, p = e.st || e;
    this.called.add(e);
    g.squad.seen.set(e, g.time);
    const brg = Math.round(((Math.atan2(-(p.x - P.x), p.z - P.z) * 180 / Math.PI) + 360) % 360) % 360;
    const rng = Math.round(Math.hypot(p.x - P.x, p.z - P.z) / 10) * 10;
    g.say(`${this.cfg.call} ${what}, BEARING ${String(brg).padStart(3, '0')}, RANGE ${rng}, ELEVATION ${Math.round(p.y ?? 0)}.`, 'radio');
  }
}
