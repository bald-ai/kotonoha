/**
 * Game: the one object behind the puzzles. Knows what she carries and knows, where she is on the climb, and talks to the interface (ports.ts).
 * main.ts calls installGame(app) once. Scenes never use it directly: they get a Stage, see stage.ts.
 */
import { audio } from '../audio/index.ts';
import { LOOPS } from '../audio/names.ts';
import type { App } from '../core/app';
import { bus } from '../core/events';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { ink, tintOf } from '../ink/app';
import { fuse, joinKanji, kanji, newIn } from '../lang';
import type { SceneId } from '../lang/types';
import { Bag, type Item, type Rec } from './bag';
import { CLIMB, climbOf, forkId, forkOf, morningOf, nextPlace, onward, opensAct, passed, placeDef, placesAll, placeTitle, roadOf, type PlaceDef } from './climb';
import { inOrder, lookAt } from './old';
import { entry, entryOf, scriptOf, signsIn } from './dict';
import { Diary } from './diary';
import { Lexicon } from './lexicon';
import { ALBUM } from './album';
import { NullUi, type AlbumPage, type BookPlace, type GamePort, type GoalMore, type JoinAnswer, type LeafView, type MapPlace, type MapView, type OldClimb, type SignView, type UiPort } from './ports';
import { hasStr, str, strs, type StrId } from './strings';
import { installAsleep, type Asleep } from './asleep';
import { FoxMind } from './fox';
import { installGreetings } from './greet';
import { installSteps } from './steps';
import { installTouch } from './touch';
import { stageOf, type Stage } from './stage';

/** What happens when she calls a thing something it is not: a two-second joke (docs/acts/act1.md §0.7). The effects are plugged in with game.gag = … */
export type Gag = (sign: string, on: { readonly at: readonly [number, number, number]; readonly size: number; readonly ctx: SceneCtx }) => Promise<void> | void;
/** Something happens wherever she is when she joins two signs that nobody asked for (§0.6). */
export type Extra = (sign: string, ctx: SceneCtx) => Promise<void> | void;

/** Where she stood when she went off to see another place, and the things that stay there. */
interface Back { scene: string; at: boolean; x: number; y: number; z: number; yaw: number; things?: readonly Rec[] }
interface Here {
  v: number; /** Last checkpoint; at = false: at the entrance. */ scene: string; at: boolean; x: number; y: number; z: number; yaw: number; been: string[]; /** She has read the letter. */ done: boolean; /** … in an earlier climb. */ before: boolean;
  /** She is only visiting: here her climb goes on. null = she is where her climb is. */ back: Back | null;
  /** Places she has left at their end. Climbs from before the detours have none: what lies behind her on the road is over, too. */ over: string[];
}
const here0 = (): Here => ({ v: 2, scene: '', at: false, x: 0, y: 0, z: 0, yaw: 0, been: [], done: false, before: false, back: null, over: [] });
/** What stays when she starts again. */
const KEEP = ['settings', 'gift', 'post'];

const nothing = (): object => ({});
export class Game implements GamePort {
  ui: UiPort = new NullUi();
  readonly lex: Lexicon;
  readonly bag: Bag;
  /** Time, tries and help at every puzzle. */
  readonly diary = new Diary(store);
  readonly foxMind = new FoxMind();
  /** Her wishes from the settings page (main.ts keeps them in step with src/ui/settings.ts). */
  readonly prefs: { help: 1 | 2 | 3; brush: 'guided' | 'free' | 'skip' } = { help: 2, brush: 'guided' };
  gag: Gag | null = null;
  extra: Extra | null = null;
  private hand: string | null = null;
  private goalText: string | null = null; private goalMore: GoalMore = {};
  private dirty = false;
  /** She was put back at her last checkpoint. */
  private returned = false;

