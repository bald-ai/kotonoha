/**
 * Paper lights with a sound written on them, as on the ferry's boards (a2s1.heard.ts): here every cloth of a ribbon has one on a thread.
 *
 *   const l = lamps.add('ni');  l.hook(x, y, z);  l.sizeTo = 0.6;  l.litTo = 1;       // hangs, swings, glows
 *   l.say('wa')                                                                        // the paper turns round: another sound
 *
 * One draw call for all of them and one for their glow. Nothing is made during play.
 */
import { keep } from '../core/keep';
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, type InstancedMesh, type IUniform, type RawShaderMaterial } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, live, U, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, type V3 } from '../kit/geo';

const TILES = 8, ROWS = 4;
const V_HEAD = 'in vec4 iLit; out vec4 vLit; out vec3 vObj;';
const V_BODY = /* glsl */ `
{ vLit = iLit; vObj = position;
  if (position.z > 9.) {
    vec3 top = (instanceMatrix * vec4(0., .54, 0., 1.)).xyz, end = vec3(instanceMatrix[0].w, instanceMatrix[1].w, instanceMatrix[2].w); float s = position.y, L = distance(top, end);
    vec3 c = mix(top, end, s), d = normalize(end - top + vec3(1e-4, 1e-4, 0.)), side = normalize(cross(d, uFwd));
    wp = c + side * position.x * .012 * step(.02, L) * step(.05, iLit.w); vObj = vec3(9.); n = -uFwd;
  } }`;
const F_HEAD = 'in vec4 vLit; in vec3 vObj; uniform sampler2D uSyl;';
const F_BODY = /* glsl */ `
{ float iz = 24. / dep; vec3 V = normalize(uEye - W);
  if (vObj.x > 8.) { oA = vec4(vec3(.62, .52, .40), .85); oB = vec4(iz, 0., 900., 0.); return; }
  float lit = vLit.y, hue = vLit.z, face = max(dot(N, V), 0.), am = max(hue, 0.), bl = max(-hue, 0.), up = vObj.y;
  if (luma(C) < .4) { oA = vec4(mix(C, C + vec3(.30, .15, .04) * am, lit), .74); oB = vec4(iz, vAux.x, 900., 14.); return; }
  float core = smoothstep(.15, 1., face) * (.80 + .20 * (1. - abs(up) * 1.6)), rib = smoothstep(.34, .46, abs(fract(up * 9.) - .5)) * smoothstep(.95, .45, abs(up) * 1.9);
  vec3 pap = mix(vec3(.74, .75, .77), vec3(.955, .945, .91), core), amb = mix(vec3(.90, .46, .15), vec3(1., .92, .66), pow(core, 1.35)), blu = mix(vec3(.20, .42, .80), vec3(.80, .92, 1.), pow(core, 1.2));
  vec3 col = mix(mix(pap, blu, bl * (.35 + .65 * lit)), amb, am * (.30 + .70 * lit)); col *= 1. - rib * .13; col *= .94 + .14 * nf.r; col *= mix(mix(1., .72, uNight.x * step(.5, vRevX.x)), 1., max(min(lit, 1.), abs(hue)));
  if (vObj.z > 0. && vLit.x >= 0.) {
    vec2 b = vec2(vObj.x / .92 + .5, .5 - (up + .01) / .74);
    if (b.x > .01 && b.x < .99 && b.y > .01 && b.y < .99) { vec2 cell = vec2(mod(vLit.x, ${TILES}.), floor(vLit.x / ${TILES}. + .001)); float t = texture(uSyl, (cell + b) / vec2(${TILES}., ${ROWS}.), -.7).r; col = mix(col, mix(vec3(.10, .09, .12), vec3(.16, .07, .03), am), smoothstep(.28, .62, t) * .94); }
  }
  oA = vec4(col, .05 + .10 * (1. - face)); oB = vec4(iz, vAux.x, 900., 15.); return; }`;
const G_VERT = /* glsl */ `
precision highp float; in vec3 position; in vec4 iAt; in vec4 iLit; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; out vec2 vP; out vec3 vC; out float vDep;
void main() { float k = iLit.y * abs(iLit.z), f = .95 + .05 * sin(uTime * 6. + iAt.x * 5.) * sin(uTime * 2.7 + iAt.z); vP = position.xy; vC = (iLit.z > 0. ? vec3(1., .58, .20) : vec3(.26, .50, .95)) * k * f;
  vec4 p = viewMatrix * vec4(iAt.xyz, 1.); vDep = -p.z - iAt.w * .7; p.xy += position.xy * iAt.w * 2.6 * step(.01, k); gl_Position = projectionMatrix * p; }`;
const G_FRAG = 'precision highp float;' + FX_HIDE + /* glsl */ `
in vec2 vP; in vec3 vC; in float vDep; uniform vec4 uNight; layout(location = 0) out vec4 o;
void main() { float r = length(vP), a = max(0., 1. - r); if (a <= 0. || hiddenAt(vDep)) discard; a = a * a * (.22 + .78 * a * a) * mix(.30, 1., smoothstep(.09, .22, r)); o = vec4(vC * a * uNight.x, 0.); } // the paper itself stays legible`;

