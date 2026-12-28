/**
 * Four seasons at the same time, live. Nothing is rebuilt and nothing is uploaded when the season changes: every vertex carries its colour and
 * its size in spring, summer, autumn and winter, and a handful of uniforms say which season has arrived where.
 *
 *   ZONES    what can be in a state of its own: the four quarters of the garden, the four crowns, the four painted panels, the gold mist on each
 *            border, the ice, the plant in the bed. State 0..3 = spring, summer, autumn, winter; 4 = none of them (bare paper; "not there").
 *   FRONTS   a change starts at a point and runs outwards at SPEED. It carries new states for some zones. Up to five may run at once; a new one
 *            simply overtakes nothing: each place takes the newest front that has reached it. So a change can be interrupted at any moment.
 *
 *   const sea = new Seasons(ctx);
 *   sea.run([1.7, 1, 7], { S: 3, E: 3, W: 3, N: 3, crownS: 3 });      // winter, from the tree by the gate
 *   sea.at('W', x, y, z)                                              // what a place shows right now (the bear asks this)
 *
 *   SGeo     Geo, plus sea(part, { c: [spring, summer, autumn, winter], zone, root })       solid things that change colour, grow or go
 *   Cards    leaves, blossoms, berries, dabs: four colours, four shapes, four sizes each    one draw call
 *   SStrokes brush lines with the same                                                      one draw call
 *
 * Between two seasons runs a band of bare paper: the old pigment is lifted off, the drawing shows for a moment, the new pigment flows in behind.
 */
