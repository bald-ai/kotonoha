/**
 * Where would the paper lie? The real rule of the interface (src/ui/pins.ts, room.ts) with sheets of about the right size, for tools that have no browser: tools/labels.mjs plays a place and
 * measures what lies on her, on a sign or on a face; tools/photo.mjs --papers draws the sheets into its pictures. The sizes are measured in stills of the real thing (28 December), within a tenth.
 * `was` is the same sheet by the old rule (always above its point, the narrator always low), for before and after.
 */
import { cardSeconds, Turns } from '../src/ui/turns';
import { sayings } from '../src/ui/voices';
import type { App } from '../src/core/app';
import type { Anchor, ChooseAsk, HoverCard, Nudge, SayLine, SignView, WordLabel } from '../src/game/ports';
import type { GamePort } from '../src/game/ports';
import { changing, onScreen, standsNear } from '../src/game/onscreen';
import { Pins, type Loose, type Pin, type PinOptions } from '../src/ui/pins';
import { Boxes } from '../src/ui/room';

/** Writes one line into the file KOTONOHA_ROOM names (tools/labels.mjs --room). */
const PAPERS_ROOM = (): ((t: string) => void) | null => { const p = (globalThis as unknown as { process?: { env: Record<string, string | undefined>; getBuiltinModule?(n: string): { appendFileSync(f: string, t: string): void } } }).process, f = p?.env.KOTONOHA_ROOM; return f ? (t) => p!.getBuiltinModule!('node:fs').appendFileSync(f, `${t}\n`) : null; };
interface Rect { x: number; y: number; w: number; h: number }
interface Sheet { kind: string; text: string; big: string; pin: Pin | null; free: (() => void) | null; loose: Loose | null; w: number; h: number; at: Anchor | null; up: number; t: number; her: number; other: number; bad: number; badWas: number; herWas: number; otherWas: number; scene: string; /** a card: seconds to read it, and the thread to its thing */ need?: number; tied?: readonly number[] | null; /** a card or the narrator: seconds on something that matters, by its name, and the largest share */ on?: Record<string, number>; share?: Record<string, number>; /** seconds it waited until the world had answered */ wait?: number }
const out = { x: 0, y: 0 };

export class Papers {
  readonly all: Sheet[] = []; readonly pins: Pins; private readonly rem: number; private readonly b = new Boxes();
  /** Every sheet that has gone, with how much it covered and for how long. */
  readonly done: Sheet[] = [];
  constructor(private readonly app: App, private readonly game: GamePort) {
    this.rem = (16 * app.height) / 720; const rem = this.rem, old = globalThis.getComputedStyle;
    Object.defineProperty(globalThis, 'getComputedStyle', { configurable: true, writable: true, value: (e: { fake?: boolean; style: { translate: string } }) => (e?.fake ? { translate: e.style.translate || 'none' } : { ...(old?.(e as never) ?? {}), fontSize: `${rem}px` }) });
    this.pins = new Pins(app as never, { append() { /* nobody looks */ } } as never); (this.pins as unknown as { rem: number }).rem = rem; this.pins.marks = true;
    this.pins.eyes = (to) => onScreen(app, to); this.pins.stands = (t, at) => this.pins.where(at, out) && standsNear(app, t, out.x, out.y, app.height * 0.2);
    app.late.push((dt) => this.watch(dt));
  }
  private el(w: number, h: number, x: number, y: number): HTMLElement {
    const style = { translate: '', transform: '', visibility: '', transitionProperty: '' }; const n = { classList: { add() { /**/ }, remove() { /**/ }, toggle() { /**/ } }, style, fake: true, getBoundingClientRect: () => { const [a, b] = (style.translate || '0 0').split(' ').map(parseFloat); return { left: x + a, top: y + b, right: x + a + w, bottom: y + b + h, width: w, height: h }; } }; return n as never;
  }
  private put(kind: string, text: string, big: string, wr: number, hr: number, at: Anchor | null, o: PinOptions, low = 2.3, up = 0): Sheet {
    const w = wr * this.rem, h = hr * this.rem, a = this.app, e = this.el(w, h, (a.width - w) / 2, a.height - low * this.rem - h), s: Sheet = { kind, text, big, pin: null, free: null, loose: null, w, h, at, up, t: 0, her: 0, other: 0, bad: 0, badWas: 0, herWas: 0, otherWas: 0, scene: a.ctx?.id ?? '' };
    if (at) { const p = (s.pin = this.pins.add(e, at, o)); p.w = w; p.h = h; p.place(a as never, this.rem, this.pins, this.pins.list.length - 1); } else { const n = this.pins.papers.length; s.free = this.pins.loose(e); s.loose = this.pins.papers[n]; }
    this.all.push(s); return s;
  }
  private gone(s: Sheet | null | undefined): void { if (!s) return; const i = this.all.indexOf(s); if (i < 0) return; this.all.splice(i, 1); if (s.pin) this.pins.free(s.pin); s.free?.(); if (s.t > 0.2) { this.done.push(s); this.tell(s); } }
  private later(s: Sheet, sec: number): void { void this.app.script.wait(sec).then(() => this.gone(s)); }

