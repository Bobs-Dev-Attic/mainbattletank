// A medevac on call. When one of our tanks is knocked out and its crew come out hurt, calling for a
// medic, a Black Hawk is sometimes sent for them: it lands beside the wreck, its medics bring the
// wounded aboard, and it lifts off. The enemy see it coming and go for the landing zone, and it
// draws their fire all the way in and out (medevac.js): keeping it alive is the player's job.
// Not every call is answered (one helicopter at a time, and not again straight away), and not in
// a mission with its own medevac or with no enemy in it.
import { Medevac, board, loadCasualties } from './medevac.js';
import { squadOf } from './missions.js';
import { groundHeight, waterLevel } from './terrain.js';

const rnd = Math.random;

export const CASEVAC = { hp: 170,
  chance: 0.45, // a call for a medic that brings the helicopter
  eta: [55, 70], // s from the call till it is over the landing zone's approach
  ground: 60, // s at most on the ground
  cooldown: 180, // s after one before another is sent
  enemy: [4, 6], // the enemy who go for the landing zone
  enemyFrom: 380, // m: how far out they start
  saved: 100, // points for each of the wounded flown out
  lost: 150, // points lost if it's shot down
};

/** Where it can set down: open, dry, flat-ish ground 25-45 m from the wreck at (x, z). */
export function findLZ(g, x, z) {
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + (i % 2) * 0.3, r = 25 + (i % 3) * 10;
    const lx = x + Math.sin(a) * r, lz = z + Math.cos(a) * r;
    const gy = groundHeight(lx, lz);
    if (gy < waterLevel(lx, lz) + 0.3) continue;
    let steep = 0;
    for (const [dx, dz] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) steep = Math.max(steep, Math.abs(groundHeight(lx + dx, lz + dz) - gy));
    if (steep > 2.2) continue;
    if (g.blocked && g.blocked(lx, lz, 9, { noUnits: true })) continue;
    return { x: lx, z: lz };
  }
  return null;
}

export class Casevac {
  constructor(game) { this.game = game; this.job = null; this.lastAt = -999; this.calls = 0; }

  /** The crew of u (one of ours, knocked out) are out and some are hurt: send the helicopter? */
  request(u, force = false) {
    const g = this.game;
    if (this.job || (g.mission && g.mission.casevac === false)) return false;
    if (!force && (g.time - this.lastAt < CASEVAC.cooldown || rnd() > CASEVAC.chance)) return false;
    const red = g.units.some((o) => o.alive && o.side === 'red') || g.soldiers.some((s) => s.alive && s.side === 'red');
    if (!red) return false;
    const lz = findLZ(g, u.st.x, u.st.z);
    if (!lz) return false;
    // it comes in from our side, away from the enemy
    const e = this.enemyCentre() || { x: lz.x, z: lz.z + 1000 };
    let dx = lz.x - e.x, dz = lz.z - e.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const from = { x: lz.x + dx * 2300 + dz * 400, z: lz.z + dz * 2300 - dx * 400 };
    this.job = { u, lz, from, away: { x: -dx, z: -dz }, eta: CASEVAC.eta[0] + rnd() * (CASEVAC.eta[1] - CASEVAC.eta[0]), phase: 'wait', H: null, wounded: [], saved: 0, sayAt: g.time + 6, said: false, t: 0 };
    this.calls++;
    return true;
  }

  /** Where the enemy are, on average (living soldiers and vehicles). */
  enemyCentre() {
    const g = this.game;
    let x = 0, z = 0, n = 0;
    for (const u of g.units) if (u.alive && u.side === 'red') { x += u.st.x; z += u.st.z; n++; }
    for (const s of g.soldiers) if (s.alive && s.side === 'red' && !s.surrendered) { x += s.x; z += s.z; n++; }
    return n ? { x: x / n, z: z / n } : null;
  }

  /** The hurt men of the knocked-out tank's crew (they come out of the hatches over a few seconds). */
  gather() {
    const j = this.job;
    for (const s of this.game.soldiers) if (s.alive && s.crew && s.crew.u === j.u && s.crew.hurt && !j.wounded.includes(s)) j.wounded.push(s);
    return j.wounded.filter((s) => s.alive && !s.boarded);
  }

