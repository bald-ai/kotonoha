/**
 * How paper things move. Ten ways of getting about, a few poses and a handful of small acts that every thing can do with whatever joints it has:
 * a cat bows with its back, a pear with all of itself.
 */
import type { Joint } from '../../core/puppet';
import type { Thing } from './thing';

export type Pose = 'stand' | 'sit' | 'lie' | 'swim' | 'air' | 'hang' | 'worn' | 'soggy';
export type Act = 'shake' | 'look' | 'bow' | 'jump' | 'eat' | 'sneeze' | 'spin' | 'cheer' | 'startle' | 'nod' | 'no' | 'dance' | 'sniff' | 'stretch' | 'proud' | 'stamp' | 'wobble' | 'peek';
export const LONG: Readonly<Record<Act, number>> = { shake: 0.95, look: 1.7, bow: 1.5, jump: 0.55, eat: 1.5, sneeze: 1.25, spin: 0.75, cheer: 1.2, startle: 0.8, nod: 0.8, no: 0.9, dance: 2.6, sniff: 1.4, stretch: 1.5, proud: 1.6, stamp: 1.0, wobble: 0.8, peek: 1.2 };

const S = Math.sin, PI = Math.PI;
/** 0 → 1 between a and b. */
const ramp = (t: number, a: number, b: number): number => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const bump = (t: number, a: number, b: number): number => (t <= a || t >= b ? 0 : S(((t - a) / (b - a)) * PI));
const hold = (t: number, a: number, b: number, c: number, d: number): number => ramp(t, a, b) * (1 - ramp(t, c, d));
const add = (j: Joint | undefined, k: 'rx' | 'ry' | 'rz' | 'x' | 'y' | 'z', v: number): void => { if (j) j[k] += v; };

/** Wings and arms: side = 1 left, -1 right. Folded against the body, or beating. */
function wings(t: Thing, open: number, beat: number): void {
  const J = t.J, L = J.wingL, R = J.wingR; if (!L || !R) return;
  const f = 1 - open; L.rz += -1.22 * f + beat; R.rz += 1.22 * f - beat; L.ry += 0.25 * f; R.ry -= 0.25 * f;
  if (J.tipL && J.tipR) { const u = 2.55 * f + beat * 0.7; J.tipL.rz += u; J.tipR.rz -= u; }
}

