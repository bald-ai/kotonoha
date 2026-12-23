/**
 * The joins nobody needs (Act I): for five seconds something happens beside her, wherever she is. It arrives, it has one small idea, it leaves by itself.
 * Same stage as the word gags, but the "thing" is a spot on the ground 1.5 m from her; a.v[15] says on which side of her (1 = right).
 */
import { bump, dice, fall, gone, hit, hold, line, mix, plop, pop, ramp, shake, toss, wave } from '../curves';
import type { Prop, PropUse } from '../cast';
import type { Magic } from '../magic';
import * as P from '../props';
import * as Q from '../props2';
import * as R from '../props3';
import * as T from '../props4';
import * as N from '../props5';
import { extra } from '../registry';
import type { Act } from '../act';

const PI = Math.PI;
export const front = (p: Prop): PropUse => ({ p, front: true });
/** Away from her: 1 = to the right. */
export const away = (a: Act): number => (a.v[15] < 0 ? -1 : 1);
/** She reacts at a moment; the fox does, too, if it is here. */
export const her = (at: number, act: string) => [at, (a: Act) => a.hers(act)] as const;
export const fox = (at: number, act: string) => [at, (a: Act) => a.foxes(act)] as const;
/** In at a, out at b. */
export const stay = (t: number, a: number, b: number): number => pop(t, a, 0.8) * (1 - ramp(t, b, b + 0.24));
/** A face on something at (x, y, z), in units of the joke. */
export const face = (a: Act, t: number, x: number, y: number, z: number, s: number, from: number, to: number): Act['face'] => { const f = a.face, S = a.S; f.on = pop(t, from) * (1 - ramp(t, to, to + 0.12)); f.x = x * S; f.y = y * S; f.z = z * S; f.s = s * S; return f; };
const bird = (a: Act, i: number, x: number, y: number, z: number, s: number, flap: number, back: boolean, rz = 0): void => { a.foot(i, x, y, z, s, rz, back ? PI : 0); a.foot(i + 1, x, y + 0.05 * s, z, s, rz + flap, back ? PI : 0); };