  /** The ribbon "what to do" (src/ui/todo.ts): always at the same place, everybody else makes room. */
  private fixed(kind: string, text: string, wr: number, hr: number, top: number): Sheet {
    const a = this.app, w = wr * this.rem, h = hr * this.rem, y = top * this.rem, s: Sheet = { kind, text, big: '', pin: null, free: null, loose: null, w, h, at: null, up: 0, t: 0, her: 0, other: 0, bad: 0, badWas: 0, herWas: 0, otherWas: 0, scene: a.ctx?.id ?? '' }, n = this.pins.papers.length; s.free = this.pins.loose(this.el(w, h, 0, y), true); s.loose = this.pins.papers[n]; this.all.push(s); return s;
  }
  private line: Sheet | null = null; private high = 3;
  goal(text: string | null, of = 0, done = 0): void {
    if (this.line && text === this.line.text.replace(/^. | [●○]+$/g, '')) { this.line.text = this.line.text.replace(/ ?[●○]*$/, of ? ` ${'●'.repeat(done)}${'○'.repeat(of - done)}` : ''); return; }
    this.gone(this.line); this.line = null; if (!text) return; const most = Math.min(44, this.app.width / this.rem - 7.2) - 6 - of * 1.78, w = text.length * 0.63, two = w > most; this.high = two ? 4.4 : 3; this.line = this.fixed('goal', `□ ${text}${of ? ` ${'●'.repeat(done)}${'○'.repeat(of - done)}` : ''}`, (two ? w * 0.56 : w) + 6 + (of ? of * 1.78 + 0.7 : 0), this.high, 1.45);
  }

