/**
 * The fox is a letter. This is the same fox, made of the same facets as src/chars/fox.ts sitting still, but as ONE sheet that opens and closes.
 *
 *   const s = new FoxSheet({ inside: true });              // the writing is inside: the first unfolding, the fold at the first bend
 *   const t = new FoxSheet({ inside: false });             // the writing is outside: when it comes back
 *   s.addTo(ctx);  s.letter(layoutInk.uniforms.tPage.value, { eye: [x, y] });
 *   s.at(fox);                                             // same place, turn and size as the fox (it should be settled in 'sit')
 *   s.open = 0 .. 5                                        // tail · nose · ear · ear · flat, one whole number each
 *   await s.unfold();   await s.fold();                    // the same in time (ctx.tween inside), beats: tail 0, nose .8, ear 1.6, ear 2.4 slowly, flat 3.9
 *   s.width = 0.62; s.yaw = 0;                             // the flat page: metres wide, which way its top edge looks away from you
 *   s.faint = 0.2; s.dark = 1; s.tip = 1; s.eye = 1        // ink that shines through · ink on the written side · ink left in the tail's tip · the eye
 *
 * How it opens: net.ts. Which place on the page lies where on the fox: uv, so the ink on every facet is the ink that is really there.
 */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, Vector2, Vector3, Vector4, type RawShaderMaterial, type Texture } from 'three';
import { INK as INKS } from '../core/look-palette';
import { U, depthMaterial, worldMaterial } from '../core/materials';
import { KIND, LINE, rgb } from '../kit/geo';
import { INK_READ, NOISE } from '../ink/glsl.ts';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import type { Actor } from '../core/actor';
import { CH } from './channels';
import { Fox } from './fox';
import { Net, type Facets, type PartPlan } from './net';

/** Width to height of the open page (src/scenes/a4s4.layout.ts: about 35.3 x 17.2 signs). */
export const PAGE_RATIO = 2.05;
const BODY = 0, TAIL = 1, HEAD = 2, EARL = 3, EARR = 4;
const PLAN: readonly PartPlan[] = [{ parent: -1, stage: 4 }, { parent: BODY, stage: 0 }, { parent: BODY, stage: 1 }, { parent: HEAD, stage: 3 }, { parent: HEAD, stage: 2 }, { parent: BODY, stage: 4 }, { parent: BODY, stage: 4 }, { parent: BODY, stage: 4 }, { parent: BODY, stage: 4 }];
const PART: Record<string, number> = { hips: 0, chest: 0, neck: 0, t1: 1, t2: 1, t3: 1, t4: 1, head: 2, jaw: 2, earL: 3, earR: 4, foreL: 5, pawL: 5, foreR: 6, pawR: 6, thighL: 7, footL: 7, thighR: 8, footR: 8 };

interface Sitting { readonly f: Facets; readonly col: Uint8Array; readonly id: Uint8Array; /** ink on the tail: 0 at its tip .. 1 at the tide line, -1 none */ readonly inked: Float32Array; /** eyes and nose: middle, half axes on the skin */ readonly marks: readonly { at: V; n: V; up: V; rx: number; ry: number; what: 'eyeL' | 'eyeR' | 'nose' }[]; /** which corner of the fox's own mesh each corner is */ readonly corner: Uint16Array }
type V = [number, number, number];
let sat: Sitting | null = null, nets: { in: Net; out: Net } | null = null;

