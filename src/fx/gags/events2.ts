/** The joins nobody needs, Acts II to IV: rain in four strengths, birds, lamps, stars, the five trees, the summit road. Same rules as events1.ts. */
import { bump, dice, fall, gone, hit, hold, line, mix, plop, pop, ramp, shake, toss, wave } from '../curves';
import type { Magic } from '../magic';
import * as P from '../props';
import * as Q from '../props2';
import * as R from '../props3';
import * as T from '../props4';
import * as N from '../props5';
import { extra } from '../registry';
import type { Act } from '../act';
import { away, face, front, her, fox, stay } from './events1';

const PI = Math.PI;
type Fx = readonly [number, (a: Act, m: Magic) => void];
/** Wind that passes: strokes from the left (dir 1) or the right. */
const wind = (from: number, to: number, dir = 1, every = 0.10): Fx[] => Array.from({ length: Math.round((to - from) / every) }, (_, i) => [from + i * every, (a: Act, m: Magic) => { const p = a.at(-dir * 1.9, 0.10 + 1.35 * m.rnd(), (m.rnd() - 0.4) * 0.8), r = a.app.cam.right, v = dir * (6 + 2 * m.rnd()); m.mark('streak', p[0], p[1], p[2], r.x * v, (m.rnd() - 0.5) * 0.4, r.z * v, { size: 0.11 + 0.07 * m.rnd(), stretch: 3.4, lie: 'flight', life: 0.5, alpha: 0.6, from: 0.8 }); }] as const);
const flier = (a: Act, i: number, t: number, x: number, y: number, z: number, s: number, rz = 0, hz = 20): void => { const f = 0.2 + 1.1 * Math.abs(Math.sin(t * hz)); a.foot(i, x, y, z, s, rz); a.foot(i + 1, x, y, z, s, rz, f); a.foot(i + 2, x, y, z, s, rz, PI - f); };

