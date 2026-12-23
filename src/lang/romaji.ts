/**
 * Kana → romaji, Hepburn, with every kana recoverable:
 * long vowels are spelled out (コーヒー koohii, おおきい ookii, ゆうき yuuki), っ doubles the next consonant (きって kitte,
 * マッチ matchi), ん before a vowel or y is n' (こんや kon'ya). Particles are the caller's business: see particleRomaji.
 */
import { isKata, kana, toHira } from './kana';

/** Two-sign sounds. Keys are katakana; hiragana is converted first. */
const DIGRAPHS: Readonly<Record<string, string>> = {
  キャ: 'kya', キュ: 'kyu', キョ: 'kyo', ギャ: 'gya', ギュ: 'gyu', ギョ: 'gyo',
  シャ: 'sha', シュ: 'shu', ショ: 'sho', ジャ: 'ja', ジュ: 'ju', ジョ: 'jo',
  チャ: 'cha', チュ: 'chu', チョ: 'cho', ニャ: 'nya', ニュ: 'nyu', ニョ: 'nyo',
  ヒャ: 'hya', ヒュ: 'hyu', ヒョ: 'hyo', ビャ: 'bya', ビュ: 'byu', ビョ: 'byo', ピャ: 'pya', ピュ: 'pyu', ピョ: 'pyo',
  ミャ: 'mya', ミュ: 'myu', ミョ: 'myo', リャ: 'rya', リュ: 'ryu', リョ: 'ryo',
  // sounds that only foreign words need
  シェ: 'she', ジェ: 'je', チェ: 'che', ティ: 'ti', ディ: 'di', デュ: 'dyu', テュ: 'tyu', トゥ: 'tu', ドゥ: 'du',
  ファ: 'fa', フィ: 'fi', フェ: 'fe', フォ: 'fo', フュ: 'fyu',
  ウィ: 'wi', ウェ: 'we', ウォ: 'wo', イェ: 'ye',
  ヴァ: 'va', ヴィ: 'vi', ヴェ: 've', ヴォ: 'vo', ヴュ: 'vyu',
  ツァ: 'tsa', ツィ: 'tsi', ツェ: 'tse', ツォ: 'tso',
  クァ: 'kwa', クィ: 'kwi', クェ: 'kwe', クォ: 'kwo', グァ: 'gwa', グィ: 'gwi',
  スィ: 'si', ズィ: 'zi',
};

const DIGRAPH_H: ReadonlyMap<string, string> = new Map(Object.entries(DIGRAPHS).map(([k, v]) => [toHira(k), v]));

const SMALL_VOWEL = 'ぁぃぅぇぉゃゅょゎ';

/** Splits into the units a reader taps out: か・わ, き・って → き・っ・て, コー・ヒー → コ・ー・ヒ・ー, きょ stays one. */
export function beats(text: string): string[] {
  const out: string[] = [];
  for (const c of text) {
    const last = out.length - 1;
    if (SMALL_VOWEL.includes(toHira(c)) && last >= 0) out[last] += c;
    else out.push(c);
  }
  return out;
}

function unit(beat: string): string {
  const h = toHira(beat);
  if (h.length > 1) {
    const d = DIGRAPH_H.get(h);
    if (d !== undefined) return d;
    return [...h].map((c) => kana(c)?.romaji ?? c).join('');
  }
  return kana(beat)?.romaji ?? beat;
}

export function toRomaji(text: string): string {
  const bs = beats(text);
  let out = '';
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i] ?? '';
    const next = bs[i + 1];
    if (b === 'っ' || b === 'ッ') {
      const n = next === undefined ? '' : unit(next);
      out += n.startsWith('ch') ? 't' : /^[a-z]/.test(n) && !/^[aiueon]/.test(n) ? (n[0] ?? '') : '';
      continue;
    }
    if (b === 'ー') {
      const v = /([aiueo])[^aiueo]*$/.exec(out);
      out += v?.[1] ?? '-';
      continue;
    }
    if (b === 'ん' || b === 'ン') {
      const n = next === undefined ? '' : unit(next);
      out += /^[aiueoy]/.test(n) ? "n'" : 'n';
      continue;
    }
    out += unit(b);
  }
  return out;
}

/** Romaji in beats, for the River Folk's lanterns: かわ → ka-wa, きって → ki-t-te, コーヒー → ko-o-hi-i. */
export function toBeatRomaji(text: string, sep = '-'): string {
  const bs = beats(text);
  const out: string[] = [];
  let sofar = '';
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i] ?? '';
    const whole = toRomaji(bs.slice(0, i + 2).join(''));
    const upto = b === 'っ' || b === 'ッ' ? whole.slice(sofar.length, sofar.length + 1) : toRomaji(bs.slice(0, i + 1).join('')).slice(sofar.length);
    out.push(upto);
    sofar += upto;
  }
  return out.filter((x) => x !== '').join(sep);
}

/** Particles are written one way and heard another. */
export const PARTICLE_SOUND: Readonly<Record<string, string>> = { は: 'wa', へ: 'e', を: 'o' };

export function particleRomaji(p: string): string {
  return PARTICLE_SOUND[p] ?? toRomaji(p);
}

/** True when the text is written only in kana (ー and the middle dot count). */
export function isKanaOnly(text: string): boolean {
  for (const c of text) if (kana(c) === undefined && c !== '・' && !isKata(c)) return false;
  return true;
}
