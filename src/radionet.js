// The platoon net: who says what, in what order, in whose voice. Each transmission is a few
// recordings strung together as one ("Warhorse Three," + "contact, tank," + "left front!"),
// waiting its turn behind the crew and anyone else on the net, and dropped if it waits so long
// it's old news. A transmission offers its recordings in order of preference: the new lines in
// the speaker's own voice, then the older ones (the first SABRE set), and failing those the words
// on the screen with the squelch.
import { play, hasRecording, hasFile, prefetch, voiceRemaining } from './audio.js';
import { SIGN, parseName, unitName, voiceOf, csId, netId, lineId, pickSign, direction, WING_LINES, ORDER_LINES, ORDER_ACK, TYPE_WORDS, DIRS, WINGS, VOICES } from './callsigns.js';

const rnd = Math.random;
// the first recordings, for the SABRE call sign: the call signs and the wingmen's lines
const OLD_CS = (n) => `vo_cs_${n}`;
const OLD = { kill_any: 'vo_wing_kill', through: 'vo_wing_through', smoke: 'vo_wing_smoke', flank: 'vo_wing_flank' };
const OLD_ORDER = { wedge: 'vo_plt_wedge', line: 'vo_plt_line', column: 'vo_plt_column', echelon: 'vo_plt_echelon', follow: 'vo_plt_follow', hold: 'vo_plt_hold', move: 'vo_plt_move', objective: 'vo_plt_move', free: 'vo_plt_weapons_free', tight: 'vo_plt_hold_fire', fast: 'vo_plt_speed', bound: 'vo_bounding' };

/** The recordings to play for a transmission: the first of the takes whose last piece (the words
 *  that matter) is recorded, without any of its lead-ins that aren't; or null for none. */
export function pickTake(takes, has = hasRecording) {
  for (const t of takes) {
    if (!t) continue;
    const parts = t.filter(Boolean);
    if (parts.length && has(parts[parts.length - 1])) return parts.filter(has);
  }
  return null;
}

export class RadioNet {
  constructor(game) { this.game = game; this.q = []; this.gap = 0; this.sign = SIGN.sabre; }

  /** A new mission: a call sign for the platoon (the mission's own, if it has one). */
  reset(signId) {
    this.q = []; this.gap = 0;
    this.sign = (signId && SIGN[signId]) || pickSign(rnd, hasFile);
    // its recordings first in the queue to load: the call signs, then the lines
    const id = this.sign.id, ids = [netId(id), ...WINGS.map((n) => csId(id, n))];
    for (const v of Object.keys(VOICES)) {
      for (const k of Object.keys(v === 'p' ? {} : WING_LINES)) ids.push(lineId(v, k));
      if (v === 'p') for (const k of Object.keys(ORDER_LINES)) ids.push(lineId('p', `order_${k}`));
    }
    prefetch(ids);
  }

  /** The name of the platoon's tank number n: "WARHORSE 3". */
  name(n) { return unitName(this.sign, n); }

  /** Send a transmission: the words on the screen, and the takes it could be spoken with. */
  send(text, takes, o = {}) {
    if (o.drop && this.q.length >= 3) return false;
    this.q.push({ text, takes, t: this.game.time, ttl: o.ttl ?? 8 });
    return true;
  }

  update(dt) {
    if (!this.q.length) return;
    if ((this.gap -= dt) > 0 || voiceRemaining() > 0.05) return;
    const m = this.q.shift();
    if (this.game.time - m.t > m.ttl) return; // old news
    const parts = pickTake(m.takes);
    if (!parts) { this.game.say(m.text, 'radio'); this.gap = 1.2; return; }
    this.game.say(m.text, parts[0]);
    for (const id of parts.slice(1)) play(id, { vol: 0.9, chain: true });
    this.gap = 0.35 + rnd() * 0.4; // the next one keys up a moment after
  }

  /** A tank's number and voice, and its call sign's recording, from its name. */
  who(u) {
    const p = parseName(u && u.name);
    if (!p) return { n: 0, v: 'b', cs: null, old: null };
    return { n: p.n, v: voiceOf(p.n) === 'p' ? 'c' : voiceOf(p.n), cs: p.n > 1 ? csId(p.sign.id, p.n) : null, old: p.sign.id === 'sabre' ? OLD_CS(p.n) : null };
  }

