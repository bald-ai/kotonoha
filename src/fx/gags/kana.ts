/** Words that are written in sounds: the animals of the ferry and the theatre, clothes, coffee, and a few borrowed words. Others borrow a joke by their subject. */
import { bump, fall, gone, hit, hold, line, mix, plop, pop, ramp, shake, steps, toss, wave } from '../curves';
import type { Prop, PropUse } from '../cast';
import type { Magic } from '../magic';
import * as P from '../props';
import * as Q from '../props2';
import * as R from '../props3';
import * as T from '../props4';
import * as N from '../props5';
import * as K from '../props6';
import { gag, GAGS } from '../registry';
import type { Act } from '../act';
import { LOANWORDS } from '../../lang/loanwords';
import { asleep, bliss, here, ouch, startled } from './_';

const PI = Math.PI;
const front = (p: Prop): PropUse => ({ p, front: true }), free = (p: Prop): PropUse => ({ p, free: true });

// ───────────────────────────────────────────── the river
gag('かに', {
  props: [K.claw, K.clawTip, K.claw, K.clawTip, K.crabLegs, K.crabLegs], her: 'surprise',
  cues: [[0.12, 'pon', { pitch: 3 }], [0.18, 'pon', { pitch: 5 }], [0.46, 'clap', { gain: 0.7, pitch: 7 }], [0.60, 'clap', { gain: 0.7, pitch: 7 }], [1.06, 'clap', { gain: 0.7, pitch: 9 }], [1.20, 'clap', { gain: 0.7, pitch: 9 }], [1.62, 'bubble', { gain: 0.6, pitch: 6 }]],
  fx: Array.from({ length: 5 }, (_, i) => [1.36 + i * 0.10, (a: Act, m: Magic) => { const p = a.at((m.rnd() - 0.5) * 0.16 * a.S, a.eyes - 0.26 * a.head, a.thing.front + 0.25); m.bit(true, p[0], p[1], p[2], (m.rnd() - 0.5) * 0.5 * a.S, 0.5 * a.S, 0.2, { color: '#f4fbff', kind: 'paper', size: (0.035 + 0.03 * m.rnd()) * a.S, pull: -0.4, drag: 1, life: 0.6, from: 0.4, to: 1 }); }] as const),
  act(a, t) {
    // Sideways. It has never gone anywhere sideways before. Snip, snip.
    const k = pop(t, 0.10) * gone(t, 1.88, 0.09), w = a.W / a.S, go = 0.46 * (ramp(t, 0.30, 0.76) - ramp(t, 0.86, 1.36) * 1.0), run = hold(t, 0.28, 0.34, 0.74, 0.80) + hold(t, 0.84, 0.90, 1.34, 1.40), sn = hold(t, 0.40, 0.46, 0.48, 0.54) + hold(t, 0.55, 0.60, 0.62, 0.68) + hold(t, 1.0, 1.06, 1.08, 1.14) + hold(t, 1.15, 1.20, 1.22, 1.28), s = a.soft; s.x = go * a.S; s.y = 0.05 * a.S * Math.abs(Math.sin(t * 30)) * run; s.squash(0.10 * k - 0.04); s.lean = 0.06 * Math.sin(t * 30) * run;
    for (const d of [-1, 1]) { const i = d < 0 ? 0 : 2, x = d * (0.5 * w - 0.04), y = 0.56 * a.H / a.S, up = -0.35 + 0.18 * wave(t, 1.6, d * 0.2), c = Math.cos(up), n = Math.sin(up); a.foot(i, x, y, 0.08, k * 0.95, up, d < 0 ? PI : 0); a.foot(i + 1, x + d * (0.095 * c - 0.44 * n), y + 0.095 * n + 0.44 * c, 0.09, k * 0.95, up - 0.55 * (1 - sn), d < 0 ? PI : 0); a.foot(d < 0 ? 4 : 5, d * (0.5 * w - 0.06), 0.24 * a.H / a.S, 0.02, k * 1.0, 0.16 * Math.sin(t * 30 + d) * run, d < 0 ? PI : 0); }
    const f = a.face; here(a, t); f.lx = 1.1 * hold(t, 0.28, 0.34, 0.74, 0.80) - 1.1 * hold(t, 0.84, 0.90, 1.34, 1.40); f.mouth = t < 0.3 ? 'oh' : t < 1.36 ? 'flat' : 'oh'; f.mw = f.mh = t > 1.36 ? 0.7 : 1; f.brows = 1; f.frown = 0.4 * run; f.up = 0.3; f.blush = 0.6 * k;
  },
});
gag('わに', {
  props: [{ p: K.crocUp, front: true }, { p: K.crocLow, front: true }, free(P.bird), free(P.wing)], her: 'surprise',
  cues: [[0.12, 'boing', { pitch: -5, gain: 0.7 }], [0.30, 'cabledoor', { gain: 0.4, pitch: 3 }], [0.56, 'tick', { gain: 0.6 }], [0.76, 'tick', { gain: 0.6, pitch: 3 }], [1.10, 'flutter', { gain: 0.6 }], [1.22, 'clap', { pitch: -6 }], [1.24, 'thud', { gain: 0.5, pitch: 5 }]],
  fx: [[1.22, (a, m) => m.rays(a.at((0.5 * a.W / a.S + 0.42) * a.S, a.eyes - 0.1 * a.S, 0.3), { size: 0.42 * a.S, n: 9 })], [1.24, (a, m) => m.feathers(a.at((0.5 * a.W / a.S + 0.55) * a.S, a.eyes + 0.1 * a.S, 0.3), { size: 0.4 * a.S, n: 2, floor: a.thing.y })]],
  act(a, t) {
    // Such long teeth. Somebody cleans them for a living. There is a moment every day when both of them think the same thing.
    const k = pop(t, 0.10, 0.9) * gone(t, 1.88, 0.09), x = (0.32 * a.W) / a.S, y = (a.eyes - 0.24 * a.head) / a.S, op = hold(t, 0.28, 0.44, 1.18, 1.22), sh = 0.02 * shake(t, 8) * hold(t, 0.9, 1.0, 1.16, 1.2); a.foot(0, x, y, 0.06, k * 1.12, 0.62 * op + sh); a.foot(1, x, y, 0.05, k * 1.12, -0.24 * op); const inn = ramp(t, 0.36, 0.52), off = ramp(t, 1.08, 1.50), hop = 0.05 * (toss(t, 0.54, 0.64) + toss(t, 0.74, 0.84)), bx = x + 0.56 + 0.8 * (1 - inn) + 1.1 * off, by = y - 0.05 + 0.16 + 1.3 * (1 - inn) * (1 - inn) + hop + 1.3 * off, fl = inn < 0.98 || off > 0 ? Math.sin(t * 56) : 0; if (t > 0.35 && t < 1.55) { const s = 0.62 * (1 - ramp(off, 0.85, 1)), pk = hold(t, 0.52, 0.56, 0.58, 0.64) + hold(t, 0.72, 0.76, 0.78, 0.84); a.foot(2, bx, by, 0.32, s, 0.35 * pk, off > 0 ? 0 : PI); a.foot(3, bx, by + 0.03, 0.32, s, 0.9 * fl, off > 0 ? 0 : PI); }
    a.soft.squash(-0.05 * op + hit(t, 1.22, 0.10)); a.soft.lean = -0.08 * op + 0.10 * hit(t, 1.22, 1, 3, 6); const f = a.face; here(a, t); f.lx = 1.1 * hold(t, 0.34, 0.42, 1.5, 1.6); f.ly = 0.6 * hold(t, 1.3, 1.36, 1.5, 1.6); f.heavy = 0.45 * hold(t, 0.88, 0.96, 1.16, 1.2); f.brows = 1; f.frown = 0.8 * hold(t, 0.88, 0.96, 1.18, 1.22); f.mouth = ''; ouch(a, t, 1.21, 1.32); if (t > 1.5) { f.lx = 0; f.up = 0.4; f.blush = 0.8; } f.blink(t, 1.62);
  },
});
gag('かさ', {
  props: [K.kasa, front(T.bigEye), front(T.bigIris), front(T.bigLid), front(Q.tongue), P.leg], her: 'stumble',
  cues: [[0.12, 'pof', { gain: 0.6, pitch: 3 }], [0.30, 'boing', { gain: 0.5 }], [0.62, 'step', { on: 'wood', pitch: 2 }], [0.88, 'step', { on: 'wood', pitch: 2 }], [1.14, 'step', { on: 'wood', pitch: 2 }], [1.42, 'say', { who: 'gate', pitch: 9, gain: 0.6 }]],
  act(a, t) {
    // An umbrella that has been forgotten for a hundred years gets one eye, one leg and a very long tongue. Everybody in Japan knows that.
    const w = Math.max(0.9, a.W / a.S * 1.12), k = pop(t, 0.10, 0.8) * gone(t, 1.88, 0.09), leg = 0.42 * pop(t, 0.26) * (1 - ramp(t, 1.70, 1.84)), j = toss(t, 0.40, 0.62) + toss(t, 0.66, 0.88) + toss(t, 0.92, 1.14), h = a.H / a.S, y = h + 0.20, s = a.soft; s.y = a.S * (leg + 0.22 * j); s.sr *= 1 - 0.30 * Math.min(1, k); s.su *= 1 - 0.12 * Math.min(1, k); s.squash(hit(t, 0.62, 0.09) + hit(t, 0.88, 0.09) + hit(t, 1.14, 0.09)); s.lean = 0.12 * Math.sin((t - 0.4) * 12) * hold(t, 0.4, 0.46, 1.1, 1.18); a.size(w * (1 + 0.10 * hit(t, 0.12, 1)), 1).foot(0, 0, y, 0, k * 1.15); const e = pop(t, 0.20) * gone(t, 1.84, 0.09) * 0.62, ey = y - 0.52, z = 0.30 * w; a.foot(1, 0, ey, z, e); a.foot(2, 0.05 * Math.sin(t * 5), ey + 0.02, z + 0.06, e); a.size(1.05, 0.10 + 0.9 * (bump(t, 0.96, 1.08) + 0.0)).foot(3, 0, ey + 0.475 * e, z + 0.16, e); if (t > 1.36 && t < 1.84) a.size(1.5, 2.3 * pop(t, 1.36) * (1 - ramp(t, 1.76, 1.84))).foot(4, 0, ey - 0.30, z + 0.05, 1.0, 0.16 * wave(t, 4)); if (leg > 0.02) a.size(1.3, leg / 1.04).foot(5, 0, 0.05, 0.05, 1.0); a.face.on = 0;
  },
});
gag('かめ', {
  props: [K.shell, K.turtleFoot, K.turtleFoot, front(K.burrow)], her: 'peek',
  cues: [[0.14, 'thud', { gain: 0.6, pitch: 3 }], [0.42, 'step', { on: 'grass', gain: 0.4 }], [0.66, 'step', { on: 'grass', gain: 0.4 }], [0.86, 'tick', { gain: 0.7 }], [0.90, 'pof', { gain: 0.5, pitch: 4 }], [1.48, 'pon', { gain: 0.5, pitch: 7 }]],
  act(a, t) {
    // Slow, careful, safe. A twig cracks somewhere. Nobody is at home.
    const w = Math.max(0.9, a.W / a.S * 1.18), h = Math.max(0.7, a.H / a.S * 1.12), k = pop(t, 0.10, 0.9) * gone(t, 1.88, 0.09), hide = hold(t, 0.88, 0.95, 1.40, 1.50), wk = hold(t, 0.36, 0.42, 0.76, 0.84), s = a.soft; a.size(w, h / 0.75 * (1 - 0.10 * hide), w * 0.95).foot(0, 0, 0.0 + 0.9 * (1 - fall(t, 0.06, 0.14)), -0.20 * w, k); for (const d of [-1, 1]) a.foot(d < 0 ? 1 : 2, d * 0.44 * w, 0, 0.34 * w + 0.10 * Math.max(0, Math.sin(t * 13 * d)) * wk, k * 1.15 * (1 - hide), 0, d * 0.3); s.x = 0.05 * a.S * Math.sin(t * 6.5) * wk; s.squash(0.05 * hide); s.z = -0.10 * a.S * hide; s.sr *= 1 - 0.12 * hide; if (hide > 0.02) a.on(3, 0, -0.05, 0.92 * hide, 0, 0, 0, -0.05); const f = a.face; here(a, t); f.s *= 1 - 0.18 * k; f.heavy = 0.45 * hold(t, 0.2, 0.3, 0.84, 0.88); f.lx = 0.6 * Math.sin(t * 4) * wk - 0.9 * hold(t, 1.02, 1.08, 1.18, 1.22) + 0.9 * hold(t, 1.22, 1.28, 1.38, 1.42); f.mouth = hide > 0.4 ? '' : t < 0.3 ? 'oh' : 'smile'; f.mw = 0.8; f.brows = hide > 0.4 ? 0 : 1; f.up = 0.2; f.z = 0.10 * a.S * hide; if (t > 0.86 && t < 0.98) f.eyes(0.4); f.blink(t, 1.20); f.blush = ramp(t, 1.5, 1.6);
  },
});

