/**
 * WHAT TO DO: the ribbon at the upper left. "I legit dont get this game, what do I do?" (the first real player, 28 December). So there is always one plain line that says it, always at the same
 * place, and nothing else on the screen looks like it.
 *
 *   line    a box of vermilion, the goal of the open puzzle, and small leaves behind it when there are several of one kind. Done: a stroke of the brush ticks the box, 0.7 s later the next line
 *           writes itself. (The game decides what stands there: Stage.goal, goals.ts.)
 *   how     a narrower ribbon under it with a small drawing: how one does it. It slides out from under the first one, the box blinks once; done: it slides back. (Stage.nudge)
 *
 * It takes one step after the other, by the clock of the game (update, once per frame), and only while it can be seen: what happens behind a film or a page is told when the picture is hers again.
 * `busy`: it is just writing something new; the narrator waits for that (index.ts).
 */
import { addDrawing, End, Start, type StrokeDef } from '../ink';
import type { RuleId } from '../game/rules';
import { str } from '../game/strings';
import type { GoalMore, Nudge } from '../game/ports';
import { InkWriter } from './brush';
import { sealPath } from './cut';
import type { Desk } from './desk';
import { button, el, rem, svg, words } from './dom';
import { PLAYS, ruleDrawing } from './howto.draw';
import { picture } from './tell';

/** The tick, written with the brush of the game: a short stroke down, a long one up and out over the box. */
const TICK = '\uf8f0';
const line = (...p: number[]): StrokeDef => ({ start: Start.Soft, end: End.Lift, joined: false, width: 0.085, corners: [{ u: 0.34, turn: 1.7 }], curve: new Float32Array(p) });
addDrawing(TICK, [line(0.16, 0.56, 0.24, 0.62, 0.31, 0.72, 0.37, 0.85, 0.44, 0.62, 0.66, 0.30, 0.98, 0.04)]);
const BOX = `<path class="td-ink" fill-rule="evenodd" d="${sealPath(9, 15, 1.3)}M17 19L16 83L84 82L82 17Z"/>`;
/** A small leaf: an empty outline, as the places in the world that wait for one, and the leaf that fills it. */
const RIM = 'M12.4 1.6C16.600 4.200 21.600 8.300 21.700 13.700C21.800 18.600 16.300 21.500 12.300 18.900C8.200 21.400 2.400 18.500 2.500 13.500C2.600 8.300 8.200 4.400 12.400 1.600Z';
const LEAF = `<path class="td-rim" d="${RIM}"/><g class="td-blade"><path class="td-rib" d="M12.300 18.500C12.300 20.500 11.800 22.300 10.700 23.800"/><path class="td-fill" d="${RIM}"/><path class="td-rib" d="M12.300 7V18.500M12.300 11.500L8.600 9.800M12.300 15L7.400 13.200M12.300 11.500L16 9.800M12.300 15L17.200 13.200"/></g>`;

declare module '../core/events' { interface Events { /** She has clicked the small drawing beside an instruction: the page HOW TO PLAY opens at this rule ('put'). */ 'how:open': { rule: string } } }
interface Goal { readonly text: string; of: number; done: number; readonly back: boolean }
/** What it is doing: nothing · the tick is being drawn · the ribbon goes back into the edge of the picture · it comes out again, and the next line writes itself. */
type Phase = 'rest' | 'tick' | 'back' | 'write';
const TICKED = 0.72, BACK = 0.26, WRITTEN = 1, HOW = 0.8;
/** Letter by letter, as somebody writes it. */
function written(text: string): HTMLSpanElement {
  const s = el('span', 'td-line'); let i = 0; s.setAttribute('aria-hidden', 'true');
  for (const part of words(text).childNodes) for (const c of part instanceof Text ? part.data.split(/(\s+)/).flatMap((w) => (/^\s/.test(w) ? [' '] : w ? [w] : [])) : [part.cloneNode(true) as HTMLElement]) {
    if (c === ' ') { s.append(' '); continue; } const w = el('span', 'td-w'); s.append(w); if (typeof c !== 'string') { c.classList.add('td-c'); c.style.setProperty('--i', String(i++)); w.append(c); continue; } for (const l of c) { const e = el('span', 'td-c', l); e.style.setProperty('--i', String(i++)); w.append(e); }
  }
  return s;
}

