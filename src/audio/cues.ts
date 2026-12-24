/** Short pieces for moments. Written in the same notation as the themes, in the key and the instruments of the place where they are heard. */
import { Rng, clamp, mtof, smooth } from './dsp.ts';
import { beatSound, beatsOf, tuneLine } from './kana.ts';
import type { Cue, SceneMusic } from './names.ts';
import { BLOCK, Orchestra, type PartDef, type Rack, type Section, type Theme } from './orchestra.ts';
import { READ, readSound, type Giver } from './read.ts';
import { Studio } from './studio.ts';
import { THEMES } from './themes/index.ts';
import { tuneOf } from './tunes.ts';

export type Act = 'home' | 'stone' | 'river' | 'lantern' | 'summit';
export const actOf = (s: SceneMusic): Act => (['act1', 'trailhead', 'shrine', 'grove', 'terraces', 'gate'].includes(s) ? 'stone' : ['act2', 'ferry', 'pools', 'theatre', 'garden', 'finale', 'bamboo'].includes(s) ? 'river' : ['act3', 'cablecar', 'shops', 'robot', 'market'].includes(s) ? 'lantern' : ['act4', 'seasons', 'steles', 'elders'].includes(s) ? 'summit' : 'home'); // (the last place sounds like home already)

const P: Record<string, PartDef> = {
  koto: { in: 'koto', lay: 0, vol: -1 }, low: { in: 'bass', lay: 0, vol: 0 }, soft: { in: 'finger', lay: 0, vol: -2, pan: -0.2 }, box: { in: 'box', lay: 0, vol: -2, pan: 0.1 }, cel: { in: 'celesta', lay: 0, vol: -4, pan: 0.25 }, rin: { in: 'rin', lay: 0, vol: -6, pan: -0.15 }, jar: { in: 'jar', lay: 0, vol: -4, pan: 0.2 }, ishi: { in: 'ishi', lay: 0, vol: -3, pan: 0.15 },
  flute: { in: 'shaku', lay: 0, vol: -3 }, pad: { in: 'warm', lay: 0, vol: -4, swell: 0.5 }, air: { in: 'paper', lay: 0, vol: -10, swell: 0.8 }, bow: { in: 'bow', lay: 0, vol: -5, swell: 0.9, bright: 0.45 }, bell: { in: 'bonsho', lay: 0, vol: -6 }, chime: { in: 'furin', lay: 0, vol: -10, pan: 0.35 },
  taiko: { in: 'drum:taiko', lay: 0, vol: -3 }, clap: { in: 'drum:hyoshigi', lay: 0, vol: 3, pan: 0.1 }, pon: { in: 'drum:tsuzumi', lay: 0, vol: -3 }, suzu: { in: 'drum:suzuLong', lay: 0, vol: -8, pan: -0.2 }, moku: { in: 'drum:mokugyo', lay: 0, vol: -6 }, frog: { in: 'drum:frog', lay: 0, vol: -8, pan: 0.3 }, shami: { in: 'shami', lay: 0, vol: -2 },
};
interface Band { scale: string; ladder: string[]; home: string; top: string; act: [bpm: number, tune: string]; colour: string; lead: 'koto' | 'flute' | 'box' | 'cel'; ring: 'rin' | 'jar' | 'cel' | 'chime' }
const BAND: Record<Act, Band> = {
  stone: { scale: 'D E G A B', ladder: ['G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5'], home: 'G2 D3 G3 B3', top: 'G5 A5 D6', act: [76, 'A4:1.5 A4:.5 B4 A4 | G4 E4:3 |'], colour: 'D4 G4 A4 B4 D5', lead: 'koto', ring: 'rin' },
  river: { scale: 'E G A B D', ladder: ['E4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'B5'], home: 'E2 B2 G3 D4', top: 'E5 F#5 B5', act: [84, 'B4:1.5 A4:.25 B4:.25 D5:1 B4 | A4:1.5 G4:.25 A4:.25 E4:2 |'], colour: 'E4 G4 B4 D5 F#5', lead: 'flute', ring: 'jar' },
  lantern: { scale: 'A B C# E F#', ladder: ['A4', 'B4', 'C#5', 'E5', 'F#5', 'A5', 'B5', 'C#6'], home: 'A2 E3 A3 C#4', top: 'A5 B5 E6', act: [104, 'C#5 E5:.5 A5:.5 - F#5:.5 E5:.5 | C#5:.5 B4:.5 C#5:3 |'], colour: 'E4 A4 B4 C#5 F#5', lead: 'box', ring: 'cel' },
  summit: { scale: 'D E F# A B', ladder: ['A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'], home: 'A2 E3 A3 D4', top: 'A5 D6 E6', act: [60, 'A4 E5:3 | D5:1.5 E5:.5 B4:2 |'], colour: 'D4 F#4 A4 B4 E5', lead: 'flute', ring: 'cel' },
  home: { scale: 'D E F# A B', ladder: ['F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5'], home: 'D2 A2 F#3 D4', top: 'A5 D6 F#6', act: [66, 'D5 A5 B5:2 | F#5:2 E5:2 |'], colour: 'D4 F#4 A4 B4 E5', lead: 'box', ring: 'cel' },
};
/** Long sounds are made in small steps, so that the music can be served in between. */
export type Work<T> = Generator<void, T, void>;
/** At the default 60 beats a minute, beats can be read as seconds. */
function* play(sr: number, rack: Rack, scale: string, sec: number, p: Record<string, string>, bpm = 60, human = 0.6, beats = 4): Work<Studio> {
  const bars = Math.ceil((sec * bpm) / 60 / beats) + 1, parts: Record<string, PartDef> = {}, lines: Record<string, string> = {};
  for (const [k, t] of Object.entries(p)) { parts[k] = P[k]; const n = (t.match(/\|/g) ?? []).length, drum = P[k].in.startsWith('drum'); lines[k] = drum ? t + ' / ................'.repeat(Math.max(0, bars - t.split('/').length)) : t + ` -:${beats} |`.repeat(Math.max(0, bars - n)); }
  const s: Section = { bars, rit: 0, p: lines }, th: Theme = { bpm, beats, key: '', scale, space: 'hall', gain: 0, human, wind: { low: 0, howl: 0, air: 0, tune: [62, 69], speed: 1, void: 0, full: 0 }, chords: {}, pats: {}, parts, sec: { x: s }, form: 'x' };
  const o = new Orchestra(th, sr, rack, { seed: 3, start: 0.004 }), out = new Studio(sr, sec, 5, true), b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK)); for (let i = 0; i + BLOCK <= out.n; i += BLOCK) { o.render(b[0], b[1], b[2], b[3]); out.l.set(b[0], i); out.r.set(b[1], i); if (i % (BLOCK * 16) === 0) yield; }
  return out;
}
const up = (n: string, k = 1): string => n.replace(/(-?\d)$/, (d) => String(+d + k));
/** The three notes. */
const TE = ['D', 'A', 'B'];

