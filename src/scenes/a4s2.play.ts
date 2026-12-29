/**
 * IV-2, the play: what she can do, what happens then, what is remembered. The rules are a4s2.model.ts, the world is a4s2.world.ts; this file connects them
 * with the sentence strip, the small stone, the fox, the camera, the sounds and the story.
 *
 * Every change (S2, S3): the word comes out of the stone or drops into it, *tok*. 0.35 s later the world begins to move. A newer change takes over at any
 * moment. Everything is saved at once; a reload shows the state, not the show.
 */
import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { Actor } from '../core/actor';
import { ease, type Ease } from '../core/ease';
import type { InteractDef } from '../core/interact';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { len2, smoothstep, type V3 } from '../kit/geo';
import type { Courier } from '../chars';
import { game } from '../game/game';
import type { LeafView, SignView, Strip, StripPart } from '../game/ports';
import type { Stage } from '../game';
import type { StrId } from '../game/strings';
import { fx } from '../fx';
import { hasEntry } from '../game/dict';
import { GROUP, type Lamp } from './a4s2.light';
import { advice, apply, fresh, FULL, goal, idOf, keyOf, line, moonOnTop, moonSet, reach, sentence, sizeOf, small, start, sunStone, sunUp, trayOf, wordOf, type How, type Slot, type State, type Stone } from './a4s2.model';
import { DAY, HAZE, NIGHT, TINY } from './a4s2.mood';
import type { Ways } from './a4s2.nav';
import { AT_SEA, FIR, FOV, FOX, FOX_EAST, HILL, KID, LEDGE, NEEDLE, riverX, SEAT, SHOTS, SPAWN, STONES, TARN, type StoneId } from './a4s2.plan';
import type { Gust, Loose } from './a4s2.props';
import type { Small } from './a4s2.small';
import type { StoneSet } from './a4s2.stones';
import { SKY } from './a4s2.sky';
import type { World } from './a4s2.world';