// ───────────────────────────────────────────── stones and peaks
extra('岩', {
  props: [N.boulder, P.leg, P.leg],
  cues: [[0.30, 'whoosh', { pitch: -7 }], [0.95, 'lever', { gain: 0.5, pitch: -3 }], [1.72, 'thud', { gain: 0.45 }], [2.12, 'say', { who: 'gate', pitch: -2, gain: 0.45 }], [3.50, 'boing', { gain: 0.5, pitch: -3 }], ...[3.80, 3.98, 4.16, 4.34, 4.52, 4.70].map((s) => [s, 'step', { on: 'grass' as const, gain: 0.5 }] as const)],
  fx: [her(0.55, 'surprise'), [1.72, (a, m) => { for (const x of [-0.5, 0.5]) m.dust(a.ground(x, 0.35), 'ground', { size: 0.22, n: 3 }); }], her(2.6, 'nod'), [4.86, (a, m) => m.puff(a.ground(away(a) * 1.75), { size: 0.4, n: 7, quiet: true })]],
  act(a, t) {
    // It falls like a boulder. At the last moment it remembers its manners.
    const sd = away(a), h = t < 0.95 ? 0.40 + 7.5 * (1 - fall(t, 0.15, 0.95)) : 0.40 * (1 - ramp(t, 1.30, 1.72)) - 0.10 * hit(t, 0.95, 1, 2, 5), up = 0.30 * pop(t, 3.50, 0.8) * (t > 3.4 ? 1 : 0), w = line(t, 3.74, 4.86), st = Math.abs(Math.sin(w * PI * 6)), x = sd * 1.75 * w, y = Math.max(0, h) + up + 0.05 * st * (w > 0 ? 1 : 0), bow = 0.34 * hold(t, 2.02, 2.2, 2.5, 2.72), k = 1 - ramp(t, 4.76, 4.90), tip = 0.10 * Math.sin(w * PI * 6) * (w > 0 ? 1 : 0); if (t > 0.12) a.size(1 + 0.05 * hit(t, 1.72, 1), 1 - 0.07 * hit(t, 1.72, 1)).foot(0, x, y, 0, k, tip, 0, bow);
    if (t > 3.46) for (const d of [-1, 1]) { const q = Math.sin(w * PI * 6 + (d > 0 ? PI : 0)) * (w > 0 && w < 1 ? 1 : 0); a.foot(d < 0 ? 1 : 2, x + d * 0.17, y + 0.05, 0.05, 0.36 * k * Math.min(1, up * 4), 0.7 * q * sd); }
    const f = face(a, t, x - 0.04, y + 0.40 - 0.10 * bow, 0.46, 0.66, 1.10, 4.72); f.brows = 1; f.up = 0.7 * hold(t, 1.0, 1.1, 1.6, 1.8); f.lx = -sd * hold(t, 1.75, 1.85, 3.5, 3.7) + sd * ramp(t, 3.7, 3.8); f.mouth = t < 1.7 ? 'wavy' : 'smile'; f.mw = 0.8; f.blush = 0.6 * hold(t, 2.1, 2.3, 3.4, 3.6); f.sweat = hold(t, 1.1, 1.2, 1.7, 1.8); f.roll = tip; if (bow > 0.1 || (t > 2.72 && t < 3.40)) { f.eyes(0); f.happy = t > 2.72; }
  },
});
extra('炎', {
  props: [N.logs, P.flame, P.flame, P.flame, N.roast, N.roast],
  cues: [[0.12, 'land', { on: 'wood' }], [0.52, 'fire'], [1.5, 'fire', { gain: 0.6, pitch: -2 }], [2.6, 'fire', { gain: 0.6 }], [3.6, 'fire', { gain: 0.5, pitch: -3 }], [4.52, 'snuff', { pitch: -4 }]],
  fx: [[0.54, (a, m) => m.gold(a.at(0, 0.5, 0), { size: 0.4, n: 7, quiet: true, floor: a.thing.y })], her(1.0, 'warm'), ...[1.2, 1.8, 2.4, 3.0, 3.6, 4.1].map((s) => [s, (a: Act, m: Magic) => { for (let i = 0; i < 2; i++) { const p = a.at((m.rnd() - 0.5) * 0.3, 0.7 + 0.2 * m.rnd(), 0.05); m.bit(false, p[0], p[1], p[2], (m.rnd() - 0.5) * 0.6, 1.1 + m.rnd(), 0, { shape: 'gold', kind: 'metal', color: i ? '#ff9e45' : '#e3b653', size: 0.026, pull: -0.3, drag: 0.8, spin: 6, flutter: 0.12, life: 1.1, from: 1, to: 0 }); } }] as const), [4.52, (a, m) => m.smoke(a.at(0, 0.35, 0), { size: 0.5, n: 5 })]],
  act(a, t) {
    // Two fires make a blaze. She may as well be warm. Somebody has thought of supper.
    const k = pop(t, 0.10) * (1 - ramp(t, 4.76, 4.96)), on = pop(t, 0.50, 0.7) * (1 - ramp(t, 4.40, 4.54)); a.foot(0, 0, 0.18 * (1 - Math.min(1, k)), 0, k); for (let i = 0; i < 3; i++) { const w = 1 + 0.16 * wave(t, 3.4, i * 0.37) + 0.07 * wave(t, 7.7, i * 0.21); a.size(1.12 / w, w).foot(1 + i, (i - 1) * 0.15, 0.12, i === 1 ? 0.07 : -0.03, on * (i === 1 ? 1.12 : 0.74), (i - 1) * -0.16 + 0.10 * wave(t, 2.1, i * 0.3)); } for (const d of [-1, 1]) { const r = pop(t, 1.05 + (d > 0 ? 0.16 : 0)) * (1 - ramp(t, 4.3, 4.5)); a.foot(d < 0 ? 4 : 5, d * 0.52, 0.52, 0.10, r * 1.05, d * 0.42, t * 1.2 * d); }
  },
});
/** Comes by behind her, stops for a moment, goes on. */
const path = (t: number): number => mix(-2.6, 0, ramp(t, 0.05, 1.7)) + 2.8 * ramp(t, 3.1, 4.95);
extra('仙', {
  props: [P.cloud, N.sage, N.sageHead, N.crook],
  cues: [[0.20, 'rin', { gain: 0.5, pitch: 5 }], [1.90, 'say', { who: 'gate', pitch: 1, gain: 0.4 }], [2.02, 'rin', { gain: 0.5, pitch: 9 }], [2.72, 'coin', { gain: 0.3, pitch: 9 }]],
  fx: [her(1.2, 'look'), her(2.45, 'bow'), ...[0.6, 1.4, 2.4, 3.4, 4.2].map((s) => [s, (a: Act, m: Magic) => m.sparkle(a.at(away(a) * path(s - 0.25), 0.5, -0.4), { size: 0.35, n: 3, quiet: true })] as const)],
  act(a, t) {
    // He is on his way to somewhere for the last three hundred years. He nods. One nods back.
    const sd = away(a), x = sd * path(t), z = -0.45, y = 0.42 + 0.06 * wave(t, 0.45), k = pop(t, 0.02, 0.8) * (1 - ramp(t, 4.7, 4.95)), nod = hold(t, 1.86, 2.02, 2.10, 2.30), tw = 0.05 * wave(t, 0.45, 0.2); a.size(1, 0.9).foot(0, x, y, z, 0.92 * k, tw); a.foot(1, x, y + 0.12, z + 0.04, 1.0 * k, tw, -sd * 0.35); a.foot(2, x, y + 0.12 + 0.44, z + 0.06, 1.0 * k, tw - 0.02 * wave(t, 0.8), -sd * 0.35, 0.05 + 0.55 * nod); a.foot(3, x + sd * 0.27, y + 0.10, z + 0.16, 1.05 * k, -sd * 0.12 + tw, sd > 0 ? 0 : PI);
  },
});
extra('畑', {
  props: [Q.soil, Q.radish, P.leg, P.leg],
  cues: [[0.20, 'grow', { gain: 0.6 }], [0.62, 'grow', { gain: 0.5, pitch: 5 }], [1.32, 'pon', { pitch: -2 }], [1.62, 'land', { on: 'grass' }], [2.05, 'say', { who: 'child', pitch: 6, gain: 0.6 }], ...[2.62, 2.80, 2.98, 3.16, 3.34, 3.52, 3.70, 3.88, 4.06, 4.24].map((s, i) => [s, 'step', { on: 'grass' as const, gain: 0.45, pitch: i % 2 ? 3 : 0 }] as const)],
  fx: [her(0.5, 'look'), [1.32, (a, m) => { m.puff(a.ground(0, 0.1), { size: 0.35, n: 7, color: '#c99a63', quiet: true }); m.rays(a.at(0, 0.4, 0.1), { size: 0.5, n: 9 }); }], her(1.5, 'surprise'), her(2.9, 'wave')],
  act(a, t) {
    // Fire and field: a dry field. What grows there grows out of it, brushes itself off, and goes.
    const sd = away(a), rise = ramp(t, 0.58, 1.18), sh = 0.10 * shake(t, 6) * hold(t, 0.62, 0.7, 1.24, 1.3), j = toss(t, 1.30, 1.62), out = t > 1.30 ? 1 : 0, w = line(t, 2.55, 4.6), st = Math.sin(w * PI * 11), run = w > 0 && w < 1 ? 1 : 0, x = sd * 2.1 * w + 0.10 * out * sd * ramp(t, 1.3, 1.62), legs = 0.30 * out, y = out ? legs + 0.50 * j + 0.50 + 0.05 * Math.abs(st) * run : mix(-0.10, 0.30, rise), k = 1 - ramp(t, 4.6, 4.8), dust = hold(t, 1.75, 1.82, 1.98, 2.05) - hold(t, 1.98, 2.05, 2.2, 2.3); a.size(1.2, 1).foot(0, 0, -0.02, -0.04, pop(t, 0.18) * 0.8 * (1 - ramp(t, 4.2, 4.6))); a.foot(1, x, y, 0.02, 1.05 * k, sh + 0.22 * dust + 0.12 * st * run, (sd > 0 ? 0.5 : -0.5) * ramp(t, 2.4, 2.6)); if (out) for (const d of [-1, 1]) a.foot(d < 0 ? 2 : 3, x + d * 0.055, y - 0.44, 0.03, 0.31 * k * pop(t, 1.32), (d > 0 ? 1 : -1) * 0.75 * st * run * sd + 0.5 * d * j);
  },
});

