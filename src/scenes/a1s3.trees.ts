/**
 * Trees that grow while you watch. A tree of the nature kit (the one that stands like 木) whose vertices know when they are born:
 * the trunk shoots up, the boughs reach out from it, then the leaf clouds burst open, one after the other, and overshoot.
 *
 *   const t = new GrowTree(ctx, AT.r1, treeModel(ctx, { h: 5.2, seed: 4 }), { yaw: Math.PI });
 *   await t.grow(1.5);      t.k = 0.4;      await t.burn();      t.set(1);
 *
 * Everything happens in the vertex shader from two numbers. The still shadow map is redrawn only while something moves.
 */
import { Mesh, Vector4, type BufferGeometry, type RawShaderMaterial } from 'three';
import type { SceneCtx } from '../core/scene';
import { depthMaterial, worldMaterial } from '../core/materials';
import { ease } from '../core/ease';
import { CH_ALWAYS, rng, TAU, type V3 } from '../kit/geo';
import { leafMaterial, Nature, PAL } from '../kit/nature';
import { clump } from '../kit/nature/trees';

/** Everything here is measured in tree heights from its foot: y up the trunk, r out along a bough. */
const HEAD = /* glsl */ `
uniform vec4 uFoot; uniform vec4 uGrow;   // foot xyz, height | growth 0..1, burnt 0..1, fallen to ash 0..1, sway of the new tree
float over(float k) { k = clamp(k, 0., 1.) - 1.; return 1. + 2.9 * k * k * k + 1.9 * k * k; }`;
const WOOD = /* glsl */ `
  { float H = uFoot.w, g = uGrow.x; vec3 q = (wp - uFoot.xyz) / H; float r = length(q.xz), tip = over(g / .42) * 1.02;
    // boughs start where 木 crosses: they grow from there outwards
    float bough = smoothstep(.055, .085, r) * step(.16, q.y); vec3 J = vec3(0., q.y > .60 ? .655 : .612, 0.);
    float l = length(q - J), T = over((g - (q.y > .60 ? .24 : .30)) / .34) * .52; vec3 b = J + (q - J) * min(1., T / max(l, 1e-3));
    vec3 t = vec3(q.xz * mix(.35, 1., smoothstep(0., .55, g)), 0.).xzy; t.y = min(q.y, tip); if (q.y < .16) t.xz = q.xz * smoothstep(0., .5, g);
    q = mix(t, b, bough); q.xz *= step(.002, g);
    // a young tree whips to and fro before it stands
    float w = uGrow.w * q.y * q.y; q.x += w; q.y -= abs(w) * .25;
    // burnt: thin and black, and in the end a line that falls over into nothing
    q.xz *= 1. - .45 * uGrow.y; q.y *= 1. - uGrow.z; q.xz *= 1. + uGrow.z * .6;
    wp = uFoot.xyz + q * H; }`;
const LEAF = /* glsl */ `
  { float H = uFoot.w; vec3 q = (c - uFoot.xyz) / H; float r = length(q.xz), born = q.y < .06 ? 9. : .40 + .10 * q.y + .34 * r + iRot.z * .09, k = (uGrow.x - born) / .20;
    float s = k <= 0. ? 0. : k >= 1. ? 1. : over(k); vec3 out_ = normalize(iNor.xyz - 128.); c += out_ * (s - 1.) * .10 * H * step(.06, q.y);
    float w = uGrow.w * q.y * q.y; c.x += w * H; gr *= s * (1. - smoothstep(iRot.z * .55, iRot.z * .55 + .35, uGrow.y)); }`;
const CHAR = /* glsl */ `C = mix(C, vec3(.10, .085, .095), smoothstep(.0, .5, uGrow.y));`;

export interface ModelOpts { h: number; seed: number; word?: number; leafy?: number }
/** One tree, standing on the origin. Several GrowTrees may wear the same one: turned round it is another tree. */
export interface TreeModel { h: number; wood: BufferGeometry; leaf: BufferGeometry; strokes: Mesh | null; taken: boolean }
/** A tree that comes out of the word 木 has its colour from the start: she knows that word. */
export function treeModel(ctx: SceneCtx, o: ModelOpts): TreeModel {
  const n = new Nature(ctx, { word: o.word ?? CH_ALWAYS, seed: o.seed }), r = rng(o.seed * 7 + 3), H = o.h;
  n.ki([0, 0, 0], { h: H, seed: o.seed, tint: 'red', leafy: o.leafy ?? 1.5 });
  // more leaves than the tree in the kit has, but only where the four strokes end: it stays the sign
  n.g.group(() => {
    for (const [x, y, z, q] of [[0.005, 1.00, 0, 0.135], [-0.075, 0.93, 0.03, 0.095], [0.085, 0.925, -0.02, 0.10], [-0.425, 0.695, 0, 0.115], [-0.33, 0.725, 0.03, 0.07], [0.445, 0.735, 0, 0.12], [0.34, 0.755, 0.03, 0.075], [-0.435, 0.295, 0.03, 0.10], [0.455, 0.305, 0.03, 0.105]] as const)
      clump(n as never, r, [x * H, y * H, z * H], q * 1.25 * H, q * 0.62 * H, q * 0.95 * H, { colors: PAL.maple.autumn, shape: 'maple', size: H * 0.021, count: Math.round(480 * q), id: 0, sway: 0.35, loose: 0.22 });
  }).paint({ word: n.word });
  const strokes = n.ink.mesh(ctx); if (strokes) strokes.visible = false;
  return { h: H, wood: n.g.bake(), leaf: n.leaf.bake(), strokes, taken: false };
}

