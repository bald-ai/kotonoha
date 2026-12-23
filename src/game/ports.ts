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
 *  8. Bots play with real clicks. Put data-k on everything clickable: leaf:<leaf id>, back, close, say, book, hint, menu, option:<id>, sign:<char>.
 */
import type { Vector3 } from 'three';
import type { V3 } from '../kit/geo';
import type { SceneId } from '../lang/types';

// ───────────────────────────────────────────────────────────────── both sides

/** A place in the world that DOM can follow: a point, or something that moves. Project it in app.late with app.cam.project(). */
export type Anchor = V3 | { readonly pos: Vector3; readonly lift?: number };
export type Script = 'kanji' | 'hira' | 'kata';
export type Speaker = 'stone' | 'river' | 'lantern' | 'robot' | 'frog' | 'child' | 'fox' | 'summit';

/** A leaf of washi with a sign on it. */
export interface LeafView {
  readonly id: string;
  /** Usually one sign, sometimes a word: 手紙. */
  readonly glyph: string;
  readonly script: Script;
  /** Id in src/lang words, when the leaf is a word. */
  readonly word?: string;
  /** She has not looked at it yet. */
  readonly isNew?: boolean;
  /** Where it is now: a tag or slot of this place. Undefined = in her bag. Leaves that hang elsewhere may be chosen too, they fly over. */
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
export type FanAnswer = { readonly leaf: string } | { readonly takeBack: true } | null;

export interface FuseAsk {
  readonly leaves: readonly LeafView[];
  /** Ask me what two or three leaves make. null = nothing to say, just let them drift apart. */
  try(ids: readonly string[]): { readonly char: string } | { readonly reason: string } | null;
}
export interface SpellAsk {
  readonly at?: Anchor;
  /** The sounds she owns. Each may be used as often as she likes. */
  readonly signs: readonly SignView[];
  /** rain = ゛, bubble = ゜, once she has them. */
  readonly marks: readonly ('rain' | 'bubble')[];
  readonly max: number;
  /** Call it on every change, so that the water can answer. */
  changed(text: string): void;
}
export interface WriteAsk {
  readonly char: string;
  readonly at?: Anchor;
  /** true = writing is what changes the world here (at most 15 times in the game). false = an invitation she can ignore. Both can be skipped. */
  readonly needed: boolean;
}
export interface ChooseAsk {
  readonly at?: Anchor;
  readonly text?: string;
  readonly options: readonly { readonly id: string; readonly text: string }[];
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
}
/** A word has come back: a small label at the thing for a few seconds. 山 · やま · mountain. Always the same size and place, it matters at the end. */
export interface WordLabel {
  readonly at: Anchor;
  readonly kanji?: string;
  readonly kana?: string;
  readonly meaning: string;
  readonly seconds?: number;
}
export interface Nudge {
  readonly text: string;
  /** The little ink drawing that does the real explaining. */
  readonly draw?: 'walk' | 'keys' | 'click' | 'drag' | 'hold' | 'book' | 'hint';
  readonly at?: Anchor;
}
export interface Card {
  readonly kind: 'act' | 'scene' | 'end';
  readonly act?: number;
  /** 山: the sign of the place, big. */
  readonly sign?: string;
  readonly title: string;
  readonly line?: string;
  /** Only for 'end'. */
  readonly options?: readonly { readonly id: string; readonly text: string }[];
}

export interface UiPort {
  // ── questions
  chooseLeaf(a: FanAsk): Promise<FanAnswer>;
  /** Join leaves in the hand. Resolves with the new character, null when she puts them away again. */
  fuse(a: FuseAsk): Promise<string | null>;
  /** Echo Pools. Resolves with the text when she lets it go into the water. */
  spell(a: SpellAsk): Promise<string | null>;
  /** The writing sheet. true = written, false = skipped. */
  write(a: WriteAsk): Promise<boolean>;
  choose(a: ChooseAsk): Promise<string | null>;
  /** Close every open question now; they resolve with null. */
  dismiss(): void;

