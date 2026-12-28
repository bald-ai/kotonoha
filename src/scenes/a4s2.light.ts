/**
 * IV-2, one light. The moon (later the sun) is a thing in this place: it lies on hills, sinks into them, hangs in a tree. So light and shadow come from
 * a point, not from a direction: warm close to it, blue far away, and every stone throws a long shadow straight away from it.
 *
 * The shadows are worked out, not rendered: each thing that throws one is a silhouette (half width, height, how it narrows). The ray from the lamp to a
 * point on the snow passes the silhouette or it does not. No shadow map, no redraw, and it follows the moon while the moon moves.
 *
 *   LGeo      Geo + tag(part, group, { tile, at }): group = which piece of ground it rides on (GROUP), tile = a word that can be taken out
 *   lampMaterial({ ... })   the world shader with the lamp in it; hooks as in core/materials.ts
 *   Lamp      the numbers behind it, one per visit
 */
import { BufferAttribute, DoubleSide, FrontSide, GLSL3, Matrix4, RawShaderMaterial, Vector4, type BufferGeometry, type IUniform, type Mesh } from 'three';
import { WORLD_FRAG, WORLD_VERT } from '../core/look';
import { U } from '../core/materials';
import { Geo, type Part, type V2, type V3 } from '../kit/geo';

/** What a vertex rides on: the plateau, the west bank, the stone M, the summit, the sun's stone. Moved by uShift. */
export const GROUP = { east: 0, west: 1, M: 2, cap: 3, T: 4, corner: 5, path: 6 } as const;
export const TILES = 12, CASTS = 14;

export class LGeo extends Geo {
  private tags: [number, number, number, number, number, number][] = [];
  tag(p: Part | { v0: number; v1: number }, group: number, o: { tile?: number; /** the opposite: there while the word of this tile is out */ hole?: boolean; at?: V3 } = {}): void { const c = o.at ?? [0, 0, 0]; this.tags.push([p.v0, p.v1, group + 8 * ((o.tile ?? -1) + 1 + (o.hole ? 16 : 0)), c[0], c[1], c[2]]); }
  /** Everything made inside belongs to this group. */
  on<T>(group: number, fn: () => T): T { const v0 = this.nv, r = fn(); this.tag({ v0, v1: this.nv }, group); return r; }
  bakeL(): BufferGeometry {
    const g = this.bake(), t = new Float32Array(this.nv * 4);
    for (const [a, b, code, x, y, z] of this.tags) for (let v = a; v < b; v++) { const i = v * 4; if (t[i + 3] >= 8) continue; t[i] = x; t[i + 1] = y; t[i + 2] = z; t[i + 3] = code; }
    g.setAttribute('aT', new BufferAttribute(t, 4));
    return g;
  }
}

/** Uniforms of the place, shared by all its materials. */
export const L = {
  /** the lamp: world position, radius */
  uMoon: { value: new Vector4(0, 3, 0, 1.75) },
  /** colour times strength, reach in metres */
  uGlow: { value: new Vector4(2, 1.6, 0.8, 9) },
  /** x: it sits in the branches (bars of light), y: day 0..1, z: seconds, w: size of the world */
  uBeam: { value: new Vector4(0, 0, 0, 1) },
  uCast: { value: new Float32Array(CASTS * 8) },
  uCasts: { value: 0 },
  uShift: { value: new Float32Array(8 * 4) },
  /** The haze round somebody very small: x how much of it, y and z where it begins and where nothing is left (metres behind the look plane), w: how much of the lamp's warmth is left */
  uHaze: { value: new Vector4(0, 10, 40, 1) },
  uHazeC: { value: new Vector4(1, 1, 1, 1) },
  /** The foot of the hill: middle x, z, one over its half widths. The snow draws no line there. */
  uHillE: { value: new Vector4(0, 0, 1, 1) },
  /** Every loose word: shifted by xyz (local metres), w: 0 = it sits in its recess, 1 = it is out */
  uTile: { value: new Float32Array(TILES * 4) },
} satisfies Record<string, IUniform>;

