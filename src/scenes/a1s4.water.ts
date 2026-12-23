/**
 * I-4, the water: it shoots out of the wall, falls down two terraces and fills the four squares of the field, one after another. Then it lies still, and
 * every square is a piece of evening sky. Who is on it or beside it stands in it upside down.
 *
 * How the mirror works. The surface is a flat mesh whose colour is a painted sky, read along the reflected ray: horizon pink, zenith pale green, clouds on a
 * plane far above. Mirrored people are their own meshes once more, turned over at the surface; each of their pixels takes the depth of the point of the surface
 * it is seen through, so everything that hides the water hides them, too.
 */
import { DoubleSide, Mesh, type RawShaderMaterial } from 'three';
import type { SceneCtx } from '../core/scene';
import { JOINTS_MAX, worldMaterial } from '../core/materials';
import type { Puppet } from '../core/puppet';
import { PIGMENT } from '../core/look-palette';
import { Geo, curve, lerp, noise2, type V2, type V3 } from '../kit/geo';
import type { Words } from './a1s4.land';
import { CROSS, HER, POND, Y, rim, stroke } from './a1s4.plan';

/** The four squares: right far, right near, left far, left near. That is also the order in which they fill. */
const ENTRY: readonly V2[] = [[6.0, -6.6], [3.2, -4.4], [0.2, -6.9], [-2.4, -4.2]];
/** Where the level line of the cross runs: z on it for a given x. */
export const lineAt = (x: number): number => -4.25 - (x + 4.82) * 0.0883;
/** True while a point of the surface lies inside the field. */
const INSIDE = /* glsl */ `
bool inField(vec2 p) { return p.x > -5.15 + (p.y + 8.0) * .165 && p.x < 6.72 - (p.y + 8.2) * .175 && p.y > -7.72 - (p.x + 5.) * .080 && p.y < -1.05 - (p.x + 4.6) * .083; }`;

/** The evening above the valley, as it lies in the water. R = the reflected ray (up), P = where on the surface. */
const SKY = /* glsl */ `
float cloudAt(vec2 q) { float a = textureLod(uNoise, q * vec2(.21, .56) + vec2(uTime * .0012, .31), 0.).r, b = textureLod(uNoise, q * vec2(.55, 1.30) + vec2(uTime * .0020, .07), 0.).g, c = textureLod(uNoise, q * vec2(1.7, 3.1) + .5, 0.).b; return a * .68 + b * .27 + c * .05; }
vec3 eveningSky(vec3 R, vec2 P) {
  float e = clamp(R.y, 0., 1.);
  // low down it is apricot, then rose, then for a moment the green that nobody believes when it is painted
  vec3 c = mix(vec3(1., .70, .44), vec3(.985, .60, .58), smoothstep(.16, .30, e)); c = mix(c, vec3(.99, .74, .66), smoothstep(.30, .38, e)); c = mix(c, vec3(.86, .89, .74), smoothstep(.37, .45, e)); c = mix(c, vec3(.58, .81, .78), smoothstep(.45, .60, e)); c = mix(c, vec3(.42, .68, .76), smoothstep(.62, .95, e));
  vec2 q = P * vec2(.055, .10) + R.xz / max(e, .16) * vec2(.9, 1.3); float k = cloudAt(q), up = cloudAt(q + vec2(.10, -.34));
  float body = smoothstep(.535, .550, k), lit = clamp((k - up) * 9. + .55, 0., 1.), rim = smoothstep(.512, .535, k) * (1. - body);
  c = mix(c, c * vec3(.93, .74, .78), rim * .8); c = mix(c, mix(vec3(.93, .58, .62), vec3(1., .95, .86), smoothstep(.30, .62, lit)), body * .94);
  vec3 S = normalize(vec3(-.40, .36, -.87)); float s = max(dot(normalize(R), S), 0.); c = mix(c, vec3(1., .92, .66), clamp(pow(s, 30.) * .50 + smoothstep(.9925, .9945, s), 0., 1.));
  return c;
}`;

