/**
 * III-2: black paper cut-outs of everything that stands in a window or is stamped on a parcel. One sheet for the whole street (6 x 5 squares).
 * The goods of the market come from a3s4.things.ts; here are the four shops, what goes with them, what a letter less turns them into, and the
 * eight trade marks. Same drawing rules: a 100 x 100 box, f = cut out of black paper, c = holes in it, l = thin strips, h = thin holes.
 */
import { keep } from '../core/keep';
import { CanvasTexture } from 'three';
import { CUTS, drawCut, type Cut } from './a3s4.things';

const dot = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
export const COLS = 6, ROWS = 5;
const CELL = 192;

/* prettier-ignore */
const OWN: Readonly<Record<string, Cut>> = {
  camera: { f: 'M22 20h44q3 0 3 3v28q0 3-3 3H22q-3 0-3-3V23q0-3 3-3zM34 12h18l4 9H30zM68 28h9v20h-9zM77 25h6v26h-6z', c: dot(40, 37, 10), l: [[4.4, 'M44 54L24 97M44 54l2 43M44 54l24 43'], [3, 'M34 78h22']], h: [[2, 'M24 25h7M58 25h6']], g: '' } as Cut,
  camera2: { f: dot(40, 37, 6.4) },
  piano: { f: 'M8 50h76q8 0 8 6v6H8zM14 50L74 12q14 2 12 16L40 50zM4 56h22v7H4zM14 62h6v32h-6zM80 62h6v32h-6zM50 62h4v24h-4z', c: 'M30 48L70 22q6 2 6 8L46 48z', h: [[1.8, 'M7 58v4M10 58v4M13 58v4M16 58v4M19 58v4M22 58v4'], [2, 'M24 58h64']], l: [[3, 'M52 48L56 28'], [3, 'M44 88h16']] },
  coffee: { f: 'M20 44h52c1 22-8 38-26 38S19 66 20 44zM8 86h76q-4 8-38 8T8 86z', l: [[5.6, 'M71 50c17-5 19 19-5 21'], [3.4, 'M34 36c-6-8 6-12 0-22M47 38c-6-8 7-14 0-28M60 36c-6-8 6-12 0-22']], c: 'M27 51h7l4 22h-3c-5-5-8-13-8-22z' },
  bed: { f: 'M5 44h8v32h76V56h6v40h-6V86H13v10H5zM15 64q1-10 12-10t14 9v11H15zM42 62q24-10 46-1v14H42zM66 8a15 15 0 1 0 13 23A17 17 0 0 1 66 8z', h: [[2, 'M14 80h74M52 64q-3 6 0 11M66 61q-3 7 0 13M79 61q-3 7 0 13']] },
  // カメ: whatever was a camera a moment ago. It still has the lens
  turtle: { f: 'M20 66C20 40 34 26 52 26s32 14 33 40zM82 58c4-14 18-16 19-4 1 9-9 14-17 12zM24 66h17v15q0 4-5 4h-8q-4 0-4-4zM62 66h17v15q0 4-5 4h-8q-4 0-4-4zM20 62L6 72l15 3z', c: dot(50, 48, 11) + dot(93, 53, 1.9), h: [[2.2, 'M22 60q30-7 62 0M34 34l6 8M70 34l-7 8']] },
  turtle2: { f: dot(50, 48, 7) },
  target: { f: dot(48, 46, 36), l: [[5, 'M34 78L24 98M62 78l10 20'], [3, 'M48 46L92 14M92 14l-12 1M92 14l-3 11']], h: [[5, 'M48 20a26 26 0 1 0 .1 0zM48 33a13 13 0 1 0 .1 0z']] },
  heart: { f: 'M50 88C14 62 8 46 10 34 13 18 36 12 50 32 64 12 87 18 90 34c2 12-4 28-40 54z', c: 'M22 34c3-6 9-8 14-6-6 3-9 9-9 16-4-2-6-6-5-10z' },
  loaf: { f: 'M10 60C4 38 26 26 50 26s46 12 40 34c4 24-4 28-12 28H22c-8 0-16-4-12-28z', h: [[3.4, 'M30 40l10 12M46 36l10 12M62 38l9 11']] },
  // what goes with a shop and is never the thing itself
  film: { f: dot(48, 48, 38), c: dot(48, 27, 8.5) + dot(68, 41, 8.5) + dot(61, 65, 8.5) + dot(35, 65, 8.5) + dot(28, 41, 8.5) + dot(48, 48, 4), l: [[9, 'M74 76q12 10 22 4']], h: [[2.4, 'M78 76v7M85 80v6M91 80v5']] },
  notes: { f: 'M40 18l42-10v12L40 30zM40 18h6v52h-6zM76 10h6v50h-6z' + dot(33, 72, 12) + dot(69, 62, 12) },
  bean: { f: 'M20 72C6 50 24 18 50 14s40 14 34 38-34 42-64 20z', h: [[5, 'M26 74C46 66 34 46 52 40S66 26 72 18']] },
  pillow: { f: 'M16 24q34 9 68 0 12-3 8 8-7 18 0 38 4 12-8 9-34-9-68 0-12 3-8-9 7-20 0-38-4-11 8-8z', h: [[2.4, 'M26 34l9 7M74 34l-9 7M26 68l9-6M74 68l-9-6']], l: [[3, 'M12 24L4 16M88 24l8-8M12 80l-8 8M88 80l8 8']] },
  // trade marks
  m_fork: { f: 'M28 8h6v22h6V8h6v22h6V8h6v26q0 10-11 11l3 47H36l3-47q-11-1-11-11z' }, m_note: { f: 'M40 12h9v54h-9zM49 12q22 6 22 26-7-11-22-12z' + dot(33, 70, 17) }, m_hanger: { f: 'M50 36L92 66q4 8-6 9H14q-10-1-6-9z', c: 'M50 48L24 66h52z', l: [[6, 'M50 38v-8q12-2 10-11t-13-6-8 8']] },
  m_wheel: { f: dot(50, 50, 40), c: dot(50, 50, 29), l: [[6, 'M50 14v72M14 50h72M24 24l52 52M76 24L24 76']] }, m_paw: { f: 'M50 48c16 0 28 16 26 28-2 14-16 8-26 8s-24 6-26-8c-2-12 10-28 26-28z' + dot(22, 42, 9.5) + dot(40, 24, 10) + dot(61, 24, 10) + dot(79, 42, 9.5) },
  m_ball: { f: dot(50, 50, 38), h: [[5, 'M14 44q36 20 72 0M50 12q-16 38 0 76']] }, m_house: { f: 'M50 12L92 50H80v38H58V62H42v26H20V50H8z' }, m_pen: { f: 'M68 10l22 22-50 50-28 8 8-28z', h: [[4, 'M58 20l22 22']] },
};
/** Its own drawing here, or the market's. */
function draw(c: CanvasRenderingContext2D, id: string, x: number, y: number, size: number): void {
  const d = OWN[id]; if (!d) { drawCut(c, id, x, y, size); return; }
  const layer = (e: Cut): void => { c.fill(new Path2D(e.f)); for (const [w, p] of e.l ?? []) { c.lineWidth = w; c.stroke(new Path2D(p)); } c.globalCompositeOperation = 'destination-out'; if (e.c) c.fill(new Path2D(e.c)); for (const [w, p] of e.h ?? []) { c.lineWidth = w; c.stroke(new Path2D(p)); } c.globalCompositeOperation = 'source-over'; };
  c.save(); c.translate(x, y); c.scale(size / 100, size / 100); c.lineCap = c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = '#fff'; layer(d); const top = OWN[`${id}2`]; if (top) layer(top); c.restore();
}
export type Mark = 'm_fork' | 'm_note' | 'm_hanger' | 'm_wheel' | 'm_paw' | 'm_ball' | 'm_house' | 'm_pen';
/** Trade mark of a word, from its first tag that has one (docs/acts/act3.md §2). */
export function markOf(tags: readonly string[]): Mark {
  for (const t of tags) { if (t === 'food' || t === 'drink') return 'm_fork'; if (t === 'music') return 'm_note'; if (t === 'clothes') return 'm_hanger'; if (t === 'travel' || t === 'machine' || t === 'panel') return 'm_wheel'; if (t === 'animal' || t === 'myth') return 'm_paw'; if (t === 'play') return 'm_ball'; if (t === 'letter') return 'm_pen'; if (t === 'home' || t === 'place') return 'm_house'; }
  return 'm_house';
}
/** One sheet with these pictures; `cell(id)` = the square of a picture. */
export class Sheet {
  readonly tex: CanvasTexture; private readonly at = new Map<string, number>();
  constructor(ids: readonly string[]) {
    const cv = document.createElement('canvas'); cv.width = COLS * CELL; cv.height = ROWS * CELL; const c = cv.getContext('2d', { willReadFrequently: true })!;
    for (const id of ids) { if (this.at.has(id)) continue; const i = this.at.size; if (i >= COLS * ROWS) throw new Error('a3s2: the sheet of cut-outs is full'); if (!OWN[id] && !CUTS[id]) continue; this.at.set(id, i); draw(c, id, (i % COLS) * CELL + 10, Math.floor(i / COLS) * CELL + 10, CELL - 20); }
    keep(cv); this.tex = new CanvasTexture(cv); this.tex.flipY = false; this.tex.needsUpdate = true;
  }
  /** -1 = there is no such picture. */
  cell(id: string): number { return this.at.get(id) ?? -1; }
}
/** GLSL: how much paper is there? cell, place in its square (0..1, y down), size of a pixel in squares. */
export const CUT_GLSL = /* glsl */ `
float cutAt(float cell, vec2 q, float px) {
  if (cell < -.5 || q.x < .0 || q.x > 1. || q.y < .0 || q.y > 1.) return 0.;
  vec2 c = vec2(mod(cell + .5, ${COLS}.) - .5, floor((cell + .5) / ${COLS}.)); c.x = floor(c.x + .5);
  return textureLod(tCut, (c + mix(vec2(${(10 / CELL).toFixed(5)}), vec2(${(1 - 10 / CELL).toFixed(5)}), q)) / vec2(${COLS}., ${ROWS}.), max(0., log2(px * ${CELL}.))).a;
}`;
