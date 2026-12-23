/**
 * Her own two hands, seen with her own eyes: mittens, knitted cuffs, the sleeves of her coat, and the envelope between them.
 * The first picture of the game, and the last but one. Real size, so the camera can start here and pull back to the whole mountain.
 *
 *   const h = ctx.actor(new Hands({ dark: true }), [0, 0.62, 7.3], Math.PI);      // place = the middle of the envelope
 *   h.tilt = -0.9;                    // the paper leans back towards her eyes, radians
 *   h.gap = 0.10;                     // half the width of what she holds
 *   h.flap = 0 .. 1                   // the envelope opens by itself
 *   h.thumbs = 0 .. 1                 // the thumbs let go · h.cold = 1 they tremble · h.laugh = 1 they shake with laughing
 *   h.envelope = false;               // only the hands: hang a page on h.hold instead (it lies in the plane of the paper, between the thumbs and the fingers)
 *   h.L.x += ...                      // h.L, h.R: extra shift and turn of each hand (x right, y up, z towards the eye)
 *   h.dress({ coat: '#4a7a9a' })      // her colours
 */
import { Object3D, Vector2, type BufferAttribute } from 'three';
import { CH_ALWAYS, Geo, curve, lerp, mix, type Brush, type Col, type Part, type V3 } from '../kit/geo';
import { INK as INKS, PIGMENT as P } from '../core/look-palette';
import { Joint, Rig } from '../core/puppet';
import { CH } from './channels';
import { DEFAULT_LOOK } from './courier';
import { Performer, TAU, bump, hold, ramp, wave, type Clips } from './perform';

/** Envelope, metres. */
export const ENVELOPE = { w: 0.200, h: 0.128, flap: 0.080 } as const;
const E = ENVELOPE;
const RIG = new Rig([
  ['root', null, [0, 0, 0]], ['env', 'root', [0, 0, 0]], ['flap', 'env', [0, E.h / 2, 0.0022]],
  ['handL', 'root', [-0.126, -0.075, -0.010]], ['thumbL', 'handL', [-0.116, -0.044, 0.006]], ['handR', 'root', [0.126, -0.075, -0.010]], ['thumbR', 'handR', [0.116, -0.044, 0.006]],
]);
type J = (typeof RIG.names)[number];
const j = RIG.id, round = (t: number, tip: number) => (t > 1 - tip ? Math.sqrt(Math.max(0, 1 - ((t - 1 + tip) / tip) ** 2)) : 1);

