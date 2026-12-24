/** 1. Morning in the valley: three peaks, the river, a wood, a pine at the road, and somebody who has to deliver a letter. */
import type { Piece, Sheet } from './engine';
import { bough, cedar, down, flat, fox, geese, hut, lerp, mist, mountain, pad, S, traveller } from './motifs';
import { curve, ink, oval, rand, rim, wipe, type P, type Poly } from './pen';

const SKY: Poly = [[30, 30], [1170, 30], [1170, 520], [30, 520]], sun = [662, 300, 58] as const;
const sky: Piece = { f: '日', shape: [SKY],
  right: (g) => { wipe(g, 0, 38, 0, 470, [0, '#3d6a92'], [0.1, '#6b93ab'], [0.24, '#dfe0cf'], [0.42, '#f6e6b8'], [0.72, '#f3b27c'], [1, '#e8836a']); },
  lines: () => {} };
const disc: Piece = { f: '日', shape: [oval(sun[0], sun[1], sun[2], sun[2], 60)], right: (g) => down(g, sun[1] - sun[2], sun[1] + sun[2], '#d9391f', '#e2542c'), lines: (g) => rim(g, oval(sun[0], sun[1], sun[2], sun[2], 60), { w: 3, seed: 2 }), sway: (g, t, a) => g.translate(0, t ? 26 * (1 - Math.min(1, t / 5)) * a : 0) };
const BLUE: [string, string, string] = ['#2f5878', '#5d8799', '#b9cbbf'];
const hills: Poly = [...curve([[20, 470], [90, 432], [170, 452], [250, 424], [340, 456], [420, 436], [560, 466], [700, 440], [800, 458], [930, 420], [1060, 452], [1190, 424]], false, 10), [1190, 560], [20, 560]];

// the river: two banks, and lines of water between them
const LEFT: P[] = [[556, 462], [500, 482], [452, 504], [498, 528], [560, 552], [520, 590], [390, 640], [232, 700], [120, 790]], RIGHT: P[] = [[590, 462], [566, 482], [560, 500], [640, 526], [716, 556], [700, 600], [640, 650], [600, 704], [640, 790]];
const l = curve(LEFT, false, 12), r = curve(RIGHT, false, 12), on = (q: Poly, v: number): readonly [number, number] => { const k = Math.min(0.9999, v) * (q.length - 1), i = Math.floor(k); return [lerp(q[i][0], q[i + 1][0], k - i), lerp(q[i][1], q[i + 1][1], k - i)]; }, at = (u: number, v: number): readonly [number, number] => { const a = on(l, v), b = on(r, v); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; };
const water: Poly = [...l, ...r.slice().reverse()], R = rand(21), runs = Array.from({ length: 30 }, () => { const v = Math.pow(R(), 0.72) * 0.74; return { u: 0.08 + R() * 0.84, v, len: 0.05 + R() * 0.1, s: R() * 9 }; });
const flow = (g: Parameters<NonNullable<Piece['lines']>>[0], t: number, a: number, color: string, off: number, w: number): void => runs.forEach((q, i) => { const v0 = (q.v + (a ? t * 0.05 : 0)) % 0.82, p: P[] = []; for (let j = 0; j <= 6; j++) { const [x, y] = at(q.u + off, Math.min(1, v0 + (q.len * j) / 6)); p.push([x, y + S(j * 1.5 + q.s) * 3.4 * v0]); } ink(g, curve(p, false, 8), { w: w * (0.6 + v0), seed: i, color, a: 0.05, b: 0.05 }); });
const river: Piece = { f: '川', shape: [water], right: (g, t) => { wipe(g, 420, 460, 330, 790, [0, '#dfe6d8'], [0.25, '#9dbfc4'], [0.6, '#4d86a4'], [1, '#1f4f7a']); flow(g, t, t ? 1 : 0, '#eef1e4', 0.03, 4.2); }, lines: (g, t, a) => { ink(g, l, { w: 3.4, seed: 3, a: 0.2, b: 1 }); ink(g, r, { w: 3.4, seed: 8, a: 0.2, b: 1 }); flow(g, t, a, '#2b2428', 0, 2); } };

