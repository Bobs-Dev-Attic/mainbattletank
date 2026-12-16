// Light-amplifying night sights, as opposed to the heat picture of the thermal. The scene is drawn
// to a texture, then to the screen through a shader that turns it to a single phosphor hue and
// turns the gain up. Two looks, each how its generation of sight really looked:
//  GRN: the first generation of image-intensifier tube. Bright green phosphor, a coarse swarm of
//       scintillation grain, the picture bright at the centre and soft and dim at the edges, and
//       bright lights (a flare, a muzzle flash) bloom out and wash the view.
//  BLU: a starlight scope. A cold blue picture from very little light, drawn at a fraction of
//       the resolution so everything is chunky, pixelated blocks, with a faint scan flicker.
// The shader does the colour conversion drawing straight to the screen would have done.
import * as THREE from 'three';

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
uniform sampler2D tColor; uniform vec3 uTint; uniform float uGain, uGrain, uTime, uBloom, uEdge, uScan, uPal; uniform vec2 uRes;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// the heat map's ramp: cold blue, purple, red, orange, yellow, hot white
vec3 ramp(float t) {
  vec3 a = vec3(0.0, 0.0, 0.12), b = vec3(0.08, 0.05, 0.55), c = vec3(0.55, 0.0, 0.55), d = vec3(0.95, 0.12, 0.12), e = vec3(1.0, 0.62, 0.0), f = vec3(1.0, 0.95, 0.4), g = vec3(1.0, 1.0, 0.92);
  if (t < 0.17) return mix(a, b, t / 0.17);
  if (t < 0.34) return mix(b, c, (t - 0.17) / 0.17);
  if (t < 0.52) return mix(c, d, (t - 0.34) / 0.18);
  if (t < 0.70) return mix(d, e, (t - 0.52) / 0.18);
  if (t < 0.86) return mix(e, f, (t - 0.70) / 0.16);
  return mix(f, g, min(1.0, (t - 0.86) / 0.14));
}
void main() {
  vec3 c = texture2D(tColor, vUv).rgb;
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  if (uPal > 0.5) {
    gl_FragColor = vec4(ramp(clamp(pow(l, 0.65) * 1.1, 0.0, 1.0)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }
  // a tube's gain: it lifts the dark a lot and squashes the bright, and a bright source blooms
  float v = 1.0 - exp(-l * uGain);
  v += uBloom * smoothstep(0.7, 2.5, l);
  // the grain: every pixel flickers, the fainter the picture the worse it is
  vec2 cell = floor(vUv * uRes);
  float n = hash(cell + fract(uTime * 7.31) * 91.7) - 0.5;
  v += n * uGrain * (1.15 - v * 0.6);
  // scintillation: a few bright specks that come and go
  if (hash(cell * 1.7 + fract(uTime * 3.7) * 53.1) > 0.9965) v += 0.35;
  // the tube: bright in the middle, dim and soft at the edge
  vec2 q = vUv - 0.5; float r = length(q * vec2(1.0, 1.1));
  v *= mix(1.0, smoothstep(0.78, 0.28, r), uEdge);
  // a slow scan flicker (the starlight picture)
  v *= 1.0 - uScan * (0.5 + 0.5 * sin(vUv.y * uRes.y * 3.14159 + uTime * 9.0));
  v = clamp(v, 0.0, 1.0);
  gl_FragColor = vec4(uTint * v, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class NightPass {
  constructor(renderer) {
    this.renderer = renderer; this.rt = null; this.key = '';
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: { tColor: { value: null }, uTint: { value: new THREE.Color() }, uGain: { value: 4 }, uGrain: { value: 0.2 }, uTime: { value: 0 }, uBloom: { value: 0.3 }, uEdge: { value: 1 }, uScan: { value: 0 }, uPal: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const quad = new THREE.Mesh(g, this.mat); quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(quad);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  /** The render target: res of the screen's size, its pixels hard-edged (nearest) or smooth. */
  size(res, hard) {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(32, Math.round(s.x * res)), h = Math.max(18, Math.round(s.y * res)), key = `${w}x${h}${hard}`;
    if (this.rt && key === this.key) return;
    this.key = key;
    if (this.rt) this.rt.dispose();
    const f = hard ? THREE.NearestFilter : THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, magFilter: f, minFilter: f, depthBuffer: true });
    this.mat.uniforms.uRes.value.set(w, h);
  }

  /** Draw the heat picture (the scene as game.drawThermal has set it up, drawn by draw()) through
   *  the heat map's ramp: warmer things are redder, yellower, whiter; cold ground is blue. */
  palette(draw) {
    this.size(1, false);
    const r = this.renderer, u = this.mat.uniforms;
    r.setRenderTarget(this.rt);
    draw();
    r.setRenderTarget(null);
    u.tColor.value = this.rt.texture; u.uPal.value = 1;
    r.render(this.scene, this.cam);
    u.uPal.value = 0;
  }

  /** Draw scene from camera through the sight (look: a nv entry of thermal.js HUES; gain: the
   *  tube's automatic brightness, down by day). */
  render(scene, camera, look, gain, time) {
    this.size(look.res, look.hard);
    const r = this.renderer, u = this.mat.uniforms;
    r.setRenderTarget(this.rt);
    r.render(scene, camera);
    r.setRenderTarget(null);
    u.tColor.value = this.rt.texture; u.uTint.value.set(look.light);
    u.uGain.value = gain; u.uGrain.value = look.grain; u.uBloom.value = look.bloom; u.uEdge.value = look.edge; u.uScan.value = look.scan;
    u.uTime.value = time % 1000;
    r.render(this.scene, this.cam);
  }

  dispose() { if (this.rt) this.rt.dispose(); this.rt = null; this.mat.dispose(); }
}
