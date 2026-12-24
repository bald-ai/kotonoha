/** A game that knows a few things, for the lab. */
import type { BookPlace, BookWord, GamePort, LeafView, SignView } from '../../game/ports';
import { bus } from '../../core/events';
import { fuse, KANJI, kanji, WORDS } from '../../lang';

const guess = new Map<string, string>([['木', 'tree'], ['川', '']]);
const known = new Set(['山', '日', '月', '火', '水', '明', '林', '人']);
const wordOf = (g: string) => WORDS.find((w) => w.kanji === g || w.kana === g);
const word = (g: string, place: BookPlace['place'], sound = true): BookWord => {
  const w = wordOf(g), k = [...g].length === 1 ? kanji(g) : undefined, on = known.has(g);
  return { id: w?.id ?? g, glyph: g, kanji: g, ...(on && sound && w ? { kana: w.kana, romaji: w.romaji } : {}), ...(on ? { meaning: w?.meaning ?? k?.meanings[0], story: k?.story.text, note: k?.note } : {}), state: on ? 'known' : guess.get(g) ? 'guessed' : 'seen', guess: guess.get(g) ?? '', scenes: [place, 'a1.shrine'] };
};
const FULL = /full/.test(location.hash);
if (FULL) { for (const w of WORDS) known.add(w.kanji ?? w.kana); for (const k of KANJI) known.add(k.char); }
export function mockGame(): GamePort {
  const lookup = (t: string): SignView | null => { const k = kanji(t), w = wordOf(t); if (!k && !w) return null; return known.has(t) ? { glyph: t, script: 'kanji', state: 'known', meaning: k?.meanings[0] ?? w?.meaning, sound: w?.romaji, story: k?.story.text } : { glyph: t, script: 'kanji', state: guess.get(t) ? 'guessed' : 'seen', ...(guess.get(t) ? { guess: guess.get(t) } : {}) }; };
  const leaves: LeafView[] = [...'山川木人日月火水明'].map((g, i): LeafView => ({ id: known.has(g) ? `*${g}` : `leaf.${g}`, kind: 'leaf', glyph: g, script: 'kanji', isNew: i === 2, here: i === 1 || i === 2 }));
  let held: string | null = null;
  return {
    leaves: () => leaves, hold: (id) => { held = id; bus.emit('hand:changed', { id }); }, held: () => held, over: (_x, y) => (y < innerHeight * 0.5 ? 'the tall tree' : null), drop: (_id, _x, y) => y < innerHeight * 0.5, canJoin: () => true,
    join: (ids) => { const p = ids.map((i) => leaves.find((l) => l.id === i)?.glyph ?? ''), f = fuse(p); if (!f) return { reason: 'These two have nothing to say to each other.' }; if (!leaves.some((l) => l.glyph === f.result)) { known.add(f.result); leaves.push({ id: `*${f.result}`, kind: 'leaf', glyph: f.result, script: 'kanji', here: true, isNew: true }); bus.emit('book:changed'); } return { char: f.result, meaning: kanji(f.result)?.meanings[0] }; },
    book: () => [
      { place: 'a1.trailhead', title: 'The Smallest Stone', act: 1, words: [...'山川木人一二三大'].map((g) => word(g, 'a1.trailhead')) },
      { place: 'a1.shrine', title: 'Two Who Never Met', act: 1, words: [...'日月火水明'].map((g) => word(g, 'a1.shrine')) },
      { place: 'a1.grove', title: 'The Guard Is Not Tired', act: 1, words: [...'林森休本'].map((g) => word(g, 'a1.grove', false)) },
      ...(FULL ? ([['a2.ferry', 'Do Not Mention the Bridge', 2], ['a3.market', 'Say It in the Dark', 3], ['a4.seasons', 'Four Kinds of Weather', 4]] as const).map(([place, title, act], k) => ({ place, title, act, words: WORDS.slice(30 + k * 34, 64 + k * 34).map((w) => word(w.kanji ?? w.kana, place)) })) : []),
    ],
    lookup, setGuess: (k, t) => { const g = [...k].length === 1 ? k : (WORDS.find((w) => w.id === k)?.kanji ?? k); if (t) guess.set(g, t); else guess.delete(g); },
    kana: () => (/empty/.test(location.hash) ? { hira: new Set<string>(), kata: new Set<string>() } : FULL ? { hira: new Set('あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎ'), kata: new Set('アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンードガ') } : { hira: new Set('かわにたこいやまみずきつゆが'), kata: new Set('ドアヨシライト') }),
    pictures: () => [{ id: 'nagi', caption: '"Tegami is here. Your Tegami?"' }, { id: 'frogs', caption: '"A fox?" "No. That\'s Tegami."' }, { id: 'stone', caption: 'A very small stone.' }],
    envelope: () => (FULL ? 'テレザへ' : ''), goal: () => null, said: () => [], help: () => null, askHelp: () => {}, back: () => false, out: () => {},
    climb: () => 'going', places: () => [{ id: 'a1s1', title: 'The Smallest Stone', act: 1 }, { id: 'a1s2', title: 'Two Who Never Met', act: 1 }, { id: 'a1s3', title: 'The Guard Is Not Tired', act: 1 }],
    begin: async () => {}, visit: async () => {}, goBack: async () => {}, map: () => ({ places: [], at: null, home: '', back: null, may: true }),
  };
}
