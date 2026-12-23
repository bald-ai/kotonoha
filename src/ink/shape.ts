// Turns the bare centre lines of a character into brush movement: where the brush presses, travels, turns, lifts,
// how fast it goes, how much ink is left. No GPU here; everything ends up in one flat Float32Array of samples that
// the painter uploads as is. The same samples drive small world glyphs, the writing pad and the fuse animation.
import { End, Start } from './strokes.ts';
import type { GlyphDef, StrokeDef } from './strokes.ts';

/** Floats per sample: x, y, r (half width), u (distance travelled), dry 0..1, pool 0..1, t (seconds), id + R*8. */
export const STRIDE = 8;
/** Samples per stroke. Constant, so any stroke can be morphed into any other sample by sample. */
export const SAMPLES = 72;

export interface InkShape {
  /** strokes * SAMPLES * STRIDE floats. */
  data: Float32Array;
  strokes: number;
  /** Per stroke: start time, end time in seconds at natural writing speed. */
  times: Float32Array;
  /** Seconds the whole character takes at natural speed. */
  duration: number;
  /** Whose hand this is; also seeds the bristle marks. */
  seed: number;
}

export interface ShapeOptions {
  /** Same seed, same hand. Different seeds give the same character written another time. */
  seed?: number;
  /** Line weight, 1 = normal. */
  weight?: number;
  /** 0 = freshly dipped brush, 1 = running dry. Default 0.35. */
  thirst?: number;
}

/** The brush footprint is an ellipse leaning like this ＼ : it gives slanted heads and heavy feet. */
export const FOOT_ANGLE = Math.PI / 4;
export const FOOT_RATIO = 0.62;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (x: number) => Math.exp(-x * x);

/** Small deterministic hash, 0..1. */
export function hash(a: number, b = 0, c = 0): number {
  let h = Math.imul((a * 7919) | 0, 0x27d4eb2d) ^ Math.imul((b * 104729) | 0, 0x165667b1) ^ Math.imul((c * 1299709) | 0, 0x1b873593);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth 1D noise, -1..1. */
function wave(x: number, seed: number): number {
  const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f);
  return (hash(i, seed, 3) * (1 - t) + hash(i + 1, seed, 3) * t) * 2 - 1;
}

/** How wide the slanted footprint is when the brush moves in direction (tx, ty), relative to r. */
export function footWidth(tx: number, ty: number): number {
  const c = tx * Math.cos(FOOT_ANGLE) + ty * Math.sin(FOOT_ANGLE); // 1 when moving along ＼
  return Math.sqrt(c * c * FOOT_RATIO * FOOT_RATIO + (1 - c * c));
}

// scratch for flattening, big enough for the longest kana
const FINE = 1024;
const fx = new Float32Array(FINE), fy = new Float32Array(FINE), fs = new Float32Array(FINE), fd = new Float32Array(FINE);
const dirX = new Float32Array(SAMPLES), dirY = new Float32Array(SAMPLES);

/** Flattens a Bézier chain into the scratch arrays. Returns the number of points. */
function flatten(curve: Float32Array): number {
  const cubics = (curve.length - 2) / 6, per = Math.min(64, Math.floor((FINE - 1) / cubics));
  let n = 0;
  fx[n] = curve[0]; fy[n++] = curve[1];
  for (let k = 0; k < cubics; k++) {
    const o = k * 6;
    for (let j = 1; j <= per; j++) {
      const t = j / per, s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, e = t * t * t;
      fx[n] = a * curve[o] + b * curve[o + 2] + c * curve[o + 4] + e * curve[o + 6];
      fy[n++] = a * curve[o + 1] + b * curve[o + 3] + c * curve[o + 5] + e * curve[o + 7];
    }
  }
  fs[0] = 0;
  for (let i = 1; i < n; i++) fs[i] = fs[i - 1] + Math.hypot(fx[i] - fx[i - 1], fy[i] - fy[i - 1]);
  return n;
}

/**
 * Writes the SAMPLES samples of one stroke at `out[at]`. Returns its duration in seconds.
 * `id` separates strokes for the painter, `t0` is when it starts, `order` 0..1 how late in the character it comes.
 */
