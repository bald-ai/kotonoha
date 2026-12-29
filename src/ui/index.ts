/**
 * The interface. main.ts calls installUI(app, game) once and hands the result to the game: game.attach(ui).
 * Everything the game may ask for is in src/game/ports.ts; the few calls below it (cover, book, menu, letter) are for main.ts and the last scenes.
 */
import type { App } from '../core/app';
import { bus } from '../core/events';
import { postcardLine } from '../core/postcard';
import { store } from '../core/store';
import { str } from '../game/strings';
import type { Anchor, BookWord, Card, ChooseAsk, FanAnswer, FanAsk, GamePort, GoalMore, HoverCard, LeafView, Nudge, ReadCard, Said, SayLine, Shown, SpellAnswer, SpellAsk, Strip, UiPort, WordLabel } from '../game/ports';
import { Book } from './book';
import { card } from './cards';
import { Cover, type CoverChoice } from './cover';
import { Desk } from './desk';
import { el, words } from './dom';
import { loadFonts, loadPrint } from './fonts';
import { Giver } from './giver';
import { Hand } from './hand';
import { Marks } from './marks';
import { Road } from './road';
import { applyQuality, Menu } from './menu';
import { beforeHer, OldPage } from './old';
import { makePaper } from './paper';
import { Speech } from './say';
import { settings } from './settings';
import { Ghost } from './show';
import { HowTo } from './howto';
import { pictured } from './news';
import { installSnaps } from './snaps';
import { installTracks } from './tracks';
import { StripView } from './strip';
import { Teller } from './tell';
import { Todo } from './todo';

import { changing, herBox, onScreen, standsNear } from '../game/onscreen';
import { game } from '../game/game';
import { ink } from '../ink/app';
export { settings } from './settings';
export type { CoverChoice } from './cover';

/** While one of these holds the picture, the marks step back (app.input.lock). */
const ASIDE = ['cutscene', 'scene', 'ink', 'write', 'title', 'letter', 'page'] as const;

export class Ui implements UiPort {
  readonly desk: Desk;
  private readonly speech: Speech;
  private readonly teller: Teller;
  private readonly hand: Hand;
  private readonly marks: Marks;
  /** WHAT TO DO: the ribbon at the upper left. */ private readonly todo: Todo;
  private readonly sentence: StripView;
  private readonly ghost: Ghost;
  readonly menu: Menu;
  readonly book: Book;
  /** How to play (howto.ts). */
  readonly how: HowTo;
  private readonly front: Cover;
  /** The giver's page: #giver, the word "giver" typed on the cover, or a finger held on its seal. */
  readonly giver: Giver;
  /** What the first cover is made of is there: print letters, and for somebody who comes back also pencil and paper. The rest follows by itself. */
  readonly ready: Promise<void>;
  private playing = false;

