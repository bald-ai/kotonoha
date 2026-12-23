/**
 * A long ribbon of cloth, one sign on every piece, no spaces: that is the puzzle (docs/acts/act2.md §5). Its nodes are on springs, the cloth between
 * them is made in the vertex shader.
 *
 *   const r = new Ribbon(ctx, { text: 'にわには…', word, cell: 1.15, a, b, sag: 0.9, signs, lamps, sounds: ['ni', 'wa', …] });
 *   r.knot(4, true)                 // pinched between cloth 4 and cloth 5: there he breathes
 *   r.stone(0, '庭', 2)             // an old stone's rubbing lies over cloths 0 and 1 (null takes it away)
 *   r.emerge(mouth, 3)              // it comes out of somebody's mouth and hangs itself up
 *   r.lie(k, path)                  // the evening wind lays it on the water
 *   r.gap(i, out), r.mid(i, n, out) // where a gap is, where the middle of n cloths is
 */
import { Vector3, Vector4, type InstancedMesh, type Mesh } from 'three';
import { worldMaterial, type WorldMaterialOptions } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import type { InkGlyphs } from '../ink';
import { CH_ALWAYS, curve, type V3 } from '../kit/geo';
import type { Lamp, Lamps } from './a2s4.lamps';

const HEAD = (n: number) => /* glsl */ `
uniform vec4 uL[${n}]; uniform vec4 uR[${n}]; uniform vec4 uC[${n}];   // left and right end of every cloth (w = knot there) · lies 0..1, limp, lit, how much of it is there
uniform vec4 uClo;                                                    // half height, wind, how large the cloths are (1 = as in the garden), unused
RIBBON_IO vec4 vClo;`;
const VERT = (n: number) => /* glsl */ `
{ int i = int(uv.x + .5); float u = position.x, v = position.y; vec4 L = uL[i], R = uR[i], S = uC[i]; vec3 P, a; float hf = uClo.x, pin, k;
  if (position.z < .5) { P = mix(L.xyz, R.xyz, u); a = R.xyz - L.xyz; float pl = L.w * (1. - smoothstep(.0, .30, u)), pr = R.w * (1. - smoothstep(.0, .30, 1. - u)); pin = max(pl, pr); }
  else { int j = min(i + 1, ${n - 1}); vec4 Q = uL[j]; P = mix(R.xyz, Q.xyz, u); a = uR[j].xyz - L.xyz; pin = R.w; S.w = min(S.w, uC[j].w); S.yz = mix(S.yz, uC[j].yz, u); }
  a = normalize(a + vec3(1e-4, 0., 0.)); vec3 U = normalize(mix(vec3(0., 1., 0.), vec3(0., .06, -1.), S.x)); U = normalize(U - a * dot(U, a)); vec3 M = cross(a, U);
  float h = hf * (1. - .80 * pin) * S.w * (1. - .10 * S.y), id = float(i) + u, t = uTime;
  float fl = (sin(t * 2.3 + id * 1.9) * .55 + sin(t * 3.7 - id * 2.7 + v * 1.4) * .45) * (.030 + .075 * uClo.y) * uClo.z * (1. - pin) * (1. - S.x);
  P += U * v * h + M * (fl * (.6 - .5 * v) + pin * .055 * uClo.z * sin(v * 8. + float(i)));
  P.y -= S.y * .13 * uClo.z * sin(u * 3.1416) * (1. - .3 * v) + S.x * .0; P += U * S.y * -.05 * v;
  P.y += S.x * (.020 * sin(t * 1.7 + id * 2.1) + .015 * sin(t * 2.6 + P.x * 1.4 + P.z));
  wp = P; n = normalize(M + a * (fl * 3.5) * -1. + U * fl * 1.2); vClo = vec4(u, v, S.z, S.y + pin * 4.); if (S.w < .02) wp = vec3(0., -80., 0.); }`;