import {
  Box3, BufferAttribute, BufferGeometry, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3, Vector4, type IUniform,
} from 'three';
import { DEPTH_FRAG, WORLD_FRAG, WORLD_VERT } from '../core/look';
import { paintMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { clamp, Geo, KIND, LINE, rgb, TAU, type Col, type Part, type V3 } from '../kit/geo';
import { SHAPE, Strokes, type Shape, type StrokeOpts } from '../kit/nature';
import { AIR_GLSL, view } from '../kit/nature/shared';
import { AT, quarterOf } from './a4s1.data';

export const SPRING = 0, SUMMER = 1, AUTUMN = 2, WINTER = 3, NONE = 4;
export const ZONE = {
  S: 0, E: 1, W: 2, N: 3, crownS: 4, crownE: 5, crownW: 6, crownN: 7, panel0: 8, panel1: 9, panel2: 10, panel3: 11,
  mistSE: 12, mistSW: 13, mistSN: 14, mistEN: 15, mistWN: 16, sky: 17, ice: 18, bed: 19,
} as const;
export type Zone = keyof typeof ZONE;
export type States = Partial<Record<Zone, number>>;
const ZONES = 20, WORDS = 5, LAYERS = 5;
/** Metres per second. */
export const SPEED = 13;
/** How far the panels of the screen are folded while it stands closed (radians, left and right by turns). */
export const PANEL_TURN = 0.2;
/** Half the width of the bare band, in metres. */
const BAND = 1.05;
/** The longest a thing waits after the front has passed before it starts to grow, and the time it takes. */
const LAG = 2.2, GROW = 0.62;

// ---------------------------------------------------------------- state

/** Zones whose things grow and go: only they can change a shadow. */
const CASTS = (z: number): boolean => z < 8 || z === ZONE.bed;

export class Seasons {
  readonly uniforms = { uSeaB: { value: new Float32Array(WORDS * 4).fill(NONE) }, uSeaL: { value: new Float32Array(LAYERS * 4).fill(-1) }, uSeaS: { value: new Float32Array(LAYERS * WORDS * 4).fill(-1) }, /** The white garden: where the thing is that is meant now (x, z), how far round it the lines are firm, and how much of everything else is there (0.36 = a hint) */ uMeant: { value: new Vector4(0, 0, 3, 0.36) }, /** How far the halves of the four plates stand apart, 0..1. */ uGap: { value: new Float32Array(4).fill(1) }, /** The four panels of the screen: where each stood (x, z), where it is now (x), which way it looks now. Their paintings go with them. */ uPan: { value: new Float32Array(16) } };
  /** What every zone is, or is turning into. */
  readonly goal = new Float32Array(ZONES).fill(NONE);
  private n = 0;
  /** Seconds since the last front stopped changing anything. */
  calm = 99;
  /** For each running front: does it change shadows? */
  private readonly casts = new Uint8Array(LAYERS);

  constructor(private readonly ctx: SceneCtx) {
    ctx.onUpdate((dt) => this.update(dt));
  }
  /** Be this at once. */
  jump(set: States): void {
    const { uSeaB, uSeaL, uSeaS } = this.uniforms;
    for (const k in set) { const z = ZONE[k as Zone], v = set[k as Zone]!; this.goal[z] = uSeaB.value[z] = v; for (let i = 0; i < LAYERS; i++) uSeaS.value[i * ZONES + z] = -1; }
    void uSeaL; this.ctx.app.shadows.dirty = true;
  }
  /** A change starts here and runs outwards. Zones that already are (or are turning into) what is asked for are left alone. */
  run(from: V3, set: States): void {
    const { uSeaL, uSeaS } = this.uniforms; let any = false;
    for (const k in set) if (this.goal[ZONE[k as Zone]] !== set[k as Zone]) any = true;
    if (!any) return;
    if (this.n === LAYERS) this.fold();
    const i = this.n++, o = i * ZONES;
    uSeaL.value[i * 4] = from[0]; uSeaL.value[i * 4 + 1] = from[1]; uSeaL.value[i * 4 + 2] = from[2]; uSeaL.value[i * 4 + 3] = 0;
    for (let z = 0; z < ZONES; z++) uSeaS.value[o + z] = -1;
    for (const k in set) { const z = ZONE[k as Zone], v = set[k as Zone]!; if (this.goal[z] !== v) { uSeaS.value[o + z] = v; this.goal[z] = v; } }
    this.casts[i] = 0; for (let z = 0; z < ZONES; z++) if (CASTS(z) && uSeaS.value[o + z] >= 0) this.casts[i] = 1;
    this.calm = 0;
  }
  /** The oldest front has reached everything: it becomes the ground the others run over. */
  private fold(): void {
    const { uSeaB, uSeaL, uSeaS } = this.uniforms, L = uSeaL.value, S = uSeaS.value;
    for (let z = 0; z < ZONES; z++) if (S[z] >= 0) uSeaB.value[z] = S[z];
    if (this.casts[0]) this.ctx.app.shadows.dirty = true;
    L.copyWithin(0, 4); S.copyWithin(0, ZONES); this.casts.copyWithin(0, 1); this.n--;
    L[this.n * 4 + 3] = -1; for (let z = 0; z < ZONES; z++) S[this.n * ZONES + z] = -1;
  }
  get running(): boolean { return this.n > 0; }
  private update(dt: number): void {
    this.calm += dt;
    if (!this.n) return;
    const L = this.uniforms.uSeaL.value; let cast = 0;
    for (let i = 0; i < this.n; i++) { L[i * 4 + 3] += dt * SPEED; if (L[i * 4 + 3] < 30 + SPEED * (LAG + GROW)) cast |= this.casts[i]; }
    while (this.n && L[3] > 42 + SPEED * (LAG + GROW + 0.2)) this.fold();
    this.calm = 0;
    if (cast) this.ctx.app.shadows.dirty = true; // things grow and go: the still shadows follow
  }
  /** The state a place of this zone shows at this moment. */
  at(zone: Zone, x: number, y: number, z: number): number {
    const { uSeaB, uSeaL, uSeaS } = this.uniforms, k = ZONE[zone], L = uSeaL.value; let s = uSeaB.value[k];
    for (let i = 0; i < this.n; i++) { const t = uSeaS.value[i * ZONES + k]; if (t >= 0 && L[i * 4 + 3] > Math.hypot(L[i * 4] - x, L[i * 4 + 1] - y, L[i * 4 + 2] - z)) s = t; }
    return s;
  }
  /** The season at a place of the garden. */
  here(x: number, y: number, z: number): number { return this.at(quarterOf(x, y, z), x, y, z); }
  /** For saves and tests: S, E, W, N. */
  get quarters(): [number, number, number, number] { const g = this.goal; return [g[0], g[1], g[2], g[3]]; }
}

// ---------------------------------------------------------------- shader text

const DECL = /* glsl */ `
uniform vec4 uSeaB[${WORDS}]; uniform vec4 uSeaL[${LAYERS}]; uniform vec4 uSeaS[${LAYERS * WORDS}];
// Which quarter is this? The same rule as quarterOf() in a4s1.data.ts.
int quarterAt(vec3 p) {
  if (p.x < -8.25 - smoothstep(3.6, 9., p.z) * 2.2 + smoothstep(-5.2, -6.2, p.z) * .4) return 2;
  if (p.z < -4.35 || (p.y > 1.5 && p.z < -3.3)) return 3;
  return p.x > mix(5.05, 6.4, smoothstep(2.6, 9., p.z)) ? 1 : 0;
}
float seaTo(int i, int z) { return uSeaS[i * ${WORDS} + (z >> 2)][z & 3]; }
float seaBase(int z) { return uSeaB[z >> 2][z & 3]; }
`;
/** Vertex: how big a thing is now, and what colour it has on either side of the newest front. */
export const SEA_VERT = DECL + /* glsl */ `
flat out vec3 vSea;      // state behind the newest front, zone (31 = by place), shape behind it
flat out float vShA;     // shape before it
out vec3 vColB;
uniform vec4 uPan[4];    // the panels of the screen: where one stood (x, z), where it is now (x), which way it looks now
vec3 gBlow;              // where the front pushes loose things
bool onPanel(int z) { return z > 7 && z < 12; }
vec2 panTurn(vec2 d, int z) { float a = uPan[z - 8].w - ((z & 1) == 1 ? 1. : -1.) * ${PANEL_TURN.toFixed(3)}, c = cos(a), s = sin(a); return vec2(d.x * c + d.y * s, d.y * c - d.x * s); }
vec3 panned(vec3 p, int z) { p.xz = panTurn(p.xz - uPan[z - 8].xy, z) + uPan[z - 8].zy; return p; }
float seaSize(float s, vec4 a0, vec4 a1, vec4 a2, vec4 a3, float bare) { return s < .5 ? a0.a : s < 1.5 ? a1.a : s < 2.5 ? a2.a : s < 3.5 ? a3.a : bare; }
vec3 seaCol(float s, vec4 a0, vec4 a1, vec4 a2, vec4 a3, vec3 bare) { return s < .5 ? a0.rgb : s < 1.5 ? a1.rgb : s < 2.5 ? a2.rgb : s < 3.5 ? a3.rgb : bare; }
float backOut(float x) { float c = x - 1.; return 1. + 2.9 * c * c * c + 1.9 * c * c; }
// w: zone + 32 when it is there without a season; the fraction says how long it waits
float grown(vec3 root, int z, float bare, float wait, vec4 a0, vec4 a1, vec4 a2, vec4 a3) {
  float g = seaSize(seaBase(z), a0, a1, a2, a3, bare); gBlow = vec3(0.);
  for (int i = 0; i < ${LAYERS}; i++) {
    float t = seaTo(i, z); if (uSeaL[i].w < 0. || t < -.5) continue;
    vec3 d = root - uSeaL[i].xyz; float l = length(d), age = (uSeaL[i].w - l) * ${(1 / SPEED).toFixed(5)}, to = seaSize(t, a0, a1, a2, a3, bare);
    if (to < g) { float k = smoothstep(-.20, .10, age); gBlow = (d / max(l, .1) + vec3(0., .55, 0.)) * k * k * (g - to); g = mix(g, to, k); }
    else g += (to - g) * backOut(clamp((age - wait * ${LAG.toFixed(2)}) * ${(1 / GROW).toFixed(4)}, 0., 1.));
  }
  return g;
}
// states on both sides of the newest front that concerns this zone: x before (as far as older ones have come), y behind
vec2 seaSides(vec3 p, int z) {
  float cur = seaBase(z), a = cur, b = cur;
  for (int i = 0; i < ${LAYERS}; i++) { float t = seaTo(i, z); if (uSeaL[i].w < 0. || t < -.5) continue; a = cur; b = t; if (uSeaL[i].w > distance(p, uSeaL[i].xyz)) cur = t; }
  return vec2(a, b);
}
`;
const GEO_VERT_HEAD = SEA_VERT + 'in vec4 aPiv, aS0, aS1, aS2, aS3; uniform vec4 uGap;\n';
/** Kinds of this garden: the two halves of a plate, left and right. They slide by themselves (uGap). */
export const HALF_L = 60, HALF_R = 61, PAPER_L = 62, PAPER_R = 63;
/** Metres a half moves when the plate opens. */
export const GAP = 0.10;
const GEO_VERT = /* glsl */ `
  { float zw = floor(aPiv.w), zf = mod(zw, 32.), wait = aPiv.w - zw, br = 1.; vec3 root = aPiv.xyz;
#ifdef INST
    root = (instanceMatrix * vec4(root, 1.)).xyz; br = iaux.z / 128.;
#endif
    bool byPlace = zf > 30.5; int z = byPlace ? quarterAt(root) : int(zf + .5);
    float g = grown(root, z, step(31.5, zw), wait, aS0, aS1, aS2, aS3);
    wp = mix(root, wp, g);
    if (ax.z > 59.5) { wp.x += (mod(ax.z, 2.) > .5 ? ${GAP.toFixed(2)} : -${GAP.toFixed(2)}) * uGap[z & 3]; ax.z = ax.z > 61.5 ? 4. : 0.; }
    vec2 s = seaSides(wp, z); vec3 bare = col.rgb / br;
    vColB = seaCol(s.y, aS0, aS1, aS2, aS3, bare) * br; col.rgb = seaCol(s.x, aS0, aS1, aS2, aS3, bare) * br;
    if (onPanel(z)) { wp = panned(wp, z); n.xz = panTurn(n.xz, z); }
    vSea = vec3(s.y, zf, 0.); vShA = 0.; }`;

/** Fragment: which season is this pixel in, how far is the front, what does the season do to stone, earth, light. */
export const SEA_FRAG = DECL + /* glsl */ `
flat in vec3 vSea; flat in float vShA; in vec3 vColB;
float gBand, gBare;      // metres to the nearest front; half the width of its bare band
int gZone;
int seaAt(vec3 p, int z) {
  float s = seaBase(z); gBand = 1e3; gBare = 0.;
  for (int i = 0; i < ${LAYERS}; i++) {
    float t = seaTo(i, z); if (uSeaL[i].w < 0. || t < -.5) continue;
    float d = uSeaL[i].w - distance(p, uSeaL[i].xyz), was = s; if (d > 0.) s = t;
    if (abs(d) < gBand) { gBand = abs(d); gBare = was > 3.5 || t > 3.5 ? 0. : ${BAND.toFixed(2)}; }
  }
  return int(s + .5);
}
float seaFlood(int s) { return s > 3 ? max(-gBand * uPpm, -900.) : min((gBand - gBare) * uPpm, 900.); }
// earth: m = 0 grass .. 1 trodden earth, k = noise
vec3 earthAt(int s, float m, float k, float k2) {
  vec3 a, b, e;
  if (s == 0) { a = vec3(.55, .76, .50); b = vec3(.76, .88, .60); e = vec3(.95, .84, .74); }
  else if (s == 1) { a = vec3(.30, .58, .42); b = vec3(.55, .73, .42); e = vec3(.87, .77, .57); }
  else if (s == 2) { a = vec3(.76, .55, .26); b = vec3(.90, .72, .36); e = vec3(.92, .77, .54); }
  else if (s == 3) { a = vec3(.84, .90, .97); b = vec3(.97, .98, 1.); e = vec3(.74, .82, .92); }
  else { a = vec3(.84, .80, .70); b = vec3(.93, .89, .80); e = vec3(.96, .93, .86); }
  return mix(mix(a, b, smoothstep(.30, .66, k)), e, smoothstep(.35, .65, m + (k2 - .5) * .5));
}
// light of the season: lit = 1 in the sun, 0 in shade
vec3 lightAt(int s, float lit) {
  if (s == 0) return mix(vec3(.90, .93, 1.), vec3(1.02, 1., .97), lit);
  if (s == 1) return mix(vec3(.72, .86, .97), vec3(1.03, 1.02, .95), lit);
  if (s == 2) return mix(vec3(.80, .68, .95), vec3(1.06, .97, .84), lit);
  if (s == 3) return mix(vec3(.62, .76, 1.), vec3(.95, .98, 1.02), lit);
  return vec3(1.);
}
`;
/** Before lighting. */
/**
 * The garden without a season is white paper with twenty small things of one size. A draughtsman helps the eye: what is near her he draws firmly, and the one thing that is meant now
 * (uMeant); everything else he only hints at, and before her first deed he has hardly begun with it (a player who looks at this picture for the first time sees one stone with one word). As soon
 * as she knows what a season is he draws the four empty panels, too, which are what all this is about.
 */
const FIRM = `uniform vec4 uMeant; float firm(vec3 w) { vec2 d = w.xz - uHer[0].xz, m = w.xz - uMeant.xy; vec3 e = (w - vec3(${AT.screen[0].toFixed(2)}, ${(AT.screen[1] + 1.5).toFixed(2)}, ${AT.screen[2].toFixed(2)})) / vec3(5.2, 3.0, 2.4); float hint = uMeant.w, far = smoothstep(.16, .36, hint); return mix(hint, 1., clamp(max(exp(-dot(d, d) / mix(7., 34., far)) * 1.25, exp(-dot(m, m) / (uMeant.z * uMeant.z)) * 1.35 * step(w.y, 4.6)) + exp(-dot(e, e)) * 1.2 * far, 0., 1.)); }\n`;
export const SEA_SURFACE = /* glsl */ `
  gZone = vSea.y > 30.5 ? quarterAt(W + vec3((nz.g - .5) * 1.5, 0., (nz.r - .5) * .9)) : int(vSea.y + .5);
  int sea = seaAt(W, gZone);
  if (kind == 9) C = earthAt(sea, C.r, nz.r * .7 + nf.g * .3, nf.g);
  else if (abs(float(sea) - vSea.x) < .5) C = vColB;
  if (kind != 3 && kind != 15 && kind != 4 && kind != 21 && gZone < 8) {
    float up = N.y + (nf.g - .5) * .55;
    if (sea == 3) { float s = smoothstep(.42, .66, up) * (kind == 1 ? .85 : 1.); if (kind == 9) s = 0.; C = mix(C, vec3(.95, .975, 1.), s); if (s > .5) kind = 8; }
    else if (kind == 16 || kind == 6) { vec3 moss = sea == 0 ? vec3(.62, .74, .44) : sea == 1 ? vec3(.36, .60, .40) : sea == 2 ? vec3(.72, .60, .32) : vec3(.80, .78, .70); C = mix(C, moss, smoothstep(.52, .86, up + (nz.g - .5) * .9) * (sea == 1 ? .95 : .78)); if (kind == 6) kind = 0; }
  }`;
/** After lighting: the season's light, and the front. */
export const SEA_OUT = /* glsl */ `
  { float lit = clamp(nl * sh * 1.5, 0., 1.); if (gZone < 8 || gZone == 19) C *= lightAt(sea, lit); tone *= sea == 0 ? .82 : sea == 1 ? 1.12 : 1.; if (kind == 4) tone *= .30; if (kind == 15) line *= .72; if (sea == 4 && kind != 4) { float f = firm(W); line *= f; tone *= mix(.35 + .65 * f, 1., smoothstep(.50, .75, tone)); } flood = seaFlood(sea); }`;

export interface SeaMat { material: RawShaderMaterial; depth: RawShaderMaterial }
const build = (sea: Seasons, o: { vh?: string; v?: string; fh?: string; s?: string; f?: string; u?: Record<string, IUniform>; inst?: boolean; double?: boolean; cards?: boolean }): SeaMat => {
  const defines = o.inst ? { INST: 1 } : {}, uniforms = { ...U, ...sea.uniforms, ...o.u };
  const vertexShader = WORLD_VERT.replace('//#HEAD', () => o.vh ?? GEO_VERT_HEAD).replace('//#VERT', () => o.v ?? GEO_VERT);
  return {
    material: new RawShaderMaterial({
      glslVersion: GLSL3, defines, uniforms, vertexShader, side: o.double ? DoubleSide : 0,
      fragmentShader: WORLD_FRAG.replace('//#HEAD', () => SEA_FRAG + FIRM + (o.fh ?? '')).replace('//#SURFACE', () => (o.s ?? SEA_SURFACE)).replace('//#FRAG', () => SEA_OUT + (o.f ?? '')),
    }),
    depth: new RawShaderMaterial({ glslVersion: GLSL3, defines, uniforms, vertexShader, fragmentShader: DEPTH_FRAG, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 }),
  };
};
/** The materials of this garden; one set per visit. */
export class SeaMats {
  readonly solid: SeaMat; readonly many: SeaMat; readonly cards: SeaMat; readonly drift: SeaMat; readonly strokes: RawShaderMaterial;
  constructor(readonly sea: Seasons, ctx: SceneCtx) {
    this.solid = build(sea, {}); this.many = build(sea, { inst: true });
    this.cards = build(sea, { vh: CARD_VERT_HEAD, v: CARD_VERT, fh: CARD_FRAG_HEAD, s: CARD_CUT + SEA_SURFACE + CARD_SURFACE, double: true });
    this.drift = build(sea, { vh: CARD_VERT_HEAD, v: DRIFT_VERT, fh: CARD_FRAG_HEAD, s: 'int shp = int(vSea.z + .5); gZone = 0; int sea = int(vSea.x + .5); if (leafShape(vLf, shp, vLs) < 0.) discard; gBand = 60.; C = vColB; ao = 1.;', f: 'line = 0.;', double: true });
    this.strokes = paintMaterial(STROKE_VERT, STROKE_FRAG, { uTime: U.uTime, uLook: U.uLook, uViewH: view.height, uWind: U.uWind, uAir: U.uAir, uFog: U.uFog, uEye: U.uEye, uFwd: U.uFwd, uInk: U.uInk, uNoise: U.uNoise, uHer: U.uHer, ...sea.uniforms });
    for (const m of [this.solid, this.many, this.cards, this.drift]) { ctx.own(m.material); ctx.own(m.depth); }
    ctx.own(this.strokes);
  }
  /** A surface of its own that still belongs to the seasons (water, sky). `s` must set `sea` itself or start with SEA_SURFACE. */
  special(ctx: SceneCtx, o: { fh?: string; vh?: string; v?: string; s?: string; f?: string; u?: Record<string, IUniform>; double?: boolean }): SeaMat { const m = build(this.sea, { ...o, vh: GEO_VERT_HEAD + (o.vh ?? ''), v: GEO_VERT + (o.v ?? '') }); ctx.own(m.material); ctx.own(m.depth); return m; }
}

// ---------------------------------------------------------------- solid things

export type S4<T> = readonly [T, T, T, T];
export type SeaCol = Col | readonly [low: Col, high: Col] | ((x: number, y: number, z: number) => Col);
export interface SeaOpts {
  /** Colour in spring, summer, autumn, winter. null = not there. Left out: what it was painted with, all year. */
  c?: S4<SeaCol | null>;
  /** Size in each season, 0..1. */
  size?: S4<number>;
  /** There while the garden has no season at all. Default: only what is there all year. */
  bare?: boolean;
  /** It grows from here. Default: the middle of its foot. */
  root?: V3;
  /** Default: the quarter it stands in. 'place' = every pixel by itself (ground, long walls). */
  zone?: Zone | 'place';
  /** 0..1: how late it comes after the front has passed. */
  wait?: number;
}
interface Mark { v0: number; v1: number; o: SeaOpts }
const gradient = (c: SeaCol): c is readonly [Col, Col] => Array.isArray(c) && c.length === 2;

export class SGeo extends Geo {
  private marks: Mark[] = [];
  /** Say what the seasons do to a part you have finished shaping. */
  sea(p: Part, o: SeaOpts): Part { this.marks.push({ v0: p.v0, v1: p.v1, o }); return p; }
  override bake(): BufferGeometry {
    const g = super.bake(), n = this.nv, piv = new Float32Array(n * 4), pos = this.pos, own = this.col.slice(0, n * 4);
    for (let q = 0, p = 0, e = n * 4; q < e; q += 4, p += 3) { piv[q] = pos[p]; piv[q + 1] = pos[p + 1]; piv[q + 2] = pos[p + 2]; piv[q + 3] = 31 + 32; own[q + 3] = 255; }
    const s = [own, own.slice(), own.slice(), own.slice()]; // all year its own colour, until somebody says otherwise
    for (const { v0, v1, o } of this.marks) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let v = v0; v < v1; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const r: V3 = o.root ?? [(x0 + x1) / 2, y0, (z0 + z1) / 2], always = !o.c?.includes(null) && !o.size?.includes(0), bare = o.bare ?? always;
      const zone = o.zone === 'place' ? 31 : ZONE[o.zone ?? quarterOf(r[0], r[1], r[2])], w = zone + (bare ? 32 : 0) + clamp(o.wait ?? 0, 0, 0.99);
      for (let v = v0; v < v1; v++) {
        if (o.zone !== 'place') { piv[v * 4] = r[0]; piv[v * 4 + 1] = r[1]; piv[v * 4 + 2] = r[2]; }
        piv[v * 4 + 3] = w;
      }
      for (let k = 0; k < 4; k++) {
        const c = o.c?.[k], a = s[k], size = (c === null ? 0 : (o.size?.[k] ?? 1)) * 255, grad = c !== undefined && c !== null && gradient(c) ? [rgb(c[0]), rgb(c[1])] : null, flat = c !== undefined && c !== null && !grad && typeof c !== 'function' ? rgb(c as Col) : null;
        if (c === undefined || c === null) { for (let q = v0 * 4 + 3; q < v1 * 4; q += 4) a[q] = size; continue; }
        if (flat) { const r0 = flat[0] * 255, g0 = flat[1] * 255, b0 = flat[2] * 255; for (let q = v0 * 4; q < v1 * 4; q += 4) { a[q] = r0; a[q + 1] = g0; a[q + 2] = b0; a[q + 3] = size; } continue; }
        const A = grad?.[0], B = grad?.[1], h = 1 / (y1 - y0 || 1);
        for (let v = v0; v < v1; v++) {
          const q = v * 4; a[q + 3] = size;
          if (A && B) { const t = (pos[v * 3 + 1] - y0) * h; a[q] = (A[0] + (B[0] - A[0]) * t) * 255; a[q + 1] = (A[1] + (B[1] - A[1]) * t) * 255; a[q + 2] = (A[2] + (B[2] - A[2]) * t) * 255; }
          else { const e = rgb((c as (x: number, y: number, z: number) => Col)(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2])); a[q] = e[0] * 255; a[q + 1] = e[1] * 255; a[q + 2] = e[2] * 255; }
        }
      }
    }
    g.setAttribute('aPiv', new BufferAttribute(piv, 4)); s.forEach((a, i) => g.setAttribute('aS' + i, new BufferAttribute(a, 4, true)));
    return g;
  }
}

