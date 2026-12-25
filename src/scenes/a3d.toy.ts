/**
 * III-D, afterwards: しりとり with the passengers of the soup car. Whoever comes back finds a yard that is a toy, and a kettle full of people who are waiting
 * for somebody to play with. One of them says a word; it hangs between the poles. Three strings of lamps hang under it: one begins with the sign on which the
 * word ends. That one swings up, and the word goes on from there. Sometimes two fit; sometimes one of them ends on ン and is bait. A wrong word loses its
 * thread, and its lamps hop over the roofs. No points, no end but laughter: whoever ends on ン has lost. Words: lang/shiritori.ts.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { game } from '../game';
import type { Lamp } from '../game/lamps';
import { rng } from '../kit/geo';
import type { Loanword } from '../lang/loanwords';
import { CHAIN, followers, goesOn, headOf, loses, near, OPENERS, tailOf } from '../lang/shiritori';
import { GOLD } from './a3d.car';
import { C } from './a3d.plan';
import type { Play } from './a3d.play';

const LONGEST = 8, STEP = 0.72, SIZE = 0.62, ROW: readonly [x: number, y: number, z: number] = [-1.6, 8.05, -8.1], DOWN = 0.60, TOP = 6.75, XS = [-1.9, 2.3, 6.5] as const, PALE = '#ffe6b0', HUES = ['#9fe0f2', '#ffb9a8', '#b8e89a'] as const;
interface Card { lamps: Lamp[]; word: Loanword | null; readonly at: Vector3; readonly x: number }

export class Toy {
  /** What has been said since she came back: rather something new. */ private readonly before = new Set<string>(); private readonly ends: string[] = []; private rounds = 0;
  on = false; private now: Lamp[] = []; private old: Lamp[] = []; private readonly cards: Card[] = []; private word: Loanword | null = null; private readonly list: string[] = []; private pick: ((i: number) => void) | null = null; private point = -1; private beat = 0; private readonly r = rng(7 + Math.floor(Math.random() * 9000));
  constructor(readonly p: Play) {
    const { ctx, letters } = p, lamp = (upright: boolean): Lamp => letters.add('ラ', { at: [0, -40, -8], size: SIZE, word: C.ground, color: PALE, lit: 1, upright, tag: 'toy' }).hide();
    for (const l of [this.now, this.old]) for (let i = 0; i < LONGEST; i++) l.push(lamp(false)); for (const x of XS) this.cards.push({ lamps: Array.from({ length: LONGEST }, () => lamp(true)), word: null, at: new Vector3(x, -40, ROW[2]), x });
    this.cards.forEach((c, i) => ctx.interact({ id: `word:${i}`, at: { pos: c.at }, lift: 0, r: 1.25, remote: true, quiet: true, when: () => this.on && c.word !== null && this.pick !== null, use: () => { this.pick?.(i); } }));
    ctx.on('hover', (e) => { const i = e.id?.startsWith('word:') ? Number(e.id.slice(5)) : -1; if (i !== this.point) { this.rest(); this.point = i; this.beat = 0; } });
  }
  /** It is her turn. */ get waiting(): boolean { return this.pick !== null; }
  update(dt: number): void {
    if (!this.on) return; const c = this.cards[this.point]; if (!c?.word || !this.pick || !this.word) return; this.beat += dt; const u = (this.beat * 1.55) % 1, k = u < 0.16 ? u / 0.16 : u < 0.30 ? 1 - (u - 0.16) / 0.14 * 0.7 : u < 0.42 ? 0.3 + ((u - 0.30) / 0.12) * 0.55 : Math.max(0, 0.85 * (1 - (u - 0.42) / 0.36)), a = c.lamps[0], b = this.now[[...this.word.kata].length - 1]; for (const l of [a, b]) { l.size = SIZE * (1 + 0.26 * k); l.lit = 1 + 0.5 * k; l.touch(); }
  }
  private rest(): void { const c = this.cards[this.point]; if (!c?.word || !this.word) return; for (const l of [c.lamps[0], this.now[[...this.word.kata].length - 1]]) { l.size = SIZE; l.lit = 1; l.touch(); } }

  async play(): Promise<void> {
    const { p } = this, { ctx } = p; let left = false; this.on = true; this.list.length = 0; this.word = null; const over = game.closeUp(() => { left = true; this.pick?.(-1); }); p.wire.hide(); void ctx.cam.play('words', 1.6); await ctx.wait(0.9); void p.g.tell('d3.game');
    try {
      this.ends.length = 0; let w = this.best(OPENERS); await this.next(w); await this.say(w);
      for (let n = 0; !left && !ctx.gone; n++) {
        const hand = this.deal(w.kata, n); if (!hand) { await this.end(true); return; } const i = await this.choose(hand); if (i < 0) return;
        const from = this.cards[i]!; w = from.word!; await this.join(from); await this.next(w, from.lamps); this.clear(); p.g.confirm(w.kata, 'game', { quiet: true }); await this.say(w); if (left) return; if (loses(w.kata)) { await this.end(false); return; }
        await this.speak('エート…', 'eeto…', 0.5); await ctx.wait(0.5); const can = followers(w.kata, this.list), safe = can.filter((q) => !loses(q.kata) && goesOn(q.kata, this.list)), bad = can.filter((q) => loses(q.kata)); if (left) return;
        const l = (n >= 3 && bad.length > 0 && this.r() < 0.25 + 0.12 * n) || !safe.length ? bad : safe; if (!l.length) { await this.end(true); return; } w = this.best(l); await this.join(null); await this.next(w); p.g.saw(w.kata, 'game', { heard: true }); await this.say(w); if (loses(w.kata)) { await this.end(true); return; }
      }
    } finally { over(); this.clear(); for (const l of [...this.now, ...this.old]) if (l.grow) l.hide(); this.on = false; this.pick = null; if (!ctx.gone) { p.wire.set(p.train, p.plug); await ctx.cam.play('main', 1.6); } }
  }
  private speak(text: string, romaji: string, hold: number): Promise<void> { const c = this.p.cars.soup.pos; return this.p.voiceAt([c.x + 0.2, 2.9, -7.6], text, romaji, hold); }
  private async say(w: Loanword): Promise<void> { this.word = w; this.list.push(w.kata); this.before.add(w.kata); this.ends.push(tailOf(w.kata)); await this.speak(w.kata, `${w.romaji} · ${w.english}`, 0.5); }

  /** The best of these: not said yet since she came back, and not the same end again and again (half the world ends on ト). */
  private best(l: readonly Loanword[]): Loanword { let b = l[0]!, least = 1e9; for (const w of l) { const e = tailOf(w.kata), s = (this.before.has(w.kata) ? 3 : 0) + 1.6 * this.ends.filter((x) => x === e).length + (e === 'ト' ? 1 : 0) + 1.7 * this.r(); if (s < least) { least = s; b = w; } } return b; }
  /** What hangs there. One word that fits and keeps the game going; often a second one, and that may be bait, with ン at its end; the rest begins with something else. */
  private deal(word: string, n: number): Loanword[] | null {
    const can = followers(word, this.list), good = can.filter((w) => !loses(w.kata)), alive = good.filter((w) => goesOn(w.kata, this.list)), bad = can.filter((w) => loses(w.kata)), out: Loanword[] = []; if (!can.length) return null;
    if (good.length) out.push(this.best(alive.length ? alive : good)); if (bad.length && (!good.length || ((n > 0 || this.rounds > 0) && this.r() < 0.55))) out.push(this.best(bad)); else { const more = good.filter((w) => !out.includes(w)); if (more.length && this.r() < 0.6) out.push(this.best(more)); }
    while (out.length < 3) out.push(this.best(CHAIN.filter((w) => !near(headOf(w.kata), tailOf(word)) && w.kata !== word && !this.list.includes(w.kata) && !out.some((o) => headOf(o.kata) === headOf(w.kata))))); return out;
  }
  /** Three strings come down on their threads; she takes one. */
  private async choose(l: Loanword[]): Promise<number> {
    const { ctx } = this.p, end = tailOf(this.word!.kata); for (let i = 2; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [l[i], l[j]] = [l[j]!, l[i]!]; }
    this.cards.forEach((c, i) => { const w = l[i]!, cs = [...w.kata]; c.word = w; c.at.set(c.x, TOP - 0.95, ROW[2]); c.lamps.forEach((q, k) => { if (k >= cs.length) { q.hide(); return; } this.p.letters.setChar(q, cs[k]!); q.color(HUES[i]!); q.ink = 1; q.lit = 1; q.size = SIZE; q.grow = 1; }); audio.sfx('unhang', { gain: 0.25, pitch: i * 2 }); void ctx.tween(0.7, (k) => this.hang(c, 5 * (1 - k), 0.10 * (1 - k)), ease.out); }); await ctx.wait(0.7);
    for (;;) {
      const i = await new Promise<number>((ok) => { this.pick = ok; }); this.rest(); this.pick = null; if (i < 0) return i; const c = this.cards[i]!; if (headOf(c.word!.kata) === end) return i;
      // not this one. Somebody reads it aloud, puzzled; the thread gives way, and the lamps hop over the roofs like beads, and climb up again
      const a = c.lamps[0]!, b = this.now[[...this.word!.kata].length - 1]!; audio.beat(b.char, 0.7); await ctx.wait(0.16); audio.beat(a.char, 0.7); audio.sfx('boing', { gain: 0.5 }); void this.speak(`${c.word!.kata}？`, `${c.word!.romaji}?`, 0.3); await this.beads(c);
    }
  }
  private async beads(c: Card): Promise<void> {
    const { ctx } = this.p, n = [...c.word!.kata].length, /* roofs, or the snow where the cars have stood */ floor = this.p.train.length > 6 ? 1.8 : 3.6, T = 1.9; for (let k = 0; k < n; k++) for (const [t, q] of [[0.42, 1], [0.78, 0.5]] as const) void ctx.wait((n - 1 - k) * 0.07 + t).then(() => { if (this.on) audio.sfx('xylo', { pitch: k * 2 - (q < 1 ? 5 : 0), gain: 0.35 * q }); });
    await ctx.tween(T, (u) => { for (let k = 0; k < n; k++) { const l = c.lamps[k]!, t = Math.max(0, u * T - (n - 1 - k) * 0.07), y0 = TOP - k * DOWN, side = (k % 2 ? 1 : -1) * (0.25 + 0.17 * k); let y = y0, x = 0; if (t < 0.42) { const f = t / 0.42; y = y0 + (floor - y0) * f * f; x = side * f * 0.6; } else if (t < 0.78) { const f = (t - 0.42) / 0.36; y = floor + 0.75 * 4 * f * (1 - f); x = side * (0.6 + 0.4 * f); } else if (t < 1.0) { const f = (t - 0.78) / 0.22; y = floor + 0.2 * 4 * f * (1 - f); x = side; } else { const f = ease.inOut(Math.min(1, (t - 1.0) / 0.42)); y = floor + (y0 - floor) * f; x = side * (1 - f); } l.roll = x * 1.6; l.at(c.x + x, y, ROW[2]); l.touch(); } }, ease.linear); for (let k = 0; k < n; k++) c.lamps[k]!.roll = 0; this.hang(c, 0, 0);
  }
  private hang(c: Card, up: number, swing: number): void { const n = [...(c.word?.kata ?? '')].length; for (let k = 0; k < n; k++) { const l = c.lamps[k]!; l.at(c.x + Math.sin(swing) * k * DOWN, TOP - k * DOWN * Math.cos(swing) + up, ROW[2]); l.touch(); } }
  /** The two signs that are the same become one. */
  private async join(c: Card | null): Promise<void> {
    const { ctx } = this.p, end = this.now[[...this.word!.kata].length - 1]!, e = end.pos; if (c) { const n = [...c.word!.kata].length, a = c.lamps.slice(0, n).map((l) => l.pos.clone()); for (const o of this.cards) if (o !== c) { o.word = null; void ctx.tween(0.4, (k) => { for (const l of o.lamps) if (l.grow) { l.grow = Math.max(0.001, 1 - k); l.touch(); } }); } audio.sfx('whoosh', { gain: 0.3 }); await ctx.tween(0.55, (k) => { for (let i = 0; i < n; i++) { const l = c.lamps[i]!; l.at(a[i]!.x + (e.x - a[i]!.x) * k, a[i]!.y + (e.y - i * DOWN - a[i]!.y) * k, ROW[2] + 0.02); l.touch(); } }, ease.inOut); }
    end.color(GOLD); end.lit = 1.6; end.touch(); audio.sfx('screw', { gain: 0.5 }); audio.beat(end.char, 1); fx.rays([e.x, e.y, e.z + 0.1], { size: 0.62, n: 11, quiet: true, color: '#ffe08a' }); await ctx.wait(0.34);
  }
  /** The next word grows out of the last lamp, and the string moves on. */
  private async next(w: Loanword, from?: readonly Lamp[]): Promise<void> {
    const { ctx, letters } = this.p, cs = [...w.kata], before = this.word ? [...this.word.kata].length : 0, end = before ? this.now[before - 1]!.pos.clone() : null; [this.now, this.old] = [this.old, this.now];
    const o = this.old.slice(0, before).map((l) => l.pos.x), dx = end ? end.x - ROW[0] : 0, start = cs.map((_, i) => (from ? from[i]!.pos.clone() : end ? new Vector3(end.x + i * STEP, end.y, end.z) : new Vector3(ROW[0] + i * STEP, ROW[1], ROW[2]))); if (from) for (const l of from) l.hide(); if (before) this.old[before - 1]!.hide();
    this.now.forEach((l, i) => { if (i >= cs.length) { l.hide(); return; } letters.setChar(l, cs[i]!); l.color(i === 0 && before ? GOLD : PALE); l.ink = 1; l.lit = 1; l.size = SIZE; l.grow = from || (i === 0 && before) ? 1 : 0.001; const s = start[i]!; l.at(s.x, s.y, s.z); l.touch(); });
    await ctx.tween(0.7, (k) => { for (let i = 0; i < before - 1; i++) { const l = this.old[i]!; l.at(o[i]! - dx * k, ROW[1] + 0.5 * k * k, ROW[2]); l.grow = Math.max(0.001, 1 - k); l.touch(); } for (let i = 0; i < cs.length; i++) { const l = this.now[i]!, s = start[i]!; l.at(s.x + (ROW[0] + i * STEP - s.x) * k, s.y + (ROW[1] - s.y) * k, ROW[2]); l.touch(); } }, ease.inOut); for (let i = 0; i < before; i++) this.old[i]!.hide();
    for (let i = 0; i < cs.length; i++) { const l = this.now[i]!; audio.beat(cs[i]!, 0.8); if (l.grow < 1) void ctx.tween(0.25, (k) => { l.grow = Math.max(0.001, k); l.touch(); }, ease.back); l.lit = 1.4; l.touch(); void ctx.wait(0.18).then(() => { l.lit = 1; l.touch(); }); await ctx.wait(0.12); }
  }
  private clear(): void { for (const c of this.cards) { c.word = null; c.at.y = -40; for (const l of c.lamps) if (l.grow) l.hide(); } }
  /** ン！ Everybody has seen it. He groans when it was his; when it was hers, they were hoping for it. The small engine is not sure what is so funny about トレイン. */
  private async end(won: boolean): Promise<void> {
    const { p } = this, { ctx } = p, over = !!this.word && loses(this.word.kata); this.rounds++; await ctx.wait(0.3); if (over) { const l = this.now[[...this.word!.kata].length - 1]!; l.color('#ff9a72'); l.lit = 1.7; l.touch(); void ctx.tween(0.9, (k) => { l.size = SIZE * (1 + 0.5 * Math.sin(k * Math.PI)); l.touch(); }); await this.speak('ン！', 'n!', 0.4); }
    p.cars.soup.jolt(2); if (won) { audio.sfx('breathe', { gain: 0.6 }); await this.speak('アーア…', 'aaa…', 0.6); audio.cue('solved'); for (let i = 0; i < 3; i++) void ctx.wait(i * 0.22).then(() => fx.sparkle([ROW[0] + 1.2 + i * 2.4, ROW[1] - 0.4 * (i % 2), ROW[2] + 0.2], { size: 1.8, quiet: true })); } audio.sfx('laugh', { gain: 0.6 }); void this.speak('アハハ！', 'ahaha!', 0.9); if (!won && over) void p.g.tell('d3.lose'); await ctx.wait(2.2); if (this.word?.kata === 'トレイン') await p.hum('ンンン？', 'nnn?', 0.6);
  }
}
