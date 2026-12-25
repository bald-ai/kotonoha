/**
 * Act III: everything that shines. Lamps belong to groups; a group is one number (0 = off, 1 = on) in a uniform, so a whole string of lights,
 * or the whole town, goes on and off without touching a single vertex. Each scene has its own list of groups, 0..29 (a3s4.lamps.ts: G).
 *
 *   const L = new Lights(ctx);                         // in build(), before anything that glows
 *   L.bulb([x, y, z], G.strMoka, { t: 0.4 });          // small round bulbs: strings, tree
 *   L.paper.lathe(...)                                 // paper lanterns, windows, screens: colour = colour of the light, uv.x = group (use L.mark)
 *   L.build();
 *   void L.fade(G.strMoka, 1, 1.2, 'climb');           // lights run along the string
 *
 * Lamp letters: `new LampLetters(ctx, 90)`. One lamp = one katakana on a round paper lamp in a brass ring. They hang on signs, get unscrewed, fly, rise.
 * On something that moves (the panel of a cabin): place them in its own frame, then letters.ride(matrix) every frame while it moves.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, Sphere, Vector3, Euler } from 'three';
import type { SceneCtx } from '../core/scene';
import { fxMaterial, U, worldMaterial } from '../core/materials';
import { FX_HIDE } from '../core/look';
import { ease } from '../core/ease';
import { circle, Geo, rgb, type Col, type Part, type V3 } from '../kit/geo';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { verticalForm } from '../lang';
import { perStage } from '../kit/shine';
export { perStage, SHINE } from '../kit/shine';

const N = 30;

export class Lights {
  /** Brightness of every group. */
  readonly on = new Float32Array(N);
  /** How far a group has run along its own length (t of its bulbs), 0..1. */
  readonly run = new Float32Array(N).fill(1);
  /** How short the flash is when a lamp comes on while the light runs along its group: 26 for a string of 15 lamps, more for hundreds. */
  readonly pops = new Float32Array(N).fill(26);
  readonly u = { uOn: { value: this.on }, uRun: { value: this.run }, uPop: { value: this.pops } };
  /** Paper that shines: colour = colour of its light. Always wrap in mark(). */
  readonly paper: Geo;
  private readonly bulbs: number[] = [];
  private readonly glows: number[] = [];
  constructor(readonly ctx: SceneCtx, readonly dirtyWhenOff = 0.34) { this.paper = ctx.geo(81); this.paper.paint({ kind: 'paper', line: 'normal' }); }

  /** Gives a part of L.paper its group. */
  mark(part: Part, group: number, t = 0): Part { const g = this.paper; for (let v = part.v0; v < part.v1; v++) { g.uvs[v * 2] = group; g.uvs[v * 2 + 1] = t; } return part; }
  bulb(at: V3, group: number, o: { t?: number; color?: Col; size?: number; word?: number; glow?: number } = {}): void {
    const c = rgb(o.color ?? '#ffcf7a'); this.bulbs.push(at[0], at[1], at[2], o.size ?? 0.085, group, o.t ?? 0, c[0], c[1], c[2], o.word ?? 63);
    if (o.glow !== 0) this.glow(at, o.glow ?? 0.42, o.color ?? '#ffb455', group, o.t ?? 0);
  }
  /** Soft light in the air around a lamp. */
  glow(at: V3, r: number, color: Col, group: number, t = 0): void { const c = rgb(color); this.glows.push(at[0], at[1], at[2], r, c[0], c[1], c[2], group, t); }

  build(): void {
    const { ctx } = this;
    if (this.paper.nv) {
      const m = perStage(worldMaterial({ head: '//LAMP', uniforms: this.u, vert: 'vG = uv;', surface: 'vec3 own = C;', frag: PAPER_SURF }), '//LAMP', 'out vec2 vG;', `in vec2 vG; uniform float uOn[${N}]; uniform float uRun[${N}];`);
      ctx.add(this.paper, { material: ctx.own(m), shadow: false });
    }
    const n = this.bulbs.length / 10;
    if (n) {
      const g = new Geo(82); g.ico(1, 1, { kind: 'paper', line: 'thin' });
      const mesh = ctx.instances(g, Array.from({ length: n }, (_, i) => ({ at: [this.bulbs[i * 10], this.bulbs[i * 10 + 1], this.bulbs[i * 10 + 2]] as V3, scale: this.bulbs[i * 10 + 3], word: this.bulbs[i * 10 + 9] })), {
        shadow: false, material: ctx.own((() => {
          const m = perStage(worldMaterial({ inst: true, head: '//LAMP', uniforms: this.u, vert: BULB_VERT, frag: BULB_SURF }), '//LAMP', `in vec4 iBulb; out vec4 vB; uniform float uOn[${N}]; uniform float uRun[${N}]; uniform float uPop[${N}];`, 'in vec4 vB;'); return m;
        })()),
      });
      const a = new Float32Array(n * 4), col = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const o = i * 10; a[i * 4] = this.bulbs[o + 6]; a[i * 4 + 1] = this.bulbs[o + 7]; a[i * 4 + 2] = this.bulbs[o + 8]; a[i * 4 + 3] = this.bulbs[o + 4] + Math.min(0.999, this.bulbs[o + 5] * 0.999); }
      void col; mesh.geometry.setAttribute('iBulb', new InstancedBufferAttribute(a, 4));
    }
    const k = this.glows.length / 9;
    if (k) {
      const g = new InstancedBufferGeometry(), p = new Float32Array(k * 4), c = new Float32Array(k * 4);
      g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      for (let i = 0; i < k; i++) { const o = i * 9; for (let j = 0; j < 4; j++) p[i * 4 + j] = this.glows[o + j]; for (let j = 0; j < 3; j++) c[i * 4 + j] = this.glows[o + 4 + j]; c[i * 4 + 3] = this.glows[o + 7] + Math.min(0.999, this.glows[o + 8] * 0.999); }
      g.setAttribute('iPos', new InstancedBufferAttribute(p, 4)); g.setAttribute('iCol', new InstancedBufferAttribute(c, 4)); g.instanceCount = k;
      const m = new Mesh(g, ctx.own(fxMaterial(GLOW_VERT, GLOW_FRAG, { ...this.u, uTime: U.uTime, uNight: U.uNight, ...ctx.app.pipe.fxUniforms })));
      m.frustumCulled = false; ctx.mesh(m, 'fx');
    }
  }
  /** Brightness of a group over time. 'climb': its lamps come on one after the other. */
  async fade(group: number, to: number, seconds = 0.8, how: 'fade' | 'climb' = 'fade'): Promise<void> {
    const { on, run } = this, a = on[group];
    if (how === 'climb') { on[group] = Math.max(on[group], to); run[group] = 0; await this.ctx.tween(seconds, (k) => { run[group] = k; }, ease.linear); run[group] = 1; return; }
    run[group] = 1; await this.ctx.tween(seconds, (k) => { on[group] = a + (to - a) * k; });
  }
  set(group: number, to: number): void { this.on[group] = to; this.run[group] = 1; }
}
const PAPER_SURF = /* glsl */ `
{ int gi = int(vG.x + .5); float a = uOn[gi] * smoothstep(-.02, .02, uRun[gi] - vG.y + .021) * (.95 + .05 * sin(uTime * 6.3 + W.x * 3.) * sin(uTime * 2.9 + W.z * 5.));
  float rib = .92 + .08 * smoothstep(.25, .5, abs(fract(W.y * 9.) - .5)), core = .82 + .30 * smoothstep(.2, 1., abs(dot(N, normalize(uEye - W))));
  vec3 dark = mix(vec3(.30, .35, .46), own * .55, .4), bright = mix(own, vec3(1., .95, .80), .30 * core) * core * rib * 1.12;
  C = uNight.x < .02 ? mix(vec3(.9), own, .35 + .5 * a) : mix(shine(dark, N, W), shine(bright * mix(vec3(.62, .40, .26), vec3(1.), min(a, 1.)), N, W), smoothstep(0., .3, a)); tone *= 1. - .75 * a; lum = 0.; }`;
