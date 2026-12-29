/**
 * Somebody has answered (docs/acts/post.md). Her own sheet, large before her, with her own writing up; it turns over, and on the back there are a few sentences.
 *
 *   const r = new ReplySheet(ctx, strokes, replyTo(said, you));  await r.open({ from: { x, y, w }, read: () => post.open() });      // until she lets it go
 *
 * A word she touches says what it means, and what the whole sentence says. A touch on the paper turns the sheet round again; a touch beside it, or Esc, lets it go.
 * No button. What she wrote herself on the mountain stands in it in another ink.
 */
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { keep } from '../core/keep';
import type { SceneCtx } from '../core/scene';
import { str } from '../game/strings';
import { verticalForm } from '../lang/kana';
import { begin, Boxes, DOWN, found, LEFT, RIGHT, spot, UP } from '../ui/room';
import { gloss, type From, type Gloss, type Reply, type Tok } from '../lang/replies';
import { inkGlyph } from '../ui/brush';
import { sealPath } from '../ui/cut';
import { onKeys } from '../ui/desk';
import { el, svg } from '../ui/dom';
import { drawNote } from '../ui/pad';
import { SHEET_RATIO } from './a4s4.state';
import { calm } from './a4s4.ui';

const CSS = `
.fin-re{position:absolute;inset:0;z-index:30;pointer-events:auto;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:.9rem;place-items:center;padding:clamp(.8rem,4.5dvh,3.4rem) clamp(1rem,4vw,4rem) clamp(.7rem,2.6dvh,1.6rem);background:radial-gradient(120% 100% at 50% 44%,rgb(14 16 38/.26),rgb(9 11 28/.78));opacity:0;transition:opacity .8s;color:var(--sumi);perspective:170rem}
.fin-re.on{opacity:1}
.fin-re-sheet{position:relative;width:min(100%,calc((100dvh - 9.4rem)*${SHEET_RATIO}));aspect-ratio:${SHEET_RATIO};cursor:var(--cur-pointer,pointer);will-change:transform}
.fin-re-face{position:absolute;inset:0} .fin-re-face[hidden]{display:none} .fin-re-face>canvas.mine{position:absolute;inset:0;width:100%;height:100%} .fin-re-fold{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fin-re-fold path{fill:none;stroke:#8d7b5c;stroke-width:.22;opacity:.30}
.fin-tok{position:absolute;display:block;margin:0;padding:0;border:0;background:none;cursor:var(--cur-pointer,pointer);border-radius:.5rem;outline:none} .fin-tok>canvas{position:absolute;pointer-events:none} .fin-tok::before{content:"";position:absolute;inset:-4% 6%;border-radius:.7rem;background:rgb(226 168 78/.0);transition:background .2s} .fin-tok.on::before,.fin-tok:focus-visible::before{background:rgb(226 168 78/.26)}
.fin-re-seal{position:absolute;display:grid;place-items:center;pointer-events:none;rotate:2deg} .fin-re-seal>svg{position:absolute;inset:0;width:100%;height:100%} .fin-re-seal>span{position:relative;display:grid;grid-auto-flow:column;direction:rtl;place-items:center}
.fin-re-say{min-height:2.9rem;display:grid;place-items:center;text-align:center;color:#fdf4e2;text-shadow:0 0 .8rem rgb(8 10 28/.9);font-size:var(--t3);line-height:1.2;pointer-events:none;transition:opacity .45s;opacity:0} .fin-re-say.on{opacity:1} .fin-re-say.hint{font-size:var(--t2)}
.fin-re .fin-card{z-index:3;transform:none;font-size:clamp(17px,2.9dvh,34px);padding:.42em .8em .5em;white-space:normal;width:max-content;max-width:8.2em}
@media (max-height:480px){.fin-re{gap:.3rem;padding-top:.6rem;padding-bottom:.35rem} .fin-re-sheet{width:min(100%,calc((100dvh - 4.6rem)*${SHEET_RATIO}))} .fin-re-say{min-height:2.2rem;font-size:var(--t2)}}
`;
const INK = '#2b2530', HERS = '#a8391f';
/** Who plays when her eyes reach the back (src/audio): the people of whoever has written; nobody when the letter was not for them. */
export const VOICE: Record<From, 'stone' | 'river' | 'lantern' | 'home'> = { stone: 'stone', gate: 'stone', gardener: 'stone', nagi: 'river', frogs: 'river', gama: 'river', kachi: 'river', tanuki: 'river', moka: 'lantern', chika: 'lantern', karel: 'lantern', fox: 'home', two: 'home' };
const meaning = (t: Tok): Gloss | null => t.who ?? gloss(t.is);
/** The sheet has been a fox: a few folds stay. In hundredths of its width. */
const FOLDS = 'M50 0V48.8M0 0L48.8 48.8M100 0L51.2 48.8M24.4 24.4L50 0L75.6 24.4M0 36L24 12M100 36L76 12M36 48.8L50 34L64 48.8';
let styled = false;
function sheet(): void { if (styled || typeof document === 'undefined' || !document.head) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }

interface Set { size: number; x: number; y: number; tok: Tok; line: number }
/** How much of a column one sign takes. */
const tall = (c: string): number => ('、。'.includes(c) ? 0.62 : verticalForm(c) === 'small' ? 0.80 : 1);

export class ReplySheet {
  private back = false; private shown = -1; private readonly over = new Map<Element, () => void>(); private card: HTMLElement | null = null; private gone = false;
  constructor(private readonly ctx: SceneCtx, private readonly mine: readonly (readonly number[])[], readonly reply: Reply) { sheet(); }

  /** `from`: where the sheet lies in the picture, so that it comes from there and goes back there. `read`: she has seen the back. */
  open(o: { from?: { x: number; y: number; w: number } | null; read?: () => void } = {}): Promise<void> {
    const { ctx } = this, app = ctx.app, free = app.input.lock('ui'), root = el('div', 'fin-re'), page = el('div', 'fin-re-sheet'), front = el('div', 'fin-re-face paper l', el('i', 'shade')), back = el('div', 'fin-re-face paper l', el('i', 'shade')), say = el('div', 'fin-re-say it');
    this.back = false; this.shown = -1; this.gone = false; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', this.reply.lines.map((l) => l.english).join(' ')); say.setAttribute('aria-live', 'polite');
    for (const f of [front, back]) f.append(svg('0 0 100 48.8', `<path d="${FOLDS}"/>`, 'fin-re-fold stretch')); back.hidden = true; page.append(front, back); root.append(page, say); app.ui.append(root);
    const W = page.clientWidth || 900, H = W / SHEET_RATIO; if (this.mine.length) this.draw(front, W, H); this.write(back, W, H, root, say);
    return new Promise((done) => {
      let turning = 0, over = false; const show = (b: boolean): void => { this.back = b; front.hidden = b; back.hidden = !b; };
      const tween = (s: number, f: (k: number) => void): Promise<void> => (calm() ? (f(1), Promise.resolve()) : app.script.tween(s, f, ease.inOut));
      /** Round its upright middle, one slow sheet of paper. */
      const turn = async (to: boolean, s = 1.1): Promise<void> => {
        if (over || turning || to === this.back) return; turning++; this.touch(root, say, null); audio.sfx('turnover'); const a = to ? 1 : -1;
        await tween(s, (k) => { if (over) return; if (k >= 0.5 && this.back !== to) show(to); page.style.transform = `rotateY(${(k < 0.5 ? k : k - 1) * 180 * a}deg)`; }); page.style.transform = ''; turning--;
      };
      const end = (): void => { if (over) return; over = this.gone = true; off(); this.touch(root, say, null); say.classList.remove('on'); audio.cue(null); free(); root.classList.remove('on'); if (o.from && !calm()) { page.style.transition = 'transform .6s cubic-bezier(.5,0,.7,.4)'; page.style.transform = lying(); } app.script.after(0.85, () => root.remove()); app.script.after(0.45, done); };
      const lying = (): string => { const b = page.parentElement!.getBoundingClientRect(), r = { x: b.left + page.offsetLeft + page.offsetWidth / 2, y: b.top + page.offsetTop + page.offsetHeight / 2 }, f = o.from!; return `translate(${Math.round(f.x - r.x)}px,${Math.round(f.y - r.y)}px) rotateX(62deg) scale(${(f.w / Math.max(1, page.offsetWidth)).toFixed(3)})`; };
      page.addEventListener('click', (e) => { e.stopPropagation(); if ((e.target as HTMLElement).closest?.('button.fin-tok')) return; void turn(!this.back); }); root.addEventListener('click', () => { if (!turning && ready) end(); });
      // a mouse that only happens to lie there says nothing: she wants to read first
      let x0 = NaN, y0 = 0, awake = false; root.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || turning || !this.back) { x0 = NaN; awake = false; return; } if (!awake) { if (Number.isNaN(x0)) { x0 = e.clientX; y0 = e.clientY; return; } if (Math.hypot(e.clientX - x0, e.clientY - y0) < 8) return; awake = true; } const t = (e.target as Element).closest?.('button.fin-tok'); if (t) this.over.get(t)?.(); });
      const off = onKeys((e) => { if (e.code === 'Escape') { end(); return true; } return !(e.code === 'Tab' || e.code === 'Enter' || e.code === 'Space'); }); ctx.own({ dispose: () => { over = true; off(); free(); root.remove(); } });
      let ready = false; void (async () => {
        audio.cue('reply', { by: VOICE[this.reply.from], delay: (calm() ? 0.6 : 2.1) + (this.mine.length ? 1.3 : 0) + 0.6 }); // asked for early, it begins when her eyes have reached the back
        if (o.from && !calm()) { page.style.transform = lying(); void page.offsetWidth; page.style.transition = 'transform .95s cubic-bezier(.25,.7,.25,1)'; } app.script.after(0.03, () => { root.classList.add('on'); page.style.transform = ''; });
        await ctx.wait(calm() ? 0.6 : 1.0); ready = true; page.style.transition = ''; if (this.mine.length) await ctx.wait(1.3); if (over) return; // her own writing, for a moment
        await turn(true); if (over) return; if (!this.back) show(true); o.read?.(); await ctx.wait(3.2); if (over || this.shown >= 0) return; say.textContent = str('post.touch'); say.classList.add('on', 'hint');
      })();
    });
  }

  /** What she wrote herself. */
  private draw(host: HTMLElement, W: number, H: number): void {
    const c = el('canvas', 'mine'), k = Math.min(3, Math.max(1, devicePixelRatio || 1)); c.width = Math.round(W * k); c.height = Math.round(H * k);
    const paint = (): void => { const g = c.getContext('2d', { willReadFrequently: true })!; g.clearRect(0, 0, c.width, c.height); drawNote(g, this.mine, c.width * 0.016, c.width * 0.012, c.width * 0.968, { weight: 0.013 }); }; paint(); keep(c, paint); host.append(c);
  }
  /** The answer, in columns from right to left, as large as the sheet allows. */
  private write(host: HTMLElement, W: number, H: number, root: HTMLElement, say: HTMLElement): void {
    const { reply } = this, cols: { toks: { tok: Tok; line: number; y: number }[]; tall: number; start: boolean }[] = []; const len = (t: string): number => [...t].reduce((a, c) => a + tall(c), 0), GAP = reply.gaps ? 0.26 : 0, dot = (t: string): boolean => /^[、。！？…]/.test(t);
    reply.lines.forEach((l, line) => { let c = { toks: [] as { tok: Tok; line: number; y: number }[], tall: 0, start: true }; cols.push(c); for (const tok of l.words) { if (tok.text === '|') { c = { toks: [], tall: 0, start: false }; cols.push(c); continue; } if (c.toks.length && !dot(tok.text)) c.tall += GAP; c.toks.push({ tok, line, y: c.tall }); c.tall += len(tok.text); } if (!c.start) c.tall += 0.55; });
    const big = reply.from === 'stone', head = reply.word, most = Math.max(...cols.map((c) => c.tall)), STEP = 1.02, COL = 1.5, NEW = 0.45, breaks = cols.filter((c, i) => i > 0 && c.start).length;
    // the size of one sign: the longest column fills the height; all columns, her word and the seal fill the width
    const wide = (cols.length - 1) * COL + breaks * NEW + 1, headS = head ? Math.min((H * 0.78) / len(head) / STEP, H * (big ? 0.22 : 0.27)) : 0, room = W * 0.92 - headS * 1.55 - W * 0.115, S = Math.min((H * 0.84) / (most * STEP), room / wide, H * (big ? 0.76 : 0.155));
    const sealS = Math.max(Math.min(S * 1.5, W * 0.085), W * 0.055), total = wide * S + headS * 1.55 + sealS * 1.35, right = (W + total) / 2, top = ((H - most * S * STEP) / 2) * 0.92;
    if (head) this.word(host, { text: head, is: head, hers: true }, -1, right - headS / 2, ((H - len(head) * headS * STEP) / 2) * 0.86, headS, root, say, 5);
    let x = right - headS * 1.55 - S / 2, seed = 11;
    cols.forEach((c, i) => { if (i) x -= S * (COL + (c.start ? NEW : 0)); for (const t of c.toks) this.word(host, t.tok, t.line, x, top + (t.y + (c.start ? 0 : 0.55)) * S * STEP, S, root, say, seed += 7); });
    // a seal instead of a name, at the foot of the sheet, left of the last column
    const n = [...reply.name], two = n.length > 3, rows = two ? 2 : n.length, q = (sealS * 0.84) / Math.max(rows, two ? 2 : 1), m = el('div', 'fin-re-seal', svg('0 0 100 100', `<path d="${sealPath(9, 9, 1.7)}" fill="var(--shu)"/>`)), box = el('span'); m.style.cssText = `left:${right - total}px;top:${H * 0.92 - sealS}px;width:${sealS}px;height:${sealS}px`; box.style.gridTemplateRows = `repeat(${rows},auto)`;
    for (const ch of n) box.append(inkGlyph(ch, q, { color: '#fff4e0', weight: 1.4, hairs: false })); m.append(box); host.append(m);
  }
  private word(host: HTMLElement, tok: Tok, line: number, x: number, y: number, S: number, root: HTMLElement, say: HTMLElement, seed: number): void {
    const signs = [...tok.text], g = meaning(tok), n = signs.reduce((a, c) => a + tall(c), 0), b = el(g ? 'button' : 'span', 'fin-tok'); b.lang = 'ja'; b.style.cssText = `left:${x - S * 0.74}px;top:${y}px;width:${S * 1.48}px;height:${n * S * 1.02}px${g ? '' : ';pointer-events:none'}`; let q = 0;
    signs.forEach((ch, i) => { const v = verticalForm(ch), dot = '、。'.includes(ch), little = v === 'small', s = S * (dot ? 0.94 : little ? 0.72 : 1), c = inkGlyph(ch, s, { color: tok.hers ? HERS : INK, weight: 1.12, thirst: 0.2, seed: seed + i }); c.style.left = `${S * 0.74 - s / 2 + (dot ? S * 0.60 : little ? S * 0.12 : 0)}px`; c.style.top = `${q * S * 1.02 - (dot ? S * 0.62 : little ? S * 0.10 : 0)}px`; c.style.rotate = v === 'bar' ? '90deg' : ''; b.append(c); q += tall(ch); });
    if (g) { b.setAttribute('aria-label', `${tok.text}, ${g.meaning}`); const on = (): void => this.touch(root, say, { tok, line, at: b }); b.addEventListener('click', (e) => { e.stopPropagation(); on(); }); this.over.set(b, on); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) on(); }); }
    host.append(b);
  }
  private lit: HTMLElement | null = null; private readonly taken = new Boxes();
  /** One word: how it sounds, what it means. Under the sheet the whole sentence. */
  private touch(root: HTMLElement, say: HTMLElement, w: { tok: Tok; line: number; at: HTMLElement } | null): void {
    if (this.lit === (w?.at ?? null)) return; this.lit?.classList.remove('on'); this.lit = w?.at ?? null; if (this.card) { const e = this.card; this.card = null; e.classList.remove('on'); this.ctx.app.script.after(0.2, () => e.remove()); } if (!w || this.gone) return;
    const g = meaning(w.tok); if (!g) return; w.at.classList.add('on'); audio.touch('paper', 0, 0.5); /* the next note of the letter's tune */
    const e = (this.card = el('div', 'fin fin-card')), r = el('div'), u = document.createElement('ruby'); u.lang = 'ja'; u.textContent = g.kana || w.tok.text; r.append(u); e.append(r); if (g.romaji) e.append(el('b', '', g.romaji)); e.append(el('i', '', g.meaning)); root.append(e);
    // The rule for all paper (ui/room.ts): beside the word, above or below its column, and on no other word; where there is no room at all, rather on one she has read than on the next.
    const a = w.at.getBoundingClientRect(), o = root.getBoundingClientRect(), W = e.offsetWidth, H = e.offsetHeight, x = a.left - o.left, y = a.top - o.top, b = this.taken; b.n = 0; let read = true;
    for (const t of root.querySelectorAll<HTMLElement>('.fin-tok')) { const r = t.getBoundingClientRect(); if (t === w.at) read = false; if (r.width) b.add(r.left - o.left + r.width * 0.12, r.top - o.top, r.right - o.left - r.width * 0.12, r.bottom - o.top, read ? 1 : 3); }
    begin(b, W, H, 5, 6, 6, o.width - 6, o.height - 6); const mid = y + (a.height - H) / 2; spot(0, x + a.width + 8, mid, RIGHT, 0); spot(1, x + (a.width - W) / 2, y - H - 8, UP, 0); spot(2, x + (a.width - W) / 2, y + a.height + 8, DOWN, 10); spot(3, x - W - 8, mid, LEFT, 20);
    e.style.left = `${Math.round(found.x)}px`; e.style.top = `${Math.round(found.y)}px`; this.ctx.app.script.after(0.02, () => e.classList.add('on'));
    if (w.line >= 0 && (w.line !== this.shown || say.classList.contains('hint'))) { this.shown = w.line; say.classList.remove('hint'); say.textContent = this.reply.lines[w.line].english; say.classList.add('on'); } else if (w.line < 0 && this.shown < 0) this.shown = 0;
  }
}
