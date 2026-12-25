/**
 * II-F, after the great evening: there is powder left, and no words. Any leaf she puts into the tube is written in the sky:
 * first the picture, then the sign, and below it how it is said, one sound after the other.
 *
 *   two of them side by side   that make a sign fly together (日 月 → 明); that make a word are called as one (火 山 → かざん)
 *   the boats call for something they would like to see: a word they can say, and she has to know which leaf that is
 *   some signs do what they say (大 一 雨 岩 休 …)
 *
 * Nobody has to: whoever sends nothing up, or has enough (Nagi, Gama), goes on to the moon after a few seconds.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { game } from '../game/game';
import type { Sheet } from '../game/sheets';
import type { Stage, Target } from '../game/stage';
import { pictureOf } from '../game/doodles';
import type { V2, V3 } from '../kit/geo';
import { fuse, kanji } from '../lang/kanji';
import { toRomaji } from '../lang/romaji';
import { joinKanji } from '../lang/words';
import { Show, type Hue } from './a2f.fire';
import { AT } from './a2f.plan';
import type { Play } from './a2f.play';

const Z = -24, Y = 12.6, SIDE = [-5.2, 5.4] as const, SIZE = 7.6;
const GOLD = 0, WHITE = 1, RED = 2, TEAL = 3, PINK = 4, EMBER = 5;
/** What colour the picture burns in. */
const HUE: Readonly<Record<string, Hue>> = { 火: RED, 炎: RED, 日: RED, 花: PINK, 好: PINK, 女: PINK, 子: PINK, 石: EMBER, 岩: EMBER, 土: EMBER, 畑: EMBER, 金: GOLD, 雪: WHITE, 月: GOLD, 晶: WHITE, 紙: WHITE, 朝: RED, 羽: WHITE, 鳥: WHITE };
/** How a sign is said here, with its tail. */
const said = (c: string): string => { if (c === '羽') return 'はね'; /* わ only counts birds */ const r = kanji(c)?.readings[0]; return r ? r.kana + (r.tail ?? '') : c; };
/** き ょ う is two beats, not three. */
const beats = (kana: string): string[] => kana.match(/.[ゃゅょぁぃぅぇぉ]?/gu) ?? [];
interface Up { readonly c: string; readonly t: number; readonly side: 0 | 1; readonly range: V2 }

export class Own {
  readonly shots: Show; private readonly ctx: SceneCtx; private readonly g: Stage;
  private open = false; private up: Up | null = null; private before: V2[] = []; private flying = 0; private choosing = false; private idle = 0; private count = 0; private enough = false; private helped = false;
  /** What the boats have asked for, and what was up already. */
  private wish = ''; private wished = 0; private readonly seen = new Set<string>();
  private readonly target: Target;
  constructor(private readonly p: Play) {
    const { ctx, g } = p, seat: V2 = [AT.seat[0], AT.seat[2]]; this.ctx = ctx; this.g = g; this.shots = new Show(ctx, AT.muzzle);
    this.shots.done(5200);
    const t: Target = (this.target = { id: 'tag:sky', pos: new Vector3(AT.muzzle[0], AT.muzzle[1] - 1.2, AT.muzzle[2]), r: 1.5, foot: { pos: new Vector3(0, 11.5, Z), r: 13 }, size: 0.8, cord: 0, purpose: 'give', stand: seat, knot: () => [AT.muzzle[0], AT.muzzle[1] + 0.25, AT.muzzle[2] + 0.1], active: () => this.open && this.flying < 2, soon: () => this.open, text: () => '', current: () => null, touch: () => { void this.choose(); }, take: (item, sheet) => this.take(item, sheet) }); g.addTarget(t);
    g.hint({ id: 'own', open: () => this.open && !this.helped, look: () => ({ at: [AT.muzzle[0], AT.muzzle[1] - 1.2, AT.muzzle[2] + 0.4], thing: 'big tube' }), show: async () => { this.helped = true; const l = game.leaves().find((x) => x.glyph === '花') ?? game.leaves().find((x) => x.glyph); if (l) await g.bring(t, l.id); } });
    for (const [id, who] of [['nagi', p.nagi], ['gama', p.gama]] as const) ctx.interact({ id: `enough:${id}`, at: who, lift: 0.9, r: 0.8, remote: true, quiet: true, priority: 0.6, when: () => this.open, use: () => { void who.play('nod'); this.enough = true; } });
    ctx.onUpdate((dt) => { if (this.open) ctx.app.lens.wide(0.6); /* what she does happens in the sky: the picture stays whole */ if (this.waits >= 0 && ctx.app.input.presses !== this.waits) this.waits = -1; if (this.open && this.waits < 0 && !this.flying && !this.choosing && !game.held()) this.idle += dt; });
  }
  /** The game was opened here, and she has not touched anything yet: the sky waits for her, and not the other way round. -1 = she has. */
  private waits = -1;
  private async choose(): Promise<void> { this.choosing = true; try { await this.g.choose(this.target); } finally { this.choosing = false; this.idle = 0; } }

