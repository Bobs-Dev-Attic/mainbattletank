// Rain, snow and lightning. Falling rain is a few thousand streaks, snow a few thousand flakes,
// all in one box that follows the camera: the vertices sit still and the graphics card works out
// where each is from the clock, wrapping it round the box, so the cost is one draw call and no
// per-frame work in JavaScript. Lightning (a thunderstorm only) is a flash that lights the whole
// scene, a jagged bolt to the ground somewhere off in the weather, and the thunder, which arrives
// a few seconds later, the way sound does.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { play } from './audio.js';

const BOX = { x: 130, y: 50, z: 130 };

const COMMON = `
uniform float uTime; uniform vec3 uCam; uniform vec3 uVel;
const vec3 BOX = vec3(${BOX.x}.0, ${BOX.y}.0, ${BOX.z}.0);
vec3 place(vec3 seed) {
  vec3 p = seed * BOX + uVel * uTime;
  return uCam + mod(p - uCam + BOX * 0.5, BOX) - BOX * 0.5 + vec3(0.0, BOX.y * 0.3, 0.0);
}`;

function rainMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(0, -22, 0) }, uAlpha: { value: 0.32 }, uLen: { value: 0.9 } },
    vertexShader: `${COMMON}
      attribute vec3 aSeed; attribute float aEnd; uniform float uLen; varying float vA;
      void main() {
        vec3 w = place(aSeed);
        float d = distance(w, uCam);
        w -= normalize(uVel) * uLen * aEnd * (1.0 + d * 0.01);
        vA = (1.0 - smoothstep(30.0, 62.0, d)) * (1.0 - aEnd * 0.6) * smoothstep(0.0, 3.0, d);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: `uniform float uAlpha; varying float vA;
      void main() { gl_FragColor = vec4(0.78, 0.84, 0.9, vA * uAlpha); }`,
  });
}

function snowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(1.5, -1.6, 0.6) }, uScale: { value: 400 }, uFlake: { value: 1 }, uSway: { value: 0.9 }, uTint: { value: new THREE.Vector3(0.96, 0.97, 1.0) }, uHard: { value: 0 } },
    vertexShader: `${COMMON}
      attribute vec3 aSeed; uniform float uScale; uniform float uFlake; uniform float uSway; varying float vA;
      void main() {
        vec3 w = place(aSeed);
        w.x += sin(uTime * 0.8 + aSeed.y * 40.0) * uSway;
        w.z += cos(uTime * 0.6 + aSeed.x * 40.0) * uSway;
        vec4 mv = viewMatrix * vec4(w, 1.0);
        float d = -mv.z;
        vA = (1.0 - smoothstep(35.0, 65.0, distance(w, uCam))) * smoothstep(0.3, 2.0, d);
        gl_PointSize = clamp(uFlake * uScale * (0.05 + aSeed.z * 0.05) / max(d, 0.5), 1.0, 18.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uTint; uniform float uHard; varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        // snow is soft-edged; a hailstone is a hard little pellet
        gl_FragColor = vec4(uTint, vA * mix(1.0 - r * r, 1.0 - r * 0.3, uHard) * 0.9);
      }`,
  });
}

/** The shock wave of a strike: a thin shell of shimmering air, racing outwards and fading. */
function shockMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uA: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() { vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); vP = position;
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA; uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.4);
        float rip = 0.55 + 0.45 * sin(vP.y * 9.0 + vP.x * 6.0 + uTime * 40.0) * sin(vP.z * 7.0 - uTime * 25.0);
        gl_FragColor = vec4(vec3(0.8, 0.9, 1.0), rim * rip * uA * 0.5);
      }`,
  });
}

