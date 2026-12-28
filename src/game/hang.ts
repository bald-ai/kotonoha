/**
 * Hang a word: tags in the world. The rules are in sets.ts; this is what she sees.
 *
 *   g.set({
 *     id: 'valley',
 *     tags: [
 *       { id: 'falls', is: '川', at: [2.75, 2.35, 1], thing: 'broken bridge', from: [3, 2, -12] },
 *       { id: 'tree', is: '木', at: [-5.6, 1.55, -2.7], thing: 'dead twig' },
 *       { id: 'me', is: '人', at: { pos: ctx.player.pos, lift: 0.95 }, thing: 'end of your scarf' },
 *     ],
 *     wrong: () => heron.tuck(),
 *     right: async (s) => { await ctx.cam.play('falls', 1.2); await s.give('falls'); … },   // leave it out for the usual: one after another
 *   });
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Interactable } from '../core/interact';
import { store } from '../core/store';
import type { V2, V3 } from '../kit/geo';
import { game } from './game';
import type { About } from './diary';
import type { StrId } from './strings';
import { newSet, WordSet, type SetSave } from './sets';
import { fx } from '../fx';
import type { Sheet } from './sheets';
import { safely } from './safely';
import { v3, whereTo, type Puzzle, type Stage, type Target, type Where } from './stage';

export interface TagDef {
  id: string;
  /** The sign or word that belongs here. Several = each of them is right. */
  is: string | readonly string[];
  /** Where the string is tied. */
  at: Where;
  /** What the thing is called in the fox's hint lines ('broken bridge'). Never shown on the tag. */
  thing: string;
  /** Colour channel that floods. Default: `is`. null = none. */
  word?: string | null;
  /** Where the colour starts. Default: the tag. */
  from?: V3;
  /** Who or what plays the joke of a wrong word, when the tag hangs on a pole beside it: { pos, lift } of somebody, or a point on the thing. */
  joke?: Where | (() => Where | undefined);
  cord?: number;
  size?: number;
  stand?: V2;
  /** Best clue, for the fox: { at: signpost, name: 'signpost' }. */
  clue?: { at: Where; name: string };
  /** The leaf lets go a few seconds after its word has come back: for a tag on somebody who walks about. */
  leaves?: boolean;
}
export interface SetDef {
  id: string;
  tags: readonly TagDef[];
  /** The tags are there only while this is true. */
  when?: () => boolean;
  /** 'wind' (default): reads the set as soon as every tag has a leaf. 'hand': you call set.test(), e.g. when she throws a switch. */
  judge?: 'wind' | 'hand';
  /** Your own order of events when everything is right. Call s.give(tag) for each word; what you leave out follows by itself. */
  right?: (s: TagSet) => void | Promise<void>;
  /** After every word has been given back. */
  done?: () => void | Promise<void>;
  /** Not all right: one harmless thing in the scenery reacts. `texts` = what hangs there, in the order of the tags. */
  wrong?: (miss: number, texts: readonly string[]) => void | Promise<void>;
  /** A leaf has just been hung on this tag, right or wrong: whoever it belongs to may show at once what the word would make of him. Says neither yes nor no; the set is judged as ever. */
  hung?: (tag: string, sign: string) => void | Promise<void>;
  /** A word she knows is held against a wrong tag. Return true when the place has an answer of its own; otherwise the joke that everybody knows. The leaf comes home either way. */
  known?: (tag: string, sign: string) => boolean | void | Promise<boolean | void>;
  /** All tags are full: read them yourself first. Return true when what hangs there was worth an answer of its own (山火, a wildfire): no miss is counted. */
  reads?: (texts: readonly string[], s: TagSet) => boolean | void | Promise<boolean | void>;
  /** true: words she knows already wait on a wrong tag like any other. Default: they turn into a two-second joke and come back. */
  knownMayWait?: boolean;
  /** Which signs may be hung here. Default: everything she has. */
  only?: readonly string[];
  /** What is confirmed instead of the single signs: ['火山'] for two slips 火 + 山. */
  confirms?: readonly string[];
  /** false: the narrator says nothing about misses. */
  voice?: boolean;
  /** For the puzzle ledger (docs/GATE.md §5). */
  about?: About;
  flood?: { seconds?: number; reach?: number };
}
const SIZE = 0.62, CORD = 0.3;
const saves = () => store.section('sets', () => ({}) as Record<string, SetSave>);
const tmp = new Vector3();

