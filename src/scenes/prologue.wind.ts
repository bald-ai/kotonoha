/**
 * What the wind carries: snow close to the lens, every written sign of the village (and of the whole country behind us), and her footprints.
 * Three meshes, three draw calls, all motion in the shaders; the scene only turns a few numbers.
 */
import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector2, Vector3, Vector4 } from 'three';
import { Geo, rng, type V3 } from '../kit/geo';
import { FX_HIDE } from '../core/look';
import { fxMaterial, paintMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { INK_READ, INK_TILE, allGlyphs } from '../ink';
import { ink } from '../ink/app';
import type { Sign } from './prologue.set';

const quad = () => { const g = new InstancedBufferGeometry(); g.setAttribute('corner', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const still = <M extends Mesh>(m: M): M => { m.frustumCulled = false; return m; };

// ---------------------------------------------------------------- snow near the lens

const SNOW_VERT = /* glsl */ `
precision highp float;
in vec2 corner; in vec4 seed;
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec3 uGone, uSpeed, uMid, uBox; uniform vec2 uHow; uniform vec3 uLens;   // uHow: share of the flakes, size. uLens: radius of a flake, and between which distances it appears
out vec2 vP; out float vA, vDep, vLong;
void main() {
  float own = .65 + .7 * seed.w, big = .35 + 1.4 * pow(fract(seed.x * 13.7), 3.);
  vec3 p = seed.xyz * uBox + uGone * own;
  p.xy += uBox.x * (.0115 + .0096 * seed.y) * vec2(sin(uTime * (.5 + seed.y) + seed.z * 40.), .4 * cos(uTime * .7 + seed.x * 30.)) / (1. + length(uSpeed) * .25);
  p = mod(p - uMid + uBox * .5, uBox) - uBox * .5;
  float edge = 1. - smoothstep(.40, .5, max(abs(p.x) / uBox.x, max(abs(p.y) / uBox.y, abs(p.z) / uBox.z)));
  vec4 e = viewMatrix * vec4(p + uMid, 1.); vDep = -e.z;
  // In a storm a flake is a streak along its way.
  vec3 v = mat3(viewMatrix) * uSpeed * own * .012; vec2 d = v.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(1., 0.);
  float r = uLens.x * uHow.y * big * clamp(vDep / (uLens.z * 2.6), .42, 1.), on = step(fract(seed.y * 7.31), uHow.x) * edge * smoothstep(uLens.y, uLens.z, vDep);
  vLong = l / r; e.xy += (d * corner.x * (r + l) + vec2(-d.y, d.x) * corner.y * r) * step(.01, on);
  vP = corner; vA = on * mix(.85, .45, clamp(l * 2., 0., 1.));
  gl_Position = projectionMatrix * e;
}`;
const SNOW_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in float vA, vDep, vLong; uniform vec3 uTint; uniform float uBody; layout(location = 0) out vec4 o;   // uBody: 0 = it only adds light, 1 = it covers what is behind it
void main() {
  float k = 1. + vLong, x = max(abs(vP.x) * k - vLong, 0.), d = length(vec2(x, vP.y)); if (d > 1. || vA < .02 || hiddenAt(vDep)) discard;
  float a = smoothstep(1., .25, d) * vA; o = vec4(uTint * a, a * uBody);
}`;

/** Flakes between the lens and her. Slow and soft; in the storm they fly level. */
export class NearSnow {
  /** Metres a second. */
  readonly speed = new Vector3(0.25, -0.62, 0.05);
  private readonly gone = new Vector3();
  private readonly how = new Vector2(1, 1);
  readonly tint = new Vector3(0.90, 0.94, 1);
  /** By night a flake only adds light; on white paper it has to be darker than the paper: 1. */
  readonly body = { value: 0.3 };
  readonly mesh: Mesh;
  constructor(ctx: SceneCtx, n = 260, o: { mid?: V3; box?: V3; lens?: V3; speed?: V3 } = {}) {
    if (o.speed) this.speed.set(...o.speed);
    const g = quad(), r = rng(91), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = r();
    g.setAttribute('seed', new InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    this.mesh = ctx.mesh(still(new Mesh(g, ctx.own(fxMaterial(SNOW_VERT, SNOW_FRAG, { ...ctx.app.pipe.fxUniforms, uTime: U.uTime, uGone: { value: this.gone }, uSpeed: { value: this.speed }, uMid: { value: new Vector3(...(o.mid ?? [0, 4.2, 13])) }, uBox: { value: new Vector3(...(o.box ?? [26, 13, 17])) }, uLens: { value: new Vector3(...(o.lens ?? [0.018, 1.2, 4])) }, uHow: { value: this.how }, uTint: { value: this.tint }, uBody: this.body })))), 'fx'); ctx.own(g);
  }
  amount(share: number, size = 1): void { this.how.set(share, size); }
  update(dt: number): void { this.gone.addScaledVector(this.speed, dt); }
}

// ---------------------------------------------------------------- words

/** They come from everywhere behind us, too: signs that she will meet on the way. (手 and 紙 stay out of it, STORY.md §0 rule 3.) */
const country = (): string[] => allGlyphs().filter((c) => /[\u3041-\u3094\u30a1-\u30fa\u4e00-\u9fff]/.test(c) && !'手紙好ぁぃぅぇぉっゃゅょァィゥェォッャュョヶ'.includes(c));

/** 96 different ones, spread over the whole country. */
const flock = (): string[] => { const all = country(), step = Math.round(all.length * 0.382) | 1; return Array.from({ length: 96 }, (_, j) => all[(j * step) % all.length]); };
/** Writes the ink of every sign that will fly, a few at a time. Call it before `new Words`. */
export async function inkWords(ctx: SceneCtx, signs: readonly Sign[]): Promise<void> { for (const _ of ink.atlas.warm([...signs.map((s) => s.char), ...flock()], 5)) await ctx.breathe(); }

const WORD_VERT = /* glsl */ `
precision highp float;
in vec2 corner; in vec4 iPos, iAt, iFly, iCol;   // iPos: xyz, size. iAt: yaw, sway, seed, tile. iFly: delay, seconds, swirl, 1 = comes from behind us. iCol: colour
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime, uFly; uniform vec4 uWind; uniform vec3 uGoal; uniform vec4 uInkGrid;
out vec2 vBox; out float vA, vDep; flat out float vSlot; out vec4 vC;
void main() {
  float t = (uFly - iFly.x) / iFly.y, k = clamp(t, 0., 1.), s = iAt.z, far = iFly.w, e = mix(k * k * (.55 + .45 * k), k * (.30 + .70 * k), far), go = max(far, smoothstep(0., .10, k));
  vec3 A = iPos.xyz, w = vec3(uWind.x, 0., uWind.z);
  { float sw = iAt.y; if (sw > 0.) { float along = dot(A.xz, uWind.xz), gust = .5 + .5 * sin(uWind.w * 1.1 - along * .35 + sin(uWind.w * .37 + A.x * .11) * 2.), lean = uWind.y * (.35 + .65 * gust), fl = sin(uTime * 5.3 + dot(A, vec3(2.1, 1.3, 1.7))) * .35 + sin(uTime * 2.1 + dot(A, vec3(.9, .4, 1.1))) * .65;
      A += (w * sw * (lean * .55 + fl * .10 * (.3 + uWind.y)) + vec3(0., sw * fl * .05 * (.3 + uWind.y) - sw * lean * .10, 0.)) * (1. - go); } }
  // off its board, up over the roofs, and then drawn into the mountain
  vec3 B = mix(A + vec3(1.5 - 5. * s, 2.2 + 2.6 * fract(s * 7.7), 1.2), vec3(sign(A.x) * (2.4 + abs(A.x) * .42), 3.0 + 4.6 * fract(s * 7.7), 9. - 9. * fract(s * 3.7)), far);
  vec3 C = vec3(mix(A.x * .5, uGoal.x, .45) + (fract(s * 3.1) - .5) * 30., 7. + 9. * fract(s * 5.3), -34. - 16. * fract(s * 8.3));
  float q = 1. - e; vec3 p = A * q * q * q + B * 3. * q * q * e + C * 3. * q * e * e + uGoal * e * e * e;
  float turn = k * (7. + 5. * fract(s * 9.1)) + s * 40.; p += vec3(cos(turn), .8 * sin(turn * 1.27), .5 * sin(turn)) * iFly.z * (1. - e) * smoothstep(0., .2, k);
  // A leaf in the wind, but never seen from behind: writing is not mirrored.
  vec3 R0 = vec3(cos(iAt.x), 0., -sin(iAt.x)), U0 = vec3(0., 1., 0.), R1 = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U1 = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 R = normalize(mix(R0, R1, go)), Y = normalize(mix(U0, U1, go));
  float roll = go * (.9 * sin(turn * .8 + s * 9.) + (s - .5) * 1.6), c = cos(roll), n = sin(roll); vec2 b = corner * .5 * (1. + 2. * uInkGrid.z), z = b * iPos.w * mix(1., 1.35 + 2.4 * e, go);
  z.x *= mix(1., .30 + .70 * abs(cos(turn * 1.6 + s * 5.)), go); z.y *= mix(1., .55 + .45 * abs(cos(turn * 1.1)), go);
  z = vec2(z.x * c - z.y * n, z.x * n + z.y * c);
  p += R * z.x + Y * z.y;
  vec4 v = viewMatrix * vec4(p, 1.); vDep = -v.z;
  vBox = vec2(b.x, -b.y) + .5; vSlot = iAt.w; vC = vec4(iCol.rgb, max(far, smoothstep(0., .07, k)));
  vA = (1. - smoothstep(.90, 1., k)) * mix(1., step(1e-4, t), far) * smoothstep(1.3, 2.4, vDep);
  gl_Position = vA < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * v;
}`;
const WORD_FRAG = `precision highp float;` + INK_READ + INK_TILE + FX_HIDE + /* glsl */ `
in vec2 vBox; in float vA, vDep; flat in float vSlot; in vec4 vC; layout(location = 0) out vec4 o;
void main() {
  if (hiddenAt(vDep - .10)) discard;
  // Pale over the night, black over the paper: a sign turns into ink where the wave has passed behind it (z = how many pixels to the edge of the colour).
  float night = smoothstep(-7., 7., texture(tB, gl_FragCoord.xy / uOut * uUse).z); vec3 c = mix(vC.rgb, mix(vec3(.030, .034, .060), vec3(.82, .86, .95), night), vC.a);
  vec4 g = texture(tInk, inkUv(vBox, vSlot), -.6); float px = max(length(dFdx(vBox)), length(dFdy(vBox)));
  Ink k = readInk(g, px, 1., .5, 0.); float a = k.cover * smoothstep(.04, .5, k.load) * vA; if (a < .01) discard;
  o = vec4(c * (.88 + .16 * k.load) * a, a);
}`;

/** Every sign in the picture, and a cloud of them that comes from behind us. They sit still until `fly` runs. */
export class Words {
  /** Seconds since the wind took them. Below 0 they hang where they belong. */
  readonly fly = { value: -1 };
  /** When the last one has gone, seconds. */
  readonly over: number;
  update(dt: number): void { const f = this.fly; if (f.value >= 0 && f.value < this.over + 1) f.value += dt; }
  constructor(ctx: SceneCtx, signs: readonly Sign[], goal: V3, crowd = 230) {
    const n = signs.length + crowd, g = quad(), r = rng(1905), pos = new Float32Array(n * 4), at = new Float32Array(n * 4), fly = new Float32Array(n * 4), col = new Float32Array(n * 4), all = flock();
    let last = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 4, s = signs[i];
      if (s) { pos.set([...s.at, s.size], o); at.set([s.yaw, s.sway, r(), ink.atlas.slot(s.char)], o); fly.set([0.02 + i * 0.03 + r() * 0.05, 2.6, 0.5, 0], o); col.set([...s.color, 1], o); }
      else {
        const j = i - signs.length, side = r.bell() * 1.35;
        pos.set([side * 10, 1.0 + r() * 7.5, 26 + r() * 5, 0.30 + 0.34 * r()], o); at.set([0, 0, r(), ink.atlas.slot(all[j % all.length])], o);
        fly.set([0.95 * (j / crowd) + r() * 0.12, r.range(1.8, 2.25), r.range(0.5, 1.6), 1], o); col.set([0.03, 0.034, 0.06, 1], o);
      }
      last = Math.max(last, fly[o] + fly[o + 1]);
    }
    this.over = last;
    g.setAttribute('iPos', new InstancedBufferAttribute(pos, 4)); g.setAttribute('iAt', new InstancedBufferAttribute(at, 4)); g.setAttribute('iFly', new InstancedBufferAttribute(fly, 4)); g.setAttribute('iCol', new InstancedBufferAttribute(col, 4));
    g.instanceCount = n;
    ctx.mesh(still(new Mesh(g, ctx.own(fxMaterial(WORD_VERT, WORD_FRAG, { ...ctx.app.pipe.fxUniforms, ...ink.atlas.uniforms, uTime: U.uTime, uWind: U.uWind, uFly: this.fly, uGoal: { value: new Vector3(...goal) } })))), 'fx'); ctx.own(g);
  }
}

// ---------------------------------------------------------------- footprints

const STEPS = 48;
const STEP_VERT = /* glsl */ `
precision highp float;
in vec2 corner; in float iId; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uStep[${STEPS}]; uniform vec4 uMore[${STEPS / 4}];
out vec2 vP; out float vA;
void main() {
  int i = int(iId + .5); vec4 s = uStep[i]; float k = uMore[i / 4][i % 4], side = sign(k), c = cos(s.w), n = sin(s.w);
  vec2 q = vec2(corner.x * .085 + side * .075, corner.y * .135); vec3 w = s.xyz + vec3(q.x * c + q.y * n, .035, q.y * c - q.x * n);
  vP = corner; vA = abs(k); vec4 v = viewMatrix * vec4(w, 1.);
  gl_Position = vA < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * vec4(v.xyz * .994, 1.);
}`;
const STEP_FRAG = /* glsl */ `
precision highp float;
in vec2 vP; in float vA; uniform sampler2D uNoise; uniform vec4 uInk4; layout(location = 0) out vec4 o;
void main() {
  float r = texture(uNoise, vP * .21 + vA * 3.7).r - .5, sole = length((vP - vec2(0., .28)) * vec2(1.15, 1.55)), heel = length((vP + vec2(0., .62)) * vec2(1.45, 2.9)), d = min(sole, heel) + r * .22;
  float a = smoothstep(1.0, .72, d) * min(vA, 1.) * uInk4.a; if (a < .01) discard; o = vec4(uInk4.rgb * a, a);
}`;

/** Footprints: shaded hollows at night, ink on the white paper. A ring of 48, so the oldest disappear. */
export class Footprints {
  private readonly step = { value: new Float32Array(STEPS * 4) };
  private readonly more = { value: new Float32Array(STEPS) };
  private readonly ink = new Vector4(0.13, 0.20, 0.42, 0.62);
  private i = 0; private side = 1;
  constructor(ctx: SceneCtx) {
    const g = quad(); g.setAttribute('iId', new InstancedBufferAttribute(Float32Array.from({ length: STEPS }, (_, i) => i), 1)); g.instanceCount = STEPS;
    ctx.mesh(still(new Mesh(g, ctx.own(paintMaterial(STEP_VERT, STEP_FRAG, { uStep: this.step, uMore: this.more, uNoise: U.uNoise, uInk4: { value: this.ink } })))), 'paint'); ctx.own(g);
  }
  add(x: number, y: number, z: number, yaw: number, strength = 1): void {
    const i = this.i, o = i * 4, a = this.step.value; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw;
    this.more.value[i] = this.side * strength; this.side = -this.side; this.i = (i + 1) % STEPS;
  }
  /** How strong, and in which colour. */
  tone(r: number, g: number, b: number, a: number): void { this.ink.set(r, g, b, a); }
  clear(): void { this.more.value.fill(0); }
}

// ---------------------------------------------------------------- a roof loses its patience

/** Snow comes off a roof onto somebody's hood, stays there like a hat, and is shaken off. */
export class Plop {
  private readonly heap: Mesh; private readonly hat: Mesh; private on = false; private who: Vector3 | null = null;
  constructor(private readonly ctx: SceneCtx) {
    const g = new Geo(77), r = rng(8), h = new Geo(78);
    g.group(() => { for (let i = 0; i < 9; i++) g.ico(r.range(0.06, 0.15), 1).noise(0.02, 3).scale(1.2, 0.8, 1).move(r.bell() * 0.24, r.bell() * 0.13, r.bell() * 0.16); }, { kind: 'snow', color: '#fbf7ee', oneId: true });
    h.group(() => { h.sphere(0.5, { seg: 12 }).warp((p) => { if (p[1] < 0) p[1] = 0; }).scale(0.34, 0.30, 0.34); h.ico(0.06, 1).move(0.05, 0.14, 0.02); }, { kind: 'snow', color: '#fbf7ee', oneId: true });
    this.heap = ctx.prop(g); this.hat = ctx.prop(h); this.heap.visible = this.hat.visible = false;
    ctx.onUpdate(() => { if (this.on && this.who) this.hat.position.set(this.who.x, this.who.y + 0.925, this.who.z); });
  }
  async fall(at: Vector3): Promise<void> {
    const { heap, hat, ctx } = this, x = at.x, y = at.y, z = at.z; this.who = at; heap.visible = true; heap.scale.setScalar(1);
    await ctx.tween(0.34, (k) => { heap.position.set(x, y + 2.9 - 1.95 * k * k, z); heap.rotation.set(k * 0.5, k * 0.9, 0); });
    this.on = hat.visible = true; hat.scale.setScalar(1);
    void ctx.tween(0.26, (k) => { heap.position.set(x, y + 0.92 - 0.86 * k, z); heap.scale.set(1 + 0.9 * k, 1 - 0.72 * k, 1 + 0.9 * k); }).then(() => ctx.tween(5, (k) => { heap.scale.set(1.9 + 0.2 * k, 0.28 * (1 - k) + 0.01, 1.9 + 0.2 * k); })).then(() => { heap.visible = false; });
  }
  /** It slides off to one side. */
  async shake(): Promise<void> {
    const { hat, ctx } = this, p = hat.position, x = p.x, y = p.y, z = p.z; this.on = false;
    await ctx.tween(0.42, (k) => { p.set(x + 0.34 * k, y - 0.88 * k * k, z + 0.10 * k); hat.rotation.z = -1.6 * k; hat.scale.setScalar(1 - 0.35 * k); });
    hat.visible = false; hat.rotation.z = 0;
  }
}

// ---------------------------------------------------------------- the star on the summit

const STAR_VERT = /* glsl */ `
precision highp float;
in vec2 corner; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uAt; uniform vec2 uStar; out vec2 vP; out float vDep;
void main() { vec4 v = viewMatrix * vec4(uAt, 1.); vDep = -v.z; vP = corner; v.xy += corner * uStar.y; gl_Position = uStar.x < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * v; }`;
const STAR_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in float vDep; uniform vec2 uStar; uniform float uTime; layout(location = 0) out vec4 o;
void main() {
  if (hiddenAt(vDep - 4.)) discard;
  float t = uTime, b = 1. + .10 * sin(t * 3.1) + .06 * sin(t * 7.3), c = cos(.035 * sin(t * .7)), n = sin(.035 * sin(t * .7)); vec2 p = mat2(c, n, -n, c) * vP, q = abs(p), d = abs(vec2(p.x + p.y, p.x - p.y)) * .7071;
  float ray = max(0., 1. - q.y / b) * exp(-q.x * (38. + 60. * q.y)) + max(0., 1. - q.x * 1.5 / b) * exp(-q.y * (44. + 70. * q.x)) + .45 * (max(0., 1. - d.x * 2.4) * exp(-d.y * 70.) + max(0., 1. - d.y * 2.4) * exp(-d.x * 70.)), r = length(p), a = (ray + 1.2 * exp(-r * r * 260.)) * smoothstep(1., .6, r) * uStar.x;
  o = vec4(vec3(1., .88, .58) * a, min(a, 1.) * .35);
}`;
/** Eight rays of a brush: the lantern on the very top is the star of a tree of lights. */
export class Star {
  private readonly u = new Vector2(1, 5.2);
  constructor(ctx: SceneCtx, at: V3) {
    const g = quad(); g.instanceCount = 1;
    ctx.mesh(still(new Mesh(g, ctx.own(fxMaterial(STAR_VERT, STAR_FRAG, { ...ctx.app.pipe.fxUniforms, uTime: U.uTime, uAt: { value: new Vector3(...at) }, uStar: { value: this.u } })))), 'fx'); ctx.own(g);
  }
  /** 0 out, 1 burning, more = just being lit. */
  set power(k: number) { this.u.x = Math.min(1.4, k); this.u.y = 5.2 * (0.6 + 0.4 * k); }
}

// ---------------------------------------------------------------- smoke over the last house

const SMOKE_VERT = /* glsl */ `
precision highp float;
in vec2 st; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uAt; uniform float uTime, uLean; out vec2 vS; out float vDep;
void main() {
  float t = st.y, s = uTime; vec3 p = uAt + vec3(t * t * (1.5 + 5. * uLean) + (.10 + .42 * t) * sin(t * 5.2 - s * .55) * t, t * 4.6 * (1. - .35 * min(uLean, 1.)), 0.);
  vec4 v = viewMatrix * vec4(p, 1.); v.x += st.x * (.13 + .85 * pow(t, .8)); vS = st; vDep = -v.z; gl_Position = projectionMatrix * v;
}`;
const SMOKE_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vS; in float vDep; uniform sampler2D uNoise; uniform float uTime, uSmoke; uniform vec4 uNight; layout(location = 0) out vec4 o;
void main() {
  if (uSmoke < .01 || hiddenAt(vDep)) discard;
  float t = vS.y, a = texture(uNoise, vec2(vS.x * .10 + .3, t * .34 - uTime * .045)).r, b = texture(uNoise, vec2(vS.x * .23 + .1, t * .9 - uTime * .085)).g, e = 1. - smoothstep(.30 + .55 * a, 1., abs(vS.x));
  float k = e * smoothstep(.28, .66, a * .55 + b * .45 + .10 * (1. - t)) * smoothstep(0., .07, t) * pow(1. - t, 1.35) * uSmoke;
  vec3 c = mix(vec3(.42, .42, .45), mix(vec3(.80, .62, .52), vec3(.42, .50, .68), smoothstep(0., .30, t)), uNight.x); k *= mix(.55, .62, uNight.x); o = vec4(c * k, k);
}`;
/** Somebody is still up: a thread of smoke. */
export class Smoke {
  readonly amount = { value: 1 }; readonly lean = { value: 0.12 };
  constructor(ctx: SceneCtx, at: V3) {
    const n = 22, g = new BufferGeometry(), st = new Float32Array((n + 1) * 4), ix: number[] = [];
    for (let i = 0; i <= n; i++) { st.set([-1, i / n, 1, i / n], i * 4); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('st', new BufferAttribute(st, 2)); g.setIndex(ix);
    ctx.mesh(still(new Mesh(g, ctx.own(fxMaterial(SMOKE_VERT, SMOKE_FRAG, { ...ctx.app.pipe.fxUniforms, uTime: U.uTime, uNoise: U.uNoise, uNight: U.uNight, uAt: { value: new Vector3(...at) }, uLean: this.lean, uSmoke: this.amount })))), 'fx'); ctx.own(g);
  }
}
