/**
 * The border between the game (src/game: rules, puzzles, everything in the 3D world) and the interface (src/ui: everything in the DOM).
 * Both sides import types from this file and nothing else from each other.
 *
 *   src/ui      export function installUI(app: App, game: GamePort): UiPort
 *   src/game    game.ui.narrate('…')            the game never touches the DOM
 *
 * House rules
 *  1. The game decides WHAT and WHEN (queues, order, what may be shown). The interface decides HOW, and how long a line needs to be read.
 *  2. Time comes from app.script (wait, tween, after), never from setTimeout or CSS alone: tests stop the clock and turn it by hand.
 *  3. Views are fresh snapshots. Never change one. On bus event 'book:changed' ask again for what is on screen.
 *  4. Japanese arrives as real characters. Draw it with shownText() from core/blind.ts, or the blindfold build gives the answers away.
 *  5. A question resolves with null when she closes it, and also when the game withdraws it (dismiss()).
 *  6. Lock walking (app.input.lock('ui')) only for what covers the picture: book, menus, writing sheet, letter. Fan, speech, narrator, labels
 *     and nudges never lock it: a click on the ground closes the fan and she walks on.
 *  7. English arrives ready to print. The interface's own words are in the same place: str('pause.go') from src/game/strings.ts.
 *  8. Bots play with real clicks. Put data-k on everything clickable: leaf:<leaf id>, back, close, say, book, hint, menu, option:<id>, sign:<char>,
 *     slot:<n> and tile:<id> on the sentence strip, spell:<char>, spell:go.
 *
 * TWO WAYS TO USE A LEAF, both always work (docs/acts/act1.md §0.2)
 *   thing first   she clicks a tag or ring; the game calls ui.chooseLeaf({ at, leaves, … }); she picks
 *   leaf first    she takes a leaf from the bag: game.hold(id). The interface shows it at the pointer. A click in the world uses it (the game does that by
 *                 itself), a click on the bag or Esc puts it away: game.hold(null). While dragging, call game.over(x, y) when the pointer has moved and
 *                 light up the leaf if it returns something; on release call game.drop(id, x, y): true = the world took it, false = let it fly home.
 *   One leaf dropped on another in the hand: game.join([a, b]).
 */
import type { Vector3 } from 'three';
import type { SaveFile } from '../core/store';
import type { V3 } from '../kit/geo';
import type { SceneId } from '../lang/types';

// ───────────────────────────────────────────────────────────────── both sides

/** A place in the world that DOM can follow: a point, or something that moves. Project it in app.late with app.cam.project(). */
export type Anchor = V3 | { readonly pos: Vector3; readonly lift?: number };
export type Script = 'kanji' | 'hira' | 'kata';
export type Speaker = 'stone' | 'river' | 'lantern' | 'robot' | 'frog' | 'child' | 'fox' | 'summit';

/** Something she carries: a leaf of washi with a sign, a lamp, a word tile, or a plain thing with a picture. Leaves are never used up. */
export interface LeafView {
  readonly id: string;
  readonly kind: 'leaf' | 'lamp' | 'tile' | 'thing';
  /** Usually one sign, sometimes a word: 手紙. '' for things that are only a picture. */
  readonly glyph: string;
  readonly script: Script;
  /** Name of a silhouette, for things without a sign: 'soup'. */
  readonly pic?: string;
  /** English name of a thing: 'hot soup'. Signs never have one: use game.lookup(glyph). */
  readonly label?: string;
  /** Found in this place, or not known yet: show these first and biggest. */
  readonly here?: boolean;
  /** Found in this place. */
  readonly found?: boolean;
  /** Nothing here needs it now: it lies further back in her hand, and paler. */
  readonly rest?: boolean;
  /** It hangs somewhere and has not been answered yet, or is on its way back: its place in her hand is empty. */
  readonly away?: boolean;
  /** She has not looked at it yet. */
  readonly isNew?: boolean;
  /** Hangs on this tag or lies in this slot right now (a copy of a leaf, or the thing itself). */
  readonly on?: string;
}

