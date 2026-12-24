/**
 * て, the Hand. It lives in the pool. It lifts out what she asked for, sets it down, and has opinions. Never a voice, never a face.
 *
 *   const hand = new Hand(ctx.ch('て'));  ctx.actor(hand, [x, waterLevel, z]);
 *   hand.scale = 0.62;                     // 1 = about a metre and a half above the water with its arm; 6 = as big as a house
 *   await hand.rise();                     // out of the water; hand.sink() puts it back
 *   hand.settle('offer');                  // a pose from now on
 *   await hand.play('wave');               // once
 *   hand.hold('palm', out)                 // where a thing on the open palm stands · 'pinch' between two fingers · 'top' above the fingertips
 *
 * One mesh with soft joints, water running down it in the shader. The camera of this place never turns, but the hand does.
 */
import { GLSL3, RawShaderMaterial, Vector4, type Mesh, type Vector3 } from 'three';
import { WORLD_FRAG, WORLD_VERT } from '../../core/look';
import { JOINTS_MAX, U } from '../../core/materials';
import { Rig, type JointDef } from '../../core/puppet';
import { bump, hold, Performer, ramp, wave, type Clips } from '../../chars/perform';
import { Geo, smoothstep, type V3 } from '../../kit/geo';
import { ease } from '../../core/ease';
import { OWN_HEAD, ownEnd } from './night';

type Finger = 'i' | 'm' | 'r' | 'p';
/** Finger: base, length, thickness, lean outwards. Palm faces the viewer, thumb on the right. */
const F: Record<Finger, { at: V3; len: number; w: number; out: number }> = { i: { at: [0.158, 0.505, 0.01], len: 0.47, w: 0.053, out: -0.07 }, m: { at: [0.052, 0.53, 0.0], len: 0.53, w: 0.055, out: 0 }, r: { at: [-0.054, 0.515, 0.0], len: 0.48, w: 0.052, out: 0.06 }, p: { at: [-0.152, 0.465, 0.012], len: 0.37, w: 0.045, out: 0.15 } };
const T = { at: [0.135, 0.12, 0.05] as V3, dir: [0.80, 0.60, 0.10] as V3, len: 0.40, w: 0.064 };
const K1 = 0.44, K2 = 0.74; // where a finger bends
const defs: JointDef[] = [['arm', null, [0, -0.55, 0]], ['palm', 'arm', [0, 0, 0]]];
for (const f of ['i', 'm', 'r', 'p'] as const) { const { at, len } = F[f]; defs.push([f + '0', 'palm', at], [f + '1', f + '0', [at[0], at[1] + len * K1, at[2]]], [f + '2', f + '1', [at[0], at[1] + len * K2, at[2]]]); }
const tp = (k: number): V3 => [T.at[0] + T.dir[0] * T.len * k, T.at[1] + T.dir[1] * T.len * k, T.at[2] + T.dir[2] * T.len * k];
defs.push(['t0', 'palm', T.at], ['t1', 't0', tp(K1)], ['t2', 't1', tp(K2)]);
const RIG = new Rig(defs);
type J = 'arm' | 'palm' | `${Finger}${0 | 1 | 2}` | 't0' | 't1' | 't2';

