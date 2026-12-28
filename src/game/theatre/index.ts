/**
 * The Paper Theatre: everything on, over and in front of the stage. The scene (src/scenes/a2s3.ts) tells the story with it.
 *
 *   const t = new Theatre(ctx, { word, words, plates: ['neko', 'ga', …], out });
 *   await t.company();                       // build the house, cut out all twenty actors
 *   t.rail.set(['neko', 'ga', 'sakana', 'o', 'taberu']); t.preview(true);
 *   t.done = (play) => …;                    // she has pulled the cord, and this is what happened
 */
import type { SceneCtx } from '../../core/scene';
import { ease } from '../../core/ease';
import { Vector3, type Mesh } from 'three';
import type { Interactable } from '../../core/interact';
import { Geo, type V3 } from '../../kit/geo';
import { play as read } from '../../lang/theatre';
import type { SentenceResult } from '../../lang/sentence';
import { ACTS, shrugOf } from './acts';
import { beams } from './beam';
import { buildBox, FLOOR, type Box } from './box';
import { ACTORS, CAST, type ActorId } from './cast';
import type { Cut } from './cut';
import { dim, pool, stageLit } from './light';
import { bitten, sketched } from './moon';
import { planOf } from './plan';
import { base, Rail, shapeOf } from './rail';
import { Cards } from './cards';
import { Fall } from './fall';
import { Scenery } from './scenery';
import { cabinet, writeBoard, type Board } from './board';
import { Show, type Outside, type Placed, type Plan } from './show';
import type { Job } from './tools';

/** Channel of the stage lights: not a word, only a switch. */
export const LAMPS = 50;
/** Channel of the light that comes out of whoever has eaten the moon. */
export const GLOW = 51;

/** Hangs on a long thread: what would stick out above the roof is cut off. */
const hung = (o: ReturnType<typeof bitten>): ReturnType<typeof stageLit> => stageLit({ ...o, frag: `if (W.y > 6.6) discard; ${o.frag ?? ''}` });

/** What the theatre is made of besides the stage. */
export type Part = 'frame' | 'cord' | 'script' | 'kaku' | 'yomu' | 'chest';
/** One pull on the cord. */
export interface Play { readonly tiles: readonly string[]; readonly result: SentenceResult; readonly plan?: Plan; /** Same mistake how many times in a row. */ readonly again: number }
export interface TheatreOptions {
  /** Channel of the house itself. */
  word: number; words: Partial<Record<ActorId, number>>;
  /** Everything that can hang on the rail in this place. 'ga2' is a second が. */
  plates: readonly string[]; plateWord: number;
  /** Channel of a piece of scenery (scenery.ts); default: the house. */
  scenery?: (part: string) => number | undefined;
  out?: Outside;
}

export class Theatre {
  // all of this stands after company()
  box!: Box;
  show!: Show;
  rail!: Rail;
  set!: Scenery;
  cards!: Cards;
  fall!: Fall;
  board!: Board;
  private chest!: Mesh;
  private rope!: Mesh;
  /** A play is running. */
  playing = false;
  /** What is on the stage is the end of a play; the next one starts behind a closed curtain. */
  stale = false;
  /** Before the puppets start. Return false: it does not take place (something else does). */
  before: (p: Play) => boolean | void | Promise<boolean | void> = () => { /* nobody minds */ };
  /** After the last gesture. The end of the play still stands on the stage. */
  done: (p: Play) => void | Promise<void> = () => { /* nobody minds */ };
  /** The row has changed because she moved a plate. */
  moved: (row: readonly (string | null)[]) => void = () => { /* nobody minds */ };
  /** Things that go away with the curtain: scenery that belongs to a play. */
  cleared: () => void = () => { /* nothing */ };
  private wrongs = { what: '', n: 0 };

