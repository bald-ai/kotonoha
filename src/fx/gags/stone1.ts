/** Act I, the table of docs/acts/act1.md §0.7. The thing does its best to be what she called it, for two seconds, and gives up. */
import { bump, dice, fall, gone, hit, hold, line, plop, pop, ramp, shake, show, toss, wave } from '../curves';
import * as P from '../props';
import { gag } from '../registry';
import type { ActDef } from '../act';

// ───────────────────────────────────────────── landscape
gag('山', {
  props: [P.peak(1), P.peak(2, 0.6), P.peak(3), ...Array(5).fill(P.cloudlet)],
  cues: [[0.2, 'grow', { gain: 0.6 }], [0.3, 'thud', { pitch: 5 }], [0.42, 'thud', { pitch: 3 }], [0.36, 'drum', { gain: 0.5 }], [1.52, 'pof', { gain: 0.5 }], [1.62, 'pof', { gain: 0.5, pitch: 2 }], [1.72, 'pof', { gain: 0.6, pitch: 5 }]].sort((a, b) => (a[0] as number) - (b[0] as number)) as unknown as ActDef['cues'],
  act(a, t) {
    a.soft.squash(0.2 * bump(t, 0, 0.22) - 0.14 * hold(t, 0.2, 0.32, 1.4, 1.7) + hit(t, 0.3, 0.05));
    const m = show(t, 0.24, 1.70), l = show(t, 0.34, 1.50), r = show(t, 0.42, 1.60);
    a.size(0.86, l).top(0, -0.50, -0.14, -0.02, l && 0.74); a.size(0.92, m).top(1, 0, -0.10, -0.10, m && 1.12); a.size(0.86, r).top(2, 0.50, -0.14, 0.02, r && 0.66);
    for (let i = 0; i < 5; i++) { const q = t * 1.5 + (i / 5) * 6.283, k = show(t, 0.55 + i * 0.05, 1.42 + i * 0.03); a.top(3 + i, Math.cos(q) * 0.86, 0.42 + 0.03 * wave(t, 0.7, i * 0.3), Math.sin(q) * 0.55, k * 0.62); }
    const f = a.face; f.on = pop(t, 0.12) * gone(t, 1.92, 0.08); f.heavy = 0.45 * hold(t, 0.35, 0.5, 1.4, 1.5); f.brows = 1; f.up = 0.6 * hold(t, 0.3, 0.45, 1.4, 1.5); f.mouth = t < 1.5 ? 'smile' : 'flat'; f.ly = 1.0 * hold(t, 1.52, 1.62, 1.9, 2); f.wide = 1 + 0.12 * hold(t, 1.5, 1.58, 1.9, 2); f.blink(t, 1.0);
  },
});
gag('川', {
  props: [P.jet(-1), P.jet(0), P.jet(1)],
  cues: [[0.06, 'bubble'], [0.2, 'bubble', { pitch: 4 }], [0.36, 'splash', { gain: 0.8 }], [0.62, 'plip'], [0.9, 'plip', { pitch: 3 }], [1.42, 'pon', { gain: 0.4, pitch: 9 }], [1.72, 'plip', { pitch: 7 }]],
  fx: [[0.42, (a, m) => m.water(a.above(0.7), { size: 0.5 * a.S, n: 9, quiet: true, floor: a.thing.y })], [0.85, (a, m) => m.water(a.above(0.7), { size: 0.45 * a.S, n: 8, quiet: true, floor: a.thing.y })], [1.66, (a, m) => m.drip(a.above(0.05), { size: 0.09 * a.S, color: '#6fb1cf', quiet: true, floor: a.thing.y })]],
  act(a, t) {
    const s = a.soft; s.belly = 0.42 * ramp(t, 0.02, 0.32) * (1 - ramp(t, 0.35, 0.42)); s.squash(-0.10 * hold(t, 0.1, 0.3, 0.34, 0.38) + hit(t, 0.36, 0.2) + 0.012 * shake(t) * hold(t, 0.4, 0.45, 1.3, 1.45));
    for (let i = 0; i < 3; i++) { const e = 1.38 + (i === 1 ? 0.24 : 0), k = pop(t, 0.36 + (i === 1 ? 0 : 0.05)) * (1 - ramp(t, e, e + 0.16)), w = 1 + 0.06 * wave(t, 7, i * 0.33); a.size(w * (0.6 + 0.4 * k), k * w).top(i, (i - 1) * 0.10, -0.05, 0, k && 1); }
    const f = a.face; f.on = pop(t, 0.02) * gone(t, 1.93, 0.07); f.wide = 1 + 0.2 * hold(t, 0.05, 0.3, 0.34, 0.36); f.eyes(t > 0.36 && t < 1.42 ? 0 : 1); f.tight = t < 1.5; f.brows = 1; f.up = hold(t, 0.05, 0.25, 0.34, 0.38) * 0.8; f.mouth = t < 0.36 ? 'flat' : t < 1.5 ? 'oh' : 'flat'; f.mw = t < 0.36 ? 0.55 : 1; f.blush = hold(t, 0.08, 0.3, 1.4, 1.6); f.ly = 0.9 * hold(t, 1.5, 1.6, 1.85, 1.95); f.blink(t, 1.8);
  },
});
gag('木', {
  props: [P.stem, P.leaf(0.28, 0.44), P.leaf(0.26, 0.40), { p: P.leaf(0.28, 0.44), free: true }],
  cues: [[0.18, 'grow', { gain: 0.7, pitch: 7 }], [0.52, 'leaf'], [0.70, 'leaf', { pitch: 4 }], [1.14, 'unhang', { gain: 0.6 }], [1.78, 'tick']],
  act(a, t) {
    a.soft.squash(0.13 * bump(t, 0, 0.24) - 0.07 * hold(t, 0.24, 0.4, 1.1, 1.4) + hit(t, 0.52, 0.04) + hit(t, 0.70, 0.04)); a.soft.lean = 0.10 * wave(t, 0.6) * hold(t, 0.5, 0.7, 1.2, 1.5) + 0.12 * ramp(t, 1.2, 1.5) * (1 - ramp(t, 1.75, 1.95));
    const g = pop(t, 0.2, 0.8) * (1 - ramp(t, 1.66, 1.9)), droop = ramp(t, 1.25, 1.65); a.size(1 + droop * 0.1, g).top(0, 0, -0.02, 0, g && 1, -0.5 * droop);
    const tx = 0.02 + 0.26 * droop, ty = 0.62 * g * (1 - 0.30 * droop), l = pop(t, 0.70) * gone(t, 1.72), r = pop(t, 0.52);
    a.size(l, 1).top(2, tx, ty, 0.02, l && 1, 0.95 + 0.5 * droop + 0.08 * wave(t, 2)); if (t < 1.14) a.size(r, 1).top(1, tx, ty, 0.02, r && 1, -0.85 + 0.10 * wave(t, 2.2) - 0.5 * ramp(t, 1.0, 1.14));
    else { const u = line(t, 1.14, 1.78), w = Math.sin(u * 9.5) * (1 - u * 0.5); a.foot(3, 0.10 + 0.34 * u + 0.24 * w, (a.H / a.S + 0.55) * (1 - u) * (1 - 0.18 * Math.abs(w)) + 0.03, 0.35, gone(t, 1.9, 0.08), -1.35 - w * 0.8, 0.3 * w); }
    const f = a.face; f.on = pop(t, 0.10) * gone(t, 1.93, 0.07); f.ly = 0.95 * hold(t, 0.2, 0.35, 1.12, 1.2) - 0.95 * ramp(t, 1.3, 1.7); f.lx = 0.9 * hold(t, 1.2, 1.4, 1.9, 2); f.mouth = t < 1.15 ? 'smile' : t < 1.3 ? 'oh' : 'frown'; f.brows = 1; f.up = 0.7 * hold(t, 0.3, 0.45, 1.1, 1.2); f.frown = -1.1 * ramp(t, 1.15, 1.35); f.wide = 1 + 0.14 * hold(t, 0.3, 0.45, 1.1, 1.3); f.blink(t, 0.95);
  },
});