  /** A wingman on the net: his call sign, then the line (and any more pieces, like the direction).
   *  key: a WING_LINES key; more: [key, ...] said straight on; text: the words on the screen after
   *  his name; old: the first recording of the whole line, if there is one. */
  wing(u, key, o = {}) {
    if (!u || u === this.game.player) return false;
    const w = this.who(u), more = (o.more || []).map((k) => lineId(w.v, k));
    const text = `${u.name}: ${o.text ?? WING_LINES[key][0]}`;
    const old = o.old ?? OLD[key];
    return this.send(text, [[w.cs || w.old, lineId(w.v, key), ...more], old && [w.old, old]], { drop: o.drop, ttl: o.ttl });
  }

  /** A wingman's contact report: "Warhorse Two, contact, tank, left front!" with the bearing and
   *  range from our tank on the screen. */
  contact(u, e, type, tail = '') {
    const P = this.game.player, st = e.st || e;
    const dir = direction(P.st.heading, st.x - P.st.x, st.z - P.st.z); // from our tank's hull
    return this.wing(u, `spot_${type}`, { more: [`dir_${dir}`], text: `CONTACT, ${TYPE_WORDS[type]}, ${DIRS[dir][0]}${tail}`, old: `vo_wing_spot_${type}`, drop: true });
  }

  /** A wingman opening fire. */
  engaging(u, type) {
    const any = rnd() < 0.3;
    return this.wing(u, any ? 'eng_any' : `eng_${type}`, { text: any ? WING_LINES.eng_any[0] : `ENGAGING ${TYPE_WORDS[type]}!`, old: `vo_wing_eng_${type}`, drop: true });
  }

  /** A wingman's kill. */
  kill(u, type) {
    const any = !type || rnd() < 0.35;
    return this.wing(u, any ? 'kill_any' : `kill_${type}`, { old: 'vo_wing_kill', drop: true });
  }

  /** One of ours knocked out: if the crew lived, they say so themselves; if it went up, the
   *  nearest other wingman calls it. */
  lost(u, cooked) {
    const g = this.game, w = this.who(u);
    if (!cooked) return this.wing(u, 'bail', { old: 'vo_wing_hit', ttl: 12 });
    let by = null, best = Infinity;
    for (const o of g.units) {
      if (o === u || o === g.player || !o.alive || o.side !== 'blue' || o.kind !== 'abrams') continue;
      const d = Math.hypot(o.st.x - u.st.x, o.st.z - u.st.z);
      if (d < best) { best = d; by = o; }
    }
    const text = `${u.name} IS HIT! NO MOVEMENT!`;
    if (!by || !w.n || w.n < 2) return this.send(text, [['vo_wing_hit']], { ttl: 12 });
    return this.wing(by, `lost_${w.n}`, { text, old: 'vo_wing_hit', ttl: 12 });
  }

  /** The player's order to the platoon, then the wingmen answering, one after another. */
  order(key, text) {
    const g = this.game, P = g.player, p = parseName(P && P.name);
    const lead = p && p.n === 1 ? netId(p.sign.id) : null;
    const say = text || `${this.sign.id.toUpperCase()}, ${P ? P.name : ''}: ${ORDER_LINES[key][0]}`;
    this.send(say, [[lead, lineId('p', `order_${key}`)], [OLD_ORDER[key]]]);
    if (key === 'bound') return;
    // two or three of them answer, in their order: the first with what he's doing, the rest short
    const wings = g.units.filter((u) => u !== P && u.alive && u.side === 'blue' && u.kind === 'abrams' && parseName(u.name)).sort((a, b) => parseName(a.name).n - parseName(b.name).n).slice(0, 3);
    wings.forEach((u, i) => {
      const ack = i === 0 && ORDER_ACK[key] ? ORDER_ACK[key] : rnd() < 0.5 ? 'ack_roger' : 'ack_wilco';
      this.wing(u, ack, { ttl: 10, old: i === 0 ? 'vo_roger' : null });
    });
  }
}