/** What she knows about a sign or a word at this moment. A field that is missing has not been earned yet: don't hint at it. */
export interface SignView {
  readonly glyph: string;
  readonly script: Script;
  /** seen = met somewhere · guessed = has a note of hers · known = the wind has agreed */
  readonly state: 'seen' | 'guessed' | 'known';
  readonly meaning?: string;
  /** 'yama', 'ka'. In Act I kanji have an empty sound slot. */
  readonly sound?: string;
  /** Her own note. Show it, in her handwriting, wherever the sign appears, until the sign is known. */
  readonly guess?: string;
  /** The same thing in other scripts, when she knows both ends: 山 → ['やま'], カ → ['か']. */
  readonly links?: readonly string[];
  /** One true sentence about its shape. Only when known. */
  readonly story?: string;
}
/** The short line for a tooltip: 'tree', 'ka', 'tree?' (her guess), or '' when she has no idea yet. */
export const gloss = (s: SignView | null): string => (!s ? '' : s.state === 'known' ? [s.sound, s.meaning].filter(Boolean).join(' · ') : s.guess ? `${s.guess}?` : '');

// ───────────────────────────────────────────────────────────────── what the game asks of the interface

export interface FanAsk {
  /** Everything she may choose from, in the order she found it. */
  readonly leaves: readonly LeafView[];
  readonly at?: Anchor;
  /** The leaf that is here already (it is in `leaves` too). */
  readonly current?: string;
  /** hang = on a tag · set = into a gate, inkstone, socket · give = to somebody · change = a word on a stele */
  readonly purpose: 'hang' | 'set' | 'give' | 'change';
}
/** sent: the interface has already sent the leaf on its way over the page; it arrives there in so many seconds. */
export type FanAnswer = { readonly leaf: string; readonly sent?: number } | { readonly takeBack: true } | null;