const BULB_VERT = /* glsl */ `
{ int gi = int(iBulb.w); float t = fract(iBulb.w) / .999, past = uRun[gi] - t; float a = uOn[gi] * smoothstep(-.004, .004, past + .0041);
  float pop = a * exp(-max(past, 0.) * uPop[gi]) * step(uRun[gi], .9999); vec3 c0 = instanceMatrix[3].xyz; wp = c0 + (wp - c0) * (1. + .9 * pop);
  float tw = .86 + .14 * sin(uTime * (2.1 + fract(t * 57.3) * 2.) + t * 400.); vB = vec4(iBulb.rgb, a * tw + pop); }`;
const BULB_SURF = /* glsl */ `
{ vec3 hot = mix(vB.rgb, vec3(1., .97, .86), .45 + .4 * min(vB.a, 1.) * abs(N.z)); C = mix(shine(mix(vec3(.30, .32, .40), vB.rgb * .4, .4), N, W), shine(hot * mix(vec3(.75, .45, .28), vec3(.7 + .5 * vB.a), min(vB.a, 1.)), N, W), smoothstep(0., .3, vB.a)); if (uNight.x < .5) C = mix(vB.rgb * .75 + .2, vB.rgb, .5); tone *= 1. - .8 * min(vB.a, 1.); lum = 0.; }`;
const GLOW_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iPos; in vec4 iCol; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uOn[${N}]; uniform float uRun[${N}]; uniform float uPop[${N}]; uniform float uTime; uniform vec4 uNight;
out vec2 vP; out vec4 vC; out float vDep;
void main() {
  int gi = int(iCol.a); float t = fract(iCol.a) / .999, past = uRun[gi] - t, a = uOn[gi] * smoothstep(-.004, .004, past + .0041), pop = a * exp(-max(past, 0.) * uPop[gi] * .8) * step(uRun[gi], .9999);
  a = (a * (.9 + .1 * sin(uTime * 5. + iPos.x * 7. + t * 90.)) + pop * 1.1) * uNight.x;
  vP = position.xy; vC = vec4(iCol.rgb * a * .62, min(a, 1.4) * .46); vec4 p = viewMatrix * vec4(iPos.xyz, 1.); vDep = -p.z - .25;
  p.xy += position.xy * iPos.w * (1. + pop * .7) * step(.004, a); gl_Position = projectionMatrix * p;
}`;
const GLOW_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in vec4 vC; in float vDep; layout(location = 0) out vec4 o;
// Light covers a little of what is behind it: many lamps close together grow into amber, never into white.
void main() { float r = length(vP), a = max(0., 1. - r); if (a <= 0. || hiddenAt(vDep)) discard; o = vC * (a * a * (.35 + .65 * a)); }`;

