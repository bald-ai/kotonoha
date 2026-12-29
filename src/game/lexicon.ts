/**
 * Lexicon: what she has met, noted down, and knows. Pure logic, saved in the engine's store, no pictures.
 *
 *   lex.see('山', 'a1.trailhead:milestone');                // a sign in the world came into the picture
 *   lex.see('かわ', 'a2.ferry:nagi', { heard: true });       // a word, written and heard
 *   lex.guess('山', 'hill');                                 // her own note
 *   lex.confirm(['山', '川', '木'], 'a1.trailhead:valley');  // the wind agreed
 *   lex.lookup('山')                                         // what a tooltip may show right now
 *
 * A SITUATION is 'place:name'. Two different names are two different situations. GATE B5 wants at least two of them for every sign
 * before it is confirmed, and one in a later place afterwards; ledger() shows what really happened in play. Names that start with ~
 * (a leaf in the bag, a tag) are remembered but are no clue, so they don't count.
 *
 * TWO FACES. A word has a written face (山) and a spoken one (やま, yama). She learns them in different acts and must find out by herself
 * that they are one word, so a leaf or a slip with 山 never shows a sound, and yama never shows a meaning, until both faces are known. Then they become one page.
 * (The large card and the notebook tell both voices of a kanji from the start, for the eye: src/ui/voices.ts. No riddle asks for them.)
 */
import { COUNT_SIGNS, isKanji, kanji, toRomaji } from '../lang';
import type { SceneId } from '../lang/types';
import type { Store } from '../core/store';
import { entry, entryOf, hasEntry, meaningOfSign, sameSpelling, scriptOf, scriptOfText, SECRET, signsIn, soundOfSign, twinOf, wordsIn, type Entry } from './dict';
import type { BookPlace, BookWord, SignView } from './ports';

interface Rec { /** order of meeting */ n: number; /** situations, in order */ at: string[]; /** confirmed in */ ok?: string; /** … and when, in the same order */ c?: number; /** came back later in */ u?: string[]; /** clues there were when she confirmed it, looked at or not */ h?: number; /** she joined it herself, from these */ p?: string }
interface WordRec extends Rec { /** 1 = met written with kanji, 2 = met in kana, 4 = heard */ f: number; /** the written face is known since */ k?: string; /** the spoken face is known since */ m?: string }
interface Save { v: number; n: number; signs: Record<string, Rec>; words: Record<string, WordRec>; notes: Record<string, string>; open: string[] }
const KANJI_FACE = 1, KANA_FACE = 2, HEARD = 4;
const init = (): Save => ({ v: 1, n: 0, signs: {}, words: {}, notes: {}, open: [] });

export interface LedgerRow {
  sign: string; script: string; meaning: string; first: string; others: string[]; confirmed: string; usedLater: string[];
  /** When she met it and when she knew it, counted in things that happened. 0 = never. */
  met: number; known: number;
  /** Different situations in front of her before it was confirmed, whether she looked at them or not. */
  offered: number;
  /** She made it herself: from these signs. */
  made: string;
  /** What GATE B5 would say about it. */
  problems: string[];
}
export const placeOf = (situation: string): SceneId => situation.split(':')[0] as SceneId;
const isClue = (situation: string): boolean => !situation.includes(':~');

export class Lexicon {
  constructor(private readonly store: Pick<Store, 'section' | 'touch'>, private readonly changed: () => void = () => { /* nobody listens */ }) {}
  /** Always the live section: loading or resetting a save swaps the object. */
  private get d(): Save { return this.store.section('lexicon', init); }
  private touch(): void { this.store.touch(); this.changed(); }
  /** Set by the game: where a sign stands in this place, for the ledger. */
  around: (sign: string) => readonly string[] = () => [];

  // ───────────────────────────────────────── meeting

