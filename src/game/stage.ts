/**
 * Stage: everything a scene needs to build puzzles. One per visit, made in build():
 *
 *   async build(ctx) {
 *     const g = stage(ctx);
 *     g.leaf({ sign: '川', at: [-2.4, 0.5, 8.8] });
 *     g.sign({ id: 'post', text: '川', at: [0, 1, 3], size: 0.4, style: 'carved' });
 *     g.set({ id: 'valley', tags: [{ id: 'falls', is: '川', at: [2.7, 2.3, 1], thing: 'broken bridge' }, …] });
 *   }
 *
 * docs/SYSTEMS.md has the whole list with examples. Everything here saves itself: a reload brings back leaves, tags, rings, stamps and progress.
 */
import { Matrix4, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Ground } from '../audio/names';
import type { Actor, Spot } from '../core/actor';
import { ease } from '../core/ease';
import { bus } from '../core/events';
import type { InteractDef, Interactable } from '../core/interact';
import type { SceneCtx } from '../core/scene';
import { beside, met, strike } from '../core/sight';
import { store } from '../core/store';
import { fx } from '../fx';
import { under } from '../fx/matter';
import { nodIf } from './greet';
import { KIND, type Col, type Kind, type V2, type V3 } from '../kit/geo';
import { ink } from '../ink/app';
import type { InkWrite } from '../ink/app';
import type { Item } from './bag';
import type { About } from './diary';
import { pictureOf } from './doodles';
import type { FoxMind } from './fox';
import { game } from './game';
import { Flame, type FlameDef } from './flame';
import { GOALS, type Goal } from './goals';
import { TagSet, type SetDef } from './hang';
import { joy } from './joy';
import { Ladder, type Step } from './ladder';
import { Look, type LookDef } from './look';
import { obey, room, type Asked, type Stuff } from './obey';
import type { Anchor, LeafView, Nudge, SayLine, Shown } from './ports';
import { Ring, type RingDef } from './ring';
import { doneRule, learnRule, RULES, type RuleId } from './rules';
import { safely } from './safely';
import { Sheets, type Sheet } from './sheets';
import { Signs, type SignDef, type WrittenSign } from './signs';
import { Plate, Slip, type PlateDef, type SlipDef } from './slips';
import { Voice, type SpeakerDef } from './speech';
import { Steles, type StelesDef } from './stele';
import { fill, hasStr, str, strs, type StrId } from './strings';

/** A place: a point, or something that moves (an actor, a beetle), with a height above it and a shift. */
export type Where = V3 | { readonly pos: Vector3; readonly lift?: number; readonly offset?: V3 };
export function whereTo(w: Where, out: Vector3): Vector3 {
  if ('pos' in w) { out.copy(w.pos); out.y += w.lift ?? 0; if (w.offset) { out.x += w.offset[0]; out.y += w.offset[1]; out.z += w.offset[2]; } return out; }
  return out.set(w[0], w[1], w[2]);
}
export const v3 = (v: Vector3): V3 => [v.x, v.y, v.z];

/** Anything a leaf can be brought to. */
export interface Target {
  readonly id: string;
  /** Middle, for clicks. Kept up to date by its owner. */
  readonly pos: Vector3;
  /** Middle of the paper that is drawn there, where that is not `pos`: from afar paper is never smaller than 50 px, and it grows downwards from its stem. The click area lies round it. */
  readonly mid?: Vector3;
  /** Where the leaf flies to. */
  readonly knot: () => V3;
  readonly size: number;
  readonly cord: number;
  readonly r?: number;
  /** Shown while dragging, only if it gives nothing away. */
  readonly name?: string;
  readonly stand?: V2;
  readonly only?: readonly string[];
  /** A second place that takes the same click and the same leaf: the stones on the ground under a leaf in the air, a disc that is larger than its hollow. */
  readonly foot?: { readonly pos: Vector3; readonly r: number };
  readonly purpose: 'hang' | 'set' | 'give' | 'change';
  /** The puzzle it belongs to is solved. */
  readonly over?: boolean;
  active(): boolean;
  /** It takes leaves, for the fun of it, but nothing here waits for one now: it does not glow, and does not call when she holds one. */
  idle?(): boolean;
  /** Busy for a moment only: a leaf waits in front of it. */
  soon?(): boolean;
  /** What is written on it now. */
  text(): string;
  /** Id of the leaf that is here. */
  current(): string | null;
  /** The leaf has arrived. The target keeps the sheet or frees it. */
  take(item: string, sheet: Sheet): Promise<void> | void;
  back?(): void;
  /** Clicked with empty hands. Default: open the fan. */
  touch?(): void;
  /** What a click gets while it is not active (InteractDef.not). Default: nothing is there. */
  readonly not?: InteractDef['not'];
  /** She has nothing to hang here yet. */
  flutter?(): void;
  /** She has a leaf in her hand (or not any more): an empty place lights up. */
  beckon?(on: boolean): void;
  /** The leaf over it snaps in, as if it hung there already ('' = it is gone again). */
  preview?(sign: string): void;
  /** The signs it waits for, as far as it can say. When she has none of them, a click leads to where one lies. */
  needs?(): readonly string[];
  /** This place can only mean one leaf (the sun's place in the sky): its sign. A click with nothing in her hand sends that one there. */
  sure?(): string | null;
  /** The thing that has lost its word. She asks an empty place with nothing in her hand: then the picture goes there first. Default: the place itself. */
  thing?(): Where | undefined;
}
/** Something the fox can help with. Sets, rings and looks register themselves; add your own with g.hint(). */
export interface Puzzle {
  readonly id: string;
  /** Can she work on it now, and is it not done yet? */
  open(): boolean;
  /** Where the fox should look, and how the thing is called in the hint line. It stands after “the”, whoever reads it is “you”: 'flat stone', 'end of your scarf'. */
  look(): { at: Where; thing: string } | null;
  /** Step 2: a clue and the thing it belongs to. The fox walks between them. */
  think?(): { a: Where; aName: string; b: Where; bName: string; line?: string } | null;
  /** The sign that is needed next. In step 2 the fox draws a small picture that turns into it. */
  sign?(): string | null;
  /** Step 3: does it. */
  show?(): Promise<void> | void;
  /** Your own act for step 1 (look) or 2 (think) instead of the fox walking there: things on the water, a fox in the bag. Return false for the usual. */
  act?(step: 1 | 2): boolean | void | Promise<boolean | void>;
  /** Own lines instead of the usual ones, one for each step: ids of strings. */
  readonly lines?: readonly (StrId | null)[];
  /** For the puzzle ledger (docs/GATE.md §5). */
  readonly about?: About | undefined;
  /** What she is to do here, when it changes while the puzzle stays the same one. The usual place for these lines is goals.ts. */
  goal?(): StrId | null;
  /** Several things of one kind belong to it: so many, and so many of them are done. The ribbon shows a small leaf for each (a set with two tags or more does it by itself). */
  count?(): { of: number; done: number } | null;
}
export interface LeafDef {
  sign: string;
  at: Where;
  id?: string;
  /** Metres. Default 0.42. */
  size?: number;
  /** Lies back: 0 = upright (default 0.25), 1.3 = nearly flat on the ground. */
  lean?: number;
  /** Hangs on a string of this length. */
  cord?: number;
  stand?: V2;
  when?: () => boolean;
  /** Before it comes off: peeled off the sand, pulled out of a hand. Then it does what every leaf does: up, large for a moment, down into the visible hand. */
  pick?: (sheet: Sheet) => unknown;
  /** It is THE next thing: gold round its edge, and it swings. */
  next?: boolean;
  /** Runs when she has taken it. */
  taken?: () => void | Promise<void>;
  /** 'the reeds', for the fox. */
  thing?: string;
}
/** How a rule is shown (Stage.show). A place is a name in this scene ('mountain/peak', 'ring:sky', 'leaf:山', 'look:B'), a point, or something that moves. */
export interface ShowOptions {
  /** The sign on the ghost leaf, or both signs when two go side by side. */
  leaf?: string | readonly string[];
  to?: string | Where | readonly (string | Where)[];
  /** Instead of `to`: things on the page, by their data-k ('spell:あ', 'bag'). Give `until` with it. */
  keys?: readonly string[];
  /** Default: the leaf as it lies on the page, else her hand. */
  from?: string | Where;
  /** She has done it. Default: a leaf is there, she has the leaf, she stands on the stone, she has walked. */
  until?: () => boolean;
  /** Seconds before it comes. Default 1.5. */
  after?: number;
  /** Metres: how large the thing is on which the sign lies down (rule 'picture'), or the place of the leaf when it has no size of its own. */
  size?: number;
  how?: Shown['how'];
  /**
   * The ghost shows WHICH leaf and WHERE. What is new in the first two places she is shown at once. From the third place on she finds that out by herself: the sentence and its small scene (with
   * other signs) stand on the ribbon at once, the ghost comes only after so many seconds in which nothing useful has happened (40), or when she asks the fox.
   */
  late?: number;
}
/** What is new in the first two places. */
const EARLY = new Set<RuleId>(RULES.filter((r) => ['prologue', 'a1s1', 'a1s2'].includes(r.place)).map((r) => r.id)), LATE = 40, LATE_AGAIN = 20;
export interface StageOptions {
  /** Titles: 'auto' (default) when she arrives, 'later' when you call g.card(). */
  card?: 'auto' | 'later';
  /** 'with' (default) walks with her · 'bag' rides in her bag, nose out · 'later' hidden until g.fox.show(...) or .follow() · 'none' */
  fox?: 'with' | 'bag' | 'later' | 'none';
  /** Most sheets of paper at once (tags, leaves, flying ones). Default 40. */
  sheets?: number;
  /** Most written characters. Default 80. */
  signs?: number;
  /** Signs that will appear only later: painted ahead of time. */
  warm?: string;
  /** What her steps sound like once the ground has its colour back (before that: paper; in snow: snow). See steps.ts. false = silence. */
  ground?: Ground | ((x: number, z: number) => Ground) | false;
}

const stages = new WeakMap<SceneCtx, Stage>();
/** The stage of a scene; made on the first call. */
export function stage(ctx: SceneCtx, o: StageOptions = {}): Stage { let s = stages.get(ctx); if (!s) { s = new Stage(ctx, o); stages.set(ctx, s); } return s; }
export const stageOf = (ctx: SceneCtx | null): Stage | null => (ctx ? (stages.get(ctx) ?? null) : null);

/** What a surface is, for words (obey.ts). */
const STUFF: Record<number, Stuff> = { [KIND.matte]: 'stone', [KIND.foliage]: 'tree', [KIND.water]: 'water', [KIND.waterfall]: 'water', [KIND.emissive]: 'lamp', [KIND.paper]: 'paper', [KIND.letter]: 'paper', [KIND.cloth]: 'cloth', [KIND.pattern]: 'cloth', [KIND.stone]: 'stone', [KIND.rock]: 'stone', [KIND.wood]: 'wood', [KIND.snow]: 'snow', [KIND.ground]: 'ground', [KIND.metal]: 'metal', [KIND.gold]: 'metal', [KIND.glass]: 'lamp', [KIND.sky]: 'sky', [KIND.cloud]: 'sky', [KIND.straw]: 'roof', [KIND.roof]: 'roof' };
const KINDS = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [v, k])) as Record<number, Kind>;
const t1 = new Vector3(), t2 = new Vector3(), spot = { x: 0, y: 0 };

