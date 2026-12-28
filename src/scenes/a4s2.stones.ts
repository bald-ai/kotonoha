/**
 * IV-2, the stones that are believed. Dark monoliths, the sentence cut from top to bottom and filled with gold; the loose words sit in recesses as pale
 * tiles (long = how, a flag = where, round = thing). A word that is taken out leaves a dark hole and lands in her tray.
 *
 *   const st = new StoneSet(ctx, lamp); st.model(g, ch) in build(); st.show(state) writes what the state says; st.pop(slot, k) moves a tile by hand
 */
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { INK, PIGMENT as P } from '../core/look-palette';
import { TAU, hash3, mix, type V2, type V3 } from '../kit/geo';
import { GROUP, L, type LGeo, type Lamp } from './a4s2.light';
import { line, moonOnTop, sunStone, type Part, type Slot, type State, type Stone } from './a4s2.model';
import { STONES, type StoneId } from './a4s2.plan';

export const GOLD: V3 = [0.95, 0.78, 0.38], TILE_INK: V3 = [0.10, 0.085, 0.11];
/** The two stones by the river say the same. */
export const FACES: Readonly<Record<Stone, readonly StoneId[]>> = { A: ['A'], B: ['B'], C: ['C1', 'C2'], W: ['W'], M: ['M'], L: ['L'], T: ['T'] };
const GROUP_OF: Readonly<Record<StoneId, number>> = { A: GROUP.west, C1: GROUP.west, C2: GROUP.east, B: GROUP.east, L: GROUP.east, W: GROUP.east, M: GROUP.M, T: GROUP.T };
/** Index of each tile in uTile. */
export const TILE: Readonly<Record<string, number>> = { A: 0, C1: 1, C2: 2, B: 3, W: 4, M: 5, N: 6, L: 7, T: 8, roll0: 9, roll1: 10 };
const D: Readonly<Record<StoneId, number>> = { A: 0.15, B: 0.15, C1: 0.13, C2: 0.13, L: 0.46, M: 0.42, W: 0.44, T: 0.44 };

