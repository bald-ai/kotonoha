/** The gate's gold, and Act II: up and down, islands, bridges, paper, every kind of rain, morning and night, garden and birds. */
import { bump, dice, fall, gone, hit, hold, line, mix, plop, pop, ramp, shake, show, toss, wave } from '../curves';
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

// ───────────────────────────────────────────── gold
gag('金', {
  props: Array.from({ length: 9 }, () => front(T.goldLeaf)),
  cues: [[0.14, 'flutter', { gain: 0.5, pitch: 5 }], [0.42, 'coin', { gain: 0.5 }], [0.66, 'sparkle', { gain: 0.6 }], [0.98, 'sneeze', { pitch: 2 }]],
  fx: [[0.70, (a, m) => m.sparkle(a.belly(0.6), { size: 0.7 * a.S, n: 7, quiet: true })], [1.50, (a, m) => { m.gold(a.belly(0.55), { size: 0.75 * a.S, n: 16, quiet: true, floor: a.thing.y }); m.rays(a.belly(0.4), { size: 0.6 * a.S, n: 10 }); }]],
  act(a, t) {
    // Gilded, square by square, as gilders do. It holds its breath, because gold leaf hates breath. It cannot hold it for ever.
    const w = a.W / a.S, h = a.H / a.S; for (let i = 0; i < 9; i++) { const c = i % 3, r = Math.floor(i / 3), at = 0.12 + ((i * 5) % 9) * 0.05, k = pop(t, at, 1.3), in0 = 1 - ramp(t, at, at + 0.13), out = ramp(t, 1.50, 1.92), s = 0.40 * Math.min(1.1, Math.max(w * 0.95, h * 0.9)), dx = (c - 1), dy = (r - 1), q = 1.7 * out; a.foot(i, dx * 0.30 * w + dx * q * 0.9 + 0.5 * in0 * (dice(i) - 0.5) + 0.2 * Math.sin(out * 9 + i) * out, h * (0.46 + dy * 0.29) + in0 * 0.9 + (0.45 + 0.3 * dy) * q - 1.5 * out * out, -0.02 + 0.004 * i, k * s * (1 - ramp(t, 1.72, 1.92)), 0.14 * (dice(i, 2) - 0.5) + out * 4 * (dice(i, 3) - 0.5), in0 * 3 + out * (6 + i), out * 2); }
    const s = a.soft, br = hold(t, 0.9, 1.44, 1.48, 1.5); s.squash(-0.08 * hold(t, 0.4, 0.55, 0.9, 1) - 0.10 * br + hit(t, 1.50, 0.22)); s.belly = 0.16 * br; s.lean = 0.02 * shake(t, 9) * br;
    const f = a.face; here(a, t); f.mouth = t < 0.4 ? 'oh' : t < 0.92 ? 'smile' : t < 1.49 ? 'flat' : t < 1.62 ? 'big' : 'flat'; f.mw = 1.15; if (t > 1.49) f.mh = f.mw = 0.7; f.heavy = 0.55 * hold(t, 0.46, 0.56, 0.9, 1.0); f.brows = 1; f.up = 0.7 * hold(t, 0.44, 0.54, 1.45, 1.5); f.lx = 0.6 * wave(t, 2.2) * hold(t, 0.12, 0.2, 0.4, 0.46); f.blush = br; bliss(a, t, 0.60, 0.88); if (t > 1.02 && t < 1.40) { f.l = f.r = 0.42; f.ly = 0.6; } ouch(a, t, 1.40, 1.66); if (t > 1.66) f.ly = -1;
  },
});

// ───────────────────────────────────────────── up, down
gag('上', {
  cues: [[0.10, 'rise', { gain: 0.5 }], [1.02, 'pon', { pitch: 11, gain: 0.5 }], [1.32, 'whoosh', { gain: 0.6, pitch: -3 }], [1.50, 'thud', { pitch: -1 }]],
  fx: [[1.50, (a, m) => { m.rays(a.ground(0, 0.4), { size: 0.85 * a.S, spread: 2.9, n: 9 }); for (const x of [-0.5, 0.5]) m.dust(a.ground(x, 0.3), 'ground', { size: 0.32 * a.S, n: 4 }); }]],
  act(a, t) {
    // Rises like a balloon, very content. Then it looks down. That was a mistake.
    const up = ramp(t, 0.08, 0.98) * (1 - fall(t, 1.32, 1.50)), s = a.soft; s.y = a.S * (1.05 * up + 0.03 * wave(t, 1.3) * up); s.lean = 0.07 * wave(t, 0.9) * up; s.squash(0.10 * bump(t, 0, 0.14) - 0.22 * hold(t, 1.33, 1.40, 1.48, 1.50) + hit(t, 1.50, 0.34, 3.4, 6));
    const f = a.face; here(a, t); bliss(a, t, 0.22, 0.92); f.mouth = t < 0.98 ? 'smile' : t < 1.32 ? 'wavy' : t < 1.5 ? 'big' : 'flat'; f.mw = f.mh = t > 1.3 && t < 1.5 ? 0.7 : 1; f.ly = -1.2 * hold(t, 0.98, 1.03, 1.14, 1.18) + 1.1 * hold(t, 1.32, 1.36, 1.48, 1.5); startled(a, t, 0.98, 1.50); f.sweat = hold(t, 1.04, 1.12, 1.4, 1.5); f.sweatY = 0.1; f.blush = 0.8 * hold(t, 0.2, 0.3, 0.92, 0.98); ouch(a, t, 1.49, 1.72);
  },
});
gag('下', {
  props: [free(Q.soil)],
  cues: [[0.12, 'sink', { gain: 0.6 }], [0.60, 'thud', { gain: 0.3, pitch: 7 }], [1.34, 'pon', { pitch: -2 }], [1.60, 'thud', { gain: 0.6 }]],
  fx: [[1.34, (a, m) => { m.puff(a.ground(0, 0.4), { size: 0.4 * a.S, n: 7, quiet: true, color: '#c99a63' }); }], [1.60, (a, m) => { for (const x of [-0.45, 0.45]) m.dust(a.ground(x, 0.3), 'ground', { size: 0.3 * a.S, n: 3 }); }]],
  act(a, t) {
    // Down it goes, as if the ground were soup. It looks left. It looks right. It holds its breath and comes out with a pop.
    const dn = ramp(t, 0.10, 0.60) * (1 - ramp(t, 1.32, 1.40)), s = a.soft; s.y = a.H * -0.56 * dn + 0.42 * a.S * toss(t, 1.34, 1.60); s.squash(0.05 * dn - 0.24 * hold(t, 1.33, 1.38, 1.5, 1.6) + hit(t, 1.60, 0.20)); const w = a.W / a.S, k = hold(t, 0.14, 0.4, 1.6, 1.9); a.size(w * 0.95, 0.60 * k, w * 0.85).foot(0, 0, -0.10, -0.12 * w, k && 1);
    const f = a.face; here(a, t); f.y += a.H * 0.20 * dn; f.ly = -1 * hold(t, 0.1, 0.2, 0.4, 0.5) + 0.5 * hold(t, 1.34, 1.4, 1.5, 1.6); f.lx = -hold(t, 0.70, 0.75, 0.90, 0.94) + hold(t, 0.94, 0.99, 1.14, 1.18); f.mouth = t < 0.36 ? 'oh' : t < 1.34 ? '' : t < 1.6 ? 'oh' : 'smile'; f.brows = 1; f.up = 0.5 * dn; f.blink(t, 0.58); if (t > 1.20 && t < 1.33) ouch(a, t, 1.2, 1.33); f.blush = hold(t, 1.2, 1.3, 1.6, 1.8);
  },
});

