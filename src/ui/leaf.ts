/** A leaf of washi as a small SVG, tip down as it hangs in the world, so that it is the same leaf as the empty places wait for: white while nobody knows what it says, in the colour of its word once it is known. */
import { LEAF_BOX, leafShape, type LeafShape } from './cut';
import { svg } from './dom';

const shapes: LeafShape[] = [], [bx, by, bw, bh] = LEAF_BOX.split(' ').map(Number), HUNG = `${bx} ${-by - bh} ${bw} ${bh}`;
export function leafArt(seed: number, tint?: string): SVGSVGElement {
  const k = ((seed % 5) + 5) % 5, s = (shapes[k] ??= leafShape(k + 1));
  return svg(HUNG, `<g transform="translate(1.6 4.2) scale(1 -1)"><path class="lf-shade" d="${s.rim}"/></g><g transform="scale(1 -1)"><path class="lf-stem" d="${s.stem}"/><path class="lf-rim" d="${s.rim}"/><path class="lf-blade" d="${s.blade}"${tint ? ` style="fill:${tint}"` : ''}/><path class="lf-veins" d="${s.veins}"/><path class="lf-rib" d="${s.rib}"/></g>`, `leaf-art${tint ? ' named' : ''}`);
}
