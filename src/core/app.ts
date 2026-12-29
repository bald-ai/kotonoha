/**
 * App — the running game: loop, picture, input, scenes. One instance: `app`.
 *
 * Order inside a frame (always the same): input → player control → scripts → scene → actors → camera → colour and mood → hover → shadows → picture.
 */
import { InstancedMesh, Mesh, Scene, Vector3, type Object3D, type RawShaderMaterial } from 'three';
import { len2, clamp, Geo, KIND } from '../kit/geo';
import { Actor } from './actor';
import { CameraRig } from './camera';
import { damp, ease } from './ease';
import { View } from './lean';
import { bus } from './events';
import { Drops, Flecks, Passing, Weather } from './fx';
import { Found, type FoundSees } from './found';
import { Lens, type LensSees } from './lens';
import { Thicket } from './thicket';
import { Governor, steadyDt } from './governor';
import { Input } from './input';
import type { Interactable } from './interact';
import { MAT, U } from './materials';
import { Mood } from './mood';
import { params, type Params } from './params';
import { Pipeline, TIERS } from './pipeline';
import { Reveal } from './reveal';
import { SceneCtx, type SceneDef } from './scene';
import { beside, covered, hidden, jointed, met, strike } from './sight';
import { Script } from './script';
import { FrameStats } from './stats';
import { store } from './store';
import { Touch } from './touch';

const DEG = Math.PI / 180;
/** Metres per second, no faster than this when she runs. (Where a scene has made her quicker already, on the ice of IV-1, only the rest is added.) */
const FASTEST = 5.5;
const MACHINE = () => ({ step: Governor.STEPS.length - 1, tier: 0 });
const o = new Vector3(), d = new Vector3(), hit = new Vector3(), sun = new Vector3();
/** Heights at which leaves must hide her to count (app.leafy). */
const LEAFY = [0.92, 0.6, 0.3];

