// The platoon: four Abrams, the player's tank leading. From the PLATOON station the player
// orders them on a tactical map: a formation (wedge, line, column, echelon), FOLLOW ME (they
// keep station on the player's tank), MOVE (tap the map: the whole platoon goes there in
// formation, the player's own tank too when its computer driver has the wheel), HOLD, and
// WEAPONS FREE or HOLD FIRE. The map shows the ground, the town and roads, the platoon, and the
// enemy wherever the platoon has seen him.
import { WORLD, GRID, vertexHeight } from './terrain.js';
import { hasRecording, voiceRemaining } from './audio.js';

// slots: (right, forward) metres from the leader, in the leader's heading
const FORMATIONS = {
  wedge: { name: 'WEDGE', slots: [[0, 0], [-40, -35], [40, -35], [0, -70], [-80, -70], [80, -70]] },
  line: { name: 'LINE', slots: [[0, 0], [-45, 0], [45, 0], [90, 0], [-90, 0], [135, 0]] },
  column: { name: 'COLUMN', slots: [[0, 0], [0, -40], [0, -80], [0, -120], [0, -160], [0, -200]] },
  echelon: { name: 'ECHELON R', slots: [[0, 0], [38, -30], [76, -60], [114, -90], [152, -120], [190, -150]] },
};
const ORDER = ['wedge', 'line', 'column', 'echelon'];