// ───────────────────────────────────────────────────────────── lamp letters

const m4 = new Matrix4(), q = new Quaternion(), qr = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), sv = new Vector3(), pv = new Vector3(), Z = new Vector3(0, 0, 1);
const INKC: V3 = [0.055, 0.06, 0.075];
export class Lamp {
  readonly pos = new Vector3();
  yaw = 0; lean = 0; roll = 0; size = 0.4; grow = 1;
  /** 0 = no current, 1 = shining. */ lit = 0;
  readonly hue = new Vector3(1, 0.8, 0.45);
  word = 63;
  char = '';
  /** Written from top to bottom: the long mark stands upright. */ upright = false;
  /** How much of its letter is there: 0 = an empty socket. */ ink = 1;
  /** Free for its owner. */ tag = '';
  constructor(private readonly owner: LampLetters, readonly index: number) {}
  at(x: number, y: number, z: number): this { this.pos.set(x, y, z); return this; }
  color(c: Col): this { const v = rgb(c); this.hue.set(v[0], v[1], v[2]); return this; }
  /** Something changed: write it to the buffers. */
  touch(): this { this.owner.write(this); return this; }
  /** Unscrews, flies in an arc, and is screwed in again. */
  async fly(to: { at: V3; yaw?: number; lean?: number; size?: number }, seconds = 0.8, up = 0.9): Promise<void> {
    const a = this.pos.clone(), y0 = this.yaw, l0 = this.lean, s0 = this.size, b = new Vector3(...to.at), y1 = to.yaw ?? y0, l1 = to.lean ?? 0, s1 = to.size ?? s0;
    await this.owner.ctx.tween(seconds, (k) => { this.pos.lerpVectors(a, b, k); this.pos.y += Math.sin(k * Math.PI) * up; this.yaw = y0 + (y1 - y0) * k; this.lean = l0 + (l1 - l0) * k; this.roll = Math.sin(k * Math.PI) * 0.6 + (1 - k) * 0 + (k < 1 ? Math.sin(k * 9) * 0.15 * (1 - k) : 0); this.size = s0 + (s1 - s0) * k; this.touch(); }, ease.inOut);
    this.roll = 0; this.touch();
  }
  hide(): this { this.grow = 0; return this.touch(); }
  show(): this { this.grow = 1; return this.touch(); }
  get visible(): boolean { return this.grow > 0; }
}
/** Up to `capacity` lamp letters: one draw call for the lamps, one (shared) for the letters. */
export class LampLetters {
  readonly list: Lamp[] = [];
  private readonly mesh: InstancedMesh;
  private readonly lamp: InstancedBufferAttribute;
  private readonly iaux: InstancedBufferAttribute;
  private readonly glyphs: InkGlyphs;
  private halo: { mesh: Mesh; pos: InstancedBufferAttribute; col: InstancedBufferAttribute; r: number } | null = null;
  /** `halo`: lamps that are lit have soft light in the air around them (radius in lamp sizes), and their colour even where nothing has a name yet. */
  constructor(readonly ctx: SceneCtx, readonly capacity: number, o: { halo?: number } = {}) {
    const g = new Geo(83);
    g.paint({ word: 63 });
    g.tube(circle(0.5, 20).map((p) => [p[0], p[1], 0.03] as V3), 0.052, { closed: true, sides: 5, color: '#c98f3c', kind: 'metal', line: 'bold' });
    g.lathe([[0.47, 0], [0.45, 0.05], [0.3, 0.115], [0, 0.14]], { sides: 22, color: '#ffffff', kind: 'paper', line: 'thin' }).rotX(Math.PI / 2);
    g.lathe([[0, -0.14], [0.3, -0.12], [0.47, 0]], { sides: 14, color: '#8a5c3c', kind: 'metal', line: 'thin' }).rotX(Math.PI / 2);
    g.cyl(0.09, 0.09, 0.09, { sides: 8, color: '#8a5c3c', kind: 'metal' }).move(0, 0.52, 0.0);
    const mat = perStage(worldMaterial({ inst: true, head: '//LAMP', vert: 'vL = iLamp;', frag: letterSurf(!!o.halo) }), '//LAMP', 'in vec4 iLamp; out vec4 vL;', 'in vec4 vL;');
    this.mesh = ctx.instances(g, Array.from({ length: capacity }, () => ({ at: [0, -60, 0] as V3 })), { shadow: false, material: ctx.own(mat) });
    this.mesh.frustumCulled = false; this.mesh.boundingSphere = new Sphere(new Vector3(), 1e4); this.mesh.count = 0;
    this.lamp = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4); this.mesh.geometry.setAttribute('iLamp', this.lamp);
    this.iaux = this.mesh.geometry.getAttribute('iaux') as InstancedBufferAttribute;
    this.glyphs = ink.signs(ctx, capacity);
    if (o.halo) {
      const h = new InstancedBufferGeometry(), pos = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4), col = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
      h.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); h.setIndex([0, 1, 2, 0, 2, 3]); h.setAttribute('iPos', pos); h.setAttribute('iCol', col); h.instanceCount = 0;
      const m = new Mesh(h, ctx.own(fxMaterial(HALO_VERT, GLOW_FRAG, { uTime: U.uTime, uNight: U.uNight, ...ctx.app.pipe.fxUniforms }))); m.frustumCulled = false; ctx.mesh(m, 'fx'); this.halo = { mesh: m, pos, col, r: o.halo };
    }
  }
  add(char: string, o: { at: V3; size?: number; yaw?: number; lean?: number; word?: number; color?: Col; lit?: number; upright?: boolean; tag?: string }): Lamp {
    if (this.list.length >= this.capacity) throw new Error('LampLetters is full');
    const l = new Lamp(this, this.list.length); this.list.push(l); this.limit();
    this.glyphs.add(char, { position: o.at, size: 0.3, style: 'ink', color: INKC, wet: 0 });
    l.char = char; l.pos.set(...o.at); l.size = o.size ?? 0.4; l.yaw = o.yaw ?? 0; l.lean = o.lean ?? 0; l.word = o.word ?? 63; l.lit = o.lit ?? 0; l.upright = !!o.upright; l.tag = o.tag ?? '';
    if (o.color) l.color(o.color);
    return l.touch();
  }
  /** A whole word side by side (or hanging down), centred. */
  text(text: string, o: { at: V3; size?: number; yaw?: number; gap?: number; word?: number; color?: Col; lit?: number; down?: boolean; tag?: string }): Lamp[] {
    const cs = [...text].filter((c) => c !== ' ' && c !== '・'), s = o.size ?? 0.4, step = s * (o.gap ?? 1.08), yaw = o.yaw ?? 0, c = Math.cos(yaw), si = Math.sin(yaw);
    return cs.map((ch, i) => { const d = (i - (cs.length - 1) / 2) * step; return this.add(ch, { ...o, upright: !!o.down, at: o.down ? [o.at[0], o.at[1] - d, o.at[2]] : [o.at[0] + c * d, o.at[1], o.at[2] - si * d] }); });
  }
  /** The whole group sits on something that moves: lamps and letters go along with one matrix, their own places stay as they are. */
  ride(m: Matrix4): void { for (const x of this.halo ? [this.mesh, this.glyphs.mesh, this.halo.mesh] : [this.mesh, this.glyphs.mesh]) { x.matrixWorldAutoUpdate = true; x.matrixWorld.copy(m); } }
  /** Draw only the first n lamps (the ones for the close-up come last and are far away most of the time). */
  limit(n = this.list.length): void { this.mesh.count = Math.min(n, this.list.length); if (this.halo) (this.halo.mesh.geometry as InstancedBufferGeometry).instanceCount = this.mesh.count; }
  /** Turns a lamp into another letter. */
  setChar(l: Lamp, char: string): void { if (l.char === char) return; l.char = char; this.glyphs.setChar(l.index, char); l.touch(); }
  write(l: Lamp): void {
    const i = l.index, s = Math.max(1e-4, l.size * l.grow);
    e.set(-l.lean, l.yaw, l.roll); q.setFromEuler(e);
    m4.compose(l.pos, q, sv.setScalar(s)); m4.toArray(this.mesh.instanceMatrix.array, i * 16); this.mesh.instanceMatrix.needsUpdate = true;
    this.lamp.setXYZW(i, l.lit, l.hue.x, l.hue.y, l.hue.z); this.lamp.needsUpdate = true;
    const word = this.halo && l.lit > 0.04 ? 63 : l.word; if (this.iaux.getX(i) !== word) { this.iaux.setX(i, word); this.iaux.needsUpdate = true; }
    if (this.halo) { const h = this.halo, k = Math.max(0, l.lit); h.pos.setXYZW(i, l.pos.x, l.pos.y, l.pos.z, k > 0.02 && l.grow > 0.03 ? s * h.r : 0); h.col.setXYZW(i, l.hue.x * k * 0.55, l.hue.y * k * 0.55, l.hue.z * k * 0.55, Math.min(k, 1.3) * 0.44); h.pos.needsUpdate = h.col.needsUpdate = true; }
    // the letter lies a little in front of the paper; the long mark turns when it is written downwards
    if (l.upright && verticalForm(l.char) === 'bar') q.multiply(qr.setFromAxisAngle(Z, -Math.PI / 2));
    pv.set(0, -0.01 * s, 0.165 * s).applyQuaternion(q);
    this.glyphs.place(i, [l.pos.x + pv.x, l.pos.y + pv.y, l.pos.z + pv.z], [q.x, q.y, q.z, q.w], s * 0.76);
    this.glyphs.setOpacity(i, l.grow > 0.03 ? l.ink : 0);
  }
}
const HALO_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iPos; in vec4 iCol; uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; uniform vec4 uNight; out vec2 vP; out vec4 vC; out float vDep;
void main() { vP = position.xy; vC = iCol * (uNight.x * (.94 + .06 * sin(uTime * 4. + iPos.x * 5.))); vec4 p = viewMatrix * modelMatrix * vec4(iPos.xyz, 1.); vDep = -p.z - .3; p.xy += position.xy * iPos.w; gl_Position = projectionMatrix * p; }`;
/** `ember`: a lamp that burns low glows like an ember instead of turning grey. */
const letterSurf = (ember: boolean): string => /* glsl */ `
if (kind == 4) { lum = 0.; float a = clamp(vL.x, 0., 1.3), f = .97 + .03 * sin(uTime * 7. + W.x * 9.), edge = smoothstep(1., .55, abs(dot(N, normalize(uEye - W))));
  tone *= .55 - .4 * min(a, 1.); vec3 dim = vec3(.40, .46, .58), hot = mix(vL.yzw, vec3(1., .95, .80), .30 * (1. - edge)) * (1.0 - .20 * edge) * f${ember ? ' * mix(vec3(.66, .42, .28), vec3(1.), min(a, 1.))' : ''};
  C = uNight.x > .02 ? mix(shine(dim, N, W), shine(hot, N, W), ${ember ? 'smoothstep(0., .3, a)' : 'min(a, 1.)'}) : mix(vec3(.93, .92, .88), vL.yzw, .5 * a); }`;
