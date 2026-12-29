/**
 * The interface without a screen, for playing in Node (tools/dry.mjs): keeps the questions the game asks, lets a player press "buttons" by the same
 * names as the real one (data-k), takes as long as a reader would, and complains when it is asked to give something away (docs/GATE.md B5).
 */
import type { App } from '../src/core/app';
import { bus } from '../src/core/events';
import type { Game } from '../src/game/game';
import type { Anchor, BookWord, Card, ChooseAsk, FanAnswer, FanAsk, GoalMore, HoverCard, LeafView, Nudge, ReadCard, Said, SayLine, SignView, SpellAnswer, SpellAsk, Strip, UiPort, WordLabel } from '../src/game/ports';
import { heardBeats } from '../src/lang';
import { Papers } from './_papers';
import { carded, pagesOf } from '../src/ui/news';

type Buttons = Record<string, () => void>;
const reading = (t: string): number => 1.6 + t.length * 0.062;

export class Hands implements UiPort {
  /** What can be pressed now, one map per open thing; the last one is on top. */
  private readonly open: { name: string; keys: Buttons; close?: () => void }[] = [];
  /** Everything that was shown, for reading along. */
  readonly log: string[] = [];
  readonly problems: string[] = [];
  hovered: HoverCard | null = null;
  /** Where the paper would lie: only when a tool wants to know (tools/labels.mjs, tools/photo.mjs --papers). */
  papers: Papers | null = null;
  constructor(private readonly app: App, private readonly game: Game) { if ((globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env.KOTONOHA_PAPERS) this.papers = new Papers(app, game); bus.on('book:changed', () => this.photos()); }
  private readonly nameless = new Set<string>();
  /** A photo in the notebook whose caption is the name it has in the code ("d2guest"): nobody has written the line for it (test/game-photos.test.mjs says so without playing). */
  private photos(): void { for (const p of this.game.pictures()) if (/^(?:[a-z][\w.-]*)?$/.test(p.caption) && !this.nameless.has(p.id)) { this.nameless.add(p.id); this.problems.push(`the photo ${p.id} has no caption: "${p.caption}" is only its name. Write pic.${p.caption || p.id}.a in the documents`); } }

  buttons(): string[] { return this.open.flatMap((o) => Object.keys(o.keys)); }
  press(k: string): boolean { if (k.startsWith('line:')) { if (!this.buttons().includes('line')) return false; this.written = k.slice(5).trim(); return true; } for (let i = this.open.length - 1; i >= 0; i--) { const f = this.open[i].keys[k]; if (f) { f(); return true; } } return false; }
  /** Esc: the question first, then the game's own things. */
  escape(): void { const q = this.open.findLast((o) => o.close); if (q) q.close!(); else this.game.back(); }

  private note(kind: string, text: string): void { this.log.push(`${this.app.script.time.toFixed(1).padStart(6)}  ${kind.padEnd(9)}${text}`); if (this.log.length > 4000) this.log.splice(0, 1000); }
  private ask<T>(name: string, keys: (done: (x: T | null) => void) => Buttons): Promise<T | null> {
    this.dismiss();
    return new Promise((r) => { const me = { name, keys: {} as Buttons, close: () => end(null) }, end = (x: T | null) => { const i = this.open.indexOf(me); if (i >= 0) this.open.splice(i, 1); else return; if (name === 'fan' || name === 'spell') this.papers?.foot(this.open.some((o) => o.name === 'strip') ? 14.6 : 0); r(x); }; me.keys = keys(end); this.open.push(me); if (name === 'fan' || name === 'spell') this.papers?.foot(12.4); });
  }
  dismiss(): void { for (const o of this.open.slice()) o.close?.(); }
  /** Nobody may tell her a meaning that she has not worked out. */
  private fair(s: SignView, where: string): void { if (s.state !== 'known' && s.meaning) this.problems.push(`${where} gives away that ${s.glyph} is "${s.meaning}"`); }

  // questions
  chooseLeaf(a: FanAsk): Promise<FanAnswer> {
    if (!a.leaves.length && !a.current) this.problems.push('an empty fan was opened');
    for (const l of a.leaves) { const s = this.game.lookup(l.glyph); if (s) this.fair(s, 'the fan'); }
    if (a.leaves.length === 1 && !a.current) return Promise.resolve({ leaf: a.leaves[0].id }); // as in src/ui/hand.ts: she can only mean this one
    return this.ask<NonNullable<FanAnswer>>('fan', (done) => ({ ...Object.fromEntries(a.leaves.map((l) => [`leaf:${l.id}`, () => done(l.id === a.current ? null : { leaf: l.id })])), ...(a.current ? { back: () => done({ takeBack: true }) } : {}) }));
  }
  spell(a: SpellAsk): Promise<SpellAnswer | null> {
    let text = a.start?.text ?? '', leaf = a.start?.leaf ?? null, end!: (x: SpellAnswer | null) => void;
    const set = (t: string, l: string | null) => { text = t; leaf = l; a.changed(text, leaf, { x: 400, y: 400 }); }, go = () => end({ text, leaf });
    const p = this.ask<SpellAnswer>('spell', (done) => { end = done; return { ...Object.fromEntries(a.signs.map((s) => [`spell:${s.glyph}`, () => { if ([...text].length < a.max) set(text + s.glyph, leaf); }])), ...Object.fromEntries((a.leaves ?? []).map((l) => [`leaf:${l.id}`, () => set(text, leaf === l.id ? null : l.id)])), ...Object.fromEntries(a.marks.map((m) => [`option:${m}`, () => { const w = [...text], l = w.pop(), x = l && (l + (m === 'rain' ? '\u3099' : '\u309a')).normalize('NFC'); if (x && [...x].length === 1) set(w.join('') + x, leaf); }])), back: () => set([...text].slice(0, -1).join(''), leaf), 'spell:go': go }; });
    a.control?.({ set, go });
    return p;
  }
  /** What stands on the line she is asked to write on. */ private written = 'Martin';
  choose(a: ChooseAsk): Promise<string | null> {
    if (a.text) this.note('asks', a.text); if (a.line) { this.written = 'Martin'; this.note('asks', a.line.hint); } const gone = this.papers?.choose(a);
    return this.ask<string>('choose', (done) => ({ ...Object.fromEntries(a.options.map((o) => [`option:${o.id}`, () => done(a.line ? this.written || null : o.id)])), ...(a.line ? { line: () => { /* a click into it */ } } : {}) })).then((x) => { gone?.(); return x; });
  }

  // statements
  say(at: Anchor, line: SayLine): Said {
    const gone = this.papers?.say(at, line);
    const n = heardBeats(line.text, line.romaji || undefined).flat().length, s = this.app.script; let over = false, finish!: () => void;
    const done = new Promise<void>((r) => { finish = r; }), me = { name: 'say', keys: { say: () => close() } as Buttons }, close = () => { if (over) return; over = true; const i = this.open.indexOf(me); if (i >= 0) this.open.splice(i, 1); gone?.(); finish(); };
    this.note(line.who, `${line.text}${line.romaji ? `  (${line.romaji})` : ''}`); this.open.push(me);
    void (async () => { await s.wait(0.3); for (let i = 0; i < n && !over; i++) { line.onBeat?.(i); await s.wait(line.who === 'stone' ? 0.42 : 0.21); } if (line.hold !== 'click') { await s.wait(typeof line.hold === 'number' ? line.hold : 1.2 + n * 0.12); close(); } })();
    return { done, close };
  }
  private saying: (() => void) | null = null;
  hush(): void { /* the strip goes away */ }
  narrate(text: string, o: { hold?: number } = {}): Promise<void> {
    this.saying?.(); this.note('narrator', text); this.papers?.narrate(text, o.hold ?? reading(text));
    return new Promise((r) => { let over = false; const end = () => { if (over) return; over = true; if (this.saying === end) this.saying = null; r(); }; this.saying = end; const hold = o.hold ?? reading(text); if (Number.isFinite(hold)) void this.app.script.wait(hold).then(end); });
  }
  /** The ribbon "what to do", second line: how. */ private how: Nudge | null = null;
  nudge(n: Nudge | null): void { if (n === this.how) return; this.how = n; this.papers?.nudge(n); if (n) { this.note('how', n.text); n.shown?.(); } }
  hover(c: HoverCard | null): void { this.hovered = c; this.papers?.hover(c); for (const s of c?.signs ?? []) this.fair(s, 'the card'); }
  label(l: WordLabel): void { this.papers?.label(l); carded(l); const w = l.kanji ?? l.kana ?? ''; if (!pagesOf([w], this.game.book()).length) this.note('no page', w); /* (whoever opens the notebook after this card does not find it there) */ this.note('label', `${w}  ${l.kana && l.kanji ? `${l.kana}  ` : ''}${l.meaning}`); if (w && !this.game.lex.knows(w)) this.problems.push(`a label says ${w} = "${l.meaning}" before she knows it`); void this.watch(l, w); }
  /** A slip that lies outside the picture has not been read by anybody (II-1, the crocodiles: found by a beginner). The same border as in src/ui/tell.ts; `dry.mjs --read` prints the line "unseen". */
  private async watch(l: WordLabel, w: string): Promise<void> {
    const a = l.at as { pos?: { x: number; y: number; z: number }; lift?: number } | readonly [number, number, number], out = { x: 0, y: 0 }, m = 36, long = (l.seconds ?? 4) + 0.6, app = this.app; let seen = 0;
    for (let t = 0; t < long; t += 0.2) { await app.script.wait(0.2); const p = 'pos' in a && a.pos ? [a.pos.x, a.pos.y + (a.lift ?? 0), a.pos.z] : (a as readonly number[]); if (app.cam.project(p[0], p[1], p[2], out) && out.x > -m && out.x < app.width + m && out.y > -m && out.y < app.height + m) seen += 0.2; }
    if (seen < 1.6) this.note('unseen', `the slip of ${w} was in the picture for ${seen.toFixed(1)} s of ${long.toFixed(1)}`);
  }
  leafGained(l: LeafView, _from?: Anchor): void { this.note('leaf', l.glyph || l.label || l.id); }
  wordConfirmed(w: BookWord): void { this.note('book', `${w.glyph}${w.meaning ? `  ${w.meaning}` : ''}${w.kana && w.kana !== w.glyph ? `  ${w.kana}` : ''}`); }
  hint(text: string, step: 1 | 2 | 3, _at?: unknown, aim?: string): void { this.papers?.narrate(text, reading(text) + 1.2); this.note(`fox ${step}`, aim ? `[${aim}] ${text}` : text); }
  private what = '';
  goal(t: string | null, o: GoalMore = {}): void { this.papers?.goal(t, o.of, o.done); const now = `${t ?? ''}${o.of ? ` (${o.done ?? 0} of ${o.of})` : ''}`; if (t && now !== this.what) this.note('goal', now); this.what = now; }
  strip(s: Strip | null): void {
    const i = this.open.findIndex((o) => o.name === 'strip'); if (i >= 0) this.open.splice(i, 1); this.papers?.foot(s ? 14.6 : 0);
    if (!s) return;
    const keys: Buttons = {}; s.parts.forEach((p, n) => { if (p.kind !== 'cut') keys[`slot:${n}`] = () => s.slot(n); if (p.sign) this.fair(p.sign, 'the strip'); }); for (const t of s.tray) keys[`tile:${t.id}`] = () => s.tile(t.id);
    this.open.unshift({ name: 'strip', keys });
  }
  async card(c: Card): Promise<string | void> {
    this.note('card', `${c.sign ?? ''} ${c.title}${c.line ? `  ·  ${c.line}` : ''}`);
    if (c.kind === 'end') return (await this.ask<string>('end', (done) => Object.fromEntries((c.options ?? []).map((o) => [`option:${o.id}`, () => { if (!o.page) done(o.id); }])))) ?? undefined;
    await this.app.script.wait(c.kind === 'act' ? 2.5 + reading(`${c.title} ${c.line ?? ''}`) : 3.1 + c.title.length * 0.03);
  }
  readCard(c: ReadCard | null): void { if (c) this.note('reads', `${c.base} ${c.kana ?? ''} ${c.meaning}`); }
  wayOut(on: boolean): void { const i = this.open.findIndex((o) => o.name === 'close view'); if (i >= 0) this.open.splice(i, 1); if (on) this.open.unshift({ name: 'close view', keys: { leave: () => { this.dismiss(); this.game.out(); } } }); }
  caption(t: string | readonly [string, string] | null): void { if (t) this.note('caption', typeof t === 'string' ? t : t.join('  →  ')); }

  // the cover, for src/game/front.ts
  cover(): Promise<{ go: 'begin' | 'fresh' | 'read' | 'answer' } | { visit: string }> {
    this.note('cover', this.game.climb());
    return new Promise((r) => { const me = { name: 'cover', keys: {} as Buttons }, end = (x: { go: 'begin' | 'fresh' | 'read' | 'answer' } | { visit: string }) => { this.open.splice(this.open.indexOf(me), 1); r(x); }; me.keys = { 'option:begin': () => end({ go: 'begin' }), 'option:fresh': () => end({ go: 'fresh' }), 'option:read': () => end({ go: 'read' }), 'option:answer': () => end({ go: 'answer' }) }; const dawn = this.game.morning; if (dawn && this.game.climb() === 'done') me.keys['option:visit'] = () => end({ visit: dawn }); for (const p of this.game.places()) me.keys[`option:${p.id}`] = () => end({ visit: p.id }); this.open.push(me); });
  }
}