const ground: Poly = [...curve([[20, 492], [180, 478], [330, 486], [470, 476], [640, 480], [820, 474], [1000, 486], [1190, 478]], false, 10), [1190, 800], [20, 800]];
const tufts = Array.from({ length: 18 }, (_, i) => { const y = 520 + R() * 240, left = R() < 0.5; const x = left ? 50 + R() * Math.max(20, 390 - (y - 500) * 1.35) : 760 + R() * 360; return [x, y, 5 + (y - 480) * 0.035, i] as const; });
const land: Piece = { shape: [ground], right: (g) => { wipe(g, 0, 476, 0, 790, [0, '#e6d9a6'], [0.4, '#c9c27c'], [1, '#8f9a55']); }, lines: (g) => { ink(g, ground.slice(0, -2), { w: 2, a: 0.1 }); for (const [x, y, z, i] of tufts) for (let k = -2; k <= 2; k++) ink(g, curve([[x + k * 2.5, y], [x + k * 4.4, y - z * 1.1], [x + k * 7.6, y - z * (2.3 - Math.abs(k) * 0.35)]], false, 4), { w: 1.8, seed: i + k, a: 0.9, b: 0.1 }); } };
const rl = curve([[770, 474], [752, 500], [796, 536], [832, 580], [800, 640], [742, 700], [700, 790]], false, 10), rr = curve([[786, 474], [778, 498], [850, 532], [936, 582], [948, 650], [930, 720], [960, 790]], false, 10);
const road: Piece = { shape: [[...rl, ...rr.slice().reverse()]], right: (g) => wipe(g, 0, 474, 0, 790, [0, '#f3e6c4'], [1, '#e3c795']), lines: (g) => { ink(g, rl, { w: 2.6, seed: 5, a: 0.2, b: 1 }); ink(g, rr, { w: 2.6, seed: 6, a: 0.2, b: 1 }); for (let i = 0; i < 9; i++) { const k = 0.35 + i * 0.07, a = rl[Math.floor(k * rl.length)], b = rr[Math.min(rr.length - 1, Math.floor(k * rr.length))], u = 0.2 + ((i * 37) % 60) / 100; ink(g, [[lerp(a[0], b[0], u), a[1]], [lerp(a[0], b[0], u) + 16, a[1] + 2]], { w: 1.8, seed: i }); } } };

const wood: Piece[] = [], W = rand(5), GREEN: [string, string][] = [['#4f7a5c', '#93ab74'], ['#33604a', '#7e9c62'], ['#24503f', '#6a8c54']];
for (let row = 0; row < 3; row++) for (let i = 0; i < 8 - row; i++) { const x = 66 + row * 14 + i * (45 + row * 5) + (W() - 0.5) * 16, y = 506 + row * 26 + W() * 6; wood.push({ ...cedar('林', x, y, 86 + row * 22 + W() * 26, 11 + row * 20 + i, GREEN[row]) }); }
const woods: Piece[] = wood.map((p) => ({ ...p, right: (g, t, k, n) => { if (k < n) { flat(g, '#a9b98a'); return; } p.right!(g, t, k, n); } }));

export const morning: Sheet = { id: 'morning', slip: [66, 64], needs: ['山', '川', '木', '日', '人', '林', '月', '火'], blocks: ['山', '川', '木', '日', '人', '火', '月'],
  fields: [{ id: '日', sign: '日', at: [662, 300], want: ['日'] }, { id: '山', sign: '山', also: ['やま', 'ヤマ'], at: [420, 300], size: 66, want: ['山'] }, { id: '川', sign: '川', also: ['かわ', 'カワ'], at: [430, 672], size: 64, want: ['川'] }, { id: '林', sign: '林', also: ['はやし'], at: [216, 486], size: 58, want: ['木', '木'] }, { id: '木', sign: '木', also: ['き', 'キ'], at: [1040, 250], size: 62, want: ['木'] }, { id: '人', sign: '人', also: ['ひと'], at: [806, 560], size: 44, want: ['人'] }],
  pieces: [sky, disc, geese(820, 118, 6, 0.8),
    mountain('山', 872, 236, 500, 250, 330, 31, BLUE), mountain('山', 176, 268, 500, 240, 260, 47, BLUE), mountain('山', 424, 108, 500, 330, 330, 12, ['#27506f', '#5a8799', '#c2d1c2'], 0.24),
    { shape: [hills], right: (g) => down(g, 420, 520, '#8fa896', '#d8d8b4'), lines: (g) => ink(g, hills.slice(0, -2), { w: 2.4, seed: 4 }) },
    mist(330, 432, 560, 40, 4), mist(40, 420, 330, 34, 8), mist(820, 430, 360, 38, 15), land, ...hut(700, 500, 0.62, 3), ...hut(622, 506, 0.72, 5, -1), ...woods, river, road,
    fox(752, 706, 0.86, -1), ...traveller('人', 860, 690, 1.18, 1),
    bough('木', [[1106, 812], [1078, 730], [1084, 640], [1058, 530], [1072, 420], [1046, 300], [1062, 180], [1036, 20]], 92, 30, 9), bough('木', [[1062, 470], [1000, 430], [930, 436], [884, 410]], 22, 8, 4), bough('木', [[1062, 270], [980, 236], [900, 246], [820, 214]], 22, 7, 6), bough('木', [[1062, 150], [1110, 120], [1170, 118]], 18, 10, 7),
    pad('木', 1130, 118, 150, 60, 3), pad('木', 1000, 92, 190, 70, 5), pad('木', 856, 214, 170, 58, 7), pad('木', 968, 240, 150, 54, 9), pad('木', 1120, 300, 150, 60, 13), pad('木', 912, 418, 140, 50, 15), pad('木', 1000, 436, 110, 42, 17)] };
