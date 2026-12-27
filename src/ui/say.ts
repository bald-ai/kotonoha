/**
 * Speech. Three peoples, three ways to put a word into the world (docs/STORY.md §1.3):
 *   stone     one sign cut into a small slab. It drops, tok, and simply stays there until its time is over
 *   river     a ribbon of water; one light for every sound, the sound underneath. It drifts away again
 *   lantern   a lit sign: katakana flickers on, letter by letter, and hums as long as they mean it
 * Every word can be pointed at: what she knows about it comes up by itself (sign card).
 */
import type { Anchor, Said, SayLine } from '../game/ports';
import { str } from '../game/strings';
import { heardBeats, toRomaji } from '../lang';
import { inkGlyph } from './brush';
import { onKeys, readingTime, type Desk } from './desk';
import { button, el, leave, rem, svg } from './dom';
import { signGloss } from './tell';
import { settings } from './settings';

interface Beat { text: string; sound: string; end: boolean }

/** Signs of a line, grouped by sound, with what is really heard on each: に·わ·に·は is ni·wa·ni·wa in the garden. src/lang knows how. */
function split(line: SayLine): Beat[][] {
  return heardBeats(line.text, line.romaji || undefined).map((w) => w.map((b, i) => ({ text: b.text, sound: b.sound, end: i === w.length - 1 })));
}

const RIBBON = 'M2 26C14 12 26 9 50 13S88 20 98 8L95 50 98 74C86 88 70 84 50 80S14 78 2 92L6 58Z';
const RIBBON_LONG = 'M1 14C14 5 26 3 50 6S88 11 99 3L97 50 99 87C86 96 70 95 50 93S14 91 1 98L3 52Z';

export class Speech {
  private readonly open: { close(): void }[] = [];
  constructor(private readonly desk: Desk) {}

  say(at: Anchor, line: SayLine): Said {
    const d = this.desk, kind = line.who === 'stone' || line.who === 'summit' ? 'stone' : line.who === 'lantern' || line.who === 'robot' ? 'lantern' : 'river';
    const rows = split(line), box = el('div', `say ${kind} ${line.who}`), body = el('div', 'say-body');
    const px = Math.round(rem() * (kind === 'stone' ? 3.7 : line.text.length > 14 ? 1.72 : 2.1));
    const color = kind === 'stone' ? '#f3ead3' : kind === 'river' ? '#fbf6e8' : '#ffe9b0';
    const lamps: HTMLElement[] = [];
    let n = 0;
    for (const row of rows) {
      const w = el('span', 'say-word');
      const word = row.map((b) => b.text).join('').replace(/[。、！？!?…「」]/g, '');
      w.dataset.k = `sign:${word}`; this.point(w, line.words?.length === rows.length ? line.words[rows.indexOf(row)].text : word, line.who);
      for (const b of row) {
        const cell = el('span', 'say-beat'), glyphs = el('span', 'say-glyphs');
        for (const c of b.text) glyphs.append(inkGlyph(c, /[。、！？!?…「」]/.test(c) ? Math.round(px * 0.8) : px, { color, seed: ++n, weight: kind === 'lantern' ? 1.12 : undefined, thirst: kind === 'river' ? 0.2 : 0.3 }));
        cell.append(glyphs);
        if (kind !== 'stone' && line.romaji !== '') cell.append(el('span', 'say-sound', b.sound));
        w.append(cell); lamps.push(cell);
      }
      body.append(w);
    }
    // Only sound, no writing: 'tegami ga iru!' for somebody who has not learned to see it yet.
    const heard = line.romaji ?? '';
    if (!rows.length && heard) { for (const part of heard.split(' ')) { const w = el('span', 'say-word'); const c = el('span', 'say-beat only', el('span', 'say-sound', part)); w.append(c); lamps.push(c); body.append(w); } }
    const long = lamps.length > 13, ribbon = long ? RIBBON_LONG : RIBBON;
    if (long) box.classList.add('long');
    if (kind === 'river') box.append(svg('0 0 100 100', `<path class="rb-shade" d="${ribbon}"/><path class="rb-back" d="${ribbon}"/><path class="rb-line" d="${long ? 'M3 20C20 11 34 9 52 12S84 16 97 10' : 'M4 34C20 22 34 19 52 23S84 29 96 20'}"/>`, 'say-ribbon stretch'));
    else box.append(el('i', 'say-plate'));
    box.append(body);
    box.setAttribute('role', 'status'); box.setAttribute('aria-label', heard || line.text);
    const pin = d.pins.add(box, at, { about: 0, likes: 'above', rank: 3 });

    let over = false, finish!: () => void;
    const done = new Promise<void>((r) => { finish = r; });
    const stops: (() => void)[] = [];
    const said = {
      done,
      close: () => {
        if (over) return; over = true;
        for (const s of stops) s();
        const i = this.open.indexOf(said); if (i >= 0) this.open.splice(i, 1);
        box.classList.remove('on'); leave(box, 'out', 620); d.pins.free(pin); finish();
      },
    };
    this.open.push(said);
    d.show(box); if (rows.length > 1) this.fit(body);
    void this.play(line, kind, lamps, box, said, stops, () => over);
    return said;
  }

