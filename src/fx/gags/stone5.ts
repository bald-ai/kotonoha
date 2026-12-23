/** Act III: light and lamps, what a body is made of, the market street, the evening. */
import { bump, dice, fall, gone, hit, hold, line, mix, plop, pop, ramp, shake, show, toss, wave } from '../curves';
import type { Prop, PropUse } from '../cast';
import * as P from '../props';
import * as Q from '../props2';
import * as R from '../props3';
import * as T from '../props4';
import { gag } from '../registry';
import type { Act } from '../act';
import { asleep, bliss, here, ouch, startled } from './_';

const PI = Math.PI;
const front = (p: Prop): PropUse => ({ p, front: true }), free = (p: Prop): PropUse => ({ p, free: true });
/** A small winged thing made of a body (i) and two wings (i + 1, i + 2), measured from the top. */
const flutterer = (a: Act, i: number, t: number, x: number, y: number, z: number, s: number, rz = 0): void => { const f = 0.25 + 0.95 * Math.abs(Math.sin(t * 34)); a.top(i, x, y, z, s, rz); a.top(i + 1, x, y, z, s, rz, f); a.top(i + 2, x, y, z, s, rz, PI - f); };

gag('光', {
  props: [front(T.beam), front(P.burst), free(T.moth), free(T.mothWing), free(T.mothWing)], shadow: false,
  cues: [[0.20, 'switch'], [0.24, 'light', { gain: 0.8 }], [0.86, 'bell', { gain: 0.4, pitch: -8 }], [1.42, 'clap', { gain: 0.6, pitch: 2 }], [1.62, 'flutter', { gain: 0.35, pitch: 6 }]],
  fx: [[0.84, (a, m) => m.rays(a.at(0, a.eyes - 0.2 * a.S, a.thing.front + 0.4), { size: 0.85 * a.S, n: 16, color: '#d79b2c' })]],
  act(a, t) {
    // It opens its mouth, and there is a lighthouse in it.
    const op = pop(t, 0.18, 1.1) * (1 - ramp(t, 1.38, 1.42)), th = mix(PI * 1.02, -0.02 * PI, ramp(t, 0.34, 1.30)), c = Math.cos(th), face = bump(t, 0.72, 0.98), y = -0.28; if (op > 0.05) { a.size(Math.max(0.05, Math.abs(c)) * 2.1 * op, (0.55 + 0.75 * Math.abs(Math.sin(th))) * op).on(0, 0, y, 1, 0, c < 0 ? PI : 0, 0, 0.12); if (face > 0.02) a.on(1, 0, y, 0.95 * face, t * 2, 0, 0, 0.3); }
    const s = a.soft; s.twist = 0; s.lean = -0.10 * c * op; s.x = 0.05 * a.S * c * op; s.squash(-0.05 * op + hit(t, 1.42, 0.10)); const f = a.face; here(a, t); f.mouth = op > 0.05 ? 'big' : t < 0.2 ? 'flat' : 'smile'; if (op > 0.05) { f.mw = 0.85; f.mh = 0.72 * op; } f.lx = op > 0.05 ? 1.1 * c : 0; f.brows = 1; f.up = 0.7 * op; f.wide = 1 + 0.12 * op; const m = ramp(t, 1.40, 1.72); if (t > 1.38) { flutterer(a, 2, t, 0.9 * (1 - m) + 0.02, 0.35 * (1 - m) - 0.05, 0.25, 1.1 * pop(t, 1.38, 2) * gone(t, 1.92, 0.08), 0.3 * wave(t, 5)); f.lx = 1.1 * (1 - m); f.ly = 1.2 * m; }
  },
});
gag('灯', {
  props: [Q.angler, free(Q.lantern), free(T.moth), free(T.mothWing), free(T.mothWing)],
  cues: [[0.14, 'boing', { pitch: 4, gain: 0.6 }], [0.30, 'light', { gain: 0.8 }], [0.62, 'flutter', { gain: 0.4, pitch: 5 }], [1.18, 'clap', { gain: 0.9, pitch: -3 }], [1.60, 'pof', { gain: 0.5, pitch: 4 }]],
  fx: [[0.32, (a, m) => m.rays(a.above(0.25, 0.42), { size: 0.34 * a.S, n: 9, color: '#d79b2c' })], [1.18, (a, m) => m.rays(a.at(0.1 * a.S, a.H + 0.05 * a.S, 0.3), { size: 0.5 * a.S, n: 9 })], [1.60, (a, m) => { m.puff(a.at(0, a.eyes - 0.24 * a.S, a.thing.front + 0.2), { size: 0.2 * a.S, n: 5, quiet: true, color: '#cbb894' }); }]],
  act(a, t) {
    // A deep-sea fish does it like this. The light is lovely. Come closer.
    const k = pop(t, 0.12, 0.8) * gone(t, 1.88, 0.08), sw = 0.16 * wave(t, 1.7), S0 = 1.25, jump = toss(t, 1.06, 1.36), lx = 0.36 * S0, ly = -0.06 + 0.52 * S0; a.top(0, 0, -0.06, 0, k * S0, 0.10 * hit(t, 0.3, 1)); a.top(1, lx, ly * k + 0.42 * jump, 0.18 * S0, k * 1.12, sw); const u = line(t, 0.46, 1.14); if (t > 0.44 && t < 1.18) { const q = u * 13, r = 0.95 * (1 - u) + 0.20; flutterer(a, 2, t, lx + Math.cos(q) * r, ly - 0.22 + Math.sin(q) * r * 0.55 - 0.18 * u, 0.3, 1.25, 0.4 * Math.sin(q)); }
    const s = a.soft; s.squash(0.16 * hold(t, 0.9, 1.0, 1.05, 1.1) - 0.18 * jump + hit(t, 1.36, 0.12) + 0.03 * wave(t, 6) * hold(t, 1.4, 1.44, 1.56, 1.6)); s.y = 0.42 * a.S * jump; s.x = 0.10 * a.S * jump; const f = a.face; here(a, t); f.lx = 0.9 * hold(t, 0.2, 0.3, 1.1, 1.2); f.ly = 1.1 * hold(t, 0.2, 0.3, 1.14, 1.2); const wide = hold(t, 1.04, 1.12, 1.16, 1.19); f.mouth = t > 1.02 && t < 1.18 ? 'big' : t < 0.4 ? 'oh' : t < 1.02 ? 'smile' : t < 1.58 ? 'flat' : t < 1.72 ? 'oh' : 'smile'; f.mh = wide > 0.02 ? 0.3 + wide : 1; f.mw = t > 0.9 && t < 1.02 ? 1.4 : 1; f.brows = 1; f.frown = 0.8 * hold(t, 0.7, 0.86, 1.14, 1.2); bliss(a, t, 1.2, 1.56); f.blush = hold(t, 1.22, 1.3, 1.8, 1.9); if (t > 1.6) { f.lx = 0; startled(a, t, 1.58, 1.8, 0.6); }
  },
});
gag('中', {
  props: [free(R.skewer), free(R.dumpling('#f2b9c3')), free(R.dumpling('#a9c98a'))],
  cues: [[0.20, 'whoosh', { gain: 0.6, pitch: 4 }], [0.34, 'pon', { pitch: -6 }], [0.46, 'pof', { gain: 0.6 }], [1.38, 'unhang', { gain: 0.7 }], [1.64, 'thud', { gain: 0.7 }]],
  fx: [[1.64, (a, m) => { for (const x of [-0.4, 0.4]) m.dust(a.ground(x, 0.3), 'ground', { size: 0.3 * a.S, n: 3 }); }]],
  act(a, t) {
    // The middle one. It is the best place to be, until somebody pulls the stick.
    const w = Math.min(1.7, Math.max(0.8, a.W / a.S * 1.75)), d = 0.40 * w, up = ramp(t, 0.26, 0.40) * (1 - fall(t, 1.46, 1.64)), hop = 0.03 * wave(t, 1.5) * hold(t, 0.6, 0.7, 1.3, 1.4), out = ramp(t, 1.38, 1.56), s = a.soft, h = a.H / a.S; s.y = a.S * (d + hop) * up; s.squash(0.12 * bump(t, 0, 0.24) + hit(t, 0.46, 0.12) + hit(t, 1.64, 0.22)); s.lean = 0.05 * wave(t, 0.75) * up; a.foot(0, 0, 1.55 * w + h - 0.3 + 2.6 * (1 - ramp(t, 0.16, 0.32)) + 3.2 * out * out, -0.04, 1 * (out < 1 ? 1 : 0) * (t > 0.15 ? 1 : 0) * Math.max(1, w * 0.95), 0.05 * wave(t, 0.75) * up); const g = pop(t, 0.32, 1.2) * gone(t, 1.62, 0.1); a.size(1, 1 - 0.1 * hit(t, 0.46, 1)).foot(2, 0.6 * out * out, 0.235 * w + hop * 0.5, 0, g * w * 0.92, -2 * out); a.foot(1, -0.9 * out * out, h + d + 0.20 * w + 1.5 * plop(t, 0.30, 0.46, 0.1) + hop * 1.6 - 1.0 * out * out, 0, pop(t, 0.28) * gone(t, 1.74, 0.1) * w * 0.92, 2.6 * out);
    const f = a.face; here(a, t); f.mouth = t < 0.46 ? 'oh' : t < 1.38 ? 'smile' : t < 1.62 ? 'big' : 'flat'; if (t > 1.38 && t < 1.62) f.mw = f.mh = 0.7; f.ly = 1.2 * hold(t, 0.50, 0.58, 0.76, 0.82) - 1.2 * hold(t, 0.82, 0.88, 1.06, 1.12) - 1.2 * hold(t, 1.42, 1.46, 1.58, 1.62); f.blush = hold(t, 0.6, 0.8, 1.36, 1.4); bliss(a, t, 1.12, 1.38); startled(a, t, 1.38, 1.62); ouch(a, t, 1.63, 1.82);
  },
});
gag('小', {
  props: [free(R.frog)],
  cues: [[0.14, 'boing', { pitch: 11 }], [0.70, 'land', { on: 'grass', gain: 0.6 }], [0.90, 'say', { who: 'frog', pitch: -4 }], [1.14, 'say', { who: 'child', pitch: 16, gain: 0.7 }], [1.48, 'boing', { pitch: -4 }], [1.52, 'say', { who: 'frog', pitch: 9 }]],
  fx: [[0.16, (a, m) => m.puff(a.belly(0.4), { size: 0.4 * a.S, n: 7, quiet: true })], [1.50, (a, m) => m.rays(a.belly(0.6), { size: 0.75 * a.S, n: 11 })]],
  act(a, t) {
    // Small. Even the frog has to look down. (Then it is a stone again, and the frog has to look for its legs.)
    const k = mix(1, 0.27, pop(t, 0.12, 1.2) * (1 - pop(t, 1.46, 1.1))), s = a.soft; s.sr = s.su = s.sn = k; s.squash(0.08 * bump(t, 0, 0.14)); s.y = 0.18 * a.S * toss(t, 1.10, 1.24); const H: readonly (readonly [number, number, number])[] = [[0.40, 1.9, 1.25], [0.56, 1.25, 0.62]]; let x = 1.9, j = 0; for (const [b, p, q] of H) if (t >= b) { const u = Math.min(1, (t - b) / 0.15); x = mix(p, q, u); j = toss(u, 0, 1); } const fly = line(t, 1.48, 1.95), big = 3.1; const croak = hold(t, 0.88, 0.93, 1.02, 1.08); a.size(1 + 0.10 * croak, 1 - 0.05 * croak + 0.12 * j).foot(0, x + 1.4 * fly, 0.13 * big + 0.35 * j + 1.6 * toss(fly, 0, 1.1), 0.25, big * pop(t, 0.36, 2) * (1 - ramp(t, 1.8, 1.95)), -6 * fly - 0.10 * croak, t < 1.4 ? -0.75 : 0);
    const f = a.face; here(a, t); f.lx = 1.2 * hold(t, 0.44, 0.5, 1.4, 1.46) + 1.2 * ramp(t, 1.56, 1.62); f.ly = 1.2 * hold(t, 0.6, 0.7, 1.08, 1.12) + 1.0 * hold(t, 1.56, 1.6, 1.86, 1.9); f.wide = 1 + 0.35 * hold(t, 0.14, 0.24, 1.42, 1.48); f.mouth = t < 0.5 ? 'oh' : t > 1.1 && t < 1.26 ? 'oh' : t < 1.46 ? 'flat' : 'smile'; f.mw = f.mh = 0.8; f.brows = 1; f.up = 0.5 * hold(t, 0.2, 0.3, 1.4, 1.46); f.frown = 0.8 * hold(t, 1.08, 1.12, 1.3, 1.36); f.blink(t, 0.98);
  },
});