  /** What is asleep answers (asleep.ts). For tools/silent.mjs, and for remarks of a place. */
  readonly asleep: Asleep;
  constructor(readonly app: App) {
    app.addCompanion(this.foxMind.body);
    installSteps(app, () => this.stage); installGreetings(app); installTouch(app); this.asleep = installAsleep(app, this);
    app.onClick = (i, x, y) => this.stage?.click(i, x, y) ?? false;
    // After a reload, or behind the cover, she stands where she stood. Another entrance asked for by name wins.
    app.where = (id, spawn) => { const h = this.here; this.returned = h.at && h.scene === id && (!spawn || spawn === store.spawn); return this.returned ? h : null; };
    const changed = () => { this.dirty = true; };
    this.lex = new Lexicon(store, changed); this.lex.around = (sign) => this.stage?.offered(sign) ?? [];
    this.bag = new Bag(store, changed);
    audio.agrees = () => { if (app.lens.on) app.cam.breathe(1); }; // (every yes of the game, whoever says it: the picture breathes in by two per cent)
    // Many small changes in one frame are one message.
    app.late.push(() => { if (this.dirty) { this.dirty = false; bus.emit('book:changed'); } });
    // While she pulls a leaf with the button (or the finger) down, the picture stands still.
    app.late.push(() => { const l = app.lens; l.grip = this.dragged !== null || (this.hand !== null && app.input.down); if (l.grip) l.still = Math.max(l.still, 0.5); });
    bus.on('scene:enter', (e) => this.entered(e.id, e.from));
    bus.on('scene:backdrop', (e) => audio.soon(this.tune(e.id)));
    bus.on('scene:leave', (e) => { audio.soon(this.tune(e.to)); this.hold(null); this.means = null; this.setGoal(null); /* the next place has its own; the pause page said 'Find a way across.' in the theatre */ this.ui.dismiss(); this.ui.nudge(null); this.ui.hover(null); this.ui.strip(null); this.outs.length = 0; this.ui.wayOut(false); this.diary.close(); for (const n of LOOPS) audio.loop(n, 0); /* rivers and crickets stay where they are; the next place asks for its own */ if (this.place) { const left = this.bag.leave(this.place.place), b = this.here.back; if (b?.scene === e.id && left.length) b.things = left; } });
    bus.on('word:named', (e) => { this.layers(); this.stage?.signs.fill(e.word); });
    // What she has just used keeps its card away, so that she sees what happens there, until she points at it anew.
    bus.on('use:start', (e) => { if (this.app.ctx?.items.get(e.id)?.def.quiet) return; this.quiet(e.id); });
    bus.on('hover', (e) => {
      if (e.id === null && this.reading) return;
      // With keys or a finger the thing next to her is meant, and that flickers between neighbours: what she has used stays quiet until she has been away from it for a while.
      if (app.input.byKeys || app.input.touch) { if (e.id !== this.used) { if (this.awayAt < 0) this.awayAt = app.time; } else { if (this.awayAt >= 0 && app.time - this.awayAt > 4) this.used = null; this.awayAt = -1; } }
      else if (e.id !== null ? e.id !== this.used : !app.input.locked) this.used = null;
      this.reading = 0; const n = ++this.shows; this.hovered(e.id === this.used ? null : e.id);
      if (e.id !== null && app.input.touch) void app.script.wait(4.5).then(() => { if (this.shows === n && !this.reading) this.ui.hover(null); }); // nobody pointed at it: it has been read, the picture is hers again
    });
    // Closing the page, or looking at something else: she will stand exactly here when she comes back.
    const leave = () => { if (app.ctx && this.here.scene === app.ctx.id) { this.checkpoint(); store.save(); } };
    bus.on('pause', leave); if (typeof window !== 'undefined') window.addEventListener('pagehide', leave);
    bus.on('action', (e) => { if (e.name === 'hint') this.askHelp(); });
  }
  attach(ui: UiPort): void {
    this.ui = ui; const say = ui.narrate.bind(ui), hint = ui.hint.bind(ui), speak = ui.say.bind(ui), card = ui.card.bind(ui), app = this.app; this.quietly = say;
    ui.say = (a, l) => { app.beat(); return speak(a, l); }; ui.card = (c) => { app.beat(); return card(c); }; // (something to read: a film that she has hurried on goes at its own pace again)
    ui.narrate = (t, o) => { app.beat(); this.lines++; const end = (): void => { this.lines--; }; const p = say(t, o); p.then(end, end); return p; };
    ui.hint = (t, s, at, aim) => { this.hinted = this.app.time + 6; hint(t, s, at, aim); };
  }
  private quietly: UiPort['narrate'] = () => Promise.resolve();
  private lines = 0; private hinted = -9;
  /** Somebody is telling her something just now: a line of the story, or a hint of the fox. */
  get telling(): boolean { return this.lines > 0 || this.app.time < this.hinted; }
  /** A remark beside the story, the answer to a click (asleep.ts): it waits for nobody and gives way to every other line. */
  aside(text: string): void { void this.quietly(text); }
  /** The puzzles of the place on stage; null in places that never asked for a stage. */
  get stage(): Stage | null { return stageOf(this.app.ctx); }
  /** The fox, told which place it is in. The first call in a place decides whether it walks with her. */
  foxFor(s: Stage): FoxMind {
    const f = this.foxMind;
    if (f.ctx !== s.ctx && this.app.ctx === s.ctx) { f.ctx = s.ctx; const how = s.o.fox ?? 'with'; if (how === 'with') f.follow(); else if (how === 'bag') f.bag(); else f.hide(); }
    return f;
  }

  // ───────────────────────────────────────── where she is

  get have(): readonly string[] { return this.app.sceneIds; }
  /** Row of the climb table for the scene on stage. Test scenes have none. */
  get place(): PlaceDef | null { return this.app.ctx ? (placeDef(this.app.ctx.id) ?? null) : null; }
  /** The music of a place; a fork still has the one of the place behind her. */
  private tune(id: string): PlaceDef['music'] | undefined { return placeDef(forkOf(id)?.after ?? id)?.music; }
  /** Place id for situations: 'a1.trailhead', or the scene's own id in test scenes. What she sees at a fork belongs to the place she comes from. */
  placeId(ctx: SceneCtx): SceneId { return (placeDef(forkOf(ctx.id)?.after ?? ctx.id)?.place ?? ctx.id) as SceneId; }
  private get here(): Here { return store.section('here', here0); }

