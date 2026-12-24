// The opening fly-over: before the fighting starts, one unbroken shot like a bird flying home. It
// starts over the objective, flies back over whatever else lies ahead (the enemy already on the
// move, the ground they're expected to come across), swings round our tank, coming down, and
// lands in the commander's sight. It's a single smooth curve, flown at a speed that gathers and
// eases off without a jolt, the eye moving with it. The battle waits until it's done, and a tap
// skips it (straight to the commander's sight).
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { liftClear } from './world.js';
import { play, hasRecording, hasFile, recordingLength, hushVoice } from './audio.js';
import { narrationIds } from './narration.js';

const FAR = 2200; // nothing further from the start than this is flown to
const MERGE = 180;
/** Marks that name an enemy position: kept out of the flight. */
export const HIDDEN = /DUG-IN|TRENCH|LAAGER|COMMAND POST|TRUCK PARK|ARMOUR COLUMN/; // points of interest closer together than this are one stop

/** Groups of red vehicles, `r` metres across at most: [{ x, z, n, names }]. */
export function clusters(units, r = 260) {
  const out = [];
  for (const u of units) {
    const c = out.find((q) => Math.hypot(q.x - u.x, q.z - u.z) < r);
    if (c) { c.x = (c.x * c.n + u.x) / (c.n + 1); c.z = (c.z * c.n + u.z) / (c.n + 1); c.n++; c.names.push(u.name); }
    else out.push({ x: u.x, z: u.z, n: 1, names: [u.name] });
  }
  return out;
}

/** "2 × T-72 · BMP-2": what a group is made of. */
export function groupLabel(names) {
  const count = {};
  for (const n of names) count[n] = (count[n] || 0) + 1;
  return Object.entries(count).map(([n, k]) => (k > 1 ? `${k} × ${n}` : n)).join(' · ');
}

/** The stops of the flight from `start` ({x, z}): up to `max` of the points of interest
 *  ([{ x, z, label, prio }]), the most important first, near ones merged, then put in the order
 *  that flies the shortest way from one to the next. */
export function pickStops(start, pois, max = 4) {
  // (not what's right where we start: that's the last thing the flight shows, coming home)
  const near = pois.filter((p) => { const d = Math.hypot(p.x - start.x, p.z - start.z); return d < FAR && d > 100; })
    .sort((a, b) => b.prio - a.prio || Math.hypot(a.x - start.x, a.z - start.z) - Math.hypot(b.x - start.x, b.z - start.z));
  const chosen = [];
  for (const p of near) {
    if (chosen.length >= max) break;
    if (chosen.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < MERGE)) continue;
    chosen.push(p);
  }
  const out = [];
  let at = start;
  while (chosen.length) {
    let bi = 0;
    for (let i = 1; i < chosen.length; i++) if (Math.hypot(chosen[i].x - at.x, chosen[i].z - at.z) < Math.hypot(chosen[bi].x - at.x, chosen[bi].z - at.z)) bi = i;
    at = chosen.splice(bi, 1)[0];
    out.push(at);
  }
  return out;
}

/** The order of the flight home: from the most important stop (the objective; the furthest of
 *  equals), then the rest from the furthest to the nearest, so it only ever closes on the tank at
 *  `home` ({x, z}). */
export function flightOrder(home, stops) {
  if (!stops.length) return [];
  const d = (p) => Math.hypot(p.x - home.x, p.z - home.z);
  const first = stops.reduce((a, b) => ((b.prio ?? 0) > (a.prio ?? 0) || ((b.prio ?? 0) === (a.prio ?? 0) && d(b) > d(a)) ? b : a));
  return [first, ...stops.filter((p) => p !== first && d(p) < d(first)).sort((a, b) => d(b) - d(a))];
}

const ARC_R = [190, 38], ARC_H = [70, 13]; // coming home: round the tank, from wide and high to close and low

/** The way round our tank at (x, z), heading `heading`, from the bearing `from` (the side the
 *  bird comes in on) to behind it, the shorter way round, closing in and coming down:
 *  [{ x, z, h (m above the ground) }], a point every 40° or so. */
export function homeArc(x, z, heading, from) {
  const back = heading + Math.PI;
  const sweep = Math.atan2(Math.sin(back - from), Math.cos(back - from));
  const n = Math.max(2, Math.ceil(Math.abs(sweep) / 0.7) + 1), out = [];
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), e = f * f * (3 - 2 * f), a = from + sweep * f;
    out.push({ x: x + Math.sin(a) * (ARC_R[0] + (ARC_R[1] - ARC_R[0]) * e), z: z + Math.cos(a) * (ARC_R[0] + (ARC_R[1] - ARC_R[0]) * e), h: ARC_H[0] + (ARC_H[1] - ARC_H[0]) * e });
  }
  return out;
}

