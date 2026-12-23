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
import {
  BufferAttribute, BufferGeometry, ColorManagement, DepthFormat, DepthTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, NearestFilter, NoBlending,
  OrthographicCamera, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
  type IUniform, type PerspectiveCamera, type Texture,
} from 'three';
import { FULL_VERT, NOISE_FRAG, PRESENT_FRAG, PRINT_FRAG } from './look';
import { U } from './materials';
import { Shadows } from './shadow';

ColorManagement.enabled = false; // colours are authored in display space and stay there

const fsGeo = new BufferGeometry();
fsGeo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const fsCam = new OrthographicCamera();

/** A full-screen pass. Other modules may use it to generate textures while loading; never add one to the running game. */
export class FullPass {
  readonly mat: RawShaderMaterial;
  readonly scene = new Scene();
  constructor(frag: string, readonly uniforms: Record<string, IUniform>, vert = FULL_VERT) {
    this.mat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });
    const m = new Mesh(fsGeo, this.mat);
    m.frustumCulled = false; m.matrixAutoUpdate = false;
    this.scene.add(m); this.scene.matrixWorldAutoUpdate = false;
  }
  draw(gl: WebGLRenderer, to: WebGLRenderTarget | null): void { gl.setRenderTarget(to); gl.render(this.scene, fsCam); }
  dispose(): void { this.mat.dispose(); }
}

/** Runs a fragment shader once and keeps the result as a tiling texture. */
export function bakeTexture(gl: WebGLRenderer, frag: string, size = 512, uniforms: Record<string, IUniform> = {}): Texture {
  const rt = new WebGLRenderTarget(size, size, { depthBuffer: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true });
  const pass = new FullPass(frag, uniforms);
  pass.draw(gl, rt); gl.setRenderTarget(null); pass.dispose();
  return rt.texture;
}

const SKY = new Float32Array([0, 0, 0, 1]), NONE = new Float32Array([0, 0, 0, 0]), ONE = new Float32Array([1]);
/** Pixels we allow ourselves to paint, by tier. The governor moves between tiers at scene changes only. */
export const TIERS = [2.1e6, 3.8e6, 8.3e6];

