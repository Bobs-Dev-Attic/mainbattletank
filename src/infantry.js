// Infantry: soldiers that walk, run, kneel, go prone, crawl, look for cover, hurdle low rocks and
// scrub, dive out of a tank's path and into the dirt, flinch and go to ground under fire, are
// thrown by blasts, crawl when wounded, fall when killed and can lose limbs.
//
// The figure is a skinned low-poly model (models.js) with a small skeleton. Its pose is a short
// list of joint angles (POSE_KEYS); each body state ('run', 'kneelAim', 'prone', 'dead'…) is a
// function of a gait phase and the time, and the figure blends from one state into the next. When
// it leaves the ground (a hurdle, a dive, a blast) its centre flies ballistically and tumbles.
import * as THREE from 'three';
import { VOLLEY_WAIT } from './foottactics.js';
import { edgeSpot, hideSpot, nextSlide, rpgGoodShot, aspectTo } from './rooftactics.js';
import { RPG, rpgLoad } from './marksman.js';
import { makeSoldier, limbGeom, soldierGeom } from './models.js';
import { PAINT } from './geom.js';
import { groundHeight, lineOfSight } from './terrain.js';
import { hitBuilding, inFootprint, hitBuildingSeg } from './world.js';
import { play, listenerAt } from './audio.js';
import { footstep, stepHeard, STEPS } from './footsteps.js';
import { markLife } from './ground.js';
import { throwVelocity } from './thrown.js';
import { footPath, clearWalk, awayFrom, dangerAt } from './footpath.js';
import { shockEffect } from './shockwave.js';
import { duckFor } from './gunfire.js';

const rnd = Math.random;
const TAU = Math.PI * 2, HALF_PI = Math.PI / 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (t) => t * t * (3 - 2 * t);

// ------------------------------------------------------------------------------------------------
// Poses

/** The joint angles a pose sets (radians; lift in metres). pitch and roll turn the whole body
 *  about the feet: pitch +π/2 is lying face down (head forward), -π/2 on the back. */
export const POSE_KEYS = ['lift', 'pitch', 'roll', 'spX', 'spY', 'spZ', 'hdX', 'hdY', 'gunX', 'gunY', 'gunZ',
  'uaLX', 'uaLZ', 'faLX', 'uaRX', 'uaRZ', 'faRX', 'thLX', 'thLZ', 'shLX', 'thRX', 'thRZ', 'shRX'];
const K = Object.fromEntries(POSE_KEYS.map((k, i) => [k, i]));
const NK = POSE_KEYS.length;

// how the weapon is held
const LOW_READY = { gunX: 0.6, gunY: 0.35, uaRX: -0.3, uaRZ: 0.18, faRX: -0.95, uaLX: -0.6, uaLZ: -0.38, faLX: -1.15 };
const AIM = { uaRX: -0.5, uaRZ: 0.32, faRX: -1.25, uaLX: -1.05, uaLZ: -0.5, faLX: -0.5 };
const PORT = { gunX: 0.75, gunY: 0.75, gunZ: 0.35, uaRX: -0.4, uaRZ: 0.2, faRX: -1.5, uaLX: -0.85, uaLZ: -0.45, faLX: -1.35 };
const CARRY_RPG = { gunX: -0.85, uaRX: -0.4, uaRZ: 0.25, faRX: -1.9, uaLX: -0.2, faLX: -0.4 };
const AIM_RPG = { uaRX: -1.0, uaRZ: 0.35, faRX: -1.1, uaLX: -1.25, uaLZ: -0.45, faLX: -0.5 };
const PRONE_ARMS = { gunX: -1.5, uaRX: -2.25, uaRZ: 0.25, faRX: -0.75, uaLX: -2.5, uaLZ: -0.25, faLX: -0.45 };
const KNEEL = { lift: -0.42, thLX: -1.4, shLX: 1.4, thLZ: 0.06, thRX: 0.05, shRX: 1.5, thRZ: -0.04 };
const ZERO_SEED = [0.5, 0.5, 0.5, 0.5];

/** Legs (and the body's bob and sway) through a gait cycle: A the thighs' swing, B the knees'. */
function gait(out, ph, A, B, bob) {
  const s = Math.sin(ph), c = Math.cos(ph);
  out[K.thLX] += -A * s; out[K.thRX] += A * s;
  out[K.shLX] += 0.08 + B * Math.max(0, c) ** 2;
  out[K.shRX] += 0.08 + B * Math.max(0, -c) ** 2;
  out[K.lift] += -bob * s * s;
  out[K.roll] += 0.03 * s;
}

/** The joint angles for a body state. o: { ph (gait phase), t (time), aim (pitch to the target),
 *  rpg, seed ([0..1) ×4, this soldier's own variation), lie (±π/2: which way up it lies), dead
 *  (limp in the air) }. */
export function poseFor(state, o, out) {
  out.fill(0);
  const ph = o.ph || 0, t = o.t || 0, sd = o.seed || ZERO_SEED, aim = o.aim || 0, lie = o.lie ?? HALF_PI;
  const set = (h) => { for (const k in h) out[K[k]] = h[k]; };
  const add = (k, v) => { out[K[k]] += v; };
  switch (state) {
    case 'stand':
      set(o.rpg ? CARRY_RPG : LOW_READY);
      add('spX', 0.03 + Math.sin(t * 1.6) * 0.012);
      add('hdY', Math.sin(t * 0.37 + sd[0] * 6) * 0.35);
      add('thLX', -0.05); add('thRX', 0.05);
      break;
    case 'aim':
      set(o.rpg ? AIM_RPG : AIM);
      add('spX', 0.02 - aim * 0.8); add('hdX', 0.05 - aim * 0.3); add('spY', 0.12); add('hdY', -0.12);
      add('thLX', -0.18); add('shLX', 0.12); add('thRX', 0.14); add('thLZ', 0.06); add('thRZ', -0.08);
      add('spX', Math.sin(t * 1.3) * 0.008);
      break;
    case 'kneelAim':
      set(KNEEL); set(o.rpg ? AIM_RPG : AIM);
      add('spX', 0.12 - aim * 0.8); add('hdX', 0.05 - aim * 0.3); add('spY', 0.1); add('hdY', -0.1);
      break;
    case 'crouch': // hunkered down behind cover
      set(KNEEL); set(LOW_READY);
      out[K.gunX] = o.rpg ? -0.9 : -0.3; out[K.gunY] = 0.2;
      add('spX', 0.6); add('hdX', -0.35 + Math.sin(t * 0.8 + sd[1] * 5) * 0.1); add('hdY', Math.sin(t * 0.5 + sd[2] * 5) * 0.4);
      break;
    case 'surrender': // kneeling, upright, both hands high
      set(KNEEL);
      add('spX', -0.05); add('hdX', 0.1 + Math.sin(t * 0.6 + sd[0] * 6) * 0.05); add('hdY', Math.sin(t * 0.4 + sd[1] * 5) * 0.2);
      break;
    case 'duck': // rounds cracking past: a half-crouch, head tucked, hands (or the rifle) up over it
      set(o.unarmed ? {} : LOW_READY);
      add('lift', -0.22); add('thLX', -0.75); add('shLX', 0.8); add('thRX', -0.6); add('shRX', 0.7);
      add('spX', 0.7); add('hdX', 0.35); add('hdY', Math.sin(t * 1.3 + sd[2] * 5) * 0.1);
      if (o.unarmed) { out[K.uaLX] = -2.4; out[K.uaRX] = -2.4; out[K.faLX] = -1.9; out[K.faRX] = -1.9; out[K.uaLZ] = -0.35; out[K.uaRZ] = 0.35; }
      break;
    case 'cower': // a civilian caught in it: squatting low, curled over, hands over the head
      set(KNEEL);
      add('spX', 0.95 + Math.sin(t * 5 + sd[0] * 6) * 0.03); add('hdX', 0.45); add('hdY', Math.sin(t * 0.9 + sd[1] * 5) * 0.15);
      break;
    case 'walk':
      set(o.rpg ? CARRY_RPG : LOW_READY);
      gait(out, ph, 0.42, 0.7, 0.04);
      add('uaRX', 0.1 * Math.sin(ph)); add('uaLX', -0.1 * Math.sin(ph));
      add('spX', 0.06); add('spY', 0.06 * Math.sin(ph));
      break;
    case 'run':
      set(o.rpg ? CARRY_RPG : PORT);
      gait(out, ph, 0.95, 1.75, 0.07); add('lift', 0.03);
      add('uaRX', 0.22 * Math.sin(ph)); add('uaLX', -0.22 * Math.sin(ph)); add('spY', 0.12 * Math.sin(ph));
      add('spX', 0.32); add('hdX', -0.22);
      break;
    case 'crouchRun':
      set(o.rpg ? CARRY_RPG : PORT);
      gait(out, ph, 0.72, 1.3, 0.05);
      add('thLX', -0.35); add('thRX', -0.35); add('shLX', 0.55); add('shRX', 0.55);
      add('lift', -0.17); add('spX', 0.62); add('hdX', -0.5);
      add('uaRX', 0.15 * Math.sin(ph)); add('uaLX', -0.15 * Math.sin(ph));
      break;
    case 'prone':
    case 'proneHide':
    case 'crawl': {
      out[K.pitch] = HALF_PI; out[K.lift] = 0.13;
      set(PRONE_ARMS);
      add('thLZ', 0.14); add('thRZ', -0.14); add('shLX', 0.05); add('shRX', 0.05);
      if (state === 'prone') { add('spX', -0.22 - aim * 0.5); add('hdX', -1.05); add('spX', Math.sin(t * 1.4) * 0.01); }
      else if (state === 'proneHide') { add('hdX', -0.15); add('hdY', 0.6); out[K.uaRX] = -2.9; out[K.uaLX] = -2.9; out[K.uaRZ] = 0.5; out[K.uaLZ] = -0.5; out[K.faRX] = -1.5; out[K.faLX] = -1.5; out[K.gunX] = -1.4; out[K.gunY] = 0.4; }
      else {
        const s = Math.sin(ph);
        add('hdX', -0.95); add('spX', -0.12);
        add('uaLX', 0.45 * s); add('uaRX', -0.45 * s);
        add('thLZ', 0.55 * Math.max(0, s)); add('shLX', 0.9 * Math.max(0, s));
        add('thRZ', -0.55 * Math.max(0, -s)); add('shRX', 0.9 * Math.max(0, -s));
        add('roll', 0.07 * s); add('spY', 0.08 * s);
      }
      break;
    }
    case 'woundedCrawl':
    case 'woundedLie': {
      out[K.pitch] = HALF_PI; out[K.lift] = 0.13;
      const s = state === 'woundedCrawl' ? Math.sin(ph) : Math.sin(t * 0.9) * 0.15;
      out[K.uaLX] = -2.55 + 0.6 * s; out[K.uaRX] = -2.55 - 0.6 * s; out[K.uaLZ] = -0.35; out[K.uaRZ] = 0.35;
      out[K.faLX] = -0.6 - 0.5 * Math.max(0, -s); out[K.faRX] = -0.6 - 0.5 * Math.max(0, s);
      out[K.hdX] = state === 'woundedCrawl' ? -0.7 : -0.2 + Math.sin(t * 0.7) * 0.15;
      out[K.thLZ] = 0.1; out[K.thRZ] = -0.22; out[K.shRX] = 0.35 + 0.1 * s; // one leg dragging
      out[K.roll] = 0.12 * s; out[K.spY] = 0.1 * s;
      out[K.gunX] = -1.5; out[K.gunY] = -0.6; out[K.gunZ] = 0.4;
      break;
    }
    case 'jump': // hurdling something low
      set(o.rpg ? CARRY_RPG : PORT);
      out[K.thLX] = -1.25; out[K.shLX] = 1.5; out[K.thRX] = 0.35; out[K.shRX] = 1.2;
      out[K.spX] = 0.3; out[K.hdX] = -0.2; out[K.uaLX] -= 0.4;
      break;
    case 'dive':
      set(PRONE_ARMS);
      out[K.uaRX] = -2.8; out[K.uaLX] = -2.9; out[K.hdX] = -0.9; out[K.thLX] = 0.15; out[K.thRX] = 0.05;
      break;
    case 'flail': { // thrown through the air (a dead man's limbs hang, and only swing a little)
      const lim = o.dead ? 0.18 : 1, slow = o.dead ? 0.3 : 1;
      const f = (k, a, b, w) => { out[K[k]] = (o.dead ? a * 0.5 : a) + b * lim * Math.sin(t * w * slow + sd[(k.length + w) & 3] * 6); };
      f('uaLX', -1.2, 1.4, 9); f('uaLZ', -1.0, 0.7, 7); f('uaRX', -1.0, 1.4, 8); f('uaRZ', 1.0, 0.7, 6);
      f('faLX', -0.8, 0.6, 10); f('faRX', -0.8, 0.6, 11);
      f('thLX', -0.5, 0.8, 7); f('thRX', -0.3, 0.8, 9); f('shLX', 0.8, 0.6, 8); f('shRX', 0.8, 0.6, 10);
      f('thLZ', 0.3, 0.2, 5); f('thRZ', -0.3, 0.2, 6); f('hdX', 0, 0.6, 5); f('spX', 0, 0.4, 4);
      out[K.gunX] = 1.2 + sd[0]; out[K.gunY] = sd[1] * 2;
      break;
    }
    case 'buckle': // the first instant of a fall: the knees go
      set(LOW_READY);
      out[K.lift] = -0.28; out[K.thLX] = -0.7; out[K.shLX] = 1.1; out[K.thRX] = -0.4; out[K.shRX] = 0.9;
      out[K.spX] = 0.3 * Math.sign(lie); out[K.hdX] = 0.4 * Math.sign(lie);
      out[K.uaLZ] = -0.6; out[K.uaRZ] = 0.6;
      break;
    case 'down': // stunned on the ground, stirring
    case 'dead': {
      const live = state === 'down' ? 1 : 0, stir = live * Math.sin(t * 1.7 + sd[3] * 5);
      out[K.pitch] = lie; out[K.lift] = 0.13;
      const back = lie < 0 ? -1 : 1;
      out[K.uaLX] = -0.4 - sd[0] * 2.4 + stir * 0.3; out[K.uaLZ] = -(0.3 + sd[1] * 1.6);
      out[K.uaRX] = -0.2 - sd[2] * 2.6 - stir * 0.3; out[K.uaRZ] = 0.3 + sd[3] * 1.6;
      out[K.faLX] = -sd[3] * 1.6; out[K.faRX] = -sd[0] * 1.4;
      out[K.thLZ] = 0.1 + sd[1] * 0.35; out[K.thRZ] = -(0.08 + sd[2] * 0.3);
      out[K.thLX] = (sd[2] - 0.5) * 0.6 * back; out[K.shLX] = sd[0] * 1.2; out[K.shRX] = sd[3] * 0.5 + live * 0.4;
      out[K.hdY] = (sd[1] - 0.5) * 1.6; out[K.hdX] = (back > 0 ? -0.1 : 0.2) + stir * 0.15;
      out[K.spZ] = (sd[2] - 0.5) * 0.3;
      out[K.gunX] = 1.4 + sd[1] * 1.2; out[K.gunY] = (sd[0] - 0.5) * 3; out[K.gunZ] = sd[3] - 0.5;
      break;
    }
    case 'repair': { // kneeling at the work, hammering and heaving (o.job: 0 the track, 1 the engine deck)
      set(KNEEL);
      const hit = Math.max(0, Math.sin(t * 7.5 + sd[0] * 6)), pull = Math.sin(t * 2.2 + sd[1] * 6);
      out[K.spX] = 0.7 + 0.12 * pull; out[K.hdX] = -0.3; out[K.hdY] = 0.2 * Math.sin(t * 1.1 + sd[2] * 4);
      out[K.uaRX] = -1.2 - 0.9 * hit; out[K.faRX] = -1.4 + 0.6 * hit; out[K.uaRZ] = -0.15;
      out[K.uaLX] = -1.0 - 0.2 * pull; out[K.faLX] = -1.1; out[K.uaLZ] = 0.15;
      if (o.job) { out[K.lift] = 0; out[K.thLX] = -0.3; out[K.shLX] = 0.4; out[K.thRX] = 0.1; out[K.shRX] = 0.1; out[K.spX] = 0.95 + 0.1 * pull; }
      break;
    }
    case 'talk': { // standing talking: hands going, head nodding, weight shifting
      const a = Math.sin(t * 2.3 + sd[0] * 6), b = Math.sin(t * 1.7 + sd[1] * 6);
      out[K.uaRX] = -0.5 - 0.35 * Math.max(0, a); out[K.uaRZ] = 0.15; out[K.faRX] = -1.2 - 0.4 * a;
      out[K.uaLX] = -0.15 - 0.3 * Math.max(0, b); out[K.uaLZ] = -0.1; out[K.faLX] = -0.6 - 0.6 * Math.max(0, b);
      out[K.hdX] = 0.05 + Math.sin(t * 3.1) * 0.06; out[K.hdY] = Math.sin(t * 0.6 + sd[2] * 5) * 0.4;
      out[K.spY] = Math.sin(t * 0.5) * 0.08; out[K.thLX] = -0.06; out[K.thRX] = 0.06; out[K.thLZ] = 0.05;
      break;
    }
    case 'point': // pointing (at the tank), the other hand to the mouth
      out[K.uaRX] = -1.45; out[K.uaRZ] = 0.1; out[K.faRX] = -0.1; out[K.uaLX] = -0.7; out[K.uaLZ] = -0.3; out[K.faLX] = -2.1;
      out[K.hdX] = -0.05; out[K.spX] = -0.04 + Math.sin(t * 2) * 0.02; out[K.thLX] = -0.12;
      break;
    case 'mourn': // kneeling by the dead, hands to the face, rocking
      set(KNEEL);
      out[K.spX] = 0.55 + Math.sin(t * 1.6) * 0.12; out[K.hdX] = 0.35;
      out[K.uaLX] = -1.0; out[K.uaRX] = -1.0; out[K.uaLZ] = 0.25; out[K.uaRZ] = -0.25; out[K.faLX] = -2.2; out[K.faRX] = -2.2;
      break;
    case 'throw': { // an overarm throw: wind up (arm back, body turned), then whip it through
      const k = o.throwP || 0, w = Math.min(1, k / 0.6), f = k < 0.6 ? 0 : Math.min(1, (k - 0.6) / 0.15);
      out[K.uaRX] = -2.2 - 0.9 * w + 2.6 * f; out[K.uaRZ] = 0.35 - 0.2 * f; out[K.faRX] = -1.7 * w + 1.5 * f;
      out[K.uaLX] = -1.3 + 0.9 * f; out[K.uaLZ] = -0.35; out[K.faLX] = -0.3;
      out[K.spX] = -0.18 * w + 0.5 * f; out[K.spY] = 0.5 * w - 0.9 * f; out[K.hdX] = -0.1 + 0.15 * f;
      out[K.thLX] = -0.35 * w + 0.1 * f; out[K.shLX] = 0.2; out[K.thRX] = 0.25 * w - 0.15 * f; out[K.shRX] = 0.15 + 0.3 * f;
      break;
    }
    case 'climb': { // hauling himself up out of a hatch: hands on the rim, a knee coming up
      const k = Math.sin(t * 5 + sd[0] * 6);
      out[K.uaLX] = -2.35 + 0.3 * k; out[K.uaRX] = -2.35 - 0.3 * k; out[K.uaLZ] = -0.35; out[K.uaRZ] = 0.35;
      out[K.faLX] = -0.9; out[K.faRX] = -0.9;
      out[K.thLX] = -1.1 - 0.3 * k; out[K.shLX] = 1.3; out[K.thRX] = -0.4 + 0.3 * k; out[K.shRX] = 0.8;
      out[K.spX] = 0.35; out[K.hdX] = -0.25; out[K.gunX] = -0.9; out[K.gunY] = 0.3;
      break;
    }
    case 'woundedSit': { // sat on the ground, legs out, a hand pressed to the wound; the other waving for help
      out[K.lift] = -0.78; out[K.thLX] = -1.45; out[K.thRX] = -1.5; out[K.shLX] = 0.15; out[K.shRX] = 0.4; out[K.thLZ] = 0.12; out[K.thRZ] = -0.15;
      out[K.spX] = 0.15 + Math.sin(t * 0.8 + sd[0] * 5) * 0.05; out[K.hdX] = 0.1 + Math.sin(t * 0.6) * 0.08; out[K.hdY] = Math.sin(t * 0.4 + sd[1] * 5) * 0.4;
      out[K.uaLX] = -0.4; out[K.uaLZ] = 0.2; out[K.faLX] = -1.9;
      if (o.wave) { out[K.uaRX] = -2.7 + Math.sin(t * 7) * 0.35; out[K.uaRZ] = 0.35 + Math.sin(t * 7) * 0.25; out[K.faRX] = -0.3; out[K.hdX] = -0.25; }
      else { out[K.uaRX] = -0.2; out[K.uaRZ] = 0.3; out[K.faRX] = -0.4; }
      out[K.gunX] = 1.4; out[K.gunY] = -0.5;
      break;
    }
    case 'wave': // a mob: arms up, shaking fists, shouting
      out[K.uaLX] = -2.5 + Math.sin(t * 6 + sd[0] * 5) * 0.4; out[K.uaLZ] = -0.3; out[K.faLX] = -0.5 - Math.max(0, Math.sin(t * 6)) * 0.6;
      out[K.uaRX] = -2.2 + Math.sin(t * 5 + sd[1] * 5) * 0.5; out[K.uaRZ] = 0.3; out[K.faRX] = -0.4;
      out[K.spX] = -0.08 + Math.sin(t * 3) * 0.05; out[K.hdX] = -0.15; out[K.lift] = Math.max(0, Math.sin(t * 6 + sd[2] * 5)) * 0.05;
      out[K.thLX] = -0.1; out[K.thRX] = 0.1;
      break;
    default:
      set(LOW_READY);
  }
  if (o.unarmed) unarmed(state, out, ph, t);
  // rounds carried in both arms, across the chest (a crewman bringing up a resupply)
  if (o.carry && !LYING_STATES.has(state)) { out[K.uaLX] = -0.75; out[K.uaRX] = -0.75; out[K.uaLZ] = 0.22; out[K.uaRZ] = -0.22; out[K.faLX] = -1.25; out[K.faRX] = -1.25; out[K.spX] = Math.max(out[K.spX], -0.08) - 0.05; }
  if (o.elder && !LYING_STATES.has(state)) { out[K.spX] += 0.28; out[K.hdX] -= 0.22; out[K.thLX] -= 0.05; out[K.thRX] -= 0.05; out[K.shLX] += 0.12; out[K.shRX] += 0.12; } // an old stoop
  return out;
}

