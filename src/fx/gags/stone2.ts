/** Act I, second half of the table: rice, strength, who is who, the gate and everything that fits into it. */
import { bump, dice, fall, gone, hit, hold, line, pop, ramp, shake, show, toss, wave } from '../curves';
import * as P from '../props';
import * as Q from '../props2';
import { gag } from '../registry';
import type { Act, ActDef } from '../act';

const quiet = (a: Act, t: number, end = 1.93): void => { a.face.on = pop(t, 0.06) * gone(t, end, 0.07); };

// ───────────────────────────────────────────── rice, strength
const field: ActDef = {
  props: [P.paddy, P.rice, P.rice],
  cues: [[0.30, 'pon', { pitch: -3 }], [0.46, 'grow', { gain: 0.5, pitch: 9 }], [0.95, 'flutter', { gain: 0.5 }], [1.62, 'unhang', { gain: 0.7 }], [1.80, 'pof', { gain: 0.5 }]],
  act(a, t) {
    const k = pop(t, 0.12, 1.2), y = 0.9 * (1 - fall(t, 0.12, 0.30)), off = fall(t, 1.56, 1.86), w = a.W / a.S * 0.98; const X = 0.55 * off, Y = y - 0.07 + 0.25 * bump(t, 1.52, 1.72) - 0.75 * off, R = -1.7 * off, z = gone(t, 1.84, 0.08);
    a.size(w, 1, w).top(0, X, Y, 0, k * z, R); const g = pop(t, 0.42, 0.7), b = 0.13 * wave(t, 1.6) * hold(t, 0.7, 0.9, 1.4, 1.6); a.size(w, g, w).top(1, X, Y + 0.13 * (1 - g), 0, k * z * (g > 0.01 ? 1 : 0), R + b * 0.5); a.size(w * 0.8, g * 1.1, w * 0.7).top(2, X, Y + 0.13 * (1 - g), -0.05, k * z * (g > 0.01 ? 1 : 0), R - b * 0.6);
    a.soft.squash(hit(t, 0.30, 0.2)); a.soft.lean = b; const f = a.face; quiet(a, t); f.ly = 1; f.mouth = t < 0.6 ? 'oh' : t < 1.6 ? 'smile' : 'flat'; f.mw = 1.2; f.brows = 1; f.up = 0.6 * hold(t, 0.3, 0.4, 0.8, 1); f.blush = 0.7 * hold(t, 0.7, 0.9, 1.5, 1.6); if (t > 0.92 && t < 1.42) { f.eyes(0); f.happy = true; } f.lx = 0.9 * off; if (t > 0.29 && t < 0.38) { f.eyes(0); f.tight = true; }
  },
};
gag('田', field);
gag('水田', { ...field, fx: [[0.5, (a, m) => m.water(a.above(0.1), { size: 0.4 * a.S, n: 8, floor: a.thing.y })], [1.05, (a, m) => m.water(a.above(0.1), { size: 0.3 * a.S, n: 6, floor: a.thing.y })]] });
gag('力', {
  props: [P.upperArm, P.upperArm, P.foreArm, P.foreArm, P.biceps, P.biceps],
  cues: [[0.16, 'boing', { pitch: -5, gain: 0.7 }], [0.56, 'thud', { gain: 0.6, pitch: 4 }], [0.60, 'say', { who: 'gate', pitch: 5, gain: 0.5 }], [1.02, 'thud', { gain: 0.6, pitch: 6 }], [1.50, 'snuff', { pitch: -4 }]],
  fx: [[0.60, (a, m) => m.rays(a.at(-a.W * 0.5 - 0.42 * a.S, a.H * 0.6 + 0.35 * a.S, 0), { size: 0.34 * a.S, n: 7 })], [1.04, (a, m) => m.rays(a.at(a.W * 0.5 + 0.42 * a.S, a.H * 0.6 + 0.35 * a.S, 0), { size: 0.34 * a.S, n: 7 })]],
  act(a, t) {
    const on = pop(t, 0.16) * (1 - ramp(t, 1.50, 1.78)), tr = shake(t, 11) * 0.025, limp = ramp(t, 1.48, 1.62);
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, fl = i ? hold(t, 0.92, 1.04, 1.40, 1.5) : hold(t, 0.46, 0.58, 1.40, 1.5), up = 0.18 + 0.12 * fl - 0.9 * limp, th = d > 0 ? up : Math.PI - up; const sx = d * (a.W * 0.5 - 0.02), h = a.H * 0.52, ex = 0.45 * Math.cos(th), ey = 0.45 * Math.sin(th);
      a.foot(i, sx / a.S, h / a.S, 0.02, on, th); a.foot(2 + i, sx / a.S + ex * on, h / a.S + ey * on, 0.03, on, 0.18 + 0.42 * fl - 0.62 * (1 - fl) - limp * 2.2 + tr * fl, d > 0 ? 0 : Math.PI); a.size(1, 1 + 0.45 * fl).foot(4 + i, sx / a.S + ex * 0.55 * on, h / a.S + (ey * 0.55 + 0.06 + 0.07 * fl) * on, 0.05, on * (0.55 + 0.62 * fl + tr), 0, d > 0 ? 0 : Math.PI); }
    const e = hold(t, 0.46, 0.58, 1.4, 1.5); a.soft.squash(0.10 * bump(t, 0, 0.18) - 0.10 * e + 0.012 * shake(t, 12) * e + hit(t, 1.5, 0.10)); a.soft.belly = 0.12 * e; a.soft.lean = 0.16 * (hold(t, 0.9, 1.02, 1.4, 1.5) - hold(t, 0.44, 0.56, 0.86, 0.98));
    const f = a.face; quiet(a, t); f.brows = 1; f.frown = 1.1 * e; f.up = -0.3 * e; f.mouth = e > 0.3 ? 'wavy' : t > 1.5 ? 'oh' : 'smile'; f.blush = e; f.lx = e * (t > 0.92 ? 1 : -1); f.l = f.r = 1 - 0.35 * e; f.sweat = hold(t, 1.0, 1.1, 1.6, 1.8); f.sweatY = 0.2 * line(t, 1, 1.6); f.blink(t, 1.8);
  },
});

