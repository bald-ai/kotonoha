/**
 * I-3, everything see-through: shafts of low light, the hill's smoke and smoke rings, flames, sparks, ash, spray, birds.
 * Steady things (light, smoke, rings, birds) move by uniforms alone. Short events come from one pool of 192 cards.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector3, Vector4, type IUniform } from 'three';
import type { SceneCtx } from '../core/scene';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import { deg, rgb, rng, type Col, type V3 } from '../kit/geo';

const card = (): InstancedBufferGeometry => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const HIDE = { tB: U.tB, uUse: U.uUse, uOut: U.uOut };
const VH = /* glsl */ `precision highp float; precision highp int;
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec3 uEye, uFwd; uniform vec4 uWind;`;
const FH = /* glsl */ `precision highp float; precision highp int; layout(location = 0) out vec4 o; uniform float uTime; uniform sampler2D uNoise;` + FX_HIDE + /* glsl */ `
float gap(float dep) { return 24. / max(texture(tB, gl_FragCoord.xy / uOut * uUse).x, 1e-4) - dep; } // metres of air behind this card
`;
const base = (): Record<string, IUniform> => ({ uTime: U.uTime, uEye: U.uEye, uFwd: U.uFwd, uWind: U.uWind, uNoise: U.uNoise, ...HIDE });
function stage(ctx: SceneCtx, g: InstancedBufferGeometry, vert: string, frag: string, u: Record<string, IUniform>): Mesh {
  const m = new Mesh(g, ctx.own(fxMaterial(VH + vert, FH + frag, { ...base(), ...u }))); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; ctx.fx.add(m); ctx.own(g); return m;
}

// ───────────────────────────────────────────────────────────── light