  update(dt) {
    const j = this.job, g = this.game;
    if (!j) return;
    j.t += dt;
    const left = this.gather();
    if (!j.said && g.time >= j.sayAt) {
      j.said = true;
      g.radioCall('DUSTOFF IS ON THE WAY FOR YOUR WOUNDED, ONE MINUTE OUT. SECURE THE LANDING ZONE!', 'vo_casevac_coming');
    }
    if (j.phase === 'wait') {
      j.eta -= dt;
      if (!left.length && j.t > 12) { this.end(); if (j.said) g.say('DUSTOFF: NO ONE LEFT TO COME FOR. TURNING BACK.', 'radio'); return; }
      if (j.eta <= 0) this.launch();
      return;
    }
    const H = j.H;
    H.update(dt);
    if (j.contactAt && g.time >= j.contactAt) { j.contactAt = 0; if (j.enemy.some((s) => s.alive)) g.radioCall('TROOPS IN THE OPEN! THEY\'RE GOING FOR THE WRECK!', 'vo_dustoff_contact'); }
    if (!H.alive) {
      if (!j.downSaid) {
        j.downSaid = true; g.score -= CASEVAC.lost;
        g.radioCall('DUSTOFF IS DOWN! THE MEDEVAC IS DOWN!', 'vo_casevac_down');
        j.downT = g.time;
      }
      if (g.time - j.downT > 5) this.end(true);
      return;
    }
    if (j.phase === 'load') {
      H.groundT = (H.groundT || 0) + dt;
      loadCasualties(g, H, j.wounded, null, () => { j.saved++; });
      const out = H.medics.filter((m) => m.alive && !m.boarded).length;
      if ((!this.gather().length && !out) || H.groundT > CASEVAC.ground) {
        for (const m of H.medics) if (m.alive && !m.boarded) board(g, m);
        j.phase = 'lift'; H.state = 'lift'; H.t = 0;
        if (j.saved) g.radioCall('DUSTOFF LIFTING! WE HAVE YOUR WOUNDED. THANKS FOR THE COVER!', 'vo_dustoff_lift');
        else g.say('DUSTOFF LIFTING. NO ONE MADE IT ABOARD.', 'radio');
      }
      return;
    }
    if (H.state === 'gone') {
      g.score += j.saved * CASEVAC.saved;
      if (j.saved) g.say(`DUSTOFF IS AWAY WITH ${j.saved} WOUNDED.`, 'radio');
      this.end();
    }
  }

  /** The helicopter comes, and the enemy go for the landing zone. */
  launch() {
    const j = this.job, g = this.game;
    j.phase = 'inbound';
    const H = j.H = new Medevac(g, j.lz, j.from);
    H.hp = CASEVAC.hp; // an armoured one: it has to get in and out through a tank battle
    H.onFinal = () => g.radioCall('DUSTOFF TWO-ONE, SHORT FINAL. KEEP THEIR HEADS DOWN!', 'vo_dustoff_final');
    H.onLand = () => { j.phase = 'load'; H.putOutMedics(2); g.radioCall('DUSTOFF IS DOWN! MEDICS ARE OUT. GET THEM ABOARD!', 'vo_dustoff_land'); };
    H.onWarn = (k) => g.radioCall(k === 1 ? 'DUSTOFF TAKING FIRE! CLEAR THAT LZ!' : 'DUSTOFF IS HIT BAD! WE CAN\'T TAKE MUCH MORE OF THIS!', 'vo_dustoff_fire');
    g.radioCall('DUSTOFF INBOUND, LOW AND FAST. KEEP THAT LANDING ZONE CLEAR!', 'vo_casevac_inbound');
    // they've seen it coming: a section goes for the landing zone, from the enemy's side
    const a = Math.atan2(j.away.x, j.away.z) + (rnd() - 0.5) * 1.2, r = CASEVAC.enemyFrom;
    const n = CASEVAC.enemy[0] + Math.floor(rnd() * (CASEVAC.enemy[1] - CASEVAC.enemy[0] + 1));
    const T = g.world && g.world.T, outfit = T && T.terrain === 'coast' ? 'militia' : T && T.terrain === 'hills' ? 'balkan' : undefined;
    j.enemy = squadOf(g, j.lz.x + Math.sin(a) * r, j.lz.z + Math.cos(a) * r, n, 1, { mgs: 1, ...(outfit ? { outfit } : {}) });
    for (const s of j.enemy) s.advance = { x: j.lz.x, z: j.lz.z, r: 90 };
    j.contactAt = g.time + 9;
  }

  end(down = false) {
    if (this.job && this.job.H && !down) this.job.H.remove();
    this.job = null; this.lastAt = this.game.time;
  }

  /** The landing zone and the helicopter, for the HUD's cues and the map. */
  marks() {
    const j = this.job;
    if (!j || !j.said) return [];
    const gy = groundHeight(j.lz.x, j.lz.z), out = [{ x: j.lz.x, y: gy + 3, z: j.lz.z, r: 18, label: 'LZ', color: '#60ff90' }];
    if (j.H && j.H.obj && j.H.alive && j.phase !== 'load') out.push({ x: j.H.p.x, y: j.H.p.y + 4, z: j.H.p.z, r: 8, label: 'DUSTOFF', color: '#60ff90' });
    return out;
  }

  clear() { if (this.job && this.job.H) this.job.H.remove(); this.job = null; this.lastAt = -999; }
}