/** Outline ids of the two mittens (palm; +1 is the thumb): the knitting shows there. */
const WOOL: [number, number] = [0, 0];
/** Stitches: small slanted pairs in columns, seen only from close by. uv.x runs along the hand in metres, uv.y once round it. */
const KNIT = /* glsl */ `
  { float i_ = min(abs(vAux.x - uWool.x - .5), abs(vAux.x - uWool.y - .5));
    if (i_ < .9) { vec2 q_ = vec2(uv.y * 24., uv.x * 190.); float c_ = abs(fract(q_.x) - .5) * 2., r_ = fract(q_.y + c_ * .72), g_ = smoothstep(.70, 1., c_) * .55 + smoothstep(.24, .0, min(r_, 1. - r_)) * .60, n_ = smoothstep(1.9, .6, dep) * clamp(1.4 - fwidth(q_.y) * 2.2, 0., 1.);
      C *= 1. - .26 * g_ * n_; extra = .20 * g_ * n_; } }
`;
function model(coat: Col, dark: boolean): Geo {
  const night = (c: Col, k: number): Col => mix(c, INKS.sumi, k), g = new Geo(91).paint({ line: 'bold', word: CH.dress, kind: 'cloth' }), wool: Col = dark ? night(P.azurite, 0.10) : INKS.paper, cloth: Col = dark ? night(P.indigo, 0.35) : coat, trim: Col = dark ? P.mist : INKS.paper;
  for (const s of [1, -1]) {
    // modelled for a hand on the right edge of the paper, whose edge is at x = 0 here; the paper lies at z = 0
    const m = (p: V3): V3 => [p[0] * s, p[1], p[2]], H = s > 0 ? j.handR : j.handL, T = s > 0 ? j.thumbR : j.thumbL, id = g.newId(), b = (o: Brush): Brush => ({ ...o, joint: H }); WOOL[s > 0 ? 0 : 1] = id;
    const parts: Part[] = [];
    // palm and fingers: one soft bag behind the paper, its side looks out beside it
    parts.push(g.tube(curve([[0.040, -0.082, -0.014], [0.036, -0.046, -0.026], [0.022, -0.004, -0.033], [0.002, 0.034, -0.034], [-0.012, 0.050, -0.032]].map((p) => m(p as unknown as V3)), 16), (t) => lerp(0.031, 0.0435, Math.min(1, t * 2.6)) * round(t, 0.42) + 0.0008, { ...b({ color: wool, id }), sides: 18 }));
    // the ball of the thumb comes round the edge to the front
    parts.push(g.tube(curve([[0.040, -0.072, -0.004], [0.034, -0.050, 0.006], [0.024, -0.034, 0.011]].map((p) => m(p as unknown as V3)), 8), (t) => lerp(0.026, 0.0215, t) * round(t, 0.4) + 0.0008, { ...b({ color: wool, id }), sides: 14 }));
    parts.push(g.tube(curve([[0.031, -0.046, 0.008], [0.016, -0.026, 0.0185], [-0.004, -0.008, 0.0195], [-0.024, 0.008, 0.0165]].map((p) => m(p as unknown as V3)), 14), (t) => lerp(0.0195, 0.0170, t) * round(t, 0.36) + 0.0006, { color: wool, id: id + 1, joint: T, sides: 14 }));
    // knitted cuff, ribs all round
    const tubeOf = (a: V3, c: V3, r: (v: number, th: number) => number, nu: number, nv: number, o: Brush) => { const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d), y: V3 = [d[0] / l, d[1] / l, d[2] / l], x: V3 = [y[1], -y[0], 0], xl = Math.hypot(...x) || 1, X: V3 = [x[0] / xl, x[1] / xl, 0], Z: V3 = [X[1] * y[2], -X[0] * y[2], X[0] * y[1] - X[1] * y[0]]; return g.sheet(nu, nv, (u, v) => { const th = -u * TAU * s, q = r(v, th); return m([a[0] + d[0] * v + (X[0] * Math.cos(th) + Z[0] * Math.sin(th)) * q, a[1] + d[1] * v + (X[1] * Math.cos(th) + Z[1] * Math.sin(th)) * q, a[2] + d[2] * v + Z[2] * Math.sin(th) * q]); }, { ...o, closedU: true, double: true }); };
    parts.push(tubeOf([0.038, -0.066, -0.013], [0.056, -0.126, -0.020], (v, th) => 0.0335 + 0.0012 * Math.cos(th * 16) + 0.0030 * Math.sin(v * Math.PI), 48, 5, b({ color: mix(wool, dark ? P.indigo : P.sand, 0.12), id: id + 2 })));
    // the coat: a soft white edge, then padded puffs
    parts.push(tubeOf([0.052, -0.112, -0.019], [0.060, -0.138, -0.021], (v, th) => 0.0480 + 0.0085 * Math.sin(v * Math.PI) + 0.0018 * Math.sin(th * 7 + 1) * Math.sin(v * Math.PI) + 0.0012 * Math.sin(th * 13), 32, 5, b({ color: trim, id: id + 3 })));
    parts.push(tubeOf([0.058, -0.134, -0.020], [0.150, -0.400, 0.020], (v, th) => 0.049 + 0.026 * v + 0.0075 * Math.abs(Math.sin(v * Math.PI * 4)) ** 0.7 + 0.0012 * Math.sin(th * 5 + v * 9), 24, 20, b({ color: cloth, id: g.newId() })));
    for (const p of parts) p.move(s * E.w / 2 - s * 0.014, 0, 0);
  }
  // the envelope: a back with four flaps folded in, three of them glued
  const paper: Brush = { color: INKS.paper, kind: 'paper', word: CH_ALWAYS, joint: j.env }, w = E.w / 2, h = E.h / 2, id = g.newId();
  g.group(() => {
    g.box(E.w, E.h, 0.0022, { ...paper, bevel: 0.0008, id }).move(0, -h, -0.0016);
    g.poly([[-w, h, 0.0002], [-w, -h, 0.0002], [-0.010, -0.004, 0.0009]], { ...paper, id: id + 1, shade: 0.93 }); g.poly([[w, -h, 0.0002], [w, h, 0.0002], [0.010, -0.004, 0.0009]], { ...paper, id: id + 1, shade: 0.93 });
    g.poly([[-w, -h, 0.0004], [w, -h, 0.0004], [0.016, 0.004, 0.0014], [-0.016, 0.004, 0.0014]], { ...paper, id: id + 2, shade: 0.97 });
    g.poly([[-w + 0.004, h - 0.0008, -0.0002], [-w * 0.5, h * 0.36, 0.0001], [w * 0.5, h * 0.36, 0.0001], [w - 0.004, h - 0.0008, -0.0002]], { ...paper, color: mix(INKS.paper, P.stoneDeep, 0.35), id: id + 3, shade: 0.55 });
  });
  const y0 = h, tip = h - E.flap, F: V3[] = [[-w, y0, 0.0018], [-w * 0.96, y0 - 0.006, 0.0019], [-0.020, tip + 0.011, 0.0030], [-0.009, tip + 0.0025, 0.0031], [0, tip, 0.0032], [0.009, tip + 0.0025, 0.0031], [0.020, tip + 0.011, 0.0030], [w * 0.96, y0 - 0.006, 0.0019], [w, y0, 0.0018]];
  g.poly(F, { ...paper, joint: j.flap, id: g.newId(), double: true });
  return g;
}

