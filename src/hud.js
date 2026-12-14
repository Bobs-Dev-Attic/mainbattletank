// The instruments over the view: each crew station's sight (the gunner's primary sight with its
// laser range and ammunition, the commander's CROWS display, the loader's ring sight, the
// driver's vision blocks and gauges), the compass, the turret's bearing over the hull, crew and
// radio messages, damage, and (when switched on) brackets on enemies the platoon has spotted.
import * as THREE from 'three';
import { AMMO } from './ballistics.js';
import { settings } from './storage.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor(game) {
    this.game = game;
    this.canvas = $('overlay');
    this.ctx = this.canvas.getContext('2d');
    this.v = new THREE.Vector3();
    this.last = {};
  }

  station(s) {
    for (const b of document.querySelectorAll('#stations button')) b.classList.toggle('on', b.dataset.st === s);
  }

  set(id, text) { if (this.last[id] !== text) { this.last[id] = text; $(id).innerHTML = text; } }

  update() {
    const g = this.game, c = g.crew, P = g.player, st = P.st;
    const cv = this.canvas;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = innerWidth, H = innerHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = this.ctx;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, W, H);
    const inside = c.view === 'inside';
    const s = c.station;
    if (s !== 'squad') {
      if (inside && s === 'gunner') this.gunnerSight(x, W, H);
      else if (inside && s === 'commander') this.crowsSight(x, W, H);
      else if (inside && s === 'driver') this.driverView(x, W, H);
      else if (inside && s === 'loader') this.ringSight(x, W, H);
      else this.chaseCue(x, W, H);
      if (settings().markers) this.markers(x, W, H);
      if (g.mission.cue) this.cue(x, W, H, g.mission.cue(g));
      this.compass(x, W, H);
      this.turretIcon(x, 172, 40);
    }
    $('map-wrap').classList.toggle('hidden', s !== 'squad');
    // the status panel
    const kmh = Math.round(Math.abs(st.speed) * 3.6);
    this.set('spd', `${kmh}<small> KM/H ${st.speed < -0.2 ? 'R' : Math.abs(st.speed) < 0.2 ? 'N' : 'D'}</small>`);
    const hp = Math.max(0, P.hp / P.maxHp);
    $('hp').style.width = `${hp * 100}%`;
    $('hp').classList.toggle('low', hp < 0.35);
    const ammo = (k) => `<span class="${c.next === k ? 'sel' : ''}${c.loaded === k ? ' ld' : ''}">${AMMO[k].name} ${c.stock[k] + (c.loaded === k ? 1 : 0)}</span>`;
    this.set('ammo', `${ammo('sabot')}${ammo('heat')}${ammo('he')}`);
    const state = c.loaded ? `<b class="up">${AMMO[c.loaded].name} UP</b>` : c.loadT > 0 ? `<b class="ldg">LOADING ${AMMO[c.next].name}</b>` : '<b class="ldg">NO ROUNDS</b>';
    this.set('gun-state', state);
    const mg = s === 'commander' ? `.50 CAL ${c.cal50}` : s === 'loader' ? `M240 ${c.m240}` : `COAX ${c.coax}`;
    this.set('mg-state', mg);
    this.set('score', `${g.score}`);
    this.set('objective', g.mission.objective ? g.mission.objective(g) : '');
    this.set('msgs', g.msgs.map((m) => `<div style="opacity:${Math.min(1, (4 - m.t) * 1.5)}">${m.text}</div>`).join(''));
    this.set('drv-state', c.drv === 'squad' ? 'WITH PLATOON' : c.drv === 'fwd' ? `FORWARD ${Math.round(c.drvSpeed * 100)}%` : c.drv === 'back' ? 'REVERSE' : 'STOPPED');
    this.set('zoom-btn', `ZOOM<small>${s === 'gunner' ? ['3X', '10X', '25X'][c.zoom.gunner] : ['WFOV', 'NFOV'][c.zoom.commander] || ''}</small>`);
    $('thermal-btn').classList.toggle('on', c.thermal);
    this.set('fire-btn', s === 'gunner' ? 'FIRE' : s === 'commander' ? '.50' : 'M240');
    $('hurt').classList.toggle('flash', c.hurt > 0.5);
    $('view-btn').classList.toggle('on', c.view === 'outside');
    let warn = '';
    if (!P.alive) warn = 'KNOCKED OUT';
    else if (hp < 0.3) warn = 'ARMOUR CRITICAL';
    this.set('warn', warn);
  }

  /** The gunner's primary sight. */
  gunnerSight(x, W, H) {
    const g = this.game, c = g.crew, st = g.player.st;
    const cx = W / 2, cy = H / 2;
    vignette(x, W, H, c.thermal);
    const col = c.thermal ? '#ffffff' : '#ff3a2a';
    x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.6;
    // the aiming cross: a gap in the middle, stadia ticks
    const u = Math.min(W, H) * 0.06;
    line(x, cx - u * 4, cy, cx - u * 0.5, cy); line(x, cx + u * 0.5, cy, cx + u * 4, cy);
    line(x, cx, cy + u * 0.5, cx, cy + u * 3);
    line(x, cx, cy - u * 3, cx, cy - u * 1.2);
    for (let k = 1; k <= 3; k++) { line(x, cx - u * k, cy - 4, cx - u * k, cy + 4); line(x, cx + u * k, cy - 4, cx + u * k, cy + 4); }
    x.beginPath(); x.arc(cx, cy, 1.8, 0, Math.PI * 2); x.fill();
    // readouts along the bottom
    x.font = 'bold 14px monospace'; x.textAlign = 'center';
    const rng = c.range ? String(c.range).padStart(4, '0') : '----';
    const gunState = c.loaded ? `${AMMO[c.loaded].name}  READY` : `${AMMO[c.next].name}  LOADING`;
    const zoom = ['3X', '10X', '25X'][c.zoom.gunner];
    x.fillText(`RNG ${rng}   ${gunState}   ${zoom}${c.thermal ? '   WHT' : ''}`, cx, cy + u * 3.8);
    if (Math.abs(st.fcsLead || 0) > 0.0004) { x.fillText('LEAD', cx + u * 4.8, cy + 5); }
    if (c.fcs === 'manual' && c.rangeAge < 1.2) x.fillText('LASE', cx - u * 4.8, cy + 5);
    // where the gun really points while the turret catches up
    const gw = { yaw: st.heading + st.turretYaw - (st.fcsLead || 0), pitch: st.gunPitch + st.pitch * Math.cos(st.turretYaw) + st.roll * Math.sin(st.turretYaw) - (st.fcsElev || 0) };
    const dy = gw.yaw - st.aimYaw, dp = gw.pitch - st.aimPitch;
    const fovR = this.game.camera.fov * Math.PI / 180;
    const px = cx - Math.atan2(Math.sin(dy), Math.cos(dy)) / fovR * H, py = cy - dp / fovR * H;
    if (Math.hypot(px - cx, py - cy) > 6) { x.strokeRect(px - 6, py - 6, 12, 12); }
  }

  /** The commander's CROWS display. */
  crowsSight(x, W, H) {
    const g = this.game, c = g.crew;
    const cx = W / 2, cy = H / 2;
    vignette(x, W, H, c.thermal, true);
    const col = c.thermal ? '#ffffff' : '#7dff7a';
    x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.4;
    const u = Math.min(W, H) * 0.05;
    x.strokeRect(cx - u, cy - u * 0.7, u * 2, u * 1.4);
    line(x, cx - u * 3, cy, cx - u * 1.4, cy); line(x, cx + u * 1.4, cy, cx + u * 3, cy);
    line(x, cx, cy - u * 2.4, cx, cy - u); line(x, cx, cy + u, cx, cy + u * 2.4);
    line(x, cx - 6, cy, cx + 6, cy); line(x, cx, cy - 6, cx, cy + 6);
    x.font = 'bold 13px monospace'; x.textAlign = 'left';
    const az = ((-c.crowsYaw * 180 / Math.PI) % 360 + 360) % 360;
    x.textAlign = 'center';
    x.fillText(`AZ ${az.toFixed(0).padStart(3, '0')}  EL ${(c.crowsPitch * 180 / Math.PI).toFixed(1)}   .50 CAL ${c.cal50}   ${['WFOV', 'NFOV'][c.zoom.commander]}${c.thermal ? '  WHT' : ''}`, cx, cy + u * 3.4);
    x.textAlign = 'center';
    if (c.designated && c.designated.alive) x.fillText('TARGET HANDED OFF TO GUNNER', cx, 92);
  }

  ringSight(x, W, H) {
    const cx = W / 2, cy = H / 2 + H * 0.04;
    x.strokeStyle = 'rgba(255,240,200,0.75)'; x.lineWidth = 1.5;
    x.beginPath(); x.arc(cx, cy, 22, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.arc(cx, cy, 2, 0, Math.PI * 2); x.stroke();
  }

  driverView(x, W, H) {
    const g = this.game, st = g.player.st;
    // the three vision blocks
    x.fillStyle = '#0b0c09';
    x.fillRect(0, 0, W, H * 0.2);
    x.fillRect(0, H * 0.72, W, H * 0.28);
    for (const k of [1, 2]) x.fillRect(W * (k / 3) - 9, 0, 18, H);
    x.strokeStyle = '#2a2b24'; x.lineWidth = 4; x.strokeRect(2, H * 0.2, W - 4, H * 0.52);
    // gauges on the panel below
    const kmh = Math.abs(st.speed) * 3.6;
    const gx = W * 0.5, gy = H * 0.89, r = Math.min(H * 0.1, 60);
    x.strokeStyle = '#c8c09a'; x.lineWidth = 2;
    x.beginPath(); x.arc(gx, gy, r, Math.PI * 0.8, Math.PI * 2.2); x.stroke();
    const a = Math.PI * 0.8 + Math.min(1, kmh / 80) * Math.PI * 1.4;
    x.strokeStyle = '#ff6a3a';
    line(x, gx, gy, gx + Math.cos(a) * r * 0.9, gy + Math.sin(a) * r * 0.9);
    x.fillStyle = '#e8e0c0'; x.font = 'bold 13px monospace'; x.textAlign = 'center';
    x.fillText(`${Math.round(kmh)} KM/H`, gx, gy + r * 0.45);
    x.textAlign = 'left';
    x.fillText(`TURBINE ${Math.round(40 + st.rpm * 60)}%`, W * 0.08, H * 0.82);
    x.fillText(`PITCH ${(st.pitch * 57.3).toFixed(0)}°  ROLL ${(st.roll * 57.3).toFixed(0)}°`, W * 0.08, H * 0.87);
  }

  /** Outside: a cue where the station's weapon points. */
  chaseCue(x, W, H) {
    const g = this.game, c = g.crew, P = g.player;
    let anc = null;
    if (c.station === 'gunner') anc = P.model.muzzle;
    else if (c.station === 'commander') anc = P.model.crowsMuzzle;
    else if (c.station === 'loader') anc = P.model.loaderMuzzle;
    if (!anc) return;
    anc.updateWorldMatrix(true, false);
    const p = new THREE.Vector3().setFromMatrixPosition(anc.matrixWorld);
    const d = new THREE.Vector3(0, 0, 1).transformDirection(anc.matrixWorld);
    const dist = c.station === 'gunner' ? (c.range || 1500) : 400;
    this.v.copy(p).addScaledVector(d, dist).project(g.camera);
    if (this.v.z > 1) return;
    const sx = (this.v.x * 0.5 + 0.5) * W, sy = (-this.v.y * 0.5 + 0.5) * H;
    x.strokeStyle = 'rgba(255,90,60,0.9)'; x.lineWidth = 1.6;
    x.beginPath(); x.arc(sx, sy, 10, 0, Math.PI * 2); x.stroke();
    line(x, sx - 16, sy, sx - 6, sy); line(x, sx + 6, sy, sx + 16, sy);
  }

  /** Brackets on enemies the platoon has spotted. */
  markers(x, W, H) {
    const g = this.game, cam = g.camera;
    for (const e of g.units) {
      if (e.side !== 'red' || !e.alive || e.inert && g.missionKey !== 'range') continue;
      const t = g.squad.seen.get(e);
      if (t === undefined || g.time - t > 4) continue;
      this.v.set(e.st.x, e.st.y + 1.4, e.st.z).project(cam);
      if (this.v.z > 1 || Math.abs(this.v.x) > 1.1 || Math.abs(this.v.y) > 1.1) continue;
      const sx = (this.v.x * 0.5 + 0.5) * W, sy = (-this.v.y * 0.5 + 0.5) * H;
      const d = Math.hypot(e.st.x - cam.position.x, e.st.z - cam.position.z);
      const s = Math.max(9, Math.min(40, 2600 / d * (60 / cam.fov)));
      x.strokeStyle = g.crew.designated === e ? '#ffd24a' : 'rgba(255,70,50,0.85)'; x.lineWidth = 1.5;
      const k = s * 0.4;
      x.beginPath();
      x.moveTo(sx - s, sy - s + k); x.lineTo(sx - s, sy - s); x.lineTo(sx - s + k, sy - s);
      x.moveTo(sx + s - k, sy - s); x.lineTo(sx + s, sy - s); x.lineTo(sx + s, sy - s + k);
      x.moveTo(sx - s, sy + s - k); x.lineTo(sx - s, sy + s); x.lineTo(sx - s + k, sy + s);
      x.moveTo(sx + s - k, sy + s); x.lineTo(sx + s, sy + s); x.lineTo(sx + s, sy + s - k);
      x.stroke();
      if (d < 4000) { x.fillStyle = x.strokeStyle; x.font = '10px monospace'; x.textAlign = 'center'; x.fillText(`${(d / 1000).toFixed(1)}`, sx, sy + s + 11); }
    }
  }

  /** Where the mission wants you to go next (the practice course's gates). */
  cue(x, W, H, q) {
    if (!q) return;
    const cam = this.game.camera;
    this.v.set(q.x, q.y, q.z).project(cam);
    const behind = this.v.z > 1;
    let sx = (this.v.x * 0.5 + 0.5) * W, sy = (-this.v.y * 0.5 + 0.5) * H;
    if (behind) { sx = W - sx; sy = H - 60; }
    sx = Math.max(40, Math.min(W - 40, sx)); sy = Math.max(110, Math.min(H - 90, sy));
    const d = Math.hypot(q.x - cam.position.x, q.z - cam.position.z);
    x.fillStyle = '#ffb030'; x.strokeStyle = '#000a'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(sx, sy + 8); x.lineTo(sx - 8, sy - 4); x.lineTo(sx + 8, sy - 4); x.closePath(); x.fill(); x.stroke();
    x.font = 'bold 11px monospace'; x.textAlign = 'center';
    x.fillText(`${q.label} ${Math.round(d)} M`, sx, sy - 10);
  }

  compass(x, W) {
    const g = this.game, c = g.crew, st = g.player.st;
    const yaw = c.station === 'commander' ? c.crowsYaw : c.station === 'gunner' ? st.aimYaw : c.station === 'driver' ? st.heading : st.heading + st.turretYaw + c.loaderYaw;
    // bearing: 0 north (+z), clockwise toward east (-x)
    const brg = ((-yaw * 180 / Math.PI) % 360 + 360) % 360;
    const w = Math.min(320, W * 0.34), cx = W / 2, y = 22;
    x.save();
    x.beginPath(); x.rect(cx - w / 2, y - 14, w, 30); x.clip();
    x.strokeStyle = 'rgba(240,235,210,0.8)'; x.fillStyle = 'rgba(240,235,210,0.9)'; x.lineWidth = 1;
    x.font = '10px monospace'; x.textAlign = 'center';
    const pxPerDeg = w / 90;
    for (let d = Math.floor(brg - 50); d <= brg + 50; d++) {
      if (d % 5) continue;
      const sx = cx + (d - brg) * pxPerDeg;
      const dd = ((d % 360) + 360) % 360;
      line(x, sx, y, sx, y + (dd % 15 ? 4 : 8));
      if (dd % 45 === 0) x.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][dd / 45], sx, y + 18);
      else if (dd % 15 === 0) x.fillText(String(dd), sx, y + 18);
    }
    x.restore();
    x.fillStyle = '#ffd24a';
    x.beginPath(); x.moveTo(cx, y - 2); x.lineTo(cx - 5, y - 9); x.lineTo(cx + 5, y - 9); x.fill();
  }

  /** The turret's bearing over the hull, as on the M1's displays. */
  turretIcon(x, cx, cy) {
    const st = this.game.player.st;
    x.save();
    x.translate(cx, cy);
    x.strokeStyle = 'rgba(240,235,210,0.85)'; x.lineWidth = 1.5;
    x.strokeRect(-10, -16, 20, 32); // the hull, nose up
    x.rotate(-st.turretYaw);
    x.fillStyle = 'rgba(240,235,210,0.85)';
    x.beginPath(); x.arc(0, 0, 7, 0, Math.PI * 2); x.fill();
    x.fillRect(-1.5, -26, 3, 22);
    x.restore();
  }
}

function line(x, a, b, c, d) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }

function vignette(x, W, H, thermal, square) {
  const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (square ? 0.55 : 0.42), W / 2, H / 2, Math.max(W, H) * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, thermal ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0.85)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
}
