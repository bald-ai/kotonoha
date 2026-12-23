/** Short pieces for moments. Written in the same notation as the themes, in the key and the instruments of the place where they are heard. */
import { Rng, mtof, smooth } from './dsp.ts';
import type { Cue, SceneMusic } from './names.ts';
import { BLOCK, Orchestra, type PartDef, type Rack, type Section, type Theme } from './orchestra.ts';
import { Studio } from './studio.ts';

type Act = 'home' | 'stone' | 'river' | 'lantern' | 'summit';
export const actOf = (s: SceneMusic): Act => (['trailhead', 'shrine', 'grove', 'terraces', 'gate'].includes(s) ? 'stone' : ['ferry', 'pools', 'theatre', 'garden'].includes(s) ? 'river' : ['cablecar', 'shops', 'robot', 'market'].includes(s) ? 'lantern' : ['seasons', 'steles', 'elders', 'tree'].includes(s) ? 'summit' : 'home');

const P: Record<string, PartDef> = {
  koto: { in: 'koto', lay: 0, vol: -1 }, low: { in: 'bass', lay: 0, vol: 0 }, soft: { in: 'finger', lay: 0, vol: -2, pan: -0.2 }, box: { in: 'box', lay: 0, vol: -2, pan: 0.1 }, cel: { in: 'celesta', lay: 0, vol: -4, pan: 0.25 }, rin: { in: 'rin', lay: 0, vol: -6, pan: -0.15 }, jar: { in: 'jar', lay: 0, vol: -4, pan: 0.2 },
  flute: { in: 'shaku', lay: 0, vol: -3 }, pad: { in: 'warm', lay: 0, vol: -4, swell: 0.5 }, air: { in: 'paper', lay: 0, vol: -10, swell: 0.8 }, bow: { in: 'bow', lay: 0, vol: -5, swell: 0.9, bright: 0.45 }, bell: { in: 'bonsho', lay: 0, vol: -6 }, chime: { in: 'furin', lay: 0, vol: -10, pan: 0.35 },
  taiko: { in: 'drum:taiko', lay: 0, vol: -3 }, clap: { in: 'drum:hyoshigi', lay: 0, vol: -5, pan: 0.1 }, pon: { in: 'drum:tsuzumi', lay: 0, vol: -3 }, suzu: { in: 'drum:suzuLong', lay: 0, vol: -8, pan: -0.2 }, moku: { in: 'drum:mokugyo', lay: 0, vol: -6 }, frog: { in: 'drum:frog', lay: 0, vol: -8, pan: 0.3 }, shami: { in: 'shami', lay: 0, vol: -2 },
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
function* play(sr: number, rack: Rack, scale: string, sec: number, p: Record<string, string>, bpm = 60, human = 0.6): Work<Studio> {
  const beats = 4, bars = Math.ceil((sec * bpm) / 60 / beats) + 1, parts: Record<string, PartDef> = {}, lines: Record<string, string> = {};
  for (const [k, t] of Object.entries(p)) { parts[k] = P[k]; const n = (t.match(/\|/g) ?? []).length, drum = P[k].in.startsWith('drum'); lines[k] = drum ? t : t + ' -:4 |'.repeat(Math.max(0, bars - n)); }
  const s: Section = { bars, rit: 0, p: lines }, th: Theme = { bpm, beats, key: '', scale, space: 'hall', gain: 0, human, wind: { low: 0, howl: 0, air: 0, tune: [62, 69], speed: 1, void: 0, full: 0 }, chords: {}, pats: {}, parts, sec: { x: s }, form: 'x' };
  const o = new Orchestra(th, sr, rack, { seed: 3, start: 0.004 }), out = new Studio(sr, sec, 5, true), b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK)); for (let i = 0; i + BLOCK <= out.n; i += BLOCK) { o.render(b[0], b[1], b[2], b[3]); out.l.set(b[0], i); out.r.set(b[1], i); if (i % (BLOCK * 16) === 0) yield; }
  return out;
}
const up = (n: string, k = 1): string => n.replace(/(-?\d)$/, (d) => String(+d + k));
/** The three notes. */
const TE = ['D', 'A', 'B'];