const SURF = /* glsl */ `
{ float v = vClo.y, lit = vClo.z, limp = min(fract(vClo.w * .25) * 4., 1.), av = abs(v); limp = vClo.w > 1.01 ? 0. : limp;
  float weave = textureLod(uPaperT, vec2(W.x * .34, W.y * 1.9), 1.).a - .5, line_ = smoothstep(.035, .012, abs(av - .865)) + smoothstep(.022, .006, abs(av - .775)) * .8, hem = smoothstep(.95, .99, av);
  C *= 1. + weave * .10; C = mix(C, vec3(.23, .36, .58), min(line_, 1.) * .80); C *= 1. - .16 * hem; extra = min(line_, 1.) * .34 + .04 * smoothstep(.1, .3, weave);
  C = mix(C, C * vec3(.66, .72, .86), limp * .75); float glow = lit * smoothstep(1.1, -1.2, v); C = mix(C, C * vec3(1.10, .97, .74), glow * uNight.x * .9); emit = 0.; line = mix(line, line * 1.1, lit); }`;

export interface RibbonOpts {
  text: string; word: number; /** width of one cloth, metres */ cell: number; /** half height */ half?: number; /** from here to there, along the middle of the cloth */ a: V3; b: V3; sag: number;
  signs: InkGlyphs; /** edge of a sign */ size?: number; lamps: Lamps; sounds: readonly string[]; /** size of a lamp */ lamp?: number; /** extra length of a knot, metres */ slack?: number; color?: string;
}
/** What the glyph sheet keeps: written directly, a call per sign and frame would make garbage. */
interface Attr { pos: { array: Float32Array; needsUpdate: boolean }; rot: { array: Float32Array; needsUpdate: boolean } }
/** 0-2 right, 3-5 up, 6-8 front of a cloth · 9-11 along it (not of length 1), 12 how far it lies, 13 its length · 14-22 used by at() · 23-26 the same as a turn */
const F = new Float64Array(28);
function lay(): void {
  let ax = F[9], ay = F[10], az = F[11]; const l = Math.sqrt(ax * ax + ay * ay + az * az) || 1, w = F[12]; ax /= l; ay /= l; az /= l; F[13] = l;
  let bx = 0, by = 1 - w + 0.06 * w, bz = -w, q = Math.sqrt(by * by + bz * bz) || 1; by /= q; bz /= q; const d = by * ay + bz * az; bx -= ax * d; by -= ay * d; bz -= az * d; q = Math.sqrt(bx * bx + by * by + bz * bz) || 1; bx /= q; by /= q; bz /= q;
  const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, t = ax + by + nz; F[0] = ax; F[1] = ay; F[2] = az; F[3] = bx; F[4] = by; F[5] = bz; F[6] = nx; F[7] = ny; F[8] = nz;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); F[26] = 0.25 / s; F[23] = (bz - ny) * s; F[24] = (nx - az) * s; F[25] = (ay - bx) * s; }
  else if (ax > by && ax > nz) { const s = 2 * Math.sqrt(1 + ax - by - nz); F[26] = (bz - ny) / s; F[23] = 0.25 * s; F[24] = (bx + ay) / s; F[25] = (nx + az) / s; }
  else if (by > nz) { const s = 2 * Math.sqrt(1 + by - ax - nz); F[26] = (nx - az) / s; F[23] = (bx + ay) / s; F[24] = 0.25 * s; F[25] = (ny + bz) / s; }
  else { const s = 2 * Math.sqrt(1 + nz - ax - by); F[26] = (ay - bx) / s; F[23] = (nx + az) / s; F[24] = (ny + bz) / s; F[25] = 0.25 * s; }
}

export class Ribbon {
  readonly n: number; readonly text: readonly string[]; readonly mesh: Mesh; readonly knots: InstancedMesh; readonly slabs: InstancedMesh; readonly lamps: Lamp[] = []; readonly first: number; readonly firstStone: number;
  /** A knot after cloth i (1 .. n-1): wanted, and as it is. */
  readonly want: Float32Array; readonly k: Float32Array;
  /** A little pinch where the pointer is. */
  hover = 0;
  /** 0 = every cloth the same, 1 = lit by what it says, per cloth. */
  readonly lit: Float32Array; readonly limp: Float32Array; readonly here: Float32Array; readonly lies: Float32Array;
  /** Stones on it: first cloth → sign. */
  readonly stones: { at: number; len: number; sign: string; k: number; on: boolean }[] = [];
  gust = 0; wind = 0.2;
  /** Everything hangs as it should: springs are given their time. */
  private readonly L: Float32Array; private readonly R: Float32Array; private readonly vL: Float32Array; private readonly vR: Float32Array;
  private readonly uL: Float32Array; private readonly uR: Float32Array; private readonly uC: Float32Array; private readonly clo: Vector4;
  private t = 0; private out = 1; private readonly mouth = new Vector3(); private path: V3[] | null = null; private layK = 0;
  readonly half: number; readonly size: number; private readonly slack: number; private readonly sc: number;

