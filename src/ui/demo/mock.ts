/** A game that knows a few things, for the lab. */
import type { BookPlace, BookWord, GamePort, LeafView, OldClimb, SignView } from '../../game/ports';
import { bus } from '../../core/events';
import { placesAll, placeTitle } from '../../game/climb';
import { fuse, KANJI, kanji, WORDS } from '../../lang';
import { ALBUM } from '../../game/album';
import { str, type StrId } from '../../game/strings';
import { snaps } from '../snaps';

/** Something that looks like a print from far away. */
function fake(id: string, k: number): void { if (snaps.get(id)) return; const c = document.createElement('canvas'); c.width = 480; c.height = 296; const g = c.getContext('2d')!, d = g.createLinearGradient(0, 0, 0, 296), T = ['#f0b04a', '#3f6e8c', '#7d9a5c', '#c8504a']; d.addColorStop(0, '#dfe6df'); d.addColorStop(1, T[k % 4]); g.fillStyle = d; g.fillRect(0, 0, 480, 296); g.fillStyle = '#2b2430'; g.beginPath(); g.arc(150 + k * 60, 190, 46, 0, 7); g.fill(); snaps.put(id, c.toDataURL('image/jpeg', 0.8)); }

const guess = new Map<string, string>([['木', 'tree'], ['川', '']]);
const known = new Set(['山', '日', '月', '火', '水', '明', '林', '人']);
const wordOf = (g: string) => WORDS.find((w) => w.kanji === g || w.kana === g);
const word = (g: string, place: BookPlace['place'], sound = true): BookWord => {
  const w = wordOf(g), k = [...g].length === 1 ? kanji(g) : undefined, on = known.has(g);
  return { id: w?.id ?? g, glyph: g, kanji: g, ...(on && sound && w ? { kana: w.kana, romaji: w.romaji } : {}), ...(on ? { meaning: w?.meaning ?? k?.meanings[0], story: k?.story.text, note: k?.note } : {}), state: on ? 'known' : guess.get(g) ? 'guessed' : 'seen', guess: guess.get(g) ?? '', scenes: [place, 'a1.shrine'] };
};
const FULL = /full/.test(location.hash);
if (FULL) { for (const w of WORDS) { known.add(w.kanji ?? w.kana); known.add(w.kana); } for (const k of KANJI) known.add(k.char); }
const ASKED = decodeURIComponent(/word=([^&]+)/.exec(location.hash)?.[1] ?? ''); for (const g of ASKED.split(',')) if (g) known.add(g);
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
      // #word=森 opens its page (both voices), as it is in Act I: without a word she has heard. #word=森&heard=1 as it is later
      ...(ASKED ? [{ place: 'a1.gate' as const, title: 'The Great Gate', act: 1, words: [...ASKED.split(',')].map((g) => word(g, 'a1.gate', /heard=1/.test(location.hash))) }] : []),
      ...(FULL ? ([['a2.ferry', 'Do Not Mention the Bridge', 2], ['a3.market', 'Say It in the Dark', 3], ['a4.seasons', 'Four Kinds of Weather', 4]] as const).map(([place, title, act], k) => ({ place, title, act, words: WORDS.slice(30 + k * 34, 64 + k * 34).map((w) => word(w.kanji ?? w.kana, place)) })) : []),
    ],
    lookup, setGuess: (k, t) => { const g = [...k].length === 1 ? k : (WORDS.find((w) => w.id === k)?.kanji ?? k); if (t) guess.set(g, t); else guess.delete(g); },
    kana: () => (/empty/.test(location.hash) ? { hira: new Set<string>(), kata: new Set<string>() } : FULL ? { hira: new Set('あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎ'), kata: new Set('アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンードガ') } : { hira: new Set('かわにたこいやまみずきつゆが'), kata: new Set('ドアヨシライト') }),
    album: () => (/empty/.test(location.hash) ? [] : (['a1s1', 'a1s2'] as const).map((id, k) => ({
      id, place: (k ? 'a1.shrine' : 'a1.trailhead') as BookPlace['place'], title: k ? 'Two Who Never Met' : 'The Smallest Stone', act: 1, here: k === 0,
      pics: ALBUM[id].map((n, i) => { const taken = (i + k) % 3 !== 2; if (taken) fake(`${id}.${n}`, i + k); return { id: `${id}.${n}`, caption: str(`pic.${n}.${taken ? 'a' : 'q'}` as StrId), taken }; }),
    }))), pictures: () => [{ id: 'nagi', caption: '"Tegami is here. Your Tegami?"' }, { id: 'frogs', caption: '"A fox?" "No. That\'s Tegami."' }, { id: 'stone', caption: 'A very small stone.' }],
    envelope: () => (FULL ? 'テレザへ' : ''), goal: () => 'Put the leaf on the mountain.', how: () => 'Drag the leaf to the place where it belongs.', said: () => [], help: () => null, askHelp: () => {}, seek: () => {}, back: () => false, out: () => {},
    morning: /climb=done/.test(location.hash) ? 'a4d' : null, climb: () => (/climb=done/.test(location.hash) ? 'done' : 'going'), places: () => [{ id: 'a1s1', title: 'The Smallest Stone', act: 1 }, { id: 'a1s2', title: 'Two Who Never Met', act: 1 }, { id: 'a1s3', title: 'The Guard Is Not Tired', act: 1 }],
    oldClimbs: () => { // #found=2
      const n = Number(new URLSearchParams(location.hash.slice(1)).get('found') ?? 0), one = (id: string, words: number, when: number, aside = false): OldClimb => { const p = placesAll().find((x) => x.id === id)!; return { title: placeTitle(p), view: { id: p.id, sign: p.sign, act: p.act, whole: true }, far: 0, words, when, made: Date.UTC(2026, 11, 24, 17, 31), who: when ? 'テレザ' : '', aside, key: 'kotonoha.her.x', save: { v: 1, scene: id, spawn: '', flags: {}, sec: {} } }; };
      return [one('a2s2', 58, Date.UTC(2026, 11, 21, 12)), one('a1s3', 12, 0), one('a1s1', 3, 0, true)].slice(0, n);
    },
    readClimb: (t) => (/KOTONOHA/.test(t) ? { title: 'Two Who Never Met', view: { id: 'a1s2', sign: '日', act: 1, whole: true }, far: 2, words: 9, when: 0, made: 0, who: '', aside: false, key: '', save: { v: 1, scene: 'a1s2', spawn: '', flags: {}, sec: {} } } : null), load: async () => {},
    begin: async () => {}, visit: async () => {}, goBack: async () => {}, map: () => { // the lab: #at=a2s3 (default: everything), #dark=a1d,a2d, #back=1
      const q = new URLSearchParams(location.hash.slice(1)), at = q.get('at') ?? 'a4s4', dark = (q.get('dark') ?? '').split(','), all = placesAll(), end = all.findIndex((p) => p.id === at), back = q.has('back') ? { id: 'a4s4', title: '' } : null;
      return { at: back ? 'a1s3' : at, home: at, back, karel: q.has('karel') ? 'a1s4' : null, may: true, places: all.slice(0, end + 1).filter((p) => !p.after || dark.includes(p.id) || q.has('ways')).map((p) => ({ id: p.id, title: placeTitle(p), sign: p.sign, act: p.act, detour: !!p.after, state: dark.includes(p.id) ? 'dark' as const : p.id === at && at !== 'a4s4' ? 'ink' as const : 'colour' as const, lamp: q.has('karel') ? (/^a[123]/.test(p.id) ? (p.id === 'a1s4' ? 'white' as const : 'lit' as const) : 'none' as const) : 'white' as const })) };
    },
  };
}
