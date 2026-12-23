/** The same puppets as SVG, for looking at drawings and acting without a browser (tools/theatre.mjs). Not part of the game. */
import { Vector3 } from 'three';
import type { Puppet } from '../../core/puppet';
import type { Col } from '../../kit/geo';
import type { Cut, Piece } from './cut';
import type { Show } from './show';

const hex = (c: Col): string => (typeof c === 'string' ? c : typeof c === 'number' ? `#${c.toString(16).padStart(6, '0')}` : `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`);
const o = new Vector3();
interface Bit { z: number; s: string }
function pieces(out: Bit[], puppet: Puppet, list: readonly Piece[], z0: number | null, px: number, X: (x: number) => number, Y: (y: number) => number, blank = false): void {
  list.forEach((q, i) => {
    const j = puppet.j[q.id]; if (Math.abs(j.sx) < 0.01 || Math.abs(j.sy) < 0.01) return;
    const poly = (p: readonly (readonly [number, number])[]) => p.map(([x, y]) => { puppet.point(q.id, [x, y, 0], o); return `${X(o.x).toFixed(1)},${Y(o.y).toFixed(1)}`; }).join(' ');
    puppet.point(q.id, q.at ? [q.at[0], q.at[1], 0] : [0, 0, 0], o); const z = (z0 ?? o.z) + (q.z ?? 0) * 0.014 + i * 1e-5;
    if (q.p) out.push({ z, s: `<polygon points="${poly(q.p)}" fill="${blank ? '#fbf7ee' : hex(q.c ?? '#fbf7ee')}" stroke="#1b191d" stroke-width="${px * 0.022}" stroke-linejoin="round"/>` });
    q.deco?.forEach((d, k) => out.push({ z: z + 0.011 + k * 1e-4, s: `<polygon points="${poly(d.p)}" fill="${blank && hex(d.c) !== '#1b191d' ? '#efe9da' : hex(d.c)}"/>` }));
  });
}
/** All visible pieces, far to near. */
export function drawCuts(cuts: readonly Cut[], px: number, X: (x: number) => number, Y: (y: number) => number): string {
  const all: Bit[] = []; for (const c of cuts) if (c.visible) pieces(all, c.puppet, c.def.pieces, c.at.z, px, X, Y);
  return all.sort((a, b) => a.z - b.z).map((a) => a.s).join('');
}
/** One picture of the whole stage. */
export function drawShow(s: Show, px: number, X: (x: number) => number, Y: (y: number) => number): string {
  const all: Bit[] = [], sk = s.drawing.cut;
  for (const c of s.all) if (c.visible) pieces(all, c.puppet, c.def.pieces, c.at.z, px, X, Y, c === sk);
  s.wardrobe.sheets.forEach((p, i) => { if (p.visible) pieces(all, p, s.wardrobe.defs[i].pieces, null, px, X, Y); });
  if (s.air.puppet.visible) pieces(all, s.air.puppet, s.air.def.pieces, null, px, X, Y);
  // bites: paper coloured discs over the moon
  const m = s.biting; if (m.of?.visible) for (let i = 0; i < 3; i++) { const v = m.uniform.value, r = v[i * 4 + 2]; if (r > 0) all.push({ z: m.of.z + 0.2, s: `<circle cx="${X(v[i * 4])}" cy="${Y(v[i * 4 + 1])}" r="${r * px}" fill="#33456f"/>` }); }
  return all.sort((a, b) => a.z - b.z).map((a) => a.s).join('');
}
