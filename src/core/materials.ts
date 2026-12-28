/**
 * The materials of the world. There are only three programs for everything solid (plain, instanced, puppet), so the GPU
 * hardly ever switches and nothing compiles in the middle of play. Special surfaces extend them:
 *
 *   const mirror = worldMaterial({
 *     uniforms: { uOpen: { value: 0 } },
 *     head: 'uniform float uOpen;',
 *     surface: 'C = mix(C, vec3(1., .9, .6), uOpen); emit = uOpen;',         // before lighting: C colour, N, uv, W position, ao, kind, emit, line
 *     frag: 'if (nz.g < uOpen) discard;',                                    // before output: C, tone (ink), line, flood (> 0 = named), lum
 *     vert: 'wp.y += sin(uTime + wp.x) * .1;',                               // after wind and wave: wp, n, col, ax
 *   });
 * Make them once in build(), never during play, and prefer a `kind` over a new material whenever that will do.
 */
import {
  CustomBlending, DoubleSide, FrontSide, GLSL3, Matrix4, OneFactor, OneMinusSrcAlphaFactor, OneMinusSrcColorFactor, RawShaderMaterial, Vector2, Vector3, Vector4, ZeroFactor, type IUniform,
} from 'three';
import { DEPTH_FRAG, WORLD_FRAG, WORLD_VERT } from './look';

/** Joints per puppet. Keeps the vertex uniforms under the 256 that every WebGL 2 device has. */
export const JOINTS_MAX = 24;

type Tex = WebGLTexture | null;
/** Uniforms shared by reference between all materials. What they mean: core/look.ts. */
export const U = {
  uTime: { value: 0 },
  uWind: { value: new Vector4(1, 0.3, 0, 0) },
  uSun: { value: new Vector3(0, 1, 0) },
  uEye: { value: new Vector3() },
  uFwd: { value: new Vector3(0, 0, -1) },
  uRev: { value: new Float32Array(256) },
  uRevX: { value: new Float32Array(128) },
  uUsable: { value: new Float32Array(64) },
  /** The thing that is acting out a word right now: see SOFT in look.ts, src/fx/soft.ts. */
  uSoft: { value: new Float32Array(24) },
  /** What the pointer is on: see felt() in look.ts, src/core/touch.ts. */
  uTouch: { value: new Float32Array(12) },
  uShS: { value: new Matrix4() },
  uShD: { value: new Matrix4() },
  uShadowS: { value: null as Tex },
  uShadowD: { value: null as Tex },
  uNoise: { value: null as Tex },
  uPaperT: { value: null as Tex },
  uSheet: { value: null as Tex },
  uNight: { value: new Vector4() },
  /** x = strength of cast shadows, y = the right half of the world (x > 0) is in moonlight while the left has day (scene a1s2, 明); z, w = that border as an S on the ground: how far it swings, around which z. The scene sets those two */
  uDay2: { value: new Vector4(1, 0, 0, 0) },
  uAmb: { value: new Vector3(1, 1, 1) },
  uKey: { value: new Vector3() },
  uLan: { value: new Float32Array(64) },
  uFog: { value: new Vector4() },
  uAir: { value: new Vector4() },
  uLook: { value: 30 },
  uPpm: { value: 60 },
  uMpp: { value: 0.0004 },
  /** The white figures, she and the fox: their feet, floor(height in cm) + how much the paper around them is darkened. */
  uHer: { value: new Float32Array(8) },
  /** The hole in what hides her: see torn() in look.ts. */
  uPeek: { value: new Vector4() },
  uLeaf: { value: new Vector4() },
  /** The flood that is travelling right now: origin and radius in metres. Radius -1e4 = none. */
  uWave: { value: new Vector4(0, 0, 0, -1e4) },
  uPaper: { value: new Vector3(0.985, 0.968, 0.928) },
  uInk: { value: new Vector3(0.105, 0.098, 0.115) },
  uPan: { value: new Vector4() },
  uAspect: { value: 16 / 9 },
  uPx: { value: 1 },
  uUse: { value: new Vector2(1, 1) },
  uRes: { value: new Vector4(1, 1, 1, 1) },
  uOut: { value: new Vector2(1, 1) },
  uDisc: { value: new Vector4(0.46, 0.835, 0.062, 1) },
  uTop: { value: new Vector3(0.24, 0.44, 0.69) },
  uLowC: { value: new Vector3(1, 0.84, 0.58) },
  uHorizon: { value: 0.545 },
  /** x = stars, y = torn clouds in the shared sky, z = wet ground */
  uSkyX: { value: new Vector4(0, 0, 0, 0) },
  /** x = mood.melt, yz = how far the sky has moved with the camera, w = mood.beams */
  uAirSky: { value: new Vector4(1, 0, 0, 0) },
  /** Outlines and the light (look.ts, EDGE and COMPOSITE): towards the light on the picture, how much is painted with light, how much thinner. */
  uRim: { value: new Vector4(0, 0, 0, 0) },
  uRimC: { value: new Vector3(1, 1, 1) },
  tA: { value: null as Tex },
  tB: { value: null as Tex },
  tE: { value: null as Tex },
  tW: { value: null as Tex },
} satisfies Record<string, IUniform>;

