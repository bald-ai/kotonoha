/**
 * The mountain as one picture: a hanging scroll, painted anew every time from what she has seen. Below the village and the first snow, above the summit;
 * between gold clouds a window for every place: bare rock while it still wants something from her, in colour when it is over. A red thread is sewn through all of
 * them, in the order in which one walks. What lies ahead is bare paper and mist: the map never tells what comes.
 *
 *   for (const _ of paintScroll(g, layout, view, scale, sign)) await nextFrame     // a generator: it stops between two pieces, so that no frame waits
 *
 * Everything is plain paths on a 2D context: tools/mountainview.mjs draws it without a browser.
 */
import type { MapPlace, MapView } from '../../game/ports';
import { area, curve, ink, oval, rand, ridge, rgba, type G, type P, type Poly } from '../print/pen';
import { Brush, mix, PAPER, SUMI } from './brush';
import { rock, VIEWS } from './views';

/** Half a window: 124 x 92 units at size 1. */
export const VW = 56, VH = 38;
type Spot = readonly [x: number, y: number, size: number];
export interface Layout {
  readonly w: number; readonly h: number;
  /** Width of the silk round the picture: left and right, top, bottom. */
  readonly side: number; readonly top: number; readonly foot: number;
  readonly at: Readonly<Record<string, Spot>>;
  /** The outline of the mountain, from the left foot over the three summits to the right foot. */
  readonly peak: readonly P[];
  /** Where the four countries begin, from below: heights of the acts. */
  readonly acts: readonly number[];
  /** Gold clouds [x, y, width, bars]: they lie between the windows. */
  readonly clouds: readonly (readonly [number, number, number, number])[];
  /** Where the title is written, from top to bottom. */
  readonly title: readonly [x: number, y: number, size: number];
}
const D = 0.84;
/** For the open notebook and for screens that are wide. */
export const WIDE: Layout = {
  w: 1000, h: 620, side: 26, top: 30, foot: 30,
  at: {
    prologue: [97, 540, 0.96], a1s1: [214, 520, 1], a1s2: [331, 541, 1], a1s3: [448, 520, 1], a1s4: [565, 541, 1], a1d: [638, 463, D], a1s5: [690, 543, 1],
    a2s1: [810, 524, 1], a2s2: [914, 444, 1], a2s3: [794, 412, 1], a2d: [770, 316, D], a2s4: [672, 377, 1], a2f: [540, 392, 1], a2e: [488, 316, D],
    a3s1: [428, 408, 1], a3c: [366, 326, D], a3s2: [304, 409, 1], a3s3: [180, 420, 1], a3s4: [196, 318, 1], a3d: [270, 236, D],
    a4s1: [388, 238, 1], a4s2: [518, 222, 1], a4d: [642, 236, D], a4s3: [612, 152, 1], a4s4: [476, 102, 1.08],
  },
  peak: [[10, 596], [60, 500], [104, 372], [150, 262], [196, 214, 1], [236, 236], [300, 214], [372, 150], [440, 74], [484, 44, 1], [530, 78], [600, 104], [690, 206], [752, 232], [812, 196, 1], [866, 262], [930, 372], [972, 500], [994, 596]],
  acts: [600, 455, 340, 175, 40],
  clouds: [[150, 470, 120, 2], [386, 472, 120, 2], [752, 470, 86, 2], [872, 372, 80, 1], [606, 300, 90, 2], [240, 362, 72, 1], [92, 366, 92, 2], [452, 170, 92, 2], [322, 178, 90, 2], [712, 170, 104, 2], [500, 470, 92, 1], [940, 540, 84, 2], [560, 268, 70, 1], [106, 250, 100, 2], [910, 318, 96, 2]],
  title: [928, 76, 34],
};
/** For screens that stand upright. */
export const TALL: Layout = {
  w: 620, h: 1000, side: 22, top: 30, foot: 30,
  at: {
    prologue: [94, 924, 0.92], a1s1: [206, 902, 0.98], a1s2: [318, 926, 0.98], a1s3: [430, 902, 0.98], a1s4: [541, 926, 0.98], a1d: [550, 828, 0.8], a1s5: [440, 806, 0.98],
    a2s1: [322, 822, 0.98], a2s2: [204, 806, 0.98], a2s3: [90, 822, 0.98], a2d: [80, 730, 0.8], a2s4: [186, 712, 0.98], a2f: [306, 727, 0.98], a2e: [418, 708, 0.8],
    a3s1: [528, 723, 0.98], a3c: [536, 626, 0.8], a3s2: [428, 616, 0.98], a3s3: [310, 631, 0.98], a3s4: [194, 614, 0.98], a3d: [90, 634, 0.8],
    a4s1: [160, 516, 0.98], a4s2: [280, 532, 0.98], a4d: [390, 512, 0.8], a4s3: [404, 412, 0.98], a4s4: [292, 318, 1.12],
  },
  peak: [[12, 976], [26, 820], [54, 640], [86, 470], [118, 408, 1], [150, 430], [196, 390], [250, 296], [300, 226, 1], [352, 300], [402, 344], [450, 420], [486, 392, 1], [528, 480], [566, 640], [594, 820], [608, 976]],
  acts: [980, 768, 672, 566, 230],
  clouds: [[148, 862, 90, 1], [372, 866, 90, 1], [486, 868, 70, 1], [262, 768, 90, 1], [470, 762, 80, 1], [136, 762, 60, 1], [250, 672, 90, 1], [372, 670, 90, 1], [482, 672, 60, 1], [224, 578, 80, 1], [470, 564, 90, 2], [84, 448, 92, 2], [520, 470, 92, 2], [200, 418, 86, 2], [486, 340, 92, 2], [150, 330, 96, 2]],
  title: [532, 118, 36],
};