export type JoinAnswer = { readonly char: string; readonly meaning?: string } | { readonly reason: string } | null;
/** The sentence of a stele or of the paper theatre, large, along the lower edge of the picture, with the loose words under it. */
export interface StripPart {
  /** '' = an empty recess. */
  readonly text: string;
  /** cut = carved, stays · slot = a recess she can change · plate = turns over when clicked (ある / いる) */
  readonly kind: 'cut' | 'slot' | 'plate';
  /** Shape of the recess: only tiles of the same shape fit. */
  readonly shape?: 'thing' | 'how' | 'where' | 'little' | 'does';
  readonly sign?: SignView;
  /** plate: what is on its back, and how far it is turned right now: 0 = front, 1 = back, anything between = it hangs there. The interface eases to it. */
  readonly back?: string;
  readonly turn?: number;
}
export interface Strip {
  readonly id: string;
  readonly parts: readonly StripPart[];
  /** `sign`: what the word means, written on the tile itself (nobody has to remember which of five words is "low"). */
  readonly tray: readonly (LeafView & { readonly shape?: StripPart['shape']; readonly sign?: SignView })[];
  /** A recess or plate was clicked. */
  slot(n: number): void;
  /** A tile was clicked, or dropped on a recess. */
  tile(id: string, slot?: number): void;
  /** A tile was dropped out in the picture, not on the strip: on a stone, perhaps. */
  drop?(id: string, x: number, y: number): void;
}
export interface SpellAnswer { readonly text: string; /** The picture leaf she laid beside the word. */ readonly leaf: string | null }
export interface SpellAsk {
  readonly at?: Anchor;
  /** The sounds she owns. Each may be used as often as she likes. */
  readonly signs: readonly SignView[];
  /** rain = ゛, bubble = ゜, once she has them. */
  readonly marks: readonly ('rain' | 'bubble')[];
  readonly max: number;
  /** Picture leaves lying beside the sounds: one may be put next to the word, to say which one she means. */
  readonly leaves?: readonly LeafView[];
  /** How many rings stand open while this leaf lies there (= sounds of the word it stands for). Default: max. */
  rings?(leaf: string | null): number;
  readonly start?: SpellAnswer;
  /** The scene shows the word in its own water: don't draw it on the page. */
  readonly bare?: boolean;
  /** Call it on every change, so that the water can answer. `from` = middle of the key she pressed, in CSS pixels. */
  changed(text: string, leaf: string | null, from?: { readonly x: number; readonly y: number }): void;
  /** Called once when the board is up, for scenes where she can also touch the word itself: a click on a stone changes it, a click on the water lets it go. */
  control?(c: { set(text: string, leaf: string | null): void; go(): void }): void;
}
export interface ChooseAsk {
  readonly at?: Anchor;
  readonly text?: string;
  readonly options: readonly { readonly id: string; readonly text: string }[];
  /** One line for her pencil: whatever is pressed (or Enter), the answer is what stands on it. Empty = null. */
  readonly line?: { readonly max: number; readonly hint: string };
}
export interface SayLine {
  readonly who: Speaker;
  /** As this people writes it, words separated by spaces. '' = show only the sound. */
  readonly text: string;
  /** As heard: 'tegami ga iru!'. Default: toRomaji of text. '' = no sound (Stone Folk). */
  readonly romaji?: string;
  /** The words in it, for tooltips: she can point at any of them. */
  readonly words?: readonly { readonly text: string; readonly id?: string }[];
  /** Seconds to stay after the last beat, or 'click' = until she goes on. Default: as long as it takes to read. */
  readonly hold?: number | 'click';
  /** Called as each beat lights up (0, 1, 2 …), so that a ring on the water and a sound can come with it. */
  onBeat?(n: number): void;
}
export interface Said {
  /** Resolves when the line has been read, hurried (click, Space, Enter) or closed. */
  readonly done: Promise<void>;
  close(): void;
}
/** What the pointer is on. */
export interface HoverCard {
  readonly at: Anchor;
  /** English name of a thing that is no puzzle: 'An old bell'. */
  readonly label?: string;
  /** What a click does: 'Ring', 'Take', 'Hang a leaf'. */
  readonly action?: string;
  /** The signs written on it, with what she knows of them. */
  readonly signs?: readonly SignView[];
  /** How big the thing is, metres from its middle: the slip lies beside it (src/ui/pins.ts, settle). */
  readonly size?: number;
}
/** A word has come back: a small label at the thing for a few seconds. 山 · やま · mountain. Always the same size and place, it matters at the end. */
export interface WordLabel {
  readonly at: Anchor;
  readonly kanji?: string;
  readonly kana?: string;
  readonly meaning: string;
  readonly seconds?: number;
}
/** HOW: the second line of the ribbon "what to do" (src/ui/todo.ts), with a small drawing. It stays until the game takes it away. */
export interface Nudge {
  /** Name of the string: 'rule.put'. */
  readonly id?: string;
  readonly text: string;
  /** The same for a finger, where that needs other words. */
  readonly touch?: string;
  /** The little ink drawing that does the real explaining. */
  readonly draw?: 'walk' | 'keys' | 'click' | 'drag' | 'hold' | 'book' | 'hint';
  /** What it is about: a click on the ribbon looks there. */
  readonly at?: Anchor;
  /** Not news: it comes without a blink ("Stuck? Click the fox."). */
  readonly quiet?: boolean;
  /** No instruction but how the game works, for a few seconds: a gold leaf stands in front of it. */
  readonly rule?: boolean;
  /** Runs in the moment in which it begins to write itself (never, when it was done before that). */
  readonly shown?: () => void;
}
/** WHAT: the first line of the ribbon. */
export interface GoalMore {
  /** Several things of one kind: so many small leaves behind the line, and so many of them are full. */
  readonly of?: number; readonly done?: number;
  /** This line has stood there before, nothing has been solved: the old one is not ticked, it only changes. */
  readonly back?: boolean;
}
/** A new rule, shown by a pale ghost (src/ui/show.ts). Places call g.show(); this is what the interface gets. */
export interface Shown {
  /** put = a leaf goes to its place (two leaves: side by side) · press = a finger presses one place after the other · walk = steps run there · write = a hand holds and draws the stroke that is asked for · lay = the sign rises from its leaf and lies down on the thing it shows */
  readonly how: 'put' | 'press' | 'walk' | 'write' | 'lay';
  /** The signs on the ghost leaves. */
  readonly leaf?: readonly string[];
  /** Where they come from when they do not lie on the page: her hand. For 'walk': her feet. */
  readonly from?: Anchor;
  /** A point of the world, or something on the page: `k` = its data-k ('spell:あ', 'bag'). */
  readonly to: readonly (Anchor | { readonly k: string })[];
  /** How large the place is, in metres. */
  readonly size?: number;
}
export interface Card {
  readonly kind: 'act' | 'scene' | 'end';
  readonly act?: number;
  /** 山: the sign of the place, big. */
  readonly sign?: string;
  readonly title: string;
  readonly line?: string;
  /** Only for 'end'. `page`: opens this page on top, the card stays. */
  readonly options?: readonly { readonly id: string; readonly text: string; readonly page?: 'postcard' }[];
  /** Only for 'end': one line in small letters at the foot of the sheet. */
  readonly small?: string;
}