/** Everything that is composed on demand, by key: 'cue/word/stone/3' · 'beat/か/river' · 'tune/アナタへ/lantern/box' · 'read/12/stone'. */
export function* piece(key: string, sr: number, rack: Rack): Work<Float32Array<ArrayBuffer>[]> {
  const [kind, a, b, c, place] = key.split('/'); if (kind === 'cue') return yield* cueSound(a as Cue, b as Act, +(c ?? 0), sr, rack, (place ?? FIRST[b as Act]) as SceneMusic);
  if (kind === 'beat') { const q = beatsOf(a)[0]; if (!q) return [new Float32Array(1)]; return [beatSound(sr, q, b as Act).l]; }
  const go = (sec: number, p: Record<string, string>, bpm?: number): Work<Studio> => play(sr, rack, BAND.home.scale, sec, p, bpm, 0.5), end = (s: Studio, sec: number, lufs: number): Float32Array<ArrayBuffer>[] => { const n = s.n / sr; s.shape((t) => 1 - smooth((t - n + sec) / sec)).level(lufs); return [s.l, s.r]; };
  if (kind === 'read') { const i = /^\d+$/.test(a) ? +a : a, last = i === READ.findIndex((r) => r.line === 'l10' && r.note === 'D5'); return end(yield* readSound(i, b as Giver, go), last ? 2.6 : 1.2, last ? -22 : -25); }
  return yield* tune(a, b as Act, c === 'all', sr, rack);
}
/** A word or a name as music: once for a music box, or once for everybody, with the bells on. The chords are chosen so that any name works. */
function* tune(text: string, act: Act, all: boolean, sr: number, rack: Rack): Work<Float32Array<ArrayBuffer>[]> {
  const t = tuneLine(text, act), low = tuneLine(text, act, -1), bpm = all ? 88 : 104, q = (n: number): number => Math.ceil(n / 4) * 4, fill = (line: string, n: number): string => { // cut a run of beats into bars of four
    const out: string[] = []; let k = 0; for (const x of line.split(' ')) { const [n0, d0] = x.split(':'); let d = +(d0 ?? 1); while (d > 0) { const r = Math.min(d, 4 - (k % 4)); out.push(`${d === +(d0 ?? 1) ? n0 : '-'}:${r}`); d -= r; k += r; if (k % 4 === 0) out.push('|'); } } if (k < n) out.push(`-:${n - k}`, '|'); return out.join(' '); };
  const n = q(t.beats), last = low.notes[low.notes.length - 1] ?? 74, N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], nm = (m: number): string => N[m % 12] + (Math.floor(m / 12) - 1), sec = (n * 60) / bpm + (all ? 5 : 2.5);
  if (!all) { const s = yield* play(sr, rack, BAND[act].scale, sec, { box: 'mf ' + fill(t.line, n), soft: 'p ' + fill(low.line, n), rin: 'pp ' + '-:4 | '.repeat(n / 4) + `${nm(last + 12)}:4 |` }, bpm, 0.35); s.shape((x) => 1 - smooth((x - sec + 1.4) / 1.4)).level(-25); return [s.l, s.r]; }
  // IV V vi I under it, as many bars as it needs, and then home
  const C = act === 'river' || act === 'stone' ? { b: ['C3', 'D3', 'E2', 'G2'], p: ['E4 G4 B4', 'D4 A4', 'D4 G4 B4', 'D4 G4 B4'] } : { b: ['G2', 'A2', 'B2', 'D3'], p: ['B3 D4 F#4', 'A3 D4 E4', 'A3 D4 F#4', 'A3 D4 F#4'] }, bars = n / 4, at = (k: number): number => (k >= bars ? 3 : (k + Math.max(0, 3 - bars)) % 3), line = (f: (k: number) => string): string => Array.from({ length: bars + 1 }, (_, k) => f(at(k))).join(' ');
  const s = yield* play(sr, rack, BAND[act].scale, sec, { box: 'f ' + fill(t.line, n), cel: 'mf ' + fill(t.line, n), flute: 'mf ' + fill(low.line, n), koto: 'mf ' + fill(low.line, n), low: 'f ' + line((k) => `${C.b[k]}:4 |`), pad: 'mf ' + line((k) => `[${C.p[k]}]:4 |`), bow: 'mf ' + line((k) => `[${C.p[k]}]:4 |`), soft: 'mf ' + line((k) => `{${C.b[k]}..${C.p[k].split(' ').pop()}}:2 -:2 |`), suzu: Array(bars + 1).fill('x...x...x...x...').join(' / '), taiko: Array(bars).fill('x.......o.......').join(' / ') + ' / X...............', rin: 'mp ' + '-:4 | '.repeat(bars) + `${nm(last + 12)}:4 |`, chime: 'mp ' + '-:4 | '.repeat(bars) + 'A6:2 D7:2 |' }, bpm, 0.6);
  s.shape((x) => 1 - smooth((x - sec + 2.4) / 2.4)).level(-19.5); return [s.l, s.r];
}

