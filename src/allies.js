// Our own side's support: the supply point (a truck, an armed Humvee and the engineers and medics
// who work from them) where a stopped tank is repaired, treated and rearmed, and the allied
// column of Humvees and trucks that drives a road, halting when the enemy is close ahead.
import { play } from './audio.js';
import { SPECS } from './vehicle.js';

const START = { sabot: 18, heat: 14, he: 10 };
const MG = { coax: 3600, cal50: 900, m240: 1400 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Depot {
  /** x, z: the middle of it; h: the way the vehicles face; left: how many times it will serve. */
  constructor(g, x, z, h = 0, left = 3) {
    this.g = g; this.x = x; this.z = z; this.left = left;
    this.serving = false; this.t = 0; this.cool = 0;
    const fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx;
    const truck = g.addUnit('boxtruck', 'blue', x + rx * 9, z + rz * 9, h, 'SUPPLY TRUCK', { paint: '#5f5b3b', trailer: '#5f5b3b' });
    const hum = g.addUnit('humvee', 'blue', x - rx * 9, z - rz * 9, h, 'HUMVEE', { armed: true });
    for (const u of [truck, hum]) { u.convoy = true; u.aiDrives = false; }
    truck.aiGuns = false;
    this.vehicles = [truck, hum];
    this.crew = [];
    for (const [k, role] of [[-3, 'engineer'], [3, 'engineer'], [0, 'medic']]) {
      const s = g.addSoldier(x + rx * k + fx * 4, z + rz * k + fz * 4, false, { outfit: 'army', side: 'blue' });
      s.role = role; s.depotHome = { x: s.x, z: s.z };
      this.crew.push(s);
    }
  }

  mark() { return { x: this.x, z: this.z, r: 28, label: this.left > 0 ? 'SUPPLY POINT' : 'SUPPLY POINT (SPENT)', color: '#60c0ff' }; }

  needs(P) {
    const c = this.g.crew, S = P.spec;
    return P.hp < P.maxHp - 0.5 || P.st.mobility < 1 || S.turretRate < SPECS[P.kind].turretRate || P.gunBent > 0 ||
      Object.keys(START).some((k) => c.stock[k] < START[k]) || Object.keys(MG).some((k) => c[k] < MG[k]);
  }

  update(dt) {
    const g = this.g, P = g.player;
    this.cool -= dt;
    if (!P || !P.alive || this.left <= 0) { this.stand(); return; }
    const near = dist(P.st, this) < 36 && Math.abs(P.st.speed) < 1.2 && g.time - g.hitAt > 5 && !g.units.some((u) => u.side === 'red' && u.alive && dist(u.st, P.st) < 90);
    if (!near) { if (this.serving) { this.serving = false; g.intercom('SUPPORT: YOU MOVED. WE ARE FALLING BACK.', 'vo_support_leaving'); } this.stand(); return; }
    if (!this.serving) {
      if (this.cool > 0 || !this.needs(P)) return;
      this.serving = true; this.t = 0;
      g.radioCall('SUPPORT: ENGINEERS AND MEDICS ON THE WAY. HOLD STILL.', 'vo_support_coming');
      play('repair_work', { at: { x: P.st.x, y: P.st.y, z: P.st.z }, ref: 30, vol: 0.8 });
    }
    this.t += dt;
    // the crew gathers at the tank: the engineers at the tracks, the medic at the hatches
    this.crew.forEach((s, i) => {
      if (!s.alive) return;
      const a = P.st.heading + (i === 0 ? 1.6 : i === 1 ? -1.6 : Math.PI);
      s.home = { x: P.st.x + Math.sin(a) * 4.2, z: P.st.z + Math.cos(a) * 4.2 };
      s.dest = { ...s.home };
    });
    const k = dt / 12;
    P.hp = Math.min(P.maxHp, P.hp + P.maxHp * k);
    P.st.mobility = Math.min(1, P.st.mobility + k);
    const c = g.crew;
    // whole rounds only: the fraction carries over to the next frame
    this.acc ||= {};
    const give = (n, have, top) => { const a = (this.acc[n] || 0) + top * k * 1.2, w = Math.floor(a); this.acc[n] = a - w; return Math.min(top, have + w); };
    for (const n of Object.keys(START)) c.stock[n] = give(n, c.stock[n], START[n]);
    for (const n of Object.keys(MG)) c[n] = give(n, c[n], MG[n]);
    if (g.time % 1 < dt) play('repair_work', { at: { x: P.st.x, y: P.st.y, z: P.st.z }, ref: 30, vol: 0.6 });
    if (!this.needs(P) || this.t > 14) {
      if (P.spec.turretRate < SPECS[P.kind].turretRate) P.spec = { ...P.spec, turretRate: SPECS[P.kind].turretRate };
      P.gunBent = 0; // the tube checked and the sight re-boresighted
      this.serving = false; this.left--; this.cool = 8;
      g.say(this.left > 0 ? 'SUPPORT: SERVICED AND REARMED. GOOD LUCK.' : 'SUPPORT: SERVICED AND REARMED. THAT IS THE LAST OF THE SUPPLIES.', 'radio');
    }
  }

  stand() { for (const s of this.crew) if (s.alive && s.depotHome && !this.serving) { s.home = s.depotHome; } }
}

/** A column of allied vehicles: Humvees and supply trucks, [{ kind, armed }], spaced out behind
 *  (x, z) going along `road` ([[x, z], …]). Returns the units, for driveColumn. */
export function alliedColumn(g, road, x, z, heading, kinds, gap = 22) {
  const out = [];
  kinds.forEach((k, i) => {
    const u = g.addUnit(k.kind, 'blue', x - Math.sin(heading) * gap * i, z - Math.cos(heading) * gap * i, heading, k.name || (k.kind === 'humvee' ? `HUMVEE ${i + 1}` : `SUPPLY ${i + 1}`), { armed: !!k.armed, paint: '#5f5b3b', trailer: '#5f5b3b' });
    u.convoy = true; u.roadI = 0; u.aiDrives = true; u.aiGuns = !!k.armed;
    out.push(u);
  });
  return out;
}

/** Drive a column along its road, halting while the enemy's armour is close ahead of the lead. */
export function driveColumn(g, list, road, state, speed = 0.42) {
  const alive = list.filter((u) => u.alive);
  if (!alive.length) return;
  const lead = alive.reduce((a, b) => (b.roadI > a.roadI ? b : a));
  const danger = g.units.some((u) => u.side === 'red' && u.alive && dist(u.st, lead.st) < 320);
  // the column halts under fire: the lead vehicle pops smoke between it and the enemy, once
  if (state && danger && !state.halted && !state.smoked && g.smoke) {
    const e = g.units.filter((u) => u.side === 'red' && u.alive).reduce((a, b) => (dist(b.st, lead.st) < dist(a.st, lead.st) ? b : a));
    state.smoked = true;
    g.smoke.launch(lead.st.x, lead.st.z, Math.atan2(e.st.x - lead.st.x, e.st.z - lead.st.z));
  }
  if (state && danger !== state.halted) { state.halted = danger; g.say(danger ? 'ALLIED COLUMN HALTED: CONTACT AHEAD!' : 'ALLIED COLUMN MOVING.', 'radio'); }
  for (const u of alive) {
    const w = road[u.roadI];
    if (!w) { u.dest = null; continue; }
    if (dist(u.st, { x: w[0], z: w[1] }) < 18) u.roadI++;
    u.dest = danger ? null : { x: w[0], z: w[1], speed };
  }
}
