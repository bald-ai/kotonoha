/**
 * III-4: hold paper over a warmth and see what it has been hiding. One sheet (envelope or slip) with up to twelve signs and へ written in orange juice.
 *
 *   const w = new WarmPaper(ctx);                          // in build()
 *   w.dress({ kind: 'envelope', text: envelope(name).glyphs }, { h: 1.02 });
 *   w.heat(x, y, k)                                        // where the flame is behind the paper, 0..1 across and down; k = how strong
 *   w.done[i] = 0..1                                       // how far sign i has come out
 *
 * The paper is part of the painted world and lets the light through. The scorched signs lie on top at the screen's own sharpness: brown,
 * from the middle of every stroke outwards, uneven, with a toasted breath around them, and a thin ember where it is happening right now.
 */
import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, GLSL3, Mesh, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, Vector3, ZeroFactor, type IUniform } from 'three';
import type { SceneCtx } from '../core/scene';
import { U, worldMaterial } from '../core/materials';
import { Geo, lerp } from '../kit/geo';
import { ink } from '../ink/app';
import { INK_TILE, NOISE } from '../ink';
import { perStage } from './a3s4.lamps';

export const MAX = 13;
/** The envelope of the prologue (0.226 x 0.160 with a pointed flap on the long side), turned upright. */
export const ENVELOPE = 0.160 / 0.226;
export interface PaperSign { readonly char: string; readonly vertical?: 'plain' | 'bar' | 'small' | 'corner' }
export interface Dress { kind: 'envelope' | 'slip'; signs: readonly PaperSign[]; /** Height in metres. */ h: number; /** Width / height. */ aspect?: number; /** Signs side by side instead of one under the other. */ across?: boolean }

export class WarmPaper {
  /** Moves the whole sheet: position, rotation, scale, visible. */
  readonly mesh: Mesh;
  readonly done = new Float32Array(MAX);
  private readonly over: Mesh;
  private readonly slot = new Float32Array(MAX);
  /** Box of every sign in paper space: middle x, middle y, size (share of the height), turn (1 = the long mark stands upright). */
  private readonly box = new Float32Array(MAX * 4);
  private readonly u: Record<string, IUniform>;
  private readonly hot = new Vector3(0.5, 0.2, 0);
  private readonly look = new Float32Array(4); // aspect, envelope?, number of signs, burnt corner
  signs: readonly PaperSign[] = [];
  constructor(readonly ctx: SceneCtx) {
    this.u = { uHot: { value: this.hot }, uSheetLook: { value: this.look }, uDone: { value: this.done }, uSlot: { value: this.slot }, uBox: { value: this.box } };
    const g = new Geo(95);
    // one sheet, 1 high, centred, a little hollow like paper that has been carried in a bag
    g.sheet(8, 12, (u, v) => [(u - 0.5), 0.5 - v, 0.012 * Math.sin(u * Math.PI) + 0.006 * Math.sin(v * 5 + u * 2)], { double: true, kind: 'paper', color: '#f7efdc', word: 63, line: 'bold', id: 200 }).flip();
    const m = perStage(worldMaterial({ head: '//WARM', uniforms: this.u, frag: SHEET_FRAG }), '//WARM', '', 'uniform vec3 uHot; uniform float uSheetLook[4];');
    this.mesh = ctx.prop(g, { shadow: false, material: ctx.own(m) });
    this.mesh.visible = false;

    const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0.013, 0.5, -0.5, 0.013, 0.5, 0.5, 0.013, -0.5, 0.5, 0.013]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const p = ctx.app.pipe, app = ctx.app, big = ink.big;
    this.over = new Mesh(q, ctx.own(new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: SIGN_VERT, fragmentShader: SIGN_FRAG, transparent: true, depthWrite: false, side: DoubleSide,
      blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      uniforms: { ...big.uniforms, ...this.u, uTime: U.uTime, tDepth: { get value() { return p.depth; }, set value(_) { /* not ours */ } }, uUse: { value: p.use }, uScreen: { value: p.screen }, uFade: { get value() { return 1 - Math.min(1, app.cover * 1.6); }, set value(_) { /* not ours */ } } },
    })));
    this.over.frustumCulled = false; this.over.matrixAutoUpdate = false; this.over.visible = false;
    void ctx.opened.then(() => { if (!ctx.gone) p.letters.add(this.over); });
    ctx.own({ dispose: () => { this.over.removeFromParent(); this.over.geometry.dispose(); } });
    ctx.app.late.push(this.follow); ctx.own({ dispose: () => { const i = ctx.app.late.indexOf(this.follow); if (i >= 0) ctx.app.late.splice(i, 1); } });
  }
  private readonly follow = (): void => { const v = this.mesh.visible && this.signs.length > 0; this.over.visible = v; if (v) { this.mesh.updateMatrixWorld(true); this.over.matrixWorld.copy(this.mesh.matrixWorld); } };

  /** Lays out the signs. Paints their tiles, so do it before the picture needs them. */
  dress(d: Dress): this {
    const n = Math.min(MAX, d.signs.length), aspect = d.aspect ?? (d.kind === 'envelope' ? ENVELOPE : 0.42);
    this.signs = d.signs.slice(0, n); this.done.fill(0);
    this.look[0] = aspect; this.look[1] = d.kind === 'envelope' ? 1 : 0; this.look[2] = n; this.look[3] = 0;
    this.mesh.scale.set(d.h * aspect, d.h, d.h);
    if (d.across) { const s = Math.min(0.72, (aspect * 0.86) / Math.max(1, n)); for (let i = 0; i < n; i++) this.set(i, 0.5 + ((i - (n - 1) / 2) * s) / aspect, 0.5, s * 0.94, d.signs[i]); } else {
      const top = d.kind === 'envelope' ? 0.09 : 0.07, room = d.kind === 'envelope' ? 0.82 : 0.86, s = Math.min(d.kind === 'envelope' ? 0.215 : aspect * 0.66, room / n), y0 = top + (room - s * n) * 0.42;
      for (let i = 0; i < n; i++) this.set(i, 0.5, y0 + (i + 0.5) * s, s * 0.95, d.signs[i]);
    }
    return this;
  }
  private set(i: number, x: number, y: number, s: number, g: PaperSign): void { // small signs sit in the upper right of their cell when written downwards
    const small = g.vertical === 'small'; this.slot[i] = ink.big.slot(g.char); ink.big.flush();
    this.box[i * 4] = x + (small ? s * 0.13 : 0); this.box[i * 4 + 1] = y - (small ? s * 0.10 : 0); this.box[i * 4 + 2] = s; this.box[i * 4 + 3] = g.vertical === 'bar' ? 1 : 0;
  }
  /** Middle of sign i on the paper: 0..1 across, 0..1 down. */
  at(i: number): { x: number; y: number } { return { x: this.box[i * 4], y: this.box[i * 4 + 1] }; }
  /** The same in the world. */
  world(x: number, y: number, out: Vector3): Vector3 { this.mesh.updateMatrixWorld(true); return out.set(x - 0.5, 0.5 - y, 0.014).applyMatrix4(this.mesh.matrixWorld); }
  heat(x: number, y: number, k: number): void { this.hot.set(x, y, k); }
  /** A corner that was too close to a big fire, 0..1. */
  burn(k: number): void { this.look[3] = k; }
}
void lerp;