  /** Has this sign been in front of her in this place? */
  metIn(sign: string, place: string): boolean { const r = this.d.signs[sign], p = `${place}:`; return !!r && (r.at.some((s) => s.startsWith(p)) || !!r.u?.some((s) => s.startsWith(p))); }
  /**
   * Something Japanese is in front of her. Records every sign in it and the words it is made of (found by themselves in a spaced line;
   * pass `words` when a spelling is ambiguous). Returns true when anything was new. Call it as often as you like.
   */
  see(text: string, situation: string, o: { heard?: boolean; words?: readonly string[] } = {}): boolean {
    const d = this.d, face = (text ? (scriptOfText(text) === 'kanji' ? KANJI_FACE : KANA_FACE) : 0) | (o.heard ? HEARD : 0);
    let news = false;
    for (const c of signsIn(text)) if (this.mark(d.signs, c, situation, () => ({ n: ++d.n, at: [] }))) news = true;
    for (const id of o.words ?? wordsIn(text)) {
      if (this.hidden(id)) continue;
      const e = entry(id);
      // One loose kana is a sound, not a word: き in a corner doesn't mean "tree".
      if (!o.words && scriptOf(e.kana) && text === e.kana && [...text].length === 1) continue;
      if (this.mark(d.words, e.id, situation, () => ({ n: ++d.n, at: [], f: 0 }))) news = true;
      const r = d.words[e.id];
      if ((r.f | face) !== r.f) { r.f |= face; news = true; }
    }
    if (news) this.touch();
    return news;
  }
  /** She needs what she has learned: the letter, a sign on the way. Counts for what she has met already, and brings nothing new into the notebook. */
  use(text: string, situation: string): void {
    const d = this.d; let news = false;
    for (const c of signsIn(text)) if (d.signs[c] && this.mark(d.signs, c, situation, () => d.signs[c])) news = true;
    for (const id of wordsIn(text)) { const e = entry(id); if (!this.hidden(id) && d.words[e.id] && this.mark(d.words, e.id, situation, () => d.words[e.id])) news = true; }
    if (news) this.touch();
  }
  /** Words she only hears: romaji without signs. */
  hear(ids: readonly string[], situation: string): boolean { return this.see('', situation, { heard: true, words: ids }); }
  private mark<R extends Rec>(list: Record<string, R>, key: string, situation: string, make: () => R): boolean {
    const r = (list[key] ??= make());
    if (r.at.includes(situation) || r.u?.includes(situation)) return false;
    if (!r.ok) { if (r.at.length >= 12) return false; r.at.push(situation); return true; }
    const u = (r.u ??= []), p = placeOf(situation); // that it comes back is worth remembering, not how often
    if (u.filter((x) => placeOf(x) === p).length >= 3) return false;
    u.push(situation); return true;
  }

  // ───────────────────────────────────────── her own notes

  /** `key`: what is written there (山, やま, か), or the id of a page of the book. '' removes the note. */
  guess(key: string, text: string): void {
    const t = this.faceOf(key), g = text.trim().slice(0, 40), d = this.d;
    if ((d.notes[t] ?? '') === g) return;
    if (g) d.notes[t] = g; else delete d.notes[t];
    this.touch();
  }
  guessOf(key: string): string { return this.d.notes[this.faceOf(key)] ?? ''; }
  private faceOf(key: string): string {
    if (key.endsWith('~')) return entry(key.slice(0, -1)).kana;
    return !scriptOf(key[0]) && hasEntry(key) ? this.glyphOf(entry(key)) : key;
  }

  // ───────────────────────────────────────── knowing

