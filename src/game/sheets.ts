/**
 * Paper in the world: leaves of washi, and the EMPTY PLACES that wait for one. One draw call for all of them, the sign is soaked into the paper by the
 * same shader, so it bends and swings with it. Swinging, curling and shivering happen on the graphics card; the CPU only touches a sheet that changes.
 *
 * Scenes don't use this directly: stage(ctx).leaf / .set / .ring do.
 *
 *   const s = sheets.add({ at: [0, 1.4, 2], glyph: '山' });     // a leaf, hanging by its stem from that point
 *   s.set({ shape: EMPTY, glyph: '' });                          // now a place where a leaf is missing: dashed outline, warm gold inside that breathes
 *   s.lit = 1; s.touch();                                        // … and one that calls: she has a leaf in her hand
 *   await s.fly([3, 2, 0], 0.8);                                 // flutters over there
 *
 * SIZE. Wide pictures show 45 pixels per metre: a leaf of honest size would be 16 pixels. So sheets never get smaller on the screen than `minPx`;
 * up close they have their true size. Where the ground is in the way they grow upwards instead of sinking into it (`room`, measured with ctx.nav).
 * A sheet that follows something is moved by a uniform (uWalk), not by an upload.
 */
import { Color, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3, Vector4, BufferAttribute, BufferGeometry, Sphere, type RawShaderMaterial } from 'three';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { worldMaterial } from '../core/materials';
import { CH_ALWAYS, rgb, type Col, type V3 } from '../kit/geo';
import { INK_READ, INK_TILE, NOISE, type InkAtlas } from '../ink';

const NX = 8, NY = 22;
/** `shape` of a sheet: a slip of paper, a leaf, a place where a leaf is missing. */
export const SLIP = 0, LEAF = 1, EMPTY = 2;
/** The linden leaf of the writing moment and of her hand (src/ink/leaf.ts, src/ui/cut.ts), tip down: radius for the angle from the tip. The knot sits in its notch; from the lobes to the tip it is one high. */
const leafRadius = (a: number): number => 0.735 + 0.17 * Math.exp(-a / 0.2) + 0.04 * Math.exp((-a * a) / 0.5) + 0.05 * Math.exp(-(((a - 2.62) / 0.36) ** 2)) - 0.155 * Math.exp(-(((Math.PI - a) / 0.15) ** 2));
const LEAF_K = 1 / 1.625, LEAF_C = -leafRadius(Math.PI) * LEAF_K;
const slipHalf = (v: number): number => (v > 0.93 ? 0.21 - (v - 0.93) * 1.5 : 0.21);

function sheetGeometry(): BufferGeometry {
  const pos: number[] = [], alt: number[] = [], idx: number[] = [];
  // Every row runs from the rib to the edge, as the veins of a leaf do: closer together at the tip and at the notch, where the edge turns.
  const tip = LEAF_C - leafRadius(0) * LEAF_K;
  for (let j = 0; j <= NY; j++) {
    const t = j / NY, a = Math.PI * (t < 0.5 ? 2 * t * t * (1.6 - 1.2 * t) : 1 - 2 * (1 - t) * (1 - t) * (1.6 - 1.2 * (1 - t))), R = leafRadius(a) * LEAF_K, ex = Math.sin(a) * R, ey = LEAF_C - Math.cos(a) * R, cy = tip * (1 - t);
    for (let i = 0; i <= NX; i++) {
      const u = (i / NX) * 2 - 1, w = Math.abs(u);
      pos.push(u * ex, cy + (ey - cy) * w * w, 0); alt.push(u * slipHalf(t), t - 1, u, t);
      if (j < NY && i < NX) { const k = j * (NX + 1) + i; idx.push(k, k + 1, k + NX + 2, k, k + NX + 2, k + NX + 1); }
    }
  }
  // the string: four corners, z = 1
  const s = pos.length / 3;
  for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x, y, 1); alt.push(0, 0, 0, 0); }
  idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
  // aux: always in colour, line weight 3 (heavy while it can be used), plain surface, object id
  const g = new BufferGeometry(), n = pos.length / 3, col = new Uint8Array(n * 4).fill(255), aux = new Uint8Array(n * 4), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { aux[i * 4] = CH_ALWAYS + 192; aux[i * 4 + 2] = 0; aux[i * 4 + 3] = 40; nor[i * 3 + 2] = 1; }
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('color', new BufferAttribute(col, 4, true)); g.setAttribute('aux', new BufferAttribute(aux, 4)); g.setAttribute('slip', new BufferAttribute(new Float32Array(alt), 4));
  g.setIndex(idx);
  return g;
}

