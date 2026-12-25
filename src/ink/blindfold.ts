/**
 * Blindfold build only (#blind=7, docs/GATE.md §5): put-together signs. Every small picture is drawn as another one (src/lang/blind.ts); a sign made of small pictures is
 * drawn from THEIR blind shapes, each in the seat of the true part: 休 shows whatever 人 and 木 show, side by side. So a tester sees what a real player sees: that this new
 * sign is made of two she knows. (Before, it was simply another whole sign, and "sun and moon together" could only be believed.)
 */
import { isBlind, shown } from '../core/blind';
import { blindPicture } from '../lang/blind';
import { addDrawing, allGlyphs, boundsOf, glyph, hasGlyph, setGlyphSwap, type Component, type StrokeDef } from './strokes';

/** A little air around every part: the true ones lean into each other, strange ones only collide. */
const seat = ([a, b, c, d]: readonly [number, number, number, number]): readonly [number, number, number, number] => { const x = (c - a) * 0.07, y = (d - b) * 0.05; return [a + x, b + y, c - x, d - y]; };
const made = new Map<string, string | null>();
/** The private name of the drawing, or null: this sign is swapped as a whole. */
function compose(char: string): string | null {
  if (blindPicture(char) || !hasGlyph(char)) return null;
  const def = glyph(char), free = new Set(def.strokes.keys()), seats: { c: Component; to: string }[] = [];
  for (const c of def.components) { const to = blindPicture(c.el) ?? (c.orig ? blindPicture(c.orig) : null); if (!to || !hasGlyph(to) || c.strokes.length === def.strokes.length || !c.strokes.every((s) => free.has(s))) continue; for (const s of c.strokes) free.delete(s); seats.push({ c, to }); }
  if (!seats.length || free.size > def.strokes.length * 0.45) return null; // most of it is no picture she knows (花 言): then it is swapped as a whole
  // One part stands inside the other (耳 in the 門): two strange shapes on top of each other are a blot, so they stand side by side.
  const holds = (a: Component, b: Component): boolean => a.box[0] <= b.box[0] + 0.05 && a.box[2] >= b.box[2] - 0.05 && a.box[1] <= b.box[1] && a.box[3] >= b.box[3] - 0.05, lone: Component = { el: '', orig: '', strokes: [...free], box: free.size ? boundsOf(def.strokes, [...free]) : [0, 0, 0, 0] }, halves = seats.length === 2 ? [seats[0].c, seats[1].c] : seats.length === 1 && free.size ? [seats[0].c, lone] : null, inside = !!halves && holds(halves[0], halves[1]);
  const boxes = new Map([...seats.map((q) => q.c), lone].map((c) => [c, inside ? ([c === halves![0] ? 0.04 : 0.54, 0.12, c === halves![0] ? 0.5 : 0.96, 0.88] as const) : seat(c.box)]));
  if (halves && !inside) { const [a, b] = halves.map((c) => boxes.get(c)!), low = a[3] > b[1] + 0.2, over = a[2] + 0.03 - b[0]; if (low && over > 0 && a[0] < b[0]) { const m = (a[2] + b[0]) / 2; boxes.set(halves[0], [Math.min(a[0], m - 0.28), a[1], m - 0.015, a[3]]); boxes.set(halves[1], [m + 0.015, b[1], b[2], b[3]]); } }
  const strokes: StrokeDef[] = [], parts: Component[] = [];
  for (const { c, to } of seats) {
    const src = glyph(to).strokes, a = boundsOf(src, [...src.keys()]), [x0, y0, x1, y1] = boxes.get(c)!, w = Math.max(x1 - x0, 0.24), h = Math.max(y1 - y0, 0.24), X = (x0 + x1 - w) / 2, Y = (y0 + y1 - h) / 2, kx = w / Math.max(0.2, a[2] - a[0]), ky = h / Math.max(0.2, a[3] - a[1]), from = strokes.length;
    for (const s of src) { const curve = new Float32Array(s.curve.length); for (let i = 0; i < curve.length; i += 2) { curve[i] = X + (s.curve[i] - a[0]) * kx; curve[i + 1] = Y + (s.curve[i + 1] - a[1]) * ky; } strokes.push({ ...s, curve, width: s.width * Math.min(1, 0.45 + 0.55 * Math.max(kx, ky)) }); }
    parts.push({ el: c.el, orig: c.orig, strokes: src.map((_s, i) => from + i), box: [X, Y, X + w, Y + h] });
  }
  if (free.size) { // what is no picture stays as it is, but not on top of the others
    const a = lone.box, b = inside ? boxes.get(lone)! : a, kx = (b[2] - b[0]) / Math.max(0.1, a[2] - a[0]), ky = (b[3] - b[1]) / Math.max(0.1, a[3] - a[1]);
    for (const i of free) { const q = def.strokes[i], curve = q.curve.map((v, k) => (k % 2 ? b[1] + (v - a[1]) * ky : b[0] + (v - a[0]) * kx)); strokes.push({ ...q, curve }); }
  }
  const name = String.fromCodePoint(0xf000 + made.size); addDrawing(name, strokes, parts); return name;
}
/** Is this sign drawn from blind parts? Then no font has it: src/ui/dom.ts paints it instead of writing it. */
export const isComposed = (char: string): boolean => !!made.get(char);
/** Called once, before anything is drawn. Without the blindfold every sign is itself. */
export function blindfoldInk(): void {
  if (!isBlind()) { setGlyphSwap(null); return; }
  setGlyphSwap(null); // (compose() looks at the true strokes)
  for (const c of allGlyphs()) if (c >= '\u3400' && c <= '\u9fff') made.set(c, compose(c));
  setGlyphSwap((c) => made.get(c) ?? shown(c));
}