class Tag implements Target {
  readonly id: string;
  readonly pos = new Vector3();
  readonly purpose = 'hang' as const;
  readonly sheet: Sheet;
  readonly size: number;
  readonly r: number;
  readonly cord: number;
  readonly stand?: V2;
  readonly only?: readonly string[];
  given = false;
  gone = false;
  constructor(readonly owner: TagSet, readonly def: TagDef, readonly index: number) {
    this.id = `tag:${owner.def.id}/${def.id}`; this.size = def.size ?? SIZE; this.r = Math.max(0.55, this.size * 0.6); this.cord = def.cord ?? CORD;
    if (def.stand) this.stand = def.stand;
    if (owner.def.only) this.only = owner.def.only;
    this.sheet = owner.stage.sheets.add({ at: v3(whereTo(def.at, tmp)), shape: 0, size: this.size, cord: this.cord });
    if ('pos' in def.at) { this.sheet.follow = def.at; this.sheet.offset.set(def.at.offset?.[0] ?? 0, (def.at.lift ?? 0) + (def.at.offset?.[1] ?? 0), def.at.offset?.[2] ?? 0); }
    this.page = owner.stage.ctx.interact({ id: `read:${this.id}`, at: { pos: this.pos }, lift: 0, r: this.size * 0.7, remote: true, quiet: true, priority: -0.5, when: () => owner.done && !owner.busy && !this.gone, not: false, use: () => game.read(`read:${this.id}`) });
  }
  get right(): readonly string[] { return ([] as string[]).concat(this.def.is as string | string[]); }
  knot = (): V3 => v3(this.sheet.pos);
  active(): boolean { return this.owner.usable && !this.owner.aside(this); }
  get over(): boolean { return this.owner.done; }
  text(): string { const l = this.current(); return l ? game.bag.glyph(l) || l.replace(/^\*/, '') : ''; }
  current(): string | null { return this.owner.set.leafOn(this.def.id); }
  take(item: string, s: Sheet): Promise<void> { return this.owner.hang(this, item, s); }
  back(): void { this.owner.takeDown(this); }
  flutter(): void { void this.sheet.push(0.5, 1.2); }
  /** For pointing at it when the set is done: only its card, no gold line. */
  readonly page: Interactable;
  /** Show the leaf that hangs here, without any fuss. */
  dress(glyph: string): void { this.sheet.set({ glyph, shape: glyph ? 1 : 0 }); this.page.def.sign = glyph; }
}

export class TagSet implements Puzzle {
  readonly tags: Tag[];
  readonly set: WordSet;
  /** The wind is reading, or giving words back. */
  busy = false;
  /** Every tag has a leaf: the stillness before the wind. */
  private still = false;
  private round = 0;
  constructor(readonly stage: Stage, readonly def: SetDef) {
    const key = `${stage.ctx.id}/${def.id}`, all = saves();
    all[key] ??= newSet();
    this.set = new WordSet(def.tags.map((t) => ({ id: t.id, is: ([] as string[]).concat(t.is as string | string[]) })), (l) => game.bag.glyph(l) || l, all[key], () => store.touch());
    this.tags = def.tags.map((t, i) => new Tag(this, t, i));
    for (const t of this.tags) stage.addTarget(t);
    stage.ctx.onUpdate(() => { const there = this.there; for (let i = 0; i < this.tags.length; i++) { const t = this.tags[i], on = there && !t.gone && !this.aside(t); if (t.sheet.visible !== on) { t.sheet.grow = on ? 0.01 : 0; t.sheet.touch(); if (on) void t.sheet.growTo(1, 0.5); } if (on) stage.sheets.middle(t.sheet, t.pos); } });
  }
  get id(): string { return `set:${this.def.id}`; }
  get done(): boolean { return this.set.done; }
  private get there(): boolean { return this.set.done || (this.def.when?.() ?? true); }
  /** She looks through a view that belongs to another tag of this set: this one steps out of the picture (from look C in 1-1 the tag at the falls hung right behind the one at the tree). */
  aside(t: Tag): boolean { const own = this.stage.looking?.def.tag; return !!own && own !== t && (this.tags as readonly unknown[]).includes(own); }
  /** Can she hang something here now? */
  get usable(): boolean { return !this.set.done && !this.busy && this.there; }
  tag(id: string): Tag { const t = this.tags.find((x) => x.def.id === id); if (!t) throw new Error(`Set "${this.def.id}": no tag "${id}"`); return t; }
  /** What hangs on the tags, in order; '' = empty. */
  texts(): string[] { return this.tags.map((t) => t.text()); }

