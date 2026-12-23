// Is this roughly the stroke we asked for? Generous on purpose: right direction and right place are enough.
import { STRIDE } from './shape.ts';

export interface Match {
  ok: boolean;
  /** 0 = nothing alike … 1 = spot on. */
  score: number;
  /** How much of the asked stroke was drawn (0.5 = stopped half way, the ink runs on by itself). */
  reach: number;
  /** How much of what was drawn belongs to it (0.7 = went on too far). */
  used: number;
  /** Drawn from the wrong end. */
  backwards: boolean;
}

const N = 24;
const U = new Float32Array(N * 2), I = new Float32Array(N * 2);

/** N even points along the first `part` of a polyline given as x,y every `stride` floats. Returns the full length. */
export function resample(src: Float32Array, start: number, count: number, stride: number, part: number, out: Float32Array, n = N): number {
  let total = 0;
  for (let i = 1; i < count; i++) total += Math.hypot(src[start + i * stride] - src[start + (i - 1) * stride], src[start + i * stride + 1] - src[start + (i - 1) * stride + 1]);
  const want = total * part;
  let k = 1, done = 0, seg = count > 1 ? Math.hypot(src[start + stride] - src[start], src[start + stride + 1] - src[start + 1]) : 0;
  for (let i = 0; i < n; i++) {
    const s = (want * i) / (n - 1);
    while (k < count - 1 && done + seg < s) {
      done += seg; k++;
      seg = Math.hypot(src[start + k * stride] - src[start + (k - 1) * stride], src[start + k * stride + 1] - src[start + (k - 1) * stride + 1]);
    }
    const a = start + (k - 1) * stride, b = count > 1 ? start + k * stride : a, f = seg > 1e-6 ? Math.min(1, Math.max(0, (s - done) / seg)) : 0;
    out[i * 2] = src[a] + (src[b] - src[a]) * f; out[i * 2 + 1] = src[a + 1] + (src[b + 1] - src[a + 1]) * f;
  }
  return total;
}

/** Cost of laying U over I (both N points): distance after forgiving a small shift, plus disagreement in direction. */
function cost(size: number): { far: number; turn: number; start: number } {
  let dx = 0, dy = 0;
  for (let i = 0; i < N; i++) { dx += U[i * 2] - I[i * 2]; dy += U[i * 2 + 1] - I[i * 2 + 1]; }
  dx /= N; dy /= N;
  let far = 0, turn = 0;
  for (let i = 0; i < N; i++) far += Math.hypot(U[i * 2] - I[i * 2] - dx * 0.6, U[i * 2 + 1] - I[i * 2 + 1] - dy * 0.6);
  let weight = 0;
  for (let i = 5; i < N; i++) { // direction over a fifth of the way: hands shake
    const ux = U[i * 2] - U[i * 2 - 10], uy = U[i * 2 + 1] - U[i * 2 - 9], ix = I[i * 2] - I[i * 2 - 10], iy = I[i * 2 + 1] - I[i * 2 - 9];
    const m = Math.hypot(ux, uy) * Math.hypot(ix, iy);
    if (m > 1e-9) { turn += (ux * ix + uy * iy) / m; weight++; }
  }
  return { far: far / N / size, turn: weight ? turn / weight : 1, start: Math.hypot(U[0] - I[0], U[1] - I[1]) };
}

/**
 * Compares a drawn line (x, y every `stride` floats) with one stroke of a shape (`ideal` holds SAMPLES*STRIDE floats from `at`).
 * `patience` 1 = first try; it grows with every miss, so that nobody gets stuck.
 */
export function matchStroke(drawn: Float32Array, points: number, ideal: Float32Array, at: number, samples: number, patience = 1, stride = 2): Match {
  const no: Match = { ok: false, score: 0, reach: 1, used: 1, backwards: false };
  if (points < 1) return no;
  const li = resample(ideal, at, samples, STRIDE, 1, I), lu = resample(drawn, 0, points, stride, 1, U);
  const mx = (I[0] + I[N * 2 - 2]) / 2, my = (I[1] + I[N * 2 - 1]) / 2;
  // Dots and very short strokes: being there is enough, even as a tap. Size counts by extent, small lines shake a lot.
  if (li < 0.2) {
    let ux = 0, uy = 0, wide = 0;
    for (let i = 0; i < N; i++) { ux += U[i * 2] / N; uy += U[i * 2 + 1] / N; wide = Math.max(wide, Math.hypot(U[i * 2] - U[0], U[i * 2 + 1] - U[1])); }
    const d = Math.hypot(ux - mx, uy - my), dir = (U[N * 2 - 2] - U[0]) * (I[N * 2 - 2] - I[0]) + (U[N * 2 - 1] - U[1]) * (I[N * 2 - 1] - I[1]);
    const tap = wide < 0.045, ok = d < 0.165 * patience && wide < Math.max(0.3, li * 2.2) * patience && (tap || dir > 0 || patience > 1.4);
    return { ok, score: ok ? 1 - d / (0.165 * patience) : 0, reach: 1, used: 1, backwards: !tap && dir < 0 };
  }
  if (lu < li * 0.28) return no;
  const size = Math.max(li, 0.3);
  let best: Match = no;
  // The whole line; or she stopped early; or she went on too far (somebody who draws 口 as one square still gets its first side).
  for (let k = 0; k < 16; k++) {
    const reach = k < 6 ? 1 - k * 0.1 : 1, used = k < 6 ? 1 : 0.91 * Math.pow(0.86, k - 6);
    const want = li * reach, have = lu * used;
    if (have > want * 2.1 || want > have * 1.75) continue;
    resample(ideal, at, samples, STRIDE, reach, I); resample(drawn, 0, points, stride, used, U);
    const c = cost(size), fit = 1 - c.far / (0.20 * patience) - Math.max(0, 0.9 - c.turn) * (0.75 / patience) - (1 - reach) * 0.55 - (1 - used) * 0.45 - Math.max(0, c.start - 0.10) * 1.1;
    const ok = c.far < 0.20 * patience && c.turn > 0.52 / patience && c.start < 0.27 * patience;
    if (ok && fit > best.score - (best.ok ? 0 : 9)) best = { ok: true, score: Math.max(0.01, Math.min(1, fit)), reach, used, backwards: false };
  }
  if (best.ok) return best;
  // From the wrong end? Show the way first; after a couple of misses let it pass.
  resample(ideal, at, samples, STRIDE, 1, I); resample(drawn, 0, points, stride, 1, U);
  for (let i = 0, j = N - 1; i < j; i++, j--) for (let c = 0; c < 2; c++) { const t = U[i * 2 + c]; U[i * 2 + c] = U[j * 2 + c]; U[j * 2 + c] = t; }
  const c = cost(size), back = c.far < 0.2 * patience && c.turn > 0.5 && c.start < 0.27 * patience;
  return { ...no, ok: back && patience > 1.5, score: back ? 0.2 : 0, backwards: back };
}