// ───────────────────────────────────────────── what a body is made of
gag('目', {
  props: [front(T.bigEye), front(T.bigIris), front(T.bigLid), front(P.drop)],
  cues: [[0.20, 'pon', { pitch: -4 }], [0.52, 'tick', { gain: 0.4 }], [0.78, 'tick', { gain: 0.4, pitch: 3 }], [1.18, 'clap', { gain: 0.35, pitch: 9 }], [1.36, 'clap', { gain: 0.35, pitch: 9 }], [1.60, 'plip', { gain: 0.7 }]],
  act(a, t) {
    // One eye. A big one. It has never seen anything so close, and it cannot stop looking at you.
    const w = Math.max(0.75, Math.min(1.3, a.W / a.S * 1.0)) * (a.person ? 0.9 : 1), k = pop(t, 0.10, 0.9) * gone(t, 1.92, 0.07) * w, sh = 1 - pop(t, 0.20, 0.8) * 0.90 + 0.88 * (bump(t, 1.12, 1.24) + bump(t, 1.30, 1.42)) + 0.86 * ramp(t, 1.80, 1.88), lx = -1.1 * hold(t, 0.42, 0.48, 0.66, 0.72) + 1.1 * hold(t, 0.70, 0.78, 0.92, 0.98), near = hold(t, 1.0, 1.10, 1.7, 1.8), y = a.person ? 0 : -0.06; a.on(0, 0, y, k, 0, 0, 0, 0.02); a.on(1, lx * 0.16 * k, y + 0.03 * k, k * (1 + 0.16 * near), 0, 0, 0, 0.10); const cl = Math.max(0.10, Math.min(1, sh)); a.size(0.74 + 0.33 * Math.min(1, cl * 1.5), cl * 1.02).on(2, 0, y + 0.475 * k, k, 0, 0, 0, 0.30); const tr = line(t, 1.46, 1.62); if (t > 1.44 && t < 1.64) a.on(3, 0.30 * k, y - 0.28 * k - 0.6 * tr * tr, 0.55 * w, 0, 0, 0, 0.2);
    const s = a.soft; s.squash(-0.10 * hold(t, 0.2, 0.28, 1.7, 1.8) + 0.05 * near); s.bow = 0.16 * near; s.lean = 0.10 * lx; a.face.on = 0;
  },
});
gag('足', {
  props: [free(T.bareFoot(-1)), free(T.bareFoot(1)), free(P.pebble(4))],
  cues: [[0.14, 'boing', { pitch: -2, gain: 0.7 }], [0.46, 'step', { on: 'stone' }], [0.64, 'step', { on: 'stone', pitch: 1 }], [0.82, 'step', { on: 'stone', pitch: 2 }], [1.10, 'thud', { gain: 0.8, pitch: 4 }], [1.14, 'say', { who: 'gate', pitch: 9, gain: 0.7 }], [1.40, 'step', { on: 'stone' }], [1.62, 'step', { on: 'stone' }]],
  fx: [[1.10, (a, m) => m.rays(a.ground(-0.24, 0.6), { size: 0.35 * a.S, n: 8 })]],
  act(a, t) {
    // Two feet. One of them is impatient. The other one is about to be unlucky.
    const k = pop(t, 0.12, 0.9) * (1 - ramp(t, 1.78, 1.92)), w = Math.max(0.24, 0.27 * a.W / a.S), tap = bump(t, 0.36, 0.46) + bump(t, 0.54, 0.64) + bump(t, 0.72, 0.82), hopU = toss(t, 1.14, 1.40) + toss(t, 1.40, 1.62), raise = hold(t, 1.14, 1.20, 1.60, 1.68), leg = 0.40, s = a.soft; s.y = a.S * (leg * k + 0.24 * hopU); s.squash(0.10 * bump(t, 0, 0.14) + hit(t, 1.40, 0.10) + hit(t, 1.62, 0.10)); s.lean = -0.16 * raise + 0.05 * tap; a.size(1, k).foot(1, w, 0.24 * hopU, 0.06, k > 0.02 ? 1.18 : 0, 0, 0.10, -0.5 * tap); a.size(1 + 0.25 * raise, k * (1 + 0.1 * raise)).foot(0, -w - 0.10 * raise, 0.24 * hopU + 0.26 * raise, 0.06 + 0.10 * raise, k > 0.02 ? 1.18 : 0, 0.35 * raise + 0.1 * shake(t, 9) * raise, -0.10); const d = fall(t, 0.94, 1.10), away = line(t, 1.10, 1.45); if (t > 0.9 && t < 1.6) a.foot(2, -w - 0.55 * away, 0.16 + 1.9 * (1 - d) + 0.35 * toss(away, 0, 1) - 0.16 * away, 0.42 + 0.2 * away, 0.95, 5 * away);
    const f = a.face; here(a, t); f.mouth = t < 0.34 ? 'oh' : t < 1.08 ? 'flat' : t < 1.62 ? 'big' : 'wavy'; if (t > 1.08 && t < 1.62) { f.mw = 0.8; f.mh = 0.7; } f.lx = t < 0.34 ? 0 : t < 0.94 ? 1 : 0; f.ly = -1.2 * hold(t, 0.14, 0.2, 0.32, 0.36) + 1.2 * hold(t, 0.94, 0.98, 1.06, 1.1); f.brows = 1; f.frown = 0.7 * hold(t, 0.36, 0.42, 0.9, 0.95); f.heavy = 0.35 * hold(t, 0.36, 0.42, 0.9, 0.95); f.up = hold(t, 0.95, 1, 1.6, 1.7); ouch(a, t, 1.10, 1.64); f.blush = ramp(t, 1.64, 1.7);
  },
});
gag('心', {
  props: [front(R.heart), P.spring], her: 'shy',
  cues: [[0.20, 'drum', { gain: 0.5, pitch: 5 }], [0.33, 'drum', { gain: 0.35, pitch: 2 }], [0.58, 'boing', { pitch: 3 }], [0.78, 'drum', { gain: 0.9, pitch: 5 }], [0.91, 'drum', { gain: 0.6, pitch: 2 }], [1.10, 'drum', { gain: 0.9, pitch: 5 }], [1.22, 'drum', { gain: 0.6, pitch: 2 }], [1.40, 'snuff', { pitch: 4 }], [1.62, 'pon', { gain: 0.5, pitch: 12 }]],
  fx: [[0.78, (a, m) => m.rays(a.at((0.5 * a.W / a.S + 0.55) * a.S, a.H * 0.62 + 0.55 * a.S, 0.3), { size: 0.42 * a.S, n: 9, color: '#c8504a' })], [1.10, (a, m) => m.rays(a.at((0.5 * a.W / a.S + 0.55) * a.S, a.H * 0.62 + 0.55 * a.S, 0.3), { size: 0.46 * a.S, n: 9, color: '#c8504a' })]],
  act(a, t) {
    // It had no idea that there was anything beating in there. Neither did we.
    const out = pop(t, 0.56, 0.75) * (1 - ramp(t, 1.34, 1.44)), beat = hit(t, 0.20, 1, 3, 10) * 0.6 + hit(t, 0.33, 1, 3, 12) * 0.4 + hit(t, 0.78, 1, 3, 9) + hit(t, 0.91, 1, 3, 12) * 0.6 + hit(t, 1.10, 1, 3, 9) + hit(t, 1.22, 1, 3, 12) * 0.6, w = a.W / a.S, h = a.H / a.S, x0 = 0.16 * w, y0 = 0.40 * h, dx = (0.5 * w + 0.55 - x0) * out, dy = (0.22 * h + 0.55) * out, L = Math.hypot(dx, dy), th = Math.atan2(-dx, dy); const s = pop(t, 0.08) * (0.34 + 0.72 * Math.min(1.1, out)) * (1 + 0.24 * beat) * (t > 1.44 ? 1 - ramp(t, 1.44, 1.52) : 1); a.foot(0, x0 + dx, y0 + dy, 0.12 * out, s, -0.18 * out + 0.10 * beat); if (L > 0.03) a.size(1.1, L / 0.42).foot(1, x0, y0, 0.30 * w, 1, th); const e = show(t, 1.62, 1.80); if (e > 0.01) a.top(0, 0.30, 0.10 + 0.25 * (t - 1.62), 0.1, 0.42 * e);
    a.soft.squash(0.04 * beat + 0.12 * hold(t, 0.46, 0.54, 0.56, 0.60) + hit(t, 1.42, 0.12)); a.soft.lean = -0.10 * out; const f = a.face; here(a, t); f.lx = 1.1 * hold(t, 0.6, 0.66, 1.34, 1.42); f.ly = -0.9 * hold(t, 0.14, 0.2, 0.5, 0.56) + 0.9 * hold(t, 0.6, 0.66, 1.34, 1.42); f.mouth = t < 0.56 ? 'flat' : t < 1.42 ? 'oh' : 'wavy'; startled(a, t, 0.56, 1.36); f.blush = hold(t, 0.7, 0.9, 1.9, 2); if (t > 1.44) f.lx = -hold(t, 1.46, 1.5, 1.6, 1.64) + 0.9 * hold(t, 1.66, 1.7, 1.86, 1.9); f.ly += t > 1.64 ? 0.8 : 0;
  },
});
gag('見', {
  props: [front(T.binoculars)], her: 'look',
  cues: [[0.14, 'fold', { gain: 0.6 }], [0.46, 'lever', { gain: 0.4, pitch: 6 }], [0.82, 'lever', { gain: 0.4, pitch: 8 }], [1.10, 'ding', { gain: 0.6 }], [1.52, 'unfold', { gain: 0.5 }]],
  fx: [[1.12, (a, m) => m.rays(a.at(0, a.eyes, a.thing.front + 0.4), { size: 0.8 * a.S, n: 14 })]],
  act(a, t) {
    // It looks far to the left, far to the right, and then, very near: you.
    const k = pop(t, 0.12) * (1 - ramp(t, 1.60, 1.70)), dn = ramp(t, 1.48, 1.64), pan = -hold(t, 0.34, 0.44, 0.60, 0.68) + hold(t, 0.66, 0.78, 0.94, 1.02), z = pop(t, 1.08, 1.1) * (1 - ramp(t, 1.42, 1.50)); a.on(0, 0.10 * pan, -0.05 - 0.55 * dn, k * (1.22 + 0.22 * z), -0.10 * pan, 0.35 * pan, 0, 0.12); const s = a.soft; s.lean = 0.22 * pan; s.x = 0.10 * a.S * pan; s.bow = 0.35 * z; s.squash(-0.08 * hold(t, 0.3, 0.4, 1, 1.05) + hit(t, 1.10, 0.07));
    const f = a.face; here(a, t); const g = k * (1 - dn); f.gap = 0.2 + (0.105 + 0.055 * z) * g; f.x = 0.10 * pan * a.head; f.wide = 1 + 0.46 * g + 0.22 * z; f.dot = 1 + 0.15 * g - 0.3 * hold(t, 1.10, 1.14, 1.24, 1.30) + 0.25 * hold(t, 1.28, 1.34, 1.44, 1.5); f.lx = 0.8 * pan; f.mouth = t < 1.08 ? 'flat' : t < 1.5 ? 'oh' : 'wavy'; f.brows = 1; f.up = 0.9 * g; if (t > 1.5) { f.lx = -1.1; f.ly = 0.5; } f.blush = ramp(t, 1.3, 1.45); f.sweat = ramp(t, 1.5, 1.58); f.blink(t, 1.36);
  },
});
gag('兄', {
  props: [free(T.kid), R.pointer],
  cues: [[0.10, 'say', { who: 'child', pitch: 9 }], [0.26, 'land', { on: 'grass', gain: 0.6 }], [0.46, 'land', { on: 'grass', gain: 0.6 }], [0.70, 'tick'], [0.86, 'tick'], [1.02, 'tick'], [1.24, 'boing', { pitch: 7, gain: 0.7 }], [1.50, 'pon', { pitch: 3 }], [1.56, 'say', { who: 'child', pitch: 14 }]],
  fx: [[1.52, (a, m) => m.sparkle(a.above(0.35), { size: 0.5 * a.S, n: 5, quiet: true })]],
  act(a, t) {
    // The big brother. First he has to be strict. Then he has to be carried on somebody's head, so that he can carry somebody.
    const w = a.W / a.S, k = 1.35 * pop(t, 0.04, 1.6) * gone(t, 1.88, 0.08), u1 = line(t, 0.08, 0.26), u2 = line(t, 0.28, 0.46), up = line(t, 1.22, 1.50), x0 = 0.5 * w + 0.30, x = up > 0 ? mix(x0, 0, up) : mix(mix(x0 + 0.95, x0 + 0.42, u1), x0, u2), y = up > 0 ? mix(0, a.H / a.S - 0.06, ramp(up, 0, 0.8)) + 0.55 * toss(up, 0, 1) : 0.28 * (toss(u1, 0, 1) + toss(u2, 0, 1)), sad = hold(t, 0.66, 0.76, 1.14, 1.2), j = 0.05 * Math.abs(wave(t, 2.6)) * ramp(t, 1.54, 1.6); a.size(1 + 0.10 * sad + hit(t, 1.50, 0.12), 1 - 0.16 * sad - hit(t, 1.50, 0.14)).foot(0, x, y + j, up > 0 ? 0.06 : 0.28, k, -0.12 * sad, t < 1.2 ? -0.55 : 0); const wag = pop(t, 0.56) * (1 - ramp(t, 1.10, 1.20)); a.side(1, 1, 0.02, 0.62, wag * 0.95, -0.25 + 0.34 * wave(t, 6.2) * hold(t, 0.64, 0.7, 1.04, 1.1), 0, 0, 0.16);
    a.soft.squash(-0.07 * hold(t, 0.5, 0.6, 1.1, 1.2) + hit(t, 1.50, 0.12)); a.soft.lean = 0.12 * hold(t, 0.5, 0.6, 1.1, 1.22); const f = a.face; here(a, t); f.lx = 1.1 * hold(t, 0.1, 0.18, 1.2, 1.3); f.ly = -0.7 * hold(t, 0.4, 0.5, 1.2, 1.26) + 1.2 * ramp(t, 1.36, 1.46); f.brows = 1; f.frown = 1.1 * hold(t, 0.48, 0.58, 1.08, 1.16) - 0.5 * hold(t, 1.12, 1.16, 1.24, 1.3); f.up = -0.2 * hold(t, 0.48, 0.58, 1.08, 1.16) + 0.6 * ramp(t, 1.4, 1.5); f.mouth = t < 0.5 ? 'smile' : t < 1.12 ? (wave(t, 6.2) > 0 ? 'oh' : 'flat') : t < 1.24 ? 'flat' : 'smile'; f.blush = ramp(t, 1.5, 1.6); if (t > 1.6) bliss(a, t, 1.6, 1.88);
  },
});

