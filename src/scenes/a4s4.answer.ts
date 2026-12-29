/**
 * She writes back. docs/STORY.md, "The page after the credits": a blank sheet, the brush, and every word she found on the mountain.
 *
 *   const a = new AnswerSheet(ctx, words);  const strokes = await a.open();      // null: not tonight
 *
 * The words are her palette: touch one and it lies under the brush, faint, in columns from right to left, to be traced or not. Whatever she writes or
 * draws is right, in any language. "Keep a copy" gives her the picture.
 */
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { str } from '../game/strings';
import { verticalForm } from '../lang/kana';
import { onKeys } from '../ui/desk';
import { handOut } from '../ui/copy';
import { button, el, svg } from '../ui/dom';
import { inkGlyph } from '../ui/brush';
import { BrushPad, drawNote } from '../ui/pad';
import { SHEET_RATIO } from './a4s4.state';
import type { HerWord } from './a4s4.words';

const CSS = `
.fin-ans{position:absolute;inset:0;z-index:30;pointer-events:auto;display:grid;grid-template:1fr auto/minmax(0,1fr) auto;gap:1rem 1.6rem;align-items:center;padding:clamp(1rem,4dvh,3rem) clamp(1rem,3vw,3.4rem) 1.2rem;background:radial-gradient(120% 100% at 42% 46%,rgb(14 16 38/.30),rgb(9 11 28/.80));opacity:0;transition:opacity .7s;color:var(--sumi)}
.fin-ans.on{opacity:1}
.fin-paper{position:relative;justify-self:center;width:min(100%,calc((100dvh - 11rem)*${SHEET_RATIO}));aspect-ratio:${SHEET_RATIO};transform:translateY(1.4rem) rotate(-.6deg);transition:transform .8s cubic-bezier(.2,.8,.2,1)} .on .fin-paper{transform:rotate(-.4deg)}
.fin-paper .pad,.fin-guide{position:absolute;inset:2.5% 1.6%;width:auto;height:auto;aspect-ratio:auto!important} .fin-guide{pointer-events:none;overflow:hidden} .fin-guide canvas{position:absolute;opacity:0;transition:opacity .6s} .fin-guide canvas.on{opacity:.30}
.fin-words{align-self:stretch;width:clamp(9rem,19vw,17rem);max-height:calc(100dvh - 9rem);overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgb(253 244 226/.4) transparent;display:flex;flex-wrap:wrap;align-content:flex-start;justify-content:center;gap:.42rem .38rem;padding:.4rem .2rem 2rem;-webkit-mask:linear-gradient(#000 88%,transparent);mask:linear-gradient(#000 88%,transparent)}
.fin-leaf{font-family:var(--ja);font-weight:600;font-size:clamp(1.05rem,1.35vw,1.5rem)!important;line-height:1!important;min-width:2.75rem;min-height:2.75rem;padding:.5rem .62rem!important;color:#3a2a24!important;background:#f6e7bf!important;border-radius:62% 14% 62% 14%/60% 16% 60% 16%!important;transition:transform .2s,background .2s} .fin-leaf:nth-child(3n){border-radius:14% 62% 14% 62%/16% 60% 16% 60%!important;rotate:2deg} .fin-leaf:nth-child(4n+1){rotate:-3deg} .fin-leaf:hover,.fin-leaf:focus-visible{background:#ffd98f!important;transform:translateY(-.14rem) scale(1.07)}
.fin-say{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.2rem 1.4rem;align-items:center;justify-content:center;color:#fdf4e2;text-shadow:0 0 .8rem rgb(8 10 28/.9)} .fin-say .it{flex-basis:100%;text-align:center;font-size:var(--t2);opacity:.86} .fin-say .btn{color:#fdf4e2!important} .fin-say .btn.first{font-size:calc(1.9rem*var(--ts))!important}
.fin-back svg{width:2rem;height:2rem;display:block} .fin-back path{fill:none;stroke:#fdf4e2;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
@media (max-width:820px),(orientation:portrait){.fin-ans{grid-template:auto minmax(0,1fr) auto/1fr;align-items:start} .fin-paper{width:100%} .fin-words{width:100%;max-height:none;height:100%}}
`;
/** What an answer is made of lies on top; the rest follows in the order in which she found it. */
const REPLY = ['大好き', '手紙', 'あなた', 'が', 'です', 'も', 'を', 'は', 'ね', '読みました', 'よみました', 'いっしょに', 'いきましょう', 'コーヒー', 'のみましょう', '書く', '好き', '月', 'きれい', '言葉', 'メリー', 'クリスマス'];
const first = (t: string): number => { const i = REPLY.indexOf(t); return i < 0 ? REPLY.length : i; };
let styled = false;