  constructor(readonly ctx: SceneCtx, readonly o: TheatreOptions) {}
  /** Build the house, piece by piece: between two pieces a frame may pass. */
  private async house(): Promise<void> {
    const { ctx, o } = this;
    this.box = await buildBox(ctx, o.word); await ctx.breathe();
    const late: { show?: Show } = {};
    const clip = () => late.show!.drawing.clip, bites = () => late.show!.biting;
    this.show = late.show = new Show({
      base: { x: 0, y: FLOOR, z: 0 }, word: (id) => o.words[id] ?? o.word, ...(o.out ? { out: o.out } : {}),
      material: (id) => (id === 'marks' ? stageLit({ defines: { OWN_LIGHT: 1 } }) : id === 'sketch' ? stageLit(sketched(clip())) : id === 'tsuki' ? hung(bitten(bites())) : stageLit()),
      onCut: (c) => { ctx.scene.add(c.puppet.mesh); },
    });
    for (const p of [...this.show.wardrobe.sheets, this.show.air.puppet]) ctx.scene.add(p.mesh);
    await ctx.breathe();
    beams(ctx, this.show.tags, new Vector3(0, FLOOR, 0)); await ctx.breathe();
    this.set = await Scenery.cut(stageLit(), (c) => { ctx.scene.add(c.puppet.mesh); }, { x: 0, y: FLOOR, z: 0 }, (part) => o.scenery?.(part) ?? o.word, () => ctx.breathe()); await ctx.breathe();
    this.fall = new Fall(ctx, { x: 0, y: FLOOR, z: 0 }, o.word); await ctx.breathe();
    this.cards = new Cards(ctx, { word: o.word, material: stageLit({ defines: { SIGNS: '.48' } }) }); await ctx.breathe();
    this.board = writeBoard(ctx, o.word); await ctx.breathe();
    this.chest = cabinet(ctx, o.word); await ctx.breathe();
    this.rail = new Rail(ctx, o.plates, { word: o.plateWord, material: stageLit({ defines: { SIGNS: '.72' } }) }); await ctx.breathe();
    this.rail.changed = (row) => { this.moved(row); void this.follow(); };
    this.rail.pulled = () => { void this.pull(); };
    this.pulls = this.hangCord();
    this.rail.extra = [this.pulls];
    ctx.onUpdate((dt) => { this.show.update(dt); this.set.update(dt); this.weather(dt); });
    dim(1); pool(0, 1.1, 0); ctx.own({ dispose: () => { dim(1); pool(0, 1.1, 0); } });
    // the lights of the house: one channel for the stage, so that they can go out together
    for (const x of [-3.2, 0, 3.2]) ctx.light([x, FLOOR + 0.25, 0.1], { r: 1.7, word: LAMPS });
    ctx.light([-0.4, FLOOR + 0.6, -0.2], { r: 1.9, word: GLOW });
    ctx.light([0, 6.35, -1.2], { r: 3.4, word: LAMPS }); ctx.light([-6.7, 3.55, 1.15], { r: 1.35, word: LAMPS }); ctx.light([0, 8.35, 1.5], { r: 1.5, word: LAMPS });
    await ctx.breathe();
  }
  /** The cord at the right post, for everybody who wants to know when she can pull it. */
  pulls!: Interactable;
  private hangCord(): Interactable {
    const c = this.ctx, g = new Geo(63), top: V3 = [5.02, 5.72, 0.44], L = 3.05, spiral = (ph: number): V3[] => Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = t * 26 + ph; return [Math.cos(a) * 0.035, -t * L, Math.sin(a) * 0.035]; });
    g.paint({ word: this.o.word, kind: 'cloth', line: 'use' }); const id = g.newId();
    g.tube(spiral(0), 0.05, { sides: 5, color: '#d8432e', id }); g.tube(spiral(Math.PI), 0.05, { sides: 5, color: '#f6ead2', id });
    g.lathe([[0.02, 0], [0.11, -0.03], [0.13, -0.12], [0.09, -0.2], [0.04, -0.22]], { sides: 10, color: '#e3b653', kind: 'gold' }).move(0, -L + 0.06, 0);
    g.lathe([[0.05, 0], [0.12, -0.08], [0.17, -0.45], [0.19, -0.62], [0.0, -0.60]], { sides: 12, color: '#d8432e' }).move(0, -L - 0.12, 0);
    const m = (this.rope = c.prop(g, { shadow: false })), at = new Vector3(top[0], top[1] - L - 0.35, top[2]); m.position.set(top[0], top[1], top[2]);
    c.onUpdate(() => { const w = this.rail.cord; m.position.y = top[1] + w.y; m.rotation.z = Math.sin(c.time * 1.3) * 0.012 + w.v * 0.02; at.y = top[1] - L - 0.35 + w.y; });
    for (const [i, y] of [1.35, 2.3].entries()) c.interact({ id: `cord:${i}`, at: { position: new Vector3(top[0], top[1] - y, top[2]) }, r: 0.42, remote: true, quiet: true, priority: 0.35, when: () => this.ropes && this.has.cord > 0.9 && (this.rail.open || this.playing), not: () => this.rail.hush?.() ?? null, use: () => { this.tug(); } }); // a rope is a rope all the way up
    return c.interact({ id: 'cord', at: { position: at }, r: 0.62, remote: true, priority: 0.4, when: () => this.ropes && this.has.cord > 0.9 && (this.rail.open || this.playing), not: () => this.rail.hush?.() ?? null, use: () => { this.tug(); } });
  }
  /** May she touch the cord? */
  ropes = true;
  tug(): void { const w = this.rail.cord; w.v = -7; this.show.sfx('rap', { pan: 0.7, gain: 0.7, pitch: 5 }); this.rail.pulled(); }
  /** Build the house and cut out the whole company. Between two pieces a frame may pass. */
  async company(ids: readonly ActorId[] = ACTORS): Promise<void> { await this.house(); for (const id of ids) { this.show.make(id); await this.ctx.breathe(); this.show.make(id, 1); this.show.makeSketch(id); await this.ctx.breathe(); }
    for (let i = 0; i < 5; i++) this.foxes.push(this.show.extra('kitsune')); }

  // ───────────────────────── the lamps
  private lamp = 1;
  /** 1 = the house is lit, 0 = every lamp is out. */
  get lamps(): number { return this.lamp; }
  set lamps(k: number) { this.lamp = k; dim(k); this.box.house.value = k; const on = this.ctx.reveal.isOpen(LAMPS); if (k > 0.5 !== on) this.ctx.reveal.set(LAMPS, k > 0.5 ? 1 : 0); }

  // ───────────────────────── the beam: hour, weather, landscape
  private readonly now = { top: [0, 0, 0], low: [0, 0, 0], look: [0, 0, 0, 0], k: 1 };
  private hour: Hour = HOURS.day;
  /** These picture cards hang on the beam: unfold their layers, light the paper sky. */
  picture(cards: readonly string[], now = false): void { this.set.show(cards, now); this.hour = hourOf(cards); if (now) this.paint(1); }
  private paint(f: number): void {
    const s = this.box.screen, h = this.hour, t = s.top.value, l = s.low.value, k = s.look.value; void this.now;
    t.set(t.x + (h.top[0] - t.x) * f, t.y + (h.top[1] - t.y) * f, t.z + (h.top[2] - t.z) * f); l.set(l.x + (h.low[0] - l.x) * f, l.y + (h.low[1] - l.y) * f, l.z + (h.low[2] - l.z) * f);
    k.set(k.x + (h.stars - k.x) * f, 1, h.glow[0], k.w + (h.glow[1] - k.w) * f);
  }
  private weather(dt: number): void { const f = 1 - Math.exp(-dt * 3.2), g = this.set.fall, k = this.fall.k; this.paint(f); k.set(k.x + (g.snow - k.x) * f, k.y + (g.rain - k.y) * f, k.z + (g.petals - k.z) * f); }

  /** A very small procession of paper foxes, for when it rains while the sun is out. Cut out while building. */
  readonly foxes: Cut[] = [];
  async wedding(): Promise<void> {
    if (!this.foxes.length || this.foxes[0].visible) return; const s = this.show;
    await Promise.all(this.foxes.map(async (f, i) => { await this.ctx.wait(i * 0.62); f.reset(); f.size = i === 2 ? 0.46 : 0.36; f.z = -2.35; f.set(-5.4, 0); f.dir = 1; f.snap(); f.show(); s.sfx('rin', { gain: 0.25, pitch: 5 + i * 2 }); await s.walk(f, 5.4, { speed: 0.62 }); f.hide(); }));
  }

  // ───────────────────────── who is on the rail stands on the stage
  /** The puppets take their places, a little to the right of their words. */
  preview(now = false): void { this.show.cast(this.places(), now); }
  /** The lamp and the hook change places for a moment, as if the two round words had: that is what one can do here. */
  async tease(): Promise<void> {
    if (this.playing || this.stale || !this.rail.open) return; const my = ++this.teasing; this.show.sfx('unhang', { gain: 0.5 });
    this.show.cast(this.places().map((p) => ({ ...p, job: p.job === 'ga' ? 'o' as const : p.job === 'o' ? 'ga' as const : p.job }))); await this.ctx.wait(1.7); if (my === this.teasing && !this.playing && !this.stale) this.preview();
  }
  private teasing = 0;
  places(): Placed[] {
    const r = this.rail, out: Placed[] = [], seen = new Map<string, number>(), wide = r.hooks.length > 5; let size = 1, owner: ActorId | undefined;
    r.row.forEach((id, i) => {
      if (!id) return; const b = base(id);
      if (b === 'chiisai' || b === 'ookii') { size *= b === 'chiisai' ? 0.55 : 1.55; return; }
      if (!(b in CAST)) return;
      const next = r.row[i + 1], tag = next && shapeOf(next) === 'tag' ? base(next) : null, after = r.row[i + 2] ? base(r.row[i + 2]!) : null;
      if (tag === 'no' && after && after in CAST) { owner = b as ActorId; return; }                       // the cat's umbrella: only the umbrella comes, and it looks like a cat
      const n = seen.get(b) ?? 0; seen.set(b, n + 1); if (n > 1) return;
      const x = wide ? r.hooks[i].x * 0.85 + 0.9 : r.hooks[i].x + 1.3;
      out.push({ id: b as ActorId, x, job: (tag === 'no' ? 'ni' : tag) as Job | null, ...(size !== 1 ? { size } : {}), ...(owner ? { owner } : {}), ...(n ? { n: 1 as const } : {}) });
      size = 1; owner = undefined;
    });
    return out;
  }
  private following = 0;
  /** She has moved something: if a play has just ended, back to the start behind the curtain, otherwise they simply walk. */
  private async follow(): Promise<void> { const my = ++this.following; if (this.stale) { await this.fresh(); if (my !== this.following) this.preview(true); } else this.preview(); }

  /** 0 = a cupboard on two thin legs … 1 = a theatre. Whatever is written on it comes last. */
  unfold(k: number): void { this.box.unfold(k); this.board.show(k > 0.97); this.folded = k; this.parts(); }
  private folded = 1;
  /** What it has so far, each 0..1. It grows with the evening, one thing at a time, when that thing is needed: the right door with its empty frame, the cord, the left door with his two
   * lines, the names of the two drawers, the chest full of words. */
  private readonly has: Record<Part, number> = { frame: 1, cord: 1, script: 1, kaku: 1, yomu: 1, chest: 1 };
  private parts(): void {
    const h = this.has, k = this.folded; this.box.wing(1, h.frame); this.box.wing(-1, h.script); this.board.script(Math.max(0, h.script * 4 - 3)); { const f = Math.max(0, h.frame * 4 - 3); this.board.names(h.kaku * f, h.yomu * f); }
    this.rope.visible = k > 0.55 && h.cord > 0.01; this.rope.scale.y = Math.max(0.01, h.cord); this.chest.visible = k > 0.72 && h.chest > 0.01; this.chest.scale.set(1, Math.max(0.001, h.chest * Math.min(1, (k - 0.72) / 0.2)), 1);
  }
  /** These parts are there, the others are not yet. */
  dress(parts: readonly Part[]): void { for (const p of Object.keys(this.has) as Part[]) this.has[p] = parts.includes(p) ? 1 : 0; this.parts(); }
  /** One more part. */
  async grow(part: Part, seconds = 0.75): Promise<void> {
    if (this.has[part] >= 1) return; this.has[part] = 0.02; const sound = ({ frame: 'gate', script: 'gate', cord: 'sweep', kaku: 'chime', yomu: 'chime', chest: 'tray' } as const)[part], small = part === 'kaku' || part === 'yomu'; this.show.sfx(sound, { gain: 0.5, pan: part === 'script' ? -0.6 : 0.6, ...(small ? { pitch: 5 } : {}) });
    await this.ctx.tween(seconds, (k) => { this.has[part] = k; this.parts(); }, small ? ease.linear : ease.back); this.has[part] = 1; this.parts(); this.ctx.app.shadows.dirty = true;
  }

  // ───────────────────────── the curtain
  private drawn = 0;
  /** Somebody has to pull it. */
  pulling: (open: boolean) => void = () => { /* nobody there */ };
  /** 0 = closed, 1 = open. */
  async curtain(to: 0 | 1, seconds = 0.5): Promise<void> {
    const u = this.box.curtain.open, from = u.value, my = ++this.drawn; if (Math.abs(from - to) < 0.01) return;
    this.show.sfx('sweep', { gain: 0.5, pitch: to ? 2 : 0 }); this.pulling(to === 1);
    await this.ctx.tween(seconds, (k) => { if (my === this.drawn) u.value = from + (to - from) * k; }, ease.inOut);
  }
  /** Everybody back to the start, out of sight. */
  async fresh(o: { keepMoon?: boolean } = {}): Promise<void> {
    this.stale = false; this.rail.open = false;
    await this.curtain(0, 0.3); this.show.cancel(); this.cleared(); this.show.reset(o); this.show.tags.hidden = false; this.preview(true); await this.ctx.wait(0.12); await this.curtain(1, 0.42);
    this.rail.open = true;
  }

  // ───────────────────────── the cord
  /** Plays what is written. A second pull makes everybody hurry. */
  async pull(): Promise<void> {
    if (this.playing) { this.show.hurry = true; return; }
    const s = this.show, r = this.rail; if (!r.open) return;
    this.playing = true; r.open = false;
    try {
      if (this.stale) { await this.fresh({ keepMoon: this.keepMoon }); r.open = false; }
      const tiles = r.tiles, result = read(tiles), key = result.ok ? '' : `${result.problem}`;
      this.wrongs = !result.ok && key === this.wrongs.what ? { what: key, n: this.wrongs.n + 1 } : { what: key, n: result.ok ? 0 : 1 };
      const p: Play = { tiles, result, again: this.wrongs.n, ...(result.ok ? { plan: planOf(result) } : {}) };
      if ((await this.before(p)) !== false) {
        s.tags.hidden = true;
        if (p.plan) { const act = ACTS[p.plan.verb]; this.stale = true; await s.perform(() => act(s, p.plan!)); }
        else if (!result.ok) { const at = r.row.filter((x) => x !== null)[result.at ?? 0], id = at ? base(at) : ''; this.stale = true; await s.perform(() => shrugOf(result.problem)(s, id in CAST ? s.make(id as ActorId) : null)); }
      }
      await this.done(p);
    } finally { this.playing = false; if (!this.hold) r.open = true; }
  }
  /** The moon stays eaten when the curtain closes (the dark minute). */
  keepMoon = false;
  /** The scene opens the rail itself after `done`. */
  hold = false;
}
interface Hour { top: readonly [number, number, number]; low: readonly [number, number, number]; stars: number; /** where the paper is lit from behind, and how much */ glow: readonly [number, number] }
/** The paper sky at every hour and weather. */
const HOURS = {
  day: { top: [0.62, 0.78, 0.86], low: [0.98, 0.90, 0.72], stars: 0, glow: [0, 0] }, sun: { top: [0.50, 0.76, 0.90], low: [1.0, 0.93, 0.74], stars: 0, glow: [2.75, 0.8] },
  night: { top: [0.10, 0.16, 0.36], low: [0.30, 0.40, 0.62], stars: 1, glow: [0, 0] }, morning: { top: [0.93, 0.70, 0.60], low: [1.0, 0.86, 0.60], stars: 0, glow: [0, 1] },
  bright: { top: [1.0, 0.95, 0.76], low: [1.0, 0.99, 0.90], stars: 0, glow: [0.1, 1.4] }, rain: { top: [0.52, 0.60, 0.70], low: [0.78, 0.82, 0.82], stars: 0, glow: [0, 0] }, snow: { top: [0.68, 0.77, 0.88], low: [0.95, 0.965, 0.99], stars: 0, glow: [0, 0] }, moon: { top: [0.30, 0.42, 0.62], low: [0.72, 0.76, 0.80], stars: 0.25, glow: [-2.6, 0.5] },
} as const satisfies Record<string, Hour>;
const hourOf = (c: readonly string[]): Hour => (c.includes('明') ? HOURS.bright : c.includes('夜') ? HOURS.night : c.includes('朝') ? HOURS.morning : c.includes('雨') ? HOURS.rain : c.includes('雪') ? HOURS.snow : c.includes('日') ? HOURS.sun : c.includes('月') ? HOURS.moon : HOURS.day);
export { Cards, freeHook, melt, pushed, STAND, type Beam } from './cards';
export { DRAWERS, drawerAt, FRAME, type Drawer } from './board';
export { pool } from './light';
export { Show } from './show';
export { planOf } from './plan';
export { ACTS, shrugOf } from './acts';
export { Rail, base, kanaOf, shapeOf } from './rail';
export * from './box';
