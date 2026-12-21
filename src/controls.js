// Input: the stick on the left (the driver's steering and speed, or the hand controls that lay a
// weapon at the other stations), fine aiming or looking round by dragging the right of the screen,
// the weapon and sight buttons, the crew-station tabs, the commander's orders to the driver, and
// the keyboard in a browser.
import { settings } from './storage.js';

export function createControls() {
  const $ = (id) => document.getElementById(id);
  const st = {
    stickX: 0, stickY: 0,
    lookDX: 0, lookDY: 0, looking: false,
    fire: false, mg: false, turnL: false, turnR: false,
    keys: new Set(),
    events: [],
  };

  // ---- the stick ----
  const zone = $('stick-zone'), base = $('stick-base'), knob = $('stick-knob');
  const R = 60;
  let stickId = null, sx = 0, sy = 0;
  zone.addEventListener('pointerdown', (e) => {
    if (stickId !== null) return;
    stickId = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    if (settings().stickMode === 'floating') {
      const z = zone.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY;
      base.style.left = `${sx - z.left}px`; base.style.top = `${sy - z.top}px`;
    } else {
      const b = base.getBoundingClientRect();
      sx = b.left + b.width / 2; sy = b.top + b.height / 2;
    }
    base.classList.add('on');
    moveStick(e);
  });
  const moveStick = (e) => {
    if (e.pointerId !== stickId) return;
    let dx = (e.clientX - sx) / R, dy = (e.clientY - sy) / R;
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    knob.style.transform = `translate(${dx * R}px, ${dy * R}px)`;
    const dz = 0.08, m = Math.min(1, l);
    const k = m < dz ? 0 : (m - dz) / (1 - dz) / Math.max(m, 1e-6);
    st.stickX = dx * k; st.stickY = dy * k;
  };
  const endStick = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null; st.stickX = 0; st.stickY = 0;
    knob.style.transform = 'translate(0,0)';
    base.classList.remove('on');
    base.style.left = ''; base.style.top = '';
  };
  zone.addEventListener('pointermove', moveStick);
  zone.addEventListener('pointerup', endStick);
  zone.addEventListener('pointercancel', endStick);

  // ---- drag to aim finely or look round ----
  const look = $('look-zone');
  let lookId = null, lx = 0, ly = 0;
  look.addEventListener('pointerdown', (e) => { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; look.setPointerCapture(e.pointerId); st.looking = true; });
  look.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return;
    const k = settings().sensitivity / innerHeight;
    st.lookDX += (e.clientX - lx) * k; st.lookDY += (e.clientY - ly) * k;
    lx = e.clientX; ly = e.clientY;
  });
  const endLook = (e) => { if (e.pointerId === lookId) { lookId = null; st.looking = false; } };
  look.addEventListener('pointerup', endLook);
  look.addEventListener('pointercancel', endLook);

  // ---- buttons ----
  const hold = (id, on, off) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('down'); on(); });
    const up = () => { el.classList.remove('down'); off(); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  const tap = (id, ev) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); st.events.push(ev); });
  hold('fire-btn', () => { st.fire = true; st.events.push('fire'); }, () => { st.fire = false; });
  hold('mg-btn', () => { st.mg = true; }, () => { st.mg = false; });
  hold('drv-left', () => { st.turnL = true; }, () => { st.turnL = false; });
  hold('drv-right', () => { st.turnR = true; }, () => { st.turnR = false; });
  for (const [id, ev] of [['lase-btn', 'lase'], ['ammo-btn', 'ammo'], ['zoom-btn', 'zoom'], ['thermal-btn', 'thermal'], ['desig-btn', 'designate'], ['arty-btn', 'arty'], ['rkt-btn', 'rkt'], ['flare-btn', 'flare'], ['smoke-btn', 'smoke'], ['screen-btn', 'screen'], ['air-btn', 'air'], ['resup-btn', 'resupply'], ['air-a10', 'air:a10'], ['air-f117', 'air:f117'], ['air-apache', 'air:apache'],
    ['view-btn', 'view'], ['pause-btn', 'pause'], ['drv-fwd', 'drv:fwd'], ['drv-stop', 'drv:stop'], ['drv-back', 'drv:back']]) tap(id, ev);
  for (const b of document.querySelectorAll('#stations button')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); st.events.push(`st:${b.dataset.st}`); });

  // ---- keyboard ----
  const KEYMAP = {
    l: 'lase', enter: 'lase', r: 'ammo', tab: 'ammo', z: 'zoom', t: 'thermal', e: 'designate', v: 'view', p: 'pause', escape: 'pause',
    1: 'st:driver', 2: 'st:gunner', 3: 'st:commander', 4: 'st:loader', 5: 'st:squad', m: 'st:squad',
    f: 'drv:fwd', g: 'drv:stop', h: 'drv:back', ' ': 'fire', b: 'arty', j: 'rkt', x: 'flare', k: 'smoke', c: 'screen', n: 'air', u: 'resupply', 7: 'air:a10', 8: 'air:f117', 9: 'air:apache',
  };
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (KEYMAP[k] && !e.repeat) st.events.push(KEYMAP[k]);
    st.keys.add(k);
    if (k === ' ' || k === 'tab') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => st.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => st.keys.clear());

  const out = { sx: 0, sy: 0, lookDX: 0, lookDY: 0, looking: false, fire: false, mg: false, turn: 0 };
  return {
    state: st,
    push(ev) { st.events.push(ev); },
    takeEvents() { const e = st.events; st.events = []; return e; },
    read() {
      const K = st.keys;
      let x = st.stickX, y = st.stickY;
      const kx = (K.has('arrowright') || K.has('d') ? 1 : 0) - (K.has('arrowleft') || K.has('a') ? 1 : 0);
      const ky = (K.has('arrowdown') || K.has('s') ? 1 : 0) - (K.has('arrowup') || K.has('w') ? 1 : 0);
      if (kx || ky) { x = kx * 0.8; y = ky * 0.8; }
      out.sx = x; out.sy = settings().invert ? -y : y;
      out.lookDX = st.lookDX; out.lookDY = st.lookDY; st.lookDX = 0; st.lookDY = 0;
      out.looking = st.looking;
      out.fire = st.fire || K.has(' ');
      out.mg = st.mg || K.has('c') || K.has('shift');
      out.turn = (st.turnR || K.has('.') ? 1 : 0) - (st.turnL || K.has(',') ? 1 : 0);
      return out;
    },
  };
}
