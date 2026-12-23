// The writing moment. A leaf of washi drifts in, she brushes one character on it, the ink settles into its best shape,
// the word's colour runs through the leaf, and the leaf flutters off to the thing it names.
//
//   const pad = new WritePad(renderer, painter, canvas);
//   const done = pad.write('木', { color: [0.78, 0.28, 0.16], to: () => screenSpotOfTheTree });
//   every frame:  pad.update(dt);  if (pad.active) pad.render();      // draws over what is already on the canvas
//   const { helped, misses } = await done;
import { CustomBlending, GLSL3, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, UnsignedByteType, Vector4, WebGLRenderTarget, ZeroFactor } from 'three';
import type { WebGLRenderer } from 'three';
import { Fude, Gold } from './fude.ts';
import { bakeLeaf, LeafSheet } from './leaf.ts';
import type { LeafTextures } from './leaf.ts';
import { matchStroke, resample } from './match.ts';
import type { InkPainter, PaintOptions } from './painter.ts';
import { footWidth, SAMPLES, shapeGlyph, STRIDE } from './shape.ts';
import type { InkShape } from './shape.ts';
import { glyph } from './strokes.ts';

/** A place on the canvas in CSS pixels; `size` is the edge of the character's square there. */
export interface Spot { x: number; y: number; size: number }

export interface WriteOptions {
  /** Colour of the word, display-space 0..1. It floods the leaf at the end. */
  color?: readonly [number, number, number];
  /** Where the leaf comes from (default: drifts in from above) and where it goes. A function is asked every frame, so the camera may move. */
  from?: Spot | (() => Spot);
  to?: Spot | (() => Spot);
  /** false: the leaf stays where it is when the promise resolves; call close() yourself. */
  leave?: boolean;
  /** How dark the world behind gets, 0..1. Default 0.5. */
  scrim?: number;
}
export interface WriteResult { char: string; skipped: boolean; helped: boolean; misses: number; seconds: number }

/** Moments for sound and staging. Positions are 0..1 in the character's square, speed in squares per second. */
export interface PadHooks {
  arrive?(seconds: number): void;
  ready?(): void;
  strokeStart?(index: number, x: number, y: number): void;
  strokeMove?(speed: number, pressure: number, x: number, y: number): void;
  strokeEnd?(index: number, ok: boolean): void;
  /** The ink has slid into its final shape. */
  settle?(index: number, last: boolean): void;
  /** Last stroke in place: colour runs through the leaf. */
  finish?(char: string): void;
  leave?(seconds: number): void;
  land?(char: string): void;
}
export interface PadOptions { hooks?: PadHooks; reducedMotion?: boolean; keyboard?: boolean }

const PAD = 0.14;          // room around the character in the ink buffer
const CLOCK = 64;          // seconds covered by the time channel
const LEN = SAMPLES * STRIDE;
const MAX = 34;            // strokes, plus one for the stroke that is fading
const RAW = 2048;
const ARRIVE = 1.25, FINISH = 1.25, LEAVE = 1.25, SETTLE = 0.34;
const KEEP = 0.24;         // how much of her own line stays

