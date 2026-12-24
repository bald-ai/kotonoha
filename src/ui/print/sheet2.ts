/** 2. The guard's afternoon: he was only going to sit down for a moment. Behind him the smallest volcano of the island, which had the same idea. */
import type { Piece, Sheet } from './engine';
import { asleep, bough, crown, down, falling, flat, fox, lerp, rings, rock, traveller } from './motifs';
import { area, curve, ink, oval, rand, rim, wipe, type P, type Poly } from './pen';

const R = rand(33), FIRE: [string, string, string][] = [['#d4552b', '#b53a22', '#8f2a1c'], ['#e08a35', '#cc6428', '#a8461f'], ['#c8402a', '#a52d20', '#7d2019'], ['#e6ab4a', '#d5822f', '#b35f24'], ['#5d8250', '#3f6545', '#2c4b36']];
const sky: Piece = { f: '日', shape: [[[30, 30], [1170, 30], [1170, 460], [30, 460]]], right: (g) => wipe(g, 0, 38, 0, 440, [0, '#c9793f'], [0.1, '#e5a55c'], [0.3, '#f6d596'], [0.6, '#f7e9c4'], [1, '#f3cf9a']), lines: () => {} };
const sun: Piece = { f: '日', shape: [oval(498, 176, 48, 48, 50)], right: (g) => down(g, 130, 226, '#e2512b', '#e9702f'), lines: (g) => rim(g, oval(498, 176, 48, 48, 50), { w: 2.8, seed: 5 }) };
const far = (y: number, a: number, seed: number, c: string): Piece => { const r = rand(seed), q: Poly = [...curve(Array.from({ length: 12 }, (_, i) => [10 + i * 108, y + (r() - 0.5) * a] as const), false, 12), [1200, 470], [10, 470]]; return { shape: [q], right: (g) => down(g, y - a / 2, 470, c, '#eadab2'), lines: (g) => ink(g, q.slice(0, -2), { w: 2.2, seed }) }; };

// the wood: three rows, every one a little nearer
const wood: Piece[] = [];
for (let row = 0; row < 3; row++) for (let i = 0; i < 13 - row * 2; i++) { const z = 72 + row * 26, x = 30 + row * 26 + i * (92 + row * 17) + (R() - 0.5) * 26, y = 372 + row * 44 + (R() - 0.5) * 16; if (x > 1200) continue; wood.push(crown('森', x, y, z * (1.05 + R() * 0.3), z * (0.82 + R() * 0.2), 50 + row * 17 + i, FIRE[Math.floor(R() * 4.6)])); }
// a tree of this wood is one third of it: every press brings the next row its colour
const woods: Piece[] = wood.map((p, i) => ({ ...p, right: (g, t, k, n) => { const row = i < 13 ? 0 : i < 24 ? 1 : 2; if (k >= n || row < k) p.right!(g, t, k, n); else flat(g, '#e9d3a4'); } }));

// under the trees it is dark: this belongs to the wood, too
const floor: Piece = { f: '森', shape: [[[20, 392], [1190, 392], [1190, 580], [20, 580]]], right: (g, t, k, n) => (k < n ? flat(g, '#ead9b0') : down(g, 400, 560, '#7d3a24', '#a4602f', '#c98f4a')) };
const bush = Array.from({ length: 15 }, (_, i) => crown('森', 34 + i * 82 + (R() - 0.5) * 24, 520 + (i % 2) * 12, 96 + R() * 30, 58 + R() * 16, 140 + i, FIRE[(i * 3 + 1) % 5])).map((p) => ({ ...p, right: (g: Parameters<NonNullable<Piece['right']>>[0], t: number, k: number, n: number) => { if (k >= n) p.right!(g, t, k, n); else flat(g, '#e9d3a4'); } }));
const V: P[] = [[556, 560, 1], [618, 520], [676, 430], [704, 352, 1], [728, 340], [756, 350], [784, 340, 1], [812, 428], [872, 520], [944, 560, 1], [750, 574]], vq = curve(V, true, 7), lava: Poly = curve([[700, 346, 1], [742, 336], [788, 344, 1], [806, 396], [792, 420, 1], [776, 392], [762, 446, 1], [744, 404], [722, 432, 1], [712, 392], [694, 404, 1]], true, 6);
const volcano: Piece = { f: '火山', shape: [vq], right: (g, t, k) => { down(g, 340, 570, '#8d4a36', '#b06d4c', '#c59663'); area(g, curve([[770, 340], [806, 420], [800, 500], [850, 580], [960, 580], [900, 500], [800, 340]], true, 8), '#74382b'); if (k > 1) { area(g, lava, '#e8602a'); area(g, lava.map(([x, y]) => [lerp(746, x, 0.66), lerp(340, y, 0.7)] as const), '#f7b84f'); } },
  lines: (g) => { rim(g, vq, { w: 4.2, seed: 7 }); rim(g, lava, { w: 1.8, seed: 9 }); ink(g, curve([[700, 350], [742, 360], [786, 348]], false, 5), { w: 2.2 }); for (const [a, b, c, d] of [[662, 470, 640, 520], [686, 478, 676, 540], [838, 480, 862, 530], [812, 486, 824, 540], [604, 536, 590, 556], [896, 536, 914, 556]]) ink(g, curve([[a, b], [(a + c) / 2 + 3, (b + d) / 2], [c, d]], false, 6), { w: 2, seed: a }); asleep(g, 748, 482, 1.5, 4); } };

