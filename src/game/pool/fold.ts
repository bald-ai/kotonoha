/**
 * Fold — paper things. Everything the water gives is one sheet, folded: flat facets, crisp creases, an ink line around it.
 *
 *   const f = new Fold(7, [['body', null, [0, .2, 0]], ['head', 'body', [0, .3, .2], 'x', -150], …]);
 *   f.paint('#c94f35');
 *   f.on('body', [0, .2, 0]).ff(a, b, c)            // a facet and its mirror image; it turns itself away from the centre given
 *   f.loft('body', stations)                        // a body from cross-sections, ridge on top
 *   f.limb('leg', a, b, .03, .02)                   // a strip folded in three
 *   f.leaf('wing', [a, b, c, d])                    // thin, seen from both sides
 *   f.eye('head', at, r)
 *
 * Joints double as creases: axis and angle say how a part is folded away while the thing is still a wet packet. Thing.open() turns them back,
 * one after another, and that is the unfolding.
 *
 * Every facet carries its own edge distances (uv + colour alpha), so the shader can let pigment gather along the folds. See paperMaterial().
 */
import { ShapeUtils, Vector2, type BufferGeometry } from 'three';
import { CH_ALWAYS, Geo, mix, rgb, type Col, type V3 } from '../../kit/geo';
import { Rig, type JointDef } from '../../core/puppet';

export type Hinge = readonly [name: string, parent: string | null, at: V3, axis?: 'x' | 'y' | 'z' | V3, degrees?: number, order?: number];
export interface Crease { axis: V3; angle: number; order: number }

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mid = (a: V3, b: V3, t = 0.5): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mx = (p: V3): V3 => [-p[0], p[1], p[2]];
const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as const;

/** z, ridge height, half width, height of the widest point, belly height */
export type Station = readonly [z: number, top: number, half: number, side: number, belly: number];

export class Fold {
  readonly g: Geo;
  readonly rig: Rig;
  readonly creases: (Crease | null)[];
  private c: Col = '#d9b48a';
  private joint = 0; private centre: V3 = [0, 0, 0]; private block = 0; private n = 0;
  /** Facets take turns being a little lighter and darker, like paper that catches the light. 0 = flat. */
  play = 0.07;
  /** Thin facets that follow show their coloured side away from the centre (an umbrella). */
  canopy = false;

  constructor(seed: number, hinges: readonly Hinge[]) {
    this.g = new Geo(seed); this.g.paint({ kind: 'paper', word: CH_ALWAYS });
    this.rig = new Rig(hinges.map(([n, p, at]): JointDef => [n, p, at]));
    this.creases = hinges.map(([, , , axis, deg, order], i) => (axis === undefined ? null : { axis: typeof axis === 'string' ? AX[axis] : unit(axis), angle: ((deg ?? -160) * Math.PI) / 180, order: order ?? i }));
    this.block = this.g.newId();
  }
  paint(c: Col): this { this.c = c; return this; }
  /** What follows hangs on this joint; facets turn away from `centre`. A new outline starts. */
  on(joint: string, centre?: V3): this {
    const i = this.rig.id[joint]; if (i === undefined) throw new Error(`Fold: no joint "${joint}"`);
    this.joint = i; if (centre) this.centre = centre; else { const r = this.rig.rest; this.centre = [r[i * 3], r[i * 3 + 1], r[i * 3 + 2]]; }
    this.block = this.g.newId(); this.n = 0; return this;
  }
  /** Same outline, another centre (or colour) for the next facets. */
  about(centre: V3): this { this.centre = centre; return this; }

  /** One facet. Corners in any order that goes round. */
  f(...p: V3[]): this { return this.facet(p, false); }
  /** The same on both sides of the body. */
  ff(...p: V3[]): this { this.facet(p, false); return this.facet(p.map(mx), false, true); }
  /** Seen from both sides. */
  leaf(...p: V3[]): this { return this.facet(p, true); }
  leaves(...p: V3[]): this { this.facet(p, true); return this.facet(p.map(mx), true, true); }