/** Writes one sign, middle at x, y. In the browser the brush of the game, elsewhere any font. */
export type Sign = (g: G, char: string, x: number, y: number, size: number, color: string, /** in a line that runs from top to bottom: ー stands upright there */ down?: boolean) => void;
const GOLD = '#e3b64d', GOLD2 = '#c9922f', GOLD3 = '#f3d582', THREAD = '#c8321f';

/** Two or three bars with round ends lying on each other. */
const bars = (x: number, y: number, w: number, n: number, h: number, seed: number): Poly[] => { const r = rand(seed * 13 + 5); return Array.from({ length: n }, (_, i) => { const k = w * (0.62 + 0.38 * r()), c = x + (r() - 0.5) * w * 0.42, t = y + i * (h - 1.2); return [...oval(c + k / 2 - h / 2, t, h / 2, h / 2, 14, -Math.PI / 2, Math.PI / 2), ...oval(c - k / 2 + h / 2, t, h / 2, h / 2, 14, Math.PI / 2, Math.PI * 1.5)]; }); };
/** The window of a view: bars as well, so that it looks as if the clouds had opened there. */
const window_ = (x: number, y: number, s: number, seed: number): Poly[] => { const r = rand(seed * 7 + 3), H = VH * 2 * s, n = 3, h = H / n + 5; return Array.from({ length: n }, (_, i) => { const w = VW * 2 * s * (i === 1 ? 1 : 0.86 + r() * 0.1), c = x + (i === 1 ? 0 : (r() - 0.5) * 9 * s), t = y - H / 2 + h / 2 - 2.5 + i * (h - 5); return [...oval(c + w / 2 - h / 2, t, h / 2, h / 2, 14, -Math.PI / 2, Math.PI / 2), ...oval(c - w / 2 + h / 2, t, h / 2, h / 2, 14, Math.PI / 2, Math.PI * 1.5)]; }); };
const path = (g: G, all: readonly Poly[]): void => { g.beginPath(); for (const p of all) { g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); } };
/** One outline round everything that touches: first all of it wide and dark, then the inside. */
const field = (g: G, all: readonly Poly[], fill: string, line: number, tone = SUMI): void => { g.lineJoin = 'round'; if (line) { path(g, all); g.lineWidth = line * 2; g.strokeStyle = tone; g.stroke(); } path(g, all); g.fillStyle = fill; g.fill(); };

