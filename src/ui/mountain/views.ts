/**
 * One small picture for every place of the climb and every long way round, as on old maps of a pilgrimage: what one remembers first. That is often the very
 * thing the place keeps for its end, so it is only painted when the place is over; until then its window shows bare rock (`rock`), which gives nothing away.
 * Middle 0, 0; 124 x 92; what sticks out is cut by the clouds.
 */
import { rand } from '../print/pen';
import { mix, type Brush } from './brush';

type View = (b: Brush) => void;
const roof = (b: Brush, x: number, y: number, w: number, h: number, c: string, snow = false): void => { b.blob([[x - w, y], [x - w * 0.72, y - h * 0.32], [x - w * 0.36, y - h * 0.86], [x, y - h], [x + w * 0.36, y - h * 0.86], [x + w * 0.72, y - h * 0.32], [x + w, y], [x, y - h * 0.12]], c); if (snow) b.blob([[x - w * 0.8, y - h * 0.26], [x - w * 0.36, y - h * 0.9], [x, y - h * 1.08], [x + w * 0.36, y - h * 0.9], [x + w * 0.8, y - h * 0.26], [x + w * 0.3, y - h * 0.52], [x - w * 0.3, y - h * 0.5]], '#fbfbff', 0.7); };
const house = (b: Brush, x: number, y: number, w: number, h: number, wall: string, top: string, lit = true, snow = true): void => { b.box(x - w / 2, y - h, w, h, wall); if (lit) { b.box(x - w * 0.28, y - h * 0.72, w * 0.56, h * 0.42, '#ffd27a', 0.8); b.line([[x, y - h * 0.72], [x, y - h * 0.3]], 0.7); b.glow(x, y - h * 0.5, w * 0.8, '#ffb84d', 0.45); } b.poly([[x - w * 0.7, y - h], [x, y - h * 1.65], [x + w * 0.7, y - h]], top); if (snow) b.poly([[x - w * 0.52, y - h * 1.16], [x, y - h * 1.7], [x + w * 0.52, y - h * 1.16], [x, y - h * 1.36]], '#fbfbff', 0.6); };
const lamp = (b: Brush, x: number, y: number, r = 3.4, c = '#ffc65c'): void => { b.glow(x, y, r * 4, '#ffb84d', 0.6); b.dot(x, y, r, c, 0.9, r * 1.15); b.line([[x - r * 0.5, y - r * 1.2], [x + r * 0.5, y - r * 1.2]], 1.1); };
const person = (b: Brush, x: number, y: number, s: number, coat: string, head = '#f4e4cc'): void => { b.blob([[x - 3.6 * s, y], [x - 2.6 * s, y - 7 * s], [x, y - 8.6 * s], [x + 2.6 * s, y - 7 * s], [x + 3.6 * s, y]], coat, 0.9); b.dot(x, y - 10.6 * s, 2.7 * s, head, 0.9); };
/** Water: a few strokes that lie down. */
const waves = (b: Brush, y0: number, y1: number, c: string, n = 9, seed = 2): void => { const r = rand(seed); for (let i = 0; i < n; i++) { const x = -60 + r() * 112, y = y0 + r() * (y1 - y0), l = 6 + r() * 14; b.line([[x, y], [x + l / 2, y - 1.1], [x + l, y]], 0.8, c); } };

/** Where she has set foot, and more is not said: a slope in ink, and mist. Every place has its own stones; from the lantern country on there is snow on them. */
export function rock(b: Brush, act: number, seed: number): void {
  const r = rand(seed * 11 + 5), paper = '#f6eedc', d = r() < 0.5 ? -1 : 1; b.g.fillStyle = paper; b.g.fillRect(-72, -54, 144, 108);
  const wash = b.g.createLinearGradient(0, -46, 0, 20); wash.addColorStop(0, 'rgba(70,62,74,.16)'); wash.addColorStop(1, 'rgba(70,62,74,0)'); b.g.fillStyle = wash; b.g.fillRect(-72, -54, 144, 80);
  for (const [x, y, w, h, t] of [[-26 * d + r() * 10, 22, 34, 40 + r() * 14, '#cfc6b6'], [24 * d - r() * 8, 30, 40, 52 + r() * 12, '#aaa196'], [-2 * d, 42, 46, 30 + r() * 10, '#d9d1c0']] as const) {
    const top = [x + (r() - 0.5) * 12, y - h] as const, p = [[x - w, y + 8], [x - w * 0.72, y - h * 0.4], [x - w * 0.3, y - h * 0.72], top, [x + w * 0.36, y - h * 0.62], [x + w * 0.74, y - h * 0.3], [x + w, y + 8]] as const; b.g.fillStyle = t; b.g.beginPath(); p.forEach(([u, v], i) => (i ? b.g.lineTo(u, v) : b.g.moveTo(u, v))); b.g.closePath(); b.g.fill();
    b.line(p.slice(0, 7), 1.5); for (let i = 0; i < 7; i++) { const k = r(), u = top[0] + (r() - 0.5) * w * 1.1, v = top[1] + h * (0.2 + k * 0.6); b.line([[u, v], [u + (r() - 0.4) * 4, v + 6], [u + (r() - 0.4) * 9, v + 12 + r() * 5]], 0.9 + r() * 0.8); }
    if (act >= 3) { b.g.fillStyle = '#fffdf8'; b.g.beginPath(); b.g.moveTo(top[0] - w * 0.26, y - h * 0.74); b.g.lineTo(...top); b.g.lineTo(top[0] + w * 0.3, y - h * 0.68); b.g.lineTo(top[0] + w * 0.08, y - h * 0.8); b.g.closePath(); b.g.fill(); b.line([[top[0] - w * 0.26, y - h * 0.74], top, [top[0] + w * 0.3, y - h * 0.68]], 1.2); }
  }
  for (const [y, a] of [[4, 0.55], [26, 0.9]] as const) { const m = b.g.createLinearGradient(0, y - 11, 0, y + 11); m.addColorStop(0, 'rgba(246,238,220,0)'); m.addColorStop(0.5, `rgba(246,238,220,${a})`); m.addColorStop(1, 'rgba(246,238,220,0)'); b.g.fillStyle = m; b.g.fillRect(-72, y - 11, 144, 22); }
  if (act >= 3) b.snow(22, seed);
}

