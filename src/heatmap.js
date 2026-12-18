// The thermal sight's heat map ("ironbow"): the heat picture game.drawThermal sets up (cold
// ground and sky dark, warm bodies in grey levels by temperature, see game.temp) is drawn to a
// texture, then to the screen through a colour ramp. Cold is near-black navy, cool ground deep
// blue and violet, then magenta, red, orange and yellow for warm bodies, and white for the hottest.
// The sensor's fine fixed-pattern grain gives the ground a texture, as a real sight's picture has.
// The shader does the colour conversion drawing straight to the screen would have done.
import * as THREE from 'three';

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
uniform sampler2D tColor; uniform float uTime; uniform vec2 uRes;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// the ironbow ramp
vec3 ramp(float t) {
  const vec3 c0 = vec3(0.02, 0.00, 0.07), c1 = vec3(0.10, 0.02, 0.34), c2 = vec3(0.36, 0.04, 0.60),
    c3 = vec3(0.70, 0.08, 0.55), c4 = vec3(0.93, 0.30, 0.16), c5 = vec3(1.00, 0.58, 0.04),
    c6 = vec3(1.00, 0.86, 0.30), c7 = vec3(1.00, 1.00, 0.88);
  if (t < 0.14) return mix(c0, c1, t / 0.14);
  if (t < 0.32) return mix(c1, c2, (t - 0.14) / 0.18);
  if (t < 0.48) return mix(c2, c3, (t - 0.32) / 0.16);
  if (t < 0.60) return mix(c3, c4, (t - 0.48) / 0.12);
  if (t < 0.72) return mix(c4, c5, (t - 0.60) / 0.12);
  if (t < 0.86) return mix(c5, c6, (t - 0.72) / 0.14);
  return mix(c6, c7, min(1.0, (t - 0.86) / 0.14));
}
void main() {
  vec3 c = texture2D(tColor, vUv).rgb;
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  float t = clamp(pow(l, 0.65) * 1.1, 0.0, 1.0);
  // the sensor's grain: a fixed pattern, two pixels to a cell, with a faint shimmer over it;
  // strongest on the cool ground, so the warm bodies stay clean
  vec2 cell = floor(vUv * uRes / 2.0);
  float g = (hash(cell) - 0.5) * 0.07 + (hash(cell + fract(uTime * 3.1) * 71.3) - 0.5) * 0.025;
  t = clamp(t + g * (1.0 - smoothstep(0.45, 0.7, t)), 0.0, 1.0);
  // (the ramp is in display colours; the output conversion below expects linear)
  gl_FragColor = vec4(pow(ramp(t), vec3(2.2)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class HeatMapPass {
  constructor(renderer) {
    this.renderer = renderer; this.rt = null; this.key = '';
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: { tColor: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const quad = new THREE.Mesh(g, this.mat); quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(quad);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  /** The render target, the size of the screen. */
  size() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()), key = `${s.x}x${s.y}`;
    if (this.rt && key === this.key) return;
    this.key = key;
    if (this.rt) this.rt.dispose();
    this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, depthBuffer: true });
    this.mat.uniforms.uRes.value.set(s.x, s.y);
  }

  /** Draw the heat picture (draw() renders the scene as game.drawThermal has set it up) through
   *  the ramp. time: seconds, for the grain's shimmer. */
  render(draw, time) {
    this.size();
    const r = this.renderer, u = this.mat.uniforms;
    r.setRenderTarget(this.rt);
    draw();
    r.setRenderTarget(null);
    u.tColor.value = this.rt.texture; u.uTime.value = time % 1000;
    r.render(this.scene, this.cam);
  }

  dispose() { if (this.rt) this.rt.dispose(); this.rt = null; this.mat.dispose(); }
}