export type HandsAct = 'hold' | 'press' | 'let' | 'startle';
/** Extra shift (metres) and turn (radians) of a hand in the plane of the paper. */
export interface Nudge { x: number; y: number; z: number; rx: number; ry: number; rz: number }
const none = (): Nudge => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 });

export class Hands extends Performer<J, HandsAct> {
  tilt = 0; gap = E.w / 2; flap = 0; thumbs = 0; cold = 0.25; laugh = 0; envelope = true;
  readonly L = none(); readonly R = none();
  /** What she holds instead of the envelope: its middle, in the plane of the paper. */
  readonly hold = new Object3D();
  private coat: Col; private night: boolean;
  constructor(o: { coat?: Col; dark?: boolean } = {}) {
    super('hands', RIG, model(o.coat ?? DEFAULT_LOOK.coat, !!o.dark).bake(), 'hold', { head: 'uniform vec2 uWool;', surface: KNIT, uniforms: { uWool: { value: new Vector2(WOOL[0], WOOL[1]) } } }); this.coat = o.coat ?? DEFAULT_LOOK.coat; this.night = !!o.dark; this.root.add(this.hold);
    this.spring(26, 1, 'root', 'env'); this.spring(15, 0.7, 'flap'); this.spring(18, 0.85, 'handL', 'handR', 'thumbL', 'thumbR');
  }
  dress(o: { coat?: Col }): this { if (o.coat) this.coat = o.coat; this.repaint(true); return this; }
  get dark(): boolean { return this.night; } set dark(on: boolean) { if (on !== this.night) { this.night = on; this.repaint(); } }
  /** Night and day clothes, each painted once: changing them in play is only a copy. */
  private readonly paint: { [k: string]: Uint8Array } = {};
  private repaint(fresh = false): void { if (fresh) { delete this.paint.n; delete this.paint.d; } const k = this.night ? 'n' : 'd', a = this.body.mesh.geometry.getAttribute('color') as BufferAttribute, was = a.array as Uint8Array; if (!fresh) this.paint[this.night ? 'd' : 'n'] ??= was.slice(); if (!this.paint[k]) { const g = model(this.coat, this.night); this.paint[k] = g.col.slice(0, g.nv * 4); } was.set(this.paint[k]); a.needsUpdate = true; }

