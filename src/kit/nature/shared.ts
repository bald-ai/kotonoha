/** Bits of shader and plumbing that strokes, leaf cards and air share. */
import type { SceneCtx } from '../../core/scene';

const seen = new WeakSet<SceneCtx>();
/** Tells the line shaders how many pixels high the picture is. Call once per scene; it follows the dynamic resolution. */
export function view(ctx: SceneCtx): void {
  if (seen.has(ctx)) return;
  seen.add(ctx);
  const p = ctx.app.pipe, set = () => { view.height.value = p.size.y * p.use.y; };
  set(); ctx.onUpdate(set);
}
view.height = { value: 1080 };

/** float reveal(int channel, vec3 world): 0 = still ink, 1 = named. Follows the front of the flood. */
export const REVEAL_GLSL = /* glsl */ `
uniform vec4 uRev[64]; uniform vec4 uRevX[32];
float reveal(int ch, vec3 p) {
  vec4 r = uRev[ch], x = uRevX[ch >> 1]; float st = (ch & 1) == 0 ? x.x : x.z, soft = .9 + max(r.w, 0.) * .07;
  float k = smoothstep(0., 1., (r.w - distance(p, r.xyz)) / soft);
  if (st < 0.) k = 1. - k;
  return k * abs(st);
}`;

/** vec3 sway(vec3 world, float amount): the same wind the world shader uses. float air(vec3 world, float depth): how much fog and mist hide it. */
export const AIR_GLSL = /* glsl */ `
vec3 sway(vec3 p, float sw) {
  float along = dot(p.xz, uWind.xz), gust = .5 + .5 * sin(uWind.w * 1.1 - along * .35 + sin(uWind.w * .37 + p.x * .11) * 2.), lean = uWind.y * (.35 + .65 * gust);
  float fl = sin(uTime * 5.3 + dot(p, vec3(2.1, 1.3, 1.7))) * .35 + sin(uTime * 2.1 + dot(p, vec3(.9, .4, 1.1))) * .65;
  return vec3(uWind.x, 0., uWind.z) * sw * (lean * .55 + fl * .10 * (.3 + uWind.y)) + vec3(0., sw * fl * .05 * (.3 + uWind.y) - sw * lean * .10, 0.);
}
float air(vec3 p, float d) {
  float far = smoothstep(uAir.x, uAir.y, d - uLook) * uFog.a, mist = uAir.z * smoothstep(uAir.w, uAir.w - 2.5, p.y);
  return clamp(far + mist * .85, 0., 1.);
}`;