// ───────────────────────────────────────────── a person
gag('人', {
  props: [{ p: P.leg, free: true }, { p: P.leg, free: true }],
  cues: [[0.1, 'boing', { gain: 0.6, pitch: 5 }], [0.38, 'step', { on: 'wood' }], [0.5, 'step', { on: 'wood', pitch: 2 }], [0.62, 'step', { on: 'wood' }], [0.74, 'step', { on: 'wood', pitch: 2 }], [0.86, 'step', { on: 'wood' }], [0.98, 'step', { on: 'wood', pitch: 2 }], [1.1, 'step', { on: 'wood' }], [1.22, 'whoosh', { gain: 0.6, pitch: 5 }], [1.5, 'thud']],
  fx: [[0.5, (a, m) => m.dust(a.ground(-0.35, 0.2), 'ground', { size: 0.2 * a.S })], [0.75, (a, m) => m.dust(a.ground(-0.4, 0.2), 'ground', { size: 0.22 * a.S })], [1.0, (a, m) => m.dust(a.ground(-0.4, 0.2), 'ground', { size: 0.24 * a.S })], [1.5, (a, m) => { m.puff(a.ground(0.5, 0.3), { size: 0.4 * a.S, n: 7, quiet: true, up: 0.4 }); m.rays(a.ground(0.62, 0.3), { size: 0.34 * a.S, spread: 2.4, n: 6 }); }]],
  act(a, t) {
    const s = a.soft, L = 0.44, up = pop(t, 0.1) * (1 - fall(t, 1.32, 1.5)), run = hold(t, 0.28, 0.4, 1.2, 1.26), c = t * 26, trip = ramp(t, 1.24, 1.5) * (1 - ramp(t, 1.76, 1.92));
    s.y = L * a.S * up + Math.abs(Math.sin(c)) * 0.05 * a.S * run; s.lean = 0.42 * run + 1.5 * trip; s.x = (0.03 * Math.sin(c * 2) * run + 0.36 * trip) * a.S; s.squash(0.14 * bump(t, 0, 0.12) + hit(t, 1.5, 0.22));
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, w = Math.sin(c + (i ? Math.PI : 0)), kick = trip; if (up <= 0.02 && trip <= 0) continue; const sw = -w * 1.05 * run - 1.9 * kick - d * 0.25 * kick * Math.sin(t * 30); a.foot(i, d * 0.05 + 0.04 - 0.18 * kick, L * 1.10 * up + 0.12 + 0.20 * kick * (1 - up), d * 0.10 - 0.02, (L * 1.10) * gone(t, 1.78, 0.12), 0, Math.PI / 2, sw); }
    const f = a.face; f.on = pop(t, 0.06) * gone(t, 1.93, 0.07); f.lx = 0.8 * run; f.brows = 1; f.frown = 0.9 * run; f.mouth = run > 0.3 ? 'flat' : t > 1.2 && t < 1.5 ? 'big' : t > 1.5 ? 'wavy' : 'smile'; f.mw = f.mouth === 'big' ? 0.8 : 1; f.mh = f.mouth === 'big' ? 0.7 : 1; f.sweat = run * 0.9; f.sweatY = 0.15 * ((t * 2) % 1); if (t > 1.24) { f.wide = 1 + 0.25 * bump(t, 1.24, 1.5); f.dot = 0.75; } if (t > 1.5) { f.eyes(0); f.tight = true; }
  },
});