/** So many sheets can follow something at the same time without an upload. */
const WALKERS = 12;
const V_HEAD = /* glsl */ `
in vec4 slip;    // position as a slip (xy), -1..1 across, 0..1 up
in vec4 iInk;    // tile (-1 = blank), progress, shape (0 slip .. 1 leaf, + up to .5: gold has run so far round its edge; 2 .. 3 = an empty place, and how loud it calls), length of the string
in vec4 iAct;    // shiver, swing, tint, light of its own (+ 2 = turns towards the eye) 
in vec4 iTint;   // colour, height of the sheet
uniform vec4 uPaper2;  // pixels per metre at distance 1, smallest height in pixels, gust, spare
uniform vec4 uWalk[${WALKERS}]; // where the sheets are that follow something: a moving paper costs no upload
out vec2 vBox; out vec2 vAt; flat out vec4 vInk; flat out vec4 vTint; out vec2 vLeaf; flat out float vOwn;
`;
const V_BODY = /* glsl */ `
{
  vec3 hang = instanceMatrix[3].xyz; if (hang.x > 8e5) hang = uWalk[int(hang.x - 9e5 + .5)].xyz;
  hang = (modelMatrix * vec4(hang, 1.)).xyz;
  float px = uPaper2.x / max(1., dot(hang - uEye, uFwd));
  float size = iTint.a * max(1., uPaper2.y / max(1., iTint.a * px)), cord = iInk.w * size / iTint.a, sh = min(iInk.z, 1.), hole = step(1.5, iInk.z), call = hole * (iInk.z - 2.);
  // The pointer is on it: it leans towards us, a little larger, like a page that wants to be taken.
  float lure = 0.; for (int i = 0; i < 2; i++) if (uTouch[i].w > 0. && distance(hang, uTouch[i].xyz) < size + cord + .12) lure = i == 0 ? uTouch[2].x : uTouch[2].z; lure *= 8.;
  size *= 1. + lure * .11 + hole * (.012 + .035 * call) * sin(uTime * (1.6 + 2.2 * call));
  bool line = position.z > .5;
  vec2 q2 = line ? vec2(position.x * 1.1 / px, -cord * position.y) : mix(slip.xy, position.xy, sh) * size - vec2(0., cord);
  float ph = iaux.y * .0246, along = -q2.y / (size + cord + .001);
  float gust = uWind.y * .5 + uPaper2.z;
  // swing around the knot, curl of the paper, shiver
  float a = (sin(uTime * 1.7 + ph) * .10 + sin(uTime * 2.9 + ph * 3.1) * .04) * (.35 + gust) + iAct.y * sin(uTime * 5.2 + ph) + gust * .10;
  float b = (sin(uTime * 1.3 + ph * 1.7) * .12) * (.4 + gust) + iAct.y * .6 * cos(uTime * 4.1 + ph);
  a += iAct.x * .14 * sin(uTime * 47. + ph * 9.);
  float hung = step(.001, iInk.w);
  a *= mix(.45, 1., hung); b *= mix(.35, 1., hung); b -= lure * .20; a += lure * .05 * sin(uTime * 9. + ph);
  vec3 q = vec3(q2, 0.);
  float bend = line ? 0. : (slip.z * slip.z - .3) * .10 * size + sin(uTime * 2.3 + ph + slip.w * 3.) * .035 * size * (1. - slip.w) * (.6 + gust) + iAct.x * .03 * size * sin(uTime * 61. + slip.w * 7.);
  q.z += bend;
  q = vec3(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a), q.z);
  q = vec3(q.x, q.y * cos(b) - q.z * sin(b), q.y * sin(b) + q.z * cos(b));
  mat3 R = mat3(normalize(instanceMatrix[0].xyz), normalize(instanceMatrix[1].xyz), normalize(instanceMatrix[2].xyz));
  vec2 grow = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); float face = step(1.5, iAct.w);
  if (face > .5) { vec2 e = normalize(uEye.xz - hang.xz + 1e-4); R = mat3(e.y, 0., -e.x, 0., 1., 0., e.x, 0., e.y) * R; }
  // … and it comes towards us by as much as it has grown: else the pole it hangs on would be drawn across the sign.
  vec3 toEye = uEye - hang; hang += toEye * min(.25, (.05 + max(0., size - iTint.a) * .75) / length(toEye));
  // Paper that grows because it would be too small on this screen grows upwards when the ground is in its way.
  float room = instanceMatrix[0].w, low = R[1].y * (size + cord) * grow.y; if (room > .001) hang.y += max(0., low - room);
  wp = hang + R * (q * grow.xyx);
  n = normalize(R * vec3(-slip.z * .35, 0., 1.));
  // Where the sign sits: a square in the middle of the leaf, a little higher on a slip.
  float side = mix(.40, .60, sh), mid = mix(.46, .628, sh);
  vec2 local = mix(slip.xy, position.xy, sh); vAt = local;
  vBox = vec2(local.x / side + .5, .5 - (local.y + 1. - mid) / side);
  vLeaf = vec2(slip.z, line ? -1. : slip.w); vInk = iInk; vTint = vec4(iTint.rgb, iAct.z); vOwn = iAct.w - 2. * face;
  if (hole > .5) { vRevX.w = line ? 0. : .6; }                                                      // around an empty place there is bare paper with flakes of gold on it (COMPOSITE): it stands out on any ground
}
`;
const F_HEAD = /* glsl */ `
in vec2 vBox; in vec2 vAt; flat in vec4 vInk; flat in vec4 vTint; in vec2 vLeaf; flat in float vOwn;
float leafR(float a) { return .735 + .17 * exp(-a / .2) + .04 * exp(-a * a / .5) + .05 * exp(-(a - 2.62) * (a - 2.62) / .1296) - .155 * exp(-(3.14159 - a) * (3.14159 - a) / .0225); }
/** x = distance from the edge, inwards, in heights of the leaf; y = once round it, 0 .. 1 from the notch by the tip back to the notch. */
vec2 leafEdge(vec2 p) {
  vec2 q = vec2(p.x, ${(LEAF_C).toFixed(5)} - p.y) * 1.625; float r = length(q), w = r < 1e-4 ? 0. : atan(q.x, q.y), a = abs(w), R = leafR(a), d = (leafR(a + .02) - leafR(max(0., a - .02))) / .04;
  return vec2((R - r) * inversesqrt(1. + d * d / (R * R)) * .61538, .5 + w * .159155);
}
${NOISE}
${INK_READ}
${INK_TILE}
`;
const F_BODY = /* glsl */ `
{
  N = normalize(N * .45 + uSun * 1.2);                                                             // paper lets the light through: no grey wash on the shady side
  vec3 washi = vec3(.985, .960, .895) * (.94 + .11 * nf.r);
  float paper = 1.;
  if (vLeaf.y < -.5) base = vec3(.66, .16, .10) * (1. + uNight.x);                                 // red string
  else {
    bool gap = vInk.z > 1.5; float sh = min(vInk.z, 1.), rib = abs(vLeaf.x), run = gap ? 0. : max(0., vInk.z - 1.) * 2.; vec2 edge = sh > .99 ? leafEdge(vAt) : vec2(1.); float hair = max(length(dFdx(vAt)), length(dFdy(vAt)));
    if (gap) {                                                                                       // a leaf is missing here: a dashed line of ink where it would end, and inside a warm gold that breathes
      float call = vInk.z - 2., breath = .5 + .5 * sin(uTime * (1.6 + 2.2 * call)), w = max(.0105, 1.1 * hair), in_ = w * 1.5 + .010, n = 17., s = edge.y * n - uTime * .9 * call;
      float dash = smoothstep(w + hair * .6, w - hair * .6, abs(edge.x - in_)) * smoothstep(.0, 1.2 * hair * n * .36, .31 - abs(fract(s) - .5));
      float far = length(vec2(vAt.x, vAt.y + .44)) * 2.1, line_ = max(.007, .55 * hair), row = abs(fract(vLeaf.y * 6. - .25) - .5) * .17, veins = max(smoothstep(line_ + hair, line_, abs(vAt.x)) * step(vAt.y, -.05), smoothstep(line_ + hair, line_, row) * step(.05, rib) * step(vLeaf.y, .88) * .8) * smoothstep(.04, .10, edge.x);
      vec3 gold = mix(vec3(1., .985, .93), vec3(1., .80, .36), smoothstep(.22 + .30 * breath, 1.10, far)) * (.95 + .09 * nf.r); gold = mix(gold, vec3(1., .76, .30), (.02 + .22 * call) * breath); gold = mix(gold, vec3(.93, .68, .28), veins * .40);
      float cut = smoothstep(in_ - w * .9, in_ - w * .9 - hair, edge.x); gold = mix(gold, vec3(1., .985, .94), cut * .85);      // outside the dashes a hair of white paper: it stands on gold and on black as well
      base = mix(gold * mix(vec3(1.), vec3(2.6, 2.15, 1.6), uNight.x), vec3(.13, .085, .06), dash); emit = (.20 + .42 * smoothstep(.25, 1., far) + .14 * breath + .16 * call - .12 * veins) * (1. - dash) * uNight.x;      // (by night it glows from the middle)
    } else {
    float vein = smoothstep(.05, .0, rib) + .6 * smoothstep(.10, .0, abs(fract(vLeaf.y * 7. - rib * .4) - .5) - .42) * step(.06, rib);
    base = mix(washi, vTint.rgb * (.90 + .16 * nf.r), vTint.a);
    base *= 1. - vein * .10 * sh * smoothstep(1., .5, rib);
    base = mix(base, base * vec3(.86, .74, .56), smoothstep(.80, 1., rib) * .55 * sh);                 // a warm edge, so that it stands out on paper
    if (vInk.x >= 0. && gl_FrontFacing && max(abs(vBox.x - .5), abs(vBox.y - .5)) < .57) {                    // (its back is blank: it turns over on its way home)
      vec4 g = texture(tInk, inkUv(vBox, vInk.x), -.7);
      float px = max(length(dFdx(vBox)), length(dFdy(vBox)));
      Ink k = readInk(g, px, vInk.y, .5, 0.);
      paper = 1. - k.cover * (1. - exp(-3.2 * k.load));
    }
    // By night the paper glows a little, the ink never does: the sign stays readable.
    base = mix(vec3(.055, .06, .075), base * mix(vec3(1.), vec3(2.2, 1.75, 1.35), uNight.x), paper); emit = .34 * vOwn * paper * uNight.x;
    if (run > .001) {                                                                                // it belongs here: gold runs once round its edge, and stays
      float w = max(.034, 2.2 * hair), on = smoothstep(run * 1.04, run * 1.04 - .02, edge.y), head = exp(-pow((edge.y - run * 1.04) / .05, 2.)) * step(run, .985);
      float wave = exp(-pow((length(vec2(vAt.x, vAt.y + .44)) * 1.9 - run * 1.45) / .20, 2.)) * step(run, .985) * paper; base = mix(base, vec3(1., .93, .68), wave * .62); emit = max(emit, wave * .45 * uNight.x);      // light runs through the paper, from the middle outwards
      float rim = smoothstep(w + hair, w - hair, edge.x) * max(on, head); base = mix(base, mix(vec3(.93, .66, .20), vec3(1., .90, .56), .5 * nf.r + .9 * head), rim * .95); emit = max(emit, rim * (.5 + .4 * head) * uNight.x);
    }
    }
  }
}
`;
const F_END = /* glsl */ `
if (vInk.z > 1.5 && vLeaf.y > -.5) { line = 0.; tone *= .2; shadeOf = 0.; }                        // (its line is dashed, and drawn above; no brush stroke of shade across the light in it)
`;