// ───────────────────────────────────────────── who is who
const curls = (k: number): ActDef => ({
  props: [{ p: P.moustache, front: true }], her: 'surprise',
  cues: [[0.20, 'boing', { pitch: 7, gain: 0.5 }], [0.72, 'ding', { gain: 0.4 }], [1.02, 'sneeze', { pitch: -3 }]],
  fx: [[1.55, (a, m) => { m.puff(a.at(0, a.eyes - 0.25 * a.head, a.thing.front + 0.25), { size: 0.24 * a.S, n: 6, quiet: true }); m.rays(a.at(0, a.eyes - 0.2 * a.head, a.thing.front + 0.3), { size: 0.4 * a.S, n: 8 }); }]],
  act(a, t) {
    const on = pop(t, 0.18), z = ramp(t, 1.54, 1.64), s = k * (a.person ? 0.95 : 0.92), sn = t < 1.54 ? 1 : 0, y = a.person ? -0.20 : -0.17; const fly = line(t, 1.54, 1.92);
    if (sn) a.size(on, 0.7 + 0.3 * on).on(0, 0, y + 0.03 * bump(t, 1.12, 1.3) + 0.03 * bump(t, 1.34, 1.54), on * s, 0.07 * wave(t, 3) * hold(t, 0.55, 0.65, 1, 1.1)); else a.on(0, 0.5 * fly, y + 1.5 * fly - 2.6 * fly * fly, s * (1 + 1.1 * fly) * gone(t, 1.88, 0.08), fly * 9, 0, 0, 0.3 + 1.2 * fly);
    a.soft.squash(-0.12 * hold(t, 0.2, 0.3, 1.0, 1.1) - 0.10 * bump(t, 1.1, 1.3) - 0.16 * bump(t, 1.32, 1.56) + hit(t, 1.54, 0.26)); a.soft.bow = 0.5 * bump(t, 1.52, 1.8) - 0.3 * bump(t, 1.32, 1.56); a.soft.lean = 0.12 * hold(t, 0.62, 0.72, 0.95, 1.05);
    const f = a.face; quiet(a, t); f.brows = 1; f.one = hold(t, 0.62, 0.72, 0.98, 1.05); f.up = 0.2; f.heavy = 0.45 * hold(t, 0.4, 0.55, 1.0, 1.06); f.lx = 0.7 * hold(t, 0.6, 0.7, 0.98, 1.05); if ((t > 1.10 && t < 1.28) || (t > 1.36 && t < 1.68)) { f.eyes(0); f.tight = true; } f.up += 0.8 * hold(t, 1.05, 1.15, 1.5, 1.54); f.cross = 0.8 * hold(t, 1.02, 1.08, 1.32, 1.36); f.mouth = t > 1.54 && t < 1.7 ? 'big' : t > 1.7 ? 'flat' : ''; f.mw = f.mh = f.mouth === 'big' ? 0.8 : 1; f.ly = 0.8 * z * (1 - ramp(t, 1.85, 1.9)); f.lx += 0.6 * ramp(t, 1.68, 1.75);
  },
});
gag('男', curls(1)); gag('男子', { ...curls(1.25), act(a, t) { const s = a.soft; curls(1.25).act(a, t); const k = 1 - 0.34 * show(t, 0.12, 1.7); s.sr *= k; s.su *= k; s.sn *= k; } });
const flowers: ActDef = {
  props: [P.comb, { p: P.lashes(-1), front: true }, { p: P.lashes(1), front: true }], her: 'shy',
  cues: [[0.30, 'ornament'], [0.34, 'rin', { gain: 0.4, pitch: 7 }], [0.98, 'sparkle', { gain: 0.3 }], [1.70, 'pof', { gain: 0.4, pitch: 6 }]],
  fx: [[0.32, (a, m) => m.sparkle(a.above(0.15, 0.3), { size: 0.4 * a.S, n: 5, quiet: true })], [0.5, (a, m) => m.petals(a.above(0.35, 0.2), { size: 0.6 * a.S, n: 9, floor: a.thing.y })], [1.1, (a, m) => m.petals(a.above(0.35, 0.1), { size: 0.6 * a.S, n: 7, floor: a.thing.y })]],
  act(a, t) {
    const sl = 1 - pop(t, 0.14, 1.1), k = t > 0.12 ? gone(t, 1.70) : 0; a.top(0, a.hx(0.44) + 0.9 * sl, a.hy(0.44) + 0.5 * sl, 0.12, k * 0.92, -0.30 + 0.05 * wave(t, 1.3));
    const c = hold(t, 0.78, 0.9, 1.06, 1.16), l = pop(t, 0.42) * gone(t, 1.72), f = a.face; quiet(a, t); if (!a.person) for (let i = 0; i < 2; i++) a.size(1, 1 - 1.5 * c).on(1 + i, (i ? 1 : -1) * 0.2, 0.01 - 0.05 * c, l);
    a.soft.lean = -0.22 * hold(t, 0.45, 0.65, 1.55, 1.75) + 0.02 * wave(t, 1); a.soft.squash(hit(t, 0.32, 0.07) - 0.05 * hold(t, 0.4, 0.6, 1.5, 1.7)); f.roll = 0.12 * hold(t, 0.45, 0.65, 1.55, 1.75);
    f.blush = 0.9 * hold(t, 0.4, 0.55, 1.6, 1.75); f.mouth = 'smile'; f.mw = 0.62; f.lx = 0.9 * hold(t, 0.5, 0.65, 1.45, 1.6); f.ly = 0.2; f.eyes(1 - c); f.brows = 1; f.up = 0.45; f.heavy = 0.22 * hold(t, 0.5, 0.6, 1.5, 1.6);
  },
};
gag('女', flowers); gag('女子', { ...flowers, act(a, t) { flowers.act(a, t); const k = 1 - 0.34 * show(t, 0.12, 1.7), s = a.soft; s.sr *= k; s.su *= k; s.sn *= k; } });
gag('子', {
  props: [{ p: P.rattle, free: true }], her: 'surprise',
  cues: [[0.14, 'boing', { pitch: 9 }], [0.55, 'pon', { pitch: 12, gain: 0.5 }], [0.67, 'pon', { pitch: 9, gain: 0.5 }], [0.79, 'pon', { pitch: 12, gain: 0.5 }], [1.03, 'pon', { pitch: 12, gain: 0.5 }], [1.15, 'pon', { pitch: 9, gain: 0.5 }], [1.27, 'pon', { pitch: 12, gain: 0.5 }], [1.58, 'boing', { pitch: -2 }]],
  fx: [[0.16, (a, m) => m.puff(a.belly(0.4), { size: 0.4 * a.S, n: 8, quiet: true })]],
  act(a, t) {
    const k = 1 - 0.52 * pop(t, 0.14) * (1 - ramp(t, 1.58, 1.64)) + hit(t, 1.63, 0.14), s = a.soft; s.sr = s.su = s.sn = k; s.squash(0.07 * wave(t, 2) * hold(t, 0.5, 0.6, 1.4, 1.5)); s.y = 0.05 * a.S * Math.abs(wave(t, 1.05)) * hold(t, 0.5, 0.6, 1.4, 1.5);
    const p = show(t, 0.34, 1.52), r = hold(t, 0.5, 0.54, 0.86, 0.92) + hold(t, 0.98, 1.02, 1.34, 1.40); a.foot(0, (a.W * 0.27) / a.S + 0.30, 0.10 + 0.05 * wave(t, 2) * r, 0.2, p * 0.78, -0.18, Math.sin(t * 26) * 1.25 * r);
    const f = a.face; quiet(a, t); f.wide = 1.18; f.dot = 1.12; f.lx = 0.9 * hold(t, 0.4, 0.48, 1.4, 1.5); f.mouth = t < 0.5 ? 'oh' : t < 1.4 ? 'smile' : 'flat'; f.mw = 1.1; f.blush = 0.9 * hold(t, 0.3, 0.4, 1.5, 1.6); if (t > 0.9 && t < 1.4) { f.eyes(0); f.happy = true; f.mouth = 'big'; f.mw = 0.55; f.mh = 0.5; } f.brows = t > 1.6 ? 1 : 0; f.up = 0.4;
  },
});
gag('好', {
  her: 'shy',
  cues: [[0.30, 'rin', { gain: 0.5, pitch: 3 }], [0.55, 'say', { who: 'child', gain: 0.6 }], [1.36, 'ear', { gain: 1 }], [1.42, 'boing', { gain: 0.4, pitch: 6 }]],
  fx: [[0.6, (a, m) => m.petals(a.above(0.1, 0.4 * a.near), { size: 0.4 * a.S, n: 5, floor: a.thing.y })]],
  act(a, t) {
    const l = pop(t, 0.30, 0.42) * (1 - ramp(t, 1.38, 1.46)), n = a.near, s = a.soft; s.lean = n * (0.62 * l - 0.12 * hit(t, 1.44, 1)); s.x = n * 0.10 * a.S * l; s.squash(0.06 * bump(t, 0.1, 0.35) + 0.02 * wave(t, 1.6) * l - 0.14 * hold(t, 1.38, 1.44, 1.5, 1.7));
    const f = a.face; quiet(a, t); f.blush = ramp(t, 0.12, 0.4) * (1 + 0.25 * hold(t, 1.4, 1.5, 1.9, 2)); f.lx = n * (0.9 * hold(t, 0.12, 0.22, 0.4, 0.5) - 1.05 * ramp(t, 1.52, 1.62)); f.mouth = t < 1.36 ? 'smile' : 'flat'; f.mw = t < 1.36 ? 0.9 : 0.6; if (t > 0.42 && t < 1.32) { f.eyes(0); f.happy = true; } const oh = hold(t, 1.34, 1.38, 1.5, 1.56); f.wide = 1 + 0.25 * oh; f.dot = 1 - 0.3 * oh; f.roll = -n * 0.22 * l; f.sweat = ramp(t, 1.5, 1.6); f.brows = t > 1.34 ? 1 : 0; f.up = 0.8 * oh; f.frown = -0.5; f.ly = 0.7 * ramp(t, 1.55, 1.65);
  },
});

