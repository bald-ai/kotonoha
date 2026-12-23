/**
 * Her two hands, seen with her own eyes: mittens, cuffs, the sleeves of her coat, a thumb on the paper. The very first picture of the game was
 * these two hands in the dark; here they have her colours. (Real size of the scene: the page is ten metres wide, a mitten three.)
 *
 *   const hands = new Hands(ctx, page, { coat });     hands.grip(k)  0..1 how firmly · hands.apart = metres the two have moved outwards (the pleat opens)
 *   hands.glow = 1                                     they shine from inside, the way the mountain did with the moon in it
 *   hands.thumb(side, lift)                            the thumb moves off the paper: 0 lies on it, 1 lifted and swung aside
 */
import { Euler, Object3D, Quaternion, Vector3, type IUniform, type Mesh, type RawShaderMaterial } from 'three';
import { depthMaterial, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, Geo, curve, lerp, smoothstep, type Col, type V3 } from '../kit/geo';
import type { LetterPage } from './a4s4.page';

const WOOL = '#f3ead6', TRIM = '#f4e7cb';

/** Knitted wool on tubes: uv.x runs along the arm in metres, uv.y once around. */
export const KNIT = /* glsl */ `
  if (kind == 5) {
    float along = uv.x, round_ = uv.y; vec2 q = vec2(round_ * uKnit.x, along * uKnit.y); float cx = abs(fract(q.x) - .5) * 2., row = fract(q.y + cx * .55);
    float gap = smoothstep(.80, 1., cx) * .55 + smoothstep(.16, .0, min(row, 1. - row)) * .42 + smoothstep(.12, .0, cx) * .20, fade = smoothstep(9., 3.2, dep * .16);
    ao *= 1. - gap * .42 * fade; t0_ = gap * fade;
    if (uBand.w > 0.) { float b = (along - uBand.x) / uBand.y; if (b > 0. && b < 1.) { vec2 c = vec2(fract(round_ * uBand.z) - .5, b - .5); float d = abs(c.x) + abs(c.y) * .86, star = smoothstep(.03, -.03, abs(d - .33) - .075) + smoothstep(.03, -.03, d - .12); float rim = step(.5 - abs(b - .5), .075); C = mix(C, uBandC, min(1., star + rim) * .92); } }
  }
  if (uInner.w > 0.) { float f = .5 + .5 * dot(N, normalize(uEye - W)); C = mix(C, uInner.rgb, uInner.w * (.35 + .55 * f)); emit = uInner.w * (.30 + .55 * f * f); }
`;

function tube(g: Geo, path: readonly V3[], r: (t: number) => number, o: { color: Col; flat?: number; sides?: number }): void {
  g.tube(path, r, { sides: o.sides ?? 18, color: o.color, kind: 'cloth', word: CH_ALWAYS, caps: false });
}
const round = (t: number, tip = 0.16): number => (t > 1 - tip ? Math.sqrt(Math.max(0, 1 - ((t - 1 + tip) / tip) ** 2)) : 1);

/** One hand. Its own axes: the wrist at the origin, fingers up (+y), the paper towards -x (for the right hand), viewer at +z, the paper at z = 0. */
export function hand(side: 1 | -1, coat: Col, wool: Col = WOOL, trim: Col = TRIM): { arm: Geo; thumb: Geo } {
  const m = (p: V3): V3 => [p[0] * side, p[1], p[2]], a = new Geo(31), t = new Geo(32);
  a.group(() => {
    // the back of the hand and the four fingers: one soft bag of wool behind the paper, its outer edge looks out beside it
    const palm = curve([m([0.14, -0.62, -0.34]), m([0.12, 0.05, -0.62]), m([-0.02, 0.85, -0.86]), m([-0.34, 1.60, -0.96]), m([-0.66, 2.05, -0.98])], 24);
    tube(a, palm, (k) => lerp(0.60, 0.80, smoothstep(0, 0.4, k)) * round(k, 0.32) + 0.001, { color: wool, sides: 24 });
    // the heel of the thumb comes round the edge to the front
    tube(a, curve([m([0.10, -0.66, -0.12]), m([0.16, -0.22, 0.02]), m([0.12, 0.16, 0.14]), m([-0.04, 0.46, 0.18])], 14), (k) => lerp(0.50, 0.42, k) * round(k, 0.45) + 0.001, { color: wool });
  }, { oneId: true });
  // ribbed cuff, trim, sleeve
  a.group(() => { tube(a, curve([m([0.20, -1.30, -0.22]), m([0.17, -0.95, -0.26]), m([0.13, -0.50, -0.30])], 12), (k) => 0.55 + 0.03 * Math.sin(k * 26) + 0.05 * Math.sin(k * Math.PI), { color: wool, sides: 24 }); }, { oneId: true });
  tube(a, curve([m([0.26, -1.64, -0.16]), m([0.23, -1.44, -0.19]), m([0.20, -1.22, -0.22])], 8), (k) => 0.70 + 0.07 * Math.sin(k * Math.PI), { color: trim, sides: 24 });
  a.group(() => { tube(a, curve([m([1.55, -5.4, 1.1]), m([1.05, -4.0, 0.62]), m([0.56, -2.7, 0.12]), m([0.28, -1.54, -0.14])], 16), (k) => lerp(1.30, 0.78, k) + 0.05 * Math.sin(k * 17), { color: coat, sides: 26 }); }, { oneId: true });
  // the thumb, from its root, lying on the paper and pointing up
  // (its root lies deep in the heel of the hand, so that no edge shows where it begins)
  t.group(() => { tube(t, curve([m([0.10, -0.62, -0.42]), m([0.04, -0.26, -0.13]), m([-0.03, 0.10, 0.05]), m([-0.10, 0.62, 0.06]), m([-0.22, 1.14, -0.02])], 24), (k) => lerp(0.36, 0.32, k) * round(k, 0.27) * lerp(0.72, 1, smoothstep(0, 0.34, k)) + 0.001, { color: wool, sides: 18 }); }, { oneId: true });
  return { arm: a, thumb: t };
}