// ───────────────────────────────────────────── the theatre
gag('ねこ', {
  props: [R.catEar(-1), R.catEar(1), front(R.whiskers), K.catTail, free(N.milestone), free(Q.teacup), R.paw], her: 'shake',
  cues: [[0.10, 'pon', { pitch: 5 }], [0.16, 'pon', { pitch: 8 }], [0.62, 'tick', { gain: 0.5 }], [0.86, 'tick', { gain: 0.5, pitch: 2 }], [1.10, 'tick', { gain: 0.6, pitch: 4 }], [1.42, 'ornament', { pitch: -2 }], [1.44, 'clap', { gain: 0.5, pitch: 6 }]],
  fx: [[1.42, (a, m) => { m.water(a.at((0.5 * a.W / a.S + 0.86) * a.S, 0.08 * a.S, 0.35), { size: 0.24 * a.S, n: 6, quiet: true, floor: a.thing.y }); m.rays(a.at((0.5 * a.W / a.S + 0.86) * a.S, 0.05 * a.S, 0.35), { size: 0.22 * a.S, n: 7, spread: 2.8 }); }]],
  act(a, t) {
    // There is a cup. It looks at you. It pushes the cup. It looks at you.
    const w = a.W / a.S, k = gone(t, 1.88, 0.09), e = pop(t, 0.08) * k; a.top(0, a.hx(-0.54), a.hy(-0.54) - 0.09, 0, e * 1.12 * Math.max(0.75, w), 0.14); a.top(1, a.hx(0.54), a.hy(0.54) - 0.09, 0, pop(t, 0.14) * k * 1.12 * Math.max(0.75, w), -0.14); a.on(2, 0, -0.13, pop(t, 0.18) * k * 1.12); a.side(3, -1, -0.10, 0.16, pop(t, 0.16) * k * 1.15, 0.10 + 0.16 * wave(t, 1.3), PI, 0, -0.1); const px = 0.5 * w + 0.52, push = (ramp(t, 0.56, 0.62) + ramp(t, 0.80, 0.86) + ramp(t, 1.04, 1.10)) / 3, f0 = fall(t, 1.12, 1.42), st = pop(t, 0.20) * k; a.size(1.5, 1.05, 1.3).foot(4, px, 0, 0.12, st); if (t < 1.44) a.foot(5, px - 0.03 + 0.17 * push + 0.12 * f0, mix(0.40 + 0.13, 0.10, f0), 0.14, pop(t, 0.26) * 0.95, -2.4 * f0); const reach = hold(t, 0.46, 0.56, 1.14, 1.30), poke = hold(t, 0.54, 0.62, 0.64, 0.74) + hold(t, 0.78, 0.86, 0.88, 0.98) + hold(t, 1.02, 1.10, 1.12, 1.24); a.size(0.8, 0.62 + 0.40 * reach + 0.12 * poke).side(6, 1, -0.06, 0.52, pop(t, 0.40) * (1 - ramp(t, 1.5, 1.62)), -0.35 - 1.12 * reach, 0, 0, 0.18);
    a.soft.lean = 0.10 * reach; a.soft.squash(0.03 * wave(t, 1.2)); const f = a.face; here(a, t); const you = hold(t, 0.66, 0.70, 0.76, 0.80) + hold(t, 0.90, 0.94, 1.0, 1.04) + ramp(t, 1.46, 1.52); f.lx = 1.1 * hold(t, 0.30, 0.38, 1.44, 1.50) * (1 - you); f.ly = -0.5 * hold(t, 0.30, 0.38, 1.44, 1.50) * (1 - you) - 0.5 * hold(t, 1.2, 1.3, 1.42, 1.46); f.mouth = 'smile'; f.mw = 0.6; f.heavy = 0.30; f.brows = 1; f.up = 0.4 * ramp(t, 1.5, 1.56); f.blink(t, 1.68);
  },
});
gag('さかな', {
  props: [K.fin, K.fin, K.backFin, free(R.sea)], her: 'stumble',
  cues: [[0.10, 'pon', { pitch: 3 }], [0.42, 'clap', { gain: 0.5, pitch: -4 }], [0.64, 'clap', { gain: 0.5, pitch: -4 }], [0.86, 'clap', { gain: 0.5, pitch: -3 }], [1.08, 'clap', { gain: 0.5, pitch: -3 }], [1.24, 'splash'], [1.5, 'bubble', { gain: 0.5, pitch: 5 }]],
  fx: [...[0.42, 0.64, 0.86, 1.08].map((s) => [s, (a: Act, m: Magic) => m.dust(a.ground((m.rnd() - 0.5) * 0.8, 0.3), 'ground', { size: 0.22 * a.S, n: 3 })] as const), [1.24, (a, m) => { m.water(a.ground(-0.5, 0.4), { size: 0.5 * a.S, n: 10, quiet: true, floor: a.thing.y }); m.water(a.ground(0.5, 0.4), { size: 0.5 * a.S, n: 10, quiet: true, floor: a.thing.y }); }]],
  act(a, t) {
    // A fish, all right. But the water!
    const k = pop(t, 0.10) * gone(t, 1.88, 0.09), w = a.W / a.S, sea = pop(t, 1.20, 0.8) * (1 - ramp(t, 1.80, 1.93)), dry = hold(t, 0.24, 0.32, 1.10, 1.22), sd = Math.sign(Math.sin((t - 0.31) * 14.3)), j = Math.abs(Math.sin((t - 0.31) * 14.3)) * dry, s = a.soft; s.y = 0.32 * a.S * j; s.lean = 0.55 * sd * Math.sqrt(j) * dry + 0.06 * wave(t, 0.9) * sea; s.squash(0.10 * dry * (1 - j)); for (const d of [-1, 1]) a.side(d < 0 ? 0 : 1, d, -0.05, 0.46, k * 0.95, 0.25 + 0.5 * wave(t, dry > 0.1 ? 8 : 1.4, d * 0.1), d < 0 ? PI : 0); a.top(2, 0, -0.04, -0.05, k * 1.1 * Math.max(0.8, w), 0.05 * wave(t, 2)); const r = Math.max(1.35, w * 1.3); a.size(r * sea, 1, r * sea * 0.8).foot(3, 0, 0.01, 0.06, sea > 0.02 ? 1 : 0); const f = a.face; here(a, t); f.gap = 0.26; f.mouth = 'oh'; const gulp = 0.6 + 0.7 * Math.abs(wave(t, 4)) * dry; f.mw = 0.7 + 0.3 * gulp; f.mh = gulp + (dry < 0.1 ? 0.4 : 0); f.brows = 1; f.up = 0.9 * dry; f.frown = -0.8 * dry; f.wide = 1 + 0.16 * dry; f.sweat = hold(t, 0.5, 0.6, 1.2, 1.3); if (t > 1.34) { bliss(a, t, 1.34, 1.93); f.mouth = 'smile'; f.mw = f.mh = 1; } f.blush = ramp(t, 1.3, 1.4);
  },
});
gag('かえる', {
  props: [free(R.frog)], her: 'wave',
  cues: [[0.16, 'land', { on: 'grass', gain: 0.6 }], [0.40, 'say', { who: 'frog' }], [0.72, 'say', { who: 'frog', pitch: -6 }], [1.10, 'boing', { gain: 0.5, pitch: 4 }], [1.38, 'boing', { gain: 0.4, pitch: 6 }], [1.66, 'say', { who: 'frog', pitch: 4, gain: 0.4 }]],
  act(a, t) {
    // "Frog" and "going home" sound the same. So the frog says it, and the stone says it, and one of them goes home.
    const u = line(t, 0.02, 0.18), h1 = line(t, 1.06, 1.32), h2 = line(t, 1.36, 1.64), x = t < 1.06 ? mix(-1.6, 0, u) : mix(0, 0.95, h1) + 0.95 * h2, y = t < 1.06 ? mix(0.6, 0, u) + 0.4 * toss(u, 0, 1) : -(a.H / a.S - 0.0) * ramp(h1, 0.3, 1) + 0.75 * toss(h1, 0, 1) + 0.45 * toss(h2, 0, 1), cr = hold(t, 0.38, 0.42, 0.52, 0.58) + hold(t, 1.64, 1.68, 1.78, 1.82), s = 1.55 * pop(t, 0.01, 2) * gone(t, 1.88, 0.09); a.size(1 + 0.16 * cr, 1 - 0.06 * cr + 0.16 * (toss(h1, 0, 1) + toss(h2, 0, 1))).top(0, x, 0.13 * 1.5 + y, 0.08, s, 0, t < 1.0 ? -0.2 : 0.9); const say = hold(t, 0.70, 0.75, 0.86, 0.94); a.soft.squash(hit(t, 0.18, 0.08) + 0.12 * say - 0.05 * hold(t, 0.62, 0.68, 0.70, 0.74)); a.soft.belly = 0.16 * say; const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.12, 0.18, 0.62, 0.68) - 0.6 * hold(t, 1.4, 1.5, 1.9, 2); f.lx = 1.1 * ramp(t, 1.10, 1.30); f.mouth = say > 0.1 ? 'big' : t < 0.3 ? 'oh' : t < 1.0 ? 'flat' : 'smile'; if (say > 0.1) { f.mw = 1.0; f.mh = 0.45; } f.brows = 1; f.up = 0.6 * hold(t, 0.38, 0.44, 0.62, 0.7) + 0.5 * say; f.blush = 0.7 * hold(t, 0.8, 0.9, 1.9, 2); f.blink(t, 0.98);
  },
});
gag('きつね', {
  props: [K.foxEar(-1), K.foxEar(1), front(K.foxNose), front(R.whiskers), Q.tail('#fbf7ee', '#26242b')], her: 'delight',
  cues: [[0.10, 'pon', { pitch: 6 }], [0.16, 'pon', { pitch: 9 }], [0.44, 'sniff'], [0.90, 'fox'], [1.44, 'fox', { pitch: -4, gain: 0.7 }]],
  fx: [[0.92, (a) => a.foxes('offended')]],
  act(a, t) {
    // Not bad. The nose is wrong, though. The fox has seen it and would like to say something.
    const w = Math.max(0.75, a.W / a.S), k = gone(t, 1.88, 0.09); a.top(0, a.hx(-0.54), a.hy(-0.54) - 0.09, 0, pop(t, 0.08) * k * w, 0.16 + 0.10 * hit(t, 0.9, 1)); a.top(1, a.hx(0.54), a.hy(0.54) - 0.09, 0, pop(t, 0.14) * k * w, -0.16 + 0.22 * hold(t, 0.62, 0.66, 0.70, 0.76)); a.on(2, 0, -0.13, pop(t, 0.18) * k * 1.45, 0.05 * wave(t, 6) * hold(t, 0.44, 0.48, 0.7, 0.76)); a.side(4, 1, -0.12, 0.20, pop(t, 0.20) * k * 1.3, -0.30 + 0.34 * wave(t, 1.8), 0, 0, -0.1); const yip = hold(t, 0.88, 0.92, 1.0, 1.08); a.soft.lean = 0.08 * wave(t, 0.8); a.soft.squash(-0.09 * yip + 0.03 * wave(t, 1.8)); a.soft.bow = -0.18 * yip; const f = a.face; here(a, t); f.heavy = 0.35 * hold(t, 0.5, 0.6, 1.8, 1.9); f.lx = 0.8 * hold(t, 0.44, 0.50, 0.62, 0.68) - 0.8 * hold(t, 0.66, 0.72, 0.82, 0.86) + 1.0 * hold(t, 1.20, 1.26, 1.40, 1.46); f.mouth = ''; f.brows = 1; f.up = 0.3; f.one = 0.5 * hold(t, 1.2, 1.3, 1.6, 1.7); if (yip > 0.2) { f.eyes(0); f.happy = true; } f.blush = ramp(t, 1.45, 1.55);
  },
});
gag('きつつき', {
  props: [K.pecker, K.peckerHead, front(T.disk(0.055, '#2a2430'))], her: 'look',
  cues: [[0.14, 'tick', { gain: 0.5 }], ...[0.40, 0.46, 0.52, 0.58, 0.64, 0.98, 1.04, 1.10, 1.16, 1.22, 1.28].map((s) => [s, 'hang', { gain: 0.45, pitch: 8 }] as const), [1.56, 'flutter', { gain: 0.6 }]],
  fx: [[0.52, (a, m) => m.scraps(a.at(0.5 * a.W, a.H * 0.72, 0.1), { size: 0.3 * a.S, n: 3, quiet: true, floor: a.thing.y })], [1.16, (a, m) => m.scraps(a.at(0.5 * a.W, a.H * 0.72, 0.1), { size: 0.3 * a.S, n: 4, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // Tok tok tok tok tok. "Come in", says the stone.
    const inn = ramp(t, 0.02, 0.16), off = ramp(t, 1.52, 1.90), burst = hold(t, 0.37, 0.40, 0.64, 0.68) + hold(t, 0.95, 0.98, 1.28, 1.32), pk = 0.5 - 0.5 * Math.cos((t - 0.40) * PI * 2 / 0.06), x = 0.5 * a.W / a.S - 0.02 + 1.2 * (1 - inn) + 1.4 * off, y = 0.70 * a.H / a.S + 0.6 * (1 - inn) + 0.9 * off, s = 1.45 * pop(t, 0.01, 2) * (1 - ramp(off, 0.85, 1)); a.foot(0, x, y, 0.12, s, off > 0 ? -0.7 : -0.10); a.foot(1, x + 0.085 * s - 0.09 * s * burst * pk, y + 0.26 * s - 0.02 * s * burst * pk, 0.12, s, 0.30 * burst * pk + (off > 0 ? -0.5 : 0) + 0.2 * hold(t, 0.74, 0.8, 0.88, 0.93)); a.soft.x = 0.018 * a.S * shake(t, 24) * burst; a.soft.lean = -0.08 * burst; const f = a.face; here(a, t); f.lx = 1.1 * hold(t, 0.10, 0.16, 0.36, 0.40) + 1.1 * hold(t, 0.70, 0.74, 0.94, 0.98) + 1.1 * hold(t, 1.36, 1.42, 1.86, 1.9); f.ly = 0.8 * hold(t, 0.10, 0.16, 0.36, 0.40) + 0.6 * hold(t, 0.70, 0.74, 0.94, 0.98) + 1.0 * hold(t, 1.56, 1.66, 1.86, 1.9); f.mouth = burst > 0.3 ? 'wavy' : t < 0.36 ? 'oh' : t < 1.4 ? 'flat' : 'smile'; f.brows = 1; f.up = 0.6 * hold(t, 0.7, 0.76, 0.94, 0.98); f.frown = 0.5 * burst; if (burst > 0.4) { f.eyes(0); f.tight = true; }
  },
});
gag('あなた', {
  props: [front(K.you)], her: 'point',
  cues: [[0.12, 'whoosh', { gain: 0.4, pitch: 6 }], [0.42, 'ding', { gain: 0.7 }], [1.00, 'say', { who: 'stone', pitch: 5, gain: 0.6 }], [1.50, 'pon', { gain: 0.4, pitch: 9 }]],
  fx: [[0.44, (a, m) => m.rays(a.at(0.26 * a.head, a.eyes - 0.32 * a.head, a.thing.front + 0.7), { size: 0.55 * a.S, n: 11 })]],
  act(a, t) {
    // Who, me? No. You. Yes, you there, on the other side of the paper.
    const inn = pop(t, 0.10) * (1 - ramp(t, 1.62, 1.78)), jab = hold(t, 0.34, 0.42, 0.52, 0.62) + 0.7 * hold(t, 0.72, 0.78, 0.84, 0.92) + 0.7 * hold(t, 0.96, 1.02, 1.08, 1.16); const turn = ramp(t, 0.30, 0.42), d = a.near; a.on(0, mix(0.62 * d, 0.40, turn), -0.26 + 0.02 * wave(t, 2), inn * (1.35 + 0.35 * jab), 0.05 * wave(t, 1.6), mix(d * PI / 2, -0.62, turn), 0.22 * turn, 0.25 + 0.25 * jab); a.soft.bow = 0.22 * jab; a.soft.squash(-0.05 * jab); const f = a.face; here(a, t); f.brows = 1; f.up = 0.7 * hold(t, 0.34, 0.42, 1.5, 1.6); f.one = 0.6 * hold(t, 0.72, 0.8, 1.2, 1.3); f.wide = 1 + 0.14 * jab; f.dot = 1 + 0.12 * jab; f.mouth = t < 0.34 ? 'flat' : t < 0.64 ? 'oh' : 'smile'; f.mw = t > 1.2 ? 1.2 : 0.8; f.lx = -0.8 * hold(t, 0.12, 0.18, 0.28, 0.34); f.blush = ramp(t, 1.25, 1.4); f.blink(t, 1.34); if (t > 1.42) bliss(a, t, 1.42, 1.93);
  },
});

// ───────────────────────────────────────────── pools and garden
gag('おりがみ', {
  props: [free(R.crane)], her: 'delight',
  cues: [[0.12, 'fold'], [0.30, 'fold', { pitch: 3 }], [0.48, 'fold', { pitch: 5 }], [0.66, 'fold', { pitch: 7 }], [0.88, 'pon', { pitch: 5 }], [1.10, 'flutter', { gain: 0.6 }]],
  fx: [[0.88, (a, m) => m.puff(a.above(-0.1), { size: 0.4 * a.S, n: 7, quiet: true })]],
  act(a, t) {
    // Fold here. And here. Turn it over. And here. It is a crane; it always is.
    const c = [0.12, 0.30, 0.48, 0.66], n = c.filter((x) => t >= x).length, un = ramp(t, 0.86, 0.94), s = a.soft; const q = (1 - un), k = Math.min(1, n + 0.0); if (n) { const u = Math.min(1, (t - c[n - 1]) / 0.06); s.sn = mix(1, 0.12, Math.min(1, n - 1 + u) * q); s.sr *= 1 - 0.16 * (n >= 2 ? (n === 2 ? u : 1) : 0) * q; s.su *= 1 - 0.18 * (n >= 3 ? (n === 3 ? u : 1) : 0) * q; s.lean = (n === 1 ? 0.3 * u : n === 2 ? mix(0.3, -0.3, u) : n === 3 ? mix(-0.3, 0.2, u) : mix(0.2, 0, u)) * q; } s.squash(hit(t, 0.90, -0.14)); const fly = ramp(t, 1.10, 1.92), y = 0.10 + 0.25 * pop(t, 0.88) + 1.3 * fly * fly, fl = 0.55 * wave(t, 4.4) * ramp(t, 1.0, 1.15); a.size(1, 1 + 0.22 * fl).top(0, 0.12 * Math.sin(t * 4) + 0.9 * fly, y, 0.05, pop(t, 0.86) * 1.35 * gone(t, 1.92, 0.07), -0.16 + 0.12 * fl, 0.35, 0.62); const f = a.face; here(a, t); f.mouth = n < 4 && n ? 'wavy' : t < 0.12 ? 'oh' : t < 1.05 ? 'oh' : 'smile'; for (const x of c) ouch(a, t, x, x + 0.10); f.ly = 1.2 * ramp(t, 0.92, 1.0); f.lx = 0.9 * fly; f.brows = 1; f.up = 0.7 * ramp(t, 0.9, 1.0); f.blush = 0.8 * ramp(t, 1.0, 1.15);
  },
});
gag('はにわ', {
  props: [front(K.haniwa), K.clayArm, K.clayArm], her: 'delight',
  cues: [[0.10, 'thud', { gain: 0.5, pitch: 5 }], ...[0.40, 0.64, 0.88, 1.12, 1.36].map((s, i) => [s, 'hang', { gain: 0.6, pitch: i % 2 ? 0 : 5 }] as const), [1.62, 'say', { who: 'stone', pitch: 3, gain: 0.5 }]],
  act(a, t) {
    // One arm up, one arm down, and nothing at all in the head. They have been dancing like this for fifteen hundred years.
    const k = pop(t, 0.08) * gone(t, 1.88, 0.09), b = [0.40, 0.64, 0.88, 1.12, 1.36]; let side = 1; for (const s of b) if (t >= s) side = -side; const last = b.filter((s) => t >= s).pop() ?? 0, u = last ? Math.min(1, (t - last) / 0.10) : 1, v = side * (2 * u - 1), h = 0.52 * a.H / a.S, x = 0.5 * a.W / a.S - 0.03; a.on(0, 0, -0.02, k * 1.12); for (const d of [-1, 1]) { const up = 0.5 + 0.5 * v * d; a.size(1, up > 0.5 ? 1 : 1).foot(d < 0 ? 1 : 2, d * x, h, 0.04, k * 0.95, mix(-1.75, 0.12, up), d < 0 ? PI : 0); } a.soft.lean = 0.13 * v * k * Math.min(1, t / 0.1); a.soft.squash(last ? hit(t, last, 0.06, 4, 10) : 0); a.soft.y = 0.05 * a.S * (last ? toss(t, last - 0.08, last + 0.06) : 0); a.face.on = 0;
  },
});
gag('きもの', {
  props: [free(K.robe), K.sleeve, K.sleeve, free(Q.fan), P.comb], her: 'shy',
  cues: [[0.10, 'whoosh', { gain: 0.5, pitch: 3 }], [0.46, 'fold', { gain: 0.7 }], [0.80, 'unfold', { gain: 0.6 }], [1.20, 'rin', { gain: 0.5, pitch: 5 }]],
  fx: [[1.0, (a, m) => m.petals(a.above(0.6), { size: 0.7 * a.S, n: 7, floor: a.thing.y })]],
  act(a, t) {
    // Left side over right side. (The other way round is for the dead. It knows that. It is a well-brought-up stone.)
    const w = a.W / a.S * 1.16, h = a.H / a.S * 1.04, up = ramp(t, 0.08, 0.40), k = pop(t, 0.06) * (1 - ramp(t, 1.78, 1.92)), spin = PI * 2 * ramp(t, 0.08, 0.52); a.size(w, h * (0.15 + 0.85 * up), w * 0.96).foot(0, 0, 0, 0, k, 0, spin); const s1 = pop(t, 0.44) * (1 - ramp(t, 1.76, 1.88)); for (const d of [-1, 1]) a.foot(d < 0 ? 1 : 2, d * 0.44 * w, 0.52 * h, 0.12, s1 * 1.0, d > 0 ? 0.55 * hold(t, 0.72, 0.84, 1.7, 1.8) : 0.05 * wave(t, 1), d < 0 ? PI : 0); const fa = pop(t, 0.78) * (1 - ramp(t, 1.74, 1.84)); a.foot(3, 0.44 * w + 0.36, 0.52 * h + 0.12, 0.24, fa * 0.95, -0.35 + 0.16 * wave(t, 2.2)); a.top(4, a.hx(0.44), a.hy(0.44) - 0.02, 0.05, pop(t, 0.60) * gone(t, 1.86, 0.09) * 0.95, -0.35); a.soft.lean = 0.10 * hold(t, 0.8, 0.95, 1.7, 1.8); a.soft.squash(-0.05 * hold(t, 0.4, 0.5, 1.7, 1.8)); const f = a.face; here(a, t); f.y += a.person ? 0 : 0.12 * a.H * up * (1 - ramp(t, 1.78, 1.9)); f.heavy = 0.4 * hold(t, 0.6, 0.72, 1.7, 1.8); f.mouth = t < 0.5 ? 'oh' : 'smile'; f.mw = 0.6; f.lx = 0.6 * hold(t, 0.8, 0.9, 1.3, 1.4); f.blush = ramp(t, 0.6, 0.8); f.brows = 1; f.up = 0.4 * ramp(t, 0.5, 0.6); if (t > 1.36 && t < 1.74) asleep(a, t, 1.36, 1.74);
  },
});
gag('はきもの', {
  props: [P.leg, P.leg, free(K.geta)], her: 'stumble',
  cues: [[0.12, 'boing', { gain: 0.5 }], [0.40, 'step', { on: 'wood', pitch: 5 }], [0.54, 'step', { on: 'wood', pitch: 2 }], [0.64, 'step', { on: 'wood', pitch: 5 }], [0.82, 'step', { on: 'wood', pitch: 2 }], [1.00, 'whoosh', { gain: 0.6, pitch: 7 }], [1.56, 'pon', { pitch: -2 }]],
  fx: [[1.56, (a, m) => m.rays(a.above(0.05), { size: 0.4 * a.S, n: 8, spread: 3 })]],
  act(a, t) {
    // Kick your sandal into the air: if it lands on its sole, tomorrow will be fine. It lands on its sole. It also lands on its head.
    const k = pop(t, 0.10) * (1 - ramp(t, 1.72, 1.88)), L = 0.40 * k, b = [0.40, 0.54, 0.64, 0.82], w = 0.17 * Math.max(0.7, a.W / a.S); let l = 0, r = 0; b.forEach((s, i) => { const q = bump(t, s - 0.10, s); if (i % 2) r += q; else l += q; }); const kick = hold(t, 0.90, 0.99, 1.06, 1.30), s = a.soft; s.y = a.S * (L * 0.98 + 0.05 * (l + r)); s.squash(hit(t, 1.56, 0.12)); s.lean = -0.16 * kick + 0.07 * (l - r); if (L > 0.02) { a.size(1.1, L / 1.04).foot(0, -w, 0.06 - 0.02, 0.05 + 0.10 * l, 1, 0, 0, -0.5 * l); a.size(1.1, L / 1.04).foot(1, w, 0.06 - 0.02, 0.05 + 0.10 * r, 1, 0.75 * kick, 0, -0.5 * r); } const u = line(t, 0.99, 1.56); if (t > 0.98) a.top(2, mix(0.55, 0.02, u) + 0.25 * Math.sin(u * PI), mix(-0.55, 0.0, ramp(u, 0, 0.5)) + 1.55 * toss(u, 0, 1.0) + (t > 1.56 ? 0.10 * toss(t, 1.56, 1.68) : 0), 0.10, 1.15 * gone(t, 1.86, 0.1), t < 1.56 ? u * PI * 6 : 0, 0.5, 0.15); const f = a.face; here(a, t); f.ly = -1.0 * hold(t, 0.30, 0.38, 0.86, 0.92) + 1.2 * hold(t, 1.02, 1.08, 1.52, 1.56); f.lx = 0.5 * hold(t, 1.02, 1.08, 1.4, 1.5); f.mouth = t < 0.3 ? 'oh' : t < 0.95 ? 'smile' : t < 1.56 ? 'oh' : 'flat'; f.brows = 1; f.up = 0.6 * hold(t, 1.0, 1.08, 1.5, 1.56); ouch(a, t, 1.55, 1.72); f.blush = 0.7 * hold(t, 0.4, 0.6, 1.0, 1.1); if (t > 1.72) f.ly = 1;
  },
});

// ───────────────────────────────────────────── eating, drinking, asking, going
gag('たべる', {
  props: [T.string, P.star('#f2b9c3', 0.13, 14, 0.94), P.star('#fbf7ee', 0.13, 14, 0.94), P.star('#a9c98a', 0.13, 14, 0.94)], her: 'delight',
  cues: [[0.10, 'whoosh', { gain: 0.4, pitch: 6 }], [0.42, 'clap', { gain: 0.6, pitch: 3 }], [0.72, 'clap', { gain: 0.6, pitch: 5 }], [1.02, 'clap', { gain: 0.6, pitch: 7 }], [1.56, 'pof', { gain: 0.6, pitch: -4 }]],
  fx: [[1.56, (a, m) => m.puff(a.at(0.05 * a.S, a.eyes - 0.26 * a.head, a.thing.front + 0.25), { size: 0.18 * a.S, n: 5, quiet: true })]],
  act(a, t) {
    // Om. Om. Om. And the last one is always the green one.
    const y = (a.eyes - 0.24 * a.head) / a.S, z = a.thing.front / a.S + 0.20, bite = [0.42, 0.72, 1.02], n = bite.filter((s) => t >= s).length, slide = 0.27 * (ramp(t, 0.50, 0.66) + ramp(t, 0.80, 0.96)), inn = 1.2 * (1 - ramp(t, 0.06, 0.30)), out = 0.9 * ramp(t, 1.10, 1.30), k = pop(t, 0.05) * (1 - ramp(t, 1.24, 1.34)); if (k > 0.02) { a.size(1.6, 1.05).foot(0, 0.10 + inn - slide + out, y, z, 1, -PI / 2 - 0.10); for (let i = n; i < 3; i++) a.foot(1 + i, 0.16 + i * 0.27 + inn - slide, y + 0.02 + i * 0.027, z + 0.03, k); } const op = hold(t, 0.30, 0.38, 0.40, 0.43) + hold(t, 0.60, 0.68, 0.70, 0.73) + hold(t, 0.90, 0.98, 1.0, 1.03), chew = hold(t, 0.44, 0.48, 0.56, 0.60) + hold(t, 0.74, 0.78, 0.86, 0.90) + hold(t, 1.04, 1.10, 1.34, 1.42); a.soft.squash(0.05 * wave(t, 7) * chew + hit(t, 1.56, 0.06)); a.soft.belly = 0.09 * n * (1 - ramp(t, 1.7, 1.9)); const f = a.face; here(a, t); f.lx = 1.0 * hold(t, 0.06, 0.12, 1.0, 1.1); f.mouth = op > 0.1 ? 'big' : chew > 0.2 ? (wave(t, 7) > 0 ? 'flat' : 'wavy') : t < 0.3 ? 'oh' : t > 1.54 && t < 1.68 ? 'oh' : 'smile'; if (op > 0.1) { f.mw = 0.75; f.mh = 0.5 * op; } f.blush = ramp(t, 0.5, 0.8); f.brows = 1; f.up = 0.5 * op; if (chew > 0.5) { f.eyes(0); f.happy = true; } if (t > 1.68) bliss(a, t, 1.68, 1.93);
  },
});
gag('コーヒー', {
  props: [free(K.mug)], her: 'surprise',
  cues: [[0.10, 'pon', { gain: 0.5, pitch: 2 }], [0.46, 'plip', { gain: 0.5, pitch: -6 }], [0.70, 'plip', { gain: 0.5, pitch: -5 }], [1.00, 'boing', { pitch: 9 }], [1.06, 'whirr', { gain: 0.6 }], [1.60, 'whoosh', { gain: 0.5, pitch: 8 }]],
  fx: [[0.16, (a, m) => m.smoke(a.at((0.5 * a.W / a.S + 0.26) * a.S, a.H * 0.42 + 0.20 * a.S, 0.35), { size: 0.24 * a.S, n: 2 })], [1.04, (a, m) => { m.rays(a.at(0, a.eyes, a.thing.front + 0.3), { size: 0.62 * a.S, n: 12 }); }], [1.10, (a, m) => { m.smoke(a.at(-0.42 * a.W, a.H * 0.8, 0.1), { size: 0.3 * a.S, n: 3 }); m.smoke(a.at(0.42 * a.W, a.H * 0.8, 0.1), { size: 0.3 * a.S, n: 3 }); }]],
  act(a, t) {
    // The first coffee of its life. It is several thousand years old. It has never been this awake.
    const k = pop(t, 0.08) * gone(t, 1.86, 0.09), sip = hold(t, 0.28, 0.44, 0.78, 0.92), z = a.thing.front / a.S, on = hold(t, 1.0, 1.04, 1.84, 1.92), s = a.soft; a.foot(0, mix(0.5 * a.W / a.S + 0.26, 0.05, sip), mix(a.H / a.S * 0.42, (a.eyes - 0.26 * a.head) / a.S, sip), mix(0.30, z + 0.24, sip), k * 1.35, 0.35 * sip, -0.5 * sip, -0.4 * sip); s.x = 0.022 * a.S * shake(t, 26) * on; s.y = 0.05 * a.S * Math.abs(shake(t, 11)) * on; s.squash(-0.10 * on + 0.10 * hold(t, 0.90, 0.95, 0.98, 1.0)); const f = a.face; here(a, t); f.heavy = 0.8 * (1 - ramp(t, 0.92, 1.0)) * ramp(t, 0.04, 0.12); f.mouth = sip > 0.5 ? '' : t < 0.96 ? 'flat' : 'smile'; f.mw = t > 0.96 ? 1.35 : 0.8; if (sip > 0.6) asleep(a, t, 0.44, 0.78); f.wide = 1 + 0.38 * on; f.dot = 1 - 0.55 * on; f.brows = 1; f.up = 1.0 * on; f.lx = 1.0 * Math.sin(t * 23) * hold(t, 1.2, 1.24, 1.8, 1.86); f.blush = 0.8 * on;
  },
});
gag('ください', {
  props: [front(P.hand()), front(P.hand()), free(R.mandarin)], her: 'bow',
  cues: [[0.14, 'pon', { gain: 0.4, pitch: 6 }], [0.44, 'clap', { gain: 0.4, pitch: 6 }], [0.80, 'say', { who: 'child', pitch: 6, gain: 0.6 }], [1.34, 'pon', { pitch: 4 }]],
  fx: [[1.34, (a, m) => m.sparkle(a.at(0, a.eyes - 0.3 * a.S, a.thing.front + 0.4), { size: 0.5 * a.S, n: 6, quiet: true })]],
  act(a, t) {
    // Two hands, very big eyes. It works on everybody.
    const k = pop(t, 0.12) * (1 - ramp(t, 1.70, 1.82)), cl = hold(t, 0.36, 0.44, 1.10, 1.20), y = 0.03 * a.H / a.S, z = 0.02, f0 = fall(t, 1.10, 1.34); for (const d of [-1, 1]) a.foot(d < 0 ? 0 : 1, d * mix(0.20, 0.05, cl), y, z + 0.2, k * 0.66, -d * (0.30 - 0.18 * cl), d < 0 ? 1.0 * cl : PI - 1.0 * cl); if (t > 1.08) a.foot(2, 0, mix(1.9, y + 0.42, f0) + 0.06 * toss(t, 1.34, 1.46), a.thing.front / a.S + 0.34, 0.85 * gone(t, 1.84, 0.09)); a.soft.lean = 0.12 * hold(t, 0.5, 0.64, 1.1, 1.2); a.soft.squash(0.08 * hold(t, 0.4, 0.5, 1.1, 1.2) + hit(t, 1.34, 0.06)); const f = a.face, beg = hold(t, 0.44, 0.60, 1.10, 1.18); here(a, t); f.wide = 1 + 0.30 * beg; f.dot = 1 + 0.42 * beg; f.brows = 1; f.up = 0.6 * beg; f.frown = -1.0 * beg; f.mouth = t < 1.34 ? 'wavy' : 'smile'; f.mw = t < 1.34 ? 0.6 : 1.2; f.blush = beg + ramp(t, 1.34, 1.42); f.sweat = 0.8 * hold(t, 0.7, 0.8, 1.1, 1.2); f.sweatY = 0.12; f.ly = 1.2 * hold(t, 1.10, 1.14, 1.32, 1.36) + 0.4 * beg; if (t > 1.44) bliss(a, t, 1.44, 1.93);
  },
});
gag('ない', {
  her: 'around',
  cues: [[0.20, 'pof'], [0.62, 'tick', { gain: 0.4 }], [0.90, 'tick', { gain: 0.4, pitch: 3 }], [1.50, 'pon', { pitch: -2 }]],
  fx: [[0.20, (a, m) => m.puff(a.belly(0.5), { size: 0.75 * a.S, n: 12, quiet: true })], [1.50, (a, m) => m.puff(a.belly(0.5), { size: 0.6 * a.S, n: 9, quiet: true })]],
  act(a, t) {
    // There is nothing here. Two eyes, at the most.
    const away = t > 0.21 && t < 1.51, s = a.soft, f = a.face; if (a.person) { s.r = Math.max(0.6, a.W * 0.75); s.outer = s.r + 0.02; } if (away) { s.sr = s.su = s.sn = 0.0004; s.y = a.eyes; f.still = true; } else s.squash(0.08 * bump(t, 0.04, 0.2) + hit(t, 1.51, -0.12)); here(a, t); f.mouth = away ? '' : t < 0.2 ? 'flat' : 'smile'; f.lx = -1.1 * hold(t, 0.50, 0.56, 0.74, 0.80) + 1.1 * hold(t, 0.80, 0.86, 1.04, 1.10); f.ly = -1.2 * hold(t, 1.10, 1.16, 1.34, 1.40); f.blink(t, 0.40); f.blink(t, 1.06); f.brows = away ? 0 : 1; if (a.person) f.on = 0; f.up = 0.4; f.blush = ramp(t, 1.55, 1.65);
  },
});
gag('おわり', {
  props: [free(K.curtain), free(K.curtain), free(P.lodger)], her: 'bow',
  cues: [[0.10, 'clap', { pitch: 4 }], [0.24, 'clap', { pitch: 4 }], [0.36, 'clap', { pitch: 5 }], [0.52, 'whoosh', { gain: 0.6, pitch: -3 }], [0.96, 'thud', { gain: 0.4 }], [1.30, 'say', { who: 'child', pitch: 8, gain: 0.5 }]],
  act(a, t) {
    // Clap, clap, clap, bow, curtain. Is there still somebody out there?
    const w = Math.max(0.75, 0.62 * a.W / a.S), h = Math.max(1.15, a.H / a.S * 1.12), cl = ramp(t, 0.48, 0.92) * (1 - ramp(t, 1.70, 1.84)), k = pop(t, 0.40) * (1 - ramp(t, 1.84, 1.95)), z = a.thing.front / a.S + 0.22; for (const d of [-1, 1]) a.size(w * (0.22 + 0.80 * cl) * (1 + 0.02 * wave(t, 1.4)), h).foot(d < 0 ? 0 : 1, d * w * 1.02, h, z, k, 0, d < 0 ? 0 : PI); const pk = pop(t, 1.22) * (1 - ramp(t, 1.58, 1.68)); if (pk > 0.02) a.foot(2, 0.02, 0.42 * h, z + 0.10, pk * 1.25, 0.10 * wave(t, 1.2), 0.5 * wave(t, 1.6)); a.soft.bow = 0.5 * hold(t, 0.12, 0.26, 0.40, 0.56); const f = a.face; here(a, t); if (t > 0.94 && t < 1.70) f.on = 0; asleep(a, t, 0.16, 0.50); f.mouth = 'smile'; f.blush = 0.8;
  },
});
gag('クリスマス', {
  props: [K.fir, P.star('#e3b653', 0.17)], her: 'delight',
  cues: [[0.12, 'grow', { gain: 0.6 }], [0.44, 'ding'], [0.66, 'rin', { gain: 0.5, pitch: 7 }], [0.90, 'rin', { gain: 0.5, pitch: 4 }], [1.14, 'rin', { gain: 0.5, pitch: 7 }], [1.38, 'rin', { gain: 0.5, pitch: 12 }]],
  fx: [[0.05, (a, m) => { for (let i = 0; i < 14; i++) { const p = a.at((m.rnd() - 0.5) * 1.8 * a.S, a.H + (0.3 + 1.1 * m.rnd()) * a.S, (m.rnd() - 0.4) * 0.8 * a.S); m.bit(true, p[0], p[1], p[2], 0.1, -0.7, 0, { color: '#ffffff', kind: 'paper', size: (0.02 + 0.025 * m.rnd()) * a.S, life: 1.6, from: 1, to: 0.6 }, i * 0.05); } }], [0.46, (a, m) => m.rays(a.above(0.95), { size: 0.36 * a.S, n: 9, color: '#d79b2c' })], ...[0.7, 0.95, 1.2, 1.45].map((s) => [s, (a: Act, m: Magic) => m.sparkle(a.above(0.45), { size: 0.55 * a.S, n: 4, quiet: true })] as const)],
  act(a, t) {
    // In December everything that stands still long enough gets a star.
    const w = Math.max(0.85, a.W / a.S), k = pop(t, 0.10, 0.8) * gone(t, 1.86, 0.1), s = 1.05 * w; a.top(0, 0, -0.06, 0, k * s, 0.04 * wave(t, 1.1)); a.top(1, -0.04 * wave(t, 1.1) * 0.8, -0.06 + 0.84 * s + 0.9 * plop(t, 0.24, 0.44, 0.1), 0.02, pop(t, 0.24) * k * s * (1 + 0.12 * Math.abs(wave(t, 2))), 0.05 * wave(t, 1.1)); a.soft.squash(hit(t, 0.44, 0.06)); a.soft.lean = 0.05 * wave(t, 1.1); const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.12, 0.2, 0.6, 0.7); f.mouth = t < 0.44 ? 'oh' : 'smile'; f.mw = 1.1; f.blush = ramp(t, 0.5, 0.7); f.brows = 1; f.up = 0.5; if (t > 0.72) bliss(a, t, 0.72, 1.93);
  },
});
gag('ロボット', {
  props: [K.antenna, K.windKey], her: 'look',
  cues: [[0.10, 'clank', { gain: 0.6 }], [0.20, 'switch'], [0.30, 'beep'], ...[0.45, 0.60, 0.75, 0.90, 1.05, 1.20].map((s, i) => [s, 'whirr', { gain: 0.35, pitch: i }] as const), [0.82, 'beep', { pitch: 4 }], [1.34, 'beep', { pitch: -5 }], [1.52, 'clank', { gain: 0.6, pitch: -4 }]],
  fx: [[1.56, (a, m) => m.smoke(a.above(0.1), { size: 0.3 * a.S, n: 3 })]],
  act(a, t) {
    // Good. Morning. I. Am. A. Stone. Beep. (Somebody should have wound it up a little more.)
    const slow = 1 - ramp(t, 1.05, 1.42), q = t < 1.42 ? steps(t, 7 + 5 * slow) : 1.42, k = pop(t, 0.08) * gone(t, 1.88, 0.09), s = a.soft, off = ramp(t, 1.40, 1.52) * (1 - ramp(t, 1.74, 1.84)); a.top(0, 0, -0.05, 0, k * 1.0, 0.10 * Math.sin(q * 30) * slow - 0.35 * off); a.side(1, 1, -0.02, 0.45, k * 0.95, 0, 0, t * 9 * slow); s.lean = 0.16 * Math.sign(Math.sin(q * 21)) * slow - 0.10 * off; s.bow = 0.35 * off; s.y = 0.05 * a.S * (Math.sin(q * 21) > 0 ? 1 : 0) * slow; s.twist = 0.25 * Math.sign(Math.sin(q * 10.5)) * slow; const f = a.face; here(a, t); f.lx = 1.1 * Math.sign(Math.sin(q * 10.5)) * slow; f.dot = 0.75; f.wide = 1.08; f.mouth = Math.sin(q * 42) > 0 ? 'flat' : 'oh'; f.mw = 1.1; f.mh = 0.5; f.brows = 0; if (off > 0.4) { f.eyes(0); f.mouth = 'flat'; f.mh = 1; } if (t > 1.8) { f.lx = 0; }
  },
});

// ───────────────────────────────────────────── borrowed jokes
const also = (as: string, ...words: string[]): void => { const d = GAGS.get(as); if (!d) throw new Error(`no joke for ${as}`); for (const w of words) if (!GAGS.has(w)) GAGS.set(w, d); };
also('鳥', 'にわとり', 'ペンギン'); also('上', 'そら', 'エレベーター', 'ヘリコプター'); also('冬', 'さむい', 'ヒーター'); also('花', 'きれい'); also('兄', 'いっしょに', 'デュエット'); also('人', 'いきましょう', 'バス', 'タクシー', 'カンガルー'); also('今', 'はじめましょう', 'ベル', 'チャイム', 'スタート', 'ブザー'); also('木', 'たね'); also('葉', 'なる', 'ユニコーン', 'ゾンビ'); also('コーヒー', 'のみましょう'); also('クリスマス', 'メリー', 'ツリー', 'サンタ', 'プレゼント');
also('灯', 'ランプ', 'ライト', 'キャンドル'); also('星', 'スター', 'ユーフォー'); also('心', 'ハート'); also('花火', 'ロケット'); also('明', 'カメラ', 'フィルム'); also('氷', 'アイス', 'アイスクリーム'); also('夏', 'サウナ'); also('休', 'ベッド', 'ソファ', 'リゾート', 'テント', 'ストップ'); also('手紙', 'ポスト'); also('書', 'ペン', 'インク', 'ノート', 'タトゥー'); also('読', 'ニュース', 'メニュー', 'カレンダー', 'アルバム'); also('はきもの', 'ブーツ', 'スキー'); also('わに', 'ドラゴン', 'モンスター', 'ライオン'); also('きもの', 'マフラー', 'セーター', 'コート', 'スカート', 'エプロン'); also('雷', 'バッテリー', 'ヒューズ'); also('門', 'ドア', 'ゲート', 'ホテル'); also('火', 'マッチ', 'バーベキュー'); also('大人', 'ネクタイ', 'オペラ'); also('おわり', 'ミュージカル', 'サーカス'); also('水', 'シャワー', 'シャンプー');
/** Whatever is left goes by its subject: food is eaten, drinks wake you up, music sings, machines are robots. */
const BY: readonly (readonly [string, string])[] = [['drink', 'コーヒー'], ['food', 'たべる'], ['music', '鳴'], ['machine', 'ロボット'], ['panel', 'ロボット'], ['animal', 'ねこ'], ['clothes', 'きもの'], ['travel', '人'], ['play', '羽']];
for (const w of LOANWORDS) for (const [tag, as] of BY) if (w.tags.includes(tag as never) && !GAGS.has(w.kata)) also(as, w.kata);
