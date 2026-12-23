/**
 * One light, two shadow maps: a big one for everything that stands still, drawn once and kept, and a small sharp one that
 * follows the characters and is redrawn every frame. The shader takes the darker of the two.
 */
import {
  DepthFormat, DepthTexture, LessEqualCompare, LinearFilter, Matrix4, NearestFilter, OrthographicCamera, RedFormat, Scene, UnsignedIntType, Vector3, WebGLRenderTarget,
  type Box3, type WebGLRenderer,
} from 'three';
import { U } from './materials';

function depthTarget(size: number): WebGLRenderTarget {
  const depthTexture = new DepthTexture(size, size, UnsignedIntType);
  depthTexture.format = DepthFormat;
  depthTexture.compareFunction = LessEqualCompare;
  depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
  return new WebGLRenderTarget(size, size, { format: RedFormat, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false, depthTexture });
}
const HALF = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const p = new Vector3(), q = new Vector3(), up = new Vector3(0, 1, 0);

export class Shadows {
  private statRT: WebGLRenderTarget;
  private dynRT: WebGLRenderTarget;
  private statCam = new OrthographicCamera();
  private dynCam = new OrthographicCamera();
  private sun = new Vector3();
  /** Set when something in the static map moved or the light turned. */
  dirty = true;
  /** How often the static map was redrawn (perf tool). */
  redraws = 0;

  constructor(private gl: WebGLRenderer, statSize = 2048, private dynSize = 1024) {
    this.statRT = depthTarget(statSize);
    this.dynRT = depthTarget(dynSize);
    gl.initRenderTarget(this.statRT); gl.initRenderTarget(this.dynRT); // so the shader never samples a texture that isn't there yet
    this.statCam.matrixAutoUpdate = this.dynCam.matrixAutoUpdate = false;
    U.uShadowS.value = this.statRT.depthTexture;
    U.uShadowD.value = this.dynRT.depthTexture;
  }

  /** Light direction; a tiny change is ignored so the static map is not redrawn for nothing. */
  aim(sun: Vector3): void { if (this.sun.distanceToSquared(sun) > 1e-6) { this.sun.copy(sun); this.dirty = true; } }

  drawStatic(scene: Scene, box: Box3): void {
    const c = this.statCam;
    box.getCenter(q);
    const r = p.copy(box.max).sub(box.min).length() / 2 + 0.01;
    this.place(c, q, r);
    // Tighten to the box as the light sees it.
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) {
      p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(c.matrixWorldInverse);
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z);
    }
    c.left = x0 - 0.2; c.right = x1 + 0.2; c.bottom = y0 - 0.2; c.top = y1 + 0.2; c.near = -z1 - 0.5; c.far = -z0 + 0.5;
    c.updateProjectionMatrix();
    this.draw(this.statRT, scene, c, U.uShS.value);
    this.dirty = false;
    this.redraws++;
  }
  /** Characters around `at`, within `radius` metres. */
  drawDynamic(scene: Scene, at: Vector3, radius: number): void {
    const c = this.dynCam;
    this.place(c, at, radius * 3);
    // Move in whole texels, so edges don't crawl while the view follows someone.
    const px = (radius * 2) / this.dynSize;
    p.copy(at).applyMatrix4(c.matrixWorldInverse);
    const ox = Math.round(p.x / px) * px - p.x, oy = Math.round(p.y / px) * px - p.y;
    c.left = -radius + ox; c.right = radius + ox; c.bottom = -radius + oy; c.top = radius + oy; c.near = 0.1; c.far = radius * 6;
    c.updateProjectionMatrix();
    this.draw(this.dynRT, scene, c, U.uShD.value);
  }
  /** No characters: park the map where nothing samples it. */
  noDynamic(): void { U.uShD.value.makeTranslation(9, 9, 9); }

  private place(c: OrthographicCamera, at: Vector3, back: number): void {
    c.position.copy(this.sun).multiplyScalar(back).add(at);
    c.up.copy(Math.abs(this.sun.y) > 0.99 ? p.set(0, 0, 1) : up);
    c.updateMatrix(); // lookAt() reads the position from the matrix
    c.lookAt(at);
    c.updateMatrix(); c.updateMatrixWorld(true);
  }
  private draw(rt: WebGLRenderTarget, scene: Scene, cam: OrthographicCamera, out: Matrix4): void {
    out.multiplyMatrices(HALF, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const g = this.gl;
    g.setRenderTarget(rt);
    g.state.buffers.depth.setMask(true);
    g.clear(true, true, false);
    g.render(scene, cam);
  }
  dispose(): void { this.statRT.dispose(); this.dynRT.dispose(); this.statRT.depthTexture?.dispose(); this.dynRT.depthTexture?.dispose(); }
}
