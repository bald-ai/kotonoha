/**
 * The face of an Echo Pool: a dark round bowl of water that answers. The Cup and the Moon Pool are the same drawing in two sizes.
 *
 *   const w = new PoolWater(ctx, { at: [1.5, -1.7, -1], r: 6.4, word: ctx.ch('て'), moon: [0.3, -0.2, 0.16] });
 *   w.ring(x, z, 1);                    // a ring runs out from a point of the water (world coordinates), 0..1.5 = how hard
 *   w.glow = 1; w.glowAt(x, z, 2);      // light from below, somebody is coming up. Set the goal, it gets there by itself
 *   w.stir = 1;                         // the whirl wakes up and turns
 *   w.rain = 1;                         // small rings everywhere
 *
 * Un-named it is the one dark thing in a white picture, with bare paper where the rings are; named it is night blue with the moon in it.
 * Everything moves in the shader; the CPU writes a few numbers.
 */
import { Vector4, type Mesh, type RawShaderMaterial } from 'three';
import { damp } from '../../core/ease';
import { U, worldMaterial } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { rgb, TAU, type Col, type V3 } from '../../kit/geo';
import { OWN_HEAD, ownEnd } from './night';

const RINGS = 10;
export interface PoolWaterOpts {
  at: V3; r: number;
  /** Outline of the water, if it is not a circle: radius for an angle (0 = +x, counter-clockwise seen from above). */
  edge?: (a: number) => number;
  word?: number;
  deep?: Col; pale?: Col;
  /** Reflection of the moon: place and radius in units of r. */
  moon?: V3;
}