/** One word of the page she is reading (the last scene). */
export interface ReadCard {
  readonly at: Anchor | { readonly x: number; readonly y: number };
  /** As it stands on the page. */
  readonly base: string;
  readonly kana?: string;
  readonly romaji?: string;
  readonly meaning: string;
  /** 'from Nagi' */
  readonly giver?: string;
  readonly seconds?: number;
}

export interface UiPort {
  // ── questions
  chooseLeaf(a: FanAsk): Promise<FanAnswer>;
  /** Echo Pools. Resolves when she lets the word go into the water. */
  spell(a: SpellAsk): Promise<SpellAnswer | null>;
  choose(a: ChooseAsk): Promise<string | null>;
  /** Close every open question now; they resolve with null. */
  dismiss(): void;

  // ── statements: they leave by themselves and never block her
  say(at: Anchor, line: SayLine): Said;
  /** The narrator, one line at a time; a new line replaces the old one. Resolves when it has faded. */
  narrate(text: string, o?: { hold?: number; high?: boolean }): Promise<void>;
  /** The narrator's line goes now: what it says is no longer true. */
  hush(): void;
  /** How she does it: the second line of the ribbon. */
  nudge(n: Nudge | null): void;
  /** A ghost shows what her hand should do, three times at most; null = she has done it. */
  show?(s: Shown | null): void;
  /** Resolves in the next quiet moment: for what the game itself has to say. One message after the other. */
  moment?(): Promise<void>;
  /** Now such a message would be in the way (bag open, a leaf in her hand, a film, somebody speaking). */
  rude?(): boolean;
  /** The leaf she has just picked up hangs at the pointer already: no flight into her hand. null: she has let it go where nothing takes it. */
  pulled?(id: string | null): void;
  hover(c: HoverCard | null): void;
  label(l: WordLabel): void;
  /** She has picked up a leaf: up, large for a moment, down into the visible hand. */
  leafGained(leaf: LeafView, from?: Anchor): void;
  /** What lies in her hand has changed. id: this leaf has just come back into it. */
  hands?(id?: string): void;
  /** Where in the picture this leaf lies in the visible hand, and how high it is there, in CSS pixels; null = the hand is not to be seen. */
  lies?(id: string): { readonly x: number; readonly y: number; readonly size: number } | null;
  /** Stamped into the book. */
  wordConfirmed(w: BookWord): void;
  /** What the fox is up to: step 1 look, 2 think, 3 show. `at`: the things it is busy with; the line keeps off them. */
  hint(text: string, step: 1 | 2 | 3, at?: readonly Anchor[], /** what she is here for, as a small line above it */ aim?: string): void;
  /** What she is to do now: the ribbon at the upper left, always there, and the pause page. null = nothing. Told again whenever a number changes. */
  goal(text: string | null, o?: GoalMore): void;
  /** What the line asks for is done although its puzzle goes on by itself: ticked now, and the ribbon goes. */
  ticked?(): void;
  /** Show, replace or roll up (null) the sentence strip. Called again after every change. */
  strip(s: Strip | null): void;
  /** Resolves when it has left; for 'end' with the id of the option. */
  card(c: Card): Promise<string | void>;
  /** The slip for one word of the page. A new one replaces the old one; null closes it. */
  readCard(c: ReadCard | null): void;
  /** A line at the lower edge that STAYS until it is replaced or taken away (null). Two texts: the second takes the place of the first after a moment. */
  caption(text: string | readonly [string, string] | null): void;
  /** She is in a close view (a looking stone, a pool): show the mark that leads out of it, or take it away. Pressing it asks game.out(). */
  wayOut(on: boolean): void;
}
// Not here: the writing sheet. It belongs to the ink team (ink.write) and draws itself over the picture.

// ───────────────────────────────────────────────────────────────── what the interface may ask of the game