function goldCloud(g: G, x: number, y: number, w: number, n: number, seed: number, on: boolean): void {
  const all = bars(x, y, w, n, 15, seed), r = rand(seed + 40);
  if (!on) { field(g, all, '#f8f1df', 0.55, '#9a8d7c'); return; } // paper, until she has come this far
  field(g, all, GOLD, 0.8, '#5b3f22'); g.save(); path(g, all); g.clip();
  // leaf is laid down in squares, and every square has caught another light
  const q = 13, x0 = x - w * 0.75, y0 = y - 12; for (let i = 0; i * q < w * 1.5; i++) for (let j = 0; j * q < n * 15 + 12; j++) { const k = r(); g.fillStyle = k < 0.34 ? rgba(GOLD3, 0.75) : k > 0.72 ? rgba(GOLD2, 0.45) : rgba('#edc562', 0.4); g.fillRect(x0 + i * q, y0 + j * q, q - 0.45, q - 0.45); }
  g.restore();
}
/** Her lantern at a knot of the thread: white paper, or with its flame back in it. */
export function lantern(g: G, x: number, y: number, s: number, lit: boolean): void {
  if (lit) { const q = g.createRadialGradient(x, y, 0, x, y, 17 * s); q.addColorStop(0, 'rgba(255,196,92,.9)'); q.addColorStop(1, 'rgba(255,196,92,0)'); g.fillStyle = q; g.fillRect(x - 18 * s, y - 18 * s, 36 * s, 36 * s); }
  const p = oval(x, y, 4.7 * s, 5.8 * s, 24); area(g, p, lit ? '#ffd873' : '#fbf6ea'); ink(g, [...p, p[1]], { w: 1.1 * s, a: 0.9, b: 0.9, wob: 0.05 }); for (const k of [-0.42, 0.05, 0.5]) { const h = Math.sqrt(1 - k * k) * 4.7 * s; ink(g, [[x - h, y + k * 5.8 * s], [x, y + k * 5.8 * s + 0.7 * s], [x + h, y + k * 5.8 * s]], { w: 0.55 * s, wob: 0 }); }
  g.fillStyle = SUMI; g.fillRect(x - 2.4 * s, y - 7 * s, 4.8 * s, 1.7 * s); g.fillRect(x - 2.4 * s, y + 5.3 * s, 4.8 * s, 1.7 * s);
}
/** The courier, seen from behind, on her way, and somebody small beside her. */
export function walker(g: G, x: number, y: number, s: number): void {
  g.save(); g.translate(x, y); g.scale(s, s); const f = (p: readonly P[], c: string, w = 1.1): void => { const q = curve(p, true, 1.6); area(g, q, c); ink(g, [...q, q[0], q[1]], { w, a: 0.85, b: 0.85, wob: 0.08 }); };
  f([[-4.6, 0], [-4.2, -8], [0, -10.4], [4.2, -8], [4.6, 0], [0, 0.8]], '#d99a3c'); f([[3, -9.4], [9, -9], [15, -11.4], [21, -9.6], [20, -7], [15, -8.6], [9, -5.8], [3, -6.4]], THREAD, 0.9); f([[-8.6, -10.6], [-4, -14.2], [0, -16.6], [4, -14.2], [8.6, -10.6], [0, -9.4]], '#e8d3a0');
  f([[-17, 0], [-16.4, -5], [-18, -9.6], [-14.6, -7.6], [-11.6, -9.2], [-11.4, -5], [-9.4, 0]], '#fffdf6', 0.9); g.fillStyle = SUMI; g.fillRect(-15.6, -5.6, 0.9, 1.1); g.fillRect(-13, -5.6, 0.9, 1.1); g.restore();
}
/** Karel, very small, beside a lantern that is still white: he lifts his pole. Go and look there again. */
export function karel(g: G, x: number, y: number, s: number): void {
  g.save(); g.translate(x, y); g.scale(s, s); const f = (p: Poly, c: string): void => { area(g, p, c); ink(g, [...p, p[0], p[1]], { w: 1, a: 0.85, b: 0.85, wob: 0.05 }); };
  f([[-4.4, 0], [-4.8, -8], [4.8, -8], [4.4, 0]], '#8f9aa8'); f([[-4, -8.4], [-4, -14.6], [4, -14.6], [4, -8.4]], '#aab3bd'); area(g, oval(0, -11.6, 1.7, 1.7, 12), '#ffe08a'); area(g, oval(0.2, -11.5, 0.7, 0.7, 8), SUMI);
  ink(g, [[4.8, -6.4], [8.4, -9.4], [10, -13]], { w: 1.5 }); ink(g, [[8, 0], [10.4, -14], [11.6, -23]], { w: 1.1, color: '#5b3a2c' }); const q = g.createRadialGradient(11.8, -24, 0, 11.8, -24, 6); q.addColorStop(0, 'rgba(255,214,120,.95)'); q.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = q; g.fillRect(5, -31, 14, 14); g.restore();
}
/** Where the thread is knotted at a place, and where its lantern hangs. */
export const knot = (l: Layout, id: string): readonly [number, number] => { const [x, y, s] = l.at[id]; return [x, y + (VH + 7) * s]; };

