// The instruments over the view: each crew station's sight (the gunner's primary sight with its
// laser range and ammunition, the commander's CROWS display, the loader's ring sight, the
// driver's vision blocks and gauges), the compass, the turret's bearing over the hull, crew and
// radio messages, damage, and (when switched on) brackets on enemies the platoon has spotted.
import { clockText } from './daylight.js';
import * as THREE from 'three';
import { moraleWord } from './climate.js';
import { moraleBand } from './enemymorale.js';
import { AMMO } from './ballistics.js';
import { settings } from './storage.js';
import { WORLD } from './terrain.js';
import { SURFACES } from './ground.js';
import { hueOf } from './thermal.js';
import { replayLength } from './killcam.js';
import { groundHeight } from './terrain.js';

const $ = (id) => document.getElementById(id);

/** Breaks text into lines no wider than w on canvas context x, at most n of them (the last cut
 *  short with an ellipsis if it doesn't all fit). */
export function wrapText(x, text, w, n = 99) {
  const words = (text || '').split(/\s+/).filter(Boolean), out = [];
  let ln = '';
  for (const wd of words) {
    const t = ln ? ln + ' ' + wd : wd;
    if (ln && x.measureText(t).width > w) { out.push(ln); ln = wd; } else ln = t;
  }
  if (ln) out.push(ln);
  if (out.length > n) {
    const rest = out.slice(n - 1).join(' ');
    let last = rest;
    while (last.length > 4 && x.measureText(last + '…').width > w) last = last.slice(0, -1);
    out.length = n - 1; out.push(last === rest ? last : last.trimEnd() + '…');
  }
  return out;
}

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
    const inside = c.view === 'inside' && !g.after;
    const s = c.station;
    const kc = g.killcam && g.killcam.on, fo = g.flyover && g.flyover.on;
    $('hud').classList.toggle('cine', !!kc || !!fo || !!g.after);
    this.replayControls(kc);
    if (fo) this.flyCard(x, W, H, fo);
    else if (kc) this.killCard(x, W, H, kc);
    else if (s !== 'squad' && !g.after) {
      if (inside && s === 'gunner') { x.save(); this.gunnerSight(x, W, H); x.restore(); }
      else if (inside && s === 'commander') { x.save(); this.crowsSight(x, W, H); x.restore(); }
      else if (inside && s === 'driver') this.driverView(x, W, H);
      else if (inside && s === 'loader') this.ringSight(x, W, H);
      else this.chaseCue(x, W, H);
      if (settings().markers) this.markers(x, W, H);
      if (g.mission.cue) this.cue(x, W, H, g.mission.cue(g));
      for (const q of g.support.marks()) this.cue(x, W, H, q);
      for (const q of g.casevac.marks()) this.cue(x, W, H, q);
      if (g.squad) for (const q of g.squad.marks()) this.cue(x, W, H, q);
      this.compass(x, W, H);
      this.turretIcon(x, 172, 40);
    }
    $('map-wrap').classList.toggle('hidden', s !== 'squad');
    const mm = s !== 'squad' && !kc && !fo && settings().minimap;
    $('minimap').classList.toggle('hidden', !mm);
    if (mm) this.minimap();
    // the status panel
    const kmh = Math.round(Math.abs(st.speed) * 3.6);
    this.set('spd', `${kmh}<small> KM/H ${st.speed < -0.2 ? 'R' : Math.abs(st.speed) < 0.2 ? 'N' : 'D'}</small><small class="gnd">ON ${(SURFACES[P.surf] || SURFACES.packed).name}</small>`);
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
    if (g.climate) { const C = g.climate, hotc = C.temp >= 33, eng = P.st.stall > 0 ? ` · <b class="warn">ENGINE ${hotc ? 'OVERHEATED' : 'FROZEN'}</b>` : (P.strain || 0) > 0.7 ? ` · <b class="warn">ENGINE ${hotc ? 'HOT' : 'COLD'}</b>` : ''; this.set('climate', `${g.clock ? clockText(g.clock.hour) + ' · ' : ''}${C.temp}°C · ${C.hum}% RH · MORALE ${moraleWord(g.morale)}${g.redMorale && g.redMorale.peak > 0 && !(g.mission && g.mission.drill) ? ` · ENEMY ${moraleBand(g.redMorale.m)}` : ''}${eng}`); }
    this.set('objective', g.mission.objective ? g.mission.objective(g) : '');
    this.set('msgs', g.msgs.map((m) => `<div style="opacity:${Math.min(1, (4 - m.t) * 1.5)}">${m.text}</div>`).join(''));
    this.set('drv-state', c.drv === 'squad' ? 'WITH PLATOON' : c.drv === 'fwd' ? `FORWARD ${Math.round(c.drvSpeed * 100)}%` : c.drv === 'back' ? `REVERSE ${Math.round(c.drvSpeed * 100)}%` : 'STOPPED');
    this.set('zoom-btn', `ZOOM<small>${s === 'gunner' ? ['3X', '10X', '25X'][c.zoom.gunner] : ['WFOV', 'NFOV'][c.zoom.commander] || ''}</small>`);
    $('thermal-btn').classList.toggle('on', c.thermal);
    this.set('thermal-btn', `THERMAL<small>${c.thermal ? hueOf(c).id : "OFF"}</small>`);
    this.set('fire-btn', s === 'gunner' ? 'FIRE' : s === 'commander' ? '.50' : 'M240');
    $('hurt').classList.toggle('flash', c.hurt > 0.5);
    $('view-btn').classList.toggle('on', c.view === 'outside');
    let warn = '';
    if (!P.alive) warn = P.overturned ? 'ROLLED OVER' : 'KNOCKED OUT';
    else if (hp < 0.3) warn = 'ARMOUR CRITICAL';
    this.set('warn', warn);
  }

  /**
   * The minimap: 400 m round the tank, turned so the way you're looking is up. The ground's relief
   * (the platoon map's), roads, buildings, the platoon, enemies the platoon has seen in the last
   * few seconds, the mission's objectives, and your turret's line and field of view.
   */
  minimap() {
    const g = this.game, c = g.crew, st = g.player.st, cv = $('minimap');
    const dpr = Math.min(2, devicePixelRatio || 1);
    const S = cv.clientWidth || 112;
    if (cv.width !== Math.round(S * dpr)) { cv.width = cv.height = Math.round(S * dpr); }
    const x = cv.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, S, S);
    const R = S / 2, range = 400, k = (R - 3) / range;
    const yaw = c.station === 'commander' ? c.crowsYaw : c.station === 'gunner' ? st.aimYaw : c.station === 'driver' ? st.heading : st.heading + st.turretYaw + c.loaderYaw;
    // world → north-up map round the tank: east (-x) right, north (+z) up
    const mx = (wx) => -(wx - st.x) * k, my = (wz) => -(wz - st.z) * k;
    x.save();
    x.translate(R, R);
    x.beginPath(); x.arc(0, 0, R - 1, 0, Math.PI * 2); x.clip();
    x.fillStyle = 'rgba(20,24,16,0.75)'; x.fillRect(-R, -R, S, S);
    x.rotate(yaw); // the view's direction up
    const sq = g.squad;
    if (!g.world.mapBg) sq.background();
    const span = WORLD.size * 0.9;
    x.globalAlpha = 0.8;
    x.drawImage(g.world.mapBg, (st.x - span / 2) * k, (st.z - span / 2) * k, span * k, span * k);
    x.globalAlpha = 1;
    // the river, and its fords: pale bars across it
    const rv = g.world.river;
    if (rv) {
      x.strokeStyle = 'rgba(70,120,140,0.85)'; x.lineWidth = Math.max(2, rv.width * k); x.lineCap = 'round';
      x.beginPath(); rv.path.forEach(([wx, wz], i) => (i ? x.lineTo(mx(wx), my(wz)) : x.moveTo(mx(wx), my(wz)))); x.stroke();
      x.strokeStyle = '#e3d6a2'; x.lineWidth = 3; x.lineCap = 'butt';
      for (const f of rv.fords) {
        if (Math.abs(f.x - st.x) > range + 60 || Math.abs(f.z - st.z) > range + 60) continue;
        x.beginPath(); x.moveTo(mx(f.a[0]), my(f.a[1])); x.lineTo(mx(f.b[0]), my(f.b[1])); x.stroke();
      }
    }
    // the lakes, pale when frozen
    for (const L of g.world.lakes || []) {
      x.fillStyle = g.ice.thick > 0 ? 'rgba(205,225,235,0.9)' : 'rgba(70,120,140,0.85)';
      x.beginPath();
      for (let a = 0; a < 24; a++) {
        const t = a / 24 * Math.PI * 2, u = Math.cos(t) * L.rx, v = Math.sin(t) * L.rz, c = Math.cos(L.rot), s = Math.sin(L.rot);
        const px = mx(L.x + u * c - v * s), py = my(L.z + u * s + v * c);
        if (a) x.lineTo(px, py); else x.moveTo(px, py);
      }
      x.closePath(); x.fill();
    }
    // roads
    x.strokeStyle = 'rgba(105,80,52,0.9)'; x.lineWidth = 2;
    for (const r of g.world.roads) { x.beginPath(); r.forEach(([wx, wz], i) => (i ? x.lineTo(mx(wx), my(wz)) : x.moveTo(mx(wx), my(wz)))); x.stroke(); }
    // the bridges, over the roads: a stone span edged dark
    if (rv) {
      for (const br of rv.bridges) {
        if (Math.abs(br.x - st.x) > range + 60 || Math.abs(br.z - st.z) > range + 60) continue;
        for (const [col, w] of [['#3a3630', 6], ['#cfc6b2', 3.5]]) {
          x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'butt';
          x.beginPath(); x.moveTo(mx(br.a[0]), my(br.a[1])); x.lineTo(mx(br.b[0]), my(br.b[1])); x.stroke();
        }
      }
    }
    // buildings
    x.fillStyle = 'rgba(95,78,60,0.95)';
    for (const b of g.world.buildings) {
      if (b.wall || !b.alive || Math.abs(b.x - st.x) > range + 20 || Math.abs(b.z - st.z) > range + 20) continue;
      x.save(); x.translate(mx(b.x), my(b.z)); x.rotate(b.rot);
      x.fillRect(-b.hw * k, -b.hd * k, Math.max(1.5, b.hw * 2 * k), Math.max(1.5, b.hd * 2 * k));
      x.restore();
    }
    // the mission's objectives, and where to go next
    for (const o of [...(g.mission.marks ? g.mission.marks(g) : []), ...g.casevac.marks()]) {
      x.strokeStyle = o.color || '#ffd24a'; x.lineWidth = 1.5;
      x.beginPath(); x.arc(mx(o.x), my(o.z), Math.max(4, (o.r || 60) * k), 0, Math.PI * 2); x.stroke();
    }
    // the wingmen's lines of fire, for a few seconds after each shot
    if (g.squad) for (const q of g.squad.marks()) {
      x.strokeStyle = '#60c0ffb0'; x.lineWidth = 1; x.setLineDash([3, 3]);
      x.beginPath(); x.moveTo(mx(q.from.st.x), my(q.from.st.z)); x.lineTo(mx(q.x), my(q.z)); x.stroke();
      x.setLineDash([]);
    }
    const q = g.mission.cue && g.mission.cue(g);
    if (q) {
      // past the edge, pinned to the rim
      let px = mx(q.x), py = my(q.z);
      const d = Math.hypot(px, py), lim = R - 6;
      if (d > lim) { px *= lim / d; py *= lim / d; }
      x.fillStyle = '#ffb030'; x.beginPath(); x.arc(px, py, 4, 0, Math.PI * 2); x.fill();
    }
    const tri = (wx, wz, h, size, fill) => {
      x.save(); x.translate(mx(wx), my(wz)); x.rotate(-h);
      x.fillStyle = fill; x.beginPath(); x.moveTo(0, -size); x.lineTo(size * 0.7, size * 0.8); x.lineTo(-size * 0.7, size * 0.8); x.closePath(); x.fill();
      x.restore();
    };
    // enemies the platoon has seen in the last few seconds
    for (const e of [...g.units, ...g.hinds]) {
      if (e.side !== 'red' || !e.alive) continue;
      const t = sq.seen.get(e);
      if (t === undefined || g.time - t > 6) continue;
      if (Math.hypot(e.st.x - st.x, e.st.z - st.z) > range * 1.1) continue;
      x.save(); x.translate(mx(e.st.x), my(e.st.z)); x.rotate(Math.PI / 4 - yaw);
      x.fillStyle = g.crew.designated === e ? '#ffd24a' : '#ff4a3a';
      const s = e.kind === 'enemyTank' ? 3.6 : 3;
      x.fillRect(-s, -s, s * 2, s * 2);
      x.restore();
    }
    // the platoon
    for (const u of sq.members) if (u !== g.player && u.alive) tri(u.st.x, u.st.z, u.st.heading, 4.5, '#3a8ad8');
    x.restore();
    // our tank at the centre: the field of view, the turret's line, the hull
    x.save();
    x.translate(R, R);
    const fov = g.camera.fov * Math.PI / 180 * (innerWidth / innerHeight) / 2;
    x.fillStyle = 'rgba(255,240,200,0.12)';
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, -Math.PI / 2 - fov, -Math.PI / 2 + fov); x.closePath(); x.fill();
    const gunRel = st.heading + st.turretYaw - yaw;
    x.strokeStyle = '#ffe08a'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(-Math.sin(gunRel) * 13, -Math.cos(gunRel) * 13); x.stroke();
    x.rotate(-(st.heading - yaw));
    x.fillStyle = '#7fd0ff'; x.strokeStyle = '#0a1a2a'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(0, -6); x.lineTo(4.5, 5); x.lineTo(-4.5, 5); x.closePath(); x.fill(); x.stroke();
    x.restore();
    // the rim, north, the scale
    x.strokeStyle = 'rgba(240,235,210,0.6)'; x.lineWidth = 1.5;
    x.beginPath(); x.arc(R, R, R - 1, 0, Math.PI * 2); x.stroke();
    const na = yaw - Math.PI / 2; // where north is round the rim
    x.fillStyle = '#ffd24a'; x.font = 'bold 9px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('N', R + Math.cos(na) * (R - 8), R + Math.sin(na) * (R - 8));
    x.fillStyle = 'rgba(240,235,210,0.7)'; x.font = '8px monospace';
    x.fillText(`${range} m`, R, S - 9);
    x.textBaseline = 'alphabetic';
  }

  /** The gunner's primary sight. */
  /** Over the opening fly-over: the mission's name above, what's below us under it. */
  flyCard(x, W, H, f) {
    const bar = Math.round(H * 0.09), low = Math.round(H * 0.15);
    x.fillStyle = '#000'; x.fillRect(0, 0, W, bar); x.fillRect(0, H - low, W, low);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    // the title; then, once the card is gone, it stays up top
    const cardA = f.card ? Math.min(1, (3.6 - f.w) / 0.6) : 0;
    if (cardA < 1) {
      x.globalAlpha = 1 - cardA;
      x.fillStyle = '#e8c070'; x.font = `bold ${Math.round(bar * 0.36)}px monospace`;
      x.fillText(f.title, W / 2, bar / 2);
      x.globalAlpha = 1;
    }
    x.textAlign = 'right'; x.fillStyle = '#8a8478'; x.font = `${Math.round(bar * 0.24)}px monospace`;
    x.fillText('TAP TO SKIP', W - 16, bar / 2);
    // the opening card: the mission's name, and where and when
    if (cardA > 0) {
      x.save(); x.globalAlpha = cardA; x.textAlign = 'center';
      x.fillStyle = '#0008'; x.fillRect(0, H * 0.36, W, H * 0.24);
      x.fillStyle = '#e8c070'; x.font = `bold ${Math.round(H * 0.07)}px monospace`;
      x.fillText(f.title, W / 2, H * 0.45);
      if (f.when) { x.fillStyle = '#e8e2d0'; x.font = `${Math.round(H * 0.034)}px monospace`; x.fillText(f.when, W / 2, H * 0.53); }
      x.restore();
    }
    // the briefing, a sentence at a time, typed in along the bottom
    if (f.caption) {
      const fs = Math.max(12, Math.round(low * 0.2));
      x.font = `${fs}px monospace`; x.textAlign = 'center'; x.fillStyle = '#e8e2d0';
      const lines = wrapText(x, f.full, W - 120, 3);
      let left = f.caption.length;
      const y0 = H - low / 2 - ((lines.length - 1) * fs * 1.3) / 2;
      lines.forEach((ln, i) => {
        if (left <= 0) return;
        const shown = ln.slice(0, left);
        left -= ln.length + 1;
        // (typed from the left of the centred line, so the line doesn't shift as it fills)
        x.textAlign = 'left';
        x.fillText(shown, W / 2 - x.measureText(ln).width / 2, y0 + i * fs * 1.3);
      });
    }
    // the orders, in the corner for the whole flight
    if (f.showOrders && f.orders && f.orders.length) {
      const fs = Math.max(10, Math.round(H * 0.022)), bw = Math.min(W * 0.32, 360), pad = 10;
      x.font = `${fs}px monospace`;
      const items = f.orders.map((o) => wrapText(x, o.toUpperCase(), bw - pad * 2 - fs, 3));
      const n = items.reduce((a, l) => a + l.length, 0);
      const bh = pad * 2 + fs * 1.5 + n * fs * 1.3 + (items.length - 1) * fs * 0.4;
      x.fillStyle = '#000a'; x.fillRect(12, bar + 12, bw, bh);
      x.fillStyle = '#e8c070'; x.fillRect(12, bar + 12, 3, bh);
      x.textAlign = 'left'; x.textBaseline = 'top';
      x.font = `bold ${fs}px monospace`; x.fillText('ORDERS', 12 + pad, bar + 12 + pad);
      x.font = `${fs}px monospace`;
      let y = bar + 12 + pad + fs * 1.5;
      for (const lines of items) {
        x.fillStyle = '#e8c070'; x.fillText('▸', 12 + pad, y);
        x.fillStyle = '#e8e2d0';
        for (const ln of lines) { x.fillText(ln, 12 + pad + fs, y); y += fs * 1.3; }
        y += fs * 0.4;
      }
      x.textBaseline = 'middle';
    }
    // a marker on what we're flying to, named
    if (f.stop && !f.card) { x.save(); this.cue(x, W, H, { x: f.stop.x, y: groundHeight(f.stop.x, f.stop.z) + 4, z: f.stop.z, label: f.label }); x.restore(); }
  }

  /** Over the kill cam: black bars top and bottom, what it is, who did it, and how to skip it. */
  /** The replay's buttons (index.html, main.js): shown over the kill cam, kept up to date. */
  replayControls(k) {
    const el = $('replay');
    if (!el) return;
    el.classList.toggle('hidden', !k);
    if (!k) return;
    const playing = k.manual ? k.playing && k.rate > 0 : k.phase === 'replay';
    const play = $('rp-play'), txt = playing ? '❚❚' : '▶';
    if (play.textContent !== txt) play.textContent = txt;
    $('rp-slow').classList.toggle('on', !!k.slow);
    el.querySelector('[data-rp="rewind"]').classList.toggle('on', !!(k.manual && k.playing && k.rate < 0));
    const cam = k.cams[k.cam].label;
    if ($('rp-cam').textContent !== cam) $('rp-cam').textContent = cam;
  }

  killCard(x, W, H, k) {
    const bar = Math.round(H * 0.09);
    x.fillStyle = '#000'; x.fillRect(0, 0, W, bar); x.fillRect(0, H - bar, W, bar);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `bold ${Math.round(bar * 0.36)}px monospace`;
    x.fillStyle = k.phase === 'replay' ? '#ff4a3a' : '#e8e2d0';
    const blink = k.phase === 'replay' && Math.floor(k.w * 2) % 2 === 0 ? '● ' : '  ';
    x.fillText(k.phase === 'replay' ? `${blink}REPLAY` : 'KNOCKED OUT', W / 2, bar / 2);
    x.fillStyle = '#e8e2d0'; x.font = `${Math.round(bar * 0.3)}px monospace`;
    x.fillText(k.label, W / 2, H - bar / 2);
    x.textAlign = 'right'; x.fillStyle = '#8a8478'; x.font = `${Math.round(bar * 0.24)}px monospace`;
    if (k.manual) {
      // where in the record: seconds before the hit
      const to = k.end - k.t;
      x.fillText(to > 0.05 ? `HIT IN ${to.toFixed(1)} S` : 'THE HIT', W - 16, bar / 2);
    } else x.fillText('TAP TO SKIP', W - 16, H - bar / 2);
    // the hit: a white flash as the replay reaches it
    const left = k.manual ? (k.hitW !== undefined ? k.w - k.hitW : -1) : k.phase === 'replay' ? k.w - replayLength(k.span) : -1;
    if (left > -0.05 && left < 0.5) { x.fillStyle = `rgba(255,240,220,${(0.8 * (1 - Math.max(0, left) / 0.5)).toFixed(3)})`; x.fillRect(0, 0, W, H); }
  }

  gunnerSight(x, W, H) {
    const g = this.game, c = g.crew, st = g.player.st;
    const cx = W / 2, cy = H / 2;
    vignette(x, W, H, c.thermal);
    sightShadow(x, c);
    const col = c.thermal ? hueOf(c).ink : '#ff3a2a';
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
    x.fillText(`RNG ${rng}   ${gunState}   ${zoom}${c.thermal ? `   ${hueOf(c).id}` : ''}`, cx, cy + u * 3.8);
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
    sightShadow(x, c);
    const col = c.thermal ? hueOf(c).ink : '#7dff7a';
    x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.4;
    const u = Math.min(W, H) * 0.05;
    x.strokeRect(cx - u, cy - u * 0.7, u * 2, u * 1.4);
    line(x, cx - u * 3, cy, cx - u * 1.4, cy); line(x, cx + u * 1.4, cy, cx + u * 3, cy);
    line(x, cx, cy - u * 2.4, cx, cy - u); line(x, cx, cy + u, cx, cy + u * 2.4);
    line(x, cx - 6, cy, cx + 6, cy); line(x, cx, cy - 6, cx, cy + 6);
    x.font = 'bold 13px monospace'; x.textAlign = 'left';
    const az = ((-c.crowsYaw * 180 / Math.PI) % 360 + 360) % 360;
    x.textAlign = 'center';
    x.fillText(`AZ ${az.toFixed(0).padStart(3, '0')}  EL ${(c.crowsPitch * 180 / Math.PI).toFixed(1)}   .50 CAL ${c.cal50}   ${['WFOV', 'NFOV'][c.zoom.commander]}${c.thermal ? `  ${hueOf(c).id}` : ''}`, cx, cy + u * 3.4);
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
    for (const e of [...g.units, ...g.hinds]) {
      if (e.side !== 'red' || !e.alive || e.inert && !(g.mission && g.mission.drill)) continue;
      const t = g.squad.seen.get(e);
      if (t === undefined || g.time - t > 4) continue;
      this.v.set(e.st.x, e.st.y + 1.4, e.st.z).project(cam);
      if (this.v.z > 1 || Math.abs(this.v.x) > 1.1 || Math.abs(this.v.y) > 1.1) continue;
      const sx = (this.v.x * 0.5 + 0.5) * W, sy = (-this.v.y * 0.5 + 0.5) * H;
      const d = Math.hypot(e.st.x - cam.position.x, e.st.z - cam.position.z);
      const s = Math.max(9, Math.min(40, 2600 / d * (60 / cam.fov)));
      // (bolder through the thermal sight, where a thin red line is lost against the grey)
      x.strokeStyle = g.crew.designated === e ? '#ffd24a' : g.crew.thermal ? '#ff3a1e' : 'rgba(255,70,50,0.85)'; x.lineWidth = g.crew.thermal ? 2.5 : 1.5;
      const k = s * 0.4;
      x.beginPath();
      x.moveTo(sx - s, sy - s + k); x.lineTo(sx - s, sy - s); x.lineTo(sx - s + k, sy - s);
      x.moveTo(sx + s - k, sy - s); x.lineTo(sx + s, sy - s); x.lineTo(sx + s, sy - s + k);
      x.moveTo(sx - s, sy + s - k); x.lineTo(sx - s, sy + s); x.lineTo(sx - s + k, sy + s);
      x.moveTo(sx + s - k, sy + s); x.lineTo(sx + s, sy + s); x.lineTo(sx + s, sy + s - k);
      x.stroke();
      if (d < 4000) { x.fillStyle = x.strokeStyle; x.font = g.crew.thermal ? 'bold 11px monospace' : '10px monospace'; x.textAlign = 'center'; x.fillText(`${(d / 1000).toFixed(1)}`, sx, sy + s + 11); }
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
    x.fillStyle = q.color || '#ffb030'; x.strokeStyle = '#000a'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(sx, sy + 8); x.lineTo(sx - 8, sy - 4); x.lineTo(sx + 8, sy - 4); x.closePath(); x.fill(); x.stroke();
    x.font = 'bold 11px monospace'; x.textAlign = 'center';
    x.fillText(`${q.label} ${Math.round(d)} M`, sx, sy - 10);
  }

  compass(x, W) {
    const g = this.game, c = g.crew, st = g.player.st;
    const yaw = c.station === 'commander' ? c.crowsYaw : c.station === 'gunner' ? st.aimYaw : c.station === 'driver' ? st.heading : st.heading + st.turretYaw + c.loaderYaw;
    // bearing: 0 north (+z), clockwise toward east (-x)
    const brg = ((-yaw * 180 / Math.PI) % 360 + 360) % 360;
    // a wide tape at the top centre; where the station tabs reach the middle (narrow screens) it
    // drops below them, as wide, and the objective lines move down to make room
    const tabs = document.getElementById('stations'), tr = tabs && tabs.getBoundingClientRect();
    const cx = W / 2, room = tr && tr.width ? (tr.left - 8 - cx) * 2 : W;
    const low = room < 340;
    const y = low ? tr.bottom + 13 : 14, w = Math.min(low ? W * 0.52 : room, W * 0.6, 560);
    if (low !== this.compassLow) { this.compassLow = low; document.getElementById('hud').classList.toggle('compass-low', low); }
    x.save();
    // a dark band behind the tape, tall enough for the tick labels
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(cx - w / 2, y - 2, w, 25);
    x.beginPath(); x.rect(cx - w / 2, y - 14, w, 38); x.clip();
    x.strokeStyle = 'rgba(240,235,210,0.8)'; x.fillStyle = 'rgba(240,235,210,0.9)'; x.lineWidth = 1;
    x.font = '10px monospace'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    // about four pixels a degree: the wider the tape, the more of the horizon it shows
    const pxPerDeg = Math.max(3.4, w / 120), half = w / 2 / pxPerDeg + 5;
    for (let d = Math.floor(brg - half); d <= brg + half; d++) {
      if (d % 5) continue;
      const sx = cx + (d - brg) * pxPerDeg;
      const dd = ((d % 360) + 360) % 360;
      line(x, sx, y, sx, y + (dd % 15 ? 4 : 8));
      if (dd % 45 === 0) x.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][dd / 45], sx, y + 19);
      else if (dd % 15 === 0) x.fillText(String(dd).padStart(3, '0'), sx, y + 19);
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

/** Through the heat or night sight the marks are drawn in the picture's own hue, so a dark edge
 *  keeps them readable over bright, hot or green ground. */
function sightShadow(x, c) {
  if (!c.thermal) return;
  x.shadowColor = 'rgba(0,0,0,0.95)'; x.shadowBlur = 4; x.shadowOffsetX = 0; x.shadowOffsetY = 0;
}

function vignette(x, W, H, thermal, square) {
  const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (square ? 0.55 : 0.42), W / 2, H / 2, Math.max(W, H) * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, thermal ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0.85)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
}
