/**
 * THE PAGE. One sheet of washi with the whole Letter on it, in real ink. The prologue holds it, the fox is folded from it, she reads it at the end:
 * always this sheet, always this ink.
 *
 *   const page = new LetterPage(ctx, { layout: layoutLetter(gift()), scale: 0.36 });
 *   await page.paint(() => ctx.breathe());          // in build(): writes all signs once (about 160 small draw calls)
 *   page.at.position.set(0, 2, 0);                  // an Object3D: move, turn and scale it like anything else
 *   page.open = 0;                                  // the pleat: 0 closed, 1 flat · page.book = 1 folded in half, as it lies in the envelope
 *   page.read(12, time);                            // word 12 has been read: its ink turns wet, takes the colour of the people who gave it, and dries
 *   page.light(box)                                 // the soft light lies on this word
 *   page.pick(x, y)                                 // CSS pixels → place on the sheet, and the word there
 *   page.width = 0.3; page.belly = 1.5; page.flutter(1.2); page.flag = 1; page.wrap(1);   // the wind of the prologue
 *   page.spot('tegami') / page.spot('sender')       // where 手紙 of line 1 and his name are, 0..1 across and down the sheet as it is seen: under her thumbs
 *
 * Two meshes, one shape: the paper belongs to the painted world (pigment layer), the ink is drawn last at the screen's own sharpness and hides behind
 * thumbs by a look into the depth buffer. Both bend by the same few lines of GLSL (PAGE_SHAPE).
 */
import { DataTexture, DoubleSide, GLSL3, Mesh, NearestFilter, NoBlending, Object3D, RawShaderMaterial, Vector2, Vector3, Vector4, type BufferGeometry, type IUniform, type Texture } from 'three';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import { fxMaterial } from '../core/materials';
import { INK_READ, NOISE, TILE_PAD } from '../ink/glsl.ts';
import type { InkTarget } from '../ink/gpu.ts';
import { shapeGlyph, STRIDE } from '../ink/shape.ts';
import { glyph } from '../ink/strokes.ts';
import { Geo } from '../kit/geo';
import { type Box, type Layout, type Sign, type Word } from './a4s4.layout';

/** Pixels per sign in the ink picture. */
const K = 84, CELL = 10;                                 // the word table: cells per sign

/** Shape of the sheet. s = from the right edge to the left, y = from the top down, both in signs. */
export const PAGE_SHAPE = /* glsl */ `
uniform vec4 uPg;      // width, height, where the pleat is, half of what it swallows
uniform vec4 uBend;    // pleat angle 0 flat .. PI closed, belly towards the reader, top edge curling back, breath
uniform vec4 uBend2;   // tremble at the pleat, half fold 0 .. PI (envelope), roll of the free edge, seconds
uniform vec4 uBend3;   // the strip with his name: where it is folded, how wide it is, angle 0 flat .. PI folded back
uniform vec4 uAir2;    // flutter (signs), its clock, flag 0..1 (held at the lower corners, the rest beats in the wind), wrapped round something: 1 / radius in signs
vec3 pagePt(float s, float y) {
  float s0 = s, fl = max(s - uBend3.x, 0.); s = min(s, uBend3.x);
  float a = uBend.x, b = clamp(s - uPg.z, 0., uPg.w), c = max(s - uPg.z - uPg.w, 0.), X = min(s, uPg.z) + b * cos(a) + c, Z = -b * sin(a), shut = a / 3.14159265;
  X += fl * cos(uBend3.z); Z -= fl * sin(uBend3.z) + step(.0005, fl) * .03 * uBend3.z / 3.14159265;
  float all = uPg.x - uBend3.y - 2. * uPg.w + uPg.w * (1. + cos(a)) + uBend3.y * max(cos(uBend3.z), 0.), lay = step(uPg.z + .0005, s) + step(uPg.z + uPg.w + .0005, s);
  Z -= lay * .020 * shut * exp(-c * .5);
  float t = uBend2.x; if (t > 0.) Z += t * exp(-abs(s - uPg.z) * .55) * (.55 + .45 * sin(uBend2.w * 41.)) * step(uPg.z + uPg.w * .5, s);
  float w = uBend2.y; if (w > 0.) { float d = max(X - uPg.z, 0.); X = min(X, uPg.z) + d * cos(w); Z -= d * sin(w) + step(.001, d) * .05 * w / 3.14159265; all -= (all - uPg.z) * (1. - cos(w)) * .5 * step(1.5707, w) + (all - uPg.z) * (1. - max(cos(w), 0.)) * step(w, 1.5707); }
  float x = all * .5 - X, u = clamp(2. * x / max(all, 1.), -1.2, 1.2), v = 1. - y / uPg.y;
  Z += uBend.y * (1. - u * u) - uBend.z * v * v * v + uBend.w * sin(uBend2.w * .8 + x * .22 + y * .10) + uBend2.z * smoothstep(.72, 1., y / uPg.y) * smoothstep(.72, 1., y / uPg.y);
  vec3 q = vec3(x, uPg.y * .5 - y, Z);
  if (uAir2.x > 0.) q.z += uAir2.x * (sin(x * .42 + uAir2.y) * .62 + sin(x * .21 - y * .37 + uAir2.y * 1.37 + 1.) * .55 + sin(y * .8 + x * .13 + uAir2.y * 2.3) * .16);
  if (uAir2.z > 0.) { float f = uAir2.z * v, w2 = sin(v * 5.2 - uAir2.y * 1.6 + x * .10) * .9 + sin(v * 11. - uAir2.y * 2.9 - x * .16) * .30; q.z += f * (w2 * uPg.y * .12 - v * uPg.y * .22); q.y -= f * v * uPg.y * .07 * (1. + .4 * w2); q.x += f * v * sin(uAir2.y * .7) * .6; }
  if (uAir2.w > 0.) { float r = 1. / uAir2.w, an = q.x * uAir2.w; q.x = sin(an) * (r + q.z); q.z = cos(an) * (r + q.z) - r; }
  return q;
}
vec3 pageN(float s, float y) { float e = .06; vec3 p = pagePt(s, y); return normalize(cross(pagePt(s - e, y) - pagePt(s + e, y), pagePt(s, y - e) - pagePt(s, y + e))); }
`;