export class Water {
  readonly surface: Mesh;
  /** Four times: where it comes in (x, z), how far it has spread, how high it stands (0..1). */
  private readonly fill = new Float32Array(16);
  /** Height of the surface. */
  private readonly level = { value: Y.water };
  /** The two falls and what runs between them: metres of the way that are wet, from and to. */
  private readonly run = { value: new Float32Array([0, 0]) };
  readonly falls: Mesh;
  /** Metres from the hole in the wall to the field. */
  length = 1;
  /** Where the stone was: next to his ear. */
  static readonly HOLE: V3 = (() => { const p = rim(HER.deg - 9.5, POND.r + 0.06); return [p[0], Y.ledge + 1.42, p[1]] as const; })();
  private readonly twins: { mesh: Mesh; of: { readonly visible: boolean } }[] = [];

  constructor(readonly ctx: SceneCtx, readonly w: Words) {
    ENTRY.forEach(([x, z], i) => this.fill.set([x, z, 0, 0], i * 4));
    // ── the surface, a patch between the middle lines of the banks
    const g = ctx.geo(51), B = stroke(5, 30), to = (l: readonly V2[], e: V2): V2[] => [...l.filter((p) => p[1] < e[1] - 0.1), e], L = to(stroke(1, 40), B[0]), top = stroke(2, 60), k = top.findIndex((p, i) => i > 20 && p[1] > top[i - 1][1] + 0.05), T = top.slice(0, k), R = to(top.slice(k), B[B.length - 1]), at = (l: readonly V2[], t: number): V2 => { const f = Math.min(0.9999, Math.max(0, t)) * (l.length - 1), i = Math.floor(f); return [lerp(l[i][0], l[i + 1][0], f - i), lerp(l[i][1], l[i + 1][1], f - i)]; }, c = [at(T, 0), at(T, 1), at(B, 0), at(B, 1)];
    g.sheet(28, 18, (u, v2) => { const v = 1 - v2, t = at(T, u), b = at(B, u), l = at(L, v), r = at(R, v), f = (j: 0 | 1): number => (1 - v) * t[j] + v * b[j] + (1 - u) * l[j] + u * r[j] - ((1 - u) * (1 - v) * c[0][j] + u * (1 - v) * c[1][j] + (1 - u) * v * c[2][j] + u * v * c[3][j]); return [f(0), 0, f(1)]; }, { kind: 'matte', color: '#f3b9a8', word: w.field, line: 'thin' });
    const o = {
      head: `uniform vec4 uFill[4]; uniform float uLevel;\nint cellOf(vec2 p) { return (p.x > ${CROSS[0].toFixed(2)} ? 0 : 2) + (p.y > -4.25 - (p.x + 4.82) * .0883 ? 1 : 0); }`, uniforms: { uFill: { value: this.fill }, uLevel: this.level },
      vert: `{ vec4 q = uFill[cellOf(wp.xz)]; float d = q.z - distance(wp.xz, q.xy); wp.y = mix(${(Y.mud + 0.03).toFixed(3)}, uLevel, smoothstep(-.2, 1.6, d) * q.w) ; }`,
      surface: /* glsl */ `
      vec4 q4 = uFill[cellOf(W.xz)]; float front = q4.z - distance(W.xz, q4.xy) + (textureLod(uNoise, W.xz * .16, 0.).r - .5) * 1.3 + (nf.g - .5) * .3; if (front < 0.) discard;
      { vec3 V = normalize(W - uEye), R = vec3(V.x, -V.y, V.z); vec2 n1 = textureLod(uNoise, W.xz * vec2(.16, .30) + vec2(uTime * .012, -uTime * .008), 0.).rg - .5; float calm = smoothstep(0., 3.5, front) ;
        R.xz += n1 * mix(.34, .030, calm); R.y += n1.x * mix(.20, .012, calm);
        C = eveningSky(normalize(R), W.xz);
        // the far bank stands on its head in it
        float bk = W.z + 7.86 + (W.x + 5.) * .080 - .30 + (n1.x + n1.y) * .22; C = mix(C, vec3(.47, .44, .33), smoothstep(.62, .50, bk) * .72);
        // fine rings where it is still busy, foam on its front
        float foam = smoothstep(.42, .05, front) * (1. - calm) + .5 * smoothstep(.62, .70, textureLod(uNoise, W.xz * .55 + uTime * .05, 0.).g) * (1. - calm); C = mix(C, vec3(1., .985, .95), clamp(foam, 0., 1.));
        C /= max(uKey, vec3(.35)); N = vec3(0., 1., 0.); ao = 1.; }`,
      frag: 'tone = .02 + .10 * smoothstep(.55, .0, front); shadeOf = 0.; line *= .6; fog = 0.;',
    };
    const m = ctx.own(worldMaterial({ ...o, head: o.head, surface: o.surface })); m.fragmentShader = m.fragmentShader.replace('float luma(vec3 c)', `${SKY}\nfloat luma(vec3 c)`);
    this.surface = ctx.prop(g, { shadow: false, material: m }); this.surface.frustumCulled = false; this.surface.visible = false;
    this.falls = this.waterway(ctx, w);
  }

