/**
 * One print: pieces of the picture from back to front. Every piece is first paper, then the colour that lies on it, then its black lines, so what
 * stands in front covers what stands behind, as in a real key block. A piece belongs to a field (a red sign asks for its colour) or to nobody: those
 * get their colour when everything else has it.
 */
import { verticalForm } from '../../lang/kana';
import { BLOCKS, type BlockId, type Box } from './blocks';
import { AKA, PAPER, area, curve, oval, rand, trace, type G, type Poly } from './pen';

export interface Piece {
  /** The field it belongs to. */ f?: string;
  /** Its outline: one or more closed lines. */ shape: Poly[];
  /** The colours the artist wants. k = how many of the wanted blocks lie on it already, n = how many there are. The context is clipped to the shape. */
  right?(g: G, t: number, k: number, n: number): void;
  /** The black lines, on top of the colour, not clipped. a = 0..1: how alive the picture is. */
  lines?(g: G, t: number, a: number): void;
  /** Moves the whole piece while the picture is alive. */ sway?(g: G, t: number, a: number): void;
  /** No paper under it (mist, smoke). */ bare?: boolean;
}
export interface Field { id: string; /** What is written there, in red. */ sign: string; at: readonly [number, number]; size?: number; /** The blocks it wants, in any order. */ want: readonly BlockId[]; /** Written downwards instead of across. */ down?: boolean; /** Lines of the narrator made for it: prt.x.<say>.<block>. */ say?: string;
  /** The same word in other letters: for a second pull, as soon as she can read them. */ also?: readonly string[] }
export interface Sheet {
  id: string; /** What she must be able to read before it lies there ('!done': only after the end). */ needs: readonly string[]; fields: readonly Field[]; pieces: readonly Piece[]; /** The blocks on the table. */ blocks: readonly BlockId[];
  /** Upper corner of the title slip: a sign that has its colour is written there, in black. */ slip: readonly [x: number, y: number, size?: number];
}
/** Colour that is still running: field, where the block was pressed, how far it has come (0..1). */
export interface Wet { field: string; x: number; y: number; p: number }
export interface Look {
  on: Readonly<Record<string, readonly BlockId[]>>; t: number; /** 0 = a drawing, 1 = alive. */ alive?: number; wet?: readonly Wet[]; signs?: boolean;
  /** How the red signs are written. */ ink(char: string, x: number, y: number, size: number, color: string): void;
  /** Her seal in the corner, 0..1. */ seal?: number;
  /** Ink that did not take: the grain of the wood and the fibres of the paper, drawn over everything. */ grain?: CanvasImageSource;
}
export const FRAME: Box = { x: 38, y: 38, w: 1124, h: 724 };

/** As the artist wrote it? 'no' as soon as one block lies there that nobody asked for. */
export function state(f: Field, on: readonly BlockId[] | undefined): { k: number; ok: boolean; other: boolean; rest: BlockId[] } {
  const rest = [...f.want]; let k = 0, other = false; for (const b of on ?? []) { const i = rest.indexOf(b); if (i < 0) other = true; else { rest.splice(i, 1); k++; } } return { k, ok: !other && !rest.length, other, rest };
}
/** What is left to read when one of two blocks lies there already: 林 without a tree is 木, 明 without the sun is 月. */
export const left = (f: Field, rest: readonly BlockId[]): string => (rest.length === f.want.length ? f.sign : rest.length === 2 && rest[0] === '木' && rest[1] === '木' ? '林' : rest.join(''));
export const finished = (s: Sheet, on: Look['on']): boolean => s.fields.every((f) => state(f, on[f.id]).ok);
/** Every field is as it is written, or as she wanted it otherwise. A sign with only half of its blocks is still open. */
export const covered = (s: Sheet, on: Look['on']): boolean => s.fields.every((f) => { const q = state(f, on[f.id]); return q.ok || q.other; });