/** The facets of the fox as it sits. */
export function sitting(): Sitting {
  if (sat) return sat;
  const fox = new Fox(); fox.scale = 1; fox.wag = 0; fox.settle('sit'); fox.place([0, 0, 0], 0); fox.t = 0.4; for (let i = 0; i < 90; i++) fox.update(1 / 60);
  const g = fox.body.mesh.geometry, pos = g.getAttribute('position').array, bone = g.getAttribute('bone').array, col = g.getAttribute('color').array, aux = g.getAttribute('aux').array, idx = g.index!.array, J = (fox.body.mesh.material as RawShaderMaterial).uniforms.uJ.value as Float32Array, nv = pos.length / 3, W = new Float32Array(nv * 3), names = fox.body.rig.names;
  for (let v = 0; v < nv; v++) for (let r = 0; r < 3; r++) { const A = bone[v * 4] * 12 + r * 4, B = bone[v * 4 + 1] * 12 + r * 4, w = bone[v * 4 + 2] / 255; let s = 0; for (let k = 0; k < 4; k++) s += (J[A + k] * (1 - w) + J[B + k] * w) * (k < 3 ? pos[v * 3 + k] : 1); W[v * 3 + r] = s; }
  const P: number[] = [], part: number[] = [], C: number[] = [], I: number[] = [], inked: number[] = [], corner: number[] = [], seen = new Map<string, number>(), blobs = new Map<string, number[]>(), sumi = rgb(INKS.sumi).map((x) => Math.round(x * 255)), at = (v: number): V => [W[v * 3], W[v * 3 + 1], W[v * 3 + 2]];
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]], joint = names[bone[v[0] * 4]], black = Math.abs(col[v[0] * 4] - sumi[0]) + Math.abs(col[v[0] * 4 + 1] - sumi[1]) + Math.abs(col[v[0] * 4 + 2] - sumi[2]) < 6;
    if (joint === 'tag') continue;
    if (joint === 'eyes' || (black && joint === 'head')) { if (!black) continue; const x = at(v[0])[0], k = joint === 'head' ? 'nose' : x > 0 ? 'eyeL' : 'eyeR'; const l = blobs.get(k) ?? []; l.push(...v); blobs.set(k, l); continue; }
    const a = at(v[0]), b = at(v[1]), c = at(v[2]), m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], key = m.map((x) => Math.round(x * 4000)).join();
    if (seen.has(key)) continue; seen.set(key, part.length); // the back of a double-sided piece is the same paper
    P.push(...a, ...b, ...c); part.push(PART[joint]); corner.push(...v);
    for (const q of v) { C.push(black ? 251 : col[q * 4], black ? 247 : col[q * 4 + 1], black ? 237 : col[q * 4 + 2], col[q * 4 + 3]); I.push(aux[q * 4 + 3]); inked.push(black ? 1 : -1); }
  }
  // how far each black corner is from the tip of the tail
  { let tip = 0, best = -1; const base = at(0); void base; for (let i = 0; i < inked.length; i++) if (inked[i] > 0) { let s = 0; for (let k = 0; k < inked.length; k++) if (inked[k] > 0) s += Math.hypot(P[i * 3] - P[k * 3], P[i * 3 + 1] - P[k * 3 + 1], P[i * 3 + 2] - P[k * 3 + 2]); const far = s; if (far > best) { best = far; tip = i; } } let L = 0; const d = inked.map((q, i) => (q > 0 ? Math.hypot(P[i * 3] - P[tip * 3], P[i * 3 + 1] - P[tip * 3 + 1], P[i * 3 + 2] - P[tip * 3 + 2]) : -1)); for (const x of d) L = Math.max(L, x); for (let i = 0; i < d.length; i++) inked[i] = d[i] < 0 ? -1 : d[i] / L; }
  const marks = [...blobs].map(([what, l]) => {
    const c: V = [0, 0, 0]; for (const v of l) for (let k = 0; k < 3; k++) c[k] += W[v * 3 + k] / l.length;
    const a = at(l[0]), b = at(l[1]), d = at(l[2]), n = unit(cross(sub(b, a), sub(d, a))), up = unit(sub([0, 1, 0], mul(n, n[1]))), side = cross(up, n); let rx = 0, ry = 0; for (const v of l) { const q = sub(at(v), c); rx = Math.max(rx, Math.abs(dot(q, side))); ry = Math.max(ry, Math.abs(dot(q, up))); }
    return { at: c, n, up, rx, ry, what: what as 'eyeL' | 'eyeR' | 'nose' };
  });
  fox.dispose();
  sat = { f: { pos: Float32Array.from(P), part: Uint8Array.from(part) }, col: Uint8Array.from(C), id: Uint8Array.from(I), inked: Float32Array.from(inked), marks, corner: Uint16Array.from(corner) };
  return sat;
}
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k], cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V): V => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
/** Both ways to lay it flat. Made once, about a tenth of a second. */
export function foxNets(): { in: Net; out: Net } { if (!nets) nets = { in: net(-1), out: net(1) }; return nets; }
const net = (side: 1 | -1): Net => new Net(sitting().f, PLAN, PAGE_RATIO, side, { head: HEAD, tail: TAIL, root: BODY });
/** The first one of the game takes 80 ms of thinking. In build(), before the first FoxSheet or fox with a letter: `await unfolded(ctx)`, and it breathes in between. */
export async function unfolded(ctx: { breathe(): Promise<void> }): Promise<void> { if (nets) return; sitting(); await ctx.breathe(); const a = net(-1); await ctx.breathe(); const b = net(1); await ctx.breathe(); nets ??= { in: a, out: b }; }