export function* cueSound(name: Cue, scene: SceneMusic, step: number, sr: number, rack: Rack): Work<Float32Array<ArrayBuffer>[]> {
  const act = actOf(scene), b = BAND[act], go = (sec: number, p: Record<string, string>, bpm?: number, human?: number): Work<Studio> => play(sr, rack, b.scale, sec, p, bpm, human), tail = (s: Studio, sec: number, lufs: number): Float32Array<ArrayBuffer>[] => { const n = s.n / sr; s.shape((t) => 1 - smooth((t - n + sec) / sec)).level(lufs); return [s.l, s.r]; };
  if (name === 'word') {
    const k = Math.min(step, 7), a = b.ladder[k], q = b.ladder[Math.max(0, k - 1)], low = up(a, -1), pick = b.lead === 'box' ? 'box' : 'koto';
    return tail(yield* go(2.8, { [pick]: `mf ${k ? `${q}o:.09 ${a}:3.91` : `${a}:4`} |`, soft: `mf ${low}:4 |`, [b.ring === 'jar' ? 'jar' : 'rin']: `p -:.09 ${up(a)}:3.91 |`, cel: `pp -:.18 ${up(a)}:3.82 |` }), 0.8, -24 + k * 0.25);
  }
  if (name === 'found') return tail(yield* go(2.2, { koto: `mf ${b.ladder[2]}*:.13 ${b.ladder[4]}*:.13 ${b.ladder[5]}*:3.74 |`, [b.ring]: `p -:.26 ${up(b.ladder[5], b.ring === 'chime' ? 2 : 0)}:3.74 |` }), 0.7, -28);
  if (name === 'solved') {
    const lo = up(b.ladder[0], -1), hi = b.ladder[7], c = `[${b.home}]:3.1 |`; return tail(yield* go(6, { [b.lead === 'box' ? 'box' : 'koto']: `mf {${lo}..${hi}}:.7 -:.05 [${b.top}]:3.25 |`, soft: `f -:.9 ${c}`, low: `f -:.75 ${b.home.split(' ')[0]}:3.25 |`, bell: `mp -:.75 ${up(b.home.split(' ')[0], 0)}:3.25 |`, rin: `mp -:.8 ${b.top.split(' ')[0]}:3.2 |`, cel: `p -:1.2 ${b.top.split(' ').map((n) => n + ':.3').join(' ')} -:1.9 |`, taiko: '...X............', pad: `mf -:.75 [${b.colour}]:3.25 | [${b.colour}]:1 -:3 |` }), 1.8, -20);
  }
  if (name === 'tegami' || name === 'fox') {
    const quick = name === 'fox', d = quick ? 0.12 : 0.4, o = quick ? 1 : 0, line = (oct: number, art = ''): string => `${TE[0]}${oct}${art}:${d} ${TE[1]}${oct}${art}:${d} ${TE[2]}${oct}${art}:${4 - 2 * d} |`;
    const p: Record<string, string> = act === 'stone' ? { koto: 'mf ' + line(4 + o), rin: 'mp ' + line(5 + o) } : act === 'river' ? (quick ? { jar: 'mf ' + line(5), koto: 'mp ' + line(5, '*') } : { flute: `mf (D4:${d} A4:${d} B4%:1.6) -:${2.4 - 2 * d} |`, jar: 'mp ' + line(5) }) : act === 'summit' ? { cel: 'mf ' + line(5 + o), rin: 'mp ' + line(5 + o), koto: 'mp ' + line(4 + o) } : { box: 'mf ' + line(5 + o), soft: 'mp ' + line(4 + o) };
    const s = yield* go(quick ? 2.2 : 3.2, p, 60, 0.3); if (quick) { const f = new Studio(sr, 0.5, 9, true); for (const [t, x] of [[0, 3000], [0.12, 3400], [0.25, 2700]]) f.noise(t, 0.03, 'bp', x, 0.9, 0.05, [0.0008, 0.02]); for (let i = 0; i < f.n; i++) { s.l[i] += f.l[i]; s.r[i] += f.r[i]; } } return tail(s, 0.9, quick ? -29 : -25);
  }
  if (name === 'act') {
    const [bpm, tune] = b.act, two = '-:4 | ' + tune, bars = (4 * 60) / bpm; return tail(yield* go(bars * 4 + 1.5, { clap: 'x.....x......... / ................ / ................ / ................ / ................', taiko: '............X... / ................ / ................ / ............o... / X...............', [b.lead]: 'mf ' + two, soft: `mp -:4 | [${b.home}]:4 | [${b.home}]:4 | [${b.home}]:4 |`, pad: `mp -:3 [${b.colour}]:1 | [${b.colour}]:4 | [${b.colour}]:4 |`, bell: `mp -:4 | -:4 | -:4 | ${b.home.split(' ')[0]}:4 |`, rin: `p -:4 | -:4 | -:4 | ${b.top.split(' ')[0]}:4 |` }, bpm), 2, -20);
  }
  if (name === 'secret') return tail(yield* go(2.4, { shami: `mf ${b.ladder[4]}':.18 ${b.ladder[2]}':.18 ${b.ladder[5]}^:3.64 |`, pon: '...x............', moku: '.x..o...........', frog: '.....x..........' }), 0.8, -26);
  if (name === 'colour') { const n = b.colour.split(' '); return tail(yield* go(6.5, { pad: `mf [${b.colour}]:4 | -:4 |`, bow: `mp [${b.colour}]:4 | -:4 |`, air: `mf [${b.colour}]:4 | -:4 |`, low: `mf ${b.home.split(' ')[0]}:4 |`, soft: `mf -:.2 {${n[0]}..${up(n[4])}}:1.5 -:2.3 |`, cel: `mp -:.8 ${n.map((x) => up(x) + ':.22').join(' ')} -:2.1 |`, rin: `mp -:.4 ${up(n[2])}:3.6 |` }), 2.4, -21); }
  if (name === 'fold') { const s = yield* go(4.2, { box: 'mf D5:.5 A5:.5 B5:.55 F#6:2.45 |', soft: 'mp D4:.5 A4:.5 B4:.55 -:2.45 |', rin: 'p -:1.55 F#5:2.45 |' }, 60, 0.2); const f = paper(sr, [0, 0.5, 1, 1.55], 4.2); for (let i = 0; i < f.n && i < s.n; i++) { s.l[i] += f.l[i]; s.r[i] += f.r[i]; } return tail(s, 1, -26); }
  if (name === 'unfold') { const s = yield* go(8, { box: 'mp B5:.8 A5:.8 F#5:.8 E5:1.6 | D5:4 |', soft: 'mp -:4 | {D3..D6}:1.4 -:2.6 |', pad: 'mp [D4 F#4 A4 B4]:4 | [D4 E4 F#4 A4]:4 |', bow: 'mp -:3 [A3 D4 F#4]:1 | [A3 D4 F#4 A4]:4 |', low: 'mf -:4 | D2:4 |', cel: 'mp -:4 | -:.6 D6:.3 E6:.3 F#6:.3 A6:2.5 |', rin: 'mp -:4 | D5:4 |' }, 60, 0.3); const f = paper(sr, [0, 0.8, 1.6, 2.4, 3.9], 8); for (let i = 0; i < f.n && i < s.n; i++) { s.l[i] += f.l[i]; s.r[i] += f.r[i]; } return tail(s, 2.2, -22); }
  if (name === 'twist') return tail(yield* go(7, { koto: 'mf D4:.62 A4:.62 B4:2.76 |', flute: 'mf (D4:.62 A4:.62 B4%:2.6) -:.16 |', box: 'mf D5:.62 A5:.62 B5:2.76 |', rin: 'mp D5:.62 A5:.62 B5:2.76 |', low: 'mf D3:1.24 G2:2.76 |', pad: 'mf -:1.24 [B3 D4 F#4 A4]:2.76 | -:4 |', bow: 'mp -:1.24 [B3 D4 F#4 A4]:2.76 | -:4 |', bell: 'mp -:1.24 G2:2.76 |' }, 60, 0.25), 2.6, -20);
  if (name === 'delivered') return tail(yield* go(8, { box: 'mf D5:.6 A5:.6 B5:.9 D6:1.9 |', flute: 'mp -:2.1 (D5%:1.9 | D5:1) -:3 |', koto: 'mf D4:.6 A4:.6 B4:.9 [D4 A4 D5]:1.9 |', low: 'mf G2:2.1 D2:1.9 |', pad: 'mf [B3 D4 G4]:2.1 [A3 D4 F#4 A4]:1.9 | [A3 D4 F#4 A4]:2 -:2 |', bow: 'mp [B3 D4 G4]:2.1 [A3 D4 F#4 A4]:1.9 | [A3 D4 F#4 A4]:2 -:2 |', rin: 'mp -:2.1 D6:1.9 |', cel: 'mp -:2.5 F#6:.25 A6:.25 D7:1 |', bell: 'mp -:2.1 D3:1.9 |' }, 60, 0.3), 2.8, -20);
  // her name: the beginning of the letter, for the first time slowly, with the light on
  if (name === 'name') return tail(yield* go(15, { box: 'mf -:3 D5 | A5:2 B5 F#5 | F#5 E5 B4:2 | D5 E5:3 | -:4 |', soft: 'mp -:4 | - F#4 A4 D5 | - G4 B4 D5 | - A4 B4 E5 | - A4 D5 F#5 |', low: 'mf -:4 | D2:4 | G2:4 | A2:4 | D2:4 |', pad: 'mp -:3 [A3 D4 F#4]:1 | [A3 D4 F#4]:4 | [B3 D4 F#4]:4 | [A3 D4 E4]:4 | [A3 D4 F#4 A4]:4 |', bow: 'mp -:4 | -:4 | [B3 D4 F#4]:4 | [A3 D4 E4]:4 | [A3 D4 F#4 A4]:4 |', rin: 'p -:4 | D5:4 | -:4 | -:4 | D6:4 |', cel: 'p -:4 | -:4 | -:4 | -:4 | - F#6 A6 D7 |' }, 76, 0.5), 3, -20);
  if (name === 'treelight') return tail(yield* go(10.5, { box: 'mf -:.5 E5:.25 A5:.25 B5:.25 C#6:.25 E6:.25 F#6:.25 A6:2 | F#6:1.5 E6:.5 D6:1.5 C#6:.5 | B5:1.5 A5:.5 F#5:2 |', cel: 'mp -:1 A5:.25 B5:.25 C#6:.25 E6:.25 F#6:.25 A6:.25 C#7:1.5 | - A6:.5 F#6:.5 - E6:.5 C#6:.5 | - F#6:.5 D6:.5 A6:2 |', soft: 'mf {A2..A4}:2 [E4 A4 C#5]:2 | [D3 A3 F#4]:2 [A3 E4 C#5]:2 | [B3 F#4 A4]:2 [E3 B3 F#4]:2 |', low: 'f -:2 A2:2 | D3:2 A2:2 | B2:2 E2:2 |', bow: 'mf - [A3 C#4 E4 A4]:3 | [A3 D4 F#4]:2 [A3 E4 A4]:2 | [B3 D4 F#4 A4]:2 [B3 D4 F#4 A4]:2 |', pad: 'mf [A3 C#4 E4]:4 | [A3 D4 F#4]:2 [A3 C#4 E4]:2 | [B3 D4 F#4]:4 |', suzu: 'o.......x...x... / x...x...x...x... / x...x...x.......', taiko: 'x.......X....... / o............... / o...............', chime: 'mp -:2 E7:2 | -:4 | A7:4 |' }, 92, 0.6), 2.8, -18);
  return yield* wind(sr, go);
}

