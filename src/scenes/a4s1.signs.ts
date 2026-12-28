/**
 * Everything that is written in the garden: sentences that write and wipe themselves on stone and wood, and the four plates whose halves
 * slide together: 木 + 冬 → 柊. One draw call for all of it.
 */
import type { InkGlyphs, InkStyle } from '../ink';
import { ink } from '../ink/app';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { faceQuat, type Face } from '../kit/arch';
import type { V3 } from '../kit/geo';
import type { Quarter } from './a4s1.data';
import { QUARTERS } from './a4s1.data';
import type { Sign } from './a4s1.model';

type RGB = readonly [number, number, number];
export const GOLD_INK: RGB = [0.95, 0.80, 0.44], PAPER_INK: RGB = [0.97, 0.94, 0.86], SUMI: RGB = [0.10, 0.09, 0.11];
const SMALL = '。、', WIDE = 0.34;                         // a gap between words, as a share of a cell
const width = (c: string): number => (c === ' ' || c === '　' ? WIDE : SMALL.includes(c) ? 0.62 : 1);

export interface BlockOpts { /** most glyphs it will ever hold */ room: number; /** biggest glyph in metres */ max: number; color?: RGB; style?: InkStyle; align?: 'left' | 'center' }
/** One place for writing. Text may have several rows (\n). */
export class Block {
  text = '';
  private readonly first: number;
  private n = 0;
  private run = 0;
  readonly at: V3;
  constructor(private readonly w: Writing, readonly face: Face, private readonly o: BlockOpts) {
    this.at = face.at; this.first = w.g.count; const q = faceQuat(face), c = o.color ?? GOLD_INK;
    for (let i = 0; i < o.room; i++) w.g.add('一', { position: face.at, rotation: q, size: 0.1, opacity: 0, progress: 0, style: o.style ?? 'paint', color: [c[0], c[1], c[2]], wet: 0.4 });
  }
  /** Lays the glyphs out; they are not visible yet. */
  private lay(text: string): void {
    const { face, o, w } = this, rows = text.split('\n').map((r) => [...r]), len = Math.max(...rows.map((r) => r.reduce((s, c) => s + width(c), 0)), 1), size = Math.min(o.max, face.w / len, face.h / (rows.length * 1.12));
    const n = face.normal, u = face.up, x: V3 = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], q = faceQuat(face);
    this.n = 0;
    rows.forEach((row, k) => {
      const L = row.reduce((s, c) => s + width(c), 0) * size; let d = o.align === 'left' ? -face.w / 2 : -L / 2; const y = ((rows.length - 1) / 2 - k) * size * 1.12;
      for (const c of row) {
        const a = width(c) * size; if (c.trim()) { const m = d + size / 2, i = this.first + this.n++; w.g.setChar(i, c); w.g.place(i, [face.at[0] + x[0] * m + u[0] * y, face.at[1] + x[1] * m + u[1] * y, face.at[2] + x[2] * m + u[2] * y], q, size); }
        d += a;
      }
    });
    for (let i = this.n; i < o.room; i++) w.g.setOpacity(this.first + i, 0);
  }
  /** 0 = it is not there yet: nobody has any use for it. Everything it writes meanwhile is there when it comes. */
  there = 1; private last = 0;
  private show(o: number, p: number): void { this.last = o; for (let i = 0; i < this.n; i++) { this.w.g.setOpacity(this.first + i, o * this.there); this.w.g.setProgress(this.first + i, p); } }
  /** It comes, or it is gone again. */
  come(k: number): void { if (k === this.there) return; this.there = k; for (let i = 0; i < this.n; i++) this.w.g.setOpacity(this.first + i, this.last * k); }
  /** Be this at once. */
  set(text: string): void { this.run++; this.text = text; if (!text) { this.show(0, 0); this.n = 0; return; } this.lay(text); this.show(1, 1); }
  /** Wipes itself and writes, stroke by stroke. */
  async write(text: string, seconds?: number, tick?: (i: number) => void): Promise<void> {
    if (text === this.text) return;
    const me = ++this.run, c = this.w.ctx, g = this.w.g, had = this.n; this.text = text;
    if (had) { await c.tween(0.28, (k) => { if (me === this.run) for (let i = 0; i < had; i++) g.setOpacity(this.first + i, (1 - k) * this.there); }, ease.linear); if (me !== this.run) return; }
    if (!text) { this.n = 0; return; }
    this.lay(text); this.show(1, 0.0001);
    let last = -1; const n = this.n, lead = 0.62;
    await c.tween(seconds ?? 0.5 + n * 0.22, (k) => { if (me !== this.run) return; const h = k * (1 + (n - 1) * lead); for (let i = 0; i < n; i++) g.setProgress(this.first + i, Math.max(0.0001, Math.min(1, h - i * lead))); const j = Math.floor(h / lead); if (j !== last && j < n) { last = j; tick?.(j); } }, ease.linear);
    if (me === this.run) this.show(1, 1);
  }
  color(c: RGB): void { for (let i = 0; i < this.o.room; i++) this.w.g.setColor(this.first + i, c[0], c[1], c[2]); }
}
export class Writing {
  readonly g: InkGlyphs;
  constructor(readonly ctx: SceneCtx, capacity: number) { this.g = ink.signs(ctx, capacity); }
  block(face: Face, o: BlockOpts): Block { return new Block(this, face, o); }
}

