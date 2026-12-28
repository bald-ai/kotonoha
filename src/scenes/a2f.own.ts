/**
 * II-F, the sky is hers: from the first great flower until she goes. Any leaf she puts on it goes up from the tube and bursts half a second later, where she let it go: first the picture,
 * then the sign, and below it how it is said, one sound after the other. As many as she likes, one while the last one is still falling.
 *
 *   her leaves lie open at the lower edge: one click, one rocket. A leaf in her hand: every click on the sky
 *   two of them that belong together find each other: 日 月 become 明; 花 left of 火 is called fireworks, 火 left of 花 sparks (the order counts, as on every board on this mountain)
 *   the boats call for something they would like to see: a word they can say, and she has to know which leaf that is
 *   some signs do what they say (大 一 雨 岩 休 …)
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { game } from '../game/game';
import type { Sheet } from '../game/sheets';
import type { Stage, Target } from '../game/stage';
import { pictureOf } from '../game/doodles';
import type { LeafView } from '../game/ports';
import type { V2, V3 } from '../kit/geo';
import { fuse, kanji } from '../lang/kanji';
import { toRomaji } from '../lang/romaji';
import { joinKanji } from '../lang/words';
import { Show, type Hue } from './a2f.fire';
import { AT } from './a2f.plan';
import type { Play } from './a2f.play';

/** The plane she writes on, how large, and as far as signs may stand there: x, y (a drop beside it counts as its edge). */
const Z = -24, SIZE = 7.8, LEFT = -17.5, RIGHT = 18, LOW = 10.8, HIGH = 17.4;
/** Seconds from her hand to the bang, and from the picture to the sign. What a sign does counts from 1.75 s before it (it was once so long). */
const RISE = 0.42, PIC = 0.75, OLD = 1.75;
/** Where it goes when she only clicked: a free place, one after the other. */
const PLACES: readonly V2[] = [[-6.2, 15.6], [6.4, 15.0], [-16.4, 14.8], [16.6, 15.8], [0.2, 16.8], [-11.2, 16.0], [11.6, 14.6]];
const GOLD = 0, WHITE = 1, RED = 2, TEAL = 3, PINK = 4, EMBER = 5;
/** What colour the picture burns in. */
const HUE: Readonly<Record<string, Hue>> = { 火: RED, 炎: RED, 日: RED, 花: PINK, 好: PINK, 女: PINK, 子: PINK, 石: EMBER, 岩: EMBER, 土: EMBER, 畑: EMBER, 金: GOLD, 雪: WHITE, 月: GOLD, 晶: WHITE, 紙: WHITE, 朝: RED, 羽: WHITE, 鳥: WHITE };
/** How a sign is said here, with its tail. */
const said = (c: string): string => { if (c === '羽') return 'はね'; /* わ only counts birds */ const r = kanji(c)?.readings[0]; return r ? r.kana + (r.tail ?? '') : c; };
/** き ょ う is two beats, not three. */
const beats = (kana: string): string[] => kana.match(/.[ゃゅょぁぃぅぇぉ]?/gu) ?? [];
/** A sign in the sky: since when, where, how large, which sparks; `two` = it has found the other one. */
interface Up { readonly c: string; readonly t: number; readonly at: V2; readonly size: number; readonly range: V2; /** how it is said, below it */ readonly kana: V2; two: boolean }