interface Cell { part: number; /** middle of the first and last sign */ y: number; n: number; tile: number; x: number }
/** Long sentences stand in two columns, the first one on the right, as on every old stone: the word that begins the second one, and how far apart they are. */
const SECOND = 4, COLUMN: Readonly<Partial<Record<Stone, readonly [number, number]>>> = { L: [0.40, -0.40], T: [0.52, -0.04] };
/** The hour stands in a third column on the last stone. */
const HOUR = { x: -0.56, c: 0.24 };
/** Where every word stands on its stone, from top to bottom. The parts are the same in every state, only recesses change. */
function layout(st: Stone, id: StoneId, s: State): { cells: Cell[]; top: number } {
  const { h, c } = STONES[id], parts = line(s, st), cells: Cell[] = [], col = COLUMN[st]; let y = 0, total = 0;
  parts.forEach((p, i) => {
    const slot = p.kind !== 'cut', n = p.shape === 'how' ? 3 : slot ? 1 : [...p.text].length, two = !!col && i >= SECOND; if (two && i === SECOND) y = 0;
    else if (i) { if (slot || parts[i - 1].kind !== 'cut') y += 0.20; if (!slot && parts[i - 1].kind === 'cut') y += 0.10; }
    const tile = p.kind === 'slot' ? TILE[p.slot === 'C' ? id : p.slot!] : p.kind === 'roll' ? (i === 0 ? TILE.roll0 : TILE.roll1) : -1;
    cells.push({ part: i, y: y + 0.5, n, tile, x: col ? col[two ? 1 : 0] : 0 }); y += n; total = Math.max(total, y);
  });
  const top = h * 0.5 + (total * c) / 2 + h * (col ? 0.03 : 0.015);
  for (const q of cells) q.y = top - q.y * c;
  return { cells, top };
}
const SHAPE = (kind: string, c: number, n: number): V2[] => {
  const w = c * 0.62, h = (c * n) / 2 + c * 0.10;
  if (kind === 'how') return [[-w * 0.62, -h], [w * 0.62, -h], [w * 0.98, -h + w * 0.42], [w, h - w * 0.42], [w * 0.62, h], [-w * 0.62, h], [-w, h - w * 0.42], [-w * 0.98, -h + w * 0.42]];
  if (kind === 'where') return [[-w * 0.94, h], [-w * 0.98, -h * 0.55], [0, -h * 1.16], [w * 0.98, -h * 0.55], [w * 0.94, h], [0, h * 0.86]];
  return Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return [Math.cos(a) * w * 1.02, Math.sin(a) * w * 1.02] as const; });
};
/** An outline as short strokes: `on` metres drawn, `off` metres left out, evenly round. */
function dashes(p: readonly V2[], on: number, off: number): [number, number, number, number][] {
  const l = p.map((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), all = l.reduce((a, b) => a + b, 0), n = Math.max(4, Math.round(all / (on + off))), step = all / n, out: [number, number, number, number][] = [];
  const at = (d: number): V2 => { let i = 0; d %= all; while (d > l[i]) { d -= l[i]; i = (i + 1) % p.length; } const a = p[i], b = p[(i + 1) % p.length], k = d / l[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  for (let k = 0; k < n; k++) { const a = at(k * step), b = at(k * step + step * (on / (on + off))); out.push([a[0], a[1], b[0], b[1]]); }
  return out;
}
/** Outlines of the monoliths, half widths over the height: no two alike. */
const OUT: Readonly<Record<StoneId, readonly V2[]>> = {
  A: [[-0.56, -0.12], [0.54, -0.12], [0.55, 0.3], [0.5, 0.72], [0.36, 0.95], [0.04, 1.01], [-0.32, 0.97], [-0.5, 0.78], [-0.54, 0.35]],
  B: [[-0.54, -0.12], [0.56, -0.12], [0.53, 0.35], [0.46, 0.76], [0.22, 0.97], [-0.10, 1.02], [-0.40, 0.88], [-0.52, 0.5]],
  C1: [[-0.52, -0.12], [0.52, -0.12], [0.50, 0.9], [0.40, 1.0], [-0.42, 0.985], [-0.51, 0.88]],
  C2: [[-0.52, -0.12], [0.52, -0.12], [0.51, 0.88], [0.42, 0.985], [-0.40, 1.0], [-0.50, 0.9]],
  L: [[-0.55, -0.08], [0.56, -0.08], [0.54, 0.4], [0.49, 0.84], [0.28, 0.985], [-0.08, 1.0], [-0.40, 0.96], [-0.52, 0.78], [-0.55, 0.3]],
  M: [[-0.55, -0.12], [0.55, -0.12], [0.50, 0.42], [0.44, 0.80], [0.20, 0.99], [0.02, 1.03], [-0.20, 0.97], [-0.45, 0.76], [-0.52, 0.34]],
  W: [[-0.50, -0.12], [0.52, -0.12], [0.57, 0.28], [0.54, 0.68], [0.36, 0.94], [0.02, 1.01], [-0.36, 0.95], [-0.55, 0.66], [-0.56, 0.24]],
  T: [[-0.54, -0.2], [0.54, -0.2], [0.51, 0.4], [0.46, 0.86], [0.30, 0.985], [-0.04, 1.01], [-0.38, 0.95], [-0.49, 0.80], [-0.53, 0.3]],
};

export class StoneSet {
  private readonly glyphs: InkGlyphs;
  /** first glyph of each cell, per face */
  private readonly at = new Map<StoneId, { cells: Cell[]; first: number[]; z: number; c: number }>();
  private readonly hour: number[] = [];
  private seen = '';
  /** 0..1 per stone, how far the haze lets her read it */
  readonly clear = new Map<StoneId, number>();
  constructor(private readonly ctx: SceneCtx, private readonly lamp: Lamp, private readonly s0: State) { this.glyphs = ink.signs(ctx, 72); this.glyphs.mesh.matrixWorldAutoUpdate = true; }

  model(g: LGeo, ch: { stone: number }): void {
    for (const st of Object.keys(FACES) as Stone[]) for (const id of FACES[st]) {
      const { at, h, w, c } = STONES[id], d = D[id], grp = GROUP_OF[id], big = h > 1, { cells } = layout(st, id, this.s0), parts = line(this.s0, st), seed = id.charCodeAt(0) + id.length * 7, z1 = at[1] + d / 2;
      g.on(grp, () => {
        const out = OUT[id].map(([x, y], i) => [(x + (y > 0 ? (hash3(i, seed, 1) - 0.5) * 0.05 : 0)) * w, y * h] as const), face = out.map(([x, y]) => [x * 0.86, h * 0.5 + (y - h * 0.5) * (y < 0 ? 0.80 : 0.92)] as const);
        g.group(() => {
          g.plate(out, d, { bevel: d * 0.22, color: '#565c66', kind: 'stone', crease: 30 }).tint((_x, y) => mix(mix('#565c66', '#6b7079', 0.5 + 0.5 * Math.sin(y * (9 / h))), P.moss, big ? 0 : 0.5 * Math.max(0, 1 - y / (h * 0.22)))).shade(0.55, 1);
          g.plate(face, 0.02 * (big ? 1.6 : 0.6), { bevel: 0.006, color: '#23262d', kind: 'matte' }).move(0, 0, d / 2 + 0.004);
        }, { word: ch.stone, line: 'bold' }).move(at[0], 0, at[1]);
        // chips and small stones round the foot
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + seed, s = w * (0.10 + 0.13 * hash3(i, seed, 5)); g.ico(s, 1, { color: '#6a7079', kind: 'stone', word: ch.stone, line: 'thin' }).noise(s * 0.3, 0.6 / s, i).scale(1.2, 0.7, 1).move(at[0] + Math.sin(a) * w * 0.62, s * 0.2, at[1] + Math.cos(a) * Math.max(d * 1.2, w * 0.36)); }
      });
      // recesses and tiles
      cells.forEach((q) => {
        if (q.tile < 0) return; const p = parts[q.part], mid = q.y - ((q.n - 1) / 2) * c, x = at[0] + q.x, z = z1 + 0.02 * (big ? 1.6 : 0.6), th = c * 0.10, shape = p.shape!;
        g.on(grp, () => { g.plate(SHAPE(shape, c * 1.16, q.n), 0.004, { color: '#0d0e12', kind: 'matte', word: ch.stone, line: 'normal' }).move(x, mid, z + 0.004); });
        const t = g.plate(SHAPE(shape, c, q.n), th, { bevel: th * 0.35, color: '#f3e7c6', kind: 'paper', word: 63, line: 'normal' }).move(x, mid, z + th * 0.5 + 0.006); g.tag(t, grp, { tile: q.tile, at: [x, mid, z + 0.004] });
        // an empty recess is a place that waits for a word, and looks like every other one in the game: dashes of gold round it
        const v0 = g.nv, way = dashes(SHAPE(shape, c * 1.03, q.n), c * 0.20, c * 0.13); for (const [ax, ay, bx, by] of way) g.rod([x + ax, mid + ay, z + th * 0.35], [x + bx, mid + by, z + th * 0.35], c * 0.034, { sides: 4, kind: 'gold', color: '#e8b64c', word: 63, id: 0 }); g.tag({ v0, v1: g.nv }, grp, { tile: q.tile, hole: true, at: [x, mid, z + 0.004] });
      });
      // letters
      const first: number[] = [], z = z1 + 0.02 * (big ? 1.6 : 0.6) + c * 0.07;
      for (const q of cells) { first.push(this.glyphs.count); for (let i = 0; i < q.n; i++) this.glyphs.add('一', { position: [at[0], 0, 0], size: c * 0.94, style: 'paint', color: q.tile < 0 ? [GOLD[0], GOLD[1], GOLD[2]] : [TILE_INK[0], TILE_INK[1], TILE_INK[2]], opacity: 0, wet: 0.2 }); }
      this.at.set(id, { cells, first, z, c }); this.clear.set(id, 1);
    }
    // the second line of the last stone: 今は 夜です。
    for (const ch2 of '今は夜です') this.hour.push(this.glyphs.add(ch2, { position: [0, -90, 0], size: HOUR.c, style: 'paint', color: [GOLD[0], GOLD[1], GOLD[2]], opacity: 1 }));
    for (const x of '石人川水山木月日の上中下にがあるは小さい大きい低い高い今夜朝です') ink.atlas.slot(x);
  }
  /** Writes what the state says. Call it as often as you like, it only touches what changed. */
  show(s: State): void {
    const key = `${s.A}|${s.B}|${s.C}|${s.W}|${s.M}|${s.N}|${s.L}|${s.T}|${s.order}`, first = !this.seen;
    if (key !== this.seen) { this.seen = key; for (const st of Object.keys(FACES) as Stone[]) for (const id of FACES[st]) this.write(id, line(s, st)); this.moved(); }
    this.dim(s, !first); // (after the writing: there is nothing to dim before)
  }
  /** No moon in the sky: what is written on the summit can hardly be seen. (It stood there bright and clear, the stone did not open, and nobody said why: Anna, 25 December.) */
  private dim(s: State, live: boolean): void {
    const to = s.M === '高' && !moonOnTop(s) && !sunStone(s) ? 0.16 : 1; if (to === this.dimTo) return; this.dimTo = to; const j = ++this.dj, from = this.clear.get('T')!; if (!live) { this.clear.set('T', to); this.moved(); return; }
    void this.ctx.tween(1.2, (k) => { if (j === this.dj) { this.clear.set('T', from + (to - from) * k); this.moved(); } });
  }
  private dimTo = 1; private dj = 0;
  private day = false; private hourK = 1; private hj = 0;
  /** 今は 夜です。 becomes 今は 朝です。 all by itself: the world can write on stones, too. */
  hours(day: boolean, live = true): void {
    if (day === this.day) return; this.day = day; const j = ++this.hj, set = () => { this.glyphs.setChar(this.hour[2], day ? '朝' : '夜'); };
    if (!live) { set(); this.hourK = 1; this.moved(); return; }
    void (async () => { await this.ctx.tween(0.7, (k) => { if (j === this.hj) { this.hourK = 1 - k; this.moved(); } }, ease.in); if (j !== this.hj) return; set(); await this.ctx.tween(1.1, (k) => { if (j === this.hj) { this.hourK = k; this.moved(); } }, ease.out); })();
  }
  private readonly text = new Map<StoneId, readonly Part[]>();
  private write(id: StoneId, parts: readonly Part[]): void {
    const a = this.at.get(id)!; this.text.set(id, parts);
    a.cells.forEach((q, k) => { const cs = [...parts[q.part].text]; for (let i = 0; i < q.n; i++) if (cs[i]) this.glyphs.setChar(a.first[k] + i, cs[i]); });
  }
  /** Puts every sign where its stone is now. Needed after anything rode, sank, drifted or popped out. */
  moved(): void {
    const sh = this.lamp.shift, T = L.uTile.value;
    for (const [id, a] of this.at) {
      const g = GROUP_OF[id] * 4, { at } = STONES[id], parts = this.text.get(id)!, vis = this.clear.get(id)!;
      a.cells.forEach((q, k) => {
        const n = [...parts[q.part].text].length, o = q.tile * 4, out = q.tile < 0 ? 0 : T[o + 3], dx = q.tile < 0 ? 0 : T[o], dy = q.tile < 0 ? 0 : T[o + 1], dz = q.tile < 0 ? 0 : T[o + 2], c = a.c * (1 - out), pad = ((q.n - n) / 2) * a.c;
        for (let i = 0; i < q.n; i++) { const y = q.y - pad - i * a.c, mid = q.y - ((q.n - 1) / 2) * a.c; this.glyphs.setOpacity(a.first[k] + i, i < n && out < 0.98 ? vis : 0); this.glyphs.place(a.first[k] + i, [at[0] + q.x + dx + sh[g], (out > 0 ? mid + (y - mid) * (1 - out) : y) + dy + sh[g + 1], a.z + dz + sh[g + 2] + (q.tile < 0 ? 0 : a.c * 0.05)], undefined, Math.max(0.001, c * 0.94)); }
      });
    }
    const t = this.at.get('T')!, y0 = t.cells[0].y + 0.02, g = GROUP.T * 4, v = this.clear.get('T')!, c = HOUR.c;
    this.hour.forEach((i, k) => { this.glyphs.place(i, [STONES.T.at[0] + HOUR.x + sh[g], y0 - k * c * 1.06 - (k > 1 ? 0.06 : 0) - (k === 2 ? 0.10 * (1 - this.hourK) : 0) + sh[g + 1], t.z + sh[g + 2]], undefined, k === 2 ? c * (0.6 + 0.4 * this.hourK) : c); this.glyphs.setOpacity(i, k === 2 ? v * this.hourK : v); });
  }
  /** Tiles sit where the state says, at once. */
  sync(s: State): void { for (const slot of ['A', 'B', 'C', 'W', 'M', 'N', 'L', 'T'] as const) for (const t of this.tilesOf(slot)) this.setTile(t, 0, 0, 0, s[slot] ? 0 : 1); if (this.asleep) this.setTile('A', 0, 0, 0, 1.5); this.moved(); }
  /** The first stone on the left sleeps until the river has answered: a dark stone, and nothing on it. Then its sentence comes up, and its word with a tok. */
  asleep = false; private wj = 0;
  sleep(on: boolean, live = false): void {
    if (on === this.asleep) return; this.asleep = on; const j = ++this.wj; if (on || !live) { this.clear.set('A', on ? 0 : 1); this.setTile('A', 0, 0, 0, on ? 1.5 : 0); this.moved(); return; }
    void this.ctx.tween(0.9, (k) => { if (j === this.wj) { this.clear.set('A', k); this.moved(); } }).then(() => { if (j === this.wj && this.tileOut('A') > 1) return this.pop('A', true, 0.34); });
  }
  /** Where a tile sits on its stone (local metres), how high it is, and which signs are on it now. */
  recess(tile: string): { x: number; y: number; z: number; r: number } | null {
    for (const [id, a] of this.at) for (const q of a.cells) if (q.tile === TILE[tile]) return { x: STONES[id].at[0] + q.x, y: q.y - ((q.n - 1) / 2) * a.c, z: a.z, r: a.c * (q.n > 1 ? q.n * 0.5 + 0.1 : 0.72) };
    return null;
  }
  /** Follows the size of the world: once per frame. */
  ride(): void { this.glyphs.mesh.matrixWorld.copy(this.lamp.world); }
  setTile(name: string, x: number, y: number, z: number, out: number): void { const o = TILE[name] * 4, T = L.uTile.value; T[o] = x; T[o + 1] = y; T[o + 2] = z; T[o + 3] = out; }
  tileOut(name: string): number { return L.uTile.value[TILE[name] * 4 + 3]; }
  /** Names of the tiles a slot has (the river's word stands on two stones). */
  tilesOf(slot: Slot): readonly string[] { return slot === 'C' ? ['C1', 'C2'] : [slot]; }
  /** The word comes out, towards her, and shrinks away; or a new one drops in. Resolves when it has settled. */
  async pop(slot: Slot, inward: boolean, seconds = inward ? 0.24 : 0.20): Promise<void> {
    const t = this.tilesOf(slot), c = STONES[slot === 'N' || slot === 'L' ? 'L' : slot === 'C' ? 'C1' : (slot as StoneId)].c;
    await this.ctx.tween(seconds, (k) => { const q = inward ? 1 - k : k; for (const x of t) this.setTile(x, 0, 0, c * 1.4 * Math.sin(Math.min(1, q) * Math.PI) * (inward ? 0.6 : 1), q); this.moved(); }, inward ? ease.in : ease.out);
  }
  /** The two round stones roll round each other and change places. */
  async roll(swap: () => void): Promise<void> {
    const a = this.at.get('T')!, p = a.cells[0], q = a.cells[SECOND], c = a.c, rx = (p.x - q.x) / 2, ry = (p.y - q.y) / 2;
    await this.ctx.tween(0.8, (k) => { const an = k * Math.PI, cs = Math.cos(an), sn = Math.sin(an), dx = rx * cs - ry * sn - rx, dy = rx * sn + ry * cs - ry; this.setTile('roll0', dx, dy * 0.72, c * 0.2, 0); this.setTile('roll1', -dx, -dy * 0.72, c * 0.35, 0); this.moved(); }, ease.inOut);
    swap(); this.setTile('roll0', 0, 0, 0, 0); this.setTile('roll1', 0, 0, 0, 0); this.seen = '';
  }
}
export { INK };