export function shapeStroke(def: StrokeDef, out: Float32Array, at: number, id: number, t0: number, order: number, o: Required<ShapeOptions>): number {
  const n = flatten(def.curve), L = fs[n - 1], W = def.width * o.weight, R = W / 2;
  // Sample density: denser where the line bends and where the brush lands or lifts.
  let sum = 0;
  fd[0] = 0;
  for (let i = 1; i < n; i++) {
    const a = Math.max(0, i - 4), b = Math.min(n - 1, i + 4), m = i;
    const ax = fx[m] - fx[a], ay = fy[m] - fy[a], bx = fx[b] - fx[m], by = fy[b] - fy[m];
    const bend = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) / Math.max(1e-4, (fs[b] - fs[a]) / 2);
    const s = fs[i], ends = bell(s / W) + bell((L - s) / W);
    sum += (fs[i] - fs[i - 1]) * (1 + Math.min(3, bend * 0.12) + ends * 1.2);
    fd[i] = sum;
  }
  for (let i = 0, k = 0; i < SAMPLES; i++) {
    const want = (sum * i) / (SAMPLES - 1);
    while (k < n - 2 && fd[k + 1] < want) k++;
    const f = Math.min(1, Math.max(0, (want - fd[k]) / Math.max(1e-9, fd[k + 1] - fd[k]))), p = at + i * STRIDE;
    out[p] = fx[k] + (fx[k + 1] - fx[k]) * f;
    out[p + 1] = fy[k] + (fy[k + 1] - fy[k]) * f;
    out[p + 3] = fs[k] + (fs[k + 1] - fs[k]) * f;
  }
  pressure(def, out, at, L, W, R, id, order, o);
  // Time: slow where the brush presses and turns, quick on the way out.
  const pace = 0.17 + 0.44 * Math.pow(L, 0.72);
  let clock = 0;
  out[at + 6] = 0;
  for (let i = 1; i < SAMPLES; i++) {
    const p = at + i * STRIDE, ds = out[p + 3] - out[p + 3 - STRIDE];
    clock += ds / speedAt(def, out[p + 3], L, W);
    out[p + 6] = clock;
  }
  for (let i = 0; i < SAMPLES; i++) { const p = at + i * STRIDE; out[p + 6] = t0 + (out[p + 6] / Math.max(1e-6, clock)) * pace; }
  return pace;
}

function speedAt(def: StrokeDef, s: number, L: number, W: number): number {
  let v = 1 - 0.62 * bell(s / (0.8 * W));
  for (const c of def.corners) v = Math.min(v, 1 - 0.68 * bell((s - c.u * L) / (0.7 * W)));
  const left = L - s;
  if (def.end === End.Stop || def.end === End.Dot) v = Math.min(v, 1 - 0.6 * bell(left / (0.8 * W)));
  else if (def.end === End.Press) v = Math.min(v, 1 - 0.55 * bell((s - 0.8 * L) / (0.8 * W))) + 0.5 * smooth(0.86 * L, L, s);
  else if (def.end !== End.Ring) v += 0.9 * smooth(L * 0.45, L, s);
  return Math.max(0.22, v);
}

