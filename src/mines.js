// Minefields: anti-tank mines half-buried in the sand. A tank or truck that rolls over one has a
// track blown off and takes a hard knock from underneath. The mines show as dark discs in the
// ground, if you are looking, and the commander calls a field out as the tank closes on it. The
// platoon knows where they are and drives round; the enemy's vehicles don't.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';
import { AMMO } from './ballistics.js';

const TRIP = 1.7, WARN = 150, DMG = 150;
const GEO = new THREE.CylinderGeometry(0.4, 0.4, 0.12, 10);
const MAT = new THREE.MeshLambertMaterial({ color: '#3a3a2c' });

export class Mines {
  constructor(game) { this.game = game; this.fields = []; this.mesh = null; }

  clear() {
    if (this.mesh) { this.game.world.scene.remove(this.mesh); this.mesh.dispose(); this.mesh = null; }
    this.fields = [];
  }

  /** Lay n mines at random in a field of radius r. */
  field(x, z, r, n = 24) {
    const f = { x, z, r, mines: [], warned: false };
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r;
      const mx = x + Math.cos(a) * d, mz = z + Math.sin(a) * d;
      f.mines.push({ x: mx, z: mz, y: groundHeight(mx, mz), live: true });
    }
    this.fields.push(f);
    this.build();
    return f;
  }

  build() {
    const g = this.game, all = this.fields.flatMap((f) => f.mines);
    if (this.mesh) { g.world.scene.remove(this.mesh); this.mesh.dispose(); }
    this.mesh = new THREE.InstancedMesh(GEO, MAT, Math.max(1, all.length));
    this.mesh.frustumCulled = false;
    const m = new THREE.Matrix4();
    all.forEach((p, i) => { m.makeTranslation(p.x, p.y + 0.02, p.z); this.mesh.setMatrixAt(i, m); });
    this.mesh.count = all.length;
    g.world.scene.add(this.mesh);
    this.all = all;
  }

  /** Is (x, z), with a vehicle's half-width r, inside a field the platoon knows of? */
  blocked(x, z, r) {
    for (const f of this.fields) if (Math.hypot(x - f.x, z - f.z) < f.r + r + 8) return true;
    return false;
  }

  update() {
    if (!this.fields.length) return;
    const g = this.game, P = g.player && g.player.st;
    for (const f of this.fields) {
      if (!f.warned && P && g.player.alive && Math.hypot(P.x - f.x, P.z - f.z) < f.r + WARN) {
        f.warned = true;
        g.radioCall('COMMANDER: MINEFIELD AHEAD! DARK DISCS IN THE SAND. GO ROUND IT.', 'vo_minefield');
      }
    }
    let gone = false;
    for (const u of g.units) {
      if (!u.alive || !u.st || (u.kind !== 'abrams' && u.kind !== 'enemyTank' && u.kind !== 'ifv' && u.kind !== 'truck')) continue;
      for (const f of this.fields) {
        if (Math.hypot(u.st.x - f.x, u.st.z - f.z) > f.r + 4) continue;
        for (const m of f.mines) {
          if (!m.live || Math.hypot(u.st.x - m.x, u.st.z - m.z) > TRIP) continue;
          m.live = false; gone = true;
          this.blow(u, m);
          break;
        }
      }
    }
    if (gone) this.refresh();
  }

  blow(u, m) {
    const g = this.game, p = new THREE.Vector3(m.x, m.y + 0.3, m.z);
    g.effects.explosion(p, 0.9, { secondary: 0, scar: true });
    play('thunder_crack', { at: p, ref: 60, vol: 1 });
    g.shockwave(p, 8, 150, null);
    if (u.st.mobility > 0.5) u.st.mobility = 0.45;
    if (u === g.player) { g.report('DRIVER: MINE! THE TRACK IS BLOWN!', 'vo_track_damaged'); g.crew.shake = 1.2; }
    g.damageUnit(u, DMG * (0.8 + Math.random() * 0.4), null, { through: true, face: 'bottom', ammo: AMMO.he, p });
  }

  /** Hide the discs of the mines that have gone off. */
  refresh() {
    const m = new THREE.Matrix4(), z = new THREE.Matrix4().makeScale(0, 0, 0);
    this.all.forEach((p, i) => { if (p.live) m.makeTranslation(p.x, p.y + 0.02, p.z); else m.copy(z); this.mesh.setMatrixAt(i, p.live ? m : z); });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