/** THE function for the lights: draws the lantern of one place. 'none' = this place has none, only a knot in the thread; 'white' = paper; 'lit' = its flame is back. */
export function lamp(g: G, l: Layout, id: string, how: 'none' | 'white' | 'lit'): void {
  if (!l.at[id]) return; const [x, y] = knot(l, id), z = l.at[id][2]; if (how === 'none') { area(g, oval(x, y, 2.6 * z, 2.6 * z, 14), THREAD); ink(g, [...oval(x, y, 2.6 * z, 2.6 * z, 14), [x + 2.6 * z, y]], { w: 0.8, wob: 0, color: '#6b1a12' }); } else lantern(g, x, y, z, how === 'lit');
}

/** Everything but what moves: the page lays lamps that blink and the walker over it. */
export function* paintScroll(g: G, l: Layout, v: MapView, s: number, sign: Sign, o: { /** at the very end the mountain gets the name of the one who climbed it, in the signs she has learned: テレザの山 */ name?: string; /** places that are over, but are painted as bare rock: they are about to take their colour before her eyes */ wait?: ReadonlySet<string> } = {}): Generator<void> {
  const { w, h, side, top, foot } = l, X0 = side, Y0 = top, X1 = w - side, Y1 = h - foot, r = rand(11);
  g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round';
  const seen = v.places.filter((p) => l.at[p.id]), high = Math.min(...seen.map((p) => l.at[p.id][1]), Y1), act = Math.max(0, ...seen.map((p) => p.act)), done = seen.some((p) => p.id === 'a4s4');
  // how far up there is colour: a little above the highest place she has seen
  const reach = done ? Y0 : Math.max(Y0, high - 74);

  // ── silk, and the sheet on it
  area(g, [[0, 9], [w, 9], [w, h - 9], [0, h - 9]], '#26375e');
  g.save(); g.beginPath(); g.rect(0, 9, w, h - 18); g.clip(); g.lineWidth = 0.8; for (let j = 0; j * 9 < h + 9; j++) for (let i = -1; i * 18 < w + 18; i++) { const cx = i * 18 + (j % 2) * 9, cy = j * 9; g.strokeStyle = 'rgba(214,176,92,.36)'; for (const q of [8.4, 5.4, 2.6]) { g.beginPath(); g.arc(cx, cy + 5, q, Math.PI, Math.PI * 2); g.stroke(); } } g.restore(); yield;
  area(g, [[X0 - 5, Y0 - 5], [X1 + 5, Y0 - 5], [X1 + 5, Y1 + 5], [X0 - 5, Y1 + 5]], GOLD2); area(g, [[X0 - 3.4, Y0 - 3.4], [X1 + 3.4, Y0 - 3.4], [X1 + 3.4, Y1 + 3.4], [X0 - 3.4, Y1 + 3.4]], '#8f2f22'); area(g, [[X0 - 1.4, Y0 - 1.4], [X1 + 1.4, Y0 - 1.4], [X1 + 1.4, Y1 + 1.4], [X0 - 1.4, Y1 + 1.4]], PAPER);
  g.save(); g.beginPath(); g.rect(X0, Y0, X1 - X0, Y1 - Y0); g.clip();
  // ── the sky: wiped, dark at the upper edge as on the old sheets
  const sky = g.createLinearGradient(0, Y0, 0, Y1), tops = ['#f1e6cf', '#c8d6dc', '#9fb6cc', '#6f82b0', '#4d5f9a'][act]; sky.addColorStop(0, tops); sky.addColorStop(0.16, mix(tops, '#f4dfc0', 0.55)); sky.addColorStop(0.42, act >= 1 ? '#f8dcb4' : '#f5ecd8'); sky.addColorStop(1, '#f6ead0'); g.fillStyle = sky; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  if (done) { const q = g.createRadialGradient(l.at.a4s4[0], l.at.a4s4[1], 10, l.at.a4s4[0], l.at.a4s4[1], 260); q.addColorStop(0, 'rgba(255,226,150,.85)'); q.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = q; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0); }
  // the grain of the wood it was printed from
  for (let i = 0; i < 46; i++) { const y = Y0 + 4 + (i / 46) * (Y1 - Y0) * 0.72, k = r() * 6; ink(g, curve([[X0, y + r() * 3], [X0 + (X1 - X0) * 0.3, y + 5 * Math.sin(k)], [X0 + (X1 - X0) * 0.65, y + 6 * Math.sin(k + 1.7)], [X1, y + r() * 4]], false, 14), { w: 0.9, a: 0.8, b: 0.8, wob: 0.2, color: i % 3 ? 'rgba(255,250,236,.17)' : 'rgba(60,50,80,.08)', seed: i }); }
  yield;

  // ── the mountain. Four countries, and mist above the last one she knows
  const rim = ridge(l.peak, 4, 4.2, 12), body: Poly = [...rim, [X1 + 20, Y1 + 20], [X0 - 20, Y1 + 20]]; g.save(); g.beginPath(); g.moveTo(body[0][0], body[0][1]); for (const p of body) g.lineTo(p[0], p[1]); g.closePath(); g.clip();
  g.fillStyle = '#f4ebd6'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  const land = g.createLinearGradient(0, l.acts[0], 0, l.acts[4]), all = l.acts[0] - l.acts[4], at = (y: number): number => Math.max(0, Math.min(1, (l.acts[0] - y) / all));
  for (const [y, c] of [[l.acts[0], '#c98a4a'], [(l.acts[0] + l.acts[1]) / 2, '#b8683c'], [l.acts[1] + 8, '#a9864e'], [l.acts[1] - 26, '#6f9a8a'], [(l.acts[1] + l.acts[2]) / 2, '#4f8a96'], [l.acts[2] + 6, '#4a7296'], [l.acts[2] - 30, '#46568e'], [(l.acts[2] + l.acts[3]) / 2, '#5562a0'], [l.acts[3] + 12, '#8590c4'], [l.acts[3] - 40, '#dfe5f4'], [l.acts[4], '#ffffff']] as const) land.addColorStop(at(y), c);
  g.fillStyle = land; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0); yield;
  // three summits have three crests: light on the left, a wash of shade on the right, and ribs that run out into the valleys
  for (const [j, a] of l.peak.entries()) { if (!a[2]) continue; const main = a[1] === Math.min(...l.peak.map((q) => q[1])), len = (main ? 0.62 : 0.4) * (Y1 - a[1]), crest: P[] = [[a[0], a[1]]]; for (let k = 1; k <= 7; k++) crest.push([a[0] + (r() - 0.45) * len * 0.10 * k ** 0.6, a[1] + (len * k) / 7]);
    const q = curve(crest, false, 6), wide = len * (main ? 0.42 : 0.34), sh: Poly = [...q, [q[q.length - 1][0] + wide, q[q.length - 1][1] + 10], [a[0] + wide * 0.45, a[1] + len * 0.42]], f = g.createLinearGradient(a[0], 0, a[0] + wide, 0); f.addColorStop(0, 'rgba(40,36,84,.34)'); f.addColorStop(1, 'rgba(40,36,84,0)'); area(g, sh, f); ink(g, q, { w: 1.7, a: 0.9, b: 0.1, wob: 0.7, color: 'rgba(36,30,44,.55)', seed: j });
    for (let k = 1; k < 9; k++) { const t = q[Math.floor((q.length * k) / 10)], m = k % 2 ? 1 : -1, z = len * (0.09 + 0.05 * k * 0.4); ink(g, curve([t, [t[0] + m * z * 0.5, t[1] + z * 0.45], [t[0] + m * z * 0.85, t[1] + z * 1.25]], false, 5), { w: 1.4, a: 0.7, b: 0.1, wob: 0.6, color: 'rgba(36,30,44,.42)', seed: k + j }); } } yield;
  // fibres: the brush runs down the slopes, wet and dry
  for (let i = 0; i < 620; i++) { const x = X0 + r() * (X1 - X0), y = Y0 + 20 + r() * (Y1 - Y0 - 20), d = (x - w / 2) / w, len = 12 + r() * 34, bend = d * 26 + (r() - 0.5) * 8; ink(g, curve([[x, y], [x + bend * 0.4, y + len * 0.5], [x + bend, y + len]], false, 6), { w: 0.8 + r() * 1.7, a: 0.3, b: 0.1, wob: 0.3, seed: i, color: r() < 0.72 ? `rgba(36,30,44,${(0.13 + r() * 0.2).toFixed(2)})` : `rgba(255,248,230,${(0.14 + r() * 0.24).toFixed(2)})` }); if (i % 130 === 129) yield; }
  // what grows: maples below, willows and pines by the river, small lit houses, snow
  const wood = Array.from({ length: 64 }, () => { const y = l.acts[3] + 20 + r() * (Y1 - l.acts[3] - 26), x = X0 + r() * (X1 - X0); return Array.from({ length: 7 }, () => [x + (r() - 0.5) * 46, y + (r() - 0.5) * 17, r()] as const); }).flat().sort((p, q) => p[1] - q[1]);
  for (const [i, [x, y, k]] of wood.entries()) { const z = 3.4 + k * 3.6;
    if (y > l.acts[1] - 6) { ink(g, [[x, y + z * 0.5], [x, y + z * 1.9]], { w: 1.2, color: '#4a3028' }); const c = ['#b23a24', '#d5632c', '#e59a3c', '#9c3420', '#c8502b', '#7a8a48'][i % 6]; area(g, oval(x, y, z * 1.3, z * 1.05, 12), c); area(g, oval(x - z * 0.35, y - z * 0.35, z * 0.7, z * 0.5, 8), rgba('#ffd9a0', 0.32)); }
    else if (y > l.acts[2]) { ink(g, [[x, y + z * 0.4], [x, y + z * 1.8]], { w: 1.2, color: '#33403c' }); for (const q of [0, 1]) area(g, oval(x + (q ? 1.4 : -1), y + q * z * 0.75, z * (1 + q * 0.45), z * 0.55, 10), q ? '#3a6f62' : '#5c9676'); }
    else if (y > l.acts[3] + 26 && i % 5 === 0) { area(g, [[x - 4, y], [x + 4, y], [x + 4, y + 5], [x - 4, y + 5]], '#33335c'); area(g, [[x - 5.4, y], [x, y - 4.6], [x + 5.4, y]], '#eef0fa'); area(g, [[x - 1.6, y + 1.2], [x + 1.6, y + 1.2], [x + 1.6, y + 3.8], [x - 1.6, y + 3.8]], '#ffcf6e'); }
    else { area(g, [[x - 3.6, y + 4], [x, y - 7], [x + 3.6, y + 4]], '#35506c'); area(g, [[x - 2, y - 1], [x, y - 7], [x + 2, y - 1], [x + 0.4, y - 2.4]], '#f6f7fd'); }
    if (i % 90 === 89) yield; } yield;
  // mist over everything she does not know yet: bare paper, and the brush has only just touched it
  if (reach > Y0 + 1) { const q = g.createLinearGradient(0, reach - 10, 0, reach + 62); q.addColorStop(0, 'rgba(246,238,220,1)'); q.addColorStop(0.45, 'rgba(246,238,220,.82)'); q.addColorStop(1, 'rgba(246,238,220,0)'); g.fillStyle = q; g.fillRect(X0, Y0, X1 - X0, reach + 62 - Y0); for (let i = 0; i < 90; i++) { const x = X0 + r() * (X1 - X0), y = Y0 + 10 + r() * Math.max(1, reach - Y0), d = (x - w / 2) / w, len = 14 + r() * 26; ink(g, curve([[x, y], [x + d * 10, y + len * 0.5], [x + d * 24, y + len]], false, 6), { w: 1.1, a: 0.3, b: 0.1, color: 'rgba(70,62,70,.13)', seed: i }); } }
  g.restore();
  // its outline: heavy where she has been, a breath of ink above
  const cut = (up: boolean): void => { g.save(); g.beginPath(); if (up) g.rect(X0, Y0, X1 - X0, reach + 24 - Y0); else g.rect(X0, reach + 24, X1 - X0, Y1 - reach); g.clip(); ink(g, rim, { w: up ? 1 : 2.1, wob: 0.5, color: up ? 'rgba(70,62,70,.45)' : SUMI }); g.restore(); }; cut(false); if (reach > Y0) cut(true); yield;

  // ── the clouds behind the windows
  l.clouds.forEach(([x, y, cw, n], i) => goldCloud(g, x, y, cw, n, i + 3, y > reach + 6)); yield;

  // ── the red thread, sewn: it goes to every place she has been, in the order of the climb
  const been = seen.filter((p) => p.state !== 'dark'), way: P[] = been.map((p) => knot(l, p.id));
  for (let i = 0; i + 1 < way.length; i++) { const a = way[i], b = way[i + 1], sag = Math.min(12, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.09), p = curve([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag], b], false, 2); stitches(g, p, i); } yield;

  // ── the places
  for (const p of seen) { const [x, y, z] = l.at[p.id]; window1(g, p, x, y, z, sign, o.wait?.has(p.id) ?? false); yield; }
  // rubbed with the baren: the paper shows through in small specks
  for (let i = 0; i < 2600; i++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0); g.fillStyle = i % 3 ? 'rgba(255,250,236,.16)' : 'rgba(50,36,40,.09)'; g.fillRect(x, y, 0.6 + r() * 0.9, 0.6 + r() * 0.6); }
  g.restore();

  // ── the title, written from top to bottom, and the seal. The rollers of the scroll
  const [tx, ty, ts] = l.title; [...'言ノ葉'].forEach((c, i) => sign(g, c, tx, ty + [0, 0.88, 1.8][i] * ts, ts * [1, 0.72, 1.04][i], act >= 3 ? '#fbf3df' : SUMI));
  area(g, [[tx - 9, ty + ts * 2.55], [tx + 9, ty + ts * 2.52], [tx + 9.6, ty + ts * 2.55 + 18], [tx - 9.4, ty + ts * 2.55 + 18.4]], THREAD); [...'ことのは'].forEach((c, i) => sign(g, c, tx + (i < 2 ? 4.4 : -4.4), ty + ts * 2.55 + 4.8 + (i % 2) * 8.4, 8.2, '#fff4e0'));
  if (o.name) { const all = [...`${o.name}の山`], z = Math.min(17, (h * 0.42) / all.length); all.forEach((c, i) => sign(g, c, tx, ty + ts * 2.55 + 34 + i * z * 1.02, z, act >= 3 ? '#fbf3df' : SUMI, true)); }
  for (const y of [0, h - 11]) { const q = g.createLinearGradient(0, y, 0, y + 11); q.addColorStop(0, '#8a5a3c'); q.addColorStop(0.35, '#b98556'); q.addColorStop(1, '#4a2c20'); g.fillStyle = q; g.fillRect(0, y, w, 11); g.fillStyle = 'rgba(30,18,14,.55)'; g.fillRect(0, y + (y ? -1.6 : 11), w, 1.6); }
}
/** Red thread through paper: a stitch above, a stitch below, and its small shadow. */
function stitches(g: G, p: Poly, seed: number): void {
  let l = 0, on: P[] = []; const lay = (): void => { if (on.length > 1) { ink(g, on.map(([x, y]) => [x + 0.7, y + 1.3] as const) as Poly, { w: 2, color: 'rgba(50,20,16,.4)', wob: 0, a: 0.8, b: 0.8 }); ink(g, on as Poly, { w: 2.2, color: THREAD, wob: 0.15, a: 0.85, b: 0.85, seed }); } on = []; };
  for (let i = 0; i < p.length; i++) { if (i) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l % 13 < 9) on.push(p[i]); else lay(); } lay();
}
/** One window: the clouds open, and there it is. `plain` = still bare rock. */
export function window1(g: G, p: MapPlace, x: number, y: number, z: number, sign: Sign, plain = false): void {
  const seed = [...p.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 97, all = window_(x, y, z, seed), dark = p.state === 'dark', colour = p.state === 'colour' && !plain;
  field(g, all, GOLD, 3.1, '#4a3322'); field(g, all, dark ? '#4a5272' : PAPER, 0.7, '#4a3322'); g.save(); path(g, all); g.clip(); g.translate(x, y); g.scale(z * 0.93, z * 0.86);
  if (dark) { // she has read its sign and gone on: a dark window, and the sign in it
    const q = g.createRadialGradient(0, 0, 4, 0, 0, 74); q.addColorStop(0, '#6b7396'); q.addColorStop(1, '#30375a'); g.fillStyle = q; g.fillRect(-70, -52, 140, 104); sign(g, p.sign, 0, 0, 52, 'rgba(246,238,220,.86)');
  } else if (colour) VIEWS[p.id]?.(new Brush(g)); else rock(new Brush(g), p.act, seed);
  g.restore(); if (!dark && p.sign) { const u = x - (VW - 5) * z, t = y - (VH - 3) * z; g.fillStyle = 'rgba(40,20,16,.3)'; g.fillRect(u - 8 * z + 0.8, t - 8 * z + 1.4, 16 * z, 16.6 * z); area(g, [[u - 8 * z, t - 8 * z], [u + 8.2 * z, t - 8.3 * z], [u + 8 * z, t + 8.4 * z], [u - 8.2 * z, t + 8 * z]], colour ? '#b0442a' : '#fbf5e6'); if (!colour) { g.lineWidth = 0.8; g.strokeStyle = SUMI; g.strokeRect(u - 8 * z, t - 8 * z, 16 * z, 16.2 * z); } sign(g, p.sign, u, t, 13.4 * z, colour ? '#fff4e0' : SUMI); }
}