/** The act whose players give the cues of a place: its theme may say so (themes/detours.ts), else the list at the top. */
export const bandOf = (s: SceneMusic): Act => THEMES[s].act ?? actOf(s);
/** Which of the cues are made of the tune of the place (tunes.ts). Their key ends with the name of its music. */
export const TUNED: readonly Cue[] = ['word', 'colour', 'solved'];
const FIRST: Record<Act, SceneMusic> = { stone: 'trailhead', river: 'ferry', lantern: 'shops', summit: 'steles', home: 'letter' }, NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], nm = (m: number): string => NAMES[m % 12] + (Math.floor(m / 12) - 1), r3 = (x: number): number => Math.round(x * 1000) / 1000;
/** Notes as one bar of `total` beats. oct: how many octaves higher. */
const bar = (notes: { b: number; d: number; m: number }[], total: number, how: string, oct = 0, art = '', hold = false): string => {
  let t = 0; const out = [how]; notes.forEach((n, i) => { if (n.b > t + 1e-6) out.push(`-:${r3(n.b - t)}`); const last = i === notes.length - 1, d = last && hold ? total - n.b : Math.min(n.d, last ? total - n.b : notes[i + 1].b - n.b); out.push(`${nm(n.m + 12 * oct)}${art}:${r3(d)}`); t = n.b + d; }); if (total - t > 1e-6) out.push(`-:${r3(total - t)}`); return `${out.join(' ')} |`;
};
/** The first word brings the first notes of the tune, the last one all of it. Quick, like somebody who remembers: the orchestra says it again after this, in its own time. */
function* wordSound(place: SceneMusic, act: Act, step: number, sr: number, rack: Rack): Work<Float32Array<ArrayBuffer>[]> {
  const T = tuneOf(THEMES[place]), n = Math.max(2, Math.round((T.notes.length * (Math.min(step, 7) + 1)) / 8)), first = T.notes[0].b, notes = T.notes.slice(0, n).map((x) => ({ ...x, b: x.b - first })), whole = T.notes.at(-1)!.b - first, pace = clamp(T.notes.length / 3.3, 2.2, 4.8) / Math.max(1, whole); // seconds for a beat
  const end = notes[n - 1].b, total = r3(end + 2.6 / pace), sec = total * pace, all = step >= 7, ch = T.chords.map((c) => ({ b: Math.max(0, c.b - first), c: c.c })).filter((c, i, l) => c.b <= end + 1e-6 && (i === l.length - 1 || l[i + 1].b > 0.001)), at = (f: (c: { c: { bass: number[]; pad: number[] } }) => string, how: string): string => { let t = 0; const out = [how]; ch.forEach((c, i) => { if (c.b > t + 1e-6) { out.push(`-:${r3(c.b - t)}`); t = c.b; } const d = (i < ch.length - 1 ? ch[i + 1].b : total) - c.b; out.push(`${f(c)}:${r3(d)}`); t = c.b + d; }); if (total - t > 1e-6) out.push(`-:${r3(total - t)}`); return `${out.join(' ')} |`; };
  const p: Record<string, string> = { [act === 'lantern' || act === 'home' ? 'box' : 'koto']: bar(notes, total, 'mf', 0, '', true), low: at((c) => nm(c.c.bass[0] < 36 ? c.c.bass[0] + 12 : c.c.bass[0]), 'mp'), soft: at((c) => `[${c.c.pad.map(nm).join(' ')}]`, 'p') };
  const over = act === 'river' ? 'jar' : act === 'stone' ? 'ishi' : 'cel'; if (step >= 3) p[over] = bar(notes, total, step >= 5 ? 'mp' : 'p', act === 'stone' ? 0 : 1, '', true); if (all) { p.pad = at((c) => `[${c.c.pad.map(nm).join(' ')}]`, 'mf'); p.flute = bar(notes, total, 'mp', 0, '', false); }
  p[act === 'river' ? 'frog' : 'rin'] = act === 'river' ? '................' : `p -:${r3(end)} ${nm(notes[n - 1].m + (notes[n - 1].m < 76 ? 12 : 0))}:${r3(total - end)} |`;
  const s = yield* play(sr, rack, BAND[act].scale, sec, p, 60 / pace, 0.35, total); const len = s.n / sr; s.shape((t) => 1 - smooth((t - Math.min(len, sec) + 1.4) / 1.3)).level(-23 + Math.min(step, 7) * 0.3); return [s.l, s.r];
}
/** The colour runs into the paper: the chord of the place opens like a fan, and in it, high up and quite calm, the first bars of its tune. */
function* colourSound(place: SceneMusic, act: Act, sr: number, rack: Rack): Work<Float32Array<ArrayBuffer>[]> {
  const T = tuneOf(THEMES[place]), b0 = T.notes[0].b, few = T.notes.filter((n) => n.b < b0 + T.beats * (T.beats > 8 ? 1 : 2)).slice(0, 8), last = few.at(-1)!, pace = Math.min(0.62, 3 / Math.max(1, last.b - b0)), c = T.chords[0].c, scale = BAND[act].scale, lead = 1.15 / pace, total = r3(lead + last.b - b0 + 3.2 / pace), notes = few.map((n) => ({ ...n, b: n.b - b0 + lead })), pad = c.pad.map(nm).join(' '), root = c.bass[0] < 36 ? c.bass[0] + 12 : c.bass[0], up2 = nm(c.pad.at(-1)! + 12);
  const p: Record<string, string> = { pad: `mf [${pad}]:${total} |`, bow: `mp [${pad}]:${total} |`, air: `mf [${pad}]:${total} |`, low: `mf ${nm(root)}:${total} |`, soft: `mf -:${r3(0.15 / pace)} {${nm(root + 12)}..${up2}}:${r3(1.1 / pace)} -:${r3(total - 1.25 / pace)} |`, rin: `mp -:${r3(0.9 / pace)} ${nm(few[0].m + 12)}:${r3(total - 0.9 / pace)} |`, cel: bar(notes, total, 'mf', 1, '', true) };
  p[act === 'lantern' || act === 'home' ? 'box' : act === 'river' ? 'jar' : 'koto'] = bar(notes, total, 'mf', 0, '', true); const sec = total * pace, s = yield* play(sr, rack, scale, sec, p, 60 / pace, 0.35, total); s.shape((t) => 1 - smooth((t - sec + 2.4) / 2.3)).level(-20.5); return [s.l, s.r];
}
/** Everything fits: a run upwards, the first bar of the tune in both hands, and the chord it lives in. */
function* solvedSound(place: SceneMusic, act: Act, sr: number, rack: Rack): Work<Float32Array<ArrayBuffer>[]> {
  const T = tuneOf(THEMES[place]), b = BAND[act], b0 = T.notes[0].b, few = T.notes.filter((n) => n.b < b0 + T.beats - 1e-6).slice(0, 6), end = few.at(-1)!, span = Math.max(1, end.b - b0), k = 1.05 / span, c = T.chords[0].c, notes = few.map((n) => ({ b: 0.7 + (n.b - b0) * k, d: 1, m: n.m })), hit = 0.7 + span * k + 0.42, lo = up(b.ladder[0], -1), hi = b.ladder[6], root = c.bass[0] < 36 ? c.bass[0] + 12 : c.bass[0], total = 8, tail = r3(total - hit), lead = act === 'lantern' || act === 'home' ? 'box' : 'koto', body = bar(notes, hit, 'f').slice(0, -2);
  const p: Record<string, string> = { [lead]: `${body} [${b.top}]:${tail} |`, soft: `f {${lo}..${hi}}:.6 -:${r3(hit - 0.6)} [${[c.bass[0] + 12, ...c.pad].map(nm).join(' ')}]:${tail} |`, low: `f -:${r3(hit)} ${nm(root)}:${tail} |`, cel: `${bar(notes, hit, 'mp', 1).slice(0, -2)} ${b.top.split(' ').at(-1)}:${tail} |`, pad: `mf -:.7 [${c.pad.map(nm).join(' ')}]:${r3(total - 0.7)} |`, bow: `mp -:${r3(hit)} [${c.pad.map(nm).join(' ')}]:${tail} |`, bell: `mp -:${r3(hit)} ${nm(root)}:${tail} |`, rin: `mp -:${r3(hit)} ${b.top.split(' ')[0]}:${tail} |` };
  const s = yield* play(sr, rack, b.scale, 6.4, p, 60, 0.3, total); s.shape((t) => 1 - smooth((t - 4.4) / 2)).level(-20); return [s.l, s.r];
}

