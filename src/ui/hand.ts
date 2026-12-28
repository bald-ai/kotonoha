/**
 * Her hand. THE ROW: what she has found in this place, and what the place can use now, lies visibly at the lower edge of the picture, small and low like cards in a hand, the newest in front.
 * They come up when the pointer is near. A click takes one (it follows the pointer), a drag takes it where it is let go. Every leaf she picks up in the world goes the same way: up, large for a
 * moment, down into the row, so that she sees where it is. Everything else is in the bag behind its button. Two ways to use a leaf, both always work (docs/acts/act1.md §0.2):
 *   leaf first    a click takes a leaf, a click in the world uses it; or she drags it there
 *   thing first   the game asks chooseLeaf(): the row comes up a little; a click or a drag picks. (More to choose from than lies there: the bag has them all.)
 * Dropping one leaf on another lays them together (joining); so does clicking a second one, when the two really make a sign. Otherwise the second one takes the place of the first.
 * Nothing here stops her from walking: a click on the ground closes it.
 *
 *   keys   left / right, Enter, Backspace takes the hanging leaf back, Esc closes or puts the leaf away
 */
import { bus } from '../core/events';
import { store } from '../core/store';
import type { Anchor, ChooseAsk, FanAnswer, FanAsk, GamePort, JoinAnswer, LeafView, SignView, SpellAnswer, SpellAsk } from '../game/ports';
import { str } from '../game/strings';
import { FuseMotion, planFuse } from '../ink/fuse';
import { hasGlyph } from '../ink';
import { beats, CHART_ROWS, kana as kanaOf, KANA, toRomaji } from '../lang';
import { drawSamples, inkGlyph } from './brush';
import { Dangle } from './dangle';
import { thingArt } from './things';
import { onKeys, typing, type Desk } from './desk';
import { asked, button, curly, el, ja, leave, rem, svg, words } from './dom';
import { leafArt } from './leaf';
import { settings } from './settings';
import { leafTint } from './tint';
import type { Pin } from './pins';

const hashOf = (s: string): number => { let h = 7; for (const c of s) h = (h * 31 + (c.codePointAt(0) ?? 0)) % 9973; return h; };

/** What she carries, as she holds it: the sign on its leaf, lamp or tile, and small under it what she knows or thinks. */
export function leafFace(leaf: LeafView, know: SignView | null, size: number): HTMLElement {
  const known = know?.state === 'known', e = el('span', `leaf-face k-${leaf.kind}${known ? ' known' : ''}`), n = [...leaf.glyph].length, seed = hashOf(leaf.id);
  if (leaf.kind === 'thing' || !leaf.glyph) { e.append(thingArt(leaf.pic ?? leaf.id)); if (leaf.label) e.append(el('span', 'leaf-gloss', leaf.label)); if (leaf.isNew) e.append(el('i', 'leaf-new')); return e; }
  const px = size * (n === 1 ? 0.5 : n === 2 ? 0.33 : n === 3 ? 0.25 : n === 4 ? 0.2 : 0.8 / n), pale = known && leaf.kind === 'leaf';
  if (leaf.kind === 'leaf') e.append(leafArt(seed, known ? leafTint(leaf.glyph, leaf.script) : undefined));
  else if (leaf.kind === 'lamp') e.append(svg('0 0 100 114', '<path class="lf-shade" transform="translate(1.6 4.2)" d="M14 30C12 12 88 12 86 30L90 84C88 102 12 102 10 84Z"/><path class="lamp-paper" d="M14 30C12 12 88 12 86 30L90 84C88 102 12 102 10 84Z"/><path class="lamp-ribs" d="M12 44C40 50 62 50 88 44M11 58C40 64 62 64 89 58M10 72C40 78 62 78 90 72"/><path class="lamp-cap" d="M26 17C40 10 62 10 74 17L72 8C60 3 40 3 28 8ZM24 97C40 104 62 104 76 97L73 107C60 112 40 112 27 107Z"/>', 'leaf-art'));
  else e.append(el('i', 'tile-art'));
  const w = el('span', 'leaf-sign'); let i = 0;
  for (const c of leaf.glyph) w.append(inkGlyph(c, px, { seed: (seed % 7) + 1 + i++, color: pale ? '#fffaee' : undefined, thirst: pale ? 0.18 : 0.35 }));
  e.append(w);
  const text = known ? (know?.meaning ?? know?.sound ?? '') : know?.guess ? asked(know.guess) : '';
  if (text) e.append(el('span', `leaf-gloss${known ? '' : ' pencil'}${text.length > 11 && text.length < 16 ? ' tight' : ''}`, curly(text)));
  if (leaf.isNew) e.append(el('i', 'leaf-new'));
  return e;
}

/** What her hands have learned. Saved with the climb. */
const craft = (): { joined: number } => store.section('hand', () => ({ joined: 0 }));

interface Question { close(): void }
/** Leaves that lie open somewhere, and the table above them on which two become one. */
interface Lap { readonly fan: Fan; readonly table: HTMLElement; busy: boolean; close(): void }

