/**
 * Scarf — two long tails of cloth. Points with a memory (Verlet), pulled by wind, weight and the way she moves; the ribbon hangs on them
 * like a puppet on its joints. One draw call, about 40 multiplications per point, no garbage.
 *
 * It is also her voice: she never speaks, the scarf does. mood:
 *   'free' in the wind · 'up' straight up, surprise · 'shy' wrapped once more, short · 'sad' drags · 'dance' both ends dance · 'flag' pulled towards `pull`
 */
import { INK } from '../core/look-palette';
import type { V3 } from '../kit/geo';
import { CH_ALWAYS, Geo, lerp, mix } from '../kit/geo';
import { U } from '../core/materials';
import { Puppet, Rig } from '../core/puppet';

const LONG = 15, SHORT = 9, N = LONG + SHORT; // 24 joints: the most a puppet can have
export const RED = INK.scarf, RED_DEEP = mix(INK.scarf, INK.sumi, 0.2);
/** Thin wool: the light comes through, so its red stays red on the side that is turned away from the sun. */
// And the one red that is never lost: far away the band is five pixels wide, and a contour on both sides would leave nothing of it. The narrower it is in the picture, the lighter the brush.
const THIN = 'shadeOf *= .55; tone *= .60; line *= mix(.36, 1., smoothstep(6., 21., .16 / (dep * uMpp)));';
export type ScarfMood = 'free' | 'up' | 'shy' | 'sad' | 'dance' | 'flag';

export interface ScarfSize { long: number; short: number; width: number }
const names = Array.from({ length: N }, (_, i) => `c${i}`);

function cloth(s: ScarfSize): Geo {
  const g = new Geo(41); g.paint({ word: CH_ALWAYS, kind: 'cloth', color: RED });
  // Rest pose: both tails lie along +Z, x = across, the short one 1 m to the side. Two rings per joint.
  const tail = (j0: number, n: number, len: number, x0: number) => {
    const id = g.newId(), rings = (n - 1) * 2, W = (t: number) => s.width * lerp(0.62, 1.12, Math.min(1, t * 1.25)) * 0.5, th = 0.006;
    for (const side of [1, -1]) {
      const v0 = g.nv; g.begin({ id });
      for (let r = 0; r <= rings; r++) {
        const t = r / rings, z = t * len, w = W(t), f = r / 2, a = Math.min(n - 1, Math.floor(f)), b = Math.min(n - 1, a + 1);
        for (let c = 0; c <= 2; c++) {
          const v = g.v(x0 + (c - 1) * w, side * th + (c === 1 ? 0.016 : 0), z), o = v * 4;
          g.bon[o] = j0 + a; g.bon[o + 1] = j0 + b; g.bon[o + 2] = Math.round((f - a) * 255);
          const band = t > 0.87 && t < 0.955 ? 1 : 0; if (band) { g.col[o] = 0xf4; g.col[o + 1] = 0xe6; g.col[o + 2] = 0xcf; }
        }
      }
      for (let r = 0; r < rings; r++) for (let c = 0; c < 2; c++) { const a = v0 + r * 3 + c, b = a + 1, d = a + 3, e = d + 1; if (side > 0) g.q(a, d, e, b); else g.q(a, b, e, d); }
      // Fringe.
      const e0 = v0 + rings * 3, w = W(1);
      for (let k = 0; k < 6; k++) { const x = x0 - w + (k / 6) * 2 * w, v = [g.v(x, side * th, len), g.v(x + w * 0.24, side * th, len), g.v(x + w * 0.12, side * th, len + 0.05)]; for (const q of v) { g.bon[q * 4] = g.bon[q * 4 + 1] = j0 + n - 1; g.bon[q * 4 + 2] = 0; } if (side > 0) g.t(v[0], v[2], v[1]); else g.t(v[0], v[1], v[2]); }
      void e0;
    }
    g.boned = true;
  };
  tail(0, LONG, s.long, 0); tail(LONG, SHORT, s.short, 1);
  return g;
}

export class Scarf extends Puppet<string> {
  /** Where the tails leave the neck, in the world, and which way they leave. Set before place(). */
  readonly root: [number, number, number] = [-0, -0, -0]; // (-0: from the start a list of fractions, see Joint)
  readonly out: [number, number, number] = [-0, -0, -1];
  /** Centre of her body on the ground, and height of the floor: the cloth keeps out of both. */
  bx = -0; bz = -0; floor = -0; bodyR = 0.2; brim = 0.2;
  mood: ScarfMood = 'free';
  /** For 'flag': where it is pulled to. */
  readonly pull: [number, number, number] = [-0, 1, -0];
  /** Extra shortening: 0 none .. 1 wrapped all the way round. */
  wrapped = -0;
  dt = -0;
  private p = new Float32Array(N * 3); private q = new Float32Array(N * 3); private clock = -0; private fresh = true;
  private readonly size: ScarfSize; private wrapNow = -0;