  /** From the saved game: leaves back on their tags. Also behind the title, where the place does not run yet (there they hung blank: "I hope it is only here", Petra). */
  dressed(): void { for (const t of this.tags) { const g = t.text(); t.dress(g); if (this.set.done) { t.given = true; t.gone = !!t.def.leaves; t.sheet.set({ color: game.tint(g), tint: 0.62 }); } } }
  /** … and words that were given back in colour. */
  opened(): void {
    const c = this.stage.ctx; this.dressed();
    for (const t of this.tags) {
      if (!this.set.done) continue;
      const w = this.channel(t); if (w && !c.named(w)) { store.set(`named.${c.id}.${w}`); c.reveal.set(c.ch(w), 1); }
    }
    if (this.set.done) game.lex.confirm(this.confirms(), this.situation);
    // Reloaded in the stillness before the wind, or while the words were coming back: read it (again).
    else if (this.set.unread && (this.def.judge ?? 'wind') === 'wind') void c.opened.then(() => { if (this.usable) void this.test(1.2); });
  }
  private get situation(): string { return `${this.stage.place}:${this.def.id}`; }
  private confirms(): string[] { return this.def.confirms ? [...this.def.confirms] : this.tags.map((t) => t.right[0]); }
  private channel(t: Tag): string | null { const w = t.def.word === undefined ? t.right[0] : t.def.word; return w && this.stage.ctx.def.words?.includes(w) ? w : null; }

  /** Leaf in the hand: empty tags stir. */
  beckon(on: boolean): void { if (!on || !this.usable) return; for (const t of this.tags) if (!t.current()) void t.sheet.push(0.22, 1.1); }

  // ───────────────────────────────────────── hanging

  async hang(t: Tag, item: string, s: Sheet): Promise<void> {
    const glyph = game.bag.glyph(item) || item;
    // A word she knows can't be a guess: it does its best to be what she called it, and comes back.
    if (!this.def.knownMayWait && game.lex.knows(glyph) && !t.right.includes(glyph)) {
      const j = typeof t.def.joke === 'function' ? t.def.joke() : t.def.joke, at = v3(j ? whereTo(j, tmp) : t.pos);
      if (this.def.known && (await safely(`${this.id} known`, () => this.def.known!(t.def.id, glyph))) === true) { /* it has answered */ } else if (game.gag) { void game.gag(glyph, { at, size: 0.8, ctx: this.stage.ctx }); await this.stage.ctx.wait(1.6); } else { await s.shudder(); }
      await this.stage.home(s);
      return;
    }
    const { out, from } = this.set.put(t.def.id, item);
    // A leaf hangs in one place at a time: where it was until now the tag is blank again, and one must SEE that (blind1 waited for ever for a set that only looked full).
    if (from) { const o = this.tag(from); o.dress(''); void o.sheet.push(0.6, 1.4); }
    if (out && out !== item) { const old = this.stage.sheets.add({ at: v3(s.pos), glyph: game.bag.glyph(out) || out, size: t.size }); void this.stage.home(old); }
    t.dress(glyph); s.free(); audio.sfx('hang'); void t.sheet.push(0.35); { const a = this.stage.ctx; a.app.touch.pop(t.pos, 0.9, a.cam); a.app.ripple(t.pos.x, t.pos.y, t.pos.z, 0.42); }
    game.lex.see(glyph, `${this.stage.place}:~tag`);
    this.stage.progress();
    this.round++; if (this.def.hung) void safely(`${this.id} hung`, () => this.def.hung!(t.def.id, glyph));
    const next = this.tags.find((x) => !x.current());
    if (next) {
      // Neither yes nor no: it hangs, a breath of wind goes on to the blank tags, all of them stir, and the first time somebody says why.
      void this.stage.wind.send(...this.onward(t, next)).then(() => { for (const x of this.tags) if (!x.current()) void x.sheet.push(x === next ? 0.6 : 0.35, 1.8); audio.sfx('flutter', { gain: 0.4 }); });
      if (this.tags.length > 1 && (this.def.judge ?? 'wind') === 'wind' && this.def.voice !== false) void this.stage.ctx.wait(0.7).then(() => { if (!this.set.done && !this.set.full) void game.tell('wind.wait'); });
      return;
    }
    if ((this.def.judge ?? 'wind') === 'wind') void this.test(0.8);
  }
  takeDown(t: Tag): void {
    const l = this.set.take(t.def.id); if (!l) return;
    this.round++;
    const s = this.stage.sheets.add({ at: v3(t.sheet.pos), glyph: game.bag.glyph(l) || l, size: t.size, cord: t.cord });
    t.dress(''); void this.stage.home(s); void t.sheet.push(0.3);
    this.stage.progress();
  }

