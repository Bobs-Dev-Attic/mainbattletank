// The legs of a four-footed animal. Each leg is a thigh swinging from the hip and a lower leg that
// folds at the knee (the hock, behind) to lift the foot clear on the forward swing, in the gait
// the speed calls for: a four-beat walk (one foot at a time), a two-beat trot (diagonal pairs) and
// a gallop (the pairs bunched, a bound). The stride gets longer with speed, and the hind legs
// stand bent, the hock back and the knee forward, as a dog's or a deer's do. A stopped animal
// stands square, the legs eased into the pose rather than snapped to it.
const T = Math.PI * 2;
const REST = { hindUp: -0.3, hindLow: 0.55, frontLow: 0.05 };

/** Pose the legs for this frame. `o` keeps the animal's gait phase and the legs' current angles;
 *  B holds the bones (fl, fr, bl, br and their lower legs fl2...); s: its speed, m/s; h: the leg's
 *  length, m. Returns the gait: 0 standing, 1 walk, 2 trot, 3 gallop. */
export function animateLegs(o, dt, B, s, h) {
  const gait = s < 0.25 ? 0 : s < 2.4 ? 1 : s < 5 ? 2 : 3;
  const stride = gait === 1 ? h * 1.5 : gait === 2 ? h * 2.4 : h * 4.5;
  o.gp = ((o.gp || 0) + (gait ? s * dt / stride * T : 0)) % T; // the phase advances by the distance covered
  const amp = gait === 1 ? 0.32 : gait === 2 ? 0.5 : 0.85, knee = gait === 1 ? 0.7 : gait === 2 ? 0.9 : 1.1;
  // each leg's place in the stride (fraction of a cycle)
  const off = gait === 1 ? { fl: 0, br: 0.25, fr: 0.5, bl: 0.75 } : gait === 2 ? { fl: 0, br: 0, fr: 0.5, bl: 0.5 } : { fr: 0, fl: 0.12, br: 0.5, bl: 0.62 };
  const L = (o.legX ||= {}), k = Math.min(1, dt * 12);
  for (const l of ['fl', 'fr', 'bl', 'br']) {
    const ph = o.gp + (off[l] || 0) * T, hind = l[0] === 'b';
    const swing = gait ? Math.sin(ph) * amp : 0;
    const fold = gait ? Math.max(0, Math.cos(ph)) * knee : 0; // the knee folds on the forward swing
    const up = (hind ? REST.hindUp : 0) + swing * (hind ? 1.1 : 1);
    const low = (hind ? REST.hindLow : REST.frontLow) + fold;
    L[l] = (L[l] ?? up) + (up - (L[l] ?? up)) * k;
    L[l + '2'] = (L[l + '2'] ?? low) + (low - (L[l + '2'] ?? low)) * k;
    B[l].rotation.x = L[l]; B[l + '2'].rotation.x = L[l + '2'];
  }
  // the body: a gallop rocks it fore and aft with the stride, a walk barely
  if (gait) B.body.rotation.x = Math.sin(o.gp + (gait === 3 ? 0.3 : 0)) * (gait === 3 ? 0.07 : 0.015);
  return gait;
}