export interface BookWord {
  readonly id: string;
  /** The way she met it first: 山, or かに. */
  readonly glyph: string;
  readonly kanji?: string;
  readonly kana?: string;
  readonly romaji?: string;
  readonly meaning?: string;
  readonly state: 'seen' | 'guessed' | 'known';
  readonly guess: string;
  /** Where she has met it, in order. */
  readonly scenes: readonly SceneId[];
  readonly pic?: string;
  /** 'flower fire' for 花火 */
  readonly literal?: string;
  readonly story?: string;
  readonly note?: string;
}
export interface BookPlace {
  readonly place: SceneId;
  /** 'The Smallest Stone' */
  readonly title: string;
  readonly act: number;
  readonly words: readonly BookWord[];
}
/** One place on the mountain page. */
export interface MapPlace {
  readonly id: string;
  readonly title: string;
  readonly sign: string;
  readonly act: number;
  /** A long way round, not the road. */
  readonly detour: boolean;
  /** dark = she has passed its sign and never been there · ink = she has been there, it is not over yet: the map shows bare rock and gives nothing away · colour = it is */
  readonly state: 'dark' | 'ink' | 'colour';
  /** The lantern at this place on the path (docs/design/fourteen-lights.md): white paper, or with its flame back in it. none = there is none here. */
  readonly lamp: 'none' | 'white' | 'lit';
}
export interface MapView {
  /** In the order of the climb. What lies ahead of her is not in it. */
  readonly places: readonly MapPlace[];
  /** The place where she stands now. At a fork: the one behind her. */
  readonly at: string | null;
  /** Where her climb is; another one than `at` while she is only visiting. */
  readonly home: string;
  /** She is visiting: where "Back to where you were" leads. title may be empty (a fork, the last page). */
  readonly back: { readonly id: string; readonly title: string } | null;
  /** Karel stands here with his pole: the lowest place whose lantern is still white. */
  readonly karel: string | null;
  /** May she walk away from here at all? */
  readonly may: boolean;
}
/** A climb that began in another copy of the game (src/game/old.ts). */
export interface OldClimb {
  /** Where she stands in it. */
  readonly title: string;
  /** A place for the small picture; whole = she has brought it to its end. */
  readonly view: { readonly id: string; readonly sign: string; readonly act: number; readonly whole: boolean };
  readonly far: number;
  /** How many words she knows. */
  readonly words: number;
  /** When it was played last, 0 = it does not say. */
  readonly when: number;
  /** When the copy it was played in was made, 0 = it was the game without a name, or nobody knows. */
  readonly made: number;
  /** Whose copy it was, '' = it does not say. */
  readonly who: string;
  /** This copy itself has put it aside. */
  readonly aside: boolean;
  readonly key: string;
  readonly save: SaveFile;
}
/** One place in the album. Without `taken` it is an empty corner, and the caption is half a sentence in pencil. */
export interface AlbumPage { readonly id: string; readonly place: SceneId; readonly title: string; readonly act: number; /** She is there now. */ readonly here: boolean; readonly pics: readonly { readonly id: string; readonly caption: string; readonly was?: string; readonly taken: boolean }[] }

export interface GamePort {
  // ── what she carries
  leaves(): readonly LeafView[];
  /** The few that lie visibly at the lower edge: what she has found here and what this place can use now, the newest last. Everything else is in the bag. */
  lying?(): readonly LeafView[];
  /** She drags this leaf over the picture (null = not any more): the places that could take one light up. */
  drags?(id: string | null): void;
  /** These two make a new sign. */
  joins?(ids: readonly string[]): boolean;
  /** Take a leaf into her hand, or put it away (null). */
  hold(id: string | null): void;
  /** The leaf in her hand. */
  held(): string | null;
  /** Dragging: the name of what would take the leaf here ('' = something without a name), or null. x, y in CSS pixels. */
  over(x: number, y: number): string | null;
  /** The thing itself that would take a leaf there (it is what chooseLeaf() was asked for with `at`), or null. */
  taker?(x: number, y: number): unknown;
  /** The same for the leaf she holds or drags, and where in the picture the thing is that would take it: it swells, and the leaf is drawn to it. snapped: the leaf lies in its place already, as a preview: hide the one at the pointer. Outside of the picture: let it be flat again. */
  aim?(x: number, y: number): { readonly x: number; readonly y: number; readonly snapped?: boolean } | null;
  /** The last drop was play, and no answer to anything: keep the bag open. */
  readonly played?: boolean;
  /** Let go of a leaf over the picture. */
  drop(id: string, x: number, y: number): boolean;
  /** Drop leaves on each other in the hand. Possible once canJoin() is true (she learns it in 1-3). null = drift apart without a word. */
  join(ids: readonly string[]): JoinAnswer;
  canJoin(): boolean;

