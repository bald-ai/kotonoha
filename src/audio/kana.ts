/**
 * Every sign of the kana has its own note, the same one in the whole game, so that every word is a small tune and a name is a melody.
 *
 * The vowel is the note, low to high: e u o a i = D E G A B (F# instead of G where the key is D or A major). Some rows sit a step or more higher, so that names like
 * Anata do not stand still. The consonant is the touch: k wood, t a tap, s a brush, n and m a soft bell, h breath, r twice, w and y a slide, none: pure.
 * With that, te-ga-mi comes out as D A B, always: the first three notes of the letter.
 */
import { mtof, smooth } from './dsp.ts';
import type { Act } from './cues.ts';
import { Studio } from './studio.ts';

const VOWEL = 'えうおあい', ROWS: [string, number][] = [['あいうえお', 0], ['かきくけこ', 0], ['さしすせそ', 3], ['たちつてと', 0], ['なにぬねの', 1], ['はひふへほ', 1], ['まみむめも', 0], ['や ゆ よ', 2], ['らりるれろ', 1], ['わゐ ゑを', -1]];
const SMALL = 'ぁぃぅぇぉゃゅょゎ', BIG = 'あいうえおやゆよわ', DAN = 'あいうえお';
const TABLE = new Map<string, [step: number, row: number]>(); ROWS.forEach(([s, up], r) => [...s].forEach((k, d) => { if (k !== ' ') TABLE.set(k, [VOWEL.indexOf(DAN[d]) + up, r]); }));
const flat = (c: string): string => { const u = c.charCodeAt(0); return u >= 0x30a1 && u <= 0x30f6 ? String.fromCharCode(u - 0x60) : c; };

export interface Beat { /** steps of the five-note scale above D; null = a held breath (small tsu) */ step: number | null; row: number; voiced: boolean; bubble: boolean; /** ー and ん ride on the note before */ hold: number }
/** A word as beats, one per sound: きゃ is one, っ is a silent one, ー makes the one before it longer. */
export function beatsOf(text: string): Beat[] {
  const out: Beat[] = [];
  for (const ch of text.normalize('NFKC')) {
    const [base, mark] = [...flat(ch).normalize('NFD')], prev = out[out.length - 1], k = SMALL.indexOf(base);
    if (base === 'ー') { if (prev) prev.hold++; continue; } if (base === 'っ') { out.push({ step: null, row: 0, voiced: false, bubble: false, hold: 0 }); continue; }
    if (base === 'ん') { out.push({ step: Math.max(0, (prev?.step ?? 3) - 1), row: 4, voiced: false, bubble: false, hold: 0 }); continue; }
    if (k >= 0 && prev && prev.step !== null) { const v = VOWEL.indexOf(DAN[DAN.indexOf(BIG[k])] ?? { や: 'あ', ゆ: 'う', よ: 'お', わ: 'あ' }[BIG[k]]!); prev.step = v + ROWS[prev.row][1]; continue; }
    const t = TABLE.get(k >= 0 ? BIG[k] : base); if (t) out.push({ step: t[0], row: t[1], voiced: mark === '\u3099', bubble: mark === '\u309a', hold: 0 });
  }
  return out;
}
/** Steps of the scale -> midi. The fourth note is G in Acts I and II, F# afterwards. */
export const noteOf = (step: number, act: Act, base = 62): number => { const s = act === 'stone' || act === 'river' ? [0, 2, 5, 7, 9] : [0, 2, 4, 7, 9]; return base + 12 * Math.floor(step / 5) + s[((step % 5) + 5) % 5]; };

/** One sound of a word: the note in the instrument of the act, with the touch of its consonant. */
export function beatSound(sr: number, b: Beat, act: Act): Studio {
  const s = new Studio(sr, 1.25, 31 + b.row * 7 + (b.step ?? 0)); if (b.step === null) return s.noise(0, 0.05, 'bp', 1800, 1, 0.3, [0.002, 0.03]).level(-44);
  const m = noteOf(b.step + (b.bubble ? 5 : 0), act, act === 'river' || act === 'stone' ? 74 : 74), g = 0.55, lift = b.row === 7 || b.row === 9;
  const ring = (at: number, v: number): void => { if (act === 'river') { s.bell(at, 'jar', m - (lift ? 2 : 0), v); s.tone(at, 0.07, (t) => mtof(m) * (1 + 0.3 * (1 - Math.exp(-t / 0.02))), 0.1 * v, [0.0015, 0.05]); } else if (act === 'stone') s.pluck(at, 'koto', m - 12, v, { soft: 0.4 }); else s.bell(at, 'box', m, v); };
  if (lift && act !== 'river') s.tone(0, 0.5, (t) => mtof(m) * (1 - 0.11 * Math.exp(-t / 0.04)), 0.06, [0.01, 0.4], 0, [-16]);
  ring(0, g); if (b.voiced) { if (act === 'river') s.bell(0, 'jar', m - 12, 0.4); else s.bell(0, 'wood', m - 24, 0.5); s.tone(0, 0.3, mtof(m - 12), 0.05, [0.006, 0.25]); }
  switch (b.row) {
    case 1: s.modes(0, 760, [[1, 0, 0.06], [1.7, -5, 0.04]], 0.1, 0, 0.4); break;                                   // k: wood
    case 2: s.noise(0, 0.16, 'bp', (t) => 3000 + 9000 * t, 0.8, 0.07, [0.03, 0.11]); break;                         // s: brush
    case 3: s.noise(0, 0.02, 'lp', 900, 0.8, 0.22, [0.001, 0.014]); break;                                          // t: tap
    case 4: case 6: s.bell(0.004, 'celesta', m, 0.3); break;                                                        // n, m: soft bell
    case 5: s.noise(0, 0.2, 'bp', mtof(m) * 1.02, 6, 0.3, [0.05, 0.14]); break;                                     // h: breath
    case 8: ring(0.075, g * 0.75); break;                                                                          // r: twice
  }
  if (b.hold) { for (let i = 1; i <= Math.min(2, b.hold); i++) ring(0.28 * i, g * 0.34); }
  s.shape((t) => 1 - smooth((t - 0.75) / 0.5)); return s.level(-29);
}
/** A whole word as a score line, `beat` seconds long per sound. */
export function tuneLine(text: string, act: Act, octave = 0): { line: string; beats: number; notes: number[] } {
  const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], name = (m: number): string => N[m % 12] + (Math.floor(m / 12) - 1), bs = beatsOf(text); let n = 0; const notes: number[] = [];
  const toks = bs.map((b) => { const d = 1 + b.hold; n += d; if (b.step === null) return `-:${d}`; const m = noteOf(b.step + (b.bubble ? 5 : 0), act, 74 + octave * 12); notes.push(m); return `${name(m)}:${d}`; });
  return { line: toks.join(' '), beats: n, notes };
}