function model(word: number): Geo {
  const g = new Geo(33); g.paint({ kind: 'matte', color: '#3b72ad', word, line: 'bold' });
  const id = g.newId(), j = RIG.id as Record<string, number>;
  /** ring by ring: [height, half width, half depth, joint a, joint b, weight, foam] */
  const body: [number, number, number, number, number, number][] = [];
  for (let k = 0; k <= 20; k++) { // forearm and palm are one sleeve
    const y = -1.15 + (k / 20) * 1.72, u = (y + 0.02) / 0.55, arm = y < 0.02;
    const w = arm ? 0.135 + 0.075 * smoothstep(-0.05, -0.9, y) : 0.135 + 0.095 * Math.sin(Math.min(1, u * 0.62) * Math.PI * 0.92 + 0.10), d = arm ? 0.105 + 0.075 * smoothstep(-0.05, -0.9, y) : 0.105 - 0.045 * smoothstep(0.55, 1, u);
    body.push([y, w * (y > 0.5 ? 1 - (y - 0.5) * 2.2 : 1), d * (y > 0.5 ? 1 - (y - 0.5) * 4.5 : 1), j.arm, j.palm, smoothstep(-0.10, 0.10, y)]);
  }
  const paintV = (v: number, a: number, b: number, w: number, along: number, around: number, foam: number) => { const o = v * 4; g.bon[o] = a; g.bon[o + 1] = b; g.bon[o + 2] = Math.round(w * 255); g.uvs[v * 2] = along; g.uvs[v * 2 + 1] = around; g.col[o + 3] = Math.round((1 - foam) * 255); };
  const N = 18, s0 = g.begin({ id, joint: j.arm });
  const rows: number[] = body.map(([y, w, d, a, b, k]) => { const v0 = g.nv; for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2, x = Math.sin(t), z = Math.cos(t), sq = 1 / Math.pow(Math.abs(x) ** 2.6 + Math.abs(z) ** 2.6, 1 / 2.6), bx = y > 0.05 ? 0.012 * Math.sin(y * 5) : 0; const v = g.v(x * sq * w + bx, y, z * sq * d * (z > 0 && y > 0.08 && y < 0.42 ? 0.86 : 1)); paintV(v, a, b, k, y + 1.2, i / N, 0); } return v0; });
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < N; i++) g.q(rows[r] + i, rows[r] + i + 1, rows[r + 1] + i + 1, rows[r + 1] + i);
  { const v0 = rows[rows.length - 1], c = g.v(0.005, 0.585, 0); paintV(c, j.palm, j.palm, 0, 1.75, 0.5, 0); for (let i = 0; i < N; i++) g.t(v0 + i, v0 + i + 1, c); }
  { const v0 = rows[0], c = g.v(0, -1.24, 0); paintV(c, j.arm, j.arm, 0, 0, 0.5, 1); for (let i = 0; i <= N; i++) paintV(v0 + i, j.arm, j.arm, 0, 0, i / N, 1); for (let i = 0; i < N; i++) g.t(v0 + i + 1, v0 + i, c); }   // the end of the arm is foam: when it goes for a walk one can see it
  g.end(s0);
  // ── fingers: tubes that swell at the pads and end in foam
  const finger = (P: (t: number) => V3, n: V3, b: V3, len: number, w: number, J0: number, seed: number) => {
    const s = g.begin({ id: g.newId(), joint: J0 }), M = 11, R = 17, rr: number[] = [];
    for (let k = 0; k <= R; k++) {
      const t = -0.13 + (k / R) * 1.13, cap = Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.86) / 0.142) ** 2)), pad2 = 1 + 0.10 * bumpAt(t, 0.24, 0.14) + 0.07 * bumpAt(t, 0.60, 0.10) + 0.16 * bumpAt(t, 0.88, 0.13) - 0.05 * bumpAt(t, K1, 0.05), rad = w * (1 - 0.14 * Math.max(0, t)) * pad2 * cap, c = P(t), v0 = g.nv;
      const near = 0.075, jt = t < K1 - near ? 0 : t < K1 + near ? (t - K1 + near) / (2 * near) : t < K2 - near ? 1 : t < K2 + near ? 1 + (t - K2 + near) / (2 * near) : 2, a = Math.min(1, Math.floor(jt)), wgt = smoothstep(0, 1, jt - a);
      for (let i = 0; i <= M; i++) { const q = (i / M) * Math.PI * 2, x = Math.sin(q) * rad, z = Math.cos(q) * rad, v = g.v(c[0] + n[0] * x + b[0] * z, c[1] + n[1] * x + b[1] * z, c[2] + n[2] * x + b[2] * z); if (t < 0) paintV(v, j.palm, J0, smoothstep(-0.13, 0.02, t), 1.7 + t * len, i / M, 0); else paintV(v, J0 + a, J0 + a + 1, wgt, 1.7 + t * len, i / M, smoothstep(0.60, 0.98, t)); }
      rr.push(v0);
    }
    for (let k = 0; k < R; k++) for (let i = 0; i < M; i++) g.q(rr[k] + i, rr[k] + i + 1, rr[k + 1] + i + 1, rr[k + 1] + i);
    g.end(s);
    // the tip breaks into foam: a few small bubbles sunk into it, so that the edge is a wave's and not a bone's
    const tip = P(0.97), up: V3 = [P(1)[0] - P(0.9)[0], P(1)[1] - P(0.9)[1], P(1)[2] - P(0.9)[2]], ul = Math.hypot(...up);
    for (let c = 0; c < 6; c++) { const a = seed + c * 1.13, r = w * (0.40 - c * 0.035), ox = Math.sin(a) * w * 0.50, oz = Math.cos(a) * w * 0.50, k = (c % 3) * 0.45 - 0.55; const part = g.ico(r, 1, { id, joint: J0 + 2, color: '#f4f8f6' }); part.move(tip[0] + n[0] * ox + b[0] * oz + up[0] / ul * w * k, tip[1] + n[1] * ox + b[1] * oz + up[1] / ul * w * k, tip[2] + n[2] * ox + b[2] * oz + up[2] / ul * w * k); for (let v = part.v0; v < part.v1; v++) { g.col[v * 4 + 3] = 0; g.uvs[v * 2] = 9; } }
  };
  for (const f of ['i', 'm', 'r', 'p'] as const) { const { at, len, w } = F[f]; finger((t) => [at[0], at[1] + len * t, at[2]], [1, 0, 0], [0, 0, 1], len, w, j[f + '0'], at[0] * 20); }
  finger((t) => tp(t), [T.dir[1], -T.dir[0], 0], [0, 0, 1], T.len, T.w, j.t0, 1);
  return g;
}
const bumpAt = (t: number, c: number, w: number): number => Math.exp(-(((t - c) / w) ** 2));

