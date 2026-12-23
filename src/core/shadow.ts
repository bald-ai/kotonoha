/**
 * One light, two shadow maps: a big one for everything that stands still, drawn once and kept, and a small sharp one that
 * follows the characters and is redrawn every frame. The shader takes the darker of the two.
 */
import { Vector3, type Box3, type Scene } from 'three';
import { View, type Lean } from './lean';
import { U } from './materials';

const ONE = new Float32Array([1]);
interface Map2 { fbo: WebGLFramebuffer; tex: WebGLTexture; size: number }

/**
 * Looking down the light. The directions only change when the sun moves; following someone means changing three numbers, so that is
 * all we do. (three's cameras would build, take apart and invert five matrices for it.)
 */
export class LightView extends View {
  private readonly vm = new Float32Array(16);
  private readonly pm = new Float32Array(16);
  private cx = NaN; private cy = NaN; private cz = NaN; private w = 0; private h = 0; private d = 0;
  /** r, u, f: right, up and towards the light. */
  turn(r: Vector3, u: Vector3, f: Vector3): void {
    const m = this.vm; m[0] = r.x; m[4] = r.y; m[8] = r.z; m[1] = u.x; m[5] = u.y; m[9] = u.z; m[2] = f.x; m[6] = f.y; m[10] = f.z; m[15] = 1; this.cx = NaN;
  }
  /** A box in light space: middle x, y, nearest z, half width, half height, depth. `out`: world to 0..1 in the shadow map, for the shaders. */
  aim(cx: number, cy: number, cz: number, w: number, h: number, d: number, out: { elements: number[] }): void {
    if (cx === this.cx && cy === this.cy && cz === this.cz && w === this.w && h === this.h && d === this.d) return;
    this.cx = cx; this.cy = cy; this.cz = cz; this.w = w; this.h = h; this.d = d;
    const v = this.vm, p = this.pm, e = out.elements, z = -2 / d;
    v[12] = -cx; v[13] = -cy; v[14] = -cz;
    p[0] = 1 / w; p[5] = 1 / h; p[10] = z; p[14] = -1; p[15] = 1;
    for (let c = 0; c < 3; c++) { e[c * 4] = v[c * 4] / w / 2; e[c * 4 + 1] = v[c * 4 + 1] / h / 2; e[c * 4 + 2] = (v[c * 4 + 2] * z) / 2; e[c * 4 + 3] = 0; }
    e[12] = 0.5 - cx / w / 2; e[13] = 0.5 - cy / h / 2; e[14] = (-cz * z) / 2; e[15] = 1;
    this.set(v, p);
  }
  /** Someone else changed `out`: write it again next time. */
  forget(): void { this.cx = NaN; }
}

export class Shadows {
  private stat!: Map2;
  private dyn!: Map2;
  private statView = new LightView();
  private dynView = new LightView();
  private sun = new Vector3();
  // right, up and towards the light
  private r = new Vector3(1, 0, 0); private u = new Vector3(0, 0, -1); private f = new Vector3(0, 1, 0);
  /** Set when something in the static map moved or the light turned. */
  dirty = true;
  /** How often the static map was redrawn (perf tool). */
  redraws = 0;

  constructor(private lean: Lean, private statSize = 2048, private dynSize = 1024) {
    this.turn(); this.make();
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
  aim(sun: Vector3): void { if (this.sun.distanceToSquared(sun) > 1e-6) { this.sun.copy(sun); this.turn(); this.dirty = true; } }
  private turn(): void {
    const { r, u, f } = this;
    if (this.sun.lengthSq() > 0) f.copy(this.sun).normalize();
    if (Math.abs(f.y) > 0.99) r.set(f.y, -f.x, 0); else r.set(f.z, 0, -f.x); // level, and square to the light
    r.normalize(); u.crossVectors(f, r);
    this.statView.turn(r, u, f); this.dynView.turn(r, u, f); this.last[3] = 0;
  }

  drawStatic(scene: Scene, box: Box3): void {
    // The box as the light sees it.
    const { r, u, f } = this; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? box.max.x : box.min.x, y = i & 2 ? box.max.y : box.min.y, z = i & 4 ? box.max.z : box.min.z, a = r.x * x + r.y * y + r.z * z, b = u.x * x + u.y * y + u.z * z, c = f.x * x + f.y * y + f.z * z;
      x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); z0 = Math.min(z0, c); z1 = Math.max(z1, c);
    }
    this.statView.aim((x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.5, (x1 - x0) / 2 + 0.2, (y1 - y0) / 2 + 0.2, z1 - z0 + 1, U.uShS.value);
    this.draw(this.stat, scene, this.statView, false);
    this.dirty = false;
    this.redraws++;
  }
  /** Characters around `at`, within `radius` metres. Before anything is drawn in this frame: programs look at shared uniforms once per frame. */
  follow(at: Vector3, radius: number): void {
    // Move in whole texels, so edges don't crawl while the view follows someone; in depth in steps of half a metre.
    const { r, u, f, last } = this, px = (radius * 2) / this.dyn.size, x = at.x, y = at.y, z = at.z;
    if (last[0] === x && last[1] === y && last[2] === z && last[3] === radius) return; // she stands still: it is there already
    last[0] = x; last[1] = y; last[2] = z; last[3] = radius;
    this.dynView.aim(Math.round((r.x * x + r.y * y + r.z * z) / px) * px, Math.round((u.x * x + u.y * y + u.z * z) / px) * px, (Math.round((f.x * x + f.y * y + f.z * z) * 2) / 2) + radius * 3, radius, radius, radius * 6, U.uShD.value);
  }
  drawDynamic(scene: Scene): void { this.draw(this.dyn, scene, this.dynView, true); }
  /** Instead of follow() when there are no characters: park the map where nothing samples it. */
  noDynamic(): void { if (this.last[3] === -1) return; this.last[3] = -1; U.uShD.value.makeTranslation(9, 9, 9); this.dynView.forget(); }
  /** What follow() was told last: x, y, z, radius. (0: nothing yet, -1: parked) */
  private readonly last = new Float64Array(4);

  private draw(m: Map2, scene: Scene, view: View, cull: boolean): void {
    const l = this.lean;
    l.into(m.fbo, m.size, m.size); l.writeDepth();
    if (!l.dry) l.gl.clearBufferfv(l.gl.DEPTH, 0, ONE);
    l.see(scene, view, cull);
  }
}