export function move(t: Thing, dt: number): void {
  const J = t.J, b = J.body!, h = J.head, g = t.gait, T = t.t, kind = t.gaitKind, u = t.tall, pose = t.pose, busy = t.act !== null;
  // one step is about as long as the thing is high
  const ph = (t.walked / Math.max(0.05, t.scale * u * 0.55)) * PI, sn = S(ph);
  t.air = 0;
  const br = S(T * 2.1) * 0.012;
  if (pose === 'soggy') { t.wet += (1 - t.wet) * Math.min(1, dt * 2); }
  const flying = pose === 'air', wet = pose === 'swim';

  if (flying) {
    if (J.wingL) { wings(t, 1, S(T * 15) * 0.75); add(J.bl, 'rx', 0.9); add(J.br, 'rx', 0.9); b.rx += 0.12; add(J.tail, 'rx', S(T * 15 + 1) * 0.1); } else { b.rz += S(T * 1.3) * 0.13; b.y += S(T * 1.9) * 0.05 * u; b.ry += S(T * 0.7) * 0.25; add(J.t1, 'rz', S(T * 3.1) * 0.35); add(J.t2, 'rz', S(T * 3.1 - 1) * 0.5); add(J.tail, 'rz', S(T * 2.7) * 0.28); add(J.tail, 'ry', S(T * 2.1) * 0.3); }
  } else if (wet) swim(t, T, g, b);
  else {
    switch (kind) {
      case 'walk': case 'crawl': case 'legs': walk(t, T, ph, sn, g, b, h, br); break;
      case 'hop': case 'still': case 'fly': {
        const k = Math.abs(sn), up = kind === 'still' ? 0 : k * g; t.air = up * 0.30 * t.scale * u; b.sy += (up - 0.35 * g * (1 - k)) * 0.10; const w = 1 - (b.sy - 1) * 0.5; b.sx = b.sz = w; b.rz += S(ph * 0.5) * 0.10 * g; b.rx += 0.10 * g * k;
        for (const n of ['bl', 'br', 'fl', 'fr'] as const) add(J[n], 'rx', (n[0] === 'b' ? 0.8 : -0.7) * up);
        if (kind === 'still') { b.rz += S(T * 1.3) * 0.045; b.rx += S(T * 0.9 + 1) * 0.03; }
        break;
      }
      case 'waddle': b.rz += sn * 0.17 * g; b.rx += 0.06 * g; add(J.bl, 'rx', -sn * 0.8 * g); add(J.br, 'rx', sn * 0.8 * g); b.y += Math.abs(sn) * 0.02 * u * g; wings(t, 0.0, Math.max(0, S(T * 0.8 + 2) - 0.97) * 6 * S(T * 30) * 0.2); add(J.tail, 'rx', S(T * 1.7) * 0.06 + sn * 0.1 * g); if (h) h.rx -= Math.abs(S(ph)) * 0.18 * g; break;
      case 'scuttle': {
        // crabs go sideways, spiders do not care
        if (J.clawL) b.ry += 1.35 * g; b.y += Math.abs(S(ph * 2)) * 0.012 * g * u; b.rz += S(ph * 2) * 0.05 * g;
        let i = 0; for (const n of ['l1', 'l2', 'l3', 'l4'] as const) { const q = S(ph * 2 + i * 2.1) * g + S(T * 2.3 + i) * 0.04; add(J[n], 'rz', q * 0.30); add(J[n], 'ry', q * 0.2); i++; }
        i = 1; for (const n of ['r1', 'r2', 'r3', 'r4'] as const) { const q = S(ph * 2 + i * 2.1) * g + S(T * 2.1 + i) * 0.04; add(J[n], 'rz', -q * 0.30); add(J[n], 'ry', q * 0.2); i++; }
        add(J.armL, 'rz', 0.10 * S(T * 1.6) + 0.12 * g); add(J.armR, 'rz', -0.10 * S(T * 1.6 + 0.7) - 0.12 * g); add(J.clawL, 'rz', Math.max(0, S(T * 2.7) - 0.6) * 0.9); add(J.clawR, 'rz', -Math.max(0, S(T * 2.7 + 2) - 0.6) * 0.9); add(J.eyeL, 'rz', S(T * 1.1) * 0.12); add(J.eyeR, 'rz', S(T * 1.1 + 1) * 0.12); break;
      }
      case 'roll': {
        // rolls while it goes, and settles the right way up
        const r = Math.max(0.05, t.scale * u * 0.48), a = (t.walked - t.rolled) / r; t.roll += a; t.rolled = t.walked; if (g < 0.35) { const full = Math.round(t.roll / (2 * PI)) * 2 * PI; t.roll += (full - t.roll) * Math.min(1, dt * 5); }
        b.rx += t.roll; b.rz += S(T * 1.7) * 0.03 * (1 - g); break;
      }
      case 'swim': swim(t, T, g, b); b.rz += 0; break;
    }
  }
  if (h && kind !== 'swim') { h.ry += t.lookYaw * 0.75; h.rx += t.lookPitch * 0.6; } else if (!h && !wet) b.ry += t.lookYaw * 0.35 * (1 - g);
  add(J.jaw, 'rx', t.mouth * 0.5);
  if (pose === 'sit') { b.rx -= 0.42; b.y -= 0.10 * u; add(h, 'rx', 0.40); add(J.fl, 'rx', 0.42); add(J.fr, 'rx', 0.42); add(J.bl, 'rx', -0.95); add(J.br, 'rx', -0.95); }
  if (pose === 'lie') { const k = 0.21 * u; b.y -= J.fl || J.bl ? k : 0; add(J.fl, 'rx', -1.35); add(J.fr, 'rx', -1.35); add(J.bl, 'rx', 1.35); add(J.br, 'rx', 1.35); add(h, 'rx', 0.32 + br * 4); add(h, 'rz', 0.18); b.sy *= 1 + br * 1.5; if (!J.fl && !J.bl) b.rz += 0.25; }
  if (pose === 'worn') { b.rz += S(T * 1.9) * 0.02; }
  if (pose === 'hang') { b.rz += S(T * 2.4) * 0.10; b.rx += S(T * 1.9) * 0.06; }
  if (busy) act(t, b, h, u);
  // the paper gives: landings, pokes, surprises
  const q = t.squash; q.v += (-q.x * 260 - q.v * 11) * Math.min(dt, 0.033); q.x += q.v * Math.min(dt, 0.033); const s = Math.max(-0.35, Math.min(0.35, q.x)); b.sy *= 1 + s; b.sx *= 1 - s * 0.55; b.sz *= 1 - s * 0.55;
  if (t.wet > 0.4) { b.sy *= 1 - (t.wet - 0.4) * 0.22; b.sx *= 1 + (t.wet - 0.4) * 0.12; add(h, 'rx', (t.wet - 0.4) * 0.5); }
}

