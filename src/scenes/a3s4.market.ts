/**
 * III-4: the thread that runs through the scene. Holds what every part needs (people, lamps, tree, close-up, puzzles, her name) and the few
 * things they all do: somebody speaks, Chika points and calls, the player carries something, a group of lamps comes on.
 */
import { Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import { spotOf, type Spot } from '../core/actor';
import { ease } from '../core/ease';
import type { Shot } from '../core/camera';
import { audio } from '../audio/index.ts';
import { game, stage, type Stage, type Voice } from '../game';
import { store } from '../core/store';
import type { Courier } from '../chars';
import { envelope, marketSet, toRomaji, type Envelope, type MarketSet } from '../lang';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { Geo, V2, V3 } from '../kit/geo';
import type { Cast } from './a3s4.cast';
import type { CloseUp } from './a3s4.close';
import type { FolkId, LanternAct } from './a3s4.folk';
import { G, type Lamp, type LampLetters, type Lights } from './a3s4.lamps';
import { ARCH, byArch, C } from './a3s4.plan';
import type { Fir } from './a3s4.tree';
import type { Giant } from './a3s4.karel';
import { land } from './a3s4.town';
import { gift } from './a3s4.gift';
import { Called } from './a3s4.called';

export type Carried = { kind: 'board' | 'lamp' | 'gift' | 'tray' | 'paper'; id: string; /** Follows her every frame: middle of what she holds. */ follow: (x: number, y: number, z: number, yaw: number) => void; /** Metres above her feet. */ up: number; ahead?: number; /** Held up over her head with both arms: half its width. */ wide?: number };
export interface Pack { L: Lights; letters: LampLetters; fir: Fir; cast: Cast; close: CloseUp }

export class Market implements Pack {
  readonly g: Stage;
  readonly L!: Lights; readonly letters!: LampLetters; readonly fir!: Fir; readonly cast!: Cast; readonly close!: CloseUp;
  /** Her name in katakana, アナタ when nobody has set one. */
  readonly env: Envelope;
  readonly goods: MarketSet;
  /** Karel, behind the roofs, if he is awake. */
  giant: Giant | null = null;
  hand: Carried | null = null;
  /** Who has a name, and has said it in the dark. */
  readonly called: Called;
  private readonly voices = new Map<string, Voice>();
  /** Lamps that belong to a sign in the world, by the word on it: where a letter can be stolen, where a name glows. */
  readonly signs = new Map<string, Lamp[]>();
  /** Wires, posts, flags, plates: everything small that never moves, in one mesh (added at the end of build()). */
  readonly small: Geo;
  /** Lettering on small things: stones, tags, badges, advertisements. One draw call for all of them. */
  readonly ink: InkGlyphs;
  constructor(readonly ctx: SceneCtx) {
    const me = gift();
    this.env = envelope(me.name, { override: me.kana });
    this.goods = marketSet(this.env.name, 'spine');
    this.g = stage(ctx, { card: 'later', sheets: 24, signs: 150, warm: '火水木山口名夕光売言読' }); this.g.full = () => this.hand !== null;
    this.small = ctx.geo(200); this.ink = ink.signs(ctx, 96); this.called = new Called(this);
  }
  take(p: Pack): void { Object.assign(this, p); this.legs(); }
  /** The square is wide: for anything more than a few steps away she runs, and when a key is held down she gets faster (as in the lamp street). */
  private legs(): void {
    const { ctx, her } = this, walk = her.walkTo.bind(her), v0 = her.speed, own = her as { walkTo?: Courier['walkTo'] }, goal = new Vector3(); let fast = false, held = 0;
    her.walkTo = (to, o = {}) => { spotOf(to, her.pos.y, goal); fast = o.speed === undefined && !o.free && goal.distanceTo(her.pos) > 5; return walk(to, fast ? { ...o, speed: 4.2 } : o); };
    ctx.onUpdate((dt) => { const a = ctx.app.input.axis, keys = !ctx.app.input.locked && (a.x || a.y); held = keys ? Math.min(1.6, held + dt) : 0; her.speed = v0 + 1.8 * ease.soft(Math.max(0, held - 0.6)); her.running = (fast && her.walking) || held > 1.1; });
    ctx.own({ dispose: () => { delete own.walkTo; her.speed = v0; her.running = false; } });
  }
  get her(): Courier { return this.ctx.player as Courier; }
  get chika() { return this.cast.chika; }
  /** Asked hundreds of times in every frame: the full name of a flag is put together only once. */
  is(k: string): boolean { let f = this.keys.get(k); if (f === undefined) this.keys.set(k, (f = `a3s4.${k}`)); return store.is(f); }
  private readonly keys = new Map<string, string>();
  mark(k: string): void { this.g.mark(k); }
  /** The picture she walks about in. Closer while it is about people and their names: from far away a dog is forty pixels tall. */
  get view(): 'walk' | 'feast' { return this.is('bells') && !this.is('name') ? 'feast' : 'walk'; }
  /** The scenes before this one are in the build and she has walked through them. */
  get full(): boolean { return store.is('cabinDone'); }
  /** She has seen the lamp street, so its signs may stand beside her letters. */
  get street(): boolean { return store.is('streetDone'); }

  // ───────────────────────────────────────── her hands stay free (stage 6, G8)

  /** The picture that belongs to the place where she stands: a counter, the row of the small stalls. null = the square. The zones set it. */
  picture: string | null = null;
  /** A film that lets go of her early: what comes after `free()` goes on while she already walks and clicks. Resolves when her hands are free. */
  film(fn: (free: () => void) => Promise<void>): Promise<void> {
    let open!: () => void; const hands = new Promise<void>((r) => { open = r; });
    void fn(open).catch((e: unknown) => { if (!this.ctx.gone) console.error('a3s4', e); }).then(open); return this.ctx.cutscene(() => hands);
  }
  /** The picture stays where something is going on, for so many seconds at most. As soon as she sets out it is hers again, and if something else has sent it away it is left alone. Whoever is on her way already keeps her own picture. */
  async stay(seconds: number, shot?: string | Partial<Shot>, s = 1.6): Promise<void> {
    const { ctx } = this, h = this.her.pos, x = h.x, z = h.z, t0 = ctx.time, { axis } = ctx.app.input; if (shot !== undefined) { if (this.her.walking || axis.x || axis.y) return; void ctx.cam.play(shot, s); } const mine = ctx.cam.shot;
    await ctx.until(() => { ctx.app.lens.wide(0.3); return ctx.gone || ctx.cam.shot !== mine || ctx.time - t0 > seconds || Math.hypot(h.x - x, h.z - z) > 0.45; }); // (the whole of it: the lens would go in to her)
    if (!ctx.gone && ctx.cam.shot === mine && !ctx.app.input.holds('cutscene')) void ctx.cam.play(this.picture ?? this.view, 1.5);
  }

  /** For a moment every click, wherever it lands, means one and the same thing: the red button in the dark, her name that wants to fly. wait(n, s) = until the n-th click; whoever only looks gets it after s seconds. */
  taps(): { count: number; wait(n: number, seconds: number): Promise<void>; end(): void } {
    const { ctx } = this, { app } = ctx, was = app.onClick, mine = (): boolean => { t.count++; return true; }, t = { count: 0, wait: (n: number, seconds: number): Promise<void> => { const t0 = ctx.time; return ctx.until(() => ctx.gone || t.count >= n || ctx.time - t0 > seconds); }, end: (): void => { if (app.onClick === mine) app.onClick = was; } };
    app.onClick = mine; ctx.own({ dispose: t.end }); return t;
  }

  // ───────────────────────────────────────── speaking

  voice(id: FolkId): Voice {
    let v = this.voices.get(id);
    if (!v) { const a = this.cast[id]; v = this.g.speaker({ id, name: NAMES[id] ?? id, folk: 'lantern', at: { pos: id === 'chika' ? this.mouth : a.pos, lift: a.top + 0.22 }, pitch: PITCH[id] ?? 0 }); this.voices.set(id, v); }
    return v;
  }
  /** Over whom Chika's words stand. At the fuse box they move over the blank screens of the arch: the letters she calls out must stay free. */
  private readonly mouth = new Vector3();
  /** The light that goes with Chika. */ beside: { move(x: number, y: number, z: number): unknown; power: number } | null = null; private bx = 0; private bz = 0;
  update(): void { const c = this.cast.chika.pos, b = this.beside; if (b && Math.abs(c.x - this.bx) + Math.abs(c.z - this.bz) > 0.12) { this.bx = c.x; this.bz = c.z; b.move(c.x, c.y + 0.85, c.z + 0.3); }
    const k = this.full || this.is('arch') ? 0 : 1; this.mouth.set(c.x + ASIDE[0] * k, c.y, c.z + ASIDE[1] * k); this.cull(); }
  /**
   * Whoever is not in the picture is not drawn (the renderer cannot know: their bodies move in the shader), and whoever sits behind the closed arch
   * sleeps. Looked at again when the view moves, when the arch opens, and four times a second.
   */
  private cull(): void {
    const { app, cam } = this.ctx, shut = this.is('arch') ? null : this.full ? BEHIND : BEHIND_BOX, p = cam.cam.position, f = cam.fwd, e = this.eye;
    if (shut === this.shut && ++this.rest < 15 && Math.abs(p.x - e[0]) + Math.abs(p.y - e[1]) + Math.abs(p.z - e[2]) < 0.03 && Math.abs(f.x - e[3]) + Math.abs(f.y - e[4]) + Math.abs(f.z - e[5]) < 0.003) return;
    e[0] = p.x; e[1] = p.y; e[2] = p.z; e[3] = f.x; e[4] = f.y; e[5] = f.z; this.rest = 0; const s = this.spot, W = app.width, H = app.height; if (!this.folk.length) this.folk.push(...(Object.keys(this.cast) as FolkId[]));
    for (const id of this.folk) {
      const a = this.cast[id], q = a.pos, hid = shut !== null && shut.has(id), r = 2.6 * cam.pixelsPerMetre(q.x, q.y, q.z), on = a.visible && !hid && cam.project(q.x, q.y, q.z, s) && s.x > -r && s.x < W + r && s.y > -r && s.y < H + r;
      for (const b of a.puppets) { if (b.visible !== on) b.visible = on; if (on && b.shadow.visible && SEATED.has(id)) b.shadow.visible = false; }
      if (shut !== this.shut) { const u = a as { update?: unknown }; if (hid) u.update = asleep; else delete u.update; }
    }
    this.shut = shut;
  }
  private readonly spot = { x: 0, y: 0 }; private readonly eye = new Float32Array(6); private readonly folk: FolkId[] = []; private rest = 99; private shut: ReadonlySet<string> | null = null;
  /** Where something is on the screen, for the ear. */
  pan(x: number): number { return Math.max(-0.8, Math.min(0.8, (x - this.ctx.cam.cam.position.x) / 14)); }
  /** A line. `act` goes with it. Resolves when it has been read. */
  say(id: FolkId, text: string, o: { act?: LanternAct; romaji?: string; hold?: number; now?: boolean; words?: readonly string[] } = {}): Promise<void> {
    const a = this.cast[id];
    if (o.act) void a.play(o.act);
    const line = { text, ...(o.romaji !== undefined ? { romaji: o.romaji } : {}), ...(o.words ? { words: o.words } : {}) };
    return this.voice(id).say(line, { now: o.now ?? true, ...(o.hold !== undefined ? { hold: o.hold } : {}) });
  }
  /** Somebody holds a pose for a while, then goes back to what he was doing. */
  async pose(id: FolkId, p: LanternAct, seconds: number): Promise<void> { const a = this.cast[id], b = a.base; if (b === p) return; a.settle(p); await this.ctx.wait(seconds); if (a.base === p) a.settle(b); }
  /**
   * Pointing and calling: Chika stops, points at the thing (never at the sign), says what it is; "yoshi!" when it is in order.
   * `lamps` light up letter by letter with her voice.
   */
  async call(at: V3, word: string, o: { yoshi?: boolean; lamps?: readonly Lamp[]; hold?: number; quick?: boolean } = {}): Promise<void> {
    const c = this.chika, k = o.quick ? 0.7 : 1;
    c.lookAt([at[0], at[1], at[2]]); await c.turnTo([at[0], at[2]] as unknown as Spot);
    void c.play('point', { speed: 1 / k });
    if (o.lamps) void this.spell(o.lamps);
    void this.say('chika', word, { hold: o.hold ?? 0.7 });
    await this.ctx.wait(0.95 * k);
    if (o.yoshi) { audio.sfx('whistle', { gain: 0.35 }); void c.play('yoshi'); void this.say('chika', `${word}、ヨシ！`, { hold: 0.7, romaji: `${toRomaji(word)}, yoshi!` }); await this.ctx.wait(1.0 * k); }
    c.lookAt(this.her);
  }
  /** Letters light one after the other, each with its own note; at the end they stay lit (or go dark again). */
  async spell(l: readonly Lamp[], o: { stay?: boolean; step?: number; gain?: number } = {}): Promise<void> {
    const st = o.step ?? 0.17;
    for (const x of l) { if (!x.visible) continue; audio.beat(x.char, o.gain ?? 0.8, this.pan(x.pos.x)); void this.glow(x, 1.25, 0.08).then(() => this.glow(x, o.stay === false ? 0 : 1, 0.35)); await this.ctx.wait(st); }
  }
  async glow(l: Lamp, to: number, s = 0.4): Promise<void> { const a = l.lit; await this.ctx.tween(s, (k) => { l.lit = a + (to - a) * k; l.touch(); }); }
  lit(l: readonly Lamp[], k: number): void { for (const x of l) { x.lit = k; x.touch(); } }

  // ───────────────────────────────────────── carrying one thing

  carry(c: Carried): void { this.hand = c; if (c.wide) this.her.span = c.wide; this.her.settle(c.wide ? 'aloft' : 'carry'); this.place(); }
  drop(): Carried | null { const c = this.hand; this.hand = null; if (c?.wide) this.her.span = 0.085; this.her.settle('stand'); return c; }
  carries(kind: Carried['kind'], id?: string): boolean { return this.hand?.kind === kind && (id === undefined || this.hand.id === id); }
  place(): void { const c = this.hand; if (!c) return; const p = this.her.pos, a = this.her.yaw, d = c.ahead ?? 0.26; c.follow(p.x + Math.sin(a) * d, p.y + this.her.air + c.up, p.z + Math.cos(a) * d, a); }

  // ───────────────────────────────────────── light

  /** Lamps that only light their surroundings: on or off at once, or growing from their middle. */
  lamp(ch: number, on: boolean, at?: V3): void { const r = this.ctx.reveal; if (!on) { r.set(ch, 0); return; } if (at) void r.flood(ch, at, { seconds: 1.2, reach: 26 }); else r.set(ch, 1); }
  flood(ch: number, at: V3, o: { seconds?: number; reach?: number } = {}): Promise<void> { return this.ctx.reveal.flood(ch, at, o); }
  /** A word of the scene is given back: channel, save, music. */
  give(word: string, at: V3, o: { seconds?: number; reach?: number } = {}): Promise<void> { return this.ctx.name(word, at, o); }
  /** A small print for her notebook: what is on the screen right now. */
  print(id: string, caption: string, take = true): void { game.keep(id, caption, take); }
  on(x: number, z: number): V3 { return [x, land(x, z), z]; }
  goTo(to: V2 | V3, face?: Spot | number): Promise<boolean> { return this.her.walkTo(to as Spot, face === undefined ? {} : { face }); }
}
const ASIDE = ((p): readonly [number, number] => [p[0] - ARCH[0], p[2] - ARCH[2]])(byArch(-1.45, 0));
const asleep = (): void => { /* nobody can see them breathe */ };
/** Who sits behind the paper screens (and behind the fuse box) while the arch is shut. */
const BEHIND: ReadonlySet<string> = new Set(['she', 'he', 'noel', 'moka']), BEHIND_BOX: ReadonlySet<string> = new Set([...BEHIND, 'kidA', 'kidB', 'kidC']);
/** They sit behind tables, between lamps: nobody sees their shadow, and five drawings less is what the square needs when it is full. */
const SEATED: ReadonlySet<string> = new Set(['kidB', 'kidC', 'she', 'girl', 'boy']);
const NAMES: Partial<Record<FolkId, string>> = { chika: 'Chika', noel: 'the smallest lamp', moka: 'Moka', seller: 'the word-seller', kidA: 'a child', kidB: 'a child', kidC: 'a child', she: 'a guest', he: 'a guest', big: 'the enormous man', girl: 'a girl', boy: 'a boy', taro: 'Taro', snowman: 'the snowman' };
const PITCH: Partial<Record<FolkId, number>> = { chika: 4, noel: 11, moka: -7, seller: -3, kidA: 8, kidB: 9, kidC: 10, she: 2, he: -3, big: -12, girl: 7, boy: 5, taro: 3 };
export { C, G };
