/** Words of two and more signs, and what a thing does when it is called something nobody can picture. */
import { bump, dice, fall, gone, hit, hold, line, mix, plop, pop, ramp, shake, toss, wave } from '../curves';
import type { Prop, PropUse } from '../cast';
import * as P from '../props';
import * as Q from '../props2';
import * as R from '../props3';
import * as T from '../props4';
import { gag, GAGS } from '../registry';
import type { Act, ActDef } from '../act';
import { asleep, bliss, here, ouch, startled } from './_';

const PI = Math.PI;
const front = (p: Prop): PropUse => ({ p, front: true }), free = (p: Prop): PropUse => ({ p, free: true });
/** The same joke under another name. */
const same = (word: string, as: string): void => { const d = GAGS.get(as); if (!d) throw new Error(`no joke for ${as}`); GAGS.set(word, d); };
same('人間', '人'); same('森林', '森'); same('名前', '名'); same('好き', '好');

// ───────────────────────────────────────────── mountains, water, days off
gag('山水', {
  props: [Q.fallRock, P.pine, P.cloudlet, P.cloudlet, P.cloudlet], her: 'look',
  cues: [[0.10, 'brushdown', { gain: 0.5 }], [0.24, 'pool', { gain: 0.5 }], [0.36, 'rin', { gain: 0.6, pitch: -5 }], [1.66, 'sniff', { gain: 0.5 }]],
  act(a, t) {
    // A painted landscape. It holds perfectly still and looks very noble. One does not often get the chance.
    const w = Math.max(0.9, a.W / a.S), k = pop(t, 0.10, 0.7) * gone(t, 1.86, 0.1); a.top(0, -0.08 * w, -0.16, 0, k * w * 0.92); a.top(1, 0.30 * w, -0.10, 0.10, pop(t, 0.24, 0.8) * gone(t, 1.84, 0.1) * w * 0.62); for (let i = 0; i < 3; i++) a.top(2 + i, mix(-0.7, 0.75, i / 2) * w + 0.10 * Math.sin(t * 0.9 + i), 0.10 + 0.22 * (i % 2), 0.38 - 0.5 * (i % 2), pop(t, 0.34 + i * 0.06, 0.7) * gone(t, 1.80 + i * 0.03, 0.1) * (0.62 + 0.14 * i) * w);
    const f = a.face; here(a, t); f.heavy = 0.55 * ramp(t, 0.2, 0.4) * (1 - ramp(t, 1.62, 1.68)); f.mouth = t < 0.3 ? 'flat' : t < 1.62 ? 'smile' : 'oh'; f.mw = 0.6; f.brows = 1; f.up = 0.9 * hold(t, 0.24, 0.4, 1.6, 1.68); f.lx = 0.5; if (t > 0.9 && t < 1.18) { f.lx = -0.9; f.ly = -0.1; } if (t > 1.62) { f.ly = 1.1; f.lx = 0; }
  },
});
gag('山火', {
  props: [P.peak(1), P.flame, P.flame, P.flame], her: 'stumble',
  cues: [[0.12, 'grow', { gain: 0.6 }], [0.28, 'fire', { gain: 0.8 }], [0.62, 'land', { on: 'stone' }], [0.84, 'land', { on: 'stone' }], [1.06, 'land', { on: 'stone' }], [1.36, 'snuff']],
  fx: [[1.36, (a, m) => m.smoke(a.above(0.8), { size: 0.5 * a.S, n: 4 })]],
  act(a, t) {
    // Wildfire. It hops about until it is out.
    const w = Math.max(0.85, a.W / a.S), k = pop(t, 0.10) * gone(t, 1.86, 0.1), put = [0.62, 0.84, 1.06], j = toss(t, 0.44, 0.62) + toss(t, 0.66, 0.84) + toss(t, 0.88, 1.06); a.size(1.15, 0.9).top(0, 0, -0.12, -0.05, k * w * 1.05); ([[0.02, 0.76, 1.06], [-0.30, 0.34, 0.62], [0.30, 0.30, 0.84]] as const).forEach(([x, y, off], i) => { const q = pop(t, 0.24 + i * 0.07) * (1 - ramp(t, off, off + 0.09)) * (i === 0 ? 1 : 1); void put; a.size(1 + 0.12 * wave(t, 7, i * 0.3), 1 + 0.16 * wave(t, 6, i * 0.4)).top(1 + i, x * w, (y - 0.06) * w, 0.12, q * 0.62); });
    const s = a.soft; s.y = 0.32 * a.S * j; s.lean = 0.22 * (toss(t, 0.44, 0.62) - toss(t, 0.66, 0.84)); s.squash(hit(t, 0.62, 0.12) + hit(t, 0.84, 0.12) + hit(t, 1.06, 0.12)); const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.24, 0.3, 1.1, 1.16); f.mouth = t < 0.24 ? 'flat' : t < 1.1 ? 'big' : t < 1.36 ? 'flat' : 'oh'; if (t > 0.24 && t < 1.1) { f.mw = 0.7; f.mh = 0.55; } f.brows = 1; startled(a, t, 0.26, 1.08); f.sweat = hold(t, 0.4, 0.5, 1.5, 1.6); f.frown = -0.6 * hold(t, 0.3, 0.4, 1.1, 1.2); if (t > 1.36) asleep(a, t, 1.36, 1.8); f.blush = ramp(t, 1.1, 1.3);
  },
});
gag('休日', {
  props: [free(R.umbrella), front(T.sunglasses), free(Q.teacup), P.sun], her: 'shy',
  cues: [[0.12, 'pof', { gain: 0.5 }], [0.30, 'boing', { gain: 0.6, pitch: 3 }], [0.50, 'pon', { gain: 0.5, pitch: 6 }], [0.70, 'splash', { gain: 0.2, pitch: -6 }], [1.10, 'splash', { gain: 0.2, pitch: -4 }], [1.52, 'splash', { gain: 0.2, pitch: -6 }]],
  act(a, t) {
    // Today it is closed.
    const w = Math.max(0.9, a.W / a.S), k = gone(t, 1.86, 0.09); a.foot(0, 0.66 * w, 0.06, -0.15, pop(t, 0.10, 0.8) * k * 1.75 * w, 0.24); a.top(3, -0.60 * w, 0.62, -0.5, pop(t, 0.16) * k * 0.95, 0.3 * t); a.foot(2, -0.5 * w - 0.34, 0.18, 0.35, pop(t, 0.60) * k * 1.35); const g = pop(t, 0.46); a.on(1, 0, 0.02 + 0.6 * (1 - Math.min(1, g)), g * k * 1.12, 0.02 * wave(t, 0.7)); const rest = ramp(t, 0.28, 0.44) * (1 - ramp(t, 1.8, 1.9)); a.soft.squash(0.20 * rest + 0.04 * wave(t, 0.75) * rest); a.soft.lean = -0.20 * rest; const f = a.face; here(a, t); f.mouth = 'smile'; f.mw = 1.15; f.blush = 0.8 * ramp(t, 0.5, 0.8); f.roll = 0.10 * rest;
  },
});
gag('水門', {
  props: [front(P.doorway), front(P.doorLeaf), free(P.gush), free(R.fishy), front(P.bucket)], her: 'surprise',
  cues: [[0.14, 'thud', { gain: 0.5, pitch: 4 }], [0.46, 'cabledoor', { gain: 0.5, pitch: 6 }], [0.56, 'splash'], [0.90, 'pool', { gain: 0.8 }], [1.10, 'plip', { pitch: -3 }], [1.50, 'clap', { pitch: -4 }]],
  fx: [[0.60, (a, m) => m.water(a.at(0, 0.3 * a.S, a.thing.front + 0.45), { size: 0.6 * a.S, n: 14, quiet: true, floor: a.thing.y })], [0.85, (a, m) => m.ring(a.ground(0, 1.1), { size: 0.6 * a.S, quiet: true })], [0.95, (a, m) => m.water(a.at(0, 0.3 * a.S, a.thing.front + 0.45), { size: 0.5 * a.S, n: 10, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // Behind this door it is always spring.
    const k = pop(t, 0.12) * gone(t, 1.88, 0.08), s = Math.min(1.7, 1.25 * a.H / a.S) * k, op = ramp(t, 0.44, 0.56) * (1 - ramp(t, 1.40, 1.50)), z = a.thing.front / a.S; a.foot(0, 0, 0.0, 0, s); a.foot(1, -0.235 * s, 0, 0.03, s, 0, -1.9 * op); const g = ramp(t, 0.52, 0.66) * (1 - ramp(t, 1.30, 1.44)); if (g > 0.02) a.size(1.25 * (0.7 + 0.3 * g), 1.05 * g).foot(2, 0, 0.40 * s, z + 0.05, s * 0.9, 0.02 * wave(t, 5), 0, -1.05); const u = line(t, 0.72, 1.14); if (u > 0 && u < 1) a.foot(3, mix(0, 0.7, u), 0.35 + 0.65 * toss(u, 0, 1) - 0.25 * u, z + mix(0.2, 0.9, u), 1.15, mix(0.8, -1.2, u)); void P.bucket;
    a.soft.squash(hit(t, 0.14, 0.05) + hit(t, 1.50, 0.10) + 0.012 * shake(t, 11) * g); a.face.on = 0;
  },
});

// ───────────────────────────────────────────── people
const heads: readonly (readonly [number, number, number])[] = [[0, 1.0, 0], [-0.34, 0.80, 0.05], [0.35, 0.78, 0.05], [-0.17, 0.60, 0.3], [0.20, 0.55, 0.3], [-0.40, 0.42, 0.2], [0.42, 0.38, 0.2], [0.02, 0.28, 0.4]];
gag('人口', {
  props: heads.map(() => front(P.lodger)),
  cues: heads.map((_, i) => [0.14 + i * 0.075, 'pon', { gain: 0.45, pitch: i * 2 }] as const).concat([[1.30, 'say', { who: 'child', pitch: 8 }] as never, [1.62, 'pof', { gain: 0.5 }] as never]),
  act(a, t) {
    // How many people live here? One. Two. Four. Eight. They would like to know who is asking.
    const w = a.W / a.S, h = a.H / a.S; heads.forEach(([x, y], i) => { const b = 0.14 + i * 0.075, k = pop(t, b, 1.2) * (1 - ramp(t, 1.58 + 0.02 * ((i * 3) % 8), 1.64 + 0.02 * ((i * 3) % 8))); const look = t < 0.95 ? 0.7 * Math.sin(i * 2.2 + t * 3) : -0.35 * x * 2.2; a.foot(i, x * w * 0.95, y * h * 0.92 + 0.04 + 0.10 * hit(t, 1.0, 1, 4, 6) * (i % 2 ? 1 : 0.5), 0.02, k * (0.95 - 0.07 * (i % 3)), 0.08 * Math.sin(i * 5 + t * 2), look); });
    a.soft.squash(0.025 * wave(t, 6) * hold(t, 0.14, 0.2, 0.8, 0.9) + hit(t, 1.62, 0.08)); a.face.on = 0;
  },
});
gag('大人', {
  props: [T.topHat, front(P.moustache)], her: 'shy',
  cues: [[0.14, 'pon', { pitch: -3 }], [0.34, 'boing', { gain: 0.4, pitch: 2 }], [0.62, 'cough'], [1.24, 'thud', { gain: 0.5, pitch: 6 }], [1.52, 'say', { who: 'gate', pitch: 6, gain: 0.4 }]],
  act(a, t) {
    // Ahem. Being grown up is mostly the hat. The hat is a little too big.
    const w = Math.max(0.85, a.W / a.S), k = gone(t, 1.90, 0.08), sl = ramp(t, 1.10, 1.24), up = hold(t, 0.5, 0.6, 1.08, 1.12); a.top(0, 0.02, -0.12 + plop(t, 0.04, 0.16, 0.06) * 0.9 - 0.36 * sl * (a.person ? 0.3 : 1), 0.02, pop(t, 0.04) * k * 1.35 * w, 0.06 - 0.10 * sl); a.on(1, 0, -0.17, pop(t, 0.32) * k * 1.05, 0.05 * wave(t, 5) * hold(t, 0.6, 0.64, 0.76, 0.8)); a.soft.squash(hit(t, 0.16, 0.08) - 0.10 * up + hit(t, 1.24, 0.08)); a.soft.bow = -0.10 * up; const f = a.face; here(a, t); f.heavy = 0.5 * hold(t, 0.4, 0.5, 1.1, 1.2); f.brows = 1; f.up = 0.7 * up; f.frown = 0.3; f.one = 0.5 * up; f.lx = 0.6 * up; if (t > 1.20) f.on *= a.person ? 1 : 1; if (t > 1.22) { f.eyes(0); } f.my = -0.02;
  },
});
gag('女手', {
  props: [front(Q.brush), P.hand('#f3cfa9', 'skin')], her: 'look',
  cues: [[0.12, 'pon', { gain: 0.4, pitch: 6 }], [0.34, 'brushdown'], [0.80, 'brushup'], [0.98, 'brushdown', { pitch: 4 }], [1.30, 'brushup', { pitch: 4 }], [1.36, 'sparkle', { gain: 0.5 }]],
  fx: [[0.36, (a, m) => { const p = a.at(0.05 * a.S, a.H + 0.52 * a.S, 0.1); m.signs.add('女', p[0], p[1], p[2], { size: 0.52 * a.S, up: 0, sway: 0, life: 0.86, color: m.ink(p) }); }], [1.02, (a, m) => { const p = a.at(0.05 * a.S, a.H + 0.52 * a.S, 0.1); m.signs.add('め', p[0], p[1], p[2], { size: 0.56 * a.S, up: 0, sway: 0, life: 0.96, color: m.ink(p) }); }], [1.34, (a, m) => m.sparkle(a.above(0.52, 0.05), { size: 0.5 * a.S, n: 5, quiet: true })]],
  act(a, t) {
    // "Women's hand": what people called the round letters that women wrote 女 with, faster and faster, until it was め.
    const k = pop(t, 0.10) * gone(t, 1.88, 0.08), w1 = hold(t, 0.34, 0.38, 0.76, 0.82), w2 = hold(t, 0.98, 1.02, 1.28, 1.34), q = t * 16, x = 0.05 + 0.24 * Math.sin(q) * (w1 + w2) + 0.10, y = 0.42 + 0.20 * Math.cos(q * 1.3) * (w1 + w2); a.top(0, x, y, 0.24, k * 0.95, -0.42 + 0.10 * Math.sin(q)); a.top(1, x + 0.24, y + 0.38, 0.30, k * 0.62, 0.9, 0, 0.2); a.soft.lean = 0.05 * Math.sin(q) * (w1 + w2); const f = a.face; here(a, t); f.ly = 1.15; f.lx = 0.5 * Math.sin(q) * (w1 + w2); f.mouth = t > 1.34 ? 'smile' : w1 + w2 > 0.1 ? 'flat' : 'oh'; f.mw = 0.8; f.blush = ramp(t, 1.3, 1.45); f.brows = 1; f.up = 0.4; if (t > 1.5) bliss(a, t, 1.5, 1.8);
  },
});
gag('日本', {
  props: [Q.book, free(T.disk(0.30, '#df6138')), Q.page], her: 'bow',
  cues: [[0.12, 'thud', { gain: 0.5, pitch: 6 }], [0.30, 'page'], [0.52, 'light', { gain: 0.8 }], [1.00, 'rin', { gain: 0.6 }], [1.70, 'fold', { gain: 0.6 }]],
  fx: [[0.60, (a, m) => m.rays(a.above(0.52), { size: 0.55 * a.S, n: 14, spread: 4.2, color: '#d79b2c' })]],
  act(a, t) {
    // Open the book where it says "origin of the sun".
    const w = Math.max(0.9, a.W / a.S * 1.1), k = gone(t, 1.84, 0.1), cl = 1 - ramp(t, 1.62, 1.74), op = pop(t, 0.10) * k; a.size(0.25 + 0.75 * cl, 1).top(0, 0, 0.0 + plop(t, 0.02, 0.14, 0.1) * 0.8, 0.02, op * w * 1.05, 0, 0, 0.45); const pg = line(t, 0.28, 0.46); if (pg > 0 && pg < 1) a.top(2, 0, 0.04, 0.03, w * 1.05, PI * pg, 0, 0.45); const up = pop(t, 0.44, 0.5) * (1 - ramp(t, 1.52, 1.66)); if (up > 0.02) a.top(1, 0, -0.10 + 0.62 * up, -0.12, Math.min(1, up * 1.3) * 1.15); const bow = hold(t, 1.10, 1.24, 1.42, 1.54); a.soft.bow = 0.30 * bow; a.soft.squash(hit(t, 0.14, 0.08)); const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.2, 0.3, 1.0, 1.08); f.mouth = t < 0.5 ? 'oh' : 'smile'; f.mw = 0.9; f.brows = 1; f.up = 0.6 * hold(t, 0.4, 0.5, 1.0, 1.1); f.blush = 0.8 * ramp(t, 0.6, 0.9); if (bow > 0.4) asleep(a, t, 1.1, 1.54);
  },
});

// ───────────────────────────────────────────── fireworks, birds, the river
gag('火花', {
  props: [free(P.star('#ff9e45', 0.16)), free(P.star('#ffd98c', 0.12))], her: 'surprise',
  cues: [[0.10, 'light', { gain: 0.5 }], [0.24, 'sparkle', { pitch: 4 }], [0.52, 'sparkle', { pitch: 7 }], [0.84, 'sparkle', { pitch: 9 }], [1.20, 'sparkle', { pitch: 5, gain: 0.6 }], [1.60, 'snuff', { gain: 0.7, pitch: 6 }]],
  fx: [...Array.from({ length: 11 }, (_, i) => [0.18 + i * 0.12, (a: Act, m: import('../magic').Magic) => { const p = a.above(0.16); m.rays(p, { size: (0.30 + 0.22 * m.rnd()) * a.S, n: 7, color: i % 2 ? '#e67c35' : '#d79b2c', from: 0.5 }); for (let k = 0; k < 3; k++) { const q = m.rnd() * 6.28; m.bit(false, p[0], p[1], p[2], Math.cos(q) * 2.4 * a.S, (Math.sin(q) + 0.5) * 2.2 * a.S, 0.4, { shape: 'gold', kind: 'metal', color: '#e3b653', size: 0.045 * a.S, pull: 4, drag: 1.6, spin: 8, life: 0.7, from: 1, to: 0 }); } }] as const), [1.62, (a, m) => m.smoke(a.above(0.05), { size: 0.35 * a.S, n: 3 })]],
  act(a, t) {
    // The small fireworks that you hold in your hand. Do not hold it by this end.
    const k = pop(t, 0.10) * (1 - ramp(t, 1.50, 1.62)), j = 1 + 0.25 * shake(t, 15); a.top(0, 0, 0.16, 0.1, k * j * 1.5, t * 9); a.top(1, 0, 0.16, 0.16, k * j * 1.4, -t * 11); a.soft.squash(0.012 * shake(t, 13) * k); a.soft.x = 0.01 * a.S * shake(t, 19) * k; const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.1, 0.18, 1.6, 1.66); f.mouth = t < 1.6 ? 'oh' : 'flat'; startled(a, t, 0.12, 1.55); f.blush = 0.8 * k; f.blink(t, 0.7); f.blink(t, 1.7);
  },
});
gag('花火', {
  props: [free(R.rocket), P.flame], her: 'look',
  cues: [[0.10, 'thud', { gain: 0.4, pitch: 7 }], [0.24, 'fire', { gain: 0.5, pitch: 6 }], [0.58, 'rocket'], [1.02, 'drum', { pitch: -4 }], [1.06, 'sparkle', { gain: 0.9 }], [1.36, 'sparkle', { gain: 0.5, pitch: 5 }]],
  fx: [[0.60, (a, m) => m.puff(a.above(0.1), { size: 0.45 * a.S, n: 8, quiet: true })], [1.02, (a, m) => { const p = a.above(1.45); m.rays(p, { size: 0.95 * a.S, n: 20, from: 0.45, color: '#cf4c28' }); m.rays(p, { size: 0.6 * a.S, n: 14, from: 0.45, color: '#d79b2c' }); m.gold(p, { size: 1.2 * a.S, n: 22, quiet: true, floor: a.thing.y }); for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283, v = (i % 2 ? 2.6 : 3.6) * a.S; m.bit(false, p[0], p[1], p[2], Math.cos(q) * v, Math.sin(q) * v + 0.4, 0, { shape: 'petal', kind: 'matte', color: i % 2 ? '#e67c35' : '#df6138', size: 0.10 * a.S, pull: 2.2, drag: 2.4, spin: 3, life: 1.0, from: 1, to: 0 }); } }], [1.20, (a, m) => m.sparkle(a.above(1.45), { size: 1.1 * a.S, n: 9, quiet: true })]],
  act(a, t) {
    // Flower and fire. Please step back.
    const u = fall(t, 0.58, 1.02), k = pop(t, 0.08), w = Math.max(0.8, a.W / a.S); if (t < 1.02) a.top(0, 0.02 * shake(t, 17) * ramp(t, 0.3, 0.58) + 0.06 * Math.sin(u * 12), -0.02 + 1.45 * u, 0, k * w * 1.05, 0.03 * shake(t, 13)); if (t > 0.22 && t < 1.02) a.size(0.8, -(0.55 + 0.2 * wave(t, 9)) * (0.4 + ramp(t, 0.5, 0.62))).top(1, 0.10, -0.32 * w + 0.34 + 1.45 * u, 0.06, 0.62 * w); a.soft.squash(0.12 * hold(t, 0.34, 0.5, 0.56, 0.6) - 0.10 * hit(t, 0.58, 1) + hit(t, 1.02, 0.05)); const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.08, 0.14, 1.9, 2); f.mouth = t < 0.5 ? 'wavy' : t < 1.1 ? 'oh' : 'smile'; f.brows = 1; f.up = 0.8 * hold(t, 0.56, 0.62, 1.7, 1.8); f.frown = -0.7 * hold(t, 0.2, 0.3, 0.56, 0.6); ouch(a, t, 0.32, 0.56); startled(a, t, 0.98, 1.4); f.blush = ramp(t, 1.05, 1.2); if (t > 1.45) f.mw = 1.2;
  },
});
const landing = (two: boolean): ActDef => ({
  props: [free(P.bird), free(P.wing), free(P.bird), free(P.wing)],
  cues: two ? [[0.12, 'flutter', { gain: 0.6 }], [0.42, 'tick', { gain: 0.5 }], [0.62, 'flutter', { gain: 0.6, pitch: 3 }], [0.96, 'tick', { gain: 0.6 }], [1.02, 'say', { who: 'child', pitch: 13 }], [1.24, 'say', { who: 'child', pitch: 10 }], [1.50, 'flutter', { gain: 0.8 }]] : [[0.12, 'flutter', { gain: 0.6 }], [0.46, 'tick', { gain: 0.5 }], [0.86, 'say', { who: 'child', pitch: 12 }], [1.10, 'say', { who: 'child', pitch: 15 }], [1.56, 'flutter', { gain: 0.8 }]],
  fx: [[two ? 1.5 : 1.56, (a, m) => m.feathers(a.above(0.2), { size: 0.5 * a.S, n: 2, floor: a.thing.y })]],
  act(a, t) {
    // One bird. Small birds are counted in wings. (Two birds need more room than there is.)
    const one = (i: number, b: number, land: number, x0: number, off: number, side: number): void => { const u = ramp(t, b, land), v = ramp(t, off, off + 0.42), bob = 0.03 * Math.abs(wave(t, 2.1, i)) * (u >= 1 && v <= 0 ? 1 : 0), x = mix(side * 1.7, x0, u) - side * 0 + side * 1.6 * v * (two && i === 0 ? -1 : 1), y = 0.18 + 1.1 * (1 - u) * (1 - u) + 1.2 * v * v + bob, fl = u < 0.97 || v > 0 ? Math.sin(t * 58) : 0, ry = v > 0 ? (side > 0 !== (two && i === 0) ? 0 : PI) : side > 0 ? PI : 0, s = 1.0 * pop(t, b, 2) * (1 - ramp(v, 0.85, 1)); a.top(i, x, y, 0.08, s, 0.12 * wave(t, 1.3, i) * (u >= 1 ? 1 : 0), ry); a.top(i + 1, x, y + 0.05, 0.08, s, 0.95 * fl, ry); };
    if (two) { const push = ramp(t, 0.96, 1.10); one(0, 0.08, 0.42, -0.02 - 0.20 * push, 1.48, -1); one(2, 0.58, 0.96, 0.14 + 0.02 * push, 1.54, 1); } else one(0, 0.08, 0.46, 0, 1.54, 1);
    a.soft.squash(hit(t, two ? 0.42 : 0.46, 0.05) + (two ? hit(t, 0.96, 0.07) : 0)); const f = a.face; here(a, t); f.ly = 1.2; f.lx = two ? 0.8 * wave(t, 0.8) : 0.8 * hold(t, 0.1, 0.2, 0.4, 0.5) + 0.8 * ramp(t, 1.6, 1.7); f.mouth = t < 0.4 ? 'oh' : 'smile'; f.brows = 1; f.up = 0.5 + (two ? 0.4 * hold(t, 0.96, 1, 1.3, 1.4) : 0); f.blush = 0.7 * hold(t, 0.6, 0.8, 1.5, 1.6); if (t > 1.2 && t < 1.42) bliss(a, t, 1.2, 1.42);
  },
});
gag('一羽', landing(false)); gag('二羽', landing(true));
const stream = (up: boolean): ActDef => ({
  props: [free(R.sea), front(P.armStick), front(P.armStick)],
  cues: up ? [[0.10, 'pool', { gain: 0.6 }], [0.34, 'splash', { gain: 0.5, pitch: 4 }], [0.56, 'splash', { gain: 0.5, pitch: 5 }], [0.78, 'splash', { gain: 0.5, pitch: 6 }], [1.00, 'splash', { gain: 0.5, pitch: 7 }], [1.30, 'cough', { gain: 0.5 }], [1.40, 'whoosh', { gain: 0.5, pitch: -4 }]] : [[0.10, 'pool', { gain: 0.6 }], [0.40, 'whoosh', { gain: 0.5 }], [1.24, 'splash', { gain: 0.6 }]],
  fx: Array.from({ length: 12 }, (_, i) => [0.14 + i * 0.12, (a: Act, m: import('../magic').Magic) => { const p = a.ground(-1.4 + m.rnd() * 1.2, 0.5 + m.rnd() * 0.5), r = a.app.cam.right; m.mark('streak', p[0], p[1] + 0.05, p[2], r.x * 3.4 * a.S, 0, r.z * 3.4 * a.S, { size: 0.09 * a.S, stretch: 3.2, lie: 'flight', life: 0.5, color: '#5d93b8', alpha: 0.85 }); }] as const),
  act(a, t) {
    // Down the river goes by itself. Up the river is work.
    const w = Math.max(1.35, a.W / a.S * 1.3), k = pop(t, 0.08) * (1 - ramp(t, 1.80, 1.93)), s = a.soft; a.size(w * k * 1.25, 1, w * k * 0.7).foot(0, 0, 0.01, 0.06, k > 0.02 ? 1 : 0); s.y = 0.03 * a.S * wave(t, 1.5); const f = a.face; here(a, t);
    if (up) { const st = hold(t, 0.26, 0.34, 1.16, 1.24), q = (t - 0.3) * 4.5 * PI * 2 * 0.5; s.x = a.S * (-0.42 * ramp(t, 0.30, 1.16) + 0.62 * ramp(t, 1.30, 1.66)) * (1 - ramp(t, 1.8, 1.95)); s.lean = -0.14 * st + 0.18 * hold(t, 1.32, 1.4, 1.64, 1.7); for (const d of [-1, 1]) { const th = Math.sin(q + (d > 0 ? PI : 0)); a.size(0.8, 0.52 * st).foot(d < 0 ? 1 : 2, d * 0.30 * a.W / a.S - 0.1, 0.42 * a.H / a.S, 0.05, st > 0.02 ? 1 : 0, 0.9 + 0.8 * th); } f.lx = -1.0 * st; f.mouth = t < 1.2 ? 'wavy' : 'oh'; f.brows = 1; f.frown = 0.9 * st - 0.6 * ramp(t, 1.24, 1.32); f.blush = ramp(t, 0.4, 1.0) * (1 - ramp(t, 1.7, 1.8)); f.sweat = hold(t, 0.6, 0.7, 1.6, 1.7); ouch(a, t, 0.62, 1.12); }
    else { s.x = a.S * 0.75 * ramp(t, 0.30, 1.24) * (1 - ramp(t, 1.66, 1.92)); s.lean = 0.10 * wave(t, 1.1) * k + 0.12 * hold(t, 0.3, 0.4, 1.1, 1.2); s.squash(hit(t, 1.24, 0.08)); f.lx = 0.5; f.mouth = 'smile'; f.mw = 1.1; f.blush = 0.8 * ramp(t, 0.3, 0.6); bliss(a, t, 0.44, 1.20); if (t > 1.24) { f.lx = -1; } }
  },
});
gag('川上', stream(true)); gag('川下', stream(false));
gag('天の川', {
  props: [P.star('#f0cf7c', 0.12), P.star('#e3b653', 0.10), P.star('#fbe6ab', 0.13), P.star('#e3b653', 0.09), P.star('#f0cf7c', 0.12), P.star('#e3b653', 0.10), P.star('#fbe6ab', 0.12)], shadow: false, her: 'look',
  cues: [[0.10, 'rin', { gain: 0.4 }], [0.26, 'rin', { gain: 0.4, pitch: 2 }], [0.42, 'rin', { gain: 0.4, pitch: 4 }], [0.58, 'rin', { gain: 0.4, pitch: 7 }], [0.74, 'rin', { gain: 0.4, pitch: 9 }], [1.20, 'sparkle', { gain: 0.4 }]],
  fx: Array.from({ length: 9 }, (_, i) => [0.12 + i * 0.09, (a: Act, m: import('../magic').Magic) => { const u = i / 8, p = a.above(0.45 + 0.75 * Math.sin(u * PI), mix(-1.2, 1.2, u)); m.sparkle(p, { size: 0.32 * a.S, n: 3, quiet: true }); }] as const),
  act(a, t) {
    // The river of heaven, just wide enough for one.
    for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, k = pop(t, 0.10 + 0.10 * i) * gone(t, 1.66 + 0.03 * i, 0.12); a.top(i, mix(-1.15, 1.15, u), 0.42 + 0.78 * Math.sin(u * PI) + 0.03 * wave(t, 0.8, i * 0.3), 0.05, k * (1.2 + 0.25 * wave(t, 2.2, i * 0.37)), 0.4 * wave(t, 0.5, i * 0.2)); } const f = a.face; here(a, t); f.ly = 1.25; f.lx = mix(-1, 1, line(t, 0.1, 0.8)) * (1 - ramp(t, 0.8, 1.0)); f.mouth = t < 0.9 ? 'oh' : 'smile'; f.mw = 0.8; f.brows = 1; f.up = 0.7; f.wide = 1.12; f.blush = 0.6 * ramp(t, 0.7, 1.0); f.blink(t, 1.2);
  },
});