const HEAD_F = OWN_HEAD + /* glsl */ `uniform vec4 uHandFx; // x = how much of it is still water (0) or quiet (1), y = flash, z = metres per unit, w = own light at night
`;
const SURFACE = /* glsl */ `
  { float al = uv.x, ar = uv.y, tm = uTime * .55, tip = 1. - ao; ao = 1.;
    vec4 a1 = texture(uNoise, vec2(al * .40 + tm * .5, ar * 1.0)), a2 = texture(uNoise, vec2(al * 1.3 + tm * 1.1, ar * 2.0 + .3));
    vec3 V3 = normalize(uEye - W); float rim = 1. - max(dot(N, V3), 0.);
    float band = fract(ar * 3. + (a1.r - .5) * 1.1 + al * .22), up2 = .5 + .5 * N.y;
    vec3 deep = vec3(.13, .30, .60), midb = vec3(.25, .50, .77), pale = vec3(.62, .82, .90);
    C = mix(deep, midb, smoothstep(.30, .36, band) * smoothstep(1., .94, band)); C = mix(C, pale, smoothstep(.52, .90, rim + (a2.r - .5) * .25) * .75);
    float q = ar * 11. + (a1.g - .5) * 2.4, qi = floor(q), qf = abs(fract(q) - .5) * 2., sg = texture(uNoise, vec2(al * .55 + tm * (.8 + .4 * fract(qi * .37)) + qi * .37, qi * .131)).g;
    float wd = .24 * smoothstep(.46, .66, sg), ln = (1. - smoothstep(wd * .5, wd + fwidth(q) * 2., qf)) * step(.012, wd);
    float foam = smoothstep(.36, .52, tip + (a2.g - .5) * .55); if (al > 8.) foam = 1.;
    float scal = smoothstep(.30, .42, tip + (a2.g - .5) * .55) * (1. - foam);
    C = mix(C, deep * .8, scal); C = mix(C, vec3(.95, .975, .97), max(ln * .92, foam)); C = mix(C, vec3(1.), uHandFx.y);
    ownC = C;
  }`;
/** Un-named it is almost bare paper: only its lines are drawn. */
const FRAG = /* glsl */ `tone *= mix(.42, 1., smoothstep(-20., 40., flood));` + ownEnd('uHandFx.w');