/** An instruction while it is needed. left: a rule of the game, so many seconds more. */
type How = { -readonly [K in keyof Nudge]: Nudge[K] } & { until: () => boolean; left?: number };
const NONE: Signs['painted'] = [], NO_ROW: readonly string[] = [];
export class Stage {
  readonly sheets: Sheets;
  /** Wind from here to there: the dry brush line of src/fx, as thick on the screen wherever it blows. Resolves when it arrives. */
  readonly wind = {
    send: (from: V3, to: V3, o: { seconds?: number; bend?: V3; /** in pixels */ width?: number; delay?: number } = {}): Promise<void> => {
      const c = this.ctx, px = Math.max(0.5, c.cam.pixelsPerMetre((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2));
      return !fx ? c.wait(((o.seconds ?? 1.1) + (o.delay ?? 0)) * 0.72) : fx.wind(from, to, { ...o, width: Math.max(0.03, (o.width ?? 4) * 1.6 / px), quiet: true, leaves: c.reveal.strength(0) > 0.5 ? 2 : 0 });
    },
  };
  readonly place: string;
  readonly targets: Target[] = [];
  readonly sets: TagSet[] = [];
  readonly rings: Ring[] = [];
  readonly looks: Look[] = [];
  readonly voices: Voice[] = [];
  readonly saidHere: { at: Anchor; line: SayLine }[] = [];
  private readonly puzzles: Puzzle[] = [];
  private readonly things = new Map<string, Target>();
  private readonly ladder = new Ladder(game.prefs.help);
  /** Something is being shown for so many seconds: the fox keeps its hint to itself at least as long. */
  showing(seconds = 8): void { this.ladder.busy(seconds); }
  /** What she has tried did not help, twice, and she can not know why: the quiet line comes now, and not after a minute. */
  offer(): void { if (!this.ctx.app.input.locked && !this.looking) this.stuck(); }
  private written: Signs | null = null;
  private asking = 0;
  /** The fan is open for this one: which leaf? */
  asked: Target | null = null;
  /** She stands on this looking stone. */
  looking: Look | null = null;
  helpNow: { step: 0 | 1 | 2 | 3; text: string } | null = null;

  constructor(readonly ctx: SceneCtx, readonly o: StageOptions) {
    this.place = game.placeId(ctx); ctx.app.hush = 0;
    this.sheets = new Sheets(ctx, ink.atlas, o.sheets ?? 40);
    ctx.onUpdate((dt) => this.update(dt));
    // The fox answers when one clicks on it (or on her bag, while it rides there), like the key H. When there is nothing to help with, it only keeps its distance.
    const fox = game.foxMind, spot = new Vector3();
    ctx.interact({ id: 'fox', at: { pos: spot }, lift: 0, r: 0.4, remote: true, pointer: true, quiet: true, not: false, get priority() { return !fox.here ? -0.35 : fox.showing ? 0.3 : 0.05; }, label: str('hud.fox'), when: () => game.stage === this && fox.ctx === ctx && fox.spot(spot), use: () => { ctx.after(0.02, () => { if (this.current()) this.askHelp(); else void fox.shy(); }); } });
    ctx.on('word:named', () => this.progress()); ctx.on('scene:backdrop', () => { for (const s of this.sets) s.dressed(); });
    this.aims = GOALS[ctx.id]; ctx.on('scene:leave', () => { this.left = true; });
    if (o.warm) for (const c of o.warm) if (c.trim()) ink.atlas.slot(c);
  }

  // ───────────────────────────────────────── words and things in the world

  /** A leaf she can pick up. Not there any more when she has it. */
  leaf(d: LeafDef): Sheet {
    const id = d.id ?? d.sign, c = this.ctx, s = this.sheets.add({ at: v3(whereTo(d.at, t1)), glyph: d.sign, size: d.size ?? 0.42, lean: d.lean ?? 0.25, cord: d.cord ?? 0 });
    if ('pos' in d.at) { s.follow = d.at; s.offset.set(d.at.offset?.[0] ?? 0, (d.at.lift ?? 0) + (d.at.offset?.[1] ?? 0), d.at.offset?.[2] ?? 0); }
    const free = () => !game.bag.has(d.sign) && (d.when?.() ?? true), pos = new Vector3();
    s.visible = free(); if (d.next) s.gilt = 1; this.loose.push({ sign: d.sign, s, pos, free });
    c.onUpdate(() => { if (s.glyph !== d.sign) return; if (d.next && s.visible) { s.swing = 0.05 + 0.05 * Math.sin(c.time * 2.2); s.touch(); } const f = free(); if (f !== s.visible) { s.visible = f; if (f) { s.grow = 0.01; void s.growTo(1); } } if (f) this.sheets.middle(s, pos); });
    c.interact({ id: `leaf:${id}`, at: { pos }, lift: 0, r: 0.5, sign: d.sign, stand: d.stand, near: 1.1, priority: 0.3, remote: true, when: free, not: false, use: async () => { // one click, one deed: it comes at once, wherever she stands, and she goes where it was
      if (game.bag.has(d.sign)) return; this.after(pos, d.stand);
      audio.sfx('take', { pan: this.pan(v3(pos)) });
      s.follow = null;
      await d.pick?.(s);
      this.take(d.sign, v3(pos)); this.pull(d.sign); // up it goes, large for a moment, and down into her hand: the same for every leaf (src/ui/hand.ts, gained)
      await s.growTo(0, 0.12); s.free();
      await d.taken?.();
    } });
    if (d.thing) this.hint({ id: `leaf:${id}`, open: free, look: () => ({ at: d.at, thing: d.thing! }), show: () => { const i = c.items.get(`leaf:${id}`); if (i) void c.app.use(i); } });
    return s;
  }
  /**
   * Pressed where it lies, pulled, and let go over its place: one movement, and the leaf is in ("I have to drag a second time from the bottom": Tomas, 28 December). While the button or the finger is
   * down it hangs at the pointer like one out of the row. Let go where nothing takes it: into the row. Not pulled at all: into the row as well, as after every click.
   */
  private pull(id: string): void {
    const c = this.ctx, n = c.app.input, k = n.presses, x = n.x, y = n.y; if (!n.down) return; let on = false;
    const off = c.onUpdate(() => {
      const mine = n.presses === k; n.held = 0;
      if (mine && !on && game.bag.has(id) && Math.hypot(n.x - x, n.y - y) > 16) { on = true; game.hold(id); game.ui.pulled?.(id); }
      if (mine && n.down) return;
      off(); if (!on || game.held() !== id) return;
      if (mine) game.drop(id, n.x, n.y);
      if (game.held() === id) { game.ui.pulled?.(null); game.hold(null); }
    });
  }
  /** Give her something at once. */
  take(item: string | Item, from?: V3): boolean { const got = game.gain(item, from ? { at: from } : undefined); if (got) this.progress(); return got; }
  has(sign: string): boolean { return game.bag.has(sign); }
  /** Does she know what it means (kanji, word) or how it sounds (kana)? */
  knows(sign: string): boolean { return game.lex.knows(sign); }

  /** Something written in the world: carved, painted, luminous. She can point at it and see what she knows about it. */
  sign(d: SignDef): WrittenSign { return (this.written ??= new Signs(this, this.o.signs ?? 80)).add(d); }
  get signs(): Signs { return (this.written ??= new Signs(this, this.o.signs ?? 80)); }
  /** Signs that are part of a model: only the scene and we know where they are. */
  get painted(): Signs['painted'] { return this.written?.painted ?? NONE; }
  get written_(): Signs['painted'] { return this.written?.all ?? NONE; }
  /** Situations in which this sign stands here now, whether she has looked or not. */
  offered(sign: string): readonly string[] { return this.written?.offered(sign) ?? []; }

  /** Tags that ask "what is this?". Judged together, in silence, by the wind. */
  set(d: SetDef): TagSet { const s = new TagSet(this, d); this.sets.push(s); this.enlist(s); return s; }
  /** A gold ring that asks "what should this be?". The world obeys at once. */
  ring(d: RingDef): Ring { const r = new Ring(this, d); this.rings.push(r); this.enlist(r); return r; }
  /** A looking stone: from here the world spells something. */
  look(d: LookDef): Look { const l = new Look(this, d); this.looks.push(l); if (l.asks) this.enlist(l); return l; }
  /** Somebody who says something. */
  speaker(d: SpeakerDef): Voice { const v = new Voice(this, d); this.voices.push(v); return v; }

  /** Somebody or something that takes leaves (or things) from her hand: 火 for the lantern girl, soup for the stationmaster. Return false to send it back. */
  receiver(d: { id: string; at: Where; r?: number; stand?: V2; only?: readonly string[]; name?: string; when?: () => boolean; touch?: () => void; take: (item: string, glyph: string) => boolean | void | Promise<boolean | void> }): Target {
    const pos = whereTo(d.at, new Vector3()), t: Target = {
      id: `give:${d.id}`, pos, knot: () => v3(whereTo(d.at, t1)), size: 0.34, cord: 0, r: d.r ?? 0.7, purpose: 'give', active: d.when ?? (() => true), text: () => '', current: () => null, ...(d.name ? { name: d.name } : {}), ...(d.stand ? { stand: d.stand } : {}), ...(d.only ? { only: d.only } : {}), ...(d.touch ? { touch: d.touch } : {}),
      take: async (item, sheet) => { const glyph = game.bag.glyph(item); if (glyph) game.lex.see(glyph, `${this.place}:${d.id}`); const ok = await d.take(item, glyph); if (ok === false) { await sheet.shudder(0.4); await this.home(sheet); } else { await sheet.growTo(0, 0.25); sheet.free(); } },
    };
    if ('pos' in d.at) this.ctx.onUpdate(() => { whereTo(d.at, pos); });
    return this.addTarget(t);
  }
  /** One blank slip on a string that you judge yourself: the gate's question. What hangs there is saved. */
  slip(d: SlipDef): Slip { return new Slip(this, d); }
  /** A word on a pin that turns over when she clicks it: ある / いる. Pointing at it shows the card like any other sign. */
  plate(d: PlateDef): Plate { return new Plate(this, d); }

  /** One of the fourteen lights hides here (flame.ts, docs/design/fourteen-lights.md). Never needed for anything: no goal, no hint, and everything else wins the click. */
  flame(d: FlameDef): Flame { return (this.light = new Flame(this, d)); }
  light: Flame | null = null;

  /** Sentence stones: change a word and the world obeys. One tray for all stones of the place. */
  steles(d: StelesDef): Steles { const s = new Steles(this, d); this.stones.push(s); return s; }
  readonly stones: Steles[] = [];

  /** She has understood it, outside a set: the thing itself has shown her. '木', 'かわ', 'か'. `at` shows the label there; quiet = no stamp, no label. */
  confirm(texts: string | readonly string[], where: string, o: { at?: V3; quiet?: boolean; /** a present, not a riddle: many signs at once, told and not found out */ gift?: boolean } = {}): void { const l = typeof texts === 'string' ? [texts] : texts, s = `${this.place}:${where}`; if (o.gift) game.lex.gift(l, s); const news = !o.quiet && !!o.at && l.some((t) => !game.lex.knows(t)); game.confirm(l, s, o.at, o.quiet); this.progress(); if (o.at && !o.quiet) this.ctx.app.lens.look(o.at, 1.8); if (news) this.joy(o.at!, { color: game.tint(l[0]) }); }
  /** She has got something right here, in a puzzle of the place itself: a ring of light, flecks in the colour of the word, the picture breathes in (joy.ts). Tags, rings and confirm({ at }) do it by themselves; the sound is audio.yes(). */
  joy(at: Where, o: { size?: number; color?: Col; thing?: Vector3; r?: number } = {}): void { joy(this, v3(whereTo(at, t1)), o); }
  /** Somebody called a picture by its name (yo-ru! at 夜): the sound slot of the leaf fills. */
  sound(text: string, where: string): void { if (game.lex.sound(text, `${this.place}:${where}`)) { const w = game.lex.pageOf(text); if (w) game.ui.wordConfirmed(w); this.progress(); } }
  /** Something Japanese was in front of her without a sign object: a shadow on the sand, a puppet play. */
  saw(text: string, where: string, o: { heard?: boolean; words?: readonly string[] } = {}): void { game.lex.see(text, `${this.place}:${where}`, o); }

  /** Another thing one can click that means this target: the leaf in her hand and the one she drags go there, too. (Without it they would be a joke, or fly home.) */
  alias(id: string, t: Target): void { this.things.set(id, t); }
  /** Register anything that takes leaves. Sets and rings do it themselves. */
  addTarget(t: Target): Target {
    this.targets.push(t); this.things.set(t.id, t); if (t.foot) this.alias(`${t.id}:foot`, t);
    const asleep: { not?: InteractDef['not'] } = !('not' in t) ? { not: false } : t.not !== undefined ? { not: t.not } : {}; // (undefined on purpose: something is standing there)
    this.ctx.interact({ id: t.id, at: t.mid ? { pos: t.mid } : t, lift: 0, r: t.r ?? 0.55, remote: true, get quiet(): boolean { return t.idle?.() ?? false; }, priority: 0.2, ...(t.stand ? { stand: t.stand } : {}), when: () => t.active(), ...asleep, use: () => { this.touch(t); } }); // stand: with the keys it can be meant from there, too (interact.ts, nearest)
    if (t.foot) this.ctx.interact({ id: `${t.id}:foot`, at: { pos: t.foot.pos }, lift: 0, r: t.foot.r, remote: true, pointer: true, quiet: true, priority: 0.1, when: () => t.active(), ...asleep, use: () => { this.touch(t); } });
    return t;
  }

  /** Where something is on the screen, for the ear: -0.7 … 0.7. */
  pan(at: Where): number { const c = this.ctx, p = whereTo(at, t1); return c.cam.project(p.x, p.y, p.z, spot) ? Math.max(-1, Math.min(1, (spot.x / c.app.width) * 2 - 1)) * 0.7 : 0; }

  // ───────────────────────────────────────── the hand

  /** Where in this place is this leaf hanging right now? For the marks in the fan. */
  spotOf(item: string): string | null { for (const t of this.targets) if (t.current() === item) return t.id; return null; }
  targetAt(x: number, y: number, item = game.held()): Target | null {
    const c = this.ctx, i = c.items.pick(x, y, c.cam, c.app.input.touch), t = i && this.things.get(i.id), own = item && !this.looking ? this.catch?.(game.bag.glyph(item), x, y, t ?? null) : null;
    return own ? own : t && (t.active() || t.soon?.()) ? t : this.beside(x, y, item) ?? (this.looking?.tag && this.looking.tag.active() && this.looking.covers(x, y) ? this.looking.tag : null);
  }
  /** Letting go a little beside an empty place counts: 1.6 times its size, and more for a finger, which hides what it aims at. The nearest one. */
  private beside(x: number, y: number, item: string | null): Target | null {
    if (!item || this.looking) return null; const cam = this.ctx.cam, touch = this.ctx.app.input.touch; let best: Target | null = null, d = 1;
    for (const t of this.targets) {
      if (!t.beckon || !t.active() || t.current() || !cam.project(t.pos.x, t.pos.y, t.pos.z, spot)) continue;
      const half = Math.max(25, t.size * cam.pixelsPerMetre(t.pos.x, t.pos.y, t.pos.z) * 0.5), r = Math.max(touch ? 72 : 52, half * (touch ? 2.1 : 1.6)), q = Math.hypot(spot.x - x, spot.y - y) / r; if (q < d) { d = q; best = t; }
    }
    return best;
  }
  /**
   * The right leaf let go on the thing itself, whose empty place hangs beside it, is in as well: "I dropped the child's leaf right on the child, and it flew back without a word" (Lukas, 28 December).
   * Not while it is only held over it (that would be a way to find out without a try); and any other word does there what words do on things: it plays.
   */
  onThing(x: number, y: number, item: string | null): Target | null {
    if (!item || this.looking || x < 0) return null; const c = this.ctx, g = game.bag.glyph(item) || item; let best: Target | null = null, d = 1;
    for (const t of this.targets) {
      if (!t.thing || !t.active() || t.current() || !t.needs?.()?.includes(g)) continue; const at = t.thing(); if (!at) continue; const p = whereTo(at, t1); if (!c.cam.project(p.x, p.y, p.z, spot)) continue;
      const q = Math.hypot(spot.x - x, spot.y - y) / Math.max(c.app.input.touch ? 60 : 42, 0.8 * c.cam.pixelsPerMetre(p.x, p.y, p.z)); if (q < d) { d = q; best = t; }
    }
    return best;
  }
  /**
   * Set by a place where a leaf belongs to something large: "let go anywhere in the sky, and it is the sky's". Asked for every leaf that is over the picture, before anything else is:
   * sign, where on the page, and the empty place right under it, if there is one. What it returns takes the leaf (and lights up); null = the usual.
   */
  catch: ((sign: string, x: number, y: number, hit: Target | null) => Target | null) | null = null;
  /** A leaf dropped on something that is no target, but has an answer of its own (InteractDef.given), exactly as when she clicks it with the leaf in her hand. */
  answers(item: string, x: number, y: number): boolean { const i = this.ctx.items.pick(x, y, this.ctx.cam, this.ctx.app.input.touch); return i?.def.given?.(item) === true; }
  /** Something asks for this sign with a tag here, so only the wind may confirm it. */
  asksFor(sign: string): boolean { return this.sets.some((s) => !s.done && s.def.tags.some((t) => ([] as string[]).concat(t.is as string | string[]).includes(sign))); }
  private joinHooks: ((char: string, parts: readonly string[]) => boolean | void)[] = [];
  /** Signs joined in the hand. Return true when this place was waiting for it (then no other effect plays). */
  onJoin(fn: (char: string, parts: readonly string[]) => boolean | void): void { this.joinHooks.push(fn); }
  joined(char: string, parts: readonly string[]): boolean { let yes = false; for (const f of this.joinHooks) if (f(char, parts)) yes = true; return yes; }
  handChanged(id: string | null): void { this.looking?.lay(id ? game.bag.glyph(id) : ''); }
  /** A leaf is in her hand, or she drags one over the picture: every place that could take one lights up, one glint after the other, and the rest of the picture steps back. */
  lifted(id: string | null): void { if (!id) this.snap(null, null); if (this.up !== (id !== null)) { this.up = id !== null; this.beckon(this.up); if (this.up) { let i = 0; for (const t of this.targets) if (t.beckon && t.active() && !t.current() && !t.idle?.() && i < 5 && this.ctx.cam.project(t.pos.x, t.pos.y, t.pos.z, spot)) audio.sfx('glow', { pan: this.pan(v3(t.pos)), delay: 0.12 + 0.1 * i++ }); } } }
  private up = false;
  beckon(on: boolean): void { let any = false; for (const t of this.targets) { const yes = on && t.active() && !t.current() && !t.idle?.(); t.beckon?.(yes); any ||= yes && !!t.beckon; } this.ctx.app.hush = any ? 1 : 0; }
  private snapped: Target | null = null;
  /** Over an empty place the leaf snaps in, as if it hung there already. Returns whether it does. */
  snap(t: Target | null, item: string | null): boolean {
    const to = t && item && t.preview && t.active() && !t.current() ? t : null; if (to === this.snapped) return to !== null;
    this.snapped?.preview!(''); this.snapped = to; if (to) { to.preview!(game.bag.glyph(item!)); audio.sfx('near', { pan: this.pan(v3(to.pos)) }); } return to !== null;
  }
  /** This place works with signs from earlier ones: from the first moment on, and to its end. */
  private mixed = false;
  /**
   * What lies visibly in her hand (src/ui/hand.ts, the row): what she has found here, and what the open places of this place ask for. When that comes from earlier places, a few others lie beside it,
   * the ones this place would make a joke of first, so that nothing is given away. What hangs where it belongs is not in her hand any more. The newest last.
   */
  lying(most = 7): LeafView[] {
    if (!this.targets.length) return [];
    const all = game.leaves(), want = new Set<string>(), use = new Set<string>(), gone = new Set<string>();
    for (const s of this.sets) { if (s.usable) for (const t of s.tags) if (!t.fits) for (const g of t.right) want.add(g); for (const t of s.tags) if (t.fits && t.current()) gone.add(t.current()!); }
    for (const r of this.rings) { if (r.waits) for (const g of r.asks) want.add(g); if (r.usable) for (const g of r.obeys) use.add(g); }
    for (const t of this.targets) if (t.active() && t.only) for (const g of t.only) (t.only.length < 3 ? want : use).add(g);
    const sign = this.current()?.sign?.(); if (sign) want.add(sign);
    const wanted = (l: LeafView): boolean => want.has(l.glyph) || want.has(l.id), old = (this.mixed ||= all.some((l) => !l.found && (wanted(l) || this.sets.some((s) => s.tags.some((t) => t.right.includes(l.glyph))))));
    const rank = (l: LeafView, i: number): number => (wanted(l) ? 100 : 0) + (l.found && !gone.has(l.id) ? 40 : 0) + (old && !gone.has(l.id) && !l.found ? (use.has(l.glyph) ? 12 : 4) + (6 * i) / all.length : 0), in_ = game.bag.order(all).map((l, i) => ({ l, r: rank(l, i), i })).filter((x) => x.r > 0).sort((a, b) => b.r - a.r);
    // What nothing needs now lies further back, and paler: "strange, I used it already". (Not where others lie there only so that nothing is given away.)
    const sure = in_.filter((x) => x.r >= 40).length, n = Math.min(most, Math.max(sure, old ? 5 : 0)), idle = (l: LeafView): boolean => !old && !wanted(l) && l.glyph !== '' && this.knows(l.glyph);
    return in_.slice(0, n).sort((a, b) => Number(idle(b.l)) - Number(idle(a.l)) || a.i - b.i).map((x) => { const rest = idle(x.l), away = this.away.has(x.l.id); return rest || away ? { ...x.l, ...(rest ? { rest } : {}), ...(away ? { away } : {}) } : x.l; });
  }

  /** App.onClick: first say in every click on the picture. */
  click(i: Interactable | null, x: number, y: number): boolean {
    const held = game.held(), t = held && x >= 0 ? this.targetAt(x, y, held) ?? this.onThing(x, y, held) ?? undefined : i ? this.things.get(i.id) : undefined;
    if (i && this.light?.there && !this.looking && (i.id === 'flame' || (!held && (this.light.claims(i.id) || this.light.under(x, y))))) { this.light.touched(); return true; }
    const asked = this.asking > 0;
    if (asked && !t) game.ui.dismiss();
    const view = this.looking?.tag;                       // the use key on a looking stone means the one tag in that view, whatever stands next to her
    if (x < 0 && view?.active()) { if (held) { game.hold(null); void this.bring(view, held); } else if (!this.asking) void this.choose(view); return true; }
    if (held) {
      if (t && (t.active() || t.soon?.())) { void this.bring(t, held, 0); game.hold(null); return true; } // one click, one deed: it is there at once, she comes after it (soon: it waits in front of it)
      if (i?.def.given?.(held)) return true;              // it has answered: "no, not me". The leaf is still in her hand
      const only = this.looking?.tag;
      // In a view with one tag the thing she looks at means the tag, too: where the sign lies. Anywhere else nobody guesses for her: the leaf stays in her hand, the tag stirs.
      if (!i && only?.active()) { if (this.looking!.covers(x, y)) { game.hold(null); void this.bring(only, held); } else { only.flutter?.(); audio.sfx('leaf', { gain: 0.6 }); } return true; }
      if (this.looking || x < 0) { game.hold(null); if (i) this.joke(held, v3(i.pos), i.def.r ?? 0.7); return !!i || !!this.looking; }
      // Anything else: the word works on it, whatever it is (obey.ts). On things that have a use of their own once, and the hand is free again; otherwise the leaf stays in her hand, for the next one.
      const a = this.meant(held, i, x, y); if (i || !a || a.floor) game.hold(null);
      if (a) void this.word(held, a);
      return !!i || (!!a && !a.floor);                    // (on the ground it happens there, and she walks all the same)
    }
    // A close view, and a click on nothing in particular. There is one thing to do here: which leaf? When one hangs already, when it is done, or when there never was anything to do, she steps back (another leaf: a click on the tag).
    // The edges always lead out, like the mark. (Where her head follows the pointer, a click in the middle belongs to looking.)
    if (this.looking && !i) {
      const w = this.ctx.app.width, l = this.looking;
      if (x < w * 0.07 || x > w * 0.93) void l.leave(); else if (asked) return true; else if (view?.active() && !view.current()) void this.choose(view); else if (!l.def.update) void l.leave();
      return true;
    }
    return false;
  }
  /** What a word would be said to at this point of the picture: somebody, a thing and what it is made of, the ground, or the sky. */
  private meant(item: string, i: Interactable | null, x: number, y: number): (Omit<Asked, 'sign'> & { floor: boolean }) | null {
    const c = this.ctx, cam = c.cam, o = t1, d = t2, fox = this.fox; if (!game.bag.glyph(item)) return null; cam.ray(x, y, o, d);
    const me = met(c.player, o, d, 0.03), she = c.player.pos; // a word this place has for HER, let go exactly on her: also when the fox sits at her feet or she stands beside somebody (their rings are wider than they are)
    if (me < Infinity && this.self?.(game.bag.glyph(item)) && !c.actors.some((a) => a !== c.player && a.visible && met(a, o, d, 0) < me)) return { ctx: c, stuff: 'person', at: [she.x, she.y + c.player.eyeLevel * 0.6, she.z], size: 0.7, who: c.player, floor: false };
    if (i?.id === 'fox' && fox.here) { const p = fox.body.pos; return { ctx: c, stuff: 'fox', at: [p.x, p.y + 0.5, p.z], size: 0.6, who: fox.body, floor: false }; }
    const own = i && 'pos' in i.def.at ? i.def.at : null, there = own && c.actors.find((a) => a.greets && a.visible && a.pos === own.pos), who = there ?? c.app.someone(x, y) ?? (me < Infinity ? c.player : null);
    if (who) return { ctx: c, stuff: /hen|sparrow|crow|heron|duck|cat|koi|crab|beetle|turtle|croc/.test(who.name) ? 'animal' : 'person', at: [who.pos.x, who.pos.y + who.eyeLevel * who.scale * 0.6, who.pos.z], size: 0.7, who, floor: false };
    const h = strike(c, o, d), far = !!h && cam.pixelsPerMetre(h.x, h.y, h.z) < 11, kind = !h || far ? 'sky' : STUFF[h.kind] ?? 'stone', of = h ? KINDS[h.kind] : undefined; // (what is said to the far mountains is said to the whole place)
    if (i) return { ctx: c, stuff: kind === 'sky' ? 'stone' : kind, of, at: v3(i.pos), size: i.def.r ?? 0.7, floor: false };
    if (!h || kind === 'sky') { const k = cam.dist + 4; return { ctx: c, stuff: 'sky', at: [o.x + d.x * k, o.y + d.y * k, o.z + d.z * k], size: 2, floor: false }; }
    const f = c.nav.height(h.x, h.z, h.y, 0.4), floor = !Number.isNaN(f) && Math.abs(f - h.y) < 0.25, s = Math.max(0.7, Math.min(2.4, 46 / cam.pixelsPerMetre(h.x, h.y, h.z)));
    return { ctx: c, stuff: kind, of, at: [h.x - d.x * 0.1, h.y - d.y * 0.1 + (floor ? 0.25 : 0), h.z - d.z * 0.1], size: s, floor };
  }
  /** What a word does to HER in this place, wherever on her it is let go. null: nothing of its own, the joke that everybody knows. Set by a scene; asked before anything happens. */
  self: ((sign: string) => (() => Promise<unknown>) | null) | null = null;
  /** The leaf flies there, and whatever it is does what it says, for three seconds. A sign she cannot read yet says nothing: the leaf trembles and comes home. */
  private async word(item: string, a: Omit<Asked, 'sign'>): Promise<void> {
    if (!store.is('word.played')) store.set('word.played'); learnRule('word', true);
    const c = this.ctx, p = c.player as unknown as Actor & { act?: string | null; base?: string; play?(x: string): Promise<boolean> }, sign = game.bag.glyph(item), n = ++this.words, k = this.front(a.at);
    this.ladder.busy(); game.bag.look(item);
    if (!p.walking && a.who !== c.player) void p.turnTo([a.at[0], a.at[2]]); if (!p.walking && !p.act && p.base === 'stand') void p.play?.('reach');
    const s = this.sheets.add({ at: this.hand(), glyph: sign, size: 0.16 }), far = Math.hypot(k[0] - s.pos.x, k[1] - s.pos.y, k[2] - s.pos.z), px = c.cam.pixelsPerMetre(k[0], k[1], k[2]); audio.sfx('flutter'); fx?.trail(s, { kind: 'gold', every: Math.max(0.2, far / 14) });
    if (a.who && a.who !== c.player) a.who.regard(s, 1.6);
    if (this.knows(sign) && !(a.who === c.player && this.self?.(sign))) room({ ...a, sign }); // (a place with a word of its own for her has its own picture for it)
    await s.fly(k, Math.min(0.75, 0.3 + far * 0.03), { size: Math.max(0.34, 30 / px) });
    if (c.gone) return;
    const own = a.who === c.player ? this.self?.(sign) : null; if (own) { if (game.held() === item) game.hold(null); void s.growTo(0, 0.16).then(() => s.free()); await safely('herself', own); return; }
    if (!this.knows(sign)) { // … and the blank tag beside it stirs: perhaps she meant that
      let near: Target | null = null, d = 3.5; for (const t of this.targets) { const q = t.active() ? Math.hypot(t.pos.x - a.at[0], t.pos.y - a.at[1], t.pos.z - a.at[2]) : 9; if (q < d) { d = q; near = t; } } near?.flutter?.();
      await s.shudder(0.35); await this.home(s); return; }
    c.app.ripple(k[0], k[1], k[2], Math.max(0.5, 40 / px)); void s.growTo(0, 0.16).then(() => s.free());
    if (n === this.words || a.stuff === 'sky') await safely('a word', () => obey({ ...a, sign }));
    // Every word ends alike, whatever it did: the same soft sound, and the leaf flutters back into her hand. That was play, and not "nearly right" (in I-5, II-1, IV-2 the hour and the water are the puzzle).
    if (!c.gone && n === this.words && !c.app.input.locked) await this.home(this.sheets.add({ at: k, glyph: sign, size: Math.max(0.3, 26 / px) }));
  }
  private words = 0;
  private readonly pricked: { t: number; who: Actor | null; x: number; y: number; z: number } = { t: 0, who: null, x: 1e9, y: 0, z: 0 };
  /** She comes past with a word in her hand (or drags it over the picture): whatever could answer to it pricks up its ears. Nobody has to be told that one may call everything. */
  prick(x: number, y: number): void {
    const c = this.ctx, a = c.app, p = this.pricked; if (this.looking || this.asking || a.input.locked || c.time - p.t < 0.24) return; p.t = c.time;
    for (const t of this.targets) if (t.active() && !t.current()) { p.who = null; p.x = 1e9; return; } // a tag is waiting for a leaf: then only the tag stirs, nothing on the way there leads the eye away
    const who = a.someone(x, y), it = who ? null : under(c, x, y); if (!who && !it) { p.who = null; p.x = 1e9; return; }
    if (who ? who === p.who : !p.who && Math.hypot(it!.at[0] - p.x, it!.at[1] - p.y, it!.at[2] - p.z) < Math.max(1.1, it!.size * 1.7)) return;
    p.who = who; if (who) { who.regard(c.player, 1.6); p.x = 1e9; a.ripple(who.pos.x, who.pos.y + who.eyeLevel * who.scale * 0.8, who.pos.z, 0.22); } else { [p.x, p.y, p.z] = it!.at; a.ripple(p.x, p.y, p.z, Math.min(0.5, it!.size * 0.4)); }
    audio.sfx('leaf', { gain: 0.16, pitch: 5 });
  }
  /** She calls whatever is there by a word she carries, by dropping the leaf on it: a thing, somebody, the ground, the sky. false = there is nothing to call. */
  call(item: string, i: Interactable | null, x: number, y: number): boolean { if (this.looking || this.ctx.app.input.locked) return false; const a = this.meant(item, i, x, y); if (!a) return false; void this.word(item, a); return true; }
  /** She called something what it isn't. A known word makes it try for two seconds, an unknown one says nothing. */
  joke(item: string, at: V3, size: number): void {
    const g = game.bag.glyph(item);
    if (g && this.knows(g) && game.gag) void game.gag(g, { at, size, ctx: this.ctx }); else { audio.sfx('leaf'); this.fox.shrug(); }
  }
  touch(t: Target): void {
    const held = game.held();
    if (held) { game.hold(null); void this.bring(t, held); return; }
    if (t.touch) { t.touch(); return; }
    void this.choose(t);
  }
  /**
   * An empty place is asked with nothing in her hand. First she LOOKS: what is it that has lost its word here? From the looking stone that belongs to it, when there is one, with
   * the sign in grey over the thing; else the picture goes to the thing, and the thing stirs. Then: which leaf? She keeps walking there meanwhile.
   */
  async choose(t: Target): Promise<void> {
    let leaves: readonly LeafView[] = game.leaves({ only: t.only, at: t.id }); const current = t.current();
    game.ui.dismiss();
    // Never a close picture, and never a question, without the leaf for it: first the way to that leaf. (The judge, 28 December: "six clicks did nothing", in front of the mountain with empty hands.)
    if (!current) { const need = t.needs?.() ?? []; if (need.length && !leaves.some((l) => need.includes(l.glyph) || need.includes(l.id))) { await this.missing(t, need); return; } }
    if (!current && !this.looking) { const view = this.looks.find((l) => l.tag === t && l.ready); if (view) { await view.enter(); if (this.looking !== view || !t.active()) return; } else this.regard(t); }
    // Only one leaf lies in her hand that this could be: then she means that one. One click, one deed. (Petra, 28 December: "I clicked it and it does NOT go in. She only walks.")
    if (!current && t.beckon) { const l = this.lying().filter((x) => !x.rest && !x.away), sure = t.sure?.(), one = sure ? leaves.filter((x) => x.glyph === sure) : l.length === 1 ? leaves.filter((x) => x.id === l[0].id) : []; if (one.length) leaves = one.slice(0, 1); }
    this.approach(t);
    if (!leaves.length && !current) { t.flutter?.(); audio.sfx('leaf'); return; }
    this.asking++; this.asked = t; this.ladder.busy();
    try {
      const a = await game.ui.chooseLeaf({ leaves, at: t, ...(current ? { current } : {}), purpose: t.purpose });
      if (!a || !(t.active() || t.soon?.())) return;
      if ('takeBack' in a) { t.back?.(); audio.sfx('unhang'); return; }
      await this.bring(t, a.leaf, a.sent);
    } finally { this.asking--; if (this.asked === t) this.asked = null; }
  }
  /** What has just got its word back: no paper lies on it while its colour comes, least of all its own card (onscreen.ts). */
  subject: { readonly x: number; readonly y: number; readonly z: number; readonly k: number; readonly until: number } | null = null;
  /** Leaves that lie in this place, or will. */
  private readonly loose: { readonly sign: string; readonly s: Sheet; readonly pos: Vector3; readonly free: () => boolean }[] = [];
  /** She asks an empty place, and the leaf for it is not in her hand yet: it hops and glitters where it lies, she and the fox look at it, and when it is outside the picture, the picture goes there. When it cannot be had yet, the thing itself answers. */
  private async missing(t: Target, need: readonly string[]): Promise<void> {
    const c = this.ctx; if (this.looking) { await this.looking.leave(); if (game.stage !== this) return; }
    const l = this.loose.find((x) => need.includes(x.sign) && x.free()); t.flutter?.(); this.ladder.busy();
    if (!l) { this.regard(t); void this.fox.do('tilt'); return; }
    const p = l.pos.clone(), at = l.s.follow ? l.s.offset : l.s.pos, y = at.y; audio.sfx('glow', { pan: this.pan(v3(p)) }); audio.sfx('leaf', { gain: 0.6, delay: 0.1 }); fx?.sparkle(v3(p), { size: Math.max(0.6, l.s.size * 1.6), quiet: true }); c.app.ripple(p.x, p.y, p.z, 0.6);
    c.player.regard({ pos: p, eyeLevel: 0 }, 2.2); if (this.fox.here) void this.fox.pointAt(p.clone()); if (c.cam.project(p.x, p.y, p.z, spot) && spot.x > 0 && spot.x < c.app.width && spot.y > 0 && spot.y < c.app.height * 0.94) c.app.lens.look(p, 2.4, 1.2); else void this.glance([v3(p), v3(t.pos)]);
    await c.tween(1.1, (k) => { if (l.s.glyph !== l.sign) return; at.y = y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.30 * (1 - 0.55 * k); l.s.touch(); }, ease.linear); if (l.s.glyph === l.sign) { at.y = y; l.s.touch(); }
  }
  /** The thing that has lost its word: the picture goes there for a moment, it stirs, and the empty place calls. */
  private regard(t: Target): void {
    const c = this.ctx, a = c.app, at = whereTo(t.thing?.() ?? v3(t.pos), new Vector3()), far = Math.min(6, at.distanceTo(t.pos));
    a.lens.look(at.clone().add(t.pos).multiplyScalar(0.5), 2.4, far + 1); a.touch.pop(at, 1, c.cam); a.ripple(at.x, at.y, at.z, 0.6); audio.sfx('leaf', { gain: 0.6 });
    t.flutter?.(); t.beckon?.(true); c.after(2.4, () => { if (!game.held() && this.asked !== t) t.beckon?.(false); });
  }
  private toward: Target | null = null;
  private approach(t: Target): void { if (!this.looking && !(this.ctx.player.walking && this.toward === t)) this.after(t.pos, t.stand, t); } // (she is on her way there)
  /** The leaf is quicker than she is: she comes after it. */
  private after(at: Vector3, stand?: V2, t: Target | null = null): void {
    const p = this.ctx.player, d = Math.hypot(at.x - p.pos.x, at.z - p.pos.z), face = v3(at), go = (to: V2 | V3, near = 0): void => { this.toward = t; void p.walkTo(to, { near, face }).then(() => { if (this.toward === t) this.toward = null; }); };
    if (stand) { if (Math.hypot(stand[0] - p.pos.x, stand[1] - p.pos.z) > 0.3) go(stand); return; }
    const side = beside(this.ctx, p, at, 1.5, 2.4); // where she can be seen
    if (side) go(v3(side), 0.05); else if (d > 2.4) go([at.x, p.pos.y, at.z], 1.5); else void p.turnTo([at.x, at.z]);
  }
  /** Her hand. */
  hand(): V3 { const p = this.ctx.player; return [p.pos.x + Math.sin(p.yaw) * 0.25, p.pos.y + 0.72, p.pos.z + Math.cos(p.yaw) * 0.25]; }
  /** Leaves on their way right now. */
  flying = 0;
  /** The leaf flies from her hand to the target. sent: it is on its way over the page already and arrives in so many seconds; 0 = it has been let go right there. */
  async bring(t: Target, item: string, sent?: number, from?: { at: V3; size: number }): Promise<void> { this.flying++; this.leave(item, 1); try { await this.carry(t, item, sent, from); } finally { this.flying--; this.leave(item, -1); } }
  /** Where on the page she holds this leaf, as a place in the world: at the pointer, or in the row. Else null. For a leaf that goes where it belongs by itself. */
  heldAt(item: string): { at: V3; size: number } | null {
    const c = this.ctx, cam = c.cam, q = c.app.input, mine = game.held() === item && !q.touch && q.over, l = mine ? { x: q.x, y: q.y, size: c.app.height * 0.1 } : game.ui.lies?.(item) ?? null; if (!l) return null;
    const o = new Vector3(), d = new Vector3(); cam.ray(l.x, l.y, o, d); o.addScaledVector(d, Math.max(2, cam.dist * 0.4)); const size = l.size / Math.max(1, cam.pixelsPerMetre(o.x, o.y, o.z)); return { at: [o.x, o.y + size * 0.44, o.z], size };
  }
  private async carry(t: Target, item: string, sent?: number, from?: { at: V3; size: number }): Promise<void> {
    if (!t.active() && !t.soon?.()) return;
    this.approach(t); this.ladder.busy();
    game.quiet(t.id); game.bag.look(item);
    if (this.looking?.tag === t) this.looking.dwell(game.bag.glyph(item));
    if (sent) await this.ctx.wait(sent);
    const s = this.sheets.add({ at: from?.at ?? this.hand(), glyph: game.bag.glyph(item), size: from?.size ?? 0.16 }), k = this.front(t.knot()), d = Math.hypot(k[0] - s.pos.x, k[1] - s.pos.y, k[2] - s.pos.z);
    if (sent === undefined) { audio.sfx('flutter'); fx?.trail(s, { kind: this.ctx.reveal.strength(0) > 0.5 ? 'leaf' : 'ink', every: Math.max(0.2, d / 14) }); await s.fly(k, Math.min(0.9, 0.4 + d * 0.04), { size: t.size, cord: t.cord }); } else s.set({ at: k, size: t.size, cord: t.cord });
    while (!t.active() && t.soon?.() && !this.ctx.gone) await this.ctx.wait(0.2);
    if (!t.active()) { await this.home(s); return; }
    await t.take(item, s);
    this.progress();
  }
  /** A hand's breadth in front of it, seen from the camera: an arriving leaf never slides behind the paper that is there. */
  private front(k: V3): V3 { const e = this.ctx.cam.cam.position, l = Math.hypot(e.x - k[0], e.y - k[1], e.z - k[2]) || 1; return [k[0] + ((e.x - k[0]) / l) * 0.06, k[1] + ((e.y - k[1]) / l) * 0.06, k[2] + ((e.z - k[2]) / l) * 0.06]; }
  /** Leaves that hang somewhere and have not been answered yet, or are on their way back: how many of each. */
  private readonly away = new Map<string, number>();
  private leave(id: string, by: 1 | -1): void { const n = (this.away.get(id) ?? 0) + by; if (n > 0) this.away.set(id, n); else this.away.delete(id); game.ui.hands?.(by < 0 ? id : undefined); }
  /** Back into her hand: into its place in the row at the lower edge, or, when that is not to be seen, to herself. quiet: its sound has been made already (the no of a wrong leaf). */
  async home(s: Sheet, quiet = false): Promise<void> {
    const id = s.glyph, c = this.ctx, cam = c.cam, at = game.ui.lies?.(id), over = quiet && c.app.lens.on ? 1 : 0; if (!quiet) audio.sfx('take', { gain: 0.6 }); this.leave(id, 1); // (a wrong one turns over once on its way)
    try {
      if (at) { const o = new Vector3(), d = new Vector3(); cam.ray(at.x, at.y, o, d); o.addScaledVector(d, Math.max(2, cam.dist * 0.55)); const size = at.size / Math.max(1, cam.pixelsPerMetre(o.x, o.y, o.z)); await s.fly([o.x, o.y + size * 0.44, o.z], 0.55, { size, up: o.distanceTo(s.pos) * 0.12, over }); }
      else await s.fly(this.hand(), 0.6, { size: 0.14, up: 0.6, over });
    } finally { this.leave(id, -1); }
    s.free(); audio.sfx('caught');
  }

  // ───────────────────────────────────────── writing

  /** The writing moment. `stroke(i, last)` runs as each stroke comes to rest: let it wake its own piece of the world. */
  async brush(char: string, o: InkWrite & { stroke?: (i: number, last: boolean) => void } = {}): Promise<void> {
    const { stroke, ...rest } = o;
    game.ui.dismiss(); game.hold(null); this.looking?.dwell('');
    store.add('brushed');
    const alone = game.prefs.brush === 'skip'; // "Leave it to the fox": the brush writes by itself
    let written = false; if (!alone) this.show('write', { until: () => written, after: 1 });
    ink.pad.free = game.prefs.brush === 'free';
    try {
      await ink.write(char, { ...rest, color: rest.color ?? game.tint(char), hooks: { ...rest.hooks, ready: () => { if (alone) ink.pad.hold(true); rest.hooks?.ready?.(); }, settle: (i, last) => { rest.hooks?.settle?.(i, last); written = true; stroke?.(i, last); } } });
    } finally { written = true; if (alone) ink.pad.hold(false); }
    this.progress();
  }

  // ───────────────────────────────────────── story: flags, lines, goals

  /** `when` functions ask for flags every frame: the long names are put together only once. */
  private readonly keys = new Map<string, string>();
  private key(name: string): string { let k = this.keys.get(name); if (k === undefined) this.keys.set(name, (k = `${this.ctx.id}.${name}`)); return k; }
  /** One-time facts of this place: g.mark('river'), g.is('river'). Marking counts as progress and saves. */
  mark(name: string, value: boolean | number | string = true): void { if (store.get(this.key(name)) === value) return; store.set(this.key(name), value); this.progress(); }
  is(name: string): boolean { return store.is(this.key(name)); }
  num(name: string): number { return store.num(this.key(name)); }
  /** Runs fn once per climb. */
  once(name: string, fn: () => void | Promise<void>): void { if (this.is(name)) return; this.mark(name); void fn(); }
  /** A line of the narrator (docs/STORY.md). Shown once, one after another, never in the way. */
  tell(id: StrId, o: { vars?: Record<string, string>; again?: boolean; hold?: number; high?: boolean } = {}): Promise<void> { return game.tell(id, o); }
  /** A remark beside the story, said again after a while: several take turns. Silent while anybody else is telling something (asleep.ts). For the lines of docs/acts/answers.md. */
  remark(...say: StrId[]): boolean { return game.asleep.remark(say); }
  /** Instructions that are still needed; the newest one stands on the ribbon. */
  private readonly hows: How[] = [];
  /** HOW she does it: the second line of the ribbon, with a small drawing. Comes `after` seconds (1.5) when it is still needed, stays until `until` is true, and never again in this climb. */
  nudge(id: StrId, o: { draw?: Nudge['draw']; /** what it is about: a click on the ribbon looks there */ at?: Where; until: () => boolean; after?: number; /** runs in the moment in which it begins to write itself */ shown?: () => void; /** (gone: a remark that teaches nothing, without a drawing, is not said any more) */ seconds?: number }): void {
    if (store.is(`nud.${id}`) || this.asked_.has(id) || (o.seconds && !o.draw)) return; this.asked_.add(id); // (a place may ask at every visit of the pool: it is still the same one)
    void (async () => {
      const c = this.ctx; await c.opened; await c.wait(o.after ?? 1.5); if (c.gone) return;
      if (!o.until()) {
        // The first time it is news: the box blinks, and `shown` runs. When it only comes back from under a newer one it is there without a word.
        const t = `${id}.touch`, n: How = { id, text: str(id), ...(hasStr(t) ? { touch: str(t) } : {}), ...(o.draw ? { draw: o.draw } : {}), ...(o.at ? { at: o.at } : {}), shown: () => { if (n.quiet) return; n.quiet = true; o.shown?.(); }, until: o.until }; this.hows.push(n); this.tellHow();
        await c.until(() => o.until()); const i = this.hows.indexOf(n); if (i >= 0) this.hows.splice(i, 1); if (c.gone) return; this.tellHow();
      }
      store.set(`nud.${id}`); this.asked_.delete(id);
    })();
  }
  private readonly asked_ = new Set<string>();
  private readonly offered_ = new Set<string>(); private asks = 0;
  /**
   * STUCK. Nobody helps unasked: once per puzzle one quiet line hangs on the ribbon, "Stuck? Click the fox.", and the fox looks up at her. It goes when she has asked or when something useful
   * has happened. (Where no fox is in the picture the line itself is what she clicks; it always answers.)
   */
  private stuck(): void {
    const p = this.current(), f = this.fox, c = this.ctx; if (!p || this.offered_.has(p.id)) return; this.offered_.add(p.id);
    const at = new Vector3(), there = f.spot(at), q = this.question, asked = this.asks, done = (): boolean => !p.open() || this.question !== q || this.asks !== asked;
    const n = { id: 'nud.stuck', text: str(there ? 'nud.stuck' : 'nud.stuck.here'), ...(there ? { touch: str('nud.stuck.touch') } : {}), draw: 'hint' as const, quiet: true, until: done };
    this.hows.push(n); this.tellHow(); if (f.here) { f.look(c.player); void f.do('tilt'); c.app.ripple(at.x, at.y, at.z, 0.5); }
    void c.until(done).then(() => { const i = this.hows.indexOf(n); if (i >= 0) this.hows.splice(i, 1); if (!c.gone) this.tellHow(); });
  }
  /** What stands on the second line now. */
  get how(): Nudge | null { return this.hows[this.hows.length - 1] ?? null; }
  private tellHow(): void { if (game.stage === this) game.ui.nudge(this.how); }
  /**
   * WHAT she is to do now: the ribbon at the upper left and the pause page. g.goal('goal.1-2.a'), and with several things of one kind g.goal('goal.1-2.c', { of: 4, done: () => n }): four small
   * leaves behind the line, n of them full (asked again and again, never call for it); or { count: 'set:family' }: the tags of that set, or what the count() of that puzzle says. `at`: what a
   * click on the ribbon looks at, when it is not what the fox would look at.
   * Only for places that are not in goals.ts. A place that she has left has nothing to say any more.
   */
  goal(line: StrId | (string & Record<never, never>) | null, o: { of?: number; done?: () => number; count?: string; at?: Where } = {}): void { this.many = o.of ? { of: o.of, done: o.done ?? ((): number => 0) } : null; this.mine = o.count ? [o.count] : NO_ROW; this.goalAt = o.at ?? null; this.stand(line, this.mine); }
  private many: { of: number; done: () => number } | null = null; private mine: readonly string[] = []; private goalAt: Where | null = null; private line: string | null = null; private readonly stood = new Set<string>();
  /**
   * A RULE of the game that is no instruction ("Every sign is a small picture. Find the thing it shows."): on the second line of the ribbon, with a gold leaf, once in a climb. It stays for so many
   * seconds as she can see it (films do not count), or until she has done something useful: then she does not need it. What she is to do goes on standing above it.
   */
  rule(id: StrId, seconds = 7): Promise<void> {
    if (this.left || store.is(`nud.${id}`)) return Promise.resolve(); store.set(`nud.${id}`); const c = this.ctx, u = this.useful, n: How & { left: number } = { id, text: str(id), rule: true, left: seconds, until: () => n.left <= 0 || (this.useful !== u && n.left < seconds - 2.5) };
    this.hows.push(n); this.tellHow(); return c.until(() => n.until()).then(() => { const i = this.hows.indexOf(n); if (i >= 0) this.hows.splice(i, 1); if (!c.gone) this.tellHow(); });
  }
  private useful = 0;
  /** So many small leaves behind the line have all been full. */ private brim = 0;
  /** The line that stands on the ribbon. row: the puzzles it is about, when goals.ts says so. */
  private stand(line: string | null, row: readonly string[]): void {
    if (this.left) return; const t = line && hasStr(line) ? str(line as StrId) : line, news = t !== this.line, back = news && t !== null && this.stood.has(t); let n = t === null ? null : this.counted(row); if (news || n?.of !== this.brim) this.brim = 0; if (n && this.brim) n = { of: n.of, done: n.of }; else if (n && n.done >= n.of) this.brim = n.of; /* (what was full stays full until another line comes, also when the scene has cleared the table already) */ this.line = t; this.lineId = line; if (t) this.stood.add(t); if (news) this.fresh = t !== null && !back ? { for: 0, till: this.ctx.time + 9 } : null;
    game.setGoal(t, { ...(n ?? {}), ...(back ? { back } : {}) });
  }
  /**
   * THE THING IS IN THE PICTURE WHEN THE RIBBON NAMES IT. A new line, and what it is about lies outside (two lanterns on a cliff, a plough, a crow): as soon as the picture stands still and
   * nobody acts, it goes there once for three seconds, as it does when she clicks the ribbon. (Filip: "the task names something that is not in the picture. This happened four times. I would have closed the game here.")
   */
  /** What a line NAMES, when that is not what the fox would look at first ("Get the dot from the crow": he looks at the line she needs, she looks for a crow). For the rule below, and for a click on the ribbon. */
  names(o: Partial<Record<StrId, Where | (() => Where | null)>>): void { Object.assign(this.lineAt, o); }
  private readonly lineAt: Partial<Record<string, Where | (() => Where | null)>> = {}; private lineId: string | null = null;
  private get spoken(): Where | null { const n = this.lineId ? this.lineAt[this.lineId] : undefined, w = typeof n === 'function' ? (n as () => Where | null)() : n ?? null; return w ?? this.goalAt ?? this.current()?.look()?.at ?? null; }
  private fresh: { for: number; till: number; x?: number; y?: number; aim?: number } | null = null; /** for the tests: which lines the picture had to go and look for. */ readonly shown: string[] = [];
  private showIt(dt: number): void {
    const f = this.fresh; if (!f) return; const { cam, app, player, time } = this.ctx, p = this.current(), at = this.spoken; if (app.input.locked) { f.till += dt; f.for = 0; return; } /* (a line that comes at the beginning of a film is read after it: 9 s of HER picture) */ if (time > f.till) { this.fresh = null; return; }
    if (!at || cam.moving || player.walking || player.gait > 0.05 || this.looking || this.flying || app.using || cam.shot.eye) { f.for = 0; return; }
    const i = app.input; if (Math.hypot(i.x - (f.x ?? i.x), i.y - (f.y ?? i.y)) > 6 && (f.aim ?? 0) < 3) f.for = 0; f.x = i.x; f.y = i.y; f.aim = (f.aim ?? 0) + dt; // (a hand that is aiming keeps its picture, for three seconds at most)
    if ((f.for += dt) < 0.8) return; this.fresh = null; if (/\bFind\b/.test(this.line ?? '') && !(this.lineId && this.lineAt[this.lineId])) return; /* (what she has to find she is not shown: names() says what the line is about, or nobody does) */ const v = whereTo(at, new Vector3()), q = { x: 0, y: 0 }; if (cam.project(v.x, v.y, v.z, q) && q.x > app.width * 0.02 && q.x < app.width * 0.98 && q.y > app.height * 0.03 && q.y < app.height * 0.97) return; if (this.lately(v)) return;
    this.shown.push(`${this.line ?? ''} > ${p?.look()?.thing ?? 'what the scene names'}`); void this.glance([at], 3.2).then(() => { if (this.ctx.gone) return; whereTo(at, v); const k = Math.max(0.5, 46 / cam.pixelsPerMetre(v.x, v.y, v.z)); this.ctx.after(1.3, () => { app.ripple(v.x, v.y, v.z, k); fx?.sparkle(v3(v), { size: k * 1.3, quiet: true }); }); });
  }
  /** The pictures of the last ten seconds that stood still. Whatever was in them for four seconds she has seen: nobody takes her there again. */
  private readonly past = Array.from({ length: 25 }, () => ({ t: -99, m: new Matrix4() })); private pastN = 0; private readonly pastV = new Vector3();
  private still(): void { const { cam, time } = this.ctx; if (cam.moving) return; const q = this.past[this.pastN++ % this.past.length]; q.t = time; q.m.multiplyMatrices(cam.cam.projectionMatrix, cam.cam.matrixWorldInverse); }
  private lately(v: Vector3): boolean { let n = 0; for (const q of this.past) { if (this.ctx.time - q.t > 10) continue; const p = this.pastV.copy(v).applyMatrix4(q.m); if (p.z < 1 && Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.92) n++; } return n >= 10; }
  /** How many of the things this line is about are done? row: the puzzles of this line; the first one that has something to count, best one that is open. */
  private counted(row: readonly string[]): { of: number; done: number } | null {
    if (this.many) return { of: this.many.of, done: this.many.done() }; let p: Puzzle | null = null; for (const q of this.puzzles) if (row.includes(q.id) && this.countOf(q)) { p = q; if (q.open()) break; } return p && this.countOf(p);
  }
  private countOf(p: Puzzle): { of: number; done: number } | null { if (p.count) return p.count(); if (!(p instanceof TagSet) || p.tags.length < 2) return null; let n = 0; for (const t of p.tags) if (p.done || p.set.isRight(t.def.id)) n++; return { of: p.tags.length, done: n }; }
  private left = false; private aimed = -1; private own: StrId | null | undefined; private readonly aims: readonly Goal[] | undefined;
  /** The line of the open puzzle; while nothing is open the last one whose time has come, and never an earlier one (goals.ts). */
  private aim(): void {
    const l = this.aims, now = (r: Goal): boolean => r[2] === undefined || (r[2].includes('.') ? store.is(r[2]) : this.is(r[2])); let at = -1, own: StrId | null | undefined, whose: Puzzle | null = null;
    for (const p of this.puzzles) {
      if (!p.open()) continue;
      own = p.goal?.(); if (own !== undefined) whose = p; if (l) for (let i = l.length - 1; i >= 0; i--) if (l[i][1]?.includes(p.id)) { at = i; if (now(l[i])) break; }
      if (at >= 0 || own !== undefined) break;
    }
    if (at < 0 && own === undefined) { // nothing is open: what was said last stands, until something later has happened
      if (!l) { if (this.line) this.stand(this.line, this.mine); return; } // (a place that says its line itself: only the leaves behind it)
      at = Math.max(0, this.aimed); own = this.own; for (let i = l.length - 1; i > at; i--) if (l[i][2] !== undefined && now(l[i])) { at = i; own = undefined; break; }
    }
    this.aimed = at; this.own = own; this.stand(own !== undefined ? own : l![at][0], whose ? [whose.id] : l?.[at]?.[1] ?? NO_ROW);
  }
  /** A small print of what is on the screen now, for the notebook. g.keep('nagi') has the caption pic.nagi.a of the story, which corrects itself later. */
  keep(name: string, caption = name, near?: { /** what it is about, when that is small */ at: Where; /** metres around it */ r: number }): void {
    const c = this.ctx, p = near && whereTo(near.at, t1); let box: { x: number; y: number; r: number } | undefined;
    if (p && near && c.cam.project(p.x, p.y, p.z, spot)) { const x = spot.x, y = spot.y; if (c.cam.project(p.x, p.y + near.r, p.z, spot)) box = { x, y, r: Math.hypot(spot.x - x, spot.y - y) }; }
    game.keep(`${c.id}.${name}`, caption, true, box);
  }
  card(only?: 'act' | 'scene'): Promise<void> { return game.card(null, only); }
  /** On to the next place that exists (docs: src/game/climb.ts). */
  next(spawn?: string): Promise<void> { return game.next(spawn); }
  /** Only in a detour: out by the way she came, back to the signpost. It stays open until the last picture (docs/EXPANSION.md §1.3). */
  turnBack(): Promise<void> { return game.turnBack(); }

  // ───────────────────────────────────────── a new rule

  private ruleNow: RuleId | null = null;
  /** The place with this name, for the ghost: where a leaf goes, or where one clicks. */
  private named(to: string | Where): { at: Anchor; t?: Target; item?: Interactable; size?: number } | null {
    if (typeof to !== 'string') return { at: 'pos' in to ? { pos: to.pos, lift: to.lift ?? 0 } : to };
    for (const pre of ['', 'tag:', 'ring:', 'slip:', 'give:']) { const t = this.things.get(pre + to); if (t) return { at: { pos: t.pos }, t, size: t.size }; }
    const item = this.ctx.items.get(to); return item ? { at: { pos: item.pos }, item } : null;
  }
  /**
   * A new rule of the game (docs/acts/rules.md), when it is needed for the first time: the strip says its sentence, and a pale ghost does it: once, again after six seconds, three times at most,
   * and it is gone the moment she has done it (or the first of two). Then never again in this climb, and it stands on the page HOW TO PLAY.
   * From the third place on the ghost comes late (ShowOptions.late): there it would give the answer away. A rule she has met costs nothing: call it as often as you like.
   *
   *   g.show('put', { leaf: '山', to: 'mountain/peak' })                       a leaf goes to its place
   *   g.show('two', { leaf: ['日', '月'], to: ['ring:both/0', 'ring:both/1'] })   two of them, side by side
   *   g.show('look', { to: 'look:B' })                                         a finger presses there
   *   g.show('picture', { leaf: '日', to: [-3, 1, -2], size: 1.6, until: … })     the sign rises from its leaf and lies down on the thing it shows, 1.6 m large
   *   g.show('walk', { to: [3, 0, 2] })                                        steps run there
   */
  show(rule: RuleId, o: ShowOptions = {}): void {
    if (doneRule(rule) || this.ruleNow === rule) return; const c = this.ctx, w0 = c.player.walked, leaf = typeof o.leaf === 'string' ? [o.leaf] : o.leaf;
    const list = (o.to === undefined ? [] : Array.isArray(o.to) && typeof o.to[0] !== 'number' ? o.to : [o.to]) as readonly (string | Where)[], how = o.how ?? (rule === 'walk' ? 'walk' : rule === 'write' ? 'write' : rule === 'picture' ? 'lay' : leaf ? 'put' : 'press');
    const done = o.until ?? ((): boolean => (how === 'walk' ? c.player.walked - w0 > 0.8 : list.length > 0 && list.every((x) => { const n = this.named(x), id = typeof x === 'string' ? x : ''; if (id.startsWith('leaf:')) return game.bag.has(id.slice(5)); if (id.startsWith('look:')) return this.looking !== null; return !n || !!n.t && (n.t.over === true || n.t.current() !== null); })));
    this.ruleNow = rule; const after = o.after ?? 1.5;
    // (the ghost begins in the moment in which the sentence begins to write itself: behind a film both wait. Of several leaves it shows only those that are still to be put)
    const full = (x: string | Where): boolean => { const t = this.named(x)?.t; return !!t && t.current() !== null; }, open = (i: number): boolean => !leaf || leaf.length < 2 || leaf.length !== list.length || !full(list[i]);
    const start = (): void => {
      if (this.ruleNow !== rule || done()) return; const todo = list.map((_, i) => i).filter(open), to = todo.map((i) => this.named(list[i])).filter((x) => x !== null), from = o.from !== undefined ? this.named(o.from)?.at : how === 'walk' ? { pos: c.player.pos } : { pos: c.player.pos, lift: 0.72 }, size = o.size ?? to[0]?.size, signs = leaf && leaf.length === list.length ? todo.map((i) => leaf[i]) : leaf;
      if (__DEV__ && list.length && todo.length && !to.length) console.warn(`show('${rule}'): nothing here is called ${list.map((x) => JSON.stringify(x)).join(', ')}`);
      if (how === 'write' || o.keys || to.length) game.ui.show?.({ how, to: o.keys ? o.keys.map((k) => ({ k })) : to.map((x) => x.at), ...(signs ? { leaf: signs } : {}), ...(from ? { from } : {}), ...(size ? { size } : {}) });
    }, first = list[0] === undefined ? null : typeof list[0] === 'string' ? this.named(list[0])?.at ?? null : list[0];
    const late = o.late ?? (EARLY.has(rule) ? 0 : LATE), over = (): boolean => done() || this.ruleNow !== rule || c.gone;
    this.nudge(`rule.${rule}` as StrId, { draw: ({ put: 'drag', press: 'click', walk: 'walk', write: 'hold', lay: 'drag' } as const)[how], until: () => done() || this.ruleNow !== rule, after, shown: () => { if (!late) start(); }, ...(first ? { at: first } : {}) });
    void (async () => {
      await c.opened; await c.wait(after);
      if (!over()) {
        learnRule(rule); let n = 0, useful = this.useful, asked = this.asks, wait = late || Infinity, passed = 0; for (const x of list) if (full(x)) n++;
        const off = c.onUpdate((dt) => { // (five times a second is enough)
          passed += dt; if (passed < 0.2 || over()) return; const some = passed; passed = 0; let m = 0; for (const x of list) if (full(x)) m++;
          // one of two is right: she has understood. The ghost goes; what is left it shows only when nothing happens any more
          if (m !== n) { if (m > n) { game.ui.show?.(null); wait = LATE_AGAIN; } n = m; }
          if (this.useful !== useful) { useful = this.useful; if (wait < Infinity) wait = Math.max(wait, late || LATE_AGAIN); }
          if (this.asks !== asked) { asked = this.asks; wait = 0.8; } // she has asked the fox
          if (!c.app.input.locked && (wait -= some) <= 0) { wait = Infinity; start(); }
        });
        await c.until(over); off(); if (this.ruleNow === rule) game.ui.show?.(null);
      }
      if (this.ruleNow === rule) this.ruleNow = null; if (!c.gone && done()) learnRule(rule, true);
    })();
  }
  /** She has met a rule that needs no showing (a wrong leaf has come back): from now on it stands on the page. */
  met(rule: RuleId): void { learnRule(rule, true); }

  // ───────────────────────────────────────── help

  /** Something useful happened: hints start from the beginning, and the game remembers where she is. */
  /** Something useful happened. The fox begins again with its first hint only when there is a new question (another puzzle, or another thing to look at): whoever tried something after every hint never got past "where". */
  progress(): void {
    this.useful++; const p = this.current(), q = p ? `${p.id}|${p.look()?.thing ?? ''}` : '';
    if (q !== this.question) { this.question = q; this.ladder.progress(); this.helpNow = null; if (game.stage === this) this.fox.thanks(); } else this.ladder.busy(12);
    game.checkpoint();
  }
  private question = '-';
  /** Your own puzzle for the fox. The first open one in the order they were made is the one it helps with. */
  hint(p: Puzzle): void { this.enlist(p); }
  private enlist(p: Puzzle): void {
    this.puzzles.push(p);
    if (p.id.startsWith('leaf:')) return;
    const set = p instanceof TagSet ? p : null;
    game.diary.register(`${this.ctx.id}/${p.id}`, p.about ?? null, () => (set ? set.set.save.tries : null), set ? set.set.tags.map((t) => ({ id: t.id, is: t.is })) : null);
  }
  private wasOpen = new Set<string>();
  /** Keeps the diary: time at the open puzzle, and which ones have closed. */
  private note(dt: number): void {
    const now = this.current(), id = now && !now.id.startsWith('leaf:') ? `${this.ctx.id}/${now.id}` : null;
    game.diary.spend(id, dt);
    for (const p of this.puzzles) { if (p.id.startsWith('leaf:')) continue; if (p.open()) this.wasOpen.add(p.id); else if (this.wasOpen.delete(p.id)) game.diary.solved(`${this.ctx.id}/${p.id}`); }
  }
  /** Whenever this one is open it comes before all others: the fox and the ribbon speak about the same thing (I-4: she has a leaf, and its place is waiting). */
  first(p: Puzzle): void { const l = this.puzzles, i = l.indexOf(p); if (i > 0) { l.splice(i, 1); l.unshift(p); } }
  /** The one she should be working on. */
  current(): Puzzle | null { for (const p of this.puzzles) if (p.open()) return p; return null; }
  /** She has clicked the ribbon: the picture shows her what it is about, when it does not already, and the thing answers. */
  seek(how = false): void {
    if (this.how?.id === 'nud.stuck' && how) { this.askHelp(); return; } const c = this.ctx, l = this.looking, at = this.how?.at ?? this.spoken; if (c.app.input.locked) return; if (l) { l.tag?.flutter?.(); return; }
    if (!at) { c.app.lens.wide(7); const she = c.player as unknown as { walking: boolean; act?: string | null; play?(x: string): Promise<boolean> }; if (!she.walking && !she.act) void she.play?.('look'); return; } // (a way to go and nothing to solve: the picture opens, and she looks round)
    const p = whereTo(at, new Vector3());
    void this.glance([at]).then(() => { if (c.gone) return; whereTo(at, p); const k = Math.max(0.5, 46 / c.cam.pixelsPerMetre(p.x, p.y, p.z)); c.app.ripple(p.x, p.y, p.z, k); fx?.sparkle(v3(p), { size: k * 1.3, quiet: true }); c.after(0.35, () => c.app.ripple(p.x, p.y, p.z, k * 1.25)); for (const t of this.targets) if (t.active() && !t.current() && t.pos.distanceTo(p) < 0.7) t.flutter?.(); });
  }
  /** Is it this thing that the ribbon and the fox speak about right now? Then nobody says that it is not its turn (asleep.ts), but the fox says what it knows about it. */
  means(at: Vector3): boolean {
    const c = this.ctx.cam; if (!c.project(at.x, at.y, at.z, spot)) return false; const x = spot.x, y = spot.y;
    for (const w of [this.spoken, this.current()?.look()?.at]) if (w) { const q = whereTo(w, t1); if (c.project(q.x, q.y, q.z, spot) && Math.hypot(spot.x - x, spot.y - y) < 70) return true; }
    return false;
  }
  speaks(): void { if (!this.ctx.app.input.locked) void this.help(this.ladder.ask(), true); }
  askHelp(): void { if (this.ctx.app.input.locked) return; this.asks++; store.set('fox.asked'); learnRule('fox', true); void this.help(this.ladder.ask(), true); }
  /** What has been said about a puzzle so far: how far up, between which two things, how often she has asked, and whether the fox has offered to do it. */
  private readonly told = new Map<string, { step: number; about: string; asked: number; offered: boolean }>();
  /**
   * Never the same hint twice. Everything useful she does sets the ladder back to its start, but the puzzle is often still the same one: then the next
   * hint goes on where the last one stopped, unless the fox has two other things to point at by now. By itself it says 1 and 2, once each. When she asks:
   * what is new; at her first question also 2 again, in other words (she may have missed it); then 'offer', and only after that 3, the answer. 0 = nothing new.
   */
  private rung(p: Puzzle, s: Step, asked: boolean): 0 | Step | 'offer' {
    if (this.ladder.level === 3) return s; // it cannot keep a secret
    const th = p.think?.() ?? null, about = th ? `${th.aName}|${th.bName}` : p.look()?.thing ?? '', t = this.told.get(p.id) ?? { step: 0, about: '', asked: 0, offered: false }; this.told.set(p.id, t); if (asked) t.asked++;
    const news = t.step < 2 ? ((t.step + 1) as Step) : t.about !== about ? 2 : 0;
    if (news) { t.step = news; t.about = about; if (news === 2) t.offered = false; return news; }
    if (!asked) return 0; if (t.asked === 1) return 2;
    if (!t.offered) { t.offered = true; return 'offer'; } return 3;
  }
  /** The hint that was written for this puzzle by hand: hint1.a1s2.set-step.cup-on-the-step, or hint1.a1s2.set-step when it says the same whatever is missing. */
  private written_for(p: Puzzle, step: Step, thing: string): StrId | null { const dash = (t: string): string => t.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, ''), id = `hint${step}.${this.ctx.id}.${dash(p.id)}`, own = `${id}.${dash(thing)}`; return thing && hasStr(own) ? own : hasStr(id) ? id : null; }
  get fox(): FoxMind { return game.foxFor(this); }
  /** Set by places in which she carries large things: are both of her arms full? For the answers of what is asleep because of that (answers.ts). */
  full: (() => boolean) | null = null;