const LYING_STATES = new Set(['prone', 'proneHide', 'crawl', 'woundedCrawl', 'woundedLie', 'woundedSit', 'down', 'dead', 'dive', 'flail']);

/** Arms with nothing in their hands: hanging, swinging, over the head when lying flat. */
function unarmed(state, out, ph, t) {
  const s = Math.sin(ph);
  switch (state) {
    case 'stand': case 'aim': case 'kneelAim': case 'buckle':
      out[K.uaLX] = 0.05 + Math.sin(t * 0.7) * 0.03; out[K.uaLZ] = -0.08; out[K.faLX] = -0.15;
      out[K.uaRX] = 0.05; out[K.uaRZ] = 0.08; out[K.faRX] = -0.2; break;
    case 'walk': out[K.uaLX] = -0.35 * s; out[K.uaRX] = 0.35 * s; out[K.uaLZ] = -0.08; out[K.uaRZ] = 0.08; out[K.faLX] = -0.3; out[K.faRX] = -0.3; break;
    case 'run': case 'crouchRun': out[K.uaLX] = -0.9 * s; out[K.uaRX] = 0.9 * s; out[K.uaLZ] = -0.15; out[K.uaRZ] = 0.15; out[K.faLX] = -1.3; out[K.faRX] = -1.3; break;
    case 'surrender': out[K.uaLX] = -2.95 + Math.sin(t * 1.1) * 0.05; out[K.uaRX] = -2.95 + Math.sin(t * 1.3 + 1) * 0.05; out[K.uaLZ] = -0.3; out[K.uaRZ] = 0.3; out[K.faLX] = -0.35; out[K.faRX] = -0.35; break;
    case 'cower': out[K.uaLX] = -2.5; out[K.uaRX] = -2.5; out[K.uaLZ] = 0.55; out[K.uaRZ] = -0.55; out[K.faLX] = -2.1; out[K.faRX] = -2.1; break;
    case 'crouch': out[K.uaLX] = -0.7; out[K.uaRX] = -0.7; out[K.faLX] = -1.7; out[K.faRX] = -1.7; out[K.uaLZ] = 0.2; out[K.uaRZ] = -0.2; out[K.hdX] = 0.5; out[K.spX] = 0.8; break;
    case 'prone': case 'proneHide': case 'dive': out[K.uaLX] = -2.9; out[K.uaRX] = -2.9; out[K.faLX] = -1.6; out[K.faRX] = -1.6; out[K.hdX] = 0.1; break;
    default: break;
  }
}

/** A point on the body's centre line, h metres up it from the feet, in the world: the body turned
 *  by heading (yaw), pitch and roll (in that order, about the feet). */
export function bodyPoint(x, y, z, heading, pitch, roll, h, out = {}) {
  // roll, then pitch, then yaw, applied to (0, h, 0)
  const rx = -h * Math.sin(roll), ry = h * Math.cos(roll);
  const py = ry * Math.cos(pitch), pz = ry * Math.sin(pitch);
  out.x = x + rx * Math.cos(heading) + pz * Math.sin(heading);
  out.y = y + py;
  out.z = z - rx * Math.sin(heading) + pz * Math.cos(heading);
  return out;
}

// ------------------------------------------------------------------------------------------------
// Cover

/** Cover by a building: a spot against the wall turned away from the threat (tx, tz), near the
 *  corner nearest (sx, sz), and the step out past the corner to shoot from. b: { x, z, hw, hd, rot }. */
export function coverBehindBox(b, tx, tz, sx, sz) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  const toL = (x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
  const toW = (lx, lz) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
  const [ltx, ltz] = toL(tx, tz), [lsx, lsz] = toL(sx, sz);
  const tl = Math.hypot(ltx, ltz) || 1, ux = ltx / tl, uz = ltz / tl;
  let best = null;
  for (const cx of [-1, 1]) for (const cz of [-1, 1]) {
    // the wall that faces most away from the threat, of the two meeting at this corner
    const awayX = cx * ux, awayZ = cz * uz;
    if (Math.min(awayX, awayZ) > 0.05) continue; // both walls face the threat: no cover at this corner
    let lx, lz, px, pz;
    if (awayZ <= awayX) { lx = cx * (b.hw - 0.6); lz = cz * (b.hd + 0.55); px = cx * 1.3; pz = 0; }
    else { lx = cx * (b.hw + 0.55); lz = cz * (b.hd - 0.6); px = 0; pz = cz * 1.3; }
    const d = Math.hypot(lx - lsx, lz - lsz);
    if (!best || d < best.d) best = { d, lx, lz, px, pz };
  }
  if (!best) return null;
  const [x, z] = toW(best.lx, best.lz);
  const peekX = best.px * c + best.pz * s, peekZ = -best.px * s + best.pz * c;
  return { x, z, peekX, peekZ };
}

/** Cover behind something round (a rock, a wreck): the spot on its far side from the threat. */
export function coverBehindRound(cx, cz, rad, tx, tz) {
  const dx = cx - tx, dz = cz - tz, d = Math.hypot(dx, dz) || 1;
  return { x: cx + dx / d * (rad + 0.45), z: cz + dz / d * (rad + 0.45), ax: dx / d, az: dz / d };
}

/** The nearest useful cover for soldier s from its threat, within maxR: { x, z, peekX, peekZ, h,
 *  tx, tz } or null. */
function findCover(s, maxR, exclude, at = s) {
  const g = s.game, W = g.world;
  const th = s.threat || { x: s.x + Math.sin(s.heading) * 60, z: s.z + Math.cos(s.heading) * 60 };
  const dThreat = Math.hypot(s.x - th.x, s.z - th.z);
  let best = null, bestScore = Infinity;
  const consider = (c, h) => {
    if (!c) return;
    const d = Math.hypot(c.x - at.x, c.z - at.z);
    if (d > maxR) return;
    if (exclude && Math.hypot(c.x - exclude.x, c.z - exclude.z) < 2) return;
    // someone already there: shuffle along a little, or leave it
    for (const o of g.soldiers) {
      if (o !== s && o.alive && o.cover && Math.hypot(o.cover.x - c.x, o.cover.z - c.z) < 1) {
        const ax = c.peekZ ?? c.az ?? 0, az = -(c.peekX ?? c.ax ?? 0), l = Math.hypot(ax, az) || 1;
        c.x += ax / l * 1.1 * (rnd() < 0.5 ? 1 : -1); c.z += az / l * 1.1;
        break;
      }
    }
    const score = d + Math.max(0, dThreat - Math.hypot(c.x - th.x, c.z - th.z)) * 1.5;
    if (score < bestScore && !hitBuilding(W.buildings, c.x, c.z, 0.2)) { bestScore = score; best = { ...c, h }; }
  };
  for (const b of W.buildings) {
    if (!b.alive || b.tower || Math.hypot(b.x - at.x, b.z - at.z) > maxR + b.hw + b.hd) continue;
    consider(coverBehindBox(b, th.x, th.z, at.x, at.z), b.crumbled ? Math.min(b.h, 1.8) : b.h);
  }
  for (const p of W.propsNear(at.x, at.z, maxR)) {
    if (p.kind !== 'rock' || p.state === 'broken' || p.s < 0.85) continue;
    const c = coverBehindRound(p.x, p.z, p.s * 1.05, th.x, th.z);
    consider({ x: c.x, z: c.z, peekX: 0, peekZ: 0, ax: c.ax, az: c.az }, p.s * 0.65);
  }
  for (const u of g.units) {
    if (u.alive || Math.hypot(u.st.x - at.x, u.st.z - at.z) > maxR + 4) continue;
    const r = u.spec.width * 0.55 + 0.5;
    const c = coverBehindRound(u.st.x, u.st.z, r, th.x, th.z);
    consider({ x: c.x, z: c.z, peekX: c.az * r * 0.9, peekZ: -c.ax * r * 0.9, ax: c.ax, az: c.az }, u.spec.height * 0.85);
  }
  if (best) { best.tx = th.x; best.tz = th.z; }
  return best;
}

// ------------------------------------------------------------------------------------------------
// The soldier

const SPEED = { walk: 1.45, run: 5.2, crouchRun: 3.4, crawl: 0.55, woundedCrawl: 0.32 };
const STRIDE = { walk: 1.45, run: 2.7, crouchRun: 2.0, crawl: 0.75, woundedCrawl: 0.6 };
const LYING = new Set(['prone', 'proneHide', 'crawl', 'woundedCrawl', 'woundedLie', 'woundedSit', 'down', 'dead', 'dive']);
const BREAKABLE = new Set(['engage', 'incover', 'tocover', 'prone']); // a soldier's modes he can break and run from
const DUCKED = new Set([...LYING, 'crouch', 'cower', 'kneelAim', 'surrender', 'climb', 'thrown', 'buckle']); // low already: no ducking
const DUCK = new Float32Array(NK);
const DUCK_ALL = POSE_KEYS.map((k, i) => i).filter((i) => i !== K.pitch && i !== K.roll);
const DUCK_UPPER = ['spX', 'hdX', 'hdY', 'gunX', 'gunY', 'gunZ', 'uaLX', 'uaLZ', 'faLX', 'uaRX', 'uaRZ', 'faRX'].map((k) => K[k]);
const FRIGHT = new Set(['flee', 'hide', 'drop', 'wounded', 'down']); // a civilian's modes once frightened
const LIMB_BONE = { armL: 'uaL', armR: 'uaR', legL: 'thL', legR: 'thR' };
const BLOOD = new THREE.Color('#3e0d09');
const tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();

export class Soldier {
  /** o: { outfit ('army', 'balkan', 'militia', 'civ', 'civB'), civ (an unarmed civilian),
   *  perch (a building: on its roof), mob (a civilian who mobs the tank) }. */
  constructor(game, x, z, rpg, side = 'red', o = {}) {
    this.game = game;
    this.civ = !!o.civ; this.mob = !!o.mob;
    this.kind = o.outfit || (this.civ ? 'civ' : 'army');
    this.size = 1; this.girth = 1; this.pace = 1; this.runPace = 1;
    if (this.civ) this.persona = makePersona(this, o);
    this.perch = o.perch ? { b: o.perch, y: o.perch.y + o.perch.h * (o.perch.inst ? 0.93 : 1) + 0.05 } : null;
    this.x = x; this.z = z; this.y = this.floorAt(x, z);
    this.heading = rnd() * TAU;
    this.rpg = rpg && !this.civ; this.side = this.civ ? 'civ' : side;
    this.mg = !!o.mg && !this.rpg && !this.civ; // a machine gunner: long bursts, lying behind his gun
    this.burst = 0;
    this.hp = (rpg || this.mg ? 12 : 10) * (this.persona ? this.persona.hp : 1); this.alive = true;
    this.look = Math.floor(rnd() * 8); this.grey = !!(this.persona && this.persona.age === 'elder');
    const m = makeSoldier(this.rpg || (this.mg ? 'mg' : false), this.kind, this.look, this.grey);
    this.model = m.root; this.mesh = m.mesh; this.bones = m.bones;
    this.model.scale.set(this.size * this.girth, this.size, this.size * this.girth);
    game.world.scene.add(this.model);
    this.fireT = 2 + rnd() * 4;
    this.moveT = 4 + rnd() * 8;
    this.dest = null; this.target = null; this.threat = null;
    this.scanT = rnd();
    this.home = { x, z };
    this.inert = false;
    this.seed = [rnd(), rnd(), rnd(), rnd()];
    this.kneels = this.seed[1] < 0.5; // some prefer to shoot kneeling
    this.mode = 'idle'; this.modeT = 0;
    this.stance = 'stand'; this.gait = 'walk';
    this.state = 'stand'; this.ph = rnd() * TAU; this.t = rnd() * 10;
    this.pose = new Float32Array(NK); this.from = new Float32Array(NK); this.goal = new Float32Array(NK);
    this.blend = 1; this.blendDur = 0.25; this.curve = 0;
    this.supp = 0; this.calm = 0; this.cover = null; this.expose = false; this.exposeT = 0;
    this.wound = null; this.lost = new Set(); this.air = null; this.lie = HALF_PI; this.flinch = 0; this.duck = 0;
    this.deadT = 0; this.diedAt = -1e9; this.downT = 0; this.stained = false; this.sink = 0;
    this.jumpCd = 0; this.aimPitch = 0; this.moving = false; this.detour = 0; this.detourT = 0;
    this.cx = x; this.cy = this.y + 1; this.cz = z; this.ex = x; this.ey = this.y + 1.55; this.ez = z;
    this.cap = { ax: x, ay: this.y + 0.15, az: z, bx: x, by: this.y + 1.7, bz: z, r: 0.3 };
    poseFor('stand', { seed: this.seed }, this.pose);
    this.apply();
  }

