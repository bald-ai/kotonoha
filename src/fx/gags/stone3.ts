/** Act I, everything else she can hold there: big and stony things, hours of the day, joined signs, the other settings of the gate, first compounds. */
import { bump, dice, fall, gone, hit, hold, line, mix, plop, pop, ramp, shake, show, toss, wave } from '../curves';
import * as P from '../props';
import * as Q from '../props2';
import { gag } from '../registry';
import type { Act, ActDef } from '../act';

const here = (a: Act, t: number, end = 1.93): void => { a.face.on = pop(t, 0.06) * gone(t, end, 0.07); };

gag('大', {
  props: [P.armStick, P.armStick, P.hand(), P.hand()], her: 'delight',
  cues: [[0.14, 'boing', { pitch: -9 }], [0.30, 'drum', { gain: 0.6 }], [1.30, 'snuff', { pitch: 3 }], [1.34, 'whoosh', { pitch: 7 }], [1.92, 'pof', { gain: 0.4, pitch: 5 }]],
  fx: [[0.32, (a, m) => m.rays(a.belly(0.9), { size: 1.35 * a.S, n: 16 })], [1.4, (a, m) => m.smoke(a.above(0.2), { size: 0.3 * a.S, n: 3 })]],
  act(a, t) {
    const b = pop(t, 0.16, 0.8), leak = line(t, 1.28, 1.86), k = 1 + 0.62 * b * (1 - ramp(leak, 0, 0.85)) - 0.22 * bump(t, 1.72, 1.96), s = a.soft; s.sr = s.su = s.sn = k; s.squash(0.12 * bump(t, 0, 0.18) + 0.02 * wave(t, 3) * b); if (leak > 0 && leak < 1) { s.x = 0.26 * a.S * Math.sin(leak * 17) * (1 - leak); s.y = 0.30 * a.S * Math.abs(Math.sin(leak * 11)) * (1 - leak); s.lean = 0.5 * Math.sin(leak * 23) * (1 - leak); }
    const ar = pop(t, 0.26) * (1 - ramp(t, 1.26, 1.36)); for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, th = -d * (1.12 + 0.12 * wave(t, 2.4, i * 0.5)), x = (a.W * 0.42) / a.S, h = (a.H * 0.56) / a.S, L = 0.42 * ar; a.size(0.9, 0.42 * ar).foot(i, d * x, h, 0.02, ar && 1, th); a.foot(2 + i, d * x - Math.sin(th) * L, h + Math.cos(th) * L, 0.03, ar * 0.62, th, d > 0 ? 0 : Math.PI); }
    const f = a.face; here(a, t); f.mouth = t < 1.28 ? 'big' : 'oh'; f.mw = 0.9; f.mh = 0.75 * ar + 0.25; if (t > 1.28) f.mw = f.mh = 0.9; f.brows = 1; f.up = 0.6; f.eyes(t > 0.4 && t < 1.2 ? 0 : 1); f.happy = true; if (t > 1.28) { f.wide = 1.2; f.dot = 0.7; } if (t > 1.8) { f.wide = f.dot = 1; f.mouth = 'flat'; }
  },
});
gag('石', {
  props: [{ p: P.bird, free: true }, { p: P.wing, free: true }],
  cues: [[0.16, 'thud', { pitch: -2 }], [0.80, 'say', { who: 'child', pitch: 12, gain: 0.7 }], [0.90, 'tick', { gain: 0.7 }], [1.62, 'flutter', { gain: 0.5, pitch: 5 }]],
  fx: [[0.16, (a, m) => { m.dust(a.ground(-0.4, 0.3), 'ground', { size: 0.3 * a.S, n: 4 }); m.dust(a.ground(0.4, 0.3), 'ground', { size: 0.3 * a.S, n: 4 }); }]],
  act(a, t) {
    // It tries to be the best stone there has ever been. It does not move at all. Then somebody sits down on it.
    const s = a.soft; s.y = 0.16 * a.S * (1 - fall(t, 0.06, 0.16)) * ramp(t, 0, 0.05); s.squash(hit(t, 0.16, 0.10)); const b = pop(t, 0.52, 0.5), away = ramp(t, 1.60, 1.95), hop = toss(t, 1.10, 1.24) * 0.10; if (t > 0.5) { const x = 1.5 * (1 - b) * (1 - b) + 1.7 * away - 0.10 * (t > 1.24 ? 1 : ramp(t, 1.1, 1.24)), y = 0.20 + 0.9 * (1 - b) * (1 - b) + hop + 0.95 * away * away; a.top(0, x, y, 0.1, 0.92, 0.2 * away, t < 1.6 ? Math.PI : 0); const fl = away > 0 || b < 0.9 ? Math.sin(t * 60) : 0; a.top(1, x, y + 0.05, 0.1, 0.92, 0.9 * fl + 0.2 * away, t < 1.6 ? Math.PI : 0); }
    const f = a.face; here(a, t); f.eyes(t > 0.14 ? 0 : 1); f.mouth = 'flat'; f.mw = 0.8; f.brows = 1; f.up = -0.25; if (t > 1.02 && t < 1.42) { f.r = 1; f.ly = 1; f.lx = -0.2; f.one = 0.9; } if (t > 1.72) { f.eyes(1); f.lx = 1; f.ly = 0.7; }
  },
});
gag('岩', {
  her: 'surprise',
  cues: [[0.22, 'thud', { pitch: -7 }], [0.24, 'drum', { gain: 0.7, pitch: -4 }], [0.70, 'say', { who: 'gate', gain: 0.4 }], [1.44, 'boing', { pitch: -3 }]],
  fx: [[0.22, (a, m) => { m.mark('crack', ...a.ground(0, 0.45), 0, 0, 0, { size: 0.95 * a.S, lie: 'ground', life: 1.5, from: 0.5 }); for (const x of [-0.7, -0.35, 0.35, 0.7]) m.dust(a.ground(x, 0.35), 'ground', { size: 0.36 * a.S, n: 4 }); m.rays(a.ground(0, 0.4), { size: 1.05 * a.S, spread: 2.9, n: 11 }); }], [1.46, (a, m) => m.puff(a.ground(0, 0.3), { size: 0.5 * a.S, n: 9, quiet: true })]],
  act(a, t) {
    const s = a.soft, dn = fall(t, 0.12, 0.22) * (1 - pop(t, 1.44, 0.9)); s.y = (0.40 * toss(t, 0, 0.22) - 0.36 * dn) * a.S * 0.8; s.squash(hit(t, 0.22, 0.2) - 0.02 * shake(t, 10) * hold(t, 0.8, 0.9, 1.36, 1.42)); s.belly = 0.18 * hold(t, 0.22, 0.3, 1.4, 1.46); const f = a.face; here(a, t); f.y += 0.12 * a.H * dn; f.mouth = t < 0.22 ? 'oh' : t < 1.44 ? 'wavy' : 'oh'; f.brows = 1; f.frown = hold(t, 0.8, 0.9, 1.38, 1.44); f.up = hold(t, 0, 0.1, 0.5, 0.7) + 0.7 * hold(t, 1.44, 1.5, 1.8, 1.9); if ((t > 0.21 && t < 0.38) || (t > 0.86 && t < 1.42)) { f.eyes(0); f.tight = true; } f.lx = 0.9 * hold(t, 0.42, 0.48, 0.6, 0.64) - 0.9 * hold(t, 0.62, 0.68, 0.8, 0.84); f.blush = hold(t, 0.86, 0.95, 1.4, 1.5); f.sweat = hold(t, 0.9, 1.0, 1.42, 1.5); f.sweatY = 0.2 * line(t, 0.9, 1.4);
  },
});
gag('書', {
  props: [{ p: Q.brush, front: true }, { p: P.moustache, front: true }, { p: Q.glasses, front: true }],
  cues: [[0.14, 'whoosh', { gain: 0.4, pitch: 5 }], [0.34, 'brushdown'], [0.58, 'brushup'], [0.72, 'brushdown', { pitch: 3 }], [1.06, 'brushup'], [1.30, 'inkdrop']],
  fx: [[1.12, (a, m) => m.splash(a.at(0.5 * a.head, a.eyes + 0.1 * a.head, a.thing.front + 0.2), { size: 0.16 * a.S, n: 5, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // Somebody invisible draws on its face. It tickles.
    const w1 = ramp(t, 0.34, 0.58), w2 = ramp(t, 0.72, 1.06), out = ramp(t, 1.10, 1.45), x = t < 0.66 ? -0.36 + 0.72 * w1 : 0.40 * Math.sin(w2 * 11) * (1 - out) + 0.1, y = t < 0.66 ? -0.19 + 0.05 * Math.sin(w1 * 9) : 0.04 + 0.16 * Math.cos(w2 * 11), inn = 1 - pop(t, 0.12, 0.8);
    a.on(0, x + 1.2 * inn + 1.6 * out, y + 0.9 * inn + 1.1 * out, 1.05 * (t > 0.1 ? gone(t, 1.42, 0.1) : 0), -0.55 + 0.25 * Math.sin(t * 21) * (w1 < 1 || (w2 > 0 && w2 < 1) ? 1 : 0), 0, 0.3, 0.32); a.size(w1, 1).on(1, -0.36 * (1 - w1) * 0.9, -0.19, w1 * 0.9 * gone(t, 1.84, 0.1)); a.size(w2 > 0.5 ? 1 : w2 * 2, 1).on(2, 0, 0.02, (w2 > 0.02 ? 1 : 0) * 1.0 * gone(t, 1.84, 0.1), 0, 0, 0, 0.12);
    const tick = hold(t, 0.36, 0.42, 1.04, 1.1); a.soft.squash(-0.04 * tick + 0.03 * shake(t, 7) * tick); a.soft.lean = 0.10 * wave(t, 3) * tick; const f = a.face; here(a, t); f.eyes(tick > 0.5 && t < 0.70 ? 0 : 1); f.happy = true; f.cross = hold(t, 1.16, 1.26, 1.7, 1.8); f.ly = -0.5 * f.cross; f.mouth = t > 0.6 ? 'smile' : 'wavy'; f.my = -0.07; f.brows = 0; f.blush = tick; f.lx = 0.9 * hold(t, 0.1, 0.18, 0.3, 0.36); f.blink(t, 1.5);
  },
});

// ───────────────────────────────────────────── hours
gag('東', {
  props: [{ p: P.halfSun, free: true }, P.hand()],
  cues: [[0.20, 'rin', { pitch: -2 }], [0.62, 'say', { who: 'child', pitch: 7 }], [0.80, 'say', { who: 'child', pitch: 10 }], [1.6, 'wrong', { gain: 0.25 }]],
  act(a, t) {
    // The sun comes up on its right, where the map says it should. It greets it, hand over its eyes.
    const up = pop(t, 0.18, 0.35) * (1 - ramp(t, 1.52, 1.86)), x = (a.W * 0.5) / a.S + 0.52; a.foot(0, x, -0.62 + 0.62 * up, -0.7, 1.15 * (up > 0.02 ? 1 : 0), 0.05 * wave(t, 0.8)); const h = pop(t, 0.66) * gone(t, 1.5); a.on(1, 0.34, 0.32, h * 0.95, -1.25, 0, 0.4, 0.3);
    a.soft.lean = 0.26 * hold(t, 0.4, 0.6, 1.45, 1.7); a.soft.squash(-0.08 * hold(t, 0.4, 0.6, 1.45, 1.7)); const f = a.face; here(a, t); f.lx = hold(t, 0.18, 0.28, 1.6, 1.7); f.l = f.r = 1 - 0.4 * hold(t, 0.5, 0.65, 1.5, 1.6); f.mouth = t > 0.55 ? 'smile' : 'oh'; f.brows = 1; f.up = 0.4 * hold(t, 0.18, 0.3, 0.5, 0.6); f.frown = 0.35 * hold(t, 0.5, 0.65, 1.5, 1.6); f.blush = 0.6 * hold(t, 0.5, 0.7, 1.5, 1.7);
  },
});
gag('杲', {
  props: [{ p: P.sun, free: true }, Q.fan, P.armStick],
  cues: [[0.16, 'rin', { pitch: 7 }], [0.6, 'flutter', { gain: 0.5 }], [0.95, 'flutter', { gain: 0.5 }], [1.3, 'flutter', { gain: 0.5 }]],
  fx: [[1.0, (a, m) => m.drip(a.at(0.3 * a.head, a.eyes + 0.15 * a.head, a.thing.front), { size: 0.06 * a.S, color: '#6fb1cf', quiet: true, floor: a.thing.y })]],
  act(a, t) {
    const up = pop(t, 0.14, 0.5) * (1 - ramp(t, 1.55, 1.85)); a.top(0, 0, 0.30 + 0.70 * up, -0.2, 1.25 * up, t * 0.6); const k = pop(t, 0.44) * gone(t, 1.62), d = -a.near, fl = 0.5 * wave(t, 3.4) * k, x = d * ((a.W * 0.5) / a.S + 0.02), h = (a.H * 0.42) / a.S; a.size(0.7, 0.26 * k).foot(2, x, h, 0.05, k && 1, -d * 0.7); a.foot(1, x + d * 0.20 * k, h + 0.24 * k, 0.10, k * 0.92, d * (0.25 + fl));
    const m = hold(t, 0.35, 0.8, 1.5, 1.7); a.soft.squash(0.12 * m); a.soft.belly = 0.10 * m; const f = a.face; here(a, t); f.heavy = 0.6 * m; f.mouth = 'big'; f.mw = 0.5; f.mh = 0.4 + 0.12 * wave(t, 4); if (m < 0.3) { f.mouth = 'flat'; f.mw = f.mh = 1; } f.sweat = m; f.sweatY = 0.35 * ((t * 1.6) % 1); f.blush = m; f.brows = 1; f.frown = -0.5 * m; f.ly = 0.9 * hold(t, 0.14, 0.24, 0.45, 0.55);
  },
});
gag('杳', {
  props: [{ p: Q.dark, front: true }], shadow: false,
  cues: [[0.14, 'snuff', { pitch: -5 }], [0.62, 'tick', { gain: 0.6 }], [1.12, 'tick', { gain: 0.6, pitch: -3 }], [1.60, 'light', { gain: 0.6 }]],
  act(a, t) {
    // Lights out. Two eyes in the dark, and they do not know where the switch is.
    const k = pop(t, 0.14, 0.8) * (1 - ramp(t, 1.60, 1.72)); a.size(1.25 * (a.W / a.S), 1.25 * (a.H / a.S)).mid(0, 0, 0.02, 0.02, k); a.soft.squash(0.04 * wave(t, 1.2) * k); const f = a.face; f.on = pop(t, 0.06) * gone(t, 1.93, 0.07); f.z = 0.28 * a.S; f.wide = 1 + 0.18 * k; f.lx = -hold(t, 0.4, 0.46, 0.66, 0.72) + hold(t, 0.72, 0.78, 1.0, 1.06) - 0.2 * k; f.ly = 0.6 * hold(t, 1.04, 1.1, 1.3, 1.36); f.blink(t, 0.60); f.blink(t, 1.02); f.blink(t, 1.12); f.brows = k > 0.5 ? 0 : 1; f.mouth = k > 0.5 ? '' : 'flat'; f.dot = 1 + 0.15 * k; if (t > 1.6) f.l = f.r = 0.5;
  },
});
const sky: ActDef = {
  props: [{ p: P.sun, free: true }, { p: P.crescent, free: true }, { p: Q.beard, front: true }],
  cues: [[0.10, 'whoosh', { gain: 0.6 }], [0.55, 'whoosh', { gain: 0.6, pitch: 3 }], [1.0, 'whoosh', { gain: 0.6, pitch: 6 }], [1.38, 'say', { who: 'child', pitch: 9 }]],
  act(a, t) {
    // A whole day and a whole night go by. It is tomorrow now.
    const u = line(t, 0.08, 1.36), day = (i: number, at: number): void => { const v = (u - at) / 0.36; if (v < 0 || v >= 1) return; const q = Math.PI * (1 - v); a.top(i, Math.cos(q) * 1.15, -0.55 + Math.sin(q) * 1.35, -0.4, i ? 0.62 : 0.85, i ? 0.3 : t * 3); }; if (u < 0.36) day(0, 0); else if (u < 0.68) day(1, 0.32); else day(0, 0.64);
    const b = ramp(t, 0.3, 1.3) * gone(t, 1.84, 0.1); a.size(0.8, b).on(2, 0, -0.30, b && 0.7); a.soft.lean = 0.10 * Math.sin(u * 18); const f = a.face; here(a, t); const q = u * 9.4; f.lx = t < 1.36 ? -Math.cos(q) : 0; f.ly = t < 1.36 ? Math.abs(Math.sin(q)) : 0; f.brows = 1; f.up = 0.4; f.mouth = t < 1.4 ? 'oh' : 'flat'; f.wide = 1 + 0.12 * hold(t, 0.1, 0.2, 1.3, 1.4); f.blink(t, 1.44); f.blink(t, 1.62); if (t > 0.62 && t < 0.86) f.eyes(0); f.ly -= 0.9 * hold(t, 1.42, 1.5, 1.7, 1.8);
  },
};
gag('明日', sky);

// ───────────────────────────────────────────── joined
gag('炎', {
  props: [P.flame, P.flame, P.flame, { p: P.flame, free: true }, { p: P.flame, free: true }], her: 'surprise',
  cues: [[0.10, 'fire', { gain: 0.9 }], [0.45, 'whoosh', { gain: 0.6, pitch: 5 }], [0.72, 'whoosh', { gain: 0.6, pitch: 7 }], [1.42, 'snuff', { pitch: -4 }], [1.70, 'cough', { gain: 0.8 }]],
  fx: [[0.5, (a, m) => m.dust(a.ground(-0.3), 'ground', { size: 0.24 * a.S })], [0.8, (a, m) => m.dust(a.ground(0.3), 'ground', { size: 0.24 * a.S })], [1.44, (a, m) => { m.puff(a.above(-0.1), { size: 0.55 * a.S, n: 10, color: '#6f6b76', quiet: true }); m.smoke(a.above(0.1), { size: 0.5 * a.S, n: 6 }); }], [1.72, (a, m) => m.puff(a.at(0, a.eyes - 0.2 * a.head, a.thing.front + 0.1), { size: 0.12 * a.S, n: 3, color: '#6f6b76', quiet: true })]],
  act(a, t) {
    const on = pop(t, 0.10) * (1 - ramp(t, 1.34, 1.44)), run = hold(t, 0.34, 0.42, 1.24, 1.36), s = a.soft; s.x = 0.42 * a.S * Math.sin((t - 0.34) * 12.5) * run; s.y = 0.05 * a.S * Math.abs(Math.sin(t * 25)) * run; s.lean = 0.45 * Math.cos((t - 0.34) * 12.5) * run; s.squash(-0.10 * run + hit(t, 1.44, 0.2));
    for (let i = 0; i < 3; i++) { const w = 1 + 0.14 * wave(t, 6, i * 0.4); a.size(1.1 / w, w).top(i, (i - 1) * 0.26, -0.10, i === 1 ? 0.06 : -0.04, on * (i === 1 ? 1.55 : 1.08), (i - 1) * -0.18 + 0.12 * wave(t, 3.4, i * 0.3) - s.lean * 0.7); } for (let i = 0; i < 2; i++) { const w = 1 + 0.14 * wave(t, 6.4, i * 0.5); a.size(1 / w, w).foot(3 + i, (i ? 1 : -1) * ((a.W * 0.5) / a.S + 0.10) + s.x / a.S, 0, -0.3, on * 0.95, (i ? -1 : 1) * 0.1); }
    const f = a.face; here(a, t); f.wide = 1 + 0.35 * on; f.dot = 1 - 0.4 * on; f.mouth = on > 0.3 ? 'big' : t > 1.68 && t < 1.8 ? 'oh' : 'flat'; f.mw = on > 0.3 ? 0.9 : 1; f.mh = on > 0.3 ? 0.9 + 0.2 * wave(t, 7) : 1; f.brows = 1; f.up = on; f.frown = -on; f.lx = 0.8 * Math.sin((t - 0.34) * 12.5) * run; if (t > 1.42) { f.wide = 1.1; f.dot = 0.6; } f.blink(t, 1.56); f.blink(t, 1.68);
  },
});
gag('晶', {
  props: [Q.crystal(), Q.crystal('#c4b5dd'), Q.crystal('#a9d3e6'), Q.crystal('#bfe0d2'), Q.crystal('#c4b5dd')],
  cues: [[0.16, 'ornament'], [0.26, 'ornament', { pitch: 3 }], [0.36, 'ornament', { pitch: 5 }], [0.46, 'ornament', { pitch: 8 }], [0.56, 'ornament', { pitch: 12 }], [0.7, 'sparkle', { gain: 0.6 }], [1.62, 'coin', { gain: 0.5 }]],
  fx: [[0.7, (a, m) => m.sparkle(a.above(0.3), { size: 0.95 * a.S, n: 9, quiet: true, color: '#7fb0d6' })], [1.15, (a, m) => m.sparkle(a.above(0.35), { size: 0.9 * a.S, n: 7, quiet: true })]],
  act(a, t) {
    const X = [0, -0.27, 0.27, -0.46, 0.46], s = a.soft; for (let i = 0; i < 5; i++) { const k = show(t, 0.14 + i * 0.1, 1.60 + i * 0.03); a.size(1, k).top(i, X[i], -0.07 - Math.abs(X[i]) * 0.32, i % 2 ? 0.08 : 0, k && (i ? 0.85 : 1.15), -X[i] * 1.15, i); s.squash(hit(t, 0.14 + i * 0.1, 0.03)); }
    const e = hold(t, 0.72, 0.9, 1.48, 1.6); s.squash(-0.10 * e); s.lean = 0.15 * e; const f = a.face; here(a, t); f.ly = 0.9 * hold(t, 0.14, 0.24, 0.6, 0.7); f.mouth = e > 0.2 ? 'smile' : 'oh'; f.mw = 0.7; if (e > 0.5) f.eyes(0); f.brows = 1; f.up = 0.3 + 0.7 * e; f.roll = -0.10 * e; f.blush = 0.5 * e; f.blink(t, 1.72);
  },
});
const reading: ActDef = {
  props: [Q.book, Q.page, { p: Q.glasses, front: true }],
  cues: [[0.24, 'close', { gain: 0.9 }], [0.42, 'hover', { gain: 1 }], [0.70, 'page'], [1.05, 'page', { pitch: 2 }], [1.66, 'fold', { gain: 0.6 }]],
  fx: [[0.25, (a, m) => m.dust(a.above(0.05), 'ground', { size: 0.22 * a.S, n: 4 })]],
  act(a, t) {
    // The book lands on its head like a roof. It looks up, puts on its glasses and is a scholar.
    const y = plop(t, 0.06, 0.24, 0.06) * 1.3, k = t > 0.05 ? gone(t, 1.72) : 0, l = ramp(t, 1.5, 1.7); a.size(1, 1, 1).top(0, 0, 0.06 + y + 0.1 * l, 0.04, k * 1.15, 0.05 * wave(t, 0.9), 0, 0.28); for (let i = 0; i < 1; i++) { const q = t < 1.0 ? line(t, 0.62, 0.92) : line(t, 1.0, 1.3), z = q > 0 && q < 1 ? 1 : 0; a.top(1, 0, 0.09 + y, 0.04, z * k * 1.12, Math.PI * q, 0, 0.28); }
    const g = pop(t, 0.42) * gone(t, 1.76); a.on(2, 0, 0.0 + 0.4 * (1 - pop(t, 0.42)), g * 1.02, 0, 0, 0, 0.12); a.soft.squash(hit(t, 0.24, 0.2) - 0.06 * hold(t, 0.5, 0.6, 1.5, 1.7)); const f = a.face; here(a, t); f.ly = 0.8 * hold(t, 0.06, 0.16, 0.22, 0.26) + 0.9 * hold(t, 0.6, 0.7, 1.35, 1.45); f.lx = 0.8 * Math.sin(line(t, 0.66, 1.4) * 12.6) * hold(t, 0.62, 0.7, 1.36, 1.42); f.heavy = 0.3 * hold(t, 0.44, 0.5, 1.6, 1.7); f.mouth = t < 0.4 ? 'wavy' : t < 1.42 ? 'flat' : 'smile'; f.mw = 0.7; f.brows = 1; f.one = 0.8 * hold(t, 1.40, 1.5, 1.7, 1.8); f.up = 0.2; if (t > 0.23 && t < 0.34) { f.eyes(0); f.tight = true; }
  },
};
gag('本', reading);
gag('仙', {
  props: [{ p: Q.beard, front: true }, { p: Q.longBrow(-1), front: true }, { p: Q.longBrow(1), front: true }, { p: P.cloud, free: true }], her: 'surprise',
  cues: [[0.18, 'pof', { gain: 0.4 }], [0.30, 'grow', { gain: 0.5, pitch: -3 }], [0.62, 'rin', { pitch: -5 }], [1.52, 'pof', { gain: 0.6, pitch: 3 }], [1.70, 'thud']],
  fx: [[1.52, (a, m) => m.puff(a.at(0, 0.25 * a.S, 0.2), { size: 0.5 * a.S, n: 9, quiet: true })], [1.70, (a, m) => m.rays(a.ground(0, 0.3), { size: 0.6 * a.S, spread: 2.9, n: 8 })]],
  act(a, t) {
    const up = ramp(t, 0.28, 0.7) * (1 - fall(t, 1.52, 1.70)), bob = 0.03 * wave(t, 0.9) * up, s = a.soft; s.y = (0.42 * up + bob) * a.S; s.squash(0.08 * up + hit(t, 1.70, 0.24)); a.foot(3, 0, 0.42 * up + bob - 0.02, 0.18, pop(t, 0.18, 0.7) * (1 - ramp(t, 1.5, 1.54)) * 1.15);
    const b = pop(t, 0.26, 0.6) * gone(t, 1.84, 0.1), sw = 0.10 * wave(t, 0.8); a.size(0.9, b).on(0, 0, -0.30, b && 0.92, sw + 0.5 * hit(t, 1.70, 1) * 0.4); for (let i = 0; i < 2; i++) a.size(1, b).on(1 + i, (i ? 1 : -1) * 0.21, 0.20, b && 1.0, sw * 0.6); const f = a.face; here(a, t); f.eyes(t > 0.5 && t < 1.52 ? 0 : 1); f.mouth = t < 1.5 ? '' : 'oh'; f.brows = 0; f.happy = false; if (t > 1.5) { f.wide = 1.22; f.dot = 0.7; } if (t > 1.7 && t < 1.82) { f.eyes(0); f.tight = true; }
  },
});
gag('畑', {
  props: [{ p: Q.radish }, P.leaf(0.2, 0.36, '#4f9d7e'), P.leaf(0.2, 0.36, '#74b088'), P.leaf(0.2, 0.36, '#4f9d7e'), P.leaf(0.2, 0.36, '#74b088')],
  cues: [[0.16, 'leaf'], [0.26, 'leaf', { pitch: 3 }], [0.36, 'leaf', { pitch: 5 }], [0.66, 'pon', { pitch: 5 }], [0.98, 'say', { who: 'child', pitch: 4 }], [1.40, 'pon', { pitch: 1, gain: 0.7 }]],
  fx: [[0.66, (a, m) => m.dust(a.above(0), 'ground', { size: 0.26 * a.S, n: 5 })]],
  act(a, t) {
    const X = [-0.36, -0.30, 0.30, 0.38]; for (let i = 0; i < 4; i++) { const k = show(t, 0.14 + i * 0.05, 1.68 + i * 0.03); a.size(1, k).top(1 + i, X[i], -0.06, i % 2 ? 0.08 : -0.02, k && 0.9, (i % 2 ? 1 : -1) * 0.34 - X[i] * 0.3); }
    const o = pop(t, 0.64) * (1 - ramp(t, 1.38, 1.48)), g = pop(t, 0.22) * gone(t, 1.7), w = 0.22 * wave(t, 1.9) * hold(t, 0.8, 0.9, 1.25, 1.35); a.top(0, 0, -0.10 + 0.50 * o, 0.04, g * 1.12, w, 0.7 * wave(t, 1.1) * hold(t, 0.8, 0.9, 1.3, 1.38)); a.soft.squash(hit(t, 0.64, 0.12) + hit(t, 1.44, 0.14) - 0.05 * bump(t, 0.4, 0.64)); const f = a.face; here(a, t); f.ly = 1; f.lx = 0.4 * wave(t, 1.1) * hold(t, 0.8, 0.9, 1.3, 1.38); f.mouth = t < 0.64 ? 'flat' : t < 1.44 ? 'oh' : 'wavy'; f.brows = 1; f.up = 0.8 * hold(t, 0.62, 0.68, 1.4, 1.5); f.wide = 1 + 0.15 * o; if (t > 1.44 && t < 1.6) { f.eyes(0); f.tight = true; } f.blink(t, 1.74);
  },
});
gag('犬', {
  props: [Q.dogEar(-1), Q.dogEar(1), { p: Q.muzzle, front: true }, { p: Q.tongue, front: true }, Q.tail()], her: 'delight',
  cues: [[0.14, 'pon', { pitch: 6, gain: 0.6 }], [0.44, 'bark'], [0.74, 'bark', { pitch: 1 }], [1.45, 'sniff', { gain: 0.7 }]],
  fx: [[0.44, (a, m) => m.rays(a.at(0.1 * a.S, a.eyes - 0.2 * a.head, a.thing.front + 0.2), { size: 0.55 * a.S, n: 8 })], [0.74, (a, m) => m.rays(a.at(0.1 * a.S, a.eyes - 0.2 * a.head, a.thing.front + 0.2), { size: 0.55 * a.S, n: 8 })]],
  act(a, t) {
    const k = show(t, 0.12, 1.72), b = bump(t, 0.42, 0.56) + bump(t, 0.72, 0.86), w = 0.55 * wave(t, 5.2) * hold(t, 0.5, 0.6, 1.4, 1.5), pant = hold(t, 0.92, 1.0, 1.4, 1.46); for (let i = 0; i < 2; i++) a.on(i, (i ? 1 : -1) * 0.40, 0.42, k * 1.12, (i ? -1 : 1) * (0.15 + 0.35 * b - 0.08 * wave(t, 6) * pant), 0, 0, -0.05); a.on(2, 0, -0.17, k * 0.98, 0, 0, 0, 0.08); a.size(1, pant * (0.85 + 0.2 * wave(t, 6))).on(3, 0.03, -0.27, k * (pant > 0.05 ? 1 : 0), 0, 0, 0, 0.17); a.side(4, -a.near, -0.10, 0.22, k * 0.95, -a.near * (0.5 + w), a.near > 0 ? Math.PI : 0, 0, -0.15);
    a.soft.squash(-0.16 * b + 0.05 * wave(t, 6) * pant); a.soft.y = 0.10 * a.S * b; a.soft.lean = 0.10 * w; const f = a.face; here(a, t); f.y += 0.06 * f.s; f.mouth = ''; f.brows = 0; f.dot = 1.1; if (pant > 0.4) { f.eyes(0); f.happy = true; f.blush = 0.7; } f.lx = 0.8 * hold(t, 1.46, 1.54, 1.7, 1.8); f.ly = 0.3 * hold(t, 1.46, 1.54, 1.7, 1.8);
  },
});

// ───────────────────────────────────────────── the other settings of the gate
gag('閂', {
  props: [{ p: P.plank, front: true }],
  cues: [[0.30, 'bolt'], [0.66, 'say', { who: 'gate', pitch: 7, gain: 0.5 }], [0.94, 'say', { who: 'gate', pitch: 9, gain: 0.5 }], [1.56, 'bolt', { pitch: 4, gain: 0.7 }]],
  fx: [[0.30, (a, m) => m.rays(a.at(0.4 * a.S, a.eyes - 0.24 * a.head, a.thing.front + 0.2), { size: 0.4 * a.S, n: 7 })]],
  act(a, t) {
    const x = 1.9 * (1 - fall(t, 0.10, 0.30)) - 1.9 * fall(t, 1.52, 1.80), mm = hold(t, 0.62, 0.68, 0.84, 0.88) + hold(t, 0.92, 0.98, 1.24, 1.3); if (t > 0.1 && t < 1.8) a.size(1.18 * Math.max(1, a.W / a.S), 1.25).on(0, x, -0.20, 1, 0.02 * shake(t, 9) * mm); a.soft.squash(hit(t, 0.30, 0.08) + 0.02 * shake(t, 11) * mm - 0.05 * mm); a.soft.belly = 0.12 * mm; const f = a.face; here(a, t); f.wide = 1 + 0.18 * hold(t, 0.30, 0.34, 0.6, 0.64); f.ly = -0.9 * hold(t, 0.36, 0.44, 0.58, 0.62); f.mouth = t < 0.26 || t > 1.62 ? 'flat' : ''; f.mw = 0.8; f.brows = 1; f.frown = 0.9 * mm; f.up = 0.5 * hold(t, 0.30, 0.34, 0.6, 0.64); f.blush = 0.9 * mm; if (mm > 0.5 && t > 0.9) { f.eyes(0); f.tight = true; } f.lx = 0.8 * hold(t, 1.32, 1.38, 1.5, 1.54);
  },
});
gag('閉', {
  props: [{ p: Q.shutter, front: true }, { p: Q.shutter, front: true }],
  cues: [[0.30, 'clap', { pitch: -3 }], [0.74, 'gate', { gain: 0.25, pitch: 12 }], [1.12, 'clap', { gain: 0.6, pitch: 2 }], [1.60, 'cabledoor', { gain: 0.4, pitch: 3 }]],
  act(a, t) {
    const o = 1 - fall(t, 0.08, 0.30), gap = 0.20 * hold(t, 0.72, 0.84, 1.06, 1.12), out = ramp(t, 1.58, 1.84), w = Math.max(1, (a.W * 1.12) / a.S), h = ((a.H * 1.08) / a.S) / 1.02, s = Math.max(h, 0.7); if (t < 1.85 && t > 0.08) for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; a.size(w * 0.82, s).mid(i, d * (w * 0.255 + 1.5 * o + gap + 1.6 * out), 0.0, 0.10, 1); } a.soft.squash(hit(t, 0.30, 0.06) + hit(t, 1.12, 0.03));
    const f = a.face; here(a, t); const p = hold(t, 0.76, 0.84, 1.06, 1.1); f.gap = 0.2; f.x -= 0.2 * f.s * p; f.r = 1; f.lx = 0.7 * hold(t, 0.9, 0.95, 1.02, 1.06); f.wide = 1 + 0.1 * p; f.mouth = p > 0.1 ? '' : 'flat'; f.brows = p > 0.1 ? 0 : 1; f.up = 0.3; f.blink(t, 1.74);
  },
});
gag('閃', {
  props: [{ p: P.bolt, free: true }, { p: P.burst, free: true }, P.stem, P.stem, P.stem], her: 'surprise', shadow: false,
  cues: [[0.28, 'clap', { pitch: 5 }], [0.30, 'drum', { pitch: 3 }], [0.34, 'sparkle', { gain: 0.5 }], [1.60, 'cough', { gain: 0.6 }]],
  fx: [[0.30, (a, m) => m.rays(a.above(0.0), { size: 0.95 * a.S, n: 14, color: '#c9973a' })], [0.55, (a, m) => m.smoke(a.above(0.15), { size: 0.4 * a.S, n: 5 })]],
  act(a, t) {
    const k = t > 0.24 && t < 0.40 ? 1 : 0; a.top(0, 0.04, -0.06, 0.05, k * 1.7, 0.02); const u = t - 0.28; a.mid(1, 0, 0.1, -0.5 - a.thing.front / a.S, u > 0 ? Math.max(0, 1.7 * (1 - ramp(u, 0.04, 0.2))) : 0, 0.4); const h = pop(t, 0.32) * (1 - ramp(t, 1.62, 1.84)); for (let i = 0; i < 3; i++) a.size(1.1, h * 0.72).top(2 + i, (i - 1) * 0.13, -0.05, 0, h && 1, (i - 1) * -0.55 + 0.05 * shake(t, 9) * hold(t, 0.34, 0.4, 0.8, 1)); // hair on end
    a.soft.squash(-0.24 * hold(t, 0.28, 0.30, 0.42, 0.8)); a.soft.x = 0.02 * a.S * shake(t, 16) * hold(t, 0.28, 0.3, 0.7, 0.95); const f = a.face; here(a, t); const z = hold(t, 0.28, 0.3, 1.2, 1.4); f.wide = 1 + 0.35 * z; f.dot = 1 - 0.65 * z; f.mouth = z > 0.3 ? 'wavy' : 'flat'; f.brows = 1; f.up = z; f.blink(t, 0.9); f.blink(t, 1.1); f.blink(t, 1.5); if (t > 1.58 && t < 1.72) { f.mouth = 'oh'; f.eyes(0); f.tight = true; }
  },
});
gag('閑', {
  props: [Q.teacup, P.armStick, { p: P.leaf(0.16, 0.24, '#cf4c28'), free: true }],
  cues: [[0.24, 'hover', { gain: 1 }], [0.70, 'plip', { gain: 0.35 }], [0.98, 'chime', { gain: 0.5 }], [1.56, 'rin', { gain: 0.25, pitch: -5 }]],
  fx: [[0.4, (a, m) => m.smoke(a.at(0.5 * a.W + 0.24 * a.S, 0.38 * a.S, 0.3), { size: 0.2 * a.S, n: 2 })], [1.14, (a, m) => m.smoke(a.at(0.5 * a.W + 0.24 * a.S, 0.38 * a.S, 0.3), { size: 0.2 * a.S, n: 2 })]],
  act(a, t) {
    // Nothing happens. It is very good at it.
    const k = show(t, 0.18, 1.72), sip = hold(t, 0.60, 0.74, 0.92, 1.04); const cx = mix((0.5 * a.W + 0.24 * a.S) / a.head, 0.06, sip), cy = mix((0.16 * a.S - a.eyes) / a.head, -0.26, sip); a.on(0, cx, cy, k * 0.95, 0.35 * sip, 0, -0.4 * sip, mix(0.30, a.thing.front / a.head + 0.24, sip)); const v = line(t, 0.85, 1.75), w = Math.sin(v * 8); if (v > 0 && v < 1) a.top(2, -0.55 + 0.5 * v + 0.16 * w, 0.95 - 1.05 * v, 0.2, 1, -1.2 + w, w * 0.6); a.soft.squash(0.08 * hold(t, 0.2, 0.5, 1.6, 1.8) + 0.03 * wave(t, 0.8)); const f = a.face; here(a, t); f.eyes(t > 0.5 && t < 1.66 ? 0 : 1); f.happy = t > 1.0; f.mouth = sip > 0.3 ? '' : t > 1.04 ? 'smile' : 'flat'; f.mw = 0.7; f.blush = 0.8 * ramp(t, 1.0, 1.2) * (1 - ramp(t, 1.7, 1.85)); f.heavy = 0.5 * ramp(t, 0.2, 0.45) * (1 - ramp(t, 1.7, 1.8));
  },
});
gag('閊', {
  props: [Q.cork, P.plank, P.plank], her: 'surprise',
  cues: [[0.22, 'thud', { pitch: 3, gain: 0.7 }], [0.50, 'gate', { gain: 0.4, pitch: 7 }], [1.34, 'pon', { pitch: 10 }], [1.36, 'boing', { pitch: 5 }]],
  fx: [[1.35, (a, m) => { m.rays(a.above(0.1), { size: 0.5 * a.S, spread: 3, n: 8 }); m.puff(a.above(0.1), { size: 0.25 * a.S, n: 5, quiet: true }); }]],
  act(a, t) {
    // Stuck in a doorway that is not there: squeezed in the middle, bulging above and below.
    const q = pop(t, 0.20) * (1 - ramp(t, 1.32, 1.36)), pr = hold(t, 0.45, 1.2, 1.32, 1.34), s = a.soft; s.belly = -0.42 * q + 0.35 * hit(t, 1.35, 0.8); s.squash(-0.16 * q - 0.08 * pr + 0.02 * shake(t, 13) * pr); const w = (a.W * 0.5 * (1 - 0.36 * q)) / a.S; for (let i = 0; i < 2; i++) a.size(1, 1).mid(1 + i, (i ? 1 : -1) * (w + 0.10 + 0.9 * (1 - q)), 0.0, 0.05, q > 0.03 ? 0.9 : 0, Math.PI / 2); a.size(1, 1).top(0, 0.02 + 0.4 * line(t, 1.34, 1.9), -0.02 + 3.4 * line(t, 1.34, 1.9) * (1 - 0.55 * line(t, 1.34, 1.9)), 0, pop(t, 0.3) * gone(t, 1.86, 0.1), 7 * line(t, 1.34, 1.9));
    const f = a.face; here(a, t); f.gap = 0.2 - 0.05 * q; f.mouth = q > 0.3 ? 'wavy' : t > 1.34 ? 'oh' : 'flat'; f.brows = 1; f.frown = pr; f.blush = pr; f.sweat = pr; f.sweatY = 0.2 * line(t, 0.6, 1.3); if (pr > 0.4) { f.eyes(0); f.tight = true; } f.ly = 1 * hold(t, 1.36, 1.42, 1.8, 1.9); f.up = 0.7 * hold(t, 1.34, 1.4, 1.8, 1.9);
  },
});

// ───────────────────────────────────────────── earth and gold, and the first long words
gag('土', {
  props: [{ p: Q.soil, free: true }, { p: Q.mole, free: true }],
  cues: [[0.20, 'thud', { gain: 0.7 }], [0.34, 'step', { on: 'grass' }], [0.74, 'pon', { pitch: 7, gain: 0.6 }], [1.02, 'say', { who: 'child', pitch: 2 }], [1.40, 'pon', { pitch: 3, gain: 0.5 }]],
  fx: [[0.22, (a, m) => { m.dust(a.ground(-0.4, 0.5), 'ground', { size: 0.34 * a.S, n: 5 }); m.dust(a.ground(0.4, 0.5), 'ground', { size: 0.34 * a.S, n: 5 }); }]],
  act(a, t) {
    const k = pop(t, 0.18, 0.7) * (1 - ramp(t, 1.62, 1.86)), dn = 0.40 * a.H * k, w = Math.max(1, a.W / a.S) * 1.18; a.soft.y = -dn; a.size(w, 1.5 * k, 1.3).foot(0, 0, -0.05, 0.30, k && 1); const o = pop(t, 0.72) * (1 - ramp(t, 1.38, 1.46)); a.foot(1, 0.10, -0.12 + 0.52 * o, 0.52, o > 0.02 ? 0.95 : 0, 0, 0.6 * wave(t, 1.2) * hold(t, 0.84, 0.9, 1.3, 1.36)); const f = a.face; here(a, t); f.y += 0.18 * a.H * k; f.ly = -0.9 * hold(t, 0.24, 0.34, 1.4, 1.5); f.lx = 0.3 * hold(t, 0.7, 0.8, 1.4, 1.5); f.mouth = ''; f.brows = 1; f.up = 0.7 * hold(t, 0.72, 0.8, 1.36, 1.42); f.wide = 1 + 0.15 * hold(t, 0.72, 0.8, 1.36, 1.42); f.blink(t, 0.58); f.blink(t, 1.56);
  },
});
gag(['火山', '火口'], {
  props: [Q.crater, P.flame, P.flame, P.flame], her: 'surprise',
  cues: [[0.14, 'grow', { gain: 0.6, pitch: -7 }], [0.50, 'fire', { gain: 0.8 }], [0.56, 'drum', { gain: 0.8, pitch: -3 }], [0.90, 'thud', { pitch: 2 }], [1.10, 'thud', { pitch: 4 }], [1.62, 'cough', { gain: 0.6 }]],
  fx: [[0.54, (a, m) => { m.puff(a.above(0.95), { size: 0.55 * a.S, n: 11, color: '#8d8894', quiet: true, up: 1.2 }); lava(a, m, 9); }], [0.82, (a, m) => lava(a, m, 6)], [1.10, (a, m) => lava(a, m, 5)], [1.50, (a, m) => m.smoke(a.above(0.55), { size: 0.5 * a.S, n: 5 })]],
  act(a, t) {
    const k = pop(t, 0.14, 0.8) * (1 - ramp(t, 1.70, 1.90)), e = hold(t, 0.50, 0.54, 1.24, 1.44), w = (a.W / a.S) * 0.80; a.size(w, k * 0.9, w).top(0, 0, -0.18, 0, k && 1); for (let i = 0; i < 3; i++) { const h = 1 + 0.18 * wave(t, 6, i * 0.35); a.size(1 / h, h * e).top(1 + i, (i - 1) * 0.12, 0.26 * k, 0.05 * i, e && (i === 1 ? 1.0 : 0.66), (i - 1) * -0.2 + 0.1 * wave(t, 4, i * 0.3)); } a.soft.squash(0.12 * hold(t, 0.34, 0.48, 0.49, 0.52) - 0.16 * e + 0.02 * shake(t, 12) * hold(t, 0.3, 0.4, 1.2, 1.4)); a.soft.belly = 0.22 * hold(t, 0.3, 0.46, 0.49, 0.52);
    const f = a.face; here(a, t); f.brows = 1; f.frown = 1.2 * hold(t, 0.26, 0.4, 1.3, 1.5); f.mouth = e > 0.2 ? 'big' : t < 0.5 ? 'wavy' : 'flat'; f.mw = e > 0.2 ? 0.85 : 1; f.mh = e > 0.2 ? 0.8 + 0.15 * wave(t, 7) : 1; f.blush = hold(t, 0.26, 0.42, 1.3, 1.5); f.l = f.r = 1 - 0.35 * hold(t, 0.26, 0.4, 1.3, 1.5); if (t > 1.6 && t < 1.74) { f.eyes(0); f.tight = true; f.mouth = 'oh'; f.mw = f.mh = 1; }
  },
});
function lava(a: Act, m: Parameters<NonNullable<ActDef['fx']>[number][1]>[1], n: number): void { const p = a.above(0.42); for (let i = 0; i < n; i++) { const q = (i / Math.max(1, n - 1) - 0.5) * 2; m.bit(true, p[0], p[1], p[2], q * 1.5 * a.S + (m.rnd() - 0.5) * 0.6, (2.6 + m.rnd() * 1.6) * a.S, 0.6 * a.S * m.rnd(), { color: i % 2 ? '#ff9e45' : '#df6138', kind: 'skin', size: (0.05 + 0.05 * m.rnd()) * a.S, pull: 8 * a.S, life: 0.95, from: 0.8, to: 0.4, floor: a.thing.y }); } }
gag('休火山', {
  props: [Q.crater], her: 'shy',
  cues: [[0.10, 'grow', { gain: 0.5, pitch: -9 }], [0.42, 'snore'], [1.70, 'pof', { gain: 0.4 }]],
  fx: [[0.60, (a, m) => ringUp(a, m, 0)], [0.75, (a) => a.sign('休', 0.30, 0.55, { size: 0.28, up: 0.4, right: 0.16, life: 1.2 })], [0.95, (a, m) => ringUp(a, m, 1)], [1.30, (a, m) => ringUp(a, m, 2)]],
  act(a, t) { const k = pop(t, 0.10, 0.8) * (1 - ramp(t, 1.70, 1.90)), w = (a.W / a.S) * 0.80, b = 0.5 - 0.5 * Math.cos(line(t, 0.4, 1.7) * 12.6); a.size(w, k * (0.78 + 0.08 * b), w).top(0, 0, -0.18, 0, k && 1); a.soft.squash(0.12 * k + 0.05 * b); a.soft.lean = 0.12 * k; const f = a.face; here(a, t); f.heavy = 0.8 * ramp(t, 0.1, 0.36); f.eyes(t > 0.36 && t < 1.74 ? 0 : 1); f.mouth = 'smile'; f.mw = 0.6; f.roll = 0.1 * k; f.blush = 0.5 * k; },
});
function ringUp(a: Act, m: Parameters<NonNullable<ActDef['fx']>[number][1]>[1], i: number): void { const p = a.above(0.36 + i * 0.02); m.mark('ring', p[0], p[1], p[2], 0.05 * i, 0.55 * a.S, 0, { size: (0.20 - 0.035 * i) * a.S, stretch: 0.42, life: 1.1, alpha: 0.75, color: m.ink(p), from: 0.4 }); }
void dice; void toss;