  private async help(rung: Step, asked = false): Promise<void> {
    const p = this.current(); if (!p) { this.ladder.progress(); const goal = game.goal(); if (asked && goal) { game.ui.hint(goal, 1, [], undefined); void this.fox.do('tilt'); } return; } // (nothing to be solved just now: whoever asks still gets one line, the one that hangs on the ribbon)
    if (asked && this.looking) { await this.looking.leave(); if (game.stage !== this || !p.open()) return; } // from there she cannot see the fox
    const now = this.rung(p, rung, asked); if (!now) { const l = p.look(); if (l) void this.fox.pointAt(whereTo(l.at, t1)); return; } /* nothing new to say: it only looks there, without a paper */
    const step: Step = now === 'offer' ? 3 : now, l = p.look(), th = p.think?.() ?? null, thing = l?.thing ?? '', own = p.lines?.[step - 1] ?? this.written_for(p, step, thing);
    const line = (prefix: string, vars?: Record<string, string>) => { const a = strs(prefix); return fill(a[store.add(`n.${prefix}`) % a.length], vars); };
    const say = (text: string, ...at: Where[]) => { this.helpNow = { step, text }; if (step < 3 || now === 'offer') void this.glance(at); game.ui.hint(text, step, at, step === 1 && !own ? game.goal() ?? undefined : undefined); }; // (what it is about: only for whoever keeps the ribbon on the pause page)
    game.diary.hint(`${this.ctx.id}/${p.id}`);
    if (step === 1) { if (!l) return; const kind = p instanceof TagSet ? 'hint.tag' : p instanceof Ring ? 'hint.ring' : p instanceof Look ? 'hint.stone' : p.id.startsWith('leaf:') ? 'hint.leaf' : null; say(own ? str(own) : kind ? str(kind, { thing }) : line('hint.look', { thing }), l.at); if (!p.act || (await p.act(1)) === false) await this.fox.pointAt(whereTo(l.at, t1)); return; }
    if (step === 2) {
      if (!l) return;
      const feet = this.fox.here; // while it rides in her bag it can only look and point: the line says what the picture shows
      const turn = (key: string, ids: readonly StrId[], vars: Record<string, string>): string => str(ids[(store.add(`n.${key}`) - 1) % ids.length], vars);
      if (own || !th) say(own ? str(own) : turn('one', feet ? ['hint.sit1', 'hint.sit6'] : ['hint.nose', 'hint.nose2'], { thing }), l.at);
      else say(th.line ?? turn('two', feet ? ['hint.sit3', 'hint.sit4', 'hint.sit5'] : ['hint.eyes', 'hint.eyes2', 'hint.sit5'], { a: th.aName, b: th.bName }), th.a, th.b);
      let drawn = false;
      const draw = async (): Promise<void> => {
        const sign = p.sign?.(); if (drawn || !sign) return; drawn = true;
        if (this.looking) await this.ctx.until(() => !this.looking); // it draws when she looks up
        if (!p.open() || this.helpNow?.step !== 2) return;
        const f = this.fox, here = f.here; // its tail is a brush: the tip is on the ground from 0.5 to 2.9 s
        if (here) { void f.do('draw'); await this.ctx.wait(0.5); }
        await this.picture(sign, here ? v3(f.at) : v3(whereTo(l.at, t1)), here ? 2.3 : 1.4);
      };
      if (!p.act || (await p.act(2)) === false) { if (th) await this.fox.pace(whereTo(th.a, t1), whereTo(th.b, t2), draw); else await this.fox.attend(whereTo(l.at, t1).clone(), { look: v3(whereTo(l.at, t2)), beside: true }); }
      await draw();
      return;
    }
    if (now === 'offer') { say(line('hint.offer'), ...(l ? [l.at] : [])); void this.fox.do('tilt'); return; }
    say(own ? str(own) : line('hint.do'), ...(l ? [l.at] : []));
    void this.fox.do('push'); this.told.delete(p.id);
    await p.show?.();
    this.ladder.progress();
  }
  /**
   * What the fox points at is in the picture, or the words are of no use. When it is not, the camera goes to a view of this place that has all of it (the wide one
   * if it does, else the closest, with her in it if there is one), and comes back after a few seconds, or as soon as she walks on.
   */
  private async glance(at: readonly Where[], stay = 7): Promise<void> {
    const { cam, app, player } = this.ctx, w = app.width, h = app.height, q = { x: 0, y: 0 }, now = this.helpNow, t = this.ctx.time; if (!at.length) return;
    if (cam.nearness > 0.02) { app.lens.wide(8); await this.ctx.wait(1.1); } // the near picture opens first: mostly that is all it needs
    if (cam.moving) await this.ctx.until(() => !cam.moving || this.ctx.time - t > 4); if (cam.moving || this.helpNow !== now || this.looking || cam.shot.eye || player.walking) return; // (she asks while the picture is still on its way)
    const points = at.map((a) => whereTo(a, new Vector3())), out = points.filter((p) => !(cam.project(p.x, p.y, p.z, q) && q.x > w * 0.02 && q.x < w * 0.98 && q.y > h * 0.02 && q.y < h * 0.98)); if (!out.length) return;
    const was = cam.shot, all = Object.entries(cam.shots).filter(([, s]) => s !== was), size = (s: (typeof was)): number => s.frame?.[1] ?? 9, main = cam.shots.main;
    const best = [[...points, player.pos], points, out].map((l) => (main && main !== was && cam.holds(main, l) ? main : all.filter(([, s]) => cam.holds(s, l)).sort((a, b) => size(a[1]) - size(b[1]))[0]?.[1])).find((s) => s); if (!best) return;
    const home = all.length < Object.keys(cam.shots).length ? Object.keys(cam.shots).find((k) => cam.shots[k] === was)! : was; void cam.play({ ...best, follow: 0 }, 1.5); const mine = cam.shot, t0 = this.ctx.time;
    void this.ctx.until(() => cam.shot !== mine || this.ctx.time - t0 > stay || (player.walking && this.ctx.time - t0 > Math.min(2.5, stay * 0.5))).then(() => { if (cam.shot === mine) void cam.play(home, 1.8); });
  }
  /** With the inky tip of its tail: a small picture in the air above `at`, on a patch of white, and the picture turns into the sign. */
  async picture(sign: string, at: V3, seconds = 1.4): Promise<void> {
    const c = this.ctx, p = pictureOf(sign), cam = c.cam, tall = Math.max(0.9, (0.16 * c.app.height) / cam.pixelsPerMetre(at[0], at[1], at[2]));
    if (!p) return;
    const q = cam.cam.quaternion.setFromRotationMatrix(cam.cam.matrixWorld), rotation = [q.x, q.y, q.z, q.w] as const, { at: position, k } = this.nearer([at[0], at[1] + 0.55 + tall * 0.62, at[2]]), size = tall * k, fade = this.patch(position, size, seconds + 4.2);
    const g = (this.drawing ??= ink.signs(c, 1)); if (!g.count) g.add(p, { position, size, rotation, progress: 0 });
    g.setChar(0, p); g.place(0, position, rotation, size); g.setProgress(0, 0.001); g.setOpacity(0, 1);
    audio.sfx('brushdown');
    await c.tween(seconds, (k) => g.setProgress(0, Math.max(0.001, k)), ease.linear);
    await c.wait(0.55);
    g.setOpacity(0, 0);
    fade(await ink.fuse(c, { parts: [p], result: sign, place: { position, size, rotation }, seats: [{ x: 0.5, y: 0.5, size: 1 }] }));
  }
  /** The same place in the picture, but in front of the things that stand around it. k = how much smaller something must be there to look as big. */
  nearer(at: V3): { at: V3; k: number } { const e = this.ctx.cam.cam.position, d = Math.hypot(e.x - at[0], e.y - at[1], e.z - at[2]), t = Math.min(0.4, 9 / d); return { at: [at[0] + (e.x - at[0]) * t, at[1] + (e.y - at[1]) * t, at[2] + (e.z - at[2]) * t], k: 1 - t }; }
  /** White gofun behind something that is written in the air: it can be read on any ground. Full for `seconds`, then it fades. Give the writing to what it returns: it fades with the patch. */
  patch(at: V3, size: number, seconds: number, paper = true): (show: { remove(): void; opacity(v: number): void }) => void {
    const c = this.ctx, life = seconds / 0.55, t0 = c.time, a = c.cam.fwd;
    if (paper && fx) for (const turn of [0, 2.1]) fx.mark('dot', at[0] + a.x * 0.04, at[1] + a.y * 0.04, at[2] + a.z * 0.04, 0, 0, 0, { size: size * 0.86, life, turn, color: '#fbf7ee', alpha: 0.95, from: 0.3 }); // two coats
    return (show) => { const from = Math.max(0, t0 + seconds - c.time); c.after(from, () => { void c.tween(life - seconds, (k) => show.opacity(1 - k * k * (3 - 2 * k)), ease.linear).then(() => show.remove()); }); };
  }
  private drawing: ReturnType<typeof ink.signs> | null = null;

