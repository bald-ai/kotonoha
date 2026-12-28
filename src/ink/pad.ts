// The writing moment. A leaf of washi drifts in, she brushes one character on it, the ink settles into its best shape,
// the word's colour runs through the leaf, and the leaf flutters off to the thing it names.
//
//   const pad = new WritePad(painter, canvas);
//   const done = pad.write('木', { color: [0.78, 0.28, 0.16], to: () => screenSpotOfTheTree });
//   every frame:  pad.update(dt);  if (pad.active) pad.render();      // draws over what is already on the canvas
//   const { helped, misses } = await done;
import { CustomBlending, GLSL3, Group, Mesh, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, Vector4, ZeroFactor } from 'three';
import { Fude, Gold } from './fude.ts';
import type { InkGpu, InkTarget } from './gpu.ts';
import { bakeLeaf, LeafSheet } from './leaf.ts';
import type { LeafTextures } from './leaf.ts';
import { matchStroke } from './match.ts';
import type { InkPainter, PaintOptions } from './painter.ts';
import { Pen } from './pen.ts';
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
  /** How dark the world behind gets, 0..1. Default 0.44. */
  scrim?: number;
  /** So many strokes stand on the leaf already, dry: she writes only the rest (I-4: the two arms of the child). At least one is always left. */
  given?: number;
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

const PAD = 0.22;          // room around the character in the ink buffer
const CLOCK = 64;          // seconds covered by the time channel
const LEN = SAMPLES * STRIDE;
const MAX = 34;            // strokes
const ARRIVE = 1.25, FINISH = 1.25, LEAVE = 1.25, SETTLE = 0.34;
const KEEP = 0.24;         // how much of her own line stays
const MERCY = [26, 7];     // seconds without a touch until the brush writes the stroke by itself: at first, and once it has begun to (nobody gets stuck here)
const PONDER = 9;          // seconds without a stroke until the guide comes back, when she writes from memory

