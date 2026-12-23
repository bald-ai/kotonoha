/**
 * The materials of the world. There are only three programs for everything solid (plain, instanced, puppet), so the GPU
 * hardly ever switches and nothing compiles in the middle of play. Special surfaces extend them:
 *
 *   const mirror = worldMaterial({
 *     uniforms: { uOpen: { value: 0 } },
 *     head: 'uniform float uOpen;',
 *     surface: 'base = mix(base, vec3(1., .9, .6), uOpen); emit = uOpen;',   // before lighting: base, N, uv, wp, ao, kind, emit
 *     frag: 'if (nA.g < uOpen) discard;',                                    // before output: c, emit, inkAmt, k (0 blank .. 1 named)
 *     vert: 'wp.y += sin(uTime + wp.x) * .1;',                               // after wind and wave: wp, n, col, ax
 *   });
 * Make them once in build(), not per frame, and prefer a `kind` over a new material whenever that will do.
 */
import { DoubleSide, FrontSide, GLSL3, Matrix4, RawShaderMaterial, Vector2, Vector3, Vector4, type IUniform, type Texture } from 'three';
import { DEPTH_FRAG, GLOBALS, WORLD_FRAG, WORLD_VERT } from './look';

export const JOINTS_MAX = 32;   // joints per puppet
export const PUPPETS_MAX = 32;  // puppets alive at once

/** Uniforms shared by reference between all world materials. */
export const U = {
  uTime: { value: 0 },
  uWind: { value: new Vector4(1, 0.3, 0, 0) },
  uSun: { value: new Vector3(0, 1, 0) },
  uEye: { value: new Vector3() },
  uFwd: { value: new Vector3(0, 0, -1) },
  uRev: { value: new Float32Array(256) },
  uRevX: { value: new Float32Array(256) },
  uJoints: { value: null as Texture | null },
  uShS: { value: new Matrix4() },
  uShD: { value: new Matrix4() },
  uShadowS: { value: null as Texture | null },
  uShadowD: { value: null as Texture | null },
  uNoise: { value: null as Texture | null },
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
  /** For Puppet. */
  puppet?: boolean;
  /** GLSL declarations for both stages (your uniforms, helper functions). */
  head?: string;
  /** GLSL at the end of the vertex shader: change wp, n, col, ax. */
  vert?: string;
  /** GLSL before lighting: change base, N, emit, ao. */
  surface?: string;
  /** GLSL before output: change c, emit, inkAmt, or discard. */
  frag?: string;
  uniforms?: Record<string, IUniform>;
  double?: boolean;
  defines?: Record<string, string | number>;
}

const VERT_KEYS = ['uTime', 'uWind', 'uSun', 'uEye', 'uFwd', 'uRev', 'uRevX', 'uJoints', 'uShS', 'uShD'] as const;

export function worldMaterial(o: WorldMaterialOptions = {}): RawShaderMaterial {
  const defines: Record<string, string | number> = { ...o.defines };
  if (o.inst) defines.INST = 1;
  if (o.puppet) defines.PUPPET = 1;
  return new RawShaderMaterial({
    glslVersion: GLSL3, defines,
    uniforms: { ...U, ...o.uniforms },
    vertexShader: GLOBALS + WORLD_VERT.replace('//#HEAD', o.head ?? '').replace('//#VERT', o.vert ?? ''),
    fragmentShader: GLOBALS + WORLD_FRAG.replace('//#HEAD', o.head ?? '').replace('//#SURFACE', o.surface ?? '').replace('//#FRAG', o.frag ?? ''),
    side: o.double ? DoubleSide : FrontSide,
  });
}

/** Same vertex work, no colour: used to draw shadow maps. */
export function depthMaterial(o: WorldMaterialOptions = {}): RawShaderMaterial {
  const defines: Record<string, string | number> = { ...o.defines };
  if (o.inst) defines.INST = 1;
  if (o.puppet) defines.PUPPET = 1;
  const uniforms: Record<string, IUniform> = { ...o.uniforms };
  for (const k of VERT_KEYS) uniforms[k] = U[k];
  return new RawShaderMaterial({
    glslVersion: GLSL3, defines, uniforms,
    vertexShader: GLOBALS + WORLD_VERT.replace('//#HEAD', o.head ?? '').replace('//#VERT', o.vert ?? ''),
    fragmentShader: DEPTH_FRAG, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3,
  });
}

/** The shared ones. Never dispose these. */
export const MAT = {
  world: worldMaterial(), inst: worldMaterial({ inst: true }), puppet: worldMaterial({ puppet: true }),
  worldDepth: depthMaterial(), instDepth: depthMaterial({ inst: true }), puppetDepth: depthMaterial({ puppet: true }),
};

export const tmp = { v2: new Vector2(), v3: new Vector3(), v4: new Vector4(), m4: new Matrix4() };