export function* cueSound(name: Cue, act: Act, step: number, sr: number, rack: Rack, place: SceneMusic = FIRST[act]): Work<Float32Array<ArrayBuffer>[]> {
  if (name === 'word') return yield* wordSound(place, act, step, sr, rack); if (name === 'colour') return yield* colourSound(place, act, sr, rack); if (name === 'solved') return yield* solvedSound(place, act, sr, rack);
  const b = BAND[act], go = (sec: number, p: Record<string, string>, bpm?: number, human?: number): Work<Studio> => play(sr, rack, b.scale, sec, p, bpm, human), tail = (s: Studio, sec: number, lufs: number): Float32Array<ArrayBuffer>[] => { const n = s.n / sr; s.shape((t) => 1 - smooth((t - n + sec) / sec)).level(lufs); return [s.l, s.r]; };
  if (name === 'found') return tail(yield* go(2.2, { koto: `mf ${b.ladder[2]}*:.13 ${b.ladder[4]}*:.13 ${b.ladder[5]}*:3.74 |`, [b.ring]: `p -:.26 ${up(b.ladder[5], b.ring === 'chime' ? 2 : 0)}:3.74 |` }), 0.7, -24);
  if (name === 'tegami' || name === 'fox') {
    const quick = name === 'fox', d = quick ? 0.12 : 0.4, o = quick ? 1 : 0, line = (oct: number, art = ''): string => `${TE[0]}${oct}${art}:${d} ${TE[1]}${oct}${art}:${d} ${TE[2]}${oct}${art}:${4 - 2 * d} |`;
    const p: Record<string, string> = act === 'stone' ? { koto: 'mf ' + line(4 + o), rin: 'mp ' + line(5 + o) } : act === 'river' ? (quick ? { jar: 'mf ' + line(5), koto: 'mp ' + line(5, '*') } : { flute: `mf (D4:${d} A4:${d} B4%:1.6) -:${2.4 - 2 * d} |`, jar: 'mp ' + line(5) }) : act === 'summit' ? { cel: 'mf ' + line(5 + o), rin: 'mp ' + line(5 + o), koto: 'mp ' + line(4 + o) } : { box: 'mf ' + line(5 + o), soft: 'mp ' + line(4 + o) };
    const s = yield* go(quick ? 2.2 : 3.2, p, 60, 0.3); if (quick) { const f = new Studio(sr, 0.5, 9, true); for (const [t, x] of [[0, 3000], [0.12, 3400], [0.25, 2700]]) f.noise(t, 0.03, 'bp', x, 0.9, 0.05, [0.0008, 0.02]); for (let i = 0; i < f.n; i++) { s.l[i] += f.l[i]; s.r[i] += f.r[i]; } } return tail(s, 0.9, -25);
  }
  if (name === 'act') {
    const [bpm, tune] = b.act, two = '-:4 | ' + tune, bars = (4 * 60) / bpm; return tail(yield* go(bars * 4 + 1.5, { clap: 'X.....X......... / ................ / ................ / ................ / ................', taiko: '............X... / ................ / ................ / ............o... / X...............', [b.lead]: 'mf ' + two, soft: `mp -:4 | [${b.home}]:4 | [${b.home}]:4 | [${b.home}]:4 |`, pad: `mp -:3 [${b.colour}]:1 | [${b.colour}]:4 | [${b.colour}]:4 |`, bell: `mp -:4 | -:4 | -:4 | ${b.home.split(' ')[0]}:4 |`, rin: `p -:4 | -:4 | -:4 | ${b.top.split(' ')[0]}:4 |` }, bpm), 2, -20);
  }
  if (name === 'secret') return tail(yield* go(2.4, { shami: `mf ${b.ladder[4]}':.18 ${b.ladder[2]}':.18 ${b.ladder[5]}^:3.64 |`, pon: '...x............', moku: '.x..o...........', frog: '.....x..........' }), 0.8, -24.5);
  if (name === 'fold') { const s = yield* go(4.2, { box: 'mf D5:.5 A5:.5 B5:.55 F#6:2.45 |', soft: 'mp D4:.5 A4:.5 B4:.55 -:2.45 |', rin: 'p -:1.55 F#5:2.45 |' }, 60, 0.2); const f = paper(sr, [0, 0.5, 1, 1.55], 4.2); for (let i = 0; i < f.n && i < s.n; i++) { s.l[i] += f.l[i]; s.r[i] += f.r[i]; } return tail(s, 1, -26); }
  if (name === 'unfold') { const s = yield* go(8, { box: 'mp B5:.8 A5:.8 F#5:.8 E5:1.6 | D5:4 |', soft: 'mp -:4 | {D3..D6}:1.4 -:2.6 |', pad: 'mp [D4 F#4 A4 B4]:4 | [D4 E4 F#4 A4]:4 |', bow: 'mp -:3 [A3 D4 F#4]:1 | [A3 D4 F#4 A4]:4 |', low: 'mf -:4 | D2:4 |', cel: 'mp -:4 | -:.6 D6:.3 E6:.3 F#6:.3 A6:2.5 |', rin: 'mp -:4 | D5:4 |' }, 60, 0.3); const f = paper(sr, [0, 0.8, 1.6, 2.4, 3.9], 8); for (let i = 0; i < f.n && i < s.n; i++) { s.l[i] += f.l[i]; s.r[i] += f.r[i]; } return tail(s, 2.2, -22); }
  if (name === 'twist') return tail(yield* go(7, { koto: 'mf D4:.62 A4:.62 B4:2.76 |', flute: 'mf (D4:.62 A4:.62 B4%:2.6) -:.16 |', box: 'mf D5:.62 A5:.62 B5:2.76 |', rin: 'mp D5:.62 A5:.62 B5:2.76 |', low: 'mf D3:1.24 G2:2.76 |', pad: 'mf -:1.24 [B3 D4 F#4 A4]:2.76 | -:4 |', bow: 'mp -:1.24 [B3 D4 F#4 A4]:2.76 | -:4 |', bell: 'mp -:1.24 G2:2.76 |' }, 60, 0.25), 2.6, -20);
  if (name === 'delivered') return tail(yield* go(8, { box: 'mf D5:.6 A5:.6 B5:.9 D6:1.9 |', flute: 'mp -:2.1 (D5%:1.9 | D5:1) -:3 |', koto: 'mf D4:.6 A4:.6 B4:.9 [D4 A4 D5]:1.9 |', low: 'mf G2:2.1 D2:1.9 |', pad: 'mf [B3 D4 G4]:2.1 [A3 D4 F#4 A4]:1.9 | [A3 D4 F#4 A4]:2 -:2 |', bow: 'mp [B3 D4 G4]:2.1 [A3 D4 F#4 A4]:1.9 | [A3 D4 F#4 A4]:2 -:2 |', rin: 'mp -:2.1 D6:1.9 |', cel: 'mp -:2.5 F#6:.25 A6:.25 D7:1 |', bell: 'mp -:2.1 D3:1.9 |' }, 60, 0.3), 2.8, -20);
  if (name === 'onetree') { // I-1: four timbers are one tree. creak, a climbing row of single notes, at 2.0 the first full chord of the game, 2.6 the root, 4.5 leaves
    const s = yield* go(9.5, { koto: 'mf -:.45 D4:.24 G4:.22 A4:.2 B4:.18 D5:.16 E5:.14 G5:.12 A5:.11 B5:.09 D6:.09 [G4 B4 D5 G5]:2 |', soft: 'f -:2 [G2 D3 G3 B3]:2 | -:.5 {G3..D5}:1 -:2.5 |', low: 'f -:2 G2:.6 D2:1.4 | C3:2 G2:2 |', taiko: '........X..x.... / ................', pad: 'mf -:2 [B3 D4 G4 A4]:2 | [B3 D4 E4 G4]:2 [B3 D4 G4]:2 |', bow: 'mp -:2 [G3 B3 D4 G4]:2 | [G3 C4 E4 G4]:2 [G3 B3 D4 G4]:2 |', cel: 'mp -:2.2 G5:.2 A5:.2 B5:.2 D6:.2 G6:1 | -:4 |', rin: 'mp -:2 D6:2 | -:2 G5:2 |' }, 60, 0.4), w = new Studio(sr, 9.5, 21, true);
    for (const [f, g] of [[150, 1], [240, 0.6]]) w.noise(0, 1.5, 'bp', f, 9, 0.6 * g, [0.2, 0.7, 0.6], 0, ((): (() => number) => { let p = 0; const r = w.rng; return () => { p += (26 + 14 * r.u()) / sr; if (p >= 1) { p -= 1; return 2 * r.u(); } return 0; }; })()); const r = w.rng; for (const p of [-0.6, 0.6]) w.noise(4.2, 4.8, 'bp', (t) => 3200 + 900 * Math.sin(t * 5 + p), 0.8, 0.5, (t) => smooth(t / 0.7) * Math.exp(-Math.max(0, t - 0.7) / 1.1), p, () => (r.u() < 0.02 ? r.u() * 2 - 1 : 0.02 * (r.u() - 0.5))); blend(s, w, 0.5); return tail(s, 2.4, -20); }
  if (name === 'forest') { // I-3: three struck notes, the biggest drum of the act, every string there is, climbing, and then a view
    const g = (o: string, a: string): string => `mf -:1.2 {D3..${a}}:.5 {G3..${o}}:.5 {A3..D6}:.5 {D4..G6}:.5 {G4..B6}:.45 -:.35 | [G3 D4 G4 B4]:4 |`; const s = yield* go(11, { koto: g('B5', 'G5'), soft: 'f -:1.35 {G2..D5}:.6 {D3..G5}:.6 {G3..B5}:.6 {B3..D6}:.6 -:.25 | -:.2 [G2 D3 B3 D4 A4]:3.8 |', rin: 'mf -:.5 D5:.22 D5:.22 D5:3.06 | -:.2 G5:3.8 |', low: 'ff -:1.2 G2:2.8 | -:.2 G2:3.8 |', taiko: '....XX..o.o.x.x. / X...............', bow: 'mf -:2 [G3 B3 D4]:2 | -:.2 [G3 B3 D4 G4 A4]:3.8 | -:4 |', pad: 'mf -:4 | -:.2 [B3 D4 G4 A4]:3.8 | [B3 D4 G4]:2 -:2 |', flute: 'mf -:4 | -:.6 (D5:.5 G5:.5 A5:.5 B5%:1.9) | -:4 |', cel: 'mp -:4 | -:.3 D6:.15 G6:.15 A6:.15 B6:.15 D7:3.1 |' }, 60, 0.35); return tail(s, 3, -19.5); }
  if (name === 'ride') return tail(yield* go(3, { taiko: 'x..x..x.x.x.xxX.', moku: 'o.o.o.o.o.o.oo..', pon: '........x.......', koto: "mf D4':.33 G4':.33 A4':.33 G4':.33 A4':.33 B4':.33 D5':.25 E5':.25 G5':.25 A5:1.27 |" }, 60, 0.4), 0.5, -21);
  if (name === 'almost') return tail(yield* go(9.5, { flute: 'mp (D5:1 B4:.5 A4:.5 G4:1.4) -:.6 | (A4:.6 B4:.6 D5:.8 E5%:2) | (D5:1 A4%:2.3) -:.7 |', jar: 'pp -:3.2 D5:.8 | -:4 | -:4 |' }, 60, 0.7), 1, -27);
  if (name === 'dear') return tail(yield* go(6.5, { flute: 'mp G4%:3.4 -:.6 | -:4 |', soft: 'mf [G2 D3 B3 D4 G4]:4 | -:4 |', pad: 'mf [B3 D4 G4]:4 | -:4 |', cel: 'mp -:.3 G5:.3 B5:.3 D6:3.1 |', low: 'mf G2:4 |' }, 60, 0.4), 2, -22);
  if (name === 'blossom') { // IV-4, after the last word: all the words stand there as one tree and open. It begins on the G on which 'dear' ends. te-ga-mi three times, stone, river, lantern, every time an octave higher, while the wave runs through the forest;
    // at 7.7 s it is at the horizon and everybody plays the turn of the letter, with the two notes that were always missing (C#, G). It stays open: the end belongs to 'whole'. Three beats to a bar, 2.57 s each
    return tail(yield* play(sr, rack, BAND.home.scale, 16.2, {
      koto: "mp D4:.7 A4:.7 B4:1.6 | p {G3..B4}:.5 -:2.5 | p {A3..E5}:.5 -:1.5 mp {E4..F#5}:1 | ff {D4..A5}:.6 -:2.4 | mf - A4 E5 | - A4 C#5 | -:3 |", soft: 'pp {G2..D5}:1 -:2 | p [F#2 D3 A3]:1 D4 F#4 | mp [A2 E3 B3]:1 D4 E4 | ff [G2 D3 B3 F#4]:1 A4 B4 | mf [A2 E3 G3]:1 C#4 E4 | [F#2 C#3 A3]:1 C#4 E4 | p [B2 F#3 D4]:3 |',
      flute: 'p -:3 | (D5:.7 A5:.7 B5%:1.5) -:.1 | -:3 | ff (F#5%:2 E5) | mf (D5%:2 C#5) | mp (B4:2 A4%) | -:3 |', box: 'mp -:3 | -:3 | D6:.7 A6:.7 B6:1.6 | ff F#6:2 E6 | f D6:2 C#6 | mf B5:2 A5 | mp D6:3 |', cel: 'pp -:3 | -:3 | A5:.5 B5:.5 D6:.5 p E6:.5 F#6:.5 mp A6:.5 | f D7 A6 B6:.5 F#6:.5 | mp E6:.5 C#6:.5 G6 E6 | p C#6:.5 A5:.5 E6 C#6 | F#5:.5 A5:.5 E6:2 |',
      bow: 'pp [B3 D4 G4]:3 | p [A3 D4 F#4]:3 | mp [B3 D4 E4 A4]:3 | ff [D4 F#4 B4 F#5]:2 [D4 F#4 B4 E5] | [C#4 G4 B4 D5]:2 [C#4 E4 G4 C#5] | mf [C#4 E4 A4 B4]:2 [C#4 E4 A4] | mp [B3 D4 F#4]:3 |', pad: 'p [B3 D4 G4]:3 | [A3 D4 F#4]:3 | mp [B3 D4 E4]:3 | f [B3 D4 F#4 A4]:3 | [G3 C#4 E4]:3 | mf [A3 C#4 E4]:3 | mp [B3 D4 F#4]:3 |',
      low: 'pp G2:3 | p F#2:3 | mp A2:3 | ff G2:3 | f A2:3 | mf F#2:3 | B2:3 |', ishi: 'mp -:3 | -:3 | -:3 | f D5 A5 B5 | -:3 | -:3 | -:3 |', jar: 'mp -:3 | -:3 | -:3 | -:1.5 D6:1.5 | -:3 | -:1.5 A5:1.5 | -:3 |', bell: 'f -:3 | -:3 | -:3 | G2:3 | -:3 | -:3 | -:3 |', rin: 'mp G5:3 | -:3 | -:3 | D6:3 | -:3 | -:3 | F#5:3 |',
      taiko: '............ / ............ / o...o..oo.oo / X........... / ........o... / ............ / ............', suzu: '............ / x.....x..... / x..x..x..x.. / x...x...x... / x...x...x... / x.....x..... / ............', chime: 'p -:3 | -:3 | -:3 | A6:3 | D7:3 | E6:3 | A6:3 |',
    }, 70, 0.6, 3), 3.4, -18.5);
  }
  if (name === 'steps') return tail(yield* go(12, { taiko: '...X...x....x... / x...o...o....... / ................', koto: "f -:.8 [D3 A3 D4]':1.2 [D3 A3 D4]':1.6 [G3 D4]':.4 | -:.8 [D3 A3]':1.2 [E3 B3]':1.2 -:.8 | [D3 G3 D4]:4 |", low: 'f -:.8 D2:1.2 G2:1.2 E2:.8 | C3:1.2 G2:1.2 D3:1.2 -:.4 | D2:4 |', ishi: 'f -:.8 D5:.6 A5:.6 B5:.6 F#5:.6 E5:.6 -:.2 | -:.4 B4:.6 D5:.6 E5:.6 D5:.6 A5:.6 B5:.6 | F#5:.6 E5:.6 -:2.8 |', moku: '...x.o.x.o.x.o.x / .x.o.x.o.x.o.... / ................' }, 60, 0.25), 1.6, -19);
  if (name === 'moon') return tail(yield* go(8, { flute: 'mp (D4:.55 A4:.9 B4:.95 F#4:.8 E4%:.8 | E4:1.6) -:2.4 |', jar: 'pp D5:.55 A5:.9 B5:.95 F#5:.8 E5:.8 | -:4 |', soft: 'p -:.2 [D3 A3 F#4]:2.2 [G2 D3 B3]:1.6 | [A2 E3 D4]:4 |', pad: 'mp [A3 D4 F#4]:2.4 [B3 D4 F#4]:1.6 | [A3 D4 E4]:3 - |' }, 60, 0.6), 2, -26);
  if (name === 'deep') { const s = yield* go(8, { bell: 'mf D2:4 |', low: 'mf D2:4 |' }, 60, 0.2), w = new Studio(sr, 8, 33, true); w.tone(0, 7, 36.7, 0.5, (t) => smooth(t / 0.5) * Math.exp(-t / 2.2), 0, [-5, -14]).noise(0, 6, 'bp', 146, 5, 0.5, (t) => smooth(t / 0.9) * Math.exp(-t / 1.5)); blend(s, w, 0.9); return tail(s, 2.5, -23); }
  if (name === 'scale') { const N = ['A3', 'B3', 'C#4', 'E4', 'F#4', 'A4', 'B4', 'C#5', 'E5', 'F#5', 'A5', 'B5', 'C#6', 'E6', 'F#6', 'A6', 'B6', 'C#7']; let t = 0, bar = 0; const toks: string[] = []; for (let i = 0; i < 34 && t < 5.95; i++) { let d = Math.max(0.085, 1 * 0.86 ** i); if (t < 4 && t + d > 4) d = 4 - t; toks.push(`${N[Math.min(N.length - 1, i < 18 ? i : 6 + (i % 12))]}:${d.toFixed(4)}`); t += d; if (!bar && Math.abs(t - 4) < 1e-6) { toks.push('|'); bar = 1; } } const used = toks.slice(toks.indexOf('|') + 1).reduce((n, x) => n + +x.split(':')[1], 0); const line = toks.join(' ') + ` -:${(4 - used).toFixed(4)} |`; return tail(yield* go(7.5, { box: 'mp ' + line, cel: 'p ' + line, soft: 'p A2:4 | E3:4 |' }, 60, 0.1), 1.2, -22); }
  if (name === 'shrink') { const w = new Studio(sr, 4, 12, true), k = (t: number): number => 26 ** smooth(t / 2.5); w.tone(0, 3.4, (t) => 58 * k(t), 0.5, (t) => Math.min(1, t / 0.006) * Math.exp(-t / 1.5) * (t < 2.5 ? 1 : Math.exp(-(t - 2.5) / 0.09)), 0, [-7, -12, -18]); w.tone(0, 3.4, (t) => 87.5 * k(t), 0.25, (t) => Math.exp(-t / 1.1) * (t < 2.5 ? 1 : 0), -0.4, [-9]).tone(0, 3.4, (t) => 117 * k(t), 0.2, (t) => Math.exp(-t / 1.0) * (t < 2.5 ? 1 : 0), 0.4); w.noise(0, 2.6, 'bp', (t) => 130 * k(t), 2, 0.5, (t) => smooth(t / 0.1) * (1 - smooth((t - 2.3) / 0.3))); w.bell(2.5, 'box', 98, 0.7, 0, 0.5); return tail(w, 0.5, -20); }
  if (name === 'climb') { const s = yield* go(8.5, { bow: 'mf D3:4 | D3:4 |', bell: 'p -:3.2 D3:.8 | -:4 |', cel: 'mp -:3.2 D6:.2 E6:.2 F#6:.2 A6:.2 | B6:.2 D7:3.8 |' }, 60, 0.3), w = new Studio(sr, 8.5, 77, true); w.noise(0, 6.5, 'lp', (t) => 70 + 60 * smooth(t / 3), 0.9, 1.2, (t) => smooth(t / 1.2) * (1 - smooth((t - 3) / 3))); for (const [m, p] of [[50, 0], [57, -0.5], [62, 0.5]]) w.tone(0, 6.5, (t) => mtof(m + 12 * smooth(t / 3.4)) * (1 + 0.004 * Math.sin(t * 34)), 0.11, (t) => smooth(t / 1.4) * (1 - smooth((t - 3.8) / 2.6)), p, [-5, -9, -14, -18]); blend(s, w, 0.9); return tail(s, 2.4, -20); }
  if (name === 'sunrise') { // silence, one stroke of the big bell, and then the light walks down the mountain: a bar of stone, a bar of river, a bar of lanterns
    return tail(yield* go(15.5, { bell: 'f -:.8 D2:3.2 | -:4 | -:4 | D3:4 |', bow: 'mp -:2 [A3 D4]:2 | [A3 D4 F#4]:4 | [B3 D4 G4]:4 | [A3 D4 F#4 A4]:4 |', pad: 'mp -:2 [A3 D4 E4]:2 | [B3 D4 G4]:4 | [G3 B3 E4]:4 | [A3 D4 F#4 A4]:4 |', koto: 'mf -:4 | A4:.75 A4:.25 B4:.5 A4:.5 G4:.5 E4:1.5 | -:4 | -:4 |', flute: 'mf -:4 | -:2.4 (B4:.5 A4:.15 B4:.15 D5:.4 B4:.4 | A4:.5 G4:.15 A4:.15 E4%:1.2) -:2 | -:4 |', box: 'mf -:4 | -:4 | -:1.5 C#5:.35 E5:.18 A5:.52 F#5:.18 E5:.17 C#5:.18 B4:.17 C#5:.75 | -:.4 D5:.4 A5:.4 B5:2.8 |', cel: 'mp -:4 | -:4 | -:4 | -:1.2 D6:.3 E6:.3 F#6:.3 A6:1.9 |', low: 'mf -:4 | G2:4 | E2:2 A2:2 | D2:4 |', taiko: '................ / o............... / ................ / x...............' }, 60, 0.4), 3, -19); }
  if (name === 'whole') { // the light walks once over all twelve lines: the whole letter in five seconds
    const d = 5 / READ.length; let line = '', t = 0; for (const r of READ) { let k = d; while (k > 1e-6) { const m = Math.min(k, 4 - (t % 4)); line += `${k === d ? r.note : '-'}:${m.toFixed(5)} `; t += m; k -= m; if (4 - (t % 4) < 1e-6 || t % 4 < 1e-6) { line += '| '; t = Math.round(t / 4) * 4; } } } line += `-:${(4 - (t % 4)).toFixed(5)} |`; return tail(yield* go(9.5, { box: 'mp ' + line, cel: 'p ' + line, soft: 'mp [D3 A3 F#4]:1.2 [G2 D3 B3]:1.2 [A2 E3 D4]:1.6 | [G2 D3 B3]:1 [D2 A2 F#3 D4]:3 | -:4 |', pad: 'mp [A3 D4 F#4]:1.2 [B3 D4 F#4]:1.2 [A3 D4 E4]:1.6 | [B3 D4 F#4]:1 [A3 D4 F#4 A4]:3 | -:4 |', rin: 'mp -:4 | -:1 D6:3 |' }, 60, 0.05), 3, -21); }
  // her name: the beginning of the letter, for the first time slowly, with the light on
  if (name === 'name') return tail(yield* go(17, { box: 'mf D5 A5:2 B5 | F#5:3 E5 | B4:2 D5:2 | E5:4 | -:4 |', soft: 'mp [D3 A3]:1 F#4 A4 D5 | - F#4 A4 B4 | - G4 B4 D5 | - A4 B4 E5 | - A4 D5 F#5 |', low: 'mf D3:4 | B2:4 | G2:4 | A2:4 | D2:4 |', pad: 'mp [A3 D4 F#4]:4 | [A3 D4 F#4]:4 | [B3 D4 F#4]:4 | [A3 D4 E4]:4 | [A3 D4 F#4 A4]:4 |', bow: 'mp -:4 | [A3 D4 F#4]:4 | [B3 D4 F#4]:4 | [A3 D4 E4]:4 | [A3 D4 F#4 A4]:4 |', rin: 'p D5:4 | -:4 | -:4 | -:4 | D6:4 |', cel: 'p -:4 | -:4 | -:4 | -:4 | - F#6 A6 D7 |' }, 74, 0.5), 3, -20);
  // the star: everybody on the first beat, and the snow tune of the act comes down over it
  if (name === 'treelight') return tail(yield* go(15, { box: 'f [C#6 E6 A6]:1 C#6:.25 E6:.25 A6:.25 C#7:.25 E6 A6 | F#6:3 E6 | D6:2 C#6:2 | B5 C#6 D6 E6 | A6:4 |', cel: 'mf A6:.5 E6:.5 C#7:.5 A6:.5 E7:2 | A6:.5 F#6:.5 D6:.5 A5:.5 -:2 | F#6:.5 E6:.5 A5:.5 E6:.5 -:2 | D6:.5 F#6:.5 B5:.5 F#6:.5 G#5:.5 B5:.5 E6:.5 G#6:.5 | - C#7:.5 E7:.5 A6:2 |', flute: 'mf - (E5 A5:2) | (A5:3 G#5) | (F#5:2 E5:2) | (D5:2 E5:2) | A5%:3 - |', koto: 'mf {A3..A5}:1 [C#5 E5]:3 | {D4..F#5}:.7 -:3.3 | {E4..A5}:.7 -:3.3 | [B3 F#4 A4]:2 [G#3 E4 B4]:2 | {A3..A6}:1.6 -:2.4 |', soft: 'f [A2 E3 C#4 E4]:4 | [D3 A3 F#4 A4]:4 | [E3 A3 C#4 E4]:4 | [B2 F#3 D4]:2 [E3 B3 G#4]:2 | [A2 E3 A3 C#4]:4 |', low: 'f A2:4 | D3:4 | E2:2 E3:2 | B2:2 E2:2 | A2:4 |', bow: 'f [A3 C#4 E4 A4]:4 | [A3 D4 F#4 A4]:4 | [A3 C#4 E4 A4]:4 | [B3 D4 F#4]:2 [B3 D4 G#4]:2 | [A3 C#4 E4 A4]:4 |', pad: 'mf [A3 C#4 E4]:4 | [A3 D4 F#4]:4 | [A3 C#4 E4]:4 | [B3 D4 F#4]:2 [B3 D4 E4]:2 | [A3 C#4 E4]:4 |', suzu: 'X...x...x...x... / x...x...x...x... / x...x...x...x... / x...x...x...x... / X...............', taiko: 'X.......x....... / x.......x....... / x.......x....... / x.......x...x... / X...............', bell: 'f A2:4 | -:4 | -:4 | -:4 | A2:4 |', chime: 'mf E7:2 A7:2 | -:4 | -:4 | -:4 | - A7:3 |' }, 96, 0.6), 2.6, -19.5);
  if (name === 'gather') return yield* gather(sr, go);
  if (name === 'wave') return yield* wave(sr, go);
  // the fox folds itself again, quickly this time: ear, ear, nose, tail (0, 0.28, 0.56, 0.9 s); the tune is the same as when it opened, and it does not stop one note early
  if (name === 'refold') { const s = yield* go(4, { box: 'mf D5:.28 A5:.28 B5:.34 D6:3.1 |', soft: 'mp D4:.28 A4:.28 B4:.34 [D4 F#4 A4]:3.1 |', cel: 'mp -:1.1 F#6:.16 A6:.16 D7:2.58 |' }, 60, 0.1); blend(s, paper(sr, [0, 0.28, 0.56, 0.9], 4), 1); return tail(s, 1.2, -24); }
  if (name === 'wind') return yield* wind(sr, go);
  throw new Error(`no cue ${name}`);
}