const ground: Poly = [...curve([[20, 548], [240, 536], [460, 556], [700, 566], [960, 556], [1190, 546]], false, 12), [1190, 800], [20, 800]];
const land: Piece = { shape: [ground], right: (g) => wipe(g, 0, 540, 0, 790, [0, '#dcb870'], [0.45, '#c79a56'], [1, '#97693c']), lines: (g) => { ink(g, ground.slice(0, -2), { w: 2.4, a: 0.2 }); const r = rand(8); for (let i = 0; i < 46; i++) { const x = 400 + r() * 740, y = 585 + r() * 165, k = 5 + (y - 560) * 0.03, a = r() * 3; ink(g, [[x - Math.cos(a) * k, y - Math.sin(a) * k * 0.4], [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.4]], { w: 2.6, seed: i, a: 0.2, b: 0.2 }); } } };

const GUARD: P[] = [[262, 742, 1], [246, 690], [252, 612], [282, 548], [336, 516], [394, 530], [432, 588], [446, 668], [438, 744, 1], [350, 754]];
const guard = rock('休', GUARD, 12, ['#c9bda4', '#93866f'], (g) => { asleep(g, 344, 616, 1.75, 6); for (const d of [-1, 1]) ink(g, curve([[346 + d * 88, 668], [346 + d * 66, 704], [346 + d * 26, 716], [346 + d * 7, 706], [346 + d * 16, 694]], false, 5), { w: 3, seed: d }); });
const moss: Piece = { f: '休', shape: [curve([[272, 566, 1], [286, 530], [320, 505], [360, 500], [400, 516], [424, 560, 1], [404, 552], [388, 566, 1], [366, 546], [346, 562, 1], [322, 550], [300, 568, 1]], true, 5)], right: (g, t, k, n) => flat(g, k < n ? '#c9d0a0' : '#7c9150'), lines: (g) => { rim(g, curve([[272, 566, 1], [286, 530], [320, 505], [360, 500], [400, 516], [424, 560, 1], [404, 552], [388, 566, 1], [366, 546], [346, 562, 1], [322, 550], [300, 568, 1]], true, 5), { w: 2.8, seed: 3 }); for (let i = 0; i < 9; i++) ink(g, [[294 + i * 14, 530 + (i % 3) * 7], [300 + i * 14, 524 + (i % 3) * 7]], { w: 1.6, seed: i }); } };
const half = (p: Piece, only: number): Piece => ({ ...p, right: (g, t, k, n) => { if (k < only) flat(g, '#eadcb8'); else p.right!(g, t, k, n); } });
const T: [string, string] = ['#4d3226', '#855a3d'], RED: [string, string, string] = ['#cf4427', '#ad2f1f', '#7f2018'], ORA: [string, string, string] = ['#e08336', '#cb5d27', '#9f401f'];

export const guardsAfternoon: Sheet = { id: 'guard', slip: [1072, 64], needs: ['休', '森', '火', '山', '日', '人', '門'], blocks: ['人', '木', '火', '山', '日', '月', '川'],
  fields: [{ id: '日', sign: '日', at: [498, 176], size: 50, want: ['日'] }, { id: '森', sign: '森', at: [520, 432], size: 66, want: ['木', '木', '木'] }, { id: '火山', sign: '火山', at: [750, 418], size: 52, want: ['火', '山'] }, { id: '休', sign: '休', at: [348, 676], size: 58, want: ['人', '木'] }, { id: '人', sign: '人', at: [1000, 606], size: 44, want: ['人'] }],
  pieces: [sky, sun, far(322, 46, 3, '#c9a98a'), ...woods.slice(0, 13), floor, ...woods.slice(13, 24), rings(746, 318, 0.95), volcano, ...woods.slice(24).filter((p) => { const x = p.shape[0][0][0]; return x < 560 || x > 930; }), ...bush.filter((_, i) => i < 7 || i > 10), land,
    rock(undefined, [[1010, 726, 1], [1016, 698], [1060, 684], [1112, 694], [1130, 728, 1], [1070, 738]], 4), ...traveller('人', 930, 700, 1.02, 1), fox(828, 726, 0.82, -1),
    half(bough('休', [[176, 812], [186, 700], [170, 590], [196, 470], [178, 350], [190, 230]], 82, 34, 5, T), 2), half(bough('休', [[186, 430], [262, 380], [350, 374], [420, 340]], 24, 9, 8, T), 2), half(bough('休', [[180, 330], [120, 280], [60, 270]], 22, 10, 9, T), 2),
    half(crown('休', 90, 236, 190, 130, 71, ORA), 2), half(crown('休', 420, 312, 180, 110, 73, ORA), 2), half(crown('休', 226, 116, 260, 150, 75, RED), 2), half(crown('休', 330, 366, 120, 70, 77, RED), 2), half(crown('休', 70, 116, 160, 120, 78, RED), 2),
    guard, moss, falling([50, 200, 1080, 550], 34, ['#d4552b', '#e08a35', '#c8402a', '#e6ab4a'], 14)] };