/** Washi with light behind it. */
const SHEET_FRAG = /* glsl */ `
{ vec2 q = vec2(uv.x, uv.y); float asp = uSheetLook[0]; vec2 m = vec2((q.x - .5) * asp, q.y);
  vec4 fib = texture(uPaperT, m * vec2(1.9, 1.9)), cl = texture(uNoise, m * .9 + .2);
  vec3 sheet = vec3(.965, .925, .835) * (.94 + .10 * fib.g + .06 * (fib.r - .5));
  // the light behind it: a warm core, a wide soft skirt, fibres stay darker
  vec2 d = vec2((q.x - uHot.x) * asp, q.y - uHot.y); float r = length(d), all_ = sat(uHot.z - 1.), k = min(uHot.z, 1.) * (.93 + .07 * sin(uTime * 7.3) * sin(uTime * 3.1));      // above 1: the light has gone through the whole sheet
  float core = exp(-r * r * 85.) * (1. - .7 * all_), skirt = exp(-r * r * 11.), thin = .74 + .52 * fib.g * (.6 + .8 * cl.r);
  float far = .10 + .10 * exp(-q.y * -1.2) * 0.;
  // an envelope is folded: a pointed flap from the long side, a shallower one against it, both only seen against the light
  float seam = 0.; if (uSheetLook[1] > .5) { float y0 = q.y - .5, mid = .5 - sqrt(y0 * y0 + .0012), flap = 1. - 1.18 * mid, pocket = .80 * mid;
    seam = smoothstep(.013, .003, abs(q.x - flap) * asp * .70) * .55 + smoothstep(flap - .002, flap + .002, q.x) * .17 + smoothstep(.010, .002, abs(q.x - pocket) * asp * .78) * .20 + smoothstep(pocket + .002, pocket - .002, q.x) * .07; }
  float below = (exp(-(1. - q.y) * 3.1) + .34 * exp(-(1. - q.y) * .9)) * (.55 + .45 * k) * step(.001, uHot.z);                     // the flame itself stands right under the paper
  float lightK = (k * (core * 1.20 + skirt * .82) + below * .46 + all_ * (.46 + .30 * exp(-r * r * 2.2))) * thin * (1. - seam * .55);
  vec3 cold = sheet * vec3(.63, .615, .68) * (.93 + .12 * cl.g) * (1. - seam * .12);
  vec3 warm = mix(vec3(.90, .46, .17), vec3(1.0, .80, .46), sat(core * .95 + skirt * .22)) * sheet;
  vec3 night = mix(cold, warm * (1.12 + .30 * core * k), sat(lightK * 1.15));
  // brown and curling where the fire was too big
  float corner = uSheetLook[3] * smoothstep(.62, .0, length(vec2((1. - q.x) * asp, 1. - q.y)) * 1.6 + (cl.r - .5) * .5 + (1. - uSheetLook[3]) * .5); night = mix(night, vec3(.34, .19, .09), corner * .92);
  C = uNight.x > .02 ? shine(night, N, W) : sheet; tone = mix(tone * .35, .0, sat(lightK)); lum = 0.; }`;