export class Todo {
  readonly root = el('div', 'todo');
  private readonly bar: HTMLButtonElement; private readonly low = el('div', 'td-how'); private readonly text = el('span', 'td-text'); private readonly leaves = el('span', 'td-leaves');
  private readonly box = el('span', 'td-box', svg('0 0 100 100', BOX)); private readonly tick = el('canvas', 'td-tick'); private pen: InkWriter | null = null;
  /** What the game has said last, and what stands there. */
  private want: Goal | null = null; private now: Goal | null = null; private wantHow: Nudge | null = null; private nowHow: Nudge | null = null;
  private phase: Phase = 'rest'; private t = 0; private howT = 9; private calm = 0; private shown = false; private alone = false;
  constructor(private readonly desk: Desk, private readonly look: (how: boolean) => void, private readonly open: (rule: string) => void = () => {}) {
    this.bar = button('td-bar', '', () => this.seek(), el('i', 'td-shade'), this.box, el('span', 'td-words', this.text, this.leaves)); this.bar.dataset.k = 'goal';
    this.box.append(this.tick); this.bar.setAttribute('aria-live', 'polite'); this.low.setAttribute('aria-live', 'polite'); this.root.append(this.low, this.bar); desk.play.append(this.root);
    if (typeof ResizeObserver !== 'undefined') { const o = new ResizeObserver(() => this.measure()); o.observe(this.bar); o.observe(this.low); }
  }
  private seek(how = false): void { this.desk.sfx('leaf', { gain: 0.5 }); this.look(how); }
  /** A new line, or only another number of leaves. */
  goal(text: string | null, o: GoalMore = {}): void {
    const of = o.of ?? 0, done = Math.min(of, o.done ?? 0);
    if (text !== null && this.want?.text === text) { this.want.of = of; this.want.done = done; return; }
    this.want = text === null ? null : { text, of, done, back: o.back === true };
    if (!text) { this.clear(); } // (she has left the place: nothing has been solved)
  }
  how(n: Nudge | null): void { this.wantHow = n; }
  /** What it asks for is done, and what follows happens by itself (the leaf goes in, the brush comes): it is ticked at once and goes; the next line comes when there is one. */
  strike(): void { if (!this.now || this.phase !== 'rest' || this.want?.text !== this.now.text) return; this.want = null; this.fill(this.now.of); this.ticked(); }
  /** An instruction stands there or waits: then the ribbon stays while she writes. */
  get helping(): boolean { return this.wantHow !== null; }
  /** Something new is being written, or is about to be: the narrator holds his tongue. */
  get busy(): boolean { return this.shown && !this.alone && (this.phase !== 'rest' || this.howT < HOW || this.due || this.dueHow); }
  private get due(): boolean { return this.want !== null && this.want.text !== this.now?.text; }
  private get dueHow(): boolean { return this.wantHow !== null && this.wantHow !== this.nowHow; }
  /** For bots and tests. */
  report(): unknown { return { on: this.shown, line: this.now?.text ?? null, of: this.now?.of ?? 0, done: this.now?.done ?? 0, how: this.nowHow?.text ?? null }; }

  /** may: the picture is hers (no film, no page), and she wants the ribbon. told: for so many seconds somebody has been telling her something new. alone: she writes; the leaf is where it belongs, only how one writes is still to be said. */
  update(dt: number, may: boolean, told = 9, alone = false): void {
    alone ||= !this.want && !this.now && !!this.wantHow; if (alone !== this.alone) { this.alone = alone; this.root.classList.toggle('td-alone', alone); }
    this.calm = may ? this.calm + dt : 0; const on = this.calm > 0.35 && (this.want !== null || this.wantHow !== null || this.now !== null);
    if (on !== this.shown) { this.shown = on; this.root.classList.toggle('on', on); this.measure(); if (on && !this.now) this.t = -0.25; }
    if (!on) return;
    this.t += dt; this.howT += dt;
    if (this.phase === 'tick') { if (this.pen) this.pen.to(Math.min(1, this.t / 0.34)); if (this.t > TICKED) this.back(); return; }
    if (this.phase === 'back') { if (this.t > BACK) this.write(); return; }
    if (this.phase === 'write') { if (this.t > WRITTEN) this.phase = 'rest'; return; }
    // At rest: first what is done, then what is next, then how.
    if (this.due && !alone) {
      if (this.nowHow && this.wantHow !== this.nowHow) this.lower();                              // (done by the same act)
      if (this.now && !this.want!.back) { this.fill(this.now.of); this.ticked(); } else if (told > 2.2 && this.t > 0) { if (this.now) this.back(); else this.write(); }
      return;
    }
    if (this.now && this.want && (this.now.done !== this.want.done || this.now.of !== this.want.of)) { if (this.now.of !== this.want.of) this.grow(this.want.of); this.fill(this.want.done); }
    if (this.nowHow && this.wantHow !== this.nowHow) { this.lower(); this.howT = HOW - 0.4; return; }
    if (this.dueHow && this.howT > HOW && told > 2.2) this.raise(this.wantHow!);
  }