  /**
   * The world has agreed. '山' → what it means. 'かわ', 'コーヒー' → what the word means, and the sound of every sign in it. 'か' → its sound.
   * Returns the pages of the book that are new or have grown, for the stamp.
   */
  confirm(texts: readonly string[], situation: string): BookWord[] {
    const d = this.d, out: BookWord[] = [];
    for (const t of texts) {
      this.see(t, situation);
      const signs = signsIn(t), one = signs.length === 1 && [...t].length === 1;
      for (const c of signs) if (one || scriptOf(c) !== 'kanji') this.ok(c, situation);
      if (one && scriptOf(t) !== 'kanji') continue;
      const e = this.pick(t), r = e && !this.hidden(e.id) ? d.words[e.id] : undefined;
      if (e && r) {
        const face = scriptOfText(t) === 'kanji' ? 'k' : 'm';
        if (r[face]) continue;
        r[face] = situation; r.ok ??= situation;
        out.push(this.page(e, this.linked(e) ? 'both' : face));
      } else if (one) out.push(this.signPage(t));
    }
    this.touch();
    return out;
  }
  private ok(char: string, situation: string): void {
    const r = this.d.signs[char]; if (!r || r.ok) return;
    r.ok = situation; r.c = ++this.d.n; r.h = new Set([...r.at, ...this.around(char)].filter((x) => x !== situation && isClue(x))).size;
  }
  /** She joined these into this sign: for the ledger, it was not a riddle with clues. */
  made(char: string, parts: readonly string[], situation: string): void { this.see(char, situation); const r = this.d.signs[char]; if (r) r.p ??= parts.join('+'); }
  /** Told, not found out: the whole table of sounds in the sky (II-F). The ledger lists these apart, they were never a riddle. */
  gift(texts: readonly string[], situation: string): BookWord[] {
    const s = this.d.signs, news = texts.flatMap((t) => signsIn(t)).filter((c) => !s[c]?.ok), out = this.confirm(texts, situation);
    for (const c of news) if (s[c]?.ok === situation) s[c].p ??= 'given';
    return out;
  }
  /** Somebody told her what a spoken word means (or that these two faces belong together), outside a set. */
  tell(id: string, situation: string): void {
    const e = entry(id);
    this.hear([e.id], situation);
    const r = this.d.words[e.id]; if (r) { r.m ??= situation; r.ok ??= situation; }
    this.touch();
  }
  /** Somebody said out loud what a kanji is called (yo-ru! at the picture 夜): its sound slot fills. Only when she knows the picture. Returns true when it was new. */
  sound(text: string, situation: string): boolean {
    const e = this.pick(text) ?? entryOf(text), r = e && this.d.words[e.id];
    if (!e || !r?.k || r.m || this.hidden(e.id)) return false;
    this.tell(e.id, situation);
    return true;
  }
  /** Kanji: its meaning. Kana: its sound. Word (as written, or its id): its meaning. */
  knows(key: string): boolean {
    const d = this.d;
    if ([...key].length === 1 && scriptOf(key)) return !!d.signs[key]?.ok;
    if (hasEntry(key)) { const r = d.words[entry(key).id]; return !!(r?.k || r?.m); }
    const e = this.pick(key), r = e && d.words[e.id];
    return !!r && !!(scriptOfText(key) === 'kanji' ? r.k : r.m);
  }
  met(key: string): boolean { const d = this.d; return !!d.signs[key] || !!d.words[hasEntry(key) ? entry(key).id : (this.pick(key)?.id ?? '')]; }
  /** From the Elders on, Tegami is a word like any other. */
  unlock(id: string): void { if (!this.d.open.includes(id)) { this.d.open.push(id); this.touch(); } }
  /** Is this word still only a name to her? */
  isSecret(id: string): boolean { return this.hidden(id); }
  private hidden(id: string): boolean { return SECRET.has(id) && !this.d.open.includes(id); }
  private linked(e: Entry): boolean { const r = this.d.words[e.id]; return !!r?.k && !!r.m; }
  /** Which word is written like this? Among words spelled the same, the one she knows, then the one she has met. */
  private pick(text: string): Entry | undefined {
    const l = sameSpelling(text), w = this.d.words;
    return l.length < 2 ? entryOf(text) : (l.find((e) => w[e.id]?.m) ?? l.find((e) => w[e.id]) ?? l[0]);
  }

  /** How many words she knows, by whichever face. */
  known(): number { return Object.values(this.d.words).filter((w) => w.k || w.m || w.ok).length; }
  /** Kanji she knows, oldest first: the leaves she always carries. */
  knownKanji(): string[] { const s = this.d.signs; return Object.keys(s).filter((c) => s[c].ok && scriptOf(c) === 'kanji').sort((a, b) => s[a].n - s[b].n); }
  kana(): { hira: ReadonlySet<string>; kata: ReadonlySet<string> } {
    const hira = new Set<string>(), kata = new Set<string>(), s = this.d.signs;
    for (const c in s) if (s[c].ok && scriptOf(c) !== 'kanji') (scriptOf(c) === 'kata' ? kata : hira).add(c);
    return { hira, kata };
  }
  /** Can she read this aloud? */
  canRead(text: string): boolean { return signsIn(text).every((c) => scriptOf(c) !== 'kanji' && this.knows(c)); }

  // ───────────────────────────────────────── what may be shown