// ───────────────────────────────────────────── one, two, three
const count = (n: number): ActDef => ({
  props: Array.from({ length: n }, (_, i) => ({ p: P.pebble(i + 3), free: true })), her: 'surprise',
  cues: [...Array.from({ length: n }, (_, i): [number, 'say', { who: 'stone'; pitch: number }] => [0.34 + i * 0.3, 'say', { who: 'stone', pitch: i * 2 }]), ...Array.from({ length: n }, (_, i): [number, 'tick', { pitch: number }] => [1.62 + i * 0.06, 'tick', { pitch: -i * 2 }])],
  fx: Array.from({ length: n }, (_, i) => [0.34 + i * 0.3, (a: Parameters<ActDef['act']>[0], m: Parameters<NonNullable<ActDef['fx']>[number][1]>[1]) => m.rays(a.above(0.22 * i + 0.06), { size: 0.42 * a.S, spread: 3.4, n: 6 })] as const),
  act(a, t) {
    const s = a.soft; for (let i = 0; i < n; i++) s.squash(hit(t, 0.34 + i * 0.3, 0.24)); const w = 0.05 * wave(t, 1.5) * ramp(t, 0.5, 1.1) + 0.5 * fall(t, 1.4, 1.75); s.lean = w * 0.5 * (1 - ramp(t, 1.7, 1.9));
    let head = 0; for (let i = 0; i < n; i++) head = Math.max(head, 0); const dip = (1 - s.su) * a.H / a.S;
    for (let i = 0; i < n; i++) {
      const at = 0.34 + i * 0.3, y = plop(t, at - 0.24, at, 0.05) * 1.7 + 0.22 * i - dip, off = fall(t, 1.40 + (n - 1 - i) * 0.05, 1.80), k = t > at - 0.24 ? gone(t, 1.88, 0.1) : 0;
      a.top(i, w * (0.3 + 0.35 * i) + off * (0.55 + 0.32 * i) * (i % 2 && n > 1 ? -1 : 1), y - off * (a.H / a.S + 0.2 * i) * 0.96, 0.02 + off * 0.3, k * (1.12 - i * 0.13), w * 1.2 + off * 5 * (i % 2 ? 1 : -1), i * 1.3);
    }
    const f = a.face; f.on = pop(t, 0.10) * gone(t, 1.93, 0.07); let shut = false; for (let i = 0; i < n; i++) if (t > 0.33 + i * 0.3 && t < 0.45 + i * 0.3) shut = true; f.eyes(shut ? 0 : 1); f.tight = true; f.ly = 1; f.cross = 0.4 * ramp(t, 0.5, 0.7); f.mouth = shut ? 'wavy' : t > 1.45 ? 'oh' : 'flat'; f.brows = 1; f.frown = -0.8; f.sweat = ramp(t, 0.34 + n * 0.3, 0.5 + n * 0.3) * (1 - ramp(t, 1.5, 1.6)); f.sweatY = 0.12 * line(t, 1, 1.6);
  },
});
gag('一', count(1)); gag('二', count(2)); gag('三', count(3)); gag('四', count(4));

