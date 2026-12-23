// Headlights and tail lights for the traffic at night: a glare at each headlamp, a soft beam
// reaching out ahead along the road, and two red tail lamps. Plain additive shapes (no real
// lights, which would cost a draw of the whole scene each). Military vehicles run blacked out.
import * as THREE from 'three';

let glowTex = null;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return (glowTex = new THREE.CanvasTexture(c));
}
let beamGeom = null;
function beam() {
  // a hollow cone, apex at the lamp, opening forward (+z)
  return beamGeom ||= new THREE.ConeGeometry(2.6, 16, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 8); // (the cone's point turned to the lamp)
}

/** Which vehicles carry lights: the road traffic of the civilians (a tank never does). */
export const hasLights = (kind) => kind !== 'abrams' && kind !== 'enemyTank' && kind !== 'ifv';

/** Add the lights to a vehicle model's root (length, width, height from its spec). Returns the group. */
export function addLights(root, spec) {
  const g = new THREE.Group();
  const f = spec.length / 2, w = spec.width * 0.36, y = Math.min(1.1, spec.height * 0.4);
  const lamp = (x, z, color, size, op) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: op }));
    s.scale.set(size, size, 1); s.position.set(x, y, z); g.add(s);
  };
  for (const sx of [-1, 1]) {
    lamp(sx * w, f + 0.05, '#fff1c8', 1.7, 0.95);
    lamp(sx * w, -f - 0.05, '#ff2a20', 0.8, 0.85);
    const b = new THREE.Mesh(beam(), new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    b.position.set(sx * w, y - 0.1, f); b.rotation.x = 0.05;
    g.add(b);
  }
  root.add(g);
  return g;
}