export type HandAct = 'open' | 'offer' | 'cup' | 'fist' | 'pinch' | 'point' | 'scissors' | 'ring' | 'listen' | 'shrug' | 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'thumb' | 'legs' | 'beak' | 'rest' | 'wave' | 'five' | 'wag' | 'squeeze' | 'twitch' | 'crack' | 'snip' | 'tap' | 'empty' | 'chop' | 'heart' | 'hide';

export class Hand extends Performer<J, HandAct> {
  readonly fx = { uHandFx: { value: new Vector4(0, 0, 1, 0.55) } };
  /** 0 = under the water .. 1 = up. */
  up = 0;
  /** Lean of the whole arm: towards the viewer, to the side; turn. Poses are added on top. */
  leanX = 0; leanZ = 0; turnY = 0; tiltX = 0;
  /** Where the water is. */
  level = 0;
  private walkT = 0;
  constructor(word: number) {
    super('hand', RIG as Rig<J>, model(word).bake(), 'cup'); this.greets = false;
    (this.body.mesh as Mesh).material = new RawShaderMaterial({
      name: 'hand of water', glslVersion: GLSL3, defines: { PUPPET: 1, JOINTS: JOINTS_MAX }, uniforms: { ...U, uJ: (this.body.mesh.material as RawShaderMaterial).uniforms.uJ, ...this.fx },
      vertexShader: WORLD_VERT, fragmentShader: WORLD_FRAG.replace('//#HEAD', () => HEAD_F).replace('//#SURFACE', () => SURFACE).replace('//#FRAG', () => FRAG),
    });
    this.spring(9, 0.62, 'arm'); this.spring(13, 0.7, 'palm'); this.spring(20, 0.62, 'i0', 'm0', 'r0', 'p0', 't0'); this.spring(22, 0.7, 'i1', 'm1', 'r1', 'p1', 't1', 'i2', 'm2', 'r2', 'p2', 't2');
    this.visible = false;
  }
  private curl(f: Finger, k: number, spread = 0): void { const g = this.g; g[`${f}0`].rx = 1.42 * k; g[`${f}1`].rx = 1.62 * k; g[`${f}2`].rx = 1.05 * k; g[`${f}0`].rz = F[f].out * (1 - k * 0.7) + spread; }
  /** Curl of index, middle, ring, little finger, 0 straight .. 1 closed. */
  private all(i: number, m = i, r = m, p = r, spread = 0): void { this.curl('i', i, -spread); this.curl('m', m, -spread * 0.25); this.curl('r', r, spread * 0.4); this.curl('p', p, spread * 1.1); }
  /** Thumb: folded across the palm 0..1, bent 0..1, lifted away -1..1 */
  private thumb(over: number, bent = 0, away = 0): void { const g = this.g; g.t0.rz = 0.75 * over - 0.45 * away; g.t0.rx = 0.75 * over; g.t0.ry = -0.5 * over; g.t1.rz = 0.75 * bent; g.t1.rx = 0.35 * bent; g.t2.rz = 0.6 * bent; }
  /** Palm to the sky, fingers behind the thing it carries, like the back of a chair. */
  private tray(k: number): void { this.g.palm.rx = -1.12 * k; }