  /** The time that is hers. */
  async run(opened = false): Promise<void> {
    const { ctx, g, p } = this; if (g.is('own') && !p.again) return; // (who comes to see it again gets the powder again)
    const late = opened && !p.again; /* the game was closed here and is open again: she needs a moment, and somebody has to say again what the tube is for */ this.open = true; this.shots.start(0); audio.scene('finale'); audio.mood('loud'); audio.intensity(0.45); void ctx.cam.play('main', 1.2); await ctx.wait(0.9);
    for (const f of p.frogs) void f.play('gasp'); void p.says.frogs.say('fr.more', { now: true }); void g.tell('s2f.left', { high: true, again: late }); if (late) { this.waits = ctx.app.input.presses; ctx.after(3.5, () => { if (this.open && !this.count && !this.wish) this.call(); }); } g.nudge('nud.sky', { draw: 'drag', at: [0, 10.5, Z], until: () => this.count > 0 || !this.open, after: 2.5 });
    // while nobody does anything the boats ask for something, once in a while. Then it is quiet by itself
    await ctx.until(() => { if (this.idle > (this.wished ? 9 : 7) && !this.wish && this.wished < 5 && (this.count > 0 || this.wished === 0)) this.call(); return this.enough || this.idle > (this.count ? 21 : 17); });
    this.open = false; g.mark('own'); if (this.up) this.shots.let(this.up.range); for (const r of this.before) this.shots.let(r); await ctx.wait(1.2); ctx.after(4, () => { this.shots.stop(); });
  }
  /** Somebody on the boats would like to see something she has. They can only say it. */
  private call(): void {
    const l = game.leaves().map((x) => x.glyph).filter((c) => c && [...c].length === 1 && kanji(c) && !'晶杲杳仙閑旦'.includes(c) /* signs with a sound, but no words: nobody can call for them */ && !this.seen.has(c) && game.lex.knows(c)); this.wished++; if (!l.length) return;
    this.wish = l[(this.count * 7 + this.wished * 3) % l.length]; const kana = said(this.wish); this.idle = Math.min(this.idle, 7); void this.p.says.boats.say({ text: `${kana}！`, romaji: `${toRomaji(kana)}!` }, { now: true, hold: 5 }); audio.sfx('laugh', { gain: 0.3 });
  }