/** Shafts of light between the trunks. Untouched paper between grey washes; warm once the wood has its colour. */
export class Shafts {
  private readonly u = { uSunDir: { value: new Vector3() }, uAmt: { value: 1 }, uWarm: { value: 0 } };
  readonly mesh: Mesh;
  /** 0..1 */ set amount(v: number) { this.u.uAmt.value = v; this.mesh.visible = v > 0.01; }
  get amount(): number { return this.u.uAmt.value; }
  /** 0 = paper, 1 = late sun. */ set warm(v: number) { this.u.uWarm.value = v; }
  get warm(): number { return this.u.uWarm.value; }
  /** Each shaft: where it meets the ground, how wide there, how strong. */
  constructor(ctx: SceneCtx, sunYaw: number, sunPitch: number, list: readonly { at: V3; w: number; a: number; l?: number }[]) {
    const y = deg(sunYaw), p = deg(sunPitch); this.u.uSunDir.value.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
    const g = card(), n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    list.forEach((s, i) => { a.set([...s.at, s.w], i * 4); b.set([s.a, i * 0.37, s.l ?? 20, 0], i * 4); });
    g.setAttribute('iA', new InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    this.mesh = stage(ctx, g, /* glsl */ `
in vec4 iA, iB; uniform vec3 uSunDir; out vec2 vP; out vec3 vI; out float vDep;
void main() {
  float s = position.y * .5 + .5; vec3 c = iA.xyz + uSunDir * (s * iB.z - 1.2), side = normalize(cross(uSunDir, uEye - c));
  vec3 w = c + side * position.x * iA.w * mix(1.25, .62, s); vP = vec2(position.x, s); vI = vec3(iB.x, iB.y, iA.w); vDep = dot(w - uEye, uFwd);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`, /* glsl */ `
in vec2 vP; in vec3 vI; in float vDep; uniform float uAmt, uWarm;
void main() {
  float x = abs(vP.x), n = texture(uNoise, vec2(vP.x * vI.z * .07 + vI.y, vP.y * .06 + uTime * .004)).r, m = texture(uNoise, vec2(vP.x * vI.z * .21 + vI.y * 3., vP.y * .10 - uTime * .003)).g;
  float a = smoothstep(1., .25, x + (n - .5) * .5) * (.55 + .9 * smoothstep(.35, .75, m * .6 + n * .4)) * smoothstep(0., .16, vP.y) * smoothstep(1., .72, vP.y);
  a *= vI.x * uAmt * smoothstep(0., 2.2, gap(vDep)) * (.93 + .07 * sin(uTime * .35 + vI.y * 20.)); if (a < .004) discard;
  vec3 c = mix(vec3(1., .985, .945), vec3(1., .90, .66), min(1., uWarm * 1.3)); o = vec4(c * a, a * mix(1., .72, smoothstep(.96, 1., uWarm))); /* on white paper it has to cover, or one does not see it; over the red wood it shines */
}`, this.u);
  }
}

// ───────────────────────────────────────────────────────────── the hill's breath

/** Smoke out of the crater, and rings when it sleeps. The hill sets `at` and the amounts every frame. */
export class Breath {
  private readonly u = { uAt: { value: new Vector4() }, uAmt: { value: new Vector4(0, 0, 0, 0) } };
  private readonly puffs: Mesh; private readonly rings: Mesh;
  /** x, y, z of the crater. */ readonly at = new Vector3();
  /** Smoke 0..1.5 */ smoke = 0;
  /** Rings 0..1 */ ring = 0;
  /** 1 = full size. The rings get smaller when it is far below. */ size = 1;
  private s = 0; private r = 0;
  constructor(private readonly ctx: SceneCtx) {
    const g = card(), n = 16, a = new Float32Array(n * 4), r = rng(4); for (let i = 0; i < n; i++) a.set([i / n, r(), r(), r()], i * 4);
    g.setAttribute('iA', new InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.puffs = stage(ctx, g, /* glsl */ `
in vec4 iA; uniform vec4 uAt, uAmt; out vec2 vP; out vec4 vI; out float vDep;
void main() {
  float u = fract(uTime * .13 + iA.x), s = uAt.w; vec3 c = uAt.xyz + vec3(uWind.x, 0., uWind.z) * u * u * (2.6 + 2.6 * uWind.y) * s;
  c += vec3(sin(u * 6. - uTime * .5 + iA.y * 1.5) * .42 * u, u * (4.6 + .6 * iA.z) * s, cos(u * 6. + iA.w * 6.) * .2 * u); float R = s * mix(.24, .92, pow(u, .8)) * (.72 + .56 * iA.w), an = iA.y * 6.28 + u * 1.6;
  vec2 q = mat2(cos(an), sin(an), -sin(an), cos(an)) * position.xy; vec4 v = viewMatrix * vec4(c, 1.); v.xy += q * R; vDep = -v.z; vP = position.xy; vI = vec4(u, iA.y, smoothstep(0., .10, u) * smoothstep(1., .45, u), iA.z);
  gl_Position = projectionMatrix * v; if (uAmt.x < .01) gl_Position = vec4(2.);
}`, /* glsl */ `
in vec2 vP; in vec4 vI; in float vDep; uniform vec4 uAmt;
void main() {
  float r = length(vP); vec4 n = texture(uNoise, vP * .19 + vI.yw * 3.1), m = texture(uNoise, vP * .07 - vI.wy); float e = 1. - r + (n.r - .5) * .55 + (m.g - .5) * .35;
  float body = smoothstep(.10, .42, e), rim = body * (1. - smoothstep(.20, .52, e)), a = (body * (.10 + .22 * n.g) + rim * .34) * vI.z * min(uAmt.x, 1.3) * smoothstep(0., .5, gap(vDep) + .3); if (a < .01) discard;
  vec3 c = mix(vec3(.20, .185, .20), vec3(.36, .27, .27), uAmt.z); o = vec4(c * a, a);
}`, this.u);
    const h = card(), k = 5, b = new Float32Array(k * 4); for (let i = 0; i < k; i++) b.set([i / k, r(), r(), 0], i * 4);
    h.setAttribute('iA', new InstancedBufferAttribute(b, 4)); h.instanceCount = k;
    this.rings = stage(ctx, h, /* glsl */ `
in vec4 iA; uniform vec4 uAt, uAmt; out vec2 vP; out vec3 vI; out float vDep;
void main() {
  float u = fract(uTime / 9.2 + iA.x), s = uAt.w; vec3 c = uAt.xyz + vec3(uWind.x, 0., uWind.z) * u * u * 1.5 * s + vec3(sin(u * 5. + iA.y * 6.) * .25 * u, .15 + u * 4.6 * s, 0.);
  float R = s * (.34 + .62 * sqrt(u)) * (.85 + .25 * iA.z); vec4 v = viewMatrix * vec4(c, 1.); v.xy += vec2(position.x, position.y * .46 + position.x * .12 * sin(u * 9. + iA.y * 6.)) * R * 1.35; vDep = -v.z;
  vP = position.xy * 1.35; vI = vec3(u, iA.y, smoothstep(0., .07, u) * smoothstep(1., .62, u)); gl_Position = projectionMatrix * v; if (uAmt.y < .01) gl_Position = vec4(2.);
}`, /* glsl */ `
in vec2 vP; in vec3 vI; in float vDep; uniform vec4 uAmt;
void main() {
  float r = length(vP), an = atan(vP.y, vP.x), s = vI.y * 40., n = texture(uNoise, vP * .13 + vI.y * 3.).r - .5;
  float lump = abs(sin(an * 4.5 + s + n * 2.)) * .55 + abs(sin(an * 3.5 - s * 1.7)) * .45, w = mix(.30, .17, vI.x) * (.62 + .62 * lump), d = abs(r - 1. + n * .16) / w;   // d = 1 at the edge
  float body = smoothstep(1., .80, d), rim = smoothstep(1.06, .96, d) * smoothstep(.74, .93, d) * smoothstep(.30, .62, .5 + n + .28 * sin(an * 2. + s)), a = vI.z * uAmt.y; if (max(body, rim) * a < .01 || hiddenAt(vDep)) discard;
  float under = smoothstep(.25, -.75, vP.y / max(r, .01)) * .55 + smoothstep(.2, 1., d) * .30; vec3 c = mix(vec3(.995, .985, .955), vec3(.70, .67, .73), under); c = mix(c, vec3(.20, .18, .21), rim * .62); float k = max(body * .90, rim * .7) * a; o = vec4(c * k, k);
}`, this.u);
  }
  update(dt: number, named: number): void {
    const e = 1 - Math.exp(-3.5 * dt); this.s += (this.smoke - this.s) * e; this.r += (this.ring - this.r) * e * 0.5;
    this.u.uAt.value.set(this.at.x, this.at.y, this.at.z, this.size); this.u.uAmt.value.set(this.s, this.r, named, 0);
    this.puffs.visible = this.s > 0.01; this.rings.visible = this.r > 0.01; void this.ctx;
  }
}

// ───────────────────────────────────────────────────────────── short events

/** soot = black smoke, flame, spark, ash = pale dust, drop = water, leaf, steam, note = a brush dot that pops */
export const KINDS = { soot: 0, flame: 1, spark: 2, ash: 3, drop: 4, leaf: 5, steam: 6, dot: 7 } as const;
export type BurstKind = keyof typeof KINDS;
export interface Throw { /** metres per second */ v?: V3; /** seconds */ life?: number; size?: number; /** pull downwards, m/s² */ g?: number; color?: Col; delay?: number }
const MAX = 192;

export class Bursts {
  private readonly a = new InstancedBufferAttribute(new Float32Array(MAX * 4).fill(-99), 4);
  private readonly b = new InstancedBufferAttribute(new Float32Array(MAX * 4).fill(1), 4);
  private readonly c = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private readonly d = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private readonly mesh: Mesh;
  private next = 0; private until = -1; private dirty = false; readonly r = rng(19);
  constructor(private readonly ctx: SceneCtx) {
    const g = card(); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.setAttribute('iC', this.c); g.setAttribute('iD', this.d); g.instanceCount = MAX;
    this.mesh = stage(ctx, g, /* glsl */ `
in vec4 iA, iB, iC, iD;   // place + birth | speed + life | size, kind, seed, pull | colour
out vec2 vP; out vec4 vI; flat out int vK; out vec3 vC; out float vDep;
void main() {
  float t = uTime - iA.w, u = t / iB.w; gl_Position = vec4(2.); vK = int(iC.y + .5); vP = position.xy; vI = vec4(u, iC.z, 0., 0.); vC = iD.rgb; vDep = 0.; if (u <= 0. || u >= 1.) return;
  float slow = vK == 0 || vK == 3 || vK == 6 ? (1. - exp(-t * 2.2)) / 2.2 : t; vec3 c = iA.xyz + iB.xyz * slow - vec3(0., .5 * iC.w * t * t, 0.);
  if (vK == 5) c += vec3(sin(t * 3. + iC.z * 20.), 0., cos(t * 2.3 + iC.z * 9.)) * .25 * t; if (vK == 0 || vK == 6) c.xz += uWind.xz * uWind.y * t * t * .5;
  float s = iC.x * (vK == 0 || vK == 6 ? mix(.45, 1.5, sqrt(u)) : vK == 3 ? mix(.4, 1.25, sqrt(u)) : vK == 1 ? sin(min(u * 3.2, 1.57)) * (1. - .55 * u) : vK == 7 ? sin(3.1416 * pow(u, .5)) : 1.), an = iC.z * 6.28 + (vK == 5 ? t * 4.5 * (iC.z - .5) * 2. : vK == 0 || vK == 6 ? u : 0.);
  vec4 v = viewMatrix * vec4(c, 1.); vec2 q = position.xy; if (vK == 5) q.x *= .35 + .65 * abs(sin(t * 5. + iC.z * 9.)); if (vK == 1) { q.y = q.y * 1.30 + .55; an = (iC.z - .5) * .5; }
  if (vK == 2 || vK == 4) { vec2 d = (viewMatrix * vec4(iB.xyz - vec3(0., iC.w * t, 0.), 0.)).xy; an = atan(d.y, d.x) - 1.5708; q.y *= 1. + min(length(d) * .22, 2.6); }
  v.xy += mat2(cos(an), sin(an), -sin(an), cos(an)) * q * s; vDep = -v.z; gl_Position = projectionMatrix * v;
}`, /* glsl */ `
in vec2 vP; in vec4 vI; flat in int vK; in vec3 vC; in float vDep;
void main() {
  if (hiddenAt(vDep - .15)) discard; float u = vI.x, r = length(vP), a = 0.; vec3 c = vC;
  if (vK == 0 || vK == 3 || vK == 6) { vec4 n = texture(uNoise, vP * .2 + vI.y * 5.3); vec4 n2 = texture(uNoise, vP * .47 - vI.y * 2.7); float e = 1. - r + (n.r - .5) * .85 + (n2.g - .5) * .45, b = smoothstep(.06, .5, e), rim = b * (1. - smoothstep(.2, .5, e)); a = (b * (.45 + .3 * n.g) + rim * .25) * smoothstep(0., .08, u) * smoothstep(1., .35, u); if (vK == 6) { c = mix(vec3(.99, .98, .95), vec3(.35, .34, .36), rim * .8); a *= .85; } }
  else if (vK == 1) { // a tongue of fire, painted in three flat tones
    vec2 q = vP; float h = q.y * .5 + .5, f = texture(uNoise, vec2(vI.y * 7., uTime * .9 - h * .22)).r - .5; q.x += f * h * 1.1; float w = .80 * sqrt(max(h, 0.)) * pow(max(1. - h, 0.), .85) * 1.85, d = w - abs(q.x); if (d < 0.) discard; a = smoothstep(0., .05, d) * smoothstep(1., .8, u);
    c = d > .26 ? vec3(1., .93, .62) : d > .11 ? vec3(1., .69, .25) : vec3(.93, .38, .15); }
  else if (vK == 2) { a = smoothstep(1., .55, max(abs(vP.x) + .35 * vP.y * vP.y, abs(vP.y))) * smoothstep(1., .6, u); }
  else if (vK == 4) { float h = vP.y * .5 + .5, w = 1.05 * pow(max(h, 0.), 1.25) * sqrt(max(1. - h, 0.)) * 1.75, d = w - abs(vP.x); if (d < 0.) discard; a = 1.; c = d < .13 ? vec3(.14, .17, .25) : mix(vC, vec3(.96, .98, 1.), smoothstep(.22, .10, length((vP - vec2(-.16, .42)) * vec2(1., .7)))); } // a drop: heavy head, thin tail
  else if (vK == 5) { float an = atan(vP.x, vP.y + .1), k = an / .88, i = floor(k + .5), d = abs(k - i) * 2., L = i == 0. ? 1. : abs(i) < 1.5 ? .92 : abs(i) < 2.5 ? .66 : .34, R = mix(.24, L, pow(max(1. - d * 1.02, 0.), 1.35)); if (length(vP + vec2(0., .1)) > R) discard; a = smoothstep(1., .85, u); }
  else { a = smoothstep(1., .8, r + (texture(uNoise, vP * .2 + vI.y).r - .5) * .3); }
  if (a < .01) discard; o = vec4(c * a, a);
}`, {});
    this.mesh.visible = false;
    ctx.onUpdate(() => { if (this.mesh.visible && U.uTime.value > this.until) this.mesh.visible = false; if (this.dirty) { this.dirty = false; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = this.d.needsUpdate = true; } });
  }
  one(k: BurstKind, at: V3, o: Throw = {}): void {
    const i = this.next++ % MAX, t = this.ctx.app.time + (o.delay ?? 0), l = o.life ?? 1, v = o.v ?? [0, 0, 0], c = rgb(o.color ?? '#241f26');
    this.a.setXYZW(i, at[0], at[1], at[2], t); this.b.setXYZW(i, v[0], v[1], v[2], l); this.c.setXYZW(i, o.size ?? 0.3, KINDS[k], this.r(), o.g ?? 0); this.d.setXYZW(i, c[0], c[1], c[2], 1);
    this.until = Math.max(this.until, t + l + 0.05); this.dirty = true; this.mesh.visible = true;
  }
  /** Many at once, scattered: `spread` metres round the place, `kick` = random speed added in every direction, `up` = upwards. */
  many(k: BurstKind, n: number, at: V3, o: Throw & { spread?: number; kick?: number; up?: number; over?: number; colors?: readonly Col[] } = {}): void {
    const r = this.r, s = o.spread ?? 0.3, q = o.kick ?? 1, v = o.v ?? [0, 0, 0];
    for (let i = 0; i < n; i++) this.one(k, [at[0] + r.bell() * s, at[1] + r.bell() * s * 0.7, at[2] + r.bell() * s], { ...o, v: [v[0] + r.bell() * q, v[1] + (o.up ?? 0) * r.range(0.6, 1.2) + r.bell() * q * 0.4, v[2] + r.bell() * q], life: (o.life ?? 1) * r.range(0.7, 1.25), size: (o.size ?? 0.3) * r.range(0.65, 1.3), delay: (o.delay ?? 0) + r() * (o.over ?? 0), ...(o.colors ? { color: r.pick(o.colors) } : {}) });
  }
}

// ───────────────────────────────────────────────────────────── birds

/** A flock that crosses the evening sky: two brush strokes each. */
export class Flock {
  private readonly u = { uFrom: { value: new Vector4(0, 0, 0, -999) }, uGo: { value: new Vector4(1, 0, 0, 10) } };
  private readonly mesh: Mesh;
  constructor(private readonly ctx: SceneCtx, n = 22) {
    const g = new InstancedBufferGeometry(), p: number[] = [], idx: number[] = []; // each wing: three segments, x = along the wing (-1..1), y = side of the stroke
    for (let i = 0; i <= 8; i++) { const x = i / 4 - 1; p.push(x, -1, 0, x, 1, 0); if (i < 8) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx);
    const a = new Float32Array(n * 4), r = rng(8); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2); a.set([-k * 1.35 + r.bell() * 0.5, r.bell() * 0.9 + k * 0.10, s * k * 1.05 + r.bell() * 0.5, r()], i * 4); }
    g.setAttribute('iA', new InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.mesh = stage(ctx, g, /* glsl */ `
in vec4 iA; uniform vec4 uFrom, uGo; out float vY; out float vDep;
void main() {
  float t = uTime - uFrom.w; vec3 f = normalize(uGo.xyz), s = normalize(cross(f, vec3(0., 1., 0.))), c = uFrom.xyz + f * (t * uGo.w + iA.x) + s * iA.z + vec3(0., iA.y + sin(t * .9 + iA.w * 6.) * .25, 0.);
  float fl = sin(t * (7. + 2. * iA.w) + iA.w * 40.), x = position.x, ax = abs(x), z = ax * .78; vec3 w = c + s * x * .78 * (1. - .12 * fl * fl) + vec3(0., (fl * .55 + .18) * z - .30 * ax * ax * (1. + fl * .5), 0.) - f * ax * ax * .22;
  vec4 v = viewMatrix * vec4(w, 1.); vDep = -v.z; v.y += position.y * (.075 * (1. - ax * .85) + .012); vY = position.y; gl_Position = t < 0. ? vec4(2.) : projectionMatrix * v;
}`, /* glsl */ `in float vY; in float vDep; void main() { if (hiddenAt(vDep)) discard; float a = smoothstep(1., .5, abs(vY)) * .92; o = vec4(vec3(.13, .12, .15) * a, a); }`, this.u);
    this.mesh.visible = false;
  }
  /** Off they go: from here, this way, metres per second. */
  fly(from: V3, dir: V3, speed = 7, seconds = 14): void { this.u.uFrom.value.set(from[0], from[1], from[2], this.ctx.app.time); this.u.uGo.value.set(dir[0], dir[1], dir[2], speed); this.mesh.visible = true; this.ctx.after(seconds, () => { this.mesh.visible = false; }); }
}