// ---------------------------------------------------------------- leaves, blossoms, berries

/** The kit's shapes and a few of our own: morning = bindweed, holly, heart = catalpa leaf. */
export const SEASHAPE = { ...SHAPE, morning: 10, holly: 11, heart: 12 } as const;
export type SeaShape = keyof typeof SEASHAPE;
export interface CardOpts {
  c: S4<Col | null>;
  shape: SeaShape | S4<SeaShape>;
  size?: S4<number>;
  bare?: Col;
  shade?: number; rot?: number; thin?: number; normal?: V3; sway?: number;
  /** Outline id of the crown it belongs to; 0 = no line at all. */
  id?: number;
  zone?: Zone; wait?: number; kind?: keyof typeof KIND; line?: keyof typeof LINE;
  /** 0 = faces her, 1 = lies on the ground or the water. */
  flat?: number;
}
export class Cards {
  n = 0;
  private pos = new Float32Array(4096);
  private a = new Uint8Array(36 * 1024);
  get tris(): number { return this.n * 2; }
  add(p: V3, size: number, o: CardOpts): this {
    const i = this.n++, B = 36;
    if (this.n * 4 > this.pos.length) { const b = new Float32Array(this.pos.length * 2); b.set(this.pos); this.pos = b; const c = new Uint8Array(this.a.length * 2); c.set(this.a); this.a = c; }
    const q = i * 4, k = i * B, a = this.a, n = o.normal ?? [0, 0.6, 0.8], nl = Math.hypot(n[0], n[1], n[2]) || 1, bare = rgb(o.bare ?? o.c[0] ?? o.c[1] ?? o.c[2] ?? o.c[3] ?? '#888888');
    this.pos[q] = p[0]; this.pos[q + 1] = p[1]; this.pos[q + 2] = p[2]; this.pos[q + 3] = size;
    a[k] = bare[0] * 255; a[k + 1] = bare[1] * 255; a[k + 2] = bare[2] * 255; a[k + 3] = clamp(o.shade ?? 1, 0, 1) * 255;
    a[k + 4] = LINE[o.line ?? 'thin'] << 6; a[k + 5] = clamp(o.sway ?? 0.3, 0, 1) * 255; a[k + 6] = KIND[o.kind ?? 'foliage']; a[k + 7] = o.id ?? 0;
    a[k + 8] = (n[0] / nl) * 127 + 128; a[k + 9] = (n[1] / nl) * 127 + 128; a[k + 10] = (n[2] / nl) * 127 + 128; a[k + 11] = (o.zone ? ZONE[o.zone] : ZONE[quarterOf(p[0], p[1], p[2])]) + (o.bare ? 32 : 0);
    a[k + 12] = ((((o.rot ?? 0) / TAU) % 1) + 1) % 1 * 255; a[k + 13] = clamp(1 - (o.thin ?? 0), 0.12, 1) * 255; a[k + 14] = (i * 97) & 255; a[k + 15] = clamp(o.wait ?? 0, 0, 1) * 255;
    const sh = typeof o.shape === 'string' ? [o.shape, o.shape, o.shape, o.shape] : o.shape; a[k + 16] = SEASHAPE[sh[0]] + 16 * SEASHAPE[sh[1]]; a[k + 17] = SEASHAPE[sh[2]] + 16 * SEASHAPE[sh[3]]; a[k + 18] = clamp(o.flat ?? 0, 0, 1) * 255; a[k + 19] = 0;
    for (let s = 0; s < 4; s++) { const c = o.c[s], e = c === null ? bare : rgb(c), z = k + 20 + s * 4; a[z] = e[0] * 255; a[z + 1] = e[1] * 255; a[z + 2] = e[2] * 255; a[z + 3] = c === null ? 0 : clamp(o.size?.[s] ?? 1, 0, 1) * 255; }
    return this;
  }
  /** Turn, scale and move everything from `from` on. */
  place(from: number, at: V3, yaw: number, s: number): void {
    const c = Math.cos(yaw), n = Math.sin(yaw), p = this.pos, a = this.a;
    for (let i = from; i < this.n; i++) { const q = i * 4, k = i * 36, x = p[q] * s, z = p[q + 2] * s, u = a[k + 8] - 128, w = a[k + 10] - 128; p[q] = x * c + z * n + at[0]; p[q + 1] = p[q + 1] * s + at[1]; p[q + 2] = z * c - x * n + at[2]; p[q + 3] *= s; a[k + 8] = u * c + w * n + 128; a[k + 10] = w * c - u * n + 128; }
  }
  bake(): InstancedBufferGeometry {
    const g = new InstancedBufferGeometry(), n = this.n, B = 36;
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const part = (o: number) => { const r = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = this.a[i * B + o + j]; return r; };
    g.setAttribute('iPos', new InstancedBufferAttribute(this.pos.slice(0, n * 4), 4));
    const at = (name: string, o: number, norm: boolean) => g.setAttribute(name, new InstancedBufferAttribute(part(o), 4, norm));
    at('color', 0, true); at('aux', 4, false); at('iNor', 8, false); at('iRot', 12, true); at('iShp', 16, false); at('aS0', 20, true); at('aS1', 24, true); at('aS2', 28, true); at('aS3', 32, true);
    g.instanceCount = n;
    const b = new Box3(), v = new Vector3(); for (let i = 0; i < n; i++) b.expandByPoint(v.set(this.pos[i * 4], this.pos[i * 4 + 1], this.pos[i * 4 + 2])); b.expandByScalar(0.6);
    g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new Sphere());
    return g;
  }
}
const CARD_VERT_HEAD = SEA_VERT + /* glsl */ `
in vec4 iPos, iNor, iRot, iShp, aS0, aS1, aS2, aS3;
out vec2 vLf; flat out float vLs;
float shapeIn(float s) { return s < .5 ? mod(iShp.x, 16.) : s < 1.5 ? floor(iShp.x / 16.) : s < 2.5 ? mod(iShp.y, 16.) : floor(iShp.y / 16.); }`;
const CARD_VERT = /* glsl */ `
  { int z = int(mod(iNor.w, 32.) + .5); vec3 root = iPos.xyz;
    float g = grown(root, z, step(31.5, iNor.w), iRot.w, aS0, aS1, aS2, aS3), age = sin(uTime * 2.3 + root.x * 3. + root.y * 2.);
    vec3 c = root + windAt(root, sw, 0.) + gBlow * (1.4 + iRot.z);
    float ra = iRot.x * 6.2832 + sw * (.25 + uWind.y) * .55 * age + dot(gBlow, vec3(4.)), cs = cos(ra), sn = sin(ra);
    vec2 q = position.xy * vec2(iRot.y, 1.) * iPos.w * g; q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs); q.y *= 1. - iShp.z * .0026;
    vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), T = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    n = normalize(iNor.xyz - 128.);
    if (onPanel(z)) { float a = uPan[z - 8].w; c = panned(c, z); R = vec3(cos(a), 0., -sin(a)); T = vec3(0., 1., 0.); n.xz = panTurn(n.xz, z); } // painted on, so it is foreshortened with its panel
    wp = c + R * q.x + T * q.y; vLf = position.xy; vLs = iRot.z;
    vec2 s = seaSides(root, z); vColB = seaCol(s.y, aS0, aS1, aS2, aS3, col.rgb); col.rgb = seaCol(s.x, aS0, aS1, aS2, aS3, col.rgb);
    vSea = vec3(s.y, mod(iNor.w, 32.), shapeIn(s.y)); vShA = shapeIn(s.x); }`;
