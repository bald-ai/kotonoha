/**
 * Where everything is met. The order of PLACES is the order of play; the detours stand behind the road.
 * Used by the Leafbook (what is new here), by the ledgers, and by the test that proves she can read the Letter.
 */
import { isHira, isKanji, isKata } from './kana';
import { KANJI } from './kanji';
import { LETTER } from './letter';
import { WORDS, word, type Word } from './words';
import type { Act, SceneId } from './types';

export interface Place {
  id: SceneId;
  act: Act;
  title: string;
  /** A detour behind this place of the road. Whoever does not take it misses nothing: every word the road or the Letter needs has its home on the road. */
  after?: SceneId;
}

export const PLACES: readonly Place[] = [
  { id: 'prologue', act: 0, title: 'The Wind' },
  { id: 'a1.trailhead', act: 1, title: 'Trailhead' },
  { id: 'a1.shrine', act: 1, title: 'Shrine of Sun and Moon' },
  { id: 'a1.grove', act: 1, title: 'The Grove' },
  { id: 'a1.terraces', act: 1, title: 'Rice terraces' },
  { id: 'a1.gate', act: 1, title: 'The Great Gate' },
  { id: 'a2.ferry', act: 2, title: 'The Ferry' },
  { id: 'a2.pools', act: 2, title: 'Echo Pools' },
  { id: 'a2.theatre', act: 2, title: 'The Paper Theatre' },
  { id: 'a2.garden', act: 2, title: 'Two Chickens in the Garden' },
  { id: 'a2.finale', act: 2, title: 'Fireworks over the river' },
  { id: 'a3.cablecar', act: 3, title: 'Cable car' },
  { id: 'a3.street', act: 3, title: 'Shop street' },
  { id: 'a3.robot', act: 3, title: 'The Robot' },
  { id: 'a3.market', act: 3, title: 'Christmas market' },
  { id: 'a4.seasons', act: 4, title: 'Garden of Four Seasons' },
  { id: 'a4.steles', act: 4, title: 'The Steles' },
  { id: 'a4.elders', act: 4, title: 'The Three Elders' },
  { id: 'a4.tree', act: 4, title: 'The Tree of Words' },
  // Detours stand at the end: their words are new wherever she meets them first, and no place of the road counts on them.
  { id: 'a1.quarry', act: 1, title: 'The quarry', after: 'a1.terraces' },
  { id: 'a2.bamboo', act: 2, title: 'The bamboo', after: 'a2.theatre' },
  { id: 'a2.weather', act: 2, title: 'The weather house', after: 'a2.finale' },
  { id: 'a3.office', act: 3, title: 'Lost property', after: 'a3.cablecar' },
  { id: 'a3.nighttrain', act: 3, title: 'The night train', after: 'a3.market' },
  { id: 'a4.teahouse', act: 4, title: 'The tea house', after: 'a4.steles' },
];

/** The road: what everybody walks. */
export const ROAD: readonly SceneId[] = PLACES.filter((p) => p.after === undefined).map((p) => p.id);
/** The road and every detour. */
export const ALL_PLACES: readonly SceneId[] = PLACES.map((p) => p.id);

const RANK: ReadonlyMap<SceneId, number> = new Map(PLACES.map((p, i) => [p.id, i]));

/** Where the picture of this word is met, given the places that exist. undefined = nowhere yet. */
export function kanjiHome(w: Word, places: readonly SceneId[] = ALL_PLACES): SceneId | undefined {
  if (w.kanjiAt !== undefined && places.includes(w.kanjiAt)) return w.kanjiAt;
  return w.spineKanjiAt !== undefined && places.includes(w.spineKanjiAt) ? w.spineKanjiAt : undefined;
}

/** Where its sound is met. */
export function kanaHome(w: Word, places: readonly SceneId[] = ALL_PLACES): SceneId | undefined {
  if (w.kanaAt !== undefined && places.includes(w.kanaAt)) return w.kanaAt;
  return w.spineKanaAt !== undefined && places.includes(w.spineKanaAt) ? w.spineKanaAt : undefined;
}

/** What is new in this place: pictures, sounds, words. For the Leafbook and the designers. */
export function newIn(place: SceneId, places: readonly SceneId[] = ALL_PLACES): { kanji: string[]; signs: string[]; words: Word[] } {
  const kanji = KANJI.filter((k) => k.scene === place).map((k) => k.char);
  const words = WORDS.filter((w) => kanaHome(w, places) === place);
  const before = new Set<string>();
  const here = new Set<string>();
  for (const w of WORDS) {
    const h = kanaHome(w, places);
    if (h === undefined) continue;
    const r = RANK.get(h) ?? 0;
    const target = r < (RANK.get(place) ?? 0) ? before : r === RANK.get(place) ? here : undefined;
    if (target) for (const c of w.kana) if (isHira(c) || isKata(c)) target.add(c);
  }
  return { kanji, signs: [...here].filter((c) => !before.has(c)), words };
}

export interface LetterProof {
  line: string;
  text: string;
  word: string;
  /** where each kanji in the word was met */
  kanji: ReadonlyArray<{ char: string; at: SceneId | undefined }>;
  /** where the sound was met */
  sound: SceneId | undefined;
  ok: boolean;
}

/**
 * Proof that she can read the Letter: for every word, where its kanji and its sound were met, counting only `places`.
 * Kanji that belong to a compound met later (手 and 紙 in 手紙) count from their own homes as well.
 */
export function letterProof(places: readonly SceneId[] = ALL_PLACES): LetterProof[] {
  const homeOf = (char: string): SceneId | undefined => {
    const homes: SceneId[] = [];
    for (const w of WORDS) {
      if (!w.kanji?.includes(char)) continue;
      const h = kanjiHome(w, places);
      if (h !== undefined) homes.push(h);
    }
    const k = KANJI.find((x) => x.char === char);
    if (k && places.includes(k.scene)) homes.push(k.scene);
    return homes.sort((a, b) => (RANK.get(a) ?? 0) - (RANK.get(b) ?? 0))[0];
  };
  const out: LetterProof[] = [];
  for (const l of LETTER) {
    for (const t of l.tokens) {
      if (t.word === undefined) continue;
      const w = word(t.word);
      const kanji = [...t.text].filter(isKanji).map((char) => ({ char, at: homeOf(char) }));
      const sound = kanaHome(w, places);
      out.push({ line: l.id, text: t.text, word: t.word, kanji, sound, ok: sound !== undefined && kanji.every((k) => k.at !== undefined) });
    }
  }
  return out;
}