  /** From where to where the wind goes on: to the next blank tag. In a close view that one is not in the picture, and of the line one saw nothing but its curl (blind1: "a thin empty circle"): there it blows across the view and out at the top. */
  private onward(t: Tag, next: Tag): [V3, V3] {
    if (!this.stage.looking) return [v3(t.pos), v3(next.pos)];
    const { cam } = this.stage.ctx, e = cam.cam.position, { fwd: F, right: R, up: U } = cam, side = (t.pos.x - e.x) * R.x + (t.pos.z - e.z) * R.z < 0 ? -1 : 1, at = (f: number, r: number, u: number): V3 => [e.x + F.x * f + R.x * r * side + U.x * u, e.y + F.y * f + U.y * u, e.z + F.z * f + R.z * r * side + U.z * u];
    return [at(3.6, 1.5, -0.35), at(12, -5.2, 2.7)];
  }
  /** All leaves let go and fly home: the tags are blank again. */
  clear(): void { for (const t of this.tags) if (t.current()) this.takeDown(t); }

  // ───────────────────────────────────────── judging

  /** The wind reads the whole set. Returns true when everything is right. */
  async test(wait = 0): Promise<boolean> {
    const { ctx, sheets } = this.stage, round = this.round;
    if (this.set.done || this.busy || !this.set.full) return false;
    if (wait) { this.still = true; await ctx.wait(wait); this.still = false; if (round !== this.round || this.busy || !this.set.full) return false; } // she changed her mind
    this.busy = true;
    game.ui.dismiss();
    audio.sfx('windtest');
    if ((this.def.judge ?? 'wind') === 'wind') {
      for (let i = 0; i + 1 < this.tags.length; i++) void this.stage.wind.send(v3(this.tags[i].pos), v3(this.tags[i + 1].pos), { seconds: 0.9, delay: i * 0.12, width: 4 });
      if (this.tags.length === 1) { const p = this.tags[0].pos; void this.stage.wind.send([p.x - 4, p.y + 1, p.z + 1], [p.x + 4, p.y + 0.6, p.z - 1], { seconds: 1, width: 4 }); }
      void ctx.tween(1.5, (k) => { sheets.gust = Math.sin(k * Math.PI) * 0.9; });
      for (const t of this.tags) void t.sheet.push(0.45, 1.5);
      await ctx.wait(1.05);
    }
    if (this.def.reads && !this.tags.every((t) => this.set.isRight(t.def.id)) && (await safely(`${this.id} reads`, () => this.def.reads!(this.texts(), this))) === true) { this.busy = false; return false; }
    const v = this.set.judge();
    store.save();
    if (v.right) { await this.award(); this.busy = false; return true; }
    audio.sfx('wrong');
    this.stage.fox.shrug(); this.stage.stir(false);
    for (const t of this.tags) fx?.puff([t.pos.x, t.pos.y - t.size * 0.3, t.pos.z], { size: t.size * 0.55, n: 5, quiet: true });
    await Promise.all(this.tags.map((t) => t.sheet.shudder(0.6)));
    if (this.def.wrong) void safely(`${this.id} wrong`, () => this.def.wrong!(v.misses, this.texts()));
    if (v.drop) {
      // Help from the third miss on: the first leaf that is wrong lets go.
      const t = this.tag(v.drop), l = this.set.take(v.drop);
      if (this.def.voice !== false) void game.tell('wind.point', { again: v.misses === 3 });
      if (l) { const s = this.stage.sheets.add({ at: v3(t.sheet.pos), glyph: game.bag.glyph(l) || l, size: t.size, cord: t.cord }), y = ctx.player.pos.y + 0.1; t.dress(''); await s.fly([s.pos.x + 0.3, y + t.size, s.pos.z + 0.35], 1.1, { lean: 1.1, up: 0.1 }); await ctx.wait(0.35); void this.stage.home(s); }
    } else if (this.def.voice !== false && v.misses <= 2) void game.tellOne('wind.no');
    this.busy = false;
    game.checkpoint();
    return false;
  }
  private async award(): Promise<void> {
    const c = this.stage.ctx;
    game.lex.confirm(this.confirms(), this.situation);
    audio.sfx('right'); this.stage.fox.cheer(); this.stage.stir(true);
    if (this.def.right) await safely(`${this.id} right`, () => this.def.right!(this));
    const left = this.tags.filter((t) => !t.given); // their labels must not lie on top of each other
    for (const t of left) { void this.give(t.def.id, { label: t === left[left.length - 1] ? 4 : 1.7 }); await c.wait(1.2); }
    audio.cue('solved');
    this.stage.progress();
    if (this.def.done) await safely(`${this.id} done`, () => this.def.done!());
    this.set.told(); store.save();
  }
  /** One word comes back: its thing floods with colour, the leaf takes the colour, the label shows, a note rises. Resolves when the flood has passed. */
  async give(id: string, o: { from?: V3; seconds?: number; reach?: number; /** Seconds the label stays. Default 4. */ label?: number; /** Where the label shows. Default: at the tag. */ at?: Where } = {}): Promise<void> {
    const t = this.tag(id), c = this.stage.ctx, g = t.right[0], w = this.channel(t);
    if (t.given) return;
    t.given = true;
    audio.cue('word');
    fx?.sparkle(v3(t.pos), { size: t.size * 1.4, quiet: true });
    void t.sheet.push(0.4); void t.sheet.tintTo(game.tint(g), 0.62);
    const page = game.lex.lookup(g);
    if (page?.meaning) game.ui.label({ at: o.at ?? { pos: t.pos }, ...(page.script === 'kanji' ? { kanji: g } : { kana: g }), meaning: page.meaning, seconds: o.label ?? 4 });
    const book = game.lex.pageOf(g); if (book) game.ui.wordConfirmed(book);
    if (t.def.leaves) void c.wait(6).then(() => t.sheet.growTo(0, 0.6)).then(() => { t.gone = true; });
    if (w) await c.name(w, o.from ?? t.def.from ?? v3(t.pos), { ...this.def.flood, ...(o.seconds ? { seconds: o.seconds } : {}), ...(o.reach ? { reach: o.reach } : {}) });
  }

  // ───────────────────────────────────────── for the fox

  open(): boolean { return this.usable; }
  private needy(): Tag | null { const id = this.set.firstOpen(); return id ? this.tag(id) : null; }
  look() { const t = this.needy(); return t ? { at: { pos: t.pos }, thing: t.def.thing } : null; }
  think() { const t = this.needy(); return t?.def.clue ? { a: t.def.clue.at, aName: t.def.clue.name, b: { pos: t.pos } as Where, bName: t.def.thing } : null; }
  sign(): string | null { return this.needy()?.right[0] ?? null; }
  async show(): Promise<void> {
    const t = this.needy(); if (!t) return;
    const leaf = t.right.find((g) => game.bag.has(g));
    if (leaf) await this.stage.bring(t, leaf);
  }
  readonly lines?: readonly (StrId | null)[];
  get about(): About | undefined { return this.def.about; }
  report(): unknown { return { id: this.def.id, done: this.set.done, busy: this.busy || this.still, open: this.usable, misses: this.set.save.misses, tries: this.set.save.tries, on: { ...this.set.save.on }, tags: this.def.tags.map((t) => ({ id: t.id, is: ([] as string[]).concat(t.is as string | string[]) })) }; }
}