  constructor(readonly ctx: SceneCtx, readonly o: RibbonOpts) {
    const n = (this.n = [...o.text].length), half = (this.half = o.half ?? o.cell * 0.5); this.text = [...o.text]; this.size = o.size ?? o.cell * 0.82; this.slack = o.slack ?? 0.30;
    this.want = new Float32Array(n + 1); this.k = new Float32Array(n + 1); this.lit = new Float32Array(n); this.limp = new Float32Array(n); this.here = new Float32Array(n).fill(1); this.lies = new Float32Array(n);
    this.L = new Float32Array(n * 3); this.R = new Float32Array(n * 3); this.vL = new Float32Array(n * 3); this.vR = new Float32Array(n * 3); this.uL = new Float32Array(n * 4); this.uR = new Float32Array(n * 4); this.uC = new Float32Array(n * 4); this.sc = Math.min(1, o.cell); this.clo = new Vector4(half, 0.2, this.sc, 0);
    // cloths, and the short bridges between them
    const g = ctx.geo(41); g.paint({ kind: 'paper', color: o.color ?? '#efe6d2', word: o.word, line: 'normal' });
    { const s = g.begin(), id = g.newId(); void id; const NU = 8, NV = 4; for (let i = 0; i < n; i++) { const grid = (nu: number, flag: number) => { const v0 = g.nv; for (let a = 0; a <= nu; a++) for (let b = 0; b <= NV; b++) g.v(a / nu, (b / NV) * 2 - 1, flag, i, 0); for (let a = 0; a < nu; a++) for (let b = 0; b < NV; b++) { const q = v0 + a * (NV + 1) + b; g.q(q, q + NV + 1, q + NV + 2, q + 1); } }; grid(NU, 0); if (i < n - 1) grid(2, 1); } g.end(s); }
    const mo: WorldMaterialOptions = { double: true, head: HEAD(n), vert: VERT(n), surface: SURF, uniforms: { uL: { value: this.uL }, uR: { value: this.uR }, uC: { value: this.uC }, uClo: { value: this.clo } } }, m = worldMaterial(mo);
    m.vertexShader = m.vertexShader.replace('RIBBON_IO', 'out'); m.fragmentShader = m.fragmentShader.replace('RIBBON_IO', 'in');
    this.mesh = ctx.prop(g, { material: ctx.own(m), shadow: false }); this.mesh.frustumCulled = false; this.mesh.name = 'ribbon';
    // knots: the cloth tied to itself, two ears
    const q = ctx.geo(42); q.group(() => { q.sphere(1, { seg: 10 }).scale(0.105, 0.135, 0.10); for (const s of [-1, 1]) q.sheet(4, 2, (u, v) => { const w = 0.055 + 0.085 * u; return [s * (0.05 + 0.13 * u) + (v - 0.5) * 0.02, 0.10 + 0.24 * u + (v - 0.5) * w * s * 0.9, 0.05 + 0.05 * Math.sin(u * 3)]; }, { double: true }); }, { kind: 'paper', color: '#f3ead6', word: o.word, line: 'normal', oneId: true });
    this.knots = ctx.instances(q, Array.from({ length: n - 1 }, () => ({ at: [0, -80, 0] as V3 })), { shadow: false }); this.knots.frustumCulled = false; this.knots.name = 'knots';
    // rubbings of the old stones: slate, a little larger than what they cover
    const z = ctx.geo(43); z.group(() => { z.box(1, 1, 0.05, { bevel: 0.02 }).move(0, -0.5, 0); }, { kind: 'stone', color: '#2c2f35', word: CH_ALWAYS, line: 'bold' });
    this.slabs = ctx.instances(z, Array.from({ length: 5 }, () => ({ at: [0, -80, 0] as V3 })), { shadow: false }); this.slabs.frustumCulled = false; this.slabs.name = 'rubbings';
    this.first = o.signs.count; this.text.forEach((c, i) => o.signs.add(c, { position: [0, -80, 0], size: this.size, style: 'ink', hand: this.text.indexOf(c) < i ? 1 : 0, wet: 0.15 }));
    this.firstStone = o.signs.count; for (let i = 0; i < 5; i++) o.signs.add('庭', { position: [0, -80, 0], size: 0.9, style: 'paint', color: [0.97, 0.93, 0.83], opacity: 0 });
    for (let i = 0; i < n; i++) { const l = o.lamps.add(o.sounds[i]); l.cord = 0.10 * this.sc; this.lamps.push(l); }
    this.settle(); ctx.onUpdate((dt) => this.update(dt));
  }

