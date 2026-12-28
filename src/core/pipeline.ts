/**
 * Pipeline — turns a scene into a picture. What the passes draw is decided in look.ts; this file owns targets, order and budgets.
 *
 *   shadow maps
 *   1 world       pigment + data + depth in one go; the sky, only where nothing covers it; then coloured brush strokes (ctx.paint)
 *   2 ink layer   contours full screen (3 reads), then ctx.ink: brush strokes and needles, depth tested
 *   3 wash        quarter size (8 reads = 2), from small mips
 *   4 composite   the print (10 reads), onto the screen, or into `proof` when the screen has more pixels than we want to paint
 *   5 see-through things on the finished print (halos, weather, lettering), then `proof` is stretched to the screen
 *   6 the brush that covers everything between two scenes (1 read), only while it moves
 *
 * Budget (docs/GATE.md B8): at most 3 full-screen passes and 16 texture reads per pixel, about 2.1 million pixels to start with.
 * Targets are only (re)allocated behind the ink between scenes. The quick reaction to a slow frame is to use a smaller part of them.
 */
import { ColorManagement, CustomBlending, GLSL3, NoBlending, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, Scene, Vector2, Vector4, type IUniform, type Object3D } from 'three';
import { GpuTimer } from './gputimer';
import { Lean, type View } from './lean';
import { COMPOSITE_FRAG, EDGE_FRAG, FULL_VERT, PRESENT_FRAG, SKY_FRAG, SKY_VERT, WASH_FRAG, WIPE_FRAG } from './look';
import { U } from './materials';
import { makePaper } from './paper';
import { Shadows } from './shadow';

ColorManagement.enabled = false; // colours are authored in display space and stay there

/** Material for a full-screen pass: pipe.lean.full(material). For generating textures while loading; never add one to the running game. */
export const fullMaterial = (frag: string, uniforms: Record<string, IUniform>): RawShaderMaterial => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: FULL_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });

const C0 = new Float32Array([1, 1, 1, 0]), C1 = new Float32Array([0.06, 0, 900, 0]), ONE = new Float32Array([1]);
/** See SceneCtx.only. */
type Only = { readonly world: readonly Object3D[]; readonly fx: readonly Object3D[]; readonly letters: readonly Object3D[] };
/** Pixels we allow ourselves to paint, by tier. Changes happen at scene changes only. */
export const TIERS = [2.1e6, 3.8e6, 8.3e6];
const MIPS = 6;

