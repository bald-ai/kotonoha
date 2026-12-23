/**
 * How the music is written down. A part is a line of text that can be read like a score:
 *
 *   'mf (D4 G4:1.5 A4:.5) B4%:2 | -:1 [D3 A3 F#4]:3 | {D4..D6}:2 A5*:2 |'
 *
 *   A4          a note, one beat          A4:1.5      a beat and a half (a beat is the unit of the theme's bar)
 *   -  -:2      silence                   |           bar line: checked, every bar must add up
 *   ( … )       one breath / slur         [D3 A3]     a chord, rolled upwards on strings
 *   {D4..D6}    a run through the scale, spread over its duration; {D6..D4} falls
 *   pp p mp mf f ff   from here on
 *   after the pitch:  '  short   >  accent   %  vibrato   ^  pressed up a tone after the stroke   v  released down a tone
 *                     _  slides up into it   =  slides down into it   *  harmonic   &  grace note above   \  falls away   !  breath attack   o  soft
 *
 * Accompaniment refers to the chords of the section: '@name' plays the pattern `name` of the theme, one token per slice of a bar:
 *   0..9 a note of the chord's string voicing, 0+3 two of them, . nothing, with the same signs as above.
 * Drums are one character per slice: X x o , (loud to ghost) and . ; bars in a cycle are separated by ' / '.
 */
export interface Chord { bass: number[]; str: number[]; pad: number[] }
export interface Ev { b: number; d: number; m: number; v: number; a: string; tie: boolean; end: boolean; roll: number }

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DYN: Record<string, number> = { pp: 0.32, p: 0.43, mp: 0.55, mf: 0.67, f: 0.8, ff: 0.92 };
export function pitch(s: string): [midi: number, rest: string] {
  const m = /^([A-G])([#b]?)(-?\d)(.*)$/.exec(s); if (!m) throw new Error(`not a note: ${s}`);
  return [12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), m[4]];
}
const notes = (s: string): number[] => s.trim().split(/\s+/).filter(Boolean).map((x) => pitch(x)[0]);
/** 'G2 D3 / D3 G3 B3 D4 / B3 D4 A4' = bass / strings / pad */
export function chord(s: string): Chord { const [b, c, p] = s.split('/').map(notes); return { bass: b, str: c, pad: p ?? c }; }

const dur = (s: string | undefined): number => (s ? +s : 1);
/** Every note of one part of one section, in beats from its start. `beats` per bar; throws when a bar does not add up. */
export function parse(text: string, beats: number, scale: number[], where = ''): Ev[] {
  const out: Ev[] = []; let t = 0, bar = 0, v = DYN.mf, slur = false, first = true;
  for (const tok of text.match(/\[[^\]]*\]\S*|\{[^}]*\}\S*|[()|]|[^\s()|]+/g) ?? []) {
    if (tok === '|') { if (Math.abs(t - bar - beats) > 1e-3) throw new Error(`${where}: bar ${Math.round(bar / beats) + 1} has ${+(t - bar).toFixed(3)} beats, not ${beats}`); t = bar = Math.round(t * 1000) / 1000; continue; }
    if (tok === '(') { slur = true; first = true; continue; }
    if (tok === ')') { slur = false; continue; }
    if (tok in DYN) { v = DYN[tok]; continue; }
    const [head, dd] = tok.split(/:(?=[\d.]+$)/), d = dur(dd);
    if (head[0] === '-') { t += d; continue; }
    if (head[0] === '[') { const [, inner, a] = /^\[([^\]]*)\](.*)$/.exec(head)!; notes(inner).forEach((m, i) => out.push({ b: t, d, m, v, a, tie: false, end: false, roll: i })); t += d; first = false; continue; }
    if (head[0] === '{') {
      const [, x, y, a] = /^\{(\S+)\.\.(\S+)\}(.*)$/.exec(head)!, p = pitch(x)[0], q = pitch(y)[0], run: number[] = [];
      for (let m = Math.min(p, q); m <= Math.max(p, q); m++) if (scale.includes(m % 12)) run.push(m); if (q < p) run.reverse();
      run.forEach((m, i) => { const u = i / run.length; out.push({ b: t + d * (u ** 0.88), d: d * (1 - u) + 1, m, v: v * (0.62 + 0.38 * u), a, tie: false, end: false, roll: 0 }); }); t += d; first = false; continue;
    }
    const [m, a] = pitch(head); out.push({ b: t, d, m, v, a, tie: slur && !first, end: false, roll: 0 }); t += d; first = false;
  }
  if (Math.abs(t - bar) > 1e-3) throw new Error(`${where}: does not end with a bar line`);
  for (let i = 0; i < out.length; i++) { const n = out[i + 1]; out[i].end = !n || n.b > out[i].b + out[i].d + 0.24; }
  return out;
}
export const length = (text: string): number => (text.match(/\|/g) ?? []).length;

