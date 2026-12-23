/**
 * A plain stand-in for the interface: unstyled buttons with the right data-k names. Lets the puzzles be played and tested until src/ui is attached,
 * and with #devui afterwards. Never seen by a player.
 */
import type { App } from '../core/app';
import { shownText } from '../core/blind';
import { gloss, type Anchor, type Card, type ChooseAsk, type FanAnswer, type FanAsk, type GamePort, type HoverCard, type LeafView, type Nudge, type Said, type SayLine, type ReadCard, type SpellAnswer, type SpellAsk, type Strip, type UiPort, type WordLabel, type BookWord } from './ports';
import { toRomaji } from '../lang';

const el = (tag: string, css: string, text = '', k = ''): HTMLElement => { const e = document.createElement(tag); e.style.cssText = css; e.textContent = text; if (k) e.dataset.k = k; return e; };
const BOX = 'position:absolute;font:16px sans-serif;background:#fffdf6ee;border:1px solid #333;color:#222;padding:4px 8px;pointer-events:none;white-space:pre;';
const BTN = 'font:26px serif;min-width:44px;height:48px;margin:2px;pointer-events:auto;cursor:pointer;';

export class DevUi implements UiPort {
  private readonly root = el('div', 'position:absolute;inset:0;pointer-events:none;overflow:hidden');
  private readonly line = el('div', BOX + 'left:50%;bottom:92px;transform:translateX(-50%);display:none');
  private readonly nud = el('div', BOX + 'right:12px;top:12px;display:none');
  private readonly card_ = el('div', BOX + 'display:none');
  private readonly tray = el('div', 'position:absolute;left:12px;bottom:12px;pointer-events:auto');
  private fan: { el: HTMLElement; at?: Anchor; done: (a: null) => void } | null = null;
  private pins: { el: HTMLElement; at: Anchor }[] = [];
  private strip_ = el('div', BOX + 'left:50%;bottom:140px;transform:translateX(-50%);display:none;pointer-events:auto');
  constructor(private readonly app: App, private readonly game: GamePort) {
    this.root.append(this.line, this.nud, this.card_, this.tray, this.strip_); app.ui.append(this.root);
    const out = { x: 0, y: 0 };
    app.late.push(() => { for (const p of this.pins) { const a = p.at, [x, y, z] = 'pos' in a ? [a.pos.x, a.pos.y + (a.lift ?? 0), a.pos.z] : a; app.cam.project(x, y, z, out); const t = `translate(${Math.round(out.x)}px,${Math.round(out.y)}px) translate(-50%,-120%)`; if (p.el.dataset.t !== t) { p.el.dataset.t = t; p.el.style.transform = t; } } });
    const redraw = () => this.drawTray();
    void import('../core/events').then(({ bus }) => { bus.on('book:changed', redraw); bus.on('hand:changed', redraw); });
  }
  private drawTray(): void {
    this.tray.replaceChildren();
    for (const l of this.game.leaves()) { const b = el('button', BTN + (this.game.held() === l.id ? 'outline:3px solid red;' : ''), shownText(l.glyph) || l.label || l.id, `bag:${l.id}`); b.title = gloss(this.game.lookup(l.glyph)); b.onclick = () => this.game.hold(this.game.held() === l.id ? null : l.id); this.tray.append(b); }
  }
  private pin(e: HTMLElement, at: Anchor): () => void { const p = { el: e, at }; e.style.left = e.style.top = '0'; this.pins.push(p); this.root.append(e); return () => { this.pins = this.pins.filter((x) => x !== p); e.remove(); }; }
  chooseLeaf(a: FanAsk): Promise<FanAnswer> {
    this.dismiss();
    return new Promise((res) => {
      const box = el('div', BOX + 'pointer-events:auto;white-space:normal;max-width:420px'), off = this.pin(box, a.at ?? [0, 0, 0]);
      const end = (r: FanAnswer) => { if (this.fan?.el !== box) return; this.fan = null; off(); res(r); };
      this.fan = { el: box, done: () => end(null) };
      for (const l of a.leaves) { const b = el('button', BTN + (l.on ? 'opacity:.55;' : ''), shownText(l.glyph) || l.label || l.id, `leaf:${l.id}`); b.title = gloss(this.game.lookup(l.glyph)); b.onclick = () => end({ leaf: l.id }); box.append(b); }
      if (a.current) { const b = el('button', BTN + 'font-size:16px', 'take back', 'back'); b.onclick = () => end({ takeBack: true }); box.append(b); }
      const x = el('button', BTN + 'font-size:16px', '×', 'close'); x.onclick = () => end(null); box.append(x);
    });
  }
  spell(a: SpellAsk): Promise<SpellAnswer | null> {
    this.dismiss();
    return new Promise((res) => {
      const box = el('div', BOX + 'pointer-events:auto;white-space:normal;max-width:460px'), off = this.pin(box, a.at ?? [0, 0, 0]), t = el('div', 'font:30px serif;min-height:36px'); let s = '';
      const end = (r: string | null) => { if (this.fan?.el !== box) return; this.fan = null; off(); res(r ? { text: r, leaf: null } : null); }, put = (x: string) => { s = x; t.textContent = shownText(s); a.changed(s, null); };
      this.fan = { el: box, done: () => end(null) }; box.append(t);
      for (const g of a.signs) { const b = el('button', BTN, shownText(g.glyph), `spell:${g.glyph}`); b.onclick = () => { if ([...s].length < a.max) put(s + g.glyph); }; box.append(b); }
      const go = el('button', BTN + 'font-size:16px', 'let go', 'spell:go'); go.onclick = () => end(s || null); box.append(go);
    });
  }
  choose(a: ChooseAsk): Promise<string | null> {
    this.dismiss();
    return new Promise((res) => {
      const box = el('div', BOX + 'pointer-events:auto', a.text ?? ''), off = this.pin(box, a.at ?? [0, 1, 0]), end = (r: string | null) => { if (this.fan?.el !== box) return; this.fan = null; off(); res(r); };
      this.fan = { el: box, done: () => end(null) };
      for (const o of a.options) { const b = el('button', BTN + 'font-size:16px', o.text, `option:${o.id}`); b.onclick = () => end(o.id); box.append(b); }
    });
  }
  dismiss(): void { this.fan?.done(null); }
  say(at: Anchor, l: SayLine): Said {
    const box = el('div', BOX + 'pointer-events:auto;cursor:pointer', '', 'say'), off = this.pin(box, at), heard = l.romaji ?? toRomaji(l.text), n = Math.max(1, heard.replace(/[^aiueo]/g, '').length);
    box.textContent = `${heard}\n${shownText(l.text)}`;
    let close = () => { /* set below */ };
    const done = new Promise<void>((r) => { let open = true; close = () => { if (!open) return; open = false; off(); r(); }; });
    box.onclick = () => close();
    void (async () => { for (let i = 0; i < n; i++) { l.onBeat?.(i); await this.app.script.wait(0.16); } if (l.hold !== 'click') { await this.app.script.wait(typeof l.hold === 'number' ? l.hold : 1 + n * 0.12); close(); } })();
    return { done, close };
  }
  private lineN = 0;
  async narrate(text: string, o: { hold?: number } = {}): Promise<void> { const n = ++this.lineN; this.line.textContent = text; this.line.style.display = 'block'; await this.app.script.wait(o.hold ?? 1.4 + text.length * 0.045); if (n === this.lineN) this.line.style.display = 'none'; }
  nudge(n: Nudge | null): void { this.nud.style.display = n ? 'block' : 'none'; if (n) this.nud.textContent = `[${n.draw ?? ''}] ${n.text}`; }
  private offCard: (() => void) | null = null;
  hover(c: HoverCard | null): void { this.offCard?.(); this.offCard = null; if (!c) return; const box = el('div', BOX, [c.label, ...(c.signs ?? []).map((s) => `${shownText(s.glyph)}  ${gloss(s) || '?'}`)].filter(Boolean).join('\n')); this.offCard = this.pin(box, c.at); }
  label(l: WordLabel): void { const off = this.pin(el('div', BOX + 'font-size:20px', [l.kanji, l.kana, l.meaning].filter(Boolean).map((x) => shownText(x!)).join(' · ')), l.at); void this.app.script.wait(l.seconds ?? 4).then(off); }
  leafGained(_l: LeafView): void { this.drawTray(); }
  wordConfirmed(_w: BookWord): void { this.drawTray(); }
  hint(text: string, step: 1 | 2 | 3): void { void this.narrate(`(${step}) ${text}`); }
  goal(_t: string | null): void { /* nowhere to show it */ }
  strip(s: Strip | null): void {
    this.strip_.replaceChildren(); this.strip_.style.display = s ? 'block' : 'none'; if (!s) return;
    const row = el('div', ''), tray = el('div', '');
    s.parts.forEach((p, i) => { const b = el(p.kind === 'cut' ? 'span' : 'button', 'font:34px serif;margin:4px;' + (p.kind === 'cut' ? '' : 'pointer-events:auto'), shownText(p.text) || '＿', p.kind === 'cut' ? '' : `slot:${i}`); if (p.kind !== 'cut') b.onclick = () => s.slot(i); row.append(b); });
    for (const t of s.tray) { const b = el('button', BTN, shownText(t.glyph), `tile:${t.id}`); b.onclick = () => s.tile(t.id); tray.append(b); }
    this.strip_.append(row, tray);
  }
  readCard(c: ReadCard | null): void { if (c) void this.narrate(`${shownText(c.base)} ${c.kana ?? ''} ${c.meaning} ${c.giver ?? ''}`); }
  caption(t: string | readonly [string, string] | null): void { this.line.style.display = t ? 'block' : 'none'; if (t) this.line.textContent = typeof t === 'string' ? t : t[0]; }
  async card(c: Card): Promise<string | void> {
    const box = el('div', BOX + 'left:50%;top:30%;transform:translate(-50%,-50%);font-size:24px;text-align:center', [shownText(c.sign ?? ''), c.title, c.line].filter(Boolean).join('\n')); this.root.append(box);
    if (c.options?.length) return new Promise((res) => { for (const o of c.options!) { const b = el('button', BTN + 'font-size:16px', o.text, `option:${o.id}`); b.onclick = () => { box.remove(); res(o.id); }; box.append(b); } });
    await this.app.script.wait(2.4); box.remove();
  }
}
