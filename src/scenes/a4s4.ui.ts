/**
 * The few words that lie over the picture in the last chapter. The interface (src/ui) draws them when it can; until then the plain ones here stand in.
 * English lines come from src/game/strings.ts, Japanese from src/lang. Nothing here ever blocks the picture.
 */
import type { SceneCtx } from '../core/scene';
import { game } from '../game';
import type { UiPort } from '../game/ports';
import { settings } from '../ui/settings';
import type { Word } from './a4s4.layout';

export interface ReadCard { readonly at: { x: number; y: number }; readonly base: string; readonly ruby?: ReadonlyArray<readonly [string, string]>; readonly kana: string; readonly romaji: string; readonly meaning: string; readonly giver?: string }
interface Extra { caption?(t: string | readonly [string, string] | null): void; readCard?(c: ReadCard | null): void }
const port = (): UiPort & Extra => game.ui as UiPort & Extra;

const CSS = `
.fin-touch{cursor:pointer!important}
.fin{position:absolute;pointer-events:none;font-family:var(--print,Georgia,serif);color:#f6ecd6;opacity:0;transition:opacity .7s;z-index:4}
.fin.on{opacity:1}
.fin-cap{left:0;right:0;bottom:2.1vh;text-align:center;font-size:clamp(15px,2.75vh,46px);line-height:1.25;text-shadow:0 0 .5em rgba(8,12,34,.95),0 0 1.4em rgba(8,12,34,.9),0 .06em .1em rgba(8,12,34,.9);padding:0 6vw}
.fin-card{transform:translate(0,-50%);background:#f4ecd8;color:#2a2329;padding:.5em .85em .55em;border-radius:.35em;font-size:clamp(13px,2vh,32px);line-height:1.2;text-align:center;box-shadow:0 .3em 1.1em rgba(6,8,24,.5);transition:opacity .18s;white-space:nowrap}
.fin-card ruby{font-family:var(--ja,'Klee',serif);font-size:1.7em;font-weight:600;line-height:1.5}.fin-card rt{font-size:.42em;color:#a4432c}
.fin-card b{display:block;font-weight:400;font-style:italic;color:#77543c}.fin-card i{display:block;font-style:normal}.fin-card u{display:block;text-decoration:none;font-size:.78em;color:#8d8379}
`;
let styled = false;
function sheet(): void { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head?.append(s); }

export class Overlay {
  private cap: HTMLElement | null = null; private card_: HTMLElement | null = null; private stop: (() => void) | null = null; private shown = '';
  constructor(readonly ctx: SceneCtx) { sheet(); ctx.own({ dispose: () => { this.caption(null); this.card(null); } }); }
  private box(cls: string): HTMLElement { const e = document.createElement('div'); e.className = `fin ${cls}`; this.ctx.app.ui.append(e); return e; }
  private drop(e: HTMLElement): void { e.classList.remove('on'); this.ctx.app.script.after(0.8, () => e.remove()); }
  /** The English of a line, at the lower edge. It stays until something else takes its place. Two texts: both are true, one after the other. */
  caption(t: string | readonly [string, string] | null): void {
    const key = t === null ? '' : typeof t === 'string' ? t : t.join('|'); if (key === this.shown) return; this.shown = key;
    const p = port(); if (p.caption) { p.caption(t); return; }
    this.stop?.(); this.stop = null; if (this.cap) { this.drop(this.cap); this.cap = null; } if (t === null) return;
    const show = (s: string): void => { if (this.cap) this.drop(this.cap); const e = (this.cap = this.box('fin-cap')); e.textContent = s; this.ctx.app.script.after(0.03, () => e.classList.add('on')); };
    if (typeof t === 'string') { show(t); return; }
    let i = 0; show(t[0]); this.stop = this.ctx.app.script.every(3.2, () => { i = 1 - i; show(t[i]); });
  }
  get captionText(): string { return this.shown; }
  /** One word of the page: how it sounds, what it says here, who gave it to her. */
  card(c: ReadCard | null): void {
    const p = port(); if (p.readCard) { p.readCard(c); return; }
    if (this.card_) { const e = this.card_; this.card_ = null; e.classList.remove('on'); this.ctx.app.script.after(0.25, () => e.remove()); }
    if (!c) return;
    const e = (this.card_ = this.box('fin-card')); e.style.left = `${Math.round(c.at.x)}px`; e.style.top = `${Math.round(c.at.y)}px`;
    const r = document.createElement('div'); let rest = c.base;
    for (const [b, k] of c.ruby ?? []) { const i = rest.indexOf(b); if (i > 0) r.append(rest.slice(0, i)); const u = document.createElement('ruby'), t = document.createElement('rt'); u.append(b); t.textContent = k; u.append(t); r.append(u); rest = rest.slice(i + b.length); }
    if (rest) { const u = document.createElement('ruby'); u.textContent = rest; r.append(u); }
    const b = document.createElement('b'), m = document.createElement('i'); b.textContent = c.romaji; m.textContent = c.meaning; e.append(r, b, m);
    if (c.giver) { const u = document.createElement('u'); u.textContent = c.giver; e.append(u); }
    this.ctx.app.script.after(0.02, () => e.classList.add('on'));
  }
  narrate(text: string, hold?: number): Promise<void> { return game.ui.narrate(text, hold === undefined ? undefined : { hold }); }
}

/** Less movement: cuts instead of glides, nothing trembles. */
export const calm = (): boolean => { try { return settings.calm; } catch { return false; } };
/** English after each line, or only when she taps for it. */
export const englishOnTap = (): boolean => (settings.get() as { english?: string }).english === 'tap';

/** Who gave her this word (docs/STORY.md §5). */
const FROM: Record<string, string> = {
  yama: 'the small stone', kawa: 'the small stone', ki: 'the small stone', hito: 'the small stone', ookii: 'the small stone', tsuki: 'the night keeper', hayashi: 'the Grove', mori: 'the Grove', naru: 'the garden', fuyu: 'the garden', ima: 'the garden', naka: 'the garden', aru: 'the garden',
  'p.ga': 'Nagi', anata: 'Nagi', 'p.no': 'Nagi', hitotsu: 'Nagi', 'p.wa': 'Nagi', takai: 'Nagi', kirei: 'Nagi', 'p.ne': 'Nagi', kono: 'the frogs', chiisai: 'the frogs', samui: 'the frogs',
  'p.o': 'Kachi', 'p.ni': 'Kachi', desu: 'Kachi', demo: 'Kachi', mata: 'Kachi', dakara: 'Kachi', kimashita: 'Kachi', yoru: 'Kachi', kaku: 'your own brush', yomu: 'the market', koohii: 'Moka', nomimashou: 'Moka', merii: 'the market', kurisumasu: 'the market',
  kotoba: 'the three elders', 'ha.leaf': 'the three elders', tegami: 'the fox', iimasu: 'the three elders', daisuki: 'nobody. You found it yourself',
};
export const giverOf = (w: Word): string => (FROM[w.id] ? `from ${FROM[w.id]}` : '');
