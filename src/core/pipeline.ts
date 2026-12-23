/**
 * Pipeline — turns a scene into a picture.
 *
 *   shadow maps, then the world (colour + normal/id + depth in one go), see-through things on top, then ONE full-screen pass that prints
 *   it on paper. On screens with more pixels than we want to paint, a second pass stretches the print to the screen, and lettering is
 *   drawn last at the screen's own sharpness.
 *
 * Budget (docs/GATE.md B8): at most 3 full-screen passes and 16 texture reads per pixel, about 2.1 million pixels to start with.
 * Targets are only (re)allocated behind the ink between scenes. The quick reaction to a slow frame is to use a smaller part of them.
 */
import { ColorManagement, GLSL3, LinearSRGBColorSpace, NoBlending, RawShaderMaterial, Scene, Vector2, Vector3, Vector4, WebGLRenderer, type IUniform, type PerspectiveCamera } from 'three';
import { Lean } from './lean';
import { FULL_VERT, NOISE_FRAG, PRESENT_FRAG, PRINT_FRAG } from './look';
import { U } from './materials';
import { Shadows } from './shadow';

ColorManagement.enabled = false; // colours are authored in display space and stay there

/** Material for a full-screen pass: pipe.lean.full(material). For generating textures while loading; never add one to the running game. */
export const fullMaterial = (frag: string, uniforms: Record<string, IUniform>): RawShaderMaterial => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: FULL_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });

const SKY = new Float32Array([0, 0, 0, 1]), NONE = new Float32Array([0, 0, 0, 0]), ONE = new Float32Array([1]);
/** Pixels we allow ourselves to paint, by tier. Changes happen at scene changes only. */
export const TIERS = [2.1e6, 3.8e6, 8.3e6];

