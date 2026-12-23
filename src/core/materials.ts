/**
 * The materials of the world. There are only three programs for everything solid (plain, instanced, puppet), so the GPU
 * hardly ever switches and nothing compiles in the middle of play. Special surfaces extend them:
 *
 *   const mirror = worldMaterial({
 *     uniforms: { uOpen: { value: 0 } },
 *     head: 'uniform float uOpen;',
 *     surface: 'base = mix(base, vec3(1., .9, .6), uOpen); emit = uOpen;',   // before lighting: base, N, uv, wp, ao, kind, emit
 *     frag: 'if (nA.g < uOpen) discard;',                                    // before output: c, inkAmt, k (0 blank .. 1 named)
 *     vert: 'wp.y += sin(uTime + wp.x) * .1;',                               // after wind and wave: wp, n, col, ax
 *   });
 * Make them once in build(), never during play, and prefer a `kind` over a new material whenever that will do.
 */
import {
  CustomBlending, DoubleSide, FrontSide, GLSL3, Matrix4, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, Vector2, Vector3, Vector4, ZeroFactor, type IUniform,
} from 'three';
import { DEPTH_FRAG, GLOBALS, WORLD_FRAG, WORLD_VERT } from './look';

/** Joints per puppet. Keeps the vertex uniforms under the 256 that every WebGL 2 device has. */
export const JOINTS_MAX = 24;

/** Uniforms shared by reference between all world materials. */
export const U = {
  uTime: { value: 0 },
  uWind: { value: new Vector4(1, 0.3, 0, 0) },
  uSun: { value: new Vector3(0, 1, 0) },
  uEye: { value: new Vector3() },
  uFwd: { value: new Vector3(0, 0, -1) },
  uRev: { value: new Float32Array(256) },
  uRevX: { value: new Float32Array(128) },
  uShS: { value: new Matrix4() },
  uShD: { value: new Matrix4() },
  uShadowS: { value: null as WebGLTexture | null },
  uShadowD: { value: null as WebGLTexture | null },
  uNoise: { value: null as WebGLTexture | null },
  uLight: { value: new Vector3(1, 1, 1) },
  uShade: { value: new Vector3(0.6, 0.6, 0.7) },
  uPaper: { value: new Vector3(1, 1, 1) },
  uInk: { value: new Vector3() },
  uFog: { value: new Vector4() },
  uAir: { value: new Vector4() },
  uLook: { value: 30 },
  uLeaf: { value: new Vector4() },
  uSky: { value: new Vector4() },
} satisfies Record<string, IUniform>;

export interface WorldMaterialOptions {
  /** For ctx.instances(). */
  inst?: boolean;
  /** GLSL declarations for both stages (your uniforms, helper functions). */
  head?: string;
  /** GLSL at the end of the vertex shader: change wp, n, col, ax. */
  vert?: string;
  /** GLSL before lighting: change base, N, emit, ao. */
  surface?: string;
  /** GLSL before output: change c, inkAmt, or discard. */
  frag?: string;
  uniforms?: Record<string, IUniform>;
  double?: boolean;
  defines?: Record<string, string | number>;
}

const VERT_KEYS = ['uTime', 'uWind', 'uSun', 'uEye', 'uFwd', 'uRev', 'uRevX', 'uShS', 'uShD'] as const;
const vert = (o: WorldMaterialOptions) => GLOBALS + WORLD_VERT.replace('//#HEAD', () => o.head ?? '').replace('//#VERT', () => o.vert ?? '');
const defs = (o: WorldMaterialOptions) => ({ ...o.defines, ...(o.inst ? { INST: 1 } : {}) });

export function worldMaterial(o: WorldMaterialOptions = {}): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3, defines: defs(o), uniforms: { ...U, ...o.uniforms }, vertexShader: vert(o),
    fragmentShader: GLOBALS + WORLD_FRAG.replace('//#HEAD', () => o.head ?? '').replace('//#SURFACE', () => o.surface ?? '').replace('//#FRAG', () => o.frag ?? ''),
    side: o.double ? DoubleSide : FrontSide,
  });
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

/** A puppet's own pair of materials: same program as every other puppet, own joints. */
export function puppetMaterials(joints: Float32Array, o: { surface?: string; head?: string } = {}): [RawShaderMaterial, RawShaderMaterial] {
  const p = { defines: { PUPPET: 1, JOINTS: JOINTS_MAX }, uniforms: { uJ: { value: joints } } };
  return [worldMaterial({ ...o, ...p }), depthMaterial(p)];
}

/** The shared ones. Never dispose these. */
export const MAT = {
  world: worldMaterial(), inst: worldMaterial({ inst: true }), worldDepth: depthMaterial(), instDepth: depthMaterial({ inst: true }),
  /** Keeps the puppet programs alive when no puppet is around. */
  puppet: puppetMaterials(new Float32Array(JOINTS_MAX * 12)),
};
export const tmp = { v2: new Vector2(), v3: new Vector3() };