// ───────────────────────────────────────────── the river
gag('島', {
  props: [free(R.sea), P.pine, free(R.fishy), front(T.sunglasses)],
  cues: [[0.14, 'splash', { gain: 0.6 }], [0.36, 'pon', { pitch: 4 }], [0.60, 'plip', { gain: 0.8 }], [1.22, 'plip', { pitch: -4 }], [1.66, 'sink', { gain: 0.5, pitch: 7 }]],
  fx: [[0.60, (a, m) => m.water(a.ground(-0.8, 0.55), { size: 0.26 * a.S, n: 6, quiet: true, floor: a.thing.y })], [1.22, (a, m) => m.water(a.ground(0.8, 0.55), { size: 0.3 * a.S, n: 7, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // A sea of its own, a pine of its own. It has never been so far from everybody.
    const w = Math.max(1.3, a.W / a.S * 1.25), k = pop(t, 0.12, 0.9) * (1 - ramp(t, 1.64, 1.88)); a.size(w * k, 1, w * k * 0.8).foot(0, 0, 0.01, 0.05, k > 0.01 ? 1 : 0); a.top(1, -0.05, -0.08, 0, 0.72 * show(t, 0.34, 1.80), 0.05 * wave(t, 0.8)); const u = line(t, 0.60, 1.22); if (u > 0 && u < 1) a.foot(2, mix(-0.8, 0.8, u), 0.05 + 0.75 * toss(u, 0, 1), 0.60, 1.15, mix(1.0, -1.0, u), 0);
    a.soft.y = 0.02 * a.S * wave(t, 0.9) * k; a.soft.lean = 0.05 * wave(t, 0.9, 0.2) * k; a.soft.squash(hit(t, 0.14, 0.10)); const g = pop(t, 0.50) * (1 - ramp(t, 1.70, 1.80)); if (g > 0.01) a.on(3, 0, 0.02 + 0.5 * (1 - Math.min(1, g)), 1.12, 0.03 * wave(t, 0.9));
    const f = a.face; here(a, t); f.mouth = t < 0.3 ? 'oh' : t < 1.68 ? 'smile' : 'flat'; f.mw = 1.1; f.brows = 1; f.up = 0.2 + 0.4 * hold(t, 0.72, 0.8, 1.1, 1.2); f.blush = hold(t, 0.5, 0.7, 1.6, 1.7); if (t > 1.72) f.ly = -1;
  },
});
gag('橋', {
  props: [R.bridge, free(R.frog)],
  cues: [[0.30, 'pon', { pitch: -3 }], [0.56, 'step', { on: 'wood', pitch: 5 }], [0.76, 'step', { on: 'wood', pitch: 6 }], [0.98, 'say', { who: 'frog' }], [1.24, 'step', { on: 'wood', pitch: 5 }], [1.44, 'step', { on: 'wood', pitch: 6 }], [1.82, 'pof', { gain: 0.5 }]],
  fx: [[1.82, (a, m) => m.puff(a.above(0.15), { size: 0.4 * a.S, n: 7, quiet: true })]],
  act(a, t) {
    // Somebody has been waiting for exactly this bridge.
    const y0 = -0.27, k = pop(t, 0.12) * gone(t, 1.82, 0.08); a.top(0, 0, y0 + plop(t, 0.12, 0.30, 0.12) * 1.1, 0, k * 1.0); a.soft.squash(hit(t, 0.30, 0.16) + hit(t, 0.56, 0.02) + hit(t, 0.76, 0.02) + hit(t, 1.24, 0.02));
    // four hops: up, up, a word, down, down
    const H: readonly (readonly [number, number, number])[] = [[0.40, -1.15, -0.50], [0.60, -0.50, 0], [1.08, 0, 0.50], [1.28, 0.50, 1.2]]; let x = -1.15, j = 0; for (const [s, p, q] of H) { if (t >= s) { const u = Math.min(1, (t - s) / 0.16); x = mix(p, q, u); j = toss(u, 0, 1); } } const deck = (q: number) => (Math.abs(q) < 0.72 ? 0.36 * (1 - (q / 0.72) ** 2) : 0) , at = Math.abs(x) > 0.75 ? -fall(Math.abs(x), 0.75, 1.3) * 0.9 : 0; const on = pop(t, 0.38) * gone(t, 1.52, 0.08); a.size(1 - 0.12 * j, 1 + 0.2 * j).top(1, x, y0 + deck(x) + 0.13 + 0.26 * j + at, 0.03, on * 1.25, 0, t > 0.8 && t < 1.08 ? 0 : 0.9);
    const f = a.face; here(a, t); f.ly = 1.1; f.lx = Math.max(-1, Math.min(1, x * 1.2)); f.mouth = t < 0.36 ? 'oh' : 'smile'; f.mw = 0.8; ouch(a, t, 0.29, 0.38); f.brows = 1; f.up = 0.5 * hold(t, 0.36, 0.5, 1.4, 1.5); if (t > 1.6) { f.ly = 0; f.lx = 1; f.mouth = 'flat'; }
  },
});
gag('紙', {
  cues: [[0.12, 'page'], [0.30, 'flutter', { gain: 0.7 }], [0.86, 'flutter', { gain: 0.5, pitch: 3 }], [1.30, 'fold', { gain: 0.8 }], [1.58, 'pon', { pitch: 2 }]],
  fx: [[1.60, (a, m) => m.puff(a.belly(0.5), { size: 0.55 * a.S, n: 8, quiet: true })]],
  act(a, t) {
    // All of it is still there. It is just very thin now, and there is a draught.
    const thin = ramp(t, 0.10, 0.16) * (1 - ramp(t, 1.56, 1.62)), fly = hold(t, 0.22, 0.45, 0.95, 1.30), turn = ramp(t, 0.34, 1.10) * PI * 2, s = a.soft, c = Math.cos(turn); s.sn = mix(1, 0.06, thin); s.sr = mix(1, Math.max(0.07, Math.abs(c)), thin * (turn > 0.01 ? 1 : 0)) * (1 + 0.10 * thin); s.wave = 0.055 * a.S * thin * (0.35 + fly); s.phase = t * 9; s.y = a.S * 0.55 * fly; s.x = a.S * 0.30 * Math.sin(t * 5.4) * fly; s.lean = 0.45 * Math.cos(t * 5.4) * fly; const lie = hold(t, 1.22, 1.32, 1.54, 1.58); s.su *= 1 - 0.86 * lie; s.sn = mix(s.sn, 0.7, lie); s.squash(hit(t, 1.60, -0.16));
    const f = a.face; here(a, t); f.mouth = t < 0.2 ? 'oh' : t < 1.2 ? 'wavy' : t < 1.6 ? 'flat' : 'oh'; startled(a, t, 0.12, 0.5); f.lx = 0.9 * Math.sin(t * 5.4) * fly; ouch(a, t, 1.24, 1.58); f.blush = ramp(t, 1.62, 1.7);
  },
});
const plucks = Array.from({ length: 8 }, (_, i) => 0.66 + i * 0.105);
gag('花', {
  props: Array.from({ length: 8 }, (_, i) => front(T.petal(i % 2 ? '#f3b9c4' : '#f8d3d8'))),
  cues: [[0.12, 'pon', { pitch: 5 }], [0.2, 'leaf', { gain: 0.5 }], ...plucks.slice(0, 7).map((s, i) => [s, 'tick', { pitch: i % 2 ? -2 : 4, gain: 0.6 }] as const), [plucks[7], 'sparkle', { gain: 0.7 }]],
  fx: [[plucks[7] + 0.02, (a, m) => { m.sparkle(a.at(0, a.eyes, a.thing.front + 0.2), { size: 0.8 * a.S, n: 7, quiet: true }); m.petals(a.at(0, a.eyes + 0.2 * a.S, 0), { size: 0.5 * a.S, n: 8, floor: a.thing.y }); }]],
  act(a, t) {
    // A flower. So of course somebody has to ask it: loves me, loves me not …
    let n = 0; for (let i = 0; i < 8; i++) { const at = plucks[(i * 3) % 8], k = pop(t, 0.12 + i * 0.022), u = i * 3 % 8 === 7 ? ramp(t, 1.72, 1.9) : line(t, at, at + 0.5), th = -i * PI / 4 + 0.06 * wave(t, 0.8); if (u < 1) a.on(i, u * Math.sin(-th) * 1.0 + 0.12 * Math.sin(u * 9) * u, u * Math.cos(th) * 0.5 - 1.5 * u * u, k * 1.04 * (1 - 0.6 * u), th + u * 3.4, u * 5, 0, -0.03); } for (const s of plucks) if (t >= s) n++;
    a.soft.squash(hit(t, 0.12, 0.10)); if (n) a.soft.lean = 0.10 * (n % 2 ? 1 : -1) * Math.max(0, 1 - (t - plucks[n - 1]) * 7); const f = a.face; here(a, t); f.mouth = n === 0 ? 'smile' : n === 8 ? 'smile' : n % 2 ? 'smile' : 'frown'; f.mw = n === 8 ? 1.3 : 0.9; f.brows = 1; f.frown = n && n < 8 && n % 2 === 0 ? -0.9 : 0; f.up = n % 2 ? 0.5 : 0; f.blush = 0.35 * hold(t, 0.14, 0.2, 0.6, 0.7) + (n === 8 ? 1 : 0); f.lx = n && n < 8 ? (n % 2 ? 0.7 : -0.7) : 0; bliss(a, t, 0.3, 0.56); if (n === 8) bliss(a, t, plucks[7], 1.88);
  },
});

// ───────────────────────────────────────────── five kinds of rain
const drizzle = (from: number, to: number, x = 0.42, y = 0.62) => Array.from({ length: Math.round((to - from) / 0.055) }, (_, i) => [from + i * 0.055, (a: Act, m: Magic) => { for (let k = 0; k < 2; k++) { const p = a.at((m.rnd() - 0.5) * 2 * x * a.S, a.H + y * a.S, (m.rnd() - 0.3) * 0.5 * a.S); m.mark('streak', p[0], p[1], p[2], 0, -4.6 * a.S, 0, { size: 0.13 * a.S, stretch: 1, lie: 'flight', life: (y + 0.10) / 4.6, color: '#54789c', from: 1, alpha: 0.85 }); if (m.rnd() > 0.55) m.bit(true, p[0], a.thing.y + a.H * 0.95, p[2], (m.rnd() - 0.5) * 1.6 * a.S, 1.5 * a.S, 0.4, { color: '#bfe0ea', kind: 'matte', size: 0.03 * a.S, pull: 9, life: 0.35, from: 1, to: 0.4 }, 0.12); } }] as const);
gag('雨', {
  props: [P.darkCloud, R.umbrella], her: 'shiver',
  cues: [[0.14, 'pof', { gain: 0.5, pitch: -4 }], [0.34, 'splash', { gain: 0.4, pitch: 4 }], [0.70, 'splash', { gain: 0.35, pitch: 6 }], [1.06, 'pon', { pitch: 3 }], [1.12, 'unhang', { gain: 0.6 }]],
  fx: drizzle(0.30, 1.02),
  act(a, t) {
    // Its own private rain. Then it finds an umbrella. That very second it stops.
    const k = pop(t, 0.14), go = ramp(t, 1.22, 1.66); a.top(0, -1.5 * go, 0.92 + 0.02 * wave(t, 1.2) + 0.25 * go, 0, k * 1.04 * (1 - ramp(t, 1.55, 1.72)), 0.04 * wave(t, 0.8)); const u = pop(t, 1.06, 0.9) * gone(t, 1.86, 0.1); a.size(0.35 + 0.65 * u, 1).top(1, 0.16, -0.30 + 0.16 * Math.min(1, u * 2), 0.05, Math.min(1, u * 1.6) * 1.12, -0.13);
    const wet = hold(t, 0.32, 0.5, 1.05, 1.1), s = a.soft; s.squash(0.10 * wet + hit(t, 1.06, -0.08)); s.y = 0; const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.14, 0.2, 0.40, 0.46) + 1.2 * hold(t, 1.24, 1.30, 1.54, 1.58); f.lx = -0.9 * hold(t, 1.32, 1.40, 1.54, 1.58); f.heavy = 0.5 * wet + 0.5 * hold(t, 1.60, 1.66, 1.9, 2); f.mouth = t < 0.3 ? 'oh' : t < 1.06 ? 'frown' : t < 1.3 ? 'smile' : 'flat'; f.brows = 1; f.frown = -0.9 * wet; f.up = 0.4 * hold(t, 1.06, 1.12, 1.3, 1.4); if (t > 0.6 && t < 0.92) asleep(a, t, 0.6, 0.92);
  },
});
gag('雲', {
  props: [R.afro, P.cloudlet], her: 'wave',
  cues: [[0.16, 'pof', { pitch: -2 }], [0.70, 'coin', { gain: 0.3, pitch: 5 }], [1.12, 'whoosh', { gain: 0.8 }], [1.62, 'pon', { gain: 0.4, pitch: 9 }]],
  fx: [[1.14, (a, m) => { for (let i = 0; i < 4; i++) { const p = a.at(-1.1 * a.S, a.H * (0.4 + i * 0.32), 0.2); m.mark('streak', p[0], p[1], p[2], a.app.cam.right.x * 5 * a.S, 0, a.app.cam.right.z * 5 * a.S, { size: 0.15 * a.S, stretch: 3, lie: 'flight', life: 0.42, alpha: 0.6 }, i * 0.05); } }]],
  act(a, t) {
    // At last: hair. For one second it is the best-looking stone on the mountain.
    const w = Math.max(0.85, a.W / a.S), k = pop(t, 0.14, 0.9), blow = ramp(t, 1.14, 1.72), sway = 0.06 * wave(t, 1.6) * hold(t, 0.3, 0.4, 1.1, 1.2); a.size(1 + 0.06 * wave(t, 1.6), 1 - 0.05 * wave(t, 1.6)).top(0, 1.9 * blow * blow, -0.20 + 0.30 * blow + 0.10 * Math.sin(blow * 9) * blow, 0.02, k * w * 1.02 * (1 - ramp(t, 1.62, 1.78)), sway - 0.5 * blow); a.top(1, 0, -0.02, 0.05, 0.42 * show(t, 1.62, 1.80), 0.1 * wave(t, 3));
    a.soft.squash(hit(t, 0.16, 0.10)); a.soft.lean = 0.10 * hold(t, 0.4, 0.5, 0.66, 0.72) - 0.10 * hold(t, 0.72, 0.8, 1.0, 1.08) + 0.14 * hold(t, 1.14, 1.22, 1.5, 1.6); const f = a.face; here(a, t); f.heavy = 0.5 * hold(t, 0.36, 0.44, 1.08, 1.14); f.brows = 1; f.one = 0.9 * hold(t, 0.5, 0.58, 1.05, 1.12); f.mouth = t < 0.3 ? 'oh' : t < 1.14 ? 'smile' : t < 1.62 ? 'oh' : 'flat'; f.lx = 1.1 * hold(t, 1.2, 1.28, 1.58, 1.62) + 0.7 * wave(t, 1.6) * hold(t, 0.4, 0.5, 1, 1.1); f.ly = hold(t, 1.2, 1.28, 1.55, 1.62) + 1.2 * ramp(t, 1.64, 1.68); f.blush = hold(t, 0.4, 0.5, 1.1, 1.2); startled(a, t, 1.14, 1.5, 0.7);
  },
});
gag('雫', {
  props: [free(P.drop), free(P.drop)],
  cues: [[0.30, 'tick', { gain: 0.25 }], [0.62, 'tick', { gain: 0.25 }], [1.10, 'plip'], [1.62, 'plip', { pitch: 5 }]],
  fx: [[1.10, (a, m) => m.water(a.above(-0.02), { size: 0.20 * a.S, n: 6, quiet: true, floor: a.thing.y })], [1.62, (a, m) => m.water(a.at(0, a.eyes - 0.05 * a.S, a.thing.front + 0.1), { size: 0.16 * a.S, n: 5, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    // One drop. It takes its time. Both of them know what is going to happen.
    const g = ramp(t, 0.06, 0.92), d = fall(t, 0.96, 1.10), k = t < 1.10 ? 0.62 * g : 0; a.size(1 - 0.10 * g + 0.05 * wave(t, 3.2) * g, 1 + 0.14 * g - 0.05 * wave(t, 3.2) * g).top(0, 0.02, 0.92 - 0.90 * d, 0.02, k); const e = fall(t, 1.48, 1.62); if (t > 1.44 && t < 1.62) a.on(1, 0, 1.7 * (1 - e) + 0.1, 0.5 * pop(t, 1.44, 2), 0, 0, 0, 0.3);
    a.soft.squash(0.10 * hold(t, 0.4, 0.95, 1.02, 1.10) + hit(t, 1.10, 0.09) + hit(t, 1.62, 0.12)); const f = a.face; here(a, t); f.ly = t < 1.1 ? 1.3 : t < 1.44 ? 0 : 0; f.cross = 0.75 * hold(t, 0.4, 0.9, 1.05, 1.1); f.mouth = t < 1.1 ? 'wavy' : t < 1.62 ? 'smile' : 'flat'; f.mw = 0.7; f.brows = 1; f.up = 0.7 * hold(t, 0.1, 0.5, 1.06, 1.1); f.frown = -0.7 * hold(t, 0.2, 0.7, 1.06, 1.1); ouch(a, t, 1.09, 1.22); ouch(a, t, 1.61, 1.78); f.sweat = hold(t, 0.6, 0.7, 1.0, 1.08);
  },
});
gag('雷', {
  props: [R.drumRing, R.horns, { p: P.bolt, free: true }, T.shock, free(P.burst)],
  cues: [[0.12, 'pon', { pitch: -6 }], [0.24, 'pon', { pitch: -1 }], [0.44, 'drum'], [0.62, 'drum', { pitch: 3 }], [0.80, 'drum', { pitch: -2 }], [1.06, 'gate', { gain: 0.5, pitch: 4 }], [1.07, 'thud', { pitch: -6 }], [1.50, 'cough', { gain: 0.8 }]],
  fx: [[0.44, (a, m) => m.rays(a.above(0.2, -0.5), { size: 0.3 * a.S, n: 7 })], [0.62, (a, m) => m.rays(a.above(0.2, 0.5), { size: 0.3 * a.S, n: 7 })], [0.80, (a, m) => m.rays(a.above(0.45), { size: 0.4 * a.S, n: 8 })], [1.12, (a, m) => m.smoke(a.above(0.3), { size: 0.5 * a.S, n: 4 })], [1.52, (a, m) => m.puff(a.at(0, a.eyes - 0.26 * a.S, a.thing.front + 0.2), { size: 0.22 * a.S, n: 5, quiet: true, color: '#8b8790' })]],
  act(a, t) {
    // The god of thunder, with all his drums. He is not careful with them.
    const w = Math.max(0.9, a.W / a.S), dr = pop(t, 0.22) * (1 - ramp(t, 1.10, 1.24)), beat = [0.44, 0.62, 0.80], flash = t > 1.04 && t < 1.17; let b = 0; for (const s of beat) b += hit(t, s, 1, 4, 14); a.foot(0, 0, a.H / a.S * 0.62 - 0.9 * ramp(t, 1.10, 1.3), -0.42 * w, dr * w * 1.22 * (1 + 0.05 * b), 0.04 * b); a.top(1, 0, -0.10, 0, pop(t, 0.12) * gone(t, 1.12, 0.08) * 1.05); const z = fall(t, 0.98, 1.05); if (t > 0.97 && t < 1.18) a.size(1.2, 1.5).top(2, 0.02, 2.0 * (1 - z) - 0.08, 0.1, 1); if (flash) a.mid(4, 0, 0.1, -0.5, 1.7 * w, t * 9); a.top(3, 0, -0.16, 0.0, pop(t, 1.08, 1.3) * gone(t, 1.88, 0.08) * 0.92 * w);
    const zap = hold(t, 1.05, 1.07, 1.26, 1.32), s = a.soft; s.squash(-0.16 * hold(t, 0.90, 1.0, 1.03, 1.06) + 0.12 * b * 0.7 - 0.10 * zap + 0.10 * hold(t, 1.34, 1.4, 1.8, 1.9)); s.x = 0.035 * a.S * shake(t, 22) * zap; s.lean = 0.12 * (hold(t, 0.38, 0.44, 0.54, 0.58) * -1 + hold(t, 0.56, 0.62, 0.72, 0.76));
    const f = a.face; here(a, t); f.brows = 1; f.frown = 1.2 * hold(t, 0.14, 0.22, 1.02, 1.06); f.up = -0.3 * hold(t, 0.14, 0.22, 1.02, 1.06); f.mouth = t < 0.3 ? 'flat' : t < 1.04 ? 'big' : t < 1.3 ? 'wavy' : 'oh'; f.mw = 0.8; f.mh = t < 1.04 ? 0.35 + 0.5 * Math.max(0, b) : 1; if (t > 1.3) f.mw = f.mh = 0.8; f.wide = 1 + 0.35 * zap; f.dot = 1 - 0.55 * zap; f.heavy = 0.4 * hold(t, 1.34, 1.42, 1.9, 2); f.cross = 0.8 * hold(t, 1.34, 1.42, 1.72, 1.8); if (t > 1.50 && t < 1.62) ouch(a, t, 1.5, 1.62);
  },
});

// ───────────────────────────────────────────── morning, night, snow, come here
gag('朝', {
  props: [Q.nightcap, P.sun], her: 'shy',
  cues: [[0.05, 'snore', { gain: 0.6 }], [0.56, 'rin', { pitch: 7 }], [0.84, 'tick', { gain: 0.4 }], [1.22, 'whoosh', { gain: 0.5, pitch: 6 }], [1.40, 'snore', { gain: 0.7, pitch: 2 }]],
  fx: [[0.58, (a, m) => m.rays(a.above(0.32, 0.55), { size: 0.62 * a.S, n: 12, color: '#d79b2c' })]],
  act(a, t) {
    // Morning! One eye opens. Morning can wait.
    const up = pop(t, 0.42, 0.55) * (1 - ramp(t, 1.70, 1.9)), pull = ramp(t, 1.20, 1.32), w = Math.max(0.8, a.W / a.S); a.top(1, 0.62 * w, -0.30 + 0.62 * up, -0.35, 0.95 * Math.min(1, up * 2), 0.25 * t); a.size(1 + 0.12 * pull, 1).top(0, -0.03, -0.24 - 0.30 * pull * (a.person ? 0.5 : 1) + 0.05 * wave(t, 0.9), 0.02, pop(t, 0.02) * gone(t, 1.92, 0.08) * 1.18 * w, 0.18 - 0.12 * pull); const s = a.soft, br = wave(t, 1.1); const end = 1 - ramp(t, 1.84, 1.97); s.squash((0.13 + 0.035 * br - 0.10 * hold(t, 0.8, 0.88, 1.18, 1.24)) * end); s.lean = -0.10 * hold(t, 0, 0.1, 0.8, 0.9) - 0.16 * ramp(t, 1.34, 1.5) * end;
    const f = a.face; here(a, t); f.eyes(0); f.mouth = 'smile'; f.mw = 0.6; f.bubble = (t < 0.72 ? ramp(t, 0.06, 0.2) : ramp(t, 1.42, 1.54)) * (0.26 + 0.16 * br); if (t > 0.84 && t < 1.22) { f.r = 0.75; f.lx = 1; f.ly = 0.8; f.mouth = 'flat'; f.brows = 1; f.frown = 0.5; f.one = 0.4; } f.blink(t, 1.0); if (t > 1.27) f.on *= a.person ? 1 : 0.999;
  },
});
gag('夜', {
  props: [free(T.nightCloth), Q.nightcap],
  cues: [[0.16, 'whoosh', { gain: 0.7, pitch: -4 }], [0.30, 'pof', { gain: 0.6, pitch: -5 }], [0.52, 'snore'], [1.44, 'flutter', { gain: 0.8 }], [1.74, 'pon', { gain: 0.4, pitch: 9 }]],
  fx: [[0.66, (a) => a.sign('休', 0.30, 0.10, { size: 0.24, up: 0.5, right: 0.18, life: 1.0 })], [0.98, (a) => a.sign('休', 0.34, 0.08, { size: 0.30, up: 0.45, right: 0.12, life: 0.9 })]],
  act(a, t) {
    // As with a parrot: throw a cloth over it and it believes that it is night.
    const w = a.W / a.S * 1.34, h = a.H / a.S * 1.16 + 0.10, y = 2.6 * (1 - fall(t, 0.10, 0.30)), off = fall(t, 1.44, 1.72), br = wave(t, 0.95) * hold(t, 0.4, 0.55, 1.36, 1.44); if (t > 0.09 && off < 1) a.size(w * (1 + 0.03 * br + hit(t, 0.30, 0.10)), h * (1 + 0.05 * br - hit(t, 0.30, 0.16)), w * 1.06).foot(0, 0.25 * off, y + 3.2 * off, 0, 1, 0.35 * off, 0.4 * off); const under = t > 0.29 && t < 1.50; if (t > 0.5) a.top(1, 0.0, -0.22, 0.02, (under ? 0.001 : 1.12) * gone(t, 1.90, 0.08) * Math.max(0.8, a.W / a.S), 0.15);
    a.soft.squash(hit(t, 0.30, 0.12) + 0.14 * hold(t, 0.4, 0.5, 1.72, 1.8)); const f = a.face; here(a, t); f.ly = 1.2 * hold(t, 0.08, 0.14, 0.3, 0.32); f.mouth = t < 0.3 ? 'oh' : t < 1.74 ? 'smile' : 'oh'; f.mw = 0.6; if (under) f.on = 0; asleep(a, t, 0.3, 1.74); f.bubble = t > 1.5 && t < 1.74 ? 0.4 : 0; if (t > 1.74) startled(a, t, 1.74, 1.98);
  },
});
gag('雪', {
  props: [R.snowCap, front(R.carrot), P.bucket, T.twig, T.twig], her: 'shiver',
  cues: [[0.04, 'snowfall', { gain: 0.6 }], [0.20, 'pof', { gain: 0.7, pitch: 3 }], [0.40, 'pon', { pitch: 7 }], [0.52, 'tick'], [0.60, 'tick', { pitch: 2 }], [0.76, 'pon', { pitch: -4 }], [0.98, 'sneeze']],
  fx: [[0.02, (a, m) => { for (let i = 0; i < 12; i++) { const p = a.at((m.rnd() - 0.5) * 1.6 * a.S, a.H + (0.3 + m.rnd() * 0.9) * a.S, (m.rnd() - 0.4) * 0.7 * a.S); m.bit(true, p[0], p[1], p[2], 0.1, -0.75, 0, { color: '#ffffff', kind: 'paper', size: (0.025 + 0.03 * m.rnd()) * a.S, life: 1.3, from: 1, to: 0.6 }, i * 0.03); } }], [1.50, (a, m) => { m.puff(a.above(0.1), { size: 0.8 * a.S, n: 14, quiet: true, color: '#ffffff' }); m.rays(a.belly(0.5), { size: 0.7 * a.S, n: 10 }); }]],
  act(a, t) {
    // Snow does what snow does to anything that stands still. Then its new nose itches.
    const w = Math.max(0.85, a.W / a.S), out = ramp(t, 1.50, 1.86), k = 1 - ramp(t, 1.70, 1.86), itch = hold(t, 1.0, 1.2, 1.46, 1.5); a.size(1, 1 + hit(t, 0.76, -0.12)).top(0, 0, -0.13 + 0.7 * out, 0, pop(t, 0.18, 0.9) * w * (t < 1.5 ? 1 : 0)); a.on(1, 0, -0.10 - 0.8 * out * out, 1.25 * pop(t, 0.40) * k, 0.05 * shake(t, 8) * itch, -0.35 + 0.3 * out, 0, 0.12 + 2.2 * out); a.top(2, 0.05 + 0.9 * out, 0.36 + plop(t, 0.56, 0.76, 0.12) * 1.4 + 1.5 * toss(t, 1.5, 2.1), 0, pop(t, 0.56) * k * 1.0, PI + 0.12 - 5 * out, 0, 0); for (const d of [-1, 1]) a.side(d < 0 ? 3 : 4, d, -0.05 + 1.2 * out, 0.52, pop(t, d < 0 ? 0.50 : 0.58) * k * 1.15, 0.35 + 0.10 * wave(t, 2) + 3 * out, d < 0 ? PI : 0);
    a.soft.squash(hit(t, 0.20, 0.07) + hit(t, 0.76, 0.07) - 0.16 * itch + hit(t, 1.50, 0.26)); a.soft.bow = -0.25 * itch + 0.5 * hold(t, 1.5, 1.54, 1.62, 1.8); const f = a.face; here(a, t); f.mouth = t < 0.7 ? 'smile' : t < 1.0 ? 'smile' : t < 1.5 ? 'oh' : t < 1.66 ? 'big' : 'flat'; f.mw = t > 1.5 && t < 1.66 ? 0.8 : 1; f.my = -0.05; f.ly = 1.1 * hold(t, 0.02, 0.1, 0.3, 0.4) + 1.1 * hold(t, 0.6, 0.64, 0.8, 0.86); f.cross = 1 * hold(t, 0.42, 0.46, 0.54, 0.6) + itch; f.brows = 1; f.frown = -0.6 * itch; f.up = itch; f.l = f.r = 1 - 0.45 * itch; bliss(a, t, 0.86, 1.0); ouch(a, t, 1.48, 1.68); f.blush = ramp(t, 1.66, 1.74);
  },
});
gag('来', {
  props: [R.catEar(-1), R.catEar(1), front(R.whiskers), R.paw, free(T.koban)], her: 'wave',
  cues: [[0.12, 'pon', { pitch: 4 }], [0.20, 'pon', { pitch: 7 }], [0.52, 'rin', { gain: 0.6 }], [0.78, 'rin', { gain: 0.6, pitch: 2 }], [1.04, 'rin', { gain: 0.6, pitch: 4 }], [1.40, 'coin'], [1.82, 'pof', { gain: 0.4, pitch: 5 }]],
  fx: [[1.40, (a, m) => m.sparkle(a.above(0.12), { size: 0.5 * a.S, n: 6, quiet: true })]],
  act(a, t) {
    // The cat that calls luck in. It works, too.
    const w = Math.max(0.8, a.W / a.S), e = pop(t, 0.12) * gone(t, 1.82, 0.08), e2 = pop(t, 0.18) * gone(t, 1.82, 0.08), beck = hold(t, 0.46, 0.54, 0.58, 0.66) + hold(t, 0.72, 0.80, 0.84, 0.92) + hold(t, 0.98, 1.06, 1.10, 1.18); a.top(0, a.hx(-0.54), a.hy(-0.54) - 0.10, 0, e * 1.15 * w, 0.14); a.top(1, a.hx(0.54), a.hy(0.54) - 0.10, 0, e2 * 1.15 * w, -0.14); a.on(2, 0, -0.13, pop(t, 0.26) * gone(t, 1.82, 0.08) * 1.15); a.size(1, 1 - 0.30 * beck).side(3, 1, 0.02, 0.42, pop(t, 0.32) * gone(t, 1.82, 0.08) * 1.15, -0.12, 0, 0.75 * beck, 0.12); const u = line(t, 1.10, 1.40); if (t > 1.10) a.top(4, mix(-2.2, 0, u), 0.17 + 0.85 * toss(u, 0, 1) + (t > 1.4 ? 0.22 * toss(t, 1.40, 1.56) : 0), 0.12, 1.15 * gone(t, 1.84, 0.08), t < 1.4 ? u * 9 : 0, t < 1.56 ? t * 20 : 0);
    a.soft.squash(0.03 * beck + hit(t, 1.40, 0.10)); a.soft.lean = 0.05 * wave(t, 1.92, 0.4) * hold(t, 0.4, 0.5, 1.1, 1.2); const f = a.face; here(a, t); f.mouth = 'smile'; f.my = -0.03; f.blush = 0.8; bliss(a, t, 0.44, 1.18); f.lx = -1.1 * hold(t, 1.18, 1.22, 1.32, 1.38); f.ly = 0.8 * hold(t, 1.18, 1.22, 1.8, 1.9); startled(a, t, 1.4, 1.7, 0.7);
  },
});

// ───────────────────────────────────────────── garden and birds
gag('庭', {
  props: [free(T.furrows), free(R.rake), free(R.mapleLeaf())],
  cues: [[0.10, 'brushdown', { gain: 0.7, pitch: -4 }], [0.36, 'brushdown', { gain: 0.6, pitch: -2 }], [0.78, 'rin', { pitch: -5 }], [1.30, 'leaf', { gain: 0.6 }], [1.62, 'snuff', { pitch: 6 }]],
  act(a, t) {
    // Perfection takes a second. It lasts half of one.
    const w = Math.max(1.05, a.W / a.S * 1.08), sw = ramp(t, 0.08, 0.60), k = ramp(t, 0.08, 0.60) * (1 - ramp(t, 1.80, 1.96)); a.size(w * (0.55 + 0.45 * k), k, w * (0.55 + 0.45 * k)).foot(0, 0, 0, 0, k > 0.02 ? 1 : 0); const q = -2.5 + sw * 5.0; a.foot(1, Math.sin(q) * 1.02 * w, 0.17, Math.cos(q) * 0.95 * w, 1.0 * pop(t, 0.04) * gone(t, 0.68, 0.1), -0.35 * Math.sin(q), 0, 0.5); const d = line(t, 0.92, 1.30), bl = ramp(t, 1.60, 1.90); if (t > 0.92 && bl < 1) a.size(1, d < 1 ? 1 : 0.45).foot(2, 0.62 * w + 0.28 * Math.sin(d * 9) * (1 - d) + 1.4 * bl, 1.7 * (1 - d) + 0.03 + 0.9 * bl, 0.62, 0.62 * (1 - bl), 0.5 * Math.cos(d * 9) * (1 - d) + 1.2 * d - 5 * bl, 0, d < 1 ? 0.3 : 1.2);
    a.soft.squash(0.03 * wave(t, 0.8) * hold(t, 0.6, 0.7, 1.2, 1.3) + 0.12 * bump(t, 1.50, 1.62)); a.soft.lean = 0.10 * hold(t, 1.58, 1.64, 1.7, 1.8); const f = a.face; here(a, t); asleep(a, t, 0.14, 1.93); f.mouth = t > 1.6 && t < 1.78 ? 'oh' : t > 1.36 && t < 1.6 ? 'flat' : 'smile'; f.mw = 0.7; if (t > 1.36 && t < 1.80) { f.r = 0.85; f.lx = 1; f.ly = -0.9; f.brows = 1; f.one = 0.5; f.frown = 0.5 * hold(t, 1.40, 1.46, 1.56, 1.62); } if (t > 1.6 && t < 1.78) f.mx = 0.06;
  },
});
gag('羽', {
  props: [Q.bigWing, Q.bigWing, front(Q.tongue)], her: 'delight',
  cues: [[0.12, 'pon', { pitch: 9 }], [0.42, 'flutter'], [0.72, 'flutter', { pitch: 3 }], [1.00, 'flutter', { pitch: 5, gain: 0.8 }], [1.36, 'thud', { gain: 0.6, pitch: 4 }], [1.44, 'cough', { gain: 0.4, pitch: 3 }]],
  fx: [[0.6, (a, m) => m.feathers(a.belly(0.7), { size: 0.6 * a.S, n: 3, floor: a.thing.y })], [1.36, (a, m) => { m.feathers(a.belly(0.8), { size: 0.8 * a.S, n: 5, floor: a.thing.y }); m.dust(a.ground(0, 0.3), 'ground', { size: 0.3 * a.S, n: 4 }); }]],
  act(a, t) {
    // Wings! Very small ones. It gives everything. It gets as high as a teacup.
    const go = hold(t, 0.36, 0.5, 1.22, 1.30), fl = Math.sin(t * 62) * go, tired = ramp(t, 1.34, 1.46), k = pop(t, 0.12) * gone(t, 1.86, 0.1), w = Math.max(0.62, 0.62 * a.W / a.S); for (const d of [-1, 1]) a.side(d < 0 ? 0 : 1, d, -0.05, 0.62, k * w * 1.05, 0.25 + 0.75 * fl - 1.3 * tired, d < 0 ? PI : 0); const s = a.soft; s.y = a.S * (0.17 * ramp(t, 0.44, 1.05) + 0.015 * shake(t, 13)) * (1 - fall(t, 1.24, 1.36)); s.squash(0.12 * bump(t, 0.26, 0.42) - 0.07 * go + hit(t, 1.36, 0.2) + 0.035 * wave(t, 3.4) * tired);
    const f = a.face; here(a, t); f.mouth = t < 0.3 ? 'smile' : t < 1.24 ? 'wavy' : 'oh'; if (t > 1.34) f.mw = f.mh = 1.1; f.lx = t < 0.32 ? wave(t, 3.2) : 0; f.blush = go * line(t, 0.4, 1) + tired; f.sweat = hold(t, 0.8, 0.9, 1.8, 1.9); f.sweatY = 0.22 * line(t, 0.8, 1.6); f.brows = 1; f.frown = 0.8 * go; f.up = -0.2 * go; ouch(a, t, 0.52, 1.18); if (t > 1.18 && t < 1.30) { f.ly = -1.2; startled(a, t, 1.16, 1.32); } f.heavy = 0.6 * tired; if (tired > 0.5) a.on(2, 0.03, -0.30, 0.95 * gone(t, 1.84, 0.08), 0.1);
  },
});
gag('鳥', {
  props: [Q.roosterComb, front(Q.beak), Q.tail('#8c3b2a', '#fbf7ee'), free(R.egg)], her: 'surprise',
  cues: [[0.10, 'pon', { pitch: 3 }], [0.16, 'pon', { pitch: 6 }], [0.36, 'say', { who: 'child', pitch: 4 }], [0.58, 'say', { who: 'child', pitch: 6 }], [0.78, 'say', { who: 'child', pitch: 9 }], [1.14, 'pon', { pitch: 1 }], [1.34, 'land', { on: 'grass' }]],
  fx: [[1.14, (a, m) => m.feathers(a.belly(0.4), { size: 0.7 * a.S, n: 4, floor: a.thing.y })]],
  act(a, t) {
    // Cluck. Cluck. Cluck … oh. That was not planned.
    const w = Math.max(0.8, a.W / a.S), k = gone(t, 1.88, 0.08), peck = hold(t, 0.32, 0.38, 0.42, 0.5) + hold(t, 0.54, 0.60, 0.64, 0.72) + hold(t, 0.74, 0.80, 0.84, 0.92), sq = hold(t, 0.92, 1.02, 1.08, 1.14); a.top(0, 0, -0.05, 0, pop(t, 0.10) * k * 1.15 * w, 0.10 * wave(t, 3)); a.on(1, 0, -0.10, pop(t, 0.16) * k * 1.7); a.side(2, -1, -0.12, 0.40, pop(t, 0.22) * k * 1.0 * w, 0.35 + 0.25 * peck, PI, 0, -0.1); const e = pop(t, 1.14, 1.2); a.foot(3, 0.0, 0.17 * 1.35, 0.62 * w, e * 1.35 * k, 0.16 * wave(t, 2.2) * hold(t, 1.2, 1.24, 1.5, 1.8));
    const s = a.soft; s.bow = 0.42 * peck; s.squash(0.24 * sq + 0.02 * shake(t, 14) * sq - 0.14 * bump(t, 1.14, 1.32) + hit(t, 1.34, 0.12)); s.y = 0.55 * a.S * toss(t, 1.12, 1.34); s.z = -0.12 * a.S * hold(t, 1.14, 1.3, 1.84, 1.97);
    const f = a.face; here(a, t); f.lx = 0.6 * wave(t, 2.3) * hold(t, 0.3, 0.36, 0.86, 0.92); ouch(a, t, 0.95, 1.13); f.brows = t > 1.1 ? 1 : 0; startled(a, t, 1.13, 1.6); f.ly = -1.2 * ramp(t, 1.28, 1.36); f.blush = sq + ramp(t, 1.5, 1.6); f.blink(t, 1.62); f.blink(t, 1.76);
  },
});
gag('鳴', {
  props: [{ p: P.bird, front: true }, { p: P.wing, front: true }], her: 'surprise',
  cues: [[0.14, 'sniff', { gain: 0.6, pitch: -3 }], [0.40, 'pon', { pitch: 2 }], [0.56, 'say', { who: 'child', pitch: 12 }], [0.76, 'say', { who: 'child', pitch: 14 }], [0.98, 'say', { who: 'child', pitch: 17 }], [1.30, 'clap', { gain: 0.5, pitch: 5 }], [1.50, 'plip', { gain: 0.5, pitch: -9 }]],
  fx: [[0.56, (a, m) => m.note(a.at(0.45 * a.S, a.eyes + 0.1 * a.S, a.thing.front + 0.4), 1, { size: 0.20 * a.S, quiet: true })], [0.76, (a, m) => m.note(a.at(0.55 * a.S, a.eyes + 0.2 * a.S, a.thing.front + 0.4), 3, { size: 0.20 * a.S, quiet: true })], [0.98, (a, m) => m.note(a.at(0.5 * a.S, a.eyes + 0.25 * a.S, a.thing.front + 0.4), 5, { size: 0.24 * a.S, quiet: true })], [1.58, (a, m) => m.feathers(a.at(0.05 * a.S, a.eyes - 0.25 * a.S, a.thing.front + 0.2), { size: 0.4 * a.S, n: 1, floor: a.thing.y })]],
  act(a, t) {
    // Mouth and bird make "cry". So that is how it works in there.
    const op = pop(t, 0.34, 1.1) * (1 - ramp(t, 1.26, 1.31)), b = pop(t, 0.42, 0.8) * (1 - ramp(t, 1.14, 1.26)), sing = [0.56, 0.76, 0.98].reduce((s, x) => s + hit(t, x, 1, 5, 12), 0); if (b > 0.02) { const x = 0.10 * b, y = -0.27 + 0.02 * wave(t, 3) + 0.03 * sing, s = 0.95 * b; a.on(0, x, y, s, 0.22 * Math.max(0, sing), 0.35, 0, 0.08 + 0.28 * b); a.on(1, x, y + 0.05 * s, s, 0.5 * sing, 0.35, 0, 0.09 + 0.28 * b); }
    const s = a.soft; s.squash(-0.16 * hold(t, 0.12, 0.32, 0.36, 0.42) + 0.06 * op - 0.05 * sing + hit(t, 1.30, 0.10)); s.belly = 0.24 * hold(t, 0.12, 0.32, 0.36, 0.42) + 0.22 * bump(t, 1.44, 1.60); const f = a.face; here(a, t); f.mouth = op > 0.08 ? 'big' : t < 0.34 ? 'oh' : 'flat'; if (op > 0.08) { f.mw = 1.05; f.mh = Math.max(0.1, op * 1.05); } f.my = op > 0.08 ? 0.02 : 0; f.cross = b * 0.9; f.ly = -1.1 * b; f.brows = 1; f.up = 0.8 * op; if (t > 1.3) { f.lx = hold(t, 1.34, 1.38, 1.5, 1.54) - hold(t, 1.56, 1.6, 1.72, 1.78); f.blush = 1; } ouch(a, t, 1.44, 1.58);
  },
});