export class Pipeline {
  readonly gl: WebGL2RenderingContext;
  readonly lean: Lean;
  readonly shadows: Shadows;
  readonly timer: GpuTimer;
  /** Canvas size in device pixels. */
  readonly screen = new Vector2(1, 1);
  /** Size of the targets we paint into. */
  readonly size = new Vector2(1, 1);
  /** The part of the targets that is used this frame, 0..1. */
  readonly use = U.uUse.value;
  tier = 0;
  /** Drawn last, straight onto the screen, at its own resolution: lettering that must be razor sharp. */
  readonly letters = new Scene();
  /** Depth of the world as it was drawn last, for lettering that hides behind things (src/ink). Use it with `use`. */
  depth: WebGLTexture | null = null;
  private tex: WebGLTexture[] = [];
  private fbo: WebGLFramebuffer[] = [];
  private world_: WebGLFramebuffer | null = null;
  private paint_: WebGLFramebuffer | null = null;
  private ink_: WebGLFramebuffer | null = null;
  private wash_: WebGLFramebuffer | null = null;
  private proof: WebGLFramebuffer | null = null;
  private edge: RawShaderMaterial;
  private wash: RawShaderMaterial;
  private print: RawShaderMaterial;
  private present: RawShaderMaterial;
  private sky: RawShaderMaterial;
  private brush: RawShaderMaterial;
  /** Uniforms of the composite that the game steers. */
  readonly P = { /* starts covered with paper: the first scene opens like a sheet being inked */ uWipe: { value: new Vector4(1, 0.5, 0, 0.3) }, /** Where the cover closes and opens: see WIPE_FRAG. */ uSoak: { value: new Vector4(0.5, 0.5, 0, 0) }, uDusk: { value: 0 }, uMargin: { value: 9 }, uAllNamed: { value: 0 }, /** The picture steps back: she has a leaf in her hand (App.hush). */ uHush: { value: 0 } };
  private Q = { tSrc: { value: null as WebGLTexture | null }, uUse: U.uUse };
  /** Give these to materials of see-through things (ctx.fx); see FX_HIDE in look.ts. */
  readonly fxUniforms = { tB: U.tB, uUse: U.uUse, uOut: U.uOut };
  /** Called after the browser gave a lost graphics context back. */
  onRestored: (() => void) | null = null;
  lost = false;
  /** The three textures of the paper: compiled from the start on, painted before the first picture (App.warm). */
  readonly paper: { paint(): void };

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('This graphics driver cannot draw into half-float targets');
    this.lean = new Lean(gl, new Set<IUniform>(Object.values(U)));
    this.shadows = new Shadows(this.lean); this.timer = new GpuTimer(gl);
    this.edge = fullMaterial(EDGE_FRAG, U); this.wash = fullMaterial(WASH_FRAG, U); this.print = fullMaterial(COMPOSITE_FRAG, { ...U, ...this.P }); this.present = fullMaterial(PRESENT_FRAG, this.Q);
    this.sky = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: U, depthTest: true, depthWrite: false, blending: NoBlending });
    this.brush = fullMaterial(WIPE_FRAG, { ...U, ...this.P }); this.brush.transparent = true; this.brush.blending = CustomBlending; this.brush.blendSrc = OneFactor; this.brush.blendDst = OneMinusSrcAlphaFactor;
    this.letters.matrixWorldAutoUpdate = false;
    this.paper = makePaper(this.lean);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false; this.lean.forget(); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); this.shadows.make(); makePaper(this.lean).paint();
      const { x, y } = this.screen; this.screen.set(0, 0); this.tex = []; this.fbo = []; this.resize(x, y); this.timer.restore(); this.onRestored?.();
    });
  }

  private texture(internal: number, w: number, h: number, filter: number, levels = 1): WebGLTexture {
    const gl = this.gl, t = gl.createTexture()!, T = gl.TEXTURE_2D;
    gl.bindTexture(T, t); gl.texStorage2D(T, levels, internal, w, h);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_NEAREST : filter); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex.push(t);
    return t;
  }
  private target(color: WebGLTexture[], depth: WebGLTexture | null): WebGLFramebuffer {
    const gl = this.gl, f = gl.createFramebuffer()!, F = gl.FRAMEBUFFER;
    gl.bindFramebuffer(F, f);
    color.forEach((t, i) => gl.framebufferTexture2D(F, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    if (depth) gl.framebufferTexture2D(F, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.drawBuffers(color.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    this.fbo.push(f);
    return f;
  }
  /** Canvas size in device pixels. Reallocates, so call it on window resizes and behind the ink only. */
  resize(w: number, h: number, tier = this.tier): void {
    const k = Math.min(1, Math.sqrt(TIERS[tier] / (w * h))), pw = k > 0.985 ? w : Math.round(w * k), ph = k > 0.985 ? h : Math.round(h * k), gl = this.gl;
    this.tier = tier;
    if (w === this.screen.x && h === this.screen.y && pw === this.size.x && ph === this.size.y) return;
    if (w !== this.screen.x || h !== this.screen.y) { this.canvas.width = w; this.canvas.height = h; }
    this.screen.set(w, h); this.size.set(pw, ph);
    for (const t of this.tex) gl.deleteTexture(t); for (const f of this.fbo) gl.deleteFramebuffer(f);
    this.tex = []; this.fbo = [];
    const levels = Math.min(MIPS, Math.floor(Math.log2(Math.max(pw, ph))) + 1);
    const a = this.texture(gl.RGBA8, pw, ph, gl.LINEAR, levels), b = this.texture(gl.RGBA16F, pw, ph, gl.NEAREST), depth = this.texture(gl.DEPTH_COMPONENT24, pw, ph, gl.NEAREST);
    const e = this.texture(gl.RGBA8, pw, ph, gl.LINEAR, levels), q = this.texture(gl.RGBA8, Math.ceil(pw / 4), Math.ceil(ph / 4), gl.LINEAR);
    this.depth = depth;
    this.world_ = this.target([a, b], depth); this.paint_ = this.target([a], depth); this.ink_ = this.target([e], depth); this.wash_ = this.target([q], null);
    const small = pw !== w || ph !== h, proof = small ? this.texture(gl.RGBA8, pw, ph, gl.LINEAR) : null;
    this.proof = proof ? this.target([proof], null) : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
    U.tA.value = a; U.tB.value = b; U.tE.value = e; U.tW.value = q; this.Q.tSrc.value = proof;
    const s = this.scale || 1; this.scale = 0; this.setScale(s);
  }

  private scale = 1;
  private vw = 1;
  private vh = 1;
  /** Dynamic resolution, 0.5..1. Free: only viewports change. */
  setScale(scale: number): void {
    if (scale === this.scale) return;
    this.scale = scale;
    const x = this.size.x, y = this.size.y;
    this.vw = Math.max(16, Math.round((x * scale) / 4) * 4); this.vh = Math.max(16, Math.round((y * scale) / 4) * 4);
    if (scale === 1) { this.vw = x; this.vh = y; }
    this.use.set(this.vw / x, this.vh / y);
    U.uRes.value.set(x, y, this.vw, this.vh); U.uPx.value = this.vh / 900; U.uAspect.value = x / y;
    if (this.proof) U.uOut.value.set(this.vw, this.vh); else U.uOut.value.set(this.screen.x, this.screen.y);
  }

  begin(): void { this.lean.begin(); }
  private mips(t: WebGLTexture | null): void { if (this.lean.dry) return; const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); this.lean.unit15(); }
  /** Pigment and ink. */
  world(scene: Scene, paint: Scene, ink: Scene, eye: View, only: Only | null = null): void {
    const { gl, lean, vw, vh } = this;
    lean.into(this.world_, vw, vh); lean.writeDepth();
    if (!lean.dry) { gl.clearBufferfv(gl.COLOR, 0, C0); gl.clearBufferfv(gl.COLOR, 1, C1); gl.clearBufferfv(gl.DEPTH, 0, ONE); }
    if (only) for (let i = 0; i < only.world.length; i++) lean.see(only.world[i], eye); else { lean.see(scene, eye); lean.full(this.sky); }
    // Brush strokes in colour go into the pigment only: depth tested, but they leave ids, depth and flood alone.
    // (Their own framebuffer: some drivers write rubbish into a second attachment that is only switched off.)
    if (!only && paint.children.length) { lean.into(this.paint_, vw, vh); lean.see(paint, eye); }
    this.mips(U.tA.value);
    lean.into(this.ink_, vw, vh); lean.full(this.edge);
    if (!only && ink.children.length) lean.see(ink, eye);
    this.mips(U.tE.value);
    lean.into(this.wash_, Math.ceil(vw / 4), Math.ceil(vh / 4)); lean.full(this.wash);
  }
  /** Print it, add what floats in front, put it on the screen. */
  finish(fx: Scene | null, eye: View, only: Only | null = null): void {
    const { lean } = this;
    if (this.proof) lean.into(this.proof, this.vw, this.vh); else lean.into(null, this.screen.x, this.screen.y);
    lean.full(this.print);
    if (fx && only) for (let i = 0; i < only.fx.length; i++) lean.see(only.fx[i], eye); else if (fx) for (let i = 0; i < fx.children.length; i++) if (fx.children[i].visible) { lean.see(fx, eye); break; }
    if (this.proof) { lean.into(null, this.screen.x, this.screen.y); lean.full(this.present); }
    if (only) for (let i = 0; i < only.letters.length; i++) { if (only.letters[i].parent === this.letters) lean.see(only.letters[i], eye); } else if (this.letters.children.length) lean.see(this.letters, eye);
    if (this.P.uWipe.value.x > 0) lean.full(this.brush);
  }
  /** Start compiling what every picture needs. */
  compile(close = false): void { for (const m of [this.edge, this.wash, this.print, this.brush]) this.lean.compileMaterial(m); if (this.proof) this.lean.compileMaterial(this.present); if (!close) this.compileRest(); }
  /** What a close view (SceneCtx.only) at full resolution doesn't need. */
  compileRest(): void { for (const m of this.others) this.lean.compileMaterial(m); }
  get others(): RawShaderMaterial[] { return [this.present, this.sky, ...this.guests]; }
  /** Shaders of other modules that hang in no scene but are needed from the first minute on (the ink that paints signs). */
  readonly guests: RawShaderMaterial[] = [];
}