const PAPER_VERT = GLOBALS + PAGE_SHAPE + /* glsl */ `
in vec3 position; in vec2 uv; uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec2 vS; out vec3 vN; out vec4 vWp;
void main() {
  float s = uv.x, y = uv.y; vS = uv; vec3 p = pagePt(s, y);
  vN = normalize(mat3(modelMatrix) * pageN(s, y)); vec3 w = (modelMatrix * vec4(p, 1.)).xyz; vWp = vec4(w, dot(w - uEye, uFwd));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

/** How the sheet looks: also used by the folded sheet (a4s4.sheet.ts). p = place on the sheet in signs. */
export const WASHI = /* glsl */ `
vec4 washiN(vec2 p) { return texture(uNoise, p * .031 + .17); }
float washiEdge(vec2 p, vec2 size) { vec2 q = min(p, size - p); float n = texture(uNoise, p * .083).r - .5, f = texture(uPaperT, p * .071).g - .16; return min(q.x, q.y) + n * .34 + f * .30; }
vec3 washi(vec2 p) {
  vec4 n = washiN(p), f = texture(uPaperT, p * .052), g = texture(uPaperT, p.yx * .021 + .4);
  vec3 c = mix(vec3(.985, .953, .880), vec3(.945, .888, .770), smoothstep(.35, .75, n.r * .6 + g.b * .4) * .55);
  c *= 1. + (f.r - .5) * .055; c = mix(c, vec3(1., .985, .94), smoothstep(.22, .55, f.g) * .45); c = mix(c, vec3(.80, .69, .52), smoothstep(.40, .62, g.g) * .16);
  return c;
}`;

const PAPER_FRAG = GLOBALS + PIGMENT + WASHI + /* glsl */ `
in vec2 vS; in vec3 vN; in vec4 vWp;
uniform vec4 uPg; uniform vec4 uBend; uniform vec4 uBend2;
uniform vec4 uGlow; uniform vec4 uGlowK;      // the reading light: middle, half size · strength, colour warmth, seal of light over the whole page (x of the walking light), its strength
uniform vec3 uSkyL; uniform vec4 uLampP; uniform vec3 uLampC; uniform vec4 uTreeL;   // light: from the night, from the lantern (place, reach), from the leaves above
uniform sampler2D tCrease; uniform vec2 uCrease; uniform float uExact;
void main() {
  vec2 p = vS, z = uPg.xy; float e = washiEdge(p, z); if (e < .10) discard;
  vec3 W = vWp.xyz, N = normalize(vN); bool back = dot(N, normalize(uEye - W)) < 0.; if (back) N = -N;
  vec2 q = back ? vec2(z.x - p.x, p.y) + vec2(7., 3.) : p;
  vec3 C = washi(q); C *= mix(.90, 1., smoothstep(.10, .55, e)); C = mix(C, vec3(1., .985, .94), smoothstep(.34, .12, e) * .55);
  // the pleat: one dark line, and the soft shadow of the paper that lies on top
  float shut = uBend.x / 3.14159265, d = p.x - uPg.z; float line = 0.;
  if (!back) { float w = fwidth(p.x) * 1.1 + .018; line = shut * smoothstep(w, 0., abs(d - .02)) * .62; C *= 1. - .40 * shut * smoothstep(1.15, 0., d) * step(0., d) - .10 * shut * smoothstep(-.5, 0., d) * step(d, 0.); }
  float open = 1. - shut; { float w = fwidth(p.x) + .012, c0 = abs(d), c1 = abs(d - uPg.w), c2 = abs(d - 2. * uPg.w); float k = max(max(smoothstep(w, 0., c0), smoothstep(w, 0., c1)), smoothstep(w, 0., c2)); C *= 1. - .13 * k * open; C *= 1. - .05 * open * (smoothstep(1.4, 0., c0) + smoothstep(1.4, 0., c1) + smoothstep(1.4, 0., c2)); }
  // folds it remembers
  if (uCrease.x > 0.) { vec2 cr = texture(tCrease, vec2(1. - p.x / z.x, 1. - p.y / z.y)).rg - .5; C *= 1. + uCrease.x * (cr.x * .55 + (back ? -1. : 1.) * cr.y * .16); }
  // light
  vec3 L = uLampP.xyz - W; float r = length(L); L /= r; float nl = .42 + .58 * max(dot(N, L), 0.), at = 1. / (1. + pow(r / uLampP.w, 2.));
  float up = smoothstep(z.y, 0., p.y);
  vec3 light = uSkyL * (.80 + .35 * up) + uLampC * nl * at + uTreeL.rgb * uTreeL.a * (.25 + .75 * up * up);
  vec2 g = (p - uGlow.xy) / (uGlow.zw + 1.15); float gl = exp(-pow(dot(g, g), 1.4) * 1.1) * uGlowK.x; light += vec3(.17, .11, .03) * gl;
  float wk = exp(-pow((p.x - uGlowK.z) / 1.6, 2.)) * uGlowK.w; light += vec3(.17, .12, .04) * wk;
  C *= light; if (uExact > .5) C *= mix(vec3(1.), vec3(1.02, .965, .80), min(1., gl * .95 + wk * .9)); C *= 1. - line;                       // on paper that is white already, lantern light is seen by its colour
  if (uExact > .5) C /= max(1., max(max(C.r, C.g), C.b) * 1.02);                 // bright, but never burnt out
  float dep = vWp.w; oA = vec4(C, .06 + line * .3); float iz = 24. / dep, sl = max(abs(dFdx(iz)), abs(dFdy(iz))) / iz;
  oB = vec4(iz, 200., 900., floor(sat(.42) * 31. + .5) + min(sl * 12., .96));
}`;

/** The two washes of colour a sign can take, by hand: Stone red, River blue, Lantern amber. Dark enough to be read on lit paper. */
export const HAND_RGB = [[0.07, 0.065, 0.085], [0.63, 0.13, 0.08], [0.10, 0.27, 0.47], [0.53, 0.245, 0.015]] as const;

const INK_VERT = GLOBALS + PAGE_SHAPE + /* glsl */ `
in vec3 position; in vec2 uv; uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; out vec2 vS; out vec3 vN; out vec3 vWp;
void main() { vS = uv; vec3 n = pageN(uv.x, uv.y); vec4 w = modelMatrix * vec4(pagePt(uv.x, uv.y) + n * .03, 1.); vWp = w.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * w; }`;

const INK_FRAG = /* glsl */ `
precision highp float; precision highp int;
in vec2 vS; in vec3 vN; in vec3 vWp; out vec4 o;
uniform vec4 uPg; uniform vec4 uBend; uniform vec3 uEye; uniform float uTime; uniform sampler2D tPage; uniform sampler2D tCell; uniform vec2 uCells;
uniform vec4 uWhen[19]; uniform vec4 uTint[4]; uniform vec4 uPen; uniform vec4 uFade2; uniform vec4 uGlow; uniform vec4 uGlowK; uniform float uDim; uniform sampler2D tNote; uniform float uNote; uniform vec4 uPart;
uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform float uFade, uGap; uniform mat4 projectionMatrix;
${NOISE}
${INK_READ}
float metres(float z) { return projectionMatrix[3][2] / (z * 2.0 - 1.0 + projectionMatrix[2][2]); }
void main() {
  if (dot(vN, uEye - vWp) < 0.) {                                                  // the back: his own words
    if (uNote <= 0. || metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - .12) discard;
    vec4 t = texture(tNote, vec2(vS.x / uPg.x, 1. - vS.y / uPg.y), -.6); if (t.a < .01) discard; o = t * uNote * uFade * uFade2.x; return;
  }
  { float b = vS.x - uPg.z - uPg.w; if (b > 0. && uPg.w * cos(uBend.x) + b < 0.) discard; }   // still under the other half of the pleat
  { float d = metres(gl_FragCoord.z); if (metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < d - uGap - .0012 * d) discard; }
  vec2 S = vS; float px = max(length(dFdx(vS)), length(dFdy(vS)));
  if (uPart.w > 0.) {                                                               // two halves of a word, on their way to each other
    vec2 a = vec2(-.62, -.10) * uPart.z, b = vec2(.58, .12) * uPart.z; vec4 ca = texelFetch(tCell, ivec2((vS - a) * ${CELL}.), 0) * 255., cb = texelFetch(tCell, ivec2((vS - b) * ${CELL}.), 0) * 255., c0 = texelFetch(tCell, ivec2(vS * ${CELL}.), 0) * 255.;
    if (abs(ca.r - uPart.x) < .5 && abs(ca.b - uPart.y) < .5) S = vS - a; else if (abs(cb.r - uPart.x) < .5 && cb.b > uPart.y + .5) S = vS - b; else if (abs(c0.r - uPart.x) < .5) discard;
  }
  vec2 u = vec2(1. - S.x / uPg.x, 1. - S.y / uPg.y);
  vec4 g = texture(tPage, u, -.55); float small = clamp((px - .026) * 28., 0., 1.); g.b += small * .10; if (g.b < .30) discard;
  vec4 c = texelFetch(tCell, ivec2(S * ${CELL}.), 0) * 255.; int word = int(c.r + .5) - 1, hand = int(c.g + .5); float n = c.b, line = c.a;
  float prog = 1.; if (uPen.x > -.5 && abs(line - uPen.x) < .5) prog = clamp(uPen.y - n, 0., 1.);
  if (word < 0 && uPen.z < 1.) prog = min(prog, clamp(uPen.z * uPen.w - n, 0., 1.));
  float near = clamp(1.6 - px * 26., 0., 1.), grain = near > 0. ? mix(.5, vnoise(vS * 90.) * .6 + vnoise(vS * 210.) * .4, near) : .5;
  Ink k = readInk(g, px, prog, grain, .0035); k.load = mix(k.load, 1., small * .6);
  vec3 ink = uTint[0].rgb; float age = -1.;
  if (word >= 0) { float t0 = uWhen[word >> 2][word & 3]; age = uTime - t0; }
  if (age >= 0. && word >= 0) {
    float wet = exp(-age * 1.6), in_ = smoothstep(0., .35, age - .10 * (1. - g.g)); vec3 t = uTint[hand].rgb;
    ink = mix(ink, t, in_); ink = mix(ink, ink * .45 + vec3(.95, .72, .30) * .55, wet * in_ * .75);
  }
  float a = k.cover * (1. - exp(-2.9 * k.load)); a = min(1., a * 1.03);
  // unread ink steps back a little in the last lines, so that only what matters is lit
  a *= uDim; a *= uFade * uFade2.x;
  if (a < .004) discard;
  o = vec4(ink * a, a);
}`;

/** The Letter in ink, as a picture: r ink left on the paper, g 1 - when the brush came, b distance to the edge, a pools. Plus which word is where. */
export class LetterInk {
  readonly target: InkTarget;
  readonly cells: DataTexture;
  readonly cw: number; readonly ch: number;
  readonly uniforms: Record<string, IUniform>;
  private painted = false;
  /** seen: only these signs are written (default: all of them). */
  constructor(readonly layout: Layout, private readonly seen: (s: Sign) => boolean = () => true) {
    const L = layout, w = Math.min(4096, Math.ceil(L.w * K)), h = Math.ceil(L.h * K);
    this.target = ink.painter.gpu.target(w, h, { mips: true });
    this.cw = Math.ceil(L.w * CELL); this.ch = Math.ceil(L.h * CELL);
    // Squares of neighbours overlap a little: a place belongs to the sign whose middle is nearest, or the colour of one runs into the foot of the other.
    // 、 and 。 sit in the lower left corner of their square, so that corner is their middle.
    const d = new Uint8Array(this.cw * this.ch * 4), near = new Float32Array(this.cw * this.ch).fill(9);
    for (const s of L.signs) {
      const dot = '、。'.includes(s.c), h = s.size * (dot ? 0.24 : 0.5), r = h * 1.24, mx = s.x + (dot ? 0.30 * s.size : 0), my = s.y + (dot ? 0.285 * s.size : 0);
      const x0 = Math.max(0, Math.floor((mx - r) * CELL)), x1 = Math.min(this.cw - 1, Math.floor((mx + r) * CELL)), y0 = Math.max(0, Math.floor((my - r) * CELL)), y1 = Math.min(this.ch - 1, Math.floor((my + r) * CELL));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const at = y * this.cw + x, far = Math.max(Math.abs((x + 0.5) / CELL - mx), Math.abs((y + 0.5) / CELL - my)) / h; if (far >= near[at]) continue;
        near[at] = far; const o = at * 4; d[o] = s.word + 1; d[o + 1] = s.hand; d[o + 2] = s.n; d[o + 3] = s.line;
      }
    }
    this.cells = new DataTexture(d, this.cw, this.ch); this.cells.minFilter = this.cells.magFilter = NearestFilter; this.cells.needsUpdate = true;
    const t = this.target;
    this.uniforms = { tPage: { get value() { return t.tex; }, set value(_) { /* follows the target */ } }, tCell: { value: this.cells }, uCells: { value: new Vector2(this.cw, this.ch) } };
    ink.app.canvas.addEventListener('webglcontextrestored', this.again);
  }
  private again = (): void => { if (this.painted) void this.paint(() => Promise.resolve()); };
  private sign(s: Sign): void {
    const shape = shapeGlyph(glyph(s.c), { seed: s.seed, thirst: 0.30, weight: s.hand === 1 ? 0.98 : 1.04 }), d = shape.data, c = Math.cos(s.turn), n = Math.sin(s.turn);
    for (let i = 0; i < d.length; i += STRIDE) {
      let x = d[i] - 0.5, y = d[i + 1] - 0.5;
      if (s.bar) { const t = x; x = -y; y = t; }                                         // ー from left to right becomes top to bottom
      d[i] = 0.5 + x * c - y * n; d[i + 1] = 0.5 + x * n + y * c;
    }
    const L = this.layout, kx = this.target.w / L.w, ky = this.target.h / L.h, size = s.size * (1 + 2 * TILE_PAD), w = Math.round(size * kx), h = Math.round(size * ky);
    ink.painter.paint(shape, this.target, { x: Math.round((L.w - s.x) * kx - w / 2), y: Math.round((L.h - s.y) * ky - h / 2), w, h }, { pad: TILE_PAD, add: true, detail: 22 });
  }
  async paint(breathe: () => Promise<void>): Promise<void> {
    ink.painter.clear(this.target);
    for (let i = 0; i < this.layout.signs.length; i++) { if (this.seen(this.layout.signs[i])) this.sign(this.layout.signs[i]); if (i % 8 === 7) await breathe(); }
    ink.painter.gpu.mips(this.target); this.painted = true;
  }
  dispose(): void { ink.app.canvas.removeEventListener('webglcontextrestored', this.again); ink.painter.gpu.free(this.target); this.cells.dispose(); }
}

/** A grid with a loop of vertices exactly at every fold, so that the folds are sharp. uv = place on the sheet, in signs. */
export function pageGrid(L: Layout, step = 0.55): BufferGeometry {
  const half = L.wide / 2, cuts = [0, L.at, L.at + 0.0011, L.at + half, L.at + half + 0.0011, L.at + L.wide, L.flap, L.flap + 0.0011, L.w], xs: number[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) { const n = Math.max(1, Math.ceil((cuts[i + 1] - cuts[i]) / step)); for (let k = 0; k < n; k++) xs.push(cuts[i] + ((cuts[i + 1] - cuts[i]) * k) / n); }
  xs.push(L.w);
  const ny = Math.ceil(L.h / 0.8), g = new Geo(5), s = g.begin({ color: '#ffffff', kind: 'paper' });
  for (let j = 0; j <= ny; j++) for (const x of xs) g.v(-x, -(L.h * j) / ny, 0, x, (L.h * j) / ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i + 1 < xs.length; i++) { const a = j * xs.length + i; g.q(a, a + xs.length, a + xs.length + 1, a + 1); }
  g.end(s);
  return g.bake();
}

export interface PageOptions { layout: Layout; ink?: LetterInk; /** metres per sign */ scale?: number }

export class LetterPage {
  readonly layout: Layout;
  readonly ink: LetterInk;
  /** Move, turn and scale this. */
  readonly at = new Object3D();
  readonly paper: Mesh; readonly lettering: Mesh;
  private readonly own: boolean;
  private readonly bend = new Vector4(0, 0.9, 0.7, 0.05); private readonly bend2 = new Vector4(0, 0, 0, 0); private readonly bend3 = new Vector4(0, 0, 0, 0); private readonly air = new Vector4(0, 0, 0, 0); private airSpeed = 5;
  private readonly glow = new Vector4(0, 0, 0.6, 0.6); private readonly glowK = new Vector4(0, 0, -99, 0);
  private readonly pen = new Vector4(-1, 0, 1, 10); private readonly fade = new Vector4(1, 0, 0, 0);
  private readonly when = new Float32Array(76).fill(1e9);
  readonly tint = new Float32Array(16);
  readonly u: Record<string, IUniform>;
  private readonly half: number; private readonly exactU = { value: 0 };
  /** The colours of the paper come out as they are lit, also when they are bright: white stays white, and nothing burns out. */
  set exact(on: boolean) { this.exactU.value = on ? 1 : 0; }

  constructor(readonly ctx: SceneCtx, o: PageOptions) {
    const L = this.layout = o.layout; this.half = L.wide / 2;
    this.own = !o.ink; this.ink = o.ink ?? new LetterInk(L);
    HAND_RGB.forEach((c, i) => this.tint.set(c, i * 4)); this.bend3.set(L.flap, L.w - L.flap, Math.PI, 0);
    const shape = { uPg: { value: new Vector4(L.w, L.h, L.at, this.half) }, uBend: { value: this.bend }, uBend2: { value: this.bend2 }, uBend3: { value: this.bend3 }, uAir2: { value: this.air } }, light = { uGlow: { value: this.glow }, uGlowK: { value: this.glowK } };
    this.u = {
      ...U, ...shape, ...light,
      uSkyL: { value: new Vector3(0.30, 0.34, 0.46) }, uLampP: { value: new Vector4(-4, 1, 5, 7) }, uLampC: { value: new Vector3(0.62, 0.42, 0.20) }, uTreeL: { value: new Vector4(1, 0.86, 0.58, 0) },
      tCrease: { value: null }, uCrease: { value: new Vector2(0, 0) }, uExact: this.exactU,
    };
    const geo = pageGrid(L), pipe = ctx.app.pipe, app = ctx.app, at = this.at;
    this.paper = new Mesh(geo, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: PAPER_VERT, fragmentShader: PAPER_FRAG, uniforms: this.u, side: DoubleSide, blending: NoBlending }));
    this.lettering = new Mesh(geo, fxMaterial(INK_VERT, INK_FRAG, {
      ...shape, ...light, ...this.ink.uniforms, uEye: U.uEye, uTime: U.uTime, uWind: U.uWind, uSun: U.uSun, uFwd: U.uFwd, uWhen: { value: this.when }, uTint: { value: this.tint }, uPen: { value: this.pen }, uFade2: { value: this.fade }, uDim: { value: 1 }, tNote: { value: null }, uNote: { value: 0 }, uPart: { value: this.halves },
      tDepth: { get value() { return pipe.depth; }, set value(_) { /* not ours */ } }, uUse: { value: pipe.use }, uScreen: { value: pipe.screen }, uGap: { get value() { return at.scale.x * 0.3; }, set value(_) { /* a third of a sign, whatever the size of the sheet */ } }, uFade: { get value() { return 1 - Math.min(1, app.cover * 1.6); }, set value(_) { /* not ours */ } },
    }));
    for (const m of [this.paper, this.lettering]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld = this.at.matrixWorld; }
    // Lean calls a mesh "still" when it stands at the origin the first time it is drawn; this one never does.
    this.at.scale.setScalar(o.scale ?? 0.36); this.at.position.set(0, 0.001, 0); this.at.updateMatrixWorld();
    ctx.scene.add(this.paper);
    void ctx.later(() => { if (!ctx.gone) pipe.lean.compileMaterial(this.lettering.material as RawShaderMaterial); return Promise.resolve(); }); // the engine prepares what hangs in the place; this hangs elsewhere, and only from the first picture on
    void ctx.opened.then(() => { if (!ctx.gone) pipe.letters.add(this.lettering); });
    ctx.own({ dispose: () => { this.lettering.removeFromParent(); (this.lettering.material as RawShaderMaterial).dispose(); (this.paper.material as RawShaderMaterial).dispose(); geo.dispose(); if (this.own) this.ink.dispose(); } });
    ctx.onUpdate((dt) => { this.bend2.w += dt; this.air.y += dt * this.airSpeed; this.at.updateMatrixWorld(); });
  }
  paint(breathe: () => Promise<void> = () => this.ctx.breathe()): Promise<void> { return this.ink.paint(breathe); }

  get visible(): boolean { return this.paper.visible; }
  set visible(v: boolean) { this.paper.visible = this.lettering.visible = v; }
  /** The pleat: 0 closed, 1 flat. */
  get open(): number { return 1 - this.bend.x / Math.PI; }
  set open(k: number) { this.bend.x = Math.PI * (1 - k); }
  /** The strip with his name: 0 folded back behind the page, 1 flat. */
  set name(k: number) { this.bend3.z = Math.PI * (1 - k); }
  get name(): number { return 1 - this.bend3.z / Math.PI; }
  /** 1 = folded in half at the pleat, as it comes out of the envelope. */
  set book(k: number) { this.bend2.y = Math.PI * k; }
  get book(): number { return this.bend2.y / Math.PI; }
  set belly(v: number) { this.bend.y = v; } set curl(v: number) { this.bend.z = v; } set breath(v: number) { this.bend.w = v; }
  /** The paper trembles at the pleat, like an ear. */
  set tremble(v: number) { this.bend2.x = v; }
  set droop(v: number) { this.bend2.z = v; }
  // ---- in the wind (the prologue). All of these add up
  /** Waves run over the sheet: how high (signs), how fast. */
  flutter(v: number, speed = 5): void { this.air.x = v; this.airSpeed = speed; }
  /** Held only at its two lower corners, the rest stands up and beats: 0..1. */
  set flag(v: number) { this.air.z = v; }
  /** Pressed round an upright cylinder (a face): 0..1, radius in metres. */
  wrap(v: number, radius = 0.17): void { this.air.w = (v * this.at.scale.x) / radius; }
  /** Width in metres as it is seen now (sets the scale). */
  set width(m: number) { this.at.scale.setScalar(m / (2 * this.halfWidth)); }
  get width(): number { return 2 * this.halfWidth * this.at.scale.x; }
  /** 0..1, everything written on it. */
  set inkAmount(v: number) { this.fade.x = v; }
  set dim(v: number) { (this.lettering.material as RawShaderMaterial).uniforms.uDim.value = v; }
  /** Lines of ink folds from its time as a fox. */
  creases(t: Texture | null, k = 1): void { this.u.tCrease.value = t; (this.u.uCrease.value as Vector2).set(t ? k : 0, 0); }
  /** What is written on the back (premultiplied, as wide as the open sheet). */
  note(t: Texture | null): void { const u = (this.lettering.material as RawShaderMaterial).uniforms; u.tNote.value = t; }
  /** The back is only seen once she has turned the page over. */
  set backShown(k: number) { (this.lettering.material as RawShaderMaterial).uniforms.uNote.value = k; }
  private readonly halves = new Vector4(0, 0, 0, 0);
  /** The first sign of a word moves away from the rest: k = 0 together, 1 apart. null = nothing moves. */
  part(w: Word | null, k: number): void { if (w) this.halves.set(w.i + 1, this.layout.signs[w.signs[0]].n, k, 1); else this.halves.set(0, 0, 0, 0); }
  /** Where the lantern hangs (world), how far it reaches, its colour; light of the night; light from above (colour, strength). */
  lamp(at: readonly [number, number, number], reach: number, c: readonly [number, number, number]): void { (this.u.uLampP.value as Vector4).set(at[0], at[1], at[2], reach); (this.u.uLampC.value as Vector3).set(c[0], c[1], c[2]); }
  sky(r: number, g: number, b: number): void { (this.u.uSkyL.value as Vector3).set(r, g, b); }
  above(r: number, g: number, b: number, k: number): void { (this.u.uTreeL.value as Vector4).set(r, g, b, k); }

  /** This word has been read (at game time t). Pass 1e9 to take it back, -1e3 for "long ago". */
  read(word: number, t: number): void { this.when[word] = t; }
  /** Write one line again, sign by sign: n = signs written so far. line -1 = off. */
  write(line: number, n: number): void { this.pen.x = line; this.pen.y = n; }
  /** The signature writes itself: 0..1. */
  sign(k: number): void { this.pen.z = k; this.pen.w = this.layout.foot.signs.length; }
  private readonly g0 = new Vector4(0, 0, 0.6, 0.6); private readonly g1 = new Vector4(0, 0, 0.6, 0.6);
  /** The soft light: where it lies, how strong. k = 0..1 between the last place and this one. */
  light(b: Box | null, strength: number): void { if (b) this.glow.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2); this.glowK.x = strength; }
  /** Slides the light from one word to the next. */
  slide(a: Box, b: Box, k: number): void { const m = (p: number, q: number) => p + (q - p) * k; this.g0.set((a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2, (a.x1 - a.x0) / 2, (a.y1 - a.y0) / 2); this.g1.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2); this.glow.set(m(this.g0.x, this.g1.x), m(this.g0.y, this.g1.y), m(this.g0.z, this.g1.z), m(this.g0.w, this.g1.w)); }
  /** The light that walks once over everything: x on the sheet, strength. */
  walk(x: number, k: number): void { this.glowK.z = x; this.glowK.w = k; }

  // ---- places
  /** Middle of something that must not be read too early, as a share of the sheet that is seen now: x from its LEFT edge, y from its top. */
  spot(what: 'tegami' | 'sender'): { x: number; y: number } {
    const L = this.layout, b = what === 'sender' ? L.foot : L.words.find((w) => w.line === 0 && w.id === 'tegami')!, s = (b.x0 + b.x1) / 2, c = s <= L.at ? s : s - L.wide * (1 - this.open);
    return { x: Math.max(0.03, 1 - c / (2 * this.halfWidth)), y: (b.y0 + b.y1) / 2 / L.h };
  }
  /** A place on the sheet (signs from the right edge, from the top) in the world. The same shape as in the shader, without its breath. */
  point(s: number, y: number, out: Vector3, up = 0): Vector3 {
    const L = this.layout, f = this.bend3.z, fl = Math.max(s - L.flap, 0); s = Math.min(s, L.flap);
    const a = this.bend.x, b = Math.min(Math.max(s - L.at, 0), this.half), c = Math.max(s - L.at - this.half, 0), X = Math.min(s, L.at) + b * Math.cos(a) + c + fl * Math.cos(f), all = 2 * this.halfWidth, x = all / 2 - X, u = (2 * x) / all, v = 1 - y / L.h;
    out.set(x, L.h / 2 - y, -b * Math.sin(a) - fl * Math.sin(f) + this.bend.y * (1 - u * u) - this.bend.z * v * v * v + up);
    return out.applyMatrix4(this.at.matrixWorld);
  }
  /** Half of its width as it is now, in signs. */
  get halfWidth(): number { const L = this.layout; return (L.flap - this.half + this.half * Math.cos(this.bend.x) + (L.w - L.flap) * Math.max(Math.cos(this.bend3.z), 0)) / 2; }
  private readonly ro = new Vector3(); private readonly rd = new Vector3(); private readonly inv = new Object3D();
  /** What lies under a pixel: place on the sheet, and the word there. null = beside the sheet. */
  pick(px: number, py: number): { x: number; y: number; word: Word | null } | null {
    const { ro, rd } = this; this.ctx.cam.ray(px, py, ro, rd);
    const m = this.inv.matrix.copy(this.at.matrixWorld).invert(); rd.add(ro).applyMatrix4(m); ro.applyMatrix4(m); rd.sub(ro);
    if (Math.abs(rd.z) < 1e-6) return null;
    const t = (this.bend.y * 0.7 - ro.z) / rd.z; if (t < 0) return null;
    const L = this.layout, h = this.halfWidth, X = h - (ro.x + rd.x * t), y = L.h / 2 - (ro.y + rd.y * t);
    if (X < -0.4 || X > 2 * h + 0.4 || y < -0.4 || y > L.h + 0.4) return null;
    const s = X <= L.at ? X : this.open > 0.6 ? X : X + L.wide;                           
    if (s > L.flap + 0.4 && this.name < 0.5) return null;                           // closed: what is left of the pleat belongs to line 11 and on
    let best: Word | null = null, d = 0.75;
    for (const w of L.words) { if (this.open < 0.6 && w.x0 > L.at && w.x1 < L.at + L.wide) continue; const e = Math.hypot(Math.max(w.x0 - s, 0, s - w.x1), Math.max(w.y0 - y, 0, y - w.y1)); if (e < d) { d = e; best = w; } }
    return { x: s, y, word: best };
  }
}
