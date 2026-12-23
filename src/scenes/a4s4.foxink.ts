/**
 * The fox with the Letter on it. Same body, same joints, but its paper carries the real page: every facet shows the piece of writing that lies there.
 *   const w = writeOn(ctx, fox, ink);     w.outside = 1   the writing is on the outside (after the last word)
 *                                         w.through = 1   lines rise through the white from inside (when it has been given its name)
 */
import type { Mesh, RawShaderMaterial } from 'three';
import { JOINTS_MAX, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import type { Fox } from '../chars';
import type { LetterInk } from './a4s4.page';

const HEAD = /* glsl */ `uniform sampler2D tPage; uniform vec4 uPg2; uniform vec4 uOn;`;
/** uv of a facet = metres in its own plane, seen from outside: so nothing is ever mirrored. */
const SURFACE = /* glsl */ `
  if (kind == 4) {
    float id = floor(vAux.x + .5), k = floor(id * .25); vec2 q = uv / uPg2.z, off = vec2(fract(k * .371 + .13), fract(k * .619 + .37)) * vec2(uPg2.x - 9., uPg2.y - 6.) + vec2(3., 3.);
    float a = (fract(k * .273) - .5) * .5; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; vec2 pg = off + vec2(-q.x, -q.y); pg = vec2(mod(pg.x, uPg2.x), mod(pg.y, uPg2.y));
    vec2 pu = vec2(1. - pg.x / uPg2.x, 1. - pg.y / uPg2.y); vec2 gx = dFdx(q) / uPg2.xy, gy = dFdy(q) / uPg2.xy;
    vec4 ink4 = textureGrad(tPage, pu, gx * .8, gy * .8); float cov = smoothstep(.47, .53, ink4.b) * ink4.r, soft_ = smoothstep(.40, .60, textureGrad(tPage, pu, gx * 3., gy * 3.).b) * .5;
    float front = smoothstep(0., .22, uOn.x * 1.25 - (wp.y - uOn.z) * uOn.w + (nz.r - .5) * .2);
    C = mix(C, C * vec3(.60, .585, .62), soft_ * front * (1. - uOn.y)); C = mix(C, vec3(.10, .085, .115), min(1., cov * 1.25) * uOn.y * .92);
  }`;

export interface Written { /** 0..1 */ through: number; /** 0..1 */ outside: number; material: RawShaderMaterial }
/** frag = more light on it (the window has its own). */
export function writeOn(ctx: SceneCtx, fox: Fox, ink: LetterInk, sign = 0.030, frag = ''): Written {
  const mesh = fox.body.mesh as Mesh, uJ = (mesh.material as RawShaderMaterial).uniforms.uJ, on = { value: [0, 0, 0, 1.6] }, L = ink.layout;
  const material = worldMaterial({ defines: { PUPPET: 1, JOINTS: JOINTS_MAX }, uniforms: { uJ, ...ink.uniforms, uPg2: { value: [L.w, L.h, sign, 0] }, uOn: on }, head: HEAD, surface: SURFACE, frag });
  const old = mesh.material; mesh.material = material; ctx.own({ dispose() { mesh.material = old; material.dispose(); } });
  return { get through() { return on.value[0]; }, set through(v) { on.value[0] = v; on.value[2] = fox.pos.y; on.value[3] = 1.6 / fox.scale; }, get outside() { return on.value[1]; }, set outside(v) { on.value[1] = v; if (v > 0) on.value[0] = 1; on.value[2] = fox.pos.y - 9; }, material };
}
