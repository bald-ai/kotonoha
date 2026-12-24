/**
 * Speech, always shown, never heard (docs/STORY.md §1.3).
 *   Stone Folk    one sign, cut into the ground in front of them. It stays. A word the wind has taken leaves an empty square.
 *   River Folk    what is heard, beat by beat, above the hiragana. It fades.
 *   Lantern Folk  the same with katakana. It flickers.
 *
 *   const small = g.speaker({ id: 'small', name: 'the small stone', folk: 'stone', at: stone, stamps: [[-9.6, 0, 3.6], [-8.8, 0, 3.9]], keeps: ['大'] });
 *   await small.say('山');
 *   const nagi = g.speaker({ id: 'nagi', name: 'Nagi', folk: 'river', at: { pos: otter.pos, lift: 1.9 } });
 *   await nagi.say('n.first');                       // a checked line from src/lang/lines.ts
 *   await nagi.say({ text: 'かわ', romaji: 'kawa' });
 *
 * Lines wait for each other. Nothing locks her: she can walk away in the middle, and a line that is far behind her closes itself.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { heardBeats, spoken } from '../lang';
import type { V3 } from '../kit/geo';
import { scriptOfText, signsIn, wordsIn } from './dict';
import { game } from './game';
import type { Said, SayLine, Speaker } from './ports';
import { whereTo, type Stage, type Where } from './stage';

export interface SpeakerDef {
  id: string;
  /** English, for the list of what was said. */
  name: string;
  folk: Speaker;
  /** The mouth: where bubbles point to. */
  at: Where;
  /** Stone Folk: where they cut their signs, one after another, the oldest is used again. */
  stamps?: readonly V3[];
  /** PI / 2: he cuts into an upright stone face instead of the ground. */
  stampLean?: number;
  stampSize?: number;
  /** Stone Folk: words the wind did not get. Everything else leaves an empty square until she knows it. */
  keeps?: readonly string[];
  /** Pitch of the little voice, semitones. */
  pitch?: number;
  /** false: no notes. Otherwise every kana sounds its own note (docs/AUDIO.md): て が み is D A B, so what people say is a small tune. */
  notes?: false;
  /** Called as each beat is heard: n, the sign that carries it, the whole line. For rings on water, stones that pop up. */
  beat?: (n: number, sign: string, line: string) => void;
}
export interface FreeLine { text: string; romaji?: string; words?: readonly string[]; hold?: number | 'click' }
const p = new Vector3();

export class Voice {
  /** Which of its places the next sign goes to (stone folk with `stamps`). Set it when a sign has a place of its own. */
  n = 0;
  private open: Said | null = null;
  /** What it said last. */
  private last: { at: Where; line: SayLine; spot: V3 | null } | null = null;
  constructor(readonly stage: Stage, readonly def: SpeakerDef) {}
  private static queue = new WeakMap<Stage, Promise<void>>();