/** How far along the flight (0..1) at a fraction of its time (0..1): gathering speed over the
 *  first `a` of it, steady, and easing to a gentle stop over the last `d`, with no jolt anywhere
 *  (the speed itself rises and falls smoothly). A table of n steps, read with easeAt. */
export function easeTable(a = 0.15, d = 0.3, n = 400) {
  const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const v = (f) => Math.min(sm(f / a), sm((1 - f) / d));
  const out = new Float32Array(n + 1);
  for (let i = 1; i <= n; i++) out[i] = out[i - 1] + (v((i - 0.5) / n) / n);
  const L = out[n];
  for (let i = 0; i <= n; i++) out[i] /= L;
  return out;
}
export function easeAt(tab, f) {
  const n = tab.length - 1, x = Math.max(0, Math.min(1, f)) * n, i = Math.min(n - 1, Math.floor(x));
  return tab[i] + (tab[i + 1] - tab[i]) * (x - i);
}

/** Smoothstep from e0 to e1 (either way round). */
export const step = (x, e0, e1) => { const u = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); };

/** How long the flight takes (s) for its length (m). */
export const flightTime = (len) => Math.max(14, Math.min(30, 9 + len / 110));

/** Everything worth showing, from the mission as it stands: its objectives and marks, the enemy
 *  in place, and where its attack waves come from. */
export function pointsOfInterest(g) {
  const pois = [];
  const add = (x, z, label, prio) => { if (Number.isFinite(x) && Number.isFinite(z)) pois.push({ x, z, label, prio }); };
  for (const w of g.wps || []) add(w.x, w.z, w.label || 'OBJECTIVE', 4);
  const cue = g.mission.cue && g.mission.cue(g);
  if (cue) add(cue.x, cue.z, cue.label || 'OBJECTIVE', 4);
  // (not the marks that give away where the enemy sits: those are for finding out)
  for (const m of (g.mission.marks && g.mission.marks(g)) || []) if (m.label && !/BASE|START/.test(m.label) && !HIDDEN.test(m.label)) add(m.x, m.z, m.label, 3);
  // enemy already in place and dug in stays hidden; enemy already on the move shows only as the
  // way it's coming, not what it is
  const moving = g.units.filter((u) => u.side === 'red' && u.alive && u.st && u.route && u.route.length).map((u) => ({ x: u.st.x, z: u.st.z, name: '' }));
  for (const c of clusters(moving, 500)) add(c.x, c.z, 'EXPECTED ENEMY APPROACH', 2);
  const seen = [];
  for (const w of g.waveList || []) {
    if (!w.from || seen.length >= 2 || seen.some((s) => Math.hypot(s.x - w.from.x, s.z - w.from.z) < 500)) continue;
    seen.push(w.from);
    // a little way in from where they appear, along the way they'll come
    const x = w.from.x + (w.to.x - w.from.x) * 0.3, z = w.from.z + (w.to.z - w.from.z) * 0.3;
    add(x, z, 'EXPECTED ENEMY APPROACH', 2);
  }
  // what the mission itself points out (where its enemy will come from, if it isn't in place yet)
  for (const q of g.mission.intel || []) add(q.x, q.z, q.label, q.prio ?? 3);
  return pois;
}

// The briefing told over the flight: the mission's brief, split into what's going on (read out a
// sentence at a time along the bottom, typed in as it goes) and the orders in it (listed in a box
// in the corner for the whole flight), with where and when it is up front over the title.
const ORDER_VERBS = new Set(['Hold', 'Drive', 'Use', 'Clear', 'Destroy', 'Call', 'Keep', "Don't", 'Take', 'Stay', 'Break', 'Mind',
  'Escort', 'Shoot', 'Ambush', 'Spare', 'Lead', 'Fight', 'Get', 'Start', 'Qualify', 'Lase', 'Learn', 'Meet', 'Do', 'Kill', 'Defend',
  'Protect', 'Watch', 'Push', 'Reach', 'Find', 'Stop', 'Cover', 'Guard', 'Save', 'Rescue', 'Advance', 'Attack', 'Cross']);
