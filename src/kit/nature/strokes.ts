/**
 * Strokes — brush lines in space: grass, needles, twigs, bark, the ribs of a mountain. One draw call for all of them.
 *
 *   const s = new Strokes();
 *   s.line([[0, 0, 0], [0.1, 0.5, 0], [0.4, 0.8, 0]], 0.04, { word: W.tree, sway: 0.4 });   // points, full width in metres
 *   s.mesh(ctx);
 *
 * A line always faces the viewer, never gets thinner than about one pixel (it fades instead) and is anti-aliased by its own shader.
 * It is drawn over the finished surfaces with the depth buffer on, so it costs no outline and leaves no hole in the picture.
 * Before its word is named it is plain ink; afterwards the ink drinks some of `color`.
 */
import { BufferAttribute, BufferGeometry, Mesh, type RawShaderMaterial } from 'three';
import { clamp, rgb, type Col, type V3 } from '../geo';
import { SOFT } from '../../core/look';
import { paintMaterial, U } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { AIR_GLSL, REVEAL_GLSL, view } from './shared';

export interface StrokeOpts {
  /** How black the ink is, 0..1 (default 0.85). */
  dark?: number;
  /** Dry brush: 0 = wet and solid, 1 = streaky towards the end (default 0.2). */
  dry?: number;
  /** How far the wind moves the far end, 0..1. */
  sway?: number;
  /** Share of the length that swells at the start / thins out at the end. */
  taper0?: number; taper1?: number;
  /** Your own width curve, 0..1 along the line => 0..1. Replaces the tapers. */
  w?: (u: number) => number;
  word?: number;
  /** What the ink turns towards once named. Pale colours stay ink while unnamed. */
  color?: Col;
  /** 0 = pure ink, 1 = pure colour once named (default 0.55). */
  tint?: number;
}

const grow = <T extends Float32Array | Uint8Array | Int8Array | Uint32Array>(a: T, n: number): T => { if (n <= a.length) return a; const b = new (a.constructor as new (n: number) => T)(Math.max(n, a.length * 2)); b.set(a as never); return b; };

export class Strokes {
  nv = 0; ni = 0;
  private pos = new Float32Array(4096);   // xyz, signed half width
  private tan = new Int8Array(4096);      // direction, sway
  private str = new Uint8Array(4096);     // along, seed, dark, dry
  private col = new Uint8Array(4096);     // rgb, word
  private mixv = new Uint8Array(1024);    // tint
  private idx = new Uint32Array(8192);
  private k = 0;
  get tris(): number { return this.ni / 3; }