  // ───────────────────────────────────────── one leaf
  private async take(item: string, sheet: Sheet): Promise<void> {
    const c = [...game.bag.glyph(item)][0]; if (!c) { this.p.tube.shake(0.03); audio.sfx('cough', { pitch: -9 }); await this.g.home(sheet); return; }
    sheet.free(); this.waits = -1; void this.launch(c);
  }
  private at(t: number, fn: () => void): void { this.ctx.after(Math.max(0, t - this.shots.clock), () => { if (!this.ctx.gone) fn(); }); }
  private async launch(c: string): Promise<void> {
    const { ctx, p, shots: S } = this, { tube, frogs } = p; this.flying++; this.idle = 0; this.count++;
    try {
      audio.sfx('thud', { gain: 0.6 }); tube.bump(0.05); tube.shake(0.02); for (const f of frogs) void f.play('gasp'); await ctx.wait(0.25); this.duck(); audio.sfx('light', { gain: 0.6 }); tube.hum = 3; await ctx.wait(0.4); tube.hum = 0;
      if (STUCK.includes(c)) await this.stuck(); else { tube.shake(0.05); fx?.smoke([AT.muzzle[0], AT.muzzle[1] + 0.2, AT.muzzle[2]], { size: 1.0 } as never); }
      const now = S.clock, last = this.up && now - this.up.t < 6.5 ? this.up : null, pair = last && last.side === 0 && ![last.c + c, c + last.c].includes('手紙') ? last : null, side: 0 | 1 = pair ? 1 : 0; // (the one pair nobody may read yet stays apart)
      if (!pair) { if (this.up) S.let(this.up.range); for (const r of this.before) S.let(r); this.before = []; }
      const t = this.write(c, side), kana = said(c), hit = this.wish === c; this.seen.add(c); this.at(t + 0.5, () => { if (!game.lex.knows(c)) this.g.confirm(c, 'sky', { quiet: true }); this.g.sound(c, 'sky'); }); this.up = { c, t, side, range: S.more() }; if (!pair) this.before = []; else { this.before.push(pair.range); S.stay(pair.range, t - S.clock + 5.4); }
      this.at(t + 0.35 + beats(kana).length * 0.24, () => { void p.says.boats.say({ text: hit ? `${kana}！` : kana, romaji: toRomaji(kana) + (hit ? '!' : '') }, { now: true, hold: 1.3 }); });
      if (hit) { this.wish = ''; this.at(t + 0.9, () => { this.thanks(); }); } else if (this.wish && this.count > 2) this.wish = '';
      if (this.count === 1) this.at(t + 1.3, () => { this.g.keep('sky'); });
      if (pair) this.at(t + 1.9, () => { this.together(pair, c); }); await ctx.wait(t - S.clock + (pair ? 2.4 : 0.6));
    } finally { this.flying--; this.idle = 0; }
  }
  /** Frogs know where the best place is when something burns. */
  private duck(): void { const { p, ctx } = this; void ctx.tween(0.22, (k) => { p.inWater = 1 + 0.9 * k; }).then(() => ctx.wait(0.9)).then(() => { audio.sfx('plip', { gain: 0.5 }); return ctx.tween(0.35, (k) => { p.inWater = 1.9 - 0.9 * k; }); }); for (const x of [1.35, 2.45, 3.55]) p.water.ring(x, -0.5, 0.7); }
  /** 閊: no. */
  private async stuck(): Promise<void> { const { p, ctx } = this, { tube } = p, m = AT.muzzle; tube.hum = 3; for (const k of [0, 1, 2]) { audio.sfx('cough', { pitch: -9 + k * 2 }); tube.shake(0.03 + k * 0.02); tube.bump(0.06); fx?.puff([m[0], m[1] + 0.1, m[2]], { size: 0.7 }); void p.frogs[k].play('shake'); await ctx.wait(0.5); } tube.hum = 0; audio.sfx('cork'); }
  /** That was what they wanted to see. */
  private thanks(): void { const { p, shots: S } = this, t = S.clock + 0.9; p.all.joy = 1; this.ctx.after(3, () => { p.all.joy = 0; }); for (const f of p.frogs) { f.voice = 1; void f.play('gasp'); } audio.cue('solved'); void p.says.frogs.say('fr.yatta', { now: true }); for (const [i, x] of [-13, 13.5].entries()) { S.flower([x, 13.5, -29], t + i * 0.3, { r: 6.5, rays: 110, kind: 'willow', hue: i ? WHITE : GOLD, rise: 0.9, w: 0.11, life: 5 }); this.at(t + i * 0.3, () => { p.burst([x, 13.5, -29], 8, GOLD); }); } audio.sfx('rocket', { gain: 0.7 }); S.more(); }