// ───────────────────────────────────────────── the gate and what is in it
gag('門', {
  props: [{ p: P.doorway, front: true }, { p: P.lodger, front: true }, { p: P.doorLeaf, front: true }],
  cues: [[0.16, 'pof', { gain: 0.5, pitch: 4 }], [0.42, 'cabledoor', { gain: 0.45, pitch: 4 }], [0.92, 'say', { who: 'child', pitch: 5, gain: 0.7 }], [1.12, 'say', { who: 'child', pitch: 9, gain: 0.8 }], [1.42, 'clap', { gain: 0.8 }], [1.80, 'pof', { gain: 0.35, pitch: 6 }]],
  fx: [[1.42, (a, m) => m.rays(a.belly(0.35), { size: 0.62 * a.S, n: 9 })]],
  act(a, t) {
    const k = show(t, 0.16, 1.80), o = pop(t, 0.40, 0.8) * (1 - ramp(t, 1.34, 1.42)), s = Math.min(1.35, Math.max(0.8, (a.H * 0.92) / a.S / 0.62)); a.size(k, k).foot(0, 0, 0.02, 0.02, k && s);
    const look = ramp(t, 0.62, 0.78) * (1 - ramp(t, 1.24, 1.33)), peek = 0.10 * hold(t, 0.84, 0.90, 1.0, 1.06) - 0.03; if (look > 0.01) a.foot(1, (0.20 * (1 - look) + peek) * s, 0.24 * s + 0.012 * wave(t, 4) * s, 0.045, s * 0.95 * (1 + 0.08 * hold(t, 1.08, 1.12, 1.2, 1.26)), 0.16 * peek * 10 * look, (t < 1.05 ? 0.55 * wave(t, 1.4, 0.1) : 0) * look);
    a.size(k, k).foot(2, -0.235 * s, 0.02, 0.05, k && s, 0, -2.05 * o - 0.05 * wave(t, 2) * o); a.soft.squash(hit(t, 1.42, 0.10) + hit(t, 0.18, 0.06)); a.soft.lean = 0.05 * o;
  },
});
gag('口', {
  her: 'surprise',
  cues: [[0.20, 'say', { who: 'gate', pitch: 9, gain: 0.8 }], [0.24, 'whoosh', { pitch: -3 }], [1.36, 'clap', { pitch: -4 }], [1.68, 'cough', { gain: 0.5 }]],
  fx: [[0.34, (a, m) => m.rays(a.at(0, a.eyes - 0.25 * a.head, a.thing.front + 0.1), { size: 0.85 * a.S, n: 12 })], [0.62, (a, m) => m.rays(a.at(0, a.eyes - 0.25 * a.head, a.thing.front + 0.1), { size: 0.95 * a.S, n: 12 })], [0.90, (a, m) => m.rays(a.at(0, a.eyes - 0.25 * a.head, a.thing.front + 0.1), { size: 0.9 * a.S, n: 12 })]],
  act(a, t) {
    const o = pop(t, 0.22, 0.8) * (1 - ramp(t, 1.30, 1.37)), s = a.soft; s.squash(0.16 * bump(t, 0.02, 0.24) - 0.22 * o + 0.014 * shake(t, 13) * o + hit(t, 1.37, 0.16)); s.bow = -0.22 * o; const f = a.face; quiet(a, t); f.mouth = o > 0.05 ? 'big' : 'flat'; f.mw = 1.25 * (0.6 + 0.4 * o) + 0.03 * shake(t, 12); f.mh = 1.75 * o; f.my = 0.06; if (o > 0.3) { f.eyes(0); f.tight = true; } f.y += 0.10 * o * f.s; f.brows = 1; f.up = 0.8 * o; f.lx = 1.0 * hold(t, 1.46, 1.52, 1.62, 1.66) - 1.0 * hold(t, 1.66, 1.70, 1.86, 1.9); f.blush = ramp(t, 1.45, 1.6); if (o <= 0.05) f.mw = 0.6;
  },
});
gag('耳', {
  props: [P.ear, P.ear],
  cues: [[0.18, 'ear', { gain: 1 }], [0.20, 'unfold', { gain: 0.4, pitch: 5 }], [0.42, 'ear', { gain: 1, pitch: 3 }], [0.44, 'unfold', { gain: 0.4, pitch: 8 }], [0.82, 'tick'], [0.98, 'tick', { pitch: 4 }], [1.12, 'tick', { pitch: 2 }], [1.62, 'fold', { gain: 0.5, pitch: 5 }]],
  act(a, t) {
    const L = pop(t, 0.18) * (1 - ramp(t, 1.58, 1.68)), R = pop(t, 0.42) * (1 - ramp(t, 1.64, 1.74)), tw = (at: number): number => bump(t, at, at + 0.11) * 0.35, sc = 1.12; a.size(L, 0.75 + 0.25 * L).side(0, -1, -0.08, 0.62, L && sc, -0.12 - tw(0.82) - tw(1.12), Math.PI); a.size(R, 0.75 + 0.25 * R).side(1, 1, -0.08, 0.62, R && sc, 0.12 + tw(0.98) + tw(1.12));
    a.soft.squash(hit(t, 0.20, 0.05) + hit(t, 0.44, 0.05)); a.soft.lean = -0.12 * hold(t, 0.76, 0.86, 0.94, 1.0) + 0.12 * hold(t, 0.94, 1.02, 1.1, 1.18); const f = a.face; quiet(a, t); f.lx = -1.0 * hold(t, 0.22, 0.3, 0.42, 0.46) + 1.0 * hold(t, 0.46, 0.52, 0.66, 0.72) - 0.9 * hold(t, 0.80, 0.84, 0.94, 0.98) + 0.9 * hold(t, 0.98, 1.02, 1.12, 1.16); f.mouth = t < 0.7 ? 'oh' : 'smile'; f.mw = 0.8; f.brows = 1; f.up = 0.5 * hold(t, 0.2, 0.3, 0.6, 0.7); if (t > 1.2 && t < 1.55) { f.eyes(0); f.happy = true; f.blush = 0.8; }
  },
});
gag('手', {
  props: [P.armStick, P.hand()], her: 'wave',
  cues: [[0.20, 'boing', { pitch: 3, gain: 0.7 }], [0.52, 'flutter', { gain: 0.35, pitch: 5 }], [0.95, 'flutter', { gain: 0.35, pitch: 5 }], [1.62, 'whoosh', { gain: 0.5, pitch: 7 }], [1.76, 'pon', { gain: 0.4, pitch: 8 }]],
  act(a, t) {
    const d = -a.near, k = pop(t, 0.18) * (1 - ramp(t, 1.62, 1.74)), w = 0.42 * wave(t, 2.5) * hold(t, 0.44, 0.54, 1.18, 1.26), th = -d * 0.42 - w * 0.5, x = (a.W * 0.5 - 0.05) / a.S, h = (a.H * 0.45) / a.S, L = 0.62 * k; a.size(1, 0.62 * k).foot(0, d * x, h, 0.05, k && 1, th); a.foot(1, d * x - Math.sin(th) * L, h + Math.cos(th) * L, 0.06, k * 0.92, th - w * 0.9, d > 0 ? 0 : Math.PI);
    a.soft.squash(hit(t, 0.2, 0.08) + hit(t, 1.74, 0.09)); a.soft.lean = d * -0.10 * hold(t, 0.4, 0.5, 1.2, 1.3); const f = a.face; quiet(a, t); f.mouth = t < 1.28 ? 'smile' : 'oh'; f.mw = 1.2; if (t > 0.6 && t < 1.12) { f.eyes(0); f.happy = true; } const see = hold(t, 1.26, 1.34, 1.66, 1.74); f.lx = d * 1.1 * see; f.ly = 0.7 * see; f.wide = 1 + 0.28 * see; f.dot = 1 - 0.3 * see; f.brows = 1; f.up = 0.2 + 0.8 * see; f.blush = 0.6 * hold(t, 0.4, 0.5, 1.2, 1.3);
  },
});
gag('問', {
  her: 'think',
  cues: [[0.24, 'say', { who: 'stone', pitch: -2 }], [0.44, 'say', { who: 'stone', pitch: 5 }], [1.20, 'tick', { gain: 0.8 }], [1.36, 'tick', { gain: 0.8, pitch: 3 }]],
  fx: [[0.40, (a) => a.sign('？', 0.28, 0.12, { size: 0.5, up: 0.22, sway: 0.03, life: 1.35, turn: -0.12 })]],
  act(a, t) {
    const k = pop(t, 0.20, 0.55) * (1 - ramp(t, 1.62, 1.84)), s = a.soft; s.bow = 0.75 * k; s.z = 0.16 * a.S * k; s.lean = 0.24 * hold(t, 0.55, 0.75, 1.5, 1.7); s.squash(-0.10 * k); const f = a.face; quiet(a, t); f.brows = 1; f.one = 1.25 * k; f.up = -0.1; f.l = 1 - 0.38 * k; f.wide = 1 + 0.12 * k; f.mouth = 'flat'; f.mw = 0.7; f.mx = 0.03; f.roll = -0.16 * hold(t, 0.55, 0.75, 1.5, 1.7); f.blink(t, 1.18); f.blink(t, 1.34); f.lx = 0.2 * wave(t, 0.8) * k;
  },
});
gag('聞', {
  props: [P.ear, P.hand()],
  cues: [[0.22, 'ear', { gain: 1 }], [0.40, 'say', { who: 'stone', gain: 0.6 }], [0.86, 'chime', { gain: 0.5 }], [1.16, 'say', { who: 'stone', pitch: 3, gain: 0.6 }], [1.36, 'say', { who: 'stone', pitch: 3, gain: 0.6 }]],
  fx: [[0.62, (a) => a.sign('…', 0.62 * a.near, -0.18, { size: 0.36, up: 0.1, life: 1.1 })]],
  act(a, t) {
    const d = a.near, k = show(t, 0.20, 1.66), e = pop(t, 0.30, 0.8) * gone(t, 1.62), nod = bump(t, 1.12, 1.28) + bump(t, 1.32, 1.48); a.size(k, 1).side(0, d, -0.10, 0.66, k && 1.05, d * 0.10, d > 0 ? 0 : Math.PI); a.side(1, d, 0.02, 0.42, e * 1.0, -d * 0.50, d > 0 ? Math.PI * 0.75 : Math.PI * 0.25, 0, -0.10);
    a.soft.lean = d * 0.46 * hold(t, 0.26, 0.5, 1.56, 1.76); a.soft.bow = 0.35 * nod; a.soft.squash(0.05 * nod); const f = a.face; quiet(a, t); f.lx = d * hold(t, 0.2, 0.3, 0.5, 0.56); if (t > 0.56 && t < 1.55) { f.eyes(0); f.happy = t > 1.1; } f.mouth = t > 1.1 ? 'smile' : 'flat'; f.mw = 0.7; f.brows = 1; f.up = 0.5; f.frown = -0.3; f.roll = -d * 0.18 * hold(t, 0.26, 0.5, 1.56, 1.76);
  },
});
gag('開', {
  props: [{ p: Q.maw, front: true, free: true }, { p: P.spring, front: true, free: true }, { p: P.lodger, front: true, free: true }], shadow: false, her: 'surprise',
  cues: [[0.20, 'cabledoor', { gain: 0.5, pitch: 5 }], [0.42, 'boing', { pitch: 5 }], [0.70, 'say', { who: 'child', pitch: 7 }], [0.92, 'say', { who: 'child', pitch: 11 }], [1.46, 'clap', { pitch: -5 }]],
  fx: [[0.34, (a, m) => m.gold(a.belly(0.85), { size: 0.6 * a.S, n: 10, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // The top is a lid. It did not know that either.
    const o = pop(t, 0.18, 0.7) * (1 - ramp(t, 1.38, 1.46)), up = pop(t, 0.38, 0.75) * (1 - ramp(t, 1.26, 1.40)), w = a.W / a.S, rim = 0.6 * a.H / a.S, lift = (1.08 * w + 0.08 / a.S) * Math.sin(0.46 * o) * 0.92, sw = 0.26 * wave(t, 2.4) * hold(t, 0.5, 0.6, 1.1, 1.3); a.soft.lid = 0.46 * o; a.soft.squash(hit(t, 1.46, 0.16));
    if (o > 0.04) a.size(w * 0.90, Math.max(0.02, lift * 0.80)).foot(0, 0, rim, 0.02); if (up > 0.02) { a.size(1, up * 1.9).foot(1, 0, rim + 0.02, 0.06, 1, sw); a.foot(2, -Math.sin(sw) * 0.80 * up, rim + Math.cos(sw) * 0.80 * up + 0.10, 0.08, 1.25 * Math.min(1, up * 1.6), sw * 1.2, 0.5 * wave(t, 1.3) * hold(t, 0.6, 0.7, 1.05, 1.15)); }
    const f = a.face; quiet(a, t); if (!a.person) { f.s *= 1 - 0.22 * o; f.y = f.y + (a.H * 0.31 - f.y) * o; } f.ly = 1.1 * hold(t, 0.2, 0.3, 1.36, 1.44); f.mouth = o > 0.2 ? 'oh' : 'flat'; f.wide = 1 + 0.1 * o; if (t > 1.45 && t < 1.62) { f.eyes(0); f.tight = true; } f.blink(t, 1.76);
  },
});
gag('間', {
  props: [{ p: Q.crack, front: true, free: true }], shadow: false,
  cues: [[0.22, 'bolt', { gain: 0.6, pitch: 4 }], [0.34, 'rin', { pitch: 5 }], [1.52, 'clap', { pitch: -2 }]],
  fx: [[0.34, (a, m) => m.rays(a.belly(0.55), { size: 0.62 * a.S, n: 14, from: 1.0, color: '#d79b2c' })], [0.40, (a, m) => m.gold(a.belly(0.6), { size: 0.5 * a.S, n: 9, quiet: true, floor: a.thing.y })], [0.9, (a, m) => m.gold(a.belly(0.6), { size: 0.4 * a.S, n: 6, quiet: true, floor: a.thing.y })], [1.52, (a, m) => m.puff(a.belly(0.2), { size: 0.34 * a.S, n: 7, quiet: true })]],
  act(a, t) {
    // Two halves of a gate, and the morning looks through the crack.
    const k = pop(t, 0.20, 0.7) * (1 - fall(t, 1.40, 1.52)); a.soft.split = 0.105 * a.S * k; a.soft.squash(0.10 * bump(t, 0, 0.22) + hit(t, 1.52, 0.2)); if (k > 0.03) a.size(k, 1.16 * a.H / a.S * (1 + 0.012 * wave(t, 3))).mid(0, 0, 0.03, 0.02);
    const f = a.face; quiet(a, t); f.gap = 0.2; f.cross = 1.1 * hold(t, 0.44, 0.54, 1.36, 1.42); f.wide = 1 + 0.2 * hold(t, 0.22, 0.28, 0.42, 0.5); f.mouth = k > 0.1 ? '' : 'flat'; f.brows = 1; f.up = 0.7 * hold(t, 0.24, 0.3, 1.36, 1.44); if (t > 1.5 && t < 1.64) { f.eyes(0); f.tight = true; } f.blink(t, 0.98); f.blink(t, 1.78);
  },
});
void Q; void dice; void toss;
