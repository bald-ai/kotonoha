/**
 * Lean — draws ordinary three.js meshes with plain WebGL 2 calls.
 *
 * three.js keeps the scene graph, the maths and the containers (Mesh, InstancedMesh, BufferGeometry, RawShaderMaterial, Texture).
 * Its renderer creates 5 to 12 KB of garbage per frame and looks everything up again for every object; this one creates none and
 * only does what our pictures need. What it understands:
 *   - Mesh / InstancedMesh with indexed triangles, any attributes (also interleaved and per-instance ones), drawRange, groups of objects
 *   - RawShaderMaterial with GLSL3: uniforms, defines, side, depthTest/Write, polygonOffset, NoBlending or CustomBlending
 *   - textures: three Texture / CanvasTexture / DataTexture, raw WebGLTexture (src/ink/gpu.ts makes targets that can be painted into)
 * New buffers, programs and textures are made when first drawn; warm() does it ahead of time.
 * A program is told a camera or a shared uniform only when that has changed since it was last told: in a quiet picture almost nothing is sent.
 *
 * three's own renderer is not in the game at all: it would add 350 KB.
 */
import {
  BackSide, ClampToEdgeWrapping, CustomBlending, DoubleSide, FloatType, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearMipmapNearestFilter, MaxEquation, MinEquation, MirroredRepeatWrapping, NearestFilter,
  NearestMipmapLinearFilter, NearestMipmapNearestFilter, NoBlending, NormalBlending, RedFormat, RepeatWrapping, ReverseSubtractEquation, RGFormat, SubtractEquation, UnsignedByteType,
  type BufferAttribute, type BufferGeometry, type IUniform, type InstancedBufferGeometry, type InstancedMesh, type InterleavedBuffer, type InterleavedBufferAttribute, type Mesh, type Object3D, type RawShaderMaterial, type Texture,
} from 'three';
import type { Skin } from './puppet';

/** Attributes that sit in the same slot in every program, so one vertex array serves them all. */
const SLOTS: Record<string, number> = { position: 0, normal: 1, color: 2, aux: 3, instanceMatrix: 4, iaux: 8, bone: 9, uv: 10 };
/** Textures that everyone uses keep their unit, so switching programs doesn't rebind them. */
const UNITS: Record<string, number> = { uNoise: 0, uShadowS: 1, uShadowD: 2, uPaperT: 3, uSheet: 4 };

interface Uni { loc: WebGLUniformLocation; type: number; array: boolean; unit: number; box: IUniform; /** the value is a raw WebGLTexture (all shared ones are) */ host: boolean; /** place in Prog.told */ k: number; src: Shared | null }
/** A uniform that every material shares, and how often it has changed. */
interface Shared { box: IUniform; ver: number; frame: number; x: number; y: number; z: number; w: number; copy: Float32Array | null }
interface Prog {
  p: WebGLProgram; vs: WebGLShader; fs: WebGLShader; linked: boolean; name: string;
  infos: { name: string; loc: WebGLUniformLocation; type: number; array: boolean; unit: number }[];
  attribs: { name: string; loc: number; type: number }[];
  /** See live(): instanced numbers that this program takes from uniforms, `chunk` instances at a time. */
  rows: { name: string; loc: WebGLUniformLocation; type: number }[]; chunk: number;
  sig: string; model: WebGLUniformLocation | null; view: WebGLUniformLocation | null; proj: WebGLUniformLocation | null;
  /** What this program was told last: the view, and each shared uniform's version. */
  view_: View | null; viewVer: number; told: Int32Array;
  frame: number; mat: Mat | null; still: boolean;
  /** Materials that use it now, and the place (counted) in which somebody wanted it last. */
  users: number; era: number;
}
interface Mat { prog: Prog; shared: Uni[]; own: Uni[]; tex: Uni[]; frame: number }
interface Buf { b: WebGLBuffer; v: number }
interface Rec { /** for still meshes: the view they were last tested against, and the answer */ view: View | null; viewVer: number; out: boolean; geo: BufferGeometry; sig: string; vao: WebGLVertexArrayObject; attrs: (BufferAttribute | InterleavedBuffer)[]; bufs: Buf[]; index: BufferAttribute; ib: Buf; itype: number; isize: number; still: boolean; inst: boolean; /** numbers for Prog.rows */ rows: Float32Array[]; /** what the geometry has on the GPU */ own: GeoRec }
interface GeoRec { vaos: WebGLVertexArrayObject[]; bufs: WebGLBuffer[]; dead: boolean }

/** Somewhere to look from: two matrices and the planes around what is seen. */
export class View {
  readonly v = new Float32Array(16);
  readonly p = new Float32Array(16);
  readonly planes = new Float32Array(24);
  /** Raised by every set(). */
  ver = 0;
  /** Column-major arrays of 16. Call it only when something has changed. */
  set(view: ArrayLike<number>, proj: ArrayLike<number>): void {
    const v = this.v, p = this.p, o = this.planes, m = CLIP;
    for (let i = 0; i < 16; i++) { v[i] = view[i]; p[i] = proj[i]; }
    for (let i = 0; i < 16; i++) m[i] = cell(p, v, i & 3, i & 12);
    for (let i = 0; i < 6; i++) plane(m, o, i);
    this.ver++;
  }
}
const CLIP = new Float32Array(16), NOTHING = new Int32Array(0);
// Small and called often: the browser turns these into machine code within a few frames.
const cell = (p: Float32Array, v: Float32Array, r: number, c: number): number => p[r] * v[c] + p[4 + r] * v[c + 1] + p[8 + r] * v[c + 2] + p[12 + r] * v[c + 3];
const plane = (m: Float32Array, o: Float32Array, i: number): void => {
  const a = i >> 1, s = i & 1 ? -1 : 1, x = m[3] + s * m[a], y = m[7] + s * m[4 + a], z = m[11] + s * m[8 + a], w = m[15] + s * m[12 + a], l = 1 / Math.sqrt(x * x + y * y + z * z), k = i * 4;
  o[k] = x * l; o[k + 1] = y * l; o[k + 2] = z * l; o[k + 3] = w * l;
};
/** Is a ball completely outside? */
const beyond = (p: Float32Array, x: number, y: number, z: number, r: number): boolean => { for (let i = 0; i < 24; i += 4) if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < -r) return true; return false; };