  private entered(id: string, from: string | null): void {
    const p = placeDef(id), h = this.here, ctx = this.app.ctx, her = this.app.player;
    if (ctx && !this.stage) this.foxMind.hide();
    // The checkpoint was out of reach while start() had not opened its bridges yet, and the scene has not put her anywhere itself: try again.
    if (ctx && this.returned && her.pos.distanceTo(this.app.door) < 0.01 && Math.hypot(her.pos.x - h.x, her.pos.z - h.z) > 0.5) {
      const v = her.pos.clone().set(h.x, h.y, h.z);
      if (ctx.nav.snap(v)) { her.place([v.x, v.y, v.z], h.yaw); this.app.cam.cut('main'); }
    }
    this.returned = false; h.scene = id; if (h.back?.scene === id) h.back = null; // (by whatever way: she is where her climb is)
    this.stage?.open();
    if (forkOf(id)) { audio.scene(this.tune(id) ?? null); this.checkpoint(); return; }
    if (!p) return;
    if (!h.been.includes(id)) h.been.push(id);
    audio.scene(p.music); this.layers();
    this.checkpoint();
    if (this.stage?.o.card === 'later') return;
    void this.card(from);
  }
  /** Title of an act, or the small name of a place. `only`: one of the two. (I-1 shows only its own name: she arrives in the white. The title of the act then stands before the next place.) */
  async card(from: string | null = null, only?: 'act' | 'scene'): Promise<void> {
    const p = this.place; if (!p) return;
    let act = false;                                                     // one title, never two in a row
    if (only !== 'scene' && !store.is(`card.act${p.act}`) && (opensAct(p, from ? (placeDef(from) ?? null) : null) || p.act > 0) && hasStr(`act${p.act}.name`)) { act = true; store.set(`card.act${p.act}`); audio.cue('act'); this.titled = true; this.ui.hover(null); await this.ui.card({ kind: 'act', act: p.act, title: str(`act${p.act}.name` as StrId), line: str(`act${p.act}.line` as StrId) }); this.titled = false; }
    if (!act && !p.secret && only !== 'act') await this.ui.card({ kind: 'scene', act: p.act, sign: p.sign, title: placeTitle(p) });
  }
  private layers(): void { const c = this.app.ctx; if (c && c.def.words?.length) audio.layers(c.namedCount, c.def.words.length); }
  /** Something meaningful changed: remember it, and where she stands. */
  checkpoint(): void {
    const c = this.app.ctx, h = this.here, p = this.app.player;
    if (c) { h.scene = c.id; h.at = true; h.x = Math.round(p.pos.x * 100) / 100; h.y = Math.round(p.pos.y * 100) / 100; h.z = Math.round(p.pos.z * 100) / 100; h.yaw = Math.round(p.yaw * 100) / 100; }
    store.touch();
  }
  /** She is only visiting: this place is behind her, her climb waits somewhere else. */
  get visiting(): boolean { return this.here.back !== null; }
  /** The place is over: back to where she was if she only came to see it, else on to the next place that exists, or to the fork in front of it. At the end of what is built: a closing card. */
  async next(spawn?: string): Promise<void> {
    const c = this.app.ctx, h = this.here; if (!c) return;
    if (placeDef(c.id) && !h.over.includes(c.id)) { h.over.push(c.id); store.touch(); }
    if (h.back) { await this.goBack(); return; }
    const n = onward(c.id, this.have, h.been);
    if (n) { h.at = false; await this.app.go(n, spawn); return; }
    if (await this.homeAgain(c.id)) return;
    if (placeDef(c.id)?.secret) this.here.done = true;
    store.touch(); store.save();
    // A part of the game for testing (tools/release.mjs) brings its own closing card.
    const part = typeof __RELEASE__ === 'undefined' ? null : __RELEASE__;
    const go = await this.ui.card({ kind: 'end', title: part?.title ?? str('cover.title'), line: part?.line ?? str('part.end'), ...(part ? { small: part.small } : {}), options: [{ id: 'cover', text: str('pause.cover') }, { id: 'postcard', text: str('post.title'), page: 'postcard' }] });
    if (go === 'cover') bus.emit('cover:wanted');
  }

  /** At a fork: this way. */
  async take(way: 'road' | 'detour'): Promise<void> {
    const c = this.app.ctx, d = c && forkOf(c.id); if (!d) return;
    const to = way === 'detour' && this.have.includes(d.id) ? d.id : nextPlace(d.id, this.have)?.id; if (to) { this.here.at = false; await this.app.go(to); }
  }
  /** The breakfast on the morning after, opened from the cover of the window or when she closed the game up there. null: the climb is not over, or it is not in this file. */
  get morning(): string | null { return this.here.done ? morningOf(this.have) : null; }
  /** She is up there now, also when the game has just been opened again. */
  get upThere(): boolean { return this.morning !== null && this.here.scene === this.morning; }
  /** The morning after ends at her window. (With a visit goBack() does that; this is for a page that was opened right there.) */
  private async homeAgain(id: string): Promise<boolean> { if (id !== morningOf(this.have) || !this.have.includes('a4s4-home')) return false; this.here.at = false; await this.app.go('a4s4-home'); return true; }

  /** Out of a detour by the way she came: to its fork, or to where she was before she walked here from the map. */
  async turnBack(): Promise<void> {
    const c = this.app.ctx, d = c && placeDef(c.id); if (!d?.after) return;
    if (this.here.back) { await this.goBack(); return; }
    if (await this.homeAgain(d.id)) return;
    const f = forkId(d.id), to = this.have.includes(f) ? f : nextPlace(d.id, this.have)?.id; if (to) { this.here.at = false; await this.app.go(to); }
  }