const inside = (q: Poly, x: number, y: number): boolean => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
/** Which field lies under this point? First whatever stands in front; a finger that misses a small thing by a little means its sign. */
export function fieldAt(s: Sheet, x: number, y: number, near = 46): string | null {
  const sign = [...s.fields].map((f) => [f, Math.hypot(f.at[0] - x, f.at[1] - y)] as const).sort((a, b) => a[1] - b[1])[0]; if (sign && sign[1] < near) return sign[0].id;
  for (let i = s.pieces.length - 1; i >= 0; i--) { const p = s.pieces[i]; if (p.bare) continue; if (p.shape.some((q) => inside(q, x, y))) return p.f ?? (sign[1] < near * 2 ? sign[0].id : null); } return null;
}

const boxes = new WeakMap<Piece, Box>();
export function boxOf(p: Piece): Box { let b = boxes.get(p); if (!b) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of p.shape) for (const [x, y] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } b = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; boxes.set(p, b); } return b; }
export const cutTo = (g: G, shape: readonly Poly[], dx = 0, dy = 0): void => { g.beginPath(); for (const q of shape) trace(g, dx || dy ? q.map(([x, y]) => [x + dx, y + dy] as const) : q); g.clip(); };
/** The edge of the running ink: a circle with a mind of its own. */
function blot(x: number, y: number, r: number, seed: number): Poly { const q = rand(seed), a = [q() * 6, q() * 6, q() * 6], out: Poly = []; for (let i = 0; i < 64; i++) { const w = (i / 64) * Math.PI * 2, k = 1 + 0.12 * Math.sin(w * 3 + a[0]) + 0.07 * Math.sin(w * 7 + a[1]) + 0.04 * Math.sin(w * 17 + a[2]); out.push([x + Math.cos(w) * r * k, y + Math.sin(w) * r * k]); } return out; }