const OPENER = 3.6, READ_RATE = 15, TYPE_RATE = 45; // s; characters a second read, and typed in

/** Splits a brief into its sentences (not at "2,000 lb" or "Mi-24"). */
export function sentences(text) {
  return (text || '').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/).map((t) => t.trim()).filter(Boolean);
}

const isOrder = (t) => ORDER_VERBS.has(t.split(/[\s,:]/)[0]);

/** A brief, read for the fly-over: { when ("Mogadishu, 3 October 1993"), story (the sentences to
 *  read out, in order), orders (what we're told to do, in short) }. */
export function briefParts(brief) {
  const all = sentences(brief);
  let when = '';
  // a short opening of place and date, nothing to do in it: the dateline
  const f = all[0] || '', words = f.split(/\s+/).length;
  if (all.length > 1 && f.length <= 42 && words <= 7 && !isOrder(f) && (/\d/.test(f) || words <= 2 || (f.includes(',') && !/^(The|A|An|No) /.test(f)))) when = all.shift().replace(/[.]$/, '');
  const orders = [];
  for (const t of all) {
    if (isOrder(t)) orders.push(t);
    else {
      // "The A-10 is your answer: lase a target and call in AIR"
      const i = t.indexOf(': ');
      const rest = i > 0 ? t.slice(i + 2) : '';
      if (rest && isOrder(rest[0].toUpperCase() + rest.slice(1))) orders.push(rest[0].toUpperCase() + rest.slice(1));
    }
  }
  // (none put as an order: the last word of the brief is what it comes to)
  if (!orders.length && all.length) orders.push(all[all.length - 1]);
  return { when, story: all, orders: orders.slice(0, 4) };
}

/** How long a sentence is up (s): time to read it, or to hear it said (its recording's length,
 *  `len`, when there is one) and a breath after. */
const sayTime = (t, len = 0) => Math.max(2.4, t.length / READ_RATE, len ? len + 0.5 : 0);

/** How long it takes to read (or hear) the story (s); lens: its recordings' lengths. */
export const readTime = (story, lens = []) => story.reduce((a, t, i) => a + sayTime(t, lens[i]), 0);

/** The captions along the flight of T s: [{ t0, t1, text }], one sentence after another from the
 *  end of the opening card, each given time for its length, finished a little before landing. */
export function captions(story, T, lens = []) {
  const room = Math.max(1, T - OPENER - 1.2), need = readTime(story, lens), k = room / Math.max(need, 1e-6);
  const out = [];
  let t = OPENER;
  story.forEach((text, i) => { const d = sayTime(text, lens[i]) * k; out.push({ t0: t, t1: t + d, text }); t += d; });
  return out;
}

/** What's on the screen w s into a flight: { card (the opening title card is up), caption (so much
 *  of the sentence as has been typed in), full (all of it), orders (the box is up) }. */
export function briefAt(caps, w) {
  const c = caps.find((q) => w >= q.t0 && w < q.t1) || (w >= OPENER && caps.length && w >= caps[caps.length - 1].t1 ? caps[caps.length - 1] : null);
  const n = c ? Math.min(c.text.length, Math.floor((w - c.t0) * TYPE_RATE)) : 0;
  return { card: w < OPENER, caption: c ? c.text.slice(0, n) : '', full: c ? c.text : '', orders: w >= OPENER - 0.6 };
}

export class Flyover {
  constructor(g) { this.g = g; this.on = null; this.v = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.v3 = new THREE.Vector3(); this.v4 = new THREE.Vector3(); }