  /**
   * A place opened straight from the address (#scene=a1s3, tests, pictures) starts as if she had walked there: she carries and knows the core signs of
   * every place before it that exists or not. #bare switches it off. Does nothing when there is a save. Detours don't count: nothing depends on them.
   */
  prepare(id: string): void {
    const road = roadOf(id), i = CLIMB.findIndex((p) => p.id === road) + (road === id ? 0 : 1); // a detour, a fork: she has the place before it, too
    if (i <= 0 || this.here.been.length || this.app.params.has('bare')) return;
    // The spine always counts, even when a place is not built yet; the other places only when they are there (some words move to another place then).
    const way = CLIMB.filter((p) => p.spine || this.have.includes(p.id)), places = way.map((p) => p.place);
    for (const p of way) {
      if (CLIMB.indexOf(p) >= i) break;
      const n = newIn(p.place, places), signs = n.kanji.filter((c) => kanji(c)?.tier === 'core');
      for (const c of signs) { this.lex.see(c, `${p.place}:a`); this.lex.see(c, `${p.place}:b`); this.bag.add(c, p.place); this.bag.look(c); }
      this.lex.confirm(signs, `${p.place}:earlier`);
      this.lex.confirm(n.signs, `${p.place}:earlier`);
      for (const w of n.words) if (w.tier === 'core' && w.id !== 'tegami' && w.id !== 'daisuki') this.lex.tell(w.id, `${p.place}:earlier`);
    }
    if (i > CLIMB.findIndex((p) => p.id === 'a1s3')) this.openJoining();
  }

  // ───────────────────────────────────────── the voice

  private told: Promise<void> = Promise.resolve();
  /** A line of the narrator, by id. Once per climb, one after another. Returns when it has gone. */
  tell(id: StrId, o: { vars?: Record<string, string>; again?: boolean; hold?: number; /** at the upper edge, because what she needs lies below */ high?: boolean; /** not in the middle of a film: then it stays unsaid, and may be said another time */ loose?: boolean } = {}): Promise<void> {
    const flag = `told.${id}`;
    if (!o.again && store.is(flag)) return Promise.resolve();
    if (o.loose && this.ui.moment) return this.ui.moment().then(() => { if (!o.again && store.is(flag)) return; store.set(flag); return (this.told = this.told.then(() => this.ui.narrate(str(id, o.vars), { hold: o.hold, high: o.high }))); }); // (a remark of the game itself: in a quiet moment)
    store.set(flag);
    return (this.told = this.told.then(() => { if (o.loose && this.app.input.holds('cutscene')) { store.set(flag, false); return; } return this.ui.narrate(str(id, o.vars), { hold: o.hold, high: o.high }); }));
  }
  /** One of several lines that mean the same, a different one each time. */
  tellOne(prefix: string): Promise<void> { const l = strs(prefix), n = store.add(`n.${prefix}`) - 1; return (this.told = this.told.then(() => this.ui.narrate(l[n % l.length]))); }

  // ───────────────────────────────────────── GamePort: carrying