export class Pipeline {
  readonly gl: WebGL2RenderingContext;
  readonly lean: Lean;
  readonly shadows: Shadows;
  /** Canvas size in device pixels. */
  readonly screen = new Vector2(1, 1);
  /** Size of the targets we paint into. */
  readonly size = new Vector2(1, 1);
  /** The part of the targets that is used this frame, 0..1. */
  readonly use = new Vector2(1, 1);
  tier = 0;
  /** Drawn last, straight onto the screen, at its own resolution: lettering that must be razor sharp. No depth test here. */
  readonly letters = new Scene();
  /** Depth of the world as it was drawn last, for lettering that hides behind things (src/ink). Use it with `use`. */
  depth: WebGLTexture | null = null;
  private tex: WebGLTexture[] = [];
  private fbo: WebGLFramebuffer[] = [];
  private main: WebGLFramebuffer | null = null;
  private fx: WebGLFramebuffer | null = null;
  private proof: WebGLFramebuffer | null = null;
  private print: RawShaderMaterial;
  private present: RawShaderMaterial;
  /** Uniforms of PRINT_FRAG that the game steers. */
  readonly P = {
    tCol: { value: null as WebGLTexture | null }, tNrm: { value: null as WebGLTexture | null }, uNoise: U.uNoise, uUse: { value: this.use }, uPx: { value: new Vector4() },
    uSkyLow: { value: new Vector3() }, uSkyHigh: { value: new Vector3() }, uPaper: U.uPaper, uInk: U.uInk, uSky: U.uSky, uWipe: { value: new Vector4(0, 0.5, 0, 0.3) }, uTime: U.uTime, uSkyOpen: { value: 0 },
  };
  private Q = { tSrc: { value: null as WebGLTexture | null }, uFit: { value: this.use } };
  /** Thickness of the ink line in pixels of a 1080p picture. */
  lineWidth = 1.5;
  /** Called after the browser gave a lost graphics context back. */
  onRestored: (() => void) | null = null;
  lost = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    this.lean = new Lean(gl, new Set<IUniform>(Object.values(U)));
    this.shadows = new Shadows(this.lean);
    this.print = fullMaterial(PRINT_FRAG, this.P); this.present = fullMaterial(PRESENT_FRAG, this.Q);
    this.letters.matrixWorldAutoUpdate = false;
    this.noise();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false; this.lean.forget(); this.shadows.make(); this.noise();
      const { x, y } = this.screen; this.screen.set(0, 0); this.tex = []; this.fbo = []; this.resize(x, y); this.onRestored?.();
    });
  }
  /** The paper: made once on the GPU. */
  private noise(size = 512): void {
    const gl = this.gl, t = gl.createTexture()!, f = gl.createFramebuffer()!, T = gl.TEXTURE_2D, m = fullMaterial(NOISE_FRAG, {});
    gl.bindTexture(T, t); gl.texStorage2D(T, 10, gl.RGBA8, size, size);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, t, 0);
    this.lean.begin(); this.lean.into(f, size, size); this.lean.full(m);
    gl.bindTexture(T, t); gl.generateMipmap(T);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); m.dispose();
    this.lean.clean();
    U.uNoise.value = t;
  }

  private threeR: WebGLRenderer | null = null;
  /** three's own renderer on the same context, for modules that paint textures while loading. Not for the running game. */
  get three(): WebGLRenderer {
    if (this.threeR) return this.threeR;
    const r = new WebGLRenderer({ canvas: this.canvas, context: this.gl });
    r.outputColorSpace = LinearSRGBColorSpace; r.autoClear = false;
    // Our own drawing leaves the context in a state three doesn't know about. Tell it whenever it is about to be used after us.
    for (const k of ['render', 'setRenderTarget', 'compile', 'initTexture', 'initRenderTarget', 'copyTextureToTexture', 'clear'] as const) {
      const f = (r[k] as (...a: unknown[]) => unknown).bind(r);
      (r as unknown as Record<string, unknown>)[k] = (...a: unknown[]) => { if (this.ours) { this.ours = false; r.resetState(); } return f(...a); };
    }
    this.threeR = r; this.lean.three = r; this.ours = true;
    return r;
  }
  private ours = true;

  private texture(internal: number, w: number, h: number, filter: number): WebGLTexture {
    const gl = this.gl, t = gl.createTexture()!, T = gl.TEXTURE_2D;
    gl.bindTexture(T, t); gl.texStorage2D(T, 1, internal, w, h);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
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
    const col = this.texture(gl.RGBA8, pw, ph, gl.LINEAR), nrm = this.texture(gl.RGBA8, pw, ph, gl.NEAREST), depth = this.texture(gl.DEPTH_COMPONENT24, pw, ph, gl.NEAREST);
    this.depth = depth;
    this.main = this.target([col, nrm], depth);
    this.fx = this.target([col], depth); // the same picture without the normal/id layer, for see-through things
    const small = pw !== w || ph !== h, proof = small ? this.texture(gl.RGBA8, pw, ph, gl.LINEAR) : null;
    this.proof = proof ? this.target([proof], null) : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
    this.P.tCol.value = col; this.P.tNrm.value = nrm; this.Q.tSrc.value = proof;
    const s = this.scale || 1; this.scale = 0; this.setScale(s);
  }

  private scale = 1;
  private vw = 1;
  private vh = 1;
  /** Dynamic resolution, 0.5..1. Free: only viewports change. */
  setScale(scale: number): void {
    if (scale === this.scale) return;
    this.scale = scale;
    this.vw = Math.max(16, Math.round(this.size.x * scale)); this.vh = Math.max(16, Math.round(this.size.y * scale));
    this.use.set(this.vw / this.size.x, this.vh / this.size.y);
    this.P.uPx.value.set(1 / this.size.x, 1 / this.size.y, this.size.x / this.size.y, (this.lineWidth * this.vh) / 1080);
  }

  begin(): void { this.ours = true; this.lean.begin(); }
  /** Draw the world, then what floats in front of it. */
  world(scene: Scene, fx: Scene, cam: PerspectiveCamera): void {
    const { gl, lean } = this, v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements;
    lean.into(this.main, this.vw, this.vh); lean.writeDepth();
    gl.clearBufferfv(gl.COLOR, 0, SKY); gl.clearBufferfv(gl.COLOR, 1, NONE); gl.clearBufferfv(gl.DEPTH, 0, ONE);
    lean.draw(scene, v, p);
    for (let i = 0; i < fx.children.length; i++) if (fx.children[i].visible) { lean.into(this.fx, this.vw, this.vh); lean.draw(fx, v, p); break; }
  }
  /** Print it and put it on the screen. */
  finish(cam: PerspectiveCamera): void {
    const { lean } = this;
    if (this.proof) { lean.into(this.proof, this.vw, this.vh); lean.full(this.print); lean.into(null, this.screen.x, this.screen.y); lean.full(this.present); } else { lean.into(null, this.screen.x, this.screen.y); lean.full(this.print); }
    if (this.letters.children.length) lean.draw(this.letters, cam.matrixWorldInverse.elements, cam.projectionMatrix.elements);
  }
  /** Start compiling what every picture needs. */
  compile(): void { this.lean.compileMaterial(this.print); this.lean.compileMaterial(this.present); }
}