/** Creases, one after the other. */
function paper(sr: number, at: number[], sec: number): Studio {
  const f = new Studio(sr, sec, 77, true), r = f.rng; at.forEach((t, i) => { const p = r.r(-0.4, 0.4); f.noise(t, 0.14, 'bp', (u) => 2300 + 15000 * u, 0.8, 0.05, [0.06, 0.03, 0.05], p); f.noise(t + 0.1, 0.05, 'bp', 2700 + 300 * i, 0.9, 0.16, [0.001, 0.03], p); f.noise(t + 0.1, 0.2, 'bp', 3600, 0.9, 0.55, [0.004, 0.16], p, () => (r.u() < 0.03 ? (r.u() * 2 - 1) : 0)); f.noise(t + 0.1, 0.05, 'lp', 420, 0.8, 0.07, [0.002, 0.035], p); }); return f;
}

/** Adds w under s. */
function blend(s: Studio, w: Studio, g: number): void { for (let i = 0; i < Math.min(s.n, w.n); i++) { s.l[i] += w.l[i] * g; s.r[i] += w.r[i] * g; } }

/** The lanterns on the mountain go out, one after the other, coming down: a slow drum, a low bowed note, and the wind finding its breath. 10 s; 'wind' cuts it off whenever it comes. */
function* gather(sr: number, go: Go): Work<Float32Array<ArrayBuffer>[]> {
  const T = 11, s = yield* go(T, { taiko: 'x.......x....... / x.....x.....x... / x...x...x..x..x.', bow: 'mp [B2 F#3]:4 | [B2 F#3 C#4]:4 | [B2 F#3 C#4 G4]:3 -:1 |', bell: 'mp B2:4 | -:4 | -:4 |', box: 'mp -:1 D5:.9 A5:.9 B5:1.2 | -:.5 D5:.7 A5:.7 B5:2.1 | D5:.5 A5:.5 B5:.5 D5:.4 A5:.4 B5:.4 D5:.3 A5:1 |' }, 72, 0.6), w = new Studio(sr, T, 41, true), g = (t: number): number => 0.15 + 0.85 * smooth(t / 9.5) ** 1.3;
  for (const p of [-0.7, 0.7]) { w.noise(0, T, 'bp', (t) => 230 + 520 * g(t) + 50 * Math.sin(t * 2.7 + p), 1.7, 0.6, (t) => g(t) * (0.75 + 0.25 * Math.sin(t * 1.9 + p)), p); yield; w.noise(0, T, 'lp', (t) => 90 + 70 * g(t), 0.8, 0.5, g, p); yield; } blend(s, w, 0.55); s.shape((t) => 1 - smooth((t - T + 1) / 1)).level(-21); return [s.l, s.r];
}
type Go = (sec: number, p: Record<string, string>, bpm?: number, human?: number) => Work<Studio>;
/**
 * The wave alone, second by second as in docs/acts/act1.md, for whoever wants to time the drums before it with 'gather': 0.0 everything holds its breath, 0.3 the wind hits, 0.6 the signs come off, 1.0 to 3.4 the colour is dragged
 * across the picture, 3.6 stillness, one high glass note, and then nothing.
 */
