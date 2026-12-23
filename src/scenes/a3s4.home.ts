/** III-4: which sign of the market a letter of her name is known from (docs/acts/act3.md §2). No pictures in here, so that it can be tested alone. */
/** Signs that hang in the market whatever her name is, in the order in which they may light up beside a letter. */
const FIXED = ['クリスマス', 'コーヒー', 'ココア', 'ケーキ', 'スープ', 'トースト', 'アイス'], STREET = ['ホテル', 'カメラ', 'ピアノ', 'ロボット', 'カレル'], PEOPLE = ['ノエル', 'モカ', 'チカ', 'タロ', 'テガミ'], FIRST = ['スタート', 'ストップ', 'ドア', 'ライト', 'ベル'], GARLAND = 'メリークリスマス';
export interface Home { word: string; pick: number }
/** Never トイレ: nobody's name is spelled by the toilet. A letter that nobody has (ゥ) is a single lamp that Chika has painted herself. */
export function homeSign(letter: string, goods: readonly string[], full = false): Home {
  for (const w of [...goods, ...FIXED, ...(full ? STREET : []), ...PEOPLE, ...FIRST, GARLAND]) { const i = [...w].indexOf(letter); if (i >= 0) return { word: w, pick: i }; }
  return { word: letter, pick: 0 };
}