  private ticked(): void {
    this.phase = 'tick'; this.t = 0; const px = Math.round(rem() * 2.5 * Math.min(3, Math.max(1, devicePixelRatio || 1))), c = this.tick; c.width = c.height = Math.round(px * 1.24);
    this.pen = new InkWriter(c.getContext('2d', { willReadFrequently: true })!, TICK, px * 0.12, px * 0.12, px, { color: '#241f26', weight: 1.5, seed: 5 }); this.bar.classList.add('td-done'); this.desk.sfx('strike');
  }
  private back(): void { this.phase = 'back'; this.t = 0; this.bar.classList.remove('td-on'); }
  /** The ribbon comes out of the edge again, as long as the next line is, and the line writes itself. */
  private write(): void {
    const g = this.want; this.phase = 'write'; this.t = 0; this.pen = null; if (!g) { this.clear(); return; }
    this.now = { ...g }; this.tick.width = 0; const b = this.bar; b.classList.remove('td-done', 'td-on', 'td-wet'); b.setAttribute('aria-label', g.text); this.text.replaceChildren(written(g.text)); this.grow(g.of); this.fill(g.done); this.snug(this.text); void b.offsetWidth; b.classList.add('td-on', 'td-wet'); this.desk.sfx('line');
  }
  /** A line that has to break is balanced: the ribbon is as wide as its words, not as wide as it might have been. */
  private snug(e: HTMLElement): void { e.style.width = ''; const r = document.createRange(); r.selectNodeContents(e); let a = Infinity, z = -Infinity; for (const q of r.getClientRects()) { if (q.left < a) a = q.left; if (q.right > z) z = q.right; } if (z - a < e.offsetWidth - 2) e.style.width = `${Math.ceil(z - a + 1)}px`; }
  private grow(n: number): void { this.now!.of = n; this.now!.done = 0; this.leaves.replaceChildren(...Array.from({ length: n }, () => svg('0 0 24 25', LEAF, 'td-leaf'))); this.leaves.classList.toggle('many', n > 6); }
  /** So many of the small leaves are full. (No sound of its own: the yes of the leaf is its sound.) */
  private fill(n: number): void { const g = this.now; if (!g || g.done === n) return; g.done = n; [...this.leaves.children].forEach((e, i) => e.classList.toggle('full', i < n)); }
  private raise(n: Nudge): void {
    this.nowHow = n; this.howT = 0; const finger = this.desk.stage.input.touch || (typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches), draw = finger && n.draw === 'click' ? 'hold' : finger && n.draw === 'keys' ? undefined : n.draw, text = finger && n.touch ? n.touch : n.text, e = this.low;
    const rule = /^rule\.(\w+)/.exec(n.id ?? '')?.[1], pic = rule && rule in PLAYS ? ruleDrawing(rule as RuleId, rem() * 4.7, undefined, 3) : n.rule ? svg('0 0 24 25', LEAF, 'td-leaf full') : draw ? picture(draw) : null; /* a rule moves: it is the scene from the page HOW TO PLAY, small */ e.replaceChildren(el('i', 'td-shade'), pic && rule ? button('td-pic', str('td.how'), () => this.open(rule), pic) : pic ?? '', button('td-how-text', text, () => this.seek(true), written(text))); this.snug(e.lastChild as HTMLElement); e.classList.remove('up', 'td-wet'); void e.offsetWidth; e.classList.add('up', 'td-wet');
    if (!n.quiet) { this.box.classList.remove('td-blink'); void this.box.offsetWidth; this.box.classList.add('td-blink'); } this.desk.sfx('line'); this.measure(); n.shown?.();
  }
  private lower(): void { this.nowHow = null; this.low.classList.remove('up'); this.measure(); }
  /** She has left the place, or there is nothing to do: the ribbon goes as it is, and is empty when nobody sees it any more. */
  private clear(): void {
    this.want = this.now = this.wantHow = null; this.lower(); this.phase = 'rest'; this.howT = 9; this.pen = null;
    this.desk.after(0.5, () => { if (this.now || this.phase !== 'rest') return; this.tick.width = 0; this.bar.classList.remove('td-done', 'td-on', 'td-wet'); this.text.replaceChildren(); this.leaves.replaceChildren(); });
  }
  /** How much of the upper left corner it takes, for all other paper (pins.ts): where it lies, not where it is on its way there. */
  private measure(): void {
    const p = this.desk.pins.ribbon, o = this.root, parts = this.shown ? [...(this.now && !this.alone ? [this.bar] : []), ...(this.nowHow ? [this.low] : [])] : []; p.r = p.b = 0;
    for (const e of parts) { p.r = Math.max(p.r, o.offsetLeft + e.offsetLeft + e.offsetWidth); p.b = Math.max(p.b, o.offsetTop + e.offsetTop + e.offsetHeight); }
  }
}