  constructor(readonly app: App, readonly game: GamePort) {
    settings.apply();
    // Somebody who opens it for the first time sees two words on a picture: no paper, no pencil. Those are made while she reads them.
    const paper = () => makePaper(() => app.breathe()), all = () => Promise.all([loadFonts(), paper()]).then(() => undefined);
    if (app.params.scene || app.params.manual || game.climb() !== 'new' || beforeHer(game).length) this.ready = all(); else { this.ready = loadPrint(); app.behind(() => loadFonts()); app.behind(paper); }
    this.desk = new Desk(app, game); { const p = this.desk.pins, q = { x: 0, y: 0 }; p.eyes = (to) => { onScreen(app, to); if (app.input.holds('write')) { const q = ink.pad.place, k = q.size * 0.6; if (q.size > 1) to.add(q.x - k, q.y - k, q.x + k, q.y + k, 4); } }; /* (nothing on the leaf she writes on) */ p.stands = (t, at) => p.where(at, q) && standsNear(app, t, q.x, q.y, app.height * 0.2); } this.desk.moving = () => changing(app); this.desk.doing = () => !!game.held?.() || app.input.holds('write'); /* (not the spelling board: at the pools it stays open while the water answers) */ app.ui.append(el('div', 'tiny', el('span', '', words(str('sys.small')))));
    this.speech = new Speech(this.desk); this.teller = new Teller(this.desk); this.hand = new Hand(this.desk, game); this.sentence = new StripView(this.desk); this.todo = new Todo(this.desk, (how) => game.seek(how), (id) => bus.emit('how:open', { rule: id }));
    this.ghost = new Ghost(this.desk, game, () => !this.shown || this.busy || this.sentence.open, () => ink.pad.asks());
    this.how = new HowTo(this.desk, game); bus.on('how:open', (e) => this.openHow(e.rule));
    this.book = new Book(this.desk, game); installSnaps(app); installTracks(app);
    this.menu = new Menu(this.desk, game, { how: () => this.openHow(), book: () => this.openBook(), cover: () => { void this.toCover(); }, old: () => { void this.climbed(); }, postcard: () => postcardLine(app), quality: (q) => applyQuality(app, q) });
    new Road(this.desk, game, () => this.app.mood.num('night') > 0.5);
    this.marks = new Marks(this.desk, game, { book: () => this.openBook(), bag: () => this.hand.toggleBag(), menu: () => { this.hand.dismiss(); this.menu.show(); }, how: () => this.openHow(), out: () => { this.hand.dismiss(); game.out(); } });
    bus.on('print', ({ id, src }) => { if (game.pictures().some((x) => x.id === id)) { pictured(id); void this.marks.print(src); } });
    this.giver = new Giver(this.desk, game);
    this.front = new Cover(this.desk, game, () => this.menu.show(undefined, { fromCover: true }), () => { void this.giver.show(); });
    if (settings.get().picture !== 'auto') applyQuality(app, settings.get().picture);
    bus.on('climb:loaded', () => settings.apply());
    // Clicks on buttons never reach the canvas, so the page tells the sound module itself.
    app.ui.addEventListener('pointerdown', () => { if (!this.woke) { this.woke = true; bus.emit('gesture'); } }, { capture: true });
    // On glass the keys come up from below while she writes a word and push the page up; not every browser brings it back, and then a finger meets what lies beside the thing it touches.
    window.addEventListener('focusout', () => { setTimeout(() => { if ((window.scrollX || window.scrollY) && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '')) window.scrollTo(0, 0); }, 120); });
    bus.on('action', (e) => { if (this.busy) return; if (e.name === 'menu') { if (this.hand.open) this.hand.dismiss(); else if (!this.game.back()) this.menu.show(); } else if (e.name === 'book') this.openBook(); else if (e.name === 'how') this.openHow(); });
    bus.on('scene:enter', () => { this.playing = true; this.marks.place++; this.refresh(); });
    bus.on('scene:leave', () => { this.speech.closeAll(); this.teller.hush(); this.teller.left(); this.playing = false; this.refresh(); });
    // Paper goes warm at night; the marks step back while the game holds the picture (cutscenes, the writing leaf).
    app.late.push(() => { const n = app.mood.num('night') > 0.5; if (n !== this.night) { this.night = n; app.ui.classList.toggle('night', n); } this.watch(); });
    app.late.push((dt) => { this.todo.update(dt, (this.shown || (this.playing && ((this.todo.helping && app.input.holds('write')) || app.input.holds('asked') /* the last evening: her hands are tied, and yet one thing is asked of her */) && !this.desk.full.childElementCount)) && settings.get().todo !== 'pause', Math.min(this.teller.told, app.script.time - this.named), !this.shown && !app.input.holds('asked')); this.quietly(dt); });
    { const her = [0, 0, 0, 0]; app.late.push((dt) => { if (this.shown) this.marks.behind(herBox(app, her) ? her : null, dt); }); }
    // A page holds the world the moment before it appears, and then no frame comes any more: so look again when a page comes or goes.
    new MutationObserver(() => this.watch()).observe(this.desk.full, { childList: true });
    app.report('ui', () => ({ open: this.busy ? 'page' : this.hand.open ? 'question' : this.sentence.open ? 'strip' : null, marks: this.shown, todo: this.todo.report(), ghost: this.ghost.now }));
  }
  /**
   * What the narrator says about the game itself (the first light of the path has been found) is never in a hurry: it waits until nothing is going on. No bag open, no leaf in her hand, no film,
   * nobody speaking or walking, no other paper, no colour on its way, for three seconds; and one at a time, with a long breath between two.
   */
  moment(): Promise<void> { return new Promise((r) => { this.waits.push(r); }); }
  private readonly waits: (() => void)[] = []; private still = 0; private pause = 0;
  /** Now such a message would lie between her and what she does. */
  rude(): boolean {
    const a = this.app, f = a.ctx?.reveal.front; return !this.shown || this.busy || this.hand.open || !!this.game.held?.() || this.sentence.open || this.speech.busy || a.input.locked || !!a.using || !a.ctx || a.cam.moving || a.lens.busy || (!!f && f[5] > 0) || (game.stage?.flying ?? 0) > 0;
  }
  private quietly(dt: number): void {
    this.pause -= dt; this.still = this.rude() || this.app.player.walking || this.teller.talking ? 0 : this.still + dt; if (this.still < 3 || this.pause > 0 || !this.waits.length) return;
    this.pause = 12; this.still = 0; this.waits.shift()!();
  }
  private woke = false; private night = false; private shown = false;
  /** Something else has the picture: a cutscene, a card, a page. No slips next to things then. */
  private quiet = false;
  private get busy(): boolean { return this.menu.open || this.book.open || this.front.open || !!this.desk.full.querySelector(':scope > :not(.out)'); } // (a page that is on its way out no longer counts: "Notebook" in the pause menu opened nothing)
  private watch(): void { const input = this.app.input; let cut = false; for (let i = 0; i < ASIDE.length; i++) if (input.holds(ASIDE[i])) cut = true; const quiet = cut || this.desk.full.childElementCount > 0, on = this.playing && !quiet; if (quiet !== this.quiet) { this.quiet = quiet; if (quiet) this.teller.hover(null); if (cut) this.hand.dismiss(); /* nine leaves lay across the last picture of the fireworks, and nothing could close them */ } if (on !== this.shown) { this.shown = on; this.marks.show(on); this.hand.show(on); } }
  private refresh(): void { this.marks.refresh(); this.watch(); }

  // ───────────────────────────────────────── what the game asks for (src/game/ports.ts)
  chooseLeaf(a: FanAsk): Promise<FanAnswer> { return this.hand.chooseLeaf(a); }
  spell(a: SpellAsk): Promise<SpellAnswer | null> { return this.hand.spell(a); }
  choose(a: ChooseAsk): Promise<string | null> { return this.hand.choose(a); }
  dismiss(): void { this.hand.dismiss(); }
  say(at: Anchor, line: SayLine): Said { return this.speech.say(at, line); }
  /** Never while the ribbon writes something new: the narrator waits until it has been read (at most seven seconds). */
  narrate(text: string, o?: { hold?: number; high?: boolean }): Promise<void> {
    if (!this.todo.busy) return this.teller.narrate(text, o); const n = ++this.next, t = this.app.script.time;
    return (async () => { while (this.todo.busy && this.app.script.time - t < 7) await this.desk.wait(0.1); if (n === this.next) await this.teller.narrate(text, o); })();
  }
  private next = 0;
  hush(): void { this.next++; this.teller.hush(); }
  nudge(n: Nudge | null): void { this.todo.how(n); }
  pulled(id: string | null): void { this.hand.pulled(id); }
  show(s: Shown | null): void { this.ghost.set(s); }
  hover(c: HoverCard | null): void { this.teller.hover(this.quiet ? null : c); }
  label(l: WordLabel): void { this.teller.label(l); }
  hands(id?: string): void { this.hand.changed(id); }
  lies(id: string): { x: number; y: number; size: number } | null { return this.hand.lies(id); }
  leafGained(leaf: LeafView, from?: Anchor): void { this.marks.refresh(); void this.hand.gained(leaf, from); }
  wordConfirmed(_w: BookWord): void { this.marks.confirmed(); }
  hint(text: string, _step: 1 | 2 | 3, at?: readonly Anchor[], aim?: string): void { this.teller.hint(text, at, settings.get().todo === 'pause' ? aim : undefined); }
  goal(text: string | null, o?: GoalMore): void { this.todo.goal(text, o); }
  ticked(): void { this.todo.strike(); }
  strip(s: Strip | null): void { this.sentence.set(s); }
  /** The name of the place comes first, and alone; what to do follows when it has been read (todo.ts: told), and then the narrator. */
  card(c: Card): Promise<string | void> { if (c.kind === 'scene') this.named = this.app.script.time; return card(this.desk, c, (p) => this.menu.show(p)); }
  private named = -99;
  readCard(c: ReadCard | null): void { this.teller.readCard(c); }
  caption(text: string | readonly [string, string] | null): void { this.teller.caption(text); }
  wayOut(on: boolean): void { this.marks.wayOut(on); }

  // ───────────────────────────────────────── for main.ts
  /** Shows the cover over whatever scene is on stage and resolves with what she chose. */
  async cover(o?: { extras?: boolean; going?: boolean }): Promise<CoverChoice> { await this.ready; this.playing = false; this.teller.read(); this.refresh(); const c = this.front.show(o); if (this.app.params.has('giver') && !this.asked) { this.asked = true; void this.giver.show(); } const r = await c; if ('go' in r && r.go === 'begin') { this.playing = true; this.refresh(); } return r; }
  private asked = false;
  /** A climb from an older copy of the game: over the cover it is one of its choices, anywhere else she goes there at once. */
  private async climbed(): Promise<void> { if (this.front.old) return this.front.old(); const c = await new OldPage(this.desk, this.game).show(); if (c) await this.game.load(c); }
  private async toCover(): Promise<void> { bus.emit('cover:wanted'); }
  /** The page with every rule she has met. Not in a film, and not over another page. */
  openHow(rule?: Parameters<HowTo['show']>[0]): void { if (this.front.open ? this.menu.open || this.how.open || this.book.open : this.busy || !this.playing) return; this.hand.dismiss(); this.how.show(rule); }
  /** Opens the notebook: where she left it, where something new has been written, or at a tab or word. */
  openBook(where?: Parameters<Book['show']>[0]): void { if (this.busy) return; this.hand.dismiss(); this.marks.read(); this.teller.read(); this.book.show(where); }
}
declare module '../core/events' {
  interface Events {
    /** She chose "Back to the cover" on the rest page. main.ts brings the cover back. */
    'cover:wanted': undefined;
    /** After the end: she has touched the picture behind the title. The title goes, and she sits at her window. */
    'cover:look': undefined;
    /** After the end, from the cover: read the letter again, or write back. The last scene listens. */
    'cover:letter': { how: 'read' | 'answer' };
  }
}

export function installUI(app: App, game: GamePort): Ui { return new Ui(app, game); }