/**
 * What is in the air: petals, now and then a mote of light, leaves, snow. The same few hundred bits of paper all year; each looks up what season it is
 * where it is and is that. iPos = where it starts, size · iRot = turn, -, its own number, -
 */
const DRIFT_VERT = /* glsl */ `
  { const vec3 BOX = vec3(31., 9.2, 21.); float me = iRot.z, me2 = fract(me * 7.31), t = uTime;
    vec3 p = iPos.xyz; p.y -= t * mix(.42, .78, me2); p.xz += uWind.xz * (uWind.w * .42 + t * .10) + vec2(sin(t * (.6 + me2) + me * 40.), cos(t * (.5 + me) + me2 * 40.)) * .35;
    p = mod(p, BOX) + vec3(-15.5, -.4, -9.5);
    int z = quarterAt(p); float now = seaBase(z), g = 1.;
    for (int i = 0; i < ${LAYERS}; i++) { float k = seaTo(i, z); if (uSeaL[i].w >= 0. && k > -.5) { float d = uSeaL[i].w - distance(p, uSeaL[i].xyz); if (d > 0.) now = k; g *= smoothstep(0., 1.2, abs(d)); } }
    g *= now < .5 ? step(me, .50) : now < 1.5 ? step(me, .13) * (.6 + .4 * sin(t * 3. + me * 90.)) : now < 2.5 ? step(me, .30) : now < 3.5 ? 1. : 0.;
    g *= smoothstep(-.4, .1, p.y) * smoothstep(8.8, 7.6, p.y) * (now < .5 ? aS0.a : now < 1.5 ? aS1.a : now < 2.5 ? aS2.a : aS3.a);
    g *= smoothstep(4., 9.5, dot(p - uEye, uFwd)); // not right in front of the lens
    float turn = now > 2.5 ? 0. : t * (1. + me2 * 2.) + me * 60., ra = turn * .7, cs = cos(ra), sn = sin(ra), flat_ = now > 2.5 ? 1. : .35 + .65 * abs(sin(turn));
    vec2 q = position.xy * iPos.w * g * vec2(flat_, 1.); q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);
    vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), T = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    wp = p + R * q.x + T * q.y; n = normalize(vec3(-.3, .8, .5)); vLf = position.xy; vLs = me;
    vColB = seaCol(now, aS0, aS1, aS2, aS3, vec3(1.)); vSea = vec3(now, 0., shapeIn(now)); vShA = vSea.z; }`;
