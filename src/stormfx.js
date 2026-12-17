// Dust, sand and snow storms in the world: streaks of blown sand or snow racing past along the wind,
// and soft puffs of it rolling low over the ground, all in a box that follows the camera (as the
// rain does, in weather.js: the vertices sit still and the graphics card places each one from a
// running offset, so it's one draw call each and no per-frame work but a few uniforms). With the
// screen veil (duststreaks.js) it gives depth: near streaks whip past, far ones blur into the haze,
// and the wind can be seen coming from one side, or head-on into the view.
import * as THREE from 'three';
import { WIND } from './treefx.js';

const BOX = { x: 110, y: 18, z: 110 };
const COMMON = `
uniform vec3 uCam; uniform vec3 uOff;
const vec3 BOX = vec3(${BOX.x}.0, ${BOX.y}.0, ${BOX.z}.0);
vec3 place(vec3 seed) {
  vec3 p = seed * BOX + uOff;
  vec3 w = uCam + mod(p - uCam + BOX * 0.5, BOX) - BOX * 0.5;
  w.y = uCam.y - 5.0 + seed.y * BOX.y; // low over the ground, round the camera's height
  return w;
}`;

function streakMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uCam: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(1, 0, 0) }, uLen: { value: 4 }, uAlpha: { value: 0.3 }, uTint: { value: new THREE.Color() }, uT: { value: 0 } },
    vertexShader: `${COMMON}
      attribute vec3 aSeed; attribute float aEnd; uniform vec3 uDir; uniform float uLen; uniform float uT; varying float vA;
      void main() {
        vec3 w = place(aSeed);
        w.y += sin(uT * 2.0 + aSeed.x * 50.0) * 0.4;
        float d = distance(w, uCam);
        w -= uDir * uLen * (0.5 + aSeed.z) * aEnd * (1.0 + d * 0.015);
        vA = (1.0 - smoothstep(18.0, 52.0, d)) * smoothstep(0.5, 4.0, d) * (1.0 - aEnd * 0.85) * (0.4 + aSeed.z * 0.6);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: `uniform vec3 uTint; uniform float uAlpha; varying float vA;
      void main() { gl_FragColor = vec4(uTint, vA * uAlpha); }`,
  });
}

function puffMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uCam: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() }, uScale: { value: 400 }, uAlpha: { value: 0.12 }, uTint: { value: new THREE.Color() }, uT: { value: 0 } },
    vertexShader: `${COMMON}
      attribute vec3 aSeed; uniform float uScale; uniform float uT; varying float vA;
      void main() {
        vec3 w = place(aSeed);
        w.y = uCam.y - 4.0 + aSeed.y * 7.0 + sin(uT * 0.7 + aSeed.z * 30.0) * 0.8;
        vec4 mv = viewMatrix * vec4(w, 1.0);
        float d = -mv.z;
        vA = (1.0 - smoothstep(25.0, 55.0, length(mv.xyz))) * smoothstep(1.0, 6.0, d) * (0.5 + 0.5 * sin(uT * 0.9 + aSeed.x * 20.0));
        gl_PointSize = clamp(uScale * (3.0 + aSeed.z * 4.0) / max(d, 1.0), 2.0, 260.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uTint; uniform float uAlpha; varying float vA;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        q.y *= 1.8; // stretched out along the ground
        float r = length(q) * 2.0;
        if (r > 1.0) discard;
        gl_FragColor = vec4(uTint, vA * uAlpha * (1.0 - r) * (1.0 - r));
      }`,
  });
}

export class StormFX {
  constructor(scene, quality) {
    const N = this.N = quality === 'low' ? 900 : 2200, NP = this.NP = quality === 'low' ? 60 : 140;
    const sg = new THREE.BufferGeometry();
    const seed = new Float32Array(N * 6), end = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const a = [Math.random(), Math.random() ** 1.6, Math.random()]; // more of them low down
      seed.set(a, i * 6); seed.set(a, i * 6 + 3); end[i * 2 + 1] = 1;
    }
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    sg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    sg.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.streakMat = streakMat();
    this.streaks = new THREE.LineSegments(sg, this.streakMat);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
    pg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(NP * 3).map(() => Math.random()), 3));
    this.puffMat = puffMat();
    this.puffs = new THREE.Points(pg, this.puffMat);
    for (const m of [this.streaks, this.puffs]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m); }
    this.amount = 0; this.t = 0; this.off = new THREE.Vector3(); this.dir = new THREE.Vector3(1, 0, 0); this.speed = 0;
    this.fixed = null;
  }

  /** The weather in force (or none): dust and sand storms tan, blizzards and heavy snow white. */
  set(w) {
    const snow = !!(w && w.whiteout && !w.dust);
    this.amount = w ? (w.dust || w.whiteout || 0) : 0;
    this.snow = snow;
    this.fixed = w && w.wind ? w.wind : null;
    const on = this.amount > 0;
    this.streaks.visible = this.puffs.visible = on;
    if (!on) return;
    this.streaks.geometry.setDrawRange(0, Math.round(this.N * Math.min(1, 0.25 + this.amount * 0.75)) * 2);
    this.puffs.geometry.setDrawRange(0, Math.round(this.NP * Math.min(1, 0.3 + this.amount * 0.7)));
    const tint = snow ? '#f2f6fa' : '#d6b88a', haze = snow ? '#e6ecf2' : '#c4a274';
    this.streakMat.uniforms.uTint.value.set(tint);
    this.puffMat.uniforms.uTint.value.set(haze);
    this.streakMat.uniforms.uAlpha.value = (snow ? 0.7 : 0.6) * Math.min(1, 0.5 + this.amount * 0.6);
    this.puffMat.uniforms.uAlpha.value = (snow ? 0.34 : 0.4) * Math.min(1, 0.4 + this.amount * 0.7);
  }

  /** Which way, and how hard, the storm is blowing: a blizzard's set wind, or the wind in the trees. */
  blowing() {
    let x, z, s;
    if (this.fixed) { x = this.fixed[0]; z = this.fixed[1]; s = Math.hypot(x, z); x /= s || 1; z /= s || 1; s = 14 + s * 1.2; } else {
      const W = WIND.wind.value; const l = Math.hypot(W.x, W.y) || 1;
      x = W.x / l; z = W.y / l; s = 12 + Math.min(2, W.z || 1) * 7;
    }
    return { x, z, s: s * (0.7 + this.amount * 0.6) };
  }

  update(dt, game) {
    if (this.amount <= 0) return;
    this.t += dt;
    const b = this.blowing(), gust = 0.75 + 0.35 * Math.sin(this.t * 0.7) * Math.sin(this.t * 0.23 + 1);
    // turn the streaks smoothly with the wind
    this.dir.x += (b.x - this.dir.x) * Math.min(1, dt * 0.8); this.dir.z += (b.z - this.dir.z) * Math.min(1, dt * 0.8);
    this.dir.y = 0; this.dir.normalize();
    this.speed = b.s * gust;
    this.off.x = (this.off.x + this.dir.x * this.speed * dt) % 100000;
    this.off.z = (this.off.z + this.dir.z * this.speed * dt) % 100000;
    this.off.y = Math.sin(this.t * 0.4) * 0.6;
    const cam = game.camera.position, c = game.crew;
    const thermal = c && c.thermal && c.view === 'inside' && (c.station === 'gunner' || c.station === 'commander');
    this.streaks.visible = this.puffs.visible = !thermal;
    for (const m of [this.streakMat, this.puffMat]) { m.uniforms.uCam.value.copy(cam); m.uniforms.uOff.value.copy(this.off); m.uniforms.uT.value = this.t; }
    this.streakMat.uniforms.uDir.value.copy(this.dir);
    this.streakMat.uniforms.uLen.value = 1.5 + this.speed * 0.22;
    this.puffMat.uniforms.uScale.value = innerHeight * 0.6;
  }

  /** How much of the wind crosses the view from left to right (-1 to 1): for the screen veil. */
  across(camera) {
    const e = camera.matrixWorld.elements; // the camera's right-hand vector
    const rx = e[0], rz = e[2], l = Math.hypot(rx, rz) || 1;
    return (this.dir.x * rx + this.dir.z * rz) / l;
  }
}
