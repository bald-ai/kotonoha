/**
 * Two Chickens in the Garden (docs/acts/act2.md §5): Japanese has no spaces, so where you breathe decides what you said.
 *
 * A ribbon is a row of cloths, one sign each. A knot between two cloths cuts it. A stone (kanji) laid on it covers the cloths that spell it
 * and knots both its ends. cutRibbon() says what each piece is; anything it does not know hangs limp.
 */
import { PARTICLE_SOUND, toRomaji } from './romaji';

export interface RibbonPiece {
  /** the cloths of this piece */
  kana: string;
  /** the stones on it, if any: 庭, 二羽, 庭鳥 */
  stones: string;
  /** index of its first cloth */
  at: number;
  /** what the garden makes of it. undefined = nothing: the cloth hangs limp */
  what?: string;
  meaning?: string;
  /** は alone is heard "wa", を "o" */
  romaji: string;
}

export interface Ribbon {
  id: string;
  /** no spaces: that is the puzzle */
  text: string;
  /** what each piece means here */
  pieces: Readonly<Record<string, { what: string; meaning: string }>>;
  /** the right cuts, as pieces */
  solution: readonly string[];
  /** pieces that may stay together: には, がいる */
  mayJoin: readonly string[];
  english: string;
}

export const GATE_SIGN = {
  text: 'ここではきものをぬいでください',
  /** the knot as it hangs: after 4 cloths. The right one: after 3 */
  hangs: 4,
  right: 3,
  /** where the knot is → how the guests read it */
  readings: [
    { knot: 3, text: 'ここで はきものを ぬいで ください', romaji: 'koko de hakimono o nuide kudasai', english: 'Please take off your shoes here.' },
    { knot: 4, text: 'ここでは きものを ぬいで ください', romaji: 'koko de wa kimono o nuide kudasai', english: 'Here, please take off your kimono.' },
    { knot: 6, text: 'ものを ぬいで ください', romaji: 'mono o nuide kudasai', english: 'Please take off things.' },
  ],
} as const;

export const CHICKENS: Ribbon = {
  id: 'chickens',
  text: 'にわにはにわにわとりがいる',
  pieces: {
    にわ: { what: 'garden', meaning: 'garden' },
    に: { what: 'in', meaning: 'in' },
    は: { what: 'topic', meaning: 'as for' },
    には: { what: 'topic', meaning: 'in, as for' },
    わに: { what: 'crocodile', meaning: 'crocodile' },
    はにわ: { what: 'haniwa', meaning: 'clay figure from an old tomb' },
    にわとり: { what: 'chicken', meaning: 'chicken' },
    とり: { what: 'bird', meaning: 'bird' },
    と: { what: 'door', meaning: 'door' },
    わ: { what: 'hoop', meaning: 'ring, hoop' },
    とりがい: { what: 'cockle', meaning: 'cockle, a shellfish' },
    が: { what: 'who', meaning: '(the one who)' },
    いる: { what: 'there', meaning: 'be there' },
    がいる: { what: 'there', meaning: 'be there' },
    庭: { what: 'garden', meaning: 'garden' },
    鳥: { what: 'bird', meaning: 'bird' },
    二: { what: 'two', meaning: 'two' },
    羽: { what: 'wings', meaning: 'wings' },
    二羽: { what: 'two-birds', meaning: 'two (birds)' },
    庭鳥: { what: 'chicken', meaning: 'chicken: garden bird' },
  },
  solution: ['にわ', 'に', 'は', '二羽', 'にわとり', 'が', 'いる'],
  mayJoin: ['には', 'がいる'],
  english: 'In the garden there are two chickens.',
};

export const PLUMS: Ribbon = {
  id: 'plums',
  text: 'すもももももももものうち',
  pieces: {
    すもも: { what: 'plum', meaning: 'plum' },
    もも: { what: 'peach', meaning: 'peach' },
    も: { what: 'too', meaning: 'too' },
    の: { what: 'of', meaning: 'of' },
    うち: { what: 'among', meaning: 'one of, among' },
    のうち: { what: 'among', meaning: 'one of, among' },
    す: { what: 'vinegar', meaning: 'vinegar' },
  },
  solution: ['すもも', 'も', 'もも', 'も', 'もも', 'の', 'うち'],
  mayJoin: ['のうち'],
  english: 'Plums and peaches are both kinds of peach.',
};

/** Which cloths each stone covers. 二 and 羽 side by side become one word, and so do 庭 and 鳥. */
export const STONE_KANA: Readonly<Record<string, string>> = { 庭: 'にわ', 鳥: 'とり', 二: 'に', 羽: 'わ' };

/**
 * `knots`: a knot after cloth n (1 = after the first). `stones`: index of the first covered cloth → kanji.
 * A stone that does not match the cloths under it is ignored (the scene should not let it stick).
 */
export function cutRibbon(r: Ribbon, knots: readonly number[], stones: Readonly<Record<number, string>> = {}): RibbonPiece[] {
  const cloths = [...r.text];
  const cut = new Set(knots);
  const placed: Array<{ at: number; end: number; kanji: string }> = [];
  for (const [k, kanji] of Object.entries(stones)) {
    const at = Number(k);
    const kana = STONE_KANA[kanji];
    if (kana === undefined || cloths.slice(at, at + kana.length).join('') !== kana) continue;
    placed.push({ at, end: at + kana.length, kanji });
    cut.add(at);
    cut.add(at + kana.length);
  }
  // two stones that touch and make a word hold on to each other
  for (const a of placed) for (const b of placed) if (a.end === b.at && r.pieces[a.kanji + b.kanji]) cut.delete(a.end);
  const out: RibbonPiece[] = [];
  let from = 0;
  for (let i = 1; i <= cloths.length; i++) {
    if (i < cloths.length && !cut.has(i)) continue;
    const kana = cloths.slice(from, i).join('');
    const on = placed.filter((s) => s.at >= from && s.end <= i).sort((a, b) => a.at - b.at);
    const names = on.map((s) => s.kanji).join('');
    const known = names !== '' ? r.pieces[names] : r.pieces[kana];
    const piece: RibbonPiece = { kana, stones: names, at: from, romaji: PARTICLE_SOUND[kana] ?? toRomaji(kana) };
    if (known) {
      piece.what = known.what;
      piece.meaning = known.meaning;
    }
    out.push(piece);
    from = i;
  }
  return out;
}

/** Is it right? 庭 may stand for にわ, 庭鳥 for にわとり; the small words may stay together. */
export function ribbonSolved(r: Ribbon, pieces: readonly RibbonPiece[]): boolean {
  const want = r.solution;
  let w = 0;
  for (const p of pieces) {
    const name = p.stones !== '' ? p.stones : p.kana;
    const target = want[w];
    if (target === undefined) return false;
    const same = name === target || (r.pieces[name] !== undefined && r.pieces[name]?.what === r.pieces[target]?.what && p.kana === (kanaOf(target) ?? target));
    if (same) {
      w++;
      continue;
    }
    // には = に + は, がいる = が + いる
    if (r.mayJoin.includes(p.kana) && p.stones === '' && p.kana === `${target}${want[w + 1] ?? ''}`) {
      w += 2;
      continue;
    }
    return false;
  }
  return w === want.length;
}

function kanaOf(kanji: string): string | undefined {
  let out = '';
  for (const c of kanji) {
    const k = STONE_KANA[c];
    if (k === undefined) return undefined;
    out += k;
  }
  return out;
}