const CARD_FRAG_HEAD = /* glsl */ `
in vec2 vLf; flat in float vLs;
float leafShape(vec2 p, int s, float seed) {
  float r = length(p), a = atan(p.x, p.y);
  if (s == 0) return .80 + .13 * sin(a * 3. + seed * 40.) + .07 * sin(a * 5. - seed * 23.) - r;
  if (s == 1) { p.y += .10; r = length(p); a = atan(p.x, p.y); float k = a / .88, i = floor(k + .5), d = abs(k - i) * 2.; float L = i == 0. ? 1. : abs(i) < 1.5 ? .92 : abs(i) < 2.5 ? .66 : .34; float R = mix(.24, L, pow(max(1. - d * 1.02, 0.), 1.35)); return max(R - r, .05 - max(abs(p.x), max(p.y, -p.y - .95))); }
  if (s == 2) return .20 * (1. - p.y * p.y) - abs(p.x + .05 * sin(p.y * 2.));
  if (s == 3) { float t = p.y * .5 + .5; return .21 * pow(max(1. - t, 0.), .8) * smoothstep(0., .16, t) - abs(p.x); }
  if (s == 4) { float c = abs(cos(a * 2.5)); return mix(.42, .94, pow(c, .55)) - .20 * smoothstep(.965, 1., c) - r; }
  if (s == 5) { p.y += .7; r = length(p); a = abs(atan(p.x, p.y)); return min(1.45 - .10 * sin(a * 9.) - .34 * smoothstep(.16, .0, a) - r, (1.02 - a) * r); }
  if (s == 6) return .52 * sqrt(max(1. - p.y * p.y, 0.)) * (1. - .22 * p.y) - abs(p.x);
  if (s == 7) { float c = abs(cos(a * 2.5)); return mix(.50, .90, pow(c, .42)) - r; }
  if (s == 10) return .84 + .05 * cos(a * 5.) - r;
  if (s == 11) return .34 * sqrt(max(1. - p.y * p.y, 0.)) + .22 * abs(fract(p.y * 1.9 + .5) * 2. - 1.) * smoothstep(1., .7, abs(p.y)) - abs(p.x);
  if (s == 12) return mix(1., .74, smoothstep(0., .9, abs(a))) - .22 * smoothstep(2.5, 3.14, abs(a)) - r;
  return .9 - r;
}`;
/** First decide which side of the front we are on, then cut the leaf out. */
const CARD_CUT = /* glsl */ `
  int shp; { gZone = int(vSea.y + .5); int s0 = seaAt(W, gZone); shp = int((abs(float(s0) - vSea.x) < .5 ? vSea.z : vShA) + .5); if (leafShape(vLf, shp, vLs) < 0.) discard; }`;