const HEAD = OWN_HEAD + /* glsl */ `
uniform vec4 uPool;            // x, z, radius, stir phase
uniform vec4 uRings[${RINGS}]; // x, z, start time, strength
uniform vec4 uLit;             // x, z, radius, strength of the light from below
uniform vec4 uMoonIn;          // x, z, radius (world), strength
uniform vec4 uFeel;            // stir, rain, awake, love
uniform vec4 uWrist;           // x, z, radius, strength of the foam round something that stands in the water
uniform vec3 uDeepC; uniform vec3 uPaleC; uniform vec3 uLitC;
`;
const FRAG = /* glsl */ `
  float foam = 0., mo = 0., lg_ = 0.;
  {
    vec2 p = (W.xz - uPool.xy) / uPool.z; float r = length(p), a = atan(p.y, p.x), R = uPool.z, px = fwidth(p.x) + fwidth(p.y) * .35;
    vec4 n1 = texture(uNoise, W.xz / R * .19 + vec2(uTime * .006, uTime * .004)), n2 = texture(uNoise, vec2(p.x * .33, p.y * 1.05) + vec2(uTime * .010, 0.));
    float dep2 = smoothstep(1.05, .10, r + (n1.r - .5) * .55);                                  // 0 at the edge .. 1 over the deep
    float dark = 0.;
    // the whirl: strokes of a brush that follow a spiral, almost still while it sleeps
    float s = a * .47746 + log(max(r, .02)) * 1.55 + uPool.w + (n1.g - .5) * .30, q = abs(fract(s) - .5) * 2., wd = mix(.05, .16, uFeel.x) * smoothstep(.02, .25, r) * smoothstep(1.02, .85, r);
    float br = smoothstep(.42, .62, texture(uNoise, vec2(floor(s) * .37 + r * .33 - uTime * .01, a * .12)).g);
    float whirl = smoothstep(wd + px * 2.4 / max(r, .15), wd, q) * br * mix(.30, .95, uFeel.x);
    foam = max(foam, whirl); dark = max(dark, smoothstep(wd * 3.2, wd, q) * br * .25);
    // glints: level dabs, like a carver cuts still water
    vec2 g = vec2(p.x * 2.3 + (n1.r - .5) * .6, p.y * 13. + (n1.b - .5) * 1.2); float gi = floor(g.y), gh = fract(sin(gi * 71.3) * 437.5), gb = smoothstep(.62, 1., sin(g.x * (1.1 + gh) + gh * 40. + uTime * .22)) * .26;
    foam = max(foam, smoothstep(gb + fwidth(g.y), gb, abs(fract(g.y) - .5)) * step(.01, gb) * .50 * smoothstep(1., .9, r) * (1. - .6 * uFeel.x));
    // rings
    for (int i = 0; i < ${RINGS}; i++) {
      vec4 d = uRings[i]; float age = uTime - d.z; if (d.w <= 0. || age > 5. || age < 0.) continue;
      float rr = distance(W.xz, d.xy) / R, k = d.w * exp(-age * 1.05), v = (.12 + .50 * sqrt(age + .02)) ;
      for (int j = 0; j < 3; j++) { float Q = v - float(j) * .085 * (1. + age * .5); if (Q < .015) continue; float w = (.012 + .010 * float(j == 0)) * (.6 + .8 * n1.g) * (1.2 - .15 * age), l = abs(rr - Q - (n2.r - .5) * .020);
        foam = max(foam, k * smoothstep(w + px * 1.5, w * .5, l) * (1. - float(j) * .26)); dark = max(dark, k * .8 * smoothstep(w * 4., w, abs(rr - Q + w * 2.6))); }
    }
    // rain: every cell has its own drop
    if (uFeel.y > .01) { vec2 c = W.xz * (2.0 / sqrt(R)) , ic = floor(c), fc = fract(c) - .5; for (int j = 0; j < 2; j++) { vec2 o = ic + float(j) * 17.3; float h = fract(sin(dot(o, vec2(12.99, 78.23))) * 437.5), h2 = fract(h * 57.3), t2 = fract(uTime * (.75 + .5 * h) + h2); vec2 e = fc - (vec2(h, h2) - .5) * .55; float l = abs(length(e) - t2 * .42); foam = max(foam, uFeel.y * step(h2, .75) * (1. - t2) * .85 * smoothstep(.035 + px * R, .012, l)); } }
    // a collar of foam round whatever stands in the water, scalloped like a wave's edge
    if (uWrist.w > .01) { vec2 q3 = (W.xz - uWrist.xy) / uWrist.z; float l = length(q3), a3 = atan(q3.y, q3.x), sc = 1.26 + .17 * abs(sin(a3 * 4.5 + uTime * .9)) + .10 * (n2.r - .5); foam = max(foam, uWrist.w * max(smoothstep(sc + px * 3., sc - px * 3., l), .8 * smoothstep(.05 + px * 3., .02, abs(l - sc - .16 - .06 * sin(uTime * 2. + a3 * 3.))))); }
    // the wet edge
    foam = max(foam, .75 * smoothstep(.030 + px, .008, abs(r - .965 + (n1.r - .5) * .05)) * smoothstep(.35, .6, n1.g + .1));
    // the moon lies in it, cut into slices by the ripples
    if (uMoonIn.w > 0.) { float sl = floor(W.z / uMoonIn.z * 7. + (n2.g - .5)), sh2 = (texture(uNoise, vec2(sl * .173, uTime * .035)).r - .5) * (.55 + .9 * uFeel.x), m2 = length(vec2((W.x - uMoonIn.x) / uMoonIn.z + sh2 * (.4 + abs(W.z - uMoonIn.y) / uMoonIn.z), (W.z - uMoonIn.y) / uMoonIn.z * 1.0));
      mo = smoothstep(1.03, .97, m2) * uMoonIn.w * (1. - .85 * dark); }
    // light from below
    vec2 lp = (W.xz - uLit.xy) / uLit.z; float ld = length(lp), lg = uLit.w * exp(-ld * ld * 1.6), rays = smoothstep(.45, .85, texture(uNoise, vec2(atan(lp.y, lp.x) * .8, ld * .22 - uTime * .22)).g);
    lg *= .72 + .55 * rays * smoothstep(1.7, .3, ld);
    lg_ = lg; float nt2 = uNight.x, sh3 = mix(.72, 1., sh);
    vec3 deepC = mix(uDeepC, vec3(.86, .42, .55), uFeel.w * .75), paleC = mix(uPaleC, vec3(.98, .72, .78), uFeel.w * .75);
    C = mix(paleC, deepC, dep2) * sh3 * (1. + .30 * (n2.r - .5)); C = mix(C, C * .55, dark);
    C = mix(C, mix(vec3(.88, .95, 1.), vec3(.66, .80, .95), nt2), foam);
    C = mix(C, vec3(1., .975, .89), mo * (1. - foam * .3)); C = mix(C, uLitC, clamp(lg, 0., 1.) * .92); ownC = C;
    tone = mix(.66, .93, dep2) * (1. + .12 * (n2.r - .5)); tone = mix(tone, .98, dark * .7); tone *= 1. - max(max(foam, mo * .97), clamp(lg, 0., 1.) * .95);
    line = 0.;
  }` + ownEnd('max(.30, max(max(foam, mo), clamp(lg_, 0., 1.)))');

