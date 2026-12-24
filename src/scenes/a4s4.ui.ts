/**
 * The few words that lie over the picture in the last chapter. The interface (src/ui) draws them when it can; until then the plain ones here stand in.
 * English lines come from src/game/strings.ts, Japanese from src/lang. Nothing here ever blocks the picture.
 */
import type { SceneCtx } from '../core/scene';
import { game } from '../game';
import type { UiPort } from '../game/ports';
import { settings } from '../ui/settings';
import { str, type StrId } from '../game/strings';
import type { Word } from './a4s4.layout';

export interface ReadCard { readonly at: { x: number; y: number }; readonly base: string; readonly ruby?: ReadonlyArray<readonly [string, string]>; readonly kana: string; readonly romaji: string; readonly meaning: string; readonly giver?: string }
interface Extra { caption?(t: string | readonly [string, string] | null): void; readCard?(c: ReadCard | null): void }
const port = (): UiPort & Extra => game.ui as UiPort & Extra;

/** An open hand, for the moment in which nothing else helps. */
const PALM = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44"><path d="M13 40c-3-4-7-10-9-14-1-3 2-5 5-2l4 4V11c0-4 5-4 5 0V8c0-4 5-4 5 0v2c0-4 5-4 5 0v3c0-4 5-4 5 0v15c0 6-3 9-5 12z" fill="#fff6e4" stroke="#241f26" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 11v10M23 10v11M28 13v9" fill="none" stroke="#241f26" stroke-width="1.8" stroke-linecap="round"/></svg>')}") 20 22, grab`;
const CSS = `
.fin-touch{cursor:var(--cur-pointer,pointer)!important}
.fin-open{cursor:${PALM}!important}
.fin-cred{position:absolute;pointer-events:none;color:#fdf1d6;opacity:0;transform:translateY(.5em);transition:opacity .55s,transform 1.1s;z-index:4;text-align:left;line-height:1.24;text-shadow:0 0 .55em rgb(9 14 40/.9),0 0 1.5em rgb(9 14 40/.7)} .fin-cred.on{opacity:1;transform:none}
.fin-cred-name{display:block;margin:0 0 .28em -.1em;filter:drop-shadow(0 0 .35em rgb(9 14 40/.8))} .fin-cred-name .ink-word{display:flex;gap:.02em} .fin-cred-text{font-size:1em;text-wrap:balance} .fin-cred.big .fin-cred-text{font-size:1.5em;margin-top:1.4em}
.fin{position:absolute;pointer-events:none;font-family:var(--print,Georgia,serif);color:#f6ecd6;opacity:0;transition:opacity .7s;z-index:4}
.fin.on{opacity:1}
.fin-cap{left:0;right:0;bottom:2.1vh;text-align:center;font-size:clamp(15px,2.75vh,46px);line-height:1.25;text-shadow:0 0 .5em rgba(8,12,34,.95),0 0 1.4em rgba(8,12,34,.9),0 .06em .1em rgba(8,12,34,.9);padding:0 6vw}
.fin-card{transform:translate(0,-50%);background:#f4ecd8;color:#2a2329;padding:.5em .85em .55em;border-radius:.35em;font-size:clamp(13px,2vh,32px);line-height:1.2;text-align:center;box-shadow:0 .3em 1.1em rgba(6,8,24,.5);transition:opacity .18s;white-space:nowrap}
.fin-trail{z-index:4} .fin-trail .narr-strip{display:flex;gap:1.05em;justify-content:center;transition:opacity .5s} .fin-trail.wait .narr-strip{opacity:0} .fin-w{opacity:0;transform:translateY(.35em);transition:opacity .5s .32s,transform .7s .32s} .fin-w.on{opacity:1;transform:none} .fin-w.stone{color:#9c2a1c} .fin-w.river{color:#2c5a80} .fin-w.lantern{color:#96601a}
.fin-card ruby{font-family:var(--ja,'Klee',serif);font-size:1.7em;font-weight:600;line-height:1.5}.fin-card rt{font-size:.42em;color:#a4432c}
.fin-card b{display:block;font-weight:400;font-style:italic;color:#77543c}.fin-card i{display:block;font-style:normal}.fin-card u{display:block;text-decoration:none;font-size:.78em;color:#8d8379}
`;
let styled = false;
function sheet(): void { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head?.append(s); }

