/**
 * The tune of a place: its first four bars, the ones somebody can hum on the way to the kettle. A theme names them (`tune`), or they are found: the first section
 * that has a melody. Everything that belongs to a place is made of them: every word that comes back plays a little more of the tune (`cue('word')`), the colour floods in
 * on it (`cue('colour')`), and in the white world somebody tries to remember it (`lonely`).
 */
import type { Theme } from './orchestra.ts';
import { chord, parse, pitch, type Chord } from './score.ts';

export interface Tune { notes: { b: number; d: number; m: number }[]; chords: { b: number; c: Chord }[]; beats: number; bars: number; line: string[]; ch: string[] }
const LEAD = ['solo', 'mel', 'day', 'box', 'riff', 'spring', 'stone', 'hi'], sung = (t?: string): boolean => !!t && t[0] !== '@' && /[A-G]#?\d/.test(t.split('|').slice(0, 2).join());
const split = (t: string): string[] => t.split('|').map((x) => x.trim()).filter(Boolean);
/** Without how loud and without how it is touched: only what one would whistle. */
const plain = (bar: string): string => bar.replace(/(^|\s)(pp|p|mp|mf|f|ff)(?=\s)/g, ' ').replace(/[()]/g, ' ').replace(/['>%^v_=*&\\!o]+(?=[:\s]|$)/g, '').replace(/\s+/g, ' ').trim();

export function tuneOf(t: Theme): Tune {
  const forms = t.form.split(/\s+/).filter((x) => x !== '?'); let [sec, part, bars] = t.tune ?? ['', '', 4]; bars ??= 4;
  if (!sec) for (const n of forms) { const k = LEAD.find((x) => sung(t.sec[n]?.p[x])); if (k) { sec = n; part = k; break; } }
  const s = t.sec[sec], line = split(s.p[part]).slice(0, bars).map(plain), ch = split(s.ch ?? '').slice(0, bars), dict = t.chords, top = new Map<number, { b: number; d: number; m: number }>();
  for (const e of parse(line.join(' | ') + ' |', t.beats, t.scale.split(' ').map((x) => pitch(x + '4')[0] % 12))) { const o = top.get(e.b); if (!o || e.m > o.m) top.set(e.b, e); } // (of a chord the highest note is the tune)
  const chords: Tune['chords'] = []; ch.forEach((bar, i) => { let b = i * t.beats; for (const x of bar.split(/\s+/)) { const [n, d] = x.split(':'); if (dict[n]) chords.push({ b, c: chord(dict[n]) }); b += d ? +d : t.beats / bar.split(/\s+/).length; } });
  return { notes: [...top.values()].sort((a, b) => a.b - b.b), chords, beats: t.beats, bars: line.length, line, ch };
}

/** Seconds from the first to the last bar, once through. */
export const lasts = (t: Theme): number => t.form.split(/\s+/).filter((x) => x !== '?').reduce((a, n) => { const s = t.sec[n], bars = s.bars ?? split(s.ch ?? '').length; return a + (bars * t.beats * 60) / (t.bpm * (s.tempo ?? 1)); }, 0);

/**
 * The white world of a place: one string that tries to remember the tune. The first bar, and a long silence; the first two; then almost all of it, up to the note
 * that is missing. The other sections (`shared`) are the ones that all places of an act have in common, three for every place, beginning at another one.
 */
export function lonely(t: Theme, shared: string[], turn: number, part = 'void', held = 'vpad'): Theme {
  const T = tuneOf(t), rest = `-:${t.beats}`, ch = T.ch.map((x) => x.split(/\s+/)[0].split(':')[0]), n = T.bars, last = T.line[n - 1].split(' '), high = (bar: string): string => bar.replace(/([A-G]#?\d)/g, '$1*');
  const z = last.findLastIndex((x) => x[0] !== '-'), stop = last.map((x, i) => (i === z ? `-:${x.split(':')[1] ?? 1}` : x)).join(' '); // (the last note does not come)
  const tell = (lines: string[], c: string[]): { bars: number; ch: string; p: Record<string, string>; tempo: number; rit: number } => ({ tempo: t.beats > 8 ? 0.62 : 0.78, rit: 0.12, bars: lines.length, ch: `${c.join(' | ')} |`, p: { [part]: `mp ${lines.join(' | ')} |`, [held]: '@pad p' } });
  const long = n < 2, a = T.line[0], b = T.line[1] ?? a, ca = ch[0], cb = ch[1] ?? ca, half = a.split(' ').slice(0, Math.max(2, Math.ceil(a.split(' ').length / 2)));
  const used = half.reduce((x, tok) => x + +(tok.split(':')[1] ?? 1), 0), start = `${half.join(' ')}${used < t.beats ? ` -:${+(t.beats - used).toFixed(3)}` : ''}`;
  const H1 = tell(long ? [start, rest, a, rest] : [start, rest, rest, a, rest, rest, high(a), rest], long ? [ca, ca, ca, ca] : [ca, ca, ca, ca, ca, ca, ca, ca]);
  const H2 = tell(long ? [a, rest, start, rest] : [a, b, rest, rest, high(a), rest, rest, rest], long ? [ca, ca, ca, ca] : [ca, cb, cb, cb, ca, ca, ca, ca]);
  const H3 = tell(long ? [start, rest, rest, a] : [...T.line.slice(0, n - 1), stop, rest, rest, rest], long ? [ca, ca, ca, ca] : [...ch, ch[n - 1], ch[n - 1], ca]);
  const s = shared.map((_, i) => shared[(i + turn) % shared.length]), pick = [s[0], s[2 % s.length], s[4 % s.length]].filter((x, i, l) => l.indexOf(x) === i), own = ['H1', 'H2', 'H3'], order: string[] = []; for (let i = 0; i < 3; i++) { order.push(own[i]); if (pick[i]) order.push(pick[i]); }
  return { ...t, sec: { ...t.sec, H1, H2, H3 }, void: `? ${order.join(' ')}` };
}