// ───────────────────────────────────────────── the sun and the tree, four ways
extra('東', {
  props: [P.tree, P.sun, P.bird, P.wing],
  cues: [[0.10, 'grow', { gain: 0.7 }], [0.85, 'light', { gain: 0.7 }], [1.60, 'say', { who: 'child', pitch: 9, gain: 0.6 }], [1.92, 'say', { who: 'child', pitch: 12, gain: 0.6 }], [2.10, 'rin', { gain: 0.5, pitch: 4 }], [4.40, 'whoosh', { gain: 0.4, pitch: 4 }]],
  fx: [[0.14, (a, m) => m.leaves(a.at(0, 1.0, 0), { size: 0.5, n: 6, quiet: true, floor: a.thing.y })], her(1.2, 'look'), [1.7, (a, m) => m.rays(a.at(0, 1.02, -0.2), { size: 0.75, n: 15, color: '#d79b2c' })], [2.8, (a, m) => m.rays(a.at(0, 1.02, -0.2), { size: 0.85, n: 15, color: '#d79b2c' })], her(2.6, 'warm')],
  act(a, t) {
    // The sun behind a tree: that is where the day comes from.
    const k = stay(t, 0.08, 4.62), s = 1.35, up = pop(t, 0.80, 0.22) * (1 - ramp(t, 4.05, 4.60)); a.foot(1, 0.02, 0.10 + 0.92 * Math.min(1.04, up), -0.32, Math.min(1, up * 2.5) * 1.35, t * 0.35); a.size(1, 1 + 0.02 * wave(t, 0.7)).foot(0, 0, 0, 0, k * s, 0.02 * wave(t, 0.5)); const b = ramp(t, 1.15, 1.52), fly = ramp(t, 3.7, 4.3), bx = mix(1.4, 0.27, b) + 1.2 * fly, by = mix(1.7, 0.70, b) + 1.0 * fly, fl = b < 0.98 || fly > 0 ? Math.sin(t * 55) : 0.05; if (t > 1.1 && t < 4.35) bird(a, 2, bx, by, 0.12, 0.72, fl, fly === 0, 0.12 * hold(t, 1.58, 1.62, 1.7, 1.8) + 0.12 * hold(t, 1.9, 1.94, 2.02, 2.1));
  },
});
extra('杲', {
  props: [P.tree, P.sun, front(T.sunglasses)],
  cues: [[0.10, 'grow', { gain: 0.7 }], [0.90, 'whoosh', { gain: 0.5, pitch: 5 }], [1.30, 'pon', { pitch: -5 }], [1.34, 'light'], [2.20, 'pon', { gain: 0.5, pitch: 8 }], [4.30, 'boing', { gain: 0.6, pitch: 3 }]],
  fx: [[1.32, (a, m) => { m.leaves(a.at(0, 1.1, 0.1), { size: 0.6, n: 10, quiet: true, floor: a.thing.y }); m.rays(a.at(0, 1.62, 0), { size: 0.7, n: 16, color: '#d79b2c' }); }], her(1.5, 'surprise'), [2.5, (a, m) => m.rays(a.at(0, 1.62, 0), { size: 0.75, n: 16, color: '#d79b2c' })], her(2.7, 'peek')],
  act(a, t) {
    // The sun sits down on a tree like a hen on an egg. It could not possibly be any brighter.
    const k = stay(t, 0.08, 4.62), d = plop(t, 0.78, 1.30, 0.14), press = 0.16 * hit(t, 1.30, 1, 2.6, 4) + 0.07 * hold(t, 1.4, 1.7, 4.2, 4.3), off = fall(t, 4.28, 4.66), y = 1.32 - 0.9 * press + 2.4 * d + 3.0 * off; a.size(1 + press * 0.5, 1 - press).foot(0, 0, 0, 0, k * 1.3); a.size(1 + 0.6 * press, 1 - 0.6 * press).foot(1, 0, y + 0.22, 0.05, pop(t, 0.76, 2) * 1.42 * (1 - ramp(t, 4.5, 4.7)), 0.10 * wave(t, 0.4)); const f = face(a, t, 0, y + 0.22, 0.14, 0.62, 1.32, 4.30); f.mouth = 'smile'; f.mw = 1.1; f.blush = 0.7; f.happy = true; f.eyes(t > 1.7 ? 0 : 1); const g = pop(t, 2.18) * (1 - ramp(t, 4.24, 4.36)); if (g > 0.01) a.foot(2, 0, y + 0.23 + 0.35 * (1 - Math.min(1, g)), 0.16, 0.66 * g);
  },
});
extra('杳', {
  props: [P.tree, P.sun, Q.nightcap, Q.soil, Q.dark, P.star('#e3b653', 0.09), P.star('#f0cf7c', 0.07), P.star('#e3b653', 0.08)],
  cues: [[0.10, 'grow', { gain: 0.7 }], [0.90, 'sink', { gain: 0.6 }], [1.62, 'pof', { gain: 0.4, pitch: -6 }], [1.95, 'snuff', { pitch: -6 }], [2.35, 'rin', { gain: 0.35, pitch: 7 }], [2.6, 'rin', { gain: 0.35, pitch: 9 }], [2.85, 'rin', { gain: 0.35, pitch: 12 }], [3.10, 'snore', { gain: 0.6 }], [4.40, 'light', { gain: 0.5 }]],
  fx: [her(1.7, 'think'), [3.2, (a) => a.sign('休', 0.10, -0.45, { size: 0.20, up: 0.4, right: 0.2, life: 1.2 })]],
  act(a, t) {
    // The sun goes to bed under a tree, and it gets dark around there. Good night.
    const k = stay(t, 0.08, 4.62), dn = ramp(t, 0.70, 1.66), wk = ramp(t, 4.24, 4.5), y = mix(1.55, 0.10, dn), dk = pop(t, 1.92, 0.6) * (1 - ramp(t, 4.30, 4.52)); if (dk > 0.01) a.size(1.5, 1.15).foot(4, 0, 0.62, -0.42, dk * 1.0); a.foot(0, 0, 0, 0, k * 1.35); const s = pop(t, 0.42) * (1 - wk); a.foot(1, 0.03, y, 0.30, s * 0.88, t * 0.25 * (1 - dn)); a.foot(2, 0.02, y + 0.15 + 0.6 * (1 - ramp(t, 1.05, 1.4)), 0.36, pop(t, 1.05) * (1 - wk) * 0.66, 0.12); a.size(1.25, 0.9).foot(3, 0, -0.06, 0.42, pop(t, 1.55) * (1 - ramp(t, 4.4, 4.7)) * 0.62); [[-0.55, 1.05], [0.5, 1.22], [0.64, 0.66]].forEach(([x, q], i) => a.foot(5 + i, x, q, 0.05, pop(t, 2.30 + i * 0.25) * (1 - ramp(t, 4.2, 4.4)) * 1.3, 0.3 * wave(t, 0.5, i * 0.3)));
    const f = face(a, t, 0.03, y - 0.02, 0.46, 0.36, 0.60, 4.24); f.mouth = t > 1.0 && t < 1.5 ? 'oh' : 'smile'; f.heavy = 0.8 * ramp(t, 0.8, 1.4); f.eyes(t > 1.6 ? 0 : 1); f.my = 0.03;
  },
});
extra('晶', {
  props: [Q.crystal('#a9d3e6'), Q.crystal('#c9b6dd'), Q.crystal('#f3cf9a'), P.sun, P.sun, P.sun],
  cues: [[0.15, 'light', { gain: 0.5 }], [0.95, 'ornament', { pitch: 0 }], [1.15, 'ornament', { pitch: 4 }], [1.35, 'ornament', { pitch: 7 }], [2.10, 'bell', { gain: 0.5, pitch: 12 }], [2.50, 'bell', { gain: 0.5, pitch: 16 }], [2.90, 'bell', { gain: 0.5, pitch: 19 }], [4.45, 'sparkle', { gain: 0.7 }]],
  fx: [her(1.2, 'delight'), ...[2.10, 2.50, 2.90, 3.4].map((s, i) => [s, (a: Act, m: Magic) => { const p = a.at([-0.34, 0.36, 0.0, 0][i], [0.62, 0.55, 1.0, 0.8][i], 0.2); m.sparkle(p, { size: 0.42, n: 6, quiet: true, color: ['#5e9dc4', '#8f74b8', '#d79b2c', '#d79b2c'][i] }); }] as const), [4.46, (a, m) => { m.sparkle(a.at(0, 0.6, 0.1), { size: 0.9, n: 12, quiet: true }); }]],
  act(a, t) {
    // Three suns, and they set into the ground and come up as light you can touch.
    [[0, 0, 0.92], [1, -0.34, 0.62], [2, 0.36, 0.54]].forEach(([i, x, h], n) => { const set = fall(t, 0.40 + n * 0.12, 0.95 + n * 0.20), k = pop(t, 0.10 + n * 0.08) * (t < 0.95 + n * 0.20 ? 1 : 0); a.foot(3 + i, x * 1.2, mix(1.15 + (n ? 0 : 0.35), 0.0, set), 0.05, k * 0.62, t * 1.4 + n); const g = pop(t, 0.92 + n * 0.20, 0.8) * (1 - ramp(t, 4.40 + n * 0.05, 4.60 + n * 0.05)), ring = hit(t, 2.10 + [0.8, 0, 0.4][n], 1, 5, 3); a.size(1.15 + 0.05 * ring, h * 2.3).foot(i, x, 0, 0.02 * n, g * 0.95, (n === 1 ? 0.20 : n === 2 ? -0.22 : 0.02) + 0.03 * ring, 0.3 + n + t * 0.12); });
  },
});