/** Fills r, dry, pool and id from the way a stroke of this kind is written, and gives the ends their shape. */
function pressure(def: StrokeDef, out: Float32Array, base: number, L: number, W: number, R: number, id: number, order: number, o: Required<ShapeOptions>): void {
  const seed = o.seed * 131 + id * 17;
  const last = def.corners.length ? def.corners[def.corners.length - 1] : null;
  // The hook starts at the last turn, if that turn is near the end; otherwise it is a soft curl.
  const hookAt = last && L * (1 - last.u) < Math.max(3.2 * W, 0.3) ? last.u * L : L - Math.min(L * 0.4, 1.5 * W);
  const thirst = o.thirst * (0.75 + 0.5 * hash(seed, 1));
  // Landing: the tip touches down up and to the left, the belly follows. `head` is how long that takes.
  const dot = def.end === End.Dot, soft = def.start === Start.Soft; // soft = the rounder hand of hiragana
  const head = def.start === Start.Press && !dot && def.end !== End.Ring ? Math.min(L * 0.45, 0.56 * W) : 0;
  let hx = 0, hy = 0, hookX = 0, hookY = 0, belly = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const p = base + i * STRIDE, a = base + Math.max(0, i - 1) * STRIDE, b = base + Math.min(SAMPLES - 1, i + 1) * STRIDE;
    if (out[p + 3] <= head) { hx = out[p]; hy = out[p + 1]; }
    if (out[p + 3] <= hookAt) { hookX = out[p]; hookY = out[p + 1]; }
    const x = out[b] - out[a], y = out[b + 1] - out[a + 1], d = Math.hypot(x, y) || 1;
    dirX[i] = x / d; dirY[i] = y / d;
  }
  const reach = 1.42, tip = 0.08; // how far the tip points out of the belly, and how blunt it is
  const swing = def.end === End.Hook ? hookSwing(out, base, hookAt, hookX, hookY, soft ? 0.95 : 0.6) : 0;
  for (let i = 0; i < SAMPLES; i++) {
    const p = base + i * STRIDE, tx = dirX[i], ty = dirY[i], s = out[p + 3], left = L - s, flat = Math.abs(tx) * (1 - smooth(0.25, 0.75, Math.abs(ty))); // 1 = horizontal
    // The arm: heavy going down, light going across, lightest going up.
    let w = 1 - 0.3 * flat - 0.3 * smooth(0.15, 0.9, -ty);
    let dry = 0, pool = 0;

    // --- landing
    if (head > 0) {
      w += (0.03 + 0.3 * flat) * bell((s - head) / (0.95 * W));
      pool = Math.max(pool, 0.8 * bell(s / (0.8 * W)));
    } else if (soft && !dot) {
      w *= 0.62 + 0.38 * smooth(-0.1 * W, 0.8 * W, s);
      pool = Math.max(pool, 0.45 * bell(s / (0.7 * W)));
    }

    // --- turning: lift a little before, press on the corner
    for (const c of def.corners) {
      const x = (s - c.u * L) / W, k = Math.min(1, c.turn / 1.5) * (soft ? 0.25 : 1);
      w += k * (0.1 * bell((x - 0.1) / 0.6) - 0.07 * bell((x + 1.4) / 0.7));
      pool = Math.max(pool, 0.75 * k * bell(x / 0.7));
    }
    if (soft && def.corners.length > 1) w *= 1 - 0.2 * smooth(last!.u * L, last!.u * L - 0.8 * W, s); // わ れ ね: the lead-in is light

    // --- leaving
    const u = s / L;
    switch (def.end) {
      case End.Stop:
        if (def.joined) { pool = Math.max(pool, 0.3 * bell(left / (0.6 * W))); break; }
        w += (0.04 + 0.22 * flat) * bell((left - 0.15 * W) / (0.62 * W)) - 0.06 * bell((left - 1.7 * W) / (0.9 * W));
        pool = Math.max(pool, 0.85 * bell(left / (0.8 * W)));
        out[p + 1] += flat * W * (0.13 * smooth(0.95 * W, 0, left) - 0.05 * bell((left - 1.0 * W) / (0.5 * W))); // up, then press down
        break;
      case End.Sweep: {
        const from = L < 2.2 * W ? 0.1 : Math.max(0.34, 1 - (5.5 * W) / L), t = Math.max(0, (u - from) / (1 - from));
        w *= Math.pow(1 - Math.pow(t, 1.45), 0.86) + 0.02;
        dry += 0.5 * t * t * t;
        break;
      }
      case End.Press: { // ㇏ : bare tip, growing pressure, a heavy foot, then lift sideways
        const grow = 0.17 + 1.12 * Math.pow(smooth(-0.12, 0.84, u), 1.35), t = Math.max(0, (u - 0.74) / 0.26);
        w = grow * Math.pow(Math.max(0, 1 - Math.pow(t, 1.9)), 1.1) + 0.012;
        const out2 = 0.62 * W * t * t; // the foot runs out to the right, flatter than the leg
        out[p] += out2 * 0.96; out[p + 1] += out2 * 0.16;
        pool = Math.max(pool, 0.75 * bell((s - 0.8 * L) / (0.8 * W)));
        dry += 0.3 * smooth(0.85, 1, u);
        break;
      }
      case End.Hook: {
        const t = Math.max(0, (s - hookAt) / (L - hookAt));
        if (t > 0) {
          w = (soft ? 0.92 * Math.pow(1 - t, 1.25) : 1.12 * Math.pow(1 - t, 0.9)) + 0.015;
          // A bold line would swallow a short hook: let it reach further out, and away from the stroke it came from.
          const k = 1 + Math.max(0, (1.5 * W) / (L - hookAt) - 1) * t, a = swing * t, x = (out[p] - hookX) * k, y = (out[p + 1] - hookY) * k;
          out[p] = hookX + x * Math.cos(a) - y * Math.sin(a); out[p + 1] = hookY + x * Math.sin(a) + y * Math.cos(a);
        } else w *= soft ? 1 - 0.2 * smooth(hookAt - 1.4 * W, hookAt, s) : 1 + 0.1 * bell((s - hookAt) / (0.6 * W));
        pool = Math.max(pool, 0.6 * bell((s - hookAt) / (0.6 * W)));
        dry += 0.3 * t * t;
        break;
      }
      case End.Flick: {
        const from = Math.max(0.2, 1 - (4.2 * W) / L), t = Math.max(0, (u - from) / (1 - from));
        w = Math.max(w, 0.85) * (Math.pow(1 - Math.pow(t, 1.25), 0.9) + 0.02);
        dry += 0.55 * t * t;
        break;
      }
      case End.Dot: { // a drop: the tip lands, the belly follows
        const lean = 0.42 * W * Math.max(0, 1 - u / 0.6) ** 2;
        out[p] -= lean * 0.8; out[p + 1] -= lean * 0.6;
        w = (soft ? 0.16 : 0.06) + 1.08 * smooth(-0.08, soft ? 0.66 : 0.76, u) - 0.12 * smooth(0.8, 1, u);
        pool = 0.35 + 0.5 * u;
        break;
      }
      case End.Ring: w = 0.96 + 0.1 * Math.sin(u * 6.283); break;
      case End.Lift: w *= 1 - 0.55 * smooth(L - 2.4 * W, L, s); dry += 0.2 * smooth(L - 2.4 * W, L, s); break;
    }

    // --- ink left in the brush: runs out along long strokes, later strokes start with less
    const since = last && s > last.u * L ? s - last.u * L : s;
    dry += thirst * (0.12 + 0.35 * order + 0.95 * smooth(0.1, 1.7, since)) * (1 - pool);
    w *= 1 + 0.045 * wave(s * 9, seed) + 0.02 * wave(s * 31, seed + 5);

    let r = (R * w) / footWidth(tx, ty);
    if (head > 0 && s < head) { // the teardrop: from the bare tip to the full belly, always leaning like ＼
      const t = s / head;
      r = tip + (1 - tip) * t; // relative to the belly for now
      belly = -1;
    } else if (belly < 0) {
      belly = r;
      for (let q = base; q < p; q += STRIDE) {
        const k = 1 - out[q + 3] / head;
        out[q] = hx - k * reach * belly * Math.cos(FOOT_ANGLE); out[q + 1] = hy - k * reach * belly * Math.sin(FOOT_ANGLE);
        out[q + 2] *= belly;
      }
    }
    out[p + 2] = Math.max(0.0008, r);
    out[p + 4] = Math.min(1, Math.max(0, dry));
    out[p + 5] = Math.min(1, pool);
    out[p + 7] = id + Math.min(0.99, R * 8);
  }
}