export class Pipeline {
  readonly gl: WebGLRenderer;
  readonly ctx: WebGL2RenderingContext;
  readonly shadows: Shadows;
  /** Canvas size in device pixels. */
  readonly screen = new Vector2(1, 1);
  /** Size of the targets we paint into. */
  readonly size = new Vector2(1, 1);
  /** The part of the targets that is used this frame, 0..1. */
  readonly use = new Vector2(1, 1);
  tier = 0;
  /** Drawn last, straight onto the screen, at its own resolution: lettering. Sample U.uNoise etc. freely, but no depth test here. */
  readonly letters = new Scene();
  private main!: WebGLRenderTarget;
  private fxRT!: WebGLRenderTarget;
  private proof: WebGLRenderTarget | null = null;
  private print: FullPass;
  private present: FullPass;
  /** Uniforms of PRINT_FRAG that the game steers. */
  readonly P = {
    tCol: { value: null as Texture | null }, tNrm: { value: null as Texture | null }, uNoise: U.uNoise, uUse: { value: this.use }, uPx: { value: new Vector4() },
    uSkyLow: { value: new Vector3() }, uSkyHigh: { value: new Vector3() }, uPaper: U.uPaper, uInk: U.uInk, uSky: U.uSky, uWipe: { value: new Vector4(0, 0.5, 0, 0.3) }, uTime: U.uTime, uSkyOpen: { value: 0 },
  };
  /** Thickness of the ink line in pixels of a 1080p picture. */
  lineWidth = 1.5;

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    const gl = this.gl;
    this.ctx = gl.getContext() as WebGL2RenderingContext;
    gl.autoClear = false; gl.sortObjects = false; gl.outputColorSpace = LinearSRGBColorSpace; gl.info.autoReset = false;
    gl.setPixelRatio(1);
    this.shadows = new Shadows(gl);
    U.uNoise.value = bakeTexture(gl, NOISE_FRAG, 512);
    this.print = new FullPass(PRINT_FRAG, this.P);
    this.present = new FullPass(PRESENT_FRAG, { tSrc: { value: null }, uFit: { value: this.use } });
    this.letters.matrixWorldAutoUpdate = false;
  }

  /** Canvas size in device pixels. Reallocates, so call it on window resizes and behind the ink only. */
  resize(w: number, h: number, tier = this.tier): void {
    const k = Math.min(1, Math.sqrt(TIERS[tier] / (w * h))), pw = k > 0.985 ? w : Math.round(w * k), ph = k > 0.985 ? h : Math.round(h * k);
    this.tier = tier;
    if (w === this.screen.x && h === this.screen.y && pw === this.size.x && ph === this.size.y) return;
    if (w !== this.screen.x || h !== this.screen.y) this.gl.setSize(w, h, false);
    this.screen.set(w, h); this.size.set(pw, ph);
    this.main?.dispose(); this.main?.depthTexture?.dispose(); this.fxRT?.dispose(); this.proof?.dispose();
    const depthTexture = new DepthTexture(pw, ph, UnsignedIntType);
    depthTexture.format = DepthFormat; depthTexture.minFilter = depthTexture.magFilter = NearestFilter;
    this.main = new WebGLRenderTarget(pw, ph, { count: 2, format: RGBAFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false, depthTexture });
    const [col, nrm] = this.main.textures;
    col.minFilter = col.magFilter = LinearFilter;
    // The same colour and depth without the normal/id buffer: see-through things draw into this one.
    this.fxRT = new WebGLRenderTarget(pw, ph, { format: RGBAFormat, type: UnsignedByteType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, depthTexture });
    this.fxRT.textures[0] = col;
    this.proof = pw === w && ph === h ? null : new WebGLRenderTarget(pw, ph, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false });
    // Both framebuffers share textures; set them up now, because the first use of a target reallocates what is in it.
    this.gl.initRenderTarget(this.main); this.gl.initRenderTarget(this.fxRT); if (this.proof) this.gl.initRenderTarget(this.proof);
    this.P.tCol.value = col; this.P.tNrm.value = nrm; this.present.uniforms.tSrc.value = this.proof?.texture ?? null;
    this.scale = 0; this.setScale(1);
  }

  private scale = 1;
  /** Dynamic resolution, 0.5..1. Free: only viewports change. */
  setScale(scale: number): void {
    if (scale === this.scale) return;
    this.scale = scale;
    const w = Math.max(16, Math.round(this.size.x * scale)), h = Math.max(16, Math.round(this.size.y * scale));
    this.use.set(w / this.size.x, h / this.size.y);
    this.main.viewport.set(0, 0, w, h); this.fxRT.viewport.set(0, 0, w, h); this.proof?.viewport.set(0, 0, w, h);
    this.P.uPx.value.set(1 / this.size.x, 1 / this.size.y, this.size.x / this.size.y, (this.lineWidth * h) / 1080);
  }

  /** Draw the world, then what floats in front of it. */
  world(scene: Scene, fx: Scene, cam: PerspectiveCamera): void {
    const { gl, ctx } = this;
    gl.setRenderTarget(this.main);
    gl.state.buffers.depth.setMask(true); gl.state.buffers.color.setMask(true);
    ctx.clearBufferfv(ctx.COLOR, 0, SKY); ctx.clearBufferfv(ctx.COLOR, 1, NONE); ctx.clearBufferfv(ctx.DEPTH, 0, ONE);
    gl.render(scene, cam);
    for (const o of fx.children) if (o.visible) { gl.setRenderTarget(this.fxRT); gl.render(fx, cam); break; }
  }
  /** Print it and put it on the screen. */
  finish(cam: PerspectiveCamera): void {
    this.print.draw(this.gl, this.proof);
    if (this.proof) this.present.draw(this.gl, null);
    if (this.letters.children.length) { this.gl.setRenderTarget(null); this.gl.render(this.letters, cam); }
  }
  /** Everything that must be compiled before the first picture. */
  get passes(): FullPass[] { return [this.print, this.present]; }
  get target(): WebGLRenderTarget { return this.main; }
}