export class Hand {
  private question: Question | null = null;
  /** The open bag, if it is open. */
  private bag: Lap | null = null;
  /** The row at the lower edge. It is always there, except in films, on pages, and while the bag is open. */
  private readonly row: Lap;
  /** The game has asked "which leaf?", and the row answers. */
  private asked: ((id: string) => void) | null = null;
  private widen: (() => void) | null = null;
  private readonly inHand = el('div', 'in-hand');
  private aimed = false;
  private follow = false; private px = -999; private py = 0; private lx = -1; private ly = -1;
  constructor(private readonly desk: Desk, private readonly game: GamePort) {
    bus.on('walk:click', () => this.dismiss());
    bus.on('scene:leave', () => this.dismiss());
    bus.on('hand:changed', () => this.showHeld());
    bus.on('book:changed', () => { this.bag?.fan.fill(this.game.leaves()); this.lay(); });
    bus.on('scene:enter', () => this.lay());
    bus.on('hover', (e) => { this.inHand.classList.toggle('lit', e.id !== null); });
    desk.play.append(this.inHand);
    const fan = new Fan(desk, game, [], undefined, true), table = el('div', 'fuse'); fan.root.prepend(table); this.row = { fan, table, busy: false, close: () => {} };
    fan.onPick = (id) => this.take(id); fan.onDrag = (id, x, y) => (id ? this.over(id, x, y) : (this.over('', x, y), false));
    fan.onDrop = (id, x, y, on) => this.letGo(id, x, y, on, this.row);
    let next = 0; desk.stage.late.push((dt) => { if ((next -= dt) <= 0) { next = 0.4; this.lay(); } }); // (what a place can use changes with every step of its story)
    // where the pointer is, is known before a leaf is in the hand: a leaf that the place itself gives her must not start in the corner of the page
    const at = (e: PointerEvent) => { this.px = e.clientX; this.py = e.clientY; }; window.addEventListener('pointerdown', (e) => { at(e); this.drawn = false; this.bag?.fan.at(this.py, this.follow); if (e.pointerType === 'mouse') this.near(); this.hurry(); }, { passive: true, capture: true });
    window.addEventListener('pointermove', (e) => { at(e); this.bag?.fan.at(this.py, this.follow); if (e.pointerType === 'mouse') this.near(); if (!this.follow) return; if (e.pointerType !== 'mouse' && !this.drawn) this.inHand.classList.remove('on'); else this.inHand.classList.add('on'); }, { passive: true });
    // Let go anywhere, also when the leaf she pulled is gone by then: from that moment on nothing is being pulled, and the picture may move again.
    const over = (): void => { setTimeout(() => this.game.drags?.(null), 0); }; for (const e of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(e, over, { passive: true, capture: true });
    // The leaf in her hand has weight, and is drawn a little to what would take it.
    const w = new Dangle(); let held = false; desk.stage.late.push((dt) => {
      if (!this.follow) { held = false; return; } if (!held) { held = true; w.start(); }
      const moved = Math.abs(this.px - this.lx) > 0.4 || Math.abs(this.py - this.ly) > 0.4; if (!moved && !w.busy && !this.aimed) return;
      const aim = settings.calm ? null : this.game.aim?.(this.px, this.py) ?? null; if (!settings.calm) { w.step(dt, this.px, this.py, aim); w.write(this.inHand); } this.aimed = !!aim; this.inHand.classList.toggle('snapped', !!aim?.snapped);
      if (moved) { this.lx = this.px; this.ly = this.py; this.inHand.style.transform = `translate(${this.px.toFixed(0)}px,${this.py.toFixed(0)}px)`; }
    });
    onKeys((e) => { if (e.code !== 'Escape' || !this.game.held()) return false; this.putAway(); return true; });
  }
  get open(): boolean { return this.question !== null; }
  dismiss(): void { this.question?.close(); }
  /** wide: it needs the room at the lower edge, the row and the marks step aside. */
  private ask(q: Question, wide = true): void { this.question?.close(); this.question = q; if (wide) this.desk.asking(true); }

  // ───────────────────────────────────────── the row

  /** What lies in it now: asked again whenever something has changed. */
  private lay(): void { if (this.row.busy) return; const l = this.game.lying?.() ?? [], f = this.row.fan; f.fill(l); f.keep({ has: (id) => this.coming.has(id) || l.some((x) => x.id === id && x.away) || this.back2 === id }); f.lift(this.game.held()); this.desk.row(l.length ? f.tall : 0); }
  /** The game says: look again; and this one has just come back. */
  changed(id?: string): void { this.lay(); if (id && this.shown) this.row.fan.bump(id); }
  /** Where a leaf lies in the row, for one that comes home from the world. */
  lies(id: string): { x: number; y: number; size: number } | null { const l = this.game.lying?.() ?? []; if (!this.shown || this.bag || !l.some((x) => x.id === id)) return null; const f = this.row.fan, p = f.slot(id, l); return { x: p.x, y: p.y, size: f.width * 1.144 }; }
  /** With the marks: gone in films and on pages. */
  show(on: boolean): void { this.row.fan.root.classList.toggle('on', on); this.shown = on; }
  private shown = false;
  /** She has put it away: it is on its way from the pointer into the row. */
  private back2: string | null = null;
  /** The leaves come up when the pointer is near them. */
  private near(): void { const f = this.row.fan; if (!this.asked) f.raise(f.reaches(this.px, this.py)); }
  /** A click on a leaf of the row. */
  private take(id: string): void {
    const g = this.game, held = g.held(); if (this.row.busy) return;
    if (this.asked) { this.asked(id); return; }
    if (held === id) { this.putAway(); return; }
    if (held && g.joins?.([held, id])) { void this.join([held, id], this.row); return; }
    g.hold(id);
  }
  /** A leaf is being dragged over the picture; '' = not any more. */
  private over(id: string, x: number, y: number): boolean | { readonly x: number; readonly y: number; readonly snapped?: boolean } { const g = this.game; g.drags?.(id || null); return g.aim?.(x, y) ?? (x >= 0 && g.over(x, y) !== null); }
  private letGo(id: string, x: number, y: number, on: string | undefined, lap: Lap): boolean {
    const d = this.desk, g = this.game;
    if (on && on !== id) { if (g.canJoin()) void this.join([id, on], lap); else { lap.fan.lean(id, on); d.sfx('flutter', { gain: 0.5 }); } return true; }
    if (this.asked && lap === this.row && !(g.taker?.(x, y))) { this.dismiss(); } // let go over nothing: the question is over, and whatever is there may still answer
    if (g.drop(id, x, y)) { if (!g.played) this.dismiss(); return true; }
    d.sfx('caught', { gain: 0.7 }); return false;
  }

  // ───────────────────────────────────────── picked up in the world

  /** On their way from the world into the row: they lie there when they have landed. */
  private readonly coming = new Map<string, Animation>();
  /** Every leaf she picks up does the same: up, large for a moment, so that she can read it, and down into the visible hand. A click hurries it. */
  async gained(leaf: LeafView, from?: Anchor): Promise<void> {
    const d = this.desk, p = { x: d.stage.width / 2, y: d.stage.height * 0.45 }, r = rem(), S = r * 10.5, W = d.stage.width, H = d.stage.height; if (from) d.pins.where(from, p);
    const face = leafFace({ ...leaf, isNew: false }, this.game.lookup(leaf.glyph), S), fly = el('div', 'flying', face), n = this.coming.size, hx = S / 2, hy = S * 0.57; fly.style.width = `${S}px`; fly.style.height = `${S * 1.14}px`; d.play.append(fly);
    const x1 = Math.max(S * 0.6, Math.min(W - S * 0.6, p.x + (W / 2 - p.x) * 0.3)) + n * r * 2, y1 = Math.max(S * 0.75, Math.min(H * 0.52, p.y - r * 5)), to = this.shown || !this.game.lying ? this.row.fan.slot(leaf.id, this.game.lying?.() ?? []) : { x: W / 2, y: H + S * 0.3, s: this.row.fan.width / S }, at = (x: number, y: number, k: number, t: number): string => `translate(${(x - hx).toFixed(1)}px,${(y - hy).toFixed(1)}px) rotate(${t}deg) scale(${k.toFixed(3)})`;
    const calm = settings.calm, a = fly.animate(calm ? [{ transform: at(to.x, to.y, to.s, 0), opacity: 0 }, { transform: at(to.x, to.y, to.s, 0), opacity: 1 }] : [
      { transform: at(p.x, p.y, 0.32, 0), opacity: 0.4, easing: 'cubic-bezier(.2,.9,.3,1.15)' }, { transform: at(x1, y1, 1, -4), opacity: 1, offset: 0.27, easing: 'linear' }, { transform: at(x1, y1 - r * 0.3, 1, -1), opacity: 1, offset: 0.62, easing: 'cubic-bezier(.55,0,.35,1)' }, { transform: at(to.x, to.y, to.s, 0), opacity: 1 },
    ], { duration: calm ? 300 : 1300, delay: n * 160, fill: 'both' });
    this.coming.set(leaf.id, a); this.lay();
    await new Promise<void>((done) => { let over = false; const end = (): void => { if (!over) { over = true; done(); } }; a.onfinish = end; setTimeout(end, 1700 + n * 160); });
    this.coming.delete(leaf.id); fly.remove(); this.lay(); if (this.game.held() === leaf.id) return; d.sfx('caught'); this.row.fan.bump(leaf.id);
  }
  /** Pulled out of the world with the button or the finger still down: it hangs at the pointer, for a finger too, and does not fly into the row. null: let go over nothing, and there it goes. */
  pulled(id: string | null): void {
    if (id === null) { this.putAway(); this.drawn = false; return; }
    this.drawn = true; this.coming.get(id)?.finish(); if (this.follow) this.inHand.classList.add('on'); this.inHand.classList.toggle('finger', this.desk.stage.input.touch);
  }
  private drawn = false;
  private hurry(): void { for (const a of this.coming.values()) if (Number(a.currentTime ?? 0) > 200 && Number(a.currentTime) < 806) a.currentTime = 806; }
  private answered(q: Question): void { if (this.question === q) { this.question = null; this.desk.asking(false); } }

  // ───────────────────────────────────────── thing first: which leaf?

  chooseLeaf(a: FanAsk): Promise<FanAnswer> {
    const low = this.game.lying?.() ?? []; if (a.current || !this.shown || !low.some((l) => a.leaves.some((x) => x.id === l.id))) return this.chooseWide(a);
    if (a.leaves.length === 1) { const id = a.leaves[0].id, sent = this.row.fan.send(id, a.at); this.desk.sfx('lift'); return Promise.resolve(sent ? { leaf: id, sent } : { leaf: id }); } // she can only mean this one
    // The row comes up a little: one of these. (The bag has all the others.)
    return new Promise((done) => {
      const f = this.row.fan; let over = false;
      const end = (x: FanAnswer) => { if (over) return; over = true; this.asked = this.widen = null; f.raise(false); f.root.classList.remove('asked'); this.answered(q); done(x); };
      const q: Question = { close: () => end(null) }; this.ask(q, false); this.lay(); f.raise(true); f.root.classList.add('asked');
      this.widen = () => { if (over) return; over = true; this.asked = this.widen = null; f.raise(false); f.root.classList.remove('asked'); this.answered(q); void this.chooseWide(a).then(done); }; // not among these: the bag, for the same question
      this.asked = (id) => { this.desk.sfx('lift'); const sent = f.send(id, a.at); end(sent ? { leaf: id, sent } : { leaf: id }); };
    });
  }
  /** Everything she carries, large: when the row has none of them, and for a place where a leaf hangs that she may take back. */
  private chooseWide(a: FanAsk): Promise<FanAnswer> {
    return new Promise((done) => {
      const d = this.desk, fan = new Fan(d, this.game, a.leaves, a.current);
      let over = false;
      const end = (x: FanAnswer) => { if (over) return; over = true; offKeys(); this.answered(q); fan.close(x && 'leaf' in x ? x.leaf : undefined, a.at); done(x); };
      const q: Question = { close: () => end(null) };
      this.ask(q);
      fan.onPick = (id) => { if (id === a.current) { end(null); return; } d.sfx('lift'); end({ leaf: id }); };
      fan.onDrag = (_id, x, y) => this.game.aim?.(x, y) ?? false;
      fan.onDrop = (id, x, y) => {
        // Dropped on something that takes leaves: that is what she means, also when the fan was opened for another one, and wherever on it she let go. (Three times a leaf came back from the foot of a tree: Anna, 24 December)
        const to = this.game.taker?.(x, y); if (to === a.at && to) { fan.onPick(id); return true; } if (to) { end(null); return this.game.drop(id, x, y); }
        const p = { x: 0, y: 0 }; const near = !a.at || !d.pins.where(a.at, p) || Math.hypot(p.x - x, p.y - y) < rem() * 9 || y < d.stage.height * 0.62; if (near) fan.onPick(id); return near;
      };
      if (a.current) { const name = str('fan.back'), b = button('fan-back paper t', name, () => { d.sfx('unhang'); end({ takeBack: true }); }, el('i', 'shade'), svg('0 0 24 24', '<path d="M7 3v9a5 5 0 0 0 10 0V9" /><path d="M13.500 12L17 8l3.500 4"/>', 'fan-hook'), words(name)); b.dataset.k = 'back'; fan.root.append(b); }
      const offKeys = onKeys((e) => {
        if (typing(e)) return false;
        if (e.code === 'Escape') { end(null); return true; }
        if ((e.code === 'Backspace' || e.code === 'Delete') && a.current) { end({ takeBack: true }); return true; }
        return fan.key(e);
      });
    });
  }

  // ───────────────────────────────────────── leaf first: the bag

  toggleBag(): void { if (this.widen) { this.widen(); return; } if (this.game.held() && !this.bag) this.putAway(); if (this.bag) this.bag.close(); else this.openBag(); }
  putAway(): void { if (this.game.held()) { this.desk.sfx('caught'); this.back = true; this.game.hold(null); this.back = false; } }
  /** She has put the leaf back herself: then she wants another one, and the bag comes up. When it has been laid somewhere, the bag is over. */
  private back = false;
  openBag(): void {
    const d = this.desk, g = this.game, fan = new Fan(d, g, g.leaves()), table = el('div', 'fuse');
    fan.root.prepend(table); fan.root.classList.add('bag');
    const bag: Lap = { fan, table, busy: false, close: () => { if (this.bag !== bag) return; this.bag = null; offKeys(); this.answered(q); fan.close(); } }, q: Question = { close: () => bag.close() };
    this.ask(q); this.bag = bag;
    fan.onPick = (id) => {
      const held = g.held();
      if (bag.busy) return;
      if (held && held !== id && g.joins?.([held, id])) { void this.join([held, id], bag); return; }
      if (held === id && !(g.canJoin() && id.startsWith('*'))) { this.putAway(); return; }
      if (held === id) { void this.join([id, id], bag); return; } // 木 and 木 again: leaves of known signs never run out
      g.hold(id);
    };
    fan.onDrag = (id, x, y) => (id ? this.over(id, x, y) : (this.over('', x, y), false));
    fan.onDrop = (id, x, y, on) => { const yes = this.letGo(id, x, y, on, bag); if (yes && !on && !g.played) bag.close(); return yes; };
    const offKeys = onKeys((e) => { if (typing(e)) return false; if (e.code === 'Escape' && !g.held()) { bag.close(); return true; } return fan.key(e); });
  }
  /** The leaf in her hand: at the pointer for a mouse; a finger sees it lifted in the bag and on the bag's mark. */
  private showHeld(): void {
    const id = this.game.held(), leaf = id ? this.game.leaves().find((l) => l.id === id) : undefined, was = this.inHand.firstElementChild, last = this.inHand.dataset.leaf;
    // Put away: it does not vanish at the pointer, it goes back to where it lay.
    if (!id && this.back && was && last && this.follow && (!this.desk.stage.input.touch || this.drawn) && !settings.calm) { const to = this.lies(last); if (to) { this.back2 = last; void flyLeaf(this.desk, was, rem() * 4.6, this.px, this.py + rem(), to.x, to.y, 1, to.size / (rem() * 4.6 * 1.144), 260, true).then(() => { if (this.back2 === last) this.back2 = null; this.changed(last); }); } }
    this.inHand.dataset.leaf = id ?? '';
    this.inHand.replaceChildren(); this.follow = !!leaf; this.lx = -1; this.inHand.classList.toggle('on', !!leaf && (!this.desk.stage.input.touch || this.drawn)); if (!leaf || !this.drawn) this.inHand.classList.remove('finger');
    if (leaf) { const f = leafFace(leaf, this.game.lookup(leaf.glyph), rem() * 4.6); this.inHand.append(f); }
    const bag = this.bag; bag?.fan.lift(id); this.row.fan.lift(id); if (!bag || bag.busy) return; if (leaf) bag.fan.down(); else if (this.back) bag.fan.up(); else bag.close(); // (never between her and what she aims at, or what answers)
  }

  // ───────────────────────────────────────── two leaves become one

  private async join(ids: string[], bag: Lap): Promise<void> {
    const d = this.desk, g = this.game; if (bag.busy) return;
    bag.busy = true;
    const all = g.leaves(), parts = ids.map((id) => all.find((l) => l.id === id)).filter((l): l is LeafView => !!l), ans: JoinAnswer = g.join(ids), t = bag.table, spots = el('div', 'fuse-spots'), say = el('div', 'fuse-say'), px = rem() * 6;
    g.hold(null);
    if (ans && 'char' in ans) { craft().joined++; store.touch(); }
    t.replaceChildren(spots); say.setAttribute('role', 'status');
    parts.forEach((l, i) => { const s = el('span', `fuse-spot ${i ? 'b' : 'a'}`, leafFace(l, g.lookup(l.glyph), px)); spots.append(s); });
    await d.wait(0.03); t.classList.add('on'); await d.wait(0.42);
    if (ans && 'char' in ans) {
      await this.melt(spots, parts.map((l) => l.glyph), ans.char);
      if (ans.meaning) { say.replaceChildren(words(ans.meaning)); say.classList.add('paper', 't'); say.prepend(el('i', 'shade')); t.append(say); }
      await d.wait(1.5);
    } else {
      spots.classList.add('no'); d.sfx('split');
      if (ans) { say.replaceChildren(el('i', 'shade'), words(ans.reason)); say.classList.add('paper', 't'); t.append(say); }
      await d.wait(ans ? 2.2 : 0.7);
    }
    t.classList.remove('on'); await d.wait(0.3); t.replaceChildren(); bag.busy = false; if (bag === this.row) this.lay(); else bag.fan.fill(g.leaves());
  }
  /** The same ink all the way: the strokes of the parts slide into their places in the new character. */
  private async melt(host: HTMLElement, parts: string[], result: string): Promise<void> {
    const d = this.desk;
    host.classList.add('melting');
    const px = rem() * 6.2, k = Math.min(3, Math.max(1, devicePixelRatio || 1)), c = el('canvas', 'fuse-ink'); c.width = Math.round(px * 2.6 * k); c.height = Math.round(px * 1.5 * k); c.style.width = `${px * 2.6}px`; c.style.height = `${px * 1.5}px`; host.append(c);
    const g = c.getContext('2d', { willReadFrequently: true })!; 
    if ([...parts, result].every((x) => [...x].length === 1 && hasGlyph(x)) && !settings.calm) {
      const m = new FuseMotion(planFuse(parts, result), { thirst: 0.2 }); let t = 0;
      const draw = () => { g.clearRect(0, 0, c.width, c.height); drawSamples(g, m.shape.data, m.shape.strokes, px * 0.8 * k, px * 0.25 * k, px * k, '#241f26'); };
      m.frame(0); draw();
      await d.stage.script.tween(FuseMotion.SECONDS, (x) => { t = x * FuseMotion.SECONDS; m.frame(t); draw(); });
    } else { host.append(inkGlyph(result, px)); c.remove(); }
    host.classList.add('done');
  }

  // ───────────────────────────────────────── sounds on the water

  spell(a: SpellAsk): Promise<SpellAnswer | null> {
    return new Promise((done) => {
      const d = this.desk, few = a.signs.length <= 11, root = el('div', `spell${a.bare ? ' bare' : ''}${few ? ' few' : ''}`), pool = el('div', 'spell-pool'), written = el('div', 'spell-text'), word = el('div', 'spell-word'), sound = el('div', 'spell-sound it paper t'), board = el('div', 'spell-board paper m', el('i', 'shade')), rows = el('div', 'spell-rows');
      let text = '', leaf: string | null = null, over = false, typed = '';
      const MARK = { rain: 'dakuten', bubble: 'handakuten' } as const, own = new Set(a.signs.map((s) => s.glyph));
      const marked = (c: string, m: 'rain' | 'bubble'): string => { const k = kanaOf(c); if (!k) return ''; if (k.mark === MARK[m]) return k.base; return KANA.find((x) => x.base === k.base && x.script === k.script && x.mark === MARK[m])?.char ?? ''; };
      const end = (x: SpellAnswer | null) => { if (over) return; over = true; offKeys(); this.answered(q); root.classList.remove('on'); leave(root, 'out', 420); d.reserve('spell', 0); done(x); };
      const q: Question = { close: () => end(null) }, last = () => [...text].pop() ?? '';
      const set = (t: string, l: string | null, from?: { x: number; y: number }) => {
        text = t; leaf = l; const open = Math.max(beats(text).length, Math.min(a.max, a.rings?.(leaf) ?? a.max));
        if (!a.bare) {
          let i = 0; word.replaceChildren(sound); written.replaceChildren(word);
          for (const b of beats(text)) { const r = el('span', 'spell-ring'); for (const c of b) r.append(inkGlyph(c, rem() * 3, { seed: ++i, color: '#fdf8ea', weight: 1.1, thirst: 0.15 })); word.append(r); }
          for (let k = beats(text).length; k < open; k++) word.append(el('span', 'spell-ring empty'));
          const lv = leaf ? a.leaves?.find((x) => x.id === leaf) : undefined; if (lv) written.append(el('span', 'spell-leaf', leafFace(lv, this.game.lookup(lv.glyph), rem() * 4.4)));
          sound.replaceChildren(...(text ? [toRomaji(text)] : []));
        }
        go.disabled = !text; undo.disabled = !text && !leaf; for (const [m, b] of marks) b.disabled = !marked(last(), m);
        for (const b of board.querySelectorAll<HTMLElement>('.spell-pic')) b.classList.toggle('taken', b.dataset.k === `leaf:${leaf}`);
        a.changed(text, leaf, from);
      };
      const middle = (b: Element | null | undefined) => { if (!b) return undefined; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      const add = (c: string, b?: Element | null) => { if (beats(text + c).length > Math.min(a.max, a.rings?.(leaf) ?? a.max)) return; d.sfx('plip', { pitch: beats(text).length * 2 }); set(text + c, leaf, middle(b)); };
      const px = rem() * (few ? 2.6 : 1.75), key = (c: string, cls = '') => { const know = a.signs.find((s) => s.glyph === c), b = button(`spell-key ${cls}`, know?.sound || c, () => { typed = ''; add(c, b); }, inkGlyph(c, px, { weight: 1.1 }), el('span', 'spell-key-sound it', know?.sound ?? '')); b.dataset.k = `spell:${c}`; return b; };
      for (const s of ['hira', 'kata'] as const) for (const r of CHART_ROWS) { if (r.row === 'nn') continue; const list = r.row === 'w' ? [...r[s], ...(CHART_ROWS.find((q) => q.row === 'nn')?.[s] ?? [])] : r[s], have = list.filter((c) => c && own.has(c)); if (have.length) rows.append(el('span', 'spell-row', ...have.map((c) => key(c)))); }
      const charted = (g: string) => CHART_ROWS.some((r) => r.hira.includes(g) || r.kata.includes(g)), small = a.signs.filter((s) => !charted(s.glyph) && !(a.marks.length && /dakuten/.test(kanaOf(s.glyph)?.mark ?? '')));
      if (small.length) rows.append(el('span', 'spell-row', ...small.map((s) => key(s.glyph, 'small'))));
      if (a.leaves?.length) rows.append(el('i', 'spell-break'), el('span', 'spell-row pics', ...a.leaves.map((l) => { const b = button('spell-pic', l.glyph, () => { d.sfx('leaf'); set(text, leaf === l.id ? null : l.id, middle(b)); }, leafFace(l, this.game.lookup(l.glyph), rem() * (few ? 4.6 : 3.7))); b.dataset.k = `leaf:${l.id}`; return b; })));
      const marks: ['rain' | 'bubble', HTMLButtonElement][] = a.marks.map((m) => { const b = button('spell-mark', str(m === 'rain' ? 'spell.rain' : 'spell.bubble'), () => { const x = marked(last(), m); if (x) { d.sfx('inkdrop'); set(text.slice(0, -1) + x, leaf, middle(b)); } }, svg('0 0 32 32', m === 'rain' ? '<path d="M11 7c4 6 5 9 5 11a4.500 4.500 0 0 1-9 0c0-2 1-5 4-11zM23 11c3.500 5 4 7 4 9a4 4 0 0 1-8 0c0-2 1-4 4-9z"/>' : '<circle cx="16" cy="16" r="7.500"/><path d="M12.500 13.500a5 5 0 0 1 3.500-2.500"/>', `mark-${m}`)); b.dataset.k = `option:${m}`; return [m, b]; });
      const undo = button('spell-undo', str('spell.undo'), () => { typed = ''; d.sfx('unhang'); if (text) set([...text].slice(0, -1).join(''), leaf); else set(text, null); }, svg('0 0 32 32', '<path d="M12 9l-6 6 6 6M7 15h12a7 7 0 0 1 0 13h-3"/>')); undo.dataset.k = 'back';
      const go = button('btn', str('spell.go'), () => { d.sfx('pool'); end({ text, leaf }); }, str('spell.go')); go.dataset.k = 'spell:go';
      rows.append(el('span', 'spell-tools', undo, ...marks.map((m) => m[1]), go)); board.append(rows);
      if (!a.bare) { pool.append(written); root.append(pool); } root.append(board); d.play.append(root); this.ask(q); d.show(root); d.sfx('open'); d.reserve('spell', a.bare ? 12.4 : 17.6);
      // Typing romaji picks the sounds: k-a, s-h-i. か with rain on it is typed g-a.
      const spelled = new Map<string, string>(); const learn = (r: string, c: string) => { if (r && !spelled.has(r)) spelled.set(r, c); };
      for (const s of a.signs) { const k = kanaOf(s.glyph); if (!k || k.mark === 'small') continue; learn(k.romaji, s.glyph); for (const m of a.marks) { const x = marked(s.glyph, m); if (x && kanaOf(x)?.mark === MARK[m]) learn(kanaOf(x)!.romaji, x); } }
      for (const [r, o] of [['si', 'shi'], ['ti', 'chi'], ['tu', 'tsu'], ['hu', 'fu'], ['zi', 'ji'], ['wo', 'o']]) { const c = o === 'o' ? (own.has('を') ? 'を' : '') : spelled.get(o); if (c) learn(r, c); }
      const press = (c: string) => add(c, rows.querySelector(`[data-k="spell:${CSS.escape(kanaOf(c) && !own.has(c) ? kanaOf(c)!.base : c)}"]`));
      const letter = (ch: string): boolean => {
        if (typed === 'n' && !/[aiueoy]/.test(ch) && spelled.has('n')) { press(spelled.get('n')!); typed = ch === 'n' ? '' : ''; if (ch === 'n') return true; }
        typed += ch; if (typed.length > 3) typed = typed.slice(-3);
        for (let i = 0; i < typed.length; i++) { const c = spelled.get(typed.slice(i)); if (c && typed.slice(i) !== 'n') { press(c); typed = ''; break; } }
        return true;
      };
      const offKeys = onKeys((e) => {
        if (typing(e)) return false;
        if (e.code === 'Escape') { end(null); return true; }
        if (e.code === 'Backspace') { undo.click(); return true; }
        if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !(document.activeElement instanceof HTMLButtonElement)) { if (typed === 'n' && spelled.has('n')) { press(spelled.get('n')!); typed = ''; } if (text) go.click(); return true; }
        if (e.code.startsWith('Arrow')) { if (root.contains(document.activeElement)) return step(e, [...root.querySelectorAll('button')]); rows.querySelector('button')?.focus(); return true; }
        if (/^[1-9]$/.test(e.key)) { const b = board.querySelectorAll<HTMLElement>('.spell-pic')[Number(e.key) - 1]; if (b) { b.click(); return true; } }
        if (/^[a-z]$/i.test(e.key)) return letter(e.key.toLowerCase());
        return false;
      });
      set(a.start?.text ?? '', a.start?.leaf ?? null);
      a.control?.({ set: (t, l) => { if (!over) { typed = ''; set(t, l); } }, go: () => { if (!over && text) go.click(); } });
    });
  }

  // ───────────────────────────────────────── a small choice

  choose(a: ChooseAsk): Promise<string | null> {
    return new Promise((done) => {
      const d = this.desk, e = el('div', 'choose paper m', el('i', 'shade')); let over = false, pin: Pin | null = null;
      const end = (x: string | null) => { if (over) return; over = true; offKeys(); this.answered(q); e.classList.remove('on'); leave(e, 'out', 320); if (pin) d.pins.free(pin); done(x); };
      const q: Question = { close: () => end(null) };
      this.ask(q);
      if (a.text) e.append(words(a.text, 'choose-text'));
      const pen = a.line ? el('input', 'pencil choose-line') : null, send = (id: string) => { d.sfx(pen ? 'brushup' : 'click'); end(pen ? pen.value.trim() || null : id); };
      if (pen && a.line) { pen.type = 'text'; pen.maxLength = a.line.max; pen.placeholder = a.line.hint; pen.setAttribute('aria-label', a.line.hint); pen.autocomplete = 'off'; pen.spellcheck = false; pen.setAttribute('enterkeyhint', 'done'); pen.dataset.k = 'line'; e.classList.add('written'); e.append(pen); }
      const list = el('div', 'choose-list'); for (const o of a.options) { const b = button('btn', o.text, () => send(o.id), words(o.text)); b.dataset.k = `option:${o.id}`; list.append(b); }
      e.append(list);
      // (on glass the keys come up from below and take half of the picture: then the slip lies above)
      if (a.at && !(pen && d.stage.input.touch)) pin = d.pins.add(e, a.at, { about: 0.1, likes: 'above', rank: 3 }); else { e.classList.add('free'); d.play.append(e); }
      d.show(e);
      const all = [...list.querySelectorAll('button')]; void d.wait(0.05).then(() => (pen ?? all[0])?.focus({ preventScroll: true }));
      const offKeys = onKeys((k) => { if (k.code === 'Escape') { end(null); return true; } if (pen && typing(k)) { if ((k.code !== 'Enter' && k.code !== 'NumpadEnter') || k.isComposing) return false; send(''); return true; } if (k.code.startsWith('Arrow')) return step(k, all); return false; });
    });
  }
}

/** Arrow keys walk through a list of buttons. */
export function step(e: KeyboardEvent, all: HTMLElement[]): boolean {
  const list = all.filter((b) => !(b as HTMLButtonElement).disabled), i = list.indexOf(document.activeElement as HTMLElement), n = list.length; if (!n) return false;
  const go = e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 0; if (!go) return false;
  list[(i + go + n) % n].focus({ preventScroll: true }); return true;
}

/** The fan itself: leaves along a flat arc at the lower edge of the picture. What was found here comes first and is biggest. Up to nine at once, the rest a turn away. row: the small one that is always there. */
class Fan {
  readonly root = el('div', 'fan');
  private readonly hold = el('div', 'fan-hold');
  private cells: { leaf: LeafView; b: HTMLButtonElement }[] = [];
  private first = 0;
  private more: HTMLButtonElement | null = null; private less: HTMLButtonElement | null = null;
  onPick: (id: string) => void = () => {};
  /** Moving over the picture with a leaf: true = something there would take it. */
  onDrag: (id: string, x: number, y: number) => boolean | { readonly x: number; readonly y: number; readonly snapped?: boolean } = () => false;
  /** Dropped at a place on the page, or on another leaf. false = it goes back into the hand. */
  onDrop: (id: string, x: number, y: number, on?: string) => boolean = () => false;
  /** --fan in 00-tokens.css */
  private readonly em: number;
  private get size(): number { return rem() * this.em; }
  constructor(private readonly desk: Desk, private readonly game: GamePort, leaves: readonly LeafView[], private readonly current?: string, private readonly row = false) {
    const phone = innerHeight <= 480; this.em = row ? (phone ? 4.2 : 5) : phone ? 5.5 : 7.3;
    this.root.setAttribute('role', 'group'); this.root.append(this.hold);
    if (row) { this.root.classList.add('row'); desk.play.append(this.root); return; }
    this.fill(leaves);
    this.root.addEventListener('wheel', (e) => { this.turn(Math.sign(e.deltaY || e.deltaX)); }, { passive: true });
    desk.play.append(this.root); desk.show(this.root); desk.sfx('open'); desk.reserve('fan', innerHeight <= 480 ? 9 : 12.4);
  }
  /** Show these leaves. Those that stay keep their element, so they glide to their new places. */
  fill(leaves: readonly LeafView[]): void {
    if (this.row && this.cells.some((c) => c.b.classList.contains('held'))) return; // not under her hand: a leaf that is taken out of the page while she pulls it never hears that she has let go (the row is asked again in a moment)
    const old = new Map(this.cells.map((c) => [c.leaf.id, c])), list = this.row ? leaves : [...leaves.filter((l) => l.here), ...leaves.filter((l) => !l.here)];
    this.cells = list.map((leaf) => {
      const had = old.get(leaf.id); if (had && had.leaf.isNew === leaf.isNew) { old.delete(leaf.id); had.leaf = leaf; return had; }
      const b = button('fan-leaf', '', (e) => { if (this.dragged) { e.preventDefault(); return; } this.onPick(leaf.id); }, leafFace(leaf, this.game.lookup(leaf.glyph), this.size));
      b.dataset.k = `leaf:${leaf.id}`; b.setAttribute('aria-label', leaf.label ?? leaf.glyph); if (leaf.id === this.current) b.classList.add('here'); if (!this.row && !leaf.here && list.some((l) => l.here)) b.classList.add('old');
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { this.desk.sfx('hover', { gain: 0.5 }); this.near(leaf.id); } }); b.addEventListener('pointerleave', () => { if (!b.classList.contains('held')) this.near(null); }); b.addEventListener('focus', () => this.near(leaf.id)); b.addEventListener('blur', () => { if (!b.classList.contains('held')) this.near(null); }); this.drag(b, leaf);
      this.hold.append(b); return { leaf, b };
    });
    for (const c of old.values()) c.b.remove();
    this.hold.querySelector('.fan-none')?.remove();
    if (!list.length && !this.row) this.hold.append(el('div', 'fan-none paper s', el('i', 'shade'), words(str('fan.none'))));
    const cur = this.cells.findIndex((c) => c.leaf.id === this.current); this.first = Math.max(0, Math.min(this.first, list.length - this.room)); if (cur >= this.first + this.room) this.first = cur - this.room + 1;
    if (list.length > this.room && !this.more) {
      const arrow = (dir: number, name: string) => { const b = button(`fan-turn paper t ${dir > 0 ? 'more' : 'less'}`, name, () => this.turn(dir * Math.max(1, this.room - 2)), el('i', 'shade'), svg('0 0 40 40', dir > 0 ? '<path d="M12 7c7 4 12 8 17 13-5 5-10 9-17 13 3-9 3-17 0-26z"/>' : '<path d="M28 7c-7 4-12 8-17 13 5 5 10 9 17 13-3-9-3-17 0-26z"/>'), el('span', 'fan-count')); b.dataset.k = dir > 0 ? 'option:more' : 'option:less'; this.root.append(b); return b; };
      this.less = arrow(-1, str('fan.less')); this.more = arrow(1, str('fan.more'));
    }
    this.lay();
  }
  /** From the middle of the picture to the end of the leaves. */
  private half = 0;
  private get room(): number { return this.row ? 9 : Math.max(3, Math.min(9, Math.floor((this.desk.stage.width - rem() * 7) / (this.size * 0.86)))); }
  turn(by: number): void { const n = this.cells.length, f = Math.max(0, Math.min(n - this.room, this.first + by)); if (f !== this.first) { this.first = f; this.desk.sfx('leaf', { gain: 0.6 }); this.lay(); } }
  /** The leaf she has taken into her hand stands higher. */
  lift(id: string | null): void { if (this.row) this.root.classList.toggle('finger', this.desk.stage.input.touch); for (const c of this.cells) c.b.classList.toggle('taken', c.leaf.id === id); }
  /** Laid together too early: the two lean towards each other for a moment. */
  lean(a: string, b: string): void {
    const at = (id: string) => this.cells.findIndex((c) => c.leaf.id === id), i = at(a), j = at(b); if (i < 0 || j < 0) return;
    for (const [n, s] of [[i, Math.sign(j - i)], [j, Math.sign(i - j)]] as const) { const e = this.cells[n].b; e.style.setProperty('--lx', `${s * 1.1}rem`); e.style.setProperty('--lr', `${s * 9}deg`); e.classList.remove('lean'); void e.offsetWidth; e.classList.add('lean'); setTimeout(() => e.classList.remove('lean'), 1000); }
  }
  /** Give every leaf its place. Only when something changed; the page animates the way there. */
  private lay(): void {
    const n = Math.min(this.room, this.cells.length), mid = this.first + (n - 1) / 2, at = this.row ? this.along(n) : null, step = at?.step ?? Math.min(this.size * 0.9, (this.desk.stage.width - rem() * 9) / Math.max(1, n)); this.half = (n / 2) * step + this.size * 0.3;
    if (at) { this.middle = at.x; this.hold.style.left = `${at.x.toFixed(1)}px`; }
    this.cells.forEach(({ b }, i) => {
      const k = i - mid, seen = i >= this.first && i < this.first + n;
      b.style.setProperty('--x', `${(k * step).toFixed(1)}px`); b.style.setProperty('--y', `${(k * k * this.size * 0.0165).toFixed(1)}px`); b.style.setProperty('--r', `${(k * 4.1).toFixed(2)}deg`); b.style.setProperty('--d', `${Math.abs(k) * 28}ms`);
      b.classList.toggle('off', !seen); b.tabIndex = seen ? 0 : -1; b.disabled = !seen; b.style.zIndex = String(this.row ? 10 + i : 20 - Math.round(Math.abs(k)));
    });
    // How many more there are, on a slip right behind the last leaf.
    const beside = Math.min((n / 2) * step + rem() * 2.6, this.desk.stage.width / 2 - rem() * 2.6), left = this.first, right = this.cells.length - n - this.first;
    for (const [b, k, dir] of [[this.less, left, -1], [this.more, right, 1]] as const) if (b) { b.disabled = k <= 0; b.style.setProperty('--fx', `${(dir * beside).toFixed(0)}px`); if (k > 0) b.lastElementChild!.textContent = String(k); }
  }
  key(e: KeyboardEvent): boolean {
    if (/^(Arrow(Left|Right)|Enter|Space|NumpadEnter)$/.test(e.code)) this.up();
    const dir = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0;
    if (dir) {
      const seen = this.cells.filter((c) => !c.b.disabled), at = this.cells.findIndex((c) => c.b === document.activeElement);
      if (at < 0) { (this.cells.find((c) => c.leaf.id === this.current && !c.b.disabled) ?? seen[Math.floor(seen.length / 2)])?.b.focus({ preventScroll: true }); return true; }
      const next = Math.max(0, Math.min(this.cells.length - 1, at + dir)); if (next < this.first || next >= this.first + this.room) this.turn(dir); this.cells[next].b.focus({ preventScroll: true }); return true;
    }
    if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') && !this.root.contains(document.activeElement)) { const seen = this.cells.filter((c) => !c.b.disabled); seen[Math.floor(seen.length / 2)]?.b.focus({ preventScroll: true }); return true; }
    return false;
  }
  private dragged = false;
  private nearest: string | null = null;
  private near(id: string | null): void { if (this.nearest === id) return; this.nearest = id; this.root.classList.toggle('near', id !== null); bus.emit('leaf:near', { id }); }
  private low = false;
  /** The leaves sink to the rim of the picture: only their tips look out. They come up again when she goes there with the pointer or a finger, or puts her leaf back. */
  down(): void { if (!this.low) { this.low = true; this.root.classList.add('low'); } }
  up(): void { if (this.low) { this.low = false; this.root.classList.remove('low'); } }
  at(y: number, held: boolean): void { const H = this.desk.stage.height; if (y > H - this.size * (held ? 0.42 : 1)) this.up(); /* (with free hands she only has to come near: she wants the next one) */ else if (held && y < H - this.size * 1.75) this.down(); }
  private drag(b: HTMLButtonElement, leaf: LeafView): void {
    let id = -1, x0 = 0, y0 = 0, on = false, x = 0, y = 0, queued = false;
    const other = (): string | undefined => { const h = this.size * 0.42; for (const c of this.cells) { if (c.b === b || c.b.disabled) continue; const r = c.b.getBoundingClientRect(); if (Math.abs(r.left + r.width / 2 - x) < h && Math.abs(r.top + r.height / 2 - y) < h * 1.2) return c.leaf.id; } return undefined; };
    const w = new Dangle(); let t0 = 0;
    // One picture after another while it is in the air: it swings on when the hand stops.
    const move = (t: number): void => {
      queued = false; if (!on) return; if (!this.row && y < this.desk.stage.height - this.size * 1.75) this.down(); const dt = t0 ? Math.min(0.05, Math.max(0, (t - t0) / 1000)) : 0; t0 = t; const a = this.onDrag(leaf.id, x, y), hit = a !== false;
      b.classList.toggle('snapped', typeof a === 'object' && !!a.snapped); b.style.setProperty('--dx', `${x - x0}px`); b.style.setProperty('--dy', `${y - y0}px`); b.classList.toggle('lit', hit);
      if (!settings.calm) { w.step(dt, x, y, typeof a === 'object' ? a : null); w.write(b); queued = true; requestAnimationFrame(move); }
    };
    b.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; x0 = x = e.clientX; y0 = y = e.clientY; on = false; window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); });      // (the window hears her let go even when this leaf has been taken out of the page meanwhile)
    b.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return; x = e.clientX; y = e.clientY;
      if (!on && Math.hypot(x - x0, y - y0) > 9) { on = true; t0 = 0; w.start(); b.classList.add('held'); this.near(leaf.id); try { b.setPointerCapture(id); } catch { /* synthetic */ } }
      if (on && !queued) { queued = true; requestAnimationFrame(move); }
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return; id = -1; window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (!on) return; on = false;
      this.dragged = true; setTimeout(() => { this.dragged = false; }, 60);
      if (e.type !== 'pointercancel') { const o = other(); if ((o || y < y0 - this.size * 0.5 || Math.abs(x - this.desk.stage.width / 2) > this.half) && !this.onDrop(leaf.id, x, y, o)) this.up(); } else this.up(); /* (out of the fan sideways, too: the tree on the left stands as low as the leaves) */
      b.classList.remove('held', 'lit', 'snapped'); for (const k of ['--dx', '--dy', '--rot', '--tx', '--ty', '--mx', '--my']) b.style.removeProperty(k); this.onDrag('', -1, -1); this.near(null);
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
  // ───────────────────────── the row
  /** How much of the lower edge it takes, in rem, and how wide a leaf is, in pixels. */
  get tall(): number { return this.em * 0.98; } get width(): number { return this.size; }
  /** The leaves have come up: the pointer is near, or the game has asked for one. */
  private raised = false;
  raise(on: boolean): void { if (this.raised !== on) { this.raised = on; this.root.classList.toggle('up', on); } }
  reaches(x: number, y: number): boolean { const s = this.desk.stage, S = this.size; return this.cells.length > 0 && y > s.height - S * (this.raised ? 1.75 : 1.15) && Math.abs(x - this.middle) < this.half + S * 0.5; }
  private middle = 0;
  /** Middle of the row, and from one leaf to the next: in the middle of the picture, but never on the two marks at the lower left. */
  private along(n: number): { x: number; step: number } { const r = rem(), W = this.desk.stage.width, S = this.size, left = r * 11.4, room = W - left - r, step = n > 1 ? Math.min(S * 0.82, (room - S) / (n - 1)) : 0, wide = S + step * (n - 1); return { x: Math.max(W / 2, left + wide / 2), step }; }
  /** Middle of the place in which this leaf will lie, on the page, and how large it is there compared with 10.5 rem (Hand.gained). */
  slot(id: string, list: readonly LeafView[]): { x: number; y: number; s: number } {
    const S = this.size, n = Math.max(1, list.length), i = Math.max(0, list.findIndex((l) => l.id === id)), k = i - (n - 1) / 2, at = this.along(n);
    return { x: at.x + k * at.step, y: this.desk.stage.height - S * 0.95 + S * 0.572 + k * k * S * 0.0165, s: S / (rem() * 10.5) };
  }
  /** These are still in the air: their places are kept free. */
  keep(ids: { has(id: string): boolean }): void { for (const c of this.cells) c.b.classList.toggle('coming', ids.has(c.leaf.id)); for (const c of this.cells) c.b.classList.toggle('rest', !!c.leaf.rest); }
  bump(id: string): void { const b = this.cells.find((c) => c.leaf.id === id)?.b; if (!b) return; b.classList.remove('landed'); void b.offsetWidth; b.classList.add('landed'); }
  /** The chosen leaf flies over the page to its place in the world. Returns the seconds it takes; 0 = its place is not in the picture. */
  send(id: string, at?: Anchor): number {
    const c = this.cells.find((x) => x.leaf.id === id), to = { x: 0, y: 0 }, p = at && 'pos' in at ? at.pos : undefined; if (!c || !at || !this.desk.pins.where(at, to) || settings.calm) return 0;
    const r = c.b.getBoundingClientRect(), S = this.size, size = (at as { size?: number }).size, px = p && size ? Math.max(50, size * this.desk.stage.cam.pixelsPerMetre(p.x, p.y, p.z)) : S * 1.144;
    void flyLeaf(this.desk, c.b.firstElementChild!, S, r.left + r.width / 2, r.top + r.height / 2, to.x, to.y, 1, px / (S * 1.144), 420, true); return 0.4;
  }
  /** Put the hand away. The chosen leaf flies to its place in the world. */
  close(chosen?: string, at?: Anchor): void {
    const c = chosen ? this.cells.find((x) => x.leaf.id === chosen) : undefined, to = { x: 0, y: 0 };
    if (c && at && this.desk.pins.where(at, to) && !settings.calm) {
      const from = c.b.getBoundingClientRect(), S = this.size, X = from.left + from.width / 2, Y = from.top + from.height / 2;
      flyLeaf(this.desk, c.b.firstElementChild!, S, X, Y, to.x, to.y, 1, 0.3);
      c.b.style.visibility = 'hidden';
    }
    if (this.root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    this.near(null); this.root.classList.remove('on'); leave(this.root, 'out', 420); this.desk.sfx('close', { gain: 0.6 }); this.desk.reserve('fan', 0);
  }
}
/** A leaf on its way: from one place on the page to another, turning over once in the wind. */
export function flyLeaf(desk: Desk, face: Element, size: number, x0: number, y0: number, x1: number, y1: number, s0: number, s1: number, ms = 560, /** it is still there when it arrives */ stays = false): Promise<void> {
  const copy = face.cloneNode(true) as HTMLElement; copyInk(face, copy);
  const fly = el('div', 'flying', copy), hx = size / 2, hy = size * 0.57, r = rem(); fly.style.width = `${size}px`; fly.style.height = `${size * 1.14}px`; desk.play.append(fly);
  const a = fly.animate([
    { transform: `translate(${x0 - hx}px,${y0 - hy}px) rotate(0deg) scale(${s0})`, opacity: s0 < 0.5 ? 0 : 1 },
    { transform: `translate(${x0 + (x1 - x0) * 0.6 - hx + r * 2}px,${y0 + (y1 - y0) * 0.72 - hy - r * 2}px) rotate(-14deg) scale(${s0 + (s1 - s0) * 0.45})`, opacity: 1, offset: 0.6 },
    { transform: `translate(${x1 - hx}px,${y1 - hy}px) rotate(4deg) scale(${s1})`, opacity: s1 < 0.5 && !stays ? 0 : 1 },
  ], { duration: ms, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'forwards' });
  return new Promise((done) => { let over = false; const end = () => { if (!over) { over = true; fly.remove(); done(); } }; a.onfinish = end; setTimeout(end, ms + 200); });
}
/** cloneNode does not copy what is painted on a canvas. */
export function copyInk(from: Element, to: Element): void { const a = from.querySelectorAll('canvas'), b = to.querySelectorAll('canvas'); a.forEach((c, i) => { const t = b[i]; if (t && c.width) t.getContext('2d', { willReadFrequently: true })?.drawImage(c, 0, 0); }); }