  private onNow = (id: string): string | undefined => this.stage?.spotOf(id) ?? undefined;
  private knownNow = (glyph: string): boolean => this.lex.knows(glyph);
  /** What has been in front of her in this place lies on top of the bag, and then what she found last: with forty leaves nobody turns five pages for a tree that hangs right there. */
  leaves(o: { only?: readonly string[]; at?: string } = {}): LeafView[] {
    const c = this.app.ctx, p = c ? this.placeId(c) : 'prologue', v = this.bag.view(p, this.onNow, this.knownNow, o); if (v.length < 9) return v;
    const top = (l: LeafView): boolean => !!l.here || (l.glyph !== '' && [...l.glyph].every((s) => this.lex.metIn(s, p))); return [...v.filter(top), ...v.filter((l) => !top(l)).reverse()];
  }
  /** She gets something. A leaf counts as met, but it is no clue. */
  gain(item: string | Item, from?: { readonly at?: readonly [number, number, number]; /** somebody puts it into her bag while she walks on: no large leaf, no fanfare, only the mark on the bag */ readonly quiet?: boolean }): boolean {
    const c = this.app.ctx, place = c ? this.placeId(c) : 'prologue';
    if (!this.bag.add(item, place)) return false;
    const it: Item = typeof item === 'string' ? { id: item, glyph: item } : item;
    if (it.glyph) this.lex.see(it.glyph, `${place}:~leaf`);
    const v = this.leaves().find((l) => l.id === it.id);
    if (!from?.quiet) { if (v) this.ui.leafGained(v, from?.at); audio.cue('found'); } this.checkpoint();
    return true;
  }
  hold(id: string | null): void {
    if (id !== null && !this.bag.has(id)) id = null;
    if (this.hand === id) return;
    this.hand = id;
    this.app.lens.still = 0; this.app.lens.takes = false;
    if (id) { this.bag.look(id); audio.sfx('lift'); }
    this.stage?.lifted(this.aloft); this.stage?.handChanged(id);
    bus.emit('hand:changed', { id });
  }
  held(): string | null { return this.hand; }
  taker(x: number, y: number): unknown { return this.stage?.targetAt(x, y) ?? null; }
  /** The leaf she drags over the picture. */
  private dragged: string | null = null;
  /** The leaf that is over the picture: in her hand, or dragged. */
  get aloft(): string | null { return this.dragged ?? this.hand; }
  drags(id: string | null): void { if (this.dragged === id) return; this.dragged = id; if (id) audio.sfx('lift'); this.stage?.lifted(this.aloft); }
  /** What lies visibly in her hand has been seen: there is no mark for "new" on it (nobody shall play by the dot). */
  lying(): LeafView[] { const l = this.stage?.lying() ?? []; for (const v of l) if (v.isNew) this.bag.look(v.id); return l.map((v) => (v.isNew ? { ...v, isNew: false } : v)); }
  joins(ids: readonly string[]): boolean { const parts = ids.map((i) => this.bag.glyph(i) || i); return this.canJoin() && !!(fuse(parts) ?? joinKanji(parts)); }
  over(x: number, y: number): string | null { const t = this.stage?.targetAt(x, y); return t ? (t.name ?? '') : null; }
  /** The last leaf that was dropped was only played with: the bag stays open for the next one. */
  played = false;
  private readonly aimAt = { x: 0, y: 0, snapped: false };
  private aiming = false;
  /** What would take the leaf that is over the picture right now. */
  aimed: unknown = null;
  aim(x: number, y: number): { readonly x: number; readonly y: number; readonly snapped: boolean } | null {
    const a = this.app, s = this.stage, t = s && x >= 0 ? s.targetAt(x, y, this.aloft) : null, i = t ? s!.ctx.items.get(t.id) : undefined; this.aimed = t; a.lens.takes = !!t; if (s) this.aimAt.snapped = s.snap(t, this.aloft);
    if (x >= 0) a.lens.still = 2;
    if (i) { a.touch.hover(i, a.cam); this.aiming = true; } else if (this.aiming) { this.aiming = false; a.touch.hover(a.hover, a.cam); }
    if (s && !t && x >= 0) s.prick(x, y);
    return t && a.cam.project(t.pos.x, t.pos.y, t.pos.z, this.aimAt) ? this.aimAt : null;
  }
  drop(id: string, x: number, y: number): boolean {
    this.app.lens.still = 0; this.app.lens.grip = this.app.lens.takes = false;
    const s = this.stage, t = s?.targetAt(x, y, id) ?? s?.onThing(x, y, id); this.played = false;
    if (s && !t && this.bag.has(id) && s.answers(id, x, y)) return true; // it has answered in its own way, and the leaf is back in the bag
    if (s && !t && this.bag.has(id) && s.call(id, this.app.ctx?.items.pick(x, y, this.app.cam, this.app.input.touch) ?? null, x, y)) { this.played = true; return true; } // no puzzle there: any word works on any thing all the same, for three seconds
    if (!s || !t || !this.bag.has(id)) return false;
    this.hold(null); void s.bring(t, id, 0);
    return true;
  }
  canJoin(): boolean { return store.is('join.open'); }
  /** From now on she can join signs in the hand (1-3). */
  openJoining(): void { store.set('join.open'); }
  join(ids: readonly string[]): JoinAnswer {
    const c = this.app.ctx, parts = ids.map((i) => this.bag.glyph(i) || i), f = fuse(parts), word = f ? undefined : joinKanji(parts), char = f?.result ?? word?.kanji;
    if (!char || !c) {
      this.stage?.fox.shrug();
      if (parts.length === 2 && parts.includes('手') && parts.includes('紙')) { audio.sfx('leaf'); return { reason: str('fox.between') }; } // the one pair of which nobody says that it does not fit (docs/STORY.md §1.4)
      audio.sfx('wrong'); return { reason: strs('fuse.no')[store.add('n.fuse.no') % strs('fuse.no').length] };
    }
    const situation = `${this.placeId(c)}:joined`, fresh = !this.lex.knows(char);
    for (const p of parts) this.lex.see(p, situation);
    this.lex.made(char, parts, situation);
    this.bag.add(char, this.placeId(c));
    // What two known signs make is plain to see: joining confirms it, unless a tag here still asks for it.
    if (fresh && !this.stage?.asksFor(char)) { for (const w of this.lex.confirm([char], situation)) this.ui.wordConfirmed(w); }
    audio.sfx('fuse', { delay: 0.55 }); // the wood closes when the two leaves touch in the hand (ui/hand.ts: 0.45 s until they move, 0.52 s until they meet)
    const asked = this.stage?.joined(char, parts) ?? false;
    if (!asked && fresh) { audio.cue('secret'); void this.extra?.(char, c); void this.tell('fuse.extra'); }
    this.stage?.progress(); this.checkpoint();
    const v = this.lex.lookup(char);
    return { char, ...(v?.meaning ? { meaning: v.meaning } : {}) };
  }

  // ───────────────────────────────────────── GamePort: knowing