/** Is somebody with joints completely outside: are all their balls beyond the same side of the picture? (0.6: as for the rest) */
const apart = (p: Float32Array, b: Float32Array, J: Float32Array): boolean => {
  sides: for (let i = 0; i < 24; i += 4) {
    const px = p[i], py = p[i + 1], pz = p[i + 2], pw = p[i + 3] + 0.6;
    for (let k = 0; k < b.length; k += 5) {
      const o = b[k] * 12, x = b[k + 1], y = b[k + 2], z = b[k + 3], ax = J[o], ay = J[o + 4], az = J[o + 8], bx = J[o + 1], by = J[o + 5], bz = J[o + 9], cx = J[o + 2], cy = J[o + 6], cz = J[o + 10];
      const d = px * (ax * x + bx * y + cx * z + J[o + 3]) + py * (ay * x + by * y + cy * z + J[o + 7]) + pz * (az * x + bz * y + cz * z + J[o + 11]) + pw;
      // how far the ball reaches towards this side: the longest it can be made by joints that are stretched, also askew
      if (d >= 0 || d * d < b[k + 4] * b[k + 4] * (ax * ax + ay * ay + az * az + bx * bx + by * by + bz * bz + cx * cx + cy * cy + cz * cz)) continue sides;
    }
    return true;
  }
  return false;
};

/** Which of its instanced attributes a material takes from uniforms, and how many instances fit. */
export interface LiveRows { readonly names: readonly string[]; readonly chunk: number }
/** `in vec4 iLit;` becomes a list of uniforms under the same name. */
function rows(vertex: string, live: LiveRows | undefined): string {
  if (live) for (const n of live.names) vertex = vertex.replace(new RegExp(`\\bin\\s+(?:highp\\s+)?(mat4|vec4|vec3|float)\\s+${n}\\s*;`), (_, type: string) => `uniform highp ${type} ${n}_row[${live.chunk}];\n#define ${n} ${n}_row[gl_InstanceID]\n`);
  return vertex;
}
/** The numbers of an attribute as the shader sees them. Fractions are used where they are (and may change), bytes are copied once. */
const floats = (a: BufferAttribute): Float32Array => (a.array instanceof Float32Array ? a.array : Float32Array.from(a.array as Uint8Array, a.normalized ? (x) => x / 255 : undefined));

/** Four numbers that stand for a text. The renderer remembers which shaders it has; the texts themselves (25 KB each, hundreds of them) need not stay in memory. */
const mark = (s: string): string => { let a = -559038737, b = 1103547991, c = -1640531527, d = -2048144789; for (let i = 0; i < s.length; i++) { const x = s.charCodeAt(i); a = Math.imul(a ^ x, -1640531535); b = Math.imul(b ^ x, 1597334677); c = Math.imul(c ^ x, -1028477379); d = Math.imul(d ^ x, 668265263); a ^= a >>> 15; b ^= b >>> 13; } return `${s.length} ${a} ${b} ${c} ${d}`; };

export class Lean {
  /** Counted since begin(). */
  calls = 0;
  tris = 0;
  /** Alive on the GPU, for the leak test. */
  readonly alive = { geometries: 0, textures: 0, programs: 0 };
  private progs = new Map<string, Prog>();
  private mats = new WeakMap<RawShaderMaterial, Mat>();
  private meshes = new WeakMap<Mesh, Rec>();
  private geos = new WeakMap<BufferGeometry, GeoRec>();
  private bufs = new WeakMap<object, Buf>();
  private texs = new WeakMap<Texture, { t: WebGLTexture; v: number }>();
  private white: WebGLTexture;
  private par: { COMPLETION_STATUS_KHR: number } | null;
  // what the GPU is set to right now
  private prog: Prog | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private units: (WebGLTexture | null)[] = new Array(16).fill(null);
  private unit = -1;
  private side = -1; private depthTest = -1; private depthMask = -1; private offset = -1; private blend = ''; private front = 1;
  private frame = 0;
  private view: View = new View();
  private shared = new Map<IUniform, Shared>();
  /** Version numbers are never used twice, whichever uniform they belong to. */
  private tick = 0;
  private f1 = new Float32Array(1); private f2 = new Float32Array(2); private f3 = new Float32Array(3); private f4 = new Float32Array(4); private f9 = new Float32Array(9); private f16 = new Float32Array(16);
  /** Do everything except the actual drawing and clearing: exercises the JavaScript without giving the graphics card work. */
  dry = false;

  constructor(readonly gl: WebGL2RenderingContext, private readonly global: ReadonlySet<IUniform>) {
    this.par = gl.getExtension('KHR_parallel_shader_compile');
    gl.getExtension('EXT_color_buffer_float');
    this.white = this.makeWhite();
    for (const box of global) this.shared.set(box, { box, ver: ++this.tick, frame: -1, x: NaN, y: NaN, z: NaN, w: NaN, copy: null });
  }
  private makeWhite(): WebGLTexture {
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    return t;
  }
  /** The browser took the graphics card away and gave it back: everything will be made again when it is drawn. */
  forget(): void {
    this.progs.clear(); this.mats = new WeakMap(); this.meshes = new WeakMap(); this.geos = new WeakMap(); this.bufs = new WeakMap(); this.texs = new WeakMap();
    this.alive.geometries = this.alive.textures = this.alive.programs = 0;
    this.tri = null; this.prog = null; this.vao = null; this.units.fill(null);
    this.par = this.gl.getExtension('KHR_parallel_shader_compile'); this.gl.getExtension('EXT_color_buffer_float'); // extensions have to be asked for again
    this.white = this.makeWhite();
  }