  /** A line that breaks is as wide as its longest row. By itself it keeps all the width it may have, and half a ribbon of empty blue lies on the picture. */
  private fit(body: HTMLElement): void {
    const max = body.clientWidth, w = [...body.children].map((x) => (x as HTMLElement).offsetWidth), gap = parseFloat(getComputedStyle(body).columnGap) || 0; if (!max || !gap) return;
    const rows = (width: number): number => { let n = 1, x = 0; for (const a of w) { if (x && x + gap + a > width) { n++; x = a; } else x += (x ? gap : 0) + a; } return n; };
    const least = rows(max + 1); if (least < 2) return; let best = max;
    for (let i = 0; i < w.length; i++) for (let j = i, x = 0; j < w.length; j++) { x += (j > i ? gap : 0) + w[j]; if (x < best && rows(x + 0.5) === least) best = x; }
    if (best < max) body.style.width = `${Math.ceil(best) + 1}px`;
  }

  /** Point at a word (or tap it) and see what she knows about it: the meaning, her own pencil note, or an empty line. Never tested, always there. */
  private point(w: HTMLElement, word: string, who: SayLine['who']): void {
    let made = false;
    const make = () => {
      if (made) return; made = true; const g = this.desk.game;
      const s = g.lookup(word) ?? (word.length > 1 && /[はがをにのともへで]$/.test(word) ? g.lookup([...word].slice(0, -1).join('')) : null);
      if (!s || (!(s.state === 'known' && s.meaning) && !s.guess && s.script !== 'kanji')) return;
      w.append(el('span', 'say-gloss paper t', el('i', 'shade'), signGloss({ ...s, glyph: '', ...(who === 'stone' ? {} : { sound: undefined }) }, 0)));
    };
    w.addEventListener('pointerenter', make);
    w.addEventListener('click', (e) => { if (!this.desk.stage.input.touch) return; make(); if (!w.querySelector('.say-gloss')) return; e.stopPropagation(); w.classList.add('peek'); this.desk.after(3, () => w.classList.remove('peek')); });
  }

  private async play(line: SayLine, kind: string, lamps: HTMLElement[], box: HTMLElement, said: Said, stops: (() => void)[], over: () => boolean): Promise<void> {
    const d = this.desk, calm = settings.calm, gap = kind === 'stone' ? 0.42 : kind === 'river' ? 0.21 : 0.15;
    let hurry = false;
    if (line.hold === 'click') {
      const go = button('say-more', str('say.next'), () => { if (!hurry) hurry = true; else said.close(); }); go.dataset.k = 'say';
      box.append(go); box.classList.add('waits'); box.addEventListener('click', (e) => { if (e.target !== go) go.click(); });
      stops.push(onKeys((e) => { if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') && !(document.activeElement instanceof HTMLButtonElement && document.activeElement !== go)) { go.click(); return true; } return false; }));
    }
    await d.wait(calm ? 0.05 : kind === 'stone' ? 0.24 : 0.3);
    for (let i = 0; i < lamps.length && !over(); i++) {
      lamps[i].classList.add('lit'); line.onBeat?.(i);
      if (!hurry && i < lamps.length - 1) await d.wait(gap * (lamps[i].parentElement !== lamps[i + 1].parentElement ? 1.9 : 1));
    }
    if (over()) return;
    hurry = true; box.classList.add('said');
    if (line.hold === 'click') return;
    await d.wait(typeof line.hold === 'number' ? Math.max(line.hold, lamps.length > 1 ? 1.4 : 0.8) /* a word that is gone after half a second has not been said */ : Math.max(1.6, readingTime(line.romaji ?? toRomaji(line.text)) * 0.8));
    said.close();
  }
  /** Somebody is speaking. */
  get busy(): boolean { return this.open.length > 0; }
  closeAll(): void { for (const s of this.open.slice()) s.close(); }
}
