// The oil refinery in the desert, north-west of the town: storage tanks, distillation columns,
// pipe racks, a control house and a flare stack, all made in code. Each piece is solid (one of the
// world's buildings, so tanks and the route planner go round it) and can be destroyed. A storage
// tank that's hit hard enough bursts into flame (campaigns.js, "THE REFINERY").
import { groundHeight } from './terrain.js';
import { Parts, PAINT, box, cyl } from './geom.js';

/** The refinery round (x, z); its pieces go in `buildings`, tagged refinery: 'tank', 'column',
 *  'rack', 'house' or 'flare'. Returns the flare stack's tip, for its flame. */
export function buildRefinery(scene, buildings, x, z) {
  const add = (p, lx, lz, o) => {
    const px = x + lx, pz = z + lz, y = groundHeight(px, pz);
    const m = p.mesh(PAINT);
    m.position.set(px, y, pz); m.rotation.y = o.rot || 0;
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    buildings.push({ x: px, z: pz, hw: o.hw, hd: o.hd, rot: o.rot || 0, h: o.h, hp: o.hp, mesh: m, alive: true, y, color: o.color, tower: true, refinery: o.kind });
  };
  // the tank farm: two rows of three big storage tanks, roads between them
  for (const lz of [45, 85]) for (const lx of [-55, -15, 25]) {
    const r = 8.5 + ((lx + lz) % 3) * 0.4, h = 9 + (lz > 60 ? 1.5 : 0);
    const p = new Parts();
    p.add(cyl(r, r, h, 20, 'y', { y: h / 2 }), '#d9d6cc');
    p.add(cyl(r + 0.2, r + 0.2, 0.5, 20, 'y', { y: h - 0.4 }), '#b8b3a6'); // the rim
    p.add(cyl(r * 0.2, r, 1.1, 20, 'y', { y: h + 0.5 }), '#c9c5ba'); // the cone roof
    p.add(cyl(r + 1.2, r + 1.2, 0.6, 20, 'y', { y: 0.3 }), '#8e8576'); // the bund wall's footing
    for (let k = 0; k < 6; k++) p.add(box(0.16, h, 0.16, { x: Math.cos(k) * (r + 0.08), y: h / 2, z: Math.sin(k) * (r + 0.08) }), '#9c978a');
    p.add(box(0.8, h, 0.1, { x: r + 0.4, y: h / 2, ry: 0.3 }), '#76716a'); // the stair up the side
    add(p, lx, lz, { kind: 'tank', hw: r, hd: r, h: h + 1, hp: 650, color: '#d9d6cc' });
  }
  // the distillation columns, tall and thin, with platforms round them
  for (const [lx, lz, h, r] of [[-30, -20, 30, 2.2], [-16, -26, 24, 1.8], [-4, -18, 18, 1.5]]) {
    const p = new Parts();
    p.add(cyl(r, r, h, 12, 'y', { y: h / 2 }), '#b9b6ae');
    p.add(cyl(r * 0.4, r, 1.2, 12, 'y', { y: h + 0.6 }), '#a7a39a');
    for (let y = 5; y < h; y += 6) p.add(cyl(r + 1, r + 1, 0.2, 12, 'y', { y }), '#6c6a64');
    p.add(box(3.6, 1.2, 3.6, { y: 0.6 }), '#7d786d'); // the foundation
    add(p, lx, lz, { kind: 'column', hw: r + 1, hd: r + 1, h, hp: 500, color: '#b9b6ae' });
  }
  // the pipe racks: steel frames with bundles of pipe, running from the columns to the tanks
  for (const [lx, lz, len, rot] of [[-14, 10, 46, Math.PI / 2], [20, -6, 30, 0], [-50, -4, 26, 0]]) {
    const p = new Parts();
    for (let k = -len / 2; k <= len / 2; k += 6) for (const s of [-1.6, 1.6]) p.add(box(0.3, 5, 0.3, { x: s, y: 2.5, z: k }), '#6e6a63');
    for (const [s, y, c] of [[-1, 4.2, '#8b8172'], [0, 4.2, '#a89880'], [1, 4.2, '#7d7f80'], [-0.6, 3.2, '#5f6566'], [0.6, 3.2, '#9a8a70']]) p.add(cyl(0.28, 0.28, len, 8, 'z', { x: s, y }), c);
    add(p, lx, lz, { kind: 'rack', hw: 2, hd: len / 2, h: 5, hp: 260, rot, color: '#6e6a63' });
  }
  // the furnace and the cracking unit: a squat block with stacks
  {
    const p = new Parts();
    p.add(box(12, 8, 8, { y: 4 }), '#8f8a80');
    for (const s of [-3.5, 0, 3.5]) p.add(cyl(0.7, 0.8, 10, 8, 'y', { x: s, y: 13 }), '#5d5a55');
    add(p, 18, -34, { kind: 'column', hw: 6, hd: 4, h: 8, hp: 700, color: '#8f8a80' });
  }
  // the control house
  {
    const p = new Parts();
    p.add(box(14, 4.2, 9, { y: 2.1 }), '#c8bfa8');
    p.add(box(14.4, 0.4, 9.4, { y: 4.3 }), '#8a8478');
    for (let k = -2; k <= 2; k++) p.add(box(1.4, 1, 0.1, { x: k * 2.6, y: 2.7, z: 4.52 }), '#2e3a44');
    add(p, 55, -10, { kind: 'house', hw: 7, hd: 4.5, h: 4.4, hp: 600, color: '#c8bfa8' });
  }
  // the flare stack, burning off gas day and night
  const fx = 60, fz = -50, fh = 34;
  {
    const p = new Parts();
    p.add(cyl(0.7, 1.1, fh, 10, 'y', { y: fh / 2 }), '#7a6f64');
    for (let y = 6; y < fh; y += 9) p.add(cyl(1.6, 1.6, 0.18, 10, 'y', { y }), '#555049');
    for (const [a, b] of [[1, 1], [-1, 1], [0, -1.4]]) p.add(box(0.2, fh * 0.75, 0.2, { x: a * 2.2, y: fh * 0.37, z: b * 2.2 }), '#6b655d');
    add(p, fx, fz, { kind: 'flare', hw: 2.4, hd: 2.4, h: fh, hp: 400, color: '#7a6f64' });
  }
  // the perimeter: a low earth berm (just to look at) with a gate on the road in, south-east
  {
    const p = new Parts();
    const R = 112;
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a + 0.75), Math.cos(a + 1.12))) < 0.12) continue; // the gate
      p.add(box(17, 0.9, 2.4, { x: Math.cos(a) * R, y: 0.25, z: Math.sin(a) * R, ry: -a + Math.PI / 2 }), '#b49e74');
    }
    const m = p.mesh(PAINT);
    m.position.set(x, groundHeight(x, z), z);
    m.receiveShadow = true;
    scene.add(m);
  }
  return { x: x + fx, y: groundHeight(x + fx, z + fz) + fh + 0.6, z: z + fz };
}
