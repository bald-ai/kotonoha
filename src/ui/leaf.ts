/** A leaf of washi as a small SVG: white while nobody knows what it says, in the colour of its word once the wind has agreed. */
import { LEAF_BOX, leafShape, type LeafShape } from './cut';
import { svg } from './dom';

const shapes: LeafShape[] = [];
export function leafArt(seed: number, tint?: string): SVGSVGElement {
  const k = ((seed % 5) + 5) % 5, s = (shapes[k] ??= leafShape(k + 1));
  return svg(LEAF_BOX, `<path class="lf-shade" d="${s.rim}"/><path class="lf-stem" d="${s.stem}"/><path class="lf-rim" d="${s.rim}"/><path class="lf-blade" d="${s.blade}"${tint ? ` style="fill:${tint}"` : ''}/><path class="lf-veins" d="${s.veins}"/><path class="lf-rib" d="${s.rib}"/>`, `leaf-art${tint ? ' named' : ''}`);
}
