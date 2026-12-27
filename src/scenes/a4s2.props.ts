/**
 * IV-2, small things with a job: the price tag (one for the whole place, because there is one 高い), loose word tiles, a mountain like a rice ball, the fish, the ducks,
 * three sparrows, snow crystals as big as umbrellas, a gust, and her scarf as it is seen from very far.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4, type IUniform, type Vector3 } from 'three';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { INK, PIGMENT as P } from '../core/look-palette';
import { TAU, curve, rng, type V2, type V3 } from '../kit/geo';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { lampMaterial, LGeo } from './a4s2.light';

/** Props made with the lamp's light. The geometry is local to the thing: origin = where it hangs or stands. */
export function lampProp(ctx: SceneCtx, g: LGeo, mat: ReturnType<typeof lampMaterial>): Mesh { const m = ctx.prop(g.bakeL(), { shadow: false, material: mat }); m.frustumCulled = false; return m; }

/** A slip of washi on an orange string with a tower of coins drawn on it. No writing: everybody understands. Hangs from the origin, 1 unit high. */
export function priceTag(): LGeo {
  const g = new LGeo(61);
  g.group(() => {
    g.tube(curve([[0, 0.42, 0], [0.05, 0.22, 0.01], [-0.02, 0.05, 0.01]], 8), 0.011, { sides: 5, color: P.persimmon, kind: 'cloth' }); g.tube(curve([[0, 0.42, 0], [-0.06, 0.24, 0.02], [-0.02, 0.05, 0.01]], 8), 0.011, { sides: 5, color: P.persimmon, kind: 'cloth' });
    const w = 0.33, h = 0.98, out: V2[] = [[-w * 0.55, 0.08], [w * 0.55, 0.08], [w, -0.08], [w, -h], [-w, -h], [-w, -0.08]];
    g.plate(out, 0.02, { color: '#fbf4e2', kind: 'paper', line: 'bold' }); g.extrude(Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * TAU) * 0.045, Math.sin((i / 12) * TAU) * 0.045] as const), 0.012, { color: P.persimmon, kind: 'matte' }).rotX(Math.PI / 2).move(-0.0, -0.02, 0.012);
    // the tower of coins, a little crooked: the more, the more
    for (let i = 0; i < 9; i++) { const y = -h + 0.13 + i * 0.073, x = 0.02 * Math.sin(i * 2.1) + 0.006 * i * (i > 5 ? 1.6 : 1); g.group(() => { g.sphere(1, { seg: 12, color: '#b98a34', kind: 'gold' }).scale(0.17, 0.034, 0.012).move(x, y - 0.018, 0.016); g.sphere(1, { seg: 12, color: '#f0c65a', kind: 'gold' }).scale(0.17, 0.034, 0.014).move(x, y, 0.018); g.sphere(1, { seg: 6, color: '#8a6424', kind: 'matte' }).scale(0.034, 0.010, 0.006).move(x, y, 0.033); }, { line: 'thin' }); }
    for (const [x, y] of [[-0.23, -0.86], [0.24, -0.84], [0.25, -0.74]] as const) g.sphere(1, { seg: 10, color: '#e3b653', kind: 'gold', line: 'thin' }).scale(0.055, 0.02, 0.010).move(x, y, 0.016);
  }, { word: 63 });
  return g;
}
/** A loose word: the same tile that sits in the stones, one unit = one letter. */
export function looseTile(kind: 'how2' | 'where' | 'thing'): LGeo {
  const g = new LGeo(62), n = kind === 'how2' ? 3 : 1, w = 0.62, h = n / 2 + 0.10, out: V2[] = kind === 'how2' ? [[-w * 0.62, -h], [w * 0.62, -h], [w, -h + w * 0.42], [w, h - w * 0.42], [w * 0.62, h], [-w * 0.62, h], [-w, h - w * 0.42], [-w, -h + w * 0.42]] : kind === 'where' ? [[-w * 0.94, h], [-w * 0.98, -h * 0.55], [0, -h * 1.16], [w * 0.98, -h * 0.55], [w * 0.94, h], [0, h * 0.86]] : Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * TAU) * w * 1.02, Math.sin((i / 14) * TAU) * w * 1.02] as const);
  g.plate(out, 0.12, { bevel: 0.04, color: '#f6ead0', kind: 'paper', word: 63, line: 'use' });
  return g;
}
/** 山は 小さい: a mountain with snow on it, as big as a rice ball. It is one, down to the sheet of nori. Origin = its foot, metres. */
export function riceProp(): LGeo {
  const g = new LGeo(63), out: V2[] = [], arc = (x: number, y: number, r: number, a0: number, a1: number): void => { for (let i = 0; i <= 7; i++) { const a = a0 + ((a1 - a0) * i) / 7; out.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } };
  arc(0.29, 0.12, 0.12, -Math.PI / 2, 0.50); arc(0, 0.53, 0.13, 0.50, Math.PI - 0.50); arc(-0.29, 0.12, 0.12, Math.PI - 0.50, Math.PI * 1.5);
  g.group(() => {
    g.plate(out, 0.34, { bevel: 0.075, color: '#fbf7ec', kind: 'paper', line: 'use' }).cuts(6, 'x').cuts(6, 'y').noise(0.012, 9, 3).tint((x, y) => (y < 0.33 + 0.05 * Math.sin(x * 31) + 0.03 * Math.sin(x * 13 + 1) ? '#3d689b' : undefined));
    g.plate([[-0.135, -0.004], [0.135, -0.004], [0.125, 0.235], [-0.125, 0.235]], 0.375, { bevel: 0.02, color: '#1f2b27', kind: 'cloth', line: 'normal' });
  }, { word: 63 });
  return g;
}
/** A carp, white with one patch of orange. Swims along +X. */
export function fishProp(): LGeo {
  const g = new LGeo(64);
  g.group(() => {
    g.sphere(1, { seg: 14, color: '#f6f1e6', kind: 'matte' }).scale(0.30, 0.085, 0.10).warp((p) => { const t = (p[0] + 0.3) / 0.6; p[1] *= 0.55 + 0.6 * Math.sin(Math.min(1, t * 1.15) * 2.6); p[2] *= 0.45 + 0.7 * Math.sin(Math.min(1, t * 1.15) * 2.6); }).tint((x, y, z) => (y > 0.02 && ((x + 0.02) / 0.10) ** 2 + (z / 0.08) ** 2 < 1 ? '#e8762c' : y > 0.01 && x > 0.17 && x < 0.23 ? '#e8762c' : x < -0.17 && x > -0.21 ? '#2b2328' : undefined));
    g.tri([-0.26, 0, 0], [-0.46, 0.10, 0.02], [-0.40, 0, 0], { double: true, color: '#f1e4cf', kind: 'cloth' }); g.tri([-0.26, 0, 0], [-0.40, 0, 0], [-0.46, -0.09, -0.02], { double: true, color: '#f1e4cf', kind: 'cloth' });
    for (const s of [1, -1]) { g.tri([0.10, -0.01, s * 0.07], [-0.04, -0.02, s * 0.20], [-0.02, -0.01, s * 0.06], { double: true, color: '#f1e4cf', kind: 'cloth' }); g.sphere(0.014, { seg: 6, color: INK.sumi, kind: 'ink' }).move(0.225, 0.022, s * 0.045); }
  }, { word: 63, line: 'normal' });
  return g;
}
/** Five ducks in a row, all of one opinion. They look along +X, metres. */
export function ducksProp(): LGeo {
  const g = new LGeo(65);
  for (let i = 0; i < 5; i++) { const x = -i * 0.34, z = 0.04 * Math.sin(i * 2.3), s = i ? 0.82 : 1; g.group(() => {
    g.sphere(1, { seg: 12, color: i % 2 ? '#e9dcc3' : '#f4f0e4', kind: 'paper' }).scale(0.15 * s, 0.085 * s, 0.095 * s).warp((p) => { if (p[0] < -0.06) p[1] += (-0.06 - p[0]) * 0.55; }).move(x, 0.07, z).tint((_x, y) => (y < 0.05 ? '#c9b99a' : undefined));
    g.sphere(0.055 * s, { seg: 10, color: i % 2 ? '#e9dcc3' : '#f4f0e4', kind: 'paper' }).move(x + 0.13 * s, 0.19 * s, z); g.cyl(0.03 * s, 0.026 * s, 0.09 * s, { sides: 7, color: i % 2 ? '#e9dcc3' : '#f4f0e4', kind: 'paper' }).move(x + 0.12 * s, 0.10 * s, z);
    g.cone(0.022 * s, 0.075 * s, { sides: 6, color: '#ee8a2a', kind: 'paper' }).scale(1, 1, 1.5).rotZ(-Math.PI / 2).move(x + 0.175 * s, 0.18 * s, z); for (const k of [1, -1]) g.sphere(0.008, { seg: 5, color: INK.sumi, kind: 'ink' }).move(x + 0.155 * s, 0.205 * s, z + k * 0.043 * s);
  }, { word: 63, line: 'normal' }); }
  return g;
}
export function sparrowsProp(): LGeo {
  const g = new LGeo(66);
  for (const [x, z, a] of [[-0.55, 0.1, 0.9], [-0.2, 0.42, 0.3], [0.32, 0.36, -0.5]] as const) { const part = g.group(() => {
    g.sphere(1, { seg: 10, color: '#a9794a', kind: 'matte' }).scale(0.075, 0.07, 0.095).move(0, 0.085, 0).tint((_x, y) => (y < 0.075 ? '#ece0c8' : undefined)); g.sphere(0.052, { seg: 9, color: '#8a5230', kind: 'matte' }).move(0, 0.165, 0.045).tint((_x, y, z2) => (y < 0.155 && z2 > 0.04 ? '#f2e9d6' : undefined));
    g.cone(0.014, 0.04, { sides: 5, color: INK.sumi }).rotX(Math.PI / 2).move(0, 0.16, 0.09); g.plate([[-0.02, 0], [0.02, 0], [0.026, 0.12], [-0.026, 0.12]], 0.01, { color: '#6e4a2c' }).rotX(-1.9).move(0, 0.10, -0.07); for (const k of [1, -1]) g.sphere(0.008, { seg: 5, color: INK.sumi, kind: 'ink' }).move(k * 0.03, 0.178, 0.082);
  }, { word: 63, line: 'thin' }); part.rotY(-Math.atan2(x, z) + Math.PI + a * 0.3).move(x, 0, z); }
  return g;
}
// ───────────────────────────────────────── snow crystals as big as umbrellas