  private facet(p: V3[], both: boolean, twin = false): this {
    const n0 = normal(p), m = p.reduce<V3>((a, q) => add(a, q, 1 / p.length), [0, 0, 0]);
    // solid facets look away from the centre; thin ones show their coloured side to the sky, to the viewer and outwards, and their white side to the rest
    const d = sub(m, this.centre), away = dot(unit(n0), unit(d));
    if (both ? (this.canopy ? away : dot(n0, [Math.sign(m[0]) * 0.25, 0.8, 1])) < 0 : away < 0) p = [...p].reverse();
    if (!twin) this.n++;
    const k = this.n, tone = 1 + this.play * (((k * 7) % 5) / 2 - 1), c = rgb(this.c), col: V3 = [Math.min(1, c[0] * tone), Math.min(1, c[1] * tone), Math.min(1, c[2] * tone)];
    this.raw(p, col, this.block + (k & 3), false);
    if (both) this.raw([...p].reverse(), col, this.block + (k & 3), true);
    return this;
  }
  private raw(p: readonly V3[], col: Col, id: number, back: boolean): void {
    const g = this.g, s = g.begin({ color: back ? mix(col, '#fff8ea', 0.42) : col, id, joint: this.joint, kind: 'paper', word: CH_ALWAYS }), n = normal(p), ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    const flat = p.map((q) => (az >= ax && az >= ay ? [q[0] * Math.sign(n[2]), q[1]] : ax >= ay ? [q[2] * -Math.sign(n[0]), q[1]] : [q[0] * Math.sign(n[1]), -q[2]]) as [number, number]);
    const tris = p.length === 3 ? [[0, 1, 2]] : ShapeUtils.triangulateShape(flat.map((q) => new Vector2(q[0], q[1])), []), N = p.length;
    for (const t of tris) {
      let [a, b, c] = t; if (area(flat[a], flat[b], flat[c]) < 0) [b, c] = [c, b];
      const T = [a, b, c], side = (i: number, j: number) => { const d = Math.abs(i - j); return d === 1 || d === N - 1; };   // an outline edge of the facet, or only a cut of ours
      const open = [side(b, c), side(c, a), side(a, b)], v0 = g.nv;
      for (let i = 0; i < 3; i++) { const q = p[T[i]], v = g.v(q[0], q[1], q[2]), w = [0, 1, 2].map((e) => (open[e] ? (e === i ? 1 : 0) : 1)); g.uvs[v * 2] = w[0]; g.uvs[v * 2 + 1] = w[1]; g.col[v * 4 + 3] = w[2] * 255; }
      g.t(v0, v0 + 1, v0 + 2);
    }
    g.end(s);
  }