function* wave(sr: number, go: Go): Work<Float32Array<ArrayBuffer>[]> {
  const T = 8.5, stop = 3.55, e = (t: number): number => (t < 0.28 ? 0 : t < stop ? 0.55 + 0.45 * smooth((t - 0.28) / 2.4) : 0), r = new Rng(8), w = new Studio(sr, T, 4242, true);
  const s = yield* go(T, { koto: 'f -:.6 {B4..D4}:.4 {F#5..B4}:.35 {D6..F#4}:.4 {B5..D4}:.4 {F#6..B4}:.45 {B3..B6}:.9 -:.5 | -:4 |', box: 'mf -:.6 D5:.3 A5:.3 B5:.3 D6:.22 A6:.22 B6:.22 D7:.16 A6:.16 B6:.16 D7:.9 -:.46 | -:4 |', taiko: '.X.x.x.xxxxXXX.. / ................', bow: 'f -:.3 [B2 F#3 B3 D4 G4]:3.2 -:.5 | -:4 |' }, 60, 0.5);
  for (const p of [-0.8, 0.8]) { w.noise(0, T, 'bp', (t) => 330 + 1500 * e(t) + 90 * Math.sin(t * 7 + p), 1.3, 0.8, e, p); yield; w.noise(0, T, 'bp', (t) => 900 + 4600 * e(t), 0.6, 0.4, (t) => e(t) ** 1.5, -p); yield; w.noise(0, T, 'lp', (t) => 110 + 160 * e(t), 0.8, 0.8, e, p); yield; }
  w.grains(0.55, 2.7, (t) => 26 + 30 * t, (t) => { const p = r.r(-1, 1); w.noise(t, r.r(0.08, 0.26), 'bp', (u) => r.r(1500, 2600) + 6000 * u, 0.9, 0.24, [0.04, 0.04, 0.09], p); if (r.chance(0.35)) w.modes(t, r.r(450, 1600), [[1, 0, 0.09], [1.7, -5, 0.05]], 0.09, p, 0.6); });
  // the hiss of the last colour leaving, then snow so quiet that it may be imagined
  w.noise(stop - 0.1, 3.5, 'bp', 5200, 0.5, 0.05, [0.05, 0.2, 3.2]); const cut = (t: number): number => (t < stop ? 1 : t < stop + 0.05 ? 1 - (t - stop) / 0.05 : 0); w.shape((t) => (t < stop ? 1 : cut(t) + (1 - cut(t)) * 0.35));
  s.shape((t) => (t < 3.5 ? 1 : Math.max(0, 1 - (t - 3.5) / 0.09)));
  blend(s, w, 0.75); s.bell(3.66, 'rin', 90, 0.6, 0, 99, 1.1).bell(3.66, 'furin', 102, 0.2, 0.15); s.shape((t) => 1 - smooth((t - T + 2) / 2)).level(-18); return [s.l, s.r];
}