export class Own {
  readonly shots: Show; private readonly ctx: SceneCtx; private readonly g: Stage;
  /** The sky takes leaves. */
  open = false;
  private up: Up[] = []; private place = 0; private choosing = false; private ducked = -9; private px = 0; private py = 1e9;
  /** How many have gone up, and seconds since the last one. */
  count = 0; idle = 0;
  /** Somebody is speaking: then nobody calls for anything. */
  hush = false;
  /** What the boats have asked for, and what was up already. */
  private wish = ''; private wished = 0; private readonly seen = new Set<string>();
  private readonly target: Target;
  constructor(private readonly p: Play) {
    const { ctx, g } = p; this.ctx = ctx; this.g = g; this.shots = new Show(ctx, AT.muzzle);
    this.shots.done(9000);
    // The tube takes leaves, too: whoever brings one there gets a free place in the sky for it.
    const t: Target = (this.target = { id: 'tag:sky', pos: new Vector3(AT.muzzle[0], AT.muzzle[1] - 1.2, AT.muzzle[2]), r: 1.5, size: 0.8, cord: 0, purpose: 'give', stand: [AT.seat[0], AT.seat[2]], knot: () => [AT.muzzle[0], AT.muzzle[1] + 0.25, AT.muzzle[2] + 0.1], active: () => this.open, text: () => '', current: () => null, touch: () => { void this.hand(); }, take: async (item, sheet) => { await this.take(item, sheet); } }); g.addTarget(t);
    // The sky itself: a leaf let go anywhere on it bursts right there, and one in her hand stays there, for the next click.
    ctx.interact({ id: 'sky', at: { pos: new Vector3(0, 12.5, Z) }, lift: 0, r: 15, remote: true, pointer: true, quiet: true, priority: 0.1, when: () => this.open, given: (item) => { const c = [...game.bag.glyph(item)][0]; if (!c) return false; this.launch(c, this.under()); return true; }, use: () => { void this.hand(); } });
    g.hint({ id: 'own', open: () => this.open && this.count === 0, look: () => ({ at: [0, 13, Z], thing: 'sky over the big tube' }), show: async () => { const l = this.leaves()[0]; if (l) this.launch([...l.glyph][0], null); } });
    { const seen = (e: Event): void => { const q = e as PointerEvent; this.px = q.clientX; this.py = q.clientY; }; for (const n of ['pointerdown', 'pointermove', 'pointerup']) window.addEventListener(n, seen, { passive: true, capture: true }); ctx.own({ dispose: () => { for (const n of ['pointerdown', 'pointermove', 'pointerup']) window.removeEventListener(n, seen, { capture: true }); } }); }
    ctx.onUpdate((dt) => { if (!this.open) return; ctx.app.lens.wide(0.6); /* what she does happens in the sky: the picture stays whole */ this.idle += dt; if (this.idle > (this.wished ? 7 : 4.5) && this.count > 1 && !this.hush && !this.wish && this.wished < 5) this.call(); });
  }

  // ───────────────────────────────────────── her hand
  /** The sky is hers now. All her leaves lie there: one click, one rocket. */
  start(): void {
    if (this.open) return; this.open = true; this.g.mark('fired'); this.idle = 0; this.shots.start(0); const l = this.leaves()[0]?.glyph ?? '花';
    this.g.show('throw', { leaf: l, to: [-1, 13.4, Z], until: () => this.count > 0 || !this.open, after: 0.3 }); void this.hand();
  }
  end(): void { if (!this.open) return; this.open = false; game.hold(null); game.ui.dismiss(); for (const u of this.up) this.drop(u); this.up = []; }
  /** Those that were not up there yet come first. */
  private leaves(): LeafView[] { const l = game.leaves().filter((x) => x.glyph), f = (x: LeafView): number => (this.seen.has([...x.glyph][0]) ? 1 : 0) - ([...x.glyph][0] === '花' && !this.count ? 2 : 0); return l.map((x) => ({ ...x, here: false })).sort((a, b) => f(a) - f(b)); }
  /** The leaves stay open while she throws. A click beside them closes them, a click on the sky brings them back. */
  private async hand(): Promise<void> {
    if (this.choosing || !this.open) return; this.choosing = true;
    try {
      while (this.open && !this.ctx.gone) {
        const a = await game.ui.chooseLeaf({ leaves: this.leaves(), at: this.target, purpose: 'give', ...({ wide: true } as object) /* all of them, not only the few in the row: any leaf will do here */ }); if (!a || !('leaf' in a) || !this.open) return;
        const c = [...game.bag.glyph(a.leaf)][0]; if (c) this.launch(c, this.py < this.ctx.app.height * 0.66 ? this.under() : null); await this.ctx.wait(0.2);
      }
    } finally { this.choosing = false; }
  }
  /** The place in the sky under her pointer. */
  private under(): V2 { const o = new Vector3(), d = new Vector3(); this.ctx.cam.ray(this.px, this.py, o, d); const k = d.z < -1e-4 ? (Z - o.z) / d.z : 0; return [Math.max(LEFT, Math.min(RIGHT, o.x + d.x * k)), Math.max(this.low, Math.min(o.x + d.x * k < -8 ? HIGH - 1.2 /* the strip with what to do lies up there */ : HIGH, o.y + d.y * k))]; }
  /** While the frogs sing, the line over the water is theirs. */
  private get low(): number { return this.p.singing ? 14.4 : LOW; }
  private async take(item: string, sheet: Sheet): Promise<void> {
    const c = [...game.bag.glyph(item)][0]; if (!c) { this.p.tube.shake(0.03); audio.sfx('cough', { pitch: -9 }); await this.g.home(sheet); return; }
    sheet.free(); this.launch(c, null);
  }
  /** Somebody on the boats would like to see something she has. They can only say it. */
  private call(): void {
    const l = game.leaves().map((x) => x.glyph).filter((c) => c && [...c].length === 1 && kanji(c) && !'晶杲杳仙閑旦'.includes(c) /* signs with a sound, but no words: nobody can call for them */ && !this.seen.has(c) && game.lex.knows(c)); this.wished++; if (!l.length) return;
    this.wish = l[(this.count * 7 + this.wished * 3) % l.length]; const kana = said(this.wish); void this.p.says.boats.say({ text: `${kana}！`, romaji: `${toRomaji(kana)}!` }, { now: true, hold: 5 }); audio.sfx('laugh', { gain: 0.3 });
  }