/** Everything that moves by hand. */
export interface Things { tag: Mesh; rope: Mesh; takai: Loose; naka: Loose; ki: Loose; rice: Mesh; fish: Mesh; drop: Mesh; ducks: Mesh; sparrows: Mesh; ribbon: Mesh; /** a word on its way down into the country */ sail: Loose }
interface Save { s: State; done: boolean; seen: Record<string, 1> }
const blankSave = (): Save => ({ s: start(), done: false, seen: {} });
const save = (): Save => store.section('a4s2', blankSave); // (asked for many times per frame: nothing may be made here)
const ALL: readonly Stone[] = ['A', 'B', 'C', 'W', 'M', 'L', 'T'];
const FACE: Readonly<Record<Stone, readonly StoneId[]>> = { A: ['A'], B: ['B'], C: ['C1', 'C2'], W: ['W'], M: ['M'], L: ['L'], T: ['T'] };
const GROUPS: Readonly<Record<StoneId, number>> = { A: GROUP.west, C1: GROUP.west, C2: GROUP.east, B: GROUP.east, L: GROUP.east, W: GROUP.east, M: GROUP.M, T: GROUP.T };
const slotOf = (st: Stone, n: number, s: State): Slot | 'roll' | null => { const p = line(s, st)[n]; return !p || p.kind === 'cut' ? null : p.kind === 'roll' ? 'roll' : p.slot!; };
const stoneOf = (slot: Slot): Stone => (slot === 'N' || slot === 'L' ? 'L' : slot);
const isWord = (op: string): boolean => op[1] === '-' || op[1] === '+';
/** What is to be done now, as the strip says it: a verb and a thing, one line for every single deed (docs/STORY.md, IV-2). */
type Aim = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | 'k' | 'l' | 'm';
/** The first deeds: which word on which stone is meant. Later she knows how it goes, and which stone it is becomes the question. */
const CALLS: Readonly<Record<string, string>> = { a: 'C1', b: 'A', c: 'C1', e: 'B' };
/** What stands in the strip meanwhile. */
const LINE: Readonly<Record<Aim, StrId>> = {
  a: 'goal.4-2.a', b: 'goal.4-2.b', c: 'goal.4-2.c', d: 'goal.4-2.d', e: 'goal.4-2.e', f: 'goal.4-2.f', g: 'goal.4-2.g', h: 'goal.4-2.h', i: 'goal.4-2.i', j: 'goal.4-2.j', k: 'goal.4-2.k', l: 'goal.4-2.l', m: 'goal.4-2.m',
};
/** Small words are heard in a sentence, not in the table of sounds: は is "wa" here. */
const HEARD: Readonly<Record<string, string>> = { 'p.wa': 'wa', 'p.no': 'no', 'p.ni': 'ni', 'p.ga': 'ga' };
const heardAs = (s: SignView | null, id?: string): SignView | null => (s && s.sound && id && HEARD[id] ? { ...s, sound: HEARD[id] } : s);
const quiet = (): void => { /* cut short by the next thing */ };
const v = new Vector3(), v2 = new Vector3();
type Tile = LeafView & { shape: 'thing' | 'how' | 'where'; sign?: SignView };
/** The first thing a word means, short enough for a tile: 'high, tall; expensive' → 'high'. */
const brief = (s: SignView): SignView => { const { sound, ...o } = s; void sound; return { ...o, ...(s.meaning ? { meaning: s.meaning.split(/[,;(]/)[0].trim() } : {}) }; };
/** Every word that can be taken out, by the name of its tile (a4s2.stones.ts), and the stone it sits on. */
export const WORDS = ['A', 'C1', 'C2', 'B', 'W', 'M', 'N', 'L', 'T', 'roll0', 'roll1'] as const;
export const stoneAt = (tile: string): Stone => (tile[0] === 'C' ? 'C' : tile === 'N' || tile === 'L' ? 'L' : tile === 'T' || tile.startsWith('roll') ? 'T' : (tile as Stone));
const slotAt = (tile: string): Slot => (tile[0] === 'C' ? 'C' : (tile as Slot));
interface Spot { id: StoneId; st: Stone; pos: Vector3; stand: [number, number]; def: InteractDef; near: number }

export class Play {
  /** what is true, and what the world has been told so far */
  s: State; private shown: State;
  private here: readonly Slot[] = [];
  /** her place on the plateau, in local metres, while the world changes under her feet */
  private hold: [number, number] | null = null; private lag = 0; private fresh = false;
  /** the stone whose sentence is open */
  near: Stone | null = null; private clicked: Stone | null = null; private asking = -1;
  /** words that somebody is just handing to her: not in the tray yet */
  private readonly coming = new Set<string>();
  private readonly tj: Record<string, number> = {};
  private pending: string[] = [];
  private job = 0; private wj = 0; private changes = 0;
  private unlock: (() => void) | null = null;
  private lastKey = -99;
  /** where she stood when she had walked up to the stone that was clicked */
  private cx = 0; private cz = 0;
  readonly spots: Spot[] = [];
  /** she is in the air over the water */
  hopping = false;
  day = false;
  constructor(readonly ctx: SceneCtx, readonly g: Stage, readonly lamp: Lamp, readonly world: World, readonly stones: StoneSet, readonly ways: Ways, readonly kid: Small, readonly gust: Gust, readonly t: Things) {
    this.s = save().s; this.shown = this.s; this.here = reach(this.s);
    ctx.on('walk:click', (e) => { this.sent = { x: e.x, y: e.y, z: e.z, t: ctx.time }; });
    ctx.on('use:start', (e) => { this.sent = null; if (e.id.startsWith('stone:')) this.open(e.id.slice(6, 7) as Stone); else if (e.id.startsWith('word:')) this.open(stoneAt(e.id.slice(5))); });
    const key = (e: KeyboardEvent) => { if (e.key !== 'Tab') this.lastKey = ctx.time; }, point = () => { this.lastKey = -99; }; window.addEventListener('keydown', key); window.addEventListener('pointerdown', point);
    ctx.own({ dispose: () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', point); game.ui.strip(null); game.ui.caption(null); } });
    kid.boom = () => { if (!this.her.air) this.her.hop(0.13); const f = this.g.fox; if (f.here) f.body.hop(0.16); this.splash(); };
  }
  /** What she is to do now. a: the river's word · b: the other stone's · c: into the river's stone · d: over the water · e: her own stone · f: he wants to be big · g: and small again · h: the mountain · i: the moon
   *  that came along · m: no moon, too dark to read · j: the sun · k: the river below · l: the way goes on */
  private want(): Aim {
    const s = this.s, n = this.step(), has = (w: string): boolean => s.how.includes(w);
    if (!n) return 'l'; if (n === 1) return s.C === '小' ? 'd' : has('小') ? 'c' : s.C === '大' ? 'a' : 'b';
    if (n === 2) return 'e'; if (n === 3) return s.A === '大' && !this.coming.has('高') ? 'g' : 'f'; /* (first he has to give her the word from the needle) */ if (n === 6) return 'j'; if (n === 7) return 'k';
    return moonOnTop(s) && (s.at === 'top' || (this.seen('along') && !this.done)) ? 'i' : s.at === 'top' ? 'm' : 'h';
  }
  private aimed: Aim | '' = '';
  private aim(): void { const k = this.want(); if (k === 'k' && this.s.at === 'top') void this.calls(); if (k === this.aimed || (k === 'l' && !this.way)) return; /* (the way over the clouds: the line comes with its stones) */ this.aimed = k; this.g.goal(LINE[k]); this.teach(k); }
  /** The two rules of this place, each when it is needed for the first time, and shown once (docs/acts/rules.md): what the stone says is true, and a thing without a word is itself again. */
  private teach(k: Aim): void {
    if (k === 'a') this.g.show('true', { to: 'word:C1', until: () => this.changes > 0 || !fresh(this.s), after: 2.4 });
    else if (k === 'e') this.g.show('empty', { to: 'word:B', until: () => this.s.B !== '小', after: 1.2 });
  }
  /** Nagi, very far below. He has a boat, and no river. */
  private nagi: ReturnType<Stage['speaker']> | null = null; private calling = false; private readonly nagiAt = new Vector3(11.3, LEDGE.y + 1.75, -2.4);
  private hail(text: string, romaji: string): Promise<void> { return (this.nagi ??= this.g.speaker({ id: 'nagi', name: 'Nagi, very far below', folk: 'river', at: { pos: this.nagiAt }, pitch: 5 })).say({ text, romaji }); }
  private async calls(): Promise<void> {
    if (this.calling) return; this.calling = true; const ctx = this.ctx, on = () => this.s.at === 'top' && this.day && !this.done && this.s.C !== '大' && !ctx.gone;
    await ctx.wait(1.5); while (on()) { if (!this.near && !this.unlock && !this.film) { for (let i = 0; i < 3; i++) audio.sfx('pole', { gain: 0.35, pan: 0.75, pitch: 4, delay: i * 0.4 }); await ctx.wait(1.5); if (!on()) break; await this.hail('かわ？ ない！', 'kawa? nai!'); await ctx.wait(9); } await ctx.wait(1.5); }
    this.calling = false;
  }
  get done(): boolean { return save().done; }
  /** Between the last word and the open path nothing can be changed. Afterwards everything can, for fun: the stones go on listening, but only when she asks them. */
  private get shut(): boolean { return this.done && !this.way; }
  private seen(k: string): boolean { return !!save().seen[k]; }
  private see(k: string): boolean { const q = save().seen; if (q[k]) return false; q[k] = 1; store.touch(); return true; }
  private keep(): void { save().s = this.s; store.touch(); }
  private get her(): Courier { return this.ctx.player as Courier; }

  // ───────────────────────────────────────── where things are

  private readonly loc: [number, number] = [0, 0];
  /** Her place in local metres. */
  local(): readonly [number, number] { const p = this.ctx.player.pos, w = this.world, l = this.loc; l[0] = (p.x - this.lamp.ox) / w.s - (this.s.at === 'west' ? this.lamp.shift[GROUP.west * 4] : 0); l[1] = (p.z - this.lamp.oz) / w.s; return l; }
  spot(id: StoneId): Vector3 { return this.spots.find((x) => x.id === id)!.pos; }
  /** The face of a stone that is nearest to her. */
  face(st: Stone): Vector3 { return st === 'C' && this.s.at === 'top' ? this.valley : this.spot(st === 'C' ? (this.s.at === 'west' ? 'C1' : 'C2') : FACE[st][0]); }

  // ───────────────────────────────────────── the strip

  /** Stones she could change now, or after a step over the water. */
  /** This stone stands on the bank where she is not, and there is no way over now. */
  across(st: Stone): boolean { return !this.film && !this.shut && this.s.at !== 'top' && st !== 'C' && (st === 'A' ? 'west' : 'east') !== this.s.at; }
  can(st: Stone): boolean { if (this.shut || (st === 'A' && this.stones.asleep)) return false; if (this.canFor !== this.s) { this.canFor = this.s; const over = apply(this.s, 'cross'), l = [...reach(this.s), ...(over ? reach(over) : [])]; this.cans.clear(); for (const k of l) this.cans.add(stoneOf(k)); } return this.cans.has(st); }
  private canFor: State | null = null; private readonly cans = new Set<Stone>();
  /** While the world puts on a show the sentence stays rolled up (until then, scene time): it would lie over the picture. A click on a stone unrolls it at once. */
  private calm = 0;
  private rest(seconds: number): void { this.calm = this.ctx.time + seconds; this.clicked = null; this.far = false; if (this.near) this.turn(null); }
  /**
   * On the summit, by day: she does not go down to the river, she writes on the country from here. The strip of the river's stone opens where she stands, and
   * the word she gives sails down out of her hand, smaller and smaller, until it arrives. Then the water comes.
   */
  private far = false; private farX = 0; private farZ = 0;
  readonly valley = new Vector3();
  write(): void { if (this.shut || this.s.at !== 'top' || !this.here.includes('C')) return; const p = this.ctx.player; this.calm = 0; this.far = true; this.farX = p.pos.x; this.farZ = p.pos.z; void p.lookAt(this.valley); void p.turnTo(Math.atan2(this.valley.x - p.pos.x, 2.6)); this.clicked = 'C'; this.turn('C'); }
  private sailing = 0;
  private async sail(word: How, job: number): Promise<void> {
    const t = this.t.sail, ctx = this.ctx, p = ctx.player.pos, n = ++this.sailing, a = [p.x + 0.15, p.y + 0.95, p.z + 0.25] as const, sec = word ? 3.1 : 0.5; this.landed = ctx.time + sec - 0.1;
    if (word) {
      t.say(FULL[word]); t.visible = true; audio.sfx('flutter'); audio.sfx('whoosh', { gain: 0.35, pitch: 5 });
      await ctx.tween(sec, (k) => { if (n !== this.sailing) return; const q = this.valley, e = k * k * (3 - 2 * k), sway = Math.sin(k * 11) * 0.30 * (1 - k); t.put(a[0] + (q.x - a[0]) * e + sway * 0.4, a[1] + (q.y - a[1]) * e + Math.sin(k * Math.PI) * 1.15 + Math.cos(k * 9) * 0.10 * (1 - k), a[2] + (q.z - a[2]) * e ** 5 + 0.55 * Math.sin(k * Math.PI), 0.36 * (1 - e) ** 0.8 + 0.055, sway * 0.9, sway * 0.7); }, ease.linear);
      if (n !== this.sailing) return; t.visible = false; audio.sfx('plip', { gain: 0.6, pan: 0.7 }); fx.ring([this.valley.x, this.valley.y, this.valley.z], { size: 0.5 });
    } else await ctx.wait(sec);
    if (job !== this.wj || ctx.gone) return; const s = this.s; audio.sfx(s.C === '大' ? 'splash' : s.C === '小' ? 'sink' : s.C === '低' ? 'sink' : s.C === '高' ? 'ding' : 'pool', { pan: 0.7, gain: 0.6 });
    if (s.C !== '大' && s.C !== '小') void this.hail(s.C === '高' ? 'たかい！' : s.C === '低' ? 'ひくい？' : 'かわ？', s.C === '高' ? 'takai!' : s.C === '低' ? 'hikui?' : 'kawa?');
    await ctx.wait(s.C === '大' ? 2.4 : 0.4);
  }
  /** (scene time) when the word is down there */
  private landed = 0;
  private open(st: Stone): void { this.far = false; this.calm = this.wide = 0; this.clicked = st; if (!this.here.some((k) => stoneOf(k) === st)) return; this.asking = -1; if (this.near !== st) this.turn(st); }
  /**
   * The words can be taken where they are: a click on the pale word of a stone, she goes there, and it is out. A click on the empty recess: the word that fits drops in; if there are several the
   * tray asks which one. (The sentence at the lower edge does the same, with what it means under every word.)
   */
  pluck(tile: string): void {
    const st = stoneAt(tile), n = line(this.s, st).findIndex((p, i) => (tile === 'roll0' ? i === 0 : tile === 'roll1' ? i > 0 && p.kind === 'roll' : p.slot === (tile === 'C1' || tile === 'C2' ? 'C' : tile)));
    if (this.near !== st) this.turn(st); if (n >= 0) this.slot(st, n); this.focus();
  }
  /** Dropped out in the picture: onto the nearest recess it fits into. She goes there and puts it in. */
  private async drop(id: string, x: number, y: number): Promise<void> {
    const w = wordOf(id), s = this.s, c = this.ctx, bag = (['how', 'where', 'thing'] as const).find((b) => s[b].includes(w)), q = { x: 0, y: 0 }; let best: Slot | null = null, d0 = 1e9;
    for (const t of WORDS) { const st = stoneAt(t); if (t.startsWith('roll') || trayOf(slotAt(t)) !== bag || !this.can(st) || (t === 'C1') !== (s.at === 'west') && st === 'C') continue; const p = this.words.get(t)!; if (!c.cam.project(p.pos.x, p.pos.y, p.pos.z, q)) continue; const d = Math.hypot(q.x - x, q.y - y) - p.def.r! * c.cam.pixelsPerMetre(p.pos.x, p.pos.y, p.pos.z); if (d < d0) { d0 = d; best = slotAt(t); } }
    if (!best || d0 > 46) { audio.sfx('leaf'); return; } const st = stoneOf(best); if (s[best] === w) { audio.sfx('leaf'); return; }
    if (this.near !== st) { const i = c.items.get(`stone:${st === 'C' ? (s.at === 'west' ? 'C1' : 'C2') : st}`); if (!i?.active) { audio.sfx('leaf'); return; } await c.app.use(i); if (this.near !== st) return; }
    this.do(`${best}+${w}`);
  }
  /** The word under the pointer. */
  over: string | null = null;
  private readonly lifts: Record<string, number> = {}; private readonly seats: Record<string, { x: number; y: number; z: number; r: number }> = {}; private glintAt = 3;
  /** Where each word sits now: things to click, moved along by update(). */
  readonly words = new Map<string, { pos: Vector3; def: InteractDef }>(); private readonly tiles: string[] = [];
  /** She walked up to a stone and pressed the key: the first loose word gets the focus. */
  focus(): void { if (this.ctx.time - this.lastKey > 12) return; this.ctx.after(0.1, () => { document.querySelector<HTMLElement>('.strip [data-k^="slot"]')?.focus({ preventScroll: true }); }); }
  private turn(st: Stone | null): void {
    this.near = st; this.asking = -1; this.show(); if (!st) return;
    if (st === 'A' && small(this.s)) void this.hello(); const l = line(this.s, st); game.lex.see(l.map((x) => x.text).join(' '), `${this.g.place}:stone.${st}`, { words: l.map((x) => x.id).filter((x): x is string => !!x && hasEntry(x)) }); this.see(`read${st}`);
  }
  private watch(): void {
    if (!this.awake || this.film || this.ctx.time < this.calm) { if (this.near) this.turn(null); return; }   // (not behind the title: whoever had closed the game at a stone found its sentence under 'Go on')
    if (this.far) { const p = this.ctx.player.pos; if (this.shut || this.s.at !== 'top' || len2(p.x - this.farX, p.z - this.farZ) > 0.45) { this.far = false; this.clicked = null; } else { if (this.near !== 'C') this.turn('C'); return; } }
    const p = this.ctx.player.pos, app = this.ctx.app, l = this.spots; let best: Stone | null = null, d0 = 1e9;
    if (!this.shut && !this.unlock) for (let i = 0; i < l.length; i++) {
      const q = l[i]; let ok = false; if ((this.way && q.st !== this.clicked && q.st !== this.near) || (q.st === 'A' && this.stones.asleep)) continue; for (let k = 0; k < this.here.length; k++) if (stoneOf(this.here[k]) === q.st) ok = true; if (!ok) continue;
      let d = len2(q.stand[0] - p.x, q.stand[1] - p.z); if (d > q.near) d = 1e3; /* the stone she stands in front of, not the one that happens to be close */ if (q.st === this.near) d -= 0.25; if (q.st === this.clicked && (app.using || (d < 1e2 && len2(p.x - this.cx, p.z - this.cz) < 0.3))) d = -99;
      if (d < 1e2 && d < d0) { d0 = d; best = q.st; }
    } else if (this.unlock && this.near && this.here.some((k) => stoneOf(k) === this.near)) best = this.near;
    if (app.using) { this.cx = p.x; this.cz = p.z; } else if (this.clicked && best !== this.clicked && !this.hopping) this.clicked = null;
    if (best !== this.near) this.turn(best);
  }
  private tray(): Tile[] {
    const s = this.s, out: Tile[] = [], want = this.near && this.asking >= 0 ? line(s, this.near)[this.asking]?.shape : null;
    for (const [bag, shape] of [[s.how, 'how'], [s.where, 'where'], [s.thing, 'thing']] as const) { const n: Record<string, number> = {}; for (const w of bag) { const k = (n[w] = (n[w] ?? 0) + 1); if (k === 1 && this.coming.has(w)) continue; const sign = game.lookup(FULL[w] ?? w); out.push({ id: idOf(w) + (k > 1 ? `#${k}` : ''), kind: 'tile', glyph: FULL[w] ?? w, script: 'kanji', shape, here: shape === want, isNew: shape === want, ...(sign ? { sign: brief(sign) } : {}) }); } }
    return out;
  }
  private show(): void {
    const st = this.near; if (!st || this.shut) { game.ui.strip(null); return; }
    const parts: StripPart[] = line(this.s, st).map((p) => { const sign = heardAs(p.text ? game.lookup(p.text) : null, p.id); return { text: p.text, kind: p.kind === 'cut' ? 'cut' : p.kind === 'roll' ? 'plate' : 'slot', ...(p.shape ? { shape: p.shape } : {}), ...(sign ? { sign } : {}) }; });
    const strip: Strip = { id: st, parts, tray: this.tray(), slot: (n) => this.slot(st, n), tile: (id, n) => this.tile(st, id, n), drop: (id, x, y) => { void this.drop(id, x, y); } }; game.ui.strip(strip);
  }
  private slot(st: Stone, n: number): void {
    const x = slotOf(st, n, this.s); if (!x) return; if (x === 'roll') { this.do('roll'); return; }
    if (this.s[x]) { this.do(`${x}-`); return; }
    const fit = [...new Set(this.tray().filter((t) => t.shape === line(this.s, st)[n].shape).map((t) => wordOf(t.id)))];
    if (!fit.length) { audio.sfx('leaf'); return; }
    if (fit.length === 1) { this.do(`${x}+${fit[0]}`); return; }
    this.asking = this.asking === n ? -1 : n; audio.sfx('hover'); this.show();
  }
  private tile(st: Stone, id: string, n?: number): void {
    const w = wordOf(id), s = this.s, parts = line(s, st), bag = (['how', 'where', 'thing'] as const).find((b) => s[b].includes(w));
    const fits = (i: number) => { const x = slotOf(st, i, s); return !!x && x !== 'roll' && trayOf(x) === bag; };
    let at = n ?? this.asking; if (at < 0 || !fits(at)) { const l = parts.map((_, i) => i).filter(fits); at = l.find((i) => !parts[i].text) ?? l[0] ?? -1; }
    if (at < 0) { audio.sfx('leaf'); return; } const x = slotOf(st, at, s) as Slot; if (s[x] === w) { audio.sfx('leaf'); return; }
    this.do(`${x}+${w}`);
  }

  // ───────────────────────────────────────── a change

  /** Does it, if it can be done. Every way of playing ends here: clicks, keys, the fox. */
  do(op: string): boolean {
    if (this.shut || (this.hopping && op !== 'cross')) return false;
    const was = this.s, now = apply(was, op); if (!now) { audio.sfx('leaf'); return false; } const right = isWord(op) && op[1] === '+' && advice(was) === op; // (the step the fox would take next)
    this.s = now; this.here = reach(now); this.asking = -1; this.changes++; this.keep(); this.g.progress(); const slot = op[0] as Slot; if (isWord(op) && was[slot]) this.means(String(was[slot]));
    // the word itself
    if (isWord(op)) { if (op[1] === '-') { audio.sfx('pop', { pitch: -4 }); audio.sfx('tok', { gain: 0.9 }); } else { audio.sfx('tok', { pitch: -3 }); audio.sfx('stamp', { delay: 0.05 }); if (right) audio.yes(); } void this.move(slot, !!was[slot], !!now[slot]); }
    else if (op === 'roll') { audio.sfx('creak', { pitch: -5 }); audio.sfx('stamp', { delay: 0.62 }); void this.stones.roll(() => this.stones.show(this.s)).then(() => this.stones.show(this.s)); }
    else if (op === 'bell') for (const x of ['A', 'B', 'C', 'W', 'M', 'N', 'L', 'T'] as const) if (was[x] !== now[x]) void this.move(x, !!was[x], !!now[x]);
    if (now.k === 1 && was.k === 0) this.coming.add('高'); if (now.k === 2 && was.k === 1) this.coming.add('中'); if (now.fir !== was.fir) this.coming.add('木');
    if (this.near && !this.here.some((k) => stoneOf(k) === this.near)) this.turn(null); else this.show();
    this.aim();
    if (slot === 'C' && was.at === 'top' && isWord(op)) this.landed = this.ctx.time + 9;      // (down there nothing happens before the word has arrived: sail())
    // the world
    this.pending.push(op); const job = ++this.wj; this.ctx.after(op === 'cross' ? 0 : 0.35, () => { if (job === this.wj) void this.react(job); });
    return true;
  }
  private async move(slot: Slot, had: boolean, has: boolean): Promise<void> {
    const job = (this.tj[slot] = (this.tj[slot] ?? 0) + 1);
    if (had) { await this.stones.pop(slot, false); if (job !== this.tj[slot]) return; }
    this.stones.show(this.s);
    if (has) { await this.stones.pop(slot, true); if (job !== this.tj[slot]) return; }
    for (const x of this.stones.tilesOf(slot)) this.stones.setTile(x, 0, 0, 0, this.s[slot] ? 0 : 1); this.stones.moved();
  }
  /** A word comes to her through the air, and only then lies in her tray. */
  private async hand(word: '高' | '中' | '木', from: () => Vector3, size: number): Promise<void> {
    if (!this.coming.has(word)) return; const m = word === '高' ? this.t.takai : word === '中' ? this.t.naka : this.t.ki, a = from().clone(), p = this.ctx.player.pos; m.visible = true; audio.sfx('flutter');
    await this.ctx.tween(0.8, (k) => { v.set(p.x, p.y + 0.72, p.z).lerp(a, 1 - k); m.put(v.x, v.y + Math.sin(k * Math.PI) * 0.7, v.z, size * (1 - k) + 0.12 * k, k * 6.28); }, ease.inOut);
    m.visible = false; this.got(word);
  }
  /** She has it in her hand: what it means stands on it from now on. (Before, five words lay in the tray and three of them said nothing to somebody who had come here in a hurry.) */
  private means(word: string): void { this.g.confirm(FULL[word] ?? word, 'tray', { quiet: true }); }
  private got(word: string): void { if (!this.coming.delete(word)) return; this.means(word); audio.cue('found'); void this.her.play('nod').catch(quiet); this.show(); this.aim(); this.g.progress(); }

  // ───────────────────────────────────────── what a change does

  private name(w: string, at: Vector3 | V3, o: { seconds?: number; reach?: number } = {}): void { if (this.ctx.named(w)) return; void this.ctx.name(w, 'x' in at ? ([at.x, at.y, at.z] as const) : at, o); audio.sfx('flood', { gain: 0.7 }); audio.cue('word'); }
  private async react(job: number): Promise<void> {
    const was = this.shown, s = (this.shown = this.s), ops = this.pending.splice(0), w = this.world, all = ops.includes('bell'), hit = (x: string) => all || ops.some((o) => isWord(o) && o[0] === x), size = sizeOf(s) !== sizeOf(was), hill = s.M !== was.M;
    if (size) { if (s.A !== was.A) this.name('石', this.spot('A')); this.resize(was); return; }
    if (!hill || all) w.apply(s, true); this.ways.set(s, !w.width.moving); this.tagging();
    if (ops.includes('cross')) this.other(was);
    if (hit('A')) { this.name('石', this.spot('A'), { reach: 60 }); this.stone(was); }
    if (hit('C') && s.C !== was.C) { if (s.at === 'top' && !hill) { if (this.thirsty) { this.duck(); this.t.ducks.visible = false; } await this.sail(s.C, job); if (job !== this.wj) return; } else { this.river(); if (fresh(was)) void this.second(); } }
    if (hit('W') && s.W !== was.W) { this.name('水', this.world.at(TARN.at[0], 0, TARN.at[1], GROUP.east, v2)); this.tarn(true); if (s.W === '高') this.ctx.after(1.2, () => { if (this.s.W === '高') void this.g.tell('s42.lake'); }); else if (s.W === '低' || s.W === '小') void this.aside('s42.bowl', 'bowl', () => this.s.W === '低' || this.s.W === '小', 2.4); }
    if (hit('N') || hit('L')) { this.name('月', w.moonPos, { reach: 60 }); if (s.N === '木') this.name('木', [FIR[0], 3, FIR[2]]); this.moon(was); }
    if (all) { void this.gust.blow([this.ctx.player.pos.x + 4, 1.5, 0], 16, 5); audio.sfx('rin'); audio.sfx('whoosh', { gain: 0.6 }); }
    if (ops.includes('shake')) void this.shakeFir();
    if (this.sky() !== this.skyNow) void this.sun(true);
    if (hill) { await this.ride(was, job); return; }
    void this.finish();
  }

  /**
   * The first word is out, and the sea is a brook: that is the rule, and it has been seen before it is said. Only now the other stone of this bank wakes, with a smaller word on it.
   */
  private async second(): Promise<void> {
    const { ctx, g } = this; this.stay = ctx.time + 2.0; audio.yes(1, 3, { pan: 0.2 }); await ctx.wait(1.3); if (ctx.gone) return; void g.tell('s42.arrive');
    await ctx.wait(0.8); if (ctx.gone) return; this.stones.sleep(false, true); audio.sfx('glow', { pan: -0.35 }); const q = this.words.get('A')!.pos; fx.sparkle([q.x, q.y, q.z + 0.4], { size: 1.4 });
  }
  /** (scene time) until then the picture stays where it is: something is answering in it */
  private stay = 0;
  /** While she is tiny and comes to his stone for the first time: he looks round, to be sure that they are alone, and throws both arms up. */
  private async hello(): Promise<void> {
    const k = this.kid, ctx = this.ctx, job = k.job, ok = (): boolean => job === k.job && this.s.k === 0 && small(this.s) && !ctx.gone; if (!ok() || !this.see('hello2')) return;
    k.body.pose('stand'); k.lookAt([-60, 40]); await ctx.wait(0.8); if (!ok()) return; k.lookAt([20, 40]); await ctx.wait(0.8); if (!ok()) return; k.lookAt(this.her); k.body.pose('arms'); void this.voice(2).say('大');
  }

  /** The world grows, or shrinks: the wow of this place. She keeps her size, everything else goes. */
  private resize(was: State): void {
    const s = this.s, ctx = this.ctx, w = this.world, from = sizeOf(was), to = sizeOf(s), moves = (from === 'tiny') !== (to === 'tiny') || (from === 'giant') !== (to === 'giant'), her = this.her;
    this.name('人', ctx.player.pos, { seconds: 4, reach: 60 });
    if (!moves) { w.apply(s, true); this.ways.set(s, !w.width.moving); this.tagging(); this.press(); if (to === 'low') { audio.sfx('boing', { pitch: -5 }); audio.sfx('pof'); } else audio.sfx('pon'); void her.play(to === 'low' ? 'stumble' : 'surprise').catch(quiet); return; }
    this.g.signs.sweep(); this.lock(true); this.press(); this.tagging(); w.apply(s, true); const first = from === 'tiny' && this.see('night'), sec = w.size.seconds;
    if (first) { // the night, with everything in it, runs out from her feet
      void ctx.reveal.flood(0, [ctx.player.pos.x, 0, ctx.player.pos.z], { seconds: 5.6, reach: 95 }); this.ctx.after(3.4, () => this.name('木', [FIR[0], 3, FIR[2]], { seconds: 3, reach: 60 }));
    }
    if (from === 'tiny') audio.cue('shrink'); else if (to === 'tiny') { audio.sfx('whoosh', { pitch: -6 }); audio.sfx('gong', { pitch: -9, gain: 0.5, delay: 0.4 }); } else audio.sfx('whoosh', { pitch: to === 'giant' ? 7 : -3 });
    this.rest(first ? sec + 3.2 : sec); if (first) this.wide = ctx.time + sec + 2.6; /* (one look at all of it, and she can walk already) */ this.where(); void this.frame(sec); this.light(sec); this.kidFor(was); this.foxFor(sec); this.river(false);
    void her.play(from === 'tiny' ? 'around' : 'surprise').catch(quiet);
    const job = ++this.job; void ctx.until(() => job !== this.job || !w.size.moving).then(() => { if (job !== this.job) return; this.lock(false); this.ways.set(this.s, !w.width.moving); this.place(); void this.finish(); });
  }
  private lock(on: boolean): void {
    const p = this.ctx.player, f = this.g.fox.body;
    if (on) { if (!this.unlock) { this.unlock = this.ctx.app.input.lock('ride'); const l = this.local(); this.hold = [l[0], l[1]]; this.fresh = true; } this.ctx.app.using = null; p.stop(); f.stop(); p.nav = null; f.nav = null; } else { this.unlock?.(); this.unlock = null; this.hold = null; p.nav = this.ctx.nav; f.nav = this.ctx.nav; }
  }
  /** Feet on the floor that exists now. */
  private place(): void { const p = this.ctx.player, f = this.g.fox; v.copy(p.pos); if (this.ctx.nav.snap(v)) p.place([v.x, v.y, v.z], p.yaw); if (f.here && !small(this.s)) { v.copy(f.body.pos); if (this.ctx.nav.snap(v, p.pos)) f.body.place([v.x, v.y, v.z], f.body.yaw); } }

  /** Up, or down: whoever changes the mountain stands on it. */
  private async ride(was: State, job: number): Promise<void> {
    const s = this.s, ctx = this.ctx, w = this.world, up = s.M === '高', down = was.M === '高' && !up, alive = () => job === this.wj, l = this.local(), carried = up || down || Math.hypot((l[0] - HILL[0]) / 6.4, (l[1] - HILL[1]) / 4.8) < 1.05, tag = this.t.tag;
    this.name('山', [HILL[0], 1, HILL[1]], { reach: 70 }); if (carried) this.lock(true); if (up || down) this.rest(up && !this.seen('tagM') ? 5.4 : 3.4);
    if (up && this.see('tagM')) { // for one second the mountain is only expensive
      tag.visible = true; this.tagOn = 'M'; audio.sfx('boing', { pitch: 3 }); audio.sfx('ding', { delay: 0.1 }); const x = HILL[0] + 2.3, z = HILL[1] + 1.6, y = w.groundOnHill(x, z); this.her.lookAt([x, y + 0.9, z]); this.g.fox.look([x, y + 0.9, z]);
      await ctx.tween(0.35, (k) => { tag.position.set(this.lamp.ox + x, y + 2.2 * k, z); tag.scale.setScalar(Math.max(0.01, 2.0 * k)); tag.rotation.set(0, 0, 0.25 * (1 - k)); }, ease.back);
      await ctx.wait(0.85); this.her.lookAt(null); this.g.fox.look(ctx.player); if (!alive()) { this.tagging(); return; }
      audio.cue('climb'); this.cueEnd = ctx.time + 6.8; ctx.cam.shake(0.25, 1.2); void ctx.tween(0.9, () => { tag.position.x += 0.12; tag.position.y += 0.13; tag.rotation.z -= 0.14; }, ease.linear).then(() => { this.tagging(); }); await ctx.wait(0.4); if (!alive()) return;
    } else if (up) { audio.cue('climb'); this.cueEnd = ctx.time + 6.8; } else if (down) { audio.sfx('whoosh', { pitch: -5 }); audio.sfx('thud', { delay: 2.2, pitch: -8 }); } else audio.sfx(s.M === '小' ? 'pof' : 'grow', { pitch: s.M === '大' ? -5 : 0 });
    if (up || down) ctx.cam.shake(0.18, 2.2);
    if (was.M === '低') this.g.confirm('低い', 'mountain', { quiet: up }); /* the word is out, and the molehill stands up under her: that is what it meant */ if (up || was.M !== '低') this.g.confirm(up ? '高い' : s.M === '低' ? '低い' : FULL[s.M] ?? '山', 'mountain', { quiet: !up });
    w.apply(s, true); w.snoring = s.M === '大'; this.snore(); this.ways.set(s, !w.width.moving); this.tagging(); this.light(2.4); this.river(false);
    if (up && s.N === '山' && s.L === '中' && this.see('lantern')) { // the whole mountain stands in the night, light in every cave, a red dot on top
      this.film = true; void ctx.cam.play('far', 3.0, ease.inOut); await ctx.wait(7.2); this.film = false; if (!alive()) return; this.rest(3); void this.frame(2.4);
    } else { this.where(); void this.frame(up || down ? 2.4 : 1.4); }
    const j2 = ++this.job; await ctx.until(() => j2 !== this.job || !(w.hk.moving || w.hy.moving || w.lift.moving)); if (j2 !== this.job || !alive()) return;
    if (carried) { this.lock(false); this.place(); } if (up) { void this.her.play('look').catch(quiet); if (moonOnTop(s)) { void this.g.fox.do('scratch'); if (this.see('along')) { this.rest(6); void this.g.tell('s42.moon').then(() => { this.calm = Math.min(this.calm, this.ctx.time + 0.4); }); } } } if (down) { audio.sfx('land'); this.splash(); if (s.C === '低' && !this.thirsty) void this.queue(); } if (s.M === '小' && was.M !== '小') void this.rice(job); void this.finish();
  }

  /** 山は 小さい, as small as a rice ball. Somebody has been waiting for that all evening. */
  private async rice(job: number): Promise<void> {
    const f = this.g.fox, ctx = this.ctx, on = (): boolean => job === this.wj && this.s.M === '小' && this.s.at === 'east' && f.here && !ctx.gone, x = HILL[0], z = HILL[1]; if (this.s.N === '山' && this.s.L === '下') return; // (it lies on top of the moon, and nobody can reach it)
    void this.aside('s42.rice', 'rice', () => this.s.M === '小', 3.5);
    try {
      audio.sfx('pop', { pitch: 5 }); await ctx.wait(0.7); if (!on()) return; await Promise.race([f.sit([x + 1.05, z + 0.95], { pose: 'stand', look: [x, 0.35, z], speed: 4.6 }), ctx.wait(4)]); if (!on()) return; await f.body.turnTo([x, z]); audio.sfx('sniff'); await f.do('sniff'); if (!on()) return;
      void this.her.lookAt([x, 0.4, z]); void f.do('eat'); await ctx.wait(0.8); audio.sfx('pof', { pitch: 4, gain: 0.5 }); if (!on()) return; void this.her.play('shake').catch(quiet); await ctx.wait(1.1); this.her.lookAt(null); if (!on()) return;
      f.look(this.her); f.body.settle('innocent'); await ctx.wait(4.5);
    } finally { this.her.lookAt(null); if (f.mode === 'stay' && !this.foxAt && !small(this.s)) f.follow(); }   // whatever she writes meanwhile, it comes along again
  }
  /** One line, once, when the sentence is rolled up again: with the strip open it would lie right on what it is about. */
  private async aside(line: 's42.rice' | 's42.bowl', once: string, on: () => boolean, after: number): Promise<void> {
    const ctx = this.ctx; if (this.seen(once)) return; await ctx.wait(after); await ctx.until(() => ctx.gone || !on() || (!this.near && !this.film && !this.unlock)); if (!ctx.gone && on() && this.see(once)) void this.g.tell(line);
  }

  // ───────────────────────────────────────── morning, volcano, one red disc

  /** What the sun's stone makes of the sky. */
  private sky(): 'night' | 'dawn' | 'fire' | 'disc' { const s = this.s; return sunUp(s) ? 'dawn' : s.T !== '中' ? 'night' : s.order ? 'disc' : 'fire'; }
  private skyNow = 'night'; private sj = 0;
  private async sun(live: boolean): Promise<void> {
    const to = this.sky(), was = this.skyNow; if (to === was) return; this.skyNow = to; const ctx = this.ctx, w = this.world, d = live ? 1 : 0, j = ++this.sj, on = () => j === this.sj && !ctx.gone, scarf = this.her.scarf;
    this.day = to === 'dawn';
    if (to !== 'dawn') {
      w.fire(to === 'fire', to === 'disc', d); w.day.to(0, live ? 2.2 : 0, ease.soft); w.sleep(); this.stones.hours(false, live); this.light(live ? 2 : 0); scarf.mood = 'free'; if (live) audio.hush(1, 1);
      if (live && to === 'fire') { audio.sfx('fire'); audio.sfx('pof', { pitch: -7, delay: 0.5 }); void this.hotFeet(j); } if (live && to === 'disc') { audio.sfx('gong', { pitch: -4 }); void this.her.play('surprise').catch(quiet); } if (live && was === 'dawn') audio.sfx('snuff');
      if (live && this.s.at === 'top') { // once she sees from far away what she has written
        if (to === 'night' || !this.see(to)) { void this.frame(2.4); return; }
        this.film = true; void ctx.cam.play('far', 2.6, ease.inOut); if (to === 'fire') this.ctx.after(2.4, () => { for (let i = 0; i < 3; i++) fx.smoke([HILL[0] + 0.8 + i * 0.7, LEDGE.y + 5 + i * 3.2, HILL[1] - 1], { size: 5 - i, delay: i * 0.5 }); }); await ctx.wait(to === 'disc' ? 5.6 : 4.6); this.film = false; if (on()) { this.rest(2.4); void this.frame(2.4); }
      }
      return;
    }
    if (!live) { w.fire(false, false, 0); w.day.jump(3); w.wake(false); this.stones.hours(true, false); this.light(0); return; }
    // all sound stops. One stroke on the big bell. Then the sky is wiped in three pulls
    const first = this.see('dawn'); this.lock(true); this.near = null; this.show(); audio.hush(0, 0.4); audio.cue('sunrise'); this.cueEnd = ctx.time + 12.5; w.fire(false, false, 1); this.film = true; void ctx.cam.play(this.s.at === 'top' ? 'dawn' : this.shot(), 4.5, ease.inOut);
    await ctx.wait(0.8); if (!on()) { this.film = false; return; } w.day.to(3, 6.4, ease.linear); this.light(5.4); w.wake(true);
    await ctx.wait(1.6); if (!on()) return; this.stones.hours(true); this.g.confirm('朝', 'hour', { quiet: true }); /* the stone writes it, and there it is */ scarf.mood = 'dance'; void this.g.fox.do('joy');
    await ctx.wait(first ? 4.0 : 2.0); if (!on()) return; this.lock(false); this.place(); audio.hush(1, 2);
    await ctx.wait(first ? 4.4 : 0.4); this.film = false; if (!on()) return; this.rest(3); scarf.mood = 'free'; void this.frame(3); this.aim(); void this.finish();
  }
  /** Red cracks under her boots. Harmless, but warm. */
  private async hotFeet(j: number): Promise<void> { for (let i = 0; i < 9 && j === this.sj && !this.ctx.gone; i++) { this.her.hop(0.17); if (this.g.fox.here) this.g.fox.body.hop(0.22); await this.ctx.wait(0.40 + (i % 3) * 0.09); } }

  /** The last picture: both sentences are true, letter for letter the lines she will read later in another hand. */
  private cueEnd = 0;
  private async finish(): Promise<void> {
    if (!goal(this.s) || this.done || this.world.busy || this.unlock || this.skyNow !== 'dawn') return;
    const ctx = this.ctx; save().done = true; store.touch(); this.turn(null);
    for (let i = 0; i < 4; i++) audio.sfx('row', { gain: 0.35, pan: 0.75, delay: 0.6 + i * 1.1 }); void this.hail('かわ！', 'kawa!');
    const left = this.cueEnd - ctx.time; if (left > 0) await ctx.wait(left); if (ctx.gone) return; // the mountain has its last bars, somebody far below has his river, and then it is solved
    this.g.mark('open'); audio.cue('solved'); void this.g.fox.do('proud'); await ctx.wait(1.0); game.ui.caption([sentence(this.s, 'M'), sentence(this.s, 'C')]); this.path?.(true); this.way = true; this.aim();
    await ctx.wait(9); game.ui.caption(null);
  }
  /** Shows the way on. Set by the scene. */
  path: ((live: boolean) => void) | null = null;
  /** The stones of the path are there. */
  way = false;

  // ───────────────────────────────────────── light, camera, water

  shot(): string {
    const s = this.s; if (s.at === 'top') return moonOnTop(s) ? 'topmoon' : 'top'; if (s.B === '小') return fresh(s) ? 'first' : 'tiny'; if (s.B === '大') return 'giant';
    return this.ctx.time < this.wide ? 'plateau' : s.A === '大' && this.zone === 'corner' ? 'minute' : this.zone === 'tarn' && (s.W === '低' || s.W === '小') ? 'bowl' : this.zone !== 'hill' ? this.zone : s.M === '小' && this.local()[0] > 0.9 && this.local()[1] < 1.0 ? 'hillrice' /* (only close to it: from there one does not see the lake and its stone) */ : s.N === '木' && s.L === '上' ? 'hillfir' : s.M === '大' ? 'hillbig' : 'hill';
  }
  /** Which part of the plateau she is in: each has its own picture. Until `wide` it is all of it, for a look round. */
  private zone: 'corner' | 'hill' | 'tarn' = 'corner'; private wide = 0;
  /** The picture that is asked for now, and whether a film is running that must not be cut short. */
  private framed = ''; private film = false;
  private frame(sec: number, e: Ease = ease.soft): Promise<void> { this.framed = this.shot(); return this.ctx.cam.play(this.framed, sec, e); }
  private where(): void { const l = this.local(), x = l[0], z = l[1], q = this.zone; this.zone = q === 'corner' ? (x > -6.2 ? 'hill' : q) : q === 'hill' ? (x < -7.0 ? 'corner' : x > 10.9 && z > 1.6 ? 'tarn' : q) : x < 9.7 + 0.26 * Math.max(0, z - 4) /* (the nearer she comes, the narrower the picture of the lake is, and she walked out of it) */ || z < 0.2 ? (x < -7.0 ? 'corner' : 'hill') : q; }
  private follow(): void { if (this.film || this.hold || this.s !== this.shown || this.ctx.time < this.stay) return; const was = this.zone; this.where(); if (was !== 'hill' && this.zone === 'hill' && this.s.M === '低' && this.s.k === 2 && moonOnTop(this.s) && this.see('hill')) void this.g.tell('s42.hill'); if (this.shot() !== this.framed) void this.frame(this.zone === 'corner' && this.s.A === '大' ? 2.6 : 2.0); }
  /** The air of the state she is in. While it changes nobody else touches it. */
  moodFree = 0;
  private light(sec: number): void { this.moodFree = this.ctx.time + sec + 0.1; const sky = this.sky(), base = sky === 'dawn' ? DAY : this.s.B === '小' ? (this.seen('night') ? TINY : HAZE) : NIGHT, m = sky === 'disc' ? { ...base, light: '#a8503c', shade: '#3a1420' } : sky === 'fire' ? { ...base, light: '#7a5a78' } : base; if (sec > 0) void this.ctx.mood.to(m, sec); else this.ctx.mood.set(m); }
  /** The river as she hears it, and what its word does when it changes. */
  private river(live = true): void {
    const s = this.s, near = s.at !== 'top'; audio.loop('river', !near ? 0 : s.C === '大' ? 0.7 : s.C === '小' ? 0.06 : s.C === '低' ? 0.16 : 0.24); audio.loop('wind', s.at === 'top' ? 0.55 : 0.22); if (!live) return;
    if (s.C === '大' || s.C === '') this.g.signs.sweep(); // what he said stands on the bank that drifts away
    this.name('川', this.face('C'), { reach: 90 }); audio.sfx(s.C === '大' ? 'splash' : s.C === '小' ? 'sink' : s.C === '低' ? 'crack' : 'pool'); if (s.C === '小' || s.C === '大') audio.sfx('creak', { pitch: -9, gain: 0.5, delay: 0.3 }); if (s.C === '低') audio.sfx('gong', { pitch: -7, gain: 0.35, delay: 0.9 }); if (this.thirsty && s.C !== '低') void this.launch(s.C); if (s.C === '高') { audio.sfx('ding', { delay: 0.3 }); void this.ducks(); } else if (s.C === '低') void this.queue();
  }
  private tarn(live: boolean): void { const w = this.s.W; this.world.tarn(w, live); if (!live) return; audio.sfx(w === '大' ? 'rise' : w === '小' ? 'plip' : w === '低' ? 'sink' : w === '高' ? 'ding' : 'pool'); this.splash(); }
  /** A ring on the tarn. */
  private splash(): void { this.world.at(TARN.at[0] + 0.6, 0, TARN.at[1] - 0.2, GROUP.east, v2); this.world.rings(v2.x, v2.z); }
  private moon(was: State): void {
    const s = this.s; if (s.N === was.N && s.L === was.L) return; if (!moonSet(s)) { audio.sfx('hush'); return; } audio.sfx('chime', { pitch: s.L === '上' ? 5 : s.L === '下' ? -5 : 0 });
    if (s.N === '木' && s.L === '上') for (let i = 0; i < 3; i++) audio.sfx('bell', { gain: 0.34 - i * 0.05, delay: 1.7 + i * 0.24, pitch: 14 }); if (s.N === '木' && s.L === '下') audio.sfx('wings', { delay: 1.6, gain: 0.5 });
    if (s.N === '木') { const h = this.her; h.lookAt([this.world.moonPos.x, 4, this.world.moonPos.z]); this.ctx.after(3, () => h.lookAt(null)); }
  }
  private snoring = false;
  private snore(): void { if (this.s.M !== '大' || this.snoring) return; this.snoring = true; void (async () => { while (this.s.M === '大' && !this.ctx.gone) { if (this.s.at !== 'top') audio.sfx('snore', { pitch: -7, gain: 0.7 }); await this.ctx.wait(4.19); } this.snoring = false; })(); }
  private async rustle(): Promise<void> { audio.sfx('leaves'); audio.sfx('snowfall'); this.world.shiver = 1; await this.gust.blow([this.lamp.ox + FIR[0] + 0.3, 2.4, FIR[2] + 0.9], 3.4, 3.4, quiet, 1.3); }
  private async shakeFir(): Promise<void> {
    const m = this.t.ki; void this.rustle(); this.name('木', [FIR[0], 3, FIR[2]]); this.tree = false; const x = m.position.x, y = m.position.y, z = m.position.z; m.visible = true;
    await this.ctx.tween(0.62, (k) => { m.put(x + 0.5 * k, y + (0.2 - y) * k * k, z + 0.5 * k, 0.36, k * 5); }, ease.linear); audio.sfx('tok'); await this.ctx.wait(0.4); await this.hand('木', () => m.position, 0.36);
  }
  /** the word 木 is still in the snow of the fir */
  private tree = true;

  // ───────────────────────────────────────── the small stone

  /** One of his places, at once. */
  private kidAt(i: number, yaw?: number): void { this.kid.put(KID[i][0], KID[i][1], yaw); this.ways.kid = i; this.ways.set(this.s, !this.world.width.moving); }
  /** Behind a gust of snow he is suddenly somewhere else. Nobody has ever seen him move. */
  private async sneak(i: number, yaw: number, job: number, then?: () => void): Promise<void> {
    const k = this.kid, S = this.world.s, x = this.lamp.ox + S * (KID[i][0] + k.x) * 0.5, z = this.lamp.oz + S * (KID[i][1] + 0.3); await this.gust.blow([x, 0, z], Math.max(1.6, Math.abs(KID[i][0] - k.x) + 1.1) * S, 0.75 * S, () => { if (job === k.job) { this.kidAt(i, yaw); then?.(); } }, 1.2);
  }
  /** Where he has room and she is not standing already. */
  private free(): number { if (this.s.at !== 'west') return 4; const l = this.local(); for (const i of [3, 5, 6]) if (Math.hypot(KID[i][0] - l[0], KID[i][1] - l[1]) > 0.5) return i; return 0; }
  /** While she is tiny and looks at other things: every time a little closer, the same pose, a little prouder. */
  private async closer(job: number): Promise<void> {
    const k = this.kid, ctx = this.ctx, ok = () => job === k.job && !ctx.gone && small(this.s) && this.s.k === 0 && this.s.at === 'west';
    for (let i = Math.max(1, this.ways.kid + 1); i <= 2; i++) { await ctx.wait(11 + 5 * i); if (!ok()) return; const l = this.local(); if (Math.hypot(KID[i][0] - l[0], KID[i][1] - l[1]) < 0.45) { i--; continue; } await this.sneak(i, 0.55 + 0.1 * i, job); if (!ok()) return; k.lookAt(this.her); }
  }
  /** After her own size has changed: where he is now, and what he makes of it. */
  private kidFor(was: State): void {
    const k = this.kid, s = this.s, job = ++k.job, ctx = this.ctx, ok = () => job === k.job && !ctx.gone; this.deliver(); if (s.A === '大') { this.sit(true); return; } k.settle();
    if (was.B === '小' && s.k === 0 && s.A !== '低') void (async () => {
      await ctx.wait(1.6); if (!ok()) return; this.kidAt(s.at === 'west' ? 3 : 4, 0.4); k.body.pose('arms'); k.lookAt(this.her);
      await ctx.wait(3.6); if (!ok()) return; k.body.pose('sad'); audio.sfx('say', { who: 'stone', pitch: -3 }); await ctx.wait(1.6); if (!ok()) return; await this.wish(job);
    })(); else if (s.B === '小') { k.lookAt(this.her); k.body.pose(s.k ? 'stand' : 'arms'); if (s.k === 0) void this.closer(job); }
  }
  /** He stands at A, in front of the empty recess. He looks at it, looks at her, looks at it. */
  /** A closer look at something small, for as long as she stands still. */
  private looks = 0;
  private async near2(look: V3, wide: number, sec: number, on: () => boolean): Promise<void> {
    const n = ++this.looks, ctx = this.ctx, p = ctx.player, end = ctx.time + sec, x = p.pos.x, z = p.pos.z; if (this.film || this.zone !== 'corner' || p.walking) return;
    this.film = true; void ctx.cam.play({ look, yaw: 0, pitch: 12, fov: FOV, frame: [wide, wide * 0.5625], follow: 0 }, 1.5);
    await ctx.until(() => ctx.time > end || !on() || n !== this.looks || len2(p.pos.x - x, p.pos.z - z) > 0.35); if (n !== this.looks || ctx.gone) return;
    this.film = false; if (this.calm < ctx.time + 1.2) this.rest(1.2); if (this.s === this.shown) void this.frame(1.8);
  }
  private async wish(job: number): Promise<void> {
    const k = this.kid, ctx = this.ctx, ok = () => job === k.job && !ctx.gone; if (this.s.k > 0 || this.s.A === '大' || small(this.s)) return;
    await this.sneak(3, 0.9, job, () => k.body.pose('stand')); if (!ok()) return; for (let n = 0; ok(); n++) { k.lookAt([this.lamp.ox + STONES.A.at[0], STONES.A.at[1] + 0.2]); await ctx.wait(1.5); if (!ok()) return; k.lookAt(this.her); await ctx.wait(1.3); if (!ok()) return; if (n % 2 === 0) { k.face(k.x + 1.2, k.z + 8); k.lookAt([this.lamp.ox + k.x + 2.4, k.z + 12]); k.body.pose('arms'); // so that everybody can see what he would like to be
      if (n < 2) void this.voice().say('大'); if (!n && this.see('wish')) void this.near2([-11.25, 0.52, 2.6], 5.4, 5.2, ok); await ctx.wait(3.2); if (!ok()) return; k.body.pose('stand'); } await ctx.wait(2 + (n % 3) * 2.5); }
  }
  private voices: ReturnType<Stage['speaker']>[] = [];
  /** 0: from the corner, cut into the snow at his feet · 1: from far up · 2: huge, while she is tiny */
  private voice(i: 0 | 1 | 2 = 0) {
    const k = this.kid.body, flat = { pos: k.pos, lift: 0.5 };
    return (this.voices[i] ??= this.g.speaker(i === 2 ? { id: 'small', name: 'the small stone', folk: 'stone', at: flat, stamps: [[-24.2, 1.05, 0.9]], stampSize: 2.4, stampLean: 1.12, keeps: ['大', '小'] } : i ? { id: 'small', name: 'the small stone, as tall as the trees', folk: 'stone', at: { pos: k.pos, lift: 5 }, stamps: [[-12.9, 0.42, 2.5], [-11.75, 0.42, 3.1], [-14.1, 0.42, 3.3]], stampSize: 0.98, stampLean: 1.05, keeps: ['小', '大'] } : { id: 'small', name: 'the small stone', folk: 'stone', at: flat, stamps: [[-12.06, 0.19, 3.22]], stampSize: 0.44, stampLean: 1.05, keeps: ['大', '小'] }));
  }
  /** What he was about to give her is hers, however the moment ended. */
  private deliver(): void { this.t.takai.visible = this.t.naka.visible = false; if (this.coming.has('高')) this.got('高'); if (this.coming.has('中')) this.got('中'); }

  private stone(was: State): void {
    const k = this.kid, s = this.s; if (s.A === was.A) return; const job = ++k.job; k.settle(); k.flatten(s.A === '低'); if (s.A !== '大') this.deliver2(was);
    if (s.A === '大') { audio.sfx('grow', { pitch: -9 }); audio.sfx('gong', { pitch: -10, gain: 0.4 }); void this.minute(was.k === 0, job); return; }
    if (was.A === '大') { void this.again(was, job); return; }
    if (s.A === '低') { audio.sfx('boing', { pitch: -7 }); k.body.pose('stand'); } else if (s.A === '高') { audio.sfx('ding'); k.body.pose('proud'); k.lookAt(null); } else if (small(s)) { // nothing happens. He pretends not to have noticed
      k.body.pose('stand'); k.lookAt([-30, 20]); this.ctx.after(2.2, () => { if (job === k.job) { k.lookAt(this.her); k.body.pose('arms'); void this.closer(job); } });
    } else if (s.k === 0) void this.wish(job); else { k.body.pose('stand'); k.lookAt(this.her); }
  }
  private deliver2(was: State): void { this.t.takai.visible = false; if (this.coming.has('高')) this.got('高'); if (was.A !== '大' && this.coming.has('中')) this.got('中'); }
  /** Where he sits as a giant: far enough away that nobody is under him. While she is tiny he is only a foot in the haze. */
  private sit(live: boolean): void { const k = this.kid; this.ways.kid = -1; if (small(this.s)) k.put(-15.4, -4.6, 0.7); else k.put(SEAT[0], SEAT[1], 0.75); k.body.pose('sit'); k.lookAt(null); this.ways.set(this.s, !this.world.width.moving); if (live && !small(this.s)) void this.lonely(k.job); }
  private async lonely(job: number): Promise<void> {
    const k = this.kid, ctx = this.ctx, ok = () => job === k.job && !ctx.gone; await ctx.wait(2.6); if (!ok()) return; const say = this.voice(1);
    for (;;) { k.lookAt(this.her); await say.say('小'); if (!ok()) return; await ctx.wait(1.1); if (!ok()) return; await say.say('小'); if (!ok()) return; await ctx.wait(3); if (!ok()) return; k.lookAt(null); k.body.once('look'); await ctx.wait(9); if (!ok()) return; }
  }
  /**
   * He is as tall as the trees, for as long as she lets him. A giant cannot do it in secret. The word from the top of the needle is hers nine seconds after she has made him big; from then on the
   * stones listen again, and everything else (the fir, two apologies, how lonely it is up there) goes on beside whatever she does.
   */
  private async minute(first: boolean, job: number): Promise<void> {
    const k = this.kid, ctx = this.ctx, ok = () => job === k.job && !ctx.gone, t = this.t.takai, tiny = small(this.s), gift = first && !tiny, x1 = tiny ? -15.4 : SEAT[0], z1 = tiny ? -4.6 : SEAT[1]; this.ways.kid = -1; this.ways.set(this.s, !this.world.width.moving);
    if (k.x > -9.3) k.put(-11.6, 1.6, 0.6); k.body.pose('arms'); const a = k.x, b = k.z; this.rest(gift ? 14 : 3.4); void ctx.tween(2.6, (q) => { if (ok()) { k.x = a + (x1 - a) * q; k.z = b + (z1 - b) * q; } }, ease.soft); ctx.cam.shake(0.12, 2.4); if (!tiny) void this.her.play('surprise').catch(quiet);
    await ctx.wait(2.7); if (!ok()) return; if (tiny) { k.body.pose('stand'); this.deliver(); return; }
    k.body.pose('stand'); k.body.once('look'); this.g.fox.look(k.body); await ctx.wait(1.0); if (!ok()) return;
    if (first && this.coming.has('高')) {
      k.lookAt([NEEDLE[0], NEEDLE[2]]); k.face(NEEDLE[0], NEEDLE[2]); await ctx.wait(0.3); if (!ok()) return; if (!(await k.hop(-9.6, -7.4, 2.1, 0.8, job))) return;
      k.face(NEEDLE[0] + 0.3, NEEDLE[2] + 0.4); k.body.pose('pick'); await ctx.wait(1.15); if (!ok()) return; audio.sfx('pop'); k.body.pose('down'); k.face(-8.6, 3.5); const h = this.her; h.lookAt({ pos: k.body.pos, eyeLevel: 6 } as unknown as Actor);
      let q = 0; const off = ctx.onUpdate((dt) => { q = Math.min(1, q + dt * 1.8); if (!ok() || !this.coming.has('高')) return; k.hand(v); v2.copy(t.position).lerp(v, q); t.visible = true; t.put(v2.x + 0.2 * q, v2.y + 1.5 * q, v2.z + 2.6 * q, 0.62 + 0.30 * q, 0.1 * q, 0.05 * Math.sin(ctx.time * 2)); });
      await ctx.wait(1.5); off(); if (!ok()) return; await this.hand('高', () => t.position, 0.92); h.lookAt(null); if (!ok()) return; this.calm = Math.min(this.calm, ctx.time + 0.4); void this.g.tell('s42.giant'); k.body.pose('stand'); await ctx.wait(0.5); if (!ok()) return;
      // he steps back into the fir, and apologises to it. Twice.
      if (!(await k.hop(-7.5, -4.2, 1.1, 0.5, job))) return; void this.rustle(); k.face(FIR[0], FIR[2]); k.lookAt([FIR[0], FIR[2]]); await ctx.wait(0.9); if (!ok()) return; for (let i = 0; i < 2; i++) { k.body.once('bow'); await ctx.wait(2.2); if (!ok()) return; }
      k.lookAt(null); if (!(await k.hop(-11.6, -5.4, 1.2, 0.6, job))) return; if (!(await k.hop(SEAT[0], SEAT[1], 1.2, 0.6, job))) return;
    } else { void this.g.tell('s42.giant'); await ctx.wait(1.2); if (!ok()) return; }
    k.face(-8, 12); k.body.pose('sit'); k.lookAt(null); await this.lonely(job);
  }
  /** One word less, and he is forty centimetres again. In his fist was 中. */
  private async again(was: State, job: number): Promise<void> {
    const k = this.kid, ctx = this.ctx, ok = () => job === k.job && !ctx.gone, x0 = k.x, z0 = k.z, to = small(this.s) ? 0 : 0, tiny = small(this.s); audio.sfx('pof', { pitch: 2 }); audio.sfx('sink'); k.body.pose('stand'); this.g.signs.sweep();
    void ctx.tween(2.4, (q) => { if (ok()) { k.x = x0 + (KID[to][0] - x0) * q; k.z = z0 + (KID[to][1] - z0) * q; } }, ease.soft); await ctx.wait(2.45); if (!ok()) return; this.kidAt(0, 0.6);
    if (tiny) { this.deliver(); k.body.pose('stand'); k.lookAt(this.her); return; }
    await ctx.wait(0.35); if (!ok()) return; const i = this.free(); await this.sneak(i, 0.3, job, () => { const h = this.local(); if (was.k === 1) { k.face(h[0], h[1] + 1.9); k.lookAt([this.lamp.ox + h[0], h[1] + 3.2]); k.body.pose('fist'); } else { k.lookAt(this.her); k.face(h[0], h[1]); } }); if (!ok()) return;
    if (was.k === 1 && this.coming.has('中')) { void this.near2([(k.body.pos.x + this.her.pos.x) / 2, 0.62, (k.body.pos.z + this.her.pos.z) / 2], 5.0, 4.4, ok); void this.her.turnTo(k.body.pos); await ctx.wait(1.2); if (!ok()) return; k.body.once('open'); audio.sfx('pop', { pitch: 5 }); await ctx.wait(0.15); if (!ok()) return; void this.hand('中', () => k.hand(v2), 0.17); this.wide = ctx.time + 14; this.rest(14); /* what is asked for now stands on the other side of the plateau: the picture shows all of it until she has gone somewhere */ await ctx.wait(1.6); if (!ok()) return; }
    k.body.pose(this.s.A === '高' ? 'proud' : 'stand'); k.lookAt(this.her);
  }

  // ───────────────────────────────────────── small consequences

  /** The one price tag of the place hangs where 高い stands and nothing is high. */
  private tagOn: 'A' | 'B' | 'C' | 'W' | 'M' | '' = ''; private tagT = 0;
  private tagging(): void {
    const s = this.s, on = s.A === '高' ? 'A' : s.B === '高' ? 'B' : s.C === '高' ? 'C' : s.W === '高' ? 'W' : '', h = this.her; if (on !== this.tagOn) this.tagT = 0; this.tagOn = on; this.t.tag.visible = on !== ''; this.t.rope.visible = on === 'C';
    if (on === 'B') h.settle('shy'); else if (h.base === 'shy') h.settle('stand');
  }
  private hang(dt: number): void {
    const on = this.tagOn; if (!on || on === 'M') return; const t = this.t.tag, w = this.world, S = w.s, p = this.ctx.player; this.tagT += dt; const T = this.tagT, drop = Math.min(1, T * 2.6), sw = Math.sin(T * 2.1) * 0.09 + Math.sin(T * 9) * 0.55 * Math.exp(-T * 3); let size = 0.5, yaw = 0;
    if (on === 'A') { const k = this.kid; w.at(k.x + 0.13, k.y + k.tall * 0.86, k.z + 0.13, k.group, t.position); size = 0.25 * S; } else if (on === 'B') { yaw = p.yaw; t.position.set(p.pos.x + Math.sin(yaw) * 0.20 + Math.cos(yaw) * 0.13, p.pos.y + p.air + 0.60 * (1 - 0.45 * this.low), p.pos.z + Math.cos(yaw) * 0.20 - Math.sin(yaw) * 0.13); size = 0.34; } else if (on === 'C') { w.at(riverX(3.5), 0.60, 3.5, GROUP.east, t.position); size = 0.42 * S; } else { w.at(TARN.at[0] - 0.4, 2.5 + 0.05 * Math.sin(T * 1.3) + 5 * (1 - ease.out(drop)), TARN.at[1] + 0.4, GROUP.east, t.position); size = 1.7 * S; }
    t.scale.setScalar(Math.max(0.001, size * ease.back(drop))); t.rotation.set(0, yaw, sw); if (on === 'C') { const r = this.t.rope; w.at(riverX(3.5), 0, 3.5, GROUP.east, r.position); r.scale.setScalar(S); }
  }
  /** The five ducks, the first one at this place: metres from the river (or on it), behind the stones, where the sentence does not lie over them. */
  private row(x: number, yaw: number, y = 0, z = -2.0): void { const d = this.t.ducks, w = this.world; w.at(riverX(z) + x, y, z, GROUP.east, d.position); d.scale.setScalar(1.55 * w.s); d.rotation.y = yaw; }
  private duck(): number { this.thirsty = false; return (this.tj.ducks = (this.tj.ducks ?? 0) + 1); }
  /** 川は 高い: they have read the price. */
  private async ducks(): Promise<void> {
    const d = this.t.ducks, ctx = this.ctx, j = this.duck(), ok = () => j === this.tj.ducks && this.s.C === '高'; for (let i = 0; i < 4; i++) audio.sfx('quack', { delay: 1.5 + i * 0.32, pitch: [0, 3, -2, 5][i], gain: 0.7 }); d.visible = !small(this.s); if (!d.visible) return;
    await ctx.tween(2.0, (k) => { if (ok()) this.row(4.6 - 3.1 * k, Math.PI, 0.05 * Math.abs(Math.sin(k * 22))); }, ease.out); await ctx.wait(1.0); if (ok()) await ctx.tween(0.4, (k) => { if (ok()) this.row(1.5, Math.PI * (1 - k)); }, ease.inOut); await ctx.tween(2.8, (k) => { if (j === this.tj.ducks) this.row(1.5 + 7 * k, 0, 0.05 * Math.abs(Math.sin(k * 40))); }, ease.in); if (j === this.tj.ducks) d.visible = false;
  }
  /** 川は 低い: they stand at the edge and look down, and they stay until there is a river again. */
  private thirsty = false;
  private async queue(): Promise<void> {
    const d = this.t.ducks, ctx = this.ctx, j = this.duck(), ok = () => j === this.tj.ducks && this.s.C === '低' && !ctx.gone; d.visible = !small(this.s); await ctx.wait(0.8);
    await ctx.tween(2.6, (k) => { if (ok()) this.row(5.4 - 4.75 * k, Math.PI, 0.05 * Math.abs(Math.sin(k * 30))); }, ease.out); if (!ok()) return; this.thirsty = true; await ctx.wait(0.7);
    while (ok()) { if (this.s.at !== 'top' && d.visible) for (let i = 0; i < 4; i++) audio.sfx('quack', { delay: 0.12 + i * 0.62, pitch: -3 * i, gain: 0.7 * 0.5 ** i }); /* one of them says something. The river repeats it, each time from further down */ await ctx.wait(9.5); }
  }
  /** Water: off they go, down the brook or out to sea. No water: they walk. */
  private async launch(c: How): Promise<void> {
    const ctx = this.ctx, d = this.t.ducks, j = this.duck(), ok = () => j === this.tj.ducks && !ctx.gone, off = c === '大' ? -1.5 : 0; if (c === '高') return; // (ducks() does that)
    if (c === '小') { await ctx.tween(2.8, (k) => { if (ok()) this.row(0.65 + 7 * k, 0, 0.05 * Math.abs(Math.sin(k * 40))); }, ease.in); if (ok()) d.visible = false; return; }
    await ctx.wait(1.3); for (let i = 0; i < 5; i++) audio.sfx('quack', { delay: 0.3 + i * 0.21, pitch: [2, 5, 0, 7, 4][i], gain: 0.6 });
    await ctx.tween(0.55, (k) => { if (ok()) this.row(0.65 + (off - 0.65) * k, Math.PI + (Math.PI / 2) * k, Math.sin(k * Math.PI) * 0.35 - 0.12 * k); }, ease.linear); if (!ok()) return; audio.sfx('splash', { gain: 0.5 });
    await ctx.tween(8, (k) => { if (ok()) this.row(off, Math.PI * 1.5, -0.12 + 0.015 * Math.sin(k * 50), -2 + 12 * k); }, ease.linear); if (ok()) d.visible = false;
  }
  /** Far below, in the river country: a boat with a haystack in it stands on dry sand. When the river is big again it floats, and somebody rows. */
  private wet = -1; private boatT = 0; private told: How = ''; private readonly look = SHOTS.top.look;
  private vale(dt: number): void {
    const top = this.s.at === 'top'; if (!top || this.ctx.time >= this.landed) this.told = this.s.C; const c = this.told, on = c === '大' || c === '' ? 1 : c === '高' ? 0.55 : 0, wide = c === '大' ? 1 : c === '高' ? 0.6 : 0.30; if (this.wet < 0) { this.wet = on; SKY.uVale.value.z = wide; } SKY.uVale.value.z += (wide - SKY.uVale.value.z) * (1 - Math.exp(-dt * 1.6));
    if (top) { const cam = this.ctx.cam, H = cam.tall, r = cam.right, u = cam.up, asp = cam.cam.aspect, x = (asp / 2 - 0.215) * H, y = (0.448 + 0.085 * smoothstep(1.70, 1.45, asp) - 0.5) * H, l = this.look; this.valley.set(l[0] + r.x * x + u.x * y, l[1] + r.y * x + u.y * y, l[2] + r.z * x + u.z * y); }
    if (this.wet < 0) this.wet = on; this.wet += (on - this.wet) * (1 - Math.exp(-dt * (top ? 0.9 : 9))); if (c === '大' && top) this.boatT = Math.min(1, this.boatT + dt / 30); SKY.uVale.value.x = this.wet; SKY.uVale.value.y = this.boatT;
    // seen from very far she is one red stroke
    const r = this.t.ribbon, k = Math.min(1, Math.max(0, (this.ctx.cam.dist - 45) / 70)); r.visible = top && k > 0.01; if (r.visible) { const p = this.ctx.player.pos; r.position.set(p.x + 0.1, p.y + 0.78, p.z + 0.5); r.scale.setScalar(k); r.rotation.set(0, 0, 0.10 + 0.05 * Math.sin(this.ctx.time * 2.1)); }
  }

  // ───────────────────────────────────────── the fox

  /** While set, the fox is part of the world: it lies or leaps at this local place, in the size the world has. */
  private foxAt: [number, number] | null = null; private foxUp = 0; private fj = 0;
  private foxFor(sec: number): void {
    const f = this.g.fox, s = this.s, b = f.body, ctx = this.ctx, l = this.hold ?? this.local(), j = ++this.fj, west = s.at === 'west';
    if (small(s)) { const to = west ? FOX : FOX_EAST; f.show(); f.mode = 'stay'; b.stop(); if (sec > 0) void this.foxLeap(to, sec * 0.5, j, () => { f.settle('lie'); b.yaw = west ? 1.15 : -1.25; b.lookAt(this.her); }); else { this.foxAt = [to[0], to[1]]; f.settle('lie'); b.yaw = west ? 1.15 : -1.25; b.lookAt(this.her); } return; }
    f.show(); f.mode = 'stay'; f.settle('stand'); this.foxAt ??= [l[0] - 0.8, l[1]]; void this.foxLeap([l[0] + (west ? -0.72 : 0.78), l[1] + 0.30], Math.max(0.5, sec * 0.45), j, () => { f.settle('sit'); b.lookAt(this.her); });
    ctx.after(Math.max(sec, 0.5) + 0.25, () => { /* (never before the leap is over: whoever opened the game here had a fox that stood where it was for the rest of the night) */ if (j === this.fj && !small(this.s)) { this.foxAt = null; if (this.ctx.nav.snap(b.pos, ctx.player.pos)) b.place(b.pos); f.follow(); } });
  }
  private async foxLeap(to: readonly [number, number], sec: number, j: number, then: () => void): Promise<void> {
    const w = this.world, a: [number, number] = this.foxAt ? [this.foxAt[0], this.foxAt[1]] : [(this.g.fox.at.x - this.lamp.ox) / w.s, (this.g.fox.at.z - this.lamp.oz) / w.s], b = this.g.fox.body; this.foxAt = a; const x0 = a[0], z0 = a[1]; if (Math.hypot(to[0] - x0, to[1] - z0) > 0.25) { b.yaw = Math.atan2(to[0] - x0, to[1] - z0); audio.sfx('foxhop'); await this.ctx.tween(sec, (k) => { if (j !== this.fj) return; this.foxAt = a; a[0] = x0 + (to[0] - x0) * k; a[1] = z0 + (to[1] - z0) * k; this.foxUp = Math.sin(k * Math.PI) * 0.55; }, ease.inOut); }
    if (j === this.fj) { this.foxUp = 0; then(); }
  }

  // ───────────────────────────────────────── over the water

  /** She stands on the other bank now. */
  private side(): void { if (this.s.at === 'top' || this.hopping || this.hold) return; const l = this.local(), at = l[0] < riverX(l[1]) ? 'west' : 'east'; if (at !== this.s.at && apply(this.s, 'cross')) this.do('cross'); }
  private other(_was: State): void { const s = this.s; this.world.anchorWest = s.at === 'west'; if (small(s)) { this.foxFor(1.6); if (s.at === 'east' && this.see('over')) { void this.her.play('look').catch(quiet); } } }
  /** Where she was sent while the banks were still on their way: as soon as there is something to hop to, she goes on (Alena, 29 December: "he stops on my side; the second click worked"). */
  private sent: { x: number; y: number; z: number; t: number } | null = null;
  private goOn(): void {
    const q = this.sent, s = this.s, a = this.ctx.app, w = this.world, l = this.lamp; this.sent = null; if (!q || this.ctx.time - q.t > 6 || this.film || this.shut || a.using || a.input.locked || s.at === 'top' || sizeOf(s) === 'giant' || w.size.moving || !apply(s, 'cross')) return;
    const x = (q.x - l.ox) / w.s - (s.at === 'east' ? l.shift[GROUP.west * 4] : 0), z = (q.z - l.oz) / w.s; if ((x < riverX(z) ? 'west' : 'east') === s.at) return; // (the world has several sizes)
    void this.ctx.player.walkTo([q.x, q.y, q.z]);
  }
  private edge = 0;
  /** With the keys: walking against the edge of the bank for a moment is a hop. */
  private keys(dt: number): void {
    const a = this.ctx.app.input.axis, p = this.ctx.player; if (!a.x || this.unlock || this.hopping || this.ctx.app.input.locked || this.world.width.moving || !apply(this.s, 'cross')) { this.edge = 0; return; }
    const to = this.ways.across(p.pos.x, p.pos.z, this.s, a.x > 0 ? 1 : -1); if (!to) { this.edge = 0; return; } this.edge += dt; if (this.edge < 0.09) return; this.edge = 0; void this.hop(p, to);
  }
  /** Over the water, she or the fox. */
  async hop(who: Actor, to: V3): Promise<void> {
    const me = who === this.ctx.player, un = me ? this.ctx.app.input.lock('hop') : null, p = who.pos, x = p.x, y = p.y, z = p.z, d = Math.hypot(to[0] - x, to[2] - z); if (me) { this.hopping = true; who.steer(0, 0); } who.yaw = Math.atan2(to[0] - x, to[2] - z);
    try { audio.sfx(me ? 'whoosh' : 'foxhop', { gain: 0.35, pitch: 6 }); await this.ctx.tween(0.30 + 0.07 * d, (k) => { p.set(x + (to[0] - x) * k, y + (to[1] - y) * k, z + (to[2] - z) * k); who.air = Math.sin(k * Math.PI) * (0.18 + 0.12 * d); }, ease.linear); who.air = 0; audio.sfx('land', { on: 'snow' }); } finally { un?.(); if (me) this.hopping = false; }
    if (me) this.side();
  }

  // ───────────────────────────────────────── arriving, meeting

  /** Into a world that is much too big: she comes in beside the first stone and goes round its foot to the water. Nothing is said and nothing is held back; a click anywhere is stronger. */
  async arrive(): Promise<void> {
    const { ctx, her } = this; if (!fresh(this.s) || !this.see('hello')) return; await ctx.wait(0.25); if (this.changes || her.walking || ctx.app.using || ctx.gone) return;
    this.world.at(AT_SEA[0], 0, AT_SEA[1], GROUP.west, v); void her.walkTo([v.x, v.z]).then((ok) => { if (ok && !this.changes && !ctx.app.using) void her.play('around').catch(quiet); });
  }
  /** She bows to everybody. He tries to be as big as he can. */
  async greet(): Promise<void> {
    const k = this.kid, job = ++k.job, ctx = this.ctx, base = this.s.A === '高' ? 'proud' : 'stand'; k.lookAt(this.her); const l = this.local(); k.face(l[0], l[1]); await this.her.play('bow').catch(quiet); if (job !== k.job) return;
    if (this.s.A === '低') { audio.sfx('boing', { pitch: -9, gain: 0.5 }); return; } k.body.once('bow'); audio.sfx('say', { who: 'stone' }); await ctx.wait(1.6); if (job !== k.job) return; k.body.pose(this.s.k === 0 ? 'arms' : base); void (async () => { await ctx.wait(2.6); if (job !== k.job) return; k.body.pose(base); if (this.s.k === 0 && this.s.A !== '高') void this.wish(job); })();
  }

  // ───────────────────────────────────────── start, frames

  /** 人は 低い: half her height, hat on the ground. */
  private low = 0; private lowTo = 0; private readonly soft = U.uSoft.value;
  private press(): void { this.lowTo = this.s.B === '低' ? 1 : 0; }
  /** After loading: everything as it was, no show. Before she is put on her feet. */
  restore(): void {
    const s = this.s, w = this.world, ctx = this.ctx, k = this.kid; this.shown = s; this.here = reach(s); if (this.seen('night')) ctx.reveal.set(0, 1);
    w.apply(s, false); w.snoring = s.M === '大'; this.stones.show(s); this.stones.sync(s); w.tarn(s.W, false); this.skyNow = 'night'; w.fire(false, false, 0); w.day.jump(0); w.sleep(); this.light(0); void this.sun(false); if (this.skyNow === 'night') { this.stones.hours(false, false); this.day = false; } if (this.skyNow === 'fire' || this.skyNow === 'disc') w.fire(this.skyNow === 'fire', this.skyNow === 'disc', 0);
    this.duck(); this.thirsty = s.C === '低'; this.t.ducks.visible = this.thirsty && !small(s);
    this.tagging(); this.press(); this.low = this.lowTo; k.flatten(s.A === '低'); k.body.flat = s.A === '低' ? 1 : 0; k.settle(); k.group = GROUP.west; this.tree = !s.fir; this.t.takai.visible = this.t.naka.visible = this.t.ki.visible = false;
    if (s.A === '大') this.sit(false); else { this.kidAt(small(s) ? (s.k ? 7 : 0) : 3, 0.6); k.body.pose(s.A === '高' ? 'proud' : s.k === 0 && small(s) ? 'arms' : 'stand'); }
    this.ways.set(s); this.way = this.done; if (this.done) { this.path?.(false); if (!this.g.is('open')) this.g.mark('open'); }
  }
  /** False until she stands where the state says. The engine rehearses frames before that, with her at the entrance: where she is then means nothing. */
  private awake = false;
  /** She and the fox are on their feet: life begins. */
  /** Behind the title: the land as she left it, and nobody says anything. */
  asLeft(): void {
    const p = this.ctx.player, f = this.g.fox; if (!small(this.s)) { v.set(p.pos.x - 0.78, p.pos.y, p.pos.z + 0.32); this.ctx.nav.snap(v, p.pos); f.show([v.x, v.y, v.z], 0.7); f.body.settle('sit'); }   // the two of them, as she left them
    this.ctx.cam.floorY = 0; this.light(0); this.where(); this.where(); this.framed = this.shot(); this.ctx.cam.cut(this.framed); }
  begin(): void { this.awake = true; this.stones.sleep(fresh(this.s)); this.ctx.cam.floorY = 0; /* whoever opens the game on the summit had the summit for a floor, and on the way down the camera sank under the land: she was gone (25 December) */ this.light(0); this.aimed = ''; this.aim(); const s = this.s, k = this.kid; k.lookAt(this.her); this.foxFor(0); this.film = false; this.wide = 0; this.where(); this.where(); /* (from the corner to the lake in two steps) */ this.framed = this.shot(); this.ctx.cam.cut(this.framed); this.snore(); this.river(false); const job = ++k.job; if (s.A === '大') { if (!small(s)) void this.lonely(job); } else if (small(s) && s.k === 0) void this.closer(job); else if (s.k === 0 && s.A !== '低' && s.A !== '高') void this.wish(job); void this.finish(); }

  update(dt: number): void {
    this.world.blank = !this.seen('night');
    const w = this.world, p = this.ctx.player, st = this.stones, still = w.width.moving; w.update(dt); const S = w.s;
    if (still && !w.width.moving) { this.ways.set(this.s, true); this.goOn(); }
    // she stays where she stands; the world does the rest
    const h = this.hold;
    if (h) {
      const q = 1 - Math.exp(-dt * 4.5); if (this.s.at === 'top') { h[0] += (Math.min(LEDGE.x1 - 0.8, Math.max(LEDGE.x0 + 1.9, h[0])) - h[0]) * q; h[1] += (Math.min(LEDGE.z1 - 0.55, Math.max(-1.5, h[1])) - h[1]) * q; }
      const flat = S > 0.8 && S < 1.3, west = this.s.at === 'west' ? GROUP.west : GROUP.east, y = flat ? Math.max(0, w.groundOnHill(h[0], h[1])) : 0; if (this.fresh) { this.fresh = false; this.lag = p.pos.y - y * S; } this.lag *= Math.exp(-dt * 6); w.at(h[0], y, h[1], west, p.pos); p.pos.y += this.lag;
      const f = this.g.fox; if (f.here && !this.foxAt && flat) { const fx = h[0] - 0.95, fz = h[1] + 0.3; w.at(fx, Math.max(0, w.groundOnHill(fx, fz)), fz, west, f.body.pos); f.body.pos.y += this.lag; }
    } else if (this.awake) { this.side(); this.keys(dt); }
    if (this.foxAt) { const b = this.g.fox.body, a = this.foxAt; w.at(a[0], this.foxUp, a[1], a[0] < riverX(a[1]) ? GROUP.west : GROUP.east, b.pos); }
    this.g.fox.body.scale = Math.max(0.125, S);
    this.kid.live(dt); this.kid.update(dt);
    st.ride(); if (w.busy) st.moved();
    // clickable things follow the world
    for (let i = 0; i < this.spots.length; i++) { const q = this.spots[i], a = STONES[q.id], grp = GROUPS[q.id]; w.at(a.at[0], a.h * 0.5, a.at[1] + 0.1, grp, q.pos); q.def.r = Math.max(0.34, a.h * 0.52 * S); q.near = 1.2 + a.w * 0.36 * S; w.at(a.at[0], 0, a.at[1], grp, v); const own = S > 0.5 && S < 2 && a.h < 1.2; /* as tall as she is: she stands beside it, or she would hide it */
      q.stand[0] = v.x + (q.id === 'M' ? -0.75 : q.id === 'T' ? -0.05 : q.id === 'L' ? -1.28 * S : q.id === 'W' && S < 2 ? -0.88 : own ? (q.id === 'A' || q.id === 'C1' ? -0.44 : 0.44) : q.id === 'C1' ? 0.08 + 0.0247 * S * S : q.id === 'C2' ? -0.08 - 0.0247 * S * S : q.id === 'B' && S > 5 ? 0.38 * S : 0.08); /* (B: where she will stand beside it when she has grown) */
      q.stand[1] = v.z + (q.id === 'T' ? 2.0 : q.id === 'L' ? 0.92 * S : q.id === 'W' && S < 2 ? 0.62 : /* beside those two: in front of them her hat lay on the last sign */ own ? 0.42 : S > 5 && a.w < 0.35 ? 0.55 : Math.max(0.62, 0.35 + a.w * 0.9 * S)); /* small as she is, she stands beside the river stones, at the water */ }
    // the words ride on their stones. The one that is meant now breathes in its recess, and the one under the pointer comes out a little: it is loose
    { const call = this.awake ? CALLS[this.aimed] : undefined; let any = false;
      if (!this.tiles.length) this.tiles.push(...this.words.keys());
      for (let i = 0; i < this.tiles.length; i++) {
        const name = this.tiles[i], q = this.words.get(name)!, r = (this.seats[name] ??= st.recess(name)!), grp = GROUPS[(name[0] === 'C' ? name : stoneAt(name)) as StoneId]; w.at(r.x, r.y, r.z, grp, q.pos); q.def.r = Math.max(0.1, r.r * S);
        const out = st.tileOut(name) > 0, to = out ? 0 : this.over === name ? 1 : call === name ? 0.45 + 0.45 * Math.sin(this.ctx.time * 3.1) : 0, was = this.lifts[name] ?? 0, now = Math.abs(to - was) < 0.004 ? to : was + (to - was) * (1 - Math.exp(-dt * 11)); if (now === was) continue; this.lifts[name] = now; if (!out) { st.setTile(name, 0, 0, r.r * 0.20 * now, 0); any = true; }
      }
      if (any) st.moved(); if (call && this.ctx.time > this.glintAt) { this.glintAt = this.ctx.time + 3.4; const q = this.words.get(call)!; fx.sparkle([q.pos.x, q.pos.y, q.pos.z + 0.05 * S], { size: 0.16 * S, quiet: true }); } }
    // 人は 低い
    if (this.low !== this.lowTo) { this.low += (this.lowTo - this.low) * (1 - Math.exp(-dt * 9)); if (Math.abs(this.low - this.lowTo) < 0.004) { this.low = this.lowTo; if (!this.low) this.soft[3] = 0; } }
    if (this.low > 0) { const u = this.soft; u.fill(0); u[0] = p.pos.x; u[1] = p.pos.y; u[2] = p.pos.z; u[3] = 0.62; u[4] = 1.15; u[5] = 0.95; u[6] = -1; u[7] = 1; u[8] = 1 + 0.32 * this.low; u[9] = 1 - 0.50 * this.low; u[10] = 1 + 0.32 * this.low; u[20] = 1; }
    else if (w.shiver > 0) { const u = this.soft, k = (w.shiver = Math.max(0, w.shiver - dt * 0.9)); u.fill(0); if (k > 0 && !small(this.s)) { w.at(FIR[0], 0, FIR[2], GROUP.east, v); u[0] = v.x; u[1] = v.y; u[2] = v.z; u[3] = 2.1 * S; u[4] = FIR[1] * S; u[5] = 2.8 * S; u[6] = -1; u[8] = u[9] = u[10] = 1; u[16] = 0.09 * k * Math.sin(this.ctx.time * 19); u[20] = 1; } }
    if (this.thirsty) { this.t.ducks.visible = !small(this.s); this.row(0.65, Math.PI); } this.hang(dt); w.pets(dt, this.t, this.s); this.vale(dt); this.loose();
    if (this.ctx.time > 0.2) this.watch();
    if (this.awake) this.follow();
  }
  /** Two words that wait where nobody can reach them: one flutters on the tip of the needle, one is stuck in the snow of the fir. */
  private loose(): void {
    const s = this.s, S = this.world.s, t = this.ctx.time, a = this.t.takai, b = this.t.ki, far = small(s);
    if (s.k === 0) { a.visible = !far; if (!far) { this.world.at(NEEDLE[0] + 0.02, NEEDLE[1] + 0.98, NEEDLE[2] + 0.1, GROUP.east, v); a.put(v.x, v.y, v.z, 0.62 * S, 0.16 * Math.sin(t * 1.3), 0.07 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1)); } }
    if (this.tree) { b.visible = !far; if (!far) { this.world.at(FIR[0] + 0.92, 2.55, FIR[2] + 1.28, GROUP.east, v); b.put(v.x, v.y, v.z, 0.36 * S, 0.25, -0.35 + 0.03 * Math.sin(t * 1.7)); } }
  }

  // ───────────────────────────────────────── for the fox, tests and pictures

  report(): unknown { return { state: keyOf(this.s), near: this.near, says: Object.fromEntries(ALL.map((x) => [x, sentence(this.s, x)])), tray: this.tray().map((t) => t.glyph), done: this.done, next: advice(this.s), step: this.step(), busy: this.world.busy || this.coming.size > 0 || !!this.unlock || this.hopping || this.pending.length > 0, sky: this.skyNow }; }
  /** Which of the seven puzzles she is at. 0: none left. */
  step(): number { const s = this.s; if (this.done) return s.at === 'top' ? 0 : small(s) ? (s.at === 'west' ? 1 : 2) : s.B === '大' ? 2 : 5; /* whoever has gone on playing finds the way up again */ if (goal(s)) return 0; if (small(s)) return s.at === 'west' ? 1 : 2; if (s.B === '大') return 2; if (s.k < 2) return 3; if (sunUp(s)) return 7; if (s.at === 'top' && sunStone(s)) return 6; return s.M !== '高' && !this.seen('tagM') ? 4 : 5; }
  /** What the fox would do: the word, and the stone it belongs to. */
  next(): { op: string; stone: Stone | null } | null { const op = advice(this.s); return op ? { op, stone: isWord(op) ? stoneOf(op[0] as Slot) : op === 'roll' ? 'T' : null } : null; }
  /** The third step of help: it is done for her, on the spot where she would have done it. */
  async help(): Promise<void> {
    const n = this.next(), ctx = this.ctx; if (!n) return; if (n.op === 'cross') { const l = this.local(), to = this.ways.other(l[1], this.s); await ctx.player.walkTo(to); return; }
    if (n.stone === 'C' && this.s.at === 'top') { this.write(); await ctx.wait(0.9); if (this.next()?.op === n.op) this.do(n.op); return; }
    const i = ctx.items.get(`stone:${n.stone === 'C' ? (this.s.at === 'west' ? 'C1' : 'C2') : n.stone}`); if (i && this.near !== n.stone) await ctx.app.use(i); if (this.next()?.op === n.op) this.do(n.op);
  }
  /** Straight to a state: for tests and pictures. */
  set(s: State): void {
    this.s = s; save().done = false; this.keep(); this.coming.clear(); this.pending = []; this.lock(false); this.g.signs.sweep(); this.kid.job++; this.job++; this.wj++; this.sj++; this.fj++; this.near = this.clicked = null; this.restore(); this.world.update(0); this.feet(); this.begin(); this.show();
  }
  jump(ops: readonly string[]): void { let s = start(); for (const op of ops) { const n = apply(s, op); if (!n) throw new Error(`a4s2: cannot do ${op}`); s = n; } this.set(s); }
  /** Somewhere sensible for the state she is in: the entrance of this place depends on what the stones say. */
  feet(): void { const s = this.s, p = this.ctx.player, at: readonly [number, number] = s.at === 'top' ? [6.7, -0.75] : s.at === 'west' ? SPAWN : small(s) ? [-7.7, 3.05] : s.B === '大' ? [-6.9, 3.6] : [-7.3, 3.4]; this.world.at(at[0], s.at === 'top' ? LEDGE.y : 0, at[1], s.at === 'west' ? GROUP.west : GROUP.east, v); this.ctx.nav.snap(v); p.nav = this.ctx.nav; p.place([v.x, v.y, v.z], s.at === 'west' ? 2.1 : 0.5); }
  /** The land has its colour since she grew. The engine sets the ground back to nearly blank after build() (restoreWords), so whoever comes back gets it here. */
  ground(): void { if (this.seen('night')) this.ctx.reveal.set(0, 1); }
  /** Is she where the state says she is? (A save from another moment, an entrance that belongs to another size.) */
  lost(): boolean { const s = this.s, y = this.ctx.player.pos.y; if ((s.at === 'top') !== y > 15) return true; if (s.at === 'top') return false; const l = this.local(); return (l[0] < riverX(l[1]) ? 'west' : 'east') !== s.at || (!small(s) && s.at === 'west' && l[0] < -13.3) /* closed while she was growing: the word is saved, and her place is still the one of the big world, out of the picture (tools/states.mjs) */ || (small(s) && (Math.abs(l[0] + 9.8) > 3.4 || Math.abs(l[1] - 2.6) > 1.9)) || (fresh(s) && l[0] < -10.7) /* (a climb from before tonight: she stood left of the picture that begins now) */; }
}