  /** Everything the interface may show about a sign or a written word. null = never met. */
  lookup(text: string): SignView | null {
    const d = this.d, note = d.notes[text], one = [...text].length === 1 ? scriptOf(text) : null;
    if (one) {
      const r = d.signs[text];
      if (!r) return null;
      const v: Mutable<SignView> = { glyph: text, script: one, state: r.ok ? 'known' : note ? 'guessed' : 'seen' };
      if (note) v.guess = note;
      if (!r.ok) return v;
      if (one === 'kanji') {
        const k = kanji(text), e = entryOf(text);
        v.meaning = meaningOfSign(text) || e?.meaning;
        if (k) v.story = k.story.text;
        if (e && !this.hidden(e.id) && this.linked(e)) { v.sound = kanjiSound(text, e); v.links = [e.kana]; }
      } else {
        v.sound = soundOfSign(text);
        const t = twinOf(text); if (t && this.knows(t)) v.links = [t];
      }
      return v;
    }
    const e = this.pick(text);
    if (!e) return null;
    if (this.hidden(e.id)) return e.id === 'tegami' && scriptOfText(text) !== 'kanji' ? { glyph: text, script: scriptOfText(text), state: 'known', sound: 'Tegami' } : null;
    const r = d.words[e.id], written = scriptOfText(text) === 'kanji';
    if (!r || !(r.f & (written ? KANJI_FACE : KANA_FACE | HEARD))) return null;
    const known = !!(written ? r.k : r.m), v: Mutable<SignView> = { glyph: text, script: scriptOfText(text), state: known ? 'known' : note ? 'guessed' : 'seen' };
    if (note) v.guess = note;
    if (known) v.meaning = e.meaning;
    if (written ? this.linked(e) : this.sounds(e, r)) v.sound = e.romaji;
    if (this.linked(e)) v.links = [written ? e.kana : e.kanji];
    return v;
  }
  /** She has heard it, or can read all of it. */
  private sounds(e: Entry, r: WordRec): boolean { return !!(r.f & HEARD) || this.canRead(e.kana); }
  /** The way she met it first. In Act I that is 休, not 休む. */
  private glyphOf(e: Entry): string {
    const f = this.d.words[e.id]?.f ?? 0;
    if (!e.kanji || !(f & KANJI_FACE)) return e.kana;
    const c = [...e.kanji];
    return c.length > 1 && !this.d.words[e.id]?.m && c.slice(1).every((x) => scriptOf(x) !== 'kanji') ? c[0] : e.kanji;
  }

  /** One page of the book. face: k = the written side alone, m = the spoken side alone, both = they have found each other. */
  private page(e: Entry, face: 'k' | 'm' | 'both'): BookWord {
    const r = this.d.words[e.id], glyph = face === 'm' ? e.kana : this.glyphOf(e), note = this.d.notes[glyph] ?? '', known = !!(face === 'k' ? r.k : r.m);
    const w: Mutable<BookWord> = { id: face === 'm' && r.f & KANJI_FACE ? e.id + '~' : e.id, glyph, state: known ? 'known' : note ? 'guessed' : 'seen', guess: note, scenes: places(r) };
    if (face !== 'm' && e.kanji) w.kanji = e.kanji;
    if (face !== 'k') { if (r.f & KANA_FACE) w.kana = e.kana; if (this.sounds(e, r)) w.romaji = e.romaji; }
    if (!known) return w;
    w.meaning = e.meaning;
    if (e.literal && face !== 'm') w.literal = e.literal;
    if (e.note && !SECRET.has(e.id)) w.note = e.note;
    const k = face !== 'm' ? kanji([...e.kanji][0]) : undefined;
    // the note carries the truth behind a memory trick (花: the bottom is there for its sound), so it comes along unless the word has its own
    if (k && signsIn(e.kanji).filter((c) => scriptOf(c) === 'kanji').length === 1) { w.story = k.story.text; if (k.note && !w.note && !SECRET.has(e.id)) w.note = k.note; }
    return w;
  }
  /** A kanji that is no word of its own in this game (岩, 閂) still gets a page. */
  private signPage(char: string): BookWord {
    const r = this.d.signs[char], k = kanji(char), note = this.d.notes[char] ?? '', w: Mutable<BookWord> = { id: char, glyph: char, kanji: char, state: r?.ok ? 'known' : note ? 'guessed' : 'seen', guess: note, scenes: places(r) };
    if (r?.ok && k) { w.meaning = k.meanings[0]; w.story = k.story.text; if (k.note) w.note = k.note; }
    return w;
  }
  /** The page of the book for something written: 山, やま, コーヒー. */
  pageOf(text: string): BookWord | null {
    const e = this.pick(text), r = e && !this.hidden(e.id) ? this.d.words[e.id] : undefined;
    if (e && r) return this.page(e, this.linked(e) ? 'both' : scriptOfText(text) === 'kanji' ? 'k' : 'm');
    return this.d.signs[text] && scriptOf(text) === 'kanji' ? this.signPage(text) : null;
  }
  /** Everything she has met, grouped by the place where she met it first. */
  book(list: readonly { readonly place: SceneId; readonly title: string; readonly act: number }[]): BookPlace[] {
    const d = this.d, rows: { n: number; place: SceneId; w: BookWord }[] = [];
    for (const id in d.words) {
      const r = d.words[id], e = entry(id);
      if (e.small || !r.at.length) continue;
      const add = (face: 'k' | 'm' | 'both') => rows.push({ n: r.n, place: placeOf(r.at[0]), w: this.page(e, face) });
      if (this.linked(e)) add('both'); else { if (r.f & KANJI_FACE) add('k'); if (r.f & (KANA_FACE | HEARD)) add('m'); }
    }
    for (const c in d.signs) if (kanji(c) && d.signs[c].at.length) { const e = entryOf(c); if (!e || !((d.words[e.id]?.f ?? 0) & KANJI_FACE)) rows.push({ n: d.signs[c].n, place: placeOf(d.signs[c].at[0]), w: this.signPage(c) }); }
    rows.sort((a, b) => a.n - b.n);
    return list.map((p) => ({ place: p.place, title: p.title, act: p.act, words: numbersInOrder(rows.filter((r) => r.place === p.place).map((r) => r.w)) })).filter((p) => p.words.length > 0);
  }
  // ───────────────────────────────────────── the ledger (docs/GATE.md §5)