/** Creases, one after the other. */
function paper(sr: number, at: number[], sec: number): Studio {
  const f = new Studio(sr, sec, 77, true), r = f.rng; at.forEach((t, i) => { const p = r.r(-0.4, 0.4); f.noise(t, 0.14, 'bp', (u) => 2300 + 15000 * u, 0.8, 0.05, [0.06, 0.03, 0.05], p); f.noise(t + 0.1, 0.05, 'bp', 2700 + 300 * i, 0.9, 0.16, [0.001, 0.03], p); f.noise(t + 0.1, 0.2, 'bp', 3600, 0.9, 0.55, [0.004, 0.16], p, () => (r.u() < 0.03 ? (r.u() * 2 - 1) : 0)); f.noise(t + 0.1, 0.05, 'lp', 420, 0.8, 0.07, [0.002, 0.035], p); }); return f;
}

/**
 * The end of the world, 14 seconds: the three notes, asked faster and faster; strings torn loose and blown upwards; drums rolling up from below; one great wave,
 * and then the paper is white. The last two seconds are silence on purpose.
 */
function* wind(sr: number, go: (sec: number, p: Record<string, string>, bpm?: number, human?: number) => Work<Studio>): Work<Float32Array<ArrayBuffer>[]> {
  const T = 14, top = 9.6;
  const s = yield* go(T, {
    box: 'mp D5 A5 B5 - | D5:.6 A5:.6 B5:.8 D5:.5 A5:.5 B5:1 | D5:.4 A5:.4 B5:.4 D6:.35 A6:.35 B6:.35 D6:.25 A6:.25 B6:.25 D6:.2 A6:.2 B6:.6 |', koto: 'mp -:4 | -:2 {B4..D4}:.8 -:.2 {F#5..B4}:.6 -:.4 | {D6..D4}:.6 {B5..F#4}:.5 {F#6..D5}:.5 {A5..D4}:.4 {D6..F#4}:.4 {B4..B6}:.8 {D4..D7}:.8 |',
    low: 'mf B2:4 | G2:4 | E2:2 F#2:2 |', taiko: '........,....... / o.....o...o.o.o. / x.x.xxxxXxXXXXXX', bow: 'mp [B3 D4 F#4]:4 | [B3 D4 G4]:4 | [B3 C#4 F#4 B4]:4 |', bell: 'mf -:4 | -:4 | -:4 |', flute: 'mf -:4 | -:4 | (F#4:.6 B4:.6 D5:.6 F#5%:1.8) -:.4 |',
  }, 75, 0.8), w = new Studio(sr, T, 4242, true), r = new Rng(8), g = (t: number): number => 0.12 + 0.88 * smooth(t / top) ** 1.6;
  for (const p of [-0.7, 0.7]) { w.noise(0, T, 'bp', (t) => 240 + 1250 * g(t) + 70 * Math.sin(t * 3.1 + p), 1.5, 0.5, (t) => g(t) * (0.8 + 0.2 * Math.sin(t * 2.3 + p)), p); yield; w.noise(0, T, 'bp', (t) => 700 + 4200 * g(t), 0.6, 0.22, (t) => g(t) ** 1.6, -p); yield; w.noise(0, T, 'lp', (t) => 90 + 130 * g(t), 0.8, 0.5, g, p); yield; w.noise(0, T, 'bp', (t) => mtof(66) * (1 + 0.5 * smooth((t - 4) / 6)), 24, 0.16, (t) => g(t) ** 2, p); yield; }
  // everything written flies past: tags, papers, shop signs
  w.grains(2.4, 7.4, (t) => 3 + 34 * smooth(t / 7) ** 2, (t) => { const p = r.r(-1, 1); w.noise(t, r.r(0.1, 0.32), 'bp', (u) => r.r(1500, 2400) + 5200 * u, 0.9, 0.16 * g(t), [0.05, 0.05, 0.1], p); if (r.chance(0.3)) w.modes(t, r.r(500, 1500), [[1, 0, 0.09], [1.7, -5, 0.05]], 0.05, p, 0.6); });
  const cut = (t: number): number => (t < top ? 1 : 1 - smooth((t - top) / 0.5)); s.shape((t) => (t < top - 0.1 ? 1 : 1 - smooth((t - top + 0.1) / 0.28))); w.shape((t) => (t < top ? 1 : 0.9 * cut(t) + 0.1 * (1 - smooth((t - top) / 2.4))));
  for (let i = 0; i < s.n; i++) { s.l[i] = s.l[i] * 0.9 + w.l[i] * 0.55; s.r[i] = s.r[i] * 0.9 + w.r[i] * 0.55; } s.level(-17, false); return [s.l, s.r];
}