function walk(t: Thing, T: number, ph: number, sn: number, g: number, b: Joint, h: Joint | undefined, br: number): void {
  const J = t.J, u = t.tall;
  if (J.a0) { for (let i = 0; i < 8; i++) { const a = J[`a${i}`], c = J[`b${i}`], w = S(T * (1.7 + g * 5) + i * 0.8); add(a, 'rx', w * (0.13 + 0.30 * g)); add(c, 'rx', S(T * (1.7 + g * 5) + i * 0.8 - 0.9) * (0.18 + 0.35 * g)); } b.y += Math.abs(S(ph)) * 0.05 * u * g; b.rz += S(T * 1.1) * 0.04; return; }
  const four = !!J.fl, w = g * (four ? 0.62 : 0.55);
  if (four) { add(J.fl, 'rx', sn * w); add(J.fr, 'rx', -sn * w); add(J.bl, 'rx', -sn * w); add(J.br, 'rx', sn * w); b.y += Math.abs(S(ph)) * 0.016 * u * g; b.rz += sn * 0.03 * g; } else {
    add(J.bl, 'rx', sn * w); add(J.br, 'rx', -sn * w); add(J.armL, 'rx', -sn * w * 0.7); add(J.armR, 'rx', sn * w * 0.7); b.rz += sn * 0.07 * g; b.y += Math.abs(S(ph)) * 0.022 * u * g; add(J.armL, 'rz', S(T * 1.9) * 0.03); add(J.armR, 'rz', -S(T * 1.9) * 0.03);
  }
  b.sy *= 1 + br; add(h, 'rx', S(ph * 2) * 0.06 * g);
  const wag = t.happy; add(J.t1, 'ry', S(T * (2.0 + wag * 7)) * (0.28 + wag * 0.25)); add(J.t2, 'ry', S(T * (2.0 + wag * 7) - 0.8) * (0.34 + wag * 0.2)); add(J.t1, 'rx', S(T * 0.9) * 0.08);
  const e1 = Math.max(0, S(T * 0.63) - 0.965) * 22, e2 = Math.max(0, S(T * 0.47 + 2) - 0.965) * 22; add(J.earL, 'rz', -e1 * 0.5); add(J.earR, 'rz', e2 * 0.5);
}

function swim(t: Thing, T: number, g: number, b: Joint): void {
  const J = t.J, u = t.tall, f = 2.6 + g * 4.2, k = 0.6 + 0.4 * g; if (t.pose === 'swim' || t.gaitKind !== 'swim') b.y += S(T * 1.7) * 0.03 * u;
  if (J.s1 || J.tail) { b.ry += S(T * f) * 0.10 * k; add(J.head, 'ry', -S(T * f) * 0.08 * k); add(J.s1, 'ry', S(T * f - 0.8) * 0.20 * k); add(J.s2, 'ry', S(T * f - 1.5) * 0.28 * k); add(J.tail, 'ry', S(T * f - 2.2) * 0.42 * k); add(J.finL, 'rz', S(T * 3.1) * 0.25); add(J.finR, 'rz', -S(T * 3.1) * 0.25); for (const n of ['fl', 'fr', 'bl', 'br'] as const) add(J[n], 'rx', 0.5 * S(T * f + (n === 'fl' || n === 'br' ? 0 : PI)) * k); }
  else { b.rz += S(T * 1.4) * 0.06; b.rx += S(T * 1.1 + 1) * 0.04; }
  if (J.a0 && !J.b0) for (let i = 0; i < 6; i++) add(J[`a${i}`], 'rx', S(T * f - i * 0.4) * 0.22);
  if (J.a0 && J.b0) for (let i = 0; i < 8; i++) { add(J[`a${i}`], 'rx', S(T * 2.4 + i * 0.8) * 0.3); add(J[`b${i}`], 'rx', S(T * 2.4 + i * 0.8 - 0.9) * 0.35); }
}

