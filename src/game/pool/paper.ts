/** The paper of the pool: a wet white sheet whose colour creeps in after it has unfolded. One program for every thing; each has its own numbers. */
import { GLSL3, RawShaderMaterial, Vector4, type IUniform } from 'three';
import { WORLD_FRAG, WORLD_VERT } from '../../core/look';
import { JOINTS_MAX, U } from '../../core/materials';
import { rgb, type Col } from '../../kit/geo';

export type Print = 'none' | 'dots' | 'waves' | 'stripes' | 'checks' | 'rings' | 'grain' | 'scales';
const PRINT: Record<Print, number> = { none: 0, dots: 1, waves: 2, stripes: 3, checks: 4, rings: 5, grain: 6, scales: 7 };
export interface PrintOpts { kind: Print; /** repeats per metre */ scale: number; color: Col; amount?: number; /** seen from the side (z, y) instead of the front (x, y) */ side?: boolean }

export interface PaperFx {
  /** x colour has crept in 0..1, y wet 0..1, z flash of bare paper 0..1, w shines by itself at night 0..1 */
  readonly uFx: { value: Vector4 };
  readonly uPat: { value: Vector4 };
  readonly uPatC: { value: readonly number[] };
}
export function paperFx(p?: PrintOpts): PaperFx {
  return { uFx: { value: new Vector4(1, 0, 0, 0.78) }, uPat: { value: p ? new Vector4(PRINT[p.kind], p.scale, p.amount ?? 0.8, p.side ? 1 : 0) : new Vector4(0, 1, 0, 0) }, uPatC: { value: rgb(p?.color ?? '#ffffff') } };
}

const HEAD_F = /* glsl */ `in vec3 vRest; uniform vec4 uFx; uniform vec4 uPat; uniform vec3 uPatC;
float printed(vec2 q) {
  int k = int(uPat.x + .5); q *= uPat.y; vec2 px = fwidth(q) * .8; float a = max(px.x, px.y);
  if (k == 1) { q.x += .5 * mod(floor(q.y), 2.); float d = length(fract(q) - .5); return smoothstep(.27 + a, .27 - a, d); }
  if (k == 2 || k == 7) { q.y *= 2.; float row = floor(q.y), v = 0.; for (int j = 0; j < 2; j++) { float r = row - float(j); vec2 c = vec2(floor(q.x + .5 * mod(r, 2.)) + .5 - .5 * mod(r, 2.), r); float d = length(vec2(q.x - c.x, (q.y - c.y) * .5)); if (d < .55 && v == 0.) { float l = k == 7 ? smoothstep(.42 - a, .50, d) : abs(fract(d * 5.4) - .5) * 2.; v = k == 7 ? l + .001 : smoothstep(.55 - a * 5., .55 + a * 5., l) + .001; } } return v; }
  if (k == 3) return smoothstep(.5 - a, .5 + a, abs(fract(q.x) - .5) * 2.);
  if (k == 4) { vec2 f = step(.5, fract(q)); return abs(f.x - f.y); }
  if (k == 5) { float d = length(q); return smoothstep(.5 - a, .5 + a, abs(fract(d) - .5) * 2.); }
  if (k == 6) return smoothstep(.50, .70, texture(uPaperT, vec2(q.y * .06, q.x * .22)).a);
  return 0.;
}`;
const SURFACE = /* glsl */ `
  { vec3 b3 = vec3(uv, ao); ao = 1.; vec3 f3 = fwidth(b3), e3 = smoothstep(f3 * .6, f3 * 2.2, b3); float fold = 1. - min(e3.x, min(e3.y, e3.z)), rim = 1. - smoothstep(.0, .22, min(b3.x, min(b3.y, b3.z)));
    if (kind == 4) {
      vec3 base0 = C; float pr = uPat.x > .5 ? printed(uPat.w > .5 ? vRest.zy : vRest.xy) * uPat.z : 0.;
      C = mix(C, uPatC, pr); C *= 1. - .11 * rim; C = mix(C, mix(base0, vec3(1.), .55), fold * .55);     // pigment stands along the folds, the fold itself is worn white
      vec4 q4 = texture(uNoise, vRest.xy * 1.7 + vRest.z * .9); C *= .93 + .14 * q4.r;
      float cr = uFx.x * 1.9 - .15 - length(vRest * vec3(1., .8, 1.)) * 1.1 - (q4.g - .5) * .5, so = smoothstep(-.03, .05, cr), edge2 = so * (1. - smoothstep(.05, .20, cr)) * step(uFx.x, .999);
      if (uFx.x > .999) so = 1.;
      C = mix(vec3(.975, .965, .93) * (1. - .06 * rim), C * (1. - .22 * edge2), so);
      C = mix(C, C * vec3(.80, .84, .90), uFx.y * .55);
    }
    C = mix(C, vec3(1.), uFx.z);
    if (uNight.x > 0.) { vec3 li = uAmb * (1. + .55 * max(N.z, 0.)) + uKey * max(dot(N, uSun), 0.); C *= mix(vec3(1.), 1. / max(li, vec3(.05)), uFx.w * uNight.x * .92); }
  }`;
/** The night in WORLD_FRAG brightens kind 4 by half again; the numbers above are meant to be seen as written. */
const FRAG = /* glsl */ `if (kind == 4) C /= 1. + .5 * uNight.x; line = max(line, (kind == 4 ? .78 : .5) * (.70 + .55 * nf.r) * step(3.5, vAux.x) * (1. - fog));`;

// made once: the renderer finds the program again by these very strings
const VS = WORLD_VERT.replace('//#HEAD', 'out vec3 vRest;').replace('//#VERT', 'vRest = position;');
const FS = WORLD_FRAG.replace('//#HEAD', () => HEAD_F).replace('//#SURFACE', () => SURFACE).replace('//#FRAG', () => FRAG);

export function paperMaterial(joints: Float32Array, fx: PaperFx): RawShaderMaterial {
  return new RawShaderMaterial({
    name: 'pool paper', glslVersion: GLSL3, defines: { PUPPET: 1, JOINTS: JOINTS_MAX }, uniforms: { ...U, uJ: { value: joints }, ...(fx as unknown as Record<string, IUniform>) },
    vertexShader: VS, fragmentShader: FS,
  });
}
