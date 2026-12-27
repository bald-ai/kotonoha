/**
 * ROOM: one rule for every piece of paper that lies on the picture: names of things, what a tag says, bubbles, the narrator's sheet, hints, photographs. Nothing lies on her, on a face,
 * on a sign or on other paper. (He said it of the first version, the judge of the seventh: a label covered the upper stroke of the sign she was reading.)
 *
 *   begin(boxes, w, h, gap, left, top, right, bottom)     a sheet of w x h looks for a spot inside these limits
 *   spot(way, x, y, dir, cost)                            it could lie here; from here it slides that way until nothing is under it. As often as there are ideas
 *   found                                                 the cheapest one: its cost and how far it had to slide. None is free: the one that hides least
 *
 * Whoever asks says what he likes best (pins.ts): a label likes to lie below its thing, a bubble above the speaker, the narrator in the middle of the lower edge.
 */
export const DOWN = 0, RIGHT = 1, LEFT = 2, UP = 3;

/** What is in the way: left, top, right, bottom, and how bad it is to lie on it (3 = she, 2 = a sign or a face, 1 = paper). */
export class Boxes {
  readonly a = new Float64Array(5 * 300); n = 0;
  add(l: number, t: number, r: number, b: number, bad = 2): void { if (this.n >= 300) return; const i = this.n++ * 5, a = this.a; a[i] = l; a[i + 1] = t; a[i + 2] = r; a[i + 3] = b; a[i + 4] = bad; }
}
export const found = { way: -1, x: 0, y: 0, /** what it would lie on, square pixels times how bad that is */ hides: 0 };

let B: Boxes, w = 0, h = 0, gap = 0, L = 0, T = 0, R = 0, D = 0, best = Infinity;
export function begin(b: Boxes, width: number, height: number, space: number, left: number, top: number, right: number, bottom: number): void {
  B = b; w = width; h = height; gap = space; L = left; T = top; R = right - width; D = bottom - height; best = Infinity; found.way = -1; found.hides = 0;
}
/** How much would lie under it at this spot? */
export function hides(x: number, y: number): number {
  let sum = 0; const b = B.a; for (let i = 0, e = B.n * 5; i < e; i += 5) { const a = Math.min(x + w, b[i + 2]) - Math.max(x, b[i]), c = Math.min(y + h, b[i + 3]) - Math.max(y, b[i + 1]); if (a > 0 && c > 0) sum += a * c * b[i + 4]; } return sum;
}
export function spot(way: number, x: number, y: number, dir: number, cost: number): void {
  const b = B.a, e = B.n * 5; if (dir === DOWN || dir === UP) x = Math.max(L, Math.min(R, x)); else y = Math.max(T, Math.min(D, y));
  const x0 = x, y0 = y;
  for (let k = 0; k < 40; k++) {
    if (x < L - 0.5 || x > R + 0.5 || y < T - 0.5 || y > D + 0.5) break; let hit = false, to = 0;
    for (let i = 0; i < e; i += 5) { if (x >= b[i + 2] + gap || x + w <= b[i] - gap || y >= b[i + 3] + gap || y + h <= b[i + 1] - gap) continue; const v = dir === DOWN ? b[i + 3] : dir === RIGHT ? b[i + 2] : dir === LEFT ? -b[i] : -b[i + 1]; if (!hit || v > to) to = v; hit = true; }
    if (!hit) { const c = cost + Math.abs(x - x0) + Math.abs(y - y0); if (c < best) { best = c; found.way = way; found.x = x; found.y = y; found.hides = 0; } return; }
    if (dir === DOWN) y = to + gap + 0.01; else if (dir === RIGHT) x = to + gap + 0.01; else if (dir === LEFT) x = -to - gap - w - 0.01; else y = -to - gap - h - 0.01;
  }
  const u = Math.max(L, Math.min(R, x0)), v = Math.max(T, Math.min(D, y0)), s = hides(u, v), c = 1e6 + s * 10 + cost; if (c < best) { best = c; found.way = way; found.x = u; found.y = v; found.hides = Math.max(s, 1); }
}