function act(t: Thing, b: Joint, h: Joint | undefined, u: number): void {
  const J = t.J, x = t.actT, d = LONG[t.act!], e = hold(x, 0, 0.12, d - 0.2, d);
  switch (t.act) {
    case 'shake': { const w = S(x * 46) * 0.24 * e; b.rz += w; b.ry += S(x * 46 + 1) * 0.12 * e; add(h, 'rz', -w * 1.3); add(J.t1, 'ry', S(x * 40) * 0.8 * e); break; }
    case 'look': { const q = hold(x, 0.05, 0.3, 0.7, 0.9) * 0.8 - hold(x, 0.8, 1.05, 1.35, 1.6) * 0.8; if (h) h.ry += q; else b.ry += q * 0.6; break; }
    case 'bow': { const q = hold(x, 0.05, 0.45, 0.95, 1.4); if (h && J.fl) { h.rx += 0.55 * q; b.rx += 0.16 * q; add(J.fl, 'rx', -0.5 * q); add(J.fr, 'rx', -0.5 * q); } else { b.rx += 0.55 * q; add(h, 'rx', 0.35 * q); } break; }
    case 'jump': { const q = bump(x, 0.05, 0.42); t.air += q * 0.55 * t.scale * u; b.sy *= 1 + q * 0.10 - bump(x, 0, 0.08) * 0.15 - bump(x, 0.42, 0.55) * 0.16; for (const n of ['bl', 'br'] as const) add(J[n], 'rx', 0.7 * q); break; }
    case 'eat': { const q = hold(x, 0, 0.18, 1.2, 1.45), m = Math.abs(S(x * 11)); if (h) h.rx += (0.62 + m * 0.16) * q; else b.rx += (0.30 + m * 0.12) * q; add(J.jaw, 'rx', m * 0.4 * q); break; }
    case 'sneeze': { const a = hold(x, 0.05, 0.6, 0.66, 0.72), c = hold(x, 0.68, 0.74, 0.85, 1.15); if (h) h.rx += -0.55 * a + 0.6 * c; b.rx += -0.22 * a + 0.30 * c; b.sy *= 1 + 0.10 * a - 0.18 * c; t.air += bump(x, 0.70, 0.95) * 0.16 * t.scale * u; break; }
    case 'spin': b.ry += 2 * PI * ramp(x, 0, d); t.air += bump(x, 0, d) * 0.35 * t.scale * u; break;
    case 'cheer': { const q = Math.abs(S((x / d) * 2 * PI)); t.air += q * 0.38 * t.scale * u; if (J.wingL) wings(t, e, S(x * 30) * 0.5 * e); add(J.armL, 'rz', 2.0 * e); add(J.armR, 'rz', -2.0 * e); b.sy *= 1 + 0.06 * q; break; }
    case 'startle': { const q = bump(x, 0, 0.45); t.air += q * 0.45 * t.scale * u; b.sy *= 1 + 0.22 * hold(x, 0, 0.06, 0.3, 0.7); add(J.earL, 'rz', 0.3 * e); add(J.earR, 'rz', -0.3 * e); add(J.t1, 'rx', -0.6 * e); if (J.wingL) wings(t, e, S(x * 34) * 0.6 * e); add(J.armL, 'rz', 1.6 * e); add(J.armR, 'rz', -1.6 * e); break; }
    case 'nod': { const q = Math.abs(S(x * 7.9)) * e; if (h) h.rx += 0.30 * q; else b.rx += 0.20 * q; break; }
    case 'no': { const q = S(x * 14) * e; if (h) h.ry += 0.45 * q; else b.ry += 0.35 * q; break; }
    case 'dance': { const q = S(x * 4.8); b.rz += 0.16 * q * e; b.y += Math.abs(S(x * 4.8)) * 0.06 * u * e; add(h, 'rz', -0.20 * q * e); add(J.armL, 'rz', (0.9 + 0.5 * q) * e); add(J.armR, 'rz', (-0.9 + 0.5 * q) * e); if (J.wingL) wings(t, 0.5 * e, 0.25 * q * e); break; }
    case 'sniff': { const q = S(x * 26) * 0.05 * e; if (h) { h.rx += 0.25 * e + q; h.ry += S(x * 3) * 0.35 * e; } else { b.rx += 0.22 * e + q; b.ry += S(x * 3) * 0.3 * e; } add(J.tipJ, 'rx', q * 3); break; }
    case 'stretch': { const q = hold(x, 0.05, 0.5, 0.9, 1.4); if (J.fl) { b.rx += 0.28 * q; add(J.fl, 'rx', -0.9 * q); add(J.fr, 'rx', -0.9 * q); add(h, 'rx', -0.5 * q); add(J.t1, 'rx', -0.5 * q); } else { b.sy *= 1 + 0.2 * q; b.sx *= 1 - 0.08 * q; } if (J.wingL) wings(t, q, 0); break; }
    case 'proud': { b.rx -= 0.18 * e; add(h, 'rx', -0.22 * e); b.sy *= 1 + 0.06 * e; if (J.wingL) wings(t, 0.4 * e, 0); add(J.armL, 'rz', 0.7 * e); add(J.armR, 'rz', -0.7 * e); break; }
    case 'stamp': { const q = bump(x, 0.05, 0.35) + bump(x, 0.45, 0.75); add(J.br, 'rx', -0.9 * q); b.rz += 0.12 * q; add(J.armR, 'rz', -1.3 * e); add(J.armL, 'rz', 0.8 * e); break; }
    case 'wobble': b.rz += S(x * 16) * 0.22 * (1 - x / d); break;
    case 'peek': b.y -= 0.3 * u * hold(x, 0, 0.3, 0.8, 1.1); break;
  }
}