// ───────────────────────────────────────────── sky
gag('日', {
  props: [{ p: P.sun, free: true }],
  cues: [[0.16, 'rin', { gain: 0.6 }], [0.5, 'sparkle', { gain: 0.35 }], [1.5, 'wrong', { gain: 0.35, pitch: -3 }]],
  act(a, t) {
    const up = pop(t, 0.16, 0.42) * (1 - ramp(t, 1.45, 1.86)), y = -0.75 + 1.22 * up; if (t > 0.1 && t < 1.88) a.top(0, 0.40, y, -0.55 - a.thing.front / a.S * 0.5, 1.0 + 0.04 * wave(t, 3), t * 0.7);
    a.soft.squash(0.08 * hold(t, 0.4, 0.7, 1.3, 1.6)); a.soft.lean = -0.16 * hold(t, 0.35, 0.6, 1.4, 1.7);
    const f = a.face; f.on = pop(t, 0.08) * gone(t, 1.93, 0.07); const sq = hold(t, 0.34, 0.5, 1.45, 1.7); f.l = 1 - 0.55 * sq; f.r = 1 - 0.90 * sq; f.tight = true; f.lx = 0.8 * hold(t, 0.12, 0.25, 0.4, 0.5); f.ly = 0.6 * hold(t, 0.12, 0.25, 0.4, 0.5); f.brows = 1; f.frown = 0.8 * sq; f.mouth = sq > 0.4 ? 'wavy' : 'flat'; f.blush = 0.9 * sq; f.sweat = hold(t, 0.8, 0.95, 1.5, 1.6); f.sweatY = 0.25 * line(t, 0.9, 1.5); f.blink(t, 1.78);
  },
});
gag('月', {
  props: [P.crescent],
  cues: [[0.12, 'whoosh', { gain: 0.4, pitch: 7 }], [0.40, 'pon', { pitch: 4 }], [0.62, 'rin', { gain: 0.4, pitch: 5 }], [1.30, 'flutter', { gain: 0.4 }], [1.72, 'coin', { gain: 0.35 }]],
  fx: [[0.40, (a, m) => m.sparkle(a.above(0.2), { size: 0.7 * a.S, n: 6, quiet: true })], [1.72, (a, m) => m.gold(a.at(0.42 * a.S, a.eyes, a.thing.front + 0.1), { size: 0.45 * a.S, n: 10, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    const y = plop(t, 0.14, 0.40, 0.10) * 1.5, slip = fall(t, 1.22, 1.72), rock = 0.14 * wave(t, 0.9) * hold(t, 0.5, 0.7, 1.1, 1.3); if (t > 0.12 && t < 1.74) a.top(0, 0.03 + 0.42 * slip, -0.05 + y - 0.42 * slip, 0.10 + 0.40 * slip, 0.95 * pop(t, 0.10), 0.20 + rock - 1.25 * slip);
    a.soft.squash(hit(t, 0.40, 0.18)); a.soft.lean = 0.5 * rock + 0.16 * slip * (1 - ramp(t, 1.75, 1.9));
    const f = a.face; f.on = pop(t, 0.06) * gone(t, 1.93, 0.07); const dream = hold(t, 0.55, 0.75, 1.25, 1.35); f.heavy = 0.55 * dream; f.ly = 0.9 * hold(t, 0.1, 0.2, 0.55, 0.7) - 0.4 * slip; f.lx = 0.9 * slip; f.mouth = dream > 0.3 ? 'smile' : t > 1.3 ? 'oh' : 'flat'; f.blush = 0.6 * dream; f.brows = 1; f.up = 0.8 * hold(t, 0.1, 0.2, 0.5, 0.6) + 0.8 * slip; f.eyes(t > 0.40 && t < 0.48 ? 0 : 1); f.tight = true; f.blink(t, 1.8);
  },
});
gag('火', {
  props: [P.flame, P.flame, P.flame],
  cues: [[0.16, 'light'], [0.9, 'sniff', { gain: 0.6, pitch: -3 }], [1.2, 'whoosh', { pitch: 4 }], [1.32, 'snuff'], [1.78, 'cough', { gain: 0.5 }]],
  fx: [[1.34, (a, m) => { m.smoke(a.above(0.12), { size: 0.42 * a.S, n: 4 }); m.puff(a.above(0.1), { size: 0.22 * a.S, n: 5, color: '#8d8894', quiet: true }); }]],
  act(a, t) {
    const on = pop(t, 0.16) * (1 - ramp(t, 1.24, 1.33)), blow = ramp(t, 1.18, 1.26), s = a.soft; for (let i = 0; i < 3; i++) { const w = 1 + 0.12 * wave(t, 5.5, i * 0.37) + 0.05 * wave(t, 11, i * 0.6); a.size(1 / w, w * (1 - 0.5 * blow)).top(i, (i - 1) * 0.17, -0.05, i === 1 ? 0.04 : -0.02, on * (i === 1 ? 0.92 : 0.58), 0.10 * wave(t, 3.1, i * 0.5) + (i - 1) * -0.22 - 0.9 * blow, 0); }
    s.belly = 0.38 * hold(t, 0.86, 1.14, 1.17, 1.22); s.squash(-0.12 * hold(t, 0.55, 0.62, 0.8, 0.9) - 0.10 * hold(t, 0.88, 1.12, 1.16, 1.2) + hit(t, 1.2, 0.18)); s.x = 0.012 * a.S * shake(t, 11) * hold(t, 0.56, 0.62, 0.8, 0.88);
    const f = a.face; f.on = pop(t, 0.04) * gone(t, 1.93, 0.07); f.ly = 1.1 * hold(t, 0.38, 0.48, 1.5, 1.7); f.cross = 0.5 * hold(t, 0.38, 0.5, 1.5, 1.7); const fear = hold(t, 0.52, 0.58, 0.84, 0.9); f.wide = 1 + 0.32 * fear; f.dot = 1 - 0.35 * fear; f.mouth = fear > 0.3 ? 'oh' : t > 0.86 && t < 1.18 ? 'flat' : t > 1.18 && t < 1.4 ? 'oh' : 'flat'; f.mw = t > 0.86 && t < 1.18 ? 0.4 : fear > 0.3 ? 1.3 : 1; f.mh = fear > 0.3 ? 1.4 : 1; f.my = 0.05 * hold(t, 1.18, 1.2, 1.36, 1.4); f.blush = hold(t, 0.9, 1.05, 1.18, 1.24); f.brows = 1; f.up = fear; f.frown = -0.9 * fear + 0.8 * hold(t, 0.9, 1.0, 1.3, 1.4); if (t > 1.19 && t < 1.36) { f.eyes(0); f.tight = true; } f.blink(t, 1.62); f.blink(t, 1.80);
  },
});
gag('水', {
  props: [{ p: P.bucket, free: true }, { p: P.gush, free: true }, P.drop],
  cues: [[0.08, 'pof', { gain: 0.4, pitch: 6 }], [0.30, 'pole', { gain: 0.5 }], [0.55, 'splash'], [1.12, 'pole', { pitch: -4 }], [1.45, 'plip', { gain: 0.8 }], [1.66, 'plip', { gain: 0.6, pitch: 4 }]],
  fx: [[0.58, (a, m) => m.water(a.above(0.1), { size: 0.75 * a.S, n: 16, quiet: true, floor: a.thing.y })], [0.78, (a, m) => m.water(a.above(0.05), { size: 0.6 * a.S, n: 10, quiet: true, floor: a.thing.y })], [0.95, (a, m) => m.ring(a.ground(0, 0.5), { size: 0.7 * a.S, quiet: true, n: 3 })], [1.40, (a, m) => m.drip(a.at(-0.35 * a.W, a.eyes, a.thing.front), { size: 0.07 * a.S, color: '#6fb1cf', quiet: true, floor: a.thing.y })]],
  act(a, t) {
    const tip = ramp(t, 0.28, 0.50) * 2.3, on = pop(t, 0.06), drop = fall(t, 0.98, 1.12), land = t > 1.12; a.top(0, 0.42 * (1 - ramp(t, 0.9, 1.0)) * (1 - 0.35 * ramp(t, 0.3, 0.5)), 1.25 - 1.10 * drop, 0.05 + 0.1 * drop, on * gone(t, 1.8, 0.1) * 1.22, tip + (3.14 - 2.3) * ramp(t, 0.86, 1.0) + (land ? 0.10 + 0.05 * wave(t, 2.2) : 0));
    const g = ramp(t, 0.42, 0.58) * (1 - ramp(t, 0.86, 1.0)); if (g > 0.01) { const e = ramp(t, 0.86, 1.0); a.size(1 + 0.12 * wave(t, 9), g * (1 - e)).top(1, 0.02, 1.12 - 1.05 * e, 0.08, 1.05); }
    a.soft.squash(hold(t, 0.55, 0.60, 0.88, 1.05) * (0.20 + 0.03 * shake(t)) + hit(t, 1.12, 0.14)); a.soft.x = 0.03 * a.S * shake(t, 8) * hold(t, 1.30, 1.36, 1.55, 1.7);
    const f = a.face; f.on = pop(t, 0.04) * gone(t, 1.93, 0.07); f.ly = 1 * hold(t, 0.08, 0.18, 0.5, 0.56); f.wide = 1 + 0.25 * hold(t, 0.3, 0.38, 0.5, 0.56); f.mouth = t < 0.3 ? 'flat' : t < 0.55 ? 'oh' : t < 1.1 ? 'wavy' : 'flat'; f.brows = 1; f.up = 0.8 * hold(t, 0.12, 0.3, 0.5, 0.56); f.frown = -0.6 * ramp(t, 0.55, 0.7); if (t > 0.55 && t < 1.16) { f.eyes(0); f.tight = true; } f.heavy = 0.5 * ramp(t, 1.2, 1.3); f.blink(t, 1.6);
  },
});
gag('明', {
  props: [{ p: P.burst, free: true }, { p: P.burst, free: true }, { p: P.burst, free: true }], shadow: false,
  cues: [[0.30, 'switch'], [0.32, 'sparkle', { gain: 0.5 }], [0.86, 'switch', { pitch: 2 }], [1.02, 'switch', { pitch: 4 }], [1.18, 'switch', { pitch: 5 }]],
  fx: [[0.32, (a, m) => m.rays(a.above(-0.3), { size: 1.35 * a.S, n: 16, from: 0.9, color: '#d79b2c' })], [1.3, (a, m) => m.smoke(a.above(0.05), { size: 0.3 * a.S, n: 2 })]],
  act(a, t) {
    const z = -0.5 - a.thing.front / a.S, F = (i: number, at: number, x: number, y: number, s: number) => { const u = t - at, k = u < 0 ? 0 : u < 0.05 ? 0.5 + u * 10 : Math.max(0, 1 - ramp(u, 0.05, 0.26)); a.mid(i, x, y, z, k * s, at * 7 + u); }; F(0, 0.30, 0, 0.1, 1.9); F(1, 0.86, -0.75, 0.42, 0.8); F(2, t < 1.12 ? 1.02 : 1.18, t < 1.12 ? 0.75 : 0.1, t < 1.12 ? 0.5 : 0.85, 0.75);
    const pose = hold(t, 0.72, 0.84, 1.5, 1.7); a.soft.squash(-0.16 * hold(t, 0.28, 0.32, 0.42, 0.7) - 0.10 * pose + hit(t, 0.32, 0.08)); a.soft.lean = 0.26 * pose * (t > 1.1 ? -1 : 1);
    const f = a.face; f.on = pop(t, 0.03) * gone(t, 1.93, 0.07); const st = hold(t, 0.31, 0.33, 0.66, 0.74); f.wide = 1 + 0.35 * st; f.dot = 1 - 0.55 * st; f.mouth = st > 0.2 ? 'oh' : pose > 0.2 ? 'smile' : 'flat'; f.mw = pose > 0.2 ? 1.25 : 1; if (pose > 0.4) { f.eyes(0); f.happy = true; } f.blush = pose * 0.9; f.brows = 1; f.up = st + 0.4 * pose; f.roll = 0.12 * pose * (t > 1.1 ? 1 : -1); f.blink(t, 0.62);
  },
});
gag('休', {
  cues: [[0.10, 'snore'], [1.42, 'pon', { pitch: 9, gain: 0.8 }], [1.46, 'boing', { gain: 0.5 }]],
  fx: [[0.55, (a) => a.sign('休', 0.30, 0.04, { size: 0.22, up: 0.55, right: 0.30, life: 1.35 })], [0.95, (a) => a.sign('休', 0.36, 0.02, { size: 0.32, up: 0.42, right: 0.14, life: 1.2 })], [1.44, (a, m) => m.rays(a.at(0.1 * a.S, a.eyes - 0.05 * a.S, a.thing.front + 0.3 * a.S), { size: 0.34 * a.S, n: 8 })]],
  act(a, t) {
    const sag = ramp(t, 0.05, 0.42) * (1 - ramp(t, 1.42, 1.46)), br = 0.5 - 0.5 * Math.cos(line(t, 0.42, 1.42) * 6.283 * 2), s = a.soft; s.squash(0.24 * sag + 0.05 * br * sag - 0.26 * hold(t, 1.42, 1.47, 1.52, 1.72) + hit(t, 1.56, 0.07)); s.lean = 0.34 * sag + 0.05 * br * sag; s.y = 0.16 * a.S * toss(t, 1.43, 1.66);
    const f = a.face; f.on = pop(t, 0.02) * gone(t, 1.94, 0.06); f.heavy = 0.9 * ramp(t, 0.04, 0.32); f.eyes(t > 0.34 && t < 1.42 ? 0 : 1); if (t > 1.42) f.heavy = 0; f.bubble = t < 1.42 ? ramp(t, 0.40, 0.56) * (0.22 + 0.36 * br) : 0; f.bubbleX = 0.06; f.mouth = t < 1.42 ? 'smile' : t < 1.58 ? 'oh' : 'flat'; f.mw = t < 1.42 ? 0.6 : 0.8; const wake = hold(t, 1.42, 1.44, 1.56, 1.6), shame = ramp(t, 1.58, 1.66); f.wide = 1 + 0.35 * wake; f.dot = 1 - 0.3 * wake; f.lx = 1.1 * shame; f.ly = -0.3 * shame; f.blush = shame; f.sweat = shame; f.sweatY = 0.1 * shame; f.brows = t > 1.42 ? 1 : 0; f.up = wake; f.frown = -0.8 * shame; f.roll = 0.14 * sag;
  },
});

// ───────────────────────────────────────────── groves
gag('林', {
  props: [P.tree, P.tree, { p: P.bird, free: true }],
  cues: [[0.20, 'pon'], [0.42, 'pon', { pitch: 4 }], [0.92, 'say', { who: 'child', pitch: 9, gain: 0.7 }], [1.30, 'say', { who: 'child', pitch: 12, gain: 0.7 }], [1.62, 'pof', { gain: 0.5 }]],
  fx: [[0.20, (a, m) => m.leaves(a.above(0.6, -0.3), { size: 0.4 * a.S, n: 5, quiet: true, floor: a.thing.y })], [0.42, (a, m) => m.leaves(a.above(0.6, 0.3), { size: 0.4 * a.S, n: 5, quiet: true, floor: a.thing.y })], [1.62, (a, m) => m.leaves(a.above(0.4), { size: 0.7 * a.S, n: 10, quiet: true, floor: a.thing.y })]],
  act(a, t) {
    a.soft.squash(hit(t, 0.20, 0.16) + hit(t, 0.42, 0.16) + 0.05 * hold(t, 0.4, 0.5, 1.5, 1.7)); for (let i = 0; i < 2; i++) { const k = show(t, 0.18 + i * 0.22, 1.6 + i * 0.05); a.size(1, k).top(i, i ? 0.30 : -0.30, -0.05, i * 0.05, k && 0.86, (i ? -1 : 1) * (0.05 + 0.03 * wave(t, 1.1, i * 0.4))); }
    const d = pop(t, 0.62, 0.55), fly = ramp(t, 1.55, 1.95); if (t > 0.6) a.top(2, 1.5 * (1 - d) - 1.6 * fly, 0.30 + 0.9 * (1 - d) * (1 - d) + 0.8 * fly, 0.25, 0.86, 0.1 * wave(t, 5) * (1 - d) + 0.12 * bump(t, 1.28, 1.42), Math.PI);
    const f = a.face; f.on = pop(t, 0.06) * gone(t, 1.93, 0.07); f.ly = 1; f.lx = -0.8 * hold(t, 0.22, 0.3, 0.42, 0.46) + 0.8 * hold(t, 0.46, 0.52, 0.85, 0.95) - 1.0 * fly; f.mouth = t < 0.9 ? 'oh' : 'smile'; f.brows = 1; f.up = 0.7; f.blink(t, 1.15);
  },
});
const WOOD_AT = [0.14, 0.28, 0.40, 0.50, 0.59, 0.67, 0.74, 0.80, 0.86], WOOD_X = [0, -0.34, 0.34, -0.62, 0.62, -0.18, 0.18, -0.48, 0.48];
gag('森', {
  props: [...Array(9).fill(P.tree), { p: P.bird, free: true }],
  cues: [...WOOD_AT.map((x, i): [number, 'pon', { pitch: number; gain: number }] => [x, 'pon', { pitch: i * 1.4, gain: 0.8 }]), [1.22, 'tick', { gain: 1 }], [1.34, 'thud'], [1.36, 'pof']],
  fx: [[1.34, (a, m) => { m.leaves(a.above(0.5), { size: 1.2 * a.S, n: 26, floor: a.thing.y }); m.puff(a.ground(0, 0.3), { size: 0.5 * a.S, n: 9, quiet: true }); }]],
  act(a, t) {
    let load = 0; for (let i = 0; i < 9; i++) load += ramp(t, WOOD_AT[i], WOOD_AT[i] + 0.06) / 9; const crash = ramp(t, 1.24, 1.36) * (1 - ramp(t, 1.5, 1.62)), s = a.soft; s.squash(0.30 * load * (1 - ramp(t, 1.36, 1.5)) + 0.30 * crash + 0.012 * shake(t, 12) * hold(t, 0.8, 0.9, 1.2, 1.26) - 0.12 * bump(t, 1.52, 1.78)); for (let i = 0; i < 9; i++) s.squash(hit(t, WOOD_AT[i], 0.03));
    for (let i = 0; i < 9; i++) { const k = pop(t, WOOD_AT[i]), u = line(t, 1.34, 1.80), d = Math.sign(WOOD_X[i] || (i % 2 ? 1 : -1)) * (0.5 + Math.abs(WOOD_X[i])); a.size(1, k).top(i, WOOD_X[i] * 0.9 + d * u * 1.6, -0.05 + (i > 4 ? 0.10 : 0) + 3.2 * u * (0.55 + 0.3 * dice(i)) * (1 - u) - 0.6 * u * u, i > 4 ? -0.16 : 0.02 * i, k * (i > 4 ? 0.8 : 0.72) * (1 - ramp(t, 1.62, 1.82)), -WOOD_X[i] * 0.45 - d * u * 4); }
    const b = pop(t, 1.0, 0.7), up = ramp(t, 1.36, 1.8); if (t > 0.98) a.top(9, 1.4 * (1 - b) - 0.9 * up, 0.92 + 0.9 * (1 - b) + 1.3 * up, 0.2, 0.72, 0.4 * up, Math.PI);
    const f = a.face; f.on = pop(t, 0.04) * gone(t, 1.93, 0.07); f.ly = 1 * hold(t, 0.14, 0.2, 0.62, 0.7); f.mouth = t < 0.5 ? 'oh' : t < 1.36 ? 'wavy' : 'flat'; f.brows = 1; f.frown = -0.9 * ramp(t, 0.4, 0.6) * (1 - ramp(t, 1.4, 1.5)); if (t > 0.66 && t < 1.18) { f.eyes(0); f.tight = true; } if (t > 1.18) { f.ly = 1; f.wide = 1.15; f.dot = 0.8; } if (t > 1.3 && t < 1.5) { f.eyes(0); f.tight = true; } f.sweat = hold(t, 0.55, 0.65, 1.3, 1.36); f.sweatY = 0.2 * line(t, 0.6, 1.3); f.blush = 0.8 * hold(t, 0.6, 0.8, 1.3, 1.4); f.blink(t, 1.75);
  },
});