/** Which place of the page a point of the head is, and which way its up points there. */
function lies(p: V, up: V, net: Net): [number, number, number] {
  const { pos, part } = net.f; let best = 1e9, f = 0;
  const tri = (i: number): [V, V, V] => [[pos[i * 9], pos[i * 9 + 1], pos[i * 9 + 2]], [pos[i * 9 + 3], pos[i * 9 + 4], pos[i * 9 + 5]], [pos[i * 9 + 6], pos[i * 9 + 7], pos[i * 9 + 8]]];
  for (let i = 0; i < part.length; i++) { if (part[i] !== HEAD) continue; const w = bary(p, ...tri(i)), e = (Math.max(0, -w[0]) + Math.max(0, -w[1]) + Math.max(0, -w[2])) * 0.1 + Math.abs(w[3]); if (e < best) { best = e; f = i; } }
  const on = (q: V): [number, number] => { const w = bary(q, ...tri(f)), o = f * 6; return [w[0] * net.uv[o] + w[1] * net.uv[o + 2] + w[2] * net.uv[o + 4], w[0] * net.uv[o + 1] + w[1] * net.uv[o + 3] + w[2] * net.uv[o + 5]]; };
  const a = on(p), b = on([p[0] + up[0] * 0.02, p[1] + up[1] * 0.02, p[2] + up[2] * 0.02]), dx = b[0] - a[0], dy = (b[1] - a[1]) / PAGE_RATIO;
  return [a[0], a[1], Math.atan2(-dx, dy)];
}
export interface Mark { readonly what: 'eyeL' | 'eyeR' | 'nose'; /** place on the page 0..1, turn, half axes in page widths */ readonly x: number; readonly y: number; readonly turn: number; readonly rx: number; readonly ry: number }
/** Where the ink of its face lies on the page. */
export const marksOn = (net: Net): Mark[] => (['eyeL', 'eyeR', 'nose'] as const).map((what) => { const m = sitting().marks.find((q) => q.what === what)!, h = lies(m.at, m.up, net); return { what, x: h[0], y: h[1], turn: h[2], rx: m.rx / net.width, ry: m.ry / net.width }; });

/** Reads the letter at a place of the page (0..1 from the left, from the top), w = fwidth of that place: how much ink. The page is about 35 signs wide. */
export const READ_PAGE = /* glsl */ `
uniform sampler2D tPage;
${NOISE}
${INK_READ}
float penned(vec2 u, vec2 w) {
  if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return 0.;
  vec2 q = vec2(u.x, 1. - u.y), d = w * vec2(35.3, 17.2); vec4 g = texture(tPage, q); if (g.b < .30) return 0.;
  Ink k = readInk(g, max(d.x, d.y), 1., .5, .0035); return min(1., k.cover * (1. - exp(-2.9 * k.load)) * 1.03);
}`;

/** Place on the page of every corner of the living fox's own mesh, with the writing outside. -1 = not on the page. */
export function foxPage(count: number): Float32Array { const { corner } = sitting(), n = foxNets().out, uv = new Float32Array(count * 2).fill(-1); for (let i = 0; i < corner.length; i++) { uv[corner[i] * 2] = n.uv[i * 2]; uv[corner[i] * 2 + 1] = n.uv[i * 2 + 1]; } return uv; }
/** Ink is ink, also on paper that has no name yet: where k_ says so the pixel is read as named. */
export const inked = (frag: string): string => frag.replace('line, flood, vRevX.x, lum);', 'line, k_ > .1 ? 60. : flood, k_ > .1 ? 1. : vRevX.x, lum);');
/** Shader hooks for the living fox: the letter on its outside. */
export const LETTER_SKIN = {
  head: `uniform float uWrite;${READ_PAGE}`, surface: 'vec2 pw_ = fwidth(vUv); float written_ = kind == 11 || !gl_FrontFacing ? 0. : penned(vUv, pw_) * uWrite;', frag: 'float k_ = written_; C = mix(C, vec3(.105, .098, .114), k_); tone = mix(tone, .955, k_);',
};