  private slip: Sheet | null = null; private narr: Sheet | null = null; private hint: Sheet | null = null;
  hover(c: HoverCard | null): void {
    this.gone(this.slip); this.slip = null; if (!c || (!c.label && !c.action && !c.signs?.length)) return; const n = c.signs?.length ?? 0, one = (s: SignView): number => Math.max(s.glyph.length * 2.3, ((s.meaning ?? s.guess ?? '').length || 4) * 0.44, (s.sound ?? '').length * 0.44);
    const twice = n === 1 && (c.signs![0].state === 'known' || !!c.signs![0].guess) && this.pins.stands(c.signs![0].glyph, c.at);
    this.slip = this.put('slip', `${(c.signs ?? []).map((s) => s.sound ?? '').join(' ')} ${(c.signs ?? []).map((s) => s.meaning ?? '').join(' ')} ${c.label ?? ''}`.trim(), twice ? '' : (c.signs ?? []).map((s) => s.glyph).join(''), 2.1 + Math.max((c.label ?? '').length * 0.46, n ? (c.signs ?? []).reduce((a, s) => a + one(s), 0) + (n - 1) * 0.8 : 0), 0.92 + (n ? (twice ? 2.3 : 4.5) : 0) + (c.label ? 1.35 : 0), c.at, { about: c.size ?? 0.4, keep: 0.8 }, 0, 1.1);
  }
  /** The large card, measured on the real one (28 December, 22:00: 山 is 21.5 rem wide and 8 high at 1280 x 720). Its turn, its time, its place and its thread are the real ones (src/ui/turns.ts, pins.ts: stays). */
  label(l: WordLabel): void { const asked = this.app.script.time, seen = this.pins.sees(l.at); this.turns.lost = (k) => this.line_({ scene: this.app.ctx?.id ?? '', kind: 'dropped', text: k }); this.turns.add({ key: `${l.kanji ?? ''} ${l.kana ?? ''} ${l.meaning}`, seconds: cardSeconds(l), gone: () => seen && !this.pins.sees(l.at), show: () => { const s = this.card(l); s.wait = this.app.script.time - asked; return () => this.gone(s); } }); }
  readonly turns = new Turns();
  private line_(o: object): void { const p = (globalThis as unknown as { process?: { env: Record<string, string | undefined>; getBuiltinModule?(n: string): { appendFileSync(f: string, t: string): void } } }).process, f = p?.env.KOTONOHA_PAPERS; if (f) p!.getBuiltinModule!('node:fs').appendFileSync(f, `${JSON.stringify(o)}\n`); }
  private card(l: WordLabel): Sheet {
    const k = this.app.height <= 480 ? 0.76 : this.app.width <= 560 ? 0.82 : 1, big = l.kanji ?? l.kana ?? '', n = [...big].length, says = sayings(l.kanji, l.kana), two = says.some((s) => s.where), row = Math.max(0, ...says.map((s) => (two ? 5.4 : 0) + s.romaji.length * 0.68 + (s.kana ? 0.9 + [...(s.kana + s.tail)].length * 1.25 : 0)));
    const long = l.meaning.length > 15, most = long ? 16 : 22, mean = l.meaning.length * (long ? 0.8 : 1.1), lines = Math.ceil(Math.min(mean, 60) / most); let me: Sheet | null = null; const s = this.put('label', `${l.meaning}${says.map((q) => ` | ${q.where && `${q.where} `}${q.romaji}${q.kana && ` · ${q.kana}${q.tail}`}`).join('')}`, big, k * (5.1 + n * (n > 3 ? 3 : n > 1 ? 4 : 5) + Math.max(Math.min(most, mean), row)), k * (1.9 + Math.max(n > 1 ? 4 : 4.8, 0.2 + lines * (long ? 2.13 : 2.73) + says.length * 1.66)), l.at, { about: 0.35, leave: 2, rank: 3, stays: true, tie: (on, x, y, tx, ty) => { if (me) me.tied = on ? [x, y, tx, ty] : null; } }, 0, 0.4); me = s; s.need = cardSeconds(l); this.keep(s); return s;
  }
  say(at: Anchor, l: SayLine): () => void {
    const stone = l.who === 'stone' || l.who === 'summit', n = [...(l.text || (l.romaji ?? ''))].length, k = stone ? 3.7 : !l.text ? 0.55 : n > 14 ? 1.95 : 2.35, room = 30, rows = Math.max(1, Math.ceil((n * k) / room));
    const s = this.put('say', l.romaji ?? '', l.text, Math.min(room, n * k) + 2.6, stone ? 5.4 : rows * (l.text ? 3.7 : 1.6) + 1.8, at, { about: 0, likes: 'above', rank: 3 }, 0, 0.5); return () => this.gone(s);
  }
  narrate(text: string, hold: number): void { this.gone(this.narr); this.narr = null; const w = Math.min(50, text.length * 0.56 + 3.4), s = (this.narr = this.put('narrator', text, '', w, text.length * 0.56 + 3.4 > 50 ? 5 : 3.4, null, {})); if (Number.isFinite(hold)) this.later(s, hold); }
  nudge(n: Nudge | null): void { this.gone(this.hint); this.hint = null; if (n) this.hint = this.fixed('how', n.text, Math.min(36, n.text.length * 0.53 + 7), 3.05, 1.45 + this.high - 0.32); }
  choose(a: ChooseAsk): () => void { const w = Math.max((a.text ?? '').length * 0.5, a.options.reduce((x, o) => x + o.text.length * 0.5 + 2.6, 0)) + 4, s = this.put('question', a.text ?? '', a.options.map((o) => `[${o.text}]`).join(' '), Math.min(34, w), 7, a.at ?? null, { about: 0.1, likes: 'above', rank: 3 }, 9, 0.8); return () => this.gone(s); }
  /** Something lies along the lower edge: rem. */
  foot(rem: number): void { this.pins.foot = rem; }