export class Hands {
  readonly arms: [Mesh, Mesh]; readonly thumbs: [Mesh, Mesh];
  private readonly inner: IUniform; private readonly mats: RawShaderMaterial[] = [];
  private lift: [number, number] = [0, 0]; private squeeze: [number, number] = [1, 1];
  /** Shiver of laughter, 0..1. */
  laugh = 0;
  /** Where the hands are along the short edges: 0 top .. 1 foot of the page. */
  along = 0.70;
  visible = true;
  /** They hold something else than the page: its half width and the height of their grip, in metres, on this object. */
  hold: { half: number; y: number; on: Object3D } | null = null;
  /** How far both hands have let go sideways, metres. */
  away = 0;
  /** 0..1: the left thumb makes room and lies along the hand. */
  aside = 0;
  private clock = 0;
  private readonly p = new Vector3(); private readonly q = new Quaternion(); private readonly e = new Euler(); private readonly o = new Object3D();
  constructor(readonly ctx: SceneCtx, readonly page: LetterPage, look: { coat: Col }) {
    this.inner = { value: [1, 0.80, 0.46, 0] };
    const c = new Geo(1), rgb = c.begin({ color: look.coat }); void rgb;
    const mat = worldMaterial({ uniforms: { uKnit: { value: [30, 6.2] }, uBand: { value: [0.62, 0.62, 9, 1] }, uBandC: { value: col3(look.coat) }, uInner: this.inner, uLamp1: this.lamp }, head: 'uniform vec2 uKnit; uniform vec4 uBand; uniform vec3 uBandC; uniform vec4 uInner; uniform float uLamp1;', surface: 'float t0_ = 0.;' + KNIT, frag: 'tone = 1. - (1. - tone) * (1. - t0_ * .16); if (uLamp1 > 0.) { shadeOf = mix(shadeOf < 0. ? .4 : shadeOf, clamp(.62 - .5 * dot(N, normalize(vec3(.35, .70, .62))), .12, .9), uLamp1); C *= mix(vec3(1.), vec3(1.62, 1.42, 1.30) + vec3(.42, .20, .02) * smoothstep(-3., 6., W.x), uLamp1); }' });
    const depth = depthMaterial();
    this.mats.push(mat, depth); ctx.own(mat); ctx.own(depth);
    const make = (s: 1 | -1) => { const h = hand(s, look.coat); return [ctx.prop(h.arm, { material: mat, depth }), ctx.prop(h.thumb, { material: mat, depth })] as const; };
    const l = make(-1), r = make(1);
    this.arms = [l[0], r[0]]; this.thumbs = [l[1], r[1]];
    ctx.onUpdate((dt) => this.pose(dt));
    this.pose(0);
  }
  /** 1 = in the light of the lantern beside her, as in the first picture; 0 = the light of the reading. */
  set warm(k: number) { this.lamp.value = k; }
  private readonly lamp = { value: 0 };
  set glow(k: number) { (this.inner.value as number[])[3] = k; }
  /** side 0 = left, 1 = right. 0 lies on the paper, 1 has moved off it. */
  thumb(side: 0 | 1, lift: number): void { this.lift[side] = lift; }
  grip(side: 0 | 1, k: number): void { this.squeeze[side] = k; }
  private pose(dt: number): void {
    this.clock += dt;
    const { page, p, q, e } = this, L = page.layout, o = this.hold, on = o ? o.on : page.at, k = on.scale.x, h = (o ? o.half : page.halfWidth * k) + this.away;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, arm = this.arms[i], th = this.thumbs[i], y = o ? o.y : L.h * (0.5 - this.along) * k, jig = this.laugh * Math.sin(this.clock * 23 + i * 1.7) * 0.05, br = Math.sin(this.clock * 0.8 + i) * 0.02;
      arm.visible = th.visible = this.visible;
      // the wrist stands just outside the paper's edge; the whole hand leans inwards
      p.set((s * (h + 0.10)) / k, (y - 0.9 + jig + br) / k, 0).applyMatrix4(on.matrixWorld);
      e.set(-0.04, 0, s * 0.05 + jig * 0.4); q.setFromEuler(e).premultiply(on.quaternion);
      arm.position.copy(p); arm.quaternion.copy(q);
      const f = this.lift[i], sq = this.squeeze[i];
      this.o.position.copy(p); this.o.quaternion.copy(q); this.o.updateMatrix();
      const w = i ? 0 : this.aside;      // the left thumb lies along the hand instead of on the paper
      p.set(s * (-0.10 + 0.30 * f + 0.17 * w), 0.42 - 0.35 * f - 0.10 * w, 0.36 + 0.30 * f - 0.07 * w).applyMatrix4(this.o.matrix); th.position.copy(p);
      e.set(-0.16 + 0.10 * (1 - sq) + 0.35 * f, 0, s * (0.10 - 0.95 * f - 0.36 * w * (1 - f))); th.quaternion.setFromEuler(e).premultiply(this.o.quaternion);
    }
  }
}
function col3(c: Col): number[] { const g = new Geo(1), s = g.begin({ color: c }); g.v(0, 0, 0); g.end(s); return [g.col[0] / 255, g.col[1] / 255, g.col[2] / 255]; }
void Object3D;