/** How far to turn a hook so that it leaves the stroke at an angle of at least `least` radians. */
function hookSwing(out: Float32Array, base: number, hookAt: number, hx: number, hy: number, least: number): number {
  let bx = 0, by = 0;
  for (let i = 0; i < SAMPLES; i++) { const p = base + i * STRIDE; if (out[p + 3] < hookAt - 0.06 || i === 0) { bx = out[p]; by = out[p + 1]; } }
  const e = base + (SAMPLES - 1) * STRIDE, ax = bx - hx, ay = by - hy, cx = out[e] - hx, cy = out[e + 1] - hy;
  const angle = Math.atan2(ax * cy - ay * cx, ax * cx + ay * cy); // from the way back to the hook
  return Math.abs(angle) >= least ? 0 : Math.sign(angle || 1) * (least - Math.abs(angle));
}

/** The whole character, ready for the painter. Allocates once; cache the result. */
export function shapeGlyph(def: GlyphDef, options: ShapeOptions = {}): InkShape {
  const o = { seed: options.seed ?? 1, weight: options.weight ?? 1, thirst: options.thirst ?? 0.35 };
  const n = def.strokes.length, data = new Float32Array(n * SAMPLES * STRIDE), times = new Float32Array(n * 2);
  let t = 0;
  for (let i = 0; i < n; i++) {
    const took = shapeStroke(def.strokes[i], data, i * SAMPLES * STRIDE, i, t, n > 1 ? i / (n - 1) : 0, o);
    times[i * 2] = t; times[i * 2 + 1] = t + took;
    t += took + (i < n - 1 ? 0.11 : 0);
  }
  return { data, strokes: n, times, duration: t, seed: o.seed };
}