  // ---- each frame -------------------------------------------------------------------------------

  /** The floor under (x, z): the ground, or the roof he's on. */
  floorAt(x, z) {
    const p = this.perch;
    // a roof still up: the house standing, or built from parts with its roof not yet fallen
    if (p && (p.b.alive || p.b.roofUp) && inFootprint(p.b, x, z, 0.4)) return p.y - (p.b.crumbled && p.b.alive ? p.b.h * 0.28 : 0);
    return groundHeight(x, z);
  }

  update(dt) {
    this.t += dt;
    if (this.shove) this.staggered(dt);
    if (this.air) this.fly(dt);
    else if (!this.alive) this.deadUpdate(dt);
    else if (this.bail) this.bailing(dt);
    else if (this.nade) this.throwing(dt);
    else if (this.crew && this.crewman(dt)) { /* bled out */ }
    else if (this.inert) this.setState('stand'); // a practice target: it stands there
    else if (this.surrendered) this.thinkPow(dt);
    else if (this.civ) this.thinkCiv(dt);
    else if (this.perch) this.thinkPerch(dt);
    else this.think(dt);
    this.animate(dt);
  }

  /** Leave a boot print every pace or so, left foot then right: deep in mud, plain in sand and
   *  snow, faint on a road, none on rock or indoors; the ones near the player only. */
  footprint(g, step, gt) {
    this.pace2 = (this.pace2 || 0) + step;
    const gap = (gt === 'run' ? 1.5 : gt === 'crouchRun' ? 1.1 : 0.7) * this.size;
    if (this.pace2 < gap) return;
    this.pace2 = 0;
    const P = g.camera.position;
    const d2 = (this.x - P.x) ** 2 + (this.z - P.z) ** 2;
    if (d2 > 140 * 140) return;
    const floor = this.y > groundHeight(this.x, this.z) + 0.4;
    const kind = g.world.surface(this.x, this.z), depth = g.world.water(this.x, this.z)?.depth || 0;
    // the step heard (footsteps.js): near enough, and within the budget
    const ear = listenerAt();
    if (stepHeard(g.steps ||= {}, Math.hypot(this.x - ear.x, this.y - ear.y, this.z - ear.z), ear.inside, g.time)) {
      const at = { x: this.x, y: this.y, z: this.z };
      for (const f of footstep({ surf: kind, water: depth, floor, gait: gt, civ: this.civ, child: this.persona && this.persona.age === 'child', size: this.size })) {
        play(f.id, { at, ref: STEPS.ref, vol: f.vol, rate: f.rate, near: true });
      }
    }
    if (floor || kind === 'rock' || depth > 0.1) return;
    this.foot = -(this.foot || 1);
    const sx = Math.cos(this.heading) * 0.11 * this.size * this.foot, sz = -Math.sin(this.heading) * 0.11 * this.size * this.foot;
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading), L = 0.3 * this.size;
    const x = this.x + sx, z = this.z + sz;
    const life = markLife(kind, (g.weather && g.weather.dust) || 0);
    g.prints.lay(x - fx * L / 2, z - fz * L / 2, x + fx * L / 2, z + fz * L / 2, 0.12 * this.size, kind, life || (kind === 'road' ? 60 : 420), kind === 'mud' ? 0.9 : 0.6);
  }

  /** A gunman on a roof: up over the parapet to shoot, down behind it when the fire comes. */
  /** A gunman on a roof (rooftactics.js): hidden back from the edge, up to it to fire for a few
   *  seconds, and back, coming up somewhere else each time; an RPG waits for a close shot down
   *  on a vehicle or one with its back to him, or for the volley. */
  thinkPerch(dt) {
    const g = this.game;
    this.reload(dt);
    this.supp = Math.max(0, this.supp - dt * 0.6);
    this.flinch = Math.max(0, this.flinch - dt * 4);
    this.scanT -= dt;
    if (this.scanT <= 0) { this.scanT = 0.7; this.scan(); }
    const t = this.target, b = this.perch.b;
    if (t) this.threat = { x: t.st.x, z: t.st.z };
    const R = (this.roof ||= { state: 'hide', t: 1 + rnd() * 3, slide: rnd() * 2 - 1, waited: 0, at: 0 });
    const th = this.threat;
    this.scoot = false;
    R.t -= dt;
    const goTo = (p) => { if (Math.hypot(p.x - this.x, p.z - this.z) > 0.35) { this.dest = p; this.gait = 'crouchRun'; } else this.dest = null; };
    if (!th) {
      // nothing yet: crouched back from the edge, watching
      this.hiding = true; this.stance = 'crouch'; this.mode = 'incover'; this.dest = null;
    } else if (R.state === 'hide') {
      this.hiding = true; this.mode = 'incover'; this.stance = 'crouch';
      goTo(hideSpot(b, th.x, th.z, R.slide, R.alt));
      if (this.supp > 3) R.t = Math.max(R.t, 1.5 + this.supp * 0.6); // rounds cracking round: stay down
      // (an RPG reloads back here, out of sight: up only with a round ready)
      let ready = !!t && this.supp < 2.5 && (!this.rpg || this.fireT < 1.5);
      if (ready && this.rpg) {
        const d = Math.hypot(t.st.x - this.x, t.st.z - this.z);
        if (d < 380) R.waited += dt;
        const v = g.lastVolley, signal = v && v.target === t && g.time < v.t + 1 && d < 380;
        ready = signal || (t.st.heading !== undefined ? rpgGoodShot(d, aspectTo(t.st.x, t.st.z, t.st.heading, this.x, this.z), R.waited) : d < 380);
        if (signal) R.t = 0;
      }
      if (R.t <= 0) { if (ready) R.state = 'edge'; else R.t = 0.6; }
    } else if (R.state === 'edge') {
      // crawling up to the parapet, still out of sight
      this.hiding = true; this.mode = 'incover'; this.stance = 'crouch';
      goTo(edgeSpot(b, th.x, th.z, R.slide, R.alt));
      if (!this.dest) { R.state = 'fire'; R.t = this.rpg ? 4 : this.mg ? 4 + rnd() * 2 : 2.5 + rnd() * 2.5; R.at = g.time; if (!this.rpg) this.fireT = Math.min(this.fireT, 0.4 + rnd() * 0.5); }
      if (this.supp > 3.5) { R.state = 'hide'; R.t = 2 + this.supp * 0.5; }
    } else {
      // up at the edge and firing
      this.hiding = false; this.mode = 'engage'; this.dest = null;
      this.stance = t ? (this.rpg || this.kneels ? 'kneelAim' : 'aim') : 'crouch';
      const fired = this.rpg && (this.shotAt ?? -99) > R.at && g.time - this.shotAt > 0.6;
      if (R.t <= 0 || !t || this.supp > 3 || fired) { R.state = 'hide'; R.t = 2.5 + rnd() * 4 + this.supp; R.waited = 0; R.slide = nextSlide(R.slide, rnd()); R.alt = !R.alt && rnd() < 0.6; }
    }
    this.move(dt);
    this.shoot(dt);
  }

  /** Off the roof: the building under him came down. */
  fallFromRoof() {
    if (!this.perch) return;
    const a = rnd() * TAU;
    this.perch = null;
    if (!this.alive) { // a body: it slides off and drops with the rubble, limp
      this.launch('thrown', Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2);
      this.setState('dead', 0.1);
      return;
    }
    this.fallDmg = 2 + rnd() * 3; // battered by the masonry coming down with him (and the drop: land)
    this.launch('thrown', Math.cos(a) * 2, 1.5, Math.sin(a) * 2, (rnd() - 0.5) * 6, (rnd() - 0.5) * 3);
  }

  /** The top of the house under him crumbles off: he goes down with what's left of the roof,
   *  knocked off his feet and bruised, still on it. */
  dropWithRoof() {
    if (!this.perch || this.air) return;
    if (this.alive) this.fallDmg = 1 + rnd() * 2;
    this.launch('thrown', (rnd() - 0.5) * 0.6, 0.6, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 3, (rnd() - 0.5) * 2);
    if (!this.alive) this.setState('dead', 0.1);
  }

  /** A civilian, by his or her nature (persona: age, temper): about their business, talking in
   *  little groups, children at play, the curious come to gawp at the tank, the angry mobbing it;
   *  and when the shooting starts, running, cowering, crying, praying; afterwards, mourning the
   *  dead. */
  thinkCiv(dt) {
    const g = this.game, pe = this.persona;
    this.supp = Math.max(0, this.supp - dt * 0.35);
    this.flinch = Math.max(0, this.flinch - dt * 4);
    this.modeT += dt; this.jumpCd -= dt;
    this.quiet = this.supp < 0.2 ? (this.quiet || 0) + dt : 0;
    if (this.burning) { this.onFire(dt); return; }
    if (this.mode !== 'down' && this.dodge()) return;
    // gunfire or a blast close by (the timid take fright sooner, the angry last): see takeFright.
    // Someone hiding stays hidden; someone crouched in the open is moved on by fire coming closer
    const afraid = FRIGHT.has(this.mode) || (this.mode === 'cower' && (this.cover || this.supp < pe.nerve + 1.5));
    if (this.supp > pe.nerve && !afraid) this.takeFright();
    const P = g.player && g.player.alive ? g.player.st : null;
    const dP = P ? Math.hypot(P.x - this.x, P.z - this.z) : 1e9;
    switch (this.mode) {
      case 'idle':
        this.stance = 'stand';
        if (this.mob && P && dP < 140) { this.setMode('mob'); this.ringA = rnd() * TAU; this.ringR = 13 + rnd() * 9; g.crowdRoar(this); break; }
        if (pe.temper === 'curious' && P && dP < 160 && this.quiet > 6) { this.setMode('watch'); break; }
        if (this.prankish && P && dP > 9 && dP < 45 && rnd() < dt * 0.02 && this.startPelt(1 + Math.floor(rnd() * 2), 'flee')) break;
        if (pe.temper === 'playful' && rnd() < dt * 0.3) { this.setMode('play'); break; }
        if (pe.social > 0.5 && rnd() < dt * 0.2 && this.joinChat()) break;
        if (this.quiet > 20 && rnd() < dt * 0.1 && this.findDead()) break;
        if (pe.age === 'elder' && P && dP < 60 && rnd() < dt * 0.05) g.civVoice(this, 'elder');
        if (rnd() < dt * 0.15 && g.effects.sources.some((f) => (f.x - this.x) ** 2 + (f.z - this.z) ** 2 < 64)) g.civVoice(this, 'cough'); // in the smoke
        this.moveT -= dt;
        if (this.moveT <= 0) {
          this.moveT = (pe.age === 'elder' ? 9 : 5) + rnd() * 12;
          // a stroll somewhere about home they can stand (not inside a stall or a house)
          for (let k = 0; k < 4; k++) {
            const a = rnd() * TAU, r = 3 + rnd() * 16;
            const x = this.home.x + Math.cos(a) * r, z = this.home.z + Math.sin(a) * r;
            if (!g.blocked(x, z, 0.4)) { this.dest = { x, z }; break; }
          }
          this.gait = pe.hurry && rnd() < 0.3 ? 'run' : 'walk';
        }
        break;
      case 'chat': {
        const c = this.chat;
        if (!c || this.modeT > c.until) { this.leaveChat(); this.setMode('idle'); break; }
        const px = c.x + Math.sin(this.chatA) * c.r, pz = c.z + Math.cos(this.chatA) * c.r;
        if (Math.hypot(px - this.x, pz - this.z) > 0.5) { this.dest = { x: px, z: pz }; this.gait = 'walk'; }
        else { this.dest = null; this.threat = { x: c.x, z: c.z }; }
        // they take turns: the one speaking talks with his hands, the others listen
        this.stance = c.speaker === this ? 'talk' : 'stand';
        if (c.speaker === this && rnd() < dt * 0.35) { g.civVoice(this, rnd() < 0.15 ? 'laugh' : 'chatter'); }
        if (rnd() < dt * 0.25) c.speaker = c.who[Math.floor(rnd() * c.who.length)];
        break;
      }
      case 'play': { // children chasing about, laughing and shouting
        this.gait = 'run';
        if (!this.dest || rnd() < dt * 0.4) { const a = rnd() * TAU, r = 3 + rnd() * 8; this.dest = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; }
        if (rnd() < dt * 0.25) g.civVoice(this, rnd() < 0.5 ? 'laugh' : 'kids');
        // a dare: run up, throw something at the tank, run off laughing
        if (P && dP > 9 && dP < 50 && rnd() < dt * 0.03 && this.startPelt(1 + Math.floor(rnd() * 2), 'flee')) break;
        if (this.modeT > 15 + rnd() * 20) { this.dest = null; this.setMode('idle'); }
        break;
      }
      case 'watch': { // come for a look at the tank, keep a respectful distance, point it out
        if (!P || dP > 220) { this.setMode('idle'); break; }
        if (!this.watchSpot || rnd() < dt * 0.05) { const a = Math.atan2(this.x - P.x, this.z - P.z) + (rnd() - 0.5) * 0.8, r = 25 + rnd() * 15; this.watchSpot = { x: P.x + Math.sin(a) * r, z: P.z + Math.cos(a) * r }; }
        const d = Math.hypot(this.watchSpot.x - this.x, this.watchSpot.z - this.z);
        if (d > 2 && dP > 22) { this.dest = { ...this.watchSpot }; this.gait = 'walk'; } else this.dest = null;
        if (dP < 18) { this.dest = { x: this.x + (this.x - P.x), z: this.z + (this.z - P.z) }; this.gait = 'run'; } // too close: back off
        this.threat = { x: P.x, z: P.z };
        this.stance = Math.sin(this.t * 0.4 + this.seed[0] * 6) > 0.6 ? 'point' : 'stand';
        if (this.modeT > 1 && !this.said && dP < 60) { this.said = true; g.civVoice(this, 'look'); }
        if (this.prankish && dP < 40 && rnd() < dt * 0.015 && this.startPelt(1, 'flee')) break;
        if (this.modeT > 40 + rnd() * 30) { this.said = false; this.setMode('idle'); }
        break;
      }
      case 'mob': {
        if (!P || dP > 220) { this.setMode('idle'); break; }
        // a ring round the tank, each to his own place in it; shouting and shaking their fists
        const px = P.x + Math.sin(this.ringA) * this.ringR, pz = P.z + Math.cos(this.ringA) * this.ringR;
        const d = Math.hypot(px - this.x, pz - this.z);
        if (d > 2.5) { this.dest = { x: px, z: pz }; this.gait = d > 12 ? 'run' : 'walk'; } else this.dest = null;
        this.threat = { x: P.x, z: P.z };
        this.stance = 'wave';
        if (this.modeT > 1 && rnd() < dt * 0.15) { if (rnd() < 0.5) g.crowdNoise(this); else g.civVoice(this, 'angry'); }
        // now and then one stoops for a stone or a bottle and lets fly
        if (this.modeT > 3 && dP < 26 && rnd() < dt * 0.07 && this.startPelt(1 + (rnd() < 0.4 ? 1 : 0), 'mob')) break;
        break;
      }
      case 'pelt': { // throwing at the tank: close in to throwing range, wind up, let fly
        const pl = this.pelt;
        if (!P || !pl || dP > 70 || this.modeT > 25) { this.endPelt(); break; }
        const kid = pe.age === 'child', range = kid ? 13 : 20;
        this.threat = { x: P.x, z: P.z };
        if (this.throwP > 0) {
          this.dest = null; this.stance = 'throw';
          const k0 = this.throwP;
          this.throwP += dt / 0.8;
          if (k0 < 0.62 && this.throwP >= 0.62) g.throwAt(this, g.player, pl.kind);
          if (this.throwP >= 1) {
            this.throwP = 0;
            if (--pl.n <= 0) { this.endPelt(); break; }
            pl.wait = 0.9 + rnd() * 1.5; pl.kind = this.missile();
          }
          break;
        }
        if (pl.wait > 0) { pl.wait -= dt; this.dest = null; this.stance = pl.wait > 0.45 ? 'crouch' : 'stand'; break; } // stooping for another
        if (dP > range) {
          const l = dP || 1, r = range - 2 - rnd() * 3;
          this.dest = { x: P.x + (this.x - P.x) / l * r, z: P.z + (this.z - P.z) / l * r }; this.gait = kid || dP > range + 15 ? 'run' : 'walk';
          this.stance = 'stand';
          break;
        }
        if (dP < 7) { this.dest = { x: this.x + (this.x - P.x), z: this.z + (this.z - P.z) }; this.gait = 'run'; break; } // too close to its tracks
        this.dest = null; this.stance = 'stand';
        if (!this.moving && Math.abs(wrap(Math.atan2(P.x - this.x, P.z - this.z) - this.heading)) < 0.3) {
          this.throwP = 0.001;
          if (rnd() < 0.4) g.civVoice(this, kid ? 'laugh' : 'angry');
        }
        break;
      }
      case 'flee': { // running for it: scattering, jinking, ducking into cover passed on the way
        const f = this.follow;
        if (f && f.alive && !f.lying) {
          // a child keeps close behind its grown-up, and hides where they hide
          const d = Math.hypot(f.x - this.x, f.z - this.z);
          if (d > 1.3) { this.dest = { x: f.x - Math.sin(f.heading) * 0.8, z: f.z - Math.cos(f.heading) * 0.8 }; this.gait = d > 3 || f.moving ? 'run' : 'walk'; } else this.dest = null;
          if (f.mode === 'cower' && d < 1.6) { this.cover = f.cover; this.cowerT = f.cowerT + 2; this.setMode('cower'); }
          break;
        }
        this.follow = null;
        this.gait = this.supp > 2.2 && pe.age !== 'elder' ? 'crouchRun' : 'run';
        this.zigT -= dt;
        if (this.fleeLeft > 0 && (this.zigT <= 0 || !this.dest)) {
          // a dash a few metres at a time, each a little off the line, so no two run the same way
          this.zigT = 0.7 + rnd() * 1.1;
          const step = Math.min(this.fleeLeft, 7 + rnd() * 6);
          this.dest = this.fleeStep(step);
          this.fleeLeft -= step;
        }
        if (this.supp > 5 && rnd() < dt * 0.8) { this.drop(null); break; } // caught in the open: flat
        if (this.modeT > 2 && rnd() < dt * 1.5) {
          const c = findCover(this, 9);
          if (c) { this.hideAt(c); break; }
        }
        if ((!(this.fleeLeft > 0) && !this.dest) || this.modeT > 16) {
          const c = findCover(this, 15);
          if (c) this.hideAt(c); else this.cowerHere();
        }
        break;
      }
      case 'hide': // making for cover: low if the rounds are close, flat and crawling if they're on us
        this.gait = this.supp > 1.8 ? 'crouchRun' : 'run';
        if (!this.dest) { this.cowerT = (pe.temper === 'timid' ? 10 : 5) + rnd() * 10; this.setMode('cower'); break; }
        if (this.supp > 5.5 && rnd() < dt * 0.6) this.drop(this.cover);
        break;
      case 'drop': // flat on the ground: crawling for cover or out of the line of fire, or lying still
        this.stance = 'proneHide'; this.gait = 'crawl'; this.lie = HALF_PI;
        this.dropT -= dt;
        if (rnd() < dt * 0.1) g.civVoice(this, pe.age === 'child' || pe.sex === 'f' ? 'cry' : 'god');
        if (this.cover) { if (!this.dest) { this.cowerT = 6 + rnd() * 10; this.setMode('cower'); } break; }
        if (!this.dest && this.supp > 1 && rnd() < dt * 0.3 && this.threat) {
          // a crawl to one side: out of where the rounds are going
          const dx = this.x - this.threat.x, dz = this.z - this.threat.z, l = Math.hypot(dx, dz) || 1, sd = rnd() < 0.5 ? 1 : -1;
          this.dest = { x: this.x + (dx / l) * 1.2 + (dz / l) * sd * 2.2, z: this.z + (dz / l) * 1.2 - (dx / l) * sd * 2.2 };
        }
        if (this.dropT <= 0 && (this.supp < pe.nerve * 0.8 || (this.blastDive && rnd() < dt * 0.8))) {
          // a lull (or, flat after a blast, the ground's stopped shaking): up and away
          this.blastDive = false;
          const c = findCover(this, 20);
          if (c) this.hideAt(c); else this.fleeFrom();
        }
        break;
      case 'cower': { // down low, crying or praying: behind cover, or frozen where they were
        const c = this.cover;
        this.stance = c && c.h < 0.75 ? 'proneHide' : 'cower';
        if (c) this.lie = HALF_PI;
        this.cowerT -= dt;
        if (rnd() < dt * 0.12) g.civVoice(this, pe.age === 'child' || pe.temper === 'timid' || pe.sex === 'f' ? 'cry' : 'god');
        // the shooting has come round the side of the cover: it's no good now
        if (c && this.threat && this.supp > 1) {
          const a1 = Math.atan2(this.threat.x - c.x, this.threat.z - c.z), a0 = Math.atan2(c.tx - c.x, c.tz - c.z);
          if (Math.abs(wrap(a1 - a0)) > 1.3) { this.cover = null; this.takeFright(true); break; }
        }
        if (this.cowerT <= 0 && this.supp < 0.2) { this.cover = null; this.home = { x: this.x, z: this.z }; this.setMode('idle'); }
        break;
      }
      case 'firefight': { // fighting a burning house (blaze.js): up close, a bucket thrown, back for more
        const j = this.fireJob, F = j && j.F;
        if (!F || F.out || F.k > 0.9 || this.modeT > 150) {
          this.fireJob = null; this.throwP = 0;
          if (F && !F.out && F.k > 0.9) { this.threat = { x: F.b.x, z: F.b.z }; g.civVoice(this, 'god'); this.fleeFrom(); this.fleeLeft = 12 + rnd() * 10; }
          else { this.home = { x: this.x, z: this.z }; this.dest = null; this.setMode('idle'); }
          break;
        }
        this.threat = { x: F.b.x, z: F.b.z };
        if (j.fetch > 0) { // off for more water: back a few steps, stooped at the bucket, and up again
          j.fetch -= dt;
          const db = Math.hypot(j.bx - this.x, j.bz - this.z);
          if (j.fetch > 1.2 && db > 1) { this.dest = { x: j.bx, z: j.bz }; this.gait = 'run'; this.stance = 'stand'; }
          else { this.dest = null; this.stance = 'crouch'; }
          break;
        }
        const d = Math.hypot(j.x - this.x, j.z - this.z);
        if (d > 1.2) { this.dest = { x: j.x, z: j.z }; this.gait = 'run'; this.stance = 'stand'; break; }
        this.dest = null;
        if (this.throwP > 0) {
          this.stance = 'throw';
          const k0 = this.throwP;
          this.throwP += dt / 0.8;
          if (k0 < 0.62 && this.throwP >= 0.62 && g.blaze) g.blaze.douse(this, F);
          if (this.throwP >= 1) { this.throwP = 0; j.fetch = 1.5 + rnd() * 1.5; }
          break;
        }
        this.stance = 'stand';
        if (Math.abs(wrap(Math.atan2(F.b.x - this.x, F.b.z - this.z) - this.heading)) < 0.5) this.throwP = 0.001;
        if (rnd() < dt * 0.15) g.civVoice(this, rnd() < 0.6 ? 'fire' : 'cough');
        break;
      }
      case 'mourn': { // kneeling by the dead, keening
        const b = this.body;
        if (!b || !b.model.visible || this.modeT > 25 + rnd() * 20) { this.body = null; this.setMode('idle'); break; }
        const d = Math.hypot(b.cx - this.x, b.cz - this.z);
        if (d > 1.4) { this.dest = { x: b.cx + 0.8, z: b.cz }; this.gait = 'walk'; this.stance = 'stand'; }
        else { this.dest = null; this.threat = { x: b.cx, z: b.cz }; this.stance = 'mourn'; if (rnd() < dt * 0.2) g.civVoice(this, pe.sex === 'f' && pe.age !== 'child' ? 'wail' : 'cry'); }
        break;
      }
      case 'wounded':
        this.stance = 'woundedLie'; this.gait = 'woundedCrawl'; this.lie = HALF_PI;
        if (rnd() < dt * 0.15) g.civVoice(this, rnd() < 0.5 ? 'help' : 'pain');
        // dragging themselves into cover, if there's any close
        if (!this.dest && !this.cover && this.modeT < dt * 1.5) { const c = findCover(this, 12); if (c) { this.cover = c; this.dest = { x: c.x, z: c.z }; } }
        break;
      case 'down':
        this.stance = 'down'; this.dest = null;
        this.downT -= dt;
        if (this.downT <= 0) { if (this.wound === 'leg') this.setMode('wounded'); else { this.lie = HALF_PI; this.supp = 2; this.setMode('cower'); this.cowerT = 3; } }
        break;
      default: this.setMode('idle');
    }
    this.move(dt);
  }

  /** On fire (blaze.js): running blind, jinking, screaming, burning; then down, rolling, the flames
   *  out and badly hurt, or dead. */
  onFire(dt) {
    const g = this.game, B = this.burning;
    B.t += dt; B.zigT -= dt;
    this.hp -= dt * 0.55;
    this.stance = 'stand'; this.gait = 'run'; this.mode = 'flee';
    if (B.zigT <= 0 || !this.dest) {
      B.zigT = 0.4 + rnd() * 0.6;
      const a = this.heading + (rnd() - 0.5) * 2.4, r = 3 + rnd() * 4;
      this.dest = { x: this.x + Math.sin(a) * r, z: this.z + Math.cos(a) * r };
    }
    if (rnd() < dt * 1.2) g.civVoice(this, 'scream', rnd() < 0.3);
    const end = () => { if (B.fx) B.fx.life = Math.min(B.fx.life, B.fx.t + 0.3); this.burning = null; };
    if (this.hp <= 0) {
      end(); this.hp = 0;
      this.die({ x: Math.sin(this.heading), y: 0, z: Math.cos(this.heading) }, 0);
      g.soldierKilled(this, null);
      return;
    }
    if (B.t > B.life) {
      // down, rolling it out: burnt, crawling, calling for help
      end();
      this.wound = 'leg'; this.dest = null;
      this.downT = 1.5 + rnd(); this.lie = HALF_PI;
      this.setMode('down');
      return;
    }
    this.move(dt);
  }

  /** Stop for a word with someone close by: a little circle, facing in. */
  joinChat() {
    const g = this.game;
    for (const o of g.soldiers) {
      if (o === this || !o.civ || !o.alive || o.persona.age === 'child' || (o.mode !== 'idle' && o.mode !== 'chat')) continue;
      if (Math.hypot(o.x - this.x, o.z - this.z) > 12) continue;
      let c = o.chat;
      if (!c) { c = o.chat = { x: (o.x + this.x) / 2, z: (o.z + this.z) / 2, r: 1.1, who: [o], until: 25 + rnd() * 40, speaker: o }; o.chatA = rnd() * TAU; o.setMode('chat'); }
      if (c.who.length >= 4) continue;
      c.who.push(this); this.chat = c;
      this.chatA = (o.chatA ?? 0) + (TAU / (c.who.length)) * (c.who.length - 1) + 0.3;
      c.r = 0.8 + c.who.length * 0.25;
      this.setMode('chat');
      return true;
    }
    return false;
  }
  leaveChat() {
    const c = this.chat;
    if (!c) return;
    c.who = c.who.filter((o) => o !== this);
    if (c.speaker === this) c.speaker = c.who[0];
    this.chat = null;
  }
  /** Gunfire or a blast: what a civilian does depends on who they are and what's close. A child
   *  runs to the nearest grown-up. With the rounds right on them, most drop flat (and crawl for
   *  cover if there's some close); some of the timid freeze where they are; with cover close by
   *  they make for it; and the rest scatter, every way but toward the shooting. again: it's
   *  already a second scare (the cover they were in is no good, the fire's come closer). */
  takeFright(again = this.mode === 'cower') {
    const g = this.game, pe = this.persona;
    this.leaveChat();
    this.cover = null;
    if (!this.threat) this.threat = { x: this.x + rnd() - 0.5, z: this.z + rnd() - 0.5 };
    if (!again) {
      g.panic(this);
      // a scream, a shout to run, a mother calling her children
      const kids = pe.sex === 'f' && pe.age === 'adult' && g.soldiers.some((o) => o.civ && o.alive && o.persona.age === 'child' && Math.hypot(o.x - this.x, o.z - this.z) < 15);
      g.civVoice(this, kids ? 'child' : pe.age === 'child' || rnd() < 0.5 ? 'scream' : 'run');
    }
    this.follow = null; this.throwP = 0; this.pelt = null;
    // the bold answer the shooting with a stone before they run
    const P = g.player && g.player.alive ? g.player.st : null;
    if (!again && P && pe.age !== 'elder' && this.supp < pe.nerve + 2.5 && Math.hypot(P.x - this.x, P.z - this.z) < 30 &&
      (pe.temper === 'angry' || this.prankish) && rnd() < 0.35 && this.startPelt(1, 'flee')) return;
    if (pe.age === 'child') {
      let best = null, bd = 25;
      for (const o of g.soldiers) {
        if (!o.civ || !o.alive || o.lying || o.persona.age === 'child' || o.persona.age === 'elder') continue;
        const d = Math.hypot(o.x - this.x, o.z - this.z);
        if (d < bd) { bd = d; best = o; }
      }
      if (best) { this.follow = best; this.setMode('flee'); this.gait = 'run'; return; }
    }
    const c = findCover(this, pe.age === 'elder' ? 12 : 22), cd = c ? Math.hypot(c.x - this.x, c.z - this.z) : 1e9;
    if (this.supp > 3.2 && (rnd() < 0.55 || pe.temper === 'timid')) { this.drop(cd < 9 ? c : null); return; }
    if (!again && pe.temper === 'timid' && rnd() < 0.3) { this.cowerHere(); return; }
    if (c && cd < (pe.age === 'elder' ? 12 : 20)) { this.hideAt(c); return; }
    this.fleeFrom();
  }

  /** Run from the threat: away from it and from the others close by (a crowd scatters). */
  fleeFrom() {
    const g = this.game, th = this.threat || { x: this.x - Math.sin(this.heading), z: this.z - Math.cos(this.heading) };
    // away from the threat, and from wherever the shells have been landing lately
    const away = awayFrom(this.x, this.z, th, g.dangers, g.time) || { x: Math.sin(this.heading), z: Math.cos(this.heading) };
    let ux = away.x, uz = away.z, l;
    for (const o of g.soldiers) {
      if (o === this || !o.alive || !o.civ) continue;
      const dx = this.x - o.x, dz = this.z - o.z, d2 = dx * dx + dz * dz;
      if (d2 < 100 && d2 > 0.01) { ux += dx / d2 * 1.5; uz += dz / d2 * 1.5; }
    }
    const a = (rnd() - 0.5) * 1.4, c = Math.cos(a), s = Math.sin(a);
    l = Math.hypot(ux, uz) || 1;
    this.fleeDir = { x: (ux * c - uz * s) / l, z: (uz * c + ux * s) / l };
    this.fleeLeft = (this.persona.age === 'elder' ? 18 : 30) + rnd() * 35;
    this.zigT = 0; this.dest = null; this.cover = null;
    this.setMode('flee'); this.gait = 'run';
  }
  /** The next dash of a run for it, about len metres: as near the way it's running (fleeDir,
   *  a little off the line) as the walls, wrecks and parked trucks allow, and not into where a
   *  shell has just landed. A street corner turns the run; a dead end turns it right round. */
  fleeStep(len) {
    const g = this.game, fd = this.fleeDir || { x: Math.sin(this.heading), z: Math.cos(this.heading) }, blocked = (x, z) => g.blocked(x, z, 0.3);
    const jit = (rnd() - 0.5) * 0.9, sg = rnd() < 0.5 ? 1 : -1;
    let best = null, bestScore = -Infinity;
    for (const k of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7]) {
      const a = jit + k * sg, c = Math.cos(a), s = Math.sin(a);
      const dx = fd.x * c - fd.z * s, dz = fd.z * c + fd.x * s;
      // how far it can run that way before something's in the way
      let free = 0;
      for (let r = 1; r <= len; r++) { if (blocked(this.x + dx * r, this.z + dz * r)) break; free = r; }
      if (free < 2) continue;
      const ex = this.x + dx * free, ez = this.z + dz * free;
      const score = free * 1.2 - Math.abs(k) * 4 - dangerAt(ex, ez, g.dangers, g.time) * 12;
      if (score > bestScore) { bestScore = score; best = { x: ex, z: ez, dx, dz }; }
      if (free >= len && Math.abs(k) < 0.6) break; // the way it wanted, clear: go
    }
    if (!best) return null;
    // the run bends with the streets: on from here, the new way
    const nd = Math.hypot(best.dx * 0.6 + fd.x * 0.4, best.dz * 0.6 + fd.z * 0.4) || 1;
    this.fleeDir = { x: (best.dx * 0.6 + fd.x * 0.4) / nd, z: (best.dz * 0.6 + fd.z * 0.4) / nd };
    return { x: best.x, z: best.z };
  }

  /** A blast close by (game.blastAt; k: how far off, as a share of its reach): most throw
   *  themselves flat on the instant (the nearer, the likelier; the timid and children more, the
   *  angry and the old less), then up and away from it once the ground stops shaking. */
  hitTheDirt(P, k) {
    if (!this.alive || this.air || this.burning || this.inert) return;
    if (this.mode === 'drop' || this.mode === 'down' || this.mode === 'wounded' || this.mode === 'casualty' || LYING.has(this.state)) { this.threat = { x: P.x, z: P.z }; return; }
    if (this.mode === 'cower' && this.cover) return; // already down behind something
    const pe = this.persona;
    const t = pe.temper === 'timid' ? 1.2 : pe.temper === 'angry' ? 0.7 : 1, a = pe.age === 'elder' ? 0.6 : pe.age === 'child' ? 1.1 : 1;
    this.threat = { x: P.x, z: P.z };
    if (rnd() > (0.35 + 0.6 * (1 - k)) * t * a) return; // (the rest run for it: suppress → takeFright)
    this.leaveChat();
    this.follow = null; this.pelt = null; this.throwP = 0;
    this.drop(null);
    this.dropT = 1.2 + rnd() * 2.5; this.blastDive = true;
    // a dive away from it, if not already diving (drop() throws a runner forward)
    if (!this.air && this.jumpCd <= 0) {
      const dx = this.x - P.x, dz = this.z - P.z, l = Math.hypot(dx, dz) || 1;
      this.heading = Math.atan2(dx, dz);
      this.launch('dive', (dx / l) * 2.6, 1.6, (dz / l) * 2.6);
    }
    if (rnd() < 0.5) this.game.civVoice(this, pe.age === 'child' ? 'scream' : 'gasp');
  }

  /** Make for cover c, and hide there. */
  hideAt(c) { this.cover = c; this.dest = { x: c.x, z: c.z }; this.setMode('hide'); }
  /** Crouch where they are, hands over the head. */
  /** Children and hot-headed youths, who might throw something at the tank for a dare. */
  get prankish() { const pe = this.persona; return pe && (pe.age === 'child' || pe.age === 'teen') && (pe.temper === 'playful' || pe.temper === 'angry'); }
  /** What comes to hand: mostly stones, sometimes a bottle. */
  missile() { return rnd() < (this.persona.age === 'child' ? 0.2 : 0.35) ? 'bottle' : 'rock'; }
  /** Throw n things at the tank, then (then) go back to mobbing it, run off, or carry on. */
  startPelt(n, then) {
    const P = this.game.player;
    if (!P || !P.alive || this.lying) return false;
    this.leaveChat();
    this.pelt = { n, then, wait: 0.5 + rnd() * 0.6, kind: this.missile() };
    this.throwP = 0; this.follow = null;
    this.setMode('pelt');
    return true;
  }
  endPelt() {
    const then = this.pelt && this.pelt.then, P = this.game.player;
    this.pelt = null; this.throwP = 0;
    if (then === 'mob' && P && P.alive) { this.setMode('mob'); return; }
    if (then === 'flee' && P) {
      // off, fast, the way children run from a broken window
      this.threat = { x: P.st.x, z: P.st.z };
      if (rnd() < 0.6) this.game.civVoice(this, this.persona.age === 'child' ? 'laugh' : 'angry');
      this.fleeFrom();
      this.fleeLeft = 25 + rnd() * 25;
      return;
    }
    this.dest = null; this.setMode('idle');
  }
  cowerHere() { this.cover = null; this.dest = null; this.cowerT = 6 + rnd() * 8; this.setMode('cower'); }
  /** Down flat: a dive if they were running, then lie still or crawl (to cover c, if given). */
  drop(c) {
    this.cover = c; this.dest = c ? { x: c.x, z: c.z } : null;
    this.dropT = 4 + rnd() * 7; this.lie = HALF_PI;
    const running = this.moving && (this.gait === 'run' || this.gait === 'crouchRun');
    this.setMode('drop');
    if (running && this.jumpCd <= 0) this.launch('dive', Math.sin(this.heading) * 3.4, 2, Math.cos(this.heading) * 3.4);
  }

  /** Someone dead close by, once it has gone quiet: go to them. */
  findDead() {
    for (const o of this.game.soldiers) {
      if (o.alive || !o.civ || !o.model.visible || o.air || o.mourners >= 2) continue;
      if (Math.hypot(o.cx - this.x, o.cz - this.z) < 30) { this.body = o; o.mourners = (o.mourners || 0) + 1; this.setMode('mourn'); return true; }
    }
    return false;
  }

  // ---- a crew bailing out (bailout.js) -------------------------------------------------------------

  /** Out of a knocked-out vehicle: up through the hatch (local point h in the hull's frame), across
   *  the deck to its edge (e), and off. o: { rise, cross (seconds), fall (he tumbles off, hurt),
   *  limp }. */
  startBail(u, h, e, o = {}) {
    this.bail = { u, t: 0, h, e, rise: o.rise ?? 0.9 + rnd() * 0.5, cross: o.cross ?? 0.6 + rnd() * 0.4, fall: !!o.fall, limp: !!o.limp, ox: 0, oz: 0 };
    const H = u.world(h[0], h[1], h[2]), E = u.world(e[0], e[1], e[2]);
    this.heading = Math.atan2(E.x - H.x, E.z - H.z);
    this.x = H.x; this.z = H.z; this.y = H.y - 1.5;
    this.state = 'climb'; poseFor('climb', { seed: this.seed }, this.pose); this.blend = 1;
    this.apply();
  }

  bailing(dt) {
    const b = this.bail, u = b.u;
    b.t += dt;
    const H = u.world(b.h[0], b.h[1], b.h[2]), E = u.world(b.e[0], b.e[1], b.e[2]);
    const ox = E.x - H.x, oz = E.z - H.z, l = Math.hypot(ox, oz) || 1;
    b.ox = ox / l; b.oz = oz / l;
    if (b.t < b.rise) {
      // up out of the hatch, hauling himself over the rim
      const k = smooth(b.t / b.rise);
      this.x = H.x; this.z = H.z; this.y = H.y - 1.5 * (1 - k);
      this.heading = Math.atan2(ox, oz);
      this.setState('climb', 0.15);
      return;
    }
    // across the deck and down onto the track guard, bent low
    const k = Math.min(1, (b.t - b.rise) / b.cross);
    this.x = H.x + ox * k; this.z = H.z + oz * k; this.y = H.y + (E.y - H.y) * k;
    this.heading = Math.atan2(ox, oz);
    this.ph += dt * (b.limp ? 6 : 9);
    this.setState(b.limp ? 'walk' : 'crouchRun', 0.15);
    if (k < 1) return;
    // and off: a jump down, or a fall (head first, hurt)
    if (b.fall) this.launch('thrown', b.ox * (1.2 + rnd()), 0.6 + rnd() * 0.6, b.oz * (1.2 + rnd()), (2.5 + rnd() * 3) * (rnd() < 0.7 ? 1 : -1), (rnd() - 0.5) * 3);
    else this.launch('jump', b.ox * (2.2 + rnd()), 1.8 + rnd() * 0.8, b.oz * (2.2 + rnd()));
  }

  /** A crewman on the ground: what he does once he's down (bailout.js set this.crew: { u, fate
   *  ('fight', 'wounded', 'dies', 'surrender'), hurt, from }). Returns true if he's just died. */
  crewman(dt) {
    const c = this.crew, g = this.game;
    if (!c.landed) {
      c.landed = true;
      if (c.fate === 'surrender') { this.surrender(c.u); if (g.bailouts) g.bailouts.gaveUp(this); }
      else if (c.hurt) { this.setMode(this.mode === 'down' ? 'down' : this.side === 'blue' ? 'casualty' : 'wounded'); }
      else { this.home = { x: this.x, z: this.z }; this.supp = Math.max(this.supp, 1.5); if (c.from) this.threat = c.from; this.setMode('idle'); }
      c.callT = 1 + rnd() * 3;
    }
    this.calling = Math.max(0, (this.calling || 0) - dt);
    // bleeding out
    if (c.fate === 'dies' && (c.bleedT -= dt) <= 0) {
      this.crew = null;
      this.die({ x: Math.sin(this.heading), y: 0, z: Math.cos(this.heading) }, 0);
      return true;
    }
    // ours, hurt: calling for a medic, an arm up
    if (this.side === 'blue' && c.hurt && (c.callT -= dt) <= 0) {
      c.callT = 5 + rnd() * 8;
      if (g.bailouts) g.bailouts.call(this);
    }
    // theirs, still in the fight: a grenade for anyone of ours who comes close
    if (this.side === 'red' && c.fate === 'fight' && c.nades > 0 && !this.surrendered && (c.nadeT = (c.nadeT ?? 1) - dt) <= 0) {
      c.nadeT = 1 + rnd();
      const t = g.bailouts && g.bailouts.grenadeTarget(this);
      if (t) { c.nades--; this.nade = { t: 0, at: t, gone: false }; }
    }
    return false;
  }

  /** Throwing a grenade: wind up, whip it over, and down into cover. */
  throwing(dt) {
    const n = this.nade, g = this.game;
    n.t += dt;
    this.heading += wrap(Math.atan2(n.at.x - this.x, n.at.z - this.z) - this.heading) * Math.min(1, dt * 10);
    this.throwP = Math.min(1, n.t / 1.1);
    this.setState('throw', 0.12);
    this.blend = 1;
    if (!n.gone && this.throwP >= 0.68) {
      n.gone = true;
      const p = { x: this.x + Math.sin(this.heading) * 0.3, y: this.y + 1.9 * this.size, z: this.z + Math.cos(this.heading) * 0.3 };
      g.thrown.throw('grenade', p, throwVelocity(p, n.at, 13 + rnd() * 3), this);
    }
    if (n.t > 1.3) { this.nade = null; this.throwP = 0; this.supp = Math.max(this.supp, 2); this.goProne(false); }
  }

  setMode(m) { this.mode = m; this.modeT = 0; }
  setState(s, dur = 0.25, fall = false) {
    if (s === this.state) return;
    this.from.set(this.pose);
    this.state = s; this.blend = 0; this.blendDur = dur; this.curve = fall ? 1 : 0;
  }

  /** He gives up: the rifle down, hands up. from: the vehicle he climbed out of (he steps clear of it
   *  first). Out of the fight (side 'pow'): our guns leave him be (enemymorale.js). */
  surrender(from) {
    this.surrendered = true; this.side = 'pow';
    this.target = null; this.cover = null; this.broken = false; this.routed = false;
    this.bones.gun.visible = false;
    this.setMode('surrender');
    if (from && from.st) {
      const dx = this.x - from.st.x, dz = this.z - from.st.z, l = Math.hypot(dx, dz) || 1;
      this.dest = { x: this.x + dx / l * 3, z: this.z + dz / l * 3 };
    } else this.dest = null;
  }
  /** A prisoner: kneels with his hands up, facing the nearest of our tanks; flinches at fire close by. */
  thinkPow(dt) {
    this.modeT += dt;
    this.supp = Math.max(0, this.supp - dt * 0.5);
    this.flinch = Math.max(0, this.flinch - dt * 4);
    if (this.dest) { this.gait = 'walk'; this.move(dt); if (this.moving) return; this.dest = null; }
    let near = null, bd = Infinity;
    for (const u of this.game.units) if (u.alive && u.side === 'blue') { const d = Math.hypot(u.st.x - this.x, u.st.z - this.z); if (d < bd) { bd = d; near = u; } }
    if (near && bd < 300) {
      const want = Math.atan2(near.st.x - this.x, near.st.z - this.z);
      this.heading += wrap(want - this.heading) * Math.min(1, dt * 2);
    }
    this.setState(this.supp > 2 ? 'cower' : 'surrender', 0.4);
  }

  /** An RPG gunner reloads in cover as well as with the launcher up (shoot() counts the time
   *  he's aiming; this the rest). */
  reload(dt) {
    if (this.rpg && this.fireT > 0.5 && this.state !== 'aim' && this.state !== 'kneelAim') this.fireT -= dt;
  }

  think(dt) {
    this.reload(dt);
    this.supp = Math.max(0, this.supp - dt * (this.mode === 'incover' ? 0.8 : 0.5));
    this.flinch = Math.max(0, this.flinch - dt * 4);
    this.modeT += dt; this.jumpCd -= dt;
    this.scanT -= dt;
    if (this.scanT <= 0) { this.scanT = 0.7; this.scan(); }
    const t = this.target;
    if (t) this.threat = { x: t.st.x, z: t.st.z };
    if (this.mode !== 'down' && this.dodge()) return;
    // an engineer on his way to blow a bridge (sappers.js) does as his job tells him
    if (this.sapper && this.mode !== 'down' && this.game.sappers && this.game.sappers.drive(this, dt)) return;
    // under fire too heavy to bear, wounded or with comrades falling round him, a man breaks and
    // falls back (and rallies in cover farther off, after a while)
    if (this.broken && (this.brokenT -= dt) <= 0) this.broken = false;
    if (!this.broken && this.supp > 6 && BREAKABLE.has(this.mode) && rnd() < dt * 0.4 && (this.wound || this.fallen() >= 2)) { this.fallBack(); return; }
    // the squad's orders (foottactics.js): a rush forward, or a fallen comrade's launcher to take
    if (this.order && this.order.kind !== 'cover' && !this.broken && this.mode !== 'down' && this.mode !== 'wounded' && this.followOrder()) { this.move(dt); this.shoot(dt); return; }

    switch (this.mode) {
      case 'idle':
        this.stance = 'stand';
        if (t) {
          // contact: most dash for cover first; some just open up where they are
          const c = this.seed[2] < 0.75 ? findCover(this, 24) : null;
          if (c) this.goCover(c); else this.setMode('engage');
          break;
        }
        if (this.supp > 0.5) { this.seekCover(); break; }
        // pushing on toward a place (an objective), at a run, in short rushes (a patrol walks: walk)
        if (this.advance) {
          const ad = this.advance, d = Math.hypot(ad.x - this.x, ad.z - this.z);
          if (d > (ad.r || 35)) {
            this.moveT -= dt;
            if (!this.dest || this.moveT <= 0) {
              this.moveT = 5 + rnd() * 4;
              const k = Math.min(1, 40 / d);
              // a patrol keeps its spacing, a rush spreads out; and a man who got no nearer since
              // the last time (a wall, a rock in the way) tries a good way off to one side
              const stuck = this.adLast !== undefined && this.adLast - d < 1.5;
              this.adLast = d;
              const sp = stuck ? 26 : ad.walk ? 6 : 14;
              this.dest = { x: this.x + (ad.x - this.x) * k + (rnd() - 0.5) * sp, z: this.z + (ad.z - this.z) * k + (rnd() - 0.5) * sp };
            }
            this.gait = ad.walk ? 'walk' : 'run';
            break;
          }
          this.advance = null; this.adLast = undefined; this.home = { x: this.x, z: this.z };
        }
        this.moveT -= dt;
        if (this.moveT <= 0) {
          this.moveT = 6 + rnd() * 10;
          const a = rnd() * TAU, r = 4 + rnd() * 14;
          this.dest = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r };
          this.gait = 'walk';
        }
        break;
      case 'engage':
        this.dest = null;
        this.stance = this.mg ? 'prone' : this.rpg || this.kneels ? 'kneelAim' : 'aim';
        if (this.supp > (this.mg ? 2.2 : 1.3)) { this.seekCover(); break; }
        if (this.scoot) { this.scoot = false; this.seekCover(this.cover); break; }
        if (!t && this.modeT > 4) this.setMode('idle');
        break;
      case 'tocover':
        this.gait = this.supp > 1 ? 'crouchRun' : 'run';
        if (!this.dest) { this.setMode('incover'); this.expose = false; this.exposeT = 0.8 + rnd() * 1.5; }
        else if (this.supp > 4.5 && this.jumpCd <= 0 && rnd() < dt * 0.6) this.goProne(true); // pinned: into the dirt
        break;
      case 'incover': {
        const c = this.cover;
        if (!c) { this.setMode(t ? 'engage' : 'idle'); break; }
        // the threat has swung round the cover: it's no good now
        if (this.threat) {
          const a1 = Math.atan2(this.threat.x - c.x, this.threat.z - c.z), a0 = Math.atan2(c.tx - c.x, c.tz - c.z);
          if (Math.abs(wrap(a1 - a0)) > 1.2) { this.seekCover(); break; }
        }
        this.exposeT -= dt;
        if (this.exposeT <= 0) {
          if (this.expose) { this.expose = false; this.exposeT = (this.order && this.order.kind === 'cover' ? 0.8 : 1.5) + rnd() * 3 + this.supp; }
          // covering the others as they move, he's up more, and longer (the base of fire)
          else if (this.supp < (this.order && this.order.kind === 'cover' ? 3.2 : 2) && t) { this.expose = true; this.exposeT = (this.order && this.order.kind === 'cover' ? 3.5 : 2) + rnd() * 3.5; if (!this.rpg) this.fireT = Math.min(this.fireT, 0.6 + rnd() * 0.6); }
          else this.exposeT = 0.8;
        }
        // step out past the corner to shoot, and back in
        const px = c.x + (this.expose ? c.peekX : 0), pz = c.z + (this.expose ? c.peekZ : 0);
        if (Math.hypot(px - this.x, pz - this.z) > 0.35) { this.dest = { x: px, z: pz }; this.gait = 'crouchRun'; } else this.dest = null;
        this.stance = this.expose ? (c.h >= 1.5 && !this.rpg ? 'aim' : 'kneelAim') : c.h >= 0.75 ? 'crouch' : 'proneHide';
        if (this.scoot) { this.scoot = false; this.seekCover(c); break; }
        if (!t && this.supp < 0.1 && this.modeT > 14) { this.cover = null; this.setMode('idle'); }
        break;
      }
      case 'prone':
        this.stance = 'prone';
        if (this.dest) this.gait = 'crawl';
        // pinned in the open: crawl to cover close by, or shift a few metres out of the line of fire
        if (this.cover && !this.dest) { this.setMode('incover'); this.expose = false; this.exposeT = 1.5 + rnd() * 2; break; }
        if (!this.dest && this.supp > 0.6) {
          this.crawlT = (this.crawlT ?? 1 + rnd() * 2) - dt;
          if (this.crawlT <= 0) {
            this.crawlT = 3 + rnd() * 4;
            const c = findCover(this, 9);
            if (c) { this.cover = c; this.dest = { x: c.x, z: c.z }; }
            else if (this.threat) {
              const dx = this.x - this.threat.x, dz = this.z - this.threat.z, l = Math.hypot(dx, dz) || 1, sd = rnd() < 0.5 ? 1 : -1, k = 1.5 + rnd() * 1.5;
              this.dest = { x: this.x + (dz / l) * sd * k, z: this.z - (dx / l) * sd * k };
            }
          }
        }
        if (this.supp < 0.4) {
          this.calm += dt;
          if (this.calm > 3) { this.calm = 0; const c = findCover(this, 20); if (c) this.goCover(c); else this.setMode(t ? 'engage' : 'idle'); }
        } else this.calm = 0;
        break;
      case 'wounded':
        this.stance = 'woundedLie'; this.gait = 'woundedCrawl'; this.lie = HALF_PI;
        if (this.modeT < dt * 1.5) { const c = findCover(this, 14); if (c) { this.cover = c; this.dest = { x: c.x, z: c.z }; } }
        break;
      case 'casualty': // one of our crew, hurt: into cover close by if there is any, then sat there (flat under fire)
        this.gait = 'woundedCrawl'; this.lie = HALF_PI;
        if (this.modeT < dt * 1.5) { const c = findCover(this, 10); if (c) { this.cover = c; this.dest = { x: c.x, z: c.z }; } }
        this.stance = this.supp > 2.5 && !(this.calling > 0) ? 'woundedLie' : 'woundedSit';
        break;
      case 'down':
        this.stance = 'down'; this.dest = null;
        this.downT -= dt;
        if (this.downT <= 0) {
          if (this.crew && this.crew.hurt) this.setMode(this.side === 'blue' ? 'casualty' : 'wounded');
          else if (this.wound === 'leg') this.setMode('wounded');
          else { this.lie = HALF_PI; if (this.supp > 1 || t) this.seekCover(); else this.setMode('idle'); }
        }
        break;
      case 'flee':
        // routed (enemymorale.js): he keeps going, away from us, until he's clear of the field
        if (this.routed && (!this.dest || this.modeT > 9)) { this.fallBack(); this.brokenT = 1e9; this.gait = 'run'; break; }
        this.gait = this.broken && this.supp > 3 ? 'crouchRun' : 'run';
        if (!this.dest || this.modeT > (this.broken ? 10 : 4)) this.seekCover();
        break;
    }
    this.move(dt);
    this.shoot(dt);
  }

  /** Carry out the squad's order. 'bound': a rush to cover near the spot (or to the spot itself,
   *  and down there), then the order's done. 'pickup': run to the fallen RPG gunner and take his
   *  launcher. Returns true while the order has the soldier's legs. */
  followOrder() {
    const o = this.order;
    if (o.kind === 'bound') {
      this.order = null;
      const c = findCover(this, 12, this.cover, o);
      if (c) this.goCover(c);
      else { this.cover = null; this.dest = { x: o.x, z: o.z }; this.setMode('tocover'); }
      this.gait = 'run';
      return false;
    }
    if (o.kind === 'pickup') {
      const b = o.body;
      if (b.launcherTaken || b.alive) { this.order = null; return false; }
      if (Math.hypot(b.x - this.x, b.z - this.z) > 1.3) {
        this.dest = { x: b.x, z: b.z }; this.gait = this.supp > 1 ? 'crouchRun' : 'run'; this.stance = 'stand'; this.cover = null;
        if (this.mode !== 'tocover') this.setMode('tocover');
        return true;
      }
      // the launcher passes from the dead man's hands to his
      b.launcherTaken = true; b.mesh.geometry = soldierGeom(false, b.kind, b.look, b.grey);
      this.rpg = true; this.mesh.geometry = soldierGeom(true, this.kind, this.look, this.grey);
      this.rockets = b.rockets ?? rpgLoad(); // (what the dead man had left)
      this.fireT = 3 + rnd() * 2; this.order = null; this.dest = null;
      this.seekCover();
      return false;
    }
    return false;
  }

  /** Could a rocket fly from a to b ({x,y,z})? No house between (B.masks), none he's up against
   *  (though one he's in, at a window, is fine), and no brick wall in the way (physics.js). */
  rpgClear(a, b, B) {
    if (B.masks(a, b)) return false;
    const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1, k = Math.min(1, 8 / l);
    const near = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    for (const bd of B.near(a.x, a.z, 8)) if (bd.alive && !inFootprint(bd, a.x, a.z, 0) && hitBuildingSeg(bd, a, near) !== null) return false;
    return !(this.game.phys && this.game.phys.castRay(a, b));
  }

  /** Somewhere near by, out of any building, that a rocket could fly from to vehicle t without a
   *  house in the way: to either side across the line to it, or a little towards it (null if none). */
  firingSpot(t, B) {
    const h = Math.atan2(t.st.x - this.x, t.st.z - this.z), fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx;
    const sg = rnd() < 0.5 ? 1 : -1;
    for (const [side, fwd] of [[6, 0], [-6, 0], [12, 0], [-12, 0], [0, 8], [8, 8], [-8, 8], [18, 0], [-18, 0], [0, 16]]) {
      const x = this.x + rx * side * sg + fx * fwd, z = this.z + rz * side * sg + fz * fwd, y = groundHeight(x, z);
      if (B.near(x, z, 1).some((b) => b.alive && inFootprint(b, x, z, 1))) continue;
      const e = { x, y: y + 1.2, z }, to = { x: t.st.x, y: t.st.y + 1.3, z: t.st.z };
      if (!lineOfSight(e.x, e.y, e.z, to.x, to.y, to.z) || !this.rpgClear(e, to, B)) continue;
      return { x, z };
    }
    return null;
  }

  /** An RPG volley: with others of his squad ready to fire at the same vehicle, the first to be
   *  ready waits a moment for them, and they all fire together. True if he's to wait. */
  volley(t) {
    const q = this.squad, g = this.game;
    if (!q || this.side !== 'red') return false;
    const v = q.volley;
    if (v && v.target === t && g.time < v.t + 2.5) return false; // the volley's on: fire
    const mates = q.members.filter((o) => o !== this && o.alive && o.rpg && o.target === t && o.fireT < 4 && Math.hypot(t.st.x - o.x, t.st.z - o.z) < 380);
    if (!mates.length) return false;
    q.volley = g.lastVolley = { t: g.time + VOLLEY_WAIT, target: t }; // (rooftop RPGs near by come up for it too)
    for (const o of mates) o.fireT = Math.max(o.fireT, VOLLEY_WAIT + rnd() * 0.4);
    return true;
  }

  /** How many on his side have fallen within 20 m of him in the last half minute. */
  fallen() {
    const g = this.game;
    let n = 0;
    for (const o of g.soldiers) if (!o.alive && o.side === this.side && g.time - (o.diedAt ?? -99) < 30 && Math.hypot(o.x - this.x, o.z - this.z) < 20) n++;
    return n;
  }
  /** Break and run: back away from the threat, to cover well behind. */
  fallBack() {
    const th = this.threat || { x: this.x + Math.sin(this.heading) * 50, z: this.z + Math.cos(this.heading) * 50 };
    const dx = this.x - th.x, dz = this.z - th.z, l = Math.hypot(dx, dz) || 1, a = (rnd() - 0.5) * 0.9, r = 35 + rnd() * 25;
    this.broken = true; this.brokenT = 30 + rnd() * 30;
    this.cover = null; this.target = null;
    this.dest = { x: this.x + (dx / l * Math.cos(a) - dz / l * Math.sin(a)) * r, z: this.z + (dz / l * Math.cos(a) + dx / l * Math.sin(a)) * r };
    this.setMode('flee');
  }

  /** Look for a vehicle to shoot at. */
  scan() {
    const g = this.game;
    if (this.holdFire || this.routed) { this.target = null; return; } // lying in ambush, or running for it
    const reach = this.rpg ? 450 : this.mg ? 800 : 600;
    let best = null, bd = reach;
    for (const u of g.units) {
      if (!u.alive || u.side === this.side || u.side === 'civ' || u.surrendered || u.inert) continue;
      const d = Math.hypot(u.st.x - this.x, u.st.z - this.z);
      if (d < bd && g.seen(u, d, this.side, reach) && lineOfSight(this.ex, this.ey, this.ez, u.st.x, u.st.y + 1.5, u.st.z) && !g.smoke.blocks(this.x, this.z, u.st.x, u.st.z) && this.clearTo(u.st.x, u.st.y + 1.5, u.st.z)) { best = u; bd = d; }
    }
    // an enemy soldier, for a rifle or a machine gun, if one is closer than the nearest vehicle
    // (ours on foot against theirs; an RPG is kept for vehicles)
    if (!this.rpg && (this.side === 'red' || this.side === 'blue')) {
      const foe = this.side === 'red' ? 'blue' : 'red', far = Math.min(this.mg ? 550 : 350, best ? bd * 0.8 : 1e9);
      let bs = null, bsd = far;
      for (const o of g.soldiers) {
        if (!o.alive || o.side !== foe || o.inert || (o.perch && o.hiding)) continue;
        const d = Math.hypot(o.x - this.x, o.z - this.z);
        if (d >= bsd) continue;
        // lying flat a long way off, or in smoke, he can't be made out
        if (d > 120 && LYING.has(o.state)) continue;
        if (g.smoke.blocks(this.x, this.z, o.x, o.z) || !lineOfSight(this.ex, this.ey, this.ez, o.x, o.cy + 0.3, o.z) || !this.clearTo(o.x, o.cy + 0.3, o.z)) continue;
        bs = o; bsd = d;
      }
      if (bs) best = bs.mark;
    }
    this.target = best;
  }

  /** No house and no brick wall between him and (x, y, z)? Looked at from a standing man's eye,
   *  over the low cover he's crouched behind (he comes up over it to fire), and from a couple of
   *  paces out: a house he's in or right against, or the wall he's behind, doesn't count (a man at
   *  a window; world.js buildings.masks). Hills and smoke are checked apart. */
  clearTo(x, y, z) {
    const g = this.game, B = g.world && g.world.buildings;
    const a = { x: this.ex, y: Math.max(this.ey, groundHeight(this.x, this.z) + 1.6), z: this.ez }, b = { x, y, z };
    if (B && B.masks && B.masks(a, b)) return false;
    if (!g.phys) return true;
    const l = Math.hypot(x - a.x, y - a.y, z - a.z) || 1, k = Math.min(0.5, 2.5 / l);
    return !g.phys.castRay({ x: a.x + (x - a.x) * k, y: a.y + (y - a.y) * k, z: a.z + (z - a.z) * k }, b);
  }

  /** This soldier as something to aim at: { alive, st: { x, y, z } }, aimed at the chest. */
  get mark() {
    const s = this;
    return (this._mark ||= { soldier: s, side: s.side, get alive() { return s.alive && (s.side === 'red' || s.side === 'blue'); }, st: { get x() { return s.x; }, get y() { return s.cy - 1.2; }, get z() { return s.z; } } });
  }

  seekCover(exclude) {
    const c = findCover(this, 28, exclude);
    if (c) { this.goCover(c); return true; }
    this.goProne(this.moving && this.gait !== 'walk');
    return false;
  }
  goCover(c) { this.cover = c; this.dest = { x: c.x, z: c.z }; this.setMode('tocover'); }
  goProne(dive) {
    this.cover = null; this.dest = null; this.calm = 0;
    this.setMode('prone');
    if (dive && this.jumpCd <= 0) this.launch('dive', Math.sin(this.heading) * 3.6, 2.2, Math.cos(this.heading) * 3.6);
  }

  /** Get out of the way of a vehicle; returns true if that took over this frame. Too slow, and
   *  it runs the soldier down. */
  dodge() {
    const g = this.game;
    for (const u of g.units) {
      const sp = u.st.speed;
      if (Math.abs(sp) < 1) continue;
      const fx = Math.sin(u.st.heading) * Math.sign(sp), fz = Math.cos(u.st.heading) * Math.sign(sp);
      const dx = this.x - u.st.x, dz = this.z - u.st.z;
      if (dx * dx + dz * dz > 300) continue;
      const along = dx * fx + dz * fz, across = dx * fz - dz * fx;
      const hw = u.spec.width / 2 + 0.35, hl = u.spec.length / 2;
      if (Math.abs(across) < hw && Math.abs(along) < hl) { g.runOver(this, u); return true; }
      if (along > 0 && along < 15 && Math.abs(across) < hw + 2.5 && this.mode !== 'wounded') {
        const side = across >= 0 ? 1 : -1, px = fz * side, pz = -fx * side;
        if (along < 6 && this.jumpCd <= 0) {
          this.heading = Math.atan2(px, pz);
          this.setMode('prone');
          this.launch('dive', px * 4.6, 2.6, pz * 4.6);
          return true;
        }
        if (this.mode !== 'flee') { this.setMode('flee'); this.dest = { x: this.x + px * 9 - fx * 2, z: this.z + pz * 9 - fz * 2 }; }
      }
    }
    return false;
  }

  move(dt) {
    const g = this.game;
    this.moving = false;
    const d = this.dest;
    if (d) {
      // what's in the way: buildings and ruins, vehicles, big rocks, trunks, wrecks (game.blocked);
      // someone already inside one (a house came down round them) is let walk out of it
      const stuck = g.blocked(this.x, this.z, 0.2);
      const solid = (x, z) => !stuck && g.blocked(x, z, 0.25);
      // townsfolk find their way round what's in the way (footpath.js), and don't stand pressed
      // against a wall: on to the next corner of the way round, if there is one
      const aim = this.civ && !stuck ? this.wayTo(d, dt) : d;
      if (!this.dest) { this.y = this.floorAt(this.x, this.z); return; }
      const dx = aim.x - this.x, dz = aim.z - this.z, dist = aim === d ? Math.hypot(dx, dz) : Math.max(Math.hypot(dx, dz), 1);
      if (dist < 0.3) this.dest = null;
      else {
        const gt = this.mode === 'prone' ? 'crawl' : this.mode === 'wounded' || this.mode === 'casualty' ? 'woundedCrawl' : this.gait;
        const sp = SPEED[gt] * (this.wound === 'leg' && gt !== 'woundedCrawl' && !this.helped ? 0.5 : 1) * (gt === 'run' || gt === 'crouchRun' ? this.runPace : this.pace);
        let want = Math.atan2(dx, dz);
        // round a building in the way: along its wall, keeping to one side till clear
        const look = Math.min(0.9, dist), free = (a) => !solid(this.x + Math.sin(a) * look, this.z + Math.cos(a) * look);
        if (!free(want)) {
          const sg = this.detour || (rnd() < 0.5 ? 1 : -1);
          let found = null;
          for (const k of [0.45, 0.9, 1.35, 1.8, 2.3]) {
            if (free(want + k * sg)) { found = want + k * sg; this.detour = sg; break; }
            if (!this.detour && free(want - k * sg)) { found = want - k * sg; this.detour = -sg; break; }
          }
          if (found === null) {
            // boxed in: a soldier gives it up; townsfolk stand a moment and try another way (wayTo)
            if (this.civ) this.way = null; else this.dest = null;
            this.detour = 0; this.y = groundHeight(this.x, this.z); return;
          }
          want = found; this.detourT = 1;
        } else if ((this.detourT -= dt) <= 0) this.detour = 0;
        const turn = LYING.has(gt) ? 2.5 : 9;
        this.heading += clamp(wrap(want - this.heading), -turn * dt, turn * dt);
        const step = Math.min(dist, sp * dt * Math.max(0.2, Math.cos(wrap(want - this.heading))));
        const nx = this.x + Math.sin(this.heading) * step, nz = this.z + Math.cos(this.heading) * step;
        if (solid(nx, nz)) { if (dist < 1.5 && aim === d) this.dest = null; }
        else {
          this.x = nx; this.z = nz; this.moving = true;
          this.ph += step / (STRIDE[gt] * this.size) * TAU;
          this.footprint(g, step, gt);
          this.setState(gt, gt === 'crawl' || gt === 'woundedCrawl' ? 0.5 : 0.2);
          // hurdle low rocks and scrub in the way
          if ((gt === 'run' || gt === 'crouchRun') && this.jumpCd <= 0) {
            const ax = this.x + Math.sin(this.heading) * 1.2, az = this.z + Math.cos(this.heading) * 1.2;
            for (const p of g.world.propsNear(ax, az, 0.4)) {
              if (p.state !== 'ok' || Math.hypot(p.x - ax, p.z - az) > 0.4 + p.s * 0.9) continue;
              if ((p.kind === 'rock' && p.s < 1.3) || p.kind === 'bush') {
                this.launch('jump', Math.sin(this.heading) * sp, 3.4, Math.cos(this.heading) * sp);
                return;
              }
            }
          }
        }
      }
    }
    this.y = this.floorAt(this.x, this.z);
    if (!this.moving) {
      // face the target (or the threat) and take up the stance
      const t = this.target, th = t ? { x: t.st.x, z: t.st.z } : this.threat;
      if (th && this.mode !== 'idle' && this.mode !== 'down') {
        const want = Math.atan2(th.x - this.x, th.z - this.z), turn = LYING.has(this.stance) ? 1.5 : 5;
        this.heading += clamp(wrap(want - this.heading), -turn * dt, turn * dt);
      }
      if (t) this.aimPitch = Math.atan2(t.st.y + 1.3 - this.ey, Math.hypot(t.st.x - this.x, t.st.z - this.z));
      this.setState(this.stance, LYING.has(this.stance) !== LYING.has(this.state) ? 0.55 : 0.3);
    }
  }

  /** Where to walk now on the way to d: d itself while the way is clear, else the next corner of
   *  a way round (searched for when the straight walk is blocked, at most every second and a
   *  half). Gets them unstuck, too: no headway for a second and a half and they give it up (a
   *  run turns, a stroll is dropped). */
  wayTo(d, dt) {
    const g = this.game;
    const W = this.way;
    if (W && Math.hypot(W.goal.x - d.x, W.goal.z - d.z) > 1.5) this.way = null; // somewhere else now
    // headway
    const pr = this.prog ||= { x: this.x, z: this.z, t: 0 };
    pr.t += dt;
    if (pr.t > 1.5) {
      const moved = Math.hypot(this.x - pr.x, this.z - pr.z);
      pr.x = this.x; pr.z = this.z; pr.t = 0;
      if (moved < 0.4 && !this.air && !LYING.has(this.state) && Math.hypot(d.x - this.x, d.z - this.z) > 1) { this.unstick(); return this.dest || d; }
    }
    const dist = Math.hypot(d.x - this.x, d.z - this.z);
    if (this.way) {
      const p = this.way.pts[this.way.i];
      if (p && Math.hypot(p.x - this.x, p.z - this.z) < 0.9) this.way.i++;
      const q = this.way.pts[this.way.i];
      if (q) return q;
      this.way = null;
      return d;
    }
    if (dist < 4 || g.time - (this.wayAt ?? -9) < 1.5 || !(g.footBudget > 0)) return d;
    const blocked = (x, z, r = 0.3) => g.blocked(x, z, r);
    this.wayAt = g.time; // (looked: not again for a second and a half, clear or not)
    if (clearWalk(blocked, this.x, this.z, d.x, d.z, 1.5)) return d;
    g.footBudget--;
    const pts = footPath(blocked, this.x, this.z, d.x, d.z);
    if (pts) { this.way = { goal: { x: d.x, z: d.z }, pts, i: 0 }; return pts[0]; }
    // no way there at all (inside a walled yard, the far side of a block too big to search)
    if (this.mode === 'flee') { this.dest = this.fleeStep(8); return this.dest || d; }
    return d;
  }

  /** No headway: try something else. A run turns away from what it's up against; a hide gives
   *  up that cover; anything else drops where it was going (the mode picks somewhere new). */
  unstick() {
    this.way = null; this.wayAt = this.game.time;
    if (this.mode === 'flee' && this.fleeDir) {
      const sg = rnd() < 0.5 ? 1 : -1, a = sg * (1.2 + rnd()), c = Math.cos(a), s = Math.sin(a), f = this.fleeDir;
      this.fleeDir = { x: f.x * c - f.z * s, z: f.z * c + f.x * s };
      this.dest = this.fleeStep(8); this.zigT = 0.8;
    } else if (this.mode === 'hide') { this.cover = null; this.dest = null; this.fleeFrom(); }
    else { this.dest = null; this.moveT = Math.min(this.moveT ?? 0, 1 + rnd() * 2); }
  }

  shoot(dt) {
    const t = this.target, st = this.state, g = this.game;
    if (!t || this.blend < 0.7 || !t.alive) return;
    const ok = st === 'aim' || st === 'kneelAim' || (!this.rpg && (st === 'prone' || (st === 'woundedLie' && this.wound !== 'arm')));
    if (!ok) return;
    // the shot only goes when the figure faces the target
    if (Math.abs(wrap(Math.atan2(t.st.x - this.x, t.st.z - this.z) - this.heading)) > 0.25) return;
    this.fireT -= dt;
    if (this.fireT > 0) return;
    const d = Math.hypot(t.st.x - this.x, t.st.z - this.z);
    if (this.rpg) {
      if (d < 380 && this.volley(t)) { this.fireT = VOLLEY_WAIT; return; }
      // a house or a wall in the rocket's way: he holds his fire (his squad sends him on round it: foottactics.js)
      const B = g.world && g.world.buildings;
      if (d < 380 && B && B.masks && !this.rpgClear({ x: this.ex, y: this.ey - 0.05, z: this.ez }, { x: t.st.x, y: t.st.y + 1.3, z: t.st.z }, B)) {
        this.fireT = 1.5; this.masked = (this.masked || 0) + 1;
        if (this.masked >= 2 && !this.perch && (!this.order || this.order.kind === 'cover')) { const q = this.firingSpot(t, B); if (q) { this.cover = null; this.dest = q; this.setMode('tocover'); this.gait = 'crouchRun'; this.masked = 0; } }
        return;
      }
      this.masked = 0;
      if (d < 380) {
        g.fireRpg(this, t); this.shotAt = g.time; this.scoot = rnd() < 0.7; this.flinch = 0.6;
        // (marksman.js RPG) a few rockets, each loaded by hand; with none left he lays the launcher down
        this.rockets = (this.rockets ?? rpgLoad()) - 1;
        if (this.rockets > 0) this.fireT = RPG.reload[0] + rnd() * (RPG.reload[1] - RPG.reload[0]) + 5 + rnd() * 6;
        else { this.rpg = false; this.mesh.geometry = soldierGeom(false, this.kind, this.look, this.grey); this.fireT = 3 + rnd() * 2; }
      } else this.fireT = 2;
    } else if (this.mg) {
      // bursts of eight to fourteen, then a pause to lay the gun again
      const shaken = 1 + this.supp * 0.5 + (this.wound ? 0.8 : 0);
      // (a house or a wall come between since he chose his target: he looks for another)
      if (this.burst <= 0 && !this.clearTo(t.st.x, t.st.y + 1.5, t.st.z)) { this.target = null; this.fireT = 0.5; return; }
      if (this.burst <= 0) this.burst = 8 + Math.floor(rnd() * 7);
      g.fireRifle(this, t, 0.014 * shaken, true);
      this.flinch = Math.max(this.flinch, 0.08);
      this.burst--;
      this.fireT = this.burst > 0 ? 0.1 : (1.2 + rnd() * 1.6) * (1 + this.supp * 0.4) * (this.wound === 'arm' ? 2 : 1);
    } else {
      const shaken = 1 + this.supp * 0.7 + (this.wound ? 0.8 : 0);
      if (!this.clearTo(t.st.x, t.st.y + 1.5, t.st.z)) { this.target = null; this.fireT = 0.5; return; }
      g.fireRifle(this, t, 0.01 * shaken);
      this.flinch = Math.max(this.flinch, 0.15);
      this.fireT = (0.22 + (rnd() < 0.2 ? 2.5 : 0)) * (1 + this.supp * 0.5) * (this.wound === 'arm' ? 2 : 1);
    }
  }

  /** Suppression: rounds cracking past or striking close by. (fx, fz): where they came from. */
  suppress(amount, fx, fz) {
    if (!this.alive || this.inert) return;
    this.supp = Math.min(8, this.supp + amount);
    if (fx !== undefined && !this.target) this.threat = { x: fx, z: fz };
    if (amount > 0.3) this.flinch = Math.max(this.flinch, Math.min(1, amount));
    this.duck = Math.max(this.duck || 0, duckFor(amount, this.civ));
    if (this.civ && amount > 1.2) this.game.civVoice(this, 'gasp');
  }

  // ---- hits, blasts, death ------------------------------------------------------------------------

  /** A round strikes the soldier. info: { dir (the round's direction), loc (0 feet … 1 head), ammo,
   *  p (where) }. Returns true if it killed him. */
  takeHit(dmg, info = {}) {
    if (!this.alive) return false;
    const g = this.game, loc = info.loc ?? 0.6, side = rnd() < 0.5 ? 'L' : 'R';
    let part = loc < 0.46 ? 'leg' : loc > 0.87 ? 'head' : rnd() < 0.32 ? 'arm' : 'torso';
    if ((part === 'leg' || part === 'arm') && this.lost.has(part + side)) part = 'torso';
    this.hp -= dmg * { leg: 0.6, arm: 0.5, torso: 1.15, head: 4 }[part];
    const dir = info.dir || { x: Math.sin(this.heading + Math.PI), y: 0, z: Math.cos(this.heading + Math.PI) };
    const heavy = info.ammo && info.ammo.size >= 12;
    if (info.p) { g.effects.blood(info.p, dir, heavy ? 2 : 1); play('body_hit', { at: info.p, ref: 12, vol: heavy ? 0.9 : 0.6 }); }
    this.flinch = 1;
    this.supp = Math.min(8, this.supp + 2);
    if (this.civ && this.hp > 0) g.civVoice(this, this.persona.age === 'child' ? 'scream' : 'pain', true);
    if (this.hp <= 0) {
      if ((part === 'leg' || part === 'arm') && rnd() < (heavy ? 0.7 : 0.28)) this.sever(part + side, dir, heavy ? 7 : 4);
      // a heavy round throws him back
      this.die(dir, heavy ? 2.6 + rnd() * 1.5 : 0);
      return true;
    }
    if (part === 'leg' || this.hp < 4) {
      this.wound = 'leg';
      if (!LYING.has(this.state) && !this.air) this.knockDown(dir.x * 1.5, 1.2, dir.z * 1.5);
      else this.setMode('wounded');
    } else if (part === 'arm') this.wound ||= 'arm';
    return false;
  }

  /** A blast at P (radius r, d away, dmg its damage at the centre). Returns true if it killed him. */
  blast(P, r, d, dmg) {
    const reach = 1 - d / (r * 1.7);
    if (reach <= 0) return false;
    const k = clamp(1 - d / r, 0, 1);
    let died = false;
    if (this.alive) {
      this.supp = Math.min(8, this.supp + 5 * reach);
      if (k > 0 && dmg > 0) {
        this.hp -= dmg * k * 0.6;
        if (this.hp <= 0) died = true;
        else if (k > 0.2) this.wound = rnd() < 0.6 ? 'leg' : this.wound || 'arm';
      }
    }
    const dx = this.cx - P.x, dz = this.cz - P.z, h = Math.hypot(dx, dz) || 1;
    const lying = LYING.has(this.state);
    const sp = (dmg > 0 ? 13 : 6) * reach * reach * (lying ? 0.45 : 1);
    if (died) {
      // close in, limbs go
      if (k > 0.5) {
        let n = 0;
        for (const limb of ['armL', 'legR', 'armR', 'legL'].sort(() => rnd() - 0.5)) {
          if (n < 2 && rnd() < (k - 0.45) * 1.1 && ++n) {
            const a = rnd() * TAU;
            this.sever(limb, { x: dx / h + Math.cos(a) * 0.6, y: 0.8 + rnd(), z: dz / h + Math.sin(a) * 0.6 }, 6 + k * 10);
          }
        }
      }
      this.alive = false; this.diedAt = this.game.time; this.target = null;
    }
    if (this.air) { this.air.vx += dx / h * sp * 0.5; this.air.vz += dz / h * sp * 0.5; this.air.vy += sp * 0.3; return died; }
    if (sp > 1.6 && (this.alive || died || this.deadT < 30)) {
      this.launch('thrown', dx / h * sp, 1.2 + sp * 0.55, dz / h * sp, (rnd() - 0.5) * 2 * Math.min(14, sp * 0.9), (rnd() - 0.5) * Math.min(8, sp * 0.5));
    } else if (died) this.die({ x: dx / h, y: 0, z: dz / h }, 0);
    else if (this.alive && reach > 0.35 && !lying) this.goProne(false); // knocked flat by the shock
    return died;
  }

  /** Killed: falls (pushed by `push` m/s along dir, from a heavy round). */
  die(dir, push) {
    this.alive = false; this.diedAt = this.game.time; this.target = null; this.dest = null;
    this.deadT = 0;
    this.thudded = false;
    this.nade = null; this.calling = 0;
    if (this.bail) { const b = this.bail; this.launch('thrown', b.ox * 1.3, 0.6, b.oz * 1.3, (rnd() - 0.5) * 5, (rnd() - 0.5) * 3); return; } // shot on the hull: he goes off it
    if (push > 0 && !this.air && !LYING.has(this.state)) {
      this.launch('thrown', dir.x * push, 1 + push * 0.3, dir.z * push, (dir.x * Math.sin(this.heading) + dir.z * Math.cos(this.heading) > 0 ? 1 : -1) * 4, (rnd() - 0.5) * 2);
      return;
    }
    if (this.air) return;
    if (LYING.has(this.state)) { this.lie = this.pose[K.pitch] < 0 ? -HALF_PI : HALF_PI; this.setState('dead', 0.4); return; }
    // fall away from the shot: backwards if it came from in front
    const fwd = dir.x * Math.sin(this.heading) + dir.z * Math.cos(this.heading);
    this.lie = fwd < -0.2 ? -HALF_PI : fwd > 0.2 ? HALF_PI : rnd() < 0.5 ? HALF_PI : -HALF_PI;
    if (this.seed[0] < 0.25 && !this.perch) this.heading += (rnd() - 0.5) * 1.2; // a twist as he goes
    this.setState('buckle', 0.18);
    this.falling = true;
  }

  /** Run down by a vehicle. */
  crushed() {
    this.alive = false; this.diedAt = this.game.time; this.target = null;
    this.lie = HALF_PI; this.air = null;
    this.setState('dead', 0.12, true);
    this.game.effects.blood({ x: this.cx, y: this.cy, z: this.cz }, { x: 0, y: 1, z: 0 }, 2);
  }

  /** A blast's shock wave reaching him from P, k (0..1) its strength here (shockwave.js): knocked
   *  off his feet close in, staggered back a step further off, a flinch at the edge of it; and
   *  frightened by it every time, his eyes on where it came from. */
  shock(P, k) {
    if (!this.alive || this.inert || this.air) return;
    const dx = this.x - P.x, dz = this.z - P.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
    this.flinch = 1;
    this.suppress(0.8 + 3.2 * k, P.x, P.z);
    if (this.bail || this.perch || this.surrendered || LYING.has(this.state)) return; // (down already, or nowhere to go)
    const e = shockEffect(k, rnd());
    if (e === 'down') this.knockDown(ux * (1.5 + 2.5 * k), 0.8 + k, uz * (1.5 + 2.5 * k));
    else if (e === 'stagger') this.shove = { vx: ux * (1 + 2.5 * k), vz: uz * (1 + 2.5 * k), t: 0.3 + 0.3 * k };
  }
  /** Pushed back a step or two by a shock wave, reeling. */
  staggered(dt) {
    const s = this.shove;
    s.t -= dt;
    if (s.t <= 0 || !this.alive || this.air) { this.shove = null; return; }
    const nx = this.x + s.vx * dt, nz = this.z + s.vz * dt;
    if (!this.game.blocked(nx, nz, 0.3)) { this.x = nx; this.z = nz; this.y = this.floorAt(nx, nz); }
    this.flinch = Math.max(this.flinch, 0.7);
  }

  /** Thrown off its feet but alive: lies a moment, then gets up (or crawls, if hurt). */
  knockDown(vx, vy, vz) { this.launch('thrown', vx, vy, vz, (rnd() - 0.5) * 6, (rnd() - 0.5) * 2); }

  /** A limb torn off: it flies on its own, the stump bleeds. */
  sever(limb, dir, speed) {
    if (this.lost.has(limb)) return;
    const g = this.game, b = this.bones[LIMB_BONE[limb]];
    this.model.updateMatrixWorld(true);
    b.matrixWorld.decompose(tmpP, tmpQ, tmpS);
    const l = Math.hypot(dir.x, dir.y || 0, dir.z) || 1;
    const v = new THREE.Vector3(dir.x / l * speed + (rnd() - 0.5) * 2, (dir.y || 0) / l * speed + 2 + rnd() * 3, dir.z / l * speed + (rnd() - 0.5) * 2);
    g.gibs.spawn(limb, tmpP, tmpQ, v, this.kind);
    g.effects.blood(tmpP, v, 3);
    b.scale.setScalar(1e-4);
    this.lost.add(limb);
  }

  /** Leave the ground: 'jump' (a hurdle), 'dive' (to the ground) or 'thrown' (by a blast). */
  launch(kind, vx, vy, vz, pv = 0, rv = 0) {
    const p = this.pose;
    const c = bodyPoint(this.x, this.y + p[K.lift] * this.size, this.z, this.heading, p[K.pitch], p[K.roll], this.size);
    this.air = { kind, cx: c.x, cy: c.y + 0.05, cz: c.z, vx, vy, vz, pitch: p[K.pitch], roll: p[K.roll], pv, rv, t: 0, y0: this.y };
    this.bail = null; this.nade = null;
    if (kind === 'dive') this.air.pv = (HALF_PI - p[K.pitch]) / 0.42;
    this.jumpCd = kind === 'jump' ? 0.6 : 2.5;
    this.setState(kind === 'thrown' ? 'flail' : kind, kind === 'thrown' ? 0.12 : 0.15);
    this.cover = kind === 'thrown' ? null : this.cover;
  }

  fly(dt) {
    const a = this.air, g = this.game;
    a.t += dt;
    a.vy -= 9.81 * dt;
    a.cx += a.vx * dt; a.cy += a.vy * dt; a.cz += a.vz * dt;
    a.pitch += a.pv * dt; a.roll += a.rv * dt;
    if (a.kind === 'dive' && a.pitch > HALF_PI) { a.pitch = HALF_PI; a.pv = 0; }
    if (a.kind === 'jump') { a.pitch = 0; }
    if (hitBuilding(g.world.buildings, a.cx, a.cz, 0.3) || (g.phys && a.cy < this.y + 2.2 && g.phys.solidAt(a.cx, a.cz, 0.3))) { a.cx -= a.vx * dt; a.cz -= a.vz * dt; a.vx *= -0.3; a.vz *= -0.3; }
    const gy = this.floorAt(a.cx, a.cz);
    const clear = (0.17 + 0.83 * Math.abs(Math.cos(a.pitch) * Math.cos(a.roll))) * this.size;
    if (a.cy < gy + clear && a.vy < 0) {
      a.cy = gy + clear;
      if (a.kind === 'thrown' && a.vy < -4.5) {
        // bounce and tumble on
        a.vy *= -0.28; a.vx *= 0.5; a.vz *= 0.5; a.pv *= 0.45; a.rv *= 0.4;
        g.effects.puffAt(a.cx, gy, a.cz, 1.2);
        return;
      }
      this.land();
    }
  }

  land() {
    const a = this.air, g = this.game;
    this.air = null;
    // a hurdle, or a scramble out of a low window, lands on its feet; a jump from upstairs (egress.js)
    // goes down in a heap, and may hurt (fallDamage)
    if (a.kind === 'jump' && (a.y0 ?? this.y) - this.floorAt(a.cx, a.cz) < 2.2) {
      this.x = a.cx; this.z = a.cz; this.y = this.floorAt(this.x, this.z);
      this.pose[K.pitch] = 0; this.pose[K.roll] = 0;
      this.setState(this.gait, 0.15);
      return;
    }
    // it lies the way up it came down
    const p = wrap(a.pitch);
    this.lie = a.kind === 'dive' || p >= 0 ? HALF_PI : -HALF_PI;
    const c = bodyPoint(0, 0, 0, this.heading, this.lie, 0, this.size);
    this.x = a.cx - c.x; this.z = a.cz - c.z;
    if (this.perch && !((this.perch.b.alive || this.perch.b.roofUp) && inFootprint(this.perch.b, this.x, this.z, 0.4))) this.perch = null; // off the edge
    this.y = this.floorAt(this.x, this.z);
    if (this.alive) this.fallDmg = (this.fallDmg || 0) + fallDamage((a.y0 ?? this.y) - this.y, this.wound);
    if (this.fallDmg && this.alive) { this.hp -= this.fallDmg; this.fallDmg = 0; if (this.hp <= 0) { this.alive = false; this.diedAt = g.time; g.soldierKilled(this, null); } else this.wound = 'leg'; }
    this.pose[K.pitch] = p; this.pose[K.roll] = wrap(a.roll);
    g.effects.puffAt(a.cx, groundHeight(a.cx, a.cz), a.cz, a.kind === 'thrown' ? 1.4 : 0.8);
    play('body_fall', { at: { x: a.cx, y: a.cy, z: a.cz }, ref: 12, vol: a.kind === 'dive' ? 0.6 : 0.9 });
    this.thudded = true;
    for (let i = 0; i < 3; i++) g.effects.dust(a.cx, groundHeight(a.cx, a.cz), a.cz, a.vx * 0.3, a.vz * 0.3, 0.5);
    if (!this.alive) { this.deadT = 0; this.setState('dead', 0.22); return; }
    if (a.kind === 'dive') { this.setState(this.wound === 'leg' ? 'woundedLie' : 'prone', 0.2); return; }
    this.setMode('down'); this.downT = 1.2 + rnd() * 2.2 + (this.wound ? 1.5 : 0);
    this.stance = 'down';
    this.setState('down', 0.25);
  }

  deadUpdate(dt) {
    const g = this.game;
    this.deadT += dt;
    this.flinch = 0; // the dead don't twitch
    // killed on a roof: if the roof goes (the house falls, its roof falls in) the body goes down
    // with it; if the top crumbles off, it sinks with what's left
    if (this.perch) {
      const b = this.perch.b;
      if (!(b.alive || b.roofUp)) { this.fallFromRoof(); return; }
      const f = this.floorAt(this.x, this.z);
      if (this.y > f) this.y = Math.max(f, this.y - dt * 6);
    }
    if (this.falling && this.state === 'buckle' && this.blend >= 1) { this.setState('dead', 0.55, true); }
    if (this.state === 'dead' && this.blend >= 1) {
      this.falling = false;
      if (!this.stained) {
        this.stained = true;
        if (!this.thudded) play('body_fall', { at: { x: this.cx, y: this.cy, z: this.cz }, ref: 12, vol: 0.8 });
        const c = bodyPoint(this.x, this.y, this.z, this.heading, this.lie, 0, 0.9);
        g.effects.mark({ x: c.x, y: groundHeight(c.x, c.z), z: c.z }, null, 0.35 + rnd() * 0.3, BLOOD);
      }
    }
    if (this.deadT > 140) this.sink += dt * 0.1;
    if (this.deadT > 150) this.model.visible = false;
  }

  // ---- the figure ---------------------------------------------------------------------------------

  animate(dt) {
    const o = { ph: this.ph, t: this.t, throwP: this.throwP, aim: this.aimPitch, rpg: this.rpg, seed: this.seed, lie: this.lie, dead: !this.alive, wave: this.calling > 0, unarmed: this.civ || this.surrendered, carry: !!this.carry, elder: this.persona && this.persona.age === 'elder' };
    poseFor(this.state, o, this.goal);
    this.blend = Math.min(1, this.blend + dt / this.blendDur);
    const w = this.curve ? this.blend * this.blend : smooth(this.blend);
    const P = this.pose, F = this.from, G = this.goal;
    for (let i = 0; i < NK; i++) P[i] = F[i] + (G[i] - F[i]) * w;
    if (this.air) { P[K.pitch] = this.air.pitch; P[K.roll] = this.air.roll; P[K.lift] = 0; }
    // ducking from rounds cracking past: head and shoulders down, knees bent, hands up over the head
    if (this.duck > 0) {
      this.duck = Math.max(0, this.duck - dt * 1.6);
      if (this.alive && !this.air && !DUCKED.has(this.state)) {
        const w = smooth(Math.min(1, this.duck * 1.4));
        poseFor('duck', o, DUCK);
        // on the move only the head, shoulders and arms go down (the legs keep running)
        const keys = this.state === 'stand' || this.state === 'aim' ? DUCK_ALL : DUCK_UPPER;
        for (const i of keys) P[i] += (DUCK[i] - P[i]) * w;
      }
    }
    if (this.flinch > 0 && this.alive) {
      const f = this.flinch;
      P[K.spX] += f * 0.25 * Math.sin(this.t * 31); P[K.hdX] += f * 0.2; P[K.spZ] += f * 0.12 * Math.sin(this.t * 23);
    }
    this.apply();
  }

  apply() {
    const P = this.pose, m = this.model;
    setBones(P, this.bones);
    let rx, ry, rz;
    if (this.air) {
      // the centre flies; the feet follow it round
      const c = bodyPoint(0, 0, 0, this.heading, P[K.pitch], P[K.roll], this.size);
      rx = this.air.cx - c.x; ry = this.air.cy - c.y; rz = this.air.cz - c.z;
    } else { rx = this.x; ry = this.y + P[K.lift] * this.size - this.sink; rz = this.z; }
    m.position.set(rx, ry, rz);
    m.rotation.set(P[K.pitch], this.heading, P[K.roll]);
    // where it can be hit, seen and aimed at
    const S = this.size;
    const c = bodyPoint(rx, ry, rz, this.heading, P[K.pitch], P[K.roll], 1.05 * S);
    this.cx = c.x; this.cy = c.y; this.cz = c.z;
    const crouch = Math.max(0, P[K.spX]) * 0.35;
    const e = bodyPoint(rx, ry, rz, this.heading, P[K.pitch], P[K.roll], (1.58 - crouch) * S);
    this.ex = e.x; this.ey = e.y; this.ez = e.z;
    const cap = this.cap;
    bodyPoint(rx, ry, rz, this.heading, P[K.pitch], P[K.roll], 0.12 * S, tmpA);
    cap.ax = tmpA.x; cap.ay = Math.max(tmpA.y, groundHeight(tmpA.x, tmpA.z) + 0.08); cap.az = tmpA.z;
    bodyPoint(rx, ry, rz, this.heading, P[K.pitch], P[K.roll], (1.7 - crouch) * S, tmpA);
    cap.r = 0.3 * S * this.girth;
    cap.bx = tmpA.x; cap.by = tmpA.y; cap.bz = tmpA.z;
  }

  /** Lying on the ground (prone, crawling, down or dead). */
  get lying() { return LYING.has(this.state); }
}
const tmpA = {};