  // ───────────────────────────────────────── every frame

  private seeT = 0;
  private update(dt: number): void {
    const c = this.ctx, a = c.app;
    if (game.stage !== this) return;
    this.fox.update(dt); this.ladder.level = game.prefs.help;
    if (!a.input.locked && !a.input.axis.x && !a.input.axis.y && c.time > 2) { const s = this.ladder.tick(dt, a.input.presses); if (s === 'stuck') this.stuck(); else if (s) void this.help(s); }
    if (this.looking) this.looking.update(dt); else if (a.input.over && !a.input.touch && game.held()) this.prick(a.input.x, a.input.y);
    this.seeT -= dt;
    if (this.seeT <= 0) { const t = 0.4 - this.seeT; this.note(t); this.still(); this.seeT = 0.4; this.written?.watch(); const h = this.hows[this.hows.length - 1]; if (h?.left !== undefined && !a.input.locked) h.left -= t; this.aim(); }
    this.showIt(dt);
  }
  /** Called once when the place opens. */
  open(): void {
    void this.fox;
    // Everything she may hang here is painted now, behind the ink, not in the middle of play.
    for (const l of game.leaves()) if (l.glyph) ink.atlas.slot([...l.glyph][0]);
    for (const s of this.sets) s.opened();
    ink.atlas.flush(); bus.emit('book:changed');
  }
  /** Everybody who is standing around: for jokes and gags. */
  get people(): readonly Actor[] { return this.ctx.actors; }
  /** Everybody who stands around has seen it: right, and they nod to her; not right, and they look at her, kindly. Nobody is interrupted. */
  stir(right: boolean): void {
    const c = this.ctx, her = c.player; let n = 0;
    // She herself: a jump for joy, or a pull at her scarf. Only if she stands about, and nobody has other plans for her.
    c.after(right ? 0.1 : 0.55, () => { const p = her as unknown as { act?: string | null; base?: string; play?(x: string): Promise<boolean> }; if (!c.app.input.locked && !this.looking && !c.app.using && !her.walking && !p.act && p.base === 'stand') void p.play?.(right ? 'delight' : 'tug'); });
    for (const a of c.actors) { if (!a.greets || !a.visible || c.app.keeps(a) || Math.hypot(a.pos.x - her.pos.x, a.pos.z - her.pos.z) > 13) continue; const k = n++; c.after(0.25 + 0.17 * k, () => { a.regard(her, 1.8); if (right) nodIf(a); }); }
  }
  report(): Record<string, unknown> {
    const p = this.current();
    return { looking: this.looking?.def.id ?? null, flying: this.flying, asked: this.asked?.id ?? null, lying: this.lying().filter((l) => !l.rest).map((l) => l.id), sets: this.sets.map((s) => s.report()), rings: this.rings.map((r) => r.report()), ...(this.stones.length ? { stones: this.stones.map((s) => s.report()) } : {}), ...(this.light ? { flame: this.light.report() } : {}), puzzle: p?.id ?? null, open: this.puzzles.filter((x) => x.open()).map((x) => x.id), idle: Math.round(this.ladder.idle), hintStep: this.ladder.step, shown: this.shown, fox: this.fox.report() };
  }
}