const SIGN_VERT = /* glsl */ `
precision highp float;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; out vec2 vP;
void main() { vP = vec2(position.x + .5, .5 - position.y); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
const SIGN_FRAG = /* glsl */ `
precision highp float; precision highp int;
in vec2 vP; out vec4 o;
uniform vec3 uHot; uniform float uSheetLook[4]; uniform float uDone[${MAX}]; uniform float uSlot[${MAX}]; uniform vec4 uBox[${MAX}]; uniform float uTime;
uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform float uFade; uniform mat4 projectionMatrix;
${NOISE}
${INK_TILE}
float metres(float z) { return projectionMatrix[3][2] / (z * 2. - 1. + projectionMatrix[2][2]); }
void main() {
  if (metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - .035) discard;
  float asp = uSheetLook[0]; int n = int(uSheetLook[2] + .5), hit = -1; vec2 b = vec2(0.);
  // which sign is this? They never overlap
  for (int i = 0; i < n; i++) { vec2 c = vec2((vP.x - uBox[i].x) * asp, vP.y - uBox[i].y) / uBox[i].z; if (max(abs(c.x), abs(c.y)) < .58 && uDone[i] > .001) { hit = i; b = c; } }
  if (hit < 0) discard;
  float p = uDone[hit]; if (uBox[hit].w > .5) b = vec2(b.y, -b.x);          // the long mark stands up: its beginning is on top
  vec2 box = b + .5; vec4 g = texture(tInk, inkUv(box, uSlot[hit]));
  float px = max(length(dFdx(vP * vec2(asp, 1.))), length(dFdy(vP * vec2(asp, 1.)))) / uBox[hit].z;
  float sd = (g.b * 2. - 1.) * 5.;                                             // edge of the stroke = 0, in units of .01 of the square
  vec2 w = box * 7. + uSlot[hit] * 3.1; float n1 = vnoise(w), n2 = vnoise(w * 4.3 + 7.), n3 = vnoise(w * 15.);
  // warmth eats its way from the middle of a stroke outwards, and not everywhere at the same time
  float front = mix(4.6, -.35, smoothstep(0., .92, p)) + (n1 - .5) * 3.4 * (1. - p * .72) + (n2 - .5) * 1.1, soft = max(px * 62., .16) + (1. - p) * .5;
  float in0 = smoothstep(-soft, soft, sd - front), edge = exp(-pow((sd - front) / .55, 2.)) * smoothstep(.02, .2, p) * smoothstep(1., .82, p);
  float haze = smoothstep(-5., 1.2, sd) * smoothstep(.05, .7, p);              // toasted paper around it
  float deep = smoothstep(.2, 3.4, sd - front + (n1 - .5) * 2.) , uneven = .80 + .20 * n1 - .10 * n3;
  vec3 brown = mix(vec3(.60, .33, .13), vec3(.235, .105, .040), sat3(deep * .85 + p * .30 - .1)); brown *= .92 + .16 * n2;
  float a = max(in0 * uneven * mix(.72, .97, p), haze * .17);
  vec3 c = mix(vec3(.72, .44, .18), brown, smoothstep(.12, .6, in0));
  vec3 lit = c * (1. + .55 * min(uHot.z, 1.) * clamp(2. - uHot.z, .2, 1.) * exp(-dot((vP - uHot.xy) * vec2(asp, 1.), (vP - uHot.xy) * vec2(asp, 1.)) * 26.));
  vec3 ember = vec3(1., .52, .14) * edge * (.55 + .45 * sin(uTime * 9. + n1 * 20.)) * .9;
  a *= uFade; o = vec4(lit * a + ember * uFade, a);
}`.replace('sat3(', 'clamp1(').replace('float metres(float z)', 'float clamp1(float x) { return clamp(x, 0., 1.); }\nfloat metres(float z)');