/** Who a civilian is: { age ('child', 'teen', 'adult', 'elder'), sex ('m', 'f'), temper ('calm',
 *  'timid', 'curious', 'angry', 'playful'), nerve (how much danger before running), social (how
 *  ready to stop and talk), hurry, hp (× a man's), voice (pitch) }. Sets the figure's size and
 *  build, pace and outfit on s. o.outfit is the place's ('civ' Somali, 'civB' Balkan, 'civA' Iraqi). */
export function makePersona(s, o = {}) {
  const r = rnd();
  const age = o.age || (r < 0.2 ? 'child' : r < 0.3 ? 'teen' : r < 0.86 ? 'adult' : 'elder');
  const sex = rnd() < 0.5 ? 'f' : 'm';
  let temper;
  if (age === 'child') temper = rnd() < 0.8 ? 'playful' : 'timid';
  else if (age === 'elder') temper = rnd() < 0.65 ? 'calm' : rnd() < 0.5 ? 'timid' : 'angry';
  else { const t = rnd(); temper = o.mob ? 'angry' : t < 0.38 ? 'calm' : t < 0.6 ? 'timid' : t < (age === 'teen' ? 0.9 : 0.82) ? 'curious' : 'angry'; }
  const span = (a, b) => a + rnd() * (b - a);
  s.size = age === 'child' ? span(0.52, 0.72) : age === 'teen' ? span(0.84, 0.96) : sex === 'f' ? span(0.89, 1.0) : span(0.95, 1.09);
  s.girth = age === 'child' ? span(0.92, 1.02) : span(0.84, age === 'elder' ? 1.2 : 1.32);
  s.pace = age === 'elder' ? span(0.55, 0.72) : age === 'child' ? span(1.1, 1.3) : span(0.85, 1.12) / Math.sqrt(s.girth);
  s.runPace = age === 'elder' ? span(0.45, 0.6) : age === 'child' ? span(0.8, 0.95) : span(0.85, 1.08) / s.girth;
  const base = o.outfit || 'civ';
  s.kind = sex === 'f' ? base + 'F' : base;
  s.mob = !!o.mob || temper === 'angry';
  return {
    age, sex, temper,
    nerve: { timid: 0.3, calm: 0.6, curious: 0.75, angry: 1.1, playful: 0.4 }[temper],
    social: age === 'child' ? 0 : temper === 'calm' ? 0.8 : temper === 'curious' ? 0.6 : 0.4,
    hurry: rnd() < 0.2 && age !== 'elder',
    hp: age === 'child' ? 0.5 : age === 'elder' ? 0.7 : 0.9,
    voice: age === 'child' ? span(1.12, 1.3) : age === 'elder' ? span(0.86, 0.94) : sex === 'f' ? span(0.98, 1.1) : span(0.88, 1.02),
  };
}

