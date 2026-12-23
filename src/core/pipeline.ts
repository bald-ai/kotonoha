/**
 * Pipeline — turns a scene into a picture.
 *
 *   shadow maps → world (colour + normal/id + depth in one go) → fx (see-through things, colour only) → bloom → print (POST_FRAG) → canvas
 *
 * All targets are allocated once for the window size. Dynamic resolution only changes how much of them is used, so changing it is free.
 */
import {
  BufferAttribute, BufferGeometry, DepthFormat, DepthTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, NearestFilter, NoBlending,
  OrthographicCamera, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
  ColorManagement, type IUniform, type PerspectiveCamera, type Texture,
} from 'three';
import { BLOOM_DOWN_FRAG, BLOOM_PICK_FRAG, BLOOM_UP_FRAG, FULL_VERT, NOISE_FRAG, POST_FRAG } from './look';
import { U } from './materials';
import { Shadows } from './shadow';

ColorManagement.enabled = false; // colours are authored in display space and stay there

const fsGeo = new BufferGeometry();
fsGeo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const fsCam = new OrthographicCamera();

/** A fullscreen pass. Reusable by other modules (ink, transitions, generated textures). */
export class FullPass {
  readonly mat: RawShaderMaterial;
  private scene = new Scene();
  constructor(frag: string, readonly uniforms: Record<string, IUniform>, vert = FULL_VERT) {
    this.mat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });
    const m = new Mesh(fsGeo, this.mat);
    m.frustumCulled = false; m.matrixAutoUpdate = false;
    this.scene.add(m); this.scene.matrixWorldAutoUpdate = false;
  }
  draw(gl: WebGLRenderer, to: WebGLRenderTarget | null): void { gl.setRenderTarget(to); gl.render(this.scene, fsCam); }
  /** For shader warm-up. */
  get warm(): Scene { return this.scene; }
  dispose(): void { this.mat.dispose(); }
}

/** Runs a fragment shader once and keeps the result as a tiling texture. */
export function bakeTexture(gl: WebGLRenderer, frag: string, size = 512, uniforms: Record<string, IUniform> = {}): Texture {
  const rt = new WebGLRenderTarget(size, size, { depthBuffer: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true });
  const pass = new FullPass(frag, uniforms);
  pass.draw(gl, rt); gl.setRenderTarget(null); pass.dispose();
  return rt.texture;
}

const BLACK = new Float32Array([0, 0, 0, 0]), NOBJ = new Float32Array([0.5, 0.5, 0, 0]), ONE = new Float32Array([1]);

export class Pipeline {
  readonly gl: WebGLRenderer;
  readonly ctx: WebGL2RenderingContext;
  readonly shadows: Shadows;
  /** Canvas size in pixels. */
  readonly size = new Vector2(1, 1);
  /** The part of the targets that was drawn into this frame, 0..1. */
  readonly use = new Vector2(1, 1);
  private main!: WebGLRenderTarget;
  private fxRT!: WebGLRenderTarget;
  private bloom: WebGLRenderTarget[] = [];
  private post: FullPass;
  private pick: FullPass;
  private down: FullPass;
  private up: FullPass;
  /** Uniforms of POST_FRAG that the game steers. */
  readonly P = {
    tCol: { value: null as Texture | null }, tNrm: { value: null as Texture | null }, tDepth: { value: null as Texture | null }, tBloom: { value: null as Texture | null }, uNoise: U.uNoise,
    uUse: { value: this.use }, uPx: { value: new Vector4() }, uCam: { value: new Vector3() },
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
    (U.uNoise.value as Texture).anisotropy = 2;
    this.post = new FullPass(POST_FRAG, this.P);
    this.pick = new FullPass(BLOOM_PICK_FRAG, { tSrc: { value: null }, uUse: { value: this.use }, uStep: { value: new Vector2() } });
    this.down = new FullPass(BLOOM_DOWN_FRAG, { tSrc: { value: null }, uStep: { value: new Vector2() } });
    this.up = new FullPass(BLOOM_UP_FRAG, { tSrc: { value: null }, uStep: { value: new Vector2() }, uGain: { value: 1 } });
  }

