// The little that the ink system needs from the graphics card, on top of the engine's drawing code (core/lean.ts).
import type { Object3D, RawShaderMaterial } from 'three';
import { Lean } from '../core/lean';

/** A picture that can be painted into and used as a texture. */
export interface InkTarget { tex: WebGLTexture; fbo: WebGLFramebuffer; readonly w: number; readonly h: number; readonly half: boolean; readonly levels: number }
export interface Rect { x: number; y: number; w: number; h: number }

const NOTHING = new Float32Array(4);
export const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export class InkGpu {
  readonly gl: WebGL2RenderingContext;
  /** Can we paint into half-float textures? Then live ink keeps exact times. */
  readonly half: boolean;
  private readonly all = new Set<InkTarget>();
  constructor(readonly lean: Lean) {
    this.gl = lean.gl;
    this.half = !!(this.gl.getExtension('EXT_color_buffer_float') || this.gl.getExtension('EXT_color_buffer_half_float'));
  }
  /** A stand-alone one, for demos and tests. */
  static on(canvas: HTMLCanvasElement): InkGpu {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL 2 is not available');
    return new InkGpu(new Lean(gl, new Set()));
  }

  target(w: number, h: number, o: { half?: boolean; mips?: boolean } = {}): InkTarget {
    const half = !!o.half && this.half, t = { w, h, half, levels: o.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1 } as InkTarget;
    this.make(t); this.all.add(t);
    return t;
  }
  private make(t: InkTarget): void {
    const gl = this.gl, T = gl.TEXTURE_2D, any = gl.getExtension('EXT_texture_filter_anisotropic');
    t.tex = gl.createTexture()!; t.fbo = gl.createFramebuffer()!;
    gl.bindTexture(T, t.tex); gl.texStorage2D(T, t.levels, t.half ? gl.RGBA16F : gl.RGBA8, t.w, t.h);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, t.levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (any && t.levels > 1) gl.texParameterf(T, any.TEXTURE_MAX_ANISOTROPY_EXT, 4); // (cards that can do less take their most. Asking them would mean waiting until they have finished everything)
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, t.tex, 0);
    gl.clearBufferfv(gl.COLOR, 0, NOTHING);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(T, null);
    this.lean.clean();
  }
  /** After a lost context: every target gets a new texture (their old ones are gone). Contents must be painted again. */
  restore(): void {
    this.gl.getExtension('EXT_color_buffer_float'); this.gl.getExtension('EXT_color_buffer_half_float');
    for (const t of this.all) this.make(t);
  }
  free(t: InkTarget): void { this.gl.deleteTexture(t.tex); this.gl.deleteFramebuffer(t.fbo); this.all.delete(t); }

  /** Draws `root` into a rect of a target. `wipe` clears the rect first. */
  into(t: InkTarget, r: Rect | null, wipe: boolean, root: Object3D | null, material: RawShaderMaterial | null = null): void {
    const gl = this.gl, x = r ? r.x : 0, y = r ? r.y : 0, w = r ? r.w : t.w, h = r ? r.h : t.h;
    this.lean.into(t.fbo, w, h);
    if (r) gl.viewport(x, y, w, h);
    if (wipe) { if (r) { gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); } gl.clearBufferfv(gl.COLOR, 0, NOTHING); if (r) gl.disable(gl.SCISSOR_TEST); }
    if (material) this.lean.fresh(material);
    if (root) this.lean.draw(root, IDENTITY, IDENTITY, false);
  }
  /** Back to the canvas. */
  screen(): void { this.lean.into(null, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight); }

  /** Rebuilds the smaller versions of a picture. */
  mips(t: InkTarget): void {
    if (t.levels < 2) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D);
    this.lean.clean();
  }
}