  /** Bodies: diamonds joined along a ridge. `caps` closes the ends. */
  loft(joint: string, S: readonly Station[], o: { cap0?: boolean; cap1?: boolean; /** colour of piece i, back or belly */ col?: (i: number, low: boolean) => Col } = {}): this {
    this.on(joint); const own = this.c;
    const T = (s: Station): V3 => [0, s[1], s[0]], X = (s: Station): V3 => [s[2], s[3], s[0]], B = (s: Station): V3 => [0, s[4], s[0]];
    for (let i = 0; i + 1 < S.length; i++) {
      const a = S[i], b = S[i + 1]; this.about([0, (a[3] + b[3]) / 2, (a[0] + b[0]) / 2]);
      const q = (p0: V3, p1: V3, p2: V3, p3: V3) => { if (near(p0, p1)) this.ff(p0, p2, p3); else if (near(p2, p3)) this.ff(p0, p1, p2); else if (Math.abs(vol(p0, p1, p2, p3)) < 1e-7) this.ff(p0, p1, p2, p3); else if (i % 2) { this.ff(p0, p1, p2); this.ff(p0, p2, p3); } else { this.ff(p0, p1, p3); this.ff(p1, p2, p3); } };
      if (o.col) this.paint(o.col(i, false)); q(T(a), T(b), X(b), X(a)); if (o.col) this.paint(o.col(i, true)); q(X(a), X(b), B(b), B(a));
    }
    const cap = (s: Station, inner: Station) => { if (s[2] > 1e-4) this.about([0, (s[3] + inner[3]) / 2, inner[0]]).f(T(s), X(s), B(s), mx(X(s))); };
    if (o.cap0 !== false) cap(S[0], S[1]); if (o.cap1 !== false) cap(S[S.length - 1], S[S.length - 2]);
    this.c = own; return this;
  }
  /** Legs, arms, sticks: a strip folded in three, from a to b. */
  limb(joint: string, a: V3, b: V3, wa: number, wb: number, o: { flat?: number; same?: boolean } = {}): this {
    if (!o.same) this.on(joint);
    const d = unit(sub(b, a)), s0 = Math.abs(d[0]) > 0.9 ? ([0, 0, 1] as V3) : unit(cross(d, [1, 0, 0])), s1 = cross(d, s0), k = o.flat ?? 1;
    const ring = (c: V3, w: number): V3[] => [0, 1, 2].map((i) => { const t = (i / 3) * Math.PI * 2 + 0.5; return add(add(c, s0, Math.cos(t) * w * k), s1, Math.sin(t) * w); });
    const A = ring(a, wa), B = ring(b, wb); this.about(mid(a, b));
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (wb < 1e-4) this.f(A[i], A[j], b); else if (wa < 1e-4) this.f(a, B[j], B[i]); else this.f(A[i], A[j], B[j], B[i]); }
    if (wa > 1e-4) this.about(add(a, d, 0.01)).f(A[0], A[1], A[2]); if (wb > 1e-4) this.about(add(b, d, -0.01)).f(B[0], B[1], B[2]);
    return this;
  }
  /** One drop of ink, big enough to be seen from far away, with a glint. `out` = where it looks. */
  eye(joint: string, at: V3, r: number, out: V3 = [0, 0.1, 1], o: { ry?: number; color?: Col; glint?: boolean; twin?: boolean } = {}): this {
    const n = unit(out), t = unit(cross([0, 1, 0], n)), b = cross(n, t), i = this.rig.id[joint], id = this.g.newId();
    const disc = (c: V3, rx: number, ry: number, k: number, color: Col) => { const s = this.g.begin({ color, kind: 'ink', word: CH_ALWAYS, joint: i, id }), v = this.g.nv; for (let q = 0; q < k; q++) { const a = (q / k) * Math.PI * 2, p = add(add(c, t, Math.cos(a) * rx), b, Math.sin(a) * ry), w = this.g.v(p[0], p[1], p[2]); this.g.uvs[w * 2] = this.g.uvs[w * 2 + 1] = 1; } for (let q = 1; q + 1 < k; q++) this.g.t(v, v + q, v + q + 1); this.g.end(s); };
    const ry = o.ry ?? r * 1.25;
    disc(add(at, n, r * 0.12), r, ry, 12, o.color ?? '#1f1b22');
    if (o.glint !== false) disc(add(add(add(at, n, r * 0.22), t, r * 0.28), b, ry * 0.36), r * 0.34, r * 0.38, 7, '#fffdf6');
    if (o.twin) this.eye(joint, mx(at), r, mx(out), { ...o, twin: false });
    return this;
  }
  /** An eye lying on the facet a-b-c: u of the way to b, v of the way to c. Both sides unless `one`. */
  eyeOn(joint: string, a: V3, b: V3, c: V3, u: number, v: number, r: number, o: { ry?: number; color?: Col; one?: boolean; lift?: number } = {}): this {
    const at = add(add(a, sub(b, a), u), sub(c, a), v); let n = unit(cross(sub(b, a), sub(c, a))); if (dot(n, sub(at, this.centre)) < 0) n = [-n[0], -n[1], -n[2]];
    return this.eye(joint, add(at, n, o.lift ?? r * 0.05), r, n, { ry: o.ry, color: o.color, twin: !o.one });
  }
  eyes(joint: string, at: V3, r: number, out: V3 = [0.35, 0.1, 1], o: { ry?: number; color?: Col } = {}): this { return this.eye(joint, at, r, out, { ...o, twin: true }); }

  /** Scale everything so that the thing is `h` high (or `w` wide) and stands on the ground. */
  bake(): BufferGeometry { return this.g.bake(); }
}
const normal = (p: readonly V3[]): V3 => { let x = 0, y = 0, z = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } return [x, y, z]; };
const area = (a: readonly number[], b: readonly number[], c: readonly number[]): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const near = (a: V3, b: V3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-5;
const vol = (a: V3, b: V3, c: V3, d: V3): number => dot(cross(sub(b, a), sub(c, a)), sub(d, a));