  protected readonly clips: Clips<Hands, HandsAct> = {
    hold: { d: 0, f: (p, t) => { p.set(p.g.handL, p.L, -1, t); p.set(p.g.handR, p.R, 1, t); } },
    // the thumbs make sure
    press: { d: 1.1, f: (p, t) => { p.set(p.g.handL, p.L, -1, t); p.set(p.g.handR, p.R, 1, t); const k = bump(t, 0.05, 0.5) + 0.7 * bump(t, 0.55, 0.95); p.g.thumbL.rz -= 0.10 * k; p.g.thumbR.rz += 0.10 * k; p.g.thumbL.z = p.g.thumbR.z = -0.0015 * k; } },
    // both hands open and draw back a little
    let: { d: 0, f: (p, t) => { p.set(p.g.handL, p.L, -1, t); p.set(p.g.handR, p.R, 1, t); p.g.handL.x -= 0.040; p.g.handR.x += 0.040; p.g.handL.rz += 0.14; p.g.handR.rz -= 0.14; p.g.thumbL.ry = -0.35; p.g.thumbR.ry = 0.35; } },
    startle: { d: 0.9, f: (p, t) => { p.set(p.g.handL, p.L, -1, t); p.set(p.g.handR, p.R, 1, t); const k = hold(t, 0, 0.05, 0.25, 0.8); p.g.handL.x -= 0.012 * k; p.g.handR.x += 0.012 * k; p.g.root.z = 0.012 * k; p.g.root.y = 0.006 * k; p.g.thumbL.rz += 0.2 * k; p.g.thumbR.rz -= 0.2 * k; }, k: 2 },
  };
  private set(q: Joint, n: Nudge, s: 1 | -1, t: number): void {
    const b = wave(t, 0.22), c = this.cold * (wave(t, 9.7, s * 0.2) * 0.0007 + wave(t, 13.1) * 0.0004) * (0.3 + 0.7 * ramp(wave(t, 0.13, s * 0.1), 0.1, 0.8)), l = this.laugh * Math.abs(wave(t, 2.6)) * 0.004;
    q.x = s * (this.gap - E.w / 2) + n.x + c; q.y = n.y + b * 0.0010 + l; q.z = n.z; q.rx = n.rx; q.ry = n.ry; q.rz = n.rz + s * b * 0.006;
    const th = s > 0 ? this.g.thumbR : this.g.thumbL; th.rz = -s * 0.42 * this.thumbs; th.ry = s * 0.75 * this.thumbs; th.z = 0.010 * this.thumbs;
  }
  protected legs(): void { /* hands do not walk */ }
  protected face(dt: number): void {
    const g = this.g, t = this.t; void dt; g.root.rx = this.tilt; g.root.y += wave(t, 0.22) * 0.0012 + this.laugh * Math.abs(wave(t, 2.6)) * 0.003; g.root.rz = wave(t, 0.11) * 0.004;
    g.flap.rx = -2.72 * this.flap - 0.03; const e = this.envelope ? 1 : 0.0001; g.env.sx = g.env.sy = g.env.sz = e;
    const r = this.body.j.root; this.hold.position.set(r.x, r.y, r.z); this.hold.rotation.set(r.rx, r.ry, r.rz, 'YXZ');
  }
}