  // ── what she knows. Read it, never copy it
  book(): readonly BookPlace[];
  /** A sign (one character) or a word as it is written. null = she has never met it. */
  lookup(text: string): SignView | null;
  /** Her own note on a sign (the character) or a word (its id). '' removes it. */
  setGuess(key: string, text: string): void;
  /** The sounds she knows. */
  kana(): { readonly hira: ReadonlySet<string>; readonly kata: ReadonlySet<string> };
  /** Small prints with captions in her hand; `was` = the caption that has been crossed out. */
  pictures(): readonly { readonly id: string; readonly caption: string; readonly was?: string }[];
  /** The album: a page for every place she has been to, with what she has a picture of and the corners that are still empty (src/game/album.ts). */
  album(): readonly AlbumPage[];
  /** '' while it is still blank. */
  envelope(): string;
  goal(): string | null;
  /** The instruction that is still needed: the second line of the ribbon. */ how(): string | null;
  /** Everything that was said in this place, oldest first. */
  said(): readonly { readonly at: Anchor; readonly line: SayLine }[];

  // ── help: also key H and a click on the fox
  help(): { readonly step: 0 | 1 | 2 | 3; readonly text: string } | null;
  askHelp(): void;
  /** She has clicked the ribbon "what to do" (how: its second line): the picture shows her the thing it is about, and the thing answers. */
  seek(how?: boolean): void;
  /** Esc was pressed and no question is open. True when the game had something of its own to leave first (a leaf in the hand, a looking stone): then no rest page. */
  back(): boolean;
  /** The mark that leads out of a close view: out means out, and the leaf in her hand goes with her. (Esc goes one step at a time.) */
  out(): void;

  // ── the climb
  /** new = first visit · going = there is a saved climb · done = she has read the letter */
  climb(): 'new' | 'going' | 'done';
  /** The place that opens on the morning after the climb, for the cover. */ readonly morning: string | null;
  /** How far is it? The road has `of` places behind the first evening; `at` = the one where she is, or behind which her long way round lies (0 = still at home). With `to`: the place she is on her way to; fresh = it is on the road, and she has never been there. */
  way?(to?: string): { readonly at: number; readonly of: number; readonly fresh: boolean };
  /** Places she has been to, for the cover. */
  places(): readonly { readonly id: string; readonly title: string; readonly act: number }[];
  /** From the cover: go on, or start again from the first snow. */
  begin(fresh?: boolean): Promise<void>;
  /** To a place of the map; goBack() ends it, and so does the way out of that place. */
  visit(id: string): Promise<void>;
  goBack(): Promise<void>;
  map(): MapView;
  /** Climbs that older copies of the game have left in this browser, the likeliest first. */
  oldClimbs(): readonly OldClimb[];
  /** What a long word or a climb file holds; null when it is none. */
  readClimb(text: string): OldClimb | null;
  /** Goes on with that climb. The one that was here is put aside. */
  load(c: OldClimb): Promise<void>;
}

declare module '../core/events' {
  interface Events {
    /** What she knows, carries or has noted has changed. */
    'book:changed': undefined;
    /** The leaf in her hand has changed. */
    'hand:changed': { id: string | null };
    /** A leaf in the open fan is under her pointer, has the keys, or is being dragged over the picture. null = none any more. Places may show what it would do (the gate of I-5). */
    'leaf:near': { id: string | null };
  }
}

/** Does nothing, politely. For tests and bots, and until the real interface is attached. */
export class NullUi implements UiPort {
  chooseLeaf(_a: FanAsk): Promise<FanAnswer> { return Promise.resolve(null); }
  spell(_a: SpellAsk): Promise<SpellAnswer | null> { return Promise.resolve(null); }
  choose(a: ChooseAsk): Promise<string | null> { return Promise.resolve(a.options[0]?.id ?? null); }
  dismiss(): void { /* nothing is open */ }
  say(_at: Anchor, _line: SayLine): Said { return { done: Promise.resolve(), close() { /* already gone */ } }; }
  narrate(_text: string): Promise<void> { return Promise.resolve(); }
  hush(): void { /* nothing is said */ }
  nudge(_n: Nudge | null): void { /* nothing */ }
  hover(_c: HoverCard | null): void { /* nothing */ }
  label(_l: WordLabel): void { /* nothing */ }
  leafGained(_l: LeafView): void { /* nothing */ }
  wordConfirmed(_w: BookWord): void { /* nothing */ }
  hint(_t: string, _s: 1 | 2 | 3, _at?: readonly Anchor[], _aim?: string): void { /* nothing */ }
  goal(_t: string | null): void { /* nothing */ }
  strip(_s: Strip | null): void { /* nothing */ }
  card(c: Card): Promise<string | void> { return Promise.resolve(c.options?.[0]?.id); }
  readCard(_c: ReadCard | null): void { /* nothing */ }
  caption(_t: string | readonly [string, string] | null): void { /* nothing */ }
  wayOut(_on: boolean): void { /* nothing */ }
}