export class Squad {
  constructor(game) {
    this.game = game;
    this.canvas = document.getElementById('map');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.addEventListener('pointerdown', (e) => this.tap(e));
    for (const b of document.querySelectorAll('[data-sq]')) {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game.controls.push(`sq:${b.dataset.sq}`); });
    }
  }

  reset() {
    this.formation = 'wedge';
    this.mode = 'follow'; // 'follow' | 'move' | 'hold'
    this.wp = null;
    this.weaponsFree = true;
    this.speed = 0.7;
    this.seen = new Map(); // enemy → time last seen
    this.members = this.game.units.filter((u) => u.side === 'blue' && !u.convoy);
    this.buttons();
  }

  get leader() { return this.game.player; }

  /** The platoon's tanks (not the convoy or fire support), the ones the player can lead. */
  tanks() { return this.members.filter((u) => u.kind === 'abrams' && !u.support); }

  command(c) {
    const g = this.game;
    if (c === 'formation') { this.formation = ORDER[(ORDER.indexOf(this.formation) + 1) % ORDER.length]; this.call(`PLATOON, ${FORMATIONS[this.formation].name}.`, `vo_plt_${this.formation}`); }
    else if (c === 'follow') { this.mode = 'follow'; this.wp = null; if (g.crew.drv === 'squad') g.crew.drv = 'stop'; this.call('PLATOON, FOLLOW ME.', 'vo_plt_follow'); this.ack(); }
    else if (c === 'hold') { this.mode = 'hold'; this.wp = null; if (g.crew.drv === 'squad') g.crew.drv = 'stop'; this.call('PLATOON, HALT. HOLD HERE.', 'vo_plt_hold'); this.ack(); }
    else if (c === 'weapons') { this.weaponsFree = !this.weaponsFree; this.call(this.weaponsFree ? 'PLATOON, WEAPONS FREE.' : 'PLATOON, HOLD FIRE.', this.weaponsFree ? 'vo_plt_weapons_free' : 'vo_plt_hold_fire'); this.ack(); }
    else if (c === 'speed') { this.speed = this.speed > 0.8 ? 0.45 : this.speed > 0.5 ? 1 : 0.7; this.call(`PLATOON, ${this.speed > 0.8 ? 'FULL SPEED' : this.speed > 0.5 ? 'NORMAL SPEED' : 'SLOW'}.`, this.speed > 0.8 ? 'vo_plt_speed' : null); }
    else if (c === 'lead') g.cycleLead();
    else if (c === 'repair') g.orderRepair();
    else if (c === 'self') {
      // whether our own driver goes with the platoon's moves
      g.crew.drv = g.crew.drv === 'squad' ? 'stop' : 'squad';
      g.say(g.crew.drv === 'squad' ? 'DRIVER: MOVING WITH THE PLATOON.' : 'DRIVER: STOPPING.');
    }
    this.buttons();
  }

  /** An order over the radio: spoken if recorded, else the squelch. */
  call(text, id) { this.game.say(text, hasRecording(id) ? id : 'radio'); }

  /** A wingman answers once the order has been said. */
  ack() { setTimeout(() => this.game.running && this.game.voice(Math.random() < 0.5 ? 'vo_roger' : 'vo_moving'), Math.max(0.9, voiceRemaining() + 0.3) * 1000); }

  buttons() {
    const set = (k, t) => { const el = document.querySelector(`[data-sq="${k}"]`); if (el && el.dataset.t !== t) { el.dataset.t = t; el.innerHTML = t; } };
    const g = this.game, P = g.player, R = g.repair;
    if (P) {
      set('lead', `LEAD<small>${P.name}</small>`);
      set('repair', R ? `REPAIRING<small>${Math.round(100 * P.hp / P.maxHp)}% · TAP TO STOP</small>` : `REPAIR<small>${Math.round(100 * P.hp / P.maxHp)}% HULL</small>`);
      const el = document.querySelector('[data-sq="repair"]'); if (el) el.classList.toggle('on', !!R);
    }
    set('formation', `FORMATION<small>${FORMATIONS[this.formation].name}</small>`);
    set('weapons', this.weaponsFree ? 'WEAPONS<small>FREE</small>' : 'WEAPONS<small>HOLD</small>');
    set('speed', `SPEED<small>${this.speed > 0.8 ? 'FULL' : this.speed > 0.5 ? 'NORMAL' : 'SLOW'}</small>`);
    set('self', `OUR TANK<small>${this.game.crew && this.game.crew.drv === 'squad' ? 'GOES TOO' : 'STAYS'}</small>`);
    for (const k of ['follow', 'hold']) { const el = document.querySelector(`[data-sq="${k}"]`); if (el) el.classList.toggle('on', this.mode === k); }
  }

  /** Where each member should be. */
  update() {
    const g = this.game, L = this.leader;
    const now = g.time;
    // spotting: whatever any of the platoon is aiming at, or can see near it
    for (const u of this.members) if (u.alive && u.ai.target) this.seen.set(u.ai.target, now);
    for (const e of [...g.units, ...g.hinds]) {
      if (e.side !== 'red' || !e.alive) continue;
      const last = this.seen.get(e);
      if (last !== undefined && now - last < 2) continue;
      for (const u of this.members) {
        if (!u.alive) continue;
        if (Math.hypot(e.st.x - u.st.x, e.st.z - u.st.z) < 2600 && Math.random() < 0.15 && u.canSee(e.st.x, e.st.y + 1.6, e.st.z)) { this.seen.set(e, now); break; }
      }
    }
    const F = FORMATIONS[this.formation].slots;
    const wing = this.members.filter((u) => u !== L);
    if (this.mode === 'follow') {
      const h = L.st.heading;
      const lead = Math.max(0, L.st.speed) * 3;
      wing.forEach((u, i) => {
        const [r, f] = F[i + 1];
        u.dest = slot(L.st.x + Math.sin(h) * lead, L.st.z + Math.cos(h) * lead, h, r, f);
        const d = Math.hypot(u.dest.x - u.st.x, u.dest.z - u.st.z);
        u.dest.speed = Math.min(1, this.speed * (d > 60 ? 1.4 : 1));
      });
    } else if (this.mode === 'move' && this.wp) {
      const h = this.wp.heading;
      this.members.forEach((u, i) => {
        if (u === L && g.crew.drv !== 'squad') return;
        const [r, f] = F[i];
        u.dest = slot(this.wp.x, this.wp.z, h, r, f);
        u.dest.speed = this.speed;
        u.dest.heading = h;
      });
    } else if (this.mode === 'hold') {
      for (const u of wing) u.dest = null;
    }
    for (const u of wing) u.holdFire = !this.weaponsFree;
    if (this.game.crew.station === 'squad') this.draw();
  }

  // ---------------------------------------------------------------------------------------------
  // The map

  layout() {
    const c = this.canvas;
    const w = c.clientWidth, h = c.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const size = Math.min(w, h);
    // the map shows the playable area (the outer hills cut off)
    const span = WORLD.size * 0.9;
    return { dpr, w, h, size, ox: (w - size) / 2, oy: (h - size) / 2, k: size / span, span };
  }
  toMap(L, x, z) { return [L.ox + (L.span / 2 - x) * L.k, L.oy + (L.span / 2 - z) * L.k]; } // north (+z) up, east (-x) right
  fromMap(L, mx, my) { return { x: L.span / 2 - (mx - L.ox) / L.k, z: L.span / 2 - (my - L.oy) / L.k }; }

  background() {
    // shaded relief, rendered once
    const n = 256, cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const g = cv.getContext('2d');
    const img = g.createImageData(n, n);
    const span = WORLD.size * 0.9, N = GRID.N, T = this.game.world.T;
    const rgb = (hex, k = 1) => { const v = parseInt(hex.slice(1), 16); return [((v >> 16) & 255) * k, ((v >> 8) & 255) * k, (v & 255) * k]; };
    const mid = rgb(T.ground.a, 1.02), hi = rgb(T.ground.rock, 1.05), lo = rgb(T.ground.low, 0.95);
    const hAt = (x, z) => { const i = (x + GRID.HALF) / GRID.CELL, j = (z + GRID.HALF) / GRID.CELL; return vertexHeight(Math.round(Math.max(0, Math.min(N - 1, i))), Math.round(Math.max(0, Math.min(N - 1, j)))); };
    for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
      const x = span / 2 - (px / n) * span, z = span / 2 - (py / n) * span;
      const h = hAt(x, z), hx = hAt(x - 20, z), hz = hAt(x, z + 20);
      const shade = Math.max(0.5, Math.min(1.25, 1 + (h - hx) * 0.03 - (h - hz) * 0.03));
      const base = T.sea && h < -0.4 ? [70, 120, 140] : h > 20 ? hi : h < -8 ? lo : mid;
      const o = (py * n + px) * 4;
      img.data[o] = base[0] * shade; img.data[o + 1] = base[1] * shade; img.data[o + 2] = base[2] * shade; img.data[o + 3] = 255;
      // contour lines every 10 m
      if (Math.floor(h / 10) !== Math.floor(hx / 10)) { img.data[o] *= 0.82; img.data[o + 1] *= 0.82; img.data[o + 2] *= 0.82; }
    }
    g.putImageData(img, 0, 0);
    this.game.world.mapBg = cv;
  }

  draw() {
    const g = this.game, L = this.layout(), c = this.ctx;
    if (!this.game.world.mapBg) this.background();
    c.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    c.clearRect(0, 0, L.w, L.h);
    c.fillStyle = 'rgba(10,14,8,0.82)';
    c.fillRect(0, 0, L.w, L.h);
    c.globalAlpha = 0.95;
    c.drawImage(this.game.world.mapBg, L.ox, L.oy, L.size, L.size);
    c.globalAlpha = 1;
    // grid: 1 km squares
    c.strokeStyle = 'rgba(40,50,30,0.35)'; c.lineWidth = 1;
    for (let k = -1500; k <= 1500; k += 500) {
      const [ax, ay] = this.toMap(L, k, -L.span / 2), [bx, by] = this.toMap(L, k, L.span / 2);
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      const [cx, cy] = this.toMap(L, -L.span / 2, k), [dx, dy] = this.toMap(L, L.span / 2, k);
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(dx, dy); c.stroke();
    }
    // the river, and its fords: pale bars across it, labelled
    const rv = g.world.river;
    if (rv) {
      c.strokeStyle = 'rgba(70,120,140,0.9)'; c.lineWidth = Math.max(2, rv.width * L.k); c.lineCap = 'round';
      c.beginPath(); rv.path.forEach(([x, z], i) => { const [mx, my] = this.toMap(L, x, z); if (i) c.lineTo(mx, my); else c.moveTo(mx, my); }); c.stroke();
      c.lineCap = 'butt'; c.font = 'bold 9px monospace'; c.textAlign = 'left'; c.textBaseline = 'middle';
      for (const f of rv.fords) {
        const [ax, ay] = this.toMap(L, f.a[0], f.a[1]), [bx, by] = this.toMap(L, f.b[0], f.b[1]);
        c.strokeStyle = '#e3d6a2'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
        c.fillStyle = '#e3d6a2'; c.fillText('FORD', Math.max(ax, bx) + 3, (ay + by) / 2);
      }
    }
    // roads and the town
    c.strokeStyle = 'rgba(110,85,55,0.8)'; c.lineWidth = 2;
    for (const r of this.game.world.roads) { c.beginPath(); r.forEach(([x, z], i) => { const [mx, my] = this.toMap(L, x, z); if (i) c.lineTo(mx, my); else c.moveTo(mx, my); }); c.stroke(); }
    // the bridges, over the roads, labelled
    if (rv) {
      for (const br of rv.bridges) {
        const [ax, ay] = this.toMap(L, br.a[0], br.a[1]), [bx, by] = this.toMap(L, br.b[0], br.b[1]);
        for (const [col, w] of [['#3a3630', 6], ['#cfc6b2', 3.5]]) {
          c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt';
          c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
        }
        c.fillStyle = '#cfc6b2'; c.font = 'bold 9px monospace'; c.textAlign = 'center'; c.textBaseline = 'bottom';
        c.fillText('BRIDGE', (ax + bx) / 2, Math.min(ay, by) - 4);
      }
    }
    c.fillStyle = 'rgba(120,100,80,0.85)';
    for (const b of g.world.buildings) {
      if (b.wall || !b.alive) continue;
      const [mx, my] = this.toMap(L, b.x, b.z);
      const s = Math.max(2, (b.hw + b.hd) * L.k);
      c.fillRect(mx - s / 2, my - s / 2, s, s);
    }
    // the mission's marks, and where fire support is coming down
    for (const o of [...(g.mission.marks ? g.mission.marks(g) : []), ...g.support.marks()]) {
      const [mx, my] = this.toMap(L, o.x, o.z);
      c.strokeStyle = o.color || '#ffd24a'; c.lineWidth = 2;
      c.beginPath(); c.arc(mx, my, (o.r || 60) * L.k, 0, Math.PI * 2); c.stroke();
      c.fillStyle = o.color || '#ffd24a'; c.font = 'bold 11px monospace'; c.textAlign = 'center';
      c.fillText(o.label, mx, my - (o.r || 60) * L.k - 4);
    }
    // waypoint and the slots round it
    if (this.mode === 'move' && this.wp) {
      const [mx, my] = this.toMap(L, this.wp.x, this.wp.z);
      c.strokeStyle = '#7fd0ff'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(mx - 8, my - 8); c.lineTo(mx + 8, my + 8); c.moveTo(mx + 8, my - 8); c.lineTo(mx - 8, my + 8); c.stroke();
      c.setLineDash([4, 4]);
      for (const u of this.members) if (u.alive && u.dest) { const [ax, ay] = this.toMap(L, u.st.x, u.st.z), [bx, by] = this.toMap(L, u.dest.x, u.dest.z); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
      c.setLineDash([]);
    }
    // the enemy, where seen in the last half minute
    for (const e of [...g.units, ...g.hinds]) {
      if (e.side !== 'red') continue;
      const t = this.seen.get(e);
      if (t === undefined || g.time - t > 30) continue;
      const [mx, my] = this.toMap(L, e.st.x, e.st.z);
      const fresh = g.time - t < 3;
      c.fillStyle = e.alive ? (fresh ? '#ff4a3a' : 'rgba(255,74,58,0.5)') : 'rgba(60,40,40,0.7)';
      c.save(); c.translate(mx, my); c.rotate(Math.PI / 4);
      const s = e.kind === 'enemyTank' ? 6 : e.kind === 'ifv' ? 5 : 4;
      c.fillRect(-s, -s, s * 2, s * 2);
      c.restore();
      if (e.alive && fresh) { c.fillStyle = '#ffb0a0'; c.font = '9px monospace'; c.textAlign = 'center'; c.fillText(e.kind === 'enemyTank' ? 'TANK' : e.kind === 'ifv' ? 'IFV' : 'TECH', mx, my + 15); }
    }
    // the platoon
    this.members.forEach((u, i) => {
      const [mx, my] = this.toMap(L, u.st.x, u.st.z);
      c.save(); c.translate(mx, my); c.rotate(Math.PI - u.st.heading + Math.PI);
      c.fillStyle = !u.alive ? '#444' : u === g.player ? '#7fd0ff' : '#3a8ad8';
      c.strokeStyle = '#0a1a2a'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(-6, 7); c.closePath(); c.fill(); c.stroke();
      c.restore();
      c.fillStyle = '#e8f4ff'; c.font = 'bold 10px monospace'; c.textAlign = 'center';
      c.fillText(`${i + 1}`, mx, my + 19);
    });
    // a scale and north
    c.fillStyle = '#e8edd8'; c.font = '10px monospace'; c.textAlign = 'left';
    const [sx, sy] = [L.ox + 10, L.oy + L.size - 12];
    c.fillRect(sx, sy, 500 * L.k, 2); c.fillText('500 m', sx, sy - 4);
    c.textAlign = 'center'; c.fillText('N ▲', L.ox + L.size - 18, L.oy + 16);
    c.fillStyle = '#ffe08a'; c.font = 'bold 11px monospace'; c.textAlign = 'center';
    c.fillText(this.mode === 'move' ? 'TAP THE MAP TO MOVE THE PLATOON' : 'TAP THE MAP TO SEND THE PLATOON', L.w / 2, L.oy + 16);
  }

  tap(e) {
    if (this.game.crew.station !== 'squad') return;
    const r = this.canvas.getBoundingClientRect();
    const L = this.layout();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    if (mx < L.ox || mx > L.ox + L.size || my < L.oy || my > L.oy + L.size) return;
    const p = this.fromMap(L, mx, my);
    const alive = this.members.filter((u) => u.alive);
    const cx = alive.reduce((s, u) => s + u.st.x, 0) / alive.length, cz = alive.reduce((s, u) => s + u.st.z, 0) / alive.length;
    this.wp = { x: p.x, z: p.z, heading: Math.atan2(p.x - cx, p.z - cz) };
    this.mode = 'move';
    this.call(`PLATOON, MOVE TO GRID ${gridRef(p.x, p.z)}.`, 'vo_plt_move');
    this.ack();
    this.buttons();
  }
}

function slot(x, z, h, right, fwd) {
  // right is -x at heading 0 (+x is the left)
  return { x: x + Math.sin(h) * fwd - Math.cos(h) * right, z: z + Math.cos(h) * fwd + Math.sin(h) * right };
}

export function gridRef(x, z) {
  const e = Math.round((1600 - x) / 10), n = Math.round((z + 1600) / 10);
  return `${String(e).padStart(3, '0')} ${String(n).padStart(3, '0')}`;
}