/** A leaf in a red square, cut with a knife. */
function sealAt(g: G, x: number, y: number, z: number, a: number): void {
  const r = rand(5), q: Poly = [], n = 9, h = z / 2; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const u = (i / n - 0.5) * z, d = h + (r() - 0.5) * 2.6 - (i === 0 ? 3.5 : 0), e = k === 0 ? [u, -d] : k === 1 ? [d, u] : k === 2 ? [-u, d] : [-d, -u]; q.push([x + e[0], y + e[1]]); }
  g.save(); g.globalAlpha = Math.min(1, a * 1.6); area(g, q, '#c22f1d'); g.strokeStyle = '#fbefdc'; g.lineWidth = z * 0.07; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); trace(g, curve([[x - z * 0.24, y + z * 0.22], [x - z * 0.24, y - z * 0.1], [x + z * 0.02, y - z * 0.26], [x + z * 0.27, y - z * 0.27, 1], [x + z * 0.25, y + z * 0.02], [x + z * 0.06, y + z * 0.22]], true, 4)); g.moveTo(x - z * 0.34, y + z * 0.33); g.lineTo(x + z * 0.12, y - z * 0.12); g.stroke(); g.restore();
}
/** A sign in a line that runs from top to bottom: ー stands upright there. */
function upright(g: G, ink: Look['ink'], c: string, x: number, y: number, z: number, color: string): void { if (verticalForm(c) !== 'bar') { ink(c, x, y, z, color); return; } g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.scale(1, -1); ink(c, 0, 0, z, color); g.restore(); }
export function draw(g: G, s: Sheet, o: Look): void {
  const alive = o.alive ?? 0, F = FRAME, by = new Map(s.fields.map((f) => [f.id, f]));
  g.save(); area(g, [[0, 0], [1200, 0], [1200, 800], [0, 800]], PAPER);
  g.save(); g.beginPath(); g.rect(F.x, F.y, F.w, F.h); g.clip();
  s.pieces.forEach((p, i) => {
    g.save(); if (alive && p.sway) p.sway(g, o.t, alive);
    const f = p.f ? by.get(p.f) : undefined, on = f ? o.on[f.id] ?? [] : [], wet = f ? o.wet?.find((w) => w.field === f.id) : undefined, b = boxOf(p);
    if (!p.bare) { g.fillStyle = PAPER; g.beginPath(); for (const x of p.shape) trace(g, x); g.fill(); }
    const colour = (list: readonly BlockId[]): void => {
      if (!list.length) return; const z = state(f!, list);
      if (!z.other && p.right) { p.right(g, o.t, z.k, f!.want.length); return; }
      list.forEach((id, j) => { g.save(); if (j) g.globalCompositeOperation = 'multiply'; BLOCKS[id]?.print(g, b, o.t); g.restore(); });
    };
    if (f ? on.length : alive && p.right) {
      g.save(); cutTo(g, p.shape, 0.9, 0.6); // the colour never sits exactly under the line
      if (!f) { g.globalAlpha = alive; p.right!(g, o.t, 1, 1); }
      else if (wet && wet.p < 1) { colour(on.slice(0, -1)); const far = Math.max(...[[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]) => Math.hypot(x - wet.x, y - wet.y))); cutTo(g, [blot(wet.x, wet.y, 12 + far * 1.25 * wet.p, i + 3)]); colour(on); }
      else colour(on);
      g.restore();
    }
    p.lines?.(g, o.t, alive); g.restore();
  });
  g.restore();
  // the frame: one carved line, a little open at the corners
  g.strokeStyle = '#2b2428'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(F.x, F.y + 1); g.lineTo(F.x + F.w - 3, F.y); g.moveTo(F.x + F.w, F.y + 2); g.lineTo(F.x + F.w - 1, F.y + F.h); g.moveTo(F.x + F.w - 2, F.y + F.h); g.lineTo(F.x + 2, F.y + F.h - 1); g.moveTo(F.x, F.y + F.h - 3); g.lineTo(F.x + 1, F.y + 2); g.stroke();
  if (o.seal) sealAt(g, F.x + F.w - 74, F.y + F.h - 76, 50 * (1 + (1 - o.seal) * 0.9), o.seal);
  if (o.grain) g.drawImage(o.grain, 0, 0, 1200, 800);
  // the title slip: it fills with the signs that have their colour
  const n = s.fields.length, all = s.fields.reduce((k, f) => k + [...f.sign].length, 0) + (n - 1) * 0.45, z = Math.min(s.slip[2] ?? 42, 336 / all), sw = z + 20, sh = all * z + 22, [sx, sy] = s.slip, done = finished(s, o.on);
  area(g, [[sx, sy], [sx + sw, sy], [sx + sw, sy + sh], [sx, sy + sh]], done ? '#ecd59a' : PAPER);
  g.strokeStyle = '#2b2428'; g.lineWidth = 2.6; g.strokeRect(sx, sy, sw, sh); g.lineWidth = 1; g.strokeRect(sx + 5, sy + 5, sw - 10, sh - 10);
  let row = sy + 11; for (const f of s.fields) { const ok = state(f, o.on[f.id]).ok; for (const c of f.sign) { if (ok) upright(g, o.ink, c, sx + sw / 2, row + z / 2, z * 0.88, '#2b2428'); else area(g, oval(sx + sw / 2, row + z / 2, 2.2, 2.2, 8), '#b9a98c'); row += z; } row += z * 0.45; }
  if (o.signs !== false) for (const f of s.fields) {
    const on = o.on[f.id] ?? [], q = state(f, on); if (q.ok) continue;
    const text = [...left(f, q.rest)], size = f.size ?? 54, down = !!f.down; const old = q.other ? 0.8 : 1; g.save();
    // the artist's red ink: the paper round it is rubbed a little lighter, so that it can be read on top of black lines
    text.forEach((c, i) => { const m = i - (text.length - 1) / 2, x = f.at[0] + (down ? 0 : m * size * 0.98), y = f.at[1] + (down ? m * size : 0), w = g.createRadialGradient(x, y, size * 0.2, x, y, size * 0.74); w.addColorStop(0, 'rgba(248,241,224,0.94)'); w.addColorStop(0.62, 'rgba(248,241,224,0.78)'); w.addColorStop(1, 'rgba(248,241,224,0)'); area(g, oval(x, y, size * 0.74), w); });
    text.forEach((c, i) => { const m = i - (text.length - 1) / 2; g.globalAlpha = old; if (down) upright(g, o.ink, c, f.at[0], f.at[1] + m * size, size, AKA); else o.ink(c, f.at[0] + m * size * 0.98, f.at[1], size, AKA); }); g.restore();
  }
  g.restore();
}