const enum Phase { Off, Arrive, Write, Finish, Hold, Leave }
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const outCubic = (t: number) => 1 - (1 - t) ** 3;
/** Runs a little past the goal and comes back. */
const outBack = (t: number) => { const c = 1.25, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

const SCRIM_FRAG = /* glsl */ `
precision highp float;
in vec2 vP; uniform vec4 uScrim; out vec4 o;
void main() { float a = uScrim.w * (0.72 + 0.28 * smoothstep(0.2, 1.3, length(vP))); o = vec4(uScrim.rgb * a, a); }`;

export class WritePad {
  hooks: PadHooks;
  reducedMotion: boolean;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 60);
  private readonly root = new Group();
  private tex: LeafTextures | null = null;
  private sheet: LeafSheet | null = null;
  private readonly fude = new Fude();
  private readonly gold = new Gold();
  private readonly scrim: Mesh<PlaneGeometry, RawShaderMaterial>;
  private readonly scrimU = { value: new Vector4(0.07, 0.08, 0.13, 0) };
  private ink: WebGLRenderTarget | null = null;
  private guide: WebGLRenderTarget | null = null;
  private mips = false;

  // layout, CSS pixels
  private w = 1; private h = 1; private dpr = 1; private box = 1; private cx = 0; private cy = 0;

  // the character
  private char = '';
  private ideal: InkShape | null = null;
  private readonly live: InkShape = { data: new Float32Array((MAX + 1) * LEN), strokes: 0, times: new Float32Array(0), duration: CLOCK, seed: 1 };
  private readonly from = new Float32Array(MAX * LEN);
  private readonly to = new Float32Array(MAX * LEN);
  private readonly settleT = new Float32Array(MAX).fill(-1);
  private count = 0;
  private current = 0;
  private wild = -1;       // time since a stroke went wrong
  private patience = 1;
  private misses = 0;
  private helped = false; private skipped = false;

  // the line being drawn: x, y | time, speed, weight, pool
  private readonly raw = new Float32Array(RAW * 2);
  private readonly rawInfo = new Float32Array(RAW * 4);
  private n = 0;
  private drawing = false; private pointer = -1;
  private px = 0; private py = 0; private sx = 0; private sy = 0; private speed = 0; private lastMove = 0;
  private hoverX = 0.9; private hoverY = 0.75; private hovering = false;

  // clocks
  private phase = Phase.Off; private t = 0; private clock = 0; private total = 0; private idle = 0; private hint = 0;
  private auto = 0; private holding = false; private rush = false; private gap = 0;
  private options: WriteOptions = {};
  private done: ((r: WriteResult) => void) | null = null;
  private inkDirty = false; private dirty = true;
  private vx = 0; private vy = 0; private press = 0; private lift = 1; private shown = 0;
  private readonly paintOptions: PaintOptions = { pad: PAD, clock: CLOCK, detail: 300 };
  private readonly rect = { x: 0, y: 0, w: 1, h: 1 };
  private readonly scratch = new Float32Array(SAMPLES * 2);
  private readonly smoothX = new Float32Array(SAMPLES);
  private readonly smoothY = new Float32Array(SAMPLES);

  constructor(readonly renderer: WebGLRenderer, readonly painter: InkPainter, readonly dom: HTMLElement, options: PadOptions = {}) {
    this.hooks = options.hooks ?? {};
    this.reducedMotion = options.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.scrim = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({
      glslVersion: GLSL3, uniforms: { uScrim: this.scrimU }, fragmentShader: SCRIM_FRAG, vertexShader: 'in vec3 position; out vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    }));
    this.scrim.frustumCulled = false;
    this.scene.add(this.scrim, this.root);
    this.root.add(this.gold.mesh, this.fude.shadow, this.fude.mesh);
    [this.scrim, null, null, this.gold.mesh, this.fude.shadow, this.fude.mesh].forEach((m, i) => { if (m) m.renderOrder = 100 + i; });
    this.keyboard = options.keyboard ?? true;
  }
  private readonly keyboard: boolean;

  /** True from write() until the leaf has landed. */
  get active(): boolean { return this.phase !== Phase.Off; }
  /** False when the picture has not changed since the last render(): with a paused world behind, the frame can be skipped. */
  get needsRender(): boolean { return this.active && this.dirty; }
  get writing(): boolean { return this.phase === Phase.Write; }

  /** Canvas size in CSS pixels and device pixels per CSS pixel. Call on resize (write() measures the element by itself). */
  resize(w: number, h: number, dpr: number): void {
    this.w = w; this.h = h; this.dpr = dpr;
    this.box = Math.round(Math.min(h * 0.545, w * 0.74, 860));
    this.cx = w / 2; this.cy = h * 0.505;
    const D = 5, cam = this.camera;
    cam.fov = (2 * Math.atan(h / this.box / 2 / D) * 180) / Math.PI; cam.aspect = w / h; cam.position.z = D; cam.updateProjectionMatrix();
    this.root.position.set((this.cx - w / 2) / this.box, (h / 2 - this.cy) / this.box, 0);
    this.dirty = true;
    if (this.active) this.allocate();
  }

  /** Builds textures and compiles shaders. Call while a scene loads, so that the first leaf does not hitch. */
  warm(): void {
    this.measure(); this.allocate();
    this.painter.warm();
    this.renderer.compile(this.scene, this.camera);
  }

  /** Starts the moment. Resolves when the leaf has landed (or, with leave: false, when the character is finished). */
  write(char: string, options: WriteOptions = {}): Promise<WriteResult> {
    if (this.active) this.end();
    this.measure(); this.allocate();
    this.options = options; this.char = char;
    const def = glyph(char), ideal = this.ideal = shapeGlyph(def, { seed: (char.codePointAt(0)! % 89) + 3, thirst: 0.5 });
    this.count = Math.min(MAX, ideal.strokes); this.current = 0; this.patience = 1; this.misses = 0; this.helped = this.skipped = false;
    this.live.data.fill(0); this.live.strokes = 0; this.live.seed = ideal.seed; this.settleT.fill(-1); this.wild = -1; this.n = 0; this.drawing = false;
    this.clock = 0; this.total = 0; this.idle = 0; this.hint = 0; this.auto = 0; this.holding = false; this.rush = false; this.gap = 0; this.shown = 0; this.lift = 1; this.press = 0;
    this.setMips(false);
    this.painter.paint(ideal, this.guide!, { x: 0, y: 0, w: this.guide!.width, h: this.guide!.height }, { pad: PAD });
    this.painter.clear(this.ink!);
    const u = this.sheet!.u, c = options.color ?? [0.80, 0.33, 0.20];
    u.uTint.value.set(c[0], c[1], c[2]); u.uFlood.value.set(0.5, 0.5, 0, 0); u.uGuide.value.set(0, 0, -1, 0); u.uInkMap.value.set(1 / (1 + 2 * PAD), PAD / (1 + 2 * PAD), CLOCK, 0);
    this.gold.mesh.visible = false; this.fude.opacity = 0;
    const p = ideal.data; this.hoverX = this.sx = p[0] + 0.35; this.hoverY = this.sy = p[1] + 0.42; this.hovering = false;
    this.go(Phase.Arrive);
    this.hooks.arrive?.(this.reducedMotion ? 0.25 : ARRIVE);
    this.listen(true);
    return new Promise((r) => { this.done = r; });
  }

  /** "Write it for me": while true, the brush writes by itself. A stroke that has begun is always finished. */
  hold(on: boolean): void { this.holding = on; if (on && this.active && !this.drawing) this.idle = 0; }
  /** Finishes the character in a flash and moves on. */
  skip(): void { if (this.phase === Phase.Arrive || this.phase === Phase.Write) { this.rush = true; this.skipped = true; if (this.drawing) this.drop(); } }
  /** Sends the leaf away after write(…, { leave: false }). */
  close(to?: WriteOptions['to']): Promise<void> {
    if (this.phase !== Phase.Hold) return Promise.resolve();
    if (to) this.options.to = to;
    this.leave();
    return new Promise((r) => { this.done = () => r(); });
  }

  // -------------------------------------------------------------------------------------------- every frame

  update(dt: number): void {
    if (this.phase === Phase.Off) return;
    dt = Math.min(dt, 0.05);
    this.t += dt; this.total += dt;
    if (this.clock < CLOCK - 1) this.clock += dt;
    const u = this.sheet!.u;
    if (this.phase === Phase.Arrive) this.arriving();
    else if (this.phase === Phase.Write) this.write1(dt);
    else if (this.phase === Phase.Finish) this.finishing();
    else if (this.phase === Phase.Leave) this.leaving();
    if (!this.active) return;

    for (let k = 0; k < this.count; k++) if (this.settleT[k] >= 0) this.settling(k, dt);
    if (this.wild >= 0) this.fading(dt);
    this.moveFude(dt);
    if (this.gold.update(dt)) this.dirty = true;

    const g = u.uGuide.value, wantGuide = this.phase === Phase.Write || (this.phase === Phase.Arrive && this.t > ARRIVE * 0.72) ? 1 : 0;
    if (g.w !== wantGuide) { g.w = wantGuide > g.w ? Math.min(1, g.w + dt * 4) : Math.max(0, g.w - dt * 5); this.dirty = true; }
    const dim = (this.options.scrim ?? 0.5) * (this.phase === Phase.Leave ? 1 - smooth(0.1, 0.75, this.t / this.leaveTime()) : this.phase === Phase.Arrive ? smooth(0, 0.8, this.t / ARRIVE) : 1);
    if (this.scrimU.value.w !== dim) { this.scrimU.value.w = dim; this.dirty = true; }
    if (u.uInkMap.value.w !== this.clock) {
      u.uInkMap.value.w = this.clock;
      if (this.clock - this.lastTouch < 5) this.dirty = true; // still drying
    }
  }
  private lastTouch = 0;

  /** Draws over whatever is on the canvas. */
  render(): void {
    if (!this.active || !this.sheet) return;
    const r = this.renderer, auto = r.autoClear;
    if (this.inkDirty) {
      this.inkDirty = false;
      const ink = this.ink!;
      this.rect.w = ink.width; this.rect.h = ink.height;
      this.painter.paint(this.live, ink, this.rect, this.paintOptions);
    }
    r.autoClear = false;
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);
    r.autoClear = auto;
    this.dirty = false;
  }

  // -------------------------------------------------------------------------------------------- the leaf comes and goes

  private spot(s: Spot | (() => Spot) | undefined, fallback: Spot): Spot { return typeof s === 'function' ? s() : s ?? fallback; }

  /** x, y in squares from the centre of the pad (y up), rotations in radians. */
  private pose(x: number, y: number, size: number, rx: number, ry: number, rz: number, cup: number, ripple: number, high: number, alpha: number): void {
    const s = this.sheet!, m = s.mesh, d = s.shadow, b = s.u.uBend.value;
    m.position.set(x, y, 0); m.rotation.set(rx, ry, rz); m.scale.setScalar(size);
    b.set(cup, -0.02 - cup * 0.25, ripple, this.total * 9);
    d.position.set(x + 0.022 + high * 0.10, y - 0.034 - high * 0.16, 0); d.rotation.set(rx, ry, rz); d.scale.setScalar(size * (1 + high * 0.05));
    s.shadowMood.value.x = alpha * (0.62 - 0.32 * clamp(high)); s.u.uMood.value.x = alpha;
    this.dirty = true;
  }

  private arriving(): void {
    if (this.reducedMotion) {
      const a = clamp(this.t / 0.25); this.pose(0, 0, 1, 0, 0, 0, 0.06, 0, 0, a);
      if (a >= 1) this.go(Phase.Write);
      return;
    }
    const u = clamp(this.t / ARRIVE), e = 1 - (1 - u) ** 2.6, rest = 1 - e;
    const s = this.spot(this.options.from, { x: this.cx + this.w * 0.16, y: -this.box * 0.75, size: this.box * 0.62 });
    const x0 = (s.x - this.cx) / this.box, y0 = (this.cy - s.y) / this.box, k0 = s.size / this.box;
    const swing = Math.cos(u * 7.4 + 0.5) * (1 - u) ** 1.35, side = Math.sin(u * 7.4 + 0.5) * (1 - u) ** 1.25;     // a falling leaf slides from side to side
    this.pose(x0 * rest + side * 0.34, y0 * rest - Math.abs(side) * 0.10, k0 + (1 - k0) * e + 0.02 * Math.sin(clamp((u - 0.55) / 0.45) * Math.PI), -0.50 * rest - 0.25 * swing, 1.05 * swing, -0.62 * swing + 0.10 * rest,
      0.06 + 0.40 * rest + 0.10 * Math.abs(swing), 0.05 * rest, rest * 1.6, smooth(0, 0.12, u));
    if (u >= 1) { this.pose(0, 0, 1, 0, 0, 0, 0.06, 0, 0, 1); this.go(Phase.Write); }
  }

  private leaveTime(): number { return this.reducedMotion ? 0.3 : LEAVE; }
  private leave(): void { this.setMips(true); this.go(Phase.Leave); this.hooks.leave?.(this.leaveTime()); }
  private leaving(): void {
    const T = this.leaveTime(), u = clamp(this.t / T);
    if (this.reducedMotion || !this.options.to) {
      const up = this.reducedMotion ? 0 : u * u * 0.9; // nobody to fly to: the wind takes it
      this.pose(up * 0.5, up, 1 - 0.25 * u * (this.reducedMotion ? 0 : 1), up * -0.5, Math.sin(u * 6) * up * 0.9, Math.sin(u * 5) * up * 0.5, 0.06 + up * 0.4, 0.04 * up, up * 2, 1 - smooth(this.reducedMotion ? 0 : 0.55, 1, u));
    } else {
      const s = this.spot(this.options.to, { x: 0, y: 0, size: 60 }), x1 = (s.x - this.cx) / this.box, y1 = (this.cy - s.y) / this.box, k1 = Math.max(0.02, s.size / this.box);
      const ready = smooth(0, 0.16, u), v = clamp((u - 0.12) / 0.88), e = v * v * (3 - 2 * v), i = 1 - e;           // breathe in, then go
      const mx = x1 * 0.42 - 0.14 * Math.sign(x1 || 1), my = Math.max(0, y1) + 0.46, wild = Math.sin(v * Math.PI);
      const x = 2 * i * e * mx + e * e * x1, y = 2 * i * e * my + e * e * y1 + 0.02 * ready * (1 - v);
      const k = Math.exp(Math.log(k1) * e ** 0.85) * (1 + 0.045 * Math.sin(ready * Math.PI * 0.5) * (1 - v) ** 3);
      this.pose(x + Math.sin(v * 12) * 0.06 * wild, y, k, -0.55 * wild + 0.35 * Math.sin(v * 9) * wild, 1.0 * Math.sin(v * 11 + 0.4) * wild, 0.55 * Math.sin(v * 8) * wild, 0.06 + 0.12 * ready * (1 - v) + 0.45 * wild, 0.03 * wild, ready * (1 - v * 0.8) * 1.2, 1 - smooth(0.94, 1, u) * 0.999);
    }
    if (u >= 1) { this.hooks.land?.(this.char); this.end(); }
  }

  private finishing(): void {
    const T = this.reducedMotion ? 0.6 : this.rush ? 0.7 : FINISH, u = clamp(this.t / T), f = this.sheet!.u.uFlood.value;
    f.z = this.reducedMotion ? 2 : outCubic(clamp(u / 0.92)) * 1.75; f.w = this.reducedMotion ? u : smooth(0, 0.08, u);
    if (!this.reducedMotion) {
      const beat = Math.sin(clamp(u / 0.34) * Math.PI) * 0.022;
      this.pose(0, 0, 1 + beat, 0, 0, 0, 0.06 + beat * 2, 0, beat * 6, 1);
    }
    this.dirty = true;
    if (u >= 1) {
      if (this.options.leave === false) { this.go(Phase.Hold); this.listen(false); this.resolve(); } else this.leave();
    }
  }

  // -------------------------------------------------------------------------------------------- writing

  private write1(dt: number): void {
    const ideal = this.ideal!, u = this.sheet!.u, k = this.current;
    if (k >= this.count) { // everything written: wait until the last stroke has settled
      if (this.settleT.every((t) => t < 0) && this.wild < 0) this.finish();
      return;
    }
    // Hint: the stroke to write is tinted, a brighter spot runs along it while nothing happens.
    const g = u.uGuide.value, t0 = ideal.times[k * 2] / ideal.duration, t1 = ideal.times[k * 2 + 1] / ideal.duration;
    if (g.x !== t0) { g.x = t0; g.y = t1 + 0.055 / ideal.duration; this.dirty = true; } // the sides of a stroke arrive a little after its tip
    if (!this.drawing && this.auto === 0) {
      this.hint += dt / (0.55 + 1.1 * (ideal.times[k * 2 + 1] - ideal.times[k * 2]));
      if (this.hint > 2.1) this.hint = 0;
      const at = this.hint < 1.25 ? t0 + (t1 - t0) * (this.hint * 1.2 - 0.15) : -1;
      if (g.z !== at) { g.z = at; this.dirty = true; }
    } else if (g.z !== -1) { g.z = -1; this.dirty = true; }

    if (this.drawing) this.drawLive(dt);
    else if (this.holding || this.rush || this.auto > 0) this.writeForHer(dt);
  }

  /** The line so far, resampled into this stroke's samples. */
  private drawLive(dt: number): void {
    // Lingering lets the ink spread.
    const still = this.clock - this.lastMove, info = this.rawInfo, last = (this.n - 1) * 4;
    if (still > 0.05 && this.n > 0) {
      info[last + 2] = Math.min(1.42, info[last + 2] + dt * 0.55); info[last + 3] = Math.min(1, info[last + 3] + dt * 2.4);
      this.speed *= Math.exp(-dt * 14);
      this.hooks.strokeMove?.(this.speed, this.press, this.sx, this.sy);
    }
    this.sampleRaw(this.current, 1, null);
    this.live.strokes = Math.max(this.live.strokes, this.current + 1);
    this.touch();
  }

  /**
   * Fills live stroke k from the raw line. With `fractions` (another stroke's samples) the points are spaced like that stroke's,
   * and what lies beyond `reach` of it piles up at the end of the line: the ink will run on from there by itself.
   */
  private sampleRaw(k: number, used: number, fractions: Float32Array | null, reach = 1): void {
    const { raw, rawInfo: info, live } = this, d = live.data, at = k * LEN, def = glyph(this.char).strokes[k], R = def.width / 2, n = this.n;
    let total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(raw[i * 2] - raw[i * 2 - 2], raw[i * 2 + 1] - raw[i * 2 - 1]);
    const L = Math.max(1e-5, total * used), id = k + Math.min(0.99, R * 8);
    let j = 1, done = 0, seg = n > 1 ? Math.hypot(raw[2] - raw[0], raw[3] - raw[1]) : 0;
    const idealLen = fractions ? fractions[at + LEN - STRIDE + 3] : 1;
    for (let i = 0; i < SAMPLES; i++) {
      const f = fractions ? clamp(fractions[at + i * STRIDE + 3] / idealLen / reach) : i / (SAMPLES - 1), s = L * f, p = at + i * STRIDE;
      while (j < n - 1 && done + seg < s) { done += seg; j++; seg = Math.hypot(raw[j * 2] - raw[j * 2 - 2], raw[j * 2 + 1] - raw[j * 2 - 1]); }
      const a = Math.max(0, j - 1), b = Math.min(n - 1, j), m = seg > 1e-6 ? clamp((s - done) / seg) : 0, ai = a * 4, bi = b * 4;
      const speed = info[ai + 1] + (info[bi + 1] - info[ai + 1]) * m, weight = info[ai + 2] + (info[bi + 2] - info[ai + 2]) * m;
      const head = def.width * 0.55;
      d[p] = raw[a * 2] + (raw[b * 2] - raw[a * 2]) * m; d[p + 1] = raw[a * 2 + 1] + (raw[b * 2 + 1] - raw[a * 2 + 1]) * m;
      d[p + 2] = R * weight * (0.45 + 0.55 * smooth(0, head, s + 0.004 + (this.clock - info[0]) * 0.10));
      d[p + 3] = s;
      d[p + 4] = clamp(0.08 + 0.34 * smooth(1.2, 5, speed) + 0.24 * smooth(0.15, 1.3, s));
      d[p + 5] = Math.max(0.75 * Math.exp(-((s / (def.width * 0.8)) ** 2)), info[ai + 3] + (info[bi + 3] - info[ai + 3]) * m);
      d[p + 6] = info[ai] + (info[bi] - info[ai]) * m;
      d[p + 7] = id;
    }
    for (let i = 0; i < SAMPLES; i++) { // the slanted footprint, as in shape.ts
      const p = at + i * STRIDE, a = at + Math.max(0, i - 1) * STRIDE, b = at + Math.min(SAMPLES - 1, i + 1) * STRIDE, x = d[b] - d[a], y = d[b + 1] - d[a + 1], l = Math.hypot(x, y);
      d[p + 2] /= l > 1e-6 ? footWidth(x / l, y / l) : 1;
      if (fractions && fractions[p + 3] / idealLen > reach) d[p + 2] *= 0.35;
    }
  }

  private begin(x: number, y: number): void {
    this.n = 0; this.drawing = true; this.helpedHere = false; this.speed = 0; this.sx = this.px = x; this.sy = this.py = y; this.lastMove = this.clock; this.idle = 0; this.hint = 0;
    this.push(x, y, 0.92, 0.7);
    this.hooks.strokeStart?.(this.current, x, y);
    this.touch();
  }
  private helpedHere = false;
  private push(x: number, y: number, weight: number, pool: number): void {
    if (this.n >= RAW) return;
    const i = this.n++;
    this.raw[i * 2] = x; this.raw[i * 2 + 1] = y;
    this.rawInfo[i * 4] = this.clock; this.rawInfo[i * 4 + 1] = this.speed; this.rawInfo[i * 4 + 2] = weight; this.rawInfo[i * 4 + 3] = pool;
  }
  private move(x: number, y: number, dt: number, force: number): void {
    // A light smoothing takes the jitter out of a mouse without a visible lag.
    const a = 1 - Math.exp(-dt / 0.011), nx = this.sx + (x - this.sx) * a, ny = this.sy + (y - this.sy) * a, d = Math.hypot(nx - this.sx, ny - this.sy);
    this.px = x; this.py = y;
    this.speed += (d / Math.max(0.001, dt) - this.speed) * (1 - Math.exp(-dt / 0.045));
    this.vx = nx - this.sx; this.vy = ny - this.sy;
    if (d < 0.0012) return;
    this.sx = nx; this.sy = ny; this.lastMove = this.clock;
    const last = this.n ? this.rawInfo[(this.n - 1) * 4 + 2] : 1, want = force > 0 ? 0.45 + 1.0 * force : 1.10 - 0.36 * smooth(0.5, 4.2, this.speed);
    this.push(nx, ny, last + (want - last) * (1 - Math.exp(-d / 0.035)), 0.5 * smooth(0.45, 0.05, this.speed));
    this.hooks.strokeMove?.(this.speed, force > 0 ? force : want - 0.3, nx, ny);
  }

  /** The brush is lifted: is this the stroke? */
  private release(): void {
    this.drawing = false; this.pointer = -1;
    if (Math.hypot(this.px - this.sx, this.py - this.sy) > 0.002) this.push(this.px, this.py, this.n ? this.rawInfo[(this.n - 1) * 4 + 2] : 1, 0);
    const k = this.current, ideal = this.ideal!, m = matchStroke(this.raw, this.n, ideal.data, k * LEN, SAMPLES, this.patience);
    let len = 0;
    for (let i = 1; i < this.n; i++) len += Math.hypot(this.raw[i * 2] - this.raw[i * 2 - 2], this.raw[i * 2 + 1] - this.raw[i * 2 - 1]);
    if (!m.ok && this.misses >= 3 && this.patience > 2 && len > 0.08) { m.ok = true; m.reach = m.used = 1; } // she has tried enough: any honest stroke will do
    this.hooks.strokeEnd?.(k, m.ok);
    if (!m.ok) { this.sampleRaw(k, 1, null); this.goWild(k); if (len > 0.03) { this.misses++; this.patience += 0.4; } this.hint = 0; return; }
    this.sampleRaw(k, m.used, ideal.data, m.reach);
    this.accept(k, m.reach, m.backwards);
  }
  /** Pointer lost, or skipping: the unfinished line fades. */
  private drop(): void { this.drawing = false; this.pointer = -1; this.sampleRaw(this.current, 1, null); this.goWild(this.current); this.hooks.strokeEnd?.(this.current, false); }

  /** Slides stroke k from where she put it to where it looks best, keeping a trace of her hand. */
  private accept(k: number, reach: number, backwards: boolean): void {
    const at = k * LEN, d = this.live.data, id = this.ideal!.data, { from, to, smoothX: ox, smoothY: oy } = this;
    if (backwards) for (let i = 0, j = SAMPLES - 1; i < j; i++, j--) for (let c = 0; c < 2; c++) { const t = d[at + i * STRIDE + c]; d[at + i * STRIDE + c] = d[at + j * STRIDE + c]; d[at + j * STRIDE + c] = t; }
    from.set(d.subarray(at, at + LEN), at); to.set(id.subarray(at, at + LEN), at);
    const L = id[at + LEN - STRIDE + 3];
    for (let i = 0; i < SAMPLES; i++) { // her line minus the ideal, softened and kept small
      const past = clamp((id[at + i * STRIDE + 3] / L - reach) * 6);
      ox[i] = (d[at + i * STRIDE] - id[at + i * STRIDE]) * (1 - past); oy[i] = (d[at + i * STRIDE + 1] - id[at + i * STRIDE + 1]) * (1 - past);
    }
    for (let pass = 0; pass < 10; pass++) for (const o of [ox, oy]) { let prev = o[0]; for (let i = 1; i < SAMPLES - 1; i++) { const here = o[i]; o[i] = (prev + 2 * here + o[i + 1]) / 4; prev = here; } }
    for (let i = 0; i < SAMPLES; i++) {
      const p = at + i * STRIDE, m = Math.hypot(ox[i], oy[i]), keep = KEEP * Math.min(1, 0.085 / Math.max(1e-6, m)); // at most 2 % of the square
      to[p] += ox[i] * keep; to[p + 1] += oy[i] * keep;
      to[p + 2] *= 1 + clamp((from[p + 2] * footless(d, at, i) / Math.max(1e-4, id[p + 2] * footless(id, at, i)) - 1) * 0.16, -0.10, 0.12);
      to[p + 4] = clamp(id[p + 4] * 0.92 + from[p + 4] * 0.3); to[p + 6] = Math.min(this.clock, from[p + 6]);
    }
    this.settleT[k] = 0; this.current = k + 1; this.hint = 0; this.gap = 0;
    this.touch();
  }

  private settling(k: number, dt: number): void {
    const t = (this.settleT[k] += dt), T = this.reducedMotion ? 0.12 : SETTLE, u = clamp(t / T), at = k * LEN, d = this.live.data, { from, to } = this;
    for (let i = 0; i < SAMPLES; i++) {
      const lag = (i / SAMPLES) * 0.25, e = outBack(clamp((u - lag) / (1 - 0.25))), p = at + i * STRIDE; // the pull travels along the stroke
      const s = clamp((u - lag) / 0.75);
      d[p] = from[p] + (to[p] - from[p]) * e; d[p + 1] = from[p + 1] + (to[p + 1] - from[p + 1]) * e;
      d[p + 2] = Math.max(0.0006, from[p + 2] + (to[p + 2] - from[p + 2]) * s); d[p + 3] = from[p + 3] + (to[p + 3] - from[p + 3]) * s;
      d[p + 4] = from[p + 4] + (to[p + 4] - from[p + 4]) * s; d[p + 5] = from[p + 5] + (to[p + 5] - from[p + 5]) * s;
      d[p + 6] = to[p + 6]; d[p + 7] = to[p + 7];
    }
    this.touch();
    if (u >= 1) { this.settleT[k] = -1; this.hooks.settle?.(k, k === this.count - 1); }
  }

  /** A wild stroke sinks into the paper. It keeps its own slot, so she can go on at once. */
  private goWild(k: number): void {
    const d = this.live.data, spare = this.count * LEN;
    d.copyWithin(spare, k * LEN, k * LEN + LEN);
    for (let i = 0; i < SAMPLES; i++) { d[k * LEN + i * STRIDE + 7] = -1; d[spare + i * STRIDE + 7] = this.count + (d[spare + i * STRIDE + 7] % 1); this.from[i] = d[spare + i * STRIDE + 2]; }
    this.live.strokes = this.count + 1; this.wild = 0; this.touch();
  }
  private fading(dt: number): void {
    this.wild += dt;
    const u = clamp(this.wild / 0.42), spare = this.count * LEN, d = this.live.data;
    for (let i = 0; i < SAMPLES; i++) { const p = spare + i * STRIDE; d[p + 2] = this.from[i] * (1 - u * u * 0.7); d[p + 4] = Math.min(1, d[p + 4] + dt * 2.6); d[p + 5] *= 1 - dt * 5; }
    if (u >= 1) { this.wild = -1; for (let i = 0; i < SAMPLES; i++) d[spare + i * STRIDE + 7] = -1; this.live.strokes = this.current + (this.drawing || this.auto > 0 ? 1 : 0); }
    this.touch();
  }

  /** The brush writes by itself: the ideal stroke, as far as it has come. */
  private writeForHer(dt: number): void {
    const ideal = this.ideal!, k = this.current, at = k * LEN, id = ideal.data, d = this.live.data, t0 = ideal.times[k * 2], t1 = ideal.times[k * 2 + 1];
    if (this.auto === 0) {
      this.gap -= dt; if (this.gap > 0) return;
      this.hooks.strokeStart?.(k, id[at], id[at + 1]); this.helped = true;
    }
    const before = t0 + this.auto, now = Math.min(t1, before + dt * (this.rush ? 7 : 1.12));
    this.auto = now - t0;
    let front = 0;
    for (let i = 0; i < SAMPLES; i++) if (id[at + i * STRIDE + 6] <= now) front = i;
    const a = at + front * STRIDE, b = at + Math.min(SAMPLES - 1, front + 1) * STRIDE, f = clamp((now - id[a + 6]) / Math.max(1e-5, id[b + 6] - id[a + 6]));
    for (let i = 0; i < SAMPLES; i++) {
      const p = at + i * STRIDE;
      if (i <= front) { const fresh = d[p + 7] < 0 || d[p + 6] === 0 || id[p + 6] > before; for (let c = 0; c < 8; c++) if (c !== 6) d[p + c] = id[p + c]; if (fresh) d[p + 6] = this.clock; }
      else { for (let c = 0; c < 6; c++) d[p + c] = id[a + c] + (id[b + c] - id[a + c]) * f; d[p + 6] = this.clock; d[p + 7] = id[p + 7]; }
    }
    this.speed = Math.hypot(id[b] - id[a], id[b + 1] - id[a + 1]) / Math.max(1e-4, id[b + 6] - id[a + 6]);
    this.vx = (id[b] - id[a]) * 0.4; this.vy = (id[b + 1] - id[a + 1]) * 0.4;
    this.sx = id[a] + (id[b] - id[a]) * f; this.sy = id[a + 1] + (id[b + 1] - id[a + 1]) * f;
    this.hooks.strokeMove?.(this.speed, 0.6, this.sx, this.sy);
    this.live.strokes = Math.max(this.live.strokes, k + 1);
    this.touch();
    if (now >= t1) {
      this.auto = 0; this.gap = this.rush ? 0 : 0.10; this.current = k + 1; this.hint = 0;
      this.hoverX = this.sx + 0.03; this.hoverY = this.sy + 0.04;
      this.hooks.strokeEnd?.(k, true); this.hooks.settle?.(k, k === this.count - 1);
    }
  }

  private finish(): void {
    const d = this.live.data, last = (this.count - 1) * LEN + (SAMPLES - 1) * STRIDE, f = this.sheet!.u.uFlood.value;
    f.set(d[last], d[last + 1], 0, 0);
    if (!this.reducedMotion) { // a wave of wet shine runs through the strokes in the order they were written
      const D = this.ideal!.duration;
      for (let i = 0; i < this.count * SAMPLES; i++) d[i * STRIDE + 6] = this.clock + 0.55 * (this.ideal!.data[i * STRIDE + 6] / D);
      this.gold.start(d[last] - 0.5, 0.5 - d[last + 1], this.rush ? 0.7 : 1);
      const c = this.options.color ?? [0.8, 0.33, 0.2];
      this.gold.tint.value.set(0.93 * 0.75 + c[0] * 0.25, 0.74 * 0.78 + c[1] * 0.22, 0.36 * 0.8 + c[2] * 0.2);
    }
    this.touch();
    this.go(Phase.Finish);
    this.hooks.finish?.(this.char);
  }

  // -------------------------------------------------------------------------------------------- the brush in her hand

  private moveFude(dt: number): void {
    const f = this.fude, on = this.phase === Phase.Write && this.current < this.count, want = on || (this.phase === Phase.Arrive && this.t > ARRIVE * 0.8) ? 1 : 0;
    const down = this.drawing || this.auto > 0;
    if (!down) {
      const k = 1 - Math.exp(-dt / (this.hovering ? 0.030 : 0.12)), nx = this.sx + (this.hoverX - this.sx) * k, ny = this.sy + (this.hoverY - this.sy) * k;
      this.vx = nx - this.sx; this.vy = ny - this.sy; this.sx = nx; this.sy = ny;
    }
    const soft = (now: number, to: number, tau: number) => now + (to - now) * (1 - Math.exp(-dt / tau));
    const before = this.shown + this.lift + this.press;
    this.shown = soft(this.shown, want, 0.07); this.lift = soft(this.lift, down ? 0 : want ? 0.55 : 1.6, down ? 0.025 : 0.09); this.press = soft(this.press, down ? clamp(1.1 - this.speed * 0.12, 0.35, 1) : 0, 0.05);
    const l = f.lean.value, v = Math.hypot(this.vx, this.vy) || 1, move = clamp(v / Math.max(dt, 0.004) / 2.2), dx = this.vx / v, dy = -this.vy / v;
    const X = soft(l.x, 0.66 + dx * move * 0.24, 0.08), Y = soft(l.y, 0.98 + dy * move * 0.16, 0.08), Z = soft(l.z, down ? -dx * 0.055 * move : 0, 0.045), W = soft(l.w, down ? -dy * 0.055 * move : 0, 0.045);
    const changed = Math.abs(before - this.shown - this.lift - this.press) + Math.abs(X - l.x) + Math.abs(Y - l.y) + Math.abs(Z - l.z) + Math.abs(W - l.w) + Math.abs(f.tip.value.x - (this.sx - 0.5)) + Math.abs(f.tip.value.y - (0.5 - this.sy));
    if (changed < 2e-4) return;
    l.set(X, Y, Z, W); f.tip.value.set(this.sx - 0.5, 0.5 - this.sy, this.lift, this.press);
    f.opacity = this.shown < 0.004 ? 0 : this.shown;
    this.dirty = true;
  }

  // -------------------------------------------------------------------------------------------- input

  private listening = false;
  private listen(on: boolean): void {
    if (on === this.listening) return;
    this.listening = on;
    const f = on ? 'addEventListener' : 'removeEventListener', d = this.dom, o = { capture: true, passive: false };
    d[f]('pointerdown', this.onDown as EventListener, o); d[f]('pointermove', this.onMove as EventListener, o); d[f]('pointerup', this.onUp as EventListener, o);
    d[f]('pointercancel', this.onLost as EventListener, o); d[f]('lostpointercapture', this.onLost as EventListener, o);
    if (this.keyboard) { window[f]('keydown', this.onKey as EventListener, true); window[f]('keyup', this.onKey as EventListener, true); }
    window[f]('blur', this.onBlur, true);
    if (on) { this.oldCursor = d.style.cursor; d.style.cursor = 'none'; } else d.style.cursor = this.oldCursor;
  }
  private oldCursor = '';
  private left = 0; private top = 0; private lastEvent = 0;
  private boxX(e: PointerEvent): number { return (e.clientX - this.left - this.cx) / this.box + 0.5; }
  private boxY(e: PointerEvent): number { return (e.clientY - this.top - this.cy) / this.box + 0.5; }

  private readonly onDown = (e: PointerEvent): void => {
    e.preventDefault(); e.stopImmediatePropagation();
    if (this.pointer >= 0 || e.button > 0 || this.auto > 0 || this.rush) return;
    const early = this.phase === Phase.Arrive && this.t > ARRIVE * 0.8;
    if ((this.phase !== Phase.Write && !early) || this.current >= this.count) return;
    const x = this.boxX(e), y = this.boxY(e);
    if (Math.hypot(x - 0.5, y - 0.5) > 0.88) return;
    if (early) { this.pose(0, 0, 1, 0, 0, 0, 0.06, 0, 0, 1); this.go(Phase.Write); }
    this.pointer = e.pointerId; this.lastEvent = e.timeStamp;
    try { this.dom.setPointerCapture(e.pointerId); } catch { /* synthetic events have no pointer to capture */ }
    this.begin(x, y);
  };
  private readonly onMove = (e: PointerEvent): void => {
    e.stopImmediatePropagation();
    if (!this.drawing) { if (e.pointerType !== 'touch') { this.hovering = true; this.hoverX = clamp(this.boxX(e), -0.4, 1.5); this.hoverY = clamp(this.boxY(e), -0.3, 1.4); } return; }
    if (e.pointerId !== this.pointer) return;
    const list = e.getCoalescedEvents?.();
    if (list && list.length > 1) for (const c of list) this.feed(c); else this.feed(e);
  };
  private feed(e: PointerEvent): void {
    const dt = clamp((e.timeStamp - this.lastEvent) / 1000, 0.001, 0.1);
    this.lastEvent = e.timeStamp;
    this.move(this.boxX(e), this.boxY(e), dt, e.pointerType === 'pen' ? e.pressure : 0);
  }
  private readonly onUp = (e: PointerEvent): void => {
    e.stopImmediatePropagation();
    if (e.pointerId !== this.pointer || !this.drawing) return;
    this.px = this.boxX(e); this.py = this.boxY(e); this.hoverX = this.px + 0.02; this.hoverY = this.py + 0.03;
    this.release();
  };
  private readonly onLost = (e: PointerEvent): void => { if (this.drawing && e.pointerId === this.pointer) this.drop(); };
  private readonly onBlur = (): void => { this.holding = false; if (this.drawing) this.drop(); };
  private readonly onKey = (e: KeyboardEvent): void => {
    const write = e.key === ' ' || e.key === 'Enter', out = e.key === 'Escape';
    if (!write && !out) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (out) { if (e.type === 'keydown') this.skip(); } else this.hold(e.type === 'keydown');
  };

  // -------------------------------------------------------------------------------------------- plumbing

  private go(p: Phase): void { this.phase = p; this.t = 0; this.dirty = true; if (p === Phase.Write) this.hooks.ready?.(); }
  private touch(): void { this.inkDirty = this.dirty = true; this.lastTouch = this.clock; }
  private resolve(): void { const f = this.done; this.done = null; f?.({ char: this.char, skipped: this.skipped, helped: this.helped, misses: this.misses, seconds: this.total }); }
  private end(): void { this.phase = Phase.Off; this.listen(false); this.fude.opacity = 0; this.gold.mesh.visible = false; this.resolve(); }

  private measure(): void {
    const r = this.dom.getBoundingClientRect(), dpr = r.width > 0 ? this.renderer.domElement.width / r.width : 1;
    this.left = r.left; this.top = r.top;
    if (r.width > 0) this.resize(r.width, r.height, dpr);
  }
  private allocate(): void {
    const r = this.renderer;
    if (!this.sheet) {
      this.tex = bakeLeaf(r, this.box * this.dpr * 2 > 1100 ? 2048 : 1024);
      this.sheet = new LeafSheet(this.tex);
      this.sheet.shadow.renderOrder = 101; this.sheet.mesh.renderOrder = 102;
      this.root.add(this.sheet.shadow, this.sheet.mesh);
    }
    const size = Math.round(clamp(this.box * this.dpr * (1 + 2 * PAD), 480, 1440) / 16) * 16;
    if (!this.ink || Math.abs(this.ink.width - size) > 64) {
      const half = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
      this.ink?.dispose();
      this.ink = new WebGLRenderTarget(size, size, { format: RGBAFormat, type: half ? HalfFloatType : UnsignedByteType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, depthBuffer: false });
      this.inkDirty = true;
    }
    this.guide ??= new WebGLRenderTarget(640, 640, { format: RGBAFormat, type: UnsignedByteType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, depthBuffer: false });
    this.sheet.u.tInk.value = this.ink.texture; this.sheet.u.tGuide.value = this.guide.texture;
  }
  /** The ink needs mip levels only while the leaf flies away and gets small. */
  private setMips(on: boolean): void {
    if (!this.ink || on === this.mips) return;
    const r = this.renderer, gl = r.getContext() as WebGL2RenderingContext;
    if (on && this.inkDirty) this.render();
    const tex = (r.properties.get(this.ink.texture) as { __webglTexture?: WebGLTexture }).__webglTexture;
    if (!tex) return;
    this.mips = on;
    r.state.bindTexture(gl.TEXTURE_2D, tex);
    if (on) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, on ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    r.state.unbindTexture();
  }

  dispose(): void { this.end(); this.sheet?.dispose(); this.tex?.dispose(); this.ink?.dispose(); this.guide?.dispose(); this.fude.dispose(); this.gold.dispose(); this.scrim.geometry.dispose(); this.scrim.material.dispose(); }
}

function footless(d: Float32Array, at: number, i: number): number {
  const a = at + Math.max(0, i - 1) * STRIDE, b = at + Math.min(SAMPLES - 1, i + 1) * STRIDE, x = d[b] - d[a], y = d[b + 1] - d[a + 1], l = Math.hypot(x, y);
  return l > 1e-6 ? footWidth(x / l, y / l) : 1;
}