const VHEAD = /* glsl */ `
in vec4 aT; uniform vec4 uShift[8]; uniform vec4 uTile[${TILES}];
`;
/** Runs after the world position is known: rides with its group, and a loose word shrinks back into the stone. */
const VERT = /* glsl */ `
  { int code = int(aT.w + .5), grp = code & 7, tile = (code >> 3) - 1; mat3 mm = mat3(modelMatrix);
    bool hole = tile >= 16; if (hole) tile -= 16;                                  // the gold dashes round a recess: they are there while the word is not. w > 1.25 = the whole stone sleeps, and shows neither
    if (tile >= 0) { vec4 tq = uTile[tile]; float k = hole ? (tq.w > 1.25 ? 1. : 1. - tq.w) : min(tq.w, 1.); if (hole) tq.xyz = vec3(0.); vec3 c0 = (modelMatrix * vec4(aT.xyz, 1.)).xyz; wp = c0 + (wp - c0) * (1. - k) + mm * tq.xyz; if (k > .999) wp = c0 - mm * vec3(0., 0., .3); }
    vec4 sf = uShift[grp]; wp += mm * sf.xyz; }
`;
const FHEAD = /* glsl */ `
uniform vec4 uMoon; uniform vec4 uGlow; uniform vec4 uBeam; uniform vec4 uHaze; uniform vec4 uHazeC; uniform vec4 uHillE; uniform vec4 uCast[${CASTS * 2}]; uniform int uCasts;
vec3 lampL = vec3(0., 1., 0.); float lampS = 0., lampK = 0., lampD = 1.;
float castAt(vec3 W) {
  vec2 M = uMoon.xz, d = W.xz - M; float D = length(d), s = 0.; if (D < .001) return 0.; vec2 r = d / D;
  for (int i = 0; i < uCasts; i++) {
    vec4 a = uCast[i * 2], b = uCast[i * 2 + 1]; vec2 q = a.xy - M; float al = dot(q, r);
    if (al <= 0. || al > D - a.z * .8) continue;
    float y = uMoon.y + (W.y - uMoon.y) * al / D - b.x, t = y / a.w; if (t > 1.02 || t < -.3) continue;
    float w = a.z * mix(1., b.y, pow(max(t, 0.), b.z)), run = D - al, soft = (.010 + .016 * min(run, 14.)) * mix(1., .35, uBeam.y), off = abs(q.x * r.y - q.y * r.x);
    s = max(s, b.w * smoothstep(soft, -soft, off - w * (1. + run * .012)) * smoothstep(1.02, .97, t));
  }
  return s;
}
#define uSun lampL
`;
const SURFACE = /* glsl */ `
  { vec3 to = uMoon.xyz - W; lampD = length(to); lampL = to / lampD; lampK = 1. / (1. + pow(lampD / uGlow.w, 2.2)); lampS = castAt(W);
    if (uBeam.x > 0.) { vec2 q = W.xz - uMoon.xz; float an = atan(q.y, q.x), r1 = texture(uNoise, vec2(an * 1.35 + uBeam.z * .010, .31 + uBeam.z * .006)).r, r2 = texture(uNoise, vec2(an * 4.1 - uBeam.z * .014, .77)).g; lampS = max(lampS, uBeam.x * (1. - uBeam.y) * smoothstep(.46, .54, r1 * .6 + r2 * .4) * smoothstep(1.2, 2.6, length(q) / uBeam.w) * .92); }
    lampL *= 1. - lampS * .97; }
`;
const FRAG = /* glsl */ `
  { C *= mix(vec3(1.), vec3(.61, .70, .82), uNight.x);                             // the mood's moonlight is made for her and the fox: they have to be found. The land lies deeper in the night
    if (kind == 9) line *= smoothstep(1.0, 1.16, length((W.xz - uHillE.xy) * uHillE.zw));
    float up = max(dot(N, normalize(uMoon.xyz - W)), 0.), k = lampK * (1. - lampS) * (.26 + .74 * up) * uHaze.w; C *= 1. + uGlow.rgb * k * (1. - uBeam.y); if (kind == 4) { C = min(C * (1. + 1.5 * uNight.x), vec3(3.2, 2.7, 1.9)) * mix(vec3(1.), vec3(1.42, 1.36, 1.16), uBeam.y); tone *= .35; }
    if (uHaze.x > 0.) { float hz = uHaze.x * smoothstep(uHaze.y, uHaze.z, dep - uLook + (nz.r - .5) * 9.); tone *= 1. - hz; line *= 1. - hz; if (uHazeC.w > .5 && hz > .55) flood = -900.; C = mix(C, uHazeC.rgb / max(mix(uKey, uAmb, max(shadeOf, 0.)), vec3(.05)), hz); } }
`;
export interface LampOptions { head?: string; vhead?: string; fhead?: string; vert?: string; surface?: string; frag?: string; uniforms?: Record<string, IUniform>; double?: boolean }
const once = (src: string, mark: string, text: string): string => { if (!src.includes(mark)) throw new Error(`a4s2: ${mark} is gone from core/look.ts`); return src.replace(mark, () => text); };
/** The world shader, lit by the lamp. */
export function lampMaterial(o: LampOptions = {}): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3, uniforms: { ...U, ...L, ...o.uniforms }, side: o.double ? DoubleSide : FrontSide,
    vertexShader: once(once(WORLD_VERT, '//#HEAD', VHEAD + (o.head ?? '') + (o.vhead ?? '')), '//#VERT', VERT + (o.vert ?? '')),
    fragmentShader: once(once(once(WORLD_FRAG, '//#HEAD', FHEAD + (o.head ?? '') + (o.fhead ?? '')), '//#SURFACE', SURFACE + (o.surface ?? '')), '//#FRAG', (o.frag ?? '') + FRAG),
  });
}