export class App {
  readonly canvas: HTMLCanvasElement;
  readonly ui: HTMLElement;
  readonly pipe: Pipeline;
  readonly input: Input;
  readonly cam = new CameraRig();
  readonly mood = new Mood();
  readonly governor = new Governor();
  readonly stats = new FrameStats();
  /** Time for things that outlive a scene (menus, transitions). */
  readonly script = new Script();
  readonly params: Params = params;
  private readonly weather = new Weather();
  private readonly drops = new Drops();
  /** What is under the pointer swells, what is pressed gives way. */
  readonly touch = new Touch();
  readonly flecks = new Flecks();
  /** Geese and falling stars. */
  readonly passing = new Passing();
  /** How near the camera is while she plays (lens.ts). */
  readonly lens = Object.assign(new Lens(), { on: !params.whole });
  /** Whoever opens the game finds her in the picture (found.ts). */
  readonly found = new Found();
  private readonly finds: FoundSees = ((app: App) => ({
    get cam() { return app.cam; }, get her() { return app.player; }, get presses() { return app.input.presses; }, get keys() { return !!(app.input.axis.x || app.input.axis.y); }, get scripted() { return app.sees.scripted; }, get free() { return !app.input.locked; }, get only() { return !!app.ctx?.only; }, get width() { return app.cssW; }, get height() { return app.cssH; },
  }))(this);
  /** What stands still here and could hide her from a near camera. */
  private thicket: Thicket | null = null;
  private readonly sees: LensSees = ((app: App) => ({
    get cam() { return app.cam; }, get her() { return app.player; }, get using() { return app.using; }, get scripted() { return app.input.holds('cutscene') || app.input.holds('scene') || app.rooted; },
    get covered() { return app.input.holds('ui'); }, get free() { return !app.input.locked; }, get finger() { return app.input.touch; }, get flood() { const f = app.ctx?.reveal.front; return !!f && f[5] > 0 && f[3] >= 9 && f[4] < f[5] + 0.7; }, get act() { return U.uSoft.value; }, get thicket() { return app.thicket; },
  }))(this);
  private readonly defs = new Map<string, SceneDef>();
  /** The courier. Replace with app.setPlayer() before the first scene. */
  player: Actor = new Actor('player');
  private readonly crew: Actor[] = [];
  /** The scene on stage. */
  ctx: SceneCtx | null = null;
  /** Seconds of game time. */
  time = -0;
  /** Drawn frames since the start. */
  frames = 0;
  /** What the pointer is on. */
  hover: Interactable | null = null;
  /** Someone wants to use this and is on the way or busy. */
  using: Interactable | null = null;
  /** Hooks for modules: called every frame after the world has moved, before drawing (put DOM pins here). */
  readonly late: ((dt: number) => void)[] = [];
  /** Called when a place has just been built, before its shaders are made: whoever wants to add something to every place. */
  readonly grown: ((c: SceneCtx) => void)[] = [];
  /** When things happened, in ms since the page was opened: __k.app.times. */
  readonly times: [string, number][] = [];
  mark(what: string): void { this.times.push([what, Math.round(performance.now())]); }
  /** Called with a finished frame's CPU time in ms (perf tool). */
  busyMs = -0;
  /** Drawn over the finished print at the screen's own sharpness: the writing sheet (src/ink/app.ts). They stay alive while the world is held. */
  readonly over: { readonly active: boolean; readonly needsRender: boolean; update(dt: number): void; render(): void }[] = [];

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.canvas = canvas; this.ui = ui;
    canvas.style.visibility = 'hidden';
    this.mark('app');
    this.pipe = new Pipeline(canvas);
    this.mark('pipeline');
    this.input = new Input(canvas);
    this.input.onPress = (x, y) => this.press(x, y);
    this.input.onFilm = (x, y) => { this.later(x, y); this.hurryOn(); };
    window.addEventListener('resize', () => { this.sizeDirty = true; });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.pause() : this.resume()));
    window.addEventListener('pagehide', () => store.save());
    bus.on('action', (e) => { if (e.name === 'use') { if (this.input.film) this.hurryOn(); else this.useNearest(); } else if (e.name === 'skip') void this.skip(); });
    bus.on('word:named', () => this.beat());
    this.pipe.onRestored = () => { this.moodSeen = 0; this.shadows.dirty = true; };
    this.resize();
  }
  get shadows() { return this.pipe.shadows; }

  // ---------------------------------------------------------------- size

  private sizeDirty = false;
  private cssW = 1;
  private cssH = 1;
  resize(tier = this.pipe.tier): void {
    this.sizeDirty = false;
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(params.dpr ?? (window.devicePixelRatio || 1), 3);
    if (w < 2 || h < 2) return;
    this.cssW = w; this.cssH = h;
    this.pipe.resize(Math.round(w * dpr), Math.round(h * dpr), tier);
    this.input.resize(w, h); this.cam.resize(w, h);
    this.pipe.setScale(this.governor.scale);
    bus.emit('resize', { w, h });
  }
  get width(): number { return this.cssW; }
  get height(): number { return this.cssH; }

  // ---------------------------------------------------------------- loop

  private raf = 0;
  private last = -0;
  private running = false;
  private waiters: (() => void)[] = [];
  private held = new Set<string>();
  /** Clock stopped: pictures are still drawn, but nothing moves. */
  stopped = false;

  /** Start the loop. With #manual in the address nothing runs until step() is called. */
  run(): void { if (params.manual || this.running) return; this.running = true; this.last = 0; this.raf = requestAnimationFrame(this.loop); }
  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const iv = this.last ? now - this.last : 0;
    this.last = now;
    if (iv > 0) {
      this.stats.frame(iv);
      if (this.governor.frame(iv)) this.pipe.setScale(this.governor.scale);
    }
    const dt = this.stopped ? 0 : clamp(steadyDt(iv, this.governor.period) / 1000, 0, 0.05);
    this.frame(dt, true, Math.min(iv / 1000, 0.25));
    if ((this.practice > 0 || this.jobs.length) && this.shown) this.rehearse(now);
  };
  private pause(): void { if (!this.running) return; cancelAnimationFrame(this.raf); this.running = false; this.wasRunning = true; if (this.ctx) this.remember(); store.save(); bus.emit('pause'); }
  private wasRunning = false;
  private resume(): void { if (!this.wasRunning) return; this.wasRunning = false; bus.emit('resume'); this.run(); }

  /** Freeze the world behind a full-screen page: nothing is updated or drawn until every hold is released. */
  hold(name: string): () => void {
    this.held.add(name);
    if (!this.stopping) { this.stopping = true; this.hovering(); for (let i = 0; i < this.late.length; i++) this.late[i](0); this.stopping = false; } // cards and marks see that everything stops now
    return () => { this.held.delete(name); };
  }
  private stopping = false;

  /** One frame. real = seconds on the wall clock: menus and the ink between scenes run on it, so they never crawl on a slow computer. */
  frame(dt: number, draw: boolean, real = dt): void {
    const t0 = performance.now();
    if (this.sizeDirty) this.resize();
    this.input.update(dt);
    if (this.waiters.length) { const w = this.waiters; this.waiters = []; for (const f of w) f(); }
    this.sliceStart = t0;
    const k = this.tempo(real);
    if (!this.rushing) this.script.update(real * k);
    if (!this.held.size || this.frames < 2) {
      if (!this.rushing) for (let n = Math.max(1, Math.ceil((dt * k) / 0.05 - 1e-6)), i = 0; i < n; i++) this.live((dt * k) / n); // (never a longer step than on a slow computer)
      for (let i = 0; i < this.over.length; i++) this.over[i].update(dt);
      if (draw && (!this.rushing || this.showing)) this.draw();
    } else {
      // The world holds its breath: print the last picture again (one pass), and only when something in front of it has changed.
      let fresh = false;
      for (let i = 0; i < this.over.length; i++) { this.over[i].update(dt); if (this.over[i].needsRender) fresh = true; }
      if (draw && fresh && !this.pipe.lost) { this.pipe.begin(); this.pipe.finish(this.ctx ? this.ctx.fx : null, this.eye); this.overlay(); }
    }
    this.frames++;
    this.busyMs = performance.now() - t0;
  }
  /** Move the world on by dt. seen: somebody will look at it now, so the papers of the interface take their places. */
  private live(dt: number, seen = true): void {
    const n = this.input;
    this.time += dt;
    this.control(dt);
    this.ctx?.update(dt);
    this.cam.px = n.over || n.touch ? clamp(n.nx, -1, 1) : 0; this.cam.py = n.over || n.touch ? clamp(n.ny, -1, 1) : 0;
    if (this.ctx) { this.lens.update(dt, this.sees); this.found.update(dt, this.finds); }
    this.cam.update(dt);
    if (this.ctx) this.ctx.reveal.update(dt);
    this.mood.update(dt); this.drops.update(dt);
    this.hovering(); this.touch.update(dt);
    this.owed += dt; if (!seen) return; const t = this.owed; this.owed = 0; for (let i = 0; i < this.late.length; i++) this.late[i](t);
  }
  /** Time that has passed since the papers were told. */
  private owed = -0;
  /** Resolves on the next frame. */
  nextFrame(): Promise<void> { return new Promise((r) => { this.waiters.push(r); }); }
  private sliceStart = -0;
  private buildBudget = 10;
  /** Lets the page breathe while something is being prepared: until the next picture, or, while the ink covers everything and nothing on the screen can move, only for a moment. */
  private turn(): Promise<void> {
    if (!params.manual && (this.wanted || !this.shown || (this.cover >= 1 && this.coveredAt > 0))) return macro().then(() => { this.sliceStart = performance.now(); });
    return this.nextFrame();
  }
  /** See SceneCtx.breathe(). */
  breathe(): Promise<void> {
    if (performance.now() - this.sliceStart < this.buildBudget) return Promise.resolve();
    const t = this.onBreathe; if (!t) return this.turn();
    t.stop(); return this.turn().then(() => t.start()); // the wait is not work
  }

  // ---------------------------------------------------------------- films
  /**
   * One rule for everything that plays by itself (Input.film: cutscenes, rides, things that take their time to answer): a click, or the use key, and it goes on three times as fast, the world,
   * the papers and the sounds of both, until something new begins that is to be read or seen (`beat`: a line, a bubble, a card, a flood). A second click goes to the end of the film. The script
   * is the same, step by step, so the end is the same; no scene has to do anything for it, and none may ask whether somebody was in a hurry.
   */
  hurryOn(): void {
    if (!this.input.film || this.rushing || this.held.size || this.wall - this.filmAt < 0.35) return; // (a double click on a thing: the second one still means the thing)
    if (this.fast < 2) { this.fast = 3; this.fastAt = this.wall; this.hurried_ = true; this.tell(3); } else if (this.wall - this.fastAt > 0.3) { if (this.wish && !this.wish.i) this.wish = null; void this.skip(); }
  }
  /** Something new begins: whoever has hurried on sees it at its own pace. */
  beat(): void { if (this.rushing || this.fast < 2) return; this.fast = 1; this.tell(1); }
  /** How fast the film should run, and how fast it does. */
  private fast = 1; pace = 1;
  /** How fast it goes now, for the sound (audio.hurry): 1 again at a beat, and `over` when the film that somebody has hurried is over. */
  onPace: ((k: number, over: boolean) => void) | null = null; private told = 1;
  private tell(k: number, over = false): void { if (k === this.told && !over) return; this.told = k; this.onPace?.(k, over); }
  /** Seconds on the wall clock; when the film began, when she hurried it on, and whether one is running. */
  private wall = 0.5; private filmAt = 0.5; private fastAt = 0.5; private filming = false; private hurried_ = false;
  private tempo(real: number): number {
    this.wall += real; if (this.rushing) return 1; const f = this.input.film;
    if (f !== this.filming) { this.filming = f; if (f) { this.filmAt = this.wall; this.hurried_ = false; } else { this.fast = 1; if (this.hurried_) this.tell(1, true); this.granted(); } }
    if (this.pace !== this.fast) { this.pace = Math.abs(this.pace - this.fast) < 0.04 ? this.fast : damp(this.pace, this.fast, this.fast > this.pace ? 14 : 9, real); if (!f && this.pace > 1.5) this.pace = 1.5; }
    return this.pace;
  }

  private skipping: Promise<void> | null = null;
  /** The film flies to its end; and now somebody should see it (between two of its steps the browser may ask for a picture: that would be one step per picture on a slow computer). */
  private rushing = false; private showing = false;
  /** Engine: a cutscene that app.skip() may run to its end. */
  skippable(p: Promise<void>): void {
    this.skipping = p; bus.emit('cutscene', { on: true });
    const end = () => { if (this.skipping === p) { this.skipping = null; bus.emit('cutscene', { on: false }); } };
    p.then(end, end);
  }
  /**
   * Run the film to its end, now: same script, same result. What is left of it flies past, faster and faster, up to a second of it in one picture. It stops where she has something to do in the
   * middle of it, at the ink, and after five minutes (somebody waits for something that only she can do).
   */
  async skip(): Promise<void> {
    if (!this.input.film || this.rushing) return;
    this.rushing = this.hurried_ = true; this.tell(30); const c = this.ctx;
    try {
      for (let i = 0, n = 0, k = 5, most = 14, t = performance.now(), last = t + 900; this.input.film && this.ctx === c && !this.held.size && i < 9000; i++) {
        this.script.update(1 / 30); this.live(1 / 30, i % 4 === 3); await macro();
        if (t < last && (++n >= k || performance.now() - t > most)) { const t1 = performance.now(); n = 0; k = Math.min(30, k + 3); this.showing = true; await this.nextFrame(); this.showing = false; t = performance.now(); most = clamp((t - t1) * 0.8, 14, 300); } // (where a picture takes long, more of the film passes between two; and after a second nobody waits for pictures any more)
      }
    } finally { this.rushing = false; this.fast = this.pace = 1; }
  }
  /** Test clock: advance by hand. Promises that become due run between the steps. */
  async step(seconds: number, o2: { dt?: number; draw?: boolean } = {}): Promise<void> {
    const dt = o2.dt ?? 1 / 60, n = Math.max(1, Math.round(seconds / dt));
    for (let i = 0; i < n; i++) { this.frame(seconds > 0 ? dt : 0, o2.draw !== false && i === n - 1); await macro(); }
  }

  // ---------------------------------------------------------------- drawing

  /** 0 = clear picture, 1 = covered in ink. */
  get cover(): number { return this.pipe.P.uWipe.value.x; }
  private moodSeen = 0;
  private coveredAt = 0;
  private shown = false;
  draw(): void {
    const p = this.pipe, c = this.ctx, covered = this.cover >= 1;
    if (p.lost) return;
    if (!this.shown) {
      // Before the first scene there is nothing to draw: the page behind the canvas is paper-coloured, and the first use of the big
      // composite shader would only hold up loading.
      if (!c || covered) return;
      this.shown = true; this.canvas.style.visibility = 'visible';
    }
    // Under a closed ink cover nothing changes: leave the last picture on the screen and give the time to loading.
    if (covered && this.coveredAt === p.screen.x * 1e5 + p.screen.y) return;
    this.coveredAt = covered ? p.screen.x * 1e5 + p.screen.y : 0;
    p.timer.begin();
    this.picture(!covered);
    p.timer.end(); this.governor.gpu = p.timer.ms;
  }
  /** All passes. open: is there anything to see behind the ink? */
  private picture(open: boolean): void {
    const p = this.pipe, c = this.ctx;
    p.begin();
    this.uniforms();
    if (c && open) {
      c.matrices();
      const sh = p.shadows, sun = U.uDay2.value.x > 0, live = sun && !c.only && c.castLive.children.length > 0;      // mood.cast 0: nobody would see a shadow
      if (live) sh.follow(this.cam.target ? this.cam.target.pos : this.player.pos, this.liveReach); else sh.noDynamic();
      if (sun && sh.dirty && !p.lean.dry && !(c.only && this.hurried)) sh.drawStatic(c.castStill, c.bounds);
      if (live) sh.drawDynamic(c.castLive);
      p.world(c.scene, c.paint, c.ink, this.eye, c.only);
    }
    p.finish(c && open ? c.fx : null, this.eye, c ? c.only : null);
    this.overlay();
  }
  private overlay(): void { for (let i = 0; i < this.over.length; i++) if (this.over[i].active) this.over[i].render(); }
  /** The camera as the drawing code wants it. */
  private readonly eye = new View();
  private eyeVer = -1;
  private eyeRes = 0;
  /** The middle of the picture, in the world. */
  private readonly lookAt = new Vector3();
  /** Radius around the player in which moving things have sharp shadows. */
  liveReach = 9;

  /** Which flood is on its way right now? Its wet ring runs over everything (uWave). Looks at eight channels per picture; a patch of colour that lies still is no flood. */
  private travelling(a: Float32Array): void {
    const v = U.uWave.value, seen = this.waveSeen; let c = this.waveOf;
    if (c >= 0) { const q = a[c * 4 + 3]; if (q === seen[c]) this.waveStill++; else { seen[c] = q; this.waveStill = 0; } if (this.waveStill > 12 || q >= 1e3 || q <= -1e3) c = -1; }
    for (let k = 0; k < 8 && c < 0; k++) { const n = (this.waveNext = (this.waveNext + 1) & 63), q = a[n * 4 + 3]; if (q !== seen[n]) { seen[n] = q; if (q < 1e3 && q > -1e3) { c = n; this.waveStill = 0; } } }
    this.waveOf = c;
    if (c >= 0) v.set(a[c * 4], a[c * 4 + 1], a[c * 4 + 2], a[c * 4 + 3]); else if (this.waveOn) v.w = -1e4;
    this.waveOn = c >= 0;
  }
  private readonly waveSeen = new Float32Array(64);
  private waveOf = -1;
  private waveNext = 0;
  private waveStill = 0;
  private waveOn = false;

  /** Where she (0) and the fox (4) are, for the darker sheet around them. */
  private aura(j: number, a: Actor | undefined): void {
    const w = U.uHer.value; if (!a || !a.visible || !this.ctx || a.pos.y <= -50) { w[j + 3] = 0; return; }
    w[j] = a.pos.x; w[j + 1] = a.pos.y; w[j + 2] = a.pos.z; w[j + 3] = Math.floor((j ? 52 : 104) * a.scale) + this.nightK[0];
  }
  private readonly nightK = new Float64Array(1);
  /** How open the hole is, how open it should be, when to look again; where she stood when somebody looked, and for which picture. */
  private readonly hole = new Float64Array(8);
  /**
   * Wherever she stands she is to be seen: whatever hides her gets a hole, as if torn into the paper, for as long as it does (look.ts, torn). No draw call. Whether something hides her is
   * asked of the real triangles (sight.ts), four times a second at most, and only when she or the picture has moved.
   */
  private peek(dt: number): void {
    const h = this.hole, u = U.uPeek.value, p = this.player, c = this.cam, ctx = this.ctx, at = p.pos; if (!ctx || !p.visible || at.y <= -50 || ctx.only || ctx.whole) { h[0] = h[1] = 0; h[6] = -1; u.w = 0; return; }
    h[2] -= dt; if ((h[2] <= 0 && (h[6] !== c.version || h[3] !== at.x || h[4] !== at.y || h[5] !== at.z)) || h[6] < 0) { h[2] = 0.25; h[3] = at.x; h[4] = at.y; h[5] = at.z; h[6] = c.version; h[1] = hidden(ctx, at.x, at.y, at.z, p) > (h[1] ? 0.2 : 0.45) || this.leafy(at) ? 1 : 0; if (h[1]) h[7] = this.joints(ctx, at) ? 1 : -1; }
    h[0] = damp(h[0], h[1], 6, dt); if (h[1] === 0 && h[0] < 0.02) { h[0] = 0; u.w = 0; return; }
    if (!c.project(at.x, at.y + 0.6 * p.scale, at.z, this.spot)) { u.w = 0; return; } const k = U.uRes.value.w / this.cssH, e = c.cam.position, f = c.fwd;
    u.set(this.spot.x * k, U.uRes.value.w - this.spot.y * k, ((at.x - e.x) * f.x + (at.y + 0.6 - e.y) * f.y + (at.z - e.z) * f.z - 0.12) * h[7], 0.6 * p.scale * c.pixelsPerMetre(at.x, at.y, at.z) * k * h[0]);
  }
  private readonly spot = { x: 0, y: 0 };
  /** Does something or somebody with joints stand before her? Then those are torn as well, all but her and what is close to her body (look.ts). */
  private joints(ctx: SceneCtx, p: Vector3): boolean { const e = this.cam.cam.position; d.set(p.x - e.x, p.y + 0.6 - e.y, p.z - e.z); const far = d.length(); d.multiplyScalar(1 / far); return jointed(ctx, e, d, far - 0.3, [this.player, ...this.crew]); }
  /** All of her is behind leaves or needles (those are cards, hidden() does not know them). */
  private leafy(p: Vector3): boolean {
    const c = this.ctx!, e = this.cam.cam.position; for (const h of LEAFY) { d.set(p.x - e.x, p.y + h - e.y, p.z - e.z); const far = d.length(), s = strike(c, e, d.multiplyScalar(1 / far)); if (!s || s.kind !== KIND.foliage || Math.hypot(s.x - e.x, s.y - e.y, s.z - e.z) > far - 0.4) return false; } return true;
  }
  private uniforms(): void {
    const c = this.cam, m = this.mood, ctx = this.ctx, r = ctx?.reveal, dt = this.time - this.lastT, at = this.lookAt;
    this.lastT = this.time;
    U.uTime.value = this.time;
    if (c.version !== this.eyeVer) {
      this.eyeVer = c.version; this.eye.set(c.cam.matrixWorldInverse.elements, c.cam.projectionMatrix.elements);
      U.uEye.value.copy(c.cam.position); U.uFwd.value.copy(c.fwd); U.uLook.value = c.dist; U.uPpm.value = 900 / c.tall;
      U.uPan.value.x = c.panX; U.uPan.value.y = c.panY; U.uAirSky.value.y = c.panX * 0.12; U.uAirSky.value.z = c.panY * 0.12; at.copy(c.cam.position).addScaledVector(c.fwd, c.dist); this.eyeRes = 0; this.rim();
    }
    if (U.uRes.value.w !== this.eyeRes) { this.eyeRes = U.uRes.value.w; U.uMpp.value = c.tall / (c.dist * this.eyeRes); } // metres per pixel at one metre
    if (r) {
      U.uRev.value = r.a; U.uRevX.value = r.b; this.pipe.P.uAllNamed.value = r.allNamed ? 1 : 0; this.hushed += (this.hush - this.hushed) * (1 - Math.exp(-dt * 7)); this.pipe.P.uHush.value = this.hushed < 0.004 ? 0 : this.hushed;
      this.travelling(r.a);
    }
    U.uNight.value.w = ctx ? ctx.marks(at, dt) : 0;
    // She and the fox are white on white paper: the painter darkens the sheet around them (look.ts, around()). By night the snow is dark enough.
    if (this.moodSeen !== m.version) this.nightK[0] = 0.99 - 0.8 * m.num('night');
    this.aura(0, this.player); this.aura(4, this.crew[0]);
    this.peek(dt);
    const wind = U.uWind.value; wind.w += dt * (0.6 + wind.y * 1.6);
    this.weather.update(m, at); this.flecks.update(r ? r.front : null);
    this.passing.update(dt, c.cam.position, c.fwd, c.right, c.up, c.cam.fov, this.width / this.height, U.uNight.value.x, !!ctx && !ctx.only && !this.lens.busy && !this.input.holds('cutscene') && !(r && r.front[5] > 0) && this.pipe.lean.calls < 79);
    if (this.moodSeen === m.version) return;
    this.moodSeen = m.version;
    const wy = m.num('windYaw') * DEG; wind.x = Math.sin(wy); wind.y = m.num('wind'); wind.z = Math.cos(wy);
    const y = m.num('sunYaw') * DEG, p = m.num('sunPitch') * DEG, nt = m.num('night'), n = U.uNight.value;
    sun.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
    U.uSun.value.copy(sun); this.pipe.shadows.aim(sun);
    n.x = nt; n.y = m.num('snow'); n.z = m.num('glow'); U.uDay2.value.x = m.num('cast'); U.uDay2.value.y = m.num('split');
    m.col('ambient', U.uAmb.value); m.col('key', U.uKey.value); m.col('paper', U.uPaper.value); m.col('ink', U.uInk.value);
    m.col('skyLow', U.uLowC.value); m.col('skyHigh', U.uTop.value);
    m.col('fog', o); U.uFog.value.set(o.x, o.y, o.z, 1);
    U.uAir.value.set(m.num('fogNear'), m.num('fogFar'), m.num('mist'), m.num('mistTop'));
    m.col('leaf', o); U.uLeaf.value.set(o.x, o.y, o.z, m.num('leafMix'));
    U.uDisc.value.set(m.num('discX'), m.num('discY'), m.num('discR'), m.num('disc')); U.uHorizon.value = m.num('horizon'); U.uSkyX.value.x = m.num('stars'); U.uSkyX.value.y = m.num('clouds'); U.uSkyX.value.z = Math.max(m.num('wet'), Math.min(1, m.num('rain') * 1.25)); U.uAirSky.value.x = m.num('melt'); U.uAirSky.value.w = m.num('beams');
    this.pipe.P.uMargin.value = m.num('margin'); this.pipe.P.uDusk.value = m.num('dusk'); this.rim();
  }
  /** Which side of an outline is lit: the light as the picture sees it. Low suns and the moon paint it, most of all when they stand behind the things. */
  private rim(): void {
    const c = this.cam, m = this.mood, s = U.uSun.value, x = s.dot(c.right), y = s.dot(c.up), l = Math.sqrt(x * x + y * y) || 1, nt = m.num('night'), low = Math.max(0, Math.min(1, (40 - m.num('sunPitch')) / 18)), back = Math.max(0.35, Math.min(1, 0.7 + s.dot(c.fwd)));
    U.uRim.value.set(x / l, y / l, 0.92 * m.num('rim') * Math.max(nt, low * 0.75) * back, 0.42 * Math.min(1, l * 1.4));
    const k = U.uKey.value, top = Math.max(k.x, k.y, k.z, 0.01); const w = 1 - 0.34 * nt; U.uRimC.value.set((0.30 + 0.70 * k.x / top) * w, (0.30 + 0.70 * k.y / top) * w, (0.30 + 0.70 * k.z / top) * w);
  }
  private lastT = -0;
  /** 1 = she has a leaf in her hand and there are places that could take it: the rest of the picture steps back a little (COMPOSITE in look.ts). */
  hush = 0; private hushed = 0;

  // ---------------------------------------------------------------- player control

  private aimT = -0;
  /** A module may take a click (or the use key: x, y < 0) before anyone else, e.g. while she holds a leaf. Return true when it did something with it. */
  onClick: ((i: Interactable | null, x: number, y: number) => boolean) | null = null;
  /** Somebody who is no part of a puzzle was clicked (src/game/greet.ts). Return true when it is taken care of; false = she walks there as if it were ground. */
  onSomeone: ((a: Actor) => boolean) | null = null;
  /** Something that cannot be used now was clicked, or (x, y < 0) she pressed the use key and nothing near her can be used (src/game/asleep.ts). Return true when it is taken care of. */
  onAsleep: ((x: number, y: number) => boolean) | null = null;
  /** A click on nothing in particular: what is there answers with what it is made of (src/fx/knock.ts). She walks all the same, and turns to it when she is there. Returns where that thing is; null = ground, water, sky, or far away. */
  onKnock: ((o: Vector3, d: Vector3, /** the dust, but no sound */ mute?: boolean) => readonly [number, number, number] | null) | null = null;
  /** The pointer has come to somebody. */
  onNotice: ((a: Actor) => void) | null = null;
  /** She stands still and looks (looking stones): clicks on things work, clicks on the ground don't make her walk. */
  rooted = false;
  /** Where she stands when the page was reloaded or the cover opens over a place: the game's last checkpoint. null = at the entrance. */
  where: ((id: string, spawn?: string) => { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number } | null) | null = null;
  /** Where she was put when this place opened. */
  readonly door = new Vector3();
  private readonly twice = new Float64Array([0, 0, -9]);
  private press(x: number, y: number): void {
    if (this.input.locked || !this.ctx || this.held.size) return;
    // A second click on the same spot means the same thing, although the camera is on its way in by then and something else lies there now.
    const t = this.twice; if (this.using && this.time - t[2] < 0.8 && Math.abs(x - t[0]) < 28 && Math.abs(y - t[1]) < 28) { t[2] = this.time; return; }
    const i = this.ctx.items.pick(x, y, this.cam, this.input.touch); if (i) { t[0] = x; t[1] = y; t[2] = this.time; }
    if (this.onClick?.(i, x, y)) return;
    if (i) { this.use(i); return; }
    if (this.onAsleep?.(x, y)) return;
    const who = this.onSomeone ? this.someone(x, y) : null;
    if (who && this.onSomeone!(who)) { this.using = null; return; }
    let thing: readonly [number, number, number] | null = null; if (this.onKnock) { this.cam.ray(x, y, o, d); thing = this.onKnock(o, d); }
    this.walkTowards(x, y, true, thing);
  }
  /** A ring of ink in the air (or on the ground), as at every click. */
  ripple(x: number, y: number, z: number, size: number, air = true): void { this.drops.add(x, y, z, size, air); }
  /** Who is at this point of the picture, as he is standing, sitting or lying there right now? Not she herself, not the fox (that has a place of its own to click), nobody behind a wall. */
  someone(x: number, y: number): Actor | null {
    const c = this.ctx; if (!c || c.only) return null; const l = c.actors; let best: Actor | null = null, bt = Infinity, ready = false;
    for (let i = 0; i < l.length; i++) {
      const a = l[i]; if (!a.greets || !a.visible || this.keeps(a)) continue;
      if (!ready) { this.cam.ray(x, y, o, d); ready = true; }
      const p = a.pos, h = a.eyeLevel * a.scale + 0.5, dx = p.x - o.x, dy = p.y + h * 0.5 - o.y, dz = p.z - o.z, t = dx * d.x + dy * d.y + dz * d.z; if (t < 0 || dx * dx + dy * dy + dz * dz - t * t > h * h * 1.6 || t > bt + h) continue;
      const k = met(a, o, d, Math.max(0.03, (this.input.touch ? 14 : 5) / this.cam.pixelsPerMetre(p.x, p.y, p.z))); if (k < bt) { bt = k; best = a; }
    }
    return best && !covered(c, o, d, bt) ? best : null;
  }
  /** A click while she is still busy with something is not lost: it counts as soon as she is free again. The last one wins; the thing she is busy with, and clicks in a cutscene, don't count. */
  private wish: { i: Interactable | null; x: number; y: number; to: Vector3 | null; t: number; film: boolean } | null = null;
  /**
   * The same in a film: what she clicks there hurries the film on and is not lost for the world. A thing (one that sleeps now, too: it may wake with the end of the film) is used if the film is over
   * soon after; a piece of ground only if it ends at once, because most clicks on the ground mean "go on". The thing the film began with is no wish: that is where her pointer still lies.
   */
  private later(x: number, y: number): void {
    const c = this.ctx, film = !this.input.only('use'); if (!c || this.held.size || (!film && !this.using)) return; this.wish = null;
    const i = c.items.pick(x, y, this.cam, this.input.touch) ?? c.items.sleeping(x, y, this.cam, this.input.touch)[0] ?? null; if (i && (i === this.using || i === this.lastUsed)) return;
    let to: Vector3 | null = null; if (!i) { this.cam.ray(x, y, o, d); if (this.rooted || !c.nav.pick(o, d, this.player.pos, hit)) return; to = hit.clone(); if (!film) this.drops.add(hit.x, hit.y + 0.02, hit.z, 0.42, false); } else if (i.on) this.drops.add(i.pos.x, i.pos.y, i.pos.z, 0.35, true);
    this.wish = { i, x, y, to, t: this.wall, film };
  }
  private lastUsed: Interactable | null = null;
  private granted(): void {
    const w = this.wish; this.wish = null;
    if (!w || this.input.locked || this.using || this.held.size || this.wall - w.t > (!w.film ? 9 : w.i ? 2.5 : 0.8)) return;
    if (w.i) { if (w.i.active && !this.onClick?.(w.i, w.x, w.y)) void this.useIt(w.i); } else if (w.to && !this.rooted) { void this.player.walkTo(w.to); this.legs(); }
  }
  /** Where a click on the ground there would send her. */
  walkTowards(x: number, y: number, tell: boolean, thing: readonly [number, number, number] | null = null): void {
    const c = this.ctx; if (!c || this.rooted) return;
    this.cam.ray(x, y, o, d);
    if (!c.nav.pick(o, d, this.player.pos, hit)) return;
    this.using = null; const p = this.player;
    if (tell) {
      // No way there, and she is as near as she can get: she looks over to it, so that one knows she has understood.
      if (len2(hit.x - p.pos.x, hit.z - p.pos.z) < 0.35) { const f = this.cam.fwd, k = ((p.pos.x - o.x) * f.x + (p.pos.y - o.y) * f.y + (p.pos.z - o.z) * f.z) / Math.max(0.2, d.dot(f)), at = o.clone().addScaledVector(d, k); if (len2(at.x - p.pos.x, at.z - p.pos.z) > 1.4) { p.stop(); void p.turnTo([at.x, at.z]); p.regard({ pos: at, eyeLevel: 0 }, 1.4); bus.emit('walk:click', { x: hit.x, y: hit.y, z: hit.z }); return; } }
      if (thing && len2(thing[0] - hit.x, thing[2] - hit.z) > 4) thing = null; // (a roof behind the hill: she only goes that way)
      this.drops.add(hit.x, hit.y + 0.02, hit.z, 0.42, false); p.regard({ pos: thing ? new Vector3(thing[0], thing[1], thing[2]) : hit.clone(), eyeLevel: 0 }, thing ? 1.4 : 0.7); bus.emit('walk:click', thing ? { x: hit.x, y: hit.y, z: hit.z, thing } : { x: hit.x, y: hit.y, z: hit.z });
    }
    const again = p.walking && len2(hit.x - this.bound.x, hit.z - this.bound.z) < 1.2; this.bound.copy(hit); const there = p.walkTo(hit); this.legs(tell && again); if (thing) { const [tx, , tz] = thing; void there.then((ok) => { if (ok && !this.using && this.ctx === c && len2(tx - p.pos.x, tz - p.pos.z) > 0.25) void p.turnTo([tx, tz]); }); } // (from where she stands then, not from where she set out)
  }
  private useNearest(): void {
    if (this.input.locked || !this.ctx || this.held.size) return;
    const i = this.ctx.items.nearest(this.player.pos, this.player.yaw);
    if (this.onClick?.(i, -1, -1)) return;
    if (i) { this.use(i); return; }
    // Nothing to use: somebody to greet?
    const p = this.player; let who: Actor | null = null, far = 2.2;
    if (this.onSomeone && !this.rooted) for (const a of this.ctx.actors) { if (!a.greets || !a.visible || this.keeps(a) || Math.abs(a.pos.y - p.pos.y) > 1.5) continue; const dx = a.pos.x - p.pos.x, dz = a.pos.z - p.pos.z, l = len2(dx, dz) - (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) * 0.3; if (l < far) { far = l; who = a; } }
    if (who) this.onSomeone!(who); else this.onAsleep?.(-1, -1); // … or something that says why it is not its turn
  }
  /** The player goes there and uses it. */
  use(i: Interactable): Promise<void> { return this.useIt(i); }
  private async useIt(i: Interactable): Promise<void> {
    const f = i.def, p = this.player, c = this.ctx;
    if (!c || !i.active || this.using === i) return; // (a double click: she is on her way already)
    this.using = this.lastUsed = i; this.touch.press(i, this.cam); if (this.hover !== i) this.touch.hover(null, this.cam);
    if (!f.quiet) this.drops.add(i.pos.x, i.pos.y, i.pos.z, Math.min(Math.max(0.35, (f.r ?? 0.7) * 1.1), 70 / Math.max(1, this.cam.pixelsPerMetre(i.pos.x, i.pos.y, i.pos.z))), true);
    bus.emit('use:start', { id: i.id });
    if (!f.remote) {
      const near = f.stand ? 0.05 : (f.near ?? (f.r ?? 0.7) + 0.5);
      const flat = len2(i.pos.x - p.pos.x, i.pos.z - p.pos.z), side = f.stand ? null : beside(c, p, i.pos, near); // where she can be seen
      if (f.stand || side || flat > near + 0.05) {
        const there = p.walkTo(f.stand ?? side ?? [i.pos.x, p.pos.y, i.pos.z], { near: side ? 0.05 : near }); this.legs(); const ok = await there;
        if (this.using !== i || c.gone) return;
        if (!ok && len2(i.pos.x - p.pos.x, i.pos.z - p.pos.z) > near + 1.5) { this.using = null; return; }
      }
      await p.turnTo([i.pos.x, i.pos.z]);
      if (this.using !== i || c.gone) return;
    }
    const ok = i.active, unlock = this.input.lock('use'); // asked before the lock: many things say "not while the input is locked"
    try { if (ok) await f.use(); } catch (err) { console.error(`use "${i.id}"`, err); } finally { unlock(); if (this.using === i) this.using = null; if (!c.gone) this.granted(); else this.wish = null; }
  }
  /**
   * For anything more than a few steps away she runs, the faster the farther it is: the places are up to fifty metres wide. A second click on the same spot, and she runs there even when it is near.
   * Only where she is sent by a hand; a scene that sends her somewhere says how fast itself. With the keys she gets faster when one is held down for a while.
   */
  private legs(now = false): void {
    const p = this.player, m = p.mo, v = m.speed, far = p.remaining * m.walkSpeed; if (!p.walking || m.walkSpeed !== v) return; // (a scene has a pace of its own for her: src/scenes/a3s2.crew.ts)
    if (far > 4 * m.scale || now) { m.walkSpeed = Math.max(v, Math.min(FASTEST * m.scale, v * (1.45 + 0.04 * (far / m.scale)))); this.run_(true); } else this.run_(false);
  }
  /** Where the last click has sent her. */
  private readonly bound = new Vector3(0, -99, 0); private runs = false; private keyed = -0;
  private run_(on: boolean): void { if (on === this.runs) return; this.runs = on; const p = this.player as Actor & { running?: boolean }; if (p.running !== undefined) p.running = on; }
  private control(dt: number): void {
    const n = this.input, p = this.player, held = !n.locked && !!(n.axis.x || n.axis.y); this.keyed = held ? Math.min(1.6, this.keyed + dt) : 0; p.mo.haste = Math.min(1 + 0.85 * ease.soft(Math.max(0, this.keyed - 0.6)), Math.max(1, (FASTEST * p.mo.scale) / Math.max(0.1, p.mo.speed)));
    if (held) this.run_(this.keyed > 1.1); else if (this.runs && !p.walking) this.run_(false);
    if (n.locked || !this.ctx) { p.steer(0, 0); return; }
    if (n.axis.x || n.axis.y) {
      this.using = null;
      const r = this.cam.right, fx = this.cam.fwd.x, fz = this.cam.fwd.z, l = len2(fx, fz) || 1;
      p.steer(r.x * n.axis.x + (fx / l) * n.axis.y, r.z * n.axis.x + (fz / l) * n.axis.y);
    } else p.steer(0, 0);
    // Keep the button down and the courier follows the pointer.
    if (n.down && n.held > 0.22 && !this.using) { this.aimT -= dt; if (this.aimT <= 0) { this.aimT = 0.12; this.walkTowards(n.x, n.y, false); } } else this.aimT = 0;
  }
  private hx = -1; private hy = -1; private hv = -1;
  /** Who the pointer is on. */
  private pointed: Actor | null = null;
  private hovering(): void {
    const n = this.input;
    // Looking up what is under the pointer is only worth it when the pointer or the picture has moved; things that come and go are noticed a few frames later.
    if (n.nx === this.hx && n.ny === this.hy && this.cam.version === this.hv && this.frames % 6) return;
    this.hx = n.nx; this.hy = n.ny; this.hv = this.cam.version;
    let h: Interactable | null = null;
    if (this.ctx && !n.locked && !this.held.size) {
      if (n.byKeys || n.touch) h = this.ctx.items.nearest(this.player.pos, this.player.yaw, 1.4); else if (n.over) h = this.ctx.items.pick(n.x, n.y, this.cam, false);
    }
    if (h !== this.hover) { this.hover = h; this.touch.hover(h, this.cam); bus.emit('hover', { id: h ? h.id : null }); }
    const w = !h && n.over && !n.touch && this.onSomeone && this.ctx && !n.locked && !this.held.size && !this.rooted ? this.someone(n.x, n.y) : null;
    if (w !== this.pointed) { this.pointed = w; if (w) this.onNotice?.(w); }
    n.cursor((h || w) && n.over ? 'pointer' : n.film ? 'watch' : 'default');
  }

  // ---------------------------------------------------------------- scenes

  register(list: readonly SceneDef[]): void { for (const s of list) { if (this.defs.has(s.id)) throw new Error(`Two scenes are called "${s.id}"`); this.defs.set(s.id, s); } }
  get sceneIds(): string[] { return [...this.defs.keys()]; }
  setPlayer(a: Actor): void { this.player = a; this.cam.target = a; }
  /** Someone who travels with the player from scene to scene (the fox). They appear beside the spawn point. */
  addCompanion(a: Actor): void { this.crew.push(a); if (this.ctx) this.ctx.actor(a, [this.player.pos.x + 0.8, this.player.pos.y, this.player.pos.z + 0.4]); }
  keeps(a: Actor): boolean { return a === this.player || this.crew.includes(a); }

  private ready = new Map<string, SceneCtx>();
  private building: Promise<SceneCtx> | null = null;
  /** The place that is being built right now. */
  private making: SceneCtx | null = null;
  private busy = false;
  /** Main-thread time of the last scene build in ms: all of it, the longest single block, and every block between two breaths. */
  buildStats: { id: string; total: number; longest: number; blocks: readonly number[] } = { id: '', total: 0, longest: 0, blocks: [] };

  /** A place has been built and may still get small things that are not its own (src/game/wayside.ts). */
  dressed: ((c: SceneCtx) => void) | null = null;
  private async build(id: string, budget: number): Promise<SceneCtx> {
    const have = this.ready.get(id); if (have) { this.ready.delete(id); return have; }
    const def = this.defs.get(id); if (!def) throw new Error(`No scene "${id}" (have: ${this.sceneIds.join(', ')})`);
    if (this.building) { await this.building; const again = this.ready.get(id); if (again) { this.ready.delete(id); return again; } }
    const c = new SceneCtx(this, def), t = new BlockTimer();
    this.buildBudget = budget; this.making = c;
    const job = (async () => {
      t.start(); this.onBreathe = t;
      await def.build(c); this.dressed?.(c);
      t.stop(); await this.turn(); t.start();
      c.finishBuild(); for (const f of this.grown) f(c);
      for (const _ of c.order()) { void _; await c.breathe(); }
      t.stop();
      this.onBreathe = null;
      this.buildStats = { id, total: t.total, longest: t.longest, blocks: t.blocks };
      return c;
    })();
    this.building = job;
    try { return await job; } finally { this.building = null; this.making = null; this.onBreathe = null; }
  }
  private onBreathe: BlockTimer | null = null;

  private waiting: { c: SceneCtx; from: string | null; spawn: string; unlock: () => void } | null = null;
  /** The player pressed start: the scene behind the title becomes the game. Its start() runs now and 'scene:enter' is sent. */
  begin(): void {
    const w = this.waiting; if (!w) return;
    this.waiting = null; w.unlock(); if (!w.c.behind) { this.enter(w.c, w.spawn, w.from); return; }
    w.c.behind = false; bus.emit('scene:enter', { id: w.c.id, from: w.from }); void w.c.shown.then(() => w.c.openedNow()); // it is dressed already: now the story
  }
  private startOf(c: SceneCtx, spawn: string): void { const s = c.def.start?.(c, spawn); if (s) s.catch((err: unknown) => console.error(`start of "${c.id}"`, err)); }
  private enter(c: SceneCtx, spawn: string, from: string | null): void {
    this.startOf(c, spawn);
    bus.emit('scene:enter', { id: c.id, from });
  }
  /**
   * Close the ink, swap the scene, open the ink.
   * cut: no ink, the last picture stays until the first one of the next place is ready. ink: 0 = paper, 1 = black ink. backdrop: only show it (title screen); the scene starts when begin() is called.
   * back: she comes back to where she stood (`where`), not to the entrance.
   */
  async go(id: string, spawn?: string, how: { ink?: number; cut?: boolean; backdrop?: boolean; back?: boolean } = {}): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const unlock = this.input.lock('scene'), from = this.ctx?.id ?? null, w = this.pipe.P.uWipe.value, cut = how.cut || params.cut;
    this.using = this.lastUsed = this.wish = null; this.player.stop();
    try {
      if (from) bus.emit('scene:leave', { id: from, to: id, cut: !!cut || !!how.backdrop });
      w.z = how.ink ?? (this.mood.num('night') > 0.5 ? 1 : 0); w.y = 0.5 + (this.frames % 7) * 0.9; w.w = (this.frames % 13) * 0.077;
      const soak = from !== null && !cut && !how.backdrop && how.ink === undefined; // from place to place: towards her, and from her
      this.soak(soak); if (this.ctx && !cut) await this.script.tween(0.75, (k) => { w.x = k; }, ease.soft);
      w.x = 1;
      // A cut has nothing to hide behind: the last picture stays on the screen (same size, no closed ink page) until the next place can be drawn.
      if (how.cut && this.ctx) this.coveredAt = this.pipe.screen.x * 1e5 + this.pipe.screen.y;
      if (from) { if (!how.cut) this.retier(); this.remember(); } else this.recall();
      const first = !!how.backdrop && !this.shown && !params.manual; this.hurry = first;
      const next = await this.build(id, 14).finally(() => { this.hurry = false; });
      this.mark(`${id} built`);
      const old = this.ctx; this.ctx = null;
      this.drops.mesh.removeFromParent(); // ours, not the scene's
      if (old) { old.dispose(); for (let i = this.jobs.length; i--; ) if (this.jobs[i].of?.gone) this.jobs.splice(i, 1); }
      this.pipe.lean.sweep();
      this.input.newPlace();
      if (this.skipping) { this.skipping = null; bus.emit('cutscene', { on: false }); } // it belonged to the place that is gone: "skip" must not run the new one
      this.adopt(next, spawn, !from || how.backdrop || how.back ? (this.where?.(id, spawn) ?? null) : null);
      const door = spawn && next.def.spawns[spawn] ? spawn : Object.keys(next.def.spawns)[0];
      if (how.backdrop) { if (next.def.early) { next.behind = true; this.startOf(next, door); } bus.emit('scene:backdrop', { id }); if (first) this.live(0); } // (now everybody knows whether he is in the picture)
      await this.warm(next, first);
      this.waiting?.unlock(); this.waiting = null;
      if (how.backdrop) { this.waiting = { c: next, from, spawn: door, unlock: this.input.lock('title') }; bus.emit('scene:ready', { id }); }
      else { store.setScene(id, spawn ?? ''); this.enter(next, door, from); }
      const clear = (): void => { next.shownNow(); if (!next.behind) next.openedNow(); };
      if (cut) { w.x = 0; clear(); } else {
        void this.script.wait(0.45).then(() => unlock()); this.soak(soak);
        await this.script.tween(soak ? 1.25 : 1.05, (k) => { w.x = 1 - k; }, ease.soft);
        w.x = 0; this.soak(false); clear();
      }
      this.mark(`${id} open`);
    } finally { unlock(); this.busy = false; }
  }
  private soak(on: boolean): void {
    const s = this.pipe.P.uSoak.value, p = this.player.pos, q = { x: 0, y: 0 }; s.z = on ? 1 : 0; if (!on) return; this.cam.wake(); this.cam.update(0);
    const seen = this.ctx && this.player.visible && this.cam.project(p.x, p.y + 0.6, p.z, q); s.x = seen ? clamp(q.x / this.cssW, 0.08, 0.92) : 0.5; s.y = seen ? clamp(1 - q.y / this.cssH, 0.1, 0.9) : 0.5;
  }
  /** Picture quality: 'auto', or a fixed tier 0..2 (2.1 / 3.8 / 8.3 million pixels). Takes effect behind the next ink, or at once with `now`. */
  setQuality(q: 'auto' | 0 | 1 | 2, now = false): void { this.quality = q; if (q !== 'auto' && now) { this.resize(q); this.governor.restart(); } }
  private quality: 'auto' | 0 | 1 | 2 = params.tier === null ? 'auto' : (params.tier as 0 | 1 | 2);
  private bestTier = TIERS.length - 1;
  /** What this machine could do is written down, so that the next visit starts with the right picture instead of finding it out again. */
  private remember(): void {
    const m = store.section('engine', MACHINE), g = this.governor; if (this.quality !== 'auto' || (m.step === g.step && m.tier === this.pipe.tier)) return;
    m.step = g.step; m.tier = this.pipe.tier; store.touch();
  }
  private recall(): void {
    if (this.quality !== 'auto' || params.manual) return;
    const m = store.section('engine', MACHINE), g = this.governor, step = Math.min(Governor.STEPS.length - 1, (m.step | 0) + 1); // one better than last time: it may have been a bad day
    if (m.tier > 0 && m.tier < TIERS.length) this.resize(m.tier);
    if (step < Governor.STEPS.length - 1 && !g.locked) { g.start(step); this.pipe.setScale(g.scale); }
  }
  /** Behind the ink: a sharper picture when the machine has shown that it has room, a smaller one when it struggled. */
  private retier(): void {
    const g = this.governor, p = this.pipe, t = p.tier; let to: number = t;
    if (this.quality !== 'auto') to = this.quality;
    else if (g.scale < 1 && t > 0) { to = t - 1; this.bestTier = to; } // tried, too much: remember
    else if (t < this.bestTier && p.screen.x * p.screen.y > TIERS[t] * 1.05 && g.roomFor(Math.min(TIERS[t + 1], p.screen.x * p.screen.y) / TIERS[t])) to = t + 1;
    if (to !== t) { this.resize(to); g.restart(); p.timer.reset(); }
  }
  private adopt(c: SceneCtx, spawn?: string, back: { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number } | null = null): void {
    const f = c.def, name = spawn && f.spawns[spawn] ? spawn : Object.keys(f.spawns)[0], door = f.spawns[name], p = back && new Vector3(back.x, back.y, back.z);
    const s = p && c.nav.snap(p) ? { at: [p.x, p.y, p.z] as const, yaw: back!.yaw / DEG } : door;
    this.ctx = c;
    if (params.manual || params.t !== null) { this.time = this.lastT = 0; U.uWind.value.w = 0; this.weather.rewind(); } // the same picture every time, however long loading took
    this.mood.set({ ...(f.mood ?? {}) });
    this.cam.shots = f.shots; this.cam.target = this.player; this.lens.arrive(); this.found.arrive(!!back, this.input.presses);
    { const t = (this.thicket = new Thicket()), work = t.fill(c.scene, s.at[0], s.at[1], s.at[2]); if (params.manual) while (!work.next().done); else this.chore(work, c); }
    c.restoreWords();
    if (params.state === 'ink') c.reveal.all(false); else if (params.state === 'colour') c.reveal.all(true);
    this.weather.attach(c.fx); c.fx.add(this.flecks.mesh); c.fx.add(this.passing.mesh); this.passing.arrive(); c.paint.add(this.drops.mesh);
    this.player.stop();
    c.actor(this.player, s.at, (s.yaw ?? 0) * DEG); this.door.copy(this.player.pos);
    const side = (s.yaw ?? 0) * DEG + 1.9;
    this.crew.forEach((a, i) => { const p = new Vector3(s.at[0] + Math.sin(side) * (0.9 + i * 0.5), s.at[1], s.at[2] + Math.cos(side) * (0.9 + i * 0.5)); c.nav.snap(p, this.player.pos); c.actor(a, p, (s.yaw ?? 0) * DEG); });
    this.cam.floorY = f.shots.main.look[1] > s.at[1] ? s.at[1] : 0;
    this.cam.cut('main');
    this.pipe.shadows.dirty = true;
    this.hover = this.pointed = null; this.touch.clear();
  }
  /**
   * Compile what is new and push the meshes to the GPU while the ink still covers the picture, a few per frame.
   * first: the cover comes up over this place. Only what is in the picture is made ready now; everything else follows while she reads the title (settle).
   */
  private async warm(c: SceneCtx, first = false): Promise<void> {
    const lean = this.pipe.lean, now: Mesh[] = [], rest: Mesh[] = [];
    this.uniforms(); c.matrices();
    const few = first && c.only ? new Set<Object3D>([...c.only.world, ...c.only.fx]) : null, sort = (o2: Object3D, on: boolean): void => { on &&= o2.visible; if ((o2 as Mesh).isMesh) (first && !(on && (!few || few.has(o2))) ? rest : now).push(o2 as Mesh); for (const k of o2.children) sort(k, on); };
    for (const r of [c.scene, c.paint, c.ink, c.fx, c.castStill, c.castLive]) sort(r, true);
    this.hurried = !!few;
    if (!first) lean.compile(this.common); if (!few) this.pipe.compileRest();
    for (const m of now) if (lean.compileMaterial(m.material as RawShaderMaterial) && !lean.background && !first) { await this.turn(); lean.compiled(); } // (one at a time: see Lean.background)
    if (!params.manual) this.practice = Math.max(this.practice, 1500);
    while (!lean.compiled()) { if (!first) this.drill(6); await this.turn(); }
    this.mark('scene compiled');
    this.pipe.paper.paint(); await this.turn();
    let n = 0;
    for (const m of now) { n += 2000 + lean.upload1(m); if (n > 60000) { n = 0; await this.turn(); } }
    await this.turn();
    // One hidden drawing of everything: the first real one then has nothing left to prepare.
    if (!few) { this.pipe.begin(); this.shadows.drawStatic(c.castStill, c.bounds); await this.turn(); }
    // The ink is still closed: a good moment to practise.
    if (!first) for (const end = performance.now() + (this.practised < 900 ? 120 : 60); this.practice > 0 && performance.now() < end; ) { this.drill(12); await this.turn(); }
    this.practiceEnd = performance.now() + 30000; // in idle moments only: it takes a second of work in all
    this.mark('scene warm');
    if (first) void this.settle(c, rest); else { this.through = true; this.settledNow(); void this.goOn(); }
  }
  /** The cover is up: now, a little per frame, what is not in the first picture. */
  private async settle(c: SceneCtx, rest: Mesh[]): Promise<void> {
    const lean = this.pipe.lean, pause = (): Promise<void> => (this.wanted ? macro() : this.nextFrame()); await c.shown;
    // One program per picture: asked for all at once they would hold up the title, which is just being written.
    const mats = new Set<RawShaderMaterial>([...this.pipe.others, MAT.world, MAT.worldDepth, ...MAT.puppet]); this.common.traverse((o) => { if ((o as Mesh).isMesh) mats.add((o as Mesh).material as RawShaderMaterial); }); for (const m of rest) mats.add(m.material as RawShaderMaterial);
    for (const m of mats) if (lean.compileMaterial(m)) { await pause(); lean.compiled(); }
    while (!lean.compiled()) await pause();
    let n = 0; for (const m of rest) { n += 4000 + lean.upload1(m); if (n > 24000) { n = 0; await pause(); } }
    for (const job of c.rest.splice(0)) { if (c.gone) break; await job(); }
    this.hurried = this.wanted = false; this.through = true; this.mark('settled'); this.settledNow(); void this.goOn();
  }
  private readonly after: (() => unknown)[] = [];
  /** Work for the time behind the title, when the first picture has everything it needs: fonts, paper, pencil, sound, jokes. One thing after the other, each begins in a picture of its own, so that the title never stands still. */
  behind(job: () => unknown): void { this.after.push(job); if (this.through) void this.goOn(); }
  private async goOn(): Promise<void> {
    if (this.going) return; this.going = true;
    for (let job = this.after.shift(); job; job = this.after.shift()) { if (!params.manual) await this.nextFrame(); try { await job(); } catch (err) { console.error('behind the title', err); } }
    this.going = false;
  }
  private going = false;
  /** She has pressed start: what is left of settling does not wait for pictures any more (a computer without a graphics card shows one in two seconds). */
  hasten(): void { this.wanted = !this.through; }
  private wanted = false; private through = false;
  /** The first picture is a close view (SceneCtx.only), and what lies behind it is not ready yet: no shadow of it either. */
  private hurried = false;
  private settledNow: () => void = () => {}; // (before the promise: a field that is only declared would be emptied again)
  /** The first picture is up and everything that belongs to it is there: the moment for work that can wait (jokes, the writing leaf), and she may go on from the cover. */
  readonly settled: Promise<void> = new Promise((r) => { this.settledNow = r; });
  /** The place behind the first cover is being built: every millisecond is waited for. See SceneCtx.later(). */
  hurry = false;
  /**
   * Practice. Browsers run new code slowly, and with a lot of garbage, until it has been called some five hundred times: for code that runs
   * once per frame that would be the first minute of play. So the frame code is exercised beforehand, with a stopped clock and
   * without drawing: while shaders compile, while the ink is closed, and then in the pauses between frames until it has had enough.
   */
  /** Doubles of the characters. They rehearse where nobody sees them, because a stopped clock doesn't reach the code that moves people. */
  readonly understudies: { update(dt: number): void }[] = [];
  /** So many rehearsals are still to come. Chrome makes good code of what has been called 400 times and its best after 3000. */
  private practice = params.manual ? 0 : 3600;
  private practised = 0;
  private practiceEnd = 0;
  private drill(ms: number): void {
    if (!this.ctx || this.held.size || this.rushing || this.pipe.lost) return;
    const lean = this.pipe.lean, end = performance.now() + ms;
    lean.dry = true;
    try {
      while (this.practice > 0 && performance.now() < end) {
        this.practice--; this.cam.wake(); this.live(0); this.governor.practise(); this.ctx.halos.practise(); Reveal.practise(); CameraRig.practise(); if (this.practice % 3 === 0) this.picture(true);
        const times = this.practised++ < 900 ? 4 : 1; // (they have to be good before the first step)
        for (let k = 0; k < this.understudies.length; k++) for (let i = 0; i < times; i++) this.understudies[k].update(1 / 60);
      }
    } finally { lean.dry = false; }
  }
  /** Nothing is left to prepare: no rehearsals, no jokes, nothing behind the title. For tools that measure what play itself costs. */
  get quiet(): boolean { return this.through && !this.going && this.practice <= 0 && !this.jobs.length; }
  private asked = false;
  private rehearse(now: number): void {
    if (now > this.practiceEnd) this.practice = 0;
    if (typeof requestIdleCallback === 'undefined') { if (this.practice > 0) this.drill(1.6); else this.work(1); return; } // Safari
    if (!this.asked) { this.asked = true; requestIdleCallback(this.whileIdle); }
  }
  /** The browser has nothing to do until the next frame. */
  private whileIdle = (d: IdleDeadline): void => { this.asked = false; if (!this.running) return; const ms = Math.min(8, d.timeRemaining() - 2); if (this.practice > 0) this.drill(ms); else if (ms > 1) this.work(ms - 1); };
  private readonly jobs: { job: Iterator<unknown>; of: SceneCtx | null }[] = [];
  /**
   * Work that nobody waits for, in small steps (jokes for signs she has not tried yet). It is done after the rehearsals, in the pauses between frames, never as part of one. A step that yields 'wait' has to wait for something itself: go on in the next pause.
   * of: the place it is for. The work goes when the place goes; on a computer that never has a pause, every place she has seen would stay in memory otherwise.
   */
  chore(job: Iterator<unknown>, of: SceneCtx | null = null): void { if (!params.manual && !of?.gone) this.jobs.push({ job, of }); }
  private work(ms: number): void {
    const end = performance.now() + ms;
    while (this.jobs.length && performance.now() < end) {
      let r: IteratorResult<unknown> | null = null; try { r = this.jobs[0].job.next(); } catch (err) { console.error('chore', err); }
      if (!r || r.done) this.jobs.shift(); else if (r.value === 'wait') return;
    }
  }

  /** What every scene may need sooner or later: compiled once, as soon as nothing more urgent is waiting. */
  private readonly common = new Scene();
  /** Starts compiling what the first picture needs in any case. Nobody has to wait for it here: warm() does. close: the first picture is a close view (SceneCtx.only) without a world around it. */
  boot(close = false): Promise<void> {
    const mine = [...this.weather.meshes, this.flecks.mesh, this.passing.mesh, this.drops.mesh]; for (const m of [...warmMeshes(), ...mine]) this.common.add(m);
    this.pipe.compile(close); if (!close) for (const m of [MAT.world, MAT.worldDepth, ...MAT.puppet]) this.pipe.lean.compileMaterial(m);
    if (params.manual) this.pipe.lean.compile(this.common);
    return Promise.resolve();
  }

  // ---------------------------------------------------------------- for tests and tools

  /** A point of the picture where a click means the person of that name (or part of it), or null. */
  person(name: string, not: readonly string[] = []): { x: number; y: number; name: string } | null {
    const c = this.ctx, q = { x: 0, y: 0 }; if (c) for (const a of c.actors) if (a.name.includes(name) && a !== this.player && !not.includes(a.name)) for (const k of [0.6, 0.4, 0.8, 0.25]) for (const s of [0, 0.12, -0.12]) { const h = a.eyeLevel * a.scale * 1.15; if (this.cam.project(a.pos.x + this.cam.right.x * s * h, a.pos.y + h * k, a.pos.z + this.cam.right.z * s * h, q) && q.x > 0 && q.y > 0 && q.x < this.cssW && q.y < this.cssH && !c.items.pick(q.x, q.y, this.cam, this.input.touch) && this.someone(q.x, q.y) === a) return { x: q.x, y: q.y, name: a.name }; }
    return null;
  }
  private reporters: Record<string, () => unknown> = {};
  /** Make something of your module readable from outside: app.report('puzzles', () => [...]). What a place reports ends with the place (it would keep it in memory). */
  report(name: string, fn: () => unknown): void { this.reporters[name] = fn; (this.making ?? this.ctx)?.own({ dispose: () => { if (this.reporters[name] === fn) delete this.reporters[name]; } }); }
  state(): Record<string, unknown> {
    const c = this.ctx, p = this.player, mid = { x: 0, y: 0 }; this.cam.project(p.pos.x, p.pos.y + p.eyeLevel * p.scale * 0.6, p.pos.z, mid); const r: Record<string, unknown> = {
      scene: c?.id ?? null, title: c?.def.title ?? null, time: round(this.time), sceneTime: round(c?.time ?? 0), stopped: this.stopped, busy: this.busy, cover: round(this.cover), locked: this.input.lockNames,
      player: { at: [round(p.pos.x), round(p.pos.y), round(p.pos.z)], yaw: round(p.yaw), walking: p.walking, x: Math.round(mid.x), y: Math.round(mid.y) },
      words: Object.fromEntries((c?.def.words ?? []).map((w) => [w, c!.named(w)])), /** colour of what no word names: 0 paper, 1 all of it */ ground: round(c?.reveal.strength(0) ?? 0), hover: this.hover?.id ?? null, using: this.using?.id ?? null, flags: { ...store.flags() },
      near: Math.round(this.cam.nearness * 100) / 100,
      items: c?.items.list.map((i) => { const s = { x: 0, y: 0 }, on = this.cam.project(i.pos.x, i.pos.y, i.pos.z, s); return { id: i.id, label: i.def.label ?? null, active: i.active, x: Math.round(s.x), y: Math.round(s.y), onScreen: on && s.x >= 0 && s.y >= 0 && s.x < this.cssW && s.y < this.cssH, world: [round(i.pos.x), round(i.pos.y), round(i.pos.z)] }; }) ?? [],
    };
    for (const k in this.reporters) { try { r[k] = this.reporters[k](); } catch (err) { r[k] = String(err); } }
    return r;
  }
}
const round = (x: number) => Math.round(x * 1000) / 1000;
const chan = typeof MessageChannel === 'undefined' ? null : new MessageChannel();
const due: (() => void)[] = []; // several may wait at the same time
if (chan) chan.port1.onmessage = () => { due.shift()?.(); };
/** Let every pending promise run. */
export const macro = (): Promise<void> => new Promise((r) => { if (chan) { due.push(r); chan.port2.postMessage(0); } else setTimeout(r, 0); });

function warmMeshes(): Mesh[] {
  const g = new Geo(1); g.box(0.01, 0.01, 0.01, { joint: 0 });
  const geo = g.bake();
  const out: Mesh[] = [new Mesh(geo, MAT.world), new Mesh(geo, MAT.worldDepth), new Mesh(geo, MAT.puppet[0]), new Mesh(geo, MAT.puppet[1])];
  for (const m of [MAT.inst, MAT.instDepth]) out.push(new InstancedMesh(geo, m, 1));
  return out;
}
/** Measures how long building blocks the page between two breaths. */
class BlockTimer {
  total = 0; longest = 0; readonly blocks: number[] = []; private t = -1;
  start(): void { this.t = performance.now(); }
  stop(): void { if (this.t < 0) return; const x = performance.now() - this.t; this.t = -1; this.total += x; this.longest = Math.max(this.longest, x); this.blocks.push(Math.round(x)); }
}