/**
 * The end of the world in three bars of 3.2 s and a silence (the prologue is cut to it): the three notes, asked faster and faster; strings torn loose and blown upwards; drums rolling up from below; one great wave,
 * and then the paper is white. The last two seconds are silence on purpose.
 */
function* wind(sr: number, go: Go): Work<Float32Array<ArrayBuffer>[]> {
  const T = 14, top = 9.6;
  const s = yield* go(T, {
    box: 'mp D5 A5 B5 - | D5:.6 A5:.6 B5:.8 D5:.5 A5:.5 B5:1 | D5:.4 A5:.4 B5:.4 D6:.35 A6:.35 B6:.35 D6:.25 A6:.25 B6:.25 D6:.2 A6:.2 B6:.6 |', koto: 'mp -:4 | -:2 {B4..D4}:.8 -:.2 {F#5..B4}:.6 -:.4 | {D6..D4}:.6 {B5..F#4}:.5 {F#6..D5}:.5 {A5..D4}:.4 {D6..F#4}:.4 {B4..B6}:.8 {D4..D7}:.8 |',
    low: 'mf B2:4 | G2:4 | E2:2 F#2:2 |', taiko: '........,....... / o.....o...o.o.o. / x.x.xxxxXxXXXXXX', bow: 'mp [B3 D4 F#4]:4 | [B3 D4 G4]:4 | [B3 C#4 F#4 B4]:4 |', bell: 'mf -:4 | -:4 | -:4 |', flute: 'mf -:4 | -:4 | (F#4:.6 B4:.6 D5:.6 F#5%:1.8) -:.4 |',
  }, 75, 0.8), w = new Studio(sr, T, 4242, true), r = new Rng(8), g = (t: number): number => 0.12 + 0.88 * smooth(t / top) ** 1.6;
  for (const p of [-0.7, 0.7]) { w.noise(0, T, 'bp', (t) => 240 + 1250 * g(t) + 70 * Math.sin(t * 3.1 + p), 1.5, 0.5, (t) => g(t) * (0.8 + 0.2 * Math.sin(t * 2.3 + p)), p); yield; w.noise(0, T, 'bp', (t) => 700 + 4200 * g(t), 0.6, 0.22, (t) => g(t) ** 1.6, -p); yield; w.noise(0, T, 'lp', (t) => 90 + 130 * g(t), 0.8, 0.5, g, p); yield; w.noise(0, T, 'bp', (t) => mtof(66) * (1 + 0.5 * smooth((t - 4) / 6)), 24, 0.16, (t) => g(t) ** 2, p); yield; }
  // everything written flies past: tags, papers, shop signs
  w.grains(2.4, 7.4, (t) => 3 + 34 * smooth(t / 7) ** 2, (t) => { const p = r.r(-1, 1); w.noise(t, r.r(0.1, 0.32), 'bp', (u) => r.r(1500, 2400) + 5200 * u, 0.9, 0.16 * g(t), [0.05, 0.05, 0.1], p); if (r.chance(0.3)) w.modes(t, r.r(500, 1500), [[1, 0, 0.09], [1.7, -5, 0.05]], 0.05, p, 0.6); });
  const cut = (t: number): number => (t < top ? 1 : 1 - smooth((t - top) / 0.5)); s.shape((t) => (t < top - 0.1 ? 1 : 1 - smooth((t - top + 0.1) / 0.28))); w.shape((t) => (t < top ? 1 : 0.9 * cut(t) + 0.1 * (1 - smooth((t - top) / 2.4))));
  for (let i = 0; i < s.n; i++) { s.l[i] = s.l[i] * 0.9 + w.l[i] * 0.55; s.r[i] = s.r[i] * 0.9 + w.r[i] * 0.55; } s.level(-19, false); return [s.l, s.r];
}
