/** The lost property office (III-c): the things one counts with. Whatever gets the sign is, for two seconds, what it is counted as. */
import { bump, fall, gone, hit, hold, mix, pop, ramp, shake, show, toss, wave } from '../curves';
import type { Prop, PropUse } from '../cast';
import * as P from '../props';
import * as Q from '../props2';
import * as R from '../props3';
import * as V from '../props6';
import { gag } from '../registry';
import { asleep, bliss, here, startled } from './_';

const PI = Math.PI;
const front = (p: Prop): PropUse => ({ p, front: true }), free = (p: Prop): PropUse => ({ p, free: true });
const wheel: Prop = (g) => { g.cyl(0.17, 0.17, 0.09, { sides: 14, color: '#3a3843', kind: 'metal' }).rotX(PI / 2).move(0, 0, -0.045); g.cyl(0.10, 0.10, 0.11, { sides: 10, color: '#d9a93f', kind: 'metal' }).rotX(PI / 2).move(0, 0, -0.055); g.box(0.29, 0.03, 0.12, { color: '#b5792f', kind: 'metal' }).move(0, -0.015, 0); };
const ear: Prop = (g) => { g.ico(0.30, 2, { color: '#97a0b4', kind: 'skin' }).scale(0.78, 1.05, 0.16); g.ico(0.21, 2, { color: '#d8a8ae', kind: 'skin' }).scale(0.72, 1.05, 0.12).move(0, -0.01, 0.045); };
const trunk: Prop = (g) => { g.tube([[0, 0, 0], [0, -0.16, 0.10], [0.01, -0.34, 0.13], [0.05, -0.48, 0.14], [0.16, -0.55, 0.15], [0.24, -0.50, 0.15]], (t) => 0.095 - 0.045 * t, { sides: 9, color: '#97a0b4', kind: 'skin' }); };