  /** Every sign she has met, with its history in this playthrough. */
  ledger(): LedgerRow[] {
    const s = this.d.signs;
    return Object.keys(s).sort((a, b) => s[a].n - s[b].n).map((c) => {
      const r = s[c], done = r.ok ?? '', before = r.at.filter((x) => x !== done && isClue(x)), later = (r.u ?? []).filter(isClue), problems: string[] = [];
      const offered = Math.max(before.length, r.h ?? 0);
      if (done && !r.p && offered < 2) problems.push(`${offered} situation(s) before it was confirmed, needs 2`);
      if (done && !later.some((x) => placeOf(x) !== placeOf(done))) problems.push('does not come back in a later place');
      return { sign: c, script: scriptOf(c) ?? '', meaning: meaningOfSign(c) || soundOfSign(c), first: before[0] ?? r.at[0] ?? '', others: before.slice(1), confirmed: done, usedLater: later, met: r.n, known: r.c ?? 0, offered, made: r.p ?? '', problems };
    });
  }
}
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
const places = (r: Rec | undefined): SceneId[] => { const out: SceneId[] = []; for (const x of [...(r?.at ?? []), ...(r?.u ?? [])]) { const p = placeOf(x); if (!out.includes(p)) out.push(p); } return out; };
/** Which number a page is about: 一 and 一つ 0, 二 1 … Everything else, also 一人 or 一枚, is -1. */
const numberOf = (w: BookWord): number => { const l = [...(w.kanji ?? '')].filter(isKanji); return l.length === 1 ? COUNT_SIGNS.indexOf(l[0]) : -1; };
/** She meets 二 before 一. In the notebook the numbers of a place stand side by side in their order, where the first of them stood. */
export function numbersInOrder(words: readonly BookWord[]): BookWord[] {
  const at = words.findIndex((w) => numberOf(w) >= 0), rest = words.filter((w) => numberOf(w) < 0); if (at < 0) return [...words];
  return [...rest.slice(0, at), ...words.filter((w) => numberOf(w) >= 0).sort((a, b) => numberOf(a) - numberOf(b)), ...rest.slice(at)];
}
/** 山 → yama; 休 (yasumu, 休む) → only its own part: yasu. */
const kanjiSound = (char: string, e: Entry): string => { const k = kanji(char)?.readings[0]; return e.kanji === char || !k ? e.romaji : toRomaji(k.kana); };
