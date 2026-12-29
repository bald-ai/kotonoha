/**
 * ROOM: one rule for every piece of paper that lies on the picture: names of things, what a tag says, bubbles, the narrator's sheet, hints, photographs. Nothing lies on her, on a face,
 * on a sign or on other paper. (He said it of the first version, the judge of the seventh: a label covered the upper stroke of the sign she was reading.)
 *
 *   begin(boxes, w, h, gap, left, top, right, bottom)     a sheet of w x h looks for a spot inside these limits
 *   spot(way, x, y, dir, cost)                            it could lie here; from here it slides that way until nothing is under it. As often as there are ideas
 *   found                                                 the cheapest one: its cost and how far it had to slide. None is free: the one that hides least
 *   anywhere(way, x, y, far)                              no idea was free: the free place nearest to this point, wherever in the picture it is
 *
 * Whoever asks says what he likes best (pins.ts): a label likes to lie below its thing, a bubble above the speaker, the narrator in the middle of the lower edge.
 */
export const DOWN = 0, RIGHT = 1, LEFT = 2, UP = 3;

/** Paper, the ribbon, the two buttons, notebook and bag: whatever else has to be covered, not these. */
export const PAPER = 8;
/** What is in the way: left, top, right, bottom, and how bad it is to lie on it (8 = paper and buttons, 4 = a golden place, 3 = she or a leaf, 2 = a sign or a face, 1 = what is changing). */
export class Boxes {
  /** (The last eighty are kept for paper: a market full of signs must not push the buttons off the list.) */
  readonly a = new Float64Array(5 * 480); n = 0;
  add(l: number, t: number, r: number, b: number, bad = 2): void { if (this.n >= (bad >= PAPER ? 480 : 400)) return; const i = this.n++ * 5, a = this.a; a[i] = l; a[i + 1] = t; a[i + 2] = r; a[i + 3] = b; a[i + 4] = bad; }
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
/** Is there something under it here (without the gap) that is at least that bad to lie on? */
export function hits(x: number, y: number, bad: number): boolean {
  const b = B.a; for (let i = 0, e = B.n * 5; i < e; i += 5) if (b[i + 4] >= bad && x + 1 < b[i + 2] && x + w - 1 > b[i] && y + 1 < b[i + 3] && y + h - 1 > b[i + 1]) return true; return false;
}
/** Nothing at all under it here, and the gap round it is kept. */
export function free(x: number, y: number): boolean {
  if (x < L - 0.5 || x > R + 0.5 || y < T - 0.5 || y > D + 0.5) return false;
  const b = B.a; for (let i = 0, e = B.n * 5; i < e; i += 5) if (x < b[i + 2] + gap && x + w > b[i] - gap && y < b[i + 3] + gap && y + h > b[i + 1] - gap) return false; return true;
}
/**
 * None of the ideas was free: the free place nearest to this point, wherever in the picture it is, but not farther than `far`. When the whole picture is full: where it hides least of what
 * matters (never paper before a sign far away). Returns whether a free place was found. `place`: the point is where the sheet lies now (its upper left corner), and it is to move as little as it can.
 */
export function anywhere(way: number, X: number, Y: number, far = Infinity, place = false): boolean {
  if (!(R >= L && D >= T)) return false; /* (too small a window, or a sheet that has not been measured yet) */ const step = Math.max(6, Math.min(w, h) / 9); let least = far, fx = 0, fy = 0, ok = false, worst = Infinity, ux = 0, uy = 0;
  for (let y = T; ; y = Math.min(D, y + step)) {
    const dy = place ? y - Y : y > Y ? y - Y : y + h < Y ? Y - y - h : 0;
    if (Math.abs(dy) < least) for (let x = L; ; x = Math.min(R, x + step)) {
      const dx = place ? x - X : x > X ? x - X : x + w < X ? X - x - w : 0, d = Math.sqrt(dx * dx + dy * dy);
      if (d < least && free(x, y)) { least = d; fx = x; fy = y; ok = true; }
      if (x >= R) break;
    }
    if (y >= D) break;
  }
  if (ok) { found.way = way; found.x = fx; found.y = fy; found.hides = 0; return true; }
  for (let y = T; ; y = Math.min(D, y + step * 2)) { for (let x = L; ; x = Math.min(R, x + step * 2)) { const d = place ? Math.hypot(x - X, y - Y) : Math.hypot(x + w / 2 - X, y + h / 2 - Y), c = hides(x, y) * 10 + d; if (c < worst && d < far + w) { worst = c; ux = x; uy = y; } if (x >= R) break; } if (y >= D) break; }
  if (worst < best - 1e6) { best = worst + 1e6; found.way = way; found.x = ux; found.y = uy; found.hides = Math.max(1, hides(ux, uy)); } return false;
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