// ------------------------------------------------------------------------------------------------
// Severed limbs: they fly, tumble, bounce, bleed a little, lie a while, then sink away.

export class Gibs {
  constructor(scene, effects) { this.scene = scene; this.fx = effects; this.list = []; this.q = new THREE.Quaternion(); this.ax = new THREE.Vector3(); }
  spawn(limb, pos, quat, v, kind) {
    if (this.list.length >= 40) this.remove(0);
    const m = new THREE.Mesh(limbGeom(limb, kind), PAINT);
    m.castShadow = true;
    m.position.copy(pos); m.quaternion.copy(quat);
    this.scene.add(m);
    this.list.push({ m, v: v.clone(), w: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(16), t: 0, rest: false, bleed: 0 });
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i], m = g.m;
      g.t += dt;
      if (!g.rest) {
        g.v.y -= 9.81 * dt;
        m.position.addScaledVector(g.v, dt);
        const wl = g.w.length();
        if (wl > 1e-3) { this.q.setFromAxisAngle(this.ax.copy(g.w).divideScalar(wl), wl * dt); m.quaternion.premultiply(this.q); }
        const gy = groundHeight(m.position.x, m.position.z) + 0.07;
        if (m.position.y < gy) {
          m.position.y = gy;
          if (g.v.y < -2.2) { g.v.y *= -0.3; g.v.x *= 0.5; g.v.z *= 0.5; g.w.multiplyScalar(0.5); }
          else {
            g.rest = true;
            // settle along the ground
            m.quaternion.setFromEuler(new THREE.Euler(HALF_PI, rnd() * TAU, 0, 'YXZ'));
            m.position.y = gy - 0.02;
            this.fx.mark({ x: m.position.x, y: gy, z: m.position.z }, null, 0.18 + rnd() * 0.12, BLOOD);
          }
        }
        g.bleed += dt;
        if (g.t < 1 && g.bleed > 0.06) { g.bleed = 0; this.fx.blood(m.position, g.v, 0.4); }
      }
      if (g.t > 25) m.position.y -= dt * 0.08;
      if (g.t > 32) this.remove(i);
    }
  }
  remove(i) { this.scene.remove(this.list[i].m); this.list.splice(i, 1); }
  clear() { for (const g of this.list) this.scene.remove(g.m); this.list.length = 0; }
}