  // ───────────────────────────────────────── what is written
  /** Kana under a sign, one beat after the other. */
  private spell(kana: string, x: number, y: number, t: number, size = 2.1): void {
    const S = this.shots, l = [...kana], w = size * 1.02, b = beats(kana); l.forEach((k, i) => { const small = 'ゃゅょぁぃぅぇぉっ'.includes(k) ? 0.75 : 1; S.sign(k, [x + (i - (l.length - 1) / 2) * w, y - (1 - small) * 0.3, Z + 0.1], t + i * 0.24, { size: size * small, known: game.lex.knows(k), hold: 3.4 - i * 0.24, w: 0.046, life: 1.2 }); });
    b.forEach((k, i) => { this.at(t + i * 0.24, () => { audio.beat(k, 1, x / 26); audio.sfx('pop', { gain: 0.3, pitch: i * 2, pan: x / 26 }); const f = this.p.frogs[i % 3]; f.voice = 1; }); });
  }
  /** The sign goes up. Returns when it stands there. */
  private write(c: string, side: 0 | 1): number {
    const { p, shots: S } = this, pic = pictureOf(c), rise = 1.0, t = S.clock + rise + 0.06, x = SIDE[side], hue = HUE[c] ?? TEAL, act = ACTS[c], o = act?.(this, [x, Y, Z], t) ?? {}, size = o.size ?? SIZE, at: V3 = [x + (o.x ?? 0), o.y ?? Y, Z], first = !!pic && !o.plain, t1 = (first ? t + 1.75 : t) + (o.late ?? 0);
    audio.sfx('rocket', { gain: 0.8, pan: x / 24, pitch: o.low ? -5 : 2 });
    if (first) { S.sign(pic, at, t, { size: size * 0.92, known: true, hue, hold: 1.4, rise: o.low ? 0 : rise, w: 0.026, life: 0.7 }); S.flower(at, t, { r: size * 0.72, rays: 46, kind: 'ring', rise: 0, hue, life: 1.5, w: 0.07 }); this.at(t, () => { p.burst(at, 6, hue); }); }
    S.sign(c, at, t1, { size, known: true, hold: 4.4, rise: first || o.low ? undefined : rise, w: 0.034, life: 1.7 }); if (!o.soft) { S.flower([at[0], at[1], Z - 3], t1, { r: size * 0.95, rays: 70, rise: 0, hue, hue2: GOLD, life: 2.0 }); this.at(t1, () => { p.burst(at, Math.max(7.5, size), GOLD); }); }
    this.spell(said(c), at[0], at[1] - size / 2 - 1.5, t1 + 0.3); return t1;
  }
  /** Two of them side by side. */
  private together(a: Up, c: string): void {
    const { p, shots: S, g } = this, f = fuse([a.c, c]), w = joinKanji([a.c, c]); if ((!f && !w) || !this.up || this.up.c !== c) return; const t = S.clock + 0.12, mid: V3 = [0.2, Y + 0.3, Z + 0.4];
    if (f) { // they fall into each other
      S.let(a.range); S.let(this.up.range); const size = 10.4; audio.sfx('fuse'); S.sign(f.result, mid, t + 0.5, { size, known: game.lex.knows(f.result), hold: 4.6, w: 0.036, life: 2.0 }); S.flower([mid[0], mid[1], Z - 3], t + 0.5, { r: 11, rays: 190, rise: 0, hue: HUE[f.result] ?? TEAL, hue2: GOLD, life: 2.8, w: 0.12 }); this.spell(said(f.result), mid[0], mid[1] - size / 2 - 1.1, t + 0.9, 2.1); g.saw(f.result, 'sky'); this.at(t + 0.5, () => { p.burst(mid, 13, GOLD); }); this.at(t + 1.2 + beats(said(f.result)).length * 0.24, () => { void p.says.boats.say({ text: `${said(f.result)}！`, romaji: `${toRomaji(said(f.result))}!` }, { now: true, hold: 1.6 }); });
    } else if (w) { // they stay as they are, and are called by one name
      S.stay(a.range, 3.4); S.stay(this.up.range, 3.4);
      for (const x of SIDE) S.flower([x, Y, Z - 2], t, { r: 6.2, rays: 60, kind: 'ring', rise: 0, hue: GOLD, life: 2.2, w: 0.09 }); if (w.kanji === '花火') { S.flower([0.4, 14, -28], t + 2.3, { r: 14, rays: 420, kind: 'willow', rise: 0, hue: GOLD, w: 0.13, life: 6 }); this.at(t + 2.3, () => { p.burst([0.4, 14, -28], 13.5, GOLD); }); }
      this.spell(w.kana, 0.2, 5.4, t + 0.35, 2.3); g.saw(w.kanji ?? '', 'sky', { heard: true, words: [w.id] }); this.at(t + 0.7 + beats(w.kana).length * 0.24, () => { void p.says.boats.say({ text: `${w.kana}！`, romaji: `${w.romaji}!` }, { now: true, hold: 1.8 }); });
    }
    p.all.joy = 1; this.ctx.after(3.4, () => { p.all.joy = 0; }); audio.cue('word'); this.at(t + 1.7, () => { g.keep('two'); }); this.before = [a.range, this.up.range, S.more()]; this.up = null;
  }