const HEAD_FRAG = /* glsl */ `
in vec4 vMore; uniform vec4 uSheet;   // faint ink on the far side, ink on the written side, ink left in the tail, 1 = writing inside
uniform vec4 uEyes[3]; uniform vec4 uEyeR[3];   // place on the page, turn, how much is left · half axes in page widths, shine
${READ_PAGE}
float blot(vec2 u, vec4 e, vec4 r) { vec2 q = (u - e.xy) * vec2(1., ${(1 / PAGE_RATIO).toFixed(5)}); float c = cos(e.z), s = sin(e.z); q = vec2(q.x * c + q.y * s, -q.x * s + q.y * c) / max(r.xy * e.w, vec2(1e-6)); float l = length(q), w = fwidth(l); return e.w < .02 ? 0. : smoothstep(1. + w, 1. - w, l); }
float shine(vec2 u, vec4 e, vec4 r) { vec2 q = (u - e.xy) * vec2(1., ${(1 / PAGE_RATIO).toFixed(5)}); float c = cos(e.z), s = sin(e.z); q = vec2(q.x * c + q.y * s, -q.x * s + q.y * c) / max(r.xy, vec2(1e-6)) - vec2(.26 * r.w, .36); float l = length(q / vec2(.31, .27)), w = fwidth(l); return smoothstep(1. + w, 1. - w, l) * r.z; }
`;
const SURFACE = /* glsl */ `
  bool facet_ = vMore.z > .5, front_ = gl_FrontFacing; float mark_ = 0., glint_ = 0., here_ = penned(vUv, fwidth(vUv)), there_ = penned(vMore.xy, fwidth(vMore.xy));
  float written_ = (facet_ && uSheet.w > .5 ? !front_ : front_) ? here_ * uSheet.y : facet_ && uSheet.w > .5 ? there_ * uSheet.x : 0.;
  if (vMore.z > 1.5 || uLast.x > .75) for (int i = 0; i < 3; i++) { mark_ = max(mark_, blot(vUv, uEyes[i], uEyeR[i])); glint_ = max(glint_, shine(vUv, uEyes[i], uEyeR[i])); }   // several facets can lie on the same place of the page: only the head has eyes
  if (vMore.w > -.5) mark_ = max(mark_, smoothstep(uSheet.z + .04, uSheet.z - .04, vMore.w) * step(.02, uSheet.z));
  mark_ *= 1. - glint_;
`;
const FRAG = /* glsl */ `
  float k_ = max(written_, mark_); { C = mix(C, vec3(.105, .098, .114), k_); tone = mix(tone, .955, k_); line *= mix(1., .5, clamp(uLast.y * .7, 0., 1.)); }
  shadeOf *= mix(4., 1., smoothstep(0., 1.2, uLast.y));   // a letter takes a quarter of the shade that other paper takes (src/core/look.ts), the fox takes all of it
`;

export class FoxSheet {
  readonly mesh: Mesh; readonly net: Net;
  /** 0 the fox sits there · 1 the tail is open · 2 the nose · 3 one ear · 4 the other · 5 flat */
  open = -0;
  /** Width of the flat page, metres. */
  width = 0.62;
  /** Turn of the flat page: 0 = its top edge points away from the viewer (towards -z). Default: the way the fox looks, a quarter turn on. */
  yaw: number | null = null;
  readonly pos = new Vector3(); turn = 0; scale = 1;
  private readonly inside: boolean; private readonly now: Float32Array; private readonly order: Uint16Array; private readonly geo: BufferGeometry;
  private readonly sheet = new Vector4(0.12, 1, 1, 1); private readonly eyes = new Float32Array(12); private readonly axes = new Float32Array(12); private readonly home: number[][] = []; private readonly last = { value: new Vector2(0, 0) }; private readonly page = { value: null as Texture | null };
  private comma: readonly [number, number] = [0.824, 0.25]; private readonly shown = new Vector2(-1, -1); private ctx: SceneCtx | null = null;
  /** Ink that shines through from inside, 0..1. */ get faint(): number { return this.sheet.x; } set faint(v: number) { this.sheet.x = v; }
  /** Ink on the written side. */ get dark(): number { return this.sheet.y; } set dark(v: number) { this.sheet.y = v; }
  /** Ink left in the tip of the tail: 1 all of it .. 0 one drop has fallen. On an open page there is none: it rises again while the tail folds. */ tip = 1;
  /** Size of the eye: 0 it has gone into the writing. */ eye = 1;
  private readonly watch: 0 | 1;