const enum Phase { Off, Arrive, Write, Finish, Hold, Leave }
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Moves towards a goal, smoothly at any frame rate. */
const near = (now: number, to: number, dt: number, tau: number) => now + (to - now) * (1 - Math.exp(-dt / tau));
const outCubic = (t: number) => 1 - (1 - t) ** 3;
/** Runs a little past the goal and comes back. */
const outBack = (t: number) => { const c = 1.25, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

const SCRIM_FRAG = /* glsl */ `
precision highp float;
in vec2 vP; uniform vec4 uScrim; out vec4 o;
void main() { float a = uScrim.w * (0.70 + 0.62 * smoothstep(0.35, 1.45, length(vP))); o = vec4(uScrim.rgb * a, a); }`;

export class WritePad {
  hooks: PadHooks;
  reducedMotion: boolean;
  /** Written from memory: no guide on the paper, and the resting brush does not show the way. The guide of a stroke comes back after a miss on it, or when the brush has rested for a while. */
  free = false;
  private readonly gpu: InkGpu;
  private readonly scene = new Group();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 60);
  private readonly root = new Group();
  private tex: LeafTextures | null = null;
  private sheet: LeafSheet | null = null;
  private readonly fude = new Fude();
  private readonly gold = new Gold();
  private readonly scrim: Mesh<PlaneGeometry, RawShaderMaterial>;
  private readonly scrimU = { value: new Vector4(0.07, 0.08, 0.13, 0) };
  private ink: InkTarget | null = null;
  private guide: InkTarget | null = null;

  // layout, CSS pixels
  private w = 1; private h = 1; private dpr = 1; private box = 1; private cx = 0; private cy = 0;

  // the character
  private char = '';
  private ideal: InkShape | null = null;
  /** What is on the leaf: finished strokes, settling strokes, and the one the brush is writing by itself. */
  private readonly live: InkShape = { data: new Float32Array(MAX * LEN), strokes: 0, times: new Float32Array(0), duration: CLOCK, seed: 1 };
  /** A stroke that went wrong and sinks into the paper. */
  private readonly lost: InkShape = { data: new Float32Array(LEN), strokes: 1, times: new Float32Array(0), duration: CLOCK, seed: 1 };
  private readonly lostR = new Float32Array(SAMPLES);
  /** The line under her brush. */
  private readonly pen = new Pen();
  private readonly from = new Float32Array(MAX * LEN);
  private readonly to = new Float32Array(MAX * LEN);
  private readonly settleT = new Float32Array(MAX).fill(-1);
  private count = 0;
  private guided = -1;     // the stroke the guide points at
  private current = 0;
  private wild = -1;       // time since a stroke went wrong
  private patience = 1;
  private misses = 0;
  /** Taps instead of strokes. Whoever only clicks is not left alone in front of the leaf: from the third tap on every tap lets the brush write one stroke. */
  private taps = 0; private offer = false;
  /** With `free`: the stroke whose guide has come back. */
  private shownFor = -1;
  private helped = false; private skipped = false;

  private weight = 1;
  private drawing = false; private pointer = -1;
  private px = 0; private py = 0; private sx = 0; private sy = 0; private speed = 0; private lastMove = 0;
  private hoverX = 0.9; private hoverY = 0.75; private hovering = false;

  // clocks
  private phase = Phase.Off; private t = 0; private clock = 0; private total = 0; private idle = 0; private hint = 0;
  private untouched = 0; private kind = false;
  private auto = 0; private front = 0; private holding = false; private rush = false; private gap = 0;
  private options: WriteOptions = {};
  private done: ((r: WriteResult) => void) | null = null;
  private inkDirty = false; private dirty = true;
  private vx = 0; private vy = 0; private press = 0; private lift = 1; private shown = 0;
  private readonly under: PaintOptions = { pad: PAD, clock: CLOCK, detail: 300, count: 0 };
  private readonly over: PaintOptions = { pad: PAD, clock: CLOCK, detail: 300, count: 0, add: true };
  private readonly smoothX = new Float32Array(SAMPLES);
  private readonly smoothY = new Float32Array(SAMPLES);

  constructor(readonly painter: InkPainter, readonly dom: HTMLElement, options: PadOptions = {}) {
    this.gpu = painter.gpu;
    this.hooks = options.hooks ?? {};
    this.reducedMotion = options.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.scrim = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({
      name: 'ink scrim', glslVersion: GLSL3, uniforms: { uScrim: this.scrimU }, fragmentShader: SCRIM_FRAG, vertexShader: 'precision highp float; in vec3 position; out vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    }));
    this.scrim.frustumCulled = false;
    this.scene.add(this.scrim, this.root);
    this.keyboard = options.keyboard ?? true;
  }
  private readonly keyboard: boolean;

  /** True from write() until the leaf has landed. */
  get active(): boolean { return this.phase !== Phase.Off; }
  /** False when the picture has not changed since the last render(): with a paused world behind, the frame can be skipped. */
  get needsRender(): boolean { return this.active && this.dirty; }
  get writing(): boolean { return this.phase === Phase.Write; }
  /** Where the character's square is on the canvas, in CSS pixels (x, y = its middle). */
  get place(): Spot { return { x: this.cx, y: this.cy, size: this.box }; }

  /** Canvas size in CSS pixels and device pixels per CSS pixel. Call on resize (write() measures the element by itself). */
  resize(w: number, h: number, dpr: number): void {
    this.w = w; this.h = h; this.dpr = dpr;
    this.box = Math.round(Math.min(h * 0.545, w * 0.635, 860)); // the leaf is about one and a half squares wide
    this.cx = w / 2; this.cy = h * 0.505;
    const D = 5, cam = this.camera;
    cam.fov = (2 * Math.atan(h / this.box / 2 / D) * 180) / Math.PI; cam.aspect = w / h; cam.position.z = D; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.root.position.set((this.cx - w / 2) / this.box, (h / 2 - this.cy) / this.box, 0);
    this.dirty = true;
    if (this.active) this.allocate();
  }

  /** Builds textures and compiles shaders. Call while a scene loads, so that the first leaf does not hitch. */
  warm(): void { this.compile(); this.allocate(); }
  /** The same without a hitch in the running game: starts to compile everything; when that is done, the steps, one per frame. */
  compile(): void { this.measure(); this.make(); this.painter.warm(); this.gpu.lean.compile(this.scene); }
  *steps(): Generator<() => void> { if (this.raw) { this.raw = false; for (const s of this.tex!.steps) yield s; } yield () => this.allocate(); }
  /** After a lost graphics context (the targets have been made again): paint what was in them. */
  restore(): void {
    if (!this.sheet) return;
    this.tex?.bake(); this.allocate();
    if (this.active && this.ideal && this.guide) { this.painter.paint(this.ideal, this.guide, null, { pad: PAD }); this.inkDirty = this.dirty = true; }
  }

  /** Starts the moment. Resolves when the leaf has landed (or, with leave: false, when the character is finished). */
  write(char: string, options: WriteOptions = {}): Promise<WriteResult> {
    if (this.active) this.end();
    this.measure(); this.allocate();
    this.options = options; this.char = char;
    const def = glyph(char), ideal = this.ideal = shapeGlyph(def, { seed: (char.codePointAt(0)! % 89) + 3, thirst: 0.5 });
    this.count = Math.min(MAX, ideal.strokes); this.current = 0; this.patience = 1; this.misses = 0; this.taps = 0; this.offer = false; this.shownFor = -1; this.helped = this.skipped = false;
    this.live.data.fill(0); this.live.seed = this.lost.seed = ideal.seed; this.settleT.fill(-1); this.wild = -1; this.pen.n = 0; this.drawing = false; this.front = 0;
    this.clock = 0; this.total = 0; this.idle = 0; this.untouched = 0; this.kind = false; this.hint = 0; this.auto = 0; this.holding = this.still = false; this.rush = false; this.gap = 0; this.shown = 0; this.lift = 1; this.press = 0;
    this.painter.paint(ideal, this.guide!, null, { pad: PAD });
    this.painter.clear(this.ink!); this.gpu.mips(this.ink!);
    const given = Math.max(0, Math.min(options.given ?? 0, this.count - 1));
    if (given) { this.live.data.set(ideal.data.subarray(0, given * LEN)); for (let i = 6; i < given * LEN; i += STRIDE) this.live.data[i] = 0; this.current = given; this.inkDirty = true; }
    const u = this.sheet!.u, c = options.color ?? [0.80, 0.33, 0.20];
    u.uTint.value.set(c[0], c[1], c[2]); u.uFlood.value.set(0.5, 0.5, 0, 0); u.uGuide.value.set(0, 0, -1, 0); this.guided = -1; u.uInkMap.value.set(1 / (1 + 2 * PAD), PAD / (1 + 2 * PAD), CLOCK, 0);
    this.gold.mesh.visible = false; this.fude.opacity = 0;
    const p = ideal.data; this.hoverX = this.sx = p[0] + 0.35; this.hoverY = this.sy = p[1] + 0.42; this.hovering = false;
    this.go(Phase.Arrive);
    this.hooks.arrive?.(this.reducedMotion ? 0.25 : ARRIVE);
    this.listen(true);
    return new Promise((r) => { this.done = r; });
  }

  /** The stroke she is asked for now, as points on the screen (x, y, x, y …): players without keys trace it like a hand (tools/player.mjs). null = not now. */
  asks(): number[] | null {
    if (this.phase !== Phase.Write || this.current >= this.count || this.drawing || this.auto > 0 || this.rush || !this.ideal) return null;
    const out: number[] = [], d = this.ideal.data;
    for (let i = 0; i < SAMPLES; i = i === SAMPLES - 1 ? SAMPLES : Math.min(SAMPLES - 1, i + 3)) { const p = this.current * LEN + i * STRIDE; out.push(this.left + this.cx + (d[p] - 0.5) * this.box, this.top + this.cy + (d[p + 1] - 0.5) * this.box); }
    return out;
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
    this.t += this.rush && this.phase === Phase.Arrive ? dt * 3 : dt; this.total += dt;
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
    if (this.listening && this.dom.style.cursor !== 'none') this.dom.style.cursor = 'none'; // a world that stays alive behind may set it
    if (this.gold.update(dt)) this.dirty = true;

    const g = u.uGuide.value, wantGuide = this.showing && (this.phase === Phase.Write || (this.phase === Phase.Arrive && this.t > ARRIVE * 0.72)) ? 1 : 0;
    if (g.w !== wantGuide) { g.w = wantGuide > g.w ? Math.min(1, g.w + dt * 4) : Math.max(0, g.w - dt * 5); this.dirty = true; }
    const dim = (this.options.scrim ?? 0.44) * (this.phase === Phase.Leave ? 1 - smooth(0.1, 0.75, this.t / this.leaveTime()) : this.phase === Phase.Arrive ? smooth(0, 0.8, this.t / ARRIVE) : 1);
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
    this.paintInk();
    this.gpu.screen();
    this.scene.updateMatrixWorld();
    this.gpu.lean.draw(this.scene, this.camera.matrixWorldInverse.elements, this.camera.projectionMatrix.elements, false);
    this.dirty = false;
  }
  private paintInk(): void {
    if (!this.inkDirty) return;
    this.inkDirty = false;
    this.under.count = this.current * SAMPLES + (this.auto > 0 ? this.front + 2 : 0);
    this.painter.paint(this.live, this.ink!, null, this.under);
    if (this.drawing) { this.over.count = this.pen.n; this.painter.paint(this.pen, this.ink!, null, this.over); }
    if (this.wild >= 0) { this.over.count = SAMPLES; this.painter.paint(this.lost, this.ink!, null, this.over); }
  }

  // -------------------------------------------------------------------------------------------- the leaf comes and goes

  private spot(s: Spot | (() => Spot) | undefined, fallback: Spot): Spot { return typeof s === 'function' ? s() : s ?? fallback; }

  /** x, y in squares from the centre of the pad (y up), rotations in radians. */
  private pose(x: number, y: number, size: number, rx: number, ry: number, rz: number, cup: number, ripple: number, high: number, alpha: number, shade = 1): void {
    const s = this.sheet!, m = s.mesh, d = s.shadow, b = s.u.uBend.value;
    m.position.set(x, y, 0); m.rotation.set(rx, ry, rz); m.scale.setScalar(size);
    b.set(cup, -0.02 - cup * 0.25, ripple, this.total * 9);
    d.position.set(x + 0.022 + high * 0.10, y - 0.034 - high * 0.16, 0); d.rotation.set(rx, ry, rz); d.scale.setScalar(size * (1 + high * 0.05));
    s.shadowMood.value.x = alpha * shade * (0.62 - 0.32 * clamp(high)); s.u.uMood.value.x = alpha;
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
  private leave(): void { this.paintInk(); this.gpu.mips(this.ink!); this.go(Phase.Leave); // small versions, for when the leaf gets small
    this.hooks.leave?.(this.leaveTime()); }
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
      this.pose(x + Math.sin(v * 12) * 0.06 * wild, y, k, -0.55 * wild + 0.35 * Math.sin(v * 9) * wild, 1.0 * Math.sin(v * 11 + 0.4) * wild, 0.55 * Math.sin(v * 8) * wild, 0.06 + 0.12 * ready * (1 - v) + 0.45 * wild, 0.03 * wild, ready * (1 - v * 0.8) * 1.2, 1 - smooth(0.94, 1, u) * 0.999, 1 - 0.8 * smooth(0.12, 0.6, v));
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

  /** Is the guide on the paper? */
  private get showing(): boolean { return !this.free || this.shownFor === this.current; }

  private write1(dt: number): void {
    const ideal = this.ideal!, u = this.sheet!.u, k = this.current;
    if (k >= this.count) { // everything written: wait until the last stroke has settled
      if (this.settleT.every((t) => t < 0) && this.wild < 0) this.finish();
      return;
    }
    // Hint: the stroke to write is tinted, a brighter spot runs along it while nothing happens.
    const g = u.uGuide.value, t0 = ideal.times[k * 2] / ideal.duration, t1 = ideal.times[k * 2 + 1] / ideal.duration;
    if (this.guided !== k && (this.showing || g.w === 0)) { this.guided = k; g.x = t0; g.y = t1 + 0.055 / ideal.duration; this.dirty = true; } // the sides of a stroke arrive a little after its tip
    if (!this.drawing && this.auto === 0) {
      if (this.free && k < this.count && !this.holding && (this.idle += dt) > PONDER) this.shownFor = k;
      this.hint += dt / (0.55 + 1.1 * (ideal.times[k * 2 + 1] - ideal.times[k * 2]));
      if (this.hint > 2.1) this.hint = 0;
      const at = this.hint < 1.25 ? t0 + (t1 - t0) * (this.hint * 1.2 - 0.15) : -1;
      if (g.z !== at) { g.z = at; this.dirty = true; }
      if (!this.hovering && this.showing) this.showWay(k, at < 0 ? t0 * ideal.duration : at * ideal.duration);
    } else if (g.z !== -1) { g.z = -1; this.dirty = true; }

    // Somebody who has no idea what is wanted here sees it done, one stroke after the other. Writing from memory she may take her time.
    if (this.drawing || this.holding || this.rush) { this.untouched = 0; this.kind = false; } else if (this.auto === 0) this.untouched += dt;
    const mercy = this.auto === 0 && this.untouched > MERCY[this.kind ? 1 : 0] * (this.free ? 3 : 1); if (mercy) { this.untouched = 0; this.kind = true; this.gap = 0; }
    if (this.drawing) this.drawLive(dt);
    else if (this.holding || this.rush || this.offer || this.auto > 0 || mercy) this.writeForHer(dt);
  }

  /** Nobody is holding the brush: it shows in the air how the stroke goes. */
  private showWay(k: number, time: number): void {
    const d = this.ideal!.data, at = k * LEN;
    let i = 0;
    while (i < SAMPLES - 1 && d[at + (i + 1) * STRIDE + 6] < time) i++;
    this.hoverX = d[at + i * STRIDE] + 0.008; this.hoverY = d[at + i * STRIDE + 1] + 0.010;
  }

  /** The button is held and nothing else happens: then the brush goes by itself, stroke after stroke, for as long as it is held. ("Hold the button", says the ribbon, and somebody does exactly that.) */
  private still = false; private began = 0;
  private drawLive(dt: number): void {
    if (!this.free && this.pen.length < 0.03 && this.clock - this.began > 0.5) { this.drop(); this.still = this.holding = true; return; }
    if (this.clock - this.lastMove < 0.05) return;
    this.pen.linger(dt); this.touch();       // standing still lets the ink spread
    this.speed *= Math.exp(-dt * 14);
    this.hooks.strokeMove?.(this.speed, this.press, this.sx, this.sy);
  }
  private begin(x: number, y: number): void {
    const k = this.current;
    this.drawing = true; this.speed = 0; this.weight = 1; this.sx = this.px = x; this.sy = this.py = y; this.lastMove = this.began = this.clock; this.idle = 0; this.hint = 0;
    this.pen.begin(k, glyph(this.char).strokes[k].width, this.live.seed, x, y, this.clock);
    this.hooks.strokeStart?.(k, x, y);
    this.touch();
  }
  private move(x: number, y: number, dt: number, force: number): void {
    // A light smoothing takes the jitter out of a mouse without a visible lag.
    const a = 1 - Math.exp(-dt / 0.011), nx = this.sx + (x - this.sx) * a, ny = this.sy + (y - this.sy) * a, d = Math.hypot(nx - this.sx, ny - this.sy);
    this.px = x; this.py = y;
    this.speed += (d / Math.max(0.001, dt) - this.speed) * (1 - Math.exp(-dt / 0.045));
    if (d < 0.0016) return;
    this.vx = nx - this.sx; this.vy = ny - this.sy;
    this.sx = nx; this.sy = ny; this.lastMove = this.clock;
    const want = force > 0 ? 0.45 + 1.0 * force : 1.10 - 0.36 * smooth(0.5, 4.2, this.speed);
    this.weight += (want - this.weight) * (1 - Math.exp(-d / 0.035));
    this.pen.add(nx, ny, this.weight, 0.5 * smooth(0.45, 0.05, this.speed), this.speed, this.clock);
    this.touch();
    this.hooks.strokeMove?.(this.speed, force > 0 ? force : want - 0.3, nx, ny);
  }

  /** The brush is lifted: is this the stroke? */
  private release(): void {
    const { pen } = this, k = this.current, ideal = this.ideal!;
    this.drawing = false; this.pointer = -1;
    if (Math.hypot(this.px - this.sx, this.py - this.sy) > 0.002) pen.add(this.px, this.py, this.weight, 0, this.speed, this.clock);
    const m = matchStroke(pen.data, pen.n, ideal.data, k * LEN, SAMPLES, this.patience, STRIDE);
    // "Nobody checks", says the game, and it keeps its word: whatever she draws, a zigzag too, slides into the stroke that belongs there. Only a tap is not a stroke. (Somebody who has switched the guide off wants to know: there a miss is a miss, three times.)
    if (!m.ok && (this.misses >= 3 ? pen.length > 0.08 : !this.free && pen.length > 0.20)) { m.ok = true; m.reach = m.used = 1; m.backwards = false; }
    this.hooks.strokeEnd?.(k, m.ok);
    if (!m.ok) { this.goWild(); if (pen.length > 0.03) { this.misses++; this.patience += 0.4; this.shownFor = k; } else if (++this.taps >= 3) { if (this.free) this.shownFor = k; else this.offer = true; } this.hint = 0; return; }
    this.taps = 0;
    if (m.used < 0.95) this.goWild(); // what went too far sinks into the paper
    pen.resample(this.live.data, k * LEN, SAMPLES, ideal.data, m.used, m.reach);
    this.accept(k, m.reach, m.backwards);
  }
  /** Pointer lost, or skipping: the unfinished line fades. */
  private drop(): void { this.drawing = false; this.pointer = -1; this.goWild(); this.hooks.strokeEnd?.(this.current, false); }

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

  /** A wild stroke sinks into the paper. It has its own place, so she can go on at once. */
  private goWild(): void {
    const d = this.lost.data;
    for (let i = 0; i < SAMPLES; i++) d[i * STRIDE + 3] = i; // spaced evenly
    this.pen.resample(d, 0, SAMPLES, d, 1, 1);
    for (let i = 0; i < SAMPLES; i++) { this.lostR[i] = d[i * STRIDE + 2]; d[i * STRIDE + 7] = 60 + (d[i * STRIDE + 7] % 1); }
    this.wild = 0; this.touch();
  }
  private fading(dt: number): void {
    this.wild += dt;
    const u = clamp(this.wild / 0.42), d = this.lost.data;
    for (let i = 0; i < SAMPLES; i++) { const p = i * STRIDE; d[p + 2] = Math.max(1e-5, this.lostR[i] * (1 - u * u * 0.7)); d[p + 4] = Math.min(1, d[p + 4] + dt * 2.6); d[p + 5] *= 1 - dt * 5; }
    if (u >= 1) this.wild = -1;
    this.touch();
  }

  /** The brush writes by itself: the ideal stroke, as far as it has come. */
  private writeForHer(dt: number): void {
    const ideal = this.ideal!, k = this.current, at = k * LEN, id = ideal.data, d = this.live.data, t0 = ideal.times[k * 2], t1 = ideal.times[k * 2 + 1];
    if (this.auto === 0) {
      this.gap -= dt; if (this.gap > 0) return;
      this.hooks.strokeStart?.(k, id[at], id[at + 1]); this.helped = true; this.offer = false;
      this.front = 0; this.lay(at, 0);
    }
    const now = Math.min(t1, t0 + this.auto + dt * (this.rush ? 7 : 1.12));
    this.auto = Math.max(1e-6, now - t0);
    while (this.front < SAMPLES - 2 && id[at + (this.front + 1) * STRIDE + 6] <= now) this.lay(at, ++this.front);
    // the sample under the brush lies between the last one it passed and the next
    const a = at + this.front * STRIDE, b = a + STRIDE, f = clamp((now - id[a + 6]) / Math.max(1e-5, id[b + 6] - id[a + 6]));
    for (let c = 0; c < 6; c++) d[b + c] = id[a + c] + (id[b + c] - id[a + c]) * f;
    d[b + 6] = this.clock; d[b + 7] = id[b + 7];
    this.speed = Math.hypot(id[b] - id[a], id[b + 1] - id[a + 1]) / Math.max(1e-4, id[b + 6] - id[a + 6]);
    this.vx = (id[b] - id[a]) * 0.4; this.vy = (id[b + 1] - id[a + 1]) * 0.4;
    this.sx = d[b]; this.sy = d[b + 1];
    this.hooks.strokeMove?.(this.speed, 0.6, this.sx, this.sy);
    this.touch();
    if (now >= t1) {
      this.auto = 0; this.gap = this.rush ? 0 : 0.10; this.current = k + 1; this.hint = 0;
      this.hoverX = this.sx + 0.03; this.hoverY = this.sy + 0.04;
      this.hooks.strokeEnd?.(k, true); this.hooks.settle?.(k, k === this.count - 1);
    }
  }
  /** Sample i of the ideal stroke at `at` has been passed by the brush now. */
  private lay(at: number, i: number): void {
    const p = at + i * STRIDE, id = this.ideal!.data, d = this.live.data;
    for (let c = 0; c < 8; c++) d[p + c] = id[p + c];
    d[p + 6] = this.clock;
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
    const before = this.shown + this.lift + this.press;
    this.shown = near(this.shown, want, dt, 0.07); this.lift = near(this.lift, down ? 0 : want ? (this.hovering ? 0.55 : 0.32) : 1.6, dt, down ? 0.025 : 0.09); this.press = near(this.press, down ? clamp(1.1 - this.speed * 0.12, 0.35, 1) : 0, dt, 0.05);
    const l = f.lean.value, v = Math.hypot(this.vx, this.vy) || 1, move = clamp(v / Math.max(dt, 0.004) / 2.2), dx = this.vx / v, dy = -this.vy / v;
    const X = near(l.x, 0.66 + dx * move * 0.24, dt, 0.08), Y = near(l.y, 0.98 + dy * move * 0.16, dt, 0.08), Z = near(l.z, down ? -dx * 0.055 * move : 0, dt, 0.045), W = near(l.w, down ? -dy * 0.055 * move : 0, dt, 0.045);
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
    if (this.keyboard) { window[f]('keydown', this.onKey as EventListener, o); window[f]('keyup', this.onKey as EventListener, o); } // (o, not true: Node would not take them off again)
    window[f]('blur', this.onBlur, o);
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
    if (Math.hypot(x - 0.5, y - 0.5) > 0.88) { if (!this.free) this.still = this.holding = true; return; }      // held beside the leaf: that is meant, too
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
    e.stopImmediatePropagation(); if (this.still) this.still = this.holding = false;
    if (e.pointerId !== this.pointer || !this.drawing) return;
    this.px = this.boxX(e); this.py = this.boxY(e); this.hoverX = this.px + 0.02; this.hoverY = this.py + 0.03;
    this.release();
  };
  private readonly onLost = (e: PointerEvent): void => { if (this.drawing && e.pointerId === this.pointer) this.drop(); };
  private readonly onBlur = (): void => { this.holding = this.still = false; if (this.drawing) this.drop(); };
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
    const r = this.dom.getBoundingClientRect(), dpr = r.width > 0 ? this.gpu.gl.drawingBufferWidth / r.width : 1;
    this.left = r.left; this.top = r.top;
    if (r.width > 0) this.resize(r.width, r.height, dpr);
  }
  /** The leaf has room on the card, but nothing is painted there yet. */
  private raw = false;
  private make(): void {
    if (this.sheet) return;
    this.tex = bakeLeaf(this.gpu, this.box * this.dpr * 2 > 1100 ? 2048 : 1024, true); this.raw = true;
    this.sheet = new LeafSheet(this.tex);
    this.root.add(this.sheet.shadow, this.sheet.mesh, this.gold.mesh, this.fude.shadow, this.fude.mesh); // drawn in this order
  }
  private allocate(): void {
    const { gpu } = this;
    this.make(); if (this.raw) { this.raw = false; this.tex!.bake(); }
    const size = Math.round(clamp(this.box * this.dpr * (1 + 2 * PAD), 480, 1600) / 16) * 16;
    if (!this.ink || Math.abs(this.ink.w - size) > 64) {
      if (this.ink) gpu.free(this.ink);
      this.ink = gpu.target(size, size, { half: true, mips: true });
      this.inkDirty = true;
    }
    this.guide ??= gpu.target(640, 640);
    this.sheet!.u.tInk.value = this.ink.tex; this.sheet!.u.tGuide.value = this.guide.tex;
  }

  dispose(): void {
    this.end(); this.sheet?.dispose(); this.tex?.dispose(); if (this.ink) this.gpu.free(this.ink); if (this.guide) this.gpu.free(this.guide);
    this.fude.dispose(); this.gold.dispose(); this.scrim.geometry.dispose(); this.scrim.material.dispose();
  }
}

function footless(d: Float32Array, at: number, i: number): number {
  const a = at + Math.max(0, i - 1) * STRIDE, b = at + Math.min(SAMPLES - 1, i + 1) * STRIDE, x = d[b] - d[a], y = d[b + 1] - d[a + 1], l = Math.hypot(x, y);
  return l > 1e-6 ? footWidth(x / l, y / l) : 1;
}