export class GrowTree {
  private readonly u = { uFoot: { value: new Vector4() }, uGrow: { value: new Vector4(0, 0, 0, 0) } };
  private readonly parts: Mesh[] = [];
  private readonly strokes: Mesh | null = null;
  /** Height in metres. */ readonly h: number;
  /** 0 nothing there .. 1 full grown. */
  get k(): number { return this.u.uGrow.value.x; }
  set k(v: number) { this.u.uGrow.value.x = v; this.show(); }
  /** `yaw`: PI = the same tree from behind, which nobody notices. */
  constructor(private readonly ctx: SceneCtx, readonly foot: V3, model: TreeModel, o: { scale?: number; yaw?: number } = {}) {
    const k = o.scale ?? 1; this.h = model.h * k;
    this.u.uFoot.value.set(foot[0], foot[1], foot[2], this.h);
    const m: RawShaderMaterial = worldMaterial({ uniforms: this.u, head: HEAD, vert: WOOD, surface: CHAR }), d = depthMaterial({ uniforms: this.u, head: HEAD, vert: WOOD }), l = leafMaterial({ uniforms: this.u, head: HEAD, leaf: LEAF, surface: CHAR });
    ctx.own(m); ctx.own(d); ctx.own(l);
    this.parts.push(ctx.prop(model.wood, { material: m, depth: d }), ctx.prop(model.leaf, { material: l, shadow: false }));
    if (model.strokes) { const s = model.taken ? new Mesh(model.strokes.geometry, model.strokes.material) : model.strokes; s.frustumCulled = false; s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; if (model.taken) ctx.paint.add(s); this.strokes = s; }
    model.taken = true;
    for (const p of [...this.parts, ...(this.strokes ? [this.strokes] : [])]) { p.position.set(foot[0], foot[1], foot[2]); p.rotation.y = o.yaw ?? 0; p.scale.setScalar(k); }
    if (this.strokes) { this.strokes.updateMatrix(); this.strokes.matrixWorld.copy(this.strokes.matrix); }
    this.show();
  }
  private show(): void {
    const g = this.u.uGrow.value, on = g.x > 0.001 && g.z < 0.999;
    for (const p of this.parts) p.visible = on;
    if (this.strokes) this.strokes.visible = on && g.x > 0.93 && g.y < 0.05;
    this.ctx.app.shadows.dirty = true;
  }
  /** Jump to a state: 1 = it has always been here. */
  set(k: number): void { this.u.uGrow.value.set(k, 0, 0, 0); this.show(); }
  /** Up it goes. Resolves when it stands still. */
  async grow(seconds = 1.5): Promise<void> {
    const g = this.u.uGrow.value; g.set(0, 0, 0, 0);
    void this.ctx.tween(seconds * 1.25, (k) => { g.w = Math.sin(k * 17) * 0.055 * (1 - k) ** 1.4 * Math.min(1, k * 6); }, ease.linear);
    await this.ctx.tween(seconds, (k) => { g.x = k; this.show(); }, ease.linear);
    await this.ctx.wait(seconds * 0.25); this.show();
  }
  /** Leaves gone, a black match. */
  async char(seconds = 0.9): Promise<void> { const g = this.u.uGrow.value; await this.ctx.tween(seconds, (k) => { g.y = k; this.show(); }, ease.linear); }
  /** The match crumbles. */
  async crumble(seconds = 0.45): Promise<void> { const g = this.u.uGrow.value; await this.ctx.tween(seconds, (k) => { g.z = k; this.show(); }, ease.in); g.set(0, 0, 0, 0); this.show(); }
  /** Leans over by this much at the top (tree heights), for two trees that find each other. */
  lean(x: number): void { this.u.uGrow.value.w = x; this.ctx.app.shadows.dirty = true; }
}

/** Fallen leaves round the feet of the trees: they open where the colour of their puddle arrives (nature kit, leaf flag `grow`). */
export function carpets(ctx: SceneCtx, spots: readonly { at: V3; r: number; count: number; word: number; height: (x: number, z: number) => number }[]): void {
  const n = new Nature(ctx, { word: 0, seed: 9 }), r = rng(61), C = PAL.maple.autumn;
  for (const s of spots) for (let i = 0; i < s.count; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * s.r, x = s.at[0] + Math.cos(a) * d, z = s.at[2] + Math.sin(a) * d * 0.9;
    n.leaf.add([x, s.height(x, z) + 0.045, z], r.range(0.075, 0.135), { shape: 'maple', color: r.pick(C), thin: 0.5, rot: r() * TAU, normal: [0, 1, 0.15], sway: 0, word: s.word, grow: true });
  }
  n.done();
}