/** 'G | Em7:2 C:2 |' -> the chord at every beat change. */
export function changes(text: string, beats: number, dict: Record<string, Chord>, where = ''): { b: number; d: number; c: Chord; name: string }[] {
  const out: { b: number; d: number; c: Chord; name: string }[] = []; let t = 0;
  for (const bar of text.split('|').map((x) => x.trim()).filter(Boolean)) {
    const ts = bar.split(/\s+/); let s = 0;
    for (const x of ts) { const [n, d] = x.split(':'), len = d ? +d : beats / ts.length; if (n !== '%' && !dict[n]) throw new Error(`${where}: no chord ${n}`); const p = out[out.length - 1]; if (n === '%' || (p && p.name === n && p.b + p.d === t)) p.d += len; else out.push({ b: t, d: len, c: dict[n], name: n }); t += len; s += len; }
    if (Math.abs(s - beats) > 1e-6) throw new Error(`${where}: chord bar "${bar}" has ${s} beats`);
  }
  return out;
}
/** A pattern over the chords. src = which voicing it indexes. */
export function pattern(pats: string[], ch: ReturnType<typeof changes>, bars: number, beats: number, src: 'str' | 'bass', vel: number, pick: (bar: number, n: number) => number): Ev[] {
  const out: Ev[] = [];
  for (let bar = 0; bar < bars; bar++) {
    const ts = pats[pick(bar, pats.length)].trim().split(/\s+/), step = beats / ts.length;
    ts.forEach((x, i) => {
      if (x === '.') return; const b = bar * beats + i * step, c = ch.find((q) => b >= q.b - 1e-6 && b < q.b + q.d - 1e-6)!; let len = 1; while (i + len < ts.length && ts[i + len] === '.') len++;
      const m = /^([\d+]+)(.*)$/.exec(x)!; m[1].split('+').forEach((k, r) => { const v = c.c[src]; out.push({ b, d: len * step, m: v[Math.min(+k, v.length - 1)], v: vel, a: m[2], tie: false, end: false, roll: r }); });
    });
  }
  return out;
}
/** Held chords; a note that the next chord shares is not struck again. */
export function held(ch: ReturnType<typeof changes>, vel: number): Ev[] {
  const out: Ev[] = [], live = new Map<number, Ev>();
  for (const c of ch) { const now = new Map<number, Ev>(); c.c.pad.forEach((m, i) => { const p = live.get(m); if (p && p.b + p.d < c.b + 1e-6 && p.d < 17) { p.d += c.d; now.set(m, p); } else { const e = { b: c.b, d: c.d, m, v: vel, a: '', tie: false, end: false, roll: i }; out.push(e); now.set(m, e); } }); live.clear(); for (const [k, e] of now) live.set(k, e); }
  return out.sort((a, b) => a.b - b.b);
}
const HIT: Record<string, number> = { X: 0.95, x: 0.7, o: 0.45, ',': 0.24 };
export function drums(text: string, bars: number, beats: number): Ev[] {
  const cyc = text.split('/').map((s) => s.replace(/[\s|]/g, '')), out: Ev[] = [];
  for (let bar = 0; bar < bars; bar++) { const s = cyc[bar % cyc.length], st = beats / s.length; for (let i = 0; i < s.length; i++) if (s[i] !== '.') { if (!(s[i] in HIT)) throw new Error(`drum pattern: ${s[i]}`); out.push({ b: bar * beats + i * st, d: st, m: 60, v: HIT[s[i]], a: '', tie: false, end: false, roll: 0 }); } }
  return out;
}