  /** At the mission's start: one unbroken flight, from over the objective back over whatever else
   *  is worth seeing, round our tank and down into the commander's sight. */
  begin() {
    const g = this.g, P = g.player.st;
    let stops = pickStops({ x: P.x, z: P.z }, pointsOfInterest(g));
    // nothing to show beyond where we start: the ground ahead
    if (!stops.length) stops = [1000, 500].map((d) => ({ x: P.x + Math.sin(P.heading) * d, z: P.z + Math.cos(P.heading) * d, label: 'THE GROUND AHEAD', prio: 1 }));
    stops = flightOrder({ x: P.x, z: P.z }, stops);
    const gy = (x, z) => groundHeight(x, z), fx = Math.sin(P.heading), fz = Math.cos(P.heading);
    const ty = P.y ?? gy(P.x, P.z);
    const pts = [];
    // the opening: just beyond the objective, looking across it toward home
    const o = stops[0], od = Math.hypot(o.x - P.x, o.z - P.z) || 1, ox = (o.x - P.x) / od, oz = (o.z - P.z) / od;
    pts.push(new THREE.Vector3(o.x + ox * 110, gy(o.x, o.z) + 75, o.z + oz * 110));
    // over each stop on the way home (one close by the tank is seen from the circle round it: a
    // point of the flight there would kink it)
    for (const s of stops) if (s === o || Math.hypot(s.x - P.x, s.z - P.z) > ARC_R[0] + 90) pts.push(new THREE.Vector3(s.x, Math.max(gy(s.x, s.z), gy(s.x - ox * 60, s.z - oz * 60)) + 55, s.z));
    // round our tank to behind it, coming down
    const last = pts[pts.length - 1];
    for (const a of homeArc(P.x, P.z, P.heading, Math.atan2(last.x - P.x, last.z - P.z))) pts.push(new THREE.Vector3(a.x, Math.max(gy(a.x, a.z), ty) + a.h, a.z));
    // in over the commander's hatch and into his sight
    const ce = g.player.model.crowsEye; ce.updateWorldMatrix(true, false);
    const eye = ce.getWorldPosition(new THREE.Vector3());
    pts.push(new THREE.Vector3(eye.x - fx * 12, eye.y + 6, eye.z - fz * 12));
    pts.push(new THREE.Vector3(eye.x - fx * 4, eye.y + 1.6, eye.z - fz * 4));
    pts.push(eye.clone());
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    curve.arcLengthDivisions = 3000;
    const L = curve.getLength();
    // the clearance over the ground and the buildings, worked out once along the whole flight and
    // smoothed, so the bird rises over a ridge or a roof in good time rather than jumping
    const N = 400, lift = new Float32Array(N + 1), q = new THREE.Vector3();
    for (let i = 0; i <= N; i++) {
      const p = curve.getPointAt(i / N, q), toEnd = L * (1 - i / N);
      if (toEnd < 30) continue; // (the last of it is down on to the turret)
      const margin = Math.max(3, Math.min(28, Math.hypot(p.x - P.x, p.z - P.z) / 5));
      const y0 = p.y;
      p.y = Math.max(p.y, gy(p.x, p.z) + margin);
      liftClear(g.world, p);
      lift[i] = p.y - y0;
    }
    const W = 10, wide = new Float32Array(N + 1), soft = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { let m = 0; for (let j = Math.max(0, i - W); j <= Math.min(N, i + W); j++) m = Math.max(m, lift[j]); wide[i] = m; }
    for (let i = 0; i <= N; i++) { let sum = 0, n = 0; for (let j = Math.max(0, i - W); j <= Math.min(N, i + W); j++) { sum += wide[j]; n++; } soft[i] = sum / n; }
    // where along the flight each stop is passed
    const marks = stops.map((s) => {
      let best = 0, bd = Infinity;
      for (let i = 0; i <= 200; i++) { const p = curve.getPointAt(i / 200, q), d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; best = i / 200; } }
      return { stop: s, at: best * L };
    });
    // long enough to read the briefing by (a tap still skips it)
    const parts = briefParts(g.mission.brief || '');
    // the narration, where it's been recorded: each sentence up for as long as it's said
    const ids = narrationIds(g.missionKey || '');
    const voiced = ids.story.length === parts.story.length;
    // (one still loading: as long as its words take to say, about)
    const lens = voiced ? ids.story.map((id, i) => (hasRecording(id) ? recordingLength(id) : hasFile(id) ? 0.6 + parts.story[i].split(/\s+/).length * 0.42 : 0)) : [];
    const T = Math.min(60, Math.max(flightTime(L), OPENER + readTime(parts.story, lens) + 1.5));
    this.on = {
      w: 0, T, L, curve, lift: soft, marks, ease: easeTable(0.22, 0.4), eye, fwd: new THREE.Vector3(fx, 0, fz),
      start: new THREE.Vector3(o.x, gy(o.x, o.z) + 2, o.z), tank: new THREE.Vector3(P.x, ty + 2, P.z),
      near: 0.25, bank: 0, label: '', stop: null, title: (g.mission.name || '').toUpperCase(),
      when: parts.when.toUpperCase(), orders: parts.orders, caps: captions(parts.story, T, lens),
      voice: voiced ? ids : null, said: -1, owed: null, owedAt: 0,
      card: true, caption: '', full: '', showOrders: false,
    };
    return true;
  }

  skip() { if (this.on && this.on.said > -1) hushVoice(); this.end(); }

  /** Hands over: we're in the commander's sight, looking where the tank is pointing. */
  end() {
    if (!this.on) return;
    this.on = null;
    const g = this.g, c = g.crew, st = g.player && g.player.st;
    if (c && st && g.setStation) {
      g.setStation('commander');
      c.view = 'inside';
      c.crowsYaw = st.heading; c.crowsPitch = 0;
      if (c.zoom) c.zoom.commander = 0;
    }
    g.camSnap = true;
  }

  /** Where the camera is at s m along the flight (the clearance added). */
  at(s, out) {
    const k = this.on, u = Math.max(0, Math.min(1, s / k.L));
    k.curve.getPointAt(u, out);
    const x = u * (k.lift.length - 1), i = Math.min(k.lift.length - 2, Math.floor(x));
    out.y += k.lift[i] + (k.lift[i + 1] - k.lift[i]) * (x - i);
    return out;
  }

  /** The camera, each frame: returns the field of view. Everything here follows from how far along
   *  the flight it is, so it can't jump or jitter whatever the frame rate. */
  camera(dt) {
    const k = this.on, g = this.g, cam = g.camera;
    k.w += Math.min(dt, 0.1); // (a stall in loading doesn't lurch it on)
    const f = Math.min(1, k.w / k.T), s = easeAt(k.ease, f) * k.L, R = k.L - s;
    const p = this.at(s, this.v);
    // the eye: at the start on the objective; then on the way ahead; turning to our tank as it
    // comes home; and at the last, through the sight the way the tank is pointing
    const lead = Math.max(25, Math.min(160, R * 0.6));
    const look = s + lead <= k.L ? this.at(s + lead, this.v2) : this.v2.copy(k.eye).addScaledVector(k.fwd, s + lead - k.L);
    look.lerp(k.start, 1 - step(s, 0, Math.min(260, k.L * 0.3)));
    look.lerp(k.tank, step(R, 520, 160) * (1 - step(R, 40, 12)));
    look.lerp(this.v3.copy(k.eye).addScaledVector(k.fwd, 200), step(R, 30, 2));
    cam.position.copy(p);
    cam.up.set(0, 1, 0);
    cam.lookAt(look);
    // a bird's lean into its turns: from how the flight curves here, level again coming down
    const a = this.at(Math.max(0, s - 25), this.v3), b = this.at(Math.min(k.L, s + 25), this.v4);
    const h1 = Math.atan2(p.x - a.x, p.z - a.z), h2 = Math.atan2(b.x - p.x, b.z - p.z);
    const turn = Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1));
    const want = Math.max(-0.3, Math.min(0.3, -turn * 0.9)) * (1 - step(R, 70, 20));
    k.bank += (want - k.bank) * Math.min(1, dt * 2.5);
    cam.rotateZ(k.bank);
    // what's in view: each stop as it's coming up, then home; and the briefing told over it all
    const next = k.marks.find((m) => m.at > s - 30);
    k.stop = next ? next.stop : null;
    k.label = next ? next.stop.label : 'YOUR PLATOON';
    const said = briefAt(k.caps, k.w);
    // the narrator: the place and date over the title card, then each sentence as it comes up
    if (k.voice) {
      // (step 0 the dateline, at half a second; step i the i-th sentence, as its caption comes up)
      const at = (j) => (j === 0 ? 0.5 : k.caps[j - 1].t0);
      const idOf = (j) => (j === 0 ? (k.when ? k.voice.when : null) : k.voice.story[j - 1]);
      while (k.said < k.caps.length && k.w >= at(k.said + 1)) { k.said++; k.owed = idOf(k.said); k.owedAt = at(k.said); }
      // said as soon as it's loaded, if that's within a second and a half (only the latest, if the
      // flight jumped on)
      if (k.owed && hasRecording(k.owed)) { play(k.owed); k.owed = null; }
      else if (k.owed && (!hasFile(k.owed) || k.w > k.owedAt + 1.5)) k.owed = null;
    }
    k.card = said.card; k.caption = said.caption; k.full = said.full; k.showOrders = said.orders;
    // (the turret roof and the sight's own housing out of the picture as the eye gets there)
    k.near = R < 1.5 ? 0.25 + (7 - 0.25) * (1 - R / 1.5) : 0.25;
    if (f >= 1) { this.end(); return 32; }
    return 58 - 26 * step(R, 14, 0);
  }
}