// ───────────────────────────────────────────── words
const leaves = [0.20, 0.34, 0.47, 0.59, 0.70, 0.81, 0.92, 1.03];
gag('言葉', {
  props: leaves.map((_, i) => free(P.leaf(0.24, 0.36, ['#9bb062', '#cf4c28', '#e67c35', '#74b088'][i % 4]))),
  cues: leaves.map((s, i) => [s, 'say', { who: 'gate' as const, pitch: 5 + (i % 5) * 2, gain: 0.5 }] as const),
  fx: [[1.10, (a, m) => m.leaves(a.at(0.6 * a.S, 0.4 * a.S, a.thing.front + 0.2), { size: 0.6 * a.S, n: 4, green: true, quiet: false, floor: a.thing.y })]],
  act(a, t) {
    // "Word" is written: the leaves of speech. Here is why.
    const z = a.thing.front / a.S + 0.25, my = (a.eyes - 0.26 * a.head) / a.S; leaves.forEach((s, i) => { const u = line(t, s, s + 0.85), d = i % 2 ? 1 : -1, v = 0.75 + 0.5 * dice(i, 4); if (u <= 0 || u >= 1) return; const x = d * (0.15 + 1.05 * v * u) + 0.10 * Math.sin(u * 10 + i), y = my + 0.85 * v * toss(u, 0, 1.25) - (my - 0.03) * u * u; a.foot(i, x, y, z + 0.35 * u, 0.95 * pop(u, 0, 0.6) * (1 - ramp(u, 0.86, 1)), -d * (0.6 + 5 * u), 1.2 * Math.sin(u * 9 + i), 0.4); });
    const talk = hold(t, 0.16, 0.2, 1.10, 1.16), flap = Math.abs(Math.sin(t * 27)); a.soft.squash(-0.025 * flap * talk); a.soft.bow = 0.08 * talk; const f = a.face; here(a, t); f.mouth = talk > 0.1 ? 'big' : 'smile'; if (talk > 0.1) { f.mw = 0.66; f.mh = 0.16 + 0.42 * flap; } f.lx = 0.8 * Math.sin(t * 7) * talk; f.ly = -1 * hold(t, 1.2, 1.28, 1.8, 1.9); f.brows = 1; f.up = 0.6 * flap * talk; f.blush = 0.7 * ramp(t, 0.9, 1.2); if (t > 1.6) bliss(a, t, 1.6, 1.9);
  },
});
gag('手紙', {
  props: [front(T.letterCard), front(T.flap), front(R.heart)], her: 'reach',
  cues: [[0.16, 'flutter', { gain: 0.6 }], [0.50, 'unfold'], [0.96, 'drum', { gain: 0.35, pitch: 6 }], [1.09, 'drum', { gain: 0.25, pitch: 3 }], [1.40, 'fold'], [1.62, 'stamp', { gain: 0.6 }]],
  act(a, t) {
    // Somebody wrote to it. Nobody has ever written to it.
    const inn = ramp(t, 0.04, 0.38), k = pop(t, 0.04, 1.4) * gone(t, 1.88, 0.08), h = a.H / a.S, x = 1.4 * (1 - inn) + 0.16 * Math.sin(inn * 9) * (1 - inn), y = 0.28 * h + 1.1 * (1 - inn), z = 0.26; const op = ramp(t, 0.48, 0.60) * (1 - ramp(t, 1.38, 1.48)); a.foot(0, x, y, z, k, 0.5 * (1 - inn)); a.size(1, 1 - 2 * op).foot(1, x, y + 0.205 * k, z + 0.03, k, 0.5 * (1 - inn)); const b = hit(t, 0.96, 1, 3, 9) + 0.6 * hit(t, 1.09, 1, 3, 10), hk = pop(t, 0.90) * (1 - ramp(t, 1.34, 1.42)); if (hk > 0.01) a.foot(2, 0, y + 0.42 * Math.min(1, hk), z + 0.06, hk * (0.62 + 0.12 * b), 0.08 * wave(t, 1)); const hug = hold(t, 1.50, 1.62, 1.86, 1.97); a.soft.bow = 0.16 * hug; a.soft.squash(0.08 * hug); const f = a.face; here(a, t); f.lx = 1.0 * hold(t, 0.06, 0.1, 0.3, 0.4); f.ly = 0.6 * hold(t, 0.06, 0.1, 0.2, 0.3) - 1.1 * hold(t, 0.38, 0.44, 1.44, 1.5); f.mouth = t < 0.5 ? 'oh' : t < 0.92 ? 'flat' : 'smile'; f.mw = 0.7; f.my = 0.06; f.brows = 1; f.up = 0.7 * hold(t, 0.1, 0.2, 0.9, 1.0); f.blush = ramp(t, 0.92, 1.1); if (t > 1.5) bliss(a, t, 1.5, 1.95);
  },
});
gag('大好き', {
  props: [R.heart, R.heart, R.heart], her: 'shy',
  cues: [[0.16, 'drum', { gain: 0.4, pitch: 5 }], [0.29, 'drum', { gain: 0.3, pitch: 2 }], [0.60, 'pon', { gain: 0.5, pitch: 7 }], [0.80, 'pon', { gain: 0.5, pitch: 9 }], [1.00, 'pon', { gain: 0.5, pitch: 12 }], [1.10, 'rin', { gain: 0.5, pitch: 5 }]],
  fx: [[1.02, (a, m) => m.petals(a.above(0.5), { size: 0.9 * a.S, n: 12, floor: a.thing.y })]],
  act(a, t) {
    // Nobody has explained this word to it, either. It understands it at once.
    ([[0.60, -0.30, 0.34], [0.80, 0.30, 0.46], [1.00, 0, 0.72]] as const).forEach(([b, x, y], i) => { const u = t - b; a.top(i, x + 0.05 * Math.sin(u * 5), y * Math.min(1, u * 3) + 0.10 * u, 0.1, pop(t, b) * gone(t, 1.74 + 0.05 * i, 0.12) * (0.62 + 0.26 * i * 0.5 + 0.05 * wave(t, 2.4, i * 0.3)), 0.14 * Math.sin(u * 4 + i)); }); const s = a.soft; s.squash(hit(t, 0.16, 0.04) + hit(t, 0.29, 0.03) - 0.07 * hold(t, 0.4, 0.6, 1.6, 1.8)); s.lean = 0.14 * a.near * hold(t, 0.5, 0.8, 1.6, 1.8); const f = a.face; here(a, t); f.lx = a.near * hold(t, 0.1, 0.2, 0.5, 0.6); f.mouth = 'smile'; f.mw = 0.9 + 0.3 * ramp(t, 0.6, 1.0); f.blush = 1.2 * ramp(t, 0.2, 0.6); f.wide = 1 + 0.14 * hold(t, 0.1, 0.2, 0.5, 0.6); bliss(a, t, 0.62, 1.95);
  },
});