// ---------------------------------------------------------------- the plates on the trees

export const FUSED: Readonly<Record<Sign, string>> = { 春: '椿', 夏: '榎', 秋: '楸', 冬: '柊' };
/** 木 and one more leaf from her bag that is no season: these are real signs, too. Nobody asks for them; the empty half shows them in gold while she has such a leaf in her hand. */
export const MORE: Readonly<Record<string, string>> = { 木: '林', 林: '森', 人: '休', 花: '椛', 喬: '橋' };
const GOLDEN: RGB = [0.95, 0.62, 0.05], EDGE: RGB = [0.36, 0.17, 0.02];
/** Half a plate: width, height, and how far the halves stand apart while one of them is empty. */
export const HALF = { w: 0.50, h: 0.88, gap: 0.10 } as const;

export class Plates {
  private readonly run = [0, 0, 0, 0];
  private readonly wood: number[] = [];
  private readonly both: number[] = [];
  private readonly gold: number[] = []; /** dark under the gold, or it would be lost on white paper */ private readonly edge: number[] = []; private readonly gilt = ['', '', '', '']; private readonly shine = [0, 0, 0, 0];
  /** `open` = the uniform the halves are drawn with: 1 = apart, 0 = together. */
  constructor(private readonly w: Writing, private readonly at: readonly V3[], private readonly open: { value: Float32Array }) {
    for (const p of at) { this.wood.push(w.g.add('木', { position: p, size: HALF.w * 0.92, style: 'ink', color: [...SUMI] })); this.both.push(w.g.add('柊', { position: p, size: HALF.w * 1.78, style: 'ink', color: [...SUMI], opacity: 0 })); this.edge.push(w.g.add('冬', { position: p, size: HALF.w, style: 'ink', color: [...EDGE], opacity: 0 })); this.gold.push(w.g.add('冬', { position: p, size: HALF.w, style: 'paint', color: [...GOLDEN], opacity: 0 })); }
    this.halves();
  }
  /** Which of the four she can do something with: the others carry no sign, they are bare boards on bare trees. */
  private readonly up = [0, 0, 0, 0]; private readonly ink = [0, 0, 0, 0];
  private say(i: number, o: number): void { this.ink[i] = o; this.w.g.setOpacity(this.wood[i], o * this.up[i]); }
  awake(q: Quarter, k: number): void { const i = QUARTERS.indexOf(q); if (this.up[i] === k) return; this.up[i] = k; this.w.g.setOpacity(this.wood[i], this.ink[i] * k); }
  /** Bare, awake, and nothing gold in it: a place that waits for a leaf. */
  waits(q: Quarter): boolean { const i = QUARTERS.indexOf(q); return this.up[i] > 0.5 && this.ink[i] > 0.5 && this.shine[i] < 0.05; }
  private halves(): void { for (let i = 0; i < 4; i++) { const p = this.at[i]; this.w.g.place(this.wood[i], [p[0] - HALF.w / 2 - HALF.gap * this.open.value[i], p[1], p[2]], undefined, HALF.w * 0.92); const x = p[0] + HALF.w / 2 + HALF.gap * this.open.value[i]; this.w.g.place(this.edge[i], [x + 0.014, p[1] - 0.014, p[2] + 0.004], undefined, HALF.w); this.w.g.place(this.gold[i], [x, p[1], p[2] + 0.008], undefined, HALF.w); } }
  private async slide(i: number, to: number, sec: number): Promise<void> { const o = this.open.value, a = o[i], me = this.run[i]; await this.w.ctx.tween(sec, (k) => { if (me === this.run[i]) { o[i] = a + (to - a) * k; this.halves(); } }, to < a ? ease.in : ease.out); }
  /** What the empty half would be with the leaf she has in her hand: gold, and it breathes. '' = nothing. True when a new sign appears. */
  gild(q: Quarter, w: string, t: number, dt: number): boolean {
    const i = QUARTERS.indexOf(q), g = this.w.g, k = this.shine[i], to = w && w === this.gilt[i] ? 1 : 0; let fresh = false;
    if (k <= 0 && w && w !== this.gilt[i]) { this.gilt[i] = w; for (const n of [this.gold[i], this.edge[i]]) { g.setChar(n, w); g.setProgress(n, 1); } fresh = true; }
    if (k === 0 && to === 0) return fresh;
    const n = to > k ? Math.min(1, k + dt * 4) : Math.max(0, k - dt * 5); this.shine[i] = n; if (n === 0) this.gilt[i] = ''; g.setOpacity(this.gold[i], n * (0.88 + 0.12 * Math.sin(t * 3.2 + i))); g.setOpacity(this.edge[i], n * 0.8); return fresh;
  }
  /** The state of a tree after a reload. */
  set(q: Quarter, s: Sign | ''): void { const i = QUARTERS.indexOf(q), g = this.w.g; this.run[i]++; this.open.value[i] = s ? 0 : 1; if (s) g.setChar(this.both[i], FUSED[s]); this.say(i, s ? 0 : 1); g.setOpacity(this.both[i], s ? 1 : 0); this.halves(); }
  /** Clack: the halves run together and the ink of 木 and 冬 becomes 柊. */
  async dress(q: Quarter, s: Sign): Promise<void> {
    const i = QUARTERS.indexOf(q), me = ++this.run[i], g = this.w.g, c = this.w.ctx, p = this.at[i], S = HALF.w * 1.78;
    g.setOpacity(this.both[i], 0); this.say(i, 0);
    void this.slide(i, 0, 0.30);
    const f = await ink.fuse(c, { parts: ['木', s], result: FUSED[s], place: { position: [p[0], p[1], p[2] + 0.004], size: S, color: [...SUMI] }, seats: [{ x: 0.5 - (HALF.w / 2 + HALF.gap) / S, y: 0.5, size: (HALF.w * 0.92) / S }, { x: 0.5 + (HALF.w / 2 + HALF.gap) / S, y: 0.5, size: (HALF.w * 0.92) / S }], speed: 1.5 });
    if (me === this.run[i]) { g.setChar(this.both[i], FUSED[s]); g.setOpacity(this.both[i], 1); g.setProgress(this.both[i], 1); }
    f.remove();
  }
  /** 木 with something that is no season: it is written for a while, then the halves part again. */
  async show(q: Quarter, w: string, made: string, hold: number): Promise<void> {
    const i = QUARTERS.indexOf(q), me = ++this.run[i], g = this.w.g, c = this.w.ctx, p = this.at[i], S = HALF.w * 1.78;
    this.say(i, 0); void this.slide(i, 0, 0.30);
    const f = await ink.fuse(c, { parts: ['木', w], result: made, place: { position: [p[0], p[1], p[2] + 0.004], size: S, color: [...SUMI] }, seats: [{ x: 0.5 - (HALF.w / 2 + HALF.gap) / S, y: 0.5, size: (HALF.w * 0.92) / S }, { x: 0.5 + (HALF.w / 2 + HALF.gap) / S, y: 0.5, size: (HALF.w * 0.92) / S }], speed: 1.4 });
    if (me === this.run[i]) { await c.wait(hold); if (me === this.run[i]) void this.bare(q); }
    f.remove();
  }
  /** The halves let go of each other. */
  async bare(q: Quarter): Promise<void> {
    const i = QUARTERS.indexOf(q), me = ++this.run[i], g = this.w.g;
    void this.slide(i, 1, 0.34);
    await this.w.ctx.tween(0.3, (k) => { if (me === this.run[i]) { g.setOpacity(this.both[i], 1 - k); this.say(i, k); } }, ease.linear);
  }
}
