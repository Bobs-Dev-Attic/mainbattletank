// The bomb cam: when the F-117's laser-guided bomb falls, the video from its seeker comes up in a
// window at the top of the screen, grainy black and white, the crosshairs on the laser spot, the
// ground rushing up, until it hits: a white flash, then the picture breaks up and the window goes.
// If the laser comes off the spot, the picture drifts off it with the bomb.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';

const RELEASE = { back: 650, up: 900 }; // where the bomb starts, behind and above the spot (m)
const AFTER = { flash: 0.18, snow: 1.3 }; // the flash at impact, then the static (s)

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FRAG = `
uniform sampler2D tex; uniform float time, flash, snow; varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time * 43.0) * 43758.5453); }
void main() {
  vec3 c = texture2D(tex, vUv).rgb;
  float g = pow(dot(c, vec3(0.299, 0.587, 0.114)), 1.0 / 2.2);
  g = clamp((g - 0.45) * 1.5 + 0.5, 0.0, 1.0);
  g += (h(vUv * vec2(480.0, 360.0)) - 0.5) * 0.09; // grain
  g *= 1.0 - 0.07 * step(0.5, fract(vUv.y * 180.0)); // scan lines
  vec2 d = vUv - 0.5; g *= 1.0 - dot(d, d) * 0.9; // the lens darkening to the corners
  g = mix(g, 1.0, flash);
  g = mix(g, h(floor(vUv * vec2(160.0, 120.0))), snow);
  gl_FragColor = vec4(vec3(g), 1.0);
}`;

export class BombCam {
  constructor(game) {
    this.game = game;
    this.cam = new THREE.PerspectiveCamera(20, 4 / 3, 1, 4000);
    this.rt = new THREE.WebGLRenderTarget(480, 360);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: this.rt.texture }, time: { value: 0 }, flash: { value: 0 }, snow: { value: 0 } },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
    });
    this.quad = new THREE.Scene();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    q.frustumCulled = false;
    this.quad.add(q);
    this.qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.on = false; this.after = 0; this.t = 0;
    // the symbology over the picture
    const el = this.el = document.createElement('div');
    el.id = 'bombcam';
    el.className = 'hidden';
    el.innerHTML = '<i class="bc-h"></i><i class="bc-v"></i><b class="bc-tl">GBU-27</b><b class="bc-tr"></b><b class="bc-bl"></b><b class="bc-br"></b><b class="bc-c"></b><b class="bc-b">GHOST 17 · WPN</b>';
    (document.getElementById('hud') || document.body).appendChild(el);
    this.txt = { tr: el.querySelector('.bc-tr'), bl: el.querySelector('.bc-bl'), br: el.querySelector('.bc-br'), c: el.querySelector('.bc-c') };
  }

  /** The window's place on the screen (CSS pixels): top middle, under the radio lines. */
  rect() {
    const w = Math.round(Math.min(innerWidth * 0.3, innerHeight * 0.6 * 4 / 3)), h = Math.round(w * 0.75);
    return { x: Math.round((innerWidth - w) / 2), y: 128, w, h };
  }

  reset() { this.on = false; this.after = 0; this.el.classList.add('hidden'); }

  update(dt) {
    const S = this.game.support, A = S && S.air;
    this.t += dt;
    if (A && A.type === 'f117' && A.state === 'falling') {
      if (!this.on || this.A !== A) {
        // the release: back along the line from our tank to the spot, high up
        const P = this.game.player.st;
        let dx = A.spot.x - P.x, dz = A.spot.z - P.z;
        const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        this.A = A; this.on = true; this.after = 0;
        this.start = { x: A.spot.x - dx * RELEASE.back, z: A.spot.z - dz * RELEASE.back, y: A.spot.y + RELEASE.up };
        this.aim = { x: A.spot.x, z: A.spot.z };
      }
      // the bomb steers for the laser spot, or drifts away to where it's going once it's lost
      const to = A.aim || A.spot;
      this.aim.x += (to.x - this.aim.x) * Math.min(1, dt * 0.8); this.aim.z += (to.z - this.aim.z) * Math.min(1, dt * 0.8);
      const k = THREE.MathUtils.clamp(1 - A.t / A.fall, 0, 0.99), s = this.start; // (never quite straight down)
      const gy = groundHeight(this.aim.x, this.aim.z);
      // across at a steady speed, falling faster and faster
      const x = s.x + (this.aim.x - s.x) * k, z = s.z + (this.aim.z - s.z) * k;
      const y = gy + (s.y - gy) * (1 - k * k) + 2;
      this.cam.position.set(x, y, z);
      this.cam.up.set(this.aim.x - s.x, 0, this.aim.z - s.z).normalize(); // the way it's travelling is up the picture
      const j = 0.4 * (1 - k); // the seeker's wobble, steadier as it closes
      this.cam.lookAt(this.aim.x + Math.sin(this.t * 7) * j, gy + 1, this.aim.z + Math.cos(this.t * 5) * j);
      this.mat.uniforms.flash.value = 0; this.mat.uniforms.snow.value = 0;
      const lost = !!A.aim;
      this.txt.tr.textContent = `TTI ${Math.max(0, A.t).toFixed(1)}`;
      this.txt.bl.textContent = `ALT ${String(Math.max(0, Math.round(y - gy))).padStart(4, '0')}`;
      this.txt.br.textContent = lost ? (this.t % 0.6 < 0.3 ? 'NO LSR' : '') : 'LSR TRK';
      this.txt.c.textContent = '';
    } else if (this.on) {
      // it's hit: the flash, the picture breaking up, gone
      this.after += dt;
      this.mat.uniforms.flash.value = this.after < AFTER.flash ? 1 : 0;
      this.mat.uniforms.snow.value = this.after < AFTER.flash ? 0 : 1;
      this.txt.c.textContent = this.after < AFTER.flash ? '' : 'NO SIGNAL';
      this.txt.tr.textContent = 'TTI 0.0';
      if (this.after > AFTER.flash + AFTER.snow) this.reset();
    }
    this.mat.uniforms.time.value = this.t % 100;
  }

  /** Draw the window over the frame just rendered. */
  render(renderer) {
    if (!this.on) return;
    const r = this.rect();
    if (this.el.classList.contains('hidden')) this.el.classList.remove('hidden');
    const st = this.el.style;
    if (st.width !== `${r.w}px`) { st.left = `${r.x}px`; st.top = `${r.y}px`; st.width = `${r.w}px`; st.height = `${r.h}px`; }
    // the picture, while the bomb's still falling: the scene as its seeker sees it (the shader
    // makes it grainy black and white)
    if (this.after === 0) {
      renderer.setRenderTarget(this.rt);
      renderer.render(this.game.world.scene, this.cam);
      renderer.setRenderTarget(null);
    }
    const H = renderer.domElement.clientHeight || innerHeight;
    renderer.setViewport(r.x, H - r.y - r.h, r.w, r.h);
    renderer.setScissor(r.x, H - r.y - r.h, r.w, r.h);
    renderer.setScissorTest(true);
    const ac = renderer.autoClear; renderer.autoClear = false;
    renderer.render(this.quad, this.qcam);
    renderer.autoClear = ac;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, renderer.domElement.clientWidth || innerWidth, H);
  }
}