  // ── statements: they leave by themselves and never block her
  say(at: Anchor, line: SayLine): Said;
  /** The narrator, one line at a time; a new line replaces the old one. Resolves when it has faded. */
  narrate(text: string, o?: { hold?: number }): Promise<void>;
  nudge(n: Nudge | null): void;
  hover(c: HoverCard | null): void;
  label(l: WordLabel): void;
  /** A leaf flies from the world into the bag. */
  leafGained(leaf: LeafView, from?: Anchor): void;
  /** Stamped into the book. */
  wordConfirmed(w: BookWord): void;
  /** What the fox is up to: step 1 look, 2 think, 3 show. */
  hint(text: string, step: 1 | 2 | 3): void;
  /** What she is trying to do, for the book and the pause page. null = nothing in particular. */
  goal(text: string | null): void;
  /** Resolves when it has left; for 'end' with the id of the option. */
  card(c: Card): Promise<string | void>;
}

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
export interface GamePort {
  // ── what she knows. Read it, never copy it
  leaves(): readonly LeafView[];
  book(): readonly BookPlace[];
  /** A sign (one character) or a word as it is written. null = she has never met it. */
  lookup(text: string): SignView | null;
  /** Her own note on a sign (the character) or a word (its id). '' removes it. */
  setGuess(key: string, text: string): void;
  /** The sounds she knows. */
  kana(): { readonly hira: ReadonlySet<string>; readonly kata: ReadonlySet<string> };
  /** One leaf on the tree for every word that has come back. */
  tree(): { readonly leaves: number; readonly of: number };
  /** Small prints with captions in her hand; `was` = the caption that has been crossed out. */
  pictures(): readonly { readonly id: string; readonly caption: string; readonly was?: string }[];
  /** '' while it is still blank. */
  envelope(): string;
  goal(): string | null;
  /** Everything that was said in this place, oldest first. */
  said(): readonly { readonly at: Anchor; readonly line: SayLine }[];

  // ── help: also key H and a click on the fox
  help(): { readonly step: 0 | 1 | 2 | 3; readonly text: string } | null;
  askHelp(): void;

  // ── the climb
  /** new = first visit · going = there is a saved climb · done = she has read the letter */
  climb(): 'new' | 'going' | 'done';
  /** Places she has been to, for the cover. */
  places(): readonly { readonly id: string; readonly title: string; readonly act: number }[];
  /** From the cover: go on, or start again from the first snow. */
  begin(fresh?: boolean): Promise<void>;
  visit(id: string): Promise<void>;
}

declare module '../core/events' {
  interface Events {
    /** What she knows, holds or has noted has changed. */
    'book:changed': undefined;
  }
}

/** Does nothing, politely. For tests and bots, and until the real interface is attached. */
export class NullUi implements UiPort {
  chooseLeaf(_a: FanAsk): Promise<FanAnswer> { return Promise.resolve(null); }
  fuse(_a: FuseAsk): Promise<string | null> { return Promise.resolve(null); }
  spell(_a: SpellAsk): Promise<string | null> { return Promise.resolve(null); }
  write(_a: WriteAsk): Promise<boolean> { return Promise.resolve(true); }
  choose(a: ChooseAsk): Promise<string | null> { return Promise.resolve(a.options[0]?.id ?? null); }
  dismiss(): void { /* nothing is open */ }
  say(_at: Anchor, _line: SayLine): Said { return { done: Promise.resolve(), close() { /* already gone */ } }; }
  narrate(_text: string): Promise<void> { return Promise.resolve(); }
  nudge(_n: Nudge | null): void { /* nothing */ }
  hover(_c: HoverCard | null): void { /* nothing */ }
  label(_l: WordLabel): void { /* nothing */ }
  leafGained(_l: LeafView): void { /* nothing */ }
  wordConfirmed(_w: BookWord): void { /* nothing */ }
  hint(_t: string, _s: 1 | 2 | 3): void { /* nothing */ }
  goal(_t: string | null): void { /* nothing */ }
  card(c: Card): Promise<string | void> { return Promise.resolve(c.options?.[0]?.id); }
}