const CARD_SURFACE = /* glsl */ `
  C *= .92 + .16 * fract(vLs * 7.3);
  if (shp == 4 || shp == 7) C = mix(C, vec3(.84, .34, .36), smoothstep(.34, .10, length(vLf)) * .55);
  if (shp == 7 && C.r > .62 && C.g < .42) C = mix(C, vec3(.99, .82, .36), smoothstep(.36, .20, length(vLf)));
  if (shp == 10) { float r = length(vLf), a = atan(vLf.x, vLf.y); C = mix(C, vec3(.98, .97, .99), smoothstep(.46, .14, r + .10 * abs(sin(a * 2.5)))); C *= .92 + .10 * smoothstep(.1, .9, r); }
  if (shp == 12) C = mix(C, C * vec3(.82, .72, .6), smoothstep(.05, .015, abs(vLf.x)) * .6);`;

// ---------------------------------------------------------------- brush lines

export interface SeaStroke { c?: S4<Col | null>; size?: S4<number>; bare?: boolean; root?: V3; zone?: Zone; wait?: number }
/** Brush lines with four colours. Set `brush` before drawing, or pass the season part with each line. */
export class SStrokes extends Strokes {
  /** Used by every line that says nothing itself (lines drawn by the nature kit, for example). */
  brush: SeaStroke = {};
  private piv = new Float32Array(4096);
  private s: Uint8Array[] = [0, 1, 2, 3].map(() => new Uint8Array(4096));
  override line(pts: readonly V3[], width: number, o: StrokeOpts & { sea?: SeaStroke } = {}): this {
    const v0 = this.nv; super.line(pts, width, o); const v1 = this.nv; if (v1 === v0) return this;
    if (v1 * 4 > this.piv.length) { const n = Math.max(v1 * 4, this.piv.length * 2), p = new Float32Array(n); p.set(this.piv); this.piv = p; this.s = this.s.map((a) => { const b = new Uint8Array(n); b.set(a); return b; }); }
    const e = o.sea ?? this.brush, r = e.root ?? pts[0], own = rgb(o.color ?? '#241f26'), always = !e.c?.includes(null) && !e.size?.includes(0), w = (e.zone ? ZONE[e.zone] : 30) + ((e.bare ?? always) ? 32 : 0) + clamp(e.wait ?? 0, 0, 0.99);
    for (let v = v0; v < v1; v++) {
      const q = v * 4; this.piv[q] = r[0]; this.piv[q + 1] = r[1]; this.piv[q + 2] = r[2]; this.piv[q + 3] = w;
      for (let k = 0; k < 4; k++) { const c = e.c?.[k], x = c === undefined ? own : c === null ? own : rgb(c), a = this.s[k]; a[q] = x[0] * 255; a[q + 1] = x[1] * 255; a[q + 2] = x[2] * 255; a[q + 3] = (c === null ? 0 : (e.size?.[k] ?? 1)) * 255; }
    }
    return this;
  }
  override place(from: number, at: V3, yaw: number, s: number): void {
    super.place(from, at, yaw, s);
    const c = Math.cos(yaw), n = Math.sin(yaw), p = this.piv;
    for (let v = from; v < this.nv; v++) { const q = v * 4, x = p[q] * s, z = p[q + 2] * s; p[q] = x * c + z * n + at[0]; p[q + 1] = p[q + 1] * s + at[1]; p[q + 2] = z * c - x * n + at[2]; }
  }
  override bake(): BufferGeometry {
    const g = super.bake(), n = this.nv, p = this.piv.slice(0, n * 4);
    for (let v = 0; v < n; v++) { const q = v * 4, w = p[q + 3], z = Math.floor(w) % 32; if (z === 30) p[q + 3] = w - 30 + ZONE[quarterOf(p[q], p[q + 1], p[q + 2])]; } // 30 = wherever it ended up
    g.setAttribute('aPiv', new BufferAttribute(p, 4)); this.s.forEach((a, i) => g.setAttribute('aS' + i, new BufferAttribute(a.slice(0, n * 4), 4, true)));
    return g;
  }
}
const STROKE_VERT = /* glsl */ `
precision highp float; precision highp int;
in vec4 position; in vec4 aTan, aStr, aCol, aPiv, aS0, aS1, aS2, aS3; in float aMix;
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime, uLook, uViewH; uniform vec4 uWind, uAir, uFog; uniform vec3 uEye, uFwd, uInk; uniform vec4 uHer[2];
${FIRM}${AIR_GLSL}
${SEA_VERT}
out vec3 vS; out vec4 vP; out vec3 vC;
void main() {
  float zw = floor(aPiv.w); int z = int(mod(zw, 32.) + .5); vec3 root = aPiv.xyz;
  float g = grown(root, z, step(31.5, zw), aPiv.w - zw, aS0, aS1, aS2, aS3);
  vec3 w = mix(root, position.xyz, g) + sway(position.xyz, aTan.w) * g; vec2 sd = seaSides(root, z); float now = seaBase(z);
  for (int i = 0; i < ${LAYERS}; i++) { float t = seaTo(i, z); if (uSeaL[i].w >= 0. && t > -.5 && uSeaL[i].w > distance(w, uSeaL[i].xyz)) now = t; }
  vec3 col = seaCol(now, aS0, aS1, aS2, aS3, aCol.rgb), along = aTan.xyz; if (onPanel(z)) { w = panned(w, z); along.xz = panTurn(along.xz, z); }
  float d = dot(w - uEye, uFwd);
  vec4 v = viewMatrix * vec4(w, 1.);
  vec3 t = mat3(viewMatrix) * along; vec2 q = normalize(t.xy + vec2(1e-5, 0.)), n = vec2(-q.y, q.x);
  float k = uViewH * .5 * projectionMatrix[1][1] / -v.z, hw = abs(position.w) * k * min(g, 1.), fade = min(1., hw / .5), s = sign(position.w);
  hw = max(hw, .5); v.xy += n * s * (hw + 1.) / k;
  float lum = dot(col, vec3(.3, .59, .11));
  vC = mix(uInk, col * mix(1., .72, aStr.z), aMix); vS = vec3(aStr.x, s * (hw + 1.), hw);
  vP = vec4(aStr.y, aStr.z * fade * (1. - air(w, d)) * mix(1. - .55 * smoothstep(.45, .8, lum), 1., .5) * step(.02, g) * (now > 3.5 ? firm(w) : 1.), aStr.w, 0.);
  vSea = vec3(sd, 0.); vShA = 0.; vColB = vec3(0.);
  gl_Position = projectionMatrix * vec4(v.xyz * .9965, 1.);
}`;
const STROKE_FRAG = /* glsl */ `
precision highp float;
in vec3 vS; in vec4 vP; in vec3 vC; uniform sampler2D uNoise; layout(location = 0) out vec4 o;
void main() {
  if (vP.y < .004) discard;
  float y = vS.y / max(vS.z, 1.);
  vec4 b = texture(uNoise, vec2(vS.x * .55 + vP.x * 7., y * .03 * min(vS.z, 8.) / 3. + vP.x * 3.7));
  float cov = clamp(vS.z * (1. - .30 * (1. - b.r)) + .5 - abs(vS.y), 0., 1.);
  float gone = vP.z * (.25 + .95 * vS.x);
  float a = cov * mix(1., smoothstep(gone - .12, gone + .14, b.a), step(1.3, vS.z) * step(.01, vP.z)) * vP.y * (.80 + .35 * b.r);
  if (a < .01) discard;
  o = vec4(vC * a, a);
}`;

/** Everything that grows in the garden, collected into three meshes. */
export class Beds {
  constructor(readonly ctx: SceneCtx, readonly mats: SeaMats) { view(ctx); }
  solid(g: SGeo, o: { shadow?: boolean } = {}): Mesh { return this.ctx.add(g.bake(), { material: this.mats.solid.material, depth: this.mats.solid.depth, shadow: o.shadow ?? true }); }
  cards(c: Cards): Mesh | null { return c.n ? this.ctx.add(c.bake(), { material: this.mats.cards.material, shadow: false }) : null; }
  /** What is in the air over the whole garden. */
  drift(n: number, pick: (i: number) => CardOpts & { size0: number; at: V3 }): Mesh {
    const c = new Cards(); for (let i = 0; i < n; i++) { const o = pick(i); c.add(o.at, o.size0, { ...o, zone: 'S', id: 0 }); }
    const g = c.bake(), m = this.ctx.add(g, { material: this.mats.drift.material, shadow: false }); m.frustumCulled = false; return m;
  }
  strokes(s: SStrokes): Mesh | null {
    if (!s.nv) return null;
    const m = new Mesh(s.bake(), this.mats.strokes); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; this.ctx.paint.add(m); return m;
  }
}
