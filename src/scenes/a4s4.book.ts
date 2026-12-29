/**
 * Her notebook, lying open in the snow. It turns back its own pages, and under four small pictures it corrects itself: "Tegami" was never a name.
 * The pictures are the prints she has kept on her way (src/ui/snaps.ts); where there is none, a small drawing in ink stands in.
 *
 *   const b = new OldBook(ctx); await b.paint(); b.put([x, y, z]); await b.back();
 */
import { keep } from '../core/keep';
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Vector4, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { str, type StrId } from '../game/strings';
import { CH_ALWAYS, rng, type V3 } from '../kit/geo';
import { snaps } from '../ui/snaps';

const W = 0.30, H = 0.40, TW = 480, TH = 640, COLS = 5;
interface Page { snap: string; a: StrId; b: StrId; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void }
type P = readonly [number, number];

// ───────────────────────────────────────── a few strokes of ink, for a small picture
const INK = '#2a242b';
function line(c: CanvasRenderingContext2D, pts: readonly P[], w: number, color = INK, a = 1): void {
  const n = pts.length - 1, at = (t: number): P => { const f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, p = pts[Math.max(0, i - 1)], q = pts[i], r = pts[i + 1], s = pts[Math.min(n, i + 2)], m = (k: 0 | 1): number => 0.5 * (2 * q[k] + (r[k] - p[k]) * u + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * u * u + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * u * u * u); return [m(0), m(1)]; };
  let L = 0; for (let i = 1; i <= n; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const N = Math.max(8, Math.round(L / 1.2)); c.fillStyle = color; c.globalAlpha = a;
  for (let i = 0; i <= N; i++) { const t = i / N, p = at(t), r = w * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (0.92 + 0.12 * Math.sin(i * 0.31)); c.beginPath(); c.arc(p[0], p[1], Math.max(0.4, r), 0, 7); c.fill(); } c.globalAlpha = 1;
}
function wash(c: CanvasRenderingContext2D, pts: readonly P[], color: string, a = 0.7): void { c.fillStyle = color; c.globalAlpha = a; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.globalAlpha = 1; }
const fox = (c: CanvasRenderingContext2D, x: number, y: number, k: number): void => { wash(c, [[x - 9 * k, y], [x - 7 * k, y - 16 * k], [x - 2 * k, y - 22 * k], [x - 3 * k, y - 36 * k], [x + 2 * k, y - 27 * k], [x + 6 * k, y - 36 * k], [x + 7 * k, y - 22 * k], [x + 14 * k, y - 16 * k], [x + 6 * k, y - 12 * k], [x + 7 * k, y]], '#fffdf6', 1); line(c, [[x - 9 * k, y], [x - 7 * k, y - 16 * k], [x - 2 * k, y - 22 * k], [x - 3 * k, y - 36 * k], [x + 2 * k, y - 27 * k], [x + 6 * k, y - 36 * k], [x + 7 * k, y - 22 * k], [x + 14 * k, y - 16 * k], [x + 6 * k, y - 12 * k], [x + 7 * k, y]], 1.1 * k); line(c, [[x + 4 * k, y - 21 * k], [x + 4.6 * k, y - 20.4 * k]], 1.6 * k); };
const PAGES: readonly Page[] = [
  { snap: 'a3s4', a: 'pic.chika.a', b: 'pic.chika.b', draw: (c, w, h) => { wash(c, [[0, 0], [w, 0], [w, h], [0, h]], '#39456f', 0.85); wash(c, [[w * 0.30, h * 0.10], [w * 0.72, h * 0.10], [w * 0.72, h * 0.92], [w * 0.30, h * 0.92]], '#f2b257', 0.9); line(c, [[w * 0.30, h * 0.92], [w * 0.30, h * 0.10], [w * 0.72, h * 0.10], [w * 0.72, h * 0.92]], 4); line(c, [[w * 0.51, h * 0.10], [w * 0.51, h * 0.92]], 2.4); wash(c, [[w * 0.76, h * 0.94], [w * 0.77, h * 0.55], [w * 0.88, h * 0.55], [w * 0.90, h * 0.94]], '#26407c', 1); c.fillStyle = '#ffe7a6'; c.beginPath(); c.arc(w * 0.825, h * 0.43, h * 0.105, 0, 7); c.fill(); line(c, [[w * 0.76, h * 0.34], [w * 0.825, h * 0.29], [w * 0.89, h * 0.34]], 6); line(c, [[w * 0.77, h * 0.62], [w * 0.68, h * 0.52]], 4.5); fox(c, w * 0.17, h * 0.93, 2.3); } },
  { snap: 'a2f.moon a2s3', a: 'pic.moon.a', b: 'pic.moon.b', draw: (c, w, h) => { wash(c, [[0, 0], [w, 0], [w, h], [0, h]], '#6377a6', 0.8); c.fillStyle = '#fff7dc'; c.beginPath(); c.arc(w * 0.63, h * 0.32, h * 0.19, 0, 7); c.fill(); for (let i = 0; i < 6; i++) line(c, [[w * (0.50 - 0.02 * i), h * (0.70 + i * 0.048)], [w * 0.62, h * (0.695 + i * 0.048)], [w * (0.76 + 0.02 * i), h * (0.70 + i * 0.048)]], 2.4, '#fff3cf', 0.8); wash(c, [[w * 0.12, h * 0.98], [w * 0.16, h * 0.62], [w * 0.24, h * 0.50], [w * 0.33, h * 0.62], [w * 0.37, h * 0.98]], '#c9a457', 1); line(c, [[w * 0.10, h * 0.55], [w * 0.24, h * 0.42], [w * 0.38, h * 0.55]], 5); for (let i = 0; i < 6; i++) line(c, [[w * (0.15 + i * 0.035), h * 0.66], [w * (0.13 + i * 0.044), h * 0.95]], 1.5); wash(c, [[w * 0.40, h * 0.98], [w * 0.38, h * 0.80], [w * 0.44, h * 0.70], [w * 0.51, h * 0.80], [w * 0.50, h * 0.98]], '#5f8a5d', 1); line(c, [[w * 0.39, h * 0.96], [w * 0.385, h * 0.80], [w * 0.44, h * 0.70], [w * 0.505, h * 0.80], [w * 0.50, h * 0.96]], 3); } },
  { snap: 'a2s2', a: 'pic.frogs.a', b: 'pic.frogs.b', draw: (c, w, h) => { wash(c, [[0, 0], [w, 0], [w, h], [0, h]], '#a9c2c6', 0.75); const r = rng(5); for (let i = 0; i < 44; i++) { const x = r() * w, y = r() * h * 0.9; line(c, [[x, y], [x - 5, y + 20 + r() * 14]], 1.1, '#5d7a8c', 0.7); } wash(c, [[0, h], [0, h * 0.80], [w, h * 0.74], [w, h]], '#7f8f74', 0.9); line(c, [[0, h * 0.80], [w * 0.5, h * 0.765], [w, h * 0.74]], 4); for (const [x, k] of [[0.30, 1], [0.52, 1.15], [0.75, 0.95]] as const) { const X = w * x, Y = h * (0.80 - 0.06 * x), R = 30 * k; wash(c, Array.from({ length: 24 }, (_, i): P => { const a = (i / 24) * 6.283; return [X + Math.cos(a) * R * 1.15, Y - R * 0.8 + Math.sin(a) * R * 0.86]; }), '#79a85a', 1); line(c, Array.from({ length: 15 }, (_, i): P => { const a = Math.PI * (0.95 + (i / 14) * 1.10); return [X + Math.cos(a) * R * 1.15, Y - R * 0.8 + Math.sin(a) * R * 0.86]; }), 3); for (const s of [-1, 1]) { c.fillStyle = '#fffdf2'; c.beginPath(); c.arc(X + s * R * 0.55, Y - R * 1.62, R * 0.27, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(X + s * R * 0.55 - 2, Y - R * 1.60, R * 0.12, 0, 7); c.fill(); } line(c, [[X - R * 0.7, Y - R * 0.85], [X, Y - R * 0.70], [X + R * 0.7, Y - R * 0.85]], 2.4); } fox(c, w * 0.09, h * 0.80, 1.9); } },
  { snap: 'a2s1', a: 'pic.nagi.a', b: 'pic.nagi.b', draw: (c, w, h) => { wash(c, [[0, 0], [w, 0], [w, h], [0, h]], '#e6c9a2', 0.7); wash(c, [[0, h * 0.62], [w, h * 0.60], [w, h], [0, h]], '#6f9fae', 0.8); for (let i = 0; i < 7; i++) line(c, [[w * (0.06 + 0.11 * i), h * (0.90 + 0.02 * (i % 3))], [w * (0.13 + 0.11 * i), h * (0.885 + 0.02 * (i % 3))]], 2, '#e9f2ee'); wash(c, [[w * 0.12, h * 0.68], [w * 0.88, h * 0.68], [w * 0.76, h * 0.84], [w * 0.22, h * 0.84]], '#8a5b3b', 1); line(c, [[w * 0.10, h * 0.66], [w * 0.22, h * 0.84], [w * 0.76, h * 0.84], [w * 0.90, h * 0.65]], 5); wash(c, [[w * 0.52, h * 0.69], [w * 0.56, h * 0.38], [w * 0.64, h * 0.27], [w * 0.73, h * 0.38], [w * 0.77, h * 0.69]], '#cda654', 1); for (let i = 0; i < 6; i++) line(c, [[w * (0.565 + i * 0.033), h * 0.42], [w * (0.54 + i * 0.043), h * 0.67]], 1.6); line(c, [[w * 0.50, h * 0.32], [w * 0.64, h * 0.18], [w * 0.79, h * 0.32]], 6); line(c, [[w * 0.83, h * 0.06], [w * 0.79, h * 0.90]], 3.4); fox(c, w * 0.31, h * 0.69, 2.2); } },
  { snap: '', a: 'pro.5' as StrId, b: 'pro.5' as StrId, draw: (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#101a3c'); g.addColorStop(0.55, '#24386c'); g.addColorStop(1, '#6f86ba'); c.fillStyle = g; c.fillRect(0, 0, w, h); wash(c, [[0, h * 0.60], [w * 0.4, h * 0.54], [w, h * 0.62], [w, h], [0, h]], '#93a9d8', 1); wash(c, [[w * 0.62, h * 0.60], [w * 0.78, h * 0.72], [w * 0.60, h], [w * 0.20, h], [w * 0.52, h * 0.74]], '#6b82b8', 0.8); for (let i = 0; i < 5; i++) { const x = w * (0.06 + i * 0.055), y = h * (0.62 - 0.01 * i); wash(c, [[x - 12, y], [x, y - 74 + i * 9], [x + 12, y]], '#16224a', 1); } const r = rng(3); for (let i = 0; i < 60; i++) { c.fillStyle = '#eef3ff'; c.globalAlpha = 0.5 + 0.5 * r(); c.beginPath(); c.arc(r() * w, r() * h, 1 + 1.6 * r(), 0, 7); c.fill(); } c.globalAlpha = 1; } },
];

const HEAD = 'uniform vec2 uTurn;\n' + /* glsl */ `uniform sampler2D tBook; uniform vec4 uTile, uPen; vec3 leafAt(float n, float row, vec2 p) { vec2 q = vec2((n + clamp(p.x, .004, .996)) / ${COLS}., (row + clamp(1. - p.y, .004, .996)) * .5); return texture(tBook, vec2(q.x, 1. - q.y)).rgb; }`;
/** uTile: x = page on this side, y = page on the other side (-1: only lines of her handwriting). uPen: x = the old words are struck out, y = the new ones are written, 0..1 */
const SURFACE = /* glsl */ `if (kind == 4) { vec2 p = uv; float n = gl_FrontFacing ? uTile.x : uTile.y; if (!gl_FrontFacing) p.x = 1. - p.x; vec3 c = n < -.5 ? leafAt(4., 1., p) : leafAt(n, 0., p); if (n > -.5) { float k = p.y > .235 ? step(p.x, uPen.x * 1.1) : step(p.x, uPen.y * 1.1); c = mix(c, leafAt(n, 1., p), k); } C = c; } vec3 page_ = C;`;

/** The book lies in the light of the fire, warm and easy to read, whatever the night does; no snow settles on it (page_ = its colour before the look lays snow on what faces up). */
const FIRELIT = /* glsl */ `{ vec3 lit = page_ * vec3(1.04, .97, .86) * (.80 + .20 * max(dot(N, normalize(vec3(-.35, .80, -.45))), 0.)) * (.90 + .10 * ao); float iz = 24. / dep, sl = max(abs(dFdx(iz)), abs(dFdy(iz))) / iz; oA = vec4(lit, tone * .7); oB = vec4(iz, vAux.x, floodAt(W, vRev, vRevX.x), floor(sat(line * .5) * 31. + .5) + min(sl * 12., .96)); return; }`;

export class OldBook {
  private readonly tex: CanvasTexture; private readonly canvas: HTMLCanvasElement; private readonly tile = new Vector4(0, -1, 0, 0); private readonly pen = new Vector4(0, 0, 0, 0); private readonly tile2 = new Vector4(1, -1, 0, 0); private readonly none = new Vector4(0, 0, 0, 0);
  private readonly cover: Mesh; private readonly right: Mesh; private readonly left: Mesh; private readonly leaf: Mesh; private readonly turn = { value: new Vector4(1, 0, 0, 0) };
  constructor(readonly ctx: SceneCtx) {
    const c = (this.canvas = document.createElement('canvas')); c.width = TW * COLS; c.height = TH * 2; this.tex = new CanvasTexture(c); this.tex.colorSpace = SRGBColorSpace; this.tex.minFilter = LinearMipmapLinearFilter; this.tex.magFilter = LinearFilter; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; ctx.own(this.tex);
    const book = { value: this.tex }, mat = (tile: Vector4, pen: Vector4, vert = '') => ctx.own(worldMaterial({ double: true, uniforms: { tBook: book, uTile: { value: tile }, uPen: { value: pen }, uTurn: this.turn }, head: HEAD, surface: SURFACE, frag: FIRELIT, ...(vert ? { vert } : {}) }));
    const g = ctx.geo(111), on = { word: CH_ALWAYS } as const; for (const s of [-1, 1]) { g.box(W + 0.012, 0.010, H + 0.018, { bevel: 0.003, color: '#7c3f33', kind: 'cloth', ...on }).move(s * (W / 2 + 0.004), 0, 0); g.box(W - 0.004, 0.022, H - 0.004, { bevel: 0.003, color: '#eadfc4', kind: 'paper', line: 'thin', ...on }).move(s * W / 2, 0.008, 0); } this.cover = ctx.prop(g, { material: ctx.own(worldMaterial({ surface: 'vec3 page_ = C;', frag: FIRELIT })) });
    const page = (id: number, s: 1 | -1): Mesh => { const q = ctx.geo(id); q.sheet(10, 2, (u, v) => { const x = s * u * W; return [x, 0.031 + 0.012 * Math.sin(Math.pow(u, 0.6) * Math.PI) , (v - 0.5) * -H]; }, { color: '#f4ead2', kind: 'paper', line: 'thin', ...on }); if (s < 0) { for (let i = 0; i < q.nv; i++) q.uvs[i * 2] = 1 - q.uvs[i * 2]; } return ctx.prop(q, { material: mat(s > 0 ? this.tile : new Vector4(-1, -1, 0, 0), s > 0 ? this.pen : this.none), shadow: false }); };
    this.right = page(112, 1); this.left = page(113, -1);
    const l = ctx.geo(114); l.sheet(16, 2, (u, v) => [u * W, 0, (v - 0.5) * -H], { color: '#f4ead2', kind: 'paper', line: 'thin', ...on });
    // uTurn.x: 0 lies on the right, 1 on the left. The leaf bends on its way
    this.leaf = ctx.prop(l, { shadow: false, material: mat(this.tile2, this.none, `{ float u = position.x / ${W.toFixed(3)}, a = uTurn.x * 3.14159, b = sin(a) * .95, th = a + b * (u - .35) * (uTurn.y); vec3 l = vec3(cos(th) * position.x, .036 + sin(th) * position.x + .012 * sin(pow(u, .6) * 3.14159) * (1. - abs(sin(a))), position.z); wp = (modelMatrix * vec4(l, 1.)).xyz; n = normalize(vec3(-sin(th), cos(th), 0.)); }`) }); this.show = false;
  }
  set show(on: boolean) { for (const m of [this.cover, this.right, this.left, this.leaf]) m.visible = on; if (on) this.leaf.visible = false; }
  put(at: V3): void { for (const m of [this.cover, this.right, this.left, this.leaf]) { m.position.set(...at); m.rotation.y = 0.05; } this.show = true; this.tile.x = 0; this.pen.set(0, 0, 0, 0); }
  /** The pages, before the scene opens. */
  async paint(breathe?: () => Promise<void> | void): Promise<void> {
    const c = this.canvas.getContext('2d', { willReadFrequently: true })!, hand = "'Klee','Fell',Georgia,serif", r = rng(17); try { await Promise.race([document.fonts.load(`600 30px ${hand}`), new Promise((f) => { requestAnimationFrame(() => f(0)); })]); } catch { /* the plain one */ }
    const pics = await Promise.all(PAGES.map(async (p) => { const src = p.snap.split(' ').map((id) => (id ? snaps.get(id) : '')).find(Boolean); if (!src) return null; try { const i = new Image(); i.src = src; await i.decode(); return i; } catch { return null; } }));
    PAGES.forEach((p, n) => { for (const after of [0, 1]) {
      const x = n * TW, y = after * TH; c.save(); c.beginPath(); c.rect(x, y, TW, TH); c.clip(); c.translate(x, y); c.fillStyle = '#f7eed9'; c.fillRect(0, 0, TW, TH); for (let i = 0; i < 240; i++) { c.fillStyle = r() < 0.5 ? '#e9dcbd' : '#fffaf0'; c.globalAlpha = 0.25; c.fillRect(r() * TW, r() * TH, 2 + r() * 9, 1); } c.globalAlpha = 1;
      if (n === 4 && after) { // the other pages: signs and small notes in pencil
        for (let row = 0; row < 7; row++) { line(c, [[52, 86 + row * 74], [150 + r() * 60, 84 + row * 74]], 1.6, '#8b8079', 0.7); for (let k = 0; k < 3; k++) line(c, [[230 + k * 66, 70 + row * 74 + r() * 8], [250 + k * 66 + r() * 12, 98 + row * 74]], 3.2, '#4a434a', 0.75); } c.restore(); continue; }
      const px = 34, py = 44, pw = TW - 68, ph = 318; c.save(); c.translate(px + pw / 2, py + ph / 2); c.rotate([-0.014, 0.012, -0.010, 0.013, 0][n]); c.translate(-pw / 2, -ph / 2); c.shadowColor = 'rgba(60,40,20,.35)'; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillStyle = '#fffdf6'; c.fillRect(-9, -9, pw + 18, ph + 18); c.shadowColor = 'transparent'; c.beginPath(); c.rect(0, 0, pw, ph); c.clip();
      const im = pics[n]; if (im) { const k = Math.max(pw / im.width, ph / im.height); c.drawImage(im, (pw - im.width * k) / 2, (ph - im.height * k) / 2, im.width * k, im.height * k); } else p.draw(c, pw, ph); c.restore();
      if (n < 4) {
        const wrap = (t: string, w: number): string[] => { const out: string[] = []; let l = ''; for (const q of t.split(' ')) { const s = l ? `${l} ${q}` : q; if (c.measureText(s).width > w && l) { out.push(l); l = q; } else l = s; } out.push(l); return out; };
        c.font = `600 28px ${hand}`; c.fillStyle = '#5d5458'; const old = wrap(str(p.a), TW - 84), y0 = 412; old.forEach((l, i) => c.fillText(l, 42, y0 + i * 35));
        if (after) { old.forEach((l, i) => { const w = c.measureText(l).width, yy = y0 - 9 + i * 35; line(c, [[36, yy + 3], [42 + w * 0.3, yy - 2], [42 + w * 0.7, yy + 2], [48 + w, yy - 3]], 2.6, '#a8322a'); }); c.font = `600 33px ${hand}`; c.fillStyle = '#211c22'; wrap(str(p.b), TW - 84).forEach((l, i) => c.fillText(l, 42, 530 + i * 42)); }
      }
      c.restore();
    } }); await breathe?.(); keep(this.canvas); this.tex.needsUpdate = true;
  }
  /** Turns back, page by page, and strikes out what was wrong. Every page stays long enough to be read (this is what the whole climb was for); a click (next) takes her on to the one before it. */
  async back(next: () => Promise<void> = () => new Promise(() => { /* nobody is in a hurry */ })): Promise<void> {
    const { ctx, pen, tile, tile2, leaf, turn } = this, T = [2.7, 2.4, 2.4, 2.6]; let now = -1; await ctx.wait(0.4);
    for (let n = 0; n < 4; n++) {
      now = n; audio.sfx('pen', { gain: 0.8, pitch: n }); void ctx.tween(0.42, (k) => { if (now === n) pen.x = k; }); ctx.after(0.46, () => { if (now === n) void ctx.tween(0.55, (k) => { if (now === n) pen.y = k; }); });
      await Promise.race([ctx.wait(T[n]), next()]); now = -1;
      audio.sfx('page', { gain: 0.7, pitch: n }); tile2.x = n + 1; turn.value.set(1, 1, 0, 0); leaf.visible = true; await ctx.tween(0.45, (k) => { turn.value.x = 1 - k; turn.value.y = Math.sin(k * Math.PI) * 0.9; }, ease.inOut); tile.x = n + 1; pen.set(0, 0, 0, 0); leaf.visible = false;
    }
    await ctx.wait(0.35);
  }
}
