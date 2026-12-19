// The platoon: four Abrams, the player's tank leading. From the PLATOON station the player
// orders them on a tactical map: a formation (wedge, line, column, echelon), FOLLOW ME (they
// keep station on the player's tank), MOVE (tap the map: the whole platoon goes there in
// formation, the player's own tank too when its computer driver has the wheel), HOLD, and
// WEAPONS FREE or HOLD FIRE. The map shows the ground, the town and roads, the platoon, and the
// enemy wherever the platoon has seen him.
import { WORLD, GRID, vertexHeight, groundHeight } from './terrain.js';
import { hasRecording, voiceRemaining, play } from './audio.js';
import { callsignId, WING_WORDS } from './sounds.js';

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
    this.ptrs = new Map();
    this.canvas.addEventListener('pointerdown', (e) => {
      try { this.canvas.setPointerCapture(e.pointerId); } catch { /* no such pointer */ }
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false });
      if (this.ptrs.size === 2) this.pinch = this.pinchDist();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const p = this.ptrs.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this.ptrs.size >= 2) {
        const d = this.pinchDist();
        if (this.pinch) this.zoomBy(d / this.pinch);
        this.pinch = d;
        for (const q of this.ptrs.values()) q.moved = true;
      } else {
        if (!p.moved && Math.hypot(p.x - p.x0, p.y - p.y0) < 8) return;
        p.moved = true;
        const L = this.layout();
        this.view.cx += dx / L.k; this.view.cz += dy / L.k;
        this.clampView();
      }
      if (this.game.crew.station === 'squad') this.draw();
    });
    const up = (e) => {
      const p = this.ptrs.get(e.pointerId);
      if (!p) return;
      this.ptrs.delete(e.pointerId);
      this.pinch = 0;
      if (e.type === 'pointerup' && !p.moved && this.ptrs.size === 0) this.tap(e);
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
    this.canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomBy(e.deltaY < 0 ? 1.25 : 0.8); this.draw(); }, { passive: false });
    for (const b of document.querySelectorAll('[data-mp]')) {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game.controls.push(`mp:${b.dataset.mp}`); });
    }
    for (const b of document.querySelectorAll('[data-sq]')) {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game.controls.push(`sq:${b.dataset.sq}`); });
    }
  }

  reset() {
    this.formation = 'wedge';
    this.mode = 'follow'; // 'follow' | 'move' | 'hold'
    this.wp = null;
    this.route = []; // the waypoints the platoon is working through: [{ x, z, heading }]
    this.tool = 'add'; // what a tap on the map does: 'add' a waypoint, 'del' one, or 'strike'
    this.fire = null;
    this.view = { zoom: 1, cx: 0, cz: 0 };
    this.weaponsFree = true;
    this.speed = 0.7;
    this.seen = new Map(); // enemy → time last seen
    this.called = new WeakSet(); this.calledAt = -99; this.engAt = -99; // targets a wingman has already called out
    this.members = this.game.units.filter((u) => u.side === 'blue' && !u.convoy);
    this.buttons();
  }

  /** The nearest enemy the platoon has seen in the last few seconds (within 2500 m), or null. */
  contact() {
    const g = this.game, L = this.leader;
    let best = null, bd = 2500;
    for (const [e, at] of this.seen) {
      if (!e.alive || !e.st || g.time - at > 5) continue;
      const d = Math.hypot(e.st.x - L.st.x, e.st.z - L.st.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  get leader() { return this.game.player; }

  /** The platoon's tanks (not the convoy or fire support), the ones the player can lead. */
  tanks() { return this.members.filter((u) => u.kind === 'abrams' && !u.support); }

  command(c) {
    const g = this.game;
    if (c === 'formation') { this.formation = ORDER[(ORDER.indexOf(this.formation) + 1) % ORDER.length]; this.call(`PLATOON, ${FORMATIONS[this.formation].name}.`, `vo_plt_${this.formation}`); }
    else if (c === 'follow') { this.mode = 'follow'; this.wp = null; this.route = []; if (g.crew.drv === 'squad') g.crew.drv = 'stop'; this.call('PLATOON, FOLLOW ME.', 'vo_plt_follow'); this.ack(); }
    else if (c === 'hold') { this.mode = 'hold'; this.wp = null; this.route = []; if (g.crew.drv === 'squad') g.crew.drv = 'stop'; this.call('PLATOON, HALT. HOLD HERE.', 'vo_plt_hold'); this.ack(); }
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

  pinchDist() { const [a, b] = [...this.ptrs.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; }

  zoomBy(f) { this.view.zoom = Math.max(1, Math.min(8, this.view.zoom * f)); this.clampView(); }

  clampView() {
    const v = this.view, lim = WORLD.size * 0.45 * (1 - 1 / v.zoom);
    v.cx = Math.max(-lim, Math.min(lim, v.cx)); v.cz = Math.max(-lim, Math.min(lim, v.cz));
  }

  /** The map's own buttons: zoom, centre, waypoint tools, the mission's route, and calling strikes. */
  mapCmd(c) {
    const g = this.game;
    if (c === 'zin') this.zoomBy(1.6);
    else if (c === 'zout') this.zoomBy(1 / 1.6);
    else if (c === 'center') { this.view.cx = g.player.st.x; this.view.cz = g.player.st.z; this.clampView(); }
    else if (c === 'add' || c === 'del') { this.tool = c; this.fire = null; }
    else if (c === 'clear') { if (this.route.length) this.command('follow'); else g.say('NO WAYPOINTS SET.'); }
    else if (c === 'objective') this.objective();
    else if (c === 'arty' || c === 'mlrs' || c === 'a10' || c === 'f117' || c === 'apache') {
      const S = g.support;
      if (!S.enabled) { g.say('NO FIRE SUPPORT ON THIS MISSION.'); }
      else if (c === 'arty' ? !S.hasArty : c === 'mlrs' ? !(S.bats && S.bats.length > 1) : !S.allowed.includes(c)) g.say('NOT AVAILABLE ON THIS MISSION.');
      else if (this.tool === 'strike' && this.fire && this.fire.type === c) { this.tool = 'add'; this.fire = null; }
      else { this.tool = 'strike'; this.fire = c === 'arty' ? { kind: 'arty' } : c === 'mlrs' ? { kind: 'arty', type: 'mlrs' } : { kind: 'air', type: c }; g.say('TAP THE MAP WHERE THE STRIKE SHOULD LAND.'); }
    }
    this.buttons();
    if (g.crew.station === 'squad') this.draw();
  }

  /** The mission's own waypoints (or its objective) as the platoon's route. */
  objective() {
    const g = this.game;
    const pts = g.wps ? g.wps.slice(g.wpI) : (g.mission.marks ? g.mission.marks(g).filter((m) => !m.color && !/BASE|FIRING|GATE/.test(m.label)) : []);
    if (!pts.length) { g.say('NO OBJECTIVE ROUTE ON THIS MISSION.'); return; }
    this.route = [];
    for (const w of pts.slice(0, 8)) this.route.push({ x: w.x, z: w.z });
    this.routeSet();
    this.call(`PLATOON, MOVE TO THE OBJECTIVE, ${this.route.length} LEGS.`, 'vo_plt_move');
    this.ack();
  }

  /** Headings along the route, and the platoon moving to its first waypoint. */
  routeSet() {
    const g = this.game, alive = this.members.filter((u) => u.alive);
    if (!this.route.length) { this.wp = null; if (this.mode === 'move') this.mode = 'follow'; return; }
    let px = alive.reduce((s, u) => s + u.st.x, 0) / (alive.length || 1), pz = alive.reduce((s, u) => s + u.st.z, 0) / (alive.length || 1);
    for (const w of this.route) { w.heading = Math.atan2(w.x - px, w.z - pz); px = w.x; pz = w.z; }
    this.wp = this.route[0];
    this.mode = 'move';
    void g;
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
    const S = g.support;
    const vis = { arty: S.enabled && S.hasArty, mlrs: S.enabled && S.hasArty && !!S.bats && S.bats.length > 1, a10: S.enabled && S.allowed.includes('a10'), f117: S.enabled && S.allowed.includes('f117'), apache: S.enabled && S.allowed.includes('apache') };
    for (const k in vis) { const el = document.querySelector(`[data-mp="${k}"]`); if (el) { el.classList.toggle('hidden', !vis[k]); el.classList.toggle('on', this.tool === 'strike' && !!this.fire && (this.fire.type || 'arty') === k); } }
    for (const k of ['add', 'del']) { const el = document.querySelector(`[data-mp="${k}"]`); if (el) el.classList.toggle('on', this.tool === k); }
    for (const k of ['follow', 'hold']) { const el = document.querySelector(`[data-sq="${k}"]`); if (el) el.classList.toggle('on', this.mode === k); }
  }

  /** A wingman calls a target he has picked up, once each, with its bearing and range from our tank:
   *  "SABRE 2: CONTACT, TANK, BEARING 045, RANGE 1200, ELEVATION 12." Heard on the radio: his
   *  callsign, then "Contact, armor!" (the bearing and range are on the screen). Not over the
   *  crew talking: it waits for them to finish. */
  callOut(u, e) {
    const g = this.game, P = g.player;
    if (u === P || !e.alive || !P.alive || this.called.has(e) || g.time - this.calledAt < 4) return;
    const st = e.st || e;
    const brg = Math.round(((Math.atan2(-(st.x - P.st.x), st.z - P.st.z) * 180 / Math.PI) + 360) % 360) % 360;
    const rng = Math.round(Math.hypot(st.x - P.st.x, st.z - P.st.z) / 10) * 10;
    if (!this.radio(u, e, 'spot', `, BEARING ${String(brg).padStart(3, '0')}, RANGE ${rng}, ELEVATION ${Math.round(st.y ?? 0)}.`)) return;
    this.called.add(e); this.calledAt = g.time;
    // troops come in groups: the ones round him have been called with him
    if (!e.st) for (const s of g.soldiers || []) if (s.alive && s.side === e.side && Math.hypot(s.x - e.x, s.z - e.z) < 40) this.called.add(s);
  }

  /** A wingman opening fire with his main gun: "SABRE 3: ENGAGING PC!" on the radio, once for each
   *  target and not too often for the platoon, and his target marked on the screen for a while. */
  engaging(u, e) {
    const g = this.game;
    if (u === g.player || !e || !e.alive) return;
    u.ai.engaged = e; u.ai.engagedAt = g.time;
    if (u.ai.calledEng === e || g.time - this.engAt < 6) return;
    if (this.radio(u, e, 'eng', '!')) { u.ai.calledEng = e; this.engAt = g.time; }
  }

  /** A wingman on the platoon radio: his callsign, then the call, one straight after the other,
   *  if they're recorded; else the squelch, with the words on the screen. False when the crew is
   *  talking and a recorded call has to wait. what: 'spot' or 'eng'. */
  radio(u, e, what, tail) {
    const g = this.game, type = wingType(e), line = `vo_wing_${what}_${type}`, cs = callsignId(u.name);
    const text = `${u.name}: ${what === 'spot' ? 'CONTACT' : 'ENGAGING'}, ${WING_WORDS[type][0]}${tail}`;
    if (!hasRecording(line)) { g.say(text, 'radio'); return true; }
    if (voiceRemaining() > 0.3) return false;
    if (cs && hasRecording(cs)) { g.say(text, cs); play(line, { vol: 0.9, chain: true }); } else g.say(text, line);
    return true;
  }

  /** Where the wingmen's guns are pointed: each one's target, for a few seconds after he fires on
   *  it, as a mark with his callsign, so it's clear what they're shooting at. */
  marks() {
    const g = this.game, out = [];
    for (const u of this.members) {
      const e = u.ai && u.ai.engaged;
      if (u === g.player || !u.alive || !e || !e.alive || g.time - u.ai.engagedAt > 5) continue;
      const st = e.st || { x: e.x, y: e.cy ?? e.y, z: e.z }, h = e.st ? (e.spec ? e.spec.height : 2) + 2 : 2.2;
      out.push({ x: st.x, y: st.y + h, z: st.z, r: 10, label: `${u.name}`, color: '#60c0ff', from: u });
    }
    return out;
  }

  /** Where each member should be. */
  update() {
    const g = this.game, L = this.leader;
    const now = g.time;
    // spotting: whatever any of the platoon is aiming at, or can see near it
    for (const u of this.members) {
      if (!u.alive || !u.ai.target) continue;
      this.seen.set(u.ai.target, now);
      this.callOut(u, u.ai.target);
    }
    for (const e of [...g.units, ...g.hinds]) {
      if (e.side !== 'red' || !e.alive) continue;
      const last = this.seen.get(e);
      if (last !== undefined && now - last < 2) continue;
      for (const u of this.members) {
        if (!u.alive) continue;
        // our own tank's thermal sight, when we're looking through it, picks out a hot engine further off and sooner
        const hot = u === g.player && g.crew.thermal;
        if (Math.hypot(e.st.x - u.st.x, e.st.z - u.st.z) < (hot ? 3500 : 2600) && Math.random() < (hot ? 0.35 : 0.15) && u.canSee(e.st.x, e.st.y + 1.6, e.st.z)) { this.seen.set(e, now); break; }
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
      // arrived at a waypoint: on to the next
      if (this.route.length > 1) {
        const movers = this.members.filter((u) => u.alive && (u !== L || g.crew.drv === 'squad'));
        const d = movers.length ? movers.reduce((m, u) => m + Math.hypot(this.wp.x - u.st.x, this.wp.z - u.st.z), 0) / movers.length : 1e9;
        if (d < 45) { this.route.shift(); this.wp = this.route[0]; g.say(`PLATOON, NEXT WAYPOINT. ${this.route.length} TO GO.`, 'radio'); }
      }
      const h = this.wp.heading;
      // bounding overwatch: with the enemy about, half the wingmen halt and cover while the rest
      // move up, and they swap every little while
      const foe = this.contact();
      const tanksMoving = wing.filter((u) => u.alive && u.kind === 'abrams');
      const bounding = !!foe && tanksMoving.length >= 2;
      if (bounding && !this.bounding) { this.boundAt = now; this.boundSet = 0; g.radioCall('BOUNDING OVERWATCH.', 'vo_bounding'); }
      if (bounding && now - this.boundAt > 12) { this.boundSet ^= 1; this.boundAt = now; }
      this.bounding = bounding;
      this.members.forEach((u, i) => {
        if (u === L && g.crew.drv !== 'squad') return;
        const [r, f] = F[i];
        const j = tanksMoving.indexOf(u);
        if (bounding && j >= 0 && (j + this.boundSet) % 2 === 0) {
          // covering: stay put, nose to the enemy
          u.dest = { x: u.st.x, z: u.st.z, speed: 0, heading: Math.atan2(foe.st.x - u.st.x, foe.st.z - u.st.z) };
          return;
        }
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
    const span = WORLD.size * 0.9, v = this.view;
    return { dpr, w, h, size, ox: (w - size) / 2, oy: (h - size) / 2, k: size / span * v.zoom, span, cx: v.cx, cz: v.cz };
  }
  // north (+z) up, east (-x) right; the view is centred on (cx, cz) and zoomed
  toMap(L, x, z) { return [L.ox + L.size / 2 + (L.cx - x) * L.k, L.oy + L.size / 2 + (L.cz - z) * L.k]; }
  fromMap(L, mx, my) { return { x: L.cx - (mx - L.ox - L.size / 2) / L.k, z: L.cz - (my - L.oy - L.size / 2) / L.k }; }

  background() {
    // shaded relief, rendered once
    const n = 512, cv = document.createElement('canvas');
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
    c.save();
    c.beginPath(); c.rect(L.ox, L.oy, L.size, L.size); c.clip();
    c.globalAlpha = 0.95;
    const [bx0, by0] = this.toMap(L, L.span / 2, L.span / 2);
    c.drawImage(this.game.world.mapBg, bx0, by0, L.span * L.k, L.span * L.k);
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
    // the lakes, pale when frozen
    for (const Lk of this.game.world.lakes || []) {
      c.fillStyle = this.game.ice.thick > 0 ? 'rgba(205,225,235,0.9)' : 'rgba(70,120,140,0.9)';
      c.beginPath();
      for (let a = 0; a < 24; a++) {
        const t = a / 24 * Math.PI * 2, u = Math.cos(t) * Lk.rx, v = Math.sin(t) * Lk.rz, co = Math.cos(Lk.rot), si = Math.sin(Lk.rot);
        const [px, py] = this.toMap(L, Lk.x + u * co - v * si, Lk.z + u * si + v * co);
        if (a) c.lineTo(px, py); else c.moveTo(px, py);
      }
      c.closePath(); c.fill();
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
    // the mission's own waypoints, all of them, in order
    if (g.wps && g.wpI < g.wps.length) {
      const pts = g.wps.slice(g.wpI);
      c.strokeStyle = 'rgba(255,210,74,0.7)'; c.lineWidth = 1.5; c.setLineDash([2, 5]);
      c.beginPath();
      const [fx, fy] = this.toMap(L, g.player.st.x, g.player.st.z); c.moveTo(fx, fy);
      for (const w of pts) { const [mx, my] = this.toMap(L, w.x, w.z); c.lineTo(mx, my); }
      c.stroke(); c.setLineDash([]);
      pts.forEach((w, i) => {
        const [mx, my] = this.toMap(L, w.x, w.z);
        c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(mx, my - 7); c.lineTo(mx + 7, my); c.lineTo(mx, my + 7); c.lineTo(mx - 7, my); c.closePath(); c.fill();
        if (i > 0 || !g.mission.marks) { c.font = 'bold 10px monospace'; c.textAlign = 'left'; c.fillText(w.label || `OBJ ${g.wpI + i + 1}`, mx + 10, my + 3); }
      });
    }
    // the route the platoon was sent on, and the slots round the first waypoint
    if (this.mode === 'move' && this.route.length) {
      c.strokeStyle = '#7fd0ff'; c.fillStyle = '#7fd0ff'; c.lineWidth = 2;
      c.setLineDash([6, 4]); c.beginPath();
      const [fx, fy] = this.toMap(L, g.player.st.x, g.player.st.z); c.moveTo(fx, fy);
      for (const w of this.route) { const [mx, my] = this.toMap(L, w.x, w.z); c.lineTo(mx, my); }
      c.stroke(); c.setLineDash([]);
      this.route.forEach((w, i) => {
        const [mx, my] = this.toMap(L, w.x, w.z);
        c.beginPath(); c.moveTo(mx - 7, my - 7); c.lineTo(mx + 7, my + 7); c.moveTo(mx + 7, my - 7); c.lineTo(mx - 7, my + 7); c.stroke();
        c.font = 'bold 11px monospace'; c.textAlign = 'left'; c.fillText(String(i + 1), mx + 9, my - 6);
      });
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
    // the minefields the platoon knows of
    for (const f of g.mines.fields) {
      const [mx, my] = this.toMap(L, f.x, f.z), pr = Math.max(6, f.r * Math.abs(this.toMap(L, f.x + 1, f.z)[0] - mx));
      c.strokeStyle = '#ffd24a'; c.fillStyle = 'rgba(255,210,74,0.18)'; c.lineWidth = 1.5; c.setLineDash([4, 3]);
      c.beginPath(); c.arc(mx, my, pr, 0, Math.PI * 2); c.fill(); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#ffd24a'; c.font = 'bold 9px monospace'; c.textAlign = 'center'; c.fillText('MINES', mx, my + 3);
    }
    // strikes called: the point picked, as a target mark with its state
    const tm = g.support.targets();
    if (this.picked && g.time - this.picked.t < 6 && !tm.length) tm.push({ x: this.picked.x, z: this.picked.z, label: this.picked.label, color: '#ff6a2a' });
    for (const o of tm) {
      const [mx, my] = this.toMap(L, o.x, o.z), pulse = 1 + 0.15 * Math.sin(g.time * 6);
      c.strokeStyle = o.color; c.fillStyle = o.color; c.lineWidth = 2;
      c.beginPath(); c.arc(mx, my, 11 * pulse, 0, Math.PI * 2); c.moveTo(mx - 18, my); c.lineTo(mx - 6, my); c.moveTo(mx + 6, my); c.lineTo(mx + 18, my); c.moveTo(mx, my - 18); c.lineTo(mx, my - 6); c.moveTo(mx, my + 6); c.lineTo(mx, my + 18); c.stroke();
      c.beginPath(); c.arc(mx, my, 2.5, 0, Math.PI * 2); c.fill();
      c.font = 'bold 10px monospace'; c.textAlign = 'left'; c.fillText(o.label, mx + 14, my + 26);
    }
    // the eyes aloft or out ahead
    if (g.recon.at) {
      const [dx, dy] = this.toMap(L, g.recon.at.x, g.recon.at.z);
      c.strokeStyle = '#9fe0a0'; c.lineWidth = 1.5; c.beginPath(); c.arc(dx, dy, 5, 0, Math.PI * 2); c.moveTo(dx - 8, dy); c.lineTo(dx + 8, dy); c.moveTo(dx, dy - 8); c.lineTo(dx, dy + 8); c.stroke();
      c.fillStyle = '#9fe0a0'; c.font = '9px monospace'; c.textAlign = 'left'; c.fillText({ drone: 'DRONE', helo: 'OH-58', plane: 'SPOTTER', scouts: 'SCOUTS' }[g.recon.kind] || '', dx + 9, dy - 6);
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
    c.restore();
    // a scale and north
    const len = [50, 100, 200, 500, 1000, 2000].find((m) => m * L.k >= 50) || 2000;
    c.fillStyle = '#e8edd8'; c.font = '10px monospace'; c.textAlign = 'left';
    const [sx, sy] = [L.ox + 10, L.oy + L.size - 12];
    c.fillRect(sx, sy, len * L.k, 2); c.fillText(`${len} m  ·  x${L.k / (L.size / L.span) < 1.05 ? '1' : (L.k / (L.size / L.span)).toFixed(1)}`, sx, sy - 4);
    c.textAlign = 'center'; c.fillText('N ▲', L.ox + L.size - 18, L.oy + 16);
    c.fillStyle = this.tool === 'strike' ? '#ff9a6a' : '#ffe08a'; c.font = 'bold 11px monospace'; c.textAlign = 'center';
    c.fillText(this.tool === 'strike' ? `TAP THE MAP TO CALL THE ${this.fire.kind === 'arty' ? 'FIRE MISSION' : 'AIR STRIKE'}` : this.tool === 'del' ? 'TAP A WAYPOINT TO REMOVE IT' : 'TAP TO ADD A WAYPOINT · DRAG TO PAN · PINCH TO ZOOM', L.w / 2, L.oy + 16);
  }

  tap(e) {
    const g = this.game;
    if (g.crew.station !== 'squad') return;
    const r = this.canvas.getBoundingClientRect();
    const L = this.layout();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    if (mx < L.ox || mx > L.ox + L.size || my < L.oy || my > L.oy + L.size) return;
    const p = this.fromMap(L, mx, my);
    if (this.tool === 'strike' && this.fire) {
      const f = this.fire;
      this.tool = 'add'; this.fire = null;
      this.picked = { x: p.x, z: p.z, t: g.time, label: f.kind === 'arty' ? 'FIRE MISSION' : 'AIR STRIKE' }; // marked on the map at once
      g.support.call(f.kind, f.type, { x: p.x, z: p.z, y: groundHeight(p.x, p.z), map: true });
    } else if (this.tool === 'del') {
      let best = -1, bd = 26;
      this.route.forEach((w, i) => { const [wx, wy] = this.toMap(L, w.x, w.z), d = Math.hypot(wx - mx, wy - my); if (d < bd) { bd = d; best = i; } });
      if (best < 0) { g.say('NO WAYPOINT THERE.'); }
      else {
        this.route.splice(best, 1);
        this.routeSet();
        g.say(this.route.length ? `WAYPOINT REMOVED. ${this.route.length} LEFT.` : 'LAST WAYPOINT REMOVED. PLATOON FOLLOWING.');
      }
    } else {
      if (this.route.length >= 8) { g.say('EIGHT WAYPOINTS IS THE MOST.'); return; }
      const first = !this.route.length;
      this.route.push({ x: p.x, z: p.z });
      this.routeSet();
      if (first) { this.call(`PLATOON, MOVE TO GRID ${gridRef(p.x, p.z)}.`, 'vo_plt_move'); this.ack(); }
      else g.say(`WAYPOINT ${this.route.length} ADDED, GRID ${gridRef(p.x, p.z)}.`, 'radio');
    }
    this.buttons();
    this.draw();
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

/** The kind of a target, as the wingmen call it (a key of WING_WORDS). */
export function wingType(e) {
  if (!e.st) return e.rpg ? 'rpg' : 'troops';
  return e.kind === 'enemyTank' ? 'armor' : e.kind === 'ifv' ? 'pc' : e.kind === 'hind' ? 'hind' : e.kind === 'truck' ? 'technical' : 'troops';
}