  /** What a sign means in this place, where that is not the first thing it means: where one counts, 本 is "long things" and no root. Set by the place, forgotten when she leaves it. */
  means: Readonly<Record<string, string>> | null = null;
  lookup(text: string): SignView | null { const v = this.lex.lookup(text), m = v?.meaning ? this.means?.[text] : undefined; return v && m ? { ...v, meaning: m } : v; }
  setGuess(key: string, text: string): void { this.lex.guess(key, text); }
  kana() { return this.lex.kana(); }
  private get visited(): { place: SceneId; title: string; act: number; id: string }[] { const h = this.here; return placesAll(this.have).filter((p) => h.before || (h.been.includes(p.id) && (!p.secret || h.done))).map((p) => ({ id: p.id, place: p.place, title: placeTitle(p), act: p.act })); }
  book(): BookPlace[] {
    const l = this.visited.map(({ place, title, act }) => ({ place, title, act })), c = this.app.ctx;
    if (c && !placeDef(c.id) && !forkOf(c.id)) l.push({ place: this.placeId(c), title: c.def.title ?? c.id, act: 1 });
    return this.lex.book(l);
  }
  /** Small prints in the notebook. A caption is a text, or the name of a pair of lines: 'nagi' says pic.nagi.a, and pic.nagi.b once she knows what Tegami is. */
  pictures() {
    const told = !this.lex.isSecret('tegami');
    return this.prints.map(({ id, text }) => { const a = `pic.${text}.a`, b = `pic.${text}.b`; return !hasStr(a) ? { id, caption: text } : told && hasStr(b) ? { id, caption: str(b), was: str(a) } : { id, caption: str(a) }; });
  }
  album(): AlbumPage[] {
    const all = this.pictures(), been = new Set(this.visited.map((v) => v.id)), out: AlbumPage[] = [];
    for (const p of climbOf(this.have)) {
      const mine = all.filter((x) => x.id.startsWith(`${p.id}.`)).map((x) => ({ ...x, taken: true })), want = ALBUM[p.id] ?? []; if (!mine.length && !(want.length && been.has(p.id))) continue;
      const pics = [...want.map((n) => { const q = `pic.${n}.q`; return mine.find((x) => x.id === `${p.id}.${n}`) ?? { id: `${p.id}.${n}`, caption: hasStr(q) ? str(q) : '', taken: false }; }), ...mine.filter((x) => !want.includes(x.id.slice(p.id.length + 1)))];
      out.push({ id: p.id, place: p.place, title: placeTitle(p), act: p.act, here: this.app.ctx?.id === p.id, pics });
    }
    return out;
  }
  private get prints(): { id: string; text: string }[] { return store.section('prints', () => ({ list: [] as { id: string; text: string }[] })).list; }
  /** Keep the picture that is on the screen now. Once per id. take = false: only the caption, the picture was taken before. */
  keep(id: string, text: string, take = true, near?: { x: number; y: number; r: number }): void {
    if (this.prints.some((p) => p.id === id)) return;
    this.prints.push({ id, text }); store.touch(); bus.emit('book:changed'); if (take) bus.emit('picture', { id, ...(near ? { near } : {}) });
  }
  envelope(): string { return String(store.get('envelope') ?? ''); }
  goal(): string | null { return this.goalText; }
  how(): string | null { const h = this.stage?.how; return h && h.id !== 'nud.stuck' ? (this.app.input.touch && h.touch) || h.text : null; }
  setGoal(text: string | null, o: GoalMore = {}): void { const m = this.goalMore; if (text === this.goalText && (o.of ?? 0) === (m.of ?? 0) && (o.done ?? 0) === (m.done ?? 0)) return; this.goalText = text; this.goalMore = o; this.ui.goal(text, o); }
  said() { return this.stage?.saidHere ?? []; }

  // ───────────────────────────────────────── GamePort: help and the climb