// ───────────────────────────────────────── numbers

/** A silhouette that throws a shadow. Everything in local metres; `ride` = the group it moves with. */
export interface Caster { x: number; z: number; w: number; h: number; y: number; /** width at the top, share of w */ top: number; /** 1 = straight sides, 4 = round shoulders */ pow: number; k: number; group: number }
export const caster = (at: V2, w: number, h: number, o: Partial<Caster> = {}): Caster => ({ x: at[0], z: at[1], w, h, y: 0, top: 0.8, pow: 4, k: 1, group: 0, ...o });

/** World matrix and shadows of the place: write the numbers, call update() once per frame. */
export class Lamp {
  readonly casts: Caster[] = [];
  readonly world = new Matrix4();
  s = 1; ox = 0; oz = 0;
  readonly shift = L.uShift.value;
  private readonly riders: Mesh[] = [];
  constructor() { L.uTile.value.fill(0); L.uShift.value.fill(0); L.uBeam.value.set(0, 0, 0, 1); L.uHaze.value.set(0, 10, 40, 1); L.uCasts.value = 0; }
  add(c: Caster): Caster { if (this.casts.length >= CASTS) throw new Error('a4s2: too many shadows'); this.casts.push(c); return c; }
  /** Meshes made with ctx.add that must follow the size of the world. */
  ride<M extends Mesh>(m: M): M { m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = true; m.frustumCulled = false; this.riders.push(m); return m; }
  setShift(group: number, x: number, y: number, z = 0): void { const i = group * 4; this.shift[i] = x; this.shift[i + 1] = y; this.shift[i + 2] = z; }
  /** Local point to world, for things that stand on `group`. */
  point(x: number, y: number, z: number, group: number, out: { set(x: number, y: number, z: number): unknown }): void { const i = group * 4, s = this.s; out.set(this.ox + s * (x + this.shift[i]), s * (y + this.shift[i + 1]), this.oz + s * (z + this.shift[i + 2])); }
  update(): void {
    const e = this.world.elements, s = this.s; e[0] = e[5] = e[10] = s; e[1] = e[2] = e[3] = e[4] = e[6] = e[7] = e[8] = e[9] = e[11] = e[13] = 0; e[12] = this.ox; e[14] = this.oz; e[15] = 1;
    for (let i = 0; i < this.riders.length; i++) this.riders[i].matrixWorld.copy(this.world);
    const u = L.uCast.value, n = this.casts.length; let k = 0;
    for (let i = 0; i < n; i++) {
      const c = this.casts[i]; if (c.k <= 0.01 || c.h <= 0.01) continue;
      const g = c.group * 4, o = k++ * 8;
      u[o] = this.ox + s * (c.x + this.shift[g]); u[o + 1] = this.oz + s * (c.z + this.shift[g + 2]); u[o + 2] = c.w * s; u[o + 3] = c.h * s; u[o + 4] = s * (c.y + this.shift[g + 1]); u[o + 5] = c.top; u[o + 6] = c.pow; u[o + 7] = c.k;
    }
    L.uCasts.value = k; L.uBeam.value.w = s;
  }
}