  line(pts: readonly V3[], width: number, o: StrokeOpts = {}): this {
    const n = pts.length; if (n < 2) return this;
    const v0 = this.nv, m = v0 + n * 2;
    this.pos = grow(this.pos, m * 4); this.tan = grow(this.tan, m * 4); this.str = grow(this.str, m * 4); this.col = grow(this.col, m * 4); this.mixv = grow(this.mixv, m); this.idx = grow(this.idx, this.ni + (n - 1) * 6);
    let L = 0; for (let i = 1; i < n; i++) L += len(pts[i], pts[i - 1]);
    const c = rgb(o.color ?? '#241f26'), seed = (this.k++ * 0.618) % 1, t0 = o.taper0 ?? 0.12, t1 = o.taper1 ?? 0.5, sway = o.sway ?? 0;
    let acc = 0;
    for (let i = 0; i < n; i++) {
      if (i) acc += len(pts[i], pts[i - 1]);
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i], u = L > 0 ? acc / L : 0, l = len(a, b) || 1;
      const w = width * 0.5 * (o.w ? o.w(u) : Math.min(1, 0.25 + 0.75 * Math.pow(Math.min(1, u / Math.max(t0, 1e-3)), 0.6)) * Math.min(1, Math.pow(Math.max(0, (1 - u) / Math.max(t1, 1e-3)), 0.75) + 0.02) * (1 + 0.16 * Math.sin(u * 9 + seed * 40)));
      for (const sd of [-1, 1]) {
        const v = this.nv++, q = v * 4;
        this.pos[q] = p[0]; this.pos[q + 1] = p[1]; this.pos[q + 2] = p[2]; this.pos[q + 3] = sd * Math.max(w, 1e-4);
        this.tan[q] = ((b[0] - a[0]) / l) * 127; this.tan[q + 1] = ((b[1] - a[1]) / l) * 127; this.tan[q + 2] = ((b[2] - a[2]) / l) * 127; this.tan[q + 3] = clamp(sway * u * u, 0, 1) * 127;
        this.str[q] = u * 255; this.str[q + 1] = seed * 255; this.str[q + 2] = clamp(o.dark ?? 0.85, 0, 1) * 255; this.str[q + 3] = clamp(o.dry ?? 0.2, 0, 1) * 255;
        this.col[q] = c[0] * 255; this.col[q + 1] = c[1] * 255; this.col[q + 2] = c[2] * 255; this.col[q + 3] = o.word ?? 0;
        this.mixv[v] = clamp(o.tint ?? 0.55, 0, 1) * 255;
      }
      if (i) { const a2 = v0 + (i - 1) * 2, x = this.idx; x[this.ni++] = a2; x[this.ni++] = a2 + 1; x[this.ni++] = a2 + 3; x[this.ni++] = a2; x[this.ni++] = a2 + 3; x[this.ni++] = a2 + 2; }
    }
    return this;
  }
  /** Turn, scale and move everything from vertex `from` on (used by Nature.stand). */
  place(from: number, at: V3, yaw: number, s: number): void {
    const c = Math.cos(yaw), n = Math.sin(yaw), p = this.pos, t = this.tan;
    for (let v = from; v < this.nv; v++) {
      const q = v * 4, x = p[q] * s, z = p[q + 2] * s, a = t[q], b = t[q + 2];
      p[q] = x * c + z * n + at[0]; p[q + 1] = p[q + 1] * s + at[1]; p[q + 2] = z * c - x * n + at[2]; p[q + 3] *= s;
      t[q] = a * c + b * n; t[q + 2] = b * c - a * n;
    }
  }
  bake(): BufferGeometry {
    const g = new BufferGeometry(), n = this.nv;
    g.setAttribute('position', new BufferAttribute(this.pos.slice(0, n * 4), 4)); g.setAttribute('aTan', new BufferAttribute(this.tan.slice(0, n * 4), 4, true));
    g.setAttribute('aStr', new BufferAttribute(this.str.slice(0, n * 4), 4, true)); g.setAttribute('aCol', new BufferAttribute(this.col.slice(0, n * 4), 4, true)); g.setAttribute('aMix', new BufferAttribute(this.mixv.slice(0, n), 1, true));
    g.setIndex(new BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1));
    return g;
  }
  /** Bake and put into the picture. Returns null when nothing was drawn. */
  mesh(ctx: SceneCtx, material = strokeMaterial()): Mesh | null {
    if (!this.nv) return null;
    view(ctx);
    const m = new Mesh(this.bake(), material);
    m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false;
    ctx.paint.add(m);
    return m;
  }
}
const len = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const VERT = /* glsl */ `
precision highp float; precision highp int;
in vec4 position; in vec4 aTan, aStr, aCol; in float aMix;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uTime, uLook, uViewH; uniform vec4 uWind, uAir, uFog; uniform vec3 uEye, uFwd, uInk, uPaper; uniform sampler2D uNoise;
${REVEAL_GLSL}
${AIR_GLSL}
${SOFT}
out vec3 vS; out vec4 vP; out vec3 vC;
void main() {
  mat4 M = modelMatrix; M[0][3] = 0.; vec3 c = (M * vec4(position.xyz, 1.)).xyz, w = c + sway(c, aTan.w); if (aTan.w > 0.) w += room(c, aTan.w); if (uSoft[0].w > 0. && uSoft[1].w < .5) w = soft(w); if (uTouch[0].w > 0.) w = felt(w); float ms = length(M[1].xyz);
  float d = dot(w - uEye, uFwd);
  vec4 v = viewMatrix * vec4(w, 1.);
  vec3 t = mat3(viewMatrix) * (mat3(M) * aTan.xyz); vec2 q = normalize(t.xy + vec2(1e-5, 0.)), n = vec2(-q.y, q.x);
  float k = uViewH * .5 * projectionMatrix[1][1] / -v.z, hw = abs(position.w) * ms * k, fade = min(1., hw / .5), s = sign(position.w);
  hw = max(hw, .5); v.xy += n * s * (hw + 1.) / k;
  float named = reveal(int(aCol.a * 255. + .5), c);
  vec3 ink = mix(uInk, aCol.rgb, aMix);   // the composite shows it grey until the thing below it is named
  float lum = dot(aCol.rgb, vec3(.3, .59, .11));
  vC = ink; vS = vec3(aStr.x, s * (hw + 1.), hw);
  vP = vec4(aStr.y, aStr.z * fade * (1. - air(w, d)) * mix(1. - .45 * smoothstep(.45, .8, lum) * aMix, 1. - .55 * aMix * smoothstep(.12, .5, lum), named), aStr.w, 0.);
  gl_Position = projectionMatrix * vec4(v.xyz * .9965, 1.);
}`;
const FRAG = /* glsl */ `
precision highp float;
in vec3 vS; in vec4 vP; in vec3 vC; uniform sampler2D uNoise; layout(location = 0) out vec4 o;
void main() {
  float y = vS.y / max(vS.z, 1.);
  vec4 b = texture(uNoise, vec2(vS.x * .55 + vP.x * 7., y * .03 * min(vS.z, 8.) / 3. + vP.x * 3.7));
  float cov = clamp(vS.z * (1. - .30 * (1. - b.r)) + .5 - abs(vS.y), 0., 1.);
  float gone = vP.z * (.25 + .95 * vS.x);
  float a = cov * mix(1., smoothstep(gone - .12, gone + .14, b.a), step(1.3, vS.z) * step(.01, vP.z)) * vP.y * (.80 + .35 * b.r);
  if (a < .01) discard;
  o = vec4(vC * a, a);
}`;
let mat: RawShaderMaterial | null = null;
/** The one material all strokes share. */
export const strokeMaterial = (): RawShaderMaterial => (mat ??= paintMaterial(VERT, FRAG, {
  uTime: U.uTime, uLook: U.uLook, uViewH: view.height, uWind: U.uWind, uAir: U.uAir, uFog: U.uFog, uEye: U.uEye, uFwd: U.uFwd, uInk: U.uInk, uPaper: U.uPaper, uNoise: U.uNoise, uRev: U.uRev, uRevX: U.uRevX, uSoft: U.uSoft, uHer: U.uHer, uTouch: U.uTouch,
}));
