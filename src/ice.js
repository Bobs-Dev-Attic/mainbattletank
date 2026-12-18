// Ice on the river: in hard cold the Balkan river freezes over, in 6 m tiles. How thick it is
// follows the temperature (climate.js); ice that is too thin for what is on it cracks and gives
// way (a tank wants more than half a metre, a truck a third, a man hardly any), and explosions
// break it up too. A broken tile is open water again, so whatever was on it goes in. The ground
// under the ice is raised to it in terrain.js (ICE) so vehicles and men stand on it.
import * as THREE from 'three';
import { ICE, TILE, iceKey, riverX, riverLevel, RIVER_HALF, iceAt, terrainId, LAKES, lakeNorm, waterLevel } from './terrain.js';
import { play } from './audio.js';

/** Ice thickness (m) the cold makes: none above -2 °C. */
export const iceThickness = (temp) => (temp <= -2 ? Math.min(1.4, (-temp - 1) * 0.06) : 0);
/** Ice a thing of this kind needs to bear it (m). */
export const NEED = { abrams: 0.55, enemyTank: 0.55, ifv: 0.4, truck: 0.3, soldier: 0.06 };

function crackTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#e4eff4'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(120,150,170,0.55)'; g.lineWidth = 1;
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 7; i++) {
    let x = r() * 64, y = r() * 64, a = r() * 6.28;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Ice {
  constructor(game) {
    this.game = game;
    this.mesh = null;
    this.index = new Map();
    this.thick = 0;
    this.creak = 0;
  }

  set(thick) {
    this.clear();
    const g = this.game;
    if (terrainId() !== 'hills' || thick <= 0.03) return;
    this.thick = thick;
    ICE.on = true;
    const pts = [];
    for (let tz = Math.floor(-1550 / TILE); tz < Math.floor(1550 / TILE); tz++) {
      const zc = (tz + 0.5) * TILE;
      for (let tx = Math.floor((riverX(zc) - RIVER_HALF) / TILE) - 1; tx <= Math.ceil((riverX(zc) + RIVER_HALF) / TILE) + 1; tx++) {
        const xc = (tx + 0.5) * TILE;
        if (Math.abs(xc - riverX(zc)) < RIVER_HALF) pts.push([xc, zc]);
      }
    }
    // and the lakes: every tile whose middle is inside one
    for (const L of LAKES) {
      const R = Math.max(L.rx, L.rz);
      for (let tz = Math.floor((L.z - R) / TILE); tz <= Math.ceil((L.z + R) / TILE); tz++) {
        for (let tx = Math.floor((L.x - R) / TILE); tx <= Math.ceil((L.x + R) / TILE); tx++) {
          const xc = (tx + 0.5) * TILE, zc = (tz + 0.5) * TILE;
          if (lakeNorm(L, xc, zc) < 0.96) pts.push([xc, zc, L.level]);
        }
      }
    }
    const geo = new THREE.PlaneGeometry(TILE, TILE).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: crackTexture(), transparent: true, opacity: 0.93 });
    const mesh = new THREE.InstancedMesh(geo, mat, pts.length);
    const m = new THREE.Matrix4(), col = new THREE.Color();
    pts.forEach(([x, z, lv], i) => {
      m.makeTranslation(x, (lv ?? riverLevel(z)) + 0.06, z);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.setHSL(0.55, 0.3, 0.86 + ((i * 2654435761) % 100) / 1400));
      this.index.set(iceKey(x, z), i);
    });
    mesh.frustumCulled = false;
    g.world.scene.add(mesh);
    this.mesh = mesh;
  }

  clear() {
    if (this.mesh) { this.game.world.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
    this.mesh = null; this.index.clear();
    ICE.on = false; ICE.broken.clear();
    this.thick = 0;
  }

  /** Break the tiles within r of (x, z). */
  breakAt(x, z, r) {
    if (!this.mesh) return 0;
    let n = 0;
    const m = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let xx = x - r; xx <= x + r + TILE; xx += TILE) {
      for (let zz = z - r; zz <= z + r + TILE; zz += TILE) {
        const key = iceKey(xx, zz);
        if (ICE.broken.has(key) || !this.index.has(key)) continue;
        if (Math.hypot(xx - x, zz - z) > r + TILE * 0.7) continue;
        ICE.broken.add(key);
        this.mesh.setMatrixAt(this.index.get(key), m);
        n++;
      }
    }
    if (n) {
      this.mesh.instanceMatrix.needsUpdate = true;
      const g = this.game, y = (waterLevel(x, z) ?? riverLevel(z)) + 0.1;
      g.effects.splash(x, y, z, 0, 0, 1.2 + Math.min(2, n * 0.1));
      g.effects.bricksFrom({ x, y, z }, '#dbe9ef', Math.min(14, 3 + n), 6, null, 0.12);
      play('ice_crack', { at: { x, y, z }, ref: 60, vol: 1 });
    }
    return n;
  }

  /** An explosion: it breaks ice up to its size (thicker ice takes a bigger one). */
  blast(P, r, dmg) {
    if (!this.mesh || Math.abs(P.y - (waterLevel(P.x, P.z) ?? -999)) > 4) return;
    if (dmg * r < this.thick * 350) return;
    this.breakAt(P.x, P.z, Math.min(r, 8 + this.thick * 6) * 0.8);
  }

  update(dt) {
    if (!this.mesh) return;
    const g = this.game;
    this.creak -= dt;
    for (const u of g.units) {
      if (!u.alive || !u.st) continue;
      const st = u.st, lv = iceAt(st.x, st.z);
      if (lv === null || Math.abs(st.y - lv) > 0.8) { u.iceT = 0; continue; }
      const ratio = (NEED[u.kind] || NEED.truck) / this.thick;
      if (ratio > 1) u.iceT = (u.iceT || 0) + dt;
      else if (ratio > 0.7 && Math.random() < dt * 0.15 * ratio) u.iceT = (u.iceT || 0) + 0.5;
      else u.iceT = Math.max(0, (u.iceT || 0) - dt);
      if (u.iceT > 0.25 && u.iceT - dt <= 0.25 && this.creak <= 0) {
        this.creak = 3;
        play('ice_crack', { at: { x: st.x, y: st.y, z: st.z }, ref: 40, vol: 0.5 });
        if (u === g.player) g.radioCall('ICE IS CRACKING UNDER US! GET OFF IT!', 'vo_crew_ice_cracking');
      }
      if (u.iceT > 1) {
        u.iceT = 0;
        this.breakAt(st.x, st.z, u.spec.length * 0.5 + 1.5);
        if (u === g.player) g.report('THE ICE HAS GONE! WE ARE IN THE WATER!', 'vo_ice_through');
      }
    }
    // a man's weight on thin ice
    if (this.thick < NEED.soldier * 1.3) {
      for (const s of g.soldiers) {
        if (!s.alive || iceAt(s.x, s.z) === null || Math.random() > dt * 0.3) continue;
        this.breakAt(s.x, s.z, 1.5);
      }
    }
  }
}
