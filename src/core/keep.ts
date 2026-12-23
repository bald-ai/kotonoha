/**
 * A reset of the graphics card (a laptop wakes up, a driver starts again) empties every 2D canvas of the page, those in main memory too: the leaves, the
 * notebook and the pause button stood there blank. The browser tells every canvas with `contextrestored`, before it gives the big picture back.
 *
 *   keep(canvas)          remembers what is painted now and paints it again after a reset
 *   keep(canvas, draw)    calls draw() instead: for large drawings, or for those that can be made again quickly
 *
 * Call it when the drawing is finished; called once more it remembers the new state. Checked with tools/gpureset.mjs.
 */
const held = new WeakMap<HTMLCanvasElement, () => void>();
export function keep(c: HTMLCanvasElement, draw?: () => void): HTMLCanvasElement {
  if (!c.width || !c.height || typeof c.addEventListener !== 'function') return c;
  let again = draw;
  if (!again) {
    const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return c;
    try { const d = g.getImageData(0, 0, c.width, c.height); again = () => { if (c.width === d.width && c.height === d.height) g.putImageData(d, 0, 0); }; } catch { return c; }
  }
  if (!held.has(c)) c.addEventListener('contextrestored', () => held.get(c)?.());
  held.set(c, again); return c;
}