  constructor(size: ScarfSize = { long: 1.75, short: 0.72, width: 0.17 }) {
    super(new Rig(names.map((n, i) => [n, null, [i < LONG ? 0 : 1, 0, i < LONG ? (i / (LONG - 1)) * size.long : ((i - LONG) / (SHORT - 1)) * size.short]] as const)), cloth(size).bake(), { frag: THIN });
    this.size = size;
  }
  /**
   * For the rehearsal: once through every case (each mood, cloth on the ground, cloth against her body) before the browser makes the code fast.
   * Every case it meets for the first time later throws the fast code away again.
   */
  practise(): void {
    const { mood, floor, bx, bz } = this; this.lay(1, 1);
    for (const m of ['free', 'up', 'shy', 'sad', 'dance', 'flag'] as const) { this.mood = m; this.floor = this.root[1] - 0.05; this.bx = this.p[12] + 0.01; this.bz = this.p[14]; this.sim(1 / 60, 1); this.floor = floor; this.sim(1 / 60, 1); this.pose(1); }
    this.mood = mood; this.floor = floor; this.bx = bx; this.bz = bz; this.fresh = true;
  }
  /** Forget the past (after a cut). */
  reset(): void { this.fresh = true; }

  override stand(at: { readonly x: number; readonly y: number; readonly z: number }, m: { readonly yaw: number; readonly scale: number }): void { this.place(at, 0, m.scale); }
  override place(at: { readonly x: number; readonly y: number; readonly z: number }, yaw: number, scale: number): void {
    if (!this.size) return; // called by the parent constructor
    void at; void yaw;
    if (this.fresh || Math.abs(this.p[0] - this.root[0]) + Math.abs(this.p[2] - this.root[2]) > 1.2 * scale) this.lay(scale);
    let left = Math.min(this.dt, 0.05); this.dt = 0;
    while (left > 1e-5) { const h = Math.min(left, 1 / 58); this.sim(h, scale); left -= h; }
    this.pose(scale);
  }
  private lay(s: number, settle = 90): void {
    const { p, q, root, out } = this, sl = (this.size.long / (LONG - 1)) * s, ss = (this.size.short / (SHORT - 1)) * s;
    for (let i = 0; i < N; i++) { const k = i < LONG ? i * sl : (i - LONG) * ss, o = i * 3; p[o] = q[o] = root[0] + out[0] * k; p[o + 1] = q[o + 1] = root[1] - k * 0.25; p[o + 2] = q[o + 2] = root[2] + out[2] * k; }
    this.fresh = false; this.clock = 3.1;
    for (let i = 0; i < settle; i++) this.sim(1 / 60, s);
  }
  private sim(h: number, s: number): void {
    const { p, q, root, out, pull } = this, W = U.uWind.value, m = this.mood; this.clock += h;
    const t = this.clock, wantWrap = m === 'shy' ? 1 : this.wrapped; this.wrapNow += (wantWrap - this.wrapNow) * Math.min(1, h * 5);
    const sl = (this.size.long / (LONG - 1)) * s * (1 - 0.55 * this.wrapNow), ss = (this.size.short / (SHORT - 1)) * s * (1 - 0.4 * this.wrapNow);
    // Wind: a base stream, slow gusts and a ripple. All of them travel down the cloth: where every point is pulled the same way it hangs straight as a rod.
    // It streams in the lightest breeze, but when the wind stops (IV-4) it sinks.
    const still = m === 'sad' ? 0.05 : m === 'shy' ? 0.35 : 1, calm = Math.min(1, W.y * 5.5), wy = 0.35 * calm * calm * (3 - 2 * calm) + W.y * 1.25, blow = wy * still * 9 * s, gp = t * 0.9 + Math.sin(t * 0.37) * 2;
    const grav = (m === 'sad' ? -9 : m === 'up' ? 22 : m === 'dance' ? -1.5 : -4.6) * s;
    const drag = Math.exp(-h * (m === 'up' ? 5 : 2.6)), hh = h * h;
    // 'flag': across the pull, in the plane of the picture
    let fx = 0, fy = 0, fz = 0; if (m === 'flag') { const F = U.uFwd.value; fx = pull[1] * F.z - pull[2] * F.y; fy = pull[2] * F.x - pull[0] * F.z; fz = pull[0] * F.y - pull[1] * F.x; const l = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1; fx /= l; fy /= l; fz /= l; }
    for (let i = 0; i < N; i++) {
      const o = i * 3, long = i < LONG, k = long ? i / (LONG - 1) : (i - LONG) / (SHORT - 1);
      if (i === 0 || i === LONG) { p[o] = root[0]; p[o + 1] = root[1] - (long ? 0 : 0.02 * s); p[o + 2] = root[2]; q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2]; continue; }
      const ph = t * 5.2 - k * (long ? 9.5 : 5) + (long ? 0 : 1.9), rip = Math.sin(ph) * (0.35 + 0.65 * k), rip2 = Math.sin(ph * 0.63 + 1.3) * k;
      const gust = (0.62 + 0.38 * Math.sin(gp - k * 1.7)) * blow, roll = Math.sin(t * 2.9 - k * (long ? 6.0 : 3) + (long ? 0 : 1.1)) * (0.3 + 0.7 * k);
      let ax = W.x * gust, az = W.z * gust, ay = grav + rip * 5.5 * wy * still * s + gust * (0.42 + 0.12 * rip2) + roll * 0.62 * blow;
      ax += -W.z * rip2 * 4.2 * wy * still * s; az += W.x * rip2 * 4.2 * wy * still * s;
      if (m === 'dance') { const d = t * 9 + (long ? 0 : Math.PI); ay += (9 + Math.sin(d - k * 5) * 26) * s * (0.3 + k); ax += Math.cos(d * 0.5) * 9 * s * k; }
      // A strong wind that way: the cloth streams along `pull`, and waves run through it from the neck to the end, across the picture, so that one sees them.
      if (m === 'flag') { const w = t * 9.5 - k * (long ? 7.6 : 4.6) + (long ? 0 : 1.7), a = (Math.sin(w) + 0.45 * Math.sin(w * 0.53 + 1.1)) * (0.30 + 1.10 * k) * 30 * s; ax += pull[0] * 26 * s + fx * a; ay += pull[1] * 26 * s + fy * a; az += pull[2] * 26 * s + fz * a; }
      // surprise: it shoots up, but it is a ribbon, not a rod: it goes up in a zigzag
      if (m === 'up') { const F = U.uFwd.value, l = Math.sqrt(F.x * F.x + F.z * F.z) || 1, z = Math.sin(k * (long ? 13 : 8) - t * 7 + (long ? 0 : 2)) * 34 * s * (0.35 + 0.65 * k); ax = ax * 0.15 - (F.z / l) * z; az = az * 0.15 + (F.x / l) * z; }
      const vx = (p[o] - q[o]) * drag, vy = (p[o + 1] - q[o + 1]) * drag, vz = (p[o + 2] - q[o + 2]) * drag;
      q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2];
      p[o] += vx + ax * hh; p[o + 1] += vy + ay * hh; p[o + 2] += vz + az * hh;
    }
    // The first bit leaves the neck in a fixed direction, so it never folds into the collar.
    for (const f of FIRST) { const o = f * 3, L = f < LONG ? sl : ss; p[o] += (root[0] + out[0] * L - p[o]) * 0.5; p[o + 1] += (root[1] + out[1] * L - p[o + 1]) * 0.35; p[o + 2] += (root[2] + out[2] * L - p[o + 2]) * 0.5; }
    const R = this.bodyR * s, fl = this.floor + 0.02 * s, top = root[1] + 0.02 * s;
    for (let it = 0; it < 5; it++) {
      for (let i = 1; i < N; i++) {
        if (i === LONG) continue;
        const a = (i - 1) * 3, b = i * 3, L = i < LONG ? sl : ss, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, e = (d - L) / d;
        const pin = i === 1 || i === LONG + 1, ka = pin ? 0 : 0.5, kb = pin ? 1 : 0.5;
        p[a] += dx * e * ka; p[a + 1] += dy * e * ka; p[a + 2] += dz * e * ka; p[b] -= dx * e * kb; p[b + 1] -= dy * e * kb; p[b + 2] -= dz * e * kb;
      }
      // Cloth bends, it does not fold: two steps along it are never much shorter than two steps. The free end gives way more than what hangs on her neck.
      for (let i = 3; i < N; i++) {
        if (i >= LONG && i < LONG + 3) continue;
        const a = (i - 2) * 3, b = i * 3, L = (i < LONG ? sl : ss) * 1.82, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; if (d >= L) continue;
        const e = (d - L) / d * 0.30, f = e * 0.4; p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f; p[b] -= dx * e; p[b + 1] -= dy * e; p[b + 2] -= dz * e;
      }
      for (let i = 1; i < N; i++) {
        if (i === LONG) continue;
        const o = i * 3; if (p[o + 1] < fl) { p[o + 1] = fl; q[o] += (p[o] - q[o]) * 0.4; q[o + 2] += (p[o + 2] - q[o + 2]) * 0.4; }
        const hy = (p[o + 1] - top) / s;
        if ((i > 2 && i !== LONG + 1 && i !== LONG + 2 || hy > 0.1) && hy < 0.44) { const dx = p[o] - this.bx, dz = p[o + 2] - this.bz, d = Math.sqrt(dx * dx + dz * dz), r = hy < 0 ? R * (0.62 + 0.48 * Math.min(1, -hy / 0.4)) : (hy < 0.17 ? 0.185 : this.brim) * s; if (d < r) { const e = d > 1e-4 ? (r - d) / d : 1; p[o] += dx * e; p[o + 2] += dz * e; } }
      }
    }
  }
  /** Points to matrices: tangent, and a width axis carried along the ribbon so that it never flips over. */
  private pose(s: number): void {
    const { p, data } = this, rest = this.rig.rest, flag = this.mood === 'flag';
    // Her scarf is the one red that is never lost, also when she is as small as a thumb. Far away the band turns its broad side to us and is drawn wider, never under nine pixels of the paper, like the leaves; close by nothing changes.
    const e = U.uEye.value, ex = p[0] - e.x, ey = p[1] - e.y, ez = p[2] - e.z, band = (this.size.width * 0.95 * s * 900) / Math.max(1e-6, U.uMpp.value * Math.sqrt(ex * ex + ey * ey + ez * ez) * U.uRes.value.w), far = Math.max(0, Math.min(1, (24 - band) / 11)), wide = s * Math.min(1.9, Math.max(1, 9 / band)), turn = flag ? 0.55 : far * 0.50;
    for (let c = 0; c < 2; c++) {
      const i0 = c ? LONG : 0, n = c ? SHORT : LONG;
      // Start: the cloth stands on edge, so it is seen from the side.
      let wx = -this.out[0] * 0.25, wy = 1, wz = -this.out[2] * 0.25;
      for (let i = 0; i < n; i++) {
        const a = (i0 + Math.max(0, i - 1)) * 3, b = (i0 + Math.min(n - 1, i + 1)) * 3, o = (i0 + i) * 3, r = i0 + i;
        let tx = p[b] - p[a], ty = p[b + 1] - p[a + 1], tz = p[b + 2] - p[a + 2]; const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        // Lean slowly back to "on edge", and twist a little as the ripple passes.
        wy += 0.10; const tw = Math.sin(this.clock * 2.3 - i * 0.62 + c * 2) * 0.16; wx += -tz * tw; wz += tx * tw;
        if (turn > 0) { const F = U.uFwd.value; let cx = ty * F.z - tz * F.y, cy = tz * F.x - tx * F.z, cz = tx * F.y - ty * F.x; if (cx * wx + cy * wy + cz * wz < 0) { cx = -cx; cy = -cy; cz = -cz; } wx += cx * turn; wy += cy * turn - 0.18 * turn; wz += cz * turn; }      // broad side to the viewer: a pole has none
        const d = wx * tx + wy * ty + wz * tz; wx -= tx * d; wy -= ty * d; wz -= tz * d; const wl = Math.sqrt(wx * wx + wy * wy + wz * wz);
        if (wl < 1e-3) { wx = 0; wy = 1; wz = 0; } else { wx /= wl; wy /= wl; wz /= wl; }
        const nx = ty * wz - tz * wy, ny = tz * wx - tx * wz, nz = tx * wy - ty * wx, m = r * 12, k = r * 3, X = rest[k], Y = rest[k + 1], Z = rest[k + 2];
        // columns: x = width, y = normal, z = tangent
        data[m] = wx * wide; data[m + 1] = nx * s; data[m + 2] = tx * s; data[m + 3] = p[o] - wx * X * wide - (nx * Y + tx * Z) * s;
        data[m + 4] = wy * wide; data[m + 5] = ny * s; data[m + 6] = ty * s; data[m + 7] = p[o + 1] - wy * X * wide - (ny * Y + ty * Z) * s;
        data[m + 8] = wz * wide; data[m + 9] = nz * s; data[m + 10] = tz * s; data[m + 11] = p[o + 2] - wz * X * wide - (nz * Y + tz * Z) * s;
      }
    }
  }
}
const FIRST = [1, LONG + 1] as const;
export const at3 = (a: [number, number, number], x: number, y: number, z: number): void => { a[0] = x; a[1] = y; a[2] = z; };
export type { V3 };