  help() { return this.stage?.helpNow ?? null; }
  askHelp(): void { this.stage?.askHelp(); }
  seek(how = false): void { this.stage?.seek(how); }
  /** Close views, the last one on top. */
  private readonly outs: (() => void)[] = [];
  /** A close view begins (a looking stone, a pool). Esc (back) and the mark at the upper edge (out) lead out of it: they call `leave`. Returns what to call when it is over. */
  closeUp(leave: () => void): () => void {
    this.outs.push(leave); this.ui.wayOut(true);
    return () => { const i = this.outs.indexOf(leave); if (i >= 0) { this.outs.splice(i, 1); this.ui.wayOut(this.outs.length > 0); } };
  }
  back(): boolean { if (this.hand) { this.hold(null); return true; } const f = this.outs[this.outs.length - 1]; if (!f) return false; f(); return true; }
  out(): void { this.outs[this.outs.length - 1]?.(); }
  /** Where on the road she is (ui/road.ts). A long way round, a fork, a visit: the place of the road it belongs to. */
  way(to?: string): { at: number; of: number; fresh: boolean } {
    const h = this.here, road = climbOf(this.have).filter((p) => p.act > 0), id = to ?? this.app.ctx?.id ?? h.scene, on = roadOf(id.startsWith('a4s4') || id === this.morning ? 'a4s4' : id), at = road.findIndex((p) => p.id === on) + 1;
    return { at, of: road.length, fresh: to !== undefined && at > 0 && on === to && !h.been.includes(to) && !h.back && !h.before };
  }
  climb(): 'new' | 'going' | 'done' { return this.here.done ? 'done' : this.here.been.length ? 'going' : 'new'; }
  places() { return this.visited.map(({ id, title, act }) => ({ id, title, act })); }
  /** The place where her climb is now: the last checkpoint, or the very first page. A climb that stopped in a detour or at a fork which is not in this file goes on with the next place of the road. */
  get where(): string {
    const h = this.here.scene, first = climbOf(this.have)[0]?.id ?? this.have[0]; if (!h || this.have.includes(h)) return h || first;
    return roadOf(h) !== h ? (nextPlace(h, this.have)?.id ?? first) : first;
  }
  /** Another climb was loaded: go to where it stopped. fresh = from the first page, with an empty bag; settings and the giver's words stay. */
  async begin(fresh = false): Promise<void> {
    const a = this.app;
    if (fresh) {
      const before = this.here.done || this.here.before, keep = [...KEEP, ...(before ? ['prints'] : [])].map((n) => [n, store.section(n, nothing)] as const); // who walks up again takes the album along: there are corners left in it
      if (this.climb() === 'going') store.putAside(); // she begins again in the middle: nothing is lost, it lies under "I have climbed before"
      store.reset();
      for (const [n, v] of keep) Object.assign(store.section(n, nothing), v);
      this.here.before = before; bus.emit('book:changed');
    }
    // Through the cover picture, because the first scene begins with it. Built anew even if she is there already: it is another story now.
    await a.go(this.where, undefined, { backdrop: true });
    a.begin();
  }
  oldClimbs(): readonly OldClimb[] { return inOrder(store.others().map((d) => lookAt(d.save, d)).filter((c): c is OldClimb => !!c)); }
  readClimb(text: string): OldClimb | null { const s = store.read(text); return s && lookAt(s); }
  async load(c: OldClimb): Promise<void> {
    if (!store.take(c.save, c.key)) return; bus.emit('climb:loaded'); bus.emit('book:changed');
    if (this.climb() === 'done') bus.emit('cover:wanted'); else await this.begin(); // after the end the cover with the window is where she lives
  }
  /**
   * She walks to a place she has been to, or to a detour she has passed, and can go back to where she stood: with its own way out, with "Back to where you
   * were" on the mountain page, and after a reload as well. From one visit to the next the way back stays the same.
   */
  async visit(id: string): Promise<void> {
    const a = this.app, h = this.here, c = a.ctx; if (!this.have.includes(id)) return;
    if (h.back?.scene === id) { await this.goBack(); return; }
    await c?.opened; if (a.ctx !== c) return; // (while the ink is still opening nothing can follow it)
    if (c?.id === id) { a.begin(); return; } // from the cover: the place behind it
    if (!h.back && c) { if (h.scene === c.id && !a.input.holds('title')) this.checkpoint(); const mine = h.scene === c.id; h.back = { scene: c.id, at: mine && h.at, x: h.x, y: h.y, z: h.z, yaw: h.yaw }; }
    h.at = false; store.touch(); this.returned = false; a.player.visible = true; // (from the window: it hides her, and where she stood there is no place on any other ground)
    await a.go(id);
  }
  /** The end of a visit. */
  async goBack(): Promise<void> {
    const a = this.app, h = this.here, b = h.back, c = a.ctx; if (!b) return;
    await c?.opened; if (a.ctx !== c || h.back !== b) return;
    h.scene = b.scene; h.at = b.at; h.x = b.x; h.y = b.y; h.z = b.z; h.yaw = b.yaw; h.back = null; if (b.things) this.bag.bring(b.things);
    store.touch(); store.save(); await a.go(this.where, undefined, { back: true });
  }
  /** The lights of the path, when they are in the game: which places have one, and the lowest one she has been to that is still missing. Set by whoever builds them; without it every lantern on the map is white paper. */
  lights: { has(place: string): boolean; white(been: readonly string[]): string | null } | null = null;
  /** The mountain page: every place she has been to, the detours she has passed, and where she is. Nothing of what lies ahead. */
  map(): MapView {
    const L = this.lights, h = this.here, been = h.been, c = this.app.ctx, home = h.back?.scene ?? c?.id ?? h.scene, road = CLIMB.map((p) => p.id), far = h.done || h.before ? CLIMB.length : Math.max(-1, ...been.map((id) => road.indexOf(id)));
    const known = placesAll(this.have).filter((p) => h.before || (p.after ? passed(p, been) || p.id === this.morning : been.includes(p.id) && (!p.secret || h.done)));
    const over = (p: PlaceDef): boolean => h.over.includes(p.id) || (!p.after && road.indexOf(p.id) < far) || (h.done && !p.after);
    const places = known.map((p): MapPlace => ({ id: p.id, title: placeTitle(p), sign: p.sign, act: p.act, detour: !!p.after, state: over(p) ? 'colour' : been.includes(p.id) ? 'ink' : 'dark', lamp: !L || L.has(p.id) ? (store.is(`flame.${p.id}`) ? 'lit' : 'white') : 'none' })), stands = (id: string): string => (id.startsWith('a4s4') ? 'a4s4' : (forkOf(id)?.after ?? id));
    const last = placeDef('a4s4')?.secret === true && !h.done && home.startsWith('a4s4'); // the last evening: nobody walks away from it
    return { places, at: c ? stands(c.id) : null, home: stands(home), back: h.back ? { id: h.back.scene, title: this.nameOf(h.back.scene) } : null, karel: L && store.is('a3s3.see') ? L.white(been) : null, may: !last };
  }
  private nameOf(id: string): string { const p = placeDef(id); return p && (!p.secret || this.here.done) ? placeTitle(p) : ''; }