  constructor(o: { /** the writing is inside (the first time) or outside (when it comes back) */ inside: boolean; /** which ear opens last, and which eye becomes the comma: the fox's own left or right */ last?: 'L' | 'R' }) {
    const s = sitting(), n = foxNets(), net = this.net = o.inside ? n.in : n.out, other = o.inside ? n.out : n.in, F = net.n; this.inside = o.inside; this.watch = o.last === 'R' ? 1 : 0; this.sheet.w = o.inside ? 1 : 0;
    const g = this.geo = new BufferGeometry(), nv = net.nv; this.now = new Float32Array(nv * 3);
    const col = new Uint8Array(nv * 4).fill(251), aux = new Uint8Array(nv * 4), more = new Float32Array(nv * 4), paper = rgb(INKS.paper);
    for (let v = 0; v < nv; v++) {
      const f = v < F * 3; for (let k = 0; k < 4; k++) col[v * 4 + k] = f ? s.col[v * 4 + k] : k < 3 ? Math.round(paper[k] * 255) : 255;
      aux[v * 4] = CH.fox + (LINE.bold << 6); aux[v * 4 + 2] = KIND.letter; aux[v * 4 + 3] = f ? s.id[v] : 200;
      more[v * 4] = f ? other.uv[v * 2] : 0; more[v * 4 + 1] = f ? other.uv[v * 2 + 1] : 0; more[v * 4 + 2] = f ? (net.f.part[(v / 3) | 0] === HEAD ? 2 : 1) : 0; more[v * 4 + 3] = f ? s.inked[v] : -1;
    }
    const dyn = (a: BufferAttribute) => { a.setUsage(DynamicDrawUsage); return a; };
    g.setAttribute('position', dyn(new BufferAttribute(this.now, 3))); g.setAttribute('normal', dyn(new BufferAttribute(new Float32Array(nv * 3), 3))); g.setAttribute('color', new BufferAttribute(col, 4, true)); this.aux = dyn(new BufferAttribute(aux, 4, false)); g.setAttribute('aux', this.aux); this.id = s.id; g.setAttribute('uv', new BufferAttribute(net.uv, 2)); g.setAttribute('more', new BufferAttribute(more, 4));
    this.order = new Uint16Array(F * 3 + net.idx.length); for (let i = 0; i < F * 3; i++) this.order[i] = i; g.setIndex(dyn(new BufferAttribute(this.order, 1)));
    // where the eyes and the nose are on the page
    marksOn(net).forEach((m, i) => { this.home.push([m.x, m.y, m.turn]); this.eyes.set([m.x, m.y, m.turn, 1], i * 4); this.axes.set([m.rx, m.ry, m.what === 'nose' ? 0 : 1, 1], i * 4); });
    const u = { uSheet: { value: this.sheet }, uEyes: { value: this.eyes }, uEyeR: { value: this.axes }, tPage: this.page, uLast: this.last };
    const mat = worldMaterial({ double: true, uniforms: u, surface: SURFACE, frag: FRAG });
    mat.vertexShader = mat.vertexShader.replace('void main() {', 'in vec4 more; out vec4 vMore; uniform vec2 uLast;\nvoid main() { vMore = more;'); mat.fragmentShader = mat.fragmentShader.replace('void main() {', `${HEAD_FRAG}uniform vec2 uLast;\nvoid main() {`); mat.fragmentShader = inked(mat.fragmentShader);
    this.mesh = new Mesh(g, mat); this.mesh.frustumCulled = false; this.depth = depthMaterial();
    this.pose();
  }
  readonly depth: RawShaderMaterial;
  private readonly aux: BufferAttribute; private readonly id: Uint8Array;
  /** The real letter: its ink picture, and the comma that the eye turns into (0..1 from the left, from the top). */
  letter(tPage: Texture, o: { eye?: readonly [number, number] } = {}): this { this.page.value = tPage; if (o.eye) this.comma = o.eye; return this; }
  addTo(ctx: SceneCtx): this { this.ctx = ctx; ctx.own(this.mesh.material as RawShaderMaterial); ctx.own(this.depth); this.live = ctx.prop(this.geo, { material: this.mesh.material as RawShaderMaterial, depth: this.depth, shadow: 'live' }); this.live.frustumCulled = false; ctx.onUpdate(() => this.pose()); return this; }
  private live: Mesh | null = null;
  set visible(v: boolean) { this.mesh.visible = v; if (this.live) this.live.visible = v; }
  get visible(): boolean { return (this.live ?? this.mesh).visible; }
  /** Same place, turn and size as this fox. */
  at(fox: Actor): this { this.pos.copy(fox.pos); this.turn = fox.yaw; this.scale = fox.scale; this.shown.x = -1; return this; }
  /** Moves the mesh into the shape for `open`. Called every frame; does nothing while nothing changes. */
  pose(): void {
    const m = this.live ?? this.mesh, k = this.open <= 4 ? 0 : Math.min(1, this.open - 4), e = k * k * (3 - 2 * k), flat = this.yaw ?? this.turn - Math.PI / 2, w = this.width / this.net.width;
    let d = flat + Math.PI / 2 - this.turn; d = Math.atan2(Math.sin(d), Math.cos(d));
    m.position.copy(this.pos); m.position.y += 0.014 * e; /* the open page lies on the ground, not in it */ this.spin = m.rotation.y = this.turn + d * e - (Math.PI / 2) * e; m.scale.setScalar(this.scale + (w - this.scale) * e);
    for (let i = 0; i < 3; i++) { const h = this.home[i], last = i === this.watch, o = i * 4, q = this.eyes; q[o] = h[0]; q[o + 1] = h[1]; q[o + 2] = h[2]; q[o + 3] = i === 2 ? 1 - Math.min(1, Math.max(0, (this.open - 1.05) / 0.6)) : last ? this.eye : (1 - Math.min(1, Math.max(0, this.open - 2.3) / 0.6)) * this.eye; if (last && e > 0) { q[o] += (this.comma[0] - q[o]) * e; q[o + 1] += (this.comma[1] - q[o + 1]) * e; q[o + 3] *= 1 - 0.72 * e; } this.axes[o + 2] = i === 2 ? 0 : 1 - Math.min(1, k * 3); }
    const wet = Math.min(1, Math.max(0, (2.2 - this.open) / 1.5)); this.sheet.z = this.tip * wet * wet * (3 - 2 * wet);
    this.last.value.set(k, this.open); if (this.open === this.shown.x) return; this.shown.x = this.open;
    this.net.pose(this.open, this.now); const F = this.net.n * 3, extra = this.net.between(this.open, this.now, this.order, F); this.geo.setDrawRange(0, F + extra);
    if (extra) this.geo.index!.needsUpdate = true; this.geo.getAttribute('position').needsUpdate = true; this.normals(F, extra);
    // petals that have landed are the page: no line between them any more
    const x = this.aux.array as Uint8Array; let changed = false; for (let i = 0; i < this.net.n; i++) { const flat = this.net.landed(i, this.open); for (let v = i * 3; v < i * 3 + 3; v++) { const want = flat ? 200 : this.id[v]; if (x[v * 4 + 3] !== want) { x[v * 4 + 3] = want; changed = true; } } } if (changed) this.aux.needsUpdate = true;
  }
  private spin = -0;
  /**
   * Normals point to the side the light falls on, so that no side of the paper lies in its own shadow. Nearly closed they turn outwards, round an axis
   * that keeps the change of light even: closed it is lit exactly like the living fox, and nobody sees when one takes the place of the other.
   */
  private normals(F: number, extra: number): void {
    const near = Math.min(1, Math.max(0, 1 - this.open)), turn = near * near * (3 - 2 * near) * Math.PI, ct = Math.cos(turn), st = Math.sin(turn);
    const p = this.now, a = this.geo.getAttribute('normal') as BufferAttribute, n = a.array as Float32Array, idx = this.order, L = U.uSun.value, c = Math.cos(-this.spin), s = Math.sin(-this.spin), sx = L.x * c + L.z * s, sy = L.y, sz = -L.x * s + L.z * c;
    n.fill(0, F * 3); for (let i = 0; i < F + extra; i += 3) { const x = idx[i] * 3, y = idx[i + 1] * 3, z = idx[i + 2] * 3, ax = p[y] - p[x], ay = p[y + 1] - p[x + 1], az = p[y + 2] - p[x + 2], bx = p[z] - p[x], by = p[z + 1] - p[x + 1], bz = p[z + 2] - p[x + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, back = i < F && nx * sx + ny * sy + nz * sz < 0, l = i < F ? (back ? -1 : 1) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) : 1;
      let mx = nx * l, my = ny * l, mz = nz * l; if (back && turn > 0) { let tx = my * sz - mz * sy, ty = mz * sx - mx * sz, tz = mx * sy - my * sx; const q = st / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1); tx *= q; ty *= q; tz *= q; mx = mx * ct + tx; my = my * ct + ty; mz = mz * ct + tz; }
      for (let k = 0; k < 3; k++) { const v = k === 0 ? x : k === 1 ? y : z; if (i < F) { n[v] = mx; n[v + 1] = my; n[v + 2] = mz; } else { n[v] += nx; n[v + 1] += ny; n[v + 2] += nz; } } }
    for (let v = F * 3; v < n.length; v += 3) { const l = 1 / (Math.sqrt(n[v] * n[v] + n[v + 1] * n[v + 1] + n[v + 2] * n[v + 2]) || 1); n[v] *= l; n[v + 1] *= l; n[v + 2] *= l; } a.needsUpdate = true;
  }
  /** Opens in the beats of cue('unfold'): tail 0.0, nose 0.8, ear 1.6, the last ear 2.4 and slowly, flat at 3.9. `speed` 1 = as written. */
  unfold(speed = 1): Promise<void> { return this.run([[0, 0], [0.7, 1], [0.8, 1], [1.5, 2], [1.6, 2], [2.3, 3], [2.4, 3], [3.35, 4.05], [3.9, 5]], speed); }
  /** Closes: ear, ear, nose, tail (cue('fold') 0 / .5 / 1.0 / 1.55; quick: cue('refold') 0 / .28 / .56 / .9). */
  fold(quick = false, speed = 1): Promise<void> { return this.run(quick ? [[0, 5], [0.26, 3.5], [0.28, 3.5], [0.54, 2], [0.56, 2], [0.82, 1], [0.9, 1], [1.2, 0]] : [[0, 5], [0.46, 3.5], [0.5, 3.5], [0.94, 2], [1.0, 2], [1.45, 1], [1.55, 1], [2.05, 0]], speed); }
  private async run(keys: readonly (readonly [number, number])[], speed: number): Promise<void> {
    const c = this.ctx; if (!c) throw new Error('FoxSheet: addTo(ctx) first'); const T = keys[keys.length - 1][0] / speed;
    await c.tween(T, (u) => { const t = u * T * speed; let i = 1; while (i < keys.length - 1 && keys[i][0] < t) i++; const a = keys[i - 1], b = keys[i], q = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1))); this.open = a[1] + (b[1] - a[1]) * q; }, ease.linear);
    this.open = keys[keys.length - 1][1];
  }
  dispose(): void { this.geo.dispose(); (this.mesh.material as RawShaderMaterial).dispose(); this.depth.dispose(); }
}
function bary(p: V, a: V, b: V, c: V): [number, number, number, number] { const v0 = sub(b, a), v1 = sub(c, a), v2 = sub(p, a), n = cross(v0, v1), l2 = dot(n, n) || 1e-18, w1 = dot(cross(v2, v1), n) / l2, w2 = dot(cross(v0, v2), n) / l2; return [1 - w1 - w2, w1, w2, dot(v2, n) / Math.sqrt(l2)]; }