export interface WorldMaterialOptions {
  /** For ctx.instances(). */
  inst?: boolean;
  /** GLSL declarations for both stages (your uniforms, helper functions). */
  head?: string;
  /** GLSL at the end of the vertex shader: change wp, n, col, ax. */
  vert?: string;
  /** GLSL before lighting: change C, N, emit, ao, line. */
  surface?: string;
  /** GLSL before output: change C, tone, line, lum, or discard. */
  frag?: string;
  uniforms?: Record<string, IUniform>;
  double?: boolean;
  defines?: Record<string, string | number>;
}

const VERT_KEYS = ['uTime', 'uWind', 'uSun', 'uEye', 'uFwd', 'uRev', 'uRevX', 'uUsable', 'uSoft', 'uHer', 'uTouch', 'uShS', 'uShD'] as const;
const vert = (o: WorldMaterialOptions) => WORLD_VERT.replace('//#HEAD', () => o.head ?? '').replace('//#VERT', () => o.vert ?? '');
const defs = (o: WorldMaterialOptions) => ({ ...o.defines, ...(o.inst ? { INST: 1 } : {}) });

export function worldMaterial(o: WorldMaterialOptions = {}): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3, defines: defs(o), uniforms: { ...U, ...o.uniforms }, vertexShader: vert(o),
    fragmentShader: WORLD_FRAG.replace('//#HEAD', () => o.head ?? '').replace('//#SURFACE', () => o.surface ?? '').replace('//#FRAG', () => o.frag ?? ''),
    side: o.double ? DoubleSide : FrontSide,
  });
}

/**
 * For instances that never stand still: these of their attributes are told to the shader as uniforms, as many instances at a time as fit
 * (src/core/lean.ts), and no buffer is sent while one plays. Write into the attribute's array and forget needsUpdate. When there are more instances
 * than fit into one go, name everything that is different from one to the next, 'iaux' too. room: vec4 that the shader can still take (of 256).
 *   live(worldMaterial({ inst: true, … }), ['instanceMatrix', 'iLit'])           ctx.instances(g, list, { live: true }) does it for the common material
 */
export function live(m: RawShaderMaterial, names: readonly string[], room = 108): RawShaderMaterial {
  let wide = 0; for (const n of names) wide += n === 'instanceMatrix' ? 4 : 1;
  m.userData.live = { names, chunk: Math.floor(room / wide) }; return m;
}

/** Same vertex work, no colour: used to draw shadow maps. */
export function depthMaterial(o: WorldMaterialOptions = {}): RawShaderMaterial {
  const uniforms: Record<string, IUniform> = { ...o.uniforms };
  for (const k of VERT_KEYS) uniforms[k] = U[k];
  return new RawShaderMaterial({
    glslVersion: GLSL3, defines: defs(o), uniforms, vertexShader: vert(o), fragmentShader: DEPTH_FRAG,
    side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3,
  });
}

/** See-through things (halos, weather, smoke): output premultiplied colour, alpha 0 = pure light, alpha 1 = covers what is behind. */
export function fxMaterial(vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform>): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3, uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: DoubleSide,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
  });
}

/** Coloured strokes for ctx.paint: output vec4(pigment * a, a) with a = how much ink. Depth tested, never writes depth. */
export function paintMaterial(vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform>): RawShaderMaterial {
  return new RawShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor });
}
/** Black strokes for ctx.ink: output vec4(0, a, a if green, 0). */
export function inkMaterial(vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform>): RawShaderMaterial {
  return new RawShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcColorFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor });
}

/** A puppet's own pair of materials: same program as every other puppet, own joints. */
export function puppetMaterials(joints: Float32Array, o: PuppetOptions = {}): [RawShaderMaterial, RawShaderMaterial] {
  const defines = { PUPPET: 1, JOINTS: JOINTS_MAX }, uJ = { value: joints };
  return [worldMaterial({ ...o, defines: { ...o.defines, ...defines }, uniforms: { ...o.uniforms, uJ } }), depthMaterial({ defines, uniforms: { uJ, ...o.uniforms } })];
}
/** Hooks as in worldMaterial(), for characters with a special skin. */
export type PuppetOptions = WorldMaterialOptions;

/** The shared ones. Never dispose these. */
export const MAT = {
  world: worldMaterial(), inst: worldMaterial({ inst: true }), worldDepth: depthMaterial(), instDepth: depthMaterial({ inst: true }),
  /** Keeps the puppet programs alive when no puppet is around. */
  puppet: puppetMaterials(new Float32Array(JOINTS_MAX * 12)),
  /** For ctx.instances(…, { live: true }): up to 27 things that move all the time. */
  instLive: live(worldMaterial({ inst: true }), ['instanceMatrix']), instLiveDepth: live(depthMaterial({ inst: true }), ['instanceMatrix']),
};
export const tmp = { v2: new Vector2(), v3: new Vector3() };