// ───────────────────────────────────────────── the market
gag('売', {
  props: [R.headband, free(R.flagSale), free(R.flagCloth), front(R.priceTag), front(T.soldTag), free(T.coin)],
  cues: [[0.10, 'pon', { pitch: 2 }], [0.22, 'flutter', { gain: 0.6 }], [0.36, 'unhang', { gain: 0.6 }], [0.56, 'say', { who: 'gate', pitch: 7, gain: 0.7 }], [0.58, 'clap'], [0.76, 'clap'], [0.94, 'clap'], [1.34, 'coin'], [1.52, 'tick', { gain: 0.8 }]],
  fx: [[1.34, (a, m) => m.sparkle(a.above(0.12), { size: 0.5 * a.S, n: 6, quiet: true })]],
  act(a, t) {
    // Come and buy, come and buy! Somebody does. Only then does it see what is written on the tag.
    const w = a.W / a.S, k = gone(t, 1.90, 0.07), cry = bump(t, 0.52, 0.70) + bump(t, 0.70, 0.88) + bump(t, 0.88, 1.08); a.size(w * 1.02, 1, w).top(0, 0, -0.24 * a.H / a.S, 0, pop(t, 0.08) * k * 1.0); const fl = pop(t, 0.20) * k; a.side(1, 1, 0.20, 0, fl * 1.1, 0.04 * wave(t, 1.4), 0, 0, -0.1); a.size(1 + 0.08 * wave(t, 2.6), 1).side(2, 1, 0.20, 0, fl * 1.1, 0.04 * wave(t, 1.4), 0.25 * wave(t, 2), 0, -0.1); const tag = pop(t, 0.34, 0.8), flip = ramp(t, 1.48, 1.62) * PI, sw = 0.5 * hit(t, 0.36, 1, 1.6, 2.5) + 0.05 * wave(t, 1.8), side = Math.cos(flip) > 0 ? 3 : 4; a.size(Math.max(0.05, Math.abs(Math.cos(flip))), 1).foot(side, -0.30 * w, 0.62 * a.H / a.S, 0.10, tag * k * 0.80, sw); const u = line(t, 1.08, 1.34); if (t > 1.08) a.top(5, mix(-2.0, 0.02, u), 0.12 + 0.8 * toss(u, 0, 1) + 0.18 * toss(t, 1.34, 1.48), 0.1, 1.3 * k, 0, t < 1.48 ? t * 24 : 0);
    a.soft.squash(-0.10 * cry + hit(t, 1.34, 0.10)); a.soft.lean = 0.10 * wave(t, 2.7) * hold(t, 0.5, 0.56, 1.04, 1.1); const f = a.face; here(a, t); f.my = 0.02; f.mouth = cry > 0.1 ? 'big' : t < 1.08 ? 'smile' : t < 1.5 ? 'smile' : 'wavy'; if (cry > 0.1) { f.mw = 0.85; f.mh = 0.2 + 0.6 * cry; } f.eyes(cry > 0.3 ? 0 : 1); f.happy = true; f.lx = -1 * hold(t, 1.10, 1.14, 1.28, 1.32) - 0.9 * ramp(t, 1.56, 1.6); f.ly = 0.9 * hold(t, 1.12, 1.18, 1.44, 1.5) - 1.1 * ramp(t, 1.56, 1.6); f.blush = hold(t, 0.5, 0.6, 1.4, 1.5); if (t > 1.52) startled(a, t, 1.52, 1.95); f.sweat = ramp(t, 1.6, 1.66); if (t > 1.36 && t < 1.5) bliss(a, t, 1.36, 1.5);
  },
});
const words = [0.18, 0.32, 0.44, 0.54, 0.63, 0.71, 0.78, 0.85, 0.92];
gag('言', {
  cues: [...words.map((s, i) => [s, 'say', { who: 'gate' as const, pitch: 4 + (i % 4) * 2 + (i > 5 ? 4 : 0), gain: 0.55 }] as const), [1.06, 'cough', { gain: 0.6 }], [1.30, 'sniff', { pitch: -4 }], [1.62, 'say', { who: 'gate', pitch: 9, gain: 0.7 }]],
  fx: [...words.map((s, i) => [s, (a: Act) => { const q = dice(i, 5) - 0.5, p = a.at(0.24 * a.S, a.eyes - 0.18 * a.S, a.thing.front + 0.35); a.m.signs.add('言', p[0], p[1], p[2], { size: (0.25 + 0.05 * dice(i)) * a.S, up: (0.85 + 1.5 * q) * a.S, right: (1.75 - 0.4 * Math.abs(q)) * a.S, sway: 0.02 * a.S, turn: q * 0.7, life: 0.85, color: a.m.ink(p) }); }] as const), [1.62, (a) => { const p = a.at(0.24 * a.S, a.eyes - 0.18 * a.S, a.thing.front + 0.35); a.m.signs.add('言', p[0], p[1], p[2], { size: 0.32 * a.S, up: 0.6 * a.S, right: 0.8 * a.S, life: 0.8, color: a.m.ink(p) }); }]],
  act(a, t) {
    // It has so much to say. It says it all at once. It forgets to breathe.
    const talk = hold(t, 0.14, 0.18, 0.98, 1.04), flap = Math.abs(Math.sin(t * 40 + 3 * Math.sin(t * 13))), empty = hold(t, 1.02, 1.10, 1.26, 1.34), breath = hold(t, 1.30, 1.50, 1.60, 1.66), s = a.soft; s.squash(-0.03 * flap * talk + hit(t, 1.62, 0.08)); s.belly = -0.22 * ramp(t, 0.4, 1.0) * (1 - ramp(t, 1.30, 1.48)) + 0.24 * breath; s.lean = 0.14 * talk; s.bow = 0.10 * talk + 0.30 * empty; const f = a.face; here(a, t); f.mouth = t > 1.02 && t < 1.30 ? 'wavy' : t > 1.5 && t < 1.62 ? 'flat' : 'big'; f.mw = 0.62 + 0.14 * talk; f.mh = talk > 0.1 ? 0.14 + 0.52 * flap : t > 1.6 && t < 1.78 ? 0.5 : 0.35; if (t > 1.78) { f.mouth = 'smile'; f.mw = 1; } f.brows = 1; f.up = 0.8 * flap * talk; f.frown = 0.5 * Math.sin(t * 9) * talk - 0.8 * empty; f.blush = ramp(t, 0.5, 0.95) * (1 - ramp(t, 1.4, 1.6)); f.sweat = hold(t, 0.8, 0.9, 1.3, 1.4); f.sweatY = 0.2 * line(t, 0.8, 1.3); f.lx = 0.8 * Math.sin(t * 9) * talk; if (t > 0.72 && t < 1.0) { f.eyes(0); f.happy = false; f.tight = true; } if (empty > 0.4) { f.heavy = 0.6; f.cross = 0.7; } if (breath > 0.6) asleep(a, t, 1.4, 1.62);
  },
});
gag('読', {
  props: [front(Q.glasses), free(Q.scroll), free(Q.roller)], her: 'think',
  cues: [[0.10, 'pon', { pitch: 9, gain: 0.5 }], [0.22, 'unfold'], [0.62, 'page', { gain: 0.5 }], [0.90, 'page', { gain: 0.5 }], [1.12, 'say', { who: 'child', pitch: 3, gain: 0.6 }], [1.36, 'sniff'], [1.68, 'fold']],
  act(a, t) {
    // Column after column, from right to left. It is the best story it has ever read. It is also a sad one.
    const y = Math.max(1.12, a.eyes / a.S + 0.62), x = -(0.5 * a.W / a.S + 0.42), k = pop(t, 0.14) * (1 - ramp(t, 1.72, 1.84)), L = (0.10 + 0.90 * ramp(t, 0.24, 0.56) * (1 - ramp(t, 1.60, 1.74))) * (y - 0.06), sw = 0.03 * wave(t, 0.9); a.on(0, 0, 0.0, pop(t, 0.08) * gone(t, 1.90, 0.08) * 1.12); a.size(1.2, L).foot(1, x, y, 0.12, k > 0.02 ? 1 : 0, sw, 0.22); a.foot(2, x, y, 0.12, k * 1.15, sw, 0.22); const tear = hold(t, 1.30, 1.36, 1.6, 1.66); a.soft.lean = -0.13 * hold(t, 0.3, 0.45, 1.6, 1.75); a.soft.squash(0.03 * shake(t, 4) * tear + hit(t, 1.12, -0.06));
    const f = a.face, col = (t - 0.40) / 0.22, c = Math.floor(col), u = col - c; here(a, t); f.lx = -1.1 * hold(t, 0.16, 0.24, 1.64, 1.72); f.ly = t > 0.40 && t < 1.08 ? 1.1 - 2.2 * u : 0.8 * hold(t, 0.16, 0.24, 0.4, 0.42); f.lx -= 0.05 * c * (t < 1.08 ? 1 : 0); f.mouth = t < 1.08 ? 'flat' : t < 1.30 ? 'oh' : t < 1.68 ? 'frown' : 'smile'; f.my = 0.03; f.mw = 0.7; f.brows = 1; f.up = 0.9 * hold(t, 1.08, 1.14, 1.28, 1.32); f.frown = -1 * hold(t, 1.28, 1.34, 1.64, 1.72); startled(a, t, 1.08, 1.30, 0.8); f.sweat = tear; f.sweatY = 0.14 + 0.32 * line(t, 1.32, 1.62); if (tear > 0.4) asleep(a, t, 1.42, 1.62); f.blush = 0.7 * tear;
  },
});
gag('夕', {
  props: [free(T.disk(0.62, '#e8743a')), free(R.crow), free(R.crowWing), free(R.crowWing)], shadow: false, her: 'think',
  cues: [[0.10, 'gong', { gain: 0.5 }], [0.62, 'say', { who: 'gate', pitch: 12, gain: 0.35 }], [0.86, 'say', { who: 'gate', pitch: 10, gain: 0.3 }], [1.30, 'snuff', { gain: 0.5, pitch: -6 }]],
  act(a, t) {
    // Evening. A bell somewhere. A crow goes home. It would like to go home, too, but it is a stone, and this is it.
    const w = Math.max(1, a.W / a.S), rise = pop(t, 0.06, 0.55), set = ramp(t, 1.35, 1.92); a.foot(0, 0.42 * w, a.H / a.S * 0.98 - 1.1 * set + 0.25 * (rise - 1), -0.55 * w, Math.min(1, rise) * w * (1 - 0.2 * set) * (1 - ramp(t, 1.80, 1.94))); const u = line(t, 0.34, 1.62), x = mix(-1.9, 2.0, u), y = 0.55 + 0.30 * u + 0.05 * wave(t, 1.8), fl = 0.9 * Math.sin(t * 13), s = 1.15; if (u > 0 && u < 1) { a.top(1, x, y, 0.05, s, 0.08); a.top(2, x, y + 0.04, 0.10, s, 0.3 - fl, 0, 0); a.top(3, x - 0.02, y + 0.04, -0.05, s * 0.92, 0.45 - fl); }
    a.soft.squash(0.10 * bump(t, 0.95, 1.55) + 0.03 * wave(t, 0.7)); a.soft.lean = 0.12 * hold(t, 0.7, 1.1, 1.8, 1.95); const f = a.face; here(a, t); f.lx = Math.max(-1.1, Math.min(1.1, x * 0.75)) * hold(t, 0.34, 0.4, 1.5, 1.6); f.ly = 0.9 * hold(t, 0.34, 0.42, 1.5, 1.6); f.heavy = 0.5 * ramp(t, 0.3, 0.7); f.mouth = t < 1.0 ? 'smile' : t < 1.4 ? 'oh' : 'smile'; f.mw = t < 1.0 || t > 1.4 ? 0.8 : 0.6; f.mh = 0.7; f.brows = 1; f.frown = -0.7; f.up = 0.2; f.blush = 0.7 * ramp(t, 0.1, 0.5); if (t > 1.02 && t < 1.42) asleep(a, t, 1.02, 1.42);
  },
});
gag('名', {
  props: [{ p: R.card, front: true, free: true }], her: 'bow',
  cues: [[0.16, 'page'], [0.40, 'say', { who: 'gate', pitch: 5 }], [0.44, 'rin', { gain: 0.35, pitch: 3 }], [1.42, 'cough', { gain: 0.5, pitch: 4 }], [1.76, 'fold', { gain: 0.5 }]],
  fx: [[0.30, (a) => { const p = a.pulled(0, a.H * 0.36 - 0.21 * a.S, 0.60 * a.S); a.m.signs.add('名', p[0], p[1], p[2], { size: 0.27 * a.S, up: 0, right: 0, sway: 0, life: 1.52 }); }]],
  act(a, t) {
    // A visiting card, held in both hands, with a deep bow. Now it is your turn. It can wait. It is waiting.
    const k = pop(t, 0.14, 1.1) * (1 - ramp(t, 1.74, 1.86)), bow = hold(t, 0.30, 0.46, 0.92, 1.12), h = a.H / a.S; a.foot(0, 0, 0.36 * h - 0.02, 0.60, k * 1.35, 0.008 * shake(t, 5)); a.soft.bow = 0.75 * bow; a.soft.squash(0.06 * bow - 0.05 * hold(t, 1.12, 1.2, 1.7, 1.8)); a.soft.lean = 0.06 * hold(t, 1.34, 1.42, 1.66, 1.74);
    const f = a.face; here(a, t); asleep(a, t, 0.38, 1.02); f.mouth = t < 1.1 ? 'flat' : t < 1.4 ? 'smile' : t < 1.52 ? 'oh' : 'flat'; f.mw = 0.7; f.my = 0.05; f.brows = 1; f.up = 0.8 * hold(t, 1.12, 1.18, 1.74, 1.8); f.one = 0.8 * hold(t, 1.36, 1.42, 1.72, 1.78); f.wide = 1 + 0.10 * hold(t, 1.12, 1.18, 1.74, 1.8); f.blink(t, 1.24); f.blink(t, 1.58); f.lx = 0.9 * hold(t, 1.62, 1.66, 1.74, 1.78);
  },
});
gag('前', {
  cues: [[0.10, 'boing', { pitch: -4 }], [0.36, 'thud', { pitch: 3 }], [0.38, 'clap', { gain: 0.6, pitch: -6 }], [0.70, 'lever', { gain: 0.5, pitch: 9 }], [1.22, 'pon', { pitch: 4 }], [1.52, 'thud', { gain: 0.6 }]],
  fx: [[1.52, (a, m) => { for (const x of [-0.45, 0.45]) m.dust(a.ground(x, 0.3), 'ground', { size: 0.3 * a.S, n: 3 }); }]],
  act(a, t) {
    // To the front! There is a sheet of paper there. It is where pictures end.
    const e = a.app.cam.cam.position, s = a.soft, k = 0.52 * ramp(t, 0.12, 0.36) * (1 - ramp(t, 1.20, 1.52)), nx = -a.app.cam.right.z, nz = a.app.cam.right.x, dx = e.x - a.thing.x, dy = e.y - a.thing.y - a.H * 0.5, dz = e.z - a.thing.z, stuck = hold(t, 0.35, 0.37, 1.18, 1.24), slide = ramp(t, 0.58, 1.18); s.x = (dx * a.app.cam.right.x + dz * a.app.cam.right.z) * k; s.z = (dx * nx + dz * nz) * k; s.y = dy * k + 0.5 * a.S * toss(t, 1.20, 1.52) - 0.34 * a.S * slide * stuck; s.squash(0.14 * bump(t, 0, 0.12) - 0.14 * hold(t, 0.12, 0.2, 0.3, 0.35) + hit(t, 1.52, 0.18)); s.sr *= 1 + 0.22 * stuck; s.su *= 1 + (0.10 + 0.10 * slide) * stuck; s.sn *= 1 - 0.75 * stuck; s.lean += 0.10 * slide * stuck;
    const f = a.face; here(a, t); ouch(a, t, 0.35, 0.60); f.wide = 1 + 0.25 * stuck; f.dot = 1 - 0.25 * stuck; f.mouth = t < 0.35 ? 'smile' : t < 1.2 ? 'big' : 'flat'; if (t > 0.35 && t < 1.2) { f.mw = 1.0; f.mh = 0.42 + 0.12 * slide; } f.cross = 0.9 * hold(t, 0.62, 0.7, 1.16, 1.22); f.brows = 1; f.up = 0.5 * stuck; f.blush = ramp(t, 0.6, 0.8); ouch(a, t, 1.5, 1.66); f.lx = -0.8 * hold(t, 1.70, 1.74, 1.9, 2);
  },
});
gag('星', {
  props: [free(P.star()), free(P.star('#e3b653', 0.13)), free(P.star('#f0cf7c', 0.11)), free(P.star('#e3b653', 0.12))],
  cues: [[0.10, 'whoosh', { gain: 0.5, pitch: 9 }], [0.42, 'ding'], [0.43, 'thud', { gain: 0.5, pitch: 6 }], [0.72, 'rin', { gain: 0.5, pitch: 5 }], [1.10, 'rin', { gain: 0.4, pitch: 7 }], [1.76, 'sparkle', { gain: 0.5 }]],
  fx: [[0.14, (a, m) => { const r = a.app.cam.right; for (let i = 0; i < 7; i++) { const u = i / 7, p = a.at(mix(2.4, 0.1, u) * a.S, a.H + mix(2.3, 0.2, u) * a.S, 0); m.bit(false, p[0], p[1], p[2], 0.2 * r.x, 0.1, 0, { shape: 'gold', kind: 'metal', color: '#e3b653', size: 0.055 * a.S, pull: 0.7, drag: 1.5, spin: 6, life: 0.8, from: 1, to: 0 }, u * 0.28); } }], [0.42, (a, m) => m.rays(a.above(0.1), { size: 0.62 * a.S, n: 12, color: '#d79b2c' })]],
  act(a, t) {
    // Make a wish. Quick. Oh.
    const u = line(t, 0.10, 0.42), s0 = 0.78, w = Math.max(0.7, a.W / a.S); const stuck = t > 0.42; a.top(0, stuck ? 0.05 : mix(2.4, 0.05, u), stuck ? 0.10 + 0.22 * toss(t, 0.42, 0.62) : mix(2.3, 0.10, u), 0.05, s0 * pop(t, 0.08, 2) * gone(t, 1.80, 0.12), stuck ? 0.35 + 0.35 * hit(t, 0.42, 1, 3, 5) : u * 10); for (let i = 0; i < 3; i++) { const q = t * 6.4 + i * 2.094, k = pop(t, 0.60 + i * 0.05) * gone(t, 1.62 + i * 0.04, 0.1); a.top(1 + i, Math.cos(q) * 0.62 * w, 0.12 + 0.05 * Math.sin(q * 2), Math.sin(q) * 0.45 * w, k * 1.1, t * 5); }
    a.soft.squash(hit(t, 0.42, 0.26, 3.2, 5)); const d = hold(t, 0.62, 0.72, 1.60, 1.70); a.soft.lean = 0.14 * Math.sin(t * 6.4) * d; a.soft.bow = 0.08 * Math.cos(t * 6.4) * d; const f = a.face; here(a, t); f.lx = 1.1 * hold(t, 0.06, 0.12, 0.36, 0.42) + 0.9 * Math.cos(t * 6.4) * d; f.ly = 1.1 * hold(t, 0.06, 0.12, 0.38, 0.42) + 0.9 * Math.sin(t * 6.4) * d; f.cross = 0.35 * d; ouch(a, t, 0.41, 0.62); f.mouth = t < 0.4 ? 'smile' : t < 1.62 ? 'wavy' : 'smile'; f.brows = 1; f.up = 0.6 * hold(t, 0.08, 0.12, 0.38, 0.42); f.frown = -0.6 * d; f.wide = 1 + 0.1 * d; if (t > 1.7) f.ly = 1.1;
  },
});
void show;