/* prettier-ignore */
export const VIEWS: Readonly<Record<string, View>> = {
  prologue: (b) => { // the last house before the mountain, first snow
    b.sky('#141c40', '#2c3b70', '#6d7fb4'); b.hill([[-70, 4], [-30, -10], [4, 0], [40, -14], [72, -2]], '#3d4d84', 0.8); b.hill([[-70, 24], [-20, 17], [30, 22], [72, 16]], '#e9eefb');
    house(b, -24, 26, 30, 20, '#6d4a3c', '#3a3350'); house(b, 14, 23, 22, 15, '#7a5543', '#443b5c'); b.line([[38, 34], [38, 4], [47, 2]], 1.6); lamp(b, 47, 8, 4.4); b.snow(46);
    b.g.save(); b.g.translate(18, 36); b.g.rotate(-0.1); b.box(-9, -5.5, 18, 11, '#fdf8ea', 1); b.line([[-9, -5.5], [0, 1.5], [9, -5.5]], 0.8); b.g.restore();
  },
  a1s1: (b) => { // the red gate, three falls, one tree
    b.sky('#8fb7d6', '#fbe7c4', '#ffd99a'); b.poly([[-50, 14], [-34, -26], [-24, -12], [-8, -40], [6, -14], [16, -28], [36, 14]], '#5f7f9c', 1); for (const x of [-19, -10, -1]) { b.line([[x, -10], [x + 0.6, 6], [x, 17]], 2.6, '#f7fbff'); }
    b.hill([[-70, 20], [-20, 13], [20, 16], [72, 10]], '#c9a45c'); b.crown(-46, 6, 15, 12, ['#b8432a', '#d9632c', '#e59a3c', '#a8321f'], 40, 2); b.line([[-46, 15], [-45, 28]], 2.2);
    const v = '#c4412a'; b.box(20, -6, 4, 36, v); b.box(44, -6, 4, 36, v); b.box(17, 1, 34, 3.4, v); b.blob([[11, -9], [34, -7.4], [57, -9], [56, -13.4], [34, -11.6], [12, -13.4]], v);
  },
  a1s2: (b) => { // sun and moon over one door
    b.sky('#f6cf86', '#fbe9c4', '#f3d3a0'); { const q = b.g.createLinearGradient(-8, 0, 12, 0); q.addColorStop(0, 'rgba(30,44,92,0)'); q.addColorStop(1, 'rgba(30,44,92,.93)'); b.g.fillStyle = q; b.g.fillRect(-10, -50, 90, 110); }
    b.dot(-34, -20, 11, '#e2512c'); b.blob([[36, -33], [27, -26], [27, -14], [36, -8], [44, -10], [36, -16], [35, -25], [43, -31]], '#fdf3cf'); b.hill([[-70, 26], [0, 21], [72, 26]], '#b9b08c');
    b.box(-20, 2, 40, 22, '#a8472f'); b.box(-12, 5, 24, 19, '#5a2c26', 0.8); b.line([[0, 5], [0, 24]], 1); roof(b, 0, 3, 36, 23, '#3d5a55'); b.box(-26, 24, 52, 4, '#a39f93', 0.9); for (const s of [-1, 1]) { b.dot(s * 32, 25, 5.4, '#a9a599', 1, 6.4); b.eyes(s * 32, 24, 1.7, 0.7); }
  },
  a1s3: (b) => { // a small volcano with a cold, and trees that grew too fast
    b.sky('#bfe0e0', '#fbeecb', '#f7d9a0'); b.poly([[14, 24], [30, -14], [42, -14], [62, 24]], '#8d6a5c'); b.poly([[29, -13], [33, -4], [36, -9], [39, -2], [43, -13]], '#e8622c', 0.7); b.blob([[31, -20], [27, -29], [35, -37], [46, -33], [45, -23], [38, -19]], '#f3ece0', 0.9); b.eyes(36, 5, 3.4, 1);
    b.hill([[-70, 26], [0, 20], [72, 26]], '#86965a'); for (const [x, h, s] of [[-45, 48, 1], [-24, 60, 2], [-2, 44, 3]] as const) { b.line([[x, 26], [x + 1, 26 - h * 0.5], [x, 26 - h * 0.8]], 3.2, '#5b3f33'); b.crown(x, 24 - h * 0.86, 13, 13, ['#c2502b', '#dc7a30', '#e8a63e', '#a93a22'], 34, s); }
  },
  a1s4: (b) => { // terraces, a kite, somebody who holds the wall
    b.sky('#f2b98d', '#fbdcae', '#ffe9b8'); for (const [y, c, o] of [[-14, '#d8b85a', 8], [-2, '#c4a848', -4], [11, '#b8a04a', 6], [25, '#cfae52', -2]] as const) { b.hill([[-72, y + 6], [-34, y + o * 0.6], [4, y - 3], [40, y + 3 - o * 0.3], [72, y - 4]], c); waves(b, y + 3, y + 9, '#8a7a34', 5, y + 40); }
    b.poly([[24, -40], [38, -33], [31, -17], [17, -24]], '#f7efdc'); b.line([[24, -40], [31, -17]], 0.7); b.line([[38, -33], [17, -24]], 0.7); b.line([[31, -17], [20, -4], [-8, 8], [-20, 14]], 0.7); person(b, -23, 26, 0.95, '#7a5a86'); person(b, -12, 28, 0.62, '#c96a4a');
  },
  a1d: (b) => { // a hill that sleeps, and what he wrote on it
    b.sky('#2c3a6c', '#8a5a86', '#f0a070'); for (const [x, y] of [[-40, -34], [-18, -40], [28, -37], [47, -28]] as const) b.dot(x, y, 0.9, '#fff4cf', 0);
    b.blob([[-66, 34], [-58, 4], [-34, -14], [-4, -18], [16, -14], [20, -27], [27, -26], [31, -13], [36, -14], [41, -24], [47, -20], [48, -7], [60, 4], [64, 14], [52, 20], [40, 34]], '#a8432c', 1.3); b.line([[46, 6], [51, 8], [55, 5]], 1.1); b.line([[56, 13], [60, 13.5]], 1.6);
    const f = '#ffd25e'; b.glow(-14, 6, 34, '#ff9a3c', 0.7); for (const p of [[[-29, 0], [1, -2]], [[-14, -12], [-16, 6], [-28, 22]], [[-14, 2], [-6, 14], [4, 21]]] as const) b.line(p, 3.2, f); b.dot(-3, -10, 2.2, f, 0); b.hill([[-70, 36], [0, 31], [72, 37]], '#3c3a30'); person(b, 6, 38, 0.6, '#8d8a80', '#7d9a5c');
  },
  a1s5: (b) => { // the gate that has a face
    b.sky('#5a6a9c', '#d99a7c', '#f7cd92'); b.hill([[-70, 26], [0, 23], [72, 26]], '#a89c7c'); const w = '#6b3f33'; b.box(-44, -14, 88, 42, '#7d4a3a'); for (const x of [-44, 38]) b.box(x, -14, 7, 42, w); b.box(-5, -14, 10, 42, w); for (const x of [-34, -24, -14, 12, 22, 32]) b.line([[x, -12], [x, 26]], 0.7);
    roof(b, 0, -12, 60, 25, '#3f4658'); for (const x of [-22, 22]) { b.dot(x, 2, 7.4, '#ffe9a6'); b.dot(x + 1, 3, 2.7, '#2b2428', 0); b.glow(x, 2, 15, '#ffd27a', 0.4); } b.blob([[-9, 14], [0, 11], [9, 14], [7, 20], [-7, 20]], '#f3e3c0'); 
  },
  a2s1: (b) => { // the ferry on the back of a tortoise
    b.sky('#3d6f8c', '#8fc0bc', '#e5e6c2'); b.dot(30, -28, 8, '#fdf6da', 0.8); b.g.fillStyle = '#3f7f95'; b.g.fillRect(-70, 8, 140, 50); b.line([[-70, 8], [70, 8]], 0.9); waves(b, 14, 44, '#cfe6e2', 14, 4);
    b.line([[-52, 12], [-50, -20], [-44, -34]], 3, '#4a4a3a'); for (let i = 0; i < 9; i++) b.line([[-46 + i * 3.4, -33 + Math.abs(i - 3) * 1.5], [-48 + i * 4.6, -14 + (i % 3) * 5], [-49 + i * 5, 0 + (i % 4) * 3]], 1.4, '#6f9a5a');
    b.blob([[-28, 20], [-18, 6], [6, 0], [30, 6], [40, 20], [6, 25]], '#6d7f58'); for (const x of [-10, 6, 22]) b.line([[x, 6 + Math.abs(x - 6) * 0.14], [x - 3, 20]], 0.8); b.blob([[38, 16], [48, 9], [57, 13], [54, 20], [42, 21]], '#9aa678'); b.eyes(51, 13, 0.01, 1);
    b.blob([[-16, -6], [4, -2], [26, -7], [20, 4], [-10, 4]], '#a8693f'); person(b, 1, -3, 0.95, '#7fae9c', '#8d6a4c'); b.line([[11, 8], [15, -24]], 1.2);
  },
  a2s2: (b) => { // chopsticks over the river, frogs, rain
    b.sky('#8fa9b8', '#bcd0d0', '#dfe8d8'); b.g.fillStyle = '#5f97a6'; b.g.fillRect(-70, 14, 140, 40); b.line([[-70, 14], [70, 14]], 0.9); waves(b, 20, 44, '#e3f0ee', 10, 8); for (let i = 0; i < 26; i++) { const x = -60 + ((i * 37) % 122), y = -44 + ((i * 23) % 62); b.line([[x, y], [x - 2.6, y + 7]], 0.6, '#5d7f98'); }
    b.poly([[-64, -2], [62, -14], [64, -10], [-62, 4]], '#c4412a'); b.poly([[-60, 10], [64, 2], [64, 7], [-58, 15]], '#c4412a'); b.poly([[34, -11.5], [62, -14], [64, -10], [36, -7]], '#e8b84a', 0.7);
    for (const [x, y, s] of [[-32, -4, 1], [2, -7, 0.8]] as const) { b.blob([[x - 9 * s, y], [x - 7 * s, y - 9 * s], [x, y - 11 * s], [x + 7 * s, y - 9 * s], [x + 9 * s, y]], '#7a9a4c'); for (const k of [-1, 1]) b.dot(x + k * 4.4 * s, y - 11 * s, 2.7 * s, '#cfdc8c', 0.9); b.eyes(x, y - 11 * s, 4.4 * s, 0.9); }
    b.blob([[14, -28], [22, -40], [36, -42], [49, -30], [32, -29]], '#d98b2c'); b.line([[32, -30], [31, -12]], 1.2); b.line([[22, -40], [32, -29], [36, -42]], 0.7);
  },
  a2s3: (b) => { // the paper theatre, and a cat who ate the moon
    b.sky('#16224a', '#2f4a7c', '#567fa0'); b.box(-40, -34, 74, 54, '#8f3324', 1.4); b.box(-33, -27, 60, 38, '#fdf3d6', 1); b.glow(-3, -8, 44, '#ffd98a', 0.35); b.poly([[-44, -34], [-3, -46], [38, -34]], '#5b2a22'); b.box(-6, 20, 7, 24, '#5b3a2c');
    { b.g.fillStyle = '#29437a'; b.g.fillRect(-32.4, -26.4, 58.8, 24); } b.blob([[-22, 9], [-22, -6], [-24, -14], [-18, -11], [-12, -11], [-6, -14], [-8, -6], [-3, 0], [-4, 9]], '#e59a3c'); b.eyes(-15, -6, 2.8, 0.9); b.dot(-13, 3, 5, '#fff4c4', 0.8); b.blob([[4, 4], [11, -1], [18, 2], [23, -2], [22, 8], [17, 5], [10, 8]], '#e2674a'); b.eyes(9, 2.4, 0.01, 0.9); lamp(b, 47, -6, 5); b.line([[47, -13], [47, -24], [36, -34]], 0.9); for (const x of [-26, 16, 30]) b.dot(x, 42, 6, '#22305a', 0.8);
  },
  a2d: (b) => { // bamboo, the biggest moon, twenty round bellies
    b.sky('#122048', '#24507a', '#6fa8a8'); b.dot(8, -4, 27, '#fff3c8', 1); b.glow(8, -4, 48, '#ffeeb0', 0.4); for (const [x, w] of [[-56, 4], [-44, 5], [-33, 3.4], [44, 4.4], [55, 5]] as const) { b.box(x - w / 2, -60, w, 110, '#5f9a62', 1); for (let y = -38; y < 40; y += 17) b.line([[x - w / 2 - 0.6, y + x * 0.1], [x + w / 2 + 0.6, y + x * 0.1]], 1.3); }
    b.hill([[-70, 34], [-20, 23], [8, 18], [36, 23], [72, 34]], '#223f3c'); for (const [x, y, s] of [[-18, 24, 0.9], [-3, 20, 1.1], [14, 20, 1.15], [30, 24, 0.9]] as const) { b.blob([[x - 7 * s, y], [x - 7 * s, y - 9 * s], [x - 4 * s, y - 15 * s], [x + 4 * s, y - 15 * s], [x + 7 * s, y - 9 * s], [x + 7 * s, y]], '#6d4c38'); b.dot(x, y - 5 * s, 4.4 * s, '#ecd9b4', 0.8); b.eyes(x, y - 12 * s, 2 * s, 0.7); }
  },
  a2s4: (b) => { // two chickens in the garden, exactly two
    b.sky('#24406c', '#6f9ab0', '#d8dcc0'); b.box(-70, -8, 140, 18, '#f6eedc', 1); b.box(-70, -13, 140, 6, '#4a5468', 1); b.hill([[-70, 12], [0, 9], [72, 12]], '#9aa66c'); b.crown(-42, -24, 17, 12, ['#f3d9de', '#e9a9bb', '#fbeef0', '#d98aa4'], 40, 6); b.line([[-42, -14], [-40, 14]], 2.8, '#4a3834');
    for (const [x, y, d, c] of [[-6, 34, 1, '#fdf8ea'], [28, 36, -1, '#c9793c']] as const) { b.blob([[x - 13 * d, y - 6], [x - 16 * d, y - 18], [x - 9 * d, y - 13], [x + 4 * d, y - 13], [x + 7 * d, y - 22], [x + 12 * d, y - 22], [x + 12 * d, y - 9], [x + 4 * d, y + 2], [x - 7 * d, y + 2]], c); b.blob([[x + 7 * d, y - 22], [x + 8 * d, y - 27], [x + 10 * d, y - 24], [x + 12 * d, y - 26.5], [x + 12 * d, y - 21]], '#d23a24', 0.7); b.poly([[x + 12.4 * d, y - 19], [x + 17 * d, y - 17], [x + 12 * d, y - 15.6]], '#e8b84a', 0.7); b.eyes(x + 9.6 * d, y - 18.4, 0.01, 0.9); b.line([[x - 1, y + 2], [x - 1, y + 7]], 1); b.line([[x + 3, y + 2], [x + 3, y + 7]], 1); }
  },
  a2f: (b) => { // loud, then quiet
    b.sky('#0f1838', '#1c3260', '#35608a'); for (const [x, y, r, c, n] of [[-18, -14, 25, '#ff9a4a', 22], [28, -24, 17, '#ffe08a', 16], [38, 6, 10, '#f07a8a', 12]] as const) { b.glow(x, y, r * 1.3, c, 0.4); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; b.line([[x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3], [x + Math.cos(a) * r, y + Math.sin(a) * r + 2]], 1.3, c); b.dot(x + Math.cos(a) * r * 1.06, y + Math.sin(a) * r * 1.06 + 2, 1.1, i % 2 ? '#fff3c4' : c, 0); } }
    b.g.fillStyle = '#22456c'; b.g.fillRect(-70, 22, 140, 40); b.line([[-70, 22], [70, 22]], 0.8); waves(b, 25, 42, '#f3b070', 12, 5); b.blob([[-40, 26], [-24, 30], [-8, 26], [-12, 33], [-35, 33]], '#5b3a2c'); person(b, -27, 28, 0.7, '#3f7f95'); person(b, -18, 28, 0.6, '#c0692a');
  },
  a2e: (b) => { // the weather house: a cloud on a string
    b.sky('#26344e', '#4d6784', '#8fa6b4'); b.poly([[-46, 46], [-30, 16], [-8, 11], [14, 14], [30, 26], [40, 46]], '#5d6470'); b.g.save(); b.g.translate(-8, 13); b.g.rotate(-0.09); b.box(-15, -27, 27, 27, '#7a5a48'); b.box(-8, -20, 10, 10, '#ffd27a', 0.9); b.poly([[-22, -26], [-2, -46], [18, -26]], '#3f4258'); b.box(6, -47, 6, 13, '#6a4a3c'); b.g.restore(); b.glow(-8, 0, 20, '#ffc65c', 0.4);
    b.line([[2, -30], [12, -30], [26, -23]], 0.9); b.blob([[16, -22], [14, -31], [24, -39], [36, -40], [46, -33], [52, -25], [44, -18], [26, -17]], '#d5dce8'); b.eyes(33, -27, 4.4, 1); b.poly([[34, -16], [42, -16], [38, -5], [45, -5], [31, 14], [35, 0], [29, 0]], '#ffd84a', 1); for (let i = 0; i < 5; i++) { const x = -32 + i * 9; b.dot(x, 1 - i * 0.6, 2, '#fdf8ea', 0.8); b.poly([[x - 2.6, 7 - i * 0.6], [x, 2 - i * 0.6], [x + 2.6, 7 - i * 0.6]], '#fdf8ea', 0.8); }
  },
  a3s1: (b) => { // one passenger
    b.sky('#1a2148', '#3f4a86', '#a598c4'); b.poly([[-70, 40], [-34, -12], [-18, 10], [10, 34], [18, 46], [-70, 50]], '#55609a', 1); b.poly([[-48, 8], [-34, -12], [-24, 2], [-32, 4], [-38, 0]], '#fbfbff', 0.7); b.dot(42, -30, 8, '#fdf3cf', 0.9); b.line([[-70, -40], [70, -12]], 1.3); b.line([[8, -24], [8, -10]], 1.8);
    b.blob([[-14, -10], [8, -13], [30, -10], [32, 8], [28, 22], [-12, 22], [-16, 8]], '#c4412a', 1.4); b.box(-8, -4, 14, 13, '#ffdf98', 1); b.box(11, -4, 14, 13, '#ffdf98', 1); b.glow(9, 3, 28, '#ffc65c', 0.45); b.dot(-1, 5, 3.4, '#fff0c0', 0.9); b.box(-4.4, -0.6, 7, 2.4, '#2f4a7c', 0.7); b.snow(30, 5);
  },
  a3c: (b) => { // all the umbrellas go home
    b.sky('#141a40', '#2c3a78', '#6a6fae'); b.dot(-14, -14, 21, '#fff3cc', 1); b.glow(-14, -14, 36, '#ffeeb8', 0.35); for (const [x, y, s, a, c] of [[-40, 6, 1, -0.5, '#c4412a'], [-16, -10, 1.15, -0.35, '#e8b84a'], [12, -26, 0.9, -0.2, '#3f7f95'], [28, -4, 1.1, -0.45, '#d9708a'], [48, -28, 0.7, -0.3, '#7a9a4c'], [2, 14, 0.7, -0.4, '#8a5a78']] as const) { b.g.save(); b.g.translate(x, y); b.g.rotate(a); b.g.scale(s, s); b.blob([[-12, 1], [-9, -7], [0, -11], [9, -7], [12, 1], [5, -1], [0, 1], [-5, -1]], c, 1); b.line([[0, -11], [-4.6, -0.6]], 0.6); b.line([[0, -11], [4.6, -0.6]], 0.6); b.line([[0, 0], [0, 11], [2.6, 12.6], [4, 10.6]], 1.1); b.g.restore(); }
    b.hill([[-70, 36], [10, 29], [72, 34]], '#e6eafb'); b.poly([[28, 32], [36, 20], [54, 20], [60, 32]], '#ffd27a', 1); b.glow(44, 26, 18, '#ffc65c', 0.6); b.snow(24, 7);
  },
  a3s2: (b) => { // the street of signs
    b.sky('#171e46', '#3c4684', '#8a7fb0'); for (const [x, w, h, c, r] of [[-46, 30, 34, '#6a4a48', '#3a3a5c'], [-14, 26, 28, '#7a5644', '#443f60'], [22, 26, 30, '#5f4a5a', '#39365a'], [50, 28, 38, '#6d4a3c', '#3d385c']] as const) house(b, x, 28, w, h, c, r); b.poly([[-70, 46], [-24, 28], [30, 28], [70, 46]], '#e4e8fa', 1);
    for (const [x, y, c] of [[-32, -8, '#ff9a4a'], [4, -2, '#ffd86a'], [37, -9, '#f07a9a']] as const) { b.box(x - 4, y - 8, 8, 20, c, 1.1); b.glow(x, y + 2, 17, c, 0.55); for (const k of [-3, 2, 7]) b.line([[x - 2, y + k], [x + 2, y + k]], 1.1); } person(b, 0, 40, 0.75, '#2f4a7c', '#ffe6a8'); b.snow(34, 9);
  },
  a3s3: (b) => { // it used to know everybody
    b.sky('#1d2550', '#46528c', '#9a9cc8'); b.hill([[-70, 26], [0, 22], [72, 28]], '#e6eafb'); b.blob([[-30, 40], [-34, 14], [-28, -2], [0, -8], [28, -2], [34, 14], [30, 40]], '#8f9aa8', 1.4); b.blob([[-24, -4], [-26, -26], [-16, -36], [16, -36], [26, -26], [24, -4], [0, 0]], '#a9b2bc', 1.4); b.line([[0, -36], [0, -44]], 1.6); b.gold(0, -45, 2.4);
    for (const x of [-11, 11]) { b.dot(x, -20, 6.6, '#ffe49a', 1.1); b.glow(x, -20, 15, '#ffd27a', 0.5); b.dot(x, -19, 2.3, '#2b2428', 0); } b.line([[-8, -9], [0, -7], [8, -9]], 1.2); b.blob([[-7, 14], [-9, 7], [-4, 4], [0, 8], [4, 4], [9, 7], [7, 14], [0, 22]], '#d9482e', 1); b.glow(0, 12, 20, '#ff7a4a', 0.4); person(b, -46, 36, 0.8, '#2f4a7c', '#ffe6a8'); b.snow(26, 11);
  },
  a3s4: (b) => { // the market: a tree that says her name
    b.sky('#151b42', '#33407c', '#7f78b0'); b.hill([[-70, 28], [0, 24], [72, 28]], '#e6eafb'); b.fir(0, 34, 66, '#2f6a50'); b.poly([[0, -47], [2.6, -40.6], [9, -40.4], [4, -36.4], [6, -30], [0, -33.8], [-6, -30], [-4, -36.4], [-9, -40.4], [-2.6, -40.6]], '#ffd84a', 0.9); b.glow(0, -38, 22, '#ffe28a', 0.7);
    const r = rand(5); for (let i = 0; i < 15; i++) { const y = -18 + r() * 42, x = (r() - 0.5) * (y + 34) * 0.52; b.dot(x, y, 1.8, ['#ff8a4a', '#ffe08a', '#e8506a', '#8fd0e0'][i % 4], 0.6); } for (const [x, c] of [[-43, '#c4412a'], [43, '#3f7f95']] as const) { b.box(x - 13, 14, 26, 20, '#8a5a3c'); b.box(x - 10, 17, 20, 9, '#ffd98a', 0.8); b.glow(x, 20, 20, '#ffc65c', 0.5); for (let i = 0; i < 4; i++) b.blob([[x - 15 + i * 7.5, 14], [x - 13 + i * 7, 6], [x - 6 + i * 7, 6], [x - 7.5 + i * 7.5, 14], [x - 11 + i * 7.5, 17]], i % 2 ? '#fbf3df' : c, 0.8); } b.snow(24, 13);
  },
  a3d: (b) => { // one very long word on a bridge
    b.sky('#0f1538', '#27336e', '#5d62a4'); for (let i = 0; i < 16; i++) b.dot(-58 + ((i * 43) % 118), -44 + ((i * 17) % 34), 0.8, '#fff4cf', 0); b.poly([[-70, 4], [70, -8], [70, -2], [-70, 11]], '#8a88a8', 1.1); for (let i = 0; i < 6; i++) { const x = -58 + i * 24, y = 9 - (x + 58) * 0.087; b.box(x - 3, y, 6, 48, '#7c7a9c', 1); b.line([[x + 3, y + 14], [x + 6, y + 4], [x + 12, y + 1], [x + 18, y + 3], [x + 21, y + 12]], 1.1); }
    ['#c4412a', '#d98b2c', '#e8c04a', '#6f9a5a', '#3f7f95', '#7a5a96'].forEach((c, i) => { const x = -47 + i * 17.4, y = -9 - (x + 58) * 0.087; b.g.save(); b.g.translate(x, y); b.g.rotate(-0.086); b.box(-7.6, 0, 15.2, 11, c, 1); b.box(-4.8, 2.4, 3.8, 4, '#ffe9a6', 0.6); b.box(1.2, 2.4, 3.8, 4, '#ffe9a6', 0.6); b.dot(-4.4, 12, 1.8, '#2b2428', 0); b.dot(4.4, 12, 1.8, '#2b2428', 0); b.g.restore(); b.glow(x, y + 5, 12, '#ffd27a', 0.35); }); b.glow(-60, -2, 24, '#fff0b0', 0.9); b.blob([[56, -20], [52, -28], [60, -34], [68, -28], [66, -20]], '#eef0fa', 0.9); b.snow(16, 3);
  },
  a4s1: (b) => { // four seasons on one tree
    b.sky('#f3d5cf', '#fbeadd', '#eef3ee'); b.hill([[-70, 30], [0, 25], [72, 30]], '#dfe3da'); b.line([[0, 34], [-2, 14], [2, 0]], 5.4, '#5b4338'); for (const p of [[[0, 14], [-18, -2], [-32, -6]], [[1, 6], [-10, -18], [-14, -28]], [[1, 6], [14, -16], [18, -27]], [[0, 14], [20, 0], [34, -4]]] as const) b.line(p, 3, '#5b4338');
    b.crown(-34, -6, 17, 13, ['#f3c6cd', '#e99aae', '#fbeaee'], 36, 1); b.crown(-13, -27, 17, 13, ['#5f9a5a', '#7fb46a', '#3f7a4a'], 36, 2); b.crown(17, -26, 17, 13, ['#c8502b', '#e08a34', '#a93a22'], 36, 3); b.crown(35, -5, 16, 12, ['#f4f6fb', '#dfe6f4', '#ffffff'], 36, 4); for (const [x, y, c] of [[-40, 14, '#e99aae'], [-28, 22, '#e99aae'], [24, 18, '#c8502b'], [38, 20, '#ffffff'], [14, 12, '#e08a34']] as const) b.dot(x, y, 1.6, c, 0.6);
  },
  a4s2: (b) => { // sentences that make the world
    b.sky('#6f86c8', '#f7b98f', '#ffe2b8'); b.dot(0, 2, 13, '#f0643a', 0.9); b.glow(0, 2, 40, '#ffb070', 0.6); b.blob([[-72, 12], [-40, 6], [-14, 11], [16, 7], [44, 12], [74, 8], [74, 26], [-74, 26]], '#fff3e2', 0.8); b.hill([[-70, 26], [0, 20], [72, 26]], '#e9eaf4');
    for (const [x, y, w, h] of [[-38, 34, 15, 40], [-10, 38, 13, 29], [18, 36, 14, 34], [44, 38, 12, 26]] as const) { b.blob([[x - w / 2, y], [x - w / 2, y - h * 0.8], [x - w * 0.2, y - h], [x + w * 0.3, y - h * 0.97], [x + w / 2, y - h * 0.78], [x + w / 2, y]], '#5f6674'); for (let k = 0; k < 3; k++) b.line([[x - 2, y - h * (0.8 - k * 0.22)], [x + 2.4, y - h * (0.78 - k * 0.22)]], 1.5, '#e9d9a8'); }
  },
  a4d: (b) => { // a table for everybody
    b.sky('#a9b4e6', '#ffd2ae', '#fff0d8'); for (const [y, c] of [[-2, '#f6d9cc'], [8, '#fff0e0']] as const) b.blob([[-74, y + 4], [-46, y - 5], [-20, y + 1], [8, y - 6], [36, y], [60, y - 5], [76, y + 2], [76, y + 24], [-76, y + 24]], c, 0.7); b.hill([[-70, 26], [0, 22], [72, 26]], '#eceaf0'); b.line([[-28, 30], [-26, -24]], 2, '#8a5a3c'); b.blob([[-56, -14], [-42, -28], [-26, -34], [-8, -28], [6, -13], [-26, -17]], '#c4412a', 1.3); b.line([[-26, -34], [-40, -15]], 0.7); b.line([[-26, -34], [-10, -15]], 0.7);
    b.box(-14, 24, 66, 4, '#a8693f'); b.line([[-8, 28], [-8, 38]], 2); b.line([[46, 28], [46, 38]], 2); for (let i = 0; i < 5; i++) { const x = -8 + i * 13; b.box(x, 18, 6, 6, ['#fdf8ea', '#cfe0e0', '#f3c6cd', '#e8c04a', '#fdf8ea'][i], 0.9); b.line([[x + 3, 15], [x + 1, 9], [x + 5, 4], [x + 3, -2]], 0.9, '#b8a8a8'); }
  },
  a4s3: (b) => { // three who sit at one fire
    b.sky('#1c2450', '#4a4a84', '#c98a86'); b.hill([[-70, 24], [0, 20], [72, 24]], '#dfe2f2'); b.glow(0, 22, 46, '#ff9a4a', 0.75); b.poly([[-9, 32], [9, 32], [6, 37], [-6, 37]], '#4a3834'); b.blob([[-7, 31], [-8, 20], [-3, 23], [0, 8], [4, 20], [8, 17], [7, 31]], '#ff8a3a'); b.blob([[-3, 31], [-3, 25], [0, 18], [3, 25], [3, 31]], '#ffe08a', 0);
    b.blob([[-46, 36], [-48, 18], [-38, 8], [-28, 18], [-29, 36]], '#a09c90'); b.crown(-38, 9, 10, 5, ['#7d9a5c', '#94b06c', '#647f48'], 16, 3); b.eyes(-37, 18, 3.4, 1); b.blob([[-11, 6], [-10, -8], [0, -14], [10, -8], [11, 6]], '#7fae9c'); b.dot(0, -17, 5.4, '#8d6a4c'); b.eyes(0, -17, 2, 0.9); b.blob([[28, 36], [28, 20], [38, 14], [48, 20], [48, 36]], '#2f4a7c'); b.dot(38, 9, 8, '#ffdf98'); b.glow(38, 9, 18, '#ffc65c', 0.4); b.eyes(38, 9, 2.8, 0.9);
  },
  a4s4: (b) => { // the tree of words
    b.sky('#141a40', '#2f3870', '#8a78a8'); b.glow(0, -12, 56, '#ffdf98', 0.6); b.hill([[-70, 32], [0, 24], [72, 32]], '#e9ebf8'); b.line([[0, 34], [-1, 12], [1, 0]], 5, '#4a3834'); for (const p of [[[0, 12], [-20, -4], [-36, -8]], [[0, 4], [-10, -22], [-16, -32]], [[0, 4], [12, -20], [18, -32]], [[0, 12], [22, -2], [38, -7]]] as const) b.line(p, 2.6, '#4a3834');
    const r = rand(8), t = ['#ffd86a', '#ff9a5a', '#8fd0c8', '#f3a0b4', '#fff3c4']; for (let i = 0; i < 76; i++) { const a = r() * 6.283, d = Math.sqrt(r()), x = Math.cos(a) * d * 46, y = -16 + Math.sin(a) * d * 25; b.g.fillStyle = t[i % 5]; b.g.beginPath(); b.g.ellipse(x, y, 2.5, 1.5, a, 0, 7); b.g.fill(); } b.snow(30, 6); void mix;
  },
};