  rect(s: Sheet): Rect { return s.pin ? { x: s.pin.x, y: s.pin.y, w: s.w, h: s.h } : { x: s.loose!.l, y: s.loose!.t, w: s.w, h: s.h }; }
  /** The old rule. */
  was(s: Sheet): Rect {
    const a = this.app, r = this.rem, m = 1.2 * r; if (s.kind === 'goal' || s.kind === 'how') return this.rect(s); if (!s.at) return { x: (a.width - s.w) / 2, y: a.height - 2.3 * r - s.h - (this.pins.foot && s.kind !== 'narrator' ? this.pins.foot * r : 0), w: s.w, h: s.h };
    this.pins.where(s.at, out); return { x: Math.max(m, Math.min(a.width - s.w - m, out.x - s.w / 2)), y: Math.max(m, Math.min(a.height - m - s.h - this.pins.foot * r, out.y - s.up * r - s.h)), w: s.w, h: s.h };
  }
  /** Share of her, and of the sign or face that is hidden most. */
  covers(q: Rect): [number, number] {
    let her = 0, other = 0; const a = this.b.a; for (let i = 0; i < this.b.n * 5; i += 5) { const w = Math.min(q.x + q.w, a[i + 2]) - Math.max(q.x, a[i]), h = Math.min(q.y + q.h, a[i + 3]) - Math.max(q.y, a[i + 1]); if (w <= 2 || h <= 2) continue; const k = (w * h) / Math.max(1, (a[i + 2] - a[i]) * (a[i + 3] - a[i + 1])); if (a[i + 4] === 3) her = Math.max(her, k); else other = Math.max(other, k); } return [her, other];
  }
  /** What a card must never lie on, and nothing on it (the lead's rule of 29 December): the ribbon, the two buttons, notebook and bag, speech, the narrator, another card, she, a leaf, a golden place. */
  private touches(s: Sheet, dt: number): void {
    const q = this.rect(s), a = this.app, r = this.rem, on = (s.on ??= {}), share = (s.share ??= {}), hit = (name: string, l: number, t: number, right: number, b: number, whole = false): void => { const w = Math.min(q.x + q.w, right) - Math.max(q.x, l), h = Math.min(q.y + q.h, b) - Math.max(q.y, t); if (w <= 1 || h <= 1) return; const area = (right - l) * (b - t), k = (w * h) / Math.max(1, whole ? area : Math.min(q.w * q.h, area)); if (k < (whole ? 0.12 : 0.015)) return; on[name] = (on[name] ?? 0) + dt; share[name] = Math.max(share[name] ?? 0, k); };
    if (this.pins.ribbon.b) hit('ribbon', 0, 0, this.pins.ribbon.r, this.pins.ribbon.b); if (s.kind === 'narrator') { const gap = Math.max(q.x - this.pins.ribbon.r, q.y - this.pins.ribbon.b); if (this.pins.ribbon.b && gap < 0.7 * r) { on.gap = (on.gap ?? 0) + dt; share.gap = Math.min(share.gap ?? 99, gap / r); } }
    const tall = a.width < 40 * r; hit('buttons', a.width - (tall ? 4.2 : 8) * r, (tall ? 1 : 1.6) * r, a.width - 1.1 * r, (tall ? 7.4 : 4.6) * r); hit('notebook', 1.9 * r, a.height - 6 * r, 10.7 * r, a.height - r);
    for (const o of this.all) { if (o === s || o.pin?.hidden || o.kind === 'goal' || o.kind === 'how' || o.kind === 'slip') continue; if (o.kind === 'narrator' && s.kind === 'narrator') continue; const p = this.rect(o); hit(o.kind === 'label' ? 'card' : o.kind === 'say' ? 'speech' : o.kind, p.x, p.y, p.x + p.w, p.y + p.h); }
    if (s.kind !== 'label') return; const b = this.b.a; for (let i = 0; i < this.b.n; i++) { const k = i * 5, bad = b[k + 4]; hit(!i && a.player.visible ? 'her' : bad >= 4 ? 'gold' : bad === 3 ? 'leaf' : bad === 2 ? 'sign or face' : 'what changes', b[k], b[k + 1], b[k + 2], b[k + 3], bad <= 2); }
  }
  private ribbon(): void { let r = 0, b = 0; for (const s of this.all) if (s.kind === 'goal' || s.kind === 'how') { const q = this.rect(s); r = Math.max(r, q.x + q.w); b = Math.max(b, q.y + q.h); } this.pins.ribbon.r = r; this.pins.ribbon.b = b; }
  /** For the small test of the rule (test/ui-room.test.mjs): what was in the way whenever a card came, in all places of the dry climb. */
  private keep(s: Sheet): void { const n = Math.round, f = PAPERS_ROOM(); if (!f || !s.at) return; this.pins.where(s.at, out); this.b.n = 0; onScreen(this.app, this.b); const a = this.b.a, seen: number[] = []; for (let i = 0; i < this.b.n * 5; i++) seen.push(n(a[i])); f(JSON.stringify({ at: s.scene, card: s.big, w: n(s.w), h: n(s.h), x: n(out.x), y: n(out.y), ribbon: [n(this.pins.ribbon.r), n(this.pins.ribbon.b)], paper: this.all.filter((o) => o !== s && (o.kind === 'say' || o.kind === 'narrator' || o.kind === 'question')).map((o) => { const q = this.rect(o); return [o.kind, n(q.x), n(q.y), n(q.x + q.w), n(q.y + q.h)]; }), seen })); }
  private watch(dt: number): void {
    if (!dt) return; this.ribbon(); this.turns.update(dt / (this.app.pace || 1), { moving: changing(this.app), clicks: this.app.input.presses, busy: this.app.input.holds('write') || !!(this.game as unknown as { held?(): string | null }).held?.() }); /* (a dry climb looks at the paper in larger steps than a page does) */ if (!this.all.length) return; this.b.n = 0; onScreen(this.app, this.b); for (const s of this.all) if (s.kind === 'label' || s.kind === 'narrator') this.touches(s, dt); this.b.n = 0; onScreen(this.app, this.b); const i = this.app.input, film = ['cutscene', 'scene', 'ink', 'write', 'title', 'letter', 'page'].some((n) => i.holds(n));
    for (const s of this.all) { if (s.pin?.hidden || (film && (s.kind === 'goal' || s.kind === 'how'))) continue; s.t += dt; const [h, o] = this.covers(this.rect(s)), [h2, o2] = this.covers(this.was(s)); if (h > 0.06 || o > 0.1) s.bad += dt; if (h2 > 0.06 || o2 > 0.1) s.badWas += dt; s.her = Math.max(s.her, h); s.other = Math.max(s.other, o); s.herWas = Math.max(s.herWas, h2); s.otherWas = Math.max(s.otherWas, o2); }
  }
  private tell(s: Sheet): void {
    const p = (globalThis as unknown as { process?: { env: Record<string, string | undefined>; getBuiltinModule?(n: string): { appendFileSync(f: string, t: string): void } } }).process, f = p?.env.KOTONOHA_PAPERS; if (!f) return;
    const r = this.rect(s), n = (x: number): number => Math.round(x * 100) / 100; p!.getBuiltinModule!('node:fs').appendFileSync(f, `${JSON.stringify({ scene: s.scene, kind: s.kind, text: `${s.big} ${s.text}`.trim().slice(0, 60), t: n(s.t), bad: n(s.bad), her: n(s.her), other: n(s.other), badWas: n(s.badWas), herWas: n(s.herWas), otherWas: n(s.otherWas), at: [r.x, r.y, r.w, r.h].map(Math.round).join(','), ...(s.need ? { need: n(s.need), wait: n(s.wait ?? 0) } : {}), ...(s.on ? { on: Object.fromEntries(Object.entries(s.on).map(([k, x]) => [k, [n(x), n(s.share![k])]])) } : {}), ...(s.tied ? { thread: Math.round(Math.hypot(s.tied[0] - s.tied[2], s.tied[1] - s.tied[3])) } : {}) })}\n`);
  }
}