  // ───────────────────────────────────────── one leaf
  private at(t: number, fn: () => void): void { this.ctx.after(Math.max(0, t - this.shots.clock), () => { if (!this.ctx.gone) fn(); }); }
  /** Two signs side by side, in the order in which they stand: one new sign, or a word with one name? */
  private pair(l: string, r: string): boolean { return !['手紙', '紙手'].includes(l + r) /* the one pair nobody may read yet stays apart */ && !!(fuse([l, r]) ?? joinKanji([l, r])); }
  /** Up it goes: a thud, a line of light, and it bursts. */
  private launch(c: string, at: V2 | null): void {
    const { ctx, p, shots: S } = this, { tube, frogs } = p, now = S.clock; if (!this.open) return; this.idle = 0; this.count++; this.p.thrown();
    audio.sfx('thud', { gain: 0.5 }); tube.bump(0.05); tube.shake(0.05); void frogs[this.count % 3].play('gasp'); if (now - this.ducked > 2.4) { this.ducked = now; this.duck(); }
    if (STUCK.includes(c)) { void this.stuck(); return; } fx?.smoke([AT.muzzle[0], AT.muzzle[1] + 0.2, AT.muzzle[2]], { size: 0.9 } as never);
    // what is still up there, and is it waiting for this one?
    this.up = this.up.filter((u) => now - u.t < 6.4); const free = this.up.filter((u) => !u.two), order = (u: Up, x: number): [string, string] => (x < u.at[0] ? [c, u.c] : [u.c, c]); let mate: Up | undefined;
    if (at) mate = [...free].reverse().find((u) => this.pair(...order(u, at![0])));
    else { mate = [...free].reverse().find((u) => this.pair(u.c, c) || this.pair(c, u.c)); if (mate) { const right = this.pair(mate.c, c) ? mate.at[0] < RIGHT - SIZE : mate.at[0] < LEFT + SIZE; at = [mate.at[0] + (right ? 1 : -1) * SIZE * 1.12, mate.at[1]]; if (!this.pair(...order(mate, at[0]))) mate = undefined; } }
    at ??= this.space(); if (mate && Math.abs(mate.at[0] - at[0]) < SIZE && Math.abs(mate.at[1] - at[1]) < SIZE) at = [Math.max(LEFT - 2, Math.min(RIGHT + 2, mate.at[0] + (at[0] < mate.at[0] ? -1 : 1) * SIZE * 1.05)), at[1]];
    // whatever stands in its way lets go; five are enough for one sky
    for (const u of this.up) if (u !== mate && (Math.hypot((u.at[0] - at[0]) * 0.9, u.at[1] - at[1]) < (u.size + SIZE) * 0.42 || (!u.two && this.up.length > 4 && u === this.up[0]))) { this.drop(u); u.two = true; }
    const { t, spot, size } = this.write(c, at), range = S.more(), kana = said(c), hit = this.wish === c; this.spell(kana, spot[0], spot[1] - size / 2 - 1.3, t + 0.2); const me: Up = { c, t, at: spot, size, range, kana: S.more(), two: false }; this.seen.add(c); this.up.push(me);
    this.at(t + 0.3, () => { if (!game.lex.knows(c)) this.g.confirm(c, 'sky', { quiet: true }); this.g.sound(c, 'sky'); });
    this.at(t + 0.3 + beats(kana).length * 0.2, () => { if (!this.hush) void p.says.boats.say({ text: hit ? `${kana}！` : kana, romaji: toRomaji(kana) + (hit ? '!' : '') }, { now: true, hold: 1.1 }); });
    if (hit) { this.wish = ''; this.at(t + 0.7, () => { this.thanks(); }); } else if (this.wish && this.idle > 12) this.wish = '';
    if (this.count === 1) this.at(t + 0.9, () => { this.g.keep('sky'); });
    if (mate) { const m = mate; m.two = me.two = true; S.stay(m.range, t - S.clock + 4.6); S.stay(m.kana, t - S.clock + 1.2); this.at(t + 1.1, () => { this.together(m, me); }); }
  }
  private drop(u: Up): void { this.shots.let(u.range); this.shots.let(u.kana); }
  /** The free place farthest from everything that still stands. */
  private space(): V2 { let best = PLACES[this.place % PLACES.length], far = -1; for (let i = 0; i < PLACES.length; i++) { const q = PLACES[(this.place + i) % PLACES.length], d = Math.min(20, ...this.up.map((u) => Math.hypot(u.at[0] - q[0], u.at[1] - q[1]))) - i * 0.6; if (d > far) { far = d; best = q; } } this.place = PLACES.indexOf(best) + 1; return best; }
  /** Frogs know where the best place is when something burns. */
  private duck(): void { const { p, ctx } = this; if (p.inWater <= 0) return; void ctx.tween(0.18, (k) => { p.inWater = 1 + 0.9 * k; }).then(() => ctx.wait(0.6)).then(() => { audio.sfx('plip', { gain: 0.5 }); return ctx.tween(0.35, (k) => { p.inWater = 1.9 - 0.9 * k; }); }); for (const x of [1.35, 2.45, 3.55]) p.water.ring(x, -0.5, 0.7); }
  /** 閊: no. */
  private async stuck(): Promise<void> { const { p, ctx } = this, { tube } = p, m = AT.muzzle; tube.hum = 3; for (const k of [0, 1, 2]) { audio.sfx('cough', { pitch: -9 + k * 2 }); tube.shake(0.03 + k * 0.02); tube.bump(0.06); fx?.puff([m[0], m[1] + 0.1, m[2]], { size: 0.7 }); void p.frogs[k].play('shake'); await ctx.wait(0.5); } tube.hum = 0; audio.sfx('cork'); }
  /** That was what they wanted to see. */
  private thanks(): void { const { p, shots: S } = this, t = S.clock + 0.7; p.all.joy = 1; this.ctx.after(3, () => { p.all.joy = 0; }); for (const f of p.frogs) { f.voice = 1; void f.play('gasp'); } audio.cue('solved'); if (!this.hush) void p.says.frogs.say('fr.yatta', { now: true }); for (const [i, x] of [-14.5, 15].entries()) { S.flower([x, 13.5, -29], t + i * 0.3, { r: 6.5, rays: 110, kind: 'willow', hue: i ? WHITE : GOLD, rise: 0.6, w: 0.11, life: 5 }); this.at(t + i * 0.3, () => { p.burst([x, 13.5, -29], 8, GOLD); }); } audio.sfx('rocket', { gain: 0.6 }); S.more(); }

