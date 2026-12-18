// The bridge layer (AVLB): a friendly tank chassis with a 24 m scissor bridge folded on its back.
// Sent for a gap (a fallen span of a stone bridge), it drives up the road and out along the deck to
// the edge, stops square to the gap, and launches: the folded bridge swings up over the bow, opens
// out as it goes over, and comes down across the gap (models.js AvlbModel). It's laid in about
// fifteen seconds, then the layer drops it, backs off and pulls aside, and anything can cross
// (terrain.js layBridge). It has no gun and thin armour: it needs covering while it works.
import * as THREE from 'three';
import { play } from './audio.js';
import { layBridge, deckAt } from './terrain.js';
import { AVLB_HALF, AVLB_W } from './models.js';

const LAUNCH = 16; // seconds to lay the bridge
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Avlbs {
  constructor(game) { this.game = game; this.jobs = []; this.laid = []; }

  reset() {
    for (const L of this.laid) this.game.world.scene.remove(L.mesh);
    this.jobs = []; this.laid = [];
  }

  /** A world point on a stone bridge: s along it, t across, at height y. */
  at(B, s, y = 0, t = 0) {
    const b = B.b;
    return { x: b.x + b.dx * s - b.dz * t, y, z: b.z0 + b.dz * s + b.dx * t };
  }

  /** Send a bridge layer from (x, z) to bridge the fallen span s of stone bridge B, from the side
   *  nearer (x, z). Returns the job (with its unit, job.u). */
  send(B, s, x, z, o = {}) {
    const g = this.game, b = B.b;
    const near = ((x - b.x) * b.dx + (z - b.z0) * b.dz) > (s.a + s.c) / 2 ? 1 : -1; // which side we come from
    const gap = s.c - s.a, len = AVLB_HALF * 2;
    const edge = near > 0 ? s.c : s.a; // the gap's near edge
    const start = edge + near * (len - gap) / 2; // where the bridge's near end goes
    const face = Math.atan2(-near * b.dx, -near * b.dz); // looking across the gap
    // the pivot sits 4.3 m ahead of the hull's middle at the last: the hull stops that far back
    const stop = this.at(B, start + near * 4.3, 0, 0);
    const approach = this.at(B, near * (b.half + 45), 0, 0), onDeck = this.at(B, start + near * 18, 0, 0);
    const u = g.addUnit('avlb', 'blue', x, z, Math.atan2(approach.x - x, approach.z - z), o.name || 'BRIDGE 1');
    u.aiDrives = false; u.aiGuns = false; u.avlb = true;
    const job = { u, B, s, near, start, face, stop, way: [approach, onDeck, stop], wi: 0, state: 'drive', p: 0, t: 0, said: {} };
    this.jobs.push(job);
    g.radioCall(`${u.name}: ON THE WAY TO THE GAP. COVER ME.`, 'vo_avlb_go');
    return job;
  }

  update(dt) {
    const g = this.game;
    for (let i = this.jobs.length - 1; i >= 0; i--) {
      const j = this.jobs[i], u = j.u;
      j.t += dt;
      if (!u.alive) {
        if (!j.said.dead) { j.said.dead = true; g.radioCall('WE LOST THE BRIDGE LAYER!', 'vo_avlb_lost'); }
        j.state = 'lost'; this.jobs.splice(i, 1); continue;
      }
      if (j.state === 'drive') this.drive(j, dt);
      else if (j.state === 'launch') this.launch(j, dt);
      else if (j.state === 'clear') this.clear(j, dt);
      if (!j.laid) u.model.launch(j.p);
    }
  }

  /** Along the waypoints: the road to the bridge, onto its deck, and up to the edge of the gap. */
  drive(j, dt) {
    const u = j.u, st = u.st, w = j.way[j.wi], last = j.wi === j.way.length - 1;
    const dx = w.x - st.x, dz = w.z - st.z, d = Math.hypot(dx, dz);
    const err = wrap(Math.atan2(dx, dz) - st.heading);
    let want = last ? Math.min(4, 0.3 + d * 0.3) : u.spec.vmax * 0.6;
    want *= 1 - Math.min(0.8, Math.abs(err));
    u.input.steer = Math.max(-1, Math.min(1, -err * 2));
    u.input.throttle = Math.max(0, Math.min(1, want / u.spec.vmax + (want - st.speed) * 0.25));
    u.input.brake = st.speed > want + 1;
    if (!last && d < 10) j.wi++;
    if (last && d < 0.7) {
      // there: square up to the gap and stop
      u.input.throttle = 0; u.input.brake = true; u.input.steer = 0;
      st.heading += wrap(j.face - st.heading) * Math.min(1, dt * 2);
      if (Math.abs(st.speed) < 0.2 && Math.abs(wrap(j.face - st.heading)) < 0.02) {
        st.heading = j.face; st.speed = 0;
        j.state = 'launch'; j.p = 0;
        this.game.radioCall(`${j.u.name}: AT THE GAP. LAUNCHING THE BRIDGE.`, 'vo_avlb_launch');
        play('avlb_launch', { at: st, ref: 40, vol: 1 });
      }
    }
    if (!j.said.deck && j.wi >= 2) { j.said.deck = true; this.game.say(`${j.u.name}: ON THE DECK, MOVING UP TO THE EDGE.`, 'radio'); }
  }

  /** The bridge goes over and down; at the end it's let go, and it's a road. */
  launch(j, dt) {
    const u = j.u;
    u.input.throttle = 0; u.input.brake = true; u.input.steer = 0;
    const p0 = j.p;
    j.p = Math.min(1, j.p + dt / LAUNCH);
    if (p0 < 0.35 && j.p >= 0.35) play('avlb_launch', { at: u.st, ref: 40, vol: 0.8 });
    if (j.p >= 1) {
      this.drop(j);
      j.state = 'clear'; j.backT = 0;
    }
  }

  /** Let the bridge go: it stays where it lies, and the deck carries traffic. */
  drop(j) {
    const g = this.game, u = j.u, B = j.B, b = B.b;
    const m = u.model, scene = g.world.scene;
    m.root.updateMatrixWorld(true);
    // the two halves come off the launcher as they lie, into the world
    const mesh = new THREE.Group();
    scene.add(mesh);
    mesh.attach(m.halfA);
    // the bridge as the ground knows it: along the bridge axis, from its near end
    // where it actually lies: from the launcher's pivot, along the way the hull faces
    const pv = new THREE.Vector3(); m.pivot.getWorldPosition(pv);
    const hx = Math.sin(u.st.heading), hz = Math.cos(u.st.heading);
    const n0 = { x: pv.x, y: pv.y, z: pv.z }, s0 = (pv.x - b.x) * b.dx + (pv.z - b.z0) * b.dz, dirS = -j.near;
    layBridge(n0.x, n0.z, hx, hz, AVLB_HALF * 2, AVLB_W, deckAt(b, s0), deckAt(b, s0 + dirS * AVLB_HALF * 2));
    this.laid.push({ mesh, job: j });
    play('bridge_clank', { at: n0, ref: 40, vol: 1 });
    g.radioCall(`${u.name}: BRIDGE IS IN. THE GAP IS OPEN, CROSS NOW.`, 'vo_avlb_in');
    j.laid = true;
  }

  /** Back away from the bridge and pull over to one side of the road. */
  clear(j, dt) {
    const u = j.u;
    j.backT += dt;
    if (j.backT < 7) { u.input.throttle = -0.5; u.input.brake = false; u.input.steer = 0; return; }
    u.input.throttle = 0; u.input.brake = true; u.input.steer = 0;
    j.state = 'done';
  }

  /** Is anything laid across bridge B's gap yet? */
  bridged(B) { return this.laid.some((L) => L.job.B === B); }
}
