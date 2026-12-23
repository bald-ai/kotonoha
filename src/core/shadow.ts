/**
 * One light, two shadow maps: a big one for everything that stands still, drawn once and kept, and a small sharp one that
 * follows the characters and is redrawn every frame. The shader takes the darker of the two.
 */
import { Matrix4, OrthographicCamera, Vector3, type Box3, type Scene } from 'three';
import type { Lean } from './lean';
import { U } from './materials';

const HALF = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const p = new Vector3(), q = new Vector3(), up = new Vector3(0, 1, 0);
const ONE = new Float32Array([1]);
interface Map2 { fbo: WebGLFramebuffer; tex: WebGLTexture; size: number }

export class Shadows {
  private stat!: Map2;
  private dyn!: Map2;
  private statCam = new OrthographicCamera();
  private dynCam = new OrthographicCamera();
  private sun = new Vector3();
  /** Set when something in the static map moved or the light turned. */
  dirty = true;
  /** How often the static map was redrawn (perf tool). */
  redraws = 0;

  constructor(private lean: Lean, private statSize = 2048, private dynSize = 1024) {
    this.statCam.matrixAutoUpdate = this.dynCam.matrixAutoUpdate = false;
    this.make();
  }
  /** (Re)create the maps. */
  make(): void {
    this.stat = this.target(this.statSize); this.dyn = this.target(this.dynSize);
    U.uShadowS.value = this.stat.tex; U.uShadowD.value = this.dyn.tex; this.dirty = true;
  }
  private target(size: number): Map2 {
    const gl = this.lean.gl, tex = gl.createTexture()!, fbo = gl.createFramebuffer()!, T = gl.TEXTURE_2D;
    gl.bindTexture(T, tex); gl.texStorage2D(T, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); // with comparison: four taps blended for free
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, tex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.clearBufferfv(gl.DEPTH, 0, ONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(T, null);
    return { fbo, tex, size };
  }

  /** Light direction; a tiny change is ignored so the static map is not redrawn for nothing. */
  aim(sun: Vector3): void { if (this.sun.distanceToSquared(sun) > 1e-6) { this.sun.copy(sun); this.dirty = true; } }

  drawStatic(scene: Scene, box: Box3): void {
    const c = this.statCam;
    box.getCenter(q);
    this.place(c, q, p.copy(box.max).sub(box.min).length() / 2 + 0.01);
    // Tighten to the box as the light sees it.
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) {
      p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(c.matrixWorldInverse);
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z);
    }
    c.left = x0 - 0.2; c.right = x1 + 0.2; c.bottom = y0 - 0.2; c.top = y1 + 0.2; c.near = -z1 - 0.5; c.far = -z0 + 0.5;
    this.draw(this.stat, scene, c, U.uShS.value, false);
    this.dirty = false;
    this.redraws++;
  }
  /** Characters around `at`, within `radius` metres. */
  drawDynamic(scene: Scene, at: Vector3, radius: number): void {
    const c = this.dynCam;
    this.place(c, at, radius * 3);
    // Move in whole texels, so edges don't crawl while the view follows someone.
    const px = (radius * 2) / this.dyn.size;
    p.copy(at).applyMatrix4(c.matrixWorldInverse);
    // The light camera looks straight at `at`; shift by the part of a texel that `at` is off the world grid.
    q.set(0, 0, 0).applyMatrix4(c.matrixWorldInverse);
    const ox = q.x - Math.round(q.x / px) * px, oy = q.y - Math.round(q.y / px) * px;
    c.left = -radius + ox; c.right = radius + ox; c.bottom = -radius + oy; c.top = radius + oy; c.near = 0.1; c.far = radius * 6;
    this.draw(this.dyn, scene, c, U.uShD.value, true);
  }
  /** No characters: park the map where nothing samples it. */
  noDynamic(): void { U.uShD.value.makeTranslation(9, 9, 9); }

  private place(c: OrthographicCamera, at: Vector3, back: number): void {
    c.position.copy(this.sun).multiplyScalar(back).add(at);
    if (Math.abs(this.sun.y) > 0.99) c.up.set(0, 0, 1); else c.up.copy(up);
    c.updateMatrix(); // lookAt() reads the position from the matrix
    c.lookAt(at);
    c.updateMatrix(); c.updateMatrixWorld(true);
  }
  private draw(m: Map2, scene: Scene, cam: OrthographicCamera, out: Matrix4, cull: boolean): void {
    cam.updateProjectionMatrix();
    out.multiplyMatrices(HALF, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const l = this.lean;
    l.into(m.fbo, m.size, m.size); l.writeDepth();
    if (!l.dry) l.gl.clearBufferfv(l.gl.DEPTH, 0, ONE);
    l.draw(scene, cam.matrixWorldInverse.elements, cam.projectionMatrix.elements, cull);
  }
}
