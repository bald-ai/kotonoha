/**
 * The paper everything in the interface is made of. Two seamless pictures are drawn once at start-up, in small slices, and used as
 * CSS backgrounds; the hand-cut edges go into CSS variables. All of it is see-through grain, so it works on any colour of paper.
 *
 *   --washi-grain   clouds, long mulberry fibres, flecks of bark
 *   --wood-grain    streaks a wooden block leaves in a printed colour field
 *   --torn-s/m/l    torn edges (…-o outer path: pale fibres, …-i inner path: the sheet)
 *   --cut-s/m/l     woodblock frames (…-o the key line, …-i the field inside it)
 */
import { cut, rand, type CutOptions } from './cut';

const CUTS: Record<string, [number, CutOptions]> = {
  'torn-s': [5, { n: [30, 7], big: 0.1, fine: 0.1, rim: [0.045, 0.13] }],
  'torn-t': [11, { n: [22, 6], big: 0.12, fine: 0.09, rim: [0.045, 0.13] }],
  'torn-m': [23, { n: [70, 34], big: 0.26, fine: 0.15, rim: [0.07, 0.2] }],
  'torn-l': [31, { n: [120, 74], big: 0.3, fine: 0.17, rim: [0.07, 0.22] }],
  'torn-v': [43, { n: [9, 44], big: 0.12, fine: 0.11, rim: [0.05, 0.15] }],
  'cut-s': [7, { n: [9, 5], big: 0.045, fine: 0.03, rim: [0.075, 0.11] }],
  'cut-m': [13, { n: [26, 16], big: 0.07, fine: 0.035, rim: [0.085, 0.125] }],
  'cut-l': [17, { n: [46, 30], big: 0.09, fine: 0.04, rim: [0.1, 0.15] }],
  'cut-v': [19, { n: [5, 26], big: 0.06, fine: 0.035, rim: [0.085, 0.125] }],
};

const url = (c: HTMLCanvasElement): Promise<string> => new Promise((done) => {
  // Blob addresses are light; where a sandbox forbids them the picture goes in as text.
  c.toBlob((b) => { try { done(b ? `url("${URL.createObjectURL(b)}")` : 'none'); } catch { done(`url("${c.toDataURL()}")`); } });
});

/** Smooth noise that repeats every `cells` cells. */
function tiling(cells: number, seed: number): (x: number, y: number) => number {
  const r = rand(seed), v = new Float32Array(cells * cells); for (let i = 0; i < v.length; i++) v[i] = r();
  return (x, y) => {
    const fx = x * cells, fy = y * cells, i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
    const i0 = i % cells, i1 = (i + 1) % cells, j0 = (j % cells) * cells, j1 = ((j + 1) % cells) * cells;
    return (v[j0 + i0] * (1 - s) + v[j0 + i1] * s) * (1 - t) + (v[j1 + i0] * (1 - s) + v[j1 + i1] * s) * t;
  };
}

async function washi(breathe: () => Promise<void>): Promise<string> {
  const N = 640, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true })!, im = g.createImageData(N, N), d = im.data, r = rand(77);
  const n1 = tiling(4, 3), n2 = tiling(13, 4), n3 = tiling(52, 5);
  for (let y = 0; y < N; y++) {
    if (y % 40 === 39) await breathe();
    const line = Math.sin((y / N) * Math.PI * 2 * 64) * 0.5; // the faint lines of the bamboo screen the sheet was lifted on
    for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, o = (y * N + x) * 4;
      const k = (n1(u, v) - 0.5) * 0.26 + (n2(u, v) - 0.5) * 0.24 + (n3(u, v) - 0.5) * 0.3 + (r() - 0.5) * 0.28 + line * 0.055;
      if (k > 0) { d[o] = 255; d[o + 1] = 251; d[o + 2] = 238; d[o + 3] = k * 105; } else { d[o] = 112; d[o + 1] = 78; d[o + 2] = 38; d[o + 3] = -k * 62; }
    }
  }
  g.putImageData(im, 0, 0);
  await breathe();
  g.lineCap = 'round';
  const hair = (len: number, w: number, col: string) => {
    const x = r() * N, y = r() * N, a = r() * 6.283, b = a + (r() - 0.5) * 1.6, m = len * 0.5;
    g.strokeStyle = col; g.lineWidth = w;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      const X = x + ox, Y = y + oy; if (X < -len || X > N + len || Y < -len || Y > N + len) continue;
      g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * m, Y + Math.sin(a) * m, X + Math.cos(a) * m + Math.cos(b) * m, Y + Math.sin(a) * m + Math.sin(b) * m); g.stroke();
    }
  };
  for (let i = 0; i < 230; i++) hair(26 + r() * 120, 0.7 + r() * 1.1, `rgba(255,252,240,${(0.12 + r() * 0.3).toFixed(3)})`);
  for (let i = 0; i < 120; i++) hair(16 + r() * 80, 0.6 + r() * 0.7, `rgba(118,84,46,${(0.05 + r() * 0.13).toFixed(3)})`);
  for (let i = 0; i < 26; i++) hair(2 + r() * 7, 1 + r() * 1.3, `rgba(86,56,30,${(0.16 + r() * 0.3).toFixed(3)})`);
  return url(c);
}

async function wood(breathe: () => Promise<void>): Promise<string> {
  const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!, im = g.createImageData(W, H), d = im.data, r = rand(19);
  const bend = tiling(3, 8), rings = new Float32Array(H * 2); let v = 0.5;
  for (let i = 0; i < rings.length; i++) { v += (r() - 0.5) * 0.55; v = Math.min(1, Math.max(0, v)); rings[i] = v; }
  const n3 = tiling(64, 9);
  for (let y = 0; y < H; y++) {
    if (y % 64 === 63) await breathe();
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4, s = y * 2 + bend(x / W, y / H) * 34, i = Math.floor(s), f = s - i, k = rings[i % rings.length] * (1 - f) + rings[(i + 1) % rings.length] * f;
      const a = Math.max(0, k - 0.56) * 0.5 + Math.max(0, n3(x / W, y / H) - 0.62) * 0.35;
      d[o] = 250; d[o + 1] = 238; d[o + 2] = 214; d[o + 3] = a * 120;
    }
  }
  g.putImageData(im, 0, 0);
  return url(c);
}

let made: Promise<void> | null = null;
/** The edges are there at once, the grain a few frames later. Made once; whoever asks first sets the pace, but it never waits longer than a moment for a picture: a page that lies over the world stops the pictures. */
export function makePaper(slowly: () => Promise<void> = () => new Promise((r) => { setTimeout(r, 0); })): Promise<void> {
  const breathe = (): Promise<void> => Promise.race([slowly(), new Promise<void>((r) => { setTimeout(r, 80); })]);
  return (made ??= (async () => {
    const root = document.documentElement.style;
    for (const k in CUTS) { const p = cut(CUTS[k][0], CUTS[k][1]); root.setProperty(`--${k}-o`, p.outer); root.setProperty(`--${k}-i`, p.inner); }
    root.setProperty('--washi-grain', await washi(breathe));
    root.setProperty('--wood-grain', await wood(breathe));
  })());
}