export class Precip {
  constructor(scene, quality) {
    this.scene = scene;
    const N = this.N = quality === 'low' ? 1800 : 4200;
    const seed = new Float32Array(N * 3).map(() => Math.random());
    // rain: a streak is two vertices sharing a seed, the second one trailing back along the fall
    const rg = new THREE.BufferGeometry();
    const rs = new Float32Array(N * 6), re = new Float32Array(N * 2), rp = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { rs.set(seed.subarray(i * 3, i * 3 + 3), i * 6); rs.set(seed.subarray(i * 3, i * 3 + 3), i * 6 + 3); re[i * 2 + 1] = 1; }
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    rg.setAttribute('aSeed', new THREE.BufferAttribute(rs, 3));
    rg.setAttribute('aEnd', new THREE.BufferAttribute(re, 1));
    this.rainMat = rainMaterial();
    this.rain = new THREE.LineSegments(rg, this.rainMat);
    // snow: a point each
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    sg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    this.snowMat = snowMaterial();
    this.snow = new THREE.Points(sg, this.snowMat);
    // hail: hard bluish pellets, fast
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    hg.setAttribute('aSeed', new THREE.BufferAttribute(seed.map((v, i) => (i % 3 === 2 ? v : (v * 7.31) % 1)), 3));
    this.hailMat = snowMaterial();
    this.hailMat.uniforms.uTint.value.set(0.86, 0.92, 1);
    this.hailMat.uniforms.uHard.value = 1; this.hailMat.uniforms.uFlake.value = 0.5; this.hailMat.uniforms.uSway.value = 0;
    this.hail = new THREE.Points(hg, this.hailMat);
    for (const m of [this.rain, this.snow, this.hail]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m); }
    this.kind = null; this.amt = 0; this.t = 0;
    // lightning: the flash, the bolt, the thunder on its way
    this.flash = 0; this.nextBolt = 5; this.pending = [];
    this.bolt = new THREE.Group(); this.bolt.visible = false; scene.add(this.bolt);
    this.boltMat = new THREE.LineBasicMaterial({ color: '#e8eeff', fog: false, transparent: true });
    this.boltT = 0;
    this.veil = null;
    this.level = 0; // how hard it's raining, for the sound
    this.rings = [];
  }

  /** The shock wave from a strike at P: it's seen, and it throws people down and shakes the trees. */
  ring(P) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), shockMaterial());
    m.position.set(P.x, P.y, P.z); m.renderOrder = 6;
    this.scene.add(m);
    this.rings.push({ m, P: { x: P.x, y: P.y, z: P.z }, t: 0, R: 1 });
  }

  /** A mission's weather (theatres.js WEATHER) or null. */
  set(w) {
    this.shape(w);
    for (const r of this.rings) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); }
    this.rings = [];
    this.nextBolt = 4 + Math.random() * 6;
    this.pending.length = 0; this.flash = 0; this.bolt.visible = false;
    if (this.veil) this.veil.style.opacity = 0;
  }

  /** A change of weather under way (weatherfront.js): heavier or lighter, the wind turning,
   *  without starting over (the splashes and the storm's timing carry on); a new kind of
   *  precipitation starts afresh. */
  blend(w) {
    if (((w && w.precip) || null) !== this.kind) { this.set(w); return; }
    const was = this.lightning;
    this.shape(w);
    if (this.lightning && !was) this.nextBolt = 4 + Math.random() * 6;
  }

  shape(w) {
    this.kind = w && w.precip || null;
    this.amt = this.kind ? w.amt ?? 1 : 0;
    this.lightning = !!(w && w.lightning);
    this.wind = (w && w.wind) || [0, 0];
    // the kinds: rain, snow, sleet (rain and wet snow together) and hail (pellets among the rain);
    // w.look shapes them: the streak's length and strength and speed, the flake's size, fall and sway
    const L = (w && w.look) || {}, k = this.kind;
    const n = Math.round(this.N * this.amt);
    const nr = k === 'rain' ? n : k === 'sleet' ? Math.round(n * 0.55) : k === 'hail' ? Math.round(n * 0.6) : 0;
    const ns = k === 'snow' ? n : k === 'sleet' ? n - nr : 0, nh = k === 'hail' ? n - nr : 0;
    this.rain.visible = nr > 0; this.snow.visible = ns > 0; this.hail.visible = nh > 0;
    this.rain.geometry.setDrawRange(0, nr * 2);
    this.snow.geometry.setDrawRange(0, ns);
    this.hail.geometry.setDrawRange(0, nh);
    this.rainMat.uniforms.uVel.value.set(this.wind[0], -(L.speed ?? 22), this.wind[1]);
    this.rainMat.uniforms.uLen.value = L.len ?? 0.9;
    this.rainMat.uniforms.uAlpha.value = L.alpha ?? 0.32;
    this.snowMat.uniforms.uVel.value.set(1.5 + this.wind[0] * 0.5, -(L.fall ?? 1.6), 0.6 + this.wind[1] * 0.5);
    this.snowMat.uniforms.uFlake.value = L.flake ?? 1;
    this.snowMat.uniforms.uSway.value = L.sway ?? 0.9;
    this.hailMat.uniforms.uVel.value.set(this.wind[0] * 0.6, -26, this.wind[1] * 0.6);
    this.level = k === 'rain' ? this.amt * (L.loud ?? 1) : k === 'sleet' ? this.amt * 0.6 : k === 'hail' ? Math.min(1, this.amt * 1.1) : 0;
  }

  /** Gusts: in a wind (and as a change of weather blows in), now and then a gust roars past and
   *  the trees bend harder for a moment. */
  gusts(dt, game) {
    const w = game.weather, gale = Math.max((w && w.gale) || 1, game.gusty ? 1.8 : 0);
    if (this.gustT > 0 && (this.gustT -= dt) <= 0) game.world.treefx.setGale((w && w.gale) || 1);
    if (gale < 1.2) { this.nextGust = 6; return; }
    if ((this.nextGust = (this.nextGust ?? 6) - dt) > 0) return;
    this.nextGust = (8 + Math.random() * 16) / Math.min(2, gale - 0.4);
    play('wind_gust', { vol: Math.min(0.9, 0.25 + gale * 0.18) * (game.crew && game.crew.view === 'inside' ? 0.5 : 1) });
    game.world.treefx.setGale(gale * 1.7); this.gustT = 2.5;
  }

  update(dt, game) {
    this.t = (this.t + dt) % 4000;
    const cam = game.camera.position;
    for (const m of [this.rainMat, this.snowMat, this.hailMat]) { m.uniforms.uTime.value = this.t; m.uniforms.uCam.value.copy(cam); }
    this.snowMat.uniforms.uScale.value = this.hailMat.uniforms.uScale.value = innerHeight * 0.7;
    // thunder in the air
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i];
      if ((p.t -= dt) <= 0) { play(p.id, { vol: p.vol }); this.pending.splice(i, 1); }
    }
    const W = game.world;
    this.gusts(dt, game);
    if (this.lightning) {
      if ((this.nextBolt -= dt) <= 0) { this.strike(game, cam); this.nextBolt = 5 + Math.random() * 14; }
    }
    // the flash fades in a flicker
    if (this.flash > 0 || this.veilOn) {
      this.flash = Math.max(0, this.flash - dt * 3.2);
      const f = this.flash * (0.65 + 0.35 * Math.sin(this.t * 90));
      if (W.hemiBase !== undefined) { W.hemi.intensity = W.hemiBase + f * 3.2; W.sun.intensity = W.sunBase + f * 1.4; }
      if (!this.veil) {
        this.veil = document.createElement('div');
        this.veil.style.cssText = 'position:fixed;inset:0;background:#dfe8ff;pointer-events:none;opacity:0;z-index:4';
        document.body.appendChild(this.veil);
      }
      this.veil.style.opacity = String(Math.min(0.5, f * 0.5));
      this.veilOn = this.flash > 0;
    }
    // shock waves: expanding to 50 m in under a second, throwing down whoever it passes
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i], R0 = r.R;
      r.t += dt; r.R = 1 + r.t * 80;
      const fade = Math.max(0, 1 - r.t / 0.65);
      r.m.scale.setScalar(r.R); r.m.material.uniforms.uA.value = fade; r.m.material.uniforms.uTime.value = this.t;
      game.world.treefx.shock(r.P, R0, r.R, fade);
      for (const s of game.soldiers) {
        if (!s.model.visible) continue;
        const d = Math.hypot(s.cx - r.P.x, s.cy - r.P.y, s.cz - r.P.z);
        if (d >= R0 && d < r.R && d < 40) s.blast(r.P, 24, d, 0);
      }
      if (r.t > 0.65) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i, 1); }
    }
    if (this.bolt.visible) {
      this.boltT -= dt;
      this.boltMat.opacity = this.boltT > 0 ? 0.55 + 0.45 * Math.sin(this.t * 120) ** 2 : 0;
      if (this.boltT <= 0) this.bolt.visible = false;
    }
  }

  /** A bolt to the ground a few hundred metres out (or a flash in the cloud), and its thunder. */
  strike(game, cam) {
    const a = Math.random() * Math.PI * 2;
    let d = 120 + Math.random() * 1100;
    let x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d;
    // some bolts find a vehicle (the tallest, most exposed things about)
    if (Math.random() < 0.3) {
      const cand = [...game.units, ...game.hinds].filter((u) => u.alive && Math.hypot(u.st.x - cam.x, u.st.z - cam.z) < 1000);
      if (cand.length) { const u = cand[Math.floor(Math.random() * cand.length)]; x = u.st.x; z = u.st.z; d = Math.hypot(x - cam.x, z - cam.z); }
    }
    const sheet = Math.random() < 0.3; // only a glow in the cloud
    this.flash = sheet ? 0.55 : 1;
    this.veilOn = true;
    const delay = d / 343;
    const near = d < 420;
    if (sheet || d >= 160) this.pending.push({ t: delay, id: near ? 'thunder_crack' : 'thunder_roll', vol: Math.max(0.25, Math.min(1, 380 / d)) });
    if (sheet) return;
    // the bolt: down from the cloud in jagged steps, with a fork or two
    const y0 = groundHeight(x, z);
    const pts = [], top = 520;
    let bx = x + (Math.random() - 0.5) * 80, bz = z + (Math.random() - 0.5) * 80;
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      pts.push(new THREE.Vector3(bx + (x - bx) * t * t + (k && k < 14 ? (Math.random() - 0.5) * 36 : 0), top - (top - y0) * t, bz + (z - bz) * t * t + (k && k < 14 ? (Math.random() - 0.5) * 36 : 0)));
    }
    for (const c of [...this.bolt.children]) { this.bolt.remove(c); c.geometry.dispose(); }
    const add = (p, off) => {
      const g = new THREE.BufferGeometry().setFromPoints(off ? p.map((v) => v.clone().add(off)) : p);
      this.bolt.add(new THREE.Line(g, this.boltMat));
    };
    add(pts);
    add(pts, new THREE.Vector3(1.2, 0, 0.6));
    add(pts, new THREE.Vector3(-0.8, 0, -1));
    for (let f = 0; f < 2; f++) {
      const s = pts[4 + Math.floor(Math.random() * 6)], e = [s.clone()];
      for (let k = 1; k <= 5; k++) e.push(new THREE.Vector3(s.x + (Math.random() - 0.3) * 60 * k * 0.4 * (f ? 1 : -1), s.y - k * 28, s.z + (Math.random() - 0.5) * 50));
      add(e);
    }
    this.bolt.visible = true; this.boltT = 0.22;
    // where it lands: trees catch and fall, scrub is scorched
    const P = new THREE.Vector3(x, y0, z);
    if (d < 900) game.damageProps(P, 7, 250);
    game.lightningStrike(P);
    this.ring(P);
  }
}