export class AnswerSheet {
  strokes: number[][] = [];
  /** The words she has laid under her brush, in her order. */ readonly said: string[] = [];
  constructor(private readonly ctx: SceneCtx, private readonly words: readonly HerWord[]) { if (!styled && typeof document !== 'undefined' && document.head) { styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); } }

  /** Resolves with what she wrote, or null. */
  open(): Promise<number[][] | null> {
    const { ctx } = this, app = ctx.app, root = el('div', 'fin-ans'), paper = el('div', 'fin-paper paper l', el('i', 'shade')), guide = el('div', 'fin-guide'), palette = el('div', 'fin-words'), row = el('div', 'fin-say'), hint = el('span', 'it', str('fin.trace'));
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', str('after.1')); const free = app.input.lock('ui'); let t = 0, down: HTMLButtonElement, keep: HTMLButtonElement, back: HTMLButtonElement;
    paper.append(guide); const pad = new BrushPad(paper, { ratio: SHEET_RATIO, strokes: this.strokes, weight: 0.013, change: (s) => { this.strokes = s.map((x) => [...x]); down.disabled = !s.length; keep.disabled = !s.length; back.disabled = !s.length; hint.style.opacity = '0'; }, speed: (v) => { audio.brush(Math.min(1, v), 0); if (v > 0 && ctx.app.time - t > 0.5) audio.sfx('brushdown', { gain: 0.5 }); t = ctx.app.time; } });
    // the words, one leaf each
    let col = 0, line = 0; const lay = (text: string): void => {
      const box = guide.getBoundingClientRect(), S = box.height / 6.15, n = [...text].length; if (line > 0 && line + n > 6) { col++; line = 0; } if ((col + 1) * S * 1.16 > box.width) { col = 0; for (const c of [...guide.children]) c.remove(); }
      for (const ch of text) { const c = inkGlyph(ch, S, { color: '#6f7fb0', thirst: 0.1 }); c.style.left = `${box.width - S * 0.25 - (col + 1) * S * 1.16}px`; c.style.top = `${S * 0.08 + line * S * 0.99}px`; const v = verticalForm(ch); if (v === 'bar') c.style.rotate = '90deg'; else if (v === 'small') c.style.translate = `${S * 0.13}px ${S * -0.1}px`; /* upright columns: ー stands up, ょ and っ sit at the upper right */ guide.append(c); void c.offsetWidth; c.classList.add('on'); line++; }
    };
    for (const w of [...this.words].sort((p, q) => first(p.text) - first(q.text))) { const b = button('fin-leaf', w.meaning ? `${w.text}, ${w.meaning}` : w.text, () => { audio.sfx('leaf', { gain: 0.6 }); this.said.push(w.text); lay(w.text); }, w.text); b.lang = 'ja'; if (w.meaning) b.title = w.meaning; palette.append(b); }
    return new Promise((done) => {
      let over = false; const end = (r: number[][] | null): void => { if (over) return; over = true; off(); free(); audio.brush(0); root.classList.remove('on'); app.script.after(0.75, () => root.remove()); done(r); };
      down = button('btn first', str('fin.down'), () => { audio.sfx('brushup'); end(this.strokes); }, str('fin.down')); down.dataset.k = 'option:down'; keep = button('btn', str('after.keep'), () => this.keep(), str('after.keep')); keep.dataset.k = 'option:keep';
      const later = button('btn', str('after.later'), () => end(null), str('after.later')); later.dataset.k = 'option:later'; back = button('btn fin-back', str('gp.undo'), () => { pad.undo(); audio.sfx('page', { gain: 0.3 }); }, svg('0 0 32 32', '<path d="M12 7L5 14l7 7M6 14h12a8 8 0 0 1 0 16h-3"/>')); back.dataset.k = 'option:undo';
      down.disabled = keep.disabled = back.disabled = !this.strokes.length; row.append(hint, back, keep, down, later); root.append(paper, palette, row); app.ui.append(root);
      const off = onKeys((e) => { if (e.code === 'Escape') { end(null); return true; } if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { pad.undo(); return true; } return !(e.code === 'Tab' || e.code === 'Enter' || e.code === 'Space' || e.code.startsWith('Arrow')); });
      ctx.own({ dispose: () => { off(); free(); root.remove(); } }); app.script.after(0.03, () => root.classList.add('on')); audio.sfx('page');
    });
  }
  /** Her sheet as a picture, on her own machine. Nothing is sent anywhere. */
  private keep(): void {
    const c = document.createElement('canvas'), W = 2050; c.width = W; c.height = Math.round(W / SHEET_RATIO); const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, c.width, c.height); drawNote(g, this.strokes, W * 0.016, W * 0.012, W * 0.968, { weight: 0.013 });
    c.toBlob((b) => { if (b) void handOut('answer.png', b); }, 'image/png');
  }
}