  protected readonly clips: Clips<Hand, HandAct> = {
    open: { d: 0, f: (p, t) => { p.all(0.10 + 0.03 * wave(t, 0.4), 0.08, 0.10, 0.14, 0.05); p.thumb(0, 0.1, 0.3); p.g.palm.rz = 0.03 * wave(t, 0.23); } },
    rest: { d: 0, f: (p, t) => { p.all(0.22 + 0.03 * wave(t, 0.3), 0.26, 0.30, 0.34); p.thumb(0.15, 0.2); p.g.palm.rx = 0.25 + 0.05 * wave(t, 0.21); p.g.palm.ry = 0.4; } },
    offer: { d: 0, f: (p, t) => { p.tray(1); const b = 0.02 * wave(t, 0.4); p.all(0.20 + b, 0.18 + b, 0.19 + b, 0.24 + b, 0.13); p.thumb(0, 0.05, 0.35); p.g.palm.rx += b; } },
    cup: { d: 0, f: (p, t) => { p.tray(1); const b = 0.03 * wave(t, 0.5); p.all(0.52 + b, 0.50 + b, 0.52 + b, 0.56 + b, -0.02); p.thumb(0.30, 0.45); } },
    fist: { d: 0, f: (p) => { p.all(0.98, 1, 1, 1); p.thumb(1, 0.75); } },
    pinch: { d: 0, f: (p, t) => { p.all(0.50 + 0.01 * wave(t, 0.5), 0.72, 0.80, 0.86); p.g.i2.rx = 0.95; p.thumb(0.62, 0.45); p.g.palm.rx = 0.15; } },
    point: { d: 0, f: (p) => { p.all(0.02, 0.98, 1, 1); p.thumb(0.95, 0.7); } },
    scissors: { d: 0, f: (p) => { p.all(0.02, 0.02, 1, 1, 0.12); p.g.m0.rz = 0.10; p.thumb(1, 0.8); } },
    snip: { d: 0.9, f: (p, t) => { const k = Math.abs(wave(t, 1.9)); p.all(0.03, 0.03, 1, 1, 0.20 * k); p.g.m0.rz = 0.16 * k; p.thumb(1, 0.8); p.g.palm.rx = 0.5 * hold(t, 0.05, 0.25, 0.7, 0.9); } },
    ring: { d: 0, f: (p) => { p.all(0.62, 0.06, 0.05, 0.08, 0.12); p.g.i0.rx = 0.95; p.thumb(0.72, 0.60); } },
    listen: { d: 0, f: (p, t) => { p.all(0.28, 0.26, 0.28, 0.34, -0.03); p.thumb(0.1, 0.1); p.g.palm.ry = 0.95; p.g.palm.rz = 0.30 + 0.04 * wave(t, 0.3); p.g.arm.rz = 0.12; } },
    shrug: { d: 1.7, f: (p, t) => { const k = hold(t, 0.05, 0.35, 1.1, 1.6); p.all(0.16, 0.12, 0.14, 0.2, 0.12 * k); p.thumb(0, 0.1, 0.6 * k); p.g.palm.rx = -0.75 * k; p.g.palm.ry = 0.8 * k; p.g.palm.rz = 0.45 * k; p.g.arm.y = 0.05 * k; } },
    c1: { d: 0, f: (p) => { p.all(0.02, 0.98, 1, 1); p.thumb(0.95, 0.7); } },
    c2: { d: 0, f: (p) => { p.all(0.02, 0.02, 1, 1, 0.13); p.thumb(1, 0.8); } },
    c3: { d: 0, f: (p) => { p.all(0.02, 0.02, 0.02, 1, 0.13); p.thumb(1, 0.8); } },
    c4: { d: 0, f: (p) => { p.all(0.02, 0.02, 0.02, 0.02, 0.12); p.thumb(1, 0.7); } },
    c5: { d: 0, f: (p) => { p.all(0.0, 0.0, 0.0, 0.0, 0.18); p.thumb(0, 0, 0.8); } },
    thumb: { d: 0, f: (p) => { p.all(0.98, 1, 1, 1); p.thumb(-0.15, 0, 0.35); p.g.palm.rz = 1.12; p.g.palm.ry = -0.30; } },
    // upside down on two fingers: the way the little Hand goes for a walk
    legs: { d: 0, f: (p, t) => { p.g.arm.rx = Math.PI; p.g.arm.y = 1.62; p.walkT = t; const s = wave(t, 1.7) * (0.35 + 0.65 * p.gait); p.all(0.02, 0.02, 0.92, 0.95); p.g.i0.rx = 0.12 + 0.45 * s; p.g.m0.rx = 0.12 - 0.45 * s; p.g.i1.rx = Math.max(0, -s) * 0.8; p.g.m1.rx = Math.max(0, s) * 0.8; p.thumb(0.5, 0.5); p.g.arm.rz = 0.05 * wave(t, 0.85); }, walk: true },
    beak: { d: 0, f: (p, t) => { const k = 0.5 + 0.5 * wave(t, 2.6); p.g.palm.ry = -1.45; p.g.palm.rx = 0.05; for (const f of ['i', 'm', 'r', 'p'] as const) { p.g[`${f}0`].rx = 0.95 - 0.40 * k; p.g[`${f}1`].rx = 0.35; p.g[`${f}2`].rx = 0.1; p.g[`${f}0`].rz = 0; } p.thumb(0.55 + 0.35 * k, 0.1); } },
    // ── once
    wave: { d: 1.9, f: (p, t) => { const k = hold(t, 0.02, 0.25, 1.5, 1.85); p.all(0.06, 0.04, 0.05, 0.10, 0.08); p.thumb(0, 0, 0.4); p.g.palm.rz = 0.42 * wave(t, 1.75) * k; p.g.arm.rz = -0.10 * wave(t, 1.75, 0.1) * k; } },
    five: { d: 1.1, f: (p, t) => { const a = hold(t, 0.0, 0.25, 0.32, 0.42), b = hold(t, 0.34, 0.42, 0.62, 0.95); p.all(0.04, 0.02, 0.03, 0.06, 0.12); p.thumb(0, 0, 0.5); p.g.arm.rx = -0.22 * a + 0.42 * b; p.g.palm.rx = -0.30 * a + 0.35 * b; }, k: 1.3 },
    wag: { d: 1.8, f: (p, t) => { p.all(0.02, 0.98, 1, 1); p.thumb(0.95, 0.7); p.g.palm.rz = 0.38 * wave(t, 2.1) * hold(t, 0.1, 0.3, 1.4, 1.75); } },
    crack: { d: 2.2, f: (p, t) => { const s = (a: number) => bump(t, a, a + 0.34); p.all(0.35 + 0.65 * s(0.5), 0.35 + 0.65 * s(0.72), 0.35 + 0.65 * s(0.94), 0.35 + 0.65 * s(1.16)); p.thumb(0.6 * hold(t, 0.4, 0.6, 1.3, 1.6), 0.6 * bump(t, 1.35, 1.75)); p.g.palm.rx = 0.12 * wave(t, 1.2) * hold(t, 0.2, 0.4, 1.5, 1.9); p.g.palm.rz = 0.16 * hold(t, 1.5, 1.7, 1.9, 2.15); } },
    squeeze: { d: 2.6, f: (p, t) => { const k = ramp(t, 0.05, 0.4), q = 0.10 * wave(t, 2.4) * hold(t, 0.4, 0.6, 2.1, 2.4); p.all(0.72 * k + q + 0.1, 0.76 * k + q + 0.1, 0.80 * k + q + 0.1, 0.86 * k + q + 0.1); p.thumb(0.9 * k, 0.6 * k + q); p.g.arm.ry = 0.85 * wave(t, 0.62) * k; p.g.palm.rz = 0.18 * wave(t, 1.24) * k; } },
    twitch: { d: 0.5, f: (p, t) => { p.tray(1); const s = (a: number) => bump(t, a, a + 0.2) * 0.5; p.all(0.20 + s(0), 0.18 + s(0.07), 0.19 + s(0.13), 0.24 + s(0.2), 0.13); p.thumb(0.3 * s(0.1), 0.1, 0.5); }, k: 1.6 },
    tap: { d: 0.5, f: (p, t) => { const k = bump(t, 0.06, 0.42); p.all(0.25 + 0.05 * k, 0.45, 0.6, 0.65); p.thumb(0.4, 0.3); p.g.arm.rx = 0.25 * k; p.g.palm.rx = 0.55 + 0.45 * k; }, k: 1.6 },
    // opens, empty, shows both sides
    empty: { d: 2.6, f: (p, t) => { const o = ramp(t, 0.35, 0.75); p.all(1 - 0.92 * o, 1 - 0.94 * o, 1 - 0.93 * o, 1 - 0.88 * o, 0.10 * o); p.thumb(1 - o, 0.7 * (1 - o), 0.4 * o); p.g.arm.ry = Math.PI * ramp(t, 1.05, 1.45) + Math.PI * ramp(t, 1.9, 2.25); } },
    chop: { d: 1.0, f: (p, t) => { const k = ramp(t, 0.32, 0.42) * (1 - ramp(t, 0.6, 0.95)), a = hold(t, 0.0, 0.25, 0.32, 0.40); p.all(0.02, 0.02, 0.02, 0.02, -0.06); p.thumb(0.9, 0.4); p.g.palm.ry = 1.5; p.g.arm.rz = 0.35 * a - 0.75 * k; p.g.palm.rz = 0.25 * a - 0.45 * k; }, k: 1.5 },
    // it cannot look
    hide: { d: 0, f: (p, t) => { p.all(0.62, 0.60, 0.62, 0.66, -0.04); p.thumb(0.9, 0.5); p.g.palm.rx = 0.95 + 0.04 * wave(t, 0.4); p.g.arm.rx = 0.18; p.g.palm.rz = 0.06 * wave(t, 3.1); } },
    // thumb and finger make a small heart
    heart: { d: 0, f: (p) => { p.all(0.70, 1, 1, 1); p.g.i0.rx = 0.55; p.g.i0.rz = -0.35; p.g.i1.rx = 1.1; p.g.i2.rx = 0.7; p.thumb(0.42, 0.10); p.g.t0.rx = 0.55; p.g.palm.rz = -0.18; } },
  };
  protected legs(_w: number): void { /* it stands in the water */ }
  protected face(_dt: number): void { const g = this.g; g.arm.rx += this.leanX; g.arm.rz += this.leanZ; g.arm.ry += this.turnY; g.palm.rx += this.tiltX; if (this.pokeK > 0) { g[`${this.pokeF}0`].rx += Math.sin(this.pokeK * Math.PI) * 0.7; this.pokeK = Math.max(0, this.pokeK - _dt / 0.18); } }