  // ---------------------------------------------------------------- frame

  /** Start of a frame, or after someone else used the context: assume nothing about its state. */
  begin(): void {
    const gl = this.gl;
    this.frame++; this.calls = 0; this.tris = 0;
    this.clean();
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.disable(gl.RASTERIZER_DISCARD);
    gl.colorMask(true, true, true, true); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
    this.depthMask = 1; this.blend = 'off'; this.front = 1;
  }
  /** Forget cached state without touching the GPU. In the middle of a frame blending may be on: it is unknown now, not off. */
  clean(): void {
    this.prog = null; this.vao = null; this.unit = -1; this.side = this.depthTest = this.offset = this.depthMask = -1; this.blend = '?'; this.front = 0;
    this.units.fill(null);
    this.gl.bindVertexArray(null);
  }
  /** Draw into a framebuffer (null = screen) with this viewport. */
  into(fbo: WebGLFramebuffer | null, w: number, h: number): void { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); }
  /** Depth writes must be on for clearing depth. */
  writeDepth(): void { if (this.depthMask !== 1) { this.gl.depthMask(true); this.depthMask = 1; } }

  /** Draw everything under root. view and proj are column-major arrays of 16. */
  draw(root: Object3D, view: ArrayLike<number>, proj: ArrayLike<number>, cull = true): void { this.loose.set(view, proj); this.see(root, this.loose, cull); }
  private loose = new View();
  /** The same for a view that is used again and again: programs hear about it only when it has changed, and what is out of sight is remembered. */
  see(root: Object3D, view: View, cull = true): void { this.view = view; this.walk(root, cull); }
  private walk(o: Object3D, cull: boolean): void {
    if (!o.visible) return;
    if ((o as Mesh).isMesh) this.mesh(o as Mesh, cull);
    const k = o.children;
    for (let i = 0; i < k.length; i++) this.walk(k[i], cull);
  }
  private outside(m: Mesh, rec: Rec): boolean {
    const skin = m as Partial<Skin>; if (skin.balls && skin.joints) return skin.plain === m.material && apart(this.view.planes, skin.balls, skin.joints);
    const view = this.view, s = (m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).boundingSphere : m.geometry.boundingSphere;
    if (!s) return false;
    // (0.6: wind and the reveal wave move things a little)
    if (rec.still) {
      if (rec.view !== view || rec.viewVer !== view.ver) { rec.view = view; rec.viewVer = view.ver; rec.out = beyond(view.planes, s.center.x, s.center.y, s.center.z, s.radius + 0.6); }
      return rec.out;
    }
    const e = m.matrixWorld.elements, x = s.center.x, y = s.center.y, z = s.center.z;
    const r = s.radius * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
    return beyond(view.planes, e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], r + 0.6);
  }

  private mesh(m: Mesh, cull: boolean): void {
    const gl = this.gl, geo = m.geometry, material = m.material as RawShaderMaterial, mat = this.mats.get(material) ?? this.material(material);
    if (!mat.prog.linked && !this.finish(mat.prog, !this.dry)) return;
    if (!mat.shared) this.bindUniforms(mat, material);
    let rec = this.meshes.get(m);
    // (dead: somebody threw the geometry away, and it is wanted after all. A place that ends takes the twin in its water with it, and that twin has HER shape.)
    if (!rec || rec.own.dead || rec.geo !== geo || rec.sig !== mat.prog.sig) rec = this.record(m, mat.prog);
    // Stood at the origin when it was first drawn, and has been moved since (or shares its matrix with something that moves, like a shadow): from now on ask.
    if (rec.still) { const e = m.matrixWorld.elements; if (e[12] !== 0 || e[13] !== 0 || e[14] !== 0 || e[0] !== 1 || e[5] !== 1 || e[10] !== 1) rec.still = false; }
    if (cull && m.frustumCulled && this.outside(m, rec)) return;
    const n = Math.min(geo.drawRange.count, rec.index.count - geo.drawRange.start);
    const inst = rec.inst ? ((m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).count : (geo as InstancedBufferGeometry).instanceCount) : 1;
    if (n <= 0 || inst <= 0) return;
    this.use(material, mat);
    const pr = mat.prog;
    if (pr.model) {
      if (rec.still) { if (!pr.still) { gl.uniformMatrix4fv(pr.model, false, IDENTITY); pr.still = true; } } else {
        const e = m.matrixWorld.elements, f = this.f16;
        for (let i = 0; i < 16; i++) f[i] = e[i];
        gl.uniformMatrix4fv(pr.model, false, f); pr.still = false;
        const det = e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]);
        this.setFront(det < 0 ? -1 : 1);
      }
      if (rec.still) this.setFront(1);
    } else this.setFront(1); // people have no model matrix, and may follow something mirrored
    if (this.vao !== rec.vao) { gl.bindVertexArray(rec.vao); this.vao = rec.vao; }
    if (!this.dry) for (let i = 0; i < rec.attrs.length; i++) if (rec.bufs[i].v !== rec.attrs[i].version) this.fill(rec.attrs[i], rec.bufs[i], gl.ARRAY_BUFFER); // (a rehearsal sends nothing)
    if (rec.ib.v !== rec.index.version && !this.dry) { this.fill(rec.index, rec.ib, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(rec.vao); this.vao = rec.vao; }
    this.calls++; this.tris += (n / 3) * inst;
    if (rec.rows.length) { this.chunks(rec, pr, n, inst, geo.drawRange.start * rec.isize); return; }
    if (this.dry) return;
    if (rec.inst) gl.drawElementsInstanced(gl.TRIANGLES, n, rec.itype, geo.drawRange.start * rec.isize, inst); else gl.drawElements(gl.TRIANGLES, n, rec.itype, geo.drawRange.start * rec.isize);
  }
  /** Live instances: their numbers go along as uniforms, as many at a time as there is room for. */
  private chunks(rec: Rec, p: Prog, n: number, inst: number, from: number): void {
    const gl = this.gl;
    for (let s = 0; s < inst; s += p.chunk) {
      const k = Math.min(p.chunk, inst - s); if (s) this.calls++;
      for (let j = 0; j < p.rows.length; j++) { const r = p.rows[j], a = rec.rows[j]; if (r.type === 0x8b5c) gl.uniformMatrix4fv(r.loc, false, a, s * 16, k * 16); else if (r.type === 0x8b52) gl.uniform4fv(r.loc, a, s * 4, k * 4); else if (r.type === 0x8b51) gl.uniform3fv(r.loc, a, s * 3, k * 3); else gl.uniform1fv(r.loc, a, s, k); }
      if (!this.dry) gl.drawElementsInstanced(gl.TRIANGLES, n, rec.itype, from, k);
    }
  }
  private setFront(f: number): void { if (this.front !== f) { this.front = f; this.gl.frontFace(f < 0 ? this.gl.CW : this.gl.CCW); } }

  /** Its uniforms have changed since it was drawn earlier in this frame: read them again next time. */
  fresh(material: RawShaderMaterial): void { const m = this.mats.get(material); if (m) m.prog.mat = null; }

  /** Full-screen triangle with this material (its depth settings count: the sky uses them). */
  full(material: RawShaderMaterial): void {
    const gl = this.gl, mat = this.mats.get(material) ?? this.material(material);
    if (!mat.prog.linked && !this.finish(mat.prog, !this.dry)) return;
    if (!mat.shared) this.bindUniforms(mat, material);
    this.use(material, mat);
    if (!this.tri) {
      this.tri = gl.createVertexArray()!; gl.bindVertexArray(this.tri);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      this.vao = this.tri;
    }
    if (this.vao !== this.tri) { gl.bindVertexArray(this.tri); this.vao = this.tri; }
    this.calls++; this.tris++;
    if (!this.dry) gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private tri: WebGLVertexArrayObject | null = null;

  // ---------------------------------------------------------------- materials

  private use(m: RawShaderMaterial, mat: Mat): void {
    const gl = this.gl, p = mat.prog;
    if (this.prog !== p) { gl.useProgram(p.p); this.prog = p; }
    const w = this.view; if (p.view_ !== w || p.viewVer !== w.ver) { p.view_ = w; p.viewVer = w.ver; if (p.view) gl.uniformMatrix4fv(p.view, false, w.v); if (p.proj) gl.uniformMatrix4fv(p.proj, false, w.p); }
    if (p.frame !== this.frame) { p.frame = this.frame; p.mat = null; for (let i = 0; i < mat.shared.length; i++) this.tell(p, mat.shared[i]); }
    if (p.mat !== mat) { p.mat = mat; for (let i = 0; i < mat.own.length; i++) { const u = mat.own[i]; this.set(u); p.told[u.k] = 0; } }
    for (let i = 0; i < mat.tex.length; i++) { const u = mat.tex[i], t = u.host ? ((u.box.value as WebGLTexture | null) ?? this.white) : this.raw(u.box.value as Texture | WebGLTexture | null); if (this.units[u.unit] !== t) this.bind(u.unit, t); }
    // fixed-function state
    const side = m.side; if (side !== this.side) { if (side === DoubleSide) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(side === BackSide ? gl.FRONT : gl.BACK); } this.side = side; }
    const dt = m.depthTest ? 1 : 0; if (dt !== this.depthTest) { if (dt) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST); this.depthTest = dt; }
    const dm = m.depthWrite ? 1 : 0; if (dm !== this.depthMask) { gl.depthMask(!!dm); this.depthMask = dm; }
    const po = m.polygonOffset ? m.id : 0; if (po !== this.offset) { if (po) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(m.polygonOffsetFactor, m.polygonOffsetUnits); } else gl.disable(gl.POLYGON_OFFSET_FILL); this.offset = po; }
    const key = m.blending === NoBlending || (!m.transparent && m.blending === NormalBlending) ? 'off' : m.uuid;
    if (key !== this.blend) { this.blend = key; if (key === 'off') gl.disable(gl.BLEND); else this.setBlend(m); }
  }
  /** Send a shared uniform if this program doesn't know the latest value. */
  private tell(p: Prog, u: Uni): void {
    const s = u.src!;
    if (s.frame !== this.frame) { s.frame = this.frame; if (changed(s)) s.ver = ++this.tick; }
    if (p.told[u.k] !== s.ver) { p.told[u.k] = s.ver; this.set(u); }
  }
  private setBlend(m: RawShaderMaterial): void {
    const gl = this.gl; gl.enable(gl.BLEND);
    let b = this.blends.get(m);
    if (!b) this.blends.set(m, (b = this.blending(m)));
    gl.blendEquationSeparate(b[0], b[1]); gl.blendFuncSeparate(b[2], b[3], b[4], b[5]);
  }
  private blends = new WeakMap<RawShaderMaterial, readonly number[]>();
  private blending(m: RawShaderMaterial): readonly number[] {
    const gl = this.gl;
    if (m.blending !== CustomBlending) return [gl.FUNC_ADD, gl.FUNC_ADD, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA];
    const eq = (e: number) => (e === SubtractEquation ? gl.FUNC_SUBTRACT : e === ReverseSubtractEquation ? gl.FUNC_REVERSE_SUBTRACT : e === MinEquation ? gl.MIN : e === MaxEquation ? gl.MAX : gl.FUNC_ADD);
    // three's factor constants run from ZeroFactor = 200 in this order
    const F = [gl.ZERO, gl.ONE, gl.SRC_COLOR, gl.ONE_MINUS_SRC_COLOR, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.DST_ALPHA, gl.ONE_MINUS_DST_ALPHA, gl.DST_COLOR, gl.ONE_MINUS_DST_COLOR, gl.SRC_ALPHA_SATURATE], f = (x: number) => F[x - 200] ?? gl.ONE;
    return [eq(m.blendEquation), eq(m.blendEquationAlpha ?? m.blendEquation), f(m.blendSrc), f(m.blendDst), f(m.blendSrcAlpha ?? m.blendSrc), f(m.blendDstAlpha ?? m.blendDst)];
  }

  private set(u: Uni): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const gl = this.gl, v = u.box.value as any; // number, typed array, or one of three's vector, colour and matrix classes
    if (v === null || v === undefined) return;
    switch (u.type) {
      case 0x1406: if (u.array) gl.uniform1fv(u.loc, v); else { this.f1[0] = v; gl.uniform1fv(u.loc, this.f1); } return;
      case 0x8b50: if (list(v)) gl.uniform2fv(u.loc, v); else gl.uniform2fv(u.loc, xy(v, this.f2)); return;
      case 0x8b51: if (list(v)) gl.uniform3fv(u.loc, v); else gl.uniform3fv(u.loc, v.r !== undefined ? rgb(v, this.f3) : xyz(v, this.f3)); return;
      case 0x8b52: if (list(v)) gl.uniform4fv(u.loc, v); else gl.uniform4fv(u.loc, xyzw(v, this.f4)); return;
      case 0x8b5b: { const e = v.elements ?? v, f = this.f9; for (let i = 0; i < 9; i++) f[i] = e[i]; gl.uniformMatrix3fv(u.loc, false, f); return; }
      case 0x8b5c: if (list(v)) gl.uniformMatrix4fv(u.loc, false, v); else { const e = v.elements ?? v, f = this.f16; for (let i = 0; i < 16; i++) f[i] = e[i]; gl.uniformMatrix4fv(u.loc, false, f); } return;
      case 0x1404: case 0x8b56: gl.uniform1i(u.loc, Number(v)); return;
      case 0x1405: gl.uniform1ui(u.loc, Number(v)); return;
      case 0x8b53: gl.uniform2i(u.loc, v.x, v.y); return;
      default: throw new Error(`Lean: uniform type 0x${u.type.toString(16)} is not supported`);
    }
  }

  private source(m: RawShaderMaterial, frag: boolean): string {
    let d = '';
    for (const k in m.defines) { const v = m.defines[k]; if (v !== false) d += `#define ${k} ${v}\n`; }
    // Left to themselves, fragment shaders may count with 16 bits and read textures with 8 (phones do): numbers from half-float textures and hashes would break there.
    return '#version 300 es\nprecision highp int; precision highp sampler2D;\n' + d + (frag ? m.fragmentShader : rows(m.vertexShader, m.userData.live as LiveRows | undefined));
  }
  private era = 0;
  /** A place is over. Programs that nothing uses any more, and that no place has wanted for a while, are given back. (She may go back a place or two: then they are still there.) */
  sweep(keep = 4): void {
    this.era++;
    for (const [k, p] of this.progs) if (p.users <= 0 && this.era - p.era > keep) { this.gl.deleteProgram(p.p); this.progs.delete(k); this.alive.programs--; if (this.prog === p) this.prog = null; }
  }
  /** Find or start compiling the program for a material. */
  private material(m: RawShaderMaterial): Mat {
    const gl = this.gl, vs = this.source(m, false), fs = this.source(m, true), key = `${mark(vs)}/${mark(fs)}`;
    let p = this.progs.get(key);
    if (!p) {
      const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram()!, a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs);
      gl.attachShader(prog, a); gl.attachShader(prog, b);
      for (const n in SLOTS) gl.bindAttribLocation(prog, SLOTS[n], n);
      gl.linkProgram(prog);
      p = { p: prog, vs: a, fs: b, linked: false, name: m.name || m.type, infos: [], attribs: [], rows: [], chunk: (m.userData.live as LiveRows | undefined)?.chunk ?? 0, sig: '', model: null, view: null, proj: null, view_: null, viewVer: -1, told: NOTHING, frame: -1, mat: null, still: false, users: 0, era: 0 };
      this.progs.set(key, p); this.alive.programs++;
    }
    const mat = { prog: p, shared: null, own: null, tex: null, frame: -1 } as unknown as Mat, used = p, over = () => { m.removeEventListener('dispose', over); if (this.mats.get(m) === mat) this.mats.delete(m); used.users--; used.era = this.era; };
    p.users++; p.era = this.era; m.addEventListener('dispose', over);
    this.mats.set(m, mat);
    return mat;
  }
  /** After linking: read back what the program wants. Returns false when it is still being compiled. */
  private finish(p: Prog, wait: boolean): boolean {
    const gl = this.gl;
    if (!wait && this.par && !gl.getProgramParameter(p.p, this.par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) {
      const log = [gl.getShaderInfoLog(p.vs), gl.getShaderInfoLog(p.fs), gl.getProgramInfoLog(p.p)].filter(Boolean).join('\n');
      const src = (gl.getShaderSource(gl.getShaderInfoLog(p.vs) ? p.vs : p.fs) ?? '').split('\n'), at = /ERROR: \d+:(\d+)/.exec(log), n = at ? Number(at[1]) : 0;
      throw new Error(`Shader "${p.name}" does not compile:\n${log}\n${src.slice(Math.max(0, n - 4), n + 3).map((l, i) => `${Math.max(0, n - 4) + i + 1}: ${l}`).join('\n')}`);
    }
    gl.useProgram(p.p); this.prog = p;
    let unit = 5;
    for (let i = 0, n = gl.getProgramParameter(p.p, gl.ACTIVE_UNIFORMS) as number; i < n; i++) {
      const a = gl.getActiveUniform(p.p, i)!, name = a.name.replace(/\[0\]$/, ''), loc = gl.getUniformLocation(p.p, a.name);
      if (!loc) continue;
      if (name === 'modelMatrix') p.model = loc; else if (name === 'viewMatrix') p.view = loc; else if (name === 'projectionMatrix') p.proj = loc; else {
        if (name.endsWith('_row')) { p.rows.push({ name: name.slice(0, -4), loc, type: a.type }); continue; }
        const sampler = a.type === gl.SAMPLER_2D || a.type === gl.SAMPLER_2D_SHADOW; let u = -1;
        if (sampler) { u = UNITS[name] ?? unit++; gl.uniform1i(loc, u); }
        p.infos.push({ name, loc, type: a.type, array: a.name.endsWith(']'), unit: u });
      }
    }
    for (let i = 0, n = gl.getProgramParameter(p.p, gl.ACTIVE_ATTRIBUTES) as number; i < n; i++) { const a = gl.getActiveAttrib(p.p, i)!, loc = gl.getAttribLocation(p.p, a.name); if (loc >= 0) p.attribs.push({ name: a.name, loc, type: a.type }); }
    // Programs that only use the fixed slots share vertex arrays.
    const odd = p.attribs.filter((a) => SLOTS[a.name] !== a.loc);
    p.sig = odd.length || p.rows.length ? odd.map((a) => a.name + a.loc).sort().join() + (p.rows.length ? '|' + p.rows.map((r) => r.name).join() : '') : 'std';
    gl.deleteShader(p.vs); gl.deleteShader(p.fs);
    p.told = new Int32Array(p.infos.length);
    p.linked = true;
    return true;
  }
  private bindUniforms(mat: Mat, m: RawShaderMaterial): void {
    mat.shared = []; mat.own = []; mat.tex = [];
    for (let k = 0; k < mat.prog.infos.length; k++) {
      const i = mat.prog.infos[k], box = m.uniforms[i.name];
      if (!box) throw new Error(`Shader "${mat.prog.name}" uses uniform ${i.name}, but the material has no value for it`);
      const u: Uni = { loc: i.loc, type: i.type, array: i.array, unit: i.unit, box, host: this.global.has(box), k, src: this.shared.get(box) ?? null };
      if (i.unit >= 0) mat.tex.push(u); else if (this.global.has(box)) mat.shared.push(u); else mat.own.push(u);
    }
  }

  // ---------------------------------------------------------------- geometry

  private fill(a: BufferAttribute | InterleavedBuffer, r: Buf, target: number): void {
    const gl = this.gl;
    if (target === gl.ELEMENT_ARRAY_BUFFER) { gl.bindVertexArray(null); this.vao = null; }
    gl.bindBuffer(target, r.b);
    const usage = a.usage as number, ranges = a.updateRanges;
    if (r.v < 0 || !ranges.length) { if (r.v < 0) gl.bufferData(target, a.array as Float32Array, usage); else gl.bufferSubData(target, 0, a.array as Float32Array); } else { for (const q of ranges) gl.bufferSubData(target, q.start * a.array.BYTES_PER_ELEMENT, a.array as Float32Array, q.start, q.count); a.clearUpdateRanges(); }
    r.v = a.version;
    if (target === gl.ELEMENT_ARRAY_BUFFER) gl.bindBuffer(target, null);
  }
  private buffer(a: BufferAttribute | InterleavedBuffer, target: number, owner: GeoRec): Buf {
    let r = this.bufs.get(a);
    if (!r) { r = { b: this.gl.createBuffer()!, v: -1 }; this.bufs.set(a, r); owner.bufs.push(r.b); }
    if (r.v !== a.version) this.fill(a, r, target);
    return r;
  }
  private record(m: Mesh, p: Prog): Rec {
    const gl = this.gl, geo = m.geometry, index = geo.index;
    if (!index) throw new Error(`Mesh "${m.name}": geometry needs an index`);
    let owner = this.geos.get(geo);
    if (!owner) {
      const g: GeoRec = { vaos: [], bufs: [], dead: false }; owner = g; this.geos.set(geo, g); this.alive.geometries++;
      const bye = () => {
        geo.removeEventListener('dispose', bye);
        for (const v of g.vaos) gl.deleteVertexArray(v);
        for (const b of g.bufs) gl.deleteBuffer(b);
        g.dead = true; this.geos.delete(geo); this.alive.geometries--; this.vao = null;
        for (const n in geo.attributes) { const a = geo.attributes[n]; this.bufs.delete((a as InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as InterleavedBufferAttribute).data : a); }
        this.bufs.delete(index);
      };
      geo.addEventListener('dispose', bye);
      if ((m as InstancedMesh).isInstancedMesh) { const im = m as InstancedMesh; geo.addEventListener('dispose', () => this.bufs.delete(im.instanceMatrix)); }
    }
    const ib = this.buffer(index, gl.ELEMENT_ARRAY_BUFFER, owner), attrs: (BufferAttribute | InterleavedBuffer)[] = [], bufs: Buf[] = [];
    const vao = gl.createVertexArray()!; owner.vaos.push(vao);
    let inst = (m as InstancedMesh).isInstancedMesh === true || p.rows.length > 0;
    const todo: { loc: number; a: BufferAttribute | InterleavedBufferAttribute; b: Buf; mat: boolean }[] = [];
    for (const t of p.sig === 'std' ? STD : p.attribs) {
      const mat = t.name === 'instanceMatrix', a = (mat ? (m as InstancedMesh).instanceMatrix : geo.getAttribute(t.name)) as BufferAttribute | InterleavedBufferAttribute | undefined;
      if (!a) continue;
      const src = (a as InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as InterleavedBufferAttribute).data : (a as BufferAttribute);
      const b = this.buffer(src, gl.ARRAY_BUFFER, owner);
      if (!attrs.includes(src)) { attrs.push(src); bufs.push(b); }
      todo.push({ loc: t.loc, a, b, mat });
    }
    gl.bindVertexArray(vao);
    for (const { loc, a, b, mat } of todo) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.b);
      const il = (a as InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as InterleavedBufferAttribute) : null, src = il ? il.data : (a as BufferAttribute), arr = src.array, bytes = arr.BYTES_PER_ELEMENT;
      const type = arr instanceof Float32Array ? gl.FLOAT : arr instanceof Uint8Array || arr instanceof Uint8ClampedArray ? gl.UNSIGNED_BYTE : arr instanceof Int8Array ? gl.BYTE : arr instanceof Uint16Array ? gl.UNSIGNED_SHORT : arr instanceof Int16Array ? gl.SHORT : arr instanceof Uint32Array ? gl.UNSIGNED_INT : gl.INT;
      const div = (a as { isInstancedBufferAttribute?: boolean }).isInstancedBufferAttribute ? (a as unknown as { meshPerAttribute: number }).meshPerAttribute : il && (il.data as unknown as { isInstancedInterleavedBuffer?: boolean }).isInstancedInterleavedBuffer ? (il.data as unknown as { meshPerAttribute: number }).meshPerAttribute : 0;
      if (div) { inst = true; if (p.rows.length && ((m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).count : (geo as InstancedBufferGeometry).instanceCount) > p.chunk) throw new Error(`Mesh "${m.name}": more than ${p.chunk} live instances, so everything each of them has must be live`); }
      if (mat) for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(loc + i); gl.vertexAttribPointer(loc + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(loc + i, 1); }
      else { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, a.itemSize, type, a.normalized, il ? il.data.stride * bytes : 0, il ? il.offset * bytes : 0); gl.vertexAttribDivisor(loc, div); }
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib.b);
    gl.bindVertexArray(null); this.vao = null;
    const e = m.matrixWorld.elements; let still = !m.matrixWorldAutoUpdate;
    for (let i = 0; i < 16; i++) if (e[i] !== IDENTITY[i]) still = false;
    const wide = index.array instanceof Uint32Array;
    const rec: Rec = { geo, sig: p.sig, vao, attrs, bufs, index, ib, rows: p.rows.map((r) => floats((r.name === 'instanceMatrix' ? (m as InstancedMesh).instanceMatrix : geo.getAttribute(r.name)) as BufferAttribute)), itype: wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, isize: wide ? 4 : 2, still, inst, view: null, viewVer: -1, out: false, own: owner };
    this.meshes.set(m, rec);
    return rec;
  }

  // ---------------------------------------------------------------- textures

  /** Someone used texture unit 15 directly. */
  unit15(): void { this.unit = 15; this.units[15] = null; }
  private bind(unit: number, t: WebGLTexture): void {
    const gl = this.gl;
    if (this.unit !== unit) { gl.activeTexture(gl.TEXTURE0 + unit); this.unit = unit; }
    gl.bindTexture(gl.TEXTURE_2D, t); this.units[unit] = t;
  }
  /** GPU texture behind whatever a uniform holds. */
  raw(v: Texture | WebGLTexture | null): WebGLTexture {
    if (!v) return this.white;
    const t = v as Texture;
    if (!t.isTexture) return v as WebGLTexture;
    let r = this.texs.get(t);
    if (!r) {
      const made = { t: this.gl.createTexture()!, v: -1 }; r = made; this.texs.set(t, r); this.alive.textures++;
      const bye = () => { t.removeEventListener('dispose', bye); this.gl.deleteTexture(made.t); this.texs.delete(t); this.alive.textures--; };
      t.addEventListener('dispose', bye);
    }
    if (r.v !== t.version && t.image) this.upload(t, r);
    return r.v < 0 ? this.white : r.t;
  }
  private upload(t: Texture, r: { t: WebGLTexture; v: number }): void {
    const gl = this.gl, img = t.image as { data?: ArrayBufferView; width: number; height: number };
    this.bind(15, r.t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, t.premultiplyAlpha); gl.pixelStorei(gl.UNPACK_ALIGNMENT, t.unpackAlignment);
    const fmt = t.format === RedFormat ? gl.RED : t.format === RGFormat ? gl.RG : gl.RGBA, typ = t.type === FloatType ? gl.FLOAT : t.type === HalfFloatType ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const int = typ === gl.FLOAT ? (fmt === gl.RED ? gl.R32F : fmt === gl.RG ? gl.RG32F : gl.RGBA32F) : typ === gl.HALF_FLOAT ? (fmt === gl.RED ? gl.R16F : fmt === gl.RG ? gl.RG16F : gl.RGBA16F) : fmt === gl.RED ? gl.R8 : fmt === gl.RG ? gl.RG8 : gl.RGBA8;
    if (t.type !== FloatType && t.type !== HalfFloatType && t.type !== UnsignedByteType) throw new Error('Lean: texture type not supported');
    if (img.data) gl.texImage2D(gl.TEXTURE_2D, 0, int, img.width, img.height, 0, fmt, typ, img.data as Uint8Array); else gl.texImage2D(gl.TEXTURE_2D, 0, int, fmt, typ, img as unknown as TexImageSource);
    const F: Record<number, number> = { [NearestFilter]: gl.NEAREST, [LinearFilter]: gl.LINEAR, [NearestMipmapNearestFilter]: gl.NEAREST_MIPMAP_NEAREST, [NearestMipmapLinearFilter]: gl.NEAREST_MIPMAP_LINEAR, [LinearMipmapNearestFilter]: gl.LINEAR_MIPMAP_NEAREST, [LinearMipmapLinearFilter]: gl.LINEAR_MIPMAP_LINEAR };
    const Wr: Record<number, number> = { [RepeatWrapping]: gl.REPEAT, [ClampToEdgeWrapping]: gl.CLAMP_TO_EDGE, [MirroredRepeatWrapping]: gl.MIRRORED_REPEAT };
    const mips = t.generateMipmaps && t.minFilter !== NearestFilter && t.minFilter !== LinearFilter;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? F[t.minFilter] : t.minFilter === NearestFilter || t.minFilter === NearestMipmapNearestFilter ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, F[t.magFilter]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, Wr[t.wrapS]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, Wr[t.wrapT]);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    r.v = t.version; t.onUpdate?.(t);
  }

  // ---------------------------------------------------------------- ahead of time

  /** Start compiling every material under these roots. */
  compile(...roots: Object3D[]): void { for (const r of roots) r.traverse((o) => { const m = o as Mesh; if (m.isMesh && !this.mats.get(m.material as RawShaderMaterial)) this.material(m.material as RawShaderMaterial); }); }
  /** Starts the program of a material. Returns whether it is a new one. */
  compileMaterial(m: RawShaderMaterial): boolean { if (this.mats.get(m)) return false; const n = this.progs.size; this.material(m); return this.progs.size > n; }
  /** Does this browser compile in the background? Otherwise it stands still at the first question about any program until all that were asked for are done. */
  get background(): boolean { return this.par !== null; }
  /** Are all started programs usable? Never waits when the browser compiles in the background; otherwise works for about 10 ms per call. */
  compiled(): boolean {
    const t = performance.now(); let all = true;
    for (const p of this.progs.values()) if (!p.linked) { if (!this.finish(p, !this.par)) { all = false; continue; } if (performance.now() - t > 10) { for (const q of this.progs.values()) if (!q.linked) return false; } }
    return all;
  }
  /** Puts one mesh's buffers and textures on the GPU. Returns its triangle count, so the caller can spread the work. */
  upload1(m: Mesh): number {
    const material = m.material as RawShaderMaterial, mat = this.mats.get(material) ?? this.material(material);
    if (!mat.prog.linked) this.finish(mat.prog, true);
    if (!mat.shared) this.bindUniforms(mat, material);
    const r = this.meshes.get(m);
    if (r && r.geo === m.geometry && r.sig === mat.prog.sig) return 0;
    this.record(m, mat.prog);
    for (const u of mat.tex) this.raw(u.box.value as Texture | null);
    return (m.geometry.index?.count ?? 0) / 3;
  }
}
const list = (v: unknown): boolean => ArrayBuffer.isView(v) || Array.isArray(v);
/** Does a shared uniform hold something else than when we last looked? Remembers what it holds now. */
// One small function per kind of vector: a place in the code that meets many kinds makes a new number object for every value it reads.
const xy = (v: { x: number; y: number }, f: Float32Array): Float32Array => { f[0] = v.x; f[1] = v.y; return f; };
const xyz = (v: { x: number; y: number; z: number }, f: Float32Array): Float32Array => { f[0] = v.x; f[1] = v.y; f[2] = v.z; return f; };
const rgb = (v: { r: number; g: number; b: number }, f: Float32Array): Float32Array => { f[0] = v.r; f[1] = v.g; f[2] = v.b; return f; };
const xyzw = (v: { x: number; y: number; z: number; w: number }, f: Float32Array): Float32Array => { f[0] = v.x; f[1] = v.y; f[2] = v.z; f[3] = v.w; return f; };
function changed(s: Shared): boolean {
  const v = s.box.value as unknown;
  if (typeof v === 'number') { if (v === s.x) return false; s.x = v; return true; }
  if (v === null || v === undefined) return false;
  const a = v instanceof Float32Array ? v : (v as { elements?: number[] }).elements;
  if (a) {
    if (!s.copy || s.copy.length !== a.length) { s.copy = new Float32Array(a.length).fill(NaN); }
    return a instanceof Float32Array ? differs(a, s.copy) : differsD(a, s.copy);
  }
  const q = v as { x: number; y: number; z?: number; w?: number }, z = q.z ?? 0, w = q.w ?? 0;
  if (q.x === s.x && q.y === s.y && z === s.z && w === s.w) return false;
  s.x = q.x; s.y = q.y; s.z = z; s.w = w; return true;
}
function differs(a: Float32Array, b: Float32Array): boolean { let d = false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { b[i] = a[i]; d = true; } return d; }
/** (three's matrices are lists of doubles) */
function differsD(a: number[], b: Float32Array): boolean { let d = false; for (let i = 0; i < a.length; i++) { const x = Math.fround(a[i]); if (x !== b[i]) { b[i] = x; d = true; } } return d; }
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const STD = Object.entries(SLOTS).map(([name, loc]) => ({ name, loc, type: 0 }));