  // ───────────────────────────────────────── signs that do what they say
  get play(): Play { return this.p; }
  when(t: number, fn: () => void): void { this.at(t, fn); }
}
interface How { size?: number; x?: number; y?: number; /** seconds later than usual */ late?: number; /** it never went up */ low?: boolean; /** no bang */ soft?: boolean; /** no picture first */ plain?: boolean }
const STUCK = '閊閂閉';
type Act = (o: Own, at: V3, t: number) => How | void;
/** So many bangs, side by side. */
const bangs = (n: number): Act => (o, _at, t) => { for (let i = 0; i < n; i++) { const p: V3 = [(i - (n - 1) / 2) * 8.4, 14.5 - (i % 2) * 1.6, -30], ti = t + i * 0.42; o.shots.flower(p, ti, { r: 5.2, rays: 80, rise: 0.95, hue: ([RED, TEAL, PINK, EMBER] as const)[i], hue2: WHITE }); o.when(ti, () => { o.play.burst(p, 9, GOLD); }); } return { late: n * 0.42 + 0.35, plain: true }; };
const hens = (o: Own, s: number): void => { o.when(s, () => { const [a, b] = o.play.hens; void a.play('call'); void b.play('flap'); audio.sfx('wings', { gain: 0.5, pan: 0.5 }); }); };
/** For a moment it is day. One of the hens believes it. */
const day: Act = (o, at, t) => { const p = o.play; for (const s of [0, 0.35, 0.7, 1.05]) o.when(t + s, () => { p.sky.flash(at[0], at[1], at[2], 1.3, 1.2, 1, 0.82, 0.55); p.light(1.15 - s * 0.5); }); o.when(t + 1.0, () => { audio.sfx('crow', { pan: 0.5 }); }); hens(o, t + 0.95); o.when(t + 2.3, () => { audio.sfx('laugh', { gain: 0.5 }); }); };
/** Somebody blows out the lamps. */
const dark: Act = (o, _at, t) => { o.when(t, () => { audio.sfx('snuff'); o.play.lamps(0); }); o.when(t + 1.5, () => { o.play.says.frogs.say({ text: 'あ。', romaji: 'a.' }, { now: true, hold: 0.8 }).catch(() => { /* gone */ }); }); o.when(t + 3.0, () => { audio.sfx('light'); o.play.lamps(1); }); };
const rain: Act = (o, at, t) => { o.shots.fall([at[0], 16.5, Z + 1], t + 1.7, { wide: 34, n: 460, seconds: 4.0, hue: GOLD }); for (let i = 0; i < 14; i++) o.when(t + 3.2 + i * 0.22, () => { audio.sfx('plip', { gain: 0.35, pitch: (i * 5) % 9 }); o.play.water.ring(-6 + ((i * 37) % 15), -7 + ((i * 11) % 6), 0.6); }); o.when(t + 3.0, () => { for (const f of o.play.frogs) { f.voice = 1; void f.play('sing'); } }); };
const snow: Act = (o, at, t) => { o.shots.fall([at[0], 16, Z + 1], t + 1.6, { wide: 26, n: 210, seconds: 3.4, hue: WHITE, light: true }); o.when(t + 1.6, () => { audio.sfx('snowfall', { gain: 0.6 }); }); };
/** Up it goes. Down it comes. */
const stone: Act = (o, at, t) => { o.shots.drop([at[0] + 1.5, 9.5, Z + 8], t - 0.1, EMBER); o.when(t - 0.2, () => { audio.sfx('whistle', { pitch: -7, gain: 0.6 }); }); const s = t + 1.35; o.when(s, () => { audio.sfx('splash'); audio.sfx('giantstep', { gain: 0.5 }); fx?.splash([at[0] + 1.5, 0.1, -13], { size: 3.4 } as never); for (const k of [0, 1, 2]) o.play.water.ring(at[0] + 1.5 + k * 0.4, -12 + k, 1); o.play.all.awe = 1; }); o.when(s + 1.6, () => { o.play.all.awe = 0; audio.sfx('laugh', { gain: 0.5 }); }); return { y: 6.4, size: 5.4, late: 1.5, low: true, plain: true }; };
/** It has gone up, and now it is having a rest. */
const rest: Act = (o, _at, t) => { o.when(t + 0.5, () => { audio.sfx('snore'); }); o.when(t + 1.0, () => { for (const f of o.play.frogs) void f.play('turn'); }); return { late: 1.9, size: 4.6, soft: true, plain: true }; };
const wings: Act = (o, _at, t) => { hens(o, t + 0.2); hens(o, t + 2.2); };
const loud: Act = (o, at, t) => { for (const s of [1.75, 1.95, 2.2]) o.when(t + s, () => { audio.sfx('giantstep'); o.play.burst(at, 13, WHITE); o.play.ctx.cam.shake(0.14); }); o.when(t + 2.3, () => { o.play.all.awe = 1; }); o.when(t + 4, () => { o.play.all.awe = 0; }); };
const ACTS: Readonly<Record<string, Act>> = {
  一: bangs(1), 二: bangs(2), 三: bangs(3), 四: bangs(4),
  大: (o, at, t) => { o.when(t + 1.75, () => { o.play.burst(at, 14, GOLD); o.play.ctx.cam.shake(0.3); o.play.all.awe = 1; }); o.when(t + 4, () => { o.play.all.awe = 0; }); hens(o, t + 1.8); return { size: 16.5, y: 13.2, x: 3.4 - at[0] }; },
  日: day, 明: day, 杲: day, 朝: day, 夜: dark, 杳: dark, 雨: rain, 雫: rain, 雪: snow, 石: stone, 岩: stone, 休: rest, 閑: rest, 鳥: wings, 羽: wings, 鳴: wings, 耳: loud, 聞: loud, 雷: loud,
  月: (o, _at, t) => { o.when(t + 3.4, () => { void o.play.says.nagi.say('n.mada', { now: true }); }); }, // the real one is behind the smoke
  花: (o, at, t) => { for (const [i, h] of [PINK, RED, WHITE].entries()) { const p: V3 = [at[0] + [-9, 9.5, 0.5][i], [10.5, 14, 17.5][i], -31], ti = t + 1.9 + i * 0.36; o.shots.flower(p, ti, { r: 5.4, rays: 90, hue: h as Hue, hue2: GOLD, rise: 0.8 }); o.when(ti, () => { o.play.burst(p, 7, PINK); }); } },
  犬: (o, _at, t) => { for (const [s, k] of [[2.0, 0.9], [2.3, 0.9], [3.6, 0.35], [3.85, 0.3]] as const) o.when(t + s, () => { audio.sfx('bark', { gain: k, pan: k > 0.5 ? -0.4 : 0.6 }); }); }, // one here, and one far away who thinks so, too
  好: (o, _at, t) => { const { nagi, gama } = o.play; o.when(t + 2.6, () => { nagi.lookAt(gama); gama.lookAt(nagi); audio.sfx('heart'); }); o.when(t + 4.3, () => { nagi.lookAt([-9, 5, -4]); gama.lookAt([14, 5, -4]); audio.sfx('cough', { gain: 0.5 }); }); o.when(t + 6, () => { nagi.lookAt(null); gama.lookAt(null); }); },
  手: (o, _at, t) => { for (let i = 0; i < 9; i++) o.when(t + 2 + i * 0.17, () => { audio.sfx('clap', { gain: 0.35, pan: -0.5 + ((i * 7) % 9) / 8 }); }); o.when(t + 1.9, () => { o.play.all.joy = 1; }); o.when(t + 4, () => { o.play.all.joy = 0; }); },
  口: (o, _at, t) => { o.when(t + 2.0, () => { for (const f of o.play.frogs) void f.play('gape'); o.play.all.joy = 1; audio.beat('あ', 1); }); o.when(t + 3.6, () => { o.play.all.joy = 0; }); },
  来: (o, _at, t) => { o.when(t + 1.9, () => { o.play.all.joy = 1; }); o.when(t + 4.2, () => { o.play.all.joy = 0; }); },
  上: () => ({ y: 16.2, size: 6.2 }), 下: (o, at, t) => { o.when(t, () => { audio.sfx('bubble'); fx?.splash([at[0], 0.1, -12], { size: 2 } as never); o.play.water.ring(at[0], -12, 1); }); return { y: 5.2, size: 5.4, low: true, plain: true }; },
  橋: (o, at, t) => { for (const [r, w] of [[15.5, 0.26], [14.2, 0.14]] as const) o.shots.bow([0.3, 3.2, -23], t + 1.9, { r, hold: 4.6, hue: RED, seconds: 1.4, w }); for (let i = 0; i < 8; i++) o.when(t + 1.9 + i * 0.17, () => { audio.sfx('xylo', { pitch: i * 2, gain: 0.4, pan: -0.6 + i * 0.16 }); }); return { y: 8.9, x: 0.3 - at[0], size: 6.4 }; },
  島: (o, _at, t) => { const T = o.play.turtle; o.when(t + 2.1, () => { T.set({ neck: 1.25 }); audio.sfx('honk', { pan: 0.6, gain: 0.7 }); }); o.when(t + 5, () => { T.set({ neck: 0.9 }); }); }, // somebody over there feels meant
  金: (o, at, t) => { o.shots.fall([at[0], 16, Z + 1], t + 1.8, { wide: 16, n: 150, seconds: 2.4, hue: GOLD, light: true }); for (let i = 0; i < 7; i++) o.when(t + 2.6 + i * 0.2, () => { audio.sfx('coin', { gain: 0.4, pitch: (i * 3) % 7 }); }); },
  晶: (o, at, t) => { o.shots.fall([at[0], 17, Z + 1], t + 1.7, { wide: 20, n: 170, seconds: 2.2, hue: TEAL, light: true }); for (let i = 0; i < 6; i++) o.when(t + 1.9 + i * 0.18, () => { audio.sfx('sparkle', { gain: 0.35, pitch: i * 2 }); }); },
};