  private pokeK = 0; private pokeF: 'i' | 'm' = 'i';
  /** One finger comes down, quickly: 0 = index, 1 = middle. */
  poke(n: number): void { this.pokeF = n % 2 ? 'm' : 'i'; this.pokeK = 1; }
  /** Is this something it does once, and not a pose? */
  once(a: HandAct): boolean { return this.clips[a].d > 0; }
  /** A pose has no end: whoever waited for one would wait for ever. */
  override play(a: HandAct, o: { speed?: number; times?: number } = {}): Promise<boolean> { if (this.once(a)) return super.play(a, o); this.relax(); this.settle(a); return Promise.resolve(true); }
  /** Out of the water, with a little too much swing. The caller makes the splash. */
  rise(seconds = 0.55): Promise<void> { this.visible = true; return this.swim(1, seconds, ease.back); }
  async sink(seconds = 0.5): Promise<void> { await this.swim(0, seconds, ease.in); if (!this.goal && this.up < 0.01) this.visible = false; }
  private goal: { from: number; to: number; t: number; d: number; e: (t: number) => number; done: () => void } | null = null;
  private swim(to: number, d: number, e: (t: number) => number): Promise<void> { this.goal?.done(); return new Promise((done) => { this.goal = { from: this.up, to, t: 0, d, e, done }; }); }
  /** How far it stands out of the water at up = 1, in units of its size. */
  stand = 0.42;
  protected override after(dt: number): void {
    const q = this.goal; if (q) { q.t += dt; const u = Math.min(1, q.t / q.d); this.up = q.from + (q.to - q.from) * q.e(u); if (u >= 1) { this.up = q.to; this.goal = null; q.done(); } }
    this.pos.y = this.level + (this.up * (this.stand + 1.15) - 1.15) * this.scale;
  }
  /** Where something it carries belongs, in the world. */
  hold(what: 'palm' | 'pinch' | 'top', out: Vector3): Vector3 {
    this.body.place({ x: this.pos.x, y: this.pos.y + this.air, z: this.pos.z }, this.yaw, this.scale);
    return what === 'palm' ? this.body.point('palm', [0, 0.36, 0.075], out) : what === 'pinch' ? this.body.point('i2', [F.i.at[0] - 0.01, F.i.at[1] + F.i.len * 0.92, 0.07], out) : this.body.point('m2', [F.m.at[0], F.m.at[1] + F.m.len * 1.06, 0], out);
  }
}