// ------------------------------------------------------------------------------------------------

/** What a fall of `drop` metres does to a man (his hp is 10–12): nothing up to 2 m, a bad landing
 *  by a storey (~3.5 m), likely death from three storeys. The wounded can't break their fall. */
export function fallDamage(drop, wound) {
  if (!(drop > 2)) return 0;
  return (drop - 2) * 1.5 * (wound ? 1.6 : 1);
}

/** Closest approach of segment a→b to segment c→d: { d (distance), s (along a→b, 0..1), t (along
 *  c→d) }. Points are {x, y, z}. */
export function segSeg(a, b, c, d) {
  const d1x = b.x - a.x, d1y = b.y - a.y, d1z = b.z - a.z;
  const d2x = d.x - c.x, d2y = d.y - c.y, d2z = d.z - c.z;
  const rx = a.x - c.x, ry = a.y - c.y, rz = a.z - c.z;
  const A = d1x * d1x + d1y * d1y + d1z * d1z, E = d2x * d2x + d2y * d2y + d2z * d2z, F = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (A < 1e-9 && E < 1e-9) { s = 0; t = 0; }
  else if (A < 1e-9) { s = 0; t = clamp(F / E, 0, 1); }
  else {
    const C = d1x * rx + d1y * ry + d1z * rz;
    if (E < 1e-9) { t = 0; s = clamp(-C / A, 0, 1); }
    else {
      const Bv = d1x * d2x + d1y * d2y + d1z * d2z, den = A * E - Bv * Bv;
      s = den > 1e-9 ? clamp((Bv * F - C * E) / den, 0, 1) : 0;
      t = (Bv * s + F) / E;
      if (t < 0) { t = 0; s = clamp(-C / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((Bv - C) / A, 0, 1); }
    }
  }
  const px = a.x + d1x * s - (c.x + d2x * t), py = a.y + d1y * s - (c.y + d2y * t), pz = a.z + d1z * s - (c.z + d2z * t);
  return { d: Math.hypot(px, py, pz), s, t };
}

/** Set a figure's limbs (models.js makeSoldier's bones) to a pose: an array of POSE_KEYS values
 *  (from poseFor, or the kill cam's record of one). */
export function setBones(P, B) {
  B.spine.rotation.set(P[K.spX], P[K.spY], P[K.spZ]);
  B.head.rotation.set(P[K.hdX], P[K.hdY], 0);
  B.gun.rotation.set(P[K.gunX], P[K.gunY], P[K.gunZ]);
  B.uaL.rotation.set(P[K.uaLX], 0, P[K.uaLZ]); B.faL.rotation.x = P[K.faLX];
  B.uaR.rotation.set(P[K.uaRX], 0, P[K.uaRZ]); B.faR.rotation.x = P[K.faRX];
  B.thL.rotation.set(P[K.thLX], 0, P[K.thLZ]); B.shL.rotation.x = P[K.shLX];
  B.thR.rotation.set(P[K.thRX], 0, P[K.thRZ]); B.shR.rotation.x = P[K.shRX];
}

/** Set a bare figure (models.js makeSoldier's bones) to a pose from poseFor, and place it: x, y, z
 *  on the ground, facing `heading` (for the crew at their repairs, crewfx.js). */
export function applyPose(P, bones, root, x, y, z, heading, size = 1) {
  setBones(P, bones);
  root.position.set(x, y + P[K.lift] * size, z);
  root.rotation.set(P[K.pitch], heading, P[K.roll]);
  root.scale.setScalar(size);
}
export const NPOSE = NK;