export class Overlay {
  private cap: HTMLElement | null = null; private card_: HTMLElement | null = null; private stop: (() => void) | null = null; private shown = '';
  constructor(readonly ctx: SceneCtx) { sheet(); ctx.own({ dispose: () => { this.caption(null); this.card(null); this.trail_?.remove(); this.trail_ = this.strip = null; } }); }
  private box(cls: string): HTMLElement { const e = document.createElement('div'); e.className = `fin ${cls}`; this.ctx.app.ui.append(e); return e; }
  private drop(e: HTMLElement): void { e.classList.remove('on'); this.ctx.app.script.after(0.8, () => e.remove()); }
  /** The English of a line, at the lower edge. It stays until something else takes its place. Two texts: both are true, one after the other. */
  caption(t: string | readonly [string, string] | null): void {
    const key = t === null ? '' : typeof t === 'string' ? t : t.join('|'); if (key === this.shown) return; this.shown = key; if (t !== null) this.scatter();
    const p = port(); if (p.caption) { p.caption(t); return; }
    this.stop?.(); this.stop = null; if (this.cap) { this.drop(this.cap); this.cap = null; } if (t === null) return;
    const show = (s: string): void => { if (this.cap) this.drop(this.cap); const e = (this.cap = this.box('fin-cap')); e.textContent = s; this.ctx.app.script.after(0.03, () => e.classList.add('on')); };
    if (typeof t === 'string') { show(t); return; }
    let i = 0; show(t[0]); this.stop = this.ctx.app.script.every(3.2, () => { i = 1 - i; show(t[i]); });
  }
  get captionText(): string { return this.shown; }
  // ── what she has understood so far, word by word, in the inks of the people who gave her the words. The sentence that takes its place is no news to her then
  private trail_: HTMLElement | null = null; private strip: HTMLElement | null = null; private telling = 0;
  gather(meaning: string, giver: string, at_once = false): void {
    if (!this.trail_ || !this.strip) {
      const t = (this.trail_ = document.createElement('div')), s = (this.strip = document.createElement('div')), i = document.createElement('i'); t.className = `narr fin-trail${this.telling ? ' wait' : ''}`; s.className = 'narr-strip paper s stay'; i.className = 'shade'; s.append(i); t.append(s); this.ctx.app.ui.append(t);
      this.ctx.app.script.after(0.02, () => s.classList.add('on'));
    }
    const w = document.createElement('span'); w.className = `fin-w ${giver}`; w.textContent = meaning; this.strip.append(w); if (at_once) w.classList.add('on'); else this.ctx.app.script.after(0.03, () => w.classList.add('on'));
  }
  /** The strip goes: the sentence comes, or she has gone on. */
  scatter(): void { const t = this.trail_; if (!t) return; this.trail_ = null; this.strip?.classList.remove('on'); this.strip = null; this.ctx.app.script.after(0.7, () => t.remove()); }
  get gathered(): string { return this.strip ? [...this.strip.children].map((x) => x.textContent ?? '').filter(Boolean).join(' ') : ''; }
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
  /** (the strip of gathered words has the same place: it waits until the voice has finished) */
  narrate(text: string, hold?: number): Promise<void> { this.telling++; this.trail_?.classList.add('wait'); return game.ui.narrate(text, hold === undefined ? undefined : { hold }).finally(() => { if (--this.telling === 0) this.trail_?.classList.remove('wait'); }); }
}

/** Less movement: cuts instead of glides, nothing trembles. */
export const calm = (): boolean => { try { return settings.calm; } catch { return false; } };
/** English after each line, or only when she taps for it. */
export const englishOnTap = (): boolean => (settings.get() as { english?: string }).english === 'tap';

/** Who gave her this word (docs/STORY.md §5). The words for it are in docs/acts/act4.md §4.10. */
const FROM: Record<string, StrId> = {
  yama: 'from.stone', kawa: 'from.stone', ki: 'from.stone', hito: 'from.stone', ookii: 'from.stone', tsuki: 'from.night', hayashi: 'from.grove', mori: 'from.grove', naru: 'from.garden', fuyu: 'from.garden', ima: 'from.garden', naka: 'from.garden', aru: 'from.garden',
  'p.ga': 'from.nagi', anata: 'from.nagi', 'p.no': 'from.nagi', hitotsu: 'from.nagi', 'p.wa': 'from.nagi', takai: 'from.nagi', kirei: 'from.nagi', 'p.ne': 'from.nagi', kono: 'from.frogs', chiisai: 'from.frogs', samui: 'from.frogs',
  'p.o': 'from.kachi', 'p.ni': 'from.kachi', desu: 'from.kachi', demo: 'from.kachi', mata: 'from.kachi', dakara: 'from.kachi', kimashita: 'from.kachi', yoru: 'from.kachi', kaku: 'from.brush', yomu: 'from.market', koohii: 'from.moka', nomimashou: 'from.moka', merii: 'from.market', kurisumasu: 'from.market',
  kotoba: 'from.elders', 'ha.leaf': 'from.elders', tegami: 'from.fox', iimasu: 'from.elders', daisuki: 'from.nobody',
};
export const giverOf = (w: Word): string => (FROM[w.id] ? str(FROM[w.id]) : '');