// ───────────────────────────────────────────── water and weather
extra('島', {
  props: [R.sea, Q.soil, P.pine, P.bird, P.wing, R.fishy],
  cues: [[0.12, 'pool'], [0.70, 'rise', { gain: 0.6 }], [1.30, 'pon', { pitch: 3 }], [1.95, 'tick', { gain: 0.5 }], [2.15, 'say', { who: 'child', pitch: 10, gain: 0.6 }], [2.90, 'plip'], [3.50, 'plip', { pitch: -4 }], [4.35, 'sink', { gain: 0.6 }]],
  fx: [her(1.0, 'look'), [0.75, (a, m) => m.ring(a.ground(0, 0.1), { size: 0.7, quiet: true })], [2.90, (a, m) => m.water(a.ground(-0.55, 0.5), { size: 0.22, n: 6, quiet: true, floor: a.thing.y })], her(3.0, 'delight'), [3.50, (a, m) => m.water(a.ground(0.55, 0.5), { size: 0.24, n: 7, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // A bird on a mountain far out in the water. Here it is about as far out as a footbath.
    const k = pop(t, 0.10, 0.6) * (1 - ramp(t, 4.55, 4.85)), up = ramp(t, 0.62, 1.10) * (1 - ramp(t, 4.25, 4.6)); a.size(1.2 * k, 1, 0.95 * k).foot(0, 0, 0.01, 0.1, k > 0.02 ? 1 : 0); a.size(0.9, 1.1 * up).foot(1, 0, -0.02, 0, up > 0.02 ? 1.05 : 0); a.foot(2, -0.12, 0.10, -0.05, pop(t, 1.22) * up * 0.95, 0.03 * wave(t, 0.5)); const b = ramp(t, 1.5, 1.95), fly = ramp(t, 3.85, 4.4), bx = mix(-1.7, 0.18, b) + 1.4 * fly * away(a), by = mix(1.9, 0.38, b) + 1.4 * fly; if (t > 1.45 && fly < 1) { const f = b < 0.98 || fly > 0 ? Math.sin(t * 50) : 0; a.foot(3, bx, by, 0.12, 0.85, 0, 0); a.foot(4, bx, by + 0.04, 0.12, 0.85, f); } const u = line(t, 2.90, 3.50); if (u > 0 && u < 1) a.foot(5, mix(-0.55, 0.55, u), 0.02 + 0.62 * toss(u, 0, 1), 0.5, 0.85, mix(1, -1, u));
  },
});
extra('雲', {
  props: [P.cloud, P.leg, P.leg, P.leg, P.leg],
  cues: [[0.30, 'pof', { gain: 0.4, pitch: -4 }], [1.40, 'say', { who: 'lantern', gain: 0.4, pitch: 3 }], [2.30, 'pof', { gain: 0.5, pitch: 2 }], [2.75, 'say', { who: 'lantern', gain: 0.4, pitch: 6 }], [3.75, 'whoosh', { gain: 0.3, pitch: 3 }]],
  fx: [her(1.3, 'look'), her(1.95, 'pat'), [2.32, (a, m) => m.puff(a.at(-away(a) * 0.35, 0.75, 0.2), { size: 0.22, n: 5, quiet: true })], her(4.0, 'wave')],
  act(a, t) {
    // A cloud that has come down to have a look. It likes to be patted. It is a bit like patting nothing.
    const sd = away(a), inn = ramp(t, 0.05, 1.2), out = ramp(t, 3.7, 4.95), x = sd * (mix(1.7, -0.28, inn) + 2.0 * out), y = mix(2.3, 0.62, inn) + 1.9 * out * out + 0.04 * wave(t, 0.6), sq = 0.13 * hold(t, 2.15, 2.3, 2.42, 2.6) + 0.05 * wave(t, 0.8), k = pop(t, 0.04, 0.8) * (1 - ramp(t, 4.7, 4.95)); a.size(1 + sq * 0.6, 1 - sq).foot(0, x, y, 0.05, 1.12 * k, 0.05 * wave(t, 0.5)); const f = face(a, t, x - sd * 0.06, y + 0.05 - 0.05 * sq, 0.34, 0.62, 0.5, 4.5); f.lx = -sd * 0.8 * hold(t, 0.8, 1.0, 3.6, 3.8); f.mouth = 'smile'; f.mw = 0.7; f.blush = hold(t, 2.1, 2.4, 3.8, 4.1); if (t > 2.2 && t < 3.5) { f.eyes(0); f.happy = true; } f.blink(t, 1.6);
  },
});
extra('雫', {
  props: [P.drop, P.stem, P.leaf(0.42, 0.62, '#74b088'), R.frog],
  cues: [[0.15, 'grow', { gain: 0.5, pitch: 6 }], [0.70, 'say', { who: 'frog', pitch: 2, gain: 0.6 }], [1.90, 'plip', { gain: 0.9 }], [2.62, 'plip', { pitch: 5 }], [2.90, 'say', { who: 'frog', pitch: 6, gain: 0.7 }], [3.40, 'land', { on: 'grass', gain: 0.4 }], [3.62, 'land', { on: 'grass', gain: 0.4 }]],
  fx: [her(1.2, 'look'), [1.90, (a, m) => m.water(a.at(0.10, 0.86, 0.1), { size: 0.24, n: 7, quiet: true, floor: a.thing.y })], [2.62, (a, m) => m.water(a.at(0.42 * away(a), 0.42, 0.2), { size: 0.22, n: 7, quiet: true, floor: a.thing.y })], her(3.0, 'surprise')],
  act(a, t) {
    // One drop of rain. The frog has the right umbrella for it. The drop has the right idea.
    const sd = away(a), k = stay(t, 0.12, 4.55), bend = 0.55 * hold(t, 1.90, 1.98, 2.30, 2.42) + 0.06 * wave(t, 0.8) + 0.25 * hit(t, 2.42, 1, 2.4, 3), fx = sd * 0.42; a.foot(1, 0, 0, 0, k * 1.15); a.size(1.1, 1).foot(2, 0.02, 0.74, 0.04, k * 1.05, -sd * (1.15 + bend)); const f1 = fall(t, 1.25, 1.90), roll = ramp(t, 1.95, 2.40), f2 = fall(t, 2.40, 2.62), show = t > 0.95 && t < 2.62; if (show) { const dx = t < 1.9 ? 0.10 * sd : mix(0.10, 0.52, roll) * sd + (fx - 0.52 * sd) * f2, dy = t < 1.25 ? 2.1 : t < 1.9 ? mix(2.1, 0.90, f1) : mix(0.90, 0.66, roll) - 0.30 * f2; a.size(1 - 0.12 * hold(t, 1.9, 1.95, 2.3, 2.4), 1 - 0.3 * hold(t, 1.9, 1.95, 2.3, 2.4)).foot(0, dx, dy, 0.14, 0.62 * pop(t, 0.95, 0.4)); } const go = line(t, 3.25, 4.5), h = Math.abs(Math.sin(go * PI * 4)) * (go > 0 && go < 1 ? 1 : 0), cr = hold(t, 0.68, 0.72, 0.84, 0.92) + hold(t, 2.88, 2.92, 3.1, 3.2); a.size(1 + 0.10 * cr, 1 - 0.18 * hit(t, 2.62, 1) - 0.04 * cr).foot(3, fx + sd * 1.7 * go, 0.17 + 0.28 * h, 0.2, 1.35 * pop(t, 0.35) * (1 - ramp(t, 4.4, 4.6)), 0, -sd * 0.4 + sd * 1.1 * ramp(t, 3.2, 3.3));
  },
});
extra('雷', {
  props: [P.darkCloud, N.thunderKid, R.drumRing, N.drumstick, N.drumstick, P.bolt, T.shock, Q.fan],
  cues: [[0.20, 'pof', { gain: 0.5, pitch: -5 }], [0.95, 'drum'], [1.15, 'drum', { pitch: 3 }], [1.35, 'drum', { pitch: -2 }], [1.55, 'drum', { pitch: 5 }], [1.95, 'gate', { gain: 0.4, pitch: 5 }], [1.97, 'thud', { pitch: -5 }], [2.70, 'say', { who: 'child', pitch: 4, gain: 0.7 }], [3.05, 'say', { who: 'child', pitch: 1, gain: 0.7 }], [3.60, 'whoosh', { gain: 0.4, pitch: 5 }]],
  fx: [her(0.6, 'look'), ...[0.95, 1.15, 1.35, 1.55].map((s, i): Fx => [s, (a, m) => m.rays(a.at((i % 2 ? 1 : -1) * 0.45, 1.75, 0), { size: 0.24, n: 6 })]), [1.97, (a, m) => { m.rays(a.ground(0, 0.1), { size: 0.7, spread: 2.9, n: 11 }); m.puff(a.ground(0, 0.1), { size: 0.4, n: 7, quiet: true }); m.smoke(a.ground(0, 0.1), { size: 0.4, n: 3 }); }], her(2.0, 'surprise'), fox(2.0, 'leap'), her(3.1, 'shake')],
  act(a, t) {
    // Somebody's youngest is allowed to do the thunder today. It is as surprised as we are.
    const k = pop(t, 0.10, 0.7) * (1 - ramp(t, 4.6, 4.9)), y = 1.15 + 0.03 * wave(t, 0.7) + 1.2 * ramp(t, 4.0, 4.9), sk = 0.02 * shake(t, 9) * hold(t, 0.9, 1.0, 1.9, 1.95), b = [0.95, 1.15, 1.35, 1.55]; let l = 0, r = 0; b.forEach((s, i) => { const q = hold(t, s - 0.09, s, s + 0.02, s + 0.10); if (i % 2) r += q; else l += q; }); const shock = hold(t, 1.97, 2.0, 3.0, 3.2); a.foot(2, sk, y + 0.38, -0.22, k * 0.98 * pop(t, 0.35), 0.02 * shake(t, 7) * hold(t, 0.9, 1, 1.7, 1.8)); a.foot(1, sk, y + 0.04 - 0.10 * shock, 0.0, k * 1.0, 0.06 * (l - r), 0, 0.10 * shock); a.foot(0, 0, y, 0.14, k * 1.0); for (const d of [-1, 1]) a.foot(d < 0 ? 3 : 4, d * 0.25, y + 0.26 + 0.10 * (d < 0 ? l : r), 0.10, k * 0.95 * (1 - 0.9 * ramp(t, 1.95, 2.0)) , -d * (0.5 - 1.1 * (d < 0 ? l : r))); if (t > 1.88 && t < 2.08) a.size(0.9, 1.15).foot(5, 0, 0, 0.1, 1.0 * (1 - ramp(t, 2.03, 2.08))); a.foot(6, sk, y + 0.42, 0.02, shock * 0.62); void Q.fan;
  },
});
extra('鳴', {
  props: [N.cock, N.cockHead, P.halfSun, R.crow, R.crowWing, R.crowWing],
  cues: [[0.15, 'flutter', { gain: 0.5 }], [0.45, 'land', { on: 'grass' }], [1.30, 'say', { who: 'child', pitch: 4 }], [1.48, 'say', { who: 'child', pitch: 8 }], [1.66, 'say', { who: 'child', pitch: 13 }], [2.05, 'light', { gain: 0.6 }], [3.10, 'say', { who: 'child', pitch: 6, gain: 0.25 }], [3.26, 'say', { who: 'child', pitch: 11, gain: 0.25 }], [3.60, 'say', { who: 'child', pitch: 3, gain: 0.6 }]],
  fx: [her(0.7, 'look'), ...[1.30, 1.48, 1.66].map((s, i): Fx => [s, (a, m) => m.note(a.at(0.42, 0.95 + i * 0.10, 0.1), i * 2, { size: 0.17, quiet: true })]), [1.7, (a, m) => m.rays(a.at(0.36, 0.95, 0.1), { size: 0.42, n: 9, spread: 2.2 })], her(1.7, 'surprise'), [2.1, (a, m) => m.rays(a.at(0, 0.50, -0.4), { size: 0.85, n: 16, spread: 3, color: '#d79b2c' })], [3.12, (a, m) => m.note(a.at(-1.0, 1.35, -1.5), 3, { size: 0.10, quiet: true })], [3.28, (a, m) => m.note(a.at(-0.9, 1.45, -1.5), 5, { size: 0.10, quiet: true })]],
  act(a, t) {
    // Mouth and bird. It crows, and the sun comes up. It has never seen it any other way round. Far away another one claims the same.
    const inn = ramp(t, 0.06, 0.45), out = ramp(t, 4.0, 4.7), x = 1.5 * (1 - inn) + 1.7 * out, y = 0.75 * toss(t, 0.06, 0.45) + 0.08 * Math.abs(Math.sin(t * 15)) * (out > 0 ? 1 : 0), cry = hold(t, 1.16, 1.28, 1.82, 1.95), k = pop(t, 0.05, 1.2) * (1 - ramp(t, 4.6, 4.75)), s = 1.22, br = out > 0 ? 0 : -1, puffy = 0.10 * hold(t, 2.3, 2.5, 3.0, 3.1), hx = 0.18, hy = 0.60 + 0.09 * cry; const up = pop(t, 2.0, 0.3) * (1 - ramp(t, 3.9, 4.5)); a.foot(2, 0, 0.02 + 0.10 * up, -0.45, Math.min(1, up) * 1.3); a.size(1 + puffy, 1 + puffy + 0.05 * cry).foot(0, x, y, 0, k * s, 0.12 * cry, br < 0 && inn < 1 ? PI : 0); const m = br < 0 && inn < 1 ? -1 : 1; a.foot(1, x + m * hx * s, y + hy * s, 0.02, k * s, 0.75 * cry * m + 0.10 * wave(t, 1.4) + 0.35 * hold(t, 3.12, 3.2, 3.5, 3.55), m < 0 ? PI : 0); void out;
  },
});

// ───────────────────────────────────────────── lamps, brothers, stars
extra('灯', {
  props: [N.crook, Q.lantern, T.moth, T.mothWing, T.mothWing],
  cues: [[0.15, 'boing', { gain: 0.5 }], [0.70, 'hang', { gain: 0.6 }], [1.05, 'light', { gain: 0.8 }], [2.0, 'flutter', { gain: 0.3, pitch: 7 }], [2.90, 'say', { who: 'lantern', gain: 0.5 }], [4.40, 'snuff', { gain: 0.6, pitch: 4 }]],
  fx: [her(1.2, 'hands'), [1.08, (a, m) => m.rays(a.at(0.16, 0.86, 0.1), { size: 0.45, n: 14, color: '#d79b2c' })], [4.42, (a, m) => m.smoke(a.at(0.16, 1.0, 0.1), { size: 0.3, n: 3 })]],
  act(a, t) {
    // A lamp for whoever comes by. It bows, because it was brought up well.
    const k = stay(t, 0.10, 4.62), sw = 0.14 * wave(t, 0.75) + 0.35 * hit(t, 0.72, 1, 1.2, 1.6), bow = hold(t, 2.80, 2.96, 3.2, 3.4); a.foot(0, 0, 0.10, 0, k * 1.38, -0.10 * bow); const lx = 0.17 + 0.05 * bow, ly = 1.04 - 0.05 * bow; a.foot(1, lx, ly, 0.02, pop(t, 0.62) * (1 - ramp(t, 4.6, 4.8)) * 1.15, sw + 0.25 * bow); const f = face(a, t, lx + Math.sin(sw) * 0.21, ly - 0.215, 0.23, 0.32, 1.08, 4.38); f.mouth = 'smile'; f.mw = 0.7; f.lx = -away(a) * 0.7; f.happy = true; if (bow > 0.3) f.eyes(0); f.blink(t, 1.9); f.blink(t, 3.9); const q = t * 3.1; if (t > 1.7 && t < 4.5) flier(a, 2, t, lx + 0.42 * Math.cos(q), ly - 0.2 + 0.22 * Math.sin(q * 1.3), 0.12 + 0.3 * Math.sin(q), 0.85 * pop(t, 1.7, 2) * (1 - ramp(t, 4.4, 4.5)), 0.4 * Math.sin(q), 30);
  },
});
extra('兄', {
  props: [N.runner, N.runner],
  cues: [...[0.15, 0.32, 0.49, 0.66, 0.83].map((s, i) => [s, 'step', { on: 'grass' as const, gain: 0.5, pitch: i % 2 ? 2 : 0 }] as const), [1.40, 'say', { who: 'child', pitch: 10, gain: 0.7 }], [2.05, 'pon', { pitch: 4 }], [2.45, 'say', { who: 'child', pitch: 14, gain: 0.7 }], ...[3.20, 3.37, 3.54, 3.71, 3.88, 4.05, 4.22].map((s, i) => [s, 'step', { on: 'grass' as const, gain: 0.5, pitch: i % 2 ? 2 : 0 }] as const)],
  fx: [her(1.0, 'look'), her(2.5, 'delight'), [2.06, (a, m) => m.sparkle(a.at(0, 0.95, 0.1), { size: 0.4, n: 4, quiet: true })], her(3.6, 'wave')],
  act(a, t) {
    // The big one stops. The small one cannot see anything from down there. Now it can.
    const sd = away(a), inn = ramp(t, 0.04, 0.92), out = ramp(t, 3.1, 4.6), run = (inn > 0 && inn < 1) || (out > 0 && out < 1) ? 1 : 0, x = sd * (mix(1.9, 0, inn) + 2.1 * out), y = 0.07 * Math.abs(Math.sin(t * 18.5)) * run, k = pop(t, 0.02, 1.5) * (1 - ramp(t, 4.45, 4.65)), up = line(t, 1.80, 2.06), crouch = hold(t, 1.55, 1.70, 1.80, 1.86); a.size(1 + 0.1 * crouch, 1 - 0.18 * crouch - 0.08 * hit(t, 2.06, 1)).foot(0, x, y, 0, k * 1.55, 0.05 * Math.sin(t * 18.5) * run, -sd * 0.5 * (1 - out) + sd * 0.8 * out); const kx = x + sd * mix(0.42, 0, up) * (1 + 0.15 * (1 - inn)), ky = up >= 1 ? 0.66 + y * 1.3 + 0.02 * wave(t, 2) : mix(0, 0.66, ramp(up, 0, 0.9)) + 0.35 * toss(up, 0, 1) + (up > 0 ? 0 : 0.12 * Math.abs(Math.sin(t * 16 + 1)) * run + 0.10 * Math.abs(wave(t, 2)) * hold(t, 1.2, 1.25, 1.6, 1.7)); a.foot(1, kx, ky, up > 0 ? 0.02 : 0.12, k * 0.86, 0, -sd * 0.4 * (1 - out) + sd * 0.7 * out);
  },
});
extra('星', {
  props: [P.star(), P.leg, P.leg],
  cues: [[0.10, 'whoosh', { pitch: 8 }], [0.60, 'ding'], [0.90, 'ding', { pitch: 3, gain: 0.7 }], [1.14, 'ding', { pitch: 6, gain: 0.5 }], [1.95, 'boing', { gain: 0.5, pitch: 5 }], [2.40, 'cough', { gain: 0.3, pitch: 7 }], [3.55, 'rin', { pitch: 7 }], [3.60, 'whoosh', { pitch: 10 }], [4.35, 'sparkle', { gain: 0.6 }]],
  fx: [...Array.from({ length: 9 }, (_, i): Fx => [0.12 + i * 0.055, (a, m) => { const u = i / 9, p = a.at(away(a) * mix(3.2, 0.75, u), mix(3.6, 0.2, u), 0); m.bit(false, p[0], p[1], p[2], 0.2, 0.1, 0, { shape: 'gold', kind: 'metal', color: '#e3b653', size: 0.05, pull: 0.6, drag: 1.4, spin: 6, life: 1, from: 1, to: 0 }); }]), her(0.65, 'surprise'), ...[0.60, 0.90, 1.14].map((s, i): Fx => [s, (a, m) => { m.rays(a.ground(away(a) * [0.75, 0.38, 0.12][i], 0.1), { size: 0.35 - i * 0.07, n: 8, spread: 3, color: '#d79b2c' }); m.gold(a.at(away(a) * [0.75, 0.38, 0.12][i], 0.1, 0.1), { size: 0.3, n: 5, quiet: true, floor: a.thing.y }); }]), her(2.6, 'wave'), [3.6, (a, m) => m.puff(a.ground(0, 0.1), { size: 0.35, n: 7, quiet: true })], her(3.9, 'look'), [4.36, (a, m) => m.sparkle(a.at(-away(a) * 0.8, 3.0, 0), { size: 0.7, n: 9, quiet: true })]],
  act(a, t) {
    // Falls down, bounces twice, gets up, looks round to see whether anybody saw. Everybody saw. Goes home.
    const sd = away(a), f0 = line(t, 0.08, 0.60), b1 = line(t, 0.60, 0.90), b2 = line(t, 0.90, 1.14), b3 = line(t, 1.14, 1.30), x = sd * (t < 0.60 ? mix(3.2, 0.75, f0) : t < 0.90 ? mix(0.75, 0.38, b1) : t < 1.14 ? mix(0.38, 0.12, b2) : mix(0.12, 0, b3)), up = ramp(t, 1.92, 2.06), home = fall(t, 3.58, 4.40), sq = hold(t, 3.36, 3.5, 3.54, 3.58), y = (t < 0.60 ? mix(3.6, 0.30, f0) : 0.30 + 0.55 * toss(t, 0.60, 0.90) + 0.28 * toss(t, 0.90, 1.14)) + 0.24 * up - 0.10 * sq + 3.4 * home, turn = t < 1.30 ? -sd * t * 9 : 0, lie = hold(t, 1.16, 1.3, 1.85, 1.98); a.size(1 + 0.12 * sq, 1 - 0.2 * sq + 0.25 * bump(t, 3.56, 4.1)).foot(0, x - sd * 0.8 * home, y - 0.17 * lie, 0.05 + 0.1 * lie, 1.0 * pop(t, 0.05, 2) * (1 - ramp(t, 4.3, 4.42)), turn + 0.10 * wave(t, 1.1) * up * (1 - home), 0, -1.15 * lie); for (const d of [-1, 1]) if (up > 0.05 && home < 0.3) a.foot(d < 0 ? 1 : 2, x + d * 0.12, y - 0.20, 0.05, 0.25 * up * (1 - ramp(t, 3.58, 3.7)), 0.05 * d); const f = face(a, t, x - sd * 0.8 * home, y - 0.02, 0.14, 0.42, 1.95, 4.20); f.lx = -sd * hold(t, 2.2, 2.3, 2.7, 2.8) + sd * hold(t, 2.85, 2.95, 3.2, 3.3); f.ly = 1.1 * ramp(t, 3.35, 3.45); f.mouth = t < 2.8 ? 'flat' : t < 3.4 ? 'wavy' : 'smile'; f.blush = hold(t, 2.3, 2.6, 4, 4.2); f.mw = 0.7;
  },
});

// ───────────────────────────────────────────── the five trees
extra('椛', {
  props: [P.tree, R.mapleLeaf('#cf4c28'), R.mapleLeaf('#e67c35'), R.mapleLeaf('#b93a22'), R.mapleLeaf('#e5ae41'), R.mapleLeaf('#dd612f'), R.mapleLeaf('#cf4c28'), R.mapleLeaf('#e67c35'), R.mapleLeaf('#b93a22')],
  cues: [[0.10, 'grow', { gain: 0.8 }], [0.70, 'leaf'], [1.6, 'whoosh', { gain: 0.6, pitch: 3 }], [1.8, 'flutter', { gain: 0.6 }], [3.2, 'leaf', { gain: 0.7, pitch: 3 }]],
  fx: [her(1.0, 'look'), [1.65, (a, m) => m.leaves(a.at(0, 1.2, 0), { size: 0.9, n: 16, quiet: true, floor: a.thing.y })], her(2.2, 'around'), [2.4, (a, m) => m.leaves(a.at(-away(a) * 1.2, 1.5, 0.1), { size: 0.9, n: 14, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // Tree and flower: in autumn the leaves are the flowers. They come round once so that she can see all of them.
    const k = pop(t, 0.08, 0.6) * (1 - ramp(t, 4.5, 4.8)); a.foot(0, 0, 0, 0, k * 1.55, 0.05 * wave(t, 0.6) + 0.06 * hold(t, 1.6, 1.7, 2.0, 2.3)); for (let i = 0; i < 8; i++) { const u = line(t, 1.60 + i * 0.07, 4.4 + i * 0.06), q = u * 13 + i * 0.75, r = 0.30 + 1.15 * Math.sin(u * PI), cx = -away(a) * 1.0 * Math.sin(u * PI); if (u > 0 && u < 1) a.foot(1 + i, cx + Math.cos(q) * r, mix(1.25, 0.10, u) + 0.25 * Math.sin(u * PI * 2) + 0.07 * Math.sin(q * 2), Math.sin(q) * r * 0.75, 0.42 * pop(u, 0, 7) * (1 - ramp(u, 0.92, 1)), q * 1.3, q * 0.6, 0.5); }
  },
});
extra('椿', {
  props: [N.bush, R.camellia, R.camellia, R.camellia, R.camellia],
  cues: [[0.10, 'grow', { gain: 0.7 }], [0.62, 'pon', { pitch: 2 }], [0.80, 'pon', { pitch: 4 }], [0.98, 'pon', { pitch: 7 }], [1.16, 'pon', { pitch: 9 }], [2.12, 'thud', { gain: 0.5, pitch: 7 }], [2.95, 'thud', { gain: 0.5, pitch: 9 }], [3.45, 'thud', { gain: 0.5, pitch: 6 }], [4.36, 'thud', { gain: 0.5, pitch: 8 }]],
  fx: [her(1.3, 'delight'), ...[2.12, 2.95, 3.45, 4.36].map((s, i): Fx => [s, (a, m) => m.dust(a.ground([-0.36, 0.30, 0.02, 0.42][i], 0.55), 'ground', { size: 0.10, n: 2 })]), her(2.3, 'sad')],
  act(a, t) {
    // Poto. … Poto. Poto. Nobody touched it. … Poto.
    const k = stay(t, 0.08, 4.68); a.foot(0, 0, 0, 0, k * 1.05, 0.02 * wave(t, 0.6)); ([[-0.28, 0.52, 1.92], [0.30, 0.56, 2.75], [0.02, 0.74, 3.25], [0.36, 0.30, 4.18]] as const).forEach(([x, y, d], i) => { const u = fall(t, d, d + 0.20), gx = [-0.36, 0.30, 0.02, 0.42][i]; a.foot(1 + i, mix(x, gx, u), mix(y, 0.08, u) + 0.06 * toss(t, d + 0.20, d + 0.30), mix(0.30, 0.55, u), pop(t, 0.60 + i * 0.18) * 0.72 * (1 - ramp(t, 4.66, 4.84)), [0.3, -0.4, 0.1, -0.2][i] + 0.4 * u, 0, -1.15 * u); });
  },
});
extra('榎', {
  props: [R.crownTree, N.bench, N.milestone, P.lodger, Q.strawHat, P.bird, P.wing],
  cues: [[0.10, 'grow', { gain: 0.9, pitch: -4 }], [0.35, 'leaf'], [1.05, 'land', { on: 'wood', gain: 0.6 }], [1.55, 'say', { who: 'child', pitch: 4, gain: 0.4 }], [2.60, 'leaf', { gain: 0.5 }], [3.10, 'snore', { gain: 0.5, pitch: 5 }]],
  fx: [her(0.9, 'look'), [1.1, (a, m) => m.leaves(a.at(0, 1.4, 0), { size: 0.8, n: 5, green: true, quiet: true, floor: a.thing.y })], her(2.0, 'breath'), [3.15, (a) => a.sign('休', 0.10, -0.42, { size: 0.18, up: 0.35, right: 0.2, life: 1.2 })]],
  act(a, t) {
    // Every few miles they planted one, so that whoever walked could sit down. Somebody is sitting already. There is room for two.
    const k = stay(t, 0.08, 4.66); a.size(1, 1.35).foot(0, 0, 0, -0.15, k * 1.72, 0.018 * wave(t, 0.45)); a.foot(1, -0.06, 0, 0.30, pop(t, 0.95) * (1 - ramp(t, 4.6, 4.8)) * 1.05); a.foot(2, 0.58, 0, 0.18, pop(t, 0.70) * (1 - ramp(t, 4.6, 4.8)) * 1.0, -0.05); const l = pop(t, 1.30) * (1 - ramp(t, 4.5, 4.7)), sl = ramp(t, 2.6, 3.0), br = 0.02 * wave(t, 0.6); a.foot(3, 0.10, 0.27 + 0.145, 0.32, l * 1.0, -0.25 * sl + br, -away(a) * 0.4 * (1 - sl)); a.foot(4, 0.10 + 0.04 * sl, 0.27 + 0.27 - 0.05 * sl, 0.32, l * 0.34, -0.25 * sl + br - 0.12 * sl);
  },
});
extra('楸', {
  props: [N.bush, R.pods, R.pods, P.bird, P.wing],
  cues: [[0.10, 'grow', { gain: 0.7 }], ...[1.00, 1.18, 1.30, 1.55, 1.73, 1.85, 2.30, 2.48, 2.60, 2.85, 3.03, 3.15].map((s, i) => [s, 'coin', { gain: 0.3, pitch: i % 3 === 2 ? -4 : -7 }] as const), [2.10, 'drum', { gain: 0.5, pitch: 5 }], [3.40, 'drum', { gain: 0.6, pitch: 5 }], [3.55, 'rin', { gain: 0.5, pitch: 7 }]],
  fx: [her(1.6, 'delight'), ...[1.30, 1.85, 2.60, 3.15].map((s, i): Fx => [s, (a, m) => m.note(a.at((i % 2 ? 0.5 : -0.5), 1.05, 0.2), i + 1, { size: 0.15, quiet: true })]), [3.42, (a, m) => { m.leaves(a.at(0, 0.8, 0.1), { size: 0.8, n: 10, quiet: true, floor: a.thing.y }); m.rays(a.at(0, 0.6, 0.2), { size: 0.75, n: 13 }); }]],
  act(a, t) {
    // The bush with the long pods has been practising all summer. This is the concert.
    const k = stay(t, 0.08, 4.62), beat = [1.00, 1.18, 1.30, 1.55, 1.73, 1.85, 2.30, 2.48, 2.60, 2.85, 3.03, 3.15]; let sh = 0; beat.forEach((s, i) => { sh += (i % 2 ? 1 : -1) * hold(t, s - 0.07, s, s + 0.02, s + 0.10); }); const bow = hold(t, 3.62, 3.80, 4.05, 4.25); a.size(1 + 0.05 * Math.abs(sh), 1 - 0.06 * Math.abs(sh)).foot(0, 0.03 * sh, 0, 0, k * 1.08, 0.13 * sh, 0, 0.35 * bow); a.foot(1, 0.05 * sh, 0.52, 0.34, pop(t, 0.40) * (1 - ramp(t, 4.5, 4.7)) * 0.95, 0.38 * sh, 0, 0.25 * bow); a.foot(2, 0.05 * sh, 0.74, 0.22, pop(t, 0.52) * (1 - ramp(t, 4.5, 4.7)) * 0.72, -0.34 * sh, 0, 0.25 * bow); const f = face(a, t, 0.03 * sh, 0.36 - 0.1 * bow, 0.44, 0.50, 0.70, 4.40); f.mouth = t > 0.95 && t < 3.3 ? 'smile' : t < 3.6 && t > 3.3 ? 'big' : 'smile'; f.mw = 0.9; f.mh = t > 3.3 && t < 3.6 ? 0.5 : 1; f.blush = 0.8; f.brows = 1; f.up = 0.3 + 0.5 * Math.abs(sh); if ((t > 0.95 && t < 3.3) || bow > 0.2) { f.eyes(0); f.happy = true; } f.roll = 0.13 * sh;
  },
});
extra('柊', {
  props: [N.bush, R.holly, R.holly, R.holly, N.oni],
  cues: [[0.10, 'grow', { gain: 0.7 }], ...[1.00, 1.30, 1.60, 1.90].map((s) => [s, 'step', { on: 'grass' as const, gain: 0.35 }] as const), [2.40, 'tick', { pitch: 9 }], [2.42, 'say', { who: 'gate', pitch: 13, gain: 0.8 }], ...[2.95, 3.08, 3.21, 3.34, 3.47, 3.60].map((s) => [s, 'step', { on: 'grass' as const, gain: 0.6, pitch: 4 }] as const), [3.95, 'rin', { gain: 0.5, pitch: 9 }]],
  fx: [her(1.4, 'peek'), [2.42, (a, m) => m.rays(a.at(-away(a) * 0.02, 0.45, 0.5), { size: 0.4, n: 10 })], fox(1.5, 'listen'), her(2.6, 'surprise'), [2.98, (a, m) => m.dust(a.ground(away(a) * 0.6, 0.4), 'ground', { size: 0.2, n: 5 })], [3.96, (a, m) => m.sparkle(a.at(0, 0.7, 0.3), { size: 0.5, n: 5, quiet: true })]],
  act(a, t) {
    // A demon on tiptoe, with plans. Holly has thorns on every leaf and a very good reputation.
    const sd = away(a), k = stay(t, 0.08, 4.66); a.foot(0, 0, 0, -0.05, k * 1.0, 0.05 * hit(t, 2.42, 1)); [[-0.20, 0.50, 0.30], [0.22, 0.56, 0.26], [0.0, 0.30, 0.38]].forEach(([x, y, z], i) => a.foot(1 + i, x, y, z, pop(t, 0.42 + i * 0.1) * (1 - ramp(t, 4.6, 4.8)) * 0.72, [0.3, -0.3, 0.05][i])); const st = Math.floor(line(t, 0.85, 2.05) * 4 + 0.0001) / 4, part = (line(t, 0.85, 2.05) * 4) % 1, sneak = Math.min(1, st + 0.25 * ramp(part, 0.3, 0.8)), run = fall(t, 2.90, 3.85), hop = toss(t, 2.42, 2.72), x = sd * (mix(1.75, 0.46, sneak) + 2.6 * run), y = 0.04 * Math.sin(part * PI) * (sneak < 1 ? 1 : 0) + 0.55 * hop + 0.10 * Math.abs(Math.sin(t * 24)) * (run > 0 ? 1 : 0), reach = hold(t, 2.15, 2.38, 2.42, 2.46); a.size(1 - 0.05 * hop, 1 + 0.14 * hop).foot(4, x - sd * 0.10 * reach, y, 0.30, 1.12 * pop(t, 0.70) * (1 - ramp(t, 3.7, 3.85)), sd * (0.14 * Math.sin(part * PI) * (sneak < 1 ? 1 : 0) + 0.20 * reach) + 0.15 * shake(t, 9) * hold(t, 2.42, 2.45, 2.85, 2.95), run > 0 ? sd * 1.0 : -sd * 0.7);
  },
});

// ───────────────────────────────────────────── the road to the top
extra('天', {
  props: [P.cloud, T.string, N.present, T.shaft],
  cues: [[0.15, 'light', { gain: 0.6 }], [0.25, 'rin', { gain: 0.5, pitch: 5 }], [1.0, 'lever', { gain: 0.35, pitch: 6 }], [1.35, 'lever', { gain: 0.35, pitch: 6 }], [1.70, 'lever', { gain: 0.35, pitch: 6 }], [2.45, 'unhang', { gain: 0.6 }], [2.62, 'land', { on: 'grass' }], [3.05, 'lever', { gain: 0.3, pitch: 9 }], [4.0, 'rin', { gain: 0.4, pitch: 9 }]],
  fx: [her(0.8, 'look'), [0.4, (a, m) => m.gold(a.at(0, 1.9, 0), { size: 0.5, n: 7, quiet: true, floor: a.thing.y })], her(1.9, 'reach'), [2.62, (a, m) => m.sparkle(a.at(0, 0.15, 0.1), { size: 0.4, n: 6, quiet: true })], her(2.9, 'delight'), her(3.8, 'wave')],
  act(a, t) {
    // Heaven is one storey above. Now and then they let something down on a string. Today: a mandarin.
    const k = pop(t, 0.10, 0.7) * (1 - ramp(t, 4.55, 4.85)), y = 2.15 + 0.03 * wave(t, 0.5) + 0.5 * ramp(t, 4.3, 4.85); a.foot(0, 0, y, 0, k * 1.15); const L = mix(0.05, 1.86, Math.floor(line(t, 0.8, 2.3) * 5 + 0.999 * ramp((line(t, 0.8, 2.3) * 5) % 1, 0, 0.7)) / 5 * (t < 2.3 ? 1 : 0) + (t >= 2.3 ? 1 : 0)) * (1 - ramp(t, 3.0, 4.0)), sw = 0.07 * wave(t, 0.8) * (1 - ramp(t, 2.3, 2.5)), let_ = fall(t, 2.45, 2.62), yb = y - 0.10; if (L > 0.03 && t > 0.7) { a.size(1, -L * Math.cos(sw)).foot(1, 0, yb, 0.04, 1, sw); } const tx = Math.sin(sw) * L, ty = yb - Math.cos(sw) * L; a.foot(2, t < 2.45 ? tx : 0, t < 2.45 ? ty : mix(yb - 1.86, 0.215, let_) + 0.05 * toss(t, 2.62, 2.76), 0.05, pop(t, 0.72) * (1 - ramp(t, 4.6, 4.8)) * 1.05, t < 2.45 ? sw : 0.1); void T.shaft;
  },
});
extra('峠', {
  props: [P.peak(1, 0.75), P.peak(2, 0.8), T.kid, N.teaHouse, R.hiker],
  cues: [[0.10, 'grow', { gain: 0.8 }], ...[1.00, 1.20, 1.40, 1.60, 1.80, 2.00].map((s) => [s, 'step', { on: 'grass' as const, gain: 0.35, pitch: 9 }] as const), [2.45, 'rin', { gain: 0.5, pitch: 7 }], [2.75, 'plip', { gain: 0.35, pitch: 3 }], ...[3.40, 3.52, 3.64, 3.76, 3.88].map((s) => [s, 'step', { on: 'grass' as const, gain: 0.35, pitch: 11 }] as const)],
  fx: [her(0.7, 'look'), her(1.9, 'peek'), [2.5, (a, m) => m.smoke(a.at(0.02, 0.86, 0.1), { size: 0.12, n: 2 })], her(3.2, 'wave')],
  act(a, t) {
    // Up, down, and between them a tea house. Somebody small with a red scarf is just getting there. She waves. So does she.
    const k = stay(t, 0.08, 4.62), s = 1.05; a.size(1.25, 0.86).foot(0, -0.48, 0, -0.08, k * s); a.size(1.2, 0.80).foot(1, 0.50, 0, -0.10, k * s); a.size(1.0, 0.5).foot(2, 0, 0, 0, 0); a.foot(3, 0.0, 0.40, 0.10, pop(t, 0.70) * (1 - ramp(t, 4.5, 4.7)) * 0.80); const way = (u: number): [number, number] => u < 1 ? [mix(-0.95, -0.14, u), mix(0.02, 0.43, u * u * (3 - 2 * u))] : [mix(0.14, 1.0, u - 1), mix(0.43, 0.02, (u - 1) * (u - 1))]; const st = line(t, 0.90, 2.15) * 6, up = (Math.floor(st) + ramp(st % 1, 0.1, 0.8)) / 6, dn = ramp(t, 3.30, 3.98), rest = t > 2.2 && t < 3.3, [x, y] = way(dn > 0 ? 1 + dn : Math.min(0.999, up)); a.foot(4, rest ? -0.13 : x, y + 0.03 * Math.abs(Math.sin(st * PI)) + (dn > 0 && dn < 1 ? 0.03 * Math.abs(Math.sin(dn * PI * 5)) : 0) + (rest ? 0.05 * Math.abs(wave(t, 2.2)) * hold(t, 2.8, 2.9, 3.15, 3.25) : 0), 0.30, 0.95 * pop(t, 0.75) * (1 - ramp(t, 3.92, 4.05)), dn > 0 ? -0.2 : 0, dn > 0 ? 0 : rest ? 0.5 : 0);
  },
});
extra('旦', {
  props: [T.horizon, T.disk(0.42, '#df6138'), Q.brush],
  cues: [[0.10, 'brushdown'], [0.85, 'brushup'], [1.10, 'light', { gain: 0.8 }], [2.30, 'clap'], [2.62, 'clap'], [3.00, 'rin', { gain: 0.6, pitch: -3 }]],
  fx: [her(0.5, 'look'), [1.9, (a, m) => m.rays(a.at(0, 0.98, -0.1), { size: 0.62, n: 15, spread: 3.2, color: '#d79b2c' })], her(2.20, 'bow'), [2.9, (a, m) => m.rays(a.at(0, 0.98, -0.1), { size: 0.72, n: 15, spread: 3.2, color: '#d79b2c' })]],
  act(a, t) {
    // An unseen brush draws a line in the air. The sun knows what that is for.
    const w = ramp(t, 0.10, 0.82), off = 1 - ramp(t, 4.4, 4.7); a.size(w, 1).foot(0, mix(-0.92, 0, w), 0.70, 0.05, w > 0.01 ? off * 1.0 : 0); a.foot(2, mix(-0.92, 0.95, w), 0.71 + 0.35 * ramp(t, 0.84, 1.05), 0.10, pop(t, 0.02, 2) * (1 - ramp(t, 0.95, 1.1)) * 0.62, -0.30); const up = pop(t, 1.05, 0.22) * (1 - ramp(t, 3.9, 4.4)); if (up > 0.02) a.foot(1, 0, 0.36 + 0.72 * Math.min(1.03, up), -0.12, 1.0 * Math.min(1, up * 3)); 
  },
});
extra('嵐', {
  props: [R.umbrella, Q.strawHat, P.leaf(0.3, 0.44, '#cf4c28'), P.leaf(0.3, 0.44, '#e5ae41'), P.leaf(0.3, 0.44, '#9bb062'), P.leaf(0.3, 0.44, '#e67c35'), R.fishy],
  cues: [[0.10, 'whoosh', { pitch: -4 }], [0.70, 'whoosh', { pitch: 0 }], [1.35, 'whoosh', { pitch: 3 }], [2.00, 'whoosh', { pitch: 5 }], [2.60, 'whoosh', { pitch: 2, gain: 0.7 }], [3.40, 'hush', { gain: 0.6 }], [3.92, 'thud', { gain: 0.3, pitch: 9 }], [4.12, 'plip', { gain: 0.6 }]],
  fx: [her(0.4, 'stumble'), ...Array.from({ length: 22 }, (_, i): Fx => [0.12 + i * 0.13, (a, m) => { const q = m.rnd() * 6.28, r = 0.5 + 0.7 * m.rnd(), v = 5.5, x = Math.cos(q) * r, z = Math.sin(q) * r * 0.8, y = 0.15 + 1.5 * m.rnd(), p = a.at(x, y, z), c = a.app.cam.right, vx = -Math.sin(q) * v, vz = Math.cos(q) * v; m.mark('streak', p[0], p[1], p[2], c.x * vx - c.z * vz, 0.4, c.z * vx + c.x * vz, { size: 0.12 + 0.05 * m.rnd(), stretch: 3, lie: 'flight', life: 0.34, alpha: 0.65, from: 0.8 }); }]), her(3.0, 'tug'), her(4.2, 'surprise')],
  act(a, t) {
    // A storm of her own size. It has already been to a market, a field and a pond.
    const g = ramp(t, 0.05, 0.5) * (1 - ramp(t, 3.1, 3.5)); const orbit = (i: number, r: number, h: number, sp: number, ph: number, s: number, end: number): void => { const u = line(t, 3.25 + ph * 0.05, end), q = t * sp + ph * 1.7, y = mix(h + 0.18 * Math.sin(t * 4 + ph), 0.06, fall(u, 0, 1)), rr = r * (0.4 + 0.6 * ramp(t, 0.05, 0.6)); a.foot(i, Math.cos(q) * rr, y, Math.sin(q) * rr * 0.8, s * pop(t, 0.05 + ph * 0.06) * (1 - ramp(t, 4.6, 4.8)), u >= 1 ? 0.4 : t * 7 + ph, u >= 1 ? 0 : t * 4, u >= 1 ? 1.3 : t * 3); }; orbit(0, 0.62, 1.35, 7.5, 0, 0.85, 3.92); orbit(1, 0.85, 0.85, 8.2, 2, 0.55, 3.75); for (let i = 0; i < 4; i++) orbit(2 + i, 0.75 + 0.12 * i, 0.35 + 0.38 * i, 8.8 - i * 0.5, 1 + i * 1.1, 0.72, 3.9 + 0.1 * i); orbit(6, 0.45, 0.65, 9.5, 5, 0.95, 4.12); void g;
  },
});
extra('凩', {
  props: [T.bareTwig, P.leaf(0.24, 0.34, '#cf4c28'), T.kid],
  cues: [[0.10, 'grow', { gain: 0.6 }], [0.80, 'whoosh', { gain: 0.8 }], [1.70, 'whoosh', { gain: 1, pitch: 3 }], [2.70, 'hush', { gain: 0.5 }], [3.45, 'tick', { gain: 0.7 }], [4.30, 'leaf', { gain: 0.5 }]],
  fx: [...wind(0.75, 2.5), her(1.2, 'shiver'), her(2.8, 'breath'), her(3.6, 'sad')],
  act(a, t) {
    // The first cold wind has a name of its own, and only one job. It gives up. It does not know how close it was.
    const k = stay(t, 0.08, 4.70), g = hold(t, 0.72, 0.95, 2.35, 2.65), s = 1.75, bend = -0.36 * g + 0.05 * shake(t, 6) * g + 0.02 * wave(t, 0.5); a.foot(0, 0, 0, 0, k * s, bend); const lx = 0.17 * s, ly = 0.62 * s, c = Math.cos(bend), n = Math.sin(bend), d = line(t, 3.45, 4.35); a.foot(1, lx * c - ly * n + 0.28 * Math.sin(d * 9) * (d > 0 ? 1 : 0) + 0.10 * d, mix(lx * n + ly * c, 0.05, d * d * 0.4 + d * 0.6), 0.10 + 0.2 * d, k * 1.35 * pop(t, 0.45), g > 0.02 ? -1.7 + 0.35 * shake(t, 11) * g - 0.7 * (1 - g) : -2.4 + Math.sin(d * 9) * 0.9 * (d > 0 ? 1 : 0) + 0.06 * wave(t, 0.7) + 1.2 * d);
  },
});
extra('凪', {
  props: [R.sea, N.dragonfly, N.dragonWing, N.dragonWing, N.dragonWing],
  cues: [[0.08, 'hush'], [2.55, 'plip', { gain: 0.35 }], [4.10, 'windtest', { gain: 0.3, pitch: 6 }]],
  fx: [[0.05, (_a, m) => m.hush(4.2)], her(1.2, 'breath'), [2.55, (a, m) => m.ring(a.ground(0.15, 0.25), { size: 0.45, quiet: true })], fox(1.0, 'listen')],
  act(a, t) {
    // The wind stops. For five seconds the whole mountain is as flat as a plate. A dragonfly stands in the air and thinks nothing at all.
    const k = ramp(t, 0.06, 0.6) * (1 - ramp(t, 4.3, 4.75)); a.size(1.35 * k, 1, 1.05 * k).foot(0, 0, 0.005, 0.1, k > 0.02 ? 1 : 0); const inn = ramp(t, 0.9, 1.25), dip = bump(t, 2.35, 2.75), go = fall(t, 3.95, 4.35), x = mix(1.6, 0.15, inn) - 1.9 * go * away(a), y = 0.62 - 0.50 * dip + 0.8 * go + 0.008 * wave(t, 2), s = 1.45 * pop(t, 0.88, 2) * (1 - ramp(t, 4.25, 4.36)), b = 0.25 * Math.sin(t * 90); a.foot(1, x, y, 0.2, s, 0.12 - 0.3 * dip); a.foot(2, x + 0.05 * s, y + 0.02, 0.18, s, 0.35 + b, 0, -0.5); a.foot(3, x + 0.02 * s, y + 0.02, 0.18, s, 0.10 + b, 0, -0.5); a.foot(4, x + 0.04 * s, y, 0.24, s * 0.9, -0.15 - b, 0, 0.9);
  },
});
extra('凧', {
  props: [R.kite, T.string, T.string, N.runner],
  cues: [[0.10, 'step', { on: 'grass', pitch: 4 }], [0.28, 'step', { on: 'grass', pitch: 4 }], [0.46, 'step', { on: 'grass', pitch: 4 }], [0.60, 'flutter', { gain: 0.8 }], [1.60, 'whoosh', { gain: 0.6, pitch: 4 }], [2.60, 'whoosh', { gain: 0.6, pitch: 6 }], [3.40, 'boing', { gain: 0.6, pitch: 5 }], [3.62, 'flutter', { gain: 0.6, pitch: 4 }]],
  fx: [...wind(0.5, 3.4, 1, 0.28), her(1.2, 'look'), her(3.6, 'surprise'), her(4.2, 'wave')],
  act(a, t) {
    // You think you hold a kite. Then there is a little more wind.
    const sd = away(a), k = pop(t, 0.04, 1.4), lift = fall(t, 3.30, 4.75), x0 = sd * (0.35 * (1 - ramp(t, 0.05, 0.6)) - 0.10) + sd * 1.4 * lift, y0 = 0.08 * Math.abs(Math.sin(t * 17)) * (t < 0.6 ? 1 : 0) + 2.3 * lift + 0.05 * hold(t, 2.4, 2.6, 3.2, 3.3) * Math.abs(wave(t, 2)), up = ramp(t, 0.35, 1.3), q = t * 2.6, kx = x0 + sd * 0.55 + 0.42 * Math.sin(q) * up, ky = y0 + mix(0.45, 1.85, up) + 0.20 * Math.sin(q * 2) * up, en = 1 - ramp(t, 4.55, 4.75); a.foot(3, x0, y0, 0, k * 1.25 * en, sd * -0.12 * lift, sd * 0.4); a.foot(0, kx, ky, 0.02, k * 0.92 * en, -0.35 * Math.cos(q) * up); const hx = x0 + sd * 0.10, hy = y0 + 0.36, dx = kx - hx, dy = ky - 0.05 - hy, L = Math.hypot(dx, dy); a.size(1, L).foot(1, hx, hy, 0.05, en > 0.05 ? k : 0, Math.atan2(-dx, dy)); void T.string;
  },
});
extra('思', {
  props: [N.smallField, P.stem, P.leaf(0.2, 0.32, '#74b088'), P.leaf(0.2, 0.32, '#74b088'), front(R.heart)],
  cues: [[0.10, 'thud', { gain: 0.4, pitch: 3 }], [0.60, 'grow', { gain: 0.7 }], [1.00, 'pon', { gain: 0.4, pitch: 6 }], [1.50, 'pon', { gain: 0.6, pitch: 9 }], ...[2.10, 2.23, 2.80, 2.93, 3.50, 3.63].map((s, i) => [s, 'drum', { gain: i % 2 ? 0.25 : 0.4, pitch: i % 2 ? 3 : 6 }] as const), [4.42, 'sink', { gain: 0.4, pitch: 6 }]],
  fx: [her(1.2, 'look'), her(2.3, 'shy'), ...[2.10, 2.80, 3.50].map((s): Fx => [s, (a, m) => m.sparkle(a.at(0, 1.02, 0.2), { size: 0.42, n: 4, quiet: true })])],
  act(a, t) {
    // A field, and under it a heart: to think of somebody. This is what grows there.
    const k = stay(t, 0.08, 4.70), g = ramp(t, 0.55, 1.45) * (1 - ramp(t, 4.35, 4.62)), sw = 0.05 * wave(t, 0.6), b = [2.10, 2.80, 3.50].reduce((s, x) => s + hit(t, x, 1, 3, 9) + 0.6 * hit(t, x + 0.13, 1, 3, 10), 0); a.foot(0, 0, 0, 0, k * 0.92); if (g > 0.02) { a.size(1, g).foot(1, 0, 0.07, 0.05, 1.2, sw * 0.6); for (const d of [-1, 1]) a.foot(d < 0 ? 2 : 3, 0.02, 0.07 + 0.38 * g, 0.06, pop(t, 0.98 + (d > 0 ? 0.12 : 0)) * g * 0.95, -d * (1.05 + sw)); a.foot(4, 0.02 - 0.75 * Math.sin(sw), 0.07 + 0.80 * g + 0.12, 0.08, pop(t, 1.48) * g * (0.88 + 0.12 * b), sw, -away(a) * 0.5 * ramp(t, 1.9, 2.1)); }
  },
});
void dice; void gone; void plop; void Q;
