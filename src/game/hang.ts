/**
 * Hang a word: places in the world where a leaf is missing. The rules are in sets.ts; this is what she sees.
 *
 *   g.set({
 *     id: 'valley',
 *     tags: [
 *       { id: 'falls', is: '川', at: [2.75, 2.35, 1], thing: 'broken bridge', from: [3, 2, -12] },
 *       { id: 'tree', is: '木', at: [-5.6, 1.55, -2.7], thing: 'dead twig' },
 *       { id: 'me', is: '人', at: { pos: ctx.player.pos, lift: 0.95 }, thing: 'end of your scarf' },
 *     ],
 *     yes: (tag) => { if (tag === 'falls') void water.runs(); },             // this leaf is right: whatever the place does with it. Card and colour come by themselves
 *     no: (tag, sign) => { void heron.tuck(); },                             // this one is not it: the thing answers. return true = that was the joke, no other one on top
 *     right: async (s) => { … },                                             // the last one was right: the finale of the place
 *   });
 *
 * EVERY LEAF IS ANSWERED AT ONCE, a third of a second after it hangs. Right: it stays for good, gold runs round its edge, two warm notes, colour, the card with
 * its meaning. Wrong: the thing answers, the leaf shakes its head and flies back into her hand by itself. Never silence, never "neither yes nor no".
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
import { EMPTY, LEAF, type Sheet } from './sheets';
import { safely } from './safely';
import { crumb, joy } from './joy';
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
  /** The thing that has lost its word: when she asks the empty place, the picture goes there first. Default: joke, else the tag. */
  of?: Where;
  cord?: number;
  size?: number;
  stand?: V2;
  /** This place is there only while this is true: one new thing at a time. (A leaf that hangs there stays.) */
  when?: () => boolean;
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
  /** 'each' (default): every leaf is answered as soon as it hangs. 'hand': you call set.test() for the whole set, e.g. when she throws a switch. */
  judge?: 'each' | 'hand';
  /** This leaf is right and stays: whatever the place does with it. Card and colour come by themselves; call s.give(tag, …) at once if you want them otherwise. Nobody waits for you. */
  yes?: (tag: string, s: TagSet) => void | Promise<void>;
  /** This leaf is not it: what the thing says to that. Return true when that was the whole joke; otherwise a word she knows also does its best to be what she called it. The leaf comes home by itself. */
  no?: (tag: string, sign: string, s: TagSet) => boolean | void | Promise<boolean | void>;
  /** The last leaf was right: the finale. Call s.give(tag) for the word that is still missing (for one that is back already it does nothing); what you leave out follows by itself. */
  right?: (s: TagSet) => void | Promise<void>;
  /** After every word has been given back. */
  done?: () => void | Promise<void>;
  /** One harmless thing in the scenery reacts to every miss, the first, the second … (when there is no `no`, or for judge 'hand'). `texts` = what hangs there, in the order of the tags. */
  wrong?: (miss: number, texts: readonly string[]) => void | Promise<void>;
  /** A leaf has just been hung on this tag, right or wrong, before it is answered. */
  hung?: (tag: string, sign: string) => void | Promise<void>;
  /** Which signs may be hung here. Default: everything she has. */
  only?: readonly string[];
  /** What is confirmed instead of the single signs, when the set is done: ['火山'] for two leaves 火 + 山. */
  confirms?: readonly string[];
  /** For the puzzle ledger (docs/GATE.md §5). */
  about?: About;
  flood?: { seconds?: number; reach?: number };
}
const SIZE = 0.62, CORD = 0.3;
/** Seconds between a leaf that hangs and its answer: long enough to see it hang, too short to wonder. */
const BREATH = 0.28;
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
  /** Its leaf is being answered, or on its way home. */
  busy = false;
  constructor(readonly owner: TagSet, readonly def: TagDef, readonly index: number) {
    this.id = `tag:${owner.def.id}/${def.id}`; this.size = def.size ?? SIZE; this.r = Math.max(0.55, this.size * 0.6); this.cord = def.cord ?? CORD;
    if (def.stand) this.stand = def.stand;
    if (owner.def.only) this.only = owner.def.only;
    this.sheet = owner.stage.sheets.add({ at: v3(whereTo(def.at, tmp)), shape: EMPTY, size: this.size, cord: this.cord });
    if ('pos' in def.at) { this.sheet.follow = def.at; this.sheet.offset.set(def.at.offset?.[0] ?? 0, (def.at.lift ?? 0) + (def.at.offset?.[1] ?? 0), def.at.offset?.[2] ?? 0); }
    this.page = owner.stage.ctx.interact({ id: `read:${this.id}`, at: { pos: this.pos }, lift: 0, r: this.size * 0.7, remote: true, quiet: true, priority: -0.5, when: () => this.fits && this.given && !owner.busy && !this.gone, not: false, use: () => game.read(`read:${this.id}`) });
  }
  get right(): readonly string[] { return ([] as string[]).concat(this.def.is as string | string[]); }
  knot = (): V3 => v3(this.sheet.pos);
  /** Its leaf is right: nobody takes it down any more. */
  get fits(): boolean { return this.owner.done || (this.owner.each && this.owner.set.isRight(this.def.id)); }
  /** Not yet: its time has not come. */
  get early(): boolean { return !this.current() && !(this.def.when?.() ?? true); }
  active(): boolean { return this.owner.usable && !this.busy && !this.fits && !this.early && !this.owner.aside(this); }
  soon(): boolean { return this.busy && !this.fits && this.owner.usable; }
  get over(): boolean { return this.fits; }
  text(): string { const l = this.current(); return l ? game.bag.glyph(l) || l.replace(/^\*/, '') : ''; }
  current(): string | null { return this.owner.set.leafOn(this.def.id); }
  take(item: string, s: Sheet): Promise<void> { return this.owner.hang(this, item, s); }
  back(): void { this.owner.takeDown(this); }
  flutter(): void { void this.sheet.push(0.5, 1.2); }
  beckon(on: boolean): void { this.sheet.beckon(on && !this.current()); }
  preview(glyph: string): void { if (this.current()) return; this.dress(glyph); if (glyph) void this.sheet.push(0.18, 0.7); }
  needs(): readonly string[] { return this.right; }
  thing(): Where | undefined { const j = this.def.of ?? this.def.joke; return typeof j === 'function' ? j() : j; }
  /** For pointing at it once it is right: only its card, no gold line. */
  readonly page: Interactable;
  /** Show the leaf that hangs here, or the place where one is missing, without any fuss. */
  dress(glyph: string): void { this.sheet.gilt = 0; this.sheet.set({ glyph, shape: glyph ? LEAF : EMPTY }); this.page.def.sign = glyph; }
}