  /** The pointer is on something: tell the interface what may be shown about it. Tags and rings never show the name of the thing, that would be the answer. */
  private titled = false; // the title of an act fills the picture: no cards on top of it
  private hovered(id: string | null): void {
    if (this.titled) return;
    const c = this.app.ctx, i = id && c ? c.items.get(id) : undefined, s = this.stage;
    if (!i || !c) { this.ui.hover(null); return; }
    const t = s?.targets.find((x) => x.id === id), w = s?.signs.signOf(i.id), text = t ? t.text() : (w?.text ?? i.def.sign ?? '');
    if (w && s) { const n = s.signs; const it = n.entry(i.id); if (it) n.notice(it); }
    let signs: SignView[] = (text ? this.signs(text) : []).map((v): SignView => { if (!i.def.mum || v.state === 'known' || !v.sound) return v; const { sound: _mum, ...rest } = v; return rest; });
    // A sign of which she knows nothing yet, and has guessed nothing: no paper. ("A white slip with the sign and dots and no word: useless", the tester Petra.)
    if (!signs.some((v) => v.meaning || v.sound || v.guess)) signs = [];
    if (!signs.length && !i.def.label) { this.ui.hover(null); return; }
    this.ui.hover({ at: { pos: i.pos }, ...(i.def.label ? { label: i.def.label } : {}), ...(signs.length ? { signs } : {}), size: w ? 0.15 : (i.def.r ?? 0.7) });
  }
  /** A finger cannot hover: a tap on something written shows its card for a while. */
  read(id: string): void {
    if (!this.app.input.touch) return;
    const n = (this.reading = ++this.reads); this.hovered(id);
    void this.app.script.wait(4).then(() => { if (this.reading === n) { this.reading = 0; this.hovered(null); } });
  }
  private reading = 0;
  private reads = 0;
  private used: string | null = null;
  /** Since when the thing next to her is another one than the one she used; -1 = it is not. */
  private awayAt = -1;
  private shows = 0;
  /** No card for this thing until she points at it anew. */
  quiet(id: string): void { this.used = id; this.awayAt = -1; this.ui.hover(null); }
  /** What a card may show about the signs written on something. */
  signs(text: string): SignView[] { const whole = entryOf(text) ? this.lookup(text) : null; if (whole) return [whole]; return signsIn(text).map((c) => this.lookup(c) ?? ({ glyph: c, script: scriptOf(c) ?? 'kata', state: 'seen' } as SignView)); } // a sign she has never met is written there all the same: ノエル must not read ノル
  /** Tell the player what a word means now: the label at the thing, the stamp in the book. */
  confirm(texts: readonly string[], situation: string, at?: readonly [number, number, number], quiet = false): void {
    const news = this.lex.confirm(texts, situation);
    if (quiet) return;
    for (const w of news) this.ui.wordConfirmed(w);
    if (at && news[0]?.meaning) this.ui.label({ at, kanji: news[0].kanji ? news[0].glyph : undefined, kana: news[0].kana, meaning: this.lookup(news[0].glyph)?.meaning ?? news[0].meaning, seconds: 4 }); // 一 alone is "one", not "one, one thing"
  }
  /** The word that was only a name until now (IV-3). Lifts the secrecy, confirms both faces, shows the ordinary label. */
  reveal(id: string, at?: readonly [number, number, number]): void {
    const e = entry(id), c = this.app.ctx, where = `${c ? this.placeId(c) : 'a4.elders'}:revealed`;
    this.lex.unlock(id);
    const news = this.lex.confirm([e.kanji, e.kana].filter(Boolean), where), w = news[news.length - 1];
    if (w) this.ui.wordConfirmed(w);
    if (at) this.ui.label({ at, ...(e.kanji ? { kanji: e.kanji } : {}), kana: e.kana, meaning: e.meaning, seconds: 4 });
    this.checkpoint();
  }
  /** She has read the letter: from now on climb() says 'done' and the cover shows the window. */
  finished(): void { this.here.done = true; store.touch(); store.save(); bus.emit('book:changed'); }
  /** Colour a leaf takes once its word is known. */
  tint(text: string): string { return tintOf([...text][0] ?? ""); }

  /** For bots and the keeper: __k.state().game */
  report(): unknown {
    return { hand: this.hand, bag: this.leaves().map((l) => l.id), goal: this.goalText, strip: { line: this.goalText, of: this.goalMore.of ?? 0, done: this.goalMore.done ?? 0, how: this.stage?.how?.text ?? null }, known: this.lex.knownKanji().join(''), ...(this.stage ? this.stage.report() : {}) };
  }
}

/** Set by installGame(), before the first scene is built. */
export let game!: Game;
export function installGame(app: App): Game {
  game = new Game(app); app.onPace = (k, over) => { audio.hurry(k, over); };
  app.report('game', () => game.report());
  if (app.params.scene && !store.scene) game.prepare(app.params.scene);
  return game;
}
