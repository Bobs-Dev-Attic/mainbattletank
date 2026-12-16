// Heat haze and mirage, for a hot clear day in the desert. The scene is drawn to a texture (with
// its depth), then to the screen through a shader that, in a band of far ground just below the
// horizon, wobbles the picture the way hot air does (the farther the ground, the more), and
// where the ground is very far lays a thin, rippling, pale-blue "water" along the horizon, the
// sky reflected in it: a mirage. Near ground is left alone. The shader does the tone mapping and
// colour conversion that drawing straight to the screen would have done, so nothing else changes.
import * as THREE from 'three';

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
#include <packing>
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform float uTime, uHeat, uHorizon, uNear, uFar, uAspect;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float dist(vec2 uv) { float d = texture2D(tDepth, uv).x; return -perspectiveDepthToViewZ(d, uNear, uFar); }
void main() {
  vec2 uv = vUv;
  float below = uHorizon - uv.y;               // how far under the horizon (screen height)
  vec2 o = vec2(0.0);
  float mir = 0.0;
  if (below > 0.0 && below < 0.3 && uHeat > 0.0) {
    float far = smoothstep(200.0, 1100.0, dist(uv));
    float band = smoothstep(0.0, 0.015, below) * (1.0 - smoothstep(0.07, 0.3, below)) * far;
    float w1 = sin(uv.y * 240.0 + uTime * 2.6 + sin(uv.x * 11.0 + uTime * 0.7) * 2.5);
    float w2 = sin(uv.y * 130.0 - uTime * 1.9 + uv.x * 23.0);
    o.x = (w1 * 0.0022 + w2 * 0.0011) * band * uHeat / uAspect * 1.6;
    o.y = sin(uv.x * 60.0 + uTime * 1.3) * 0.0007 * band * uHeat;
    // the mirage: a thin strip along the far horizon, in patches that drift
    float strip = smoothstep(0.0, 0.004, below) * (1.0 - smoothstep(0.012, 0.045, below));
    float pat = smoothstep(0.35, 0.7, noise(vec2(uv.x * 3.5 + uTime * 0.03, 4.0)));
    mir = strip * pat * smoothstep(700.0, 1500.0, dist(uv)) * uHeat;
  }
  vec3 col = texture2D(tColor, uv + o).rgb;
  if (mir > 0.0) {
    // the sky as seen in it, rippling: sampled from above the horizon
    float rip = sin(uv.x * 400.0 + uTime * 3.0) * 0.0015 + sin(uv.x * 90.0 - uTime) * 0.002;
    vec3 sky = texture2D(tColor, vec2(uv.x + rip, uHorizon + below * 2.2 + 0.01)).rgb;
    col = mix(col, sky * vec3(0.85, 0.95, 1.15) + vec3(0.03, 0.05, 0.08), mir * 0.8);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class HeatPass {
  constructor(renderer, quality) {
    this.renderer = renderer;
    this.rt = null; this.w = 0; this.h = 0;
    this.msaa = quality === 'high' ? 4 : 0;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: { tColor: { value: null }, tDepth: { value: null }, uTime: { value: 0 }, uHeat: { value: 1 }, uHorizon: { value: 0.5 }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uAspect: { value: 1.7 } },
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(g, this.mat);
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.v = new THREE.Vector3(); this.f = new THREE.Vector3();
  }

  size() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    if (this.rt && s.x === this.w && s.y === this.h) return;
    this.w = s.x; this.h = s.y;
    if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); }
    this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: this.msaa, depthBuffer: true });
    this.rt.depthTexture = new THREE.DepthTexture(s.x, s.y);
    this.rt.depthTexture.type = THREE.UnsignedIntType;
  }

  /** Draw scene from camera through the haze (heat 0..1: how hot). */
  render(scene, camera, time, heat) {
    this.size();
    const r = this.renderer;
    r.setRenderTarget(this.rt);
    r.render(scene, camera);
    r.setRenderTarget(null);
    // the horizon: where the level ground at the camera's height meets the sky, as a screen row
    camera.getWorldDirection(this.f);
    const l = Math.hypot(this.f.x, this.f.z) || 1;
    this.v.set(camera.position.x + this.f.x / l * 4000, camera.position.y, camera.position.z + this.f.z / l * 4000).project(camera);
    const u = this.mat.uniforms;
    u.tColor.value = this.rt.texture; u.tDepth.value = this.rt.depthTexture;
    u.uTime.value = time % 1000; u.uHeat.value = heat;
    u.uHorizon.value = (this.v.y + 1) / 2; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uAspect.value = camera.aspect;
    r.render(this.scene, this.cam);
  }

  dispose() { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); this.rt = null; } this.mat.dispose(); }
}