export class Lamp {
  x = 0.5; y = -60.5; z = 0.5; vx = 0.5; vy = 0.5; vz = 0.5; hx = 0.5; hy = -60.5; hz = 0.5;
  size = 0.001; sizeTo = 0.001; lit = 0.001; litTo = 0.001; hue = 0.001; hueTo = 0.001; tile = -1; next = -1; turn = 0.001; cord = 0.1001;
  constructor(readonly i: number, readonly own: Lamps) { this.vx = this.vy = this.vz = 0; }
  /** Hangs from this point. */
  hook(x: number, y: number, z: number): void { this.hx = x; this.hy = y; this.hz = z; }
  /** Another sound on the same paper: it turns round once, and it is there. */
  say(s: string, now = false): void { const t = this.own.tile(s); if (this.tile === t || this.next === t) return; if (now || this.tile < 0) { this.tile = t; this.next = -1; } else { this.next = t; this.turn = 0.001; } }
  jump(): void { this.x = this.hx; this.y = this.hy - this.cord - this.sizeTo * 0.54; this.z = this.hz; this.vx = this.vy = this.vz = 0; this.size = this.sizeTo; this.lit = this.litTo; this.hue = this.hueTo; }
}

export class Lamps {
  readonly list: Lamp[] = []; readonly mesh: InstancedMesh; readonly glow: Mesh;
  /** Extra wind, 0..1. */
  gust = 0;
  private readonly lit: InstancedBufferAttribute; private readonly at: InstancedBufferAttribute;
  private readonly syl = new Map<string, number>(); private readonly pen: CanvasRenderingContext2D; private readonly tex: IUniform<WebGLTexture | null> = { value: null }; private t = 0;
  constructor(readonly ctx: SceneCtx, readonly max: number) {
    const c = document.createElement('canvas'); c.width = TILES * 128; c.height = ROWS * 128; this.pen = c.getContext('2d', { willReadFrequently: true })!; this.pen.fillStyle = '#000'; this.pen.fillRect(0, 0, c.width, c.height);
    const k = ctx.geo(71); k.paint({ word: CH_ALWAYS, line: 'normal' });
    k.group(() => {
      k.lathe([[0.17, -0.455], [0.375, -0.365], [0.49, -0.13], [0.49, 0.13], [0.375, 0.365], [0.17, 0.455]], { sides: 12, crease: 180, color: '#ffffff', kind: 'paper' });
      k.cyl(0.19, 0.19, 0.07, { sides: 8, color: '#1b191d', kind: 'wood' }).move(0, -0.52, 0); k.cyl(0.19, 0.19, 0.07, { sides: 8, color: '#1b191d', kind: 'wood' }).move(0, 0.45, 0);
    });
    { const s = k.begin({ kind: 'matte', color: '#fff', line: 'thin' }), a = k.v(-1, 0, 10), b = k.v(1, 0, 10), d = k.v(1, 1, 10), e = k.v(-1, 1, 10); k.q(a, b, d, e); k.end(s); }
    const geo = k.bake(), zero = () => new InstancedBufferAttribute(new Float32Array(max * 4), 4); this.lit = zero(); this.at = zero(); geo.setAttribute('iLit', this.lit);
    const m = worldMaterial({ inst: true, double: true, head: 'LIGHT_HEAD', vert: V_BODY, surface: F_BODY, uniforms: { uSyl: this.tex as IUniform } }); m.vertexShader = m.vertexShader.replace('LIGHT_HEAD', V_HEAD); m.fragmentShader = m.fragmentShader.replace('LIGHT_HEAD', F_HEAD); live(m, ['instanceMatrix', 'iaux', 'iLit']); // they always move: uniforms, no buffers
    this.mesh = ctx.instances(geo, Array.from({ length: max }, () => ({ at: [0, -60, 0] as V3 })), { material: ctx.own(m), shadow: false }); this.mesh.frustumCulled = false; this.mesh.name = 'sound lamps';
    const q = new InstancedBufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('iAt', this.at); q.setAttribute('iLit', this.lit); q.instanceCount = max;
    this.glow = new Mesh(q, ctx.own(live(fxMaterial(G_VERT, G_FRAG, { uTime: U.uTime, uNight: U.uNight, ...ctx.app.pipe.fxUniforms }), ['iAt', 'iLit'], 200))); this.glow.frustumCulled = false; ctx.mesh(this.glow, 'fx');
    const back = () => this.upload(); ctx.app.canvas.addEventListener('webglcontextrestored', back);
    ctx.own({ dispose: () => { ctx.app.canvas.removeEventListener('webglcontextrestored', back); if (this.tex.value) ctx.app.pipe.gl.deleteTexture(this.tex.value); } });
    ctx.onUpdate((dt) => this.update(dt));
  }
  tile(s: string): number { let i = this.syl.get(s); if (i === undefined) { i = this.syl.size; if (i >= TILES * ROWS) throw new Error('lamps: too many different sounds'); this.syl.set(s, i); } return i; }
  add(s: string): Lamp { if (this.list.length >= this.max) throw new Error('lamps: full'); const l = new Lamp(this.list.length, this); l.tile = this.tile(s); this.list.push(l); return l; }
  /** After every sound has been named once with tile() or add(). */
  async ready(fonts?: Promise<unknown>): Promise<void> {
    try { await fonts; } catch { /* the fallback font will do */ }
    const p = this.pen; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.font = "italic 400 84px Fell, 'IM Fell Double Pica', Georgia, serif";
    for (const [s, i] of this.syl) { const x = (i % TILES) * 128, y = Math.floor(i / TILES) * 128; p.fillStyle = '#000'; p.fillRect(x, y, 128, 128); p.fillStyle = '#fff'; p.strokeStyle = '#fff'; p.lineWidth = 1.6; const w = p.measureText(s).width, k = Math.min(1, 112 / w); p.save(); p.translate(x + 64, y + 82); p.scale(k, 1); p.fillText(s, 0, 0); p.strokeText(s, 0, 0); p.restore(); }
    keep(p.canvas as HTMLCanvasElement); this.upload(); this.mesh.count = this.list.length;
  }
  private upload(): void {
    const gl = this.ctx.app.pipe.gl, T = gl.TEXTURE_2D, t = (this.tex.value = gl.createTexture()!);
    gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(T, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, this.pen.canvas); gl.generateMipmap(T);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.ctx.app.pipe.lean.unit15();
  }
  jump(): void { for (const l of this.list) l.jump(); }
  private update(dt: number): void {
    this.t += dt; const { t, list } = this, M = this.mesh.instanceMatrix.array as Float32Array, a = this.lit.array as Float32Array, g = this.at.array as Float32Array, h = Math.min(dt, 0.05), kS = 1 - Math.exp(-9 * dt), kL = 1 - Math.exp(-5 * dt), kH = 1 - Math.exp(-6 * dt); let any = false;
    for (let i = 0; i < list.length; i++) {
      const l = list[i], o = i * 16, q = i * 4; if (l.sizeTo < 0.002 && l.size < 0.012 && M[o + 13] === -60) continue; // folded away: nothing moves
      l.size += (l.sizeTo - l.size) * kS; l.lit += (l.litTo - l.lit) * kL; l.hue += (l.hueTo - l.hue) * kH;
      const S = l.size < 0.012 ? 0 : l.size; if (S > 0) any = true;
      // a small thing on a thread: always a little behind
      const ty = l.hy - l.cord - l.size * 0.54, sw = 0.028 + this.gust * 0.16, tx = l.hx + Math.sin(t * 1.5 + i * 0.9) * sw, tz = l.hz + Math.cos(t * 1.1 + i * 1.7) * sw * 0.5; let left = h;
      while (left > 1e-5) { const e = Math.min(left, 1 / 90); left -= e; l.vx += ((tx - l.x) * 70 - l.vx * 5.5) * e; l.vy += ((ty - l.y) * 150 - l.vy * 9) * e; l.vz += ((tz - l.z) * 70 - l.vz * 6.5) * e; l.x += l.vx * e; l.y += l.vy * e; l.z += l.vz * e; }
      let ry = Math.sin(t * 0.9 + i * 2.1) * 0.12; if (l.next >= 0) { l.turn += dt * 5.2; if (l.turn > 0.5 && l.tile !== l.next) l.tile = l.next; if (l.turn >= 1) { l.turn = 0.001; l.next = -1; } else ry += l.turn * Math.PI * 2; }
      const rz = Math.max(-0.5, Math.min(0.5, (l.hx - l.x) * 1.1)), cr = Math.cos(rz), sr = Math.sin(rz), cy = Math.cos(ry), sy = Math.sin(ry);
      // the point where the thread is tied travels in the row of the matrix that nobody needs
      M[o] = cr * cy * S; M[o + 1] = sr * cy * S; M[o + 2] = -sy * S; M[o + 3] = l.hx; M[o + 4] = -sr * S; M[o + 5] = cr * S; M[o + 6] = 0; M[o + 7] = l.hy; M[o + 8] = cr * sy * S; M[o + 9] = sr * sy * S; M[o + 10] = cy * S; M[o + 11] = l.hz; M[o + 12] = l.x; M[o + 13] = S ? l.y : -60; M[o + 14] = l.z;
      if (a[q] !== l.tile || Math.abs(a[q + 1] - l.lit) > 0.004 || Math.abs(a[q + 2] - l.hue) > 0.004 || Math.abs(a[q + 3] - l.size) > 0.002) { a[q] = l.tile; a[q + 1] = l.lit; a[q + 2] = l.hue; a[q + 3] = l.size; }
      g[q] = l.x; g[q + 1] = S ? l.y : -60; g[q + 2] = l.z; g[q + 3] = l.size;
    }
    this.mesh.visible = this.glow.visible = any;
  }
}
