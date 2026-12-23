/** The same puppets as SVG, for looking at drawings and acting without a browser (tools/theatre.mjs). Not part of the game. */
import type { Vector3 } from 'three';
import type { Col } from '../../kit/geo';
import type { Cut } from './cut';

const hex = (c: Col): string => (typeof c === 'string' ? c : typeof c === 'number' ? `#${c.toString(16).padStart(6, '0')}` : `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`);
const o = { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; return this; } } as unknown as Vector3;
/** All visible pieces, far to near. */
export function drawCuts(cuts: readonly Cut[], px: number, X: (x: number) => number, Y: (y: number) => number): string {
  const all: { z: number; s: string }[] = [];
  for (const c of cuts) {
    if (!c.visible) continue;
    c.def.pieces.forEach((q, i) => {
      const poly = (p: readonly (readonly [number, number])[]) => p.map(([x, y]) => { c.puppet.point(q.id, [x, y, 0], o); return `${X(o.x).toFixed(1)},${Y(o.y).toFixed(1)}`; }).join(' ');
      const z = c.z + (q.z ?? 0) * 0.014 + i * 1e-5, j = c.j[q.id]; if (Math.abs(j.sx) < 0.01 || Math.abs(j.sy) < 0.01) return;
      if (q.p) all.push({ z, s: `<polygon points="${poly(q.p)}" fill="${hex(q.c ?? '#fbf7ee')}" stroke="#1b191d" stroke-width="${px * 0.022}" stroke-linejoin="round"/>` });
      q.deco?.forEach((d, k) => all.push({ z: z + 0.011 + k * 1e-4, s: `<polygon points="${poly(d.p)}" fill="${hex(d.c)}"/>` }));
    });
  }
  return all.sort((a, b) => a.z - b.z).map((a) => a.s).join('');
}
