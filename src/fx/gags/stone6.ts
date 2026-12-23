/** Act IV: the four seasons, the five trees, the stones on the summit road, the elders, and what a stone thinks. */
import { bump, dice, fall, gone, hit, hold, line, mix, plop, pop, ramp, shake, toss, wave } from '../curves';
import type { Prop, PropUse } from '../cast';
import type { Magic } from '../magic';
import * as P from '../props';
import * as Q from '../props2';
import * as R from '../props3';
import * as T from '../props4';
import { gag } from '../registry';
import type { Act } from '../act';
import { asleep, bliss, here, ouch, startled } from './_';

const PI = Math.PI;
const front = (p: Prop): PropUse => ({ p, front: true }), free = (p: Prop): PropUse => ({ p, free: true });
/** Strokes of wind that pass by, to the right (dir 1) or to the left. */
const gust = (from: number, to: number, dir = 1, every = 0.07, far = 1.5) => Array.from({ length: Math.round((to - from) / every) }, (_, i) => [from + i * every, (a: Act, m: Magic) => { const p = a.at(-dir * far * a.S, a.H * (0.12 + 1.15 * m.rnd()), (m.rnd() - 0.35) * 0.6 * a.S), r = a.app.cam.right, v = dir * (5.5 + 2 * m.rnd()) * a.S; m.mark('streak', p[0], p[1], p[2], r.x * v, (m.rnd() - 0.5) * 0.4 * a.S, r.z * v, { size: (0.11 + 0.06 * m.rnd()) * a.S, stretch: 3.2, lie: 'flight', life: 0.42, alpha: 0.65, from: 0.8 }); }] as const);