  // ───────────────────────────────────────── the way down

  private waterway(ctx: SceneCtx, w: Words): Mesh {
    const g = ctx.geo(52), H = Water.HOLE, a = ((HER.deg - 9.5) * Math.PI) / 180, dx = Math.cos(a), dz = Math.sin(a), out = (d: number, y: number): V3 => [H[0] + dx * d, y, H[2] + dz * d];
    // out of the wall in a bow, over the ledge, onto the terrace · past the tub · over the edge, onto the bank and in
    const p1: V3[] = [out(-0.1, H[1]), out(0.5, H[1] + 0.02), out(1.15, H[1] - 0.42), out(1.75, H[1] - 1.35), out(2.15, H[1] - 2.5), out(2.35, Y.low + 0.10)], foot = p1[p1.length - 1];
    const lip: V3 = [8.02, Y.low + 0.05, -7.55], p2: V3[] = [foot, [lerp(foot[0], lip[0], 0.45), Y.low + 0.07, lerp(foot[2], lip[2], 0.5) - 0.12], lip], p3: V3[] = [lip, [7.55, Y.low - 0.35, -7.36], [7.22, 1.35, -7.22], [7.02, Y.bank + 0.10, -7.12], [6.55, Y.bank + 0.04, -6.98], [6.05, Y.water + 0.03, -6.8]];
    let s0 = 0; const way = (pts: readonly V3[], n: number, r: (t: number) => number, flat: number): void => {
      const c = curve(pts, n), seg = g.tube(c, (t) => r(t), { sides: 7, kind: 'matte', color: PIGMENT.azuritePale, word: w.field, line: 'thin' }); let L = 0; for (let i = 1; i < c.length; i++) L += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1], c[i][2] - c[i - 1][2]);
      if (flat < 1) seg.warp((p) => { const y = Y.low + 0.06; p[1] = y + (p[1] - y) * flat; }); const uv = g.uvs; for (let v = seg.v0; v < seg.v1; v++) uv[v * 2] += s0; s0 += L;
    };
    way(p1, 16, (t) => 0.11 + 0.17 * t + 0.03 * noise2(t * 9, 1), 1); way(p2, 8, (t) => 0.42 + 0.10 * Math.sin(t * 5), 0.16); way(p3, 16, (t) => 0.30 + 0.10 * t + 0.04 * noise2(t * 8, 5), 1);
    this.length = s0;
    const m = ctx.prop(g, { shadow: false, material: ctx.own(worldMaterial({ head: 'uniform vec2 uRun;', uniforms: { uRun: this.run }, vert: 'n = normalize(n + vec3(0., .4, .2));', surface: /* glsl */ `if (vUv.x > uRun.y + (nf.g - .5) * .7 || vUv.x < uRun.x + (nf.r - .5) * .7) discard;
      { float al = vUv.x - uTime * 3.2, k = textureLod(uNoise, vec2(al * .050, vUv.y * .80), 0.).r * .62 + textureLod(uNoise, vec2(al * .11 + .3, vUv.y * 2.1), 0.).g * .38, head = smoothstep(.9, .0, uRun.y - vUv.x);
        C = mix(vec3(.40, .66, .80), vec3(.70, .86, .92), smoothstep(.40, .50, k)); C = mix(C, vec3(1.), max(smoothstep(.505, .535, k), head)); C /= max(uKey, vec3(.35)); ao = 1.; }`, frag: 'shadeOf = .06; tone *= .4;' })) });
    m.frustumCulled = false; m.visible = false; return m;
  }
  /** From where to where the way down is wet, in metres from the hole. */
  wet(from: number, to: number): void { this.run.value[0] = from; this.run.value[1] = to; this.falls.visible = to > from + 0.01; }

  // ───────────────────────────────────────── the field

  /** Square n (0..3) is k full. */
  square(n: number, k: number): void { this.fill[n * 4 + 2] = k <= 0 ? 0 : 0.2 + 8.2 * k; this.fill[n * 4 + 3] = Math.min(1, 0.35 + k); if (k > 0) this.surface.visible = true; }
  full(): void { for (let i = 0; i < 4; i++) this.square(i, 1); }

  // ───────────────────────────────────────── who stands in it upside down

  private twinMaterial(more: { defines?: Record<string, number>; uniforms?: Record<string, { value: unknown }> }): RawShaderMaterial {
    const m = worldMaterial({
      ...(more.defines ? { defines: more.defines } : {}), double: true,
      head: `uniform float uLevel;${INSIDE}`, uniforms: { uLevel: this.level, ...(more.uniforms as Record<string, { value: number }>) },
      vert: 'wp.y = 2. * uLevel - wp.y; n.y = -n.y; wp.x += .035 * sin(wp.y * 7. + uTime * 1.6) * smoothstep(0., .8, uLevel - wp.y); vZ = vec2(.5 - .5 * projectionMatrix[2][2], .5 * projectionMatrix[3][2]);',
      frag: `{ float t2 = (uLevel - uEye.y) / min(W.y - uEye.y, -.001); vec3 S = uEye + (W - uEye) * t2; if (W.y > uLevel || !inField(S.xz)) discard; gl_FragDepth = vZ.x + vZ.y / (dep * t2) - 3.4e-4 + 1.0e-4 * min(dep * (1. - t2), 3.); /* on the surface, and still in order among themselves */
        C = mix(C, vec3(1., .74, .68), .30 + .28 * smoothstep(.2, 1.7, uLevel - W.y)); tone *= .35; shadeOf = .16; line *= .40; }`,
    });
    m.vertexShader = m.vertexShader.replace('out vec2 vUv;', 'out vec2 vUv; flat out vec2 vZ;'); m.fragmentShader = m.fragmentShader.replace('in vec2 vUv;', 'in vec2 vUv; flat in vec2 vZ;');
    return this.ctx.own(m);
  }
  private twin(geometry: Mesh['geometry'], material: RawShaderMaterial, of: { readonly visible: boolean }): Mesh { const m = new Mesh(geometry, material); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.visible = false; this.ctx.scene.add(m); this.twins.push({ mesh: m, of }); return m; }
  /** Somebody who will stand in the mirror. */
  person(p: Puppet): void { const uJ = (p.mesh.material as RawShaderMaterial).uniforms.uJ; this.twin(p.mesh.geometry, this.twinMaterial({ defines: { PUPPET: 1, JOINTS: JOINTS_MAX }, uniforms: { uJ } }), p); }
  /** A thing that will float on it. */
  thing(m: Mesh): void { this.twin(m.geometry, this.twinMaterial({}), m).matrixWorld = m.matrixWorld; }
  /** The mirror is only worth its work while there is water, and for those who are near it. */
  mirror(on: boolean): void { this.on = on; }
  private on = false;
  update(): void { for (let i = 0; i < this.twins.length; i++) { const t = this.twins[i], v = this.on && t.of.visible; if (t.mesh.visible !== v) t.mesh.visible = v; } }
}
void DoubleSide; void Geo;