export class PoolWater {
  readonly mesh: Mesh;
  private readonly u: { uPool: { value: Vector4 }; uRings: { value: Float32Array }; uLit: { value: Vector4 }; uMoonIn: { value: Vector4 }; uFeel: { value: Vector4 }; uWrist: { value: Vector4 }; uDeepC: { value: readonly number[] }; uPaleC: { value: readonly number[] }; uLitC: { value: number[] } };
  private next = 0;
  /** Goals. The water follows them softly. */
  glow = 0; stir = 0; rain = 0; love = 0;
  readonly at: V3; readonly r: number;
  constructor(ctx: SceneCtx, o: PoolWaterOpts) {
    this.at = o.at; this.r = o.r;
    const [x, y, z] = o.at, m = o.moon;
    this.u = {
      uPool: { value: new Vector4(x, z, o.r, 0) }, uRings: { value: new Float32Array(RINGS * 4) }, uLit: { value: new Vector4(x, z, o.r * 0.35, 0) },
      uMoonIn: { value: m ? new Vector4(x + m[0] * o.r, z + m[1] * o.r, m[2] * o.r, 1) : new Vector4(0, 0, 1, 0) }, uFeel: { value: new Vector4() }, uWrist: { value: new Vector4(x, z, 1, 0) },
      uDeepC: { value: rgb(o.deep ?? '#16255a') }, uPaleC: { value: rgb(o.pale ?? '#3b69a8') }, uLitC: { value: [...rgb('#cfeaf2')] },
    };
    const g = ctx.geo(7), n = 48, rows = 6, edge = o.edge ?? (() => 1);
    g.sheet(n, rows, (u, v) => { const a = u * TAU, k = 0.0001 + (1 - v) * 0.9999, e = o.r * edge(a) * k; return [x + Math.cos(a) * e, y, z - Math.sin(a) * e]; }, { closedU: true, kind: 'matte', color: '#1d2f66', word: o.word ?? 0, line: 'thin' });
    const mat: RawShaderMaterial = ctx.own(worldMaterial({ uniforms: this.u, head: HEAD, frag: FRAG }));
    this.mesh = ctx.add(g, { shadow: false, material: mat });
    ctx.onUpdate((dt) => this.update(dt));
  }
  /** A ring runs out from here. */
  ring(x: number, z: number, strength = 1): void { const d = this.u.uRings.value, i = this.next * 4; d[i] = x; d[i + 1] = z; d[i + 2] = U.uTime.value; d[i + 3] = strength; this.next = (this.next + 1) % RINGS; }
  /** Where the light from below stands, and how wide it is (metres). */
  glowAt(x: number, z: number, radius: number, color?: Col): void { const l = this.u.uLit.value; l.x = x; l.y = z; l.z = radius; if (color !== undefined) { const c = rgb(color), v = this.u.uLitC.value; v[0] = c[0]; v[1] = c[1]; v[2] = c[2]; } }
  /** Foam round something that stands in the water: a wrist, a big cat. */
  collar(x: number, z: number, r: number, k: number): void { this.u.uWrist.value.set(x, z, r, k); }
  get inside(): (x: number, z: number) => boolean { return (x, z) => Math.hypot(x - this.at[0], z - this.at[2]) < this.r * 0.98; }
  private update(dt: number): void {
    const f = this.u.uFeel.value, l = this.u.uLit.value;
    f.x = damp(f.x, this.stir, 2.6, dt); f.y = damp(f.y, this.rain, 1.5, dt); f.w = damp(f.w, this.love, 1.6, dt); l.w = damp(l.w, this.glow, this.glow > l.w ? 3.2 : 2.2, dt);
    const p = this.u.uPool.value; p.w = (p.w + dt * (0.012 + f.x * 0.55)) % 64;
  }
}