/** Everything else: words in sounds, names, things a stone has never heard of. It really tries. */
gag('?', {
  cues: [[0.20, 'say', { who: 'stone', pitch: 6, gain: 0.6 }], [0.70, 'tick', { gain: 0.4 }], [1.30, 'say', { who: 'stone', pitch: 2, gain: 0.6 }]],
  fx: [[0.52, (a) => a.sign('？', 0.36, 0.14, { size: 0.40, up: 0.22, life: 1.0 })]],
  act(a, t) {
    // It has been called many things today. It thinks about this one. No.
    const tilt = hold(t, 0.18, 0.34, 0.92, 1.04), no = hold(t, 1.18, 1.24, 1.66, 1.72), sh = Math.sin((t - 1.2) * 16) * no; a.soft.lean = 0.20 * tilt; a.soft.twist = 0.35 * sh; a.soft.x = 0.03 * a.S * sh; a.soft.squash(0.10 * hold(t, 1.70, 1.76, 1.86, 1.94)); const f = a.face; here(a, t); f.brows = 1; f.one = 0.9 * tilt; f.lx = -0.9 * hold(t, 0.42, 0.48, 0.60, 0.66) + 0.9 * hold(t, 0.66, 0.72, 0.86, 0.92) + 0.5 * sh; f.ly = 0.8 * tilt; f.mouth = 'flat'; f.mw = 0.8; f.mx = 0.03 * sh; f.frown = -0.5 * no; f.blink(t, 1.06);
  },
});