  resize(w: number, h: number): void {
    if (w === this.size.x && h === this.size.y) return;
    this.size.set(w, h);
    this.gl.setSize(w, h, false);
    this.main?.dispose(); this.main?.depthTexture?.dispose(); this.fxRT?.dispose(); this.bloom.forEach((b) => b.dispose());
    const depthTexture = new DepthTexture(w, h, UnsignedIntType);
    depthTexture.format = DepthFormat; depthTexture.minFilter = depthTexture.magFilter = NearestFilter;
    this.main = new WebGLRenderTarget(w, h, { count: 2, format: RGBAFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false, depthTexture });
    const [col, nrm] = this.main.textures;
    col.minFilter = col.magFilter = LinearFilter;
    // A second view of the same colour and depth without the normal/id buffer: see-through things draw into this one.
    this.fxRT = new WebGLRenderTarget(w, h, { format: RGBAFormat, type: UnsignedByteType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, depthTexture });
    this.fxRT.textures[0] = col;
    this.bloom = [4, 8, 16, 32].map((d) => new WebGLRenderTarget(Math.max(1, Math.round(w / d)), Math.max(1, Math.round(h / d)), { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false }));
    this.P.tCol.value = col; this.P.tNrm.value = nrm; this.P.tDepth.value = depthTexture; this.P.tBloom.value = this.bloom[0].texture;
    this.P.uPx.value.set(1 / w, 1 / h, w, h);
  }

  /** scale = dynamic resolution, 0.5..1. */
  setScale(scale: number): void {
    const w = Math.max(16, Math.round(this.size.x * scale)), h = Math.max(16, Math.round(this.size.y * scale));
    this.use.set(w / this.size.x, h / this.size.y);
    this.main.viewport.set(0, 0, w, h); this.fxRT.viewport.set(0, 0, w, h);
  }

  /** Draw the world. fx may be null. */
  world(scene: Scene, fx: Scene | null, cam: PerspectiveCamera): void {
    const { gl, ctx } = this;
    gl.setRenderTarget(this.main);
    gl.state.buffers.depth.setMask(true); gl.state.buffers.color.setMask(true);
    ctx.clearBufferfv(ctx.COLOR, 0, BLACK); ctx.clearBufferfv(ctx.COLOR, 1, NOBJ); ctx.clearBufferfv(ctx.DEPTH, 0, ONE);
    gl.render(scene, cam);
    if (fx && fx.children.length) { gl.setRenderTarget(this.fxRT); gl.render(fx, cam); }
    this.P.uCam.value.set(cam.near, cam.far, (this.lineWidth * this.size.y * this.use.y) / 1080);
  }

  /** Halo around lights, then the final print. */
  finish(glow: boolean): void {
    const { gl, bloom, pick, down, up } = this;
    if (glow) {
      pick.uniforms.tSrc.value = this.P.tCol.value; (pick.uniforms.uStep.value as Vector2).set(1 / this.size.x, 1 / this.size.y);
      pick.draw(gl, bloom[0]);
      for (let i = 1; i < bloom.length; i++) { this.blur(down, bloom[i - 1], bloom[i], 0.5); }
      for (let i = bloom.length - 1; i > 0; i--) { up.uniforms.uGain.value = i === 1 ? 1.6 : 1.15; this.blur(up, bloom[i], bloom[i - 1], 0.5); }
      this.glowing = true;
    } else if (this.glowing) {
      gl.setRenderTarget(bloom[0]); gl.setClearColor(0, 1); gl.clear(true, false, false); this.glowing = false;
    }
    this.post.draw(gl, null);
  }
  private glowing = false;
  private blur(p: FullPass, from: WebGLRenderTarget, to: WebGLRenderTarget, r: number): void {
    p.uniforms.tSrc.value = from.texture; (p.uniforms.uStep.value as Vector2).set(r / from.width, r / from.height);
    p.draw(this.gl, to);
  }
  /** Everything that must be compiled before the first picture. */
  get passes(): FullPass[] { return [this.post, this.pick, this.down, this.up]; }
  get target(): WebGLRenderTarget { return this.main; }
}