  // ---------------------------------------------------------------- what can be done with it
  knot(i: number, on: boolean): void { this.want[i] = on ? 1 : 0; this.bump(i, 1.4); }
  isKnot(i: number): boolean { return this.want[i] > 0.5; }
  knotList(): number[] { const o: number[] = []; for (let i = 1; i < this.n; i++) if (this.want[i] > 0.5) o.push(i); return o; }
  /** Somebody touched it here. */
  bump(i: number, v: number): void { const a = Math.max(0, Math.min(this.n - 1, i - 1)), b = Math.min(this.n - 1, i); this.vR[a * 3 + 1] += v; this.vL[b * 3 + 1] += v; for (const c of [a, b]) this.lamps[c].vy += v * 1.2; }
  /** Lays a rubbing over `len` cloths; `sign` null takes it off again. */
  stone(at: number, sign: string | null, len = 1): void { const s = this.stones.find((x) => x.at === at && x.on); if (sign === null) { if (s) s.on = false; return; } if (s) s.on = false; let f = this.stones.find((x) => !x.on && x.k < 0.02); if (!f) { if (this.stones.length >= 5) f = this.stones.find((x) => !x.on)!; else { f = { at, len, sign, k: 0, on: true }; this.stones.push(f); } } f.at = at; f.len = len; f.sign = sign; f.on = true; f.k = 0.01; this.o.signs.setChar(this.firstStone + this.stones.indexOf(f), sign); this.bump(at, -1.6); this.bump(at + len, -1.6); }
  stoneAt(cloth: number): { at: number; len: number; sign: string } | null { for (const s of this.stones) if (s.on && cloth >= s.at && cloth < s.at + s.len) return s; return null; }
  /** Out of a mouth, first sign first. */
  async emerge(from: Vector3, seconds: number): Promise<void> { this.mouth.copy(from); this.out = 0; this.here.fill(0); for (let i = 0; i < this.n; i++) for (const [a, v] of [[this.L, this.vL], [this.R, this.vR]] as const) { a[i * 3] = from.x; a[i * 3 + 1] = from.y; a[i * 3 + 2] = from.z; v[i * 3] = v[i * 3 + 1] = v[i * 3 + 2] = 0; } await this.ctx.tween(seconds, (k) => { this.out = k; }, (x) => x); this.out = 1; }
  /** 0 = hangs .. 1 = lies along these points. */
  lie(k: number, path: readonly V3[] | null): void { this.layK = k; if (path && !this.path) this.path = curve(path, 60); if (!path) this.path = null; }
  get hidden(): boolean { return !this.mesh.visible; } set hidden(v: boolean) { this.mesh.visible = !v; }
  gap(i: number, out: Vector3): Vector3 { const { L, R } = this, r = (i - 1) * 3, l = i * 3; out.x = (R[r] + L[l]) / 2; out.y = (R[r + 1] + L[l + 1]) / 2; out.z = (R[r + 2] + L[l + 2]) / 2; return out; }
  mid(i: number, n: number, out: Vector3): Vector3 { const { L, R } = this, a = i * 3, b = (i + n - 1) * 3; out.x = (L[a] + R[b]) / 2; out.y = (L[a + 1] + R[b + 1]) / 2; out.z = (L[a + 2] + R[b + 2]) / 2; return out; }