/** Drifting six-pointed crystals, drawn by the shader, each different. One draw call. Local metres; only shown while the world is big. */
export class Crystals {
  readonly mesh: Mesh;
  /** One crystal that goes where it is told, to pass in front of somebody: local x, y, z, size. */
  readonly guide = { value: new Vector4(0, -9, 0, 0.13) };
  constructor(ctx: SceneCtx, n = 16) {
    const g = new InstancedBufferGeometry(), r = rng(41), a = new Float32Array((n + 1) * 4), b = new Float32Array((n + 1) * 4);
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(12).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setAttribute('color', new BufferAttribute(new Uint8Array(16).fill(255), 4, true)); g.setAttribute('aux', new BufferAttribute(new Uint8Array(Array.from({ length: 16 }, (_, i) => [63 + 64, 0, 4, 60][i % 4])), 4)); g.setAttribute('uv', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setAttribute('aT', new BufferAttribute(new Float32Array(16), 4)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i <= n; i++) { a.set([r.range(-13.2, -6.0), r.range(0, 1.9), r.range(0.5, 1.85), i === n ? 0.17 : r.range(0.05, 0.13)], i * 4); // behind the stones: nothing may drift across a sentence
      b.set([r(), r(), r(), i === n ? 1 : 0], i * 4); }
    g.setAttribute('iA', new InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new InstancedBufferAttribute(b, 4)); g.instanceCount = n + 1;
    const uniforms: Record<string, IUniform> = { uGuide: this.guide };
    this.mesh = new Mesh(g, ctx.own(lampMaterial({
      double: true, uniforms, vhead: 'in vec4 iA; in vec4 iB; uniform vec4 uGuide; out vec4 vCr;', fhead: /* glsl */ `in vec4 vCr;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }`,
      vert: /* glsl */ `
      { float t = uTime * (.10 + .10 * iB.x) + iB.y * 9.; vec3 c = iA.xyz; float sz = iA.w; c.y = 1.95 - mod(iA.y + uTime * (.020 + .018 * iB.z), 1.95); c.x += .10 * sin(t * 1.7 + iB.z * 6.) + .06 * uTime * .15; c.x = -13.2 + mod(c.x + 13.2, 7.2); c.z += .05 * cos(t * 1.3); if (iB.w > .5) { c = uGuide.xyz; sz = uGuide.w; }
        float a = uTime * (.25 + .3 * iB.x) * (iB.y > .5 ? 1. : -1.) + iB.z * 6., e = .45 * sin(t * 2.1 + iB.x * 6.), f = .5 * sin(t * 1.7 + iB.y * 6.); vec2 q = position.xy; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; vec3 p = vec3(q.x * cos(e), q.y * cos(f), q.x * sin(e) + q.y * sin(f)) * sz;
        wp = (modelMatrix * vec4(c + p, 1.)).xyz; n = normalize(vec3(-sin(e), -sin(f), 1.)); vCr = vec4(iB.xyz, sz); ax.w = 8. + 4. * mod(float(gl_InstanceID), 56.); }`,
      surface: /* glsl */ `
      float cut = 1., inner = 1.;
      { vec2 p = vUv; float r = length(p), an = atan(p.y, p.x), k = 1.0471976; an = abs(mod(an + k * .5, k) - k * .5); vec2 q = vec2(cos(an), sin(an)) * r; float s = vCr.x, u = vCr.y, w = vCr.z;
        float d = seg(q, vec2(0.), vec2(.94, 0.)) - .040; vec2 dr = vec2(cos(k), sin(k)); for (int i = 0; i < 3; i++) { float f = float(i), at = .34 + .20 * f + .05 * u, ln = (.32 - .08 * f) * (.55 + .7 * fract(s * (3. + f) * 1.7)); d = min(d, seg(q, vec2(at, 0.), vec2(at, 0.) + dr * ln) - .030); }
        float hx = max(q.x * .8660254 + q.y * .5, q.x) - (.13 + .15 * w); d = min(d, abs(hx) - .024); if (s > .5) d = min(d, max(hx, -.0) ); if (u > .55) { vec2 z = q - vec2(.90, 0.); d = min(d, max(abs(z.x) + abs(z.y) * 1.3 - .10, -1.)); }
        cut = d; inner = smoothstep(0., -.016, d); }
      if (cut > 0.) discard; C = mix(mix(vec3(.36, .52, .80), vec3(.66, .80, .96), inner), mix(vec3(.80, .88, .98), vec3(1.), inner), uNight.x); C *= 1. + .5 * uNight.x; ao = 1.; line = 0.;`,
      frag: /* glsl */ `{ float e = fwidth(cut) * 1.1; float ed = smoothstep(-.020 - e, -.004, cut); tone = mix(tone * .2, .62, ed * (1. - .55 * uNight.x)); }`,
    })));
    this.mesh.frustumCulled = false; ctx.mesh(this.mesh, 'world');
  }
}

// ───────────────────────────────────────── a gust of snow, wide enough to hide what somebody does behind it

const GUST_V = /* glsl */ `precision highp float; in vec3 position; in vec4 seed; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uGust; uniform vec4 uGustK; uniform float uTime; out vec2 vP; out float vA; out float vD;
void main() { float t = uGustK.x, u = t * 1.6 - seed.x * .6, a = smoothstep(0., .25, u) * smoothstep(1., .6, u); vec3 c = uGust.xyz + vec3((u - .5) * uGustK.y * (1.4 + seed.y), (seed.z - .1) * uGustK.z + .12 * uGustK.z * sin(u * 5. + seed.w * 6.), (seed.w - .5) * uGustK.y * .5); float s = uGust.w * (.5 + 1.1 * seed.y); vec4 v = viewMatrix * vec4(c, 1.); vD = -v.z; v.xy += position.xy * vec2(s * 2.6, s * (.35 + .5 * seed.x)); vP = position.xy; vA = a * step(.001, t) * step(t, .999) * (.35 + .6 * seed.z); gl_Position = projectionMatrix * v; }`;
const GUST_F = /* glsl */ `precision highp float; in vec2 vP; in float vA; in float vD; uniform sampler2D uNoise; uniform sampler2D tB; uniform vec2 uUse; uniform vec2 uOut; layout(location = 0) out vec4 o;
void main() { float r = length(vP); if (r > 1. || vA < .01 || 24. / vD < texture(tB, gl_FragCoord.xy / uOut * uUse).x * .996) discard; float n = texture(uNoise, vP * vec2(.18, .5) + vD).r, a = smoothstep(1., .2, r) * smoothstep(.30, .62, n) * vA; o = vec4(vec3(.93, .96, 1.) * a, a); }`;
export class Gust {
  private readonly at = { value: new Vector4(0, 0, 0, 1) }; private readonly k = { value: new Vector4(1, 5, 2, 0) };
  constructor(private readonly ctx: SceneCtx) {
    const g = new InstancedBufferGeometry(), r = rng(9), n = 46, s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = r();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const m = new Mesh(g, ctx.own(fxMaterial(GUST_V, GUST_F, { uGust: this.at, uGustK: this.k, uTime: U.uTime, uNoise: U.uNoise, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); m.frustumCulled = false; this.mesh = ctx.mesh(m, 'fx'); this.mesh.visible = false;
  }
  private readonly mesh: Mesh;
  /** Blows over a place (world), `wide` metres across. `behind` runs while it is thickest. */
  async blow(at: V3, wide: number, high: number, behind?: () => void, seconds = 1.1): Promise<void> {
    this.at.value.set(at[0], at[1], at[2], wide * 0.20); this.k.value.y = wide; this.k.value.z = high; this.mesh.visible = true; let done = false;
    await this.ctx.tween(seconds, (k) => { this.k.value.x = k; if (k > 0.45 && !done) { done = true; behind?.(); } }, (x) => x); this.mesh.visible = false;
  }
}

// ───────────────────────────────────────── a loose word

/** A word that is not in a stone: the tile and its letters, moved as one thing. Move `position`, `rotation`, `scale`, then sync(). */
export class Loose {
  private readonly glyphs: InkGlyphs; private n = 0;
  constructor(ctx: SceneCtx, readonly mesh: Mesh, text: string) {
    const cs = [...text]; this.n = cs.length; this.glyphs = ink.signs(ctx, cs.length); this.glyphs.mesh.matrixWorldAutoUpdate = true;
    cs.forEach((c, i) => this.glyphs.add(c, { position: [0, (cs.length - 1) / 2 - i, 0.075], size: 0.94, style: 'paint', color: [0.10, 0.085, 0.11], opacity: 1, wet: 0.2 })); this.visible = false;
  }
  /** Another word on the same tile (no longer than the first one). */
  say(text: string): void { const cs = [...text]; for (let i = 0; i < this.n; i++) { this.glyphs.setOpacity(i, i < cs.length ? 1 : 0); if (i < cs.length) { this.glyphs.setChar(i, cs[i]); this.glyphs.place(i, [0, (cs.length - 1) / 2 - i, 0.075], undefined, 0.94); } } }
  get position(): Vector3 { return this.mesh.position; }
  get visible(): boolean { return this.mesh.visible; }
  set visible(on: boolean) { this.mesh.visible = on; this.glyphs.mesh.visible = on; }
  put(x: number, y: number, z: number, size: number, yaw = 0, roll = 0): void { const m = this.mesh; m.position.set(x, y, z); m.rotation.set(0, yaw, roll); m.scale.setScalar(Math.max(0.001, size)); m.updateMatrix(); this.glyphs.mesh.matrixWorld.copy(m.matrix); }
}
/** A string from bank to bank, for a river that is expensive. */
export function ropeProp(): LGeo {
  const g = new LGeo(68), sag = (x: number) => 0.98 + 0.10 * x * x; g.group(() => {
    g.tube(curve([[-0.72, 1.08, 0], [-0.36, sag(0.36), 0], [0, 0.965, 0], [0.36, sag(0.36), 0], [0.72, 1.08, 0]], 14), 0.012, { sides: 5, color: P.persimmon, kind: 'cloth' });
    for (const s of [-1, 1]) { g.tube([[s * 0.72, -0.1, 0], [s * 0.70, 0.6, 0], [s * 0.72, 1.14, 0]], 0.035, { sides: 6, color: P.barkDeep, kind: 'wood' }); g.sphere(0.06, { seg: 8, color: '#f1f4f8', kind: 'snow' }).scale(1, 0.6, 1).move(s * 0.72, 1.15, 0); }
  }, { word: 63, line: 'normal' }); return g;
}
/** One single drop, as big as a football gate for a sparrow. You can see the fish in it: only the rim is drawn, and one light. */
export function dropProp(): LGeo { const g = new LGeo(69); g.sphere(1, { seg: 30, color: '#4f86c8', kind: 'matte', word: 63, line: 'bold' }); return g; }
export const dropMaterial = () => lampMaterial({
  double: true,
  surface: /* glsl */ `
  float fc; { vec3 V = normalize(uEye - W); fc = dot(normalize(vN), V); if (gl_FrontFacing ? fc > .46 + .05 * sin(uTime * 2. + W.y * 3.) : false) { vec3 H = normalize(V + normalize(vec3(-.6, .9, .5))); if (dot(normalize(vN), H) < .975) discard; C = vec3(1.4); } else C = gl_FrontFacing ? mix(C * .8, C * 1.4, smoothstep(.46, .0, fc)) : mix(vec3(.62, .78, .95), vec3(.80, .90, 1.), .5 + .5 * nz.r); ao = 1.; }`,
});
/** Her scarf as it is seen from very far: one red stroke on top of the mountain. Streams along +X, metres. */
export function ribbonProp(): LGeo {
  const g = new LGeo(70); g.sheet(26, 2, (u, v) => { const w = 0.85 * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * (1 - 0.35 * u); return [u * 5.4, 0.34 * Math.sin(u * 7.4 + 0.4) * u + 0.42 * u * (1 - u) + (v - 0.5) * w, 0.25 * Math.sin(u * 9) * u]; }, { double: true, color: INK.scarf, kind: 'paper', word: 63, line: 'thin' }); return g;
}