// ───────────────────────────────────────────── a line, a drop
extra('本', {
  props: [P.tree, Q.book, Q.book, Q.page, R.butterfly, R.butterWing, R.butterWing],
  cues: [[0.10, 'grow', { gain: 0.7 }], [0.90, 'pon', { pitch: 3 }], [1.10, 'pon', { pitch: 6 }], [1.70, 'unhang', { gain: 0.5 }], [1.98, 'thud', { gain: 0.5, pitch: 5 }], [2.30, 'unfold', { gain: 0.7 }], [2.75, 'page'], [3.20, 'flutter', { gain: 0.6 }]],
  fx: [her(1.2, 'look'), her(2.4, 'surprise'), [3.20, (a, m) => m.scraps(a.at(0.3, 0.3, 0.4), { size: 0.3, n: 4, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // So this is where books come from.
    const k = stay(t, 0.08, 4.6), dr = fall(t, 1.70, 1.98), y = mix(0.74, 0.10, dr) + 0.10 * toss(t, 1.98, 2.14), op = pop(t, 2.26, 0.7); a.foot(0, 0, 0, 0, k * 1.42, 0.02 * wave(t, 0.5)); a.size(0.30, 1.4).foot(1, -0.30, 0.70 + 0.01 * wave(t, 0.8), 0.18, stay(t, 0.88, 4.5) * 0.62, 0.12 * wave(t, 0.7), 0, 1.35); a.size(0.30 + 0.70 * op, mix(1.4, 1, op)).foot(2, mix(0.28, 0.34, dr), y, mix(0.18, 0.42, dr), stay(t, 1.08, 4.5) * mix(0.62, 0.86, op), (0.12 * wave(t, 0.7, 0.4)) * (1 - dr), 0, mix(1.35, 0.55, op)); const pg = line(t, 2.70, 3.10); if (pg > 0 && pg < 1) a.foot(3, 0.34, y + 0.04, 0.42, 0.86, PI * pg, 0, 0.55); const v = line(t, 3.14, 4.75); if (v > 0 && v < 1) { const x = 0.34 + 0.9 * v * away(a) + 0.18 * Math.sin(v * 15), h = 0.16 + 1.35 * v + 0.08 * Math.sin(v * 24), fl = 0.2 + 1.1 * Math.abs(Math.sin(t * 22)), s = 1.0 * pop(v, 0, 9); a.foot(4, x, h, 0.4, s, -0.3); a.foot(5, x, h, 0.4, s, -0.3, -fl); a.foot(6, x, h, 0.4, s, -0.3, PI + fl); }
  },
});
extra('犬', {
  props: [N.dog, N.dogHead, N.curlTail, Q.tongue],
  cues: [...[0.12, 0.30, 0.48, 0.66].map((s) => [s, 'foxstep', { gain: 0.6 }] as const), [1.05, 'bark'], [1.35, 'bark', { pitch: 2 }], [2.10, 'sniff'], [3.10, 'bark', { pitch: -1, gain: 0.8 }], ...[3.55, 3.73, 3.91, 4.09, 4.27].map((s) => [s, 'foxstep', { gain: 0.6 }] as const)],
  fx: [her(0.8, 'delight'), fox(1.1, 'offended'), [1.05, (a, m) => m.rays(a.at(-away(a) * 0.25, 0.62, 0.2), { size: 0.24, n: 5, spread: 2 })], [1.35, (a, m) => m.rays(a.at(-away(a) * 0.25, 0.62, 0.2), { size: 0.24, n: 5, spread: 2 })], her(2.0, 'pat')],
  act(a, t) {
    // Big, with a drop: a dog. The fox has seen it. The fox has not seen anything.
    const sd = away(a), inn = ramp(t, 0.05, 0.75), out = ramp(t, 3.45, 4.5), x = sd * (1.8 * (1 - inn) + 2.0 * out - 0.12), run = (inn > 0 && inn < 1) || (out > 0 && out < 1) ? 1 : 0, h = 0.12 * Math.abs(Math.sin(t * 17.5)) * run, k = pop(t, 0.03, 1.4) * (1 - ramp(t, 4.45, 4.62)), s = 1.35, bark = hold(t, 1.02, 1.05, 1.10, 1.2) + hold(t, 1.32, 1.35, 1.40, 1.5) + hold(t, 3.07, 3.10, 3.15, 3.25), look = -sd * 0.55 * (1 - out) + sd * 0.8 * out, tilt = 0.32 * hold(t, 1.7, 1.85, 2.2, 2.35); a.size(1, 1 - 0.05 * bark).foot(0, x, h, 0, k * s, 0.05 * Math.sin(t * 17.5) * run, look * 0.7); a.foot(1, x - sd * 0.02, h + 0.30 * s + 0.03 * bark, 0.03, k * s, tilt * sd + 0.04 * wave(t, 0.9), look, -0.35 * bark + 0.1 * hold(t, 2.05, 2.1, 2.3, 2.4)); a.foot(2, x + sd * 0.17 * s, h + 0.10 * s, -0.16 * s, k * s * 1.05, sd * (0.15 + 0.35 * wave(t, 3.6) * (1 - run)), sd > 0 ? 0 : PI); const tg = hold(t, 2.4, 2.5, 3.0, 3.06); a.foot(3, x - sd * 0.15, h + 0.335 * s, 0.30 * s, tg * 0.55 * k, 0.1 * wave(t, 3), look);
  },
});

// ───────────────────────────────────────────── five things to do with a gate
const gate = (a: Act, t: number, k: number, op = 0, x = 0): void => { a.foot(0, x, 0, 0, k); a.foot(1, x - 0.35 * k, 0, 0.0, k, 0, -1.75 * op); a.foot(2, x + 0.35 * k, 0, 0.0, k, 0, PI + 1.75 * op); };
extra('閂', {
  props: [N.smallGate, N.smallDoor, N.smallDoor, N.crossbar, P.lodger],
  cues: [[0.12, 'thud', { gain: 0.6 }], [0.70, 'cabledoor', { gain: 0.4, pitch: 5 }], [1.02, 'clap', { gain: 0.7, pitch: -4 }], [1.34, 'bolt'], [1.95, 'hang', { gain: 0.5 }], [2.15, 'hang', { gain: 0.5 }], [2.75, 'hang', { gain: 0.6, pitch: 2 }], [2.90, 'hang', { gain: 0.6, pitch: 2 }], [3.05, 'hang', { gain: 0.6, pitch: 2 }], [3.80, 'say', { who: 'child', pitch: 9, gain: 0.6 }]],
  fx: [her(1.4, 'look'), [1.36, (a, m) => m.rays(a.at(0, 0.36, 0.2), { size: 0.5, n: 10 })], her(2.8, 'peek')],
  act(a, t) {
    // Shut, and the bar across. Very safe. Only: the bar is on the outside, and somebody was inside.
    const k = stay(t, 0.08, 4.62) * 1.15, kn = hold(t, 1.92, 1.95, 1.98, 2.04) + hold(t, 2.12, 2.15, 2.18, 2.24) + hold(t, 2.72, 2.75, 2.78, 2.82) + hold(t, 2.87, 2.90, 2.93, 2.97) + hold(t, 3.02, 3.05, 3.08, 3.14); gate(a, t, k, 0.75 * (1 - ramp(t, 0.66, 1.02)) + 0.05 * kn); a.foot(3, 0, (0.42 + 1.5 * plop(t, 1.0, 1.34, 0.08)) * 1.15, 0.13 + 0.05 * kn, pop(t, 0.98) * (1 - ramp(t, 4.5, 4.7)) * 1.05, 0.03 * kn); const p = pop(t, 3.50, 0.7) * (1 - ramp(t, 4.40, 4.52)); a.foot(4, 0.04, 1.08 + 0.18 * p, -0.02, Math.max(0.0, p) * 1.0, 0.10 * wave(t, 1.6), -away(a) * 0.5);
  },
});
extra('閉', {
  props: [N.smallGate, N.smallDoor, N.smallDoor, P.lodger, P.hand('#fbf7ee', 'paper')],
  cues: [[0.12, 'thud', { gain: 0.6 }], [0.95, 'say', { who: 'child', pitch: 7, gain: 0.6 }], [1.75, 'cabledoor', { gain: 0.5, pitch: 5 }], [2.10, 'clap', { pitch: -4 }], [2.90, 'cabledoor', { gain: 0.3, pitch: 9 }], [3.62, 'clap', { gain: 0.6, pitch: -2 }], [3.72, 'bolt', { gain: 0.6 }]],
  fx: [her(1.0, 'wave'), her(2.2, 'surprise'), [2.10, (a, m) => m.puff(a.at(0, 0.1, 0.35), { size: 0.35, n: 7, quiet: true })]],
  act(a, t) {
    // Closed. No, really. We are closed.
    const k = stay(t, 0.08, 4.62) * 1.15, op = 1 - ramp(t, 1.72, 2.08) + 0.32 * hold(t, 2.86, 3.02, 3.50, 3.62); gate(a, t, k, op); const l = pop(t, 0.62) * (1 - ramp(t, 1.80, 1.96)) + pop(t, 2.94) * (1 - ramp(t, 3.48, 3.58)) * (t > 2.9 ? 1 : 0), sh = hold(t, 0.95, 1.05, 1.6, 1.7); a.foot(3, 0.02 + 0.03 * Math.sin(t * 13) * sh, 0.30, -0.05, l * 1.45, 0.05 * Math.sin(t * 13) * sh, 0.55 * Math.sin(t * 13) * sh);
  },
});
extra('閃', {
  props: [N.smallGate, N.runner, N.runner, P.bolt],
  cues: [[0.12, 'thud', { gain: 0.6 }], [0.92, 'whoosh', { pitch: 9 }], [1.45, 'whoosh', { pitch: 7 }], [1.98, 'whoosh', { pitch: 11 }], [2.45, 'land', { on: 'grass' }], [2.62, 'cough', { gain: 0.4, pitch: 6 }], [3.30, 'ding', { gain: 0.6 }], [3.95, 'whoosh', { pitch: 12 }]],
  fx: [...([[0.90, 1], [1.43, -1], [1.96, 1], [3.94, 1]] as const).map(([s, d]) => [s, (a: Act, m: Magic) => { const r = a.app.cam.right; for (let i = 0; i < 6; i++) { const p = a.at(-d * (1.3 - i * 0.12), 0.10 + i * 0.07, 0.05); m.mark('streak', p[0], p[1], p[2], r.x * d * 11, 0, r.z * d * 11, { size: 0.14, stretch: 3.4, lie: 'flight', life: 0.26, alpha: 0.75, from: 0.8 }, i * 0.012); } }] as const), her(1.1, 'around'), [3.30, (a, m) => m.sparkle(a.at(0, 0.55, 0.3), { size: 0.5, n: 6, quiet: true })], her(3.2, 'delight')],
  act(a, t) {
    // Somebody in a gate, gone before you look: a flash. All right, one pose for the picture.
    const k = stay(t, 0.08, 4.62) * 1.15; a.foot(0, 0, 0, 0, k); const go = (b: number, d: number): number => { const u = line(t, b, b + 0.17); return u > 0 && u < 1 ? mix(-1.9 * d, 1.9 * d, u) : NaN; }; for (const [b, d] of [[0.90, 1], [1.43, -1], [1.96, 1]] as const) { const x = go(b, d); if (!Number.isNaN(x)) a.size(2.4, 0.8).foot(1, x, 0.05, 0.05, 1.15, -0.35 * d); } const inn = line(t, 2.25, 2.45), out = line(t, 3.92, 4.08); if (t > 2.25 && out < 1) { const x = mix(1.8, 0, inn) + 2.4 * out, pant = 0.06 * wave(t, 3.5) * hold(t, 2.5, 2.55, 3.1, 3.2), pose = pop(t, 3.22) * (1 - ramp(t, 3.8, 3.9)); a.size(1 + 0.6 * out - pant * 0.5, 1 + pant + 0.10 * pose - 0.3 * out).foot(2, x, 0.12 * toss(t, 3.2, 3.34), 0.06, 1.35, 0.16 * pose - 0.3 * out); }
  },
});
extra('閑', {
  props: [N.smallGate, P.tree, N.bench, P.lodger, Q.teacup, R.mapleLeaf()],
  cues: [[0.12, 'thud', { gain: 0.6 }], [0.50, 'grow', { gain: 0.5 }], [1.10, 'hush', { gain: 0.6 }], [1.80, 'ornament', { gain: 0.3, pitch: 5 }], [3.05, 'plip', { gain: 0.3, pitch: -4 }]],
  fx: [her(1.6, 'breath'), [1.6, (a, m) => m.smoke(a.at(0.46, 0.40, 0.55), { size: 0.2, n: 2 })], [2.7, (a, m) => m.smoke(a.at(0.46, 0.40, 0.55), { size: 0.2, n: 2 })]],
  act(a, t) {
    // A tree in a gateway: nobody has come through here for a long time. How nice.
    const k = stay(t, 0.08, 4.62) * 1.15; a.foot(0, 0, 0, 0, k); a.foot(1, -0.05, 0, 0.0, pop(t, 0.46, 0.7) * (1 - ramp(t, 4.5, 4.7)) * 0.80, 0.02 * wave(t, 0.4)); const q = pop(t, 0.90) * (1 - ramp(t, 4.5, 4.7)); a.foot(2, 0.16, 0, 0.50, q * 0.85); a.foot(3, 0.05, 0.22 + 0.14 + 0.005 * wave(t, 0.6), 0.50, pop(t, 1.02) * (1 - ramp(t, 4.46, 4.6)) * 0.95, 0.04 * wave(t, 0.4), -away(a) * 0.3 + 0.4 * hold(t, 2.5, 2.8, 3.6, 3.9)); a.foot(4, 0.32, 0.26, 0.52, pop(t, 1.14) * (1 - ramp(t, 4.46, 4.6)) * 0.42); const d = line(t, 2.0, 3.6); if (d > 0 && d < 1.0) a.foot(5, -0.08 + 0.22 * Math.sin(d * 9), mix(0.75, 0.05, d), 0.30, 0.42 * pop(d, 0, 8), Math.cos(d * 9) * 0.9, 0.5);
  },
});
extra('閊', {
  props: [N.smallGate, N.walkingPeak, P.leg, P.leg],
  cues: [[0.12, 'thud', { gain: 0.6 }], [0.55, 'step', { on: 'stone' }], [0.75, 'step', { on: 'stone' }], [0.95, 'thud', { pitch: 3 }], [1.45, 'lever', { gain: 0.6 }], [1.80, 'lever', { gain: 0.6, pitch: 2 }], [2.15, 'lever', { gain: 0.6, pitch: 4 }], [2.62, 'pon', { pitch: -3 }], [3.10, 'say', { who: 'stone', pitch: -4, gain: 0.6 }], [3.60, 'step', { on: 'stone' }], [3.80, 'step', { on: 'stone' }], [4.00, 'step', { on: 'stone' }], [4.20, 'step', { on: 'stone' }]],
  fx: [her(1.0, 'surprise'), [0.95, (a, m) => m.rays(a.at(-away(a) * 0.05, 0.4, 0.3), { size: 0.55, n: 10 })], [2.62, (a, m) => m.puff(a.at(0, 0.3, 0.3), { size: 0.5, n: 9, quiet: true })], her(3.2, 'shake')],
  act(a, t) {
    // A mountain in a gateway: the character for "stuck". It has a plan B. Plan B is: sideways.
    const sd = away(a), k = stay(t, 0.08, 4.62) * 1.15, go = ramp(t, 0.42, 0.95), wr = hold(t, 1.3, 1.45, 2.5, 2.6), back = ramp(t, 2.60, 2.76), turn = ramp(t, 3.24, 3.48), thru = ramp(t, 3.52, 4.40), z = mix(-0.95, -0.16, go) + 0.04 * shake(t, 4) * wr - 0.55 * back + 1.55 * thru, st = Math.sin(t * 16) * (go < 1 || thru > 0 ? 1 : 0); a.foot(0, 0, 0.012 * shake(t, 9) * wr, 0, k, 0.012 * shake(t, 8) * wr); const s = 1.02 * pop(t, 0.30) * (1 - ramp(t, 4.36, 4.56)), y = 0.20 + 0.03 * Math.abs(st), sq = 0.10 * wr * wave(t, 2.8); a.size(1 - 0.05 * wr + sq * 0.3, 1 + 0.08 * wr).foot(1, 0, y, z, s, 0.05 * shake(t, 5) * wr, 1.35 * turn * sd); for (const d of [-1, 1]) a.foot(d < 0 ? 2 : 3, d * 0.16 * (1 - 0.7 * turn), y + 0.04, z + 0.06, 0.24 * s, 0, 0, 0.7 * st * d); void sd;
    const f = face(a, t, 0, y + 0.27, z + 0.24, 0.50 * (1 - 0.0 * turn), 0.40, 3.30); f.brows = 1; f.frown = 0.9 * wr; f.mouth = t < 0.95 ? 'smile' : t < 1.3 ? 'oh' : t < 2.6 ? 'wavy' : 'flat'; f.blush = wr; f.sweat = hold(t, 1.6, 1.7, 2.7, 2.9); if (wr > 0.3 && t > 1.45) { f.eyes(0); f.tight = true; } f.lx = 0.9 * hold(t, 2.9, 3.0, 3.1, 3.2) - 0.9 * hold(t, 2.75, 2.8, 2.9, 2.95);
  },
});
void bump; void dice; void gone;