  /** One line: a sign for stone people, an id of src/lang/lines.ts, or free text. Resolves when it has been said (stone) or read. */
  say(line: string | FreeLine, o: { now?: boolean; hold?: number | 'click' } = {}): Promise<void> {
    const run = () => this.speak(line, o);
    if (o.now) return run();
    const q = (Voice.queue.get(this.stage) ?? Promise.resolve()).then(run);
    Voice.queue.set(this.stage, q);
    return q;
  }
  private async speak(line: string | FreeLine, o: { hold?: number | 'click' }): Promise<void> {
    const d = this.def, st = this.stage, l: FreeLine = typeof line !== 'string' ? line : /^[a-z]/.test(line) ? spoken(line) : { text: line };
    if (d.folk === 'stone') { await this.cut(l.text); return; }
    const units = heardBeats(l.text, l.romaji).flat().map((b) => signsIn(b.text).join('')); // counted exactly as the bubble counts them
    const ids = l.words ?? wordsIn(l.text), at = 'pos' in d.at ? { pos: d.at.pos, lift: (d.at.lift ?? 0) + (d.at.offset?.[1] ?? 0) } : d.at;
    const say: SayLine = { who: d.folk, text: l.text, ...(l.romaji !== undefined ? { romaji: l.romaji } : {}), words: l.text.split(/[\s　]+/).map((t) => ({ text: t })), ...((o.hold ?? l.hold) !== undefined ? { hold: o.hold ?? l.hold } : {}), onBeat: (n) => {
        const sign = units[n] ?? '', pan = st.pan(d.at), note = d.notes !== false && !!sign && scriptOfText(sign) !== 'kanji';
        audio.sfx('say', { who: voice(d.folk), pan, gain: note ? 0.5 : 1, pitch: (d.pitch ?? 0) + ((n * 5) % 7) - 3 }); if (note) audio.beat(sign, 0.55, pan);
        d.beat?.(n, sign, l.text);
      } };
    st.saidHere.push({ at, line: say }); if (st.saidHere.length > 40) st.saidHere.shift();
    game.lex.see(l.text, `${st.place}:${d.id}.${l.text.replace(/[\s、。！？…]/g, '').slice(0, 6)}`, { heard: true, words: ids }); // another sentence is another clue
    this.open?.close(); this.last = { at, line: say, spot: null };
    const s = game.ui.say(at, say); this.open = s;
    let over = false;
    void s.done.then(() => { over = true; });
    // She has walked away: don't talk behind her back.
    void st.ctx.until(() => over || p.copy(whereTo(d.at, p)).distanceTo(st.ctx.player.pos) > 16).then(() => { if (!over) s.close(); });
    await s.done;
    this.open = null;
  }
  /** Stone Folk. */
  private async cut(text: string): Promise<void> {
    const d = this.def, st = this.stage, spots = d.stamps ?? [], sign = signsIn(text)[0] ?? '', taken = !!sign && !(d.keeps ?? []).includes(sign) && !game.lex.knows(sign);
    whereTo(d.at, p);
    const at: V3 = spots.length ? spots[this.n % spots.length] : [p.x + 0.2 + (this.n % 2) * 0.75, st.ctx.player.pos.y, p.z + 0.9 + (this.n % 3) * 0.12];
    this.n++;
    this.last = { at, line: { who: 'stone', text: taken ? '' : text, romaji: '' }, spot: at };
    await st.signs.stamp(text, at, { ...(d.stampSize ? { size: d.stampSize } : {}), ...(d.stampLean ? { lean: d.stampLean } : {}), taken, where: d.id });
    st.saidHere.push({ at, line: { who: 'stone', text: taken ? '' : text, romaji: '' } });
    await st.ctx.wait(0.5);
  }
  /**
   * The last thing it said here, once more, because she asked by bowing to it. Nothing waits for it, nothing in the place answers to it, and it counts as no new clue.
   * Stone people look at what they have cut: the place comes back. null = it has said nothing yet, or is just speaking.
   */
  again(): { spot: V3 | null } | null {
    const l = this.last; if (!l || this.open) return null; if (l.spot) return l;
    const { onBeat: _, hold: __, ...line } = l.line, d = this.def, st = this.stage, units = heardBeats(line.text, line.romaji).flat().map((b) => signsIn(b.text).join(''));
    const s = game.ui.say(l.at, { ...line, onBeat: (n) => { const sign = units[n] ?? '', pan = st.pan(d.at), note = d.notes !== false && !!sign && scriptOfText(sign) !== 'kanji'; audio.sfx('say', { who: voice(d.folk), pan, gain: note ? 0.4 : 0.8, pitch: (d.pitch ?? 0) + ((n * 5) % 7) - 3 }); if (note) audio.beat(sign, 0.45, pan); } });
    this.open = s; void s.done.then(() => { if (this.open === s) this.open = null; }); void st.ctx.until(() => this.open !== s || st.ctx.gone || p.copy(whereTo(d.at, p)).distanceTo(st.ctx.player.pos) > 16).then(() => { if (this.open === s) s.close(); });
    return l;
  }
  /** Stop in the middle of the line. */
  hush(): void { this.open?.close(); }
}
const voice = (f: Speaker): 'stone' | 'river' | 'lantern' | 'robot' | 'frog' | 'fox' => (f === 'child' ? 'lantern' : f === 'summit' ? 'stone' : f);
