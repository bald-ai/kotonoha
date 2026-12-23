/**
 * Speech. Three peoples, three ways to put a word into the world (docs/STORY.md §1.3):
 *   stone     one sign cut into a small slab. It drops, tok, and simply stays there until its time is over
 *   river     a ribbon of water; one light for every sound, the sound underneath. It drifts away again
 *   lantern   a lit sign: katakana flickers on, letter by letter, and hums as long as they mean it
 * Every word can be pointed at: what she knows about it comes up by itself (sign card).
 */
import type { Anchor, Said, SayLine } from '../game/ports';
import { beats, toRomaji } from '../lang';
import { inkGlyph } from './brush';
import { onKeys, readingTime, type Desk } from './desk';
import { button, el, leave, svg } from './dom';
import { settings } from './settings';

interface Beat { text: string; sound: string; end: boolean }
const MARKS = /[。、！？!?…「」・\s\u2009]/;

/** Signs of a line, grouped by sound. Romaji is dealt out over the beats so that both lines light up together. */
function split(line: SayLine): Beat[][] {
  const out: Beat[][] = [];
  // A comma or a full stop ends a word just like a space does: ドア、ヨシ！
  for (const word of line.text.replace(/([、。！？…])(?=[^、。！？…」\s])/g, '$1 ').split(/[\s\u2009\u3000]+/)) {
    if (!word) continue;
    const row: Beat[] = []; let sofar = '', plain = '';
    for (const b of beats(word)) {
      if (MARKS.test(b)) { if (row.length) row[row.length - 1].text += b; else row.push({ text: b, sound: '', end: false }); continue; }
      plain += b; const now = toRomaji(plain), s = now.startsWith(sofar) ? now.slice(sofar.length) : now.slice(-2); sofar = now;
      row.push({ text: b, sound: s, end: false });
    }
    if (row.length) { row[row.length - 1].end = true; out.push(row); }
  }
  return out;
}

const RIBBON = 'M2 26C14 12 26 9 50 13S88 20 98 8L95 50 98 74C86 88 70 84 50 80S14 78 2 92L6 58Z';
const RIBBON_LONG = 'M1 14C14 5 26 3 50 6S88 11 99 3L97 50 99 87C86 96 70 95 50 93S14 91 1 98L3 52Z';

export class Speech {
  private readonly open: { close(): void }[] = [];
  constructor(private readonly desk: Desk) {}

  say(at: Anchor, line: SayLine): Said {
    const d = this.desk, kind = line.who === 'stone' || line.who === 'summit' ? 'stone' : line.who === 'lantern' || line.who === 'robot' ? 'lantern' : 'river';
    const rows = split(line), box = el('div', `say ${kind} ${line.who}`), body = el('div', 'say-body');
    const px = Math.round(parseFloat(getComputedStyle(document.documentElement).fontSize) * (kind === 'stone' ? 3.7 : line.text.length > 14 ? 1.72 : 2.1));
    const color = kind === 'stone' ? '#f3ead3' : kind === 'river' ? '#fbf6e8' : '#ffe9b0';
    const lamps: HTMLElement[] = [];
    let n = 0;
    for (const row of rows) {
      const w = el('span', 'say-word');
      const word = row.map((b) => b.text).join('').replace(/[。、！？!?…「」]/g, '');
      w.dataset.sign = word; w.dataset.k = `sign:${word}`;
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
    else if (heard && kind !== 'stone') { const own = rows.map((r) => r.map((b) => b.sound).join('')).join(' '); if (own !== heard.replace(/[!?.,…]/g, '').trim()) this.retune(body, heard); }
    const long = lamps.length > 13, ribbon = long ? RIBBON_LONG : RIBBON;
    if (long) box.classList.add('long');
    if (kind === 'river') box.append(svg('0 0 100 100', `<path class="rb-shade" d="${ribbon}"/><path class="rb-back" d="${ribbon}"/><path class="rb-line" d="${long ? 'M3 20C20 11 34 9 52 12S84 16 97 10' : 'M4 34C20 22 34 19 52 23S84 29 96 20'}"/>`, 'say-ribbon stretch'));
    else box.append(el('i', 'say-plate'));
    box.append(body);
    box.setAttribute('role', 'status'); box.setAttribute('aria-label', heard || line.text);
    const pin = d.pins.add(box, at, { dy: -0.5 });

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
    d.show(box);
    void this.play(line, kind, lamps, box, said, stops, () => over);
    return said;
  }

  private async play(line: SayLine, kind: string, lamps: HTMLElement[], box: HTMLElement, said: Said, stops: (() => void)[], over: () => boolean): Promise<void> {
    const d = this.desk, calm = settings.calm, gap = kind === 'stone' ? 0.42 : kind === 'river' ? 0.21 : 0.15;
    let hurry = false;
    if (line.hold === 'click') {
      const go = button('say-more', 'Go on', () => { if (!hurry) hurry = true; else said.close(); }); go.dataset.k = 'say';
      box.append(go);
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
    await d.wait(typeof line.hold === 'number' ? line.hold : Math.max(1.6, readingTime(line.romaji ?? toRomaji(line.text)) * 0.8));
    said.close();
  }
  /** Particles are written one way and heard another: put what is really heard under each word. */
  private retune(body: HTMLElement, heard: string): void {
    const parts = heard.split(/\s+/), words = [...body.children] as HTMLElement[];
    if (parts.length < words.length) return;
    // A particle stands alone in romaji ("neko wa") but sticks to its word in writing (ねこは): give its last beat the sound that is heard.
    let k = 0;
    for (const w of words) {
      const sounds = [...w.querySelectorAll<HTMLElement>('.say-sound')], own = sounds.map((s) => s.textContent ?? '').join(''); let got = parts[k++]?.replace(/[!?.,…]/g, '') ?? '';
      if (got === own) continue;
      // Eat further romaji words while they still spell what is written (suki + desu = すきです); the first one that differs is a particle.
      while (own !== got && parts[k] !== undefined) {
        const tail = parts[k].replace(/[!?.,…]/g, '');
        if (own.startsWith(got + tail)) { got += tail; k++; continue; }
        if (sounds.length > 1 && own.startsWith(got)) { sounds[sounds.length - 1].textContent = tail; k++; }
        break;
      }
    }
  }
  closeAll(): void { for (const s of this.open.slice()) s.close(); }
}