  // ───────────────────────────────────────── what is written
  /** Kana under a sign, one beat after the other. */
  private spell(kana: string, x: number, y: number, t: number, size = 2.2): void {
    const S = this.shots, l = [...kana], w = size * 1.02, b = beats(kana); l.forEach((k, i) => { const small = 'ゃゅょぁぃぅぇぉっ'.includes(k) ? 0.75 : 1; S.sign(k, [x + (i - (l.length - 1) / 2) * w, y - (1 - small) * 0.3, Z + 0.1], t + i * 0.2, { size: size * small, known: game.lex.knows(k), hold: 3.4 - i * 0.2, w: 0.046, life: 1.2 }); });
    b.forEach((k, i) => { this.at(t + i * 0.2, () => { audio.beat(k, 1, x / 26); audio.sfx('pop', { gain: 0.3, pitch: i * 2, pan: x / 26 }); const f = this.p.frogs[i % 3]; f.voice = 1; }); });
  }
  /** The sign goes up. Says when it stands there, and where. */
  private write(c: string, at0: V2): { t: number; spot: V2; size: number } {
    const { p, shots: S } = this, pic = pictureOf(c), first = !!pic && !PLAIN.includes(c), t = S.clock + RISE + 0.03, hue = HUE[c] ?? TEAL, act = ACTS[c], o = act?.(this, [at0[0], at0[1], Z], first ? t + PIC - OLD : t) ?? {}, size = o.size ?? SIZE, at: V3 = [at0[0] + (o.x ?? 0), o.y ?? at0[1], Z], t1 = (first ? t + PIC : t) + (o.late ?? 0);
    if (!o.low) audio.sfx('shot', { pan: at0[0] / 24 }); // it whistles for 0.42 s, as long as RISE, and then it bursts
    if (first) { S.sign(pic, at, t, { size: size * 0.92, known: true, hue, hold: PIC - 0.1, rise: o.low ? 0 : RISE, w: 0.026, life: 0.45 }); S.flower(at, t, { r: size * 0.74, rays: 54, kind: 'ring', rise: 0, hue, life: 1.4, w: 0.075 }); this.at(t, () => { p.burst(at, 6.5, hue); }); }
    S.sign(c, at, t1, { size, known: true, hold: 4.2, rise: first || o.low ? undefined : RISE, w: 0.034, life: 1.7 }); if (!o.soft) { S.flower([at[0], at[1], Z - 3], t1, { r: size * 0.95, rays: 80, rise: 0, hue, hue2: GOLD, life: 2.1, w: 0.1 }); this.at(t1, () => { p.burst(at, Math.max(7.5, size), GOLD); }); }
    return { t: t1, spot: [at[0], at[1]], size };
  }
  /** Two that belong together. */
  private together(a: Up, b: Up): void {
    const { p, shots: S, g } = this, [l, r] = a.at[0] <= b.at[0] ? [a, b] : [b, a], f = fuse([l.c, r.c]), w = f ? undefined : joinKanji([l.c, r.c]); if (!f && !w) return; const t = S.clock + 0.1, mid: V3 = [(l.at[0] + r.at[0]) / 2, (l.at[1] + r.at[1]) / 2 + 0.3, Z + 0.4];
    if (f) { // they fall into each other
      this.drop(a); this.drop(b); const size = 11.4; audio.sfx('fuse'); S.sign(f.result, mid, t + 0.45, { size, known: game.lex.knows(f.result), hold: 4.6, w: 0.036, life: 2.0 }); S.flower([mid[0], mid[1], Z - 3], t + 0.45, { r: 12, rays: 190, rise: 0, hue: HUE[f.result] ?? TEAL, hue2: GOLD, life: 2.8, w: 0.12 }); this.spell(said(f.result), mid[0], mid[1] - size / 2 - 0.9, t + 0.8, 2.3); g.saw(f.result, 'sky'); this.at(t + 0.45, () => { p.burst(mid, 13, GOLD); }); this.at(t + 1.0 + beats(said(f.result)).length * 0.2, () => { if (!this.hush) void p.says.boats.say({ text: `${said(f.result)}！`, romaji: `${toRomaji(said(f.result))}!` }, { now: true, hold: 1.5 }); });
    } else if (w) { // they stay as they are, and are called by one name
      S.stay(a.range, 3.6); S.stay(b.range, 3.6); S.let(a.kana); S.let(b.kana);
      for (const u of [l, r]) S.flower([u.at[0], u.at[1], Z - 2], t, { r: 6.6, rays: 60, kind: 'ring', rise: 0, hue: GOLD, life: 2.2, w: 0.09 }); if (w.kanji === '花火') { S.flower([mid[0], 14, -28], t + 1.6, { r: 14, rays: 420, kind: 'willow', rise: 0, hue: GOLD, w: 0.13, life: 6 }); this.at(t + 1.6, () => { p.burst([mid[0], 14, -28], 13.5, GOLD); }); }
      this.spell(w.kana, mid[0], Math.min(l.at[1], r.at[1]) - SIZE / 2 - 1.4, t + 0.35, 2.7); g.saw(w.kanji ?? '', 'sky', { heard: true, words: [w.id] }); this.at(t + 0.6 + beats(w.kana).length * 0.2, () => { if (!this.hush) void p.says.boats.say({ text: `${w.kana}！`, romaji: `${w.romaji}!` }, { now: true, hold: 1.6 }); });
    }
    p.all.joy = 1; this.ctx.after(3.4, () => { p.all.joy = 0; }); audio.cue('word'); this.at(t + 1.5, () => { g.keep('two'); }); S.more();
  }

  // ───────────────────────────────────────── signs that do what they say
  get play(): Play { return this.p; }
  when(t: number, fn: () => void): void { this.at(t, fn); }
}
interface How { size?: number; x?: number; y?: number; /** seconds later than usual */ late?: number; /** it never went up */ low?: boolean; /** no bang */ soft?: boolean; /** no picture first */ plain?: boolean }
const STUCK = '閊閂閉';
/** No picture first: these have something better to do. */
const PLAIN = '一二三四石岩休閑下';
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