export interface SheetOptions {
  at: V3;
  glyph?: string;
  /** LEAF (default), EMPTY = a place where a leaf is missing, SLIP = a strip of paper. */
  shape?: number;
  /** Height in metres. Default 0.42. */
  size?: number;
  /** Length of the string it hangs on; 0 (default) = held by its stem. */
  cord?: number;
  /** Turns towards the eye by itself, like paper on a string. Default true; then `yaw` is a turn away from the eye. */
  face?: boolean;
  /** Radians: which way it looks (0 = towards the viewer), and how far it leans back (positive) or lies down (PI / 2). */
  yaw?: number;
  lean?: number;
  roll?: number;
  color?: Col;
  /** 0 = plain paper, 1 = all in its colour. */
  tint?: number;
  visible?: boolean;
}
const m4 = new Matrix4(), qa = new Quaternion(), qb = new Quaternion(), qc = new Quaternion(), sv = new Vector3(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const p0 = new Vector3(), p1 = new Vector3();

export class Sheet {
  readonly pos = new Vector3();
  yaw = 0; lean = 0; roll = 0; size = 0.42; shape = 1; cord = 0; grow = 1; progress = 1; shiver = 0; swing = 0; tint = 0; light = 0.86; face = true;
  /** An empty place calls, 0..1: she has a leaf in her hand. */ lit = 0;
  /** So far gold has run round the edge of a leaf, 0..1. At 1 it stays: this leaf belongs here. */ gilt = 0;
  /** Pressed flat and wide by its landing (above 0), or stretched. */ squash = 0;
  readonly color = new Color(1, 1, 1);
  private slot = -1;
  private text = '';
  /** Metres from the knot down to the floor, 0 = no floor near; measured by the owner whenever the floors change. */
  room = 0; measured = -1;
  private leader: { readonly pos: Vector3 } | null = null;
  /** Its place in uWalk while it follows something; -1 = none. */
  walk = -1;
  /** Follows something that moves: a beetle, her bag. */
  get follow(): { readonly pos: Vector3 } | null { return this.leader; }
  set follow(f: { readonly pos: Vector3 } | null) { if (f === this.leader) return; this.leader = f; this.owner.lead(this); }
  readonly offset = new Vector3();
  /** Its middle as it was measured last (Sheets.middle), and for which picture of the camera; -1 = measure again. */
  readonly mid = new Vector3(); midFor = -1;
  constructor(private readonly owner: Sheets, readonly index: number) {}
  get glyph(): string { return this.text; }
  set glyph(g: string) { if (g === this.text) return; this.text = g; this.slot = g ? this.owner.atlas.slot([...g][0]) : -1; this.owner.atlas.flush(); this.touch(); }
  get visible(): boolean { return this.grow > 0; }
  set visible(v: boolean) { this.grow = v ? Math.max(this.grow, 1) : 0; this.touch(); }
  set(o: Partial<SheetOptions>): this {
    if (o.at) { this.pos.set(o.at[0], o.at[1], o.at[2]); this.measured = -1; }
    if (o.shape !== undefined) this.shape = o.shape;
    if (o.size !== undefined) this.size = o.size;
    if (o.cord !== undefined) this.cord = o.cord;
    if (o.face !== undefined) this.face = o.face;
    if (o.yaw !== undefined) this.yaw = o.yaw;
    if (o.lean !== undefined) this.lean = o.lean;
    if (o.roll !== undefined) this.roll = o.roll;
    if (o.color !== undefined) { const c = rgb(o.color); this.color.setRGB(c[0], c[1], c[2]); }
    if (o.tint !== undefined) this.tint = o.tint;
    if (o.glyph !== undefined) this.glyph = o.glyph;
    if (o.visible !== undefined) this.visible = o.visible;
    return this.touch();
  }
  /** Say that something changed. */
  touch(): this { this.owner.write(this, this.slot); return this; }
  /** Flutters to a place in an arc. */
  async fly(to: V3 | { readonly pos: Vector3 }, seconds = 0.8, o: { yaw?: number; lean?: number; roll?: number; size?: number; cord?: number; up?: number; /** so often it turns over on its way */ over?: number } = {}): Promise<void> {
    const c = this.owner.ctx, from = this.pos.clone(), goal = 'pos' in to ? to.pos : new Vector3(to[0], to[1], to[2]), y0 = this.yaw, l0 = this.lean, r0 = this.roll, s0 = this.size, c0 = this.cord;
    const y1 = o.yaw ?? y0, l1 = o.lean ?? 0, r1 = o.roll ?? 0, s1 = o.size ?? s0, c1 = o.cord ?? 0, up = o.up ?? 0.5 + from.distanceTo(goal) * 0.12;
    this.follow = null;
    await c.tween(seconds, (k) => {
      const w = Math.sin(k * Math.PI);
      this.pos.lerpVectors(from, goal, k); this.pos.y += w * up; this.pos.x += Math.sin(k * 9) * 0.12 * w;
      this.yaw = y0 + (y1 - y0) * k + Math.sin(k * 7) * 0.5 * w + (o.over ?? 0) * 6.2832 * k; this.lean = l0 + (l1 - l0) * k + Math.sin(k * 11) * 0.35 * w; this.roll = r0 + (r1 - r0) * k + Math.sin(k * 6) * 0.6 * w;
      this.size = s0 + (s1 - s0) * k; this.cord = c0 + (c1 - c0) * k;
      this.touch();
    }, ease.inOut);
    if (o.over) this.yaw = y1; this.measured = -1;
  }
  /** Put into its place: it gives way a little and springs back. */
  async land(): Promise<void> { if (!this.owner.ctx.app.lens.on) return; await this.owner.ctx.tween(0.38, (k) => { this.squash = 0.34 * Math.sin(k * Math.PI * 2.5) * Math.exp(-3.4 * k); this.touch(); }, ease.linear); this.squash = 0; this.touch(); }
  /** A wrong answer: it shakes its head. */
  async shudder(seconds = 0.6): Promise<void> {
    const y0 = this.yaw, r0 = this.roll, calm = !this.owner.ctx.app.lens.on;
    await this.owner.ctx.tween(seconds, (k) => { const w = (1 - k) * Math.min(1, k * 6); this.shiver = calm ? w : w * 0.35; if (!calm) { this.yaw = y0 + Math.sin(k * Math.PI * 4) * 0.72 * w; this.roll = r0 + Math.sin(k * Math.PI * 4 + 0.6) * 0.09 * w; } this.touch(); }, ease.linear);
    this.shiver = 0; this.yaw = y0; this.roll = r0; this.touch();
  }
  /** One push of wind. */
  async push(amount = 0.35, seconds = 1.4): Promise<void> { await this.owner.ctx.tween(seconds, (k) => { this.swing = amount * (1 - k) * (1 - k) * Math.min(1, k * 8); this.touch(); }, ease.linear); this.swing = 0; this.touch(); }
  async tintTo(color: Col, amount = 0.72, seconds = 0.9): Promise<void> { const c = rgb(color), t0 = this.tint; this.color.setRGB(c[0], c[1], c[2]); await this.owner.ctx.tween(seconds, (k) => { this.tint = t0 + (amount - t0) * k; this.touch(); }); }
  /** An empty place begins to call, or is quiet again. */
  beckon(on: boolean): void { if (this.calls === on) return; this.calls = on; const l0 = this.lit, to = on ? 1 : 0; void this.owner.ctx.tween(0.3, (k) => { if (this.calls !== on) return; this.lit = l0 + (to - l0) * k; this.touch(); }); }
  private calls = false;
  /** It belongs here: gold runs once round its edge, and stays. */
  async gild(seconds = 0.56): Promise<void> { const g0 = this.gilt; await this.owner.ctx.tween(seconds, (k) => { this.gilt = Math.max(g0, k); this.touch(); }, ease.linear); }
  async growTo(to: number, seconds = 0.35): Promise<void> { const g0 = this.grow; await this.owner.ctx.tween(seconds, (k) => { this.grow = g0 + (to - g0) * k; this.touch(); }, to > g0 ? ease.back : ease.in); }
  free(): void { this.grow = 0; this.text = ''; this.slot = -1; this.follow = null; this.shiver = this.swing = this.tint = this.lit = this.gilt = this.squash = 0; this.calls = false; this.touch(); this.owner.release(this); }
}

export class Sheets {
  readonly mesh: InstancedMesh;
  private readonly list: Sheet[] = []; get all(): readonly Sheet[] { return this.list; }
  private readonly spare: Sheet[] = [];
  private readonly ink: InstancedBufferAttribute;
  private readonly act: InstancedBufferAttribute;
  private readonly tintA: InstancedBufferAttribute;
  private readonly view = new Vector4(1000, 46, 0, 0);
  private readonly walks = new Float32Array(WALKERS * 4);
  private readonly walkers: (Sheet | null)[] = Array.from({ length: WALKERS }, () => null);
  /** Smallest height on the screen in CSS pixels. */
  minPx = 50;
  /** Extra wind for a moment, 0..1. */
  gust = 0;

  constructor(readonly ctx: SceneCtx, readonly atlas: InkAtlas, readonly capacity = 40) {
    const g = sheetGeometry(), at = () => new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.ink = at(); this.act = at(); this.tintA = at();
    g.setAttribute('iInk', this.ink); g.setAttribute('iAct', this.act); g.setAttribute('iTint', this.tintA);
    this.mesh = ctx.instances(g, Array.from({ length: capacity }, () => ({ at: [0, 0, 0] as V3 })), { material: ctx.own(paperMaterial(atlas, this.view, this.walks)), shadow: false });
    this.mesh.frustumCulled = false; this.mesh.boundingSphere = new Sphere(new Vector3(), 1e4); this.mesh.count = 0;
    ctx.onUpdate(() => this.update());
  }
  add(o: SheetOptions): Sheet {
    let s = this.spare.pop();
    if (!s) {
      if (this.list.length >= this.capacity) throw new Error(`Scene ${this.ctx.id}: more than ${this.capacity} sheets of paper`);
      s = new Sheet(this, this.list.length); this.list.push(s); this.mesh.count = this.list.length;
    }
    s.grow = 1; s.progress = 1; s.size = 0.42; s.shape = 1; s.cord = s.yaw = s.lean = s.roll = s.tint = s.lit = s.gilt = 0; s.light = 0.86; s.face = true;
    return s.set(o);
  }
  release(s: Sheet): void { if (!this.spare.includes(s)) this.spare.push(s); }
  /** Paint the signs ahead of time, so that nothing is painted during play. */
  async warm(chars: Iterable<string>): Promise<void> { for (const _ of this.atlas.warm(chars)) await this.ctx.breathe(); }

  /** A sheet begins or stops to follow something. More of them than there are places: the rest is written like any other. */
  lead(s: Sheet): void {
    if (s.follow && s.walk < 0) { s.walk = this.walkers.indexOf(null); if (s.walk >= 0) this.walkers[s.walk] = s; } else if (!s.follow && s.walk >= 0) { this.walkers[s.walk] = null; s.walk = -1; }
    s.touch();
  }
  private step(s: Sheet): void { s.midFor = -1; const k = s.walk * 4, w = this.walks, p = s.pos; w[k] = p.x; w[k + 1] = p.y; w[k + 2] = p.z; }
  write(s: Sheet, slot: number): void {
    const i = s.index; s.midFor = -1;
    qa.setFromAxisAngle(Y, s.yaw); qb.setFromAxisAngle(X, -s.lean); qc.setFromAxisAngle(Z, s.roll);
    m4.compose(s.pos, qa.multiply(qb).multiply(qc), sv.set(Math.max(1e-4, s.grow * (1 + 0.55 * s.squash)), Math.max(1e-4, s.grow * (1 - s.squash)), Math.max(1e-4, s.grow)));
    m4.toArray(this.mesh.instanceMatrix.array, i * 16); this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceMatrix.array[i * 16 + 3] = s.room;
    if (s.walk >= 0) { this.mesh.instanceMatrix.array[i * 16 + 12] = 9e5 + s.walk; this.step(s); }
    this.ink.setXYZW(i, slot, s.progress, s.shape === EMPTY ? 2 + s.lit : s.shape === LEAF ? 1 + s.gilt * 0.5 * 0.99 : s.shape, s.cord); this.act.setXYZW(i, s.shiver, s.swing, s.tint, s.light + (s.face ? 2 : 0)); this.tintA.setXYZW(i, s.color.r, s.color.g, s.color.b, s.size);
    this.ink.needsUpdate = this.act.needsUpdate = this.tintA.needsUpdate = true;
  }
  private update(): void {
    const c = this.ctx.app, cam = c.cam;
    this.view.x = c.height / (2 * Math.tan((cam.cam.fov * Math.PI) / 360)); this.view.y = this.minPx; this.view.z = this.gust;
    for (let i = 0; i < this.list.length; i++) {
      const s = this.list[i]; if (s.grow > 0 && s.measured !== this.ctx.nav.version) this.measure(s);
      if (!s.follow) continue;
      p0.copy(s.follow.pos).add(s.offset);
      if (p0.distanceToSquared(s.pos) > 1e-8) { s.pos.copy(p0); if (s.walk >= 0) this.step(s); else s.touch(); }
    }
  }
  private measure(s: Sheet): void {
    const nav = this.ctx.nav, p = s.pos; s.measured = nav.version; let room = 0;
    if (!nav.empty) { p1.copy(p); if (nav.snap(p1) && Math.hypot(p1.x - p.x, p1.z - p.z) < 2.5) room = Math.max(0, p.y - p1.y); }
    if (Math.abs(room - s.room) > 0.02) { s.room = room; s.touch(); }
  }
  /** Middle of the paper, for clicks and labels. Cheap to ask in every frame: it is only worked out when the paper or the picture has moved. */
  middle(s: Sheet, out: Vector3): Vector3 {
    const cam = this.ctx.app.cam;
    if (s.midFor !== cam.version) { s.midFor = cam.version; this.locate(s); }
    return out.copy(s.mid);
  }
  private locate(s: Sheet): void {
    const cam = this.ctx.app.cam, px = cam.pixelsPerMetre(s.pos.x, s.pos.y, s.pos.z), k = Math.max(1, this.minPx / Math.max(1, s.size * px));
    p1.set(0, -(s.cord + s.size * 0.5) * k, 0); qa.setFromAxisAngle(Y, s.yaw + (s.face ? Math.atan2(cam.cam.position.x - s.pos.x, cam.cam.position.z - s.pos.z) : 0)); qb.setFromAxisAngle(X, -s.lean); qc.setFromAxisAngle(Z, s.roll);
    const lift = s.room > 0.001 ? Math.max(0, Math.cos(s.lean) * Math.cos(s.roll) * (s.cord + s.size) * k * s.grow - s.room) : 0;
    s.mid.copy(p1.applyQuaternion(qa.multiply(qb).multiply(qc))).add(s.pos); s.mid.y += lift;
  }
}

function paperMaterial(atlas: InkAtlas, view: Vector4, walks: Float32Array): RawShaderMaterial {
  // The hooks are the same text in both stages, so the declarations are filled in per stage afterwards.
  const m = worldMaterial({ inst: true, double: true, head: 'PAPER_HEAD', vert: V_BODY, surface: F_BODY, frag: F_END, uniforms: { ...atlas.uniforms, uPaper2: { value: view }, uWalk: { value: walks } } });
  m.vertexShader = m.vertexShader.replace('PAPER_HEAD', V_HEAD); m.fragmentShader = m.fragmentShader.replace('PAPER_HEAD', F_HEAD);
  m.name = 'paper';
  return m;
}