gag('枚', {
  her: 'surprise',
  cues: [[0.28, 'thud', { pitch: 3 }], [0.62, 'flutter', { gain: 0.4 }], [1.02, 'flutter', { gain: 0.4, pitch: 3 }], [1.56, 'boing', { gain: 0.7, pitch: 4 }]],
  fx: [[0.28, (a, m) => { m.dust(a.ground(-0.6, 0.3), 'ground', { size: 0.26 * a.S, n: 3 }); m.dust(a.ground(0.6, 0.3), 'ground', { size: 0.26 * a.S, n: 3 }); }]],
  act(a, t) {
    // One, and flat. It does not see what is so special about that; now and then a ripple goes through it.
    const k = fall(t, 0.16, 0.28) * (1 - pop(t, 1.54, 1.1)), s = a.soft; s.su = mix(1, 0.20, k) * (1 + 0.14 * bump(t, 0, 0.16)); s.sr = mix(1, 1.42, k); s.sn = mix(1, 1.25, k); s.wave = 0.030 * a.S * k * hold(t, 0.5, 0.7, 1.4, 1.5); s.phase = t * 9; s.y = 0.05 * a.S * bump(t, 1.54, 1.76);
    const f = a.face; here(a, t); f.mouth = 'flat'; f.mw = 1.2; f.heavy = 0.5 * hold(t, 0.4, 0.5, 1.4, 1.5); f.lx = 0.9 * (hold(t, 0.66, 0.74, 0.96, 1.02) - hold(t, 1.08, 1.16, 1.36, 1.42)); f.blink(t, 0.56); startled(a, t, 0.26, 0.42);
  },
});
gag('杯', {
  props: [front(V.mug), free(P.drop), free(P.drop)], her: 'delight',
  cues: [[0.20, 'pon', { pitch: -3 }], [0.46, 'plip'], [0.98, 'plip', { gain: 0.6, pitch: 4 }], [1.22, 'plip', { gain: 0.6, pitch: 7 }], [1.66, 'pof', { gain: 0.5 }]],
  fx: [[0.62, (a, m) => m.smoke(a.above(0.05), { size: 0.26 * a.S, n: 2 })], [1.10, (a, m) => m.smoke(a.above(0.05, 0.1), { size: 0.26 * a.S, n: 2 })]],
  act(a, t) {
    // A cup of it. It is warm in there, it is full to the brim, and when it sighs, some of it runs over.
    const k = show(t, 0.16, 1.68), sink = ramp(t, 0.30, 0.48) * (1 - ramp(t, 1.60, 1.72)), s = a.soft, sigh = bump(t, 0.86, 1.30), w = a.W / a.S; s.sr = mix(1, 0.72, sink) + 0.03 * sigh; s.sn = s.sr; s.su = mix(1, 0.92, sink) + 0.03 * wave(t, 1.6) * sink; s.y = 0.12 * a.S * toss(t, 0.14, 0.40) + 0.05 * a.S * sink; s.squash(hit(t, 0.44, 0.10) + hit(t, 1.70, 0.12));
    a.size(Math.max(3.0, w * 3.7) * k, 2.2 * k).foot(0, 0.02, 0.27 * k, 0.16, k && 1); for (let i = 0; i < 2; i++) { const b = 0.98 + i * 0.24, d = i ? 1 : -1, u = fall(t, b, b + 0.30); if (t > b && u < 1) a.foot(1 + i, d * Math.max(0.36, w * 0.45), 0.52 - 0.46 * u, 0.42, 0.34 * (1 - ramp(u, 0.85, 1))); }
    const f = a.face; here(a, t); f.y += 0.20 * a.S * sink; f.mouth = t < 0.46 ? 'oh' : 'smile'; f.blush = 0.9 * sink; bliss(a, t, 0.60, 1.58); f.brows = t < 0.46 ? 1 : 0; f.up = 0.6;
  },
});
gag('匹', {
  props: [R.catEar(-1), R.catEar(1), free(V.catTail), front(R.whiskers)], her: 'delight',
  cues: [[0.16, 'boing', { pitch: 9 }], [0.52, 'pon', { pitch: 7, gain: 0.6 }], [0.76, 'pon', { pitch: 9, gain: 0.6 }], [1.00, 'pon', { pitch: 7, gain: 0.6 }], [1.34, 'purr', { gain: 0.5 }], [1.66, 'pof', { gain: 0.5 }]],
  fx: [[0.18, (a, m) => m.puff(a.belly(0.4), { size: 0.4 * a.S, n: 7, quiet: true })]],
  act(a, t) {
    // One small animal: three hops to one side, a look at who is watching, and it curls up.
    const on = pop(t, 0.14, 1.1) * (1 - ramp(t, 1.64, 1.74)), k = 1 - 0.40 * on, s = a.soft, d = -a.near; let j = 0; for (let i = 0; i < 3; i++) j += toss(t, 0.46 + i * 0.24, 0.66 + i * 0.24); const go = 0.42 * d * ramp(t, 0.46, 1.16) * (1 - ramp(t, 1.60, 1.76)); s.sr = s.su = s.sn = k; s.squash(-0.10 * j + 0.16 * hold(t, 1.24, 1.40, 1.6, 1.7)); s.x = go * a.S; s.y = 0.16 * a.S * j;
    const w = (a.W * 0.5) / a.S, p = on * gone(t, 1.74, 0.08); for (let i = 0; i < 2; i++) { const e = i ? 1 : -1; a.top(i, e * w * 0.55, -0.10, 0.05, p * 0.95, -e * 0.16 - e * 0.25 * bump(t, 1.14 + i * 0.05, 1.28 + i * 0.05)); } a.foot(2, go - d * w * 0.5, 0.04 + 0.16 * j, -0.08, p * 0.5, 0.25 * wave(t, 1.6), d > 0 ? PI : 0); a.on(3, 0, -0.24, p * 0.95);
    const f = a.face; here(a, t); f.wide = 1.2; f.lx = 1.1 * a.near * hold(t, 1.12, 1.18, 1.34, 1.40); f.mouth = 'smile'; f.mw = 0.8; bliss(a, t, 1.40, 1.66);
  },
});
gag('傘', {
  props: [free(R.umbrella), free(R.umbrella)], her: 'grab',
  cues: [[0.12, 'pof'], [0.40, 'flutter', { gain: 0.6 }], [0.46, 'whoosh', { gain: 0.6 }], [1.24, 'pof', { pitch: 5 }], [1.30, 'whoosh', { pitch: -4, gain: 0.6 }], [1.52, 'thud']],
  fx: [[1.52, (a, m) => { m.dust(a.ground(-0.4, 0.3), 'ground', { size: 0.28 * a.S, n: 3 }); m.dust(a.ground(0.4, 0.3), 'ground', { size: 0.28 * a.S, n: 3 }); }]],
  act(a, t) {
    // An umbrella opens, the wind comes, and it is on its way home. Then the umbrella turns inside out.
    const up = ramp(t, 0.42, 1.0) * (1 - fall(t, 1.30, 1.52)), sway = 0.16 * wave(t, 1.3) * up, s = a.soft; s.y = 0.62 * a.S * up; s.x = 0.10 * a.S * wave(t, 0.8) * up; s.lean = sway * 0.7; s.squash(-0.10 * up + hit(t, 1.52, 0.24)); const x = s.x / a.S, y = s.y / a.S, o = pop(t, 0.10, 1.1), flip = t > 1.24;
    if (!flip) a.size(0.3 + 0.7 * Math.min(1.1, o), 1).top(0, x + 0.12, y - 0.10 + 0.02 * wave(t, 6) * up, 0.05, Math.min(1, o * 1.4) * 1.18, sway - 0.10); else a.size(0.72 + 0.2 * wave(t, 7) * (1 - ramp(t, 1.4, 1.6)), -0.8).top(1, x + 0.12, y + 0.62, 0.05, 1.1 * gone(t, 1.80, 0.12), 0.1 + 0.8 * ramp(t, 1.5, 1.8));
    const f = a.face; here(a, t); f.mouth = t < 0.42 ? 'oh' : t < 1.24 ? 'big' : t < 1.52 ? 'wavy' : 'flat'; f.mw = f.mouth === 'big' ? 0.7 : 1; f.mh = 0.5; if (t > 0.62 && t < 1.22) bliss(a, t, 0.62, 1.22); f.ly = 1.1 * hold(t, 1.24, 1.27, 1.40, 1.46); startled(a, t, 1.24, 1.52);
  },
});
gag('台', {
  props: [free(wheel), free(wheel), free(V.windKey), { p: V.antenna }], her: 'surprise',
  cues: [[0.16, 'clank'], [0.30, 'whirr', { gain: 0.7 }], [0.52, 'tick'], [0.70, 'tick', { pitch: 2 }], [0.88, 'tick'], [1.06, 'tick', { pitch: 2 }], [1.40, 'clank', { pitch: -4 }], [1.54, 'pof', { gain: 0.6 }]],
  fx: [[0.60, (a, m) => m.smoke(a.above(0.3), { size: 0.22 * a.S, n: 2 })], [1.54, (a, m) => m.smoke(a.above(0.2), { size: 0.34 * a.S, n: 4 })]],
  act(a, t) {
    // A machine: wheels, a key in its side, and it hums. It drives there and back. Then somebody would have to wind it up.
    const on = show(t, 0.12, 1.74), run = hold(t, 0.40, 0.52, 1.24, 1.42), d = -a.near, x = 0.55 * d * (ramp(t, 0.42, 0.86) - ramp(t, 0.92, 1.38)), s = a.soft, up = 0.17 * Math.min(1, pop(t, 0.12)) * (1 - ramp(t, 1.62, 1.74)); s.x = x * a.S; s.y = (up + 0.012 * shake(t, 13) * run) * a.S; s.lean = -0.16 * d * (bump(t, 0.42, 0.66) - bump(t, 0.90, 1.16)) + 0.012 * shake(t, 17) * run; s.squash(hit(t, 1.42, 0.10));
    const w = (a.W * 0.36) / a.S; for (let i = 0; i < 2; i++) a.foot(i, x + (i ? w : -w), 0.17, 0.32, on, -x * 5.9); a.side(2, -d, -d * x, 0.5, on * 1.05, 0, d > 0 ? PI : 0, Math.min(t, 1.42) * 7); a.top(3, -0.02, -0.03, 0, on * 0.85, 0.35 * wave(t, 4) * run + 0.7 * ramp(t, 1.42, 1.6));
    const f = a.face; here(a, t); f.mouth = 'flat'; f.mw = 1.1; f.lx = 0.8 * d * (hold(t, 0.42, 0.48, 0.86, 0.90) - hold(t, 0.92, 0.98, 1.36, 1.4)); f.wide = 1 + 0.10 * run; f.dot = 1 - 0.25 * run; if (t > 1.44) asleep(a, t, 1.44, 1.78);
  },
});
gag('冊', {
  props: [front(Q.book), front(Q.page), front(Q.page), front(Q.page)], her: 'read',
  cues: [[0.22, 'page'], [0.62, 'page', { pitch: 2 }], [0.86, 'page', { pitch: 4 }], [1.10, 'page', { pitch: 6 }], [1.56, 'clap', { gain: 0.7 }]],
  fx: [[1.56, (a, m) => m.puff(a.belly(0.6), { size: 0.34 * a.S, n: 6, quiet: true })]],
  act(a, t) {
    // It opens in the middle and has pages. It reads itself, turns over three times, and does not like how it ends.
    const o = pop(t, 0.18, 0.8) * (1 - fall(t, 1.46, 1.56)), s = a.soft; s.split = 0.13 * a.S * o; s.sr = 1 + 0.05 * o; s.squash(0.10 * bump(t, 0, 0.2) + hit(t, 1.56, 0.20)); if (o > 0.03) { const h = Math.min(1.3, (a.H * 0.62) / a.S), z = 0.20; a.size(Math.max(1, (a.W * 0.75) / a.S) * o, 1, h * 1.5).mid(0, 0, 0.02, z, 1.05 * Math.min(1, o * 1.5), 0, 0, 1.12); for (let i = 0; i < 3; i++) { const u = ramp(t, 0.58 + i * 0.24, 0.80 + i * 0.24); if (u > 0 && u < 1) a.size(1.05, 1, h * 1.4).mid(1 + i, 0, 0.06, z + 0.08, 1, PI * u, 0, 1.12); } }
    const f = a.face; here(a, t); f.y = Math.min(a.H * 0.95, f.y + 0.34 * a.S * o); f.s *= mix(1, 0.72, Math.min(1, o)); f.ly = -1.1 * hold(t, 0.28, 0.36, 1.36, 1.42); f.lx = 0.9 * wave(t, 1.6) * hold(t, 0.4, 0.5, 1.2, 1.3); f.mouth = t < 0.9 ? 'smile' : t < 1.34 ? 'oh' : 'frown'; f.mw = 0.8; f.mh = 0.6; f.brows = 1; f.up = 0.5 * hold(t, 0.9, 1.0, 1.3, 1.36); f.frown = 0.8 * ramp(t, 1.34, 1.42);
  },
});
gag('頭', {
  props: [ear, ear, front(trunk), free(R.butterfly), free(R.butterWing), free(R.butterWing)], her: 'shy',
  cues: [[0.16, 'boing', { pitch: -9 }], [0.42, 'drum', { gain: 0.6 }], [0.70, 'drum', { gain: 0.6, pitch: -2 }], [0.84, 'flutter', { gain: 0.3, pitch: 7 }], [1.18, 'rin', { gain: 0.35, pitch: 9 }], [1.70, 'pof', { gain: 0.5 }]],
  fx: [[0.42, (a, m) => { m.dust(a.ground(-0.6, 0.3), 'ground', { size: 0.34 * a.S, n: 4 }); m.dust(a.ground(0.6, 0.3), 'ground', { size: 0.34 * a.S, n: 4 }); }]],
  act(a, t) {
    // Something enormous. And a butterfly, which is counted exactly like it, sits down on it. It holds its breath.
    const on = pop(t, 0.14, 0.8) * (1 - ramp(t, 1.62, 1.80)), k = 1 + 0.34 * on, stomp = 0.09 * wave(t, 1.8) * hold(t, 0.34, 0.42, 0.88, 1.0), still = hold(t, 1.10, 1.2, 1.56, 1.6), s = a.soft; s.sr = s.su = s.sn = k; s.lean = stomp; s.squash(hit(t, 0.42, 0.08) + hit(t, 0.70, 0.08) - 0.05 * still);
    const w = (a.W * 0.5) / a.S, top = (a.H / a.S) * (s.su - 1), p = on * gone(t, 1.82, 0.1), fan = 0.30 * wave(t, 1.8) * (1 - still); for (let i = 0; i < 2; i++) { const e = i ? 1 : -1; a.size(1, 1.12).top(i, e * (w * 0.92 + 0.02), -0.40, -0.02, p * 0.95, e * 0.16, e * (0.35 + fan)); } a.on(2, 0, -0.16, p * 0.92, 0.10 * wave(t, 1.3) * (1 - still));
    const fl = ramp(t, 0.72, 1.16), bx = mix(1.25, 0.10, fl), by = top + mix(0.95, 0.10, fl) + 0.10 * Math.sin(t * 9) * (1 - fl), go = ramp(t, 1.56, 1.92), q = 1.1 * pop(t, 0.70) * (1 - ramp(t, 1.80, 1.94)), wing = still > 0.5 ? 0.9 + 0.25 * wave(t, 1.4) : 0.25 + 0.95 * Math.abs(Math.sin(t * 30)); a.top(3, bx - 1.1 * go, by + 0.8 * go, 0.2, q); a.top(4, bx - 1.1 * go, by + 0.8 * go, 0.2, q, 0, wing); a.top(5, bx - 1.1 * go, by + 0.8 * go, 0.2, q, 0, PI - wing);
    const f = a.face; here(a, t); f.ly = 1.3 * hold(t, 0.80, 0.90, 1.56, 1.6); f.lx = 0.9 * hold(t, 0.72, 0.80, 0.98, 1.1); f.mouth = t < 1.1 ? '' : 'oh'; f.mw = f.mh = 0.5; f.wide = 1 + 0.15 * still; f.brows = 1; f.up = 0.7 * still; f.blush = 0.7 * still;
  },
});