export class TagSet implements Puzzle {
  readonly tags: Tag[];
  readonly set: WordSet;
  /** The finale, or somebody reads the whole set. */
  busy = false;
  /** Every leaf is answered by itself. */
  readonly each: boolean;
  constructor(readonly stage: Stage, readonly def: SetDef) {
    this.each = (def.judge ?? 'each') === 'each';
    const key = `${stage.ctx.id}/${def.id}`, all = saves();
    all[key] ??= newSet();
    this.set = new WordSet(def.tags.map((t) => ({ id: t.id, is: ([] as string[]).concat(t.is as string | string[]) })), (l) => game.bag.glyph(l) || l, all[key], () => store.touch());
    this.set.each = this.each;
    this.tags = def.tags.map((t, i) => new Tag(this, t, i));
    for (const t of this.tags) stage.addTarget(t);
    stage.ctx.onUpdate(() => { const there = this.there; for (let i = 0; i < this.tags.length; i++) { const t = this.tags[i], on = there && !t.gone && !t.early && !this.aside(t); if (t.sheet.visible !== on) { t.sheet.grow = on ? 0.01 : 0; t.sheet.touch(); if (on) void t.sheet.growTo(1, 0.5); } if (on) stage.sheets.middle(t.sheet, t.pos); } });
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
  dressed(): void { for (const t of this.tags) { const g = t.text(); t.dress(g); if (t.fits && (this.set.done || this.set.hasGiven(t.def.id) || !this.set.complete)) { t.given = true; t.gone = this.set.done && !!t.def.leaves; t.sheet.gilt = 1; t.sheet.set({ color: game.tint(g), tint: 0.62 }); } } }
  /** … and words that were given back in colour. */
  opened(): void {
    const c = this.stage.ctx; this.dressed();
    for (const t of this.tags) {
      if (!t.given) continue;
      const w = this.channel(t); if (w && !c.named(w)) { store.set(`named.${c.id}.${w}`); c.reveal.set(c.ch(w), 1); }
      if (!this.set.done) { this.set.gave(t.def.id); if (!this.def.confirms) game.lex.confirm([t.right[0]], this.situation); }
    }
    if (this.set.done) { game.lex.confirm(this.confirms(), this.situation); return; }
    if (!this.each) return;
    // Closed while a wrong leaf hung there (or saved by a version that waited until all tags were full): it goes home now. Closed in the middle of the finale: once more, from its start.
    void c.opened.then(() => { this.clear(); if (this.set.complete) void c.wait(0.8).then(() => { if (this.set.complete && !this.set.done && !this.busy && !c.gone) void this.finale(); }); });
  }
  private get situation(): string { return `${this.stage.place}:${this.def.id}`; }
  private confirms(): string[] { return this.def.confirms ? [...this.def.confirms] : this.tags.map((t) => t.right[0]); }
  private channel(t: Tag): string | null { const w = t.def.word === undefined ? t.right[0] : t.def.word; return w && this.stage.ctx.def.words?.includes(w) ? w : null; }

  // ───────────────────────────────────────── hanging

  async hang(t: Tag, item: string, s: Sheet): Promise<void> {
    const glyph = game.bag.glyph(item) || item, { ctx } = this.stage, id = t.def.id;
    const { out, from } = this.set.put(id, item);
    // A leaf hangs in one place at a time: where it was until now the place is empty again, and one must SEE that (blind1 waited for ever for a set that only looked full).
    if (from) { const o = this.tag(from); o.dress(''); void o.sheet.push(0.6, 1.4); }
    if (out && out !== item) { const old = this.stage.sheets.add({ at: v3(s.pos), glyph: game.bag.glyph(out) || out, size: t.size }); void this.stage.home(old); }
    t.dress(glyph); s.free(); void t.sheet.push(0.35); void t.sheet.land(); ctx.app.touch.pop(t.pos, 0.9, ctx.cam); ctx.app.ripple(t.pos.x, t.pos.y, t.pos.z, 0.42);
    game.lex.see(glyph, `${this.stage.place}:~tag`);
    if (this.def.hung) void safely(`${this.id} hung`, () => this.def.hung!(id, glyph));
    if (!this.each) { audio.sfx('hang'); this.stage.progress(); return; }
    t.busy = true; game.ui.dismiss();
    const right = this.set.answer(id); // (known, and saved, before anybody sees it: she may close the game in this third of a second)
    await ctx.wait(BREATH); if (ctx.gone) return;
    if (right) this.lock(t); else await this.refuse(t, item, glyph);
    this.stage.progress();
  }
  /** It belongs here: it stays, gold runs once round its edge, its word comes back. */
  private lock(t: Tag): void {
    t.busy = false; void t.sheet.gild(); joy(this.stage, v3(t.pos), { size: t.size, color: game.tint(t.right[0]) }); { const of = this.tags.length, n = this.tags.filter((x) => x.fits).length, pan = this.stage.pan(v3(t.pos)); if (of > 1) audio.yes(n, of, { pan }); else audio.yes(0, 0, { pan }); } this.stage.fox.cheer();
    if (!this.set.complete && !this.def.confirms) game.lex.confirm([t.right[0]], this.situation); // before the place answers: its s.give() shows the card, and a card needs the meaning (I-4: 女 and 男 never got one)
    const own = this.def.yes; if (own) void safely(`${this.id} yes`, () => own(t.def.id, this));
    if (this.set.complete) { void this.finale(); return; }
    store.save();
    const view = this.stage.looking; if (view?.tag === t) this.stage.ctx.after(2.8, () => { if (this.stage.looking === view && !this.busy && !game.held()) void view.leave(); }); // she has seen it: back to the picture, and to what is next
    if (!t.given) void this.give(t.def.id);
  }
  /** Not this one. The thing answers, the leaf shakes its head and comes back into her hand by itself. */
  private async refuse(t: Tag, item: string, glyph: string): Promise<void> {
    const { ctx } = this.stage, j = typeof t.def.joke === 'function' ? t.def.joke() : t.def.joke, at = v3(j ? whereTo(j, tmp) : t.pos), texts = this.texts(), { no, wrong } = this.def;
    audio.sfx('no', { pan: this.stage.pan(v3(t.pos)) }); this.stage.met('wrong'); this.stage.fox.shrug(); crumb(this.stage, v3(t.pos), t.size);
    void (no ? safely(`${this.id} no`, () => no(t.def.id, glyph, this)) : wrong ? safely(`${this.id} wrong`, () => wrong(this.set.save.misses, texts)) : Promise.resolve(false)).then((own) => { if (own !== true && !ctx.gone && game.gag && game.lex.knows(glyph)) void game.gag(glyph, { at, size: 0.8, ctx }); });
    await t.sheet.shudder(0.55); if (ctx.gone) return;
    if (this.set.leafOn(t.def.id) === item) this.takeDown(t, true); // (its way home is part of the no)
    t.busy = false;
  }
  takeDown(t: Tag, quiet = false): void {
    const l = this.set.take(t.def.id); if (!l) return;
    const s = this.stage.sheets.add({ at: v3(t.sheet.pos), glyph: game.bag.glyph(l) || l, size: t.size, cord: t.cord });
    t.dress(''); void this.stage.home(s, quiet); void t.sheet.push(0.3);
    this.stage.progress();
  }
  /** All leaves that are not right let go and fly home. */
  clear(): void { for (const t of this.tags) if (t.current() && !t.fits) this.takeDown(t); }

  // ───────────────────────────────────────── the whole set

  /** For judge 'hand': somebody reads the whole set. Returns true when everything is right. */
  async test(): Promise<boolean> {
    if (this.set.done || this.busy || !this.set.full) return false;
    this.busy = true; game.ui.dismiss(); audio.sfx('windtest');
    const v = this.set.judge(); store.save();
    if (v.right) { await this.finale(); return true; }
    audio.sfx('no'); this.stage.fox.shrug(); this.stage.stir(false); const texts = this.texts();
    await Promise.all(this.tags.map((t) => t.sheet.shudder(0.6)));
    if (this.def.wrong) void safely(`${this.id} wrong`, () => this.def.wrong!(v.misses, texts));
    if (v.drop) this.takeDown(this.tag(v.drop)); // help from the third miss on: the first leaf that is wrong lets go
    this.busy = false; game.checkpoint();
    return false;
  }
  /** The last leaf was right. */
  private async finale(): Promise<void> {
    const c = this.stage.ctx; this.busy = true;
    game.lex.confirm(this.confirms(), this.situation); this.set.finish(); store.save();
    if (!this.each) audio.yes(this.tags.length, this.tags.length);
    this.stage.fox.cheer(); this.stage.stir(true);
    if (this.def.right) await safely(`${this.id} right`, () => this.def.right!(this));
    const left = this.tags.filter((t) => !t.given); // their labels must not lie on top of each other
    for (const t of left) { void this.give(t.def.id, { label: t === left[left.length - 1] ? 4 : 1.7 }); await c.wait(1.2); }
    if (this.tags.length > 1) audio.cue('solved');
    this.stage.progress();
    if (this.def.done) await safely(`${this.id} done`, () => this.def.done!());
    this.set.told(); store.save(); this.busy = false;
  }
  /** One word comes back: its thing floods with colour, the leaf takes the colour, the label shows, a note rises. Resolves when the flood has passed. */
  async give(id: string, o: { from?: V3; seconds?: number; reach?: number; /** Seconds the label stays. Default 4. */ label?: number; /** Where the label shows. Default: at the tag. */ at?: Where } = {}): Promise<void> {
    const t = this.tag(id), c = this.stage.ctx, g = t.right[0], w = this.channel(t);
    if (t.given) return;
    t.given = true; this.set.gave(id);
    audio.cue('word');
    fx?.sparkle(v3(t.pos), { size: t.size * 1.4, quiet: true });
    void t.sheet.push(0.4); void t.sheet.tintTo(game.tint(g), 0.62);
    const page = game.lex.lookup(g), it = whereTo(o.from ?? t.def.from ?? t.thing() ?? v3(t.pos), new Vector3());
    this.stage.subject = { x: it.x, y: it.y, z: it.z, k: Math.max(0.35, Math.min(1.2, it.distanceTo(t.pos) * 0.55)), until: c.time + 3.4 };
    if (page?.meaning) game.ui.label({ at: o.at ?? { pos: t.pos }, ...(page.script === 'kanji' ? { kanji: g } : { kana: g }), meaning: page.meaning, seconds: o.label ?? 4 });
    const book = game.lex.pageOf(g); if (book) game.ui.wordConfirmed(book);
    if (t.def.leaves) void c.wait(6).then(() => t.sheet.growTo(0, 0.6)).then(() => { t.gone = true; });
    // The colour sets out from the leaf itself, when that hangs beside its thing: one sees that the leaf has done it.
    const from = o.from ?? t.def.from ?? v3(t.pos), way = Math.hypot(from[0] - t.pos.x, from[1] - t.pos.y, from[2] - t.pos.z), near = !o.from && way < 4.5, reach = o.reach ?? this.def.flood?.reach;
    if (w) await c.name(w, near ? v3(t.pos) : from, { ...this.def.flood, ...(o.seconds ? { seconds: o.seconds } : {}), ...(reach ? { reach: reach + (near ? way : 0) } : {}) });
  }

  // ───────────────────────────────────────── for the fox

  open(): boolean { return this.usable && this.needy() !== null; }
  /** The next place that waits for its leaf, and whose time has come. */
  private needy(): Tag | null { for (const t of this.tags) if (!t.early && !this.set.isRight(t.def.id)) return t; return null; }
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
  report(): unknown { return { id: this.def.id, done: this.set.done, busy: this.busy || this.tags.some((t) => t.busy), open: this.usable, misses: this.set.save.misses, tries: this.set.save.tries, on: { ...this.set.save.on }, tags: this.def.tags.map((t) => ({ id: t.id, is: ([] as string[]).concat(t.is as string | string[]) })) }; }
}