// ───────────────────────────────────────────── the four seasons
gag('春', {
  props: [front(R.butterfly), front(R.butterWing), front(R.butterWing)],
  cues: [[0.20, 'rin', { gain: 0.35, pitch: 9 }], [0.70, 'pon', { gain: 0.35, pitch: 12 }], [1.02, 'sneeze', { pitch: 4 }], [1.62, 'cough', { gain: 0.3, pitch: 6 }]],
  fx: [[0.12, (a, m) => m.petals(a.above(0.7), { size: 0.9 * a.S, n: 8, floor: a.thing.y })], [1.54, (a, m) => { m.petals(a.at(0, a.eyes - 0.1 * a.S, a.thing.front + 0.2), { size: 0.9 * a.S, n: 16, floor: a.thing.y }); m.rays(a.belly(0.4), { size: 0.6 * a.S, n: 10 }); }]],
  act(a, t) {
    // The first butterfly of the year sits down on its nose. Nobody breathe.
    const inn = ramp(t, 0.12, 0.68), out = ramp(t, 1.54, 1.90), x = mix(-1.5, 0.0, inn) + 0.16 * Math.sin(t * 11) * (1 - inn) + 1.5 * out, y = mix(0.75, -0.02, inn) + 0.12 * Math.sin(t * 17) * (1 - inn) + 1.0 * out, fl = inn < 1 || out > 0 ? 0.2 + 1.1 * Math.abs(Math.sin(t * 24)) : 0.45 + 0.35 * wave(t, 1.8), s = 1.18 * pop(t, 0.10, 2) * gone(t, 1.92, 0.07), rz = -0.5 * (1 - inn) - 0.6 * out; a.on(0, x, y, s, rz, 0, 0, 0.16); a.on(1, x, y, s, rz, -fl, 0, 0.16); a.on(2, x, y, s, rz, PI + fl, 0, 0.16);
    const itch = hold(t, 0.98, 1.30, 1.50, 1.54); a.soft.squash(-0.15 * itch + 0.02 * shake(t, 9) * itch + hit(t, 1.54, 0.24)); a.soft.bow = -0.30 * itch + 0.4 * bump(t, 1.52, 1.72); const f = a.face; here(a, t); f.lx = -1.1 * hold(t, 0.12, 0.2, 0.44, 0.62) + 1.1 * ramp(t, 1.70, 1.76); f.ly = 0.9 * hold(t, 0.12, 0.2, 0.5, 0.66) - 0.5 * hold(t, 0.66, 0.72, 1.0, 1.1) + ramp(t, 1.70, 1.76); f.cross = 1.05 * hold(t, 0.64, 0.72, 1.46, 1.5); f.mouth = t < 0.7 ? 'smile' : t < 1.0 ? 'flat' : t < 1.52 ? 'oh' : t < 1.68 ? 'big' : 'flat'; f.mw = t < 0.7 ? 1 : 0.7; f.mh = t > 1.5 && t < 1.68 ? 0.6 : 1; f.brows = 1; f.up = 0.8 * hold(t, 0.66, 0.74, 1.5, 1.54); f.frown = -0.7 * itch; f.l = f.r = 1 - 0.45 * itch; f.blush = hold(t, 0.3, 0.5, 0.9, 1) + ramp(t, 1.62, 1.7); ouch(a, t, 1.50, 1.70);
  },
});
gag('夏', {
  props: [free(P.sun), front(Q.tongue), free(Q.fan), free(R.cicada)],
  cues: [[0.10, 'light', { gain: 0.6 }], [0.30, 'ornament', { gain: 0.5, pitch: 6 }], [0.42, 'bubble', { gain: 0.4, pitch: -5 }], [1.02, 'pon', { gain: 0.5, pitch: 5 }], [1.10, 'flutter', { gain: 0.5 }], [1.30, 'rin', { pitch: 9 }], [1.62, 'boing', { gain: 0.5, pitch: 5 }]],
  fx: [[0.12, (a, m) => m.rays(a.above(0.75, 0.3), { size: 0.62 * a.S, n: 13, color: '#d79b2c' })], [0.75, (a, m) => m.drip(a.at(-0.4 * a.W, a.H * 0.5, a.thing.front * 0.7), { size: 0.07 * a.S, color: '#8fc4dc', quiet: true, floor: a.thing.y })], [0.95, (a, m) => m.drip(a.at(0.42 * a.W, a.H * 0.4, a.thing.front * 0.7), { size: 0.07 * a.S, color: '#8fc4dc', quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // Thirty-six degrees in the shade, and no shade. It melts. Then somebody moves the air a little.
    const m = ramp(t, 0.22, 0.98) * (1 - pop(t, 1.60, 0.9)), w = a.W / a.S, s = a.soft; s.su *= 1 - 0.56 * m; s.sr *= 1 + 0.42 * m; s.sn *= 1 + 0.24 * m; s.lean = 0.10 * m + 0.03 * wave(t, 1.2) * m; s.wave = 0.02 * a.S * m; s.phase = t * 3; a.top(0, 0.30, 0.74 + 0.3 * m, -0.4, pop(t, 0.08) * gone(t, 1.86, 0.1) * 1.05, 0.35 * t); const fa = pop(t, 1.00) * gone(t, 1.88, 0.08); a.foot(2, -0.5 * w - 0.46, 0.34, 0.35, fa * 1.2, 0.35 + 0.40 * wave(t, 3.6) * hold(t, 1.1, 1.16, 1.8, 1.86), 0.4); const ci = line(t, 0.16, 0.34); a.foot(3, mix(1.6, 0.30 * w, ci), mix(1.6, 0.80 * a.H / a.S, ci) - 0.42 * a.H / a.S * m, 0.12, pop(t, 0.16, 2) * gone(t, 1.62, 0.1) * 1.05, 0.10 * shake(t, 26) * hold(t, 0.36, 0.4, 1.0, 1.04) - 0.5);
    const f = a.face; here(a, t); f.heavy = 0.75 * m; f.mouth = t < 0.4 ? 'flat' : t < 1.6 ? 'oh' : 'smile'; f.mw = 1.1; f.ly = -0.5 * m; f.cross = 0.4 * m; f.sweat = hold(t, 0.3, 0.42, 1.4, 1.6); f.sweatY = 0.35 * line(t, 0.3, 1.2); f.brows = 1; f.frown = -0.9 * m; f.blush = 1; if (m > 0.55) a.on(1, 0.04, -0.29, 1.0 * Math.min(1, m * 1.1), 0.1 + 0.05 * wave(t, 3)); if (t > 1.24 && t < 1.92) bliss(a, t, 1.24, 1.92);
  },
});
gag('秋', {
  props: [free(R.chestnut), free(R.chestnut), free(R.chestnut)],
  cues: [[0.34, 'thud', { gain: 0.6, pitch: 9 }], [0.78, 'thud', { gain: 0.6, pitch: 11 }], [1.26, 'clap', { gain: 0.5, pitch: 4 }], [1.40, 'tick', { gain: 0.6 }], [1.54, 'tick', { gain: 0.6, pitch: -2 }]],
  fx: [[0.06, (a, m) => m.leaves(a.above(0.9), { size: 1.0 * a.S, n: 10, quiet: true, floor: a.thing.y })], [0.34, (a, m) => m.rays(a.above(0.02), { size: 0.3 * a.S, n: 7, spread: 3 })], [0.78, (a, m) => m.rays(a.above(0.02), { size: 0.3 * a.S, n: 7, spread: 3 })], [0.8, (a, m) => m.leaves(a.above(0.9), { size: 0.9 * a.S, n: 7, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // Autumn. Tok. Everything falls down in autumn. Tok. Some of it is good to eat.
    const H: readonly (readonly [number, number, number])[] = [[0.14, 0.34, 1], [0.58, 0.78, -1]]; H.forEach(([b, c, d], i) => { const u = fall(t, b, c), v = line(t, c, c + 0.5); if (t > b && v < 1) a.top(i, 0.04 * d + d * 1.25 * v, t < c ? 2.0 * (1 - u) + 0.1 : 0.10 + 0.55 * toss(v, 0, 1.0) - (a.H / a.S) * v * v, 0.1 + 0.3 * v, 1.25 * (1 - ramp(v, 0.8, 1)), d * v * 9); }); const c3 = fall(t, 1.08, 1.26); if (t > 1.06 && t < 1.27) a.on(2, 0, 1.9 * (1 - c3) - 0.16, 1.2, 0, 0, 0, 0.2);
    const chew = hold(t, 1.28, 1.32, 1.62, 1.68), op = hold(t, 0.98, 1.08, 1.22, 1.27); a.soft.squash(hit(t, 0.34, 0.10) + hit(t, 0.78, 0.11) - 0.12 * op + 0.05 * wave(t, 6.6) * chew); a.soft.bow = -0.22 * op; const f = a.face; here(a, t); ouch(a, t, 0.33, 0.48); ouch(a, t, 0.77, 0.92); f.ly = 1.2 * hold(t, 0.50, 0.54, 0.74, 0.78) + 1.2 * hold(t, 0.92, 0.98, 1.22, 1.27); f.mouth = op > 0.05 ? 'big' : chew > 0.1 ? (wave(t, 6.6) > 0 ? 'flat' : 'wavy') : t > 1.66 ? 'smile' : 'flat'; if (op > 0.05) { f.mw = 0.9; f.mh = 0.75 * op; f.my = 0.06; } f.brows = 1; f.frown = 0.8 * hold(t, 0.5, 0.56, 0.76, 0.8) ; f.up = 0.6 * op; f.blush = ramp(t, 1.3, 1.45); bliss(a, t, 1.32, 1.66);
  },
});
gag('冬', {
  props: [free(R.quilt), free(R.teaTray), free(R.mandarin), front(R.icicle)], her: 'shiver',
  cues: [[0.04, 'snowfall', { gain: 0.5 }], [0.14, 'ornament', { gain: 0.4, pitch: 9 }], [0.70, 'pof', { gain: 0.8, pitch: -3 }], [0.84, 'thud', { gain: 0.4, pitch: 7 }], [1.00, 'pon', { gain: 0.6, pitch: 5 }]],
  fx: [[0.02, (a, m) => { for (let i = 0; i < 14; i++) { const p = a.at((m.rnd() - 0.5) * 2.0 * a.S, a.H + (0.2 + m.rnd()) * a.S, (m.rnd() - 0.4) * 0.9 * a.S); m.bit(true, p[0], p[1], p[2], -0.25, -0.7, 0, { color: '#ffffff', kind: 'paper', size: (0.02 + 0.025 * m.rnd()) * a.S, life: 1.5, from: 1, to: 0.6 }, i * 0.05); } }]],
  act(a, t) {
    // The Japanese answer to winter is a table with a quilt and a mandarin on top. Nobody has ever been known to leave one.
    const cold = hold(t, 0.08, 0.18, 0.62, 0.70), k = pop(t, 0.66, 0.9) * (1 - ramp(t, 1.80, 1.92)), w = a.W / a.S * 1.12, h = a.H / a.S; const y = 1.4 * (1 - fall(t, 0.56, 0.70)), q = 0.62 * h; if (t > 0.55) { a.size(w * 0.92, Math.max(0.2, q / 0.56), w * 0.86).foot(0, 0, y, 0.0, k && Math.min(1, k)); } void Q;
    const tr = plop(t, 0.66, 0.84, 0.08); if (t > 0.66) a.size(w * 0.9, 1, w * 0.9).top(1, 0, -0.05 + 1.3 * tr, 0, k); if (t > 0.8) a.top(2, 0, 0.13 + 1.2 * plop(t, 0.80, 1.00, 0.15), 0.02, k * 0.95, 0.05 * wave(t, 1.2)); a.on(3, 0.02, -0.10, pop(t, 0.16) * gone(t, 0.74, 0.1) * 0.9);
    const s = a.soft; s.x = 0.018 * a.S * shake(t, 17) * cold; s.squash(-0.05 * cold + hit(t, 0.70, 0.12) + hit(t, 1.0, 0.04) + 0.10 * hold(t, 1.0, 1.3, 1.8, 1.9) + 0.015 * wave(t, 0.8)); const f = a.face; here(a, t); f.y += a.H * 0.12 * ramp(t, 0.66, 0.76) * (a.person ? 0 : 1); f.mouth = t < 0.7 ? 'wavy' : 'smile'; f.mw = t < 0.7 ? 1 : 0.8; f.brows = t < 0.72 ? 1 : 0; f.frown = -0.8 * cold; f.sweat = 0; f.blush = 0.4 * cold + ramp(t, 0.8, 1.0); f.ly = 1.1 * hold(t, 0.72, 0.78, 0.98, 1.04); ouch(a, t, 0.30, 0.56); bliss(a, t, 1.10, 1.95);
  },
});
gag('今', {
  props: [free(R.gong), free(R.mallet)], her: 'surprise',
  cues: [[0.36, 'gong'], [1.32, 'gong', { pitch: 3 }]],
  fx: [[0.36, (a, m) => { m.rays(a.at(-(0.5 * a.W + 0.62 * a.S), a.H * 0.5 + 0.30 * a.S, 0.1), { size: 0.55 * a.S, n: 12 }); }], [1.32, (a, m) => { m.rays(a.at(-(0.5 * a.W + 0.62 * a.S), a.H * 0.5 + 0.30 * a.S, 0.1), { size: 0.62 * a.S, n: 14 }); }]],
  act(a, t) {
    // NOW! … Now what? … NOW!
    const w = a.W / a.S, k = pop(t, 0.08) * gone(t, 1.90, 0.08), g = hit(t, 0.36, 1, 7, 3) + hit(t, 1.32, 1, 7, 3), sw = 0.9 * (bump(t, 0.16, 0.36) + bump(t, 1.12, 1.32)) - 0.55 * (hold(t, 0.32, 0.36, 0.38, 0.52) + hold(t, 1.28, 1.32, 1.34, 1.48)), x = -(0.5 * w + 0.62), h = a.H * 0.5 / a.S + 0.30; a.foot(0, x, h, 0, k * 1.2, 0.05 * g, 0.35 * g); a.foot(1, x - 0.78, h - 0.62, 0.22, k * 1.1, -0.50 - 0.55 * sw);
    const j = toss(t, 0.36, 0.60) + toss(t, 1.32, 1.56), st = hold(t, 0.36, 0.40, 0.84, 0.96) + hold(t, 1.32, 1.36, 1.8, 1.9), s = a.soft; s.y = 0.28 * a.S * j; s.squash(-0.16 * st + hit(t, 0.60, 0.08) + hit(t, 1.56, 0.08) + 0.08 * hold(t, 0.94, 1.04, 1.24, 1.32)); s.x = 0.02 * a.S * shake(t, 20) * (hit(t, 0.36, 1, 0, 6) + hit(t, 1.32, 1, 0, 6)); const f = a.face; here(a, t); startled(a, t, 0.36, 0.88); startled(a, t, 1.32, 1.92); f.mouth = t < 0.36 ? 'smile' : t < 0.6 ? 'oh' : t < 0.9 ? 'flat' : t < 1.32 ? 'smile' : 'wavy'; f.lx = -1.1 * hold(t, 0.62, 0.66, 0.74, 0.78) + 1.1 * hold(t, 0.76, 0.8, 0.88, 0.92); if (t > 0.98 && t < 1.32) asleep(a, t, 0.98, 1.32); f.blush = ramp(t, 1.5, 1.6);
  },
});
gag('氷', {
  props: [free(R.iceBlock), front(T.crackLines), free(R.iceChunk), free(R.iceChunk), free(R.iceChunk), free(R.iceChunk), free(R.iceChunk), free(R.iceChunk)], her: 'shiver',
  cues: [[0.16, 'ornament', { pitch: 7 }], [0.20, 'thud', { gain: 0.5, pitch: 8 }], [0.62, 'tick', { gain: 0.5 }], [0.86, 'tick', { gain: 0.5, pitch: 2 }], [1.08, 'windtest', { gain: 0.4, pitch: 9 }], [1.36, 'ornament', { pitch: 12 }], [1.38, 'clap', { pitch: 5 }]],
  fx: [[0.20, (a, m) => m.sparkle(a.belly(0.7), { size: 0.8 * a.S, n: 8, quiet: true, color: '#7ea9bf' })], [1.38, (a, m) => { m.rays(a.belly(0.5), { size: 0.75 * a.S, n: 13 }); m.sparkle(a.belly(0.6), { size: 0.9 * a.S, n: 8, quiet: true, color: '#7ea9bf' }); }]],
  act(a, t) {
    // Frozen in the middle of a thought. Only the eyes still work.
    const w = a.W / a.S * 0.86, h = a.H / a.S * 1.02, k = pop(t, 0.12, 1.3), fr = hold(t, 0.18, 0.2, 1.36, 1.38); if (t > 0.1 && t < 1.38) a.size(w * k, h * k, w * 0.9).foot(0, 0.012 * shake(t, 15) * hold(t, 1.1, 1.2, 1.36, 1.38), 0, 0, 1); const c = ramp(t, 1.06, 1.30); if (c > 0 && t < 1.38) a.on(1, 0.16, 0.16, 1.5 * c, 0, 0, 0, 0.18); for (let i = 0; i < 6; i++) { const u = line(t, 1.38, 1.92), d = i % 2 ? 1 : -1, v = 0.8 + 0.5 * dice(i); if (u > 0 && u < 1) a.foot(2 + i, d * (0.35 * w + v * 1.2 * u), h * (0.3 + 0.3 * (i % 3)) + 1.1 * v * toss(u, 0, 1.15) - 0.7 * u * u, 0.4 + 0.3 * u, 1.05 * (1 - ramp(u, 0.75, 1)), d * u * 8 * v, u * 5); }
    const s = a.soft; s.squash(-0.12 * bump(t, 0.02, 0.2) + hit(t, 1.38, 0.14)); s.x = 0.022 * a.S * shake(t, 18) * hold(t, 1.42, 1.48, 1.84, 1.92); const f = a.face; here(a, t); f.mouth = t < 1.38 ? 'oh' : 'wavy'; f.brows = 1; f.up = 0.9 * fr; f.wide = 1 + 0.15 * fr; f.lx = -1.1 * hold(t, 0.54, 0.60, 0.76, 0.80) + 1.1 * hold(t, 0.78, 0.84, 1.00, 1.04); f.ly = 0.9 * hold(t, 1.06, 1.12, 1.34, 1.38) * 0.7; f.cross = 0; f.blush = hold(t, 0.3, 0.6, 1.9, 2) * 0.7; ouch(a, t, 1.37, 1.56);
  },
});

// ───────────────────────────────────────────── five trees
gag('椛', {
  props: ['#cf4c28', '#e67c35', '#b93a22', '#e5ae41', '#dd612f', '#cf4c28', '#e67c35'].map((c) => front(R.mapleLeaf(c))),
  cues: [[0.14, 'leaf'], [0.30, 'leaf', { pitch: 3 }], [0.46, 'leaf', { pitch: 5 }], [1.02, 'whoosh', { gain: 0.8 }], [1.40, 'pon', { gain: 0.6, pitch: 8 }]],
  fx: [...gust(0.98, 1.30), [1.08, (a, m) => m.leaves(a.belly(0.7), { size: 0.9 * a.S, n: 14, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // Dressed for autumn from head to foot. Then a gust. One leaf stays, and it is very glad of it.
    const w = a.W / a.S, h = a.H / a.S, L: readonly (readonly [number, number, number])[] = [[0, 0.13, -0.1], [-0.40, 0.30, 0.8], [0.40, 0.30, -0.8], [-0.36, 0.62, 0.5], [0.36, 0.62, -0.5], [-0.17, 0.92, 0.3], [0.19, 0.90, -0.25]]; L.forEach(([x, y, r], i) => { const k = pop(t, 0.10 + 0.065 * ((i * 3) % 7), 1.1), u = i ? line(t, 1.02 + 0.03 * i, 1.50 + 0.03 * i) : 0; if (u < 1) a.foot(i, x * w + 2.4 * u * u + 0.2 * u, y * h - 0.12 + 0.5 * u, 0.02 * i + 0.4 * u, k * 1.12 * (1 - ramp(u, 0.7, 1)) * (i ? 1 : 1.15) * Math.max(0.8, w * 0.95) * (t > 1.86 ? gone(t, 1.92, 0.07) : 1), r + 0.10 * wave(t, 1.4, i * 0.2) - 9 * u, 6 * u); });
    const blow = hold(t, 1.0, 1.1, 1.36, 1.46); a.soft.lean = 0.10 * wave(t, 1.6) * hold(t, 0.5, 0.6, 0.9, 1.0) + 0.24 * blow; a.soft.squash(-0.06 * hold(t, 0.5, 0.6, 0.95, 1.02) + 0.12 * hold(t, 1.44, 1.54, 1.84, 1.96)); const f = a.face; here(a, t); f.y += (a.person ? 0 : 0.05 * a.H); bliss(a, t, 0.56, 0.98); f.mouth = t < 1.0 ? 'smile' : t < 1.4 ? 'big' : 'wavy'; if (t > 1.0 && t < 1.4) { f.mw = 0.6; f.mh = 0.4; f.my = 0.05; } f.my = 0.06; f.brows = 1; f.up = 0.5 * hold(t, 0.5, 0.6, 0.96, 1.0) + 0.7 * hold(t, 1.4, 1.46, 1.9, 2); ouch(a, t, 1.02, 1.38); f.lx = -hold(t, 1.48, 1.52, 1.64, 1.68) + hold(t, 1.68, 1.72, 1.84, 1.88); f.blush = ramp(t, 1.42, 1.5); f.frown = -0.7 * ramp(t, 1.42, 1.5);
  },
});
gag('椿', {
  props: [free(R.camellia)], her: 'delight',
  cues: [[0.12, 'pon', { pitch: 4 }], [1.34, 'thud', { gain: 0.6, pitch: 7 }]],
  fx: [[0.14, (a, m) => m.sparkle(a.above(0.15), { size: 0.5 * a.S, n: 5, quiet: true })], [1.34, (a, m) => m.dust(a.ground(0.62 * a.W / a.S + 0.18, 0.4), 'ground', { size: 0.14 * a.S, n: 3 })]],
  act(a, t) {
    // Cherry blossom falls petal by petal. A camellia falls all at once, for no reason, while you are being proud of it.
    const k = pop(t, 0.10, 0.9) * gone(t, 1.90, 0.08), w = a.W / a.S, h = a.H / a.S, d = fall(t, 1.12, 1.34), slip = ramp(t, 1.04, 1.12), x = mix(0.20 * w, 0.62 * w + 0.18, Math.min(1, slip * 0.4 + d * 0.6)); a.foot(0, x, mix(h + 0.02, 0.14, d) + 0.05 * toss(t, 1.34, 1.44), 0.12 + 0.28 * d, k * 1.35, -0.25 - 0.9 * slip * (1 - d) - 0.15 * d, 0, -0.9 * d);
    a.soft.squash(hit(t, 0.12, 0.08) - 0.06 * hold(t, 0.3, 0.44, 1.05, 1.1)); a.soft.lean = 0.10 * wave(t, 1.2, 0.2) * hold(t, 0.3, 0.44, 1.0, 1.05) + 0.12 * hold(t, 1.42, 1.52, 1.84, 1.96); const f = a.face; here(a, t); f.heavy = 0.45 * hold(t, 0.34, 0.44, 1.04, 1.10); f.lx = 0.7 * hold(t, 0.16, 0.22, 0.3, 0.36) + 1.1 * hold(t, 1.42, 1.48, 1.92, 2); f.ly = 1.1 * hold(t, 0.14, 0.2, 0.32, 0.38) - 1.1 * hold(t, 1.42, 1.48, 1.92, 2); f.mouth = t < 0.3 ? 'oh' : t < 1.36 ? 'smile' : 'flat'; f.brows = 1; f.up = 0.6 * hold(t, 0.3, 0.4, 1.0, 1.1); f.blush = 0.8 * hold(t, 0.3, 0.5, 1.3, 1.4); bliss(a, t, 0.62, 0.92); f.blink(t, 1.52); f.blink(t, 1.72);
  },
});
gag('榎', {
  props: [R.crownTree, free(Q.teacup)], her: 'shy',
  cues: [[0.12, 'grow', { gain: 0.7 }], [0.28, 'leaf', { gain: 0.7 }], [0.70, 'pon', { gain: 0.5, pitch: 7 }], [1.02, 'plip', { gain: 0.4, pitch: -5 }], [1.24, 'rin', { gain: 0.5, pitch: 4 }]],
  fx: [[0.30, (a, m) => m.leaves(a.above(0.5), { size: 0.7 * a.S, n: 5, green: true, quiet: true, floor: a.thing.y })], [0.70, (a, m) => m.smoke(a.at(0.5 * a.W + 0.26 * a.S, a.H * 0.42 + 0.2 * a.S, 0.35), { size: 0.22 * a.S, n: 1 })], [1.44, (a, m) => m.smoke(a.at(0.5 * a.W + 0.26 * a.S, a.H * 0.42 + 0.2 * a.S, 0.35), { size: 0.22 * a.S, n: 2 })]],
  act(a, t) {
    // Trees like this were planted along the old roads, so that whoever walked could sit down. It sits down. It has tea.
    const w = Math.max(0.95, a.W / a.S * 1.1), k = pop(t, 0.10, 0.75) * (1 - ramp(t, 1.80, 1.93)); a.size(1, k > 0 ? 1 : 0).top(0, 0, -0.06, -0.05, k * w * 1.12, 0.03 * wave(t, 0.8)); const c = pop(t, 0.66) * gone(t, 1.84, 0.08), sip = hold(t, 0.84, 1.00, 1.18, 1.32), x = 0.5 * a.W / a.S + 0.26, h = a.H / a.S * 0.42; a.foot(1, mix(x, 0.05, sip), mix(h, (a.eyes - 0.24 * a.head) / a.S, sip), mix(0.30, a.thing.front / a.S + 0.22, sip), c * 1.35, -0.30 * sip, 0, -0.55 * sip);
    a.soft.squash(0.10 * ramp(t, 0.4, 0.6) + 0.02 * wave(t, 0.9)); a.soft.bow = -0.10 * sip; const f = a.face; here(a, t); f.ly = 1.1 * hold(t, 0.14, 0.2, 0.42, 0.5); f.lx = 1.0 * hold(t, 0.68, 0.72, 0.84, 0.92); f.mouth = t < 0.4 ? 'oh' : t < 0.95 ? 'smile' : t < 1.2 ? '' : t < 1.5 ? 'oh' : 'smile'; f.mw = t > 1.2 && t < 1.5 ? 0.8 : 1; f.blush = ramp(t, 0.5, 0.8); asleep(a, t, 1.0, 1.24); bliss(a, t, 1.24, 1.95);
  },
});
gag('楸', {
  props: [R.pods], her: 'delight',
  cues: [[0.12, 'pon', { pitch: 2 }], [0.44, 'coin', { gain: 0.35, pitch: -6 }], [0.60, 'coin', { gain: 0.35, pitch: -6 }], [0.72, 'coin', { gain: 0.35, pitch: -4 }], [0.92, 'coin', { gain: 0.35, pitch: -6 }], [1.08, 'coin', { gain: 0.35, pitch: -6 }], [1.20, 'coin', { gain: 0.35, pitch: -4 }], [1.40, 'drum', { gain: 0.6, pitch: 4 }]],
  fx: [[0.60, (a, m) => m.note(a.above(0.3, -0.6), 2, { size: 0.18 * a.S, quiet: true })], [1.08, (a, m) => m.note(a.above(0.3, 0.6), 4, { size: 0.18 * a.S, quiet: true })], [1.42, (a, m) => { m.leaves(a.above(0.1), { size: 0.7 * a.S, n: 8, quiet: true, floor: a.thing.y }); m.rays(a.above(0.1), { size: 0.45 * a.S, n: 9 }); }]],
  act(a, t) {
    // Long pods full of seeds. If you shake your head: a rattle. If you have rhythm: a band.
    const w = Math.max(0.9, a.W / a.S * 1.25), k = pop(t, 0.10, 0.9) * gone(t, 1.88, 0.09), b = [0.44, 0.60, 0.72, 0.92, 1.08, 1.20], d = [-1, 1, -1, 1, -1, 1]; let sh = 0; for (let i = 0; i < 6; i++) sh += d[i] * hold(t, b[i] - 0.07, b[i], b[i] + 0.02, b[i] + 0.10); a.top(0, 0, -0.05, 0.42 * w, k * w, 0.30 * sh, 0, 0.12); const s = a.soft; s.lean = 0.30 * sh; s.y = 0.07 * a.S * Math.abs(sh); s.squash(0.10 * hit(t, 1.40, 1) - 0.10 * hold(t, 1.26, 1.34, 1.38, 1.42)); const f = a.face; here(a, t); f.ly = 1.1 * hold(t, 0.1, 0.16, 0.3, 0.36); bliss(a, t, 0.38, 1.36); f.mouth = t < 0.32 ? 'oh' : t < 1.36 ? 'smile' : 'big'; f.mw = t < 1.36 ? 1.1 : 0.8; if (t > 1.36) f.mh = 0.55; if (t > 1.74) { f.mouth = 'smile'; f.mw = f.mh = 1; } f.blush = hold(t, 0.4, 0.7, 1.8, 1.9); f.brows = 1; f.up = 0.5 + 0.4 * Math.abs(sh);
  },
});
gag('柊', {
  props: [R.holly, P.armStick, P.hand()], her: 'surprise',
  cues: [[0.12, 'pon', { pitch: 7 }], [0.20, 'ornament', { gain: 0.6 }], [0.92, 'tick', { pitch: 8 }], [0.94, 'say', { who: 'gate', pitch: 12, gain: 0.7 }], [1.10, 'whoosh', { gain: 0.5, pitch: 6 }]],
  fx: [[0.92, (a, m) => m.rays(a.above(0.12, 0.1), { size: 0.34 * a.S, n: 9 })]],
  act(a, t) {
    // Holly keeps demons away. Also fingers.
    const w = a.W / a.S, k = gone(t, 1.88, 0.08); a.top(0, 0, 0.02, 0.16, pop(t, 0.10) * k * 1.25, 0.04 * wave(t, 1.3)); const r = pop(t, 0.34, 0.8) * (1 - ramp(t, 1.70, 1.84)), reach = ramp(t, 0.52, 0.90) * (1 - ramp(t, 0.92, 0.98)), hurt = hold(t, 0.93, 1.0, 1.60, 1.7), sx = 0.5 * w - 0.04, sy = 0.48 * a.H / a.S, L = 0.66 * r, th = -0.72 + 0.62 * reach + 0.16 * Math.sin(t * 38) * hurt - 0.15 * hurt; a.size(0.85, L).foot(1, sx, sy, 0.05, r && 1, th); const hx = sx - Math.sin(th) * L, hy = sy + Math.cos(th) * L; a.foot(2, hx, hy, 0.07, r * 0.62, th + 0.7 * reach + 0.5 * Math.sin(t * 38 + 0.6) * hurt, 0);
    a.soft.squash(hit(t, 0.12, 0.06) - 0.10 * hit(t, 0.93, 1, 3, 5)); a.soft.lean = -0.10 * hurt; const f = a.face; here(a, t); f.lx = 1.0 * hold(t, 0.36, 0.42, 1.6, 1.7); f.ly = 1.1 * hold(t, 0.14, 0.2, 0.9, 0.95) + 0.4 * hurt; f.mouth = t < 0.92 ? 'smile' : t < 1.35 ? 'big' : 'wavy'; if (t > 0.92 && t < 1.35) { f.mw = 0.7; f.mh = 0.6; } f.brows = 1; f.up = 0.4 + 0.5 * hold(t, 0.93, 0.97, 1.4, 1.5); f.frown = -0.8 * hurt; ouch(a, t, 0.92, 1.34); f.sweat = hold(t, 1.1, 1.2, 1.8, 1.9); f.blush = hurt;
  },
});

// ───────────────────────────────────────────── the stones on the road up
gag('高', {
  props: [free(P.cloudlet), free(P.cloudlet), free(P.cloudlet)], her: 'stumble',
  cues: [[0.12, 'grow', { gain: 0.8, pitch: 4 }], [0.18, 'rise', { gain: 0.6 }], [0.98, 'windtest', { gain: 0.5, pitch: 5 }], [1.40, 'boing', { pitch: -5 }], [1.62, 'thud', { gain: 0.6 }]],
  act(a, t) {
    // Higher! Higher! … And how does one get down?
    const up = pop(t, 0.10, 0.45) * (1 - ramp(t, 1.42, 1.60)), s = a.soft, dizzy = hold(t, 0.86, 1.0, 1.38, 1.44); s.squash(0.14 * bump(t, 0, 0.16) + hit(t, 1.60, 0.30, 3, 5)); s.su *= 1 + 1.35 * up; s.sr *= 1 - 0.26 * up; s.sn *= 1 - 0.2 * up; s.lean = 0.10 * Math.sin(t * 8) * dizzy; s.wave = 0.03 * a.S * dizzy; s.phase = t * 6; for (let i = 0; i < 3; i++) { const q = t * 1.6 + i * 2.1; a.foot(i, Math.cos(q) * (0.66 * a.W / a.S), a.H / a.S * (0.62 + 0.10 * i) * (1 + 1.35 * up), Math.sin(q) * 0.6, pop(t, 0.42 + 0.07 * i) * gone(t, 1.40, 0.1) * 0.62); }
    const f = a.face; here(a, t); f.y = a.person ? f.y : a.H * 0.60; const inv = 1 / (1 + 1.35 * up); f.s *= 0.95; f.mh = f.wide = 1; f.ly = 0.9 * hold(t, 0.14, 0.2, 0.5, 0.6) - 1.2 * hold(t, 0.74, 0.82, 1.4, 1.46); f.mouth = t < 0.5 ? 'oh' : t < 0.8 ? 'smile' : t < 1.42 ? 'wavy' : 'flat'; f.brows = 1; f.up = 0.3; startled(a, t, 0.82, 1.42, 0.8); f.wide *= 1; if (up > 0.02) { f.wide *= 0.95; f.mh *= inv; } f.sweat = dizzy; ouch(a, t, 1.58, 1.80);
  },
});
gag('低', {
  props: [free(T.bar)],
  cues: [[0.10, 'drum', { gain: 0.5, pitch: 3 }], [0.24, 'drum', { gain: 0.4, pitch: 3 }], [0.38, 'drum', { gain: 0.4, pitch: 3 }], [1.30, 'boing', { pitch: 4 }], [1.62, 'right', { gain: 0.5, pitch: 7 }]],
  fx: [[1.60, (a, m) => m.sparkle(a.above(0.15), { size: 0.6 * a.S, n: 6, quiet: true })]],
  act(a, t) {
    // How low can it go? Lower than that.
    const u = line(t, 0.30, 1.40), z = mix(1.25, -1.1, u), over = hold(t, 0.44, 0.66, 1.06, 1.26), s = a.soft, h = a.H / a.S; s.su *= 1 - 0.74 * over; s.sr *= 1 + 0.36 * over; s.sn *= 1 + 0.30 * over; s.bow = -0.10 * over; s.squash(0.05 * bump(t, 0.08, 0.2) + 0.05 * bump(t, 0.22, 0.34) + hit(t, 1.30, -0.12)); s.y = 0.20 * a.S * toss(t, 1.36, 1.62); a.foot(0, 0, 0.40 * h + 0.03 * wave(t, 2.4), z, pop(t, 0.08) * gone(t, 1.56, 0.12) * Math.max(0.95, a.W / a.S), 0.02 * wave(t, 1.7), 0);
    const f = a.face; here(a, t); f.y = a.person ? f.y : a.H * 0.62; f.ly = 1.2 * hold(t, 0.6, 0.7, 1.1, 1.2); f.wide = 1 + 0.20 * over; f.mouth = t < 0.5 ? 'flat' : t < 1.3 ? 'flat' : 'smile'; f.mw = t > 1.3 ? 1.25 : 0.8; f.brows = 1; f.up = 0.6 * over; f.frown = 0.8 * hold(t, 0.1, 0.2, 0.46, 0.56); f.cross = 0.5 * hold(t, 0.72, 0.78, 1.0, 1.06); f.sweat = hold(t, 0.6, 0.7, 1.2, 1.3); f.blush = ramp(t, 1.4, 1.5); if (t > 1.46) bliss(a, t, 1.46, 1.9);
  },
});
gag('天', {
  props: [free(T.shaft), R.halo], shadow: false,
  cues: [[0.10, 'light'], [0.24, 'rin', { gain: 0.6, pitch: 2 }], [0.92, 'switch', { gain: 0.6 }], [1.10, 'step', { on: 'grass' }], [1.22, 'step', { on: 'grass', pitch: 2 }], [1.38, 'switch', { gain: 0.6, pitch: 3 }]],
  fx: [[0.30, (a, m) => m.gold(a.above(1.0), { size: 0.7 * a.S, n: 10, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // Heaven has chosen it! No. Heaven has moved a little to the right. Wait! … Now it is back on the left.
    const w = a.W / a.S, sp = ramp(t, 0.90, 0.97) * (1 - ramp(t, 1.36, 1.43)), lx = 1.15 * w * sp, me = 1.10 * w * ramp(t, 1.06, 1.32) * (1 - ramp(t, 1.62, 1.88)), hop = toss(t, 1.06, 1.18) + toss(t, 1.18, 1.32) + toss(t, 1.62, 1.75) + toss(t, 1.75, 1.88), on = pop(t, 0.08, 1.4) * (1 - ramp(t, 1.80, 1.92)); a.size(1.42 * w * on, 1).foot(0, lx, 0.01, -0.42 * w, on > 0.02 ? 1.05 : 0, 0); const lit = Math.abs(lx - me) < 0.5 * w ? 1 : 0, k = pop(t, 0.22) * (t > 0.90 ? Math.max(0, 1 - (t - 0.90) * 6) + 0.0001 : 1); void lit; a.top(1, 0, 0.16 + 0.02 * wave(t, 1), 0, k, 0.10 * wave(t, 0.7), 0, 0.25);
    const s = a.soft; s.x = me * a.S; s.y = 0.12 * a.S * hop + 0.10 * a.S * hold(t, 0.3, 0.6, 0.86, 0.94); s.squash(-0.08 * hold(t, 0.2, 0.4, 0.88, 0.95)); const f = a.face; here(a, t); bliss(a, t, 0.28, 0.98); f.mouth = t < 0.98 ? 'smile' : t < 1.4 ? 'flat' : 'flat'; f.brows = 1; f.up = 0.6 * hold(t, 0.24, 0.4, 0.9, 0.98) + 0.5 * hold(t, 1.42, 1.46, 1.6, 1.66); f.blush = hold(t, 0.24, 0.4, 0.95, 1.05); f.lx = 1.2 * hold(t, 0.99, 1.03, 1.3, 1.36) - 1.2 * hold(t, 1.44, 1.48, 1.86, 1.9); f.ly = 0.5 * hold(t, 0.99, 1.03, 1.86, 1.9); f.heavy = 0.5 * hold(t, 1.42, 1.5, 1.6, 1.66); f.r = t > 0.94 && t < 0.99 ? 0.6 : f.r; if (t > 1.34 && t < 1.42) { f.eyes(0); f.happy = true; f.mouth = 'smile'; }
  },
});
gag('峠', {
  props: [R.passWay, R.hiker],
  cues: [[0.12, 'grow', { gain: 0.6 }], [0.34, 'step', { on: 'grass', gain: 0.7 }], [0.52, 'step', { on: 'grass', gain: 0.7 }], [0.70, 'step', { on: 'grass', gain: 0.7 }], [0.88, 'step', { on: 'grass', gain: 0.7 }], [1.12, 'rin', { gain: 0.5, pitch: 7 }], [1.36, 'whoosh', { gain: 0.5, pitch: 8 }], [1.62, 'land', { on: 'grass' }]],
  act(a, t) {
    // Up, up, up. A look around. And down, which is always faster than one thinks.
    const w = Math.max(0.95, a.W / a.S * 1.05), k = pop(t, 0.10, 0.8) * (1 - ramp(t, 1.80, 1.92)); a.size(1, k).top(0, 0, -0.12, 0.10, k > 0.02 ? w : 0); const y = (x: number) => (0.34 * Math.exp(-(x * x) / 0.10) - 0.55 * x * x) * w * k - 0.12, st = Math.floor(line(t, 0.24, 1.00) * 8) / 8, up = Math.min(1, st + 0.125 * ramp((line(t, 0.24, 1.0) * 8) % 1, 0.2, 0.9)), dn = fall(t, 1.32, 1.60), x = (mix(-0.74, 0, up) + 0.80 * dn) * w, slope = dn > 0 ? -0.7 : up < 1 ? 0.25 : 0; a.top(1, x, y(x / w) + 0.02 + 0.04 * Math.abs(Math.sin(st * 8 * PI)) + (dn > 0 ? 0.03 : 0), 0.17, 1.15 * pop(t, 0.18) * gone(t, 1.78, 0.1), slope, dn > 0 ? 0 : up < 1 ? 0 : 0.5 * wave(t, 1.2));
    a.soft.squash(0.10 * ramp(t, 0.1, 0.24) * (1 - ramp(t, 1.8, 1.9))); a.soft.lean = 0.05 * (x / w) * 1.2; const f = a.face; here(a, t); f.lx = Math.max(-1.1, Math.min(1.1, x * 1.5)); f.ly = 1.15; f.mouth = t < 0.24 ? 'oh' : t < 1.3 ? 'smile' : t < 1.62 ? 'oh' : 'smile'; f.mw = 0.8; f.brows = 1; f.up = 0.4; f.frown = -0.4 * hold(t, 0.4, 0.6, 1.0, 1.1); startled(a, t, 1.30, 1.62, 0.7); if (t > 1.64) f.ly = 0; 
  },
});
gag('旦', {
  props: [free(T.disk(0.40, '#df6138')), front(T.horizon), P.hand(), P.hand()], shadow: false, her: 'pat',
  cues: [[0.12, 'brushdown', { gain: 0.7 }], [0.28, 'light', { gain: 0.8 }], [0.92, 'clap'], [1.14, 'clap'], [1.36, 'rin', { gain: 0.5, pitch: -3 }]],
  fx: [[0.60, (a, m) => m.rays(a.above(0.42), { size: 0.62 * a.S, n: 14, spread: 3.3, color: '#d79b2c' })], [0.92, (a, m) => m.rays(a.belly(0.5), { size: 0.3 * a.S, n: 7 })], [1.14, (a, m) => m.rays(a.belly(0.5), { size: 0.3 * a.S, n: 7 })]],
  act(a, t) {
    // A line, and the sun above it: the first morning of the year. Clap twice, bow, wish.
    const w = Math.max(0.9, a.W / a.S), up = pop(t, 0.26, 0.42) * (1 - ramp(t, 1.78, 1.92)); a.top(0, 0, -0.42 + 0.80 * up, -0.35, up > 0.02 ? 1.15 : 0); const dr = ramp(t, 0.08, 0.24) * (1 - ramp(t, 1.82, 1.92)); a.size(1.05 * w * dr, 1).top(1, 0, -0.01, -0.02, dr > 0.02 ? 1 : 0); const hk = pop(t, 0.66) * (1 - ramp(t, 1.72, 1.82)), cl = 1 - hold(t, 0.86, 0.92, 0.96, 1.02) - hold(t, 1.08, 1.14, 1.72, 1.8), h = 0.06 * a.H / a.S; for (const d of [-1, 1]) a.foot(d < 0 ? 2 : 3, d * (0.06 + 0.26 * cl), h, a.thing.front / a.S + 0.22, hk * 0.62, -d * 0.10, d < 0 ? 1.15 : -1.15 + PI);
    const bow = hold(t, 1.26, 1.40, 1.62, 1.76); a.soft.bow = 0.42 * bow; a.soft.squash(hit(t, 0.92, 0.03) + hit(t, 1.14, 0.03) - 0.04 * hold(t, 0.4, 0.6, 1.2, 1.3)); const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.28, 0.36, 0.70, 0.78); f.mouth = t < 0.6 ? 'oh' : 'smile'; f.mw = 0.8; f.brows = 1; f.up = 0.5 * hold(t, 0.28, 0.36, 0.7, 0.8); f.blush = 0.8 * ramp(t, 0.5, 0.8); asleep(a, t, 0.86, 1.80);
  },
});
gag('風', {
  props: [free(P.leaf(0.34, 0.5, '#e67c35'))], her: 'stumble',
  cues: [[0.08, 'whoosh', { gain: 0.9 }], [0.46, 'windtest', { gain: 0.6 }], [0.70, 'clap', { gain: 0.5, pitch: 7 }], [1.34, 'hush', { gain: 0.3 }], [1.52, 'thud', { gain: 0.7 }]],
  fx: [...gust(0.04, 1.14), [1.52, (a, m) => m.dust(a.ground(-0.6, 0.3), 'ground', { size: 0.3 * a.S, n: 5 })]],
  act(a, t) {
    // Lean into the wind, and you will be fine. As long as there is wind.
    const g = hold(t, 0.06, 0.22, 1.16, 1.24), lean = hold(t, 0.12, 0.34, 1.28, 1.34), tip = fall(t, 1.32, 1.52) * (1 - ramp(t, 1.68, 1.86)), s = a.soft; s.lean = -0.46 * lean - 1.05 * tip + 0.05 * wave(t, 5) * g; s.x = -0.30 * a.S * tip; s.squash(0.05 * g + 0.02 * shake(t, 9) * g + hit(t, 1.52, 0.14)); s.wave = 0.025 * a.S * g; s.phase = -t * 24; const u = line(t, 0.46, 0.70), st = hold(t, 0.69, 0.70, 1.24, 1.30), d = line(t, 1.26, 1.62); if (t > 0.44 && d < 1) a.on(0, st > 0.5 ? 0.02 : t < 0.7 ? mix(-2.4, 0.02, u) : 0.02 + 0.2 * Math.sin(d * 8), st > 0.5 ? -0.14 : t < 0.7 ? mix(0.7, -0.14, u) + 0.15 * Math.sin(u * 14) : -0.14 - 0.8 * d, 1.3, st > 0.5 ? 0.9 + 0.12 * shake(t, 11) : t < 0.7 ? u * 11 : 0.9 + d * 3, 0, 0, a.thing.front / a.head + 0.12);
    const f = a.face; here(a, t); f.brows = 1; f.frown = 0.9 * lean * (1 - tip); f.mouth = t < 0.7 ? 'wavy' : t < 1.3 ? 'flat' : t < 1.56 ? 'oh' : 'flat'; f.l = f.r = 1 - 0.4 * g; f.lx = -0.9 * g + 0.5 * tip; ouch(a, t, 0.70, 1.22); startled(a, t, 1.28, 1.54); ouch(a, t, 1.51, 1.70); f.blush = ramp(t, 1.7, 1.8);
  },
});
gag('嵐', {
  props: [free(R.umbrella)], her: 'stumble',
  cues: [[0.06, 'whoosh', { gain: 1, pitch: -5 }], [0.12, 'pon', { gain: 0.6, pitch: 3 }], [0.54, 'whoosh', { gain: 1 }], [0.70, 'boing', { pitch: 6 }], [1.10, 'whoosh', { gain: 0.8, pitch: 4 }], [1.62, 'thud', { gain: 0.6 }]],
  fx: [...gust(0.04, 0.60), ...gust(0.62, 1.30, -1), ...Array.from({ length: 10 }, (_, i) => [0.3 + i * 0.1, (a: Act, m: Magic) => { const p = a.at((m.rnd() - 0.5) * 1.6 * a.S, a.H * (0.2 + m.rnd()), 0.3); m.bit(false, p[0], p[1], p[2], (i > 3 ? -1 : 1) * 3 * a.S, 1.5 * a.S, 0, { shape: 'maple', kind: 'matte', color: i % 2 ? '#cf4c28' : '#e5ae41', size: 0.085 * a.S, pull: 0.8, drag: 1, spin: 8, flutter: 0.2, life: 0.8, from: 1, to: 0 }); }] as const)],
  act(a, t) {
    // From the left! No, from the right! No, from everywhere.
    const g1 = hold(t, 0.06, 0.16, 0.50, 0.60), g2 = hold(t, 0.56, 0.68, 1.00, 1.10), spin = ramp(t, 0.96, 1.62), s = a.soft; s.lean = 0.42 * g1 - 0.42 * g2; const turn = spin * PI * 6, round = t > 0.96 && t < 1.62; s.sr *= round ? 0.80 + 0.20 * Math.abs(Math.cos(turn)) : 1; s.y = 0.34 * a.S * toss(t, 1.0, 1.62); s.squash(hit(t, 1.62, 0.2)); s.wave = 0.03 * a.S * (g1 + g2); s.phase = t * 22; const inv = ramp(t, 0.66, 0.74), fly = ramp(t, 1.02, 1.60), k = pop(t, 0.08) * (1 - ramp(t, 1.50, 1.64)); a.size(1 - 0.32 * inv, 1).top(0, 0.18 + 0.7 * g1 * 0.4 - 0.5 * g2 * 0.4 + 0.9 * fly * Math.cos(fly * 9), (inv > 0.5 ? 0.52 : -0.28) + 1.3 * fly, 0.1, k * 1.05, (0.5 * g1 - 0.6 * g2) * -1 + 7 * fly, 0, inv > 0.5 ? PI : 0);
    const f = a.face; here(a, t); if (round) { const c = Math.cos(turn); f.on *= c > 0.1 ? 1 : 0; f.x += Math.sin(turn) * 0.42 * a.W; } f.lx = -1.1 * g1 + 1.1 * g2; f.mouth = t < 0.6 ? 'wavy' : t < 1.62 ? 'big' : 'wavy'; if (t > 0.6 && t < 1.62) { f.mw = 0.75; f.mh = 0.5; } f.brows = 1; f.frown = -0.8; f.up = 0.6 * g2; startled(a, t, 0.64, 1.0); if (t > 1.6) { f.cross = 0.8; f.lx = 0.9 * Math.cos(t * 17); f.ly = 0.9 * Math.sin(t * 17); f.roll = 0.12 * Math.sin(t * 9); }
  },
});
gag('凩', {
  props: [T.bareTwig, free(P.leaf(0.24, 0.34, '#cf4c28'))],
  cues: [[0.10, 'pon', { pitch: 3 }], [0.26, 'whoosh', { gain: 0.7 }], [0.58, 'whoosh', { gain: 0.9, pitch: 3 }], [1.02, 'hush', { gain: 0.3 }], [1.40, 'tick', { gain: 0.7 }], [1.74, 'leaf', { gain: 0.5 }]],
  fx: gust(0.24, 1.0),
  act(a, t) {
    // The last leaf of the year holds on, and holds on, and the wind gives up. Phew. Tick.
    const g = hold(t, 0.22, 0.34, 0.94, 1.06), k = pop(t, 0.08) * gone(t, 1.90, 0.08), s = 1.15, bend = -0.42 * g + 0.05 * shake(t, 7) * g; a.top(0, 0, -0.03, 0, k * s, bend); const lx = 0.17 * s, ly = 0.62 * s - 0.03, c = Math.cos(bend), n = Math.sin(bend), d = line(t, 1.40, 1.78), x = lx * c - ly * n, y = lx * n + ly * c; a.top(1, x + 0.22 * Math.sin(d * 7) , y - (a.H / a.S + 0.5) * d * d - 0.1 * d, 0.10 + 0.35 * d, k * 1.15, (g > 0.02 ? -1.7 + 0.35 * shake(t, 12) : -2.4 + 0.06 * wave(t, 1)) * (1 - d) - 1.2 * d + Math.sin(d * 7) * 0.7 * (d > 0 ? 1 : 0), 0, 0);
    a.soft.lean = 0.20 * g; a.soft.squash(0.06 * g + 0.08 * hold(t, 1.06, 1.16, 1.36, 1.42)); const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.1, 0.16, 1.02, 1.1) - 1.1 * hold(t, 1.60, 1.7, 1.92, 2); f.lx = 0.5 * hold(t, 0.1, 0.16, 1.02, 1.1) + 0.7 * hold(t, 1.42, 1.5, 1.92, 2); f.mouth = t < 0.24 ? 'smile' : t < 1.04 ? 'wavy' : t < 1.4 ? 'smile' : 'flat'; f.brows = 1; f.up = 0.8 * g; f.frown = -0.9 * g; f.sweat = hold(t, 0.5, 0.6, 1.1, 1.2); if (t > 1.10 && t < 1.40) bliss(a, t, 1.10, 1.40); f.blink(t, 1.50);
  },
});
gag('凪', {
  props: [free(R.sea), free(R.butterfly), free(R.butterWing), free(R.butterWing)],
  cues: [[0.06, 'hush', { gain: 0.8 }], [0.92, 'plip', { gain: 0.35 }], [1.62, 'snuff', { gain: 0.9, pitch: 3 }]],
  fx: [[0.05, (_a, m) => m.hush(1.5)], [0.92, (a, m) => m.ring(a.ground(0.55, 0.65), { size: 0.35 * a.S, quiet: true })], [1.64, (a, m) => { m.puff(a.at(0, a.eyes - 0.26 * a.S, a.thing.front + 0.2), { size: 0.26 * a.S, n: 6, quiet: true }); m.ring(a.ground(0, 0.8), { size: 0.9 * a.S, quiet: true }); }]],
  act(a, t) {
    // Not a breath of wind. Nothing moves. It does not move, either. It is getting rather red.
    const w = Math.max(1.35, a.W / a.S * 1.3), k = ramp(t, 0.04, 0.22) * (1 - ramp(t, 1.78, 1.92)); a.size(w * k, 1, w * k * 0.75).foot(0, 0, 0.01, 0.08, k > 0.02 ? 1 : 0); const x = mix(-1.3, 1.5, line(t, 0.4, 1.6)), fl = 0.25 + 1.05 * Math.abs(Math.sin(t * 20)), y = 0.45 + 0.08 * Math.sin(t * 6); if (t > 0.4 && t < 1.6) { a.top(1, x, y, 0.2, 0.9, -0.4); a.top(2, x, y, 0.2, 0.9, -0.4, -fl); a.top(3, x, y, 0.2, 0.9, -0.4, PI + fl); }
    const red = ramp(t, 0.6, 1.5) * (1 - ramp(t, 1.66, 1.8)); a.soft.belly = 0.10 * ramp(t, 0.02, 0.2) * (1 - ramp(t, 1.62, 1.72)); a.soft.squash(-0.07 * ramp(t, 0.02, 0.2) * (1 - ramp(t, 1.62, 1.68)) + 0.015 * shake(t, 13) * red + hit(t, 1.64, 0.16)); const f = a.face; here(a, t); f.mouth = t < 1.62 ? 'flat' : 'oh'; f.mw = t < 1.62 ? 0.7 : 1.1; f.mh = t < 1.62 ? 1 : 1.1; f.lx = t < 1.62 ? Math.max(-1.1, Math.min(1.1, x * 0.8)) * hold(t, 0.44, 0.5, 1.5, 1.6) : 0; f.ly = 0.5 * hold(t, 0.44, 0.5, 1.5, 1.6); f.blush = 1.5 * red; f.brows = 1; f.up = 0.4 * red; f.frown = -0.8 * red; f.wide = 1 + 0.12 * red; f.sweat = hold(t, 1.1, 1.2, 1.64, 1.7); if (t > 1.66) asleep(a, t, 1.66, 1.9);
  },
});
gag('凧', {
  props: [free(R.kite), free(T.string)],
  cues: [[0.10, 'flutter', { gain: 0.8 }], [0.30, 'windtest', { gain: 0.5, pitch: 4 }], [0.40, 'boing', { pitch: 5, gain: 0.5 }], [1.12, 'whoosh', { pitch: 6 }], [1.36, 'clap', { pitch: 3 }], [1.40, 'thud', { gain: 0.6, pitch: 3 }]],
  fx: [...gust(0.08, 0.95, 1, 0.12), [1.38, (a, m) => m.rays(a.belly(0.6), { size: 0.6 * a.S, n: 10 })]],
  act(a, t) {
    // It flies a kite. The kite flies it. The kite has an idea.
    const up = pop(t, 0.10, 0.6), dive = fall(t, 1.10, 1.36), h = a.H / a.S, kx = mix(0.55 + 0.14 * wave(t, 1.1), 0.02, dive), hy = h + 1.12 * Math.min(1.1, up) + 0.08 * wave(t, 1.7), ky = mix(hy, 0.60 * h, dive), lift = 0.32 * hold(t, 0.36, 0.60, 1.08, 1.36), kz = mix(0, a.thing.front / a.S + 0.20, dive), k = 0.92 * Math.min(1, up) * gone(t, 1.90, 0.08); a.foot(0, kx, ky, kz, k, -0.18 + 0.12 * wave(t, 1.1) * (1 - dive) + 0.35 * dive + (dive > 0 && dive < 1 ? 5.93 * dive : 0), 0, -0.1); const bx = 0.04, by = h - 0.03 + lift, dx = kx - bx, dy = ky - 0.1 - by, L = Math.hypot(dx, dy); if (t > 0.12 && dive < 0.85) a.size(1, L).foot(1, bx, by, 0.02, 1, Math.atan2(-dx, dy));
    const s = a.soft; s.y = lift * a.S; s.lean = 0.24 * hold(t, 0.3, 0.44, 1.08, 1.2) + 0.08 * wave(t, 1.1) * hold(t, 0.4, 0.5, 1.0, 1.1); s.squash(-0.10 * hold(t, 0.36, 0.5, 1.1, 1.2) + hit(t, 1.38, 0.16)); const f = a.face; here(a, t); f.lx = 0.9 * hold(t, 0.12, 0.2, 1.3, 1.36); f.ly = 1.1 * hold(t, 0.12, 0.2, 1.3, 1.36) - 1.2 * hold(t, 0.52, 0.56, 0.68, 0.72) * 2; f.mouth = t < 0.4 ? 'smile' : t < 0.72 ? 'oh' : t < 1.1 ? 'smile' : 'oh'; f.brows = 1; f.up = 0.6; f.blush = 0.8 * hold(t, 0.7, 0.8, 1.1, 1.2); if (t > 0.74 && t < 1.08) bliss(a, t, 0.74, 1.08); startled(a, t, 1.10, 1.38);
  },
});

// ───────────────────────────────────────────── the elders, and the tree
gag('箸', {
  props: [free(R.stick), free(R.stick)],
  cues: [[0.24, 'thud', { gain: 0.4, pitch: 9 }], [0.44, 'tick', { gain: 0.8 }], [0.50, 'rise', { gain: 0.4, pitch: 5 }], [1.36, 'thud', { gain: 0.5, pitch: 2 }], [1.56, 'tick', { gain: 0.5 }], [1.70, 'tick', { gain: 0.5, pitch: 2 }]],
  act(a, t) {
    // Somebody very large has chosen it. Somebody very large has changed their mind.
    const w = a.W / a.S, h = a.H / a.S, come = ramp(t, 0.06, 0.26), grip = ramp(t, 0.34, 0.44) * (1 - ramp(t, 1.36, 1.44)), lift = ramp(t, 0.48, 0.86) * (1 - ramp(t, 1.16, 1.36)), go = ramp(t, 1.76, 1.95), pat = bump(t, 1.50, 1.60) + bump(t, 1.64, 1.74), L = 0.62 * lift + 0.02 * shake(t, 6) * lift, open = mix(0.36, 0.0, grip); for (const d of [-1, 1]) { const x = d * (0.5 * w * mix(1, 0.86, grip) + open + 0.04), y = h * 0.46 + L + 2.2 * (1 - come) + 2.4 * go + (t > 1.44 ? 0.62 * h + 0.14 - 0.12 * pat : 0); const q = t > 1.44 ? ramp(t, 1.42, 1.52) : 0; a.foot(d < 0 ? 0 : 1, mix(x, d * 0.10, q), y, 0.10, 1.25, d * mix(0.20, 0.16, grip) - 0.22, 0, 0.10); }
    const s = a.soft; s.y = L * a.S; s.sr *= 1 - 0.14 * grip; s.su *= 1 + 0.10 * grip; s.lean = 0.10 * wave(t, 1.8) * lift; s.squash(hit(t, 1.36, 0.12) + 0.10 * pat); const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.06, 0.12, 0.34, 0.42) - 1.2 * hold(t, 0.62, 0.68, 0.84, 0.90) + 1.2 * hold(t, 0.90, 0.96, 1.12, 1.18); f.mouth = t < 0.4 ? 'oh' : t < 1.36 ? 'wavy' : 'smile'; f.brows = 1; startled(a, t, 0.42, 1.14); f.sweat = hold(t, 0.6, 0.7, 1.2, 1.3); f.frown = -0.6 * lift; if (t > 1.48 && t < 1.78) ouch(a, t, 1.50, 1.74); f.blush = ramp(t, 1.4, 1.5);
  },
});
gag('葉', {
  props: [free(P.leaf(0.36, 0.52, '#9bb062')), Q.tail('#8a6343', '#4a3529'), free(P.leaf(0.36, 0.52, '#9bb062')), front(Q.glasses)],
  cues: [[0.16, 'leaf'], [0.42, 'boing', { gain: 0.4, pitch: 8 }], [0.58, 'pon'], [0.60, 'pof', { gain: 0.7 }], [1.18, 'boing', { gain: 0.4, pitch: 8 }], [1.34, 'pon', { pitch: 3 }], [1.36, 'pof', { gain: 0.7, pitch: 2 }]],
  fx: [[0.58, (a, m) => m.puff(a.belly(0.55), { size: 0.75 * a.S, n: 12, quiet: true })], [1.34, (a, m) => m.puff(a.belly(0.55), { size: 0.8 * a.S, n: 12, quiet: true })]],
  act(a, t) {
    // A leaf on the head, a jump, pon: that is how a tanuki turns into something else. It has read about it.
    const inn = ramp(t, 0.02, 0.18), k = gone(t, 1.88, 0.08), j1 = toss(t, 0.36, 0.60), j2 = toss(t, 1.12, 1.36), w = Math.max(0.85, a.W / a.S); a.top(0, 0.6 * (1 - inn), 0.02 + 0.8 * (1 - inn) + 0.42 * (j1 + j2) + 0.05 * hit(t, 0.62, 1), 0.02, pop(t, 0.02, 2) * k * 0.95, 0.9 + 0.5 * (1 - inn) + 0.1 * wave(t, 1.6)); const tl = t > 0.60 ? pop(t, 0.60) * k : 0; if (tl > 0) a.side(1, 1, -0.10, 0.22, tl * 1.2 * w, -0.45 + 0.22 * wave(t, 2.2), 0, 0, -0.1); const m2 = t > 1.36 ? pop(t, 1.36) * k : 0; if (m2 > 0) a.on(3, 0, 0, m2 * 1.1);
    const s = a.soft; s.y = 0.42 * a.S * (j1 + j2); s.twist = 0; s.squash(0.14 * bump(t, 0.24, 0.38) + 0.14 * bump(t, 1.0, 1.14) - 0.10 * (j1 + j2) + hit(t, 0.60, 0.12) + hit(t, 1.36, 0.12)); const f = a.face; here(a, t); f.ly = 1.1 * hold(t, 0.06, 0.12, 0.24, 0.3); ouch(a, t, 0.30, 0.62); ouch(a, t, 1.06, 1.38); f.mouth = t < 0.3 ? 'smile' : t < 0.62 ? 'flat' : t < 1.06 ? 'oh' : t < 1.38 ? 'flat' : 'smile'; f.lx = 1.1 * hold(t, 0.72, 0.78, 0.96, 1.02); f.brows = 1; f.up = 0.6 * hold(t, 0.66, 0.74, 1.0, 1.06); f.frown = 0.9 * (hold(t, 0.28, 0.34, 0.56, 0.6) + hold(t, 1.04, 1.1, 1.32, 1.36)); if (t > 1.44) { f.blush = 1; f.lx = 0; bliss(a, t, 1.5, 1.8); }
  },
});
gag('思', {
  props: [free(R.dot), free(R.dot), free(R.thought), free(P.star('#e3b653', 0.2)), free(Q.teacup), free(R.heart)], shadow: false, her: 'think',
  cues: [[0.18, 'pon', { gain: 0.35, pitch: 7 }], [0.30, 'pon', { gain: 0.4, pitch: 9 }], [0.44, 'pof', { gain: 0.6, pitch: 3 }], [0.84, 'pon', { gain: 0.35, pitch: 10 }], [1.18, 'drum', { gain: 0.45, pitch: 6 }], [1.31, 'drum', { gain: 0.3, pitch: 3 }], [1.72, 'pof', { gain: 0.6, pitch: 5 }]],
  fx: [[1.72, (a, m) => m.puff(a.above(0.78, 0.42), { size: 0.5 * a.S, n: 9, quiet: true })]],
  act(a, t) {
    // Stars. Tea. Oh.
    const k = gone(t, 1.72, 0.06), b = 0.02 * wave(t, 0.9), cx = 0.42, cy = 0.82; a.top(0, 0.14, 0.14 + b, 0.1, pop(t, 0.16) * k * 0.75); a.top(1, 0.24, 0.34 - b, 0.1, pop(t, 0.28) * k * 1.1); a.top(2, cx, cy + b, 0.05, pop(t, 0.42, 0.9) * k * 1.18); const p1 = pop(t, 0.52) * gone(t, 0.82, 0.07), p2 = pop(t, 0.86) * gone(t, 1.14, 0.07), p3 = pop(t, 1.16) * k, beat = hit(t, 1.18, 1, 3, 9) + 0.6 * hit(t, 1.31, 1, 3, 10); a.top(3, cx, cy + b, 0.42, p1 * 1.15, t * 1.4); a.top(4, cx, cy + 0.02 + b, 0.42, p2 * 1.25); a.top(5, cx, cy + b, 0.42, p3 * (0.62 + 0.10 * beat), 0.06 * wave(t, 1));
    a.soft.lean = 0.08 * wave(t, 0.7); a.soft.squash(0.03 * wave(t, 1.1) + hit(t, 1.72, 0.08)); const f = a.face; here(a, t); f.lx = 0.8 * hold(t, 0.12, 0.2, 1.7, 1.74); f.ly = 1.15 * hold(t, 0.12, 0.2, 1.7, 1.74); f.mouth = t < 0.5 ? 'flat' : t < 1.16 ? 'smile' : t < 1.36 ? 'oh' : 'smile'; f.mw = 0.8; f.brows = 1; f.one = 0.7 * hold(t, 0.12, 0.2, 0.5, 0.56); f.up = 0.6 * hold(t, 1.16, 1.2, 1.4, 1.5); f.blush = ramp(t, 1.2, 1.34); if (t > 1.42 && t < 1.70) bliss(a, t, 1.42, 1.70); if (t > 1.76) f.lx = -0.9;
  },
});
