// The brush, plugged into the running game. main.ts calls installInk(app) once; everyone else: import { ink } from '../ink/app'.
//   ink.signs(ctx, 120)                    characters in the world, one draw call
//   await ink.write('木', { at: tree })     the writing moment: the world holds its breath, the leaf flies to the tree
//   await ink.fuse(ctx, { … })             characters melt together somewhere in the world
import type { IUniform, Vector2, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { App } from '../core/app';
import { blindfoldInk } from './blindfold';
import { bus } from '../core/events';
import type { SceneCtx } from '../core/scene';
import { rgb } from '../kit/geo';
import type { Col, V3 } from '../kit/geo';
import { InkAtlas, InkGlyphs } from './atlas.ts';
import type { GlyphPlace } from './atlas.ts';
import { Fusion, FuseMotion } from './fuse.ts';
import type { FuseSeat } from './fuse.ts';
import { InkGpu } from './gpu.ts';
import { InkPainter } from './painter.ts';
import { WritePad } from './pad.ts';
import type { PadHooks, Spot, WriteResult } from './pad.ts';
import { setGlyphSwap } from './strokes.ts';

/** A place in the world: a point, or something that moves. Same as Anchor in game/ports.ts. */
export type InkAnchor = V3 | { readonly pos: Vector3; readonly lift?: number };

export interface InkWrite {
  /** What the leaf flies to when it is finished. Without it the wind takes it. */
  at?: InkAnchor;
  /** Where it comes from. Default: drifts in from above. */
  from?: InkAnchor;
  /** Height of the character where it lands, in metres. Default 0.5. */
  size?: number;
  /** Colour of the word. Default: tintOf(char). */
  color?: Col;
  /** false: keep the leaf on screen when the promise resolves (then ink.pad.close()). */
  leave?: boolean;
  /** So many strokes stand on the leaf already; she writes the rest. */
  given?: number;
  /** Keep the world moving behind the leaf. Default false: it holds its breath, which looks good and costs nothing. */
  live?: boolean;
  hooks?: PadHooks;
}

export interface SignOptions {
  /** sharp (default): drawn last at the screen's own sharpness, hidden behind things by a depth look-up.
   *  fx: part of the painted world, gets paper grain and the ink wipe. */
  layer?: 'sharp' | 'fx';
  /** Luminous writing. */
  glow?: boolean;
  /** Characters taller than about 200 px on screen. */
  big?: boolean;
}

/** The colour a word gives back to the world, for leaves and floods. Art may override per call. */
const TINTS: Record<string, string> = {
  木: '#c4512d', 林: '#b8482a', 森: '#8f3b26', 山: '#6f9aa0', 川: '#5a9fbd', 水: '#5c9cbf', 火: '#e0702c', 日: '#e2553a', 月: '#d9c27a', 明: '#eab54a', 人: '#e2a383', 休: '#93a86a',
  石: '#a3a79c', 岩: '#8d9189', 田: '#c9ae55', 力: '#c46a35', 男: '#6f8fae', 女: '#d58a8f', 子: '#e8b45c', 好: '#e08a94', 門: '#b5452c', 口: '#d6705c', 耳: '#dba57f', 手: '#e0a882', 目: '#7fa0b0', 心: '#d8483f',
  花: '#e59ab0', 草: '#9bb062', 竹: '#8fae6d', 葉: '#a9b85a', 雨: '#6f93ad', 雪: '#c3d3df', 風: '#a5c3c4', 空: '#8fb9d3', 星: '#e9c767', 雲: '#cfd6da', 春: '#eaa6b4', 夏: '#7fb06f', 秋: '#d5762f', 冬: '#a9c3d6', 朝: '#f0b083', 夜: '#6b7fae', 光: '#f0c35a',
  赤: '#cf3f2e', 青: '#3f78a8', 白: '#e4ded0', 黒: '#6d6a72', 紙: '#d9c9a4', 橋: '#c2492f',
};
export const tintOf = (char: string): string => TINTS[char] ?? (/[\u3041-\u309f]/.test(char) ? '#5f9fb0' : /[\u30a0-\u30ff]/.test(char) ? '#e0903f' : '#c9552f');

export class Ink {
  readonly painter: InkPainter;
  readonly atlas: InkAtlas;
  readonly pad: WritePad;
  private large: InkAtlas | null = null;
  private readonly depth: { tDepth: IUniform<WebGLTexture | null>; uUse: IUniform<Vector2>; uScreen: IUniform<Vector2>; uFade: IUniform<number> };
  private readonly fusions: Fusion[] = [];
  /** Signs of scenes that are not on stage yet. */
  private readonly waiting: { ctx: SceneCtx; g: InkGlyphs }[] = [];

  constructor(readonly app: App) {
    const p = app.pipe;
    const gpu = new InkGpu(p.lean);
    this.painter = new InkPainter(gpu); p.guests.push(this.painter.material);
    this.atlas = new InkAtlas(this.painter);
    blindfoldInk();
    this.depth = { // read through getters: the pipeline replaces its targets when the window changes
      tDepth: { get value() { return p.depth; }, set value(_) { /* not ours */ } },
      uUse: { value: p.use }, uScreen: { value: p.screen },
      uFade: { get value() { return 1 - Math.min(1, app.cover * 1.6); }, set value(_) { /* not ours */ } },
    };
    this.pad = new WritePad(this.painter, app.canvas); app.report('pen', () => (this.pad.active ? this.pad.asks() : null));
    app.over.push(this.pad, { active: false, needsRender: false, update: () => this.tick(), render() { /* nothing to show */ } });
    bus.on('resize', ({ w, h }) => { if (this.pad.active) this.pad.resize(w, h, gpu.gl.drawingBufferWidth / w); });
    // Bake the leaf as soon as the first picture is up, so that the first one does not hitch. Tools that turn the crank by hand wait until it is needed.
    if (!app.params.manual) app.behind(() => this.prepare());
    app.canvas.addEventListener('webglcontextrestored', () => { // after the pipeline has made its own things again
      gpu.restore(); this.atlas.repaint(); this.large?.repaint(); this.pad.restore();
      app.draw(); // the world may be held behind the leaf: it needs its picture back too
    });
  }
  /** Before every picture. */
  private tick(): void {
    // (while the ink covers everything nobody sees a sign: a place that paints a hundred of them needs the smaller versions once, not after every dozen)
    if (this.app.cover < 1) { this.atlas.flush(); this.large?.flush(); }
    for (let i = 0; i < this.fusions.length; i++) this.fusions[i].flush();
    for (let i = 0; i < this.waiting.length;) { // a scene can be prepared minutes ahead
      const { ctx, g } = this.waiting[i];
      if (ctx === this.app.ctx) this.app.pipe.letters.add(g.mesh); else if (!ctx.gone) { i++; continue; }
      this.waiting.splice(i, 1);
    }
  }
  /** 512 px tiles for banners and steles; made when first asked for. */
  get big(): InkAtlas { return (this.large ??= new InkAtlas(this.painter, { tile: 512 })); }

  /** Compiles and bakes everything the writing moment needs, now. */
  warm(): void { this.pad.warm(); }
  /** The same in passing: the shaders compile in the background, then one thing per frame. Happens by itself behind the first cover. */
  private async prepare(): Promise<void> {
    const { app } = this, lean = app.pipe.lean; this.pad.compile();
    while (!lean.compiled()) await app.nextFrame();
    for (const step of this.pad.steps()) { step(); await app.nextFrame(); }
  }

  /** Everything that is written in the places that are open: who has to know where signs are (game/onscreen.ts) finds them here. */
  readonly boards: { readonly ctx: SceneCtx; readonly g: InkGlyphs }[] = [];
  /** Characters in a scene, one draw call for all of them. Gone when the scene goes. */
  signs(ctx: SceneCtx, capacity = 64, o: SignOptions = {}): InkGlyphs {
    const sharp = o.layer !== 'fx', g = new InkGlyphs(o.big ? this.big : this.atlas, capacity, { glow: o.glow, depth: sharp ? this.depth : undefined });
    return this.stage(ctx, g, sharp);
  }
  private stage(ctx: SceneCtx, g: InkGlyphs, sharp: boolean): InkGlyphs {
    g.mesh.matrixAutoUpdate = false;
    this.app.pipe.lean.compile(g.mesh); // now, while the scene loads: the engine's own warm-up does not know this layer
    // The letters layer is shared by all scenes, so a scene that is still being prepared must wait until it is on stage.
    if (!sharp) ctx.fx.add(g.mesh); else if (this.app.ctx === ctx) this.app.pipe.letters.add(g.mesh); else this.waiting.push({ ctx, g });
    const all = this.boards, me = { ctx, g }; all.push(me);
    ctx.own({ dispose() { g.mesh.removeFromParent(); g.dispose(); const i = all.indexOf(me); if (i >= 0) all.splice(i, 1); } });
    return g;
  }

  /** The writing moment. Resolves when the leaf has landed. */
  async write(char: string, o: InkWrite = {}): Promise<WriteResult> {
    const { app, pad } = this, unlock = app.input.lock('write'), size = o.size ?? 0.5, tint = rgb(o.color ?? tintOf(char)), h = o.hooks ?? {};
    let hold: (() => void) | null = o.live ? null : app.hold('write');
    const free = () => { hold?.(); hold = null; };
    const pan = (x: number) => (x - 0.5) * 0.5;
    audio.writing(true);
    pad.hooks = {
      arrive: (s) => { audio.sfx('flutter'); h.arrive?.(s); },
      ready: () => { audio.sfx('leaf'); h.ready?.(); },
      strokeStart: (i, x, y) => { audio.sfx('brushdown', { pan: pan(x) }); h.strokeStart?.(i, x, y); },
      strokeMove: (v, p, x, y) => { audio.brush(Math.min(1, v / 3.5), pan(x)); h.strokeMove?.(v, p, x, y); },
      strokeEnd: (i, ok) => { audio.brush(0); audio.sfx('brushup', { gain: ok ? 1 : 0.6 }); h.strokeEnd?.(i, ok); },
      settle: (i, last) => { audio.stroke(i, last); h.settle?.(i, last); },
      finish: (c) => { audio.sfx('flood', { gain: 0.34, pitch: 4 }); h.finish?.(c); }, // a small bloom in the paper: the flood of the world comes after it
      leave: (s) => { free(); audio.sfx('flutter'); h.leave?.(s); },   // the world wakes up while the leaf flies to it
      land: (c) => { audio.sfx('leaf', { pitch: 3, gain: 0.4 }); h.land?.(c); },
    };
    try {
      return await pad.write(char, { color: tint, leave: o.leave, ...(o.given ? { given: o.given } : {}), to: o.at && (() => this.spot(o.at!, size)), from: o.from && (() => this.spot(o.from!, size)) });
    } finally { free(); unlock(); audio.brush(0); audio.writing(false); }
  }

  /** Characters melt together in the world. Shows the parts at once, resolves when the new character lies still; `show.remove()` takes it away. */
  async fuse(ctx: SceneCtx, o: { parts: string[]; result: string; place: GlyphPlace; seats?: FuseSeat[]; layer?: 'sharp' | 'fx'; glow?: boolean; speed?: number; contact?: () => void }): Promise<{ remove(): void; opacity(v: number): void }> {
    const f = new Fusion(this.painter), g = new InkGlyphs(f, 1, { glow: o.glow, depth: o.layer === 'fx' ? undefined : this.depth });
    g.add('', { wet: 1, ...o.place });
    this.stage(ctx, g, o.layer !== 'fx');
    const off = ctx.onUpdate((dt) => f.update(dt));
    this.fusions.push(f);
    const quiet = () => { const i = this.fusions.indexOf(f); if (i >= 0) this.fusions.splice(i, 1); };
    ctx.own({ dispose: () => { quiet(); f.dispose(); } });
    audio.sfx('fuse', { delay: Math.max(0, FuseMotion.CONTACT / (o.speed ?? 1) - 0.42) }); // two notes lean together, and the wood closes after 0.42 s: exactly when the parts touch
    await f.play(o.parts, o.result, { seats: o.seats, speed: o.speed, contact: o.contact });
    off(); quiet(); f.flush();
    return { remove() { g.mesh.removeFromParent(); }, opacity(v) { g.setOpacity(0, v); } };
  }

  /** Where an anchor is on the screen, with the size of something `metres` tall there. */
  private spot(a: InkAnchor, metres: number): Spot {
    const [x, y, z] = 'pos' in a ? [a.pos.x, a.pos.y + (a.lift ?? 0), a.pos.z] : a, c = this.app.cam;
    const p = { x: 0, y: 0 }, q = { x: 0, y: 0 };
    c.project(x, y, z, p); c.project(x, y + metres, z, q);
    return { x: p.x, y: p.y, size: Math.max(8, Math.abs(q.y - p.y)) };
  }
}

/** Set by installInk(), before the first scene is built. */
export let ink!: Ink;
export const installInk = (app: App): Ink => (ink = new Ink(app));