  // ---------------------------------------------------------------- where everything hangs
  private total(): number { let s = this.n * this.o.cell; for (let i = 1; i < this.n; i++) s += this.k[i] * this.slack; return s; }
  /** Point at length F[20] of F[21], hanging or lying (F[22]): into F[k .. k + 2]. Numbers travel in F, so that nothing is made while it hangs there. */
  private at(k: number): void {
    const { a, b, sag } = this.o, u = F[20] / F[21], w = F[22]; let x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), z = a[2] + (b[2] - a[2]) * u;
    if (w > 0 && this.path) { const p = this.path, f = u * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), e = f - i, q = p[i], r = p[i + 1]; x += (q[0] + (r[0] - q[0]) * e - x) * w; y += (q[1] + (r[1] - q[1]) * e - y) * w + Math.sin(w * Math.PI) * 1.6; z += (q[2] + (r[2] - q[2]) * e - z) * w; }
    F[k] = x; F[k + 1] = y; F[k + 2] = z;
  }
  /** Springs have come to rest. */
  settle(): void { for (let i = 1; i < this.n; i++) this.k[i] = this.want[i]; for (const s of this.stones) s.k = s.on ? 1 : 0; this.step(0, true); for (const l of this.lamps) l.jump(); }
  private step(dt: number, now = false): void {
    const { n, L, R, vL, vR, k, want } = this, S = this.total(), cell = this.o.cell, h = Math.min(dt, 0.05), sub = Math.max(1, Math.ceil(h * 120)), e = h / sub, t = this.t, back = 1 - Math.exp(-14 * (now ? 1 : dt)), seen = this.mesh.visible ? 1 : 0; let s = 0; F[21] = S;
    for (let i = 0; i < n; i++) {
      const w = this.lies[i], out = this.out >= 1 ? 1 : Math.max(0, Math.min(1, (this.out * (n + 5) - i) / 5)), y = out * out * (3 - 2 * out);
      // between two knots every word hangs in its own small bow
      let g0 = i; while (g0 > 0 && want[g0] < 0.5) g0--; let g1 = i + 1; while (g1 < n && want[g1] < 0.5) g1++; const m = g1 - g0, bow = m < n ? this.sc * Math.min(0.30, 0.045 * m * m) * Math.min(1, (g0 > 0 ? k[g0] : 1) * (g1 < n ? k[g1] : 1)) * (1 - w) : 0;
      F[22] = w; F[20] = s; this.at(14); F[20] = s + cell; this.at(17); const u0 = (i - g0) / m, u1 = (i + 1 - g0) / m, sway = this.sc * (1 - w) * (0.018 + 0.05 * this.wind + 0.20 * this.gust);
      let ax = F[14], ay = F[15] - bow * 4 * u0 * (1 - u0) + Math.sin(t * 1.25 + i * 0.55) * sway, az = F[16] + Math.sin(t * 0.9 + i * 0.4) * sway * 1.6, bx = F[17], by = F[18] - bow * 4 * u1 * (1 - u1) + Math.sin(t * 1.25 + (i + 1) * 0.55) * sway, bz = F[19] + Math.sin(t * 0.9 + (i + 1) * 0.4) * sway * 1.6;
      if (y < 1) { const c = this.mouth, arc = Math.sin(y * Math.PI) * 1.5; ax = c.x + (ax - c.x) * y; ay = c.y + (ay - c.y) * y + arc; az = c.z + (az - c.z) * y; bx = c.x + (bx - c.x) * y; by = c.y + (by - c.y) * y + arc; bz = c.z + (bz - c.z) * y; }
      const i3 = i * 3;
      if (now || y < 1) { L[i3] = ax; L[i3 + 1] = ay; L[i3 + 2] = az; R[i3] = bx; R[i3 + 1] = by; R[i3 + 2] = bz; vL[i3] = vL[i3 + 1] = vL[i3 + 2] = vR[i3] = vR[i3 + 1] = vR[i3 + 2] = 0; } else for (let q = 0; q < sub; q++) {
        const K = 95, D = 8.5; vL[i3] += ((ax - L[i3]) * K - vL[i3] * D) * e; vL[i3 + 1] += ((ay - L[i3 + 1]) * K - vL[i3 + 1] * D) * e; vL[i3 + 2] += ((az - L[i3 + 2]) * K - vL[i3 + 2] * D) * e; vR[i3] += ((bx - R[i3]) * K - vR[i3] * D) * e; vR[i3 + 1] += ((by - R[i3 + 1]) * K - vR[i3 + 1] * D) * e; vR[i3 + 2] += ((bz - R[i3 + 2]) * K - vR[i3 + 2] * D) * e;
        for (let c = 0; c < 3; c++) { L[i3 + c] += vL[i3 + c] * e; R[i3 + c] += vR[i3 + c] * e; }
      }
      this.here[i] = this.out >= 1 ? this.here[i] + (seen - this.here[i]) * back : Math.min(1, y * 1.6);
      s += cell + (i < n - 1 ? k[i + 1] * this.slack : 0);
    }
  }
  private readonly litNow = new Float32Array(16); private readonly limpNow = new Float32Array(16);
  private quiet = false; private readonly shown = new Float32Array(32).fill(-1);
  private update(dt: number): void {
    const on = this.mesh.visible; if (!on && this.quiet) return; this.quiet = !on; // nobody sees it
    this.t += dt; const { n, k, want, L, R, o, stones } = this, G = o.signs as unknown as Attr, gp = G.pos.array, gr = G.rot.array, kM = this.knots.instanceMatrix.array as Float32Array, zM = this.slabs.instanceMatrix.array as Float32Array, up = 1 - Math.exp(-15 * dt), down = 1 - Math.exp(-10 * dt), lit = 1 - Math.exp(-7 * dt), lim = 1 - Math.exp(-5 * dt), { uL, uR, uC, half, first } = this;
    this.knots.visible = this.slabs.visible = on;
    for (let i = 1; i < n; i++) { const w = want[i] > 0.5 ? 1 : this.hover === i ? 0.30 : 0; k[i] += (w - k[i]) * (w > k[i] ? up : down); if (k[i] < 0.004) k[i] = 0; }
    for (let i = 0; i < n; i++) this.lies[i] = Math.max(0, Math.min(1, this.layK * 2.2 - (i / n) * 1.2));
    this.clo.y = this.wind + this.gust * 2; this.step(dt);
    for (let i = 0; i < stones.length; i++) { const s = stones[i]; s.k += ((s.on ? 1 : 0) - s.k) * (1 - Math.exp(-(s.on ? 12 : 16) * dt)); }
    for (let i = 0; i < n; i++) {
      const a = i * 3, h = this.here[i], w = this.lies[i]; this.litNow[i] += (this.lit[i] - this.litNow[i]) * lit; this.limpNow[i] += (this.limp[i] - this.limpNow[i]) * lim; const limp = this.limpNow[i];
      const j = i * 4; uL[j] = L[a]; uL[j + 1] = L[a + 1]; uL[j + 2] = L[a + 2]; uL[j + 3] = i > 0 ? k[i] : 0; uR[j] = R[a]; uR[j + 1] = R[a + 1]; uR[j + 2] = R[a + 2]; uR[j + 3] = i < n - 1 ? k[i + 1] : 0; uC[j] = w; uC[j + 1] = limp; uC[j + 2] = this.litNow[i]; uC[j + 3] = on ? h : 0;
      // the sign lies on the cloth
      F[9] = R[a] - L[a]; F[10] = R[a + 1] - L[a + 1]; F[11] = R[a + 2] - L[a + 2]; F[12] = w; lay(); let hid = 0; for (let q = 0; q < stones.length; q++) { const s = stones[q]; if (i >= s.at && i < s.at + s.len && s.k > hid) hid = s.k; }
      const x = (L[a] + R[a]) / 2, y = (L[a + 1] + R[a + 1]) / 2 - limp * 0.13 * this.sc, z = (L[a + 2] + R[a + 2]) / 2, off = 0.05 * this.sc + 0.02 * w, g = (first + i) * 4;
      gp[g] = x + F[6] * off; gp[g + 1] = y + F[7] * off + w * 0.04; gp[g + 2] = z + F[8] * off; gp[g + 3] = this.size * Math.max(0.05, h); gr[g] = F[23]; gr[g + 1] = F[24]; gr[g + 2] = F[25]; gr[g + 3] = F[26]; const see = on ? h * (1 - hid) * (1 - 0.35 * limp) : 0; if (Math.abs(see - this.shown[i]) > 0.002) { this.shown[i] = see; o.signs.setOpacity(first + i, see); }
      const l = this.lamps[i]; l.hx = x - F[3] * half * 0.98; l.hy = y - F[4] * half * 0.98 * h; l.hz = z - F[5] * half * 0.98 + 0.04 * this.sc; l.sizeTo = on && h > 0.6 && w < 0.1 ? (o.lamp ?? 0.6) : 0;
      if (i < n - 1) { const kn = k[i + 1] * (on ? h : 0), q = i * 16, v = kn < 0.35 ? 0 : (kn - 0.35) / 0.65, s = v * (half / 0.55), r = a, e = a + 3; kM[q] = F[0] * s; kM[q + 1] = F[1] * s; kM[q + 2] = F[2] * s; kM[q + 4] = F[3] * s; kM[q + 5] = F[4] * s; kM[q + 6] = F[5] * s; kM[q + 8] = F[6] * s; kM[q + 9] = F[7] * s; kM[q + 10] = F[8] * s; kM[q + 12] = (R[r] + L[e]) / 2 + F[6] * 0.04 * this.sc; kM[q + 13] = v ? (R[r + 1] + L[e + 1]) / 2 + F[7] * 0.04 * this.sc : -80; kM[q + 14] = (R[r + 2] + L[e + 2]) / 2 + F[8] * 0.04 * this.sc; }
    }
    for (let i = 0; i < 5; i++) {
      const s = stones[i], q = i * 16, g = (this.firstStone + i) * 4, v = s && on ? s.k * this.here[s.at] : 0; if (!s || v < 0.02) { zM[q + 13] = -80; zM[q] = zM[q + 5] = zM[q + 10] = 0.001; if (this.shown[16 + i] !== 0) { this.shown[16 + i] = 0; o.signs.setOpacity(this.firstStone + i, 0); } continue; }
      const a = s.at * 3, b = (s.at + s.len - 1) * 3, w = this.lies[s.at]; F[9] = R[b] - L[a]; F[10] = R[b + 1] - L[a + 1]; F[11] = R[b + 2] - L[a + 2]; F[12] = w; lay(); const len = F[13], X = (L[a] + R[b]) / 2, Y = (L[a + 1] + R[b + 1]) / 2, Z = (L[a + 2] + R[b + 2]) / 2;
      const pop = 1 + 0.10 * Math.sin(Math.min(1, v) * Math.PI), sx = (len + 0.06) * pop, sy = half * 2 * 1.10 * pop, off = 0.085 + w * 0.05 + (1 - Math.min(1, v)) * 0.8;
      zM[q] = F[0] * sx; zM[q + 1] = F[1] * sx; zM[q + 2] = F[2] * sx; zM[q + 4] = F[3] * sy; zM[q + 5] = F[4] * sy; zM[q + 6] = F[5] * sy; zM[q + 8] = F[6]; zM[q + 9] = F[7]; zM[q + 10] = F[8]; zM[q + 12] = X + F[6] * off; zM[q + 13] = Y + F[7] * off + w * 0.06; zM[q + 14] = Z + F[8] * off;
      gp[g] = X + F[6] * (off + 0.045); gp[g + 1] = Y + F[7] * (off + 0.045) + w * 0.06; gp[g + 2] = Z + F[8] * (off + 0.045); gp[g + 3] = half * 1.86 * pop; gr[g] = F[23]; gr[g + 1] = F[24]; gr[g + 2] = F[25]; gr[g + 3] = F[26]; const see = Math.min(1, v); if (Math.abs(see - this.shown[16 + i]) > 0.002) { this.shown[16 + i] = see; o.signs.setOpacity(this.firstStone + i, see); }
    }
    G.pos.needsUpdate = G.rot.needsUpdate = true; if (on || this.was) { this.knots.instanceMatrix.needsUpdate = this.slabs.instanceMatrix.needsUpdate = true; } this.was = on;
  }
  private was = true;
}
