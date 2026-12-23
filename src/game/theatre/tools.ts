/** What the round tags do before anybody plays: が hangs a lamp over the one who does it, を lets down a hook, に pushes a small boat, と ties a cord. */
import { C } from './cast';
import type { Cut, CutDef, Piece } from './cut';
import { arc, brush, oval, smooth } from './paper';

export type Job = 'ga' | 'o' | 'ni' | 'to' | 'wa' | 'mo' | 'no';
const lamp = (id: string): Piece[] => [
  { id: `${id}ray`, z: -22, p: smooth([[-0.16, 0, 1], [0.16, 0, 1], [1.05, -3.52, 1], [0.6, -3.62], [-0.6, -3.62], [-1.05, -3.52, 1]], 0.5), c: '#fff1cb', off: true, part: 1 },
  { id, z: 4, p: smooth([[-0.05, 0.42, 1], [0.05, 0.42, 1], [0.08, 0.26], [0.30, 0.02, 1], [-0.30, 0.02, 1], [-0.08, 0.26]], 0.08), c: C.vermilion, off: true, part: 0, deco: [{ p: oval(0, 0.0, 0.17, 0.09), c: C.lantern, kind: 'emissive' }, { p: brush([[-0.20, 0.10], [0.20, 0.10]], 0.025, { blunt: 0.8 }), c: C.gold }] },
];
const hook = (id: string): Piece => ({ id, z: 5, p: [[-0.014, 0], [0.014, 0], [0.014, 3.6], [-0.014, 3.6]], c: C.woodDeep, off: true, deco: [{ p: arc(0.09, 0.0, 0.10, 178, 372, 0.05), c: C.gold }, { p: smooth([[0.16, 0.05], [0.24, -0.02, 1], [0.20, 0.10, 1]], 0.1), c: C.gold }, { p: oval(0, 0.16, 0.05), c: C.vermilion }] });
export const TOOLS: CutDef = {
  id: 'tools', w: 1, h: 1, mass: 0, gait: 'float', speed: 1, stride: 1, spots: {},
  pieces: [
    ...lamp('lampA'), ...lamp('lampB'), hook('hookA'), hook('hookB'),
    { id: 'boat', z: 16, p: smooth([[-0.95, 0.20, 1], [-0.45, 0.08], [0.45, 0.08], [0.95, 0.20, 1], [0.70, -0.10], [-0.70, -0.10]], 0.1), c: C.wood, kind: 'wood', off: true, deco: [{ p: brush([[-0.78, 0.10], [0, 0.0], [0.78, 0.10]], 0.03), c: C.woodDeep }] },
    ...[0, 1, 2, 3, 4].map((i): Piece => ({ id: `dash${i}`, z: 12, p: brush([[-0.15, 0], [0.15, 0]], 0.075, { blunt: 0.5 }), c: C.lantern, kind: 'emissive', off: true })),
    { id: 'cord', z: 14, p: brush([[-1, 0.04], [-0.5, -0.10], [0, -0.14], [0.5, -0.10], [1, 0.04]], 0.075, { blunt: 0.8, n: 14 }), c: C.peony, off: true, deco: [{ p: smooth([[-0.10, -0.08], [0, -0.13], [0.10, -0.08], [0.16, -0.24], [0, -0.15], [-0.16, -0.24]], 0.05), c: C.peony }] },
  ],
};

interface Tool { id: string; k: number; x: number; y: number; w: number; c: Cut | null }
/** Where a job shows. update() finds out who has which job, the pose hook writes it into the joints. */
export class Jobs {
  /** Out of sight while the play runs. */
  hidden = false;
  readonly light = { x: 0, k: 0 };
  private readonly t: Record<'lampA' | 'lampB' | 'hookA' | 'hookB' | 'boat' | 'cord', Tool>;
  constructor(readonly tools: Cut, more: () => void = () => { /* nothing else */ }) {
    const T = (id: string): Tool => ({ id, k: 0, x: 0, y: 0, w: 1, c: null });
    this.t = { lampA: T('lampA'), lampB: T('lampB'), hookA: T('hookA'), hookB: T('hookB'), boat: T('boat'), cord: T('cord') };
    tools.show(); tools.stiff = 1; tools.pose = () => { this.write(); more(); };
  }
  update(dt: number, who: ReadonlyMap<Cut, Job>): void {
    const t = this.t; t.lampA.c = t.lampB.c = t.hookA.c = t.hookB.c = t.boat.c = t.cord.c = null;
    let tie: Cut | null = null, other: Cut | null = null, last: Cut | null = null;
    if (!this.hidden) for (const [c, j] of who) {
      if (tie && !other && last === tie) other = c;
      if (j === 'ga' || j === 'wa' || j === 'mo') { if (t.lampA.c) t.lampB.c = c; else t.lampA.c = c; } else if (j === 'o') { if (t.hookA.c) t.hookB.c = c; else t.hookA.c = c; } else if (j === 'ni') t.boat.c = c; else if (j === 'to') tie = c;
      last = c;
    }
    // tied together: whatever falls on one falls on both
    if (tie && other) { if (t.lampA.c === other && !t.lampB.c) t.lampB.c = tie; else if (t.hookA.c === other && !t.hookB.c) t.hookB.c = tie; }
    this.ease(dt, t.lampA, 3.55); this.ease(dt, t.lampB, 3.55); this.ease(dt, t.hookA, -1); this.ease(dt, t.hookB, -1); this.ease(dt, t.boat, 0.02);
    const q = t.cord; q.k += ((tie && other ? 1 : 0) - q.k) * (1 - Math.exp(-dt * 9));
    if (tie && other) { q.x = (tie.x + other.x) / 2; q.y = 0.62; q.w = Math.max(0.25, Math.abs(tie.x - other.x) / 2 - 0.15); }
    this.light.x = t.lampA.x; this.light.k = t.lampA.k;
  }
  private ease(dt: number, q: Tool, y: number): void {
    const f = 1 - Math.exp(-dt * 11), c = q.c, fresh = q.k < 0.02;
    q.k += ((c && c.visible ? 1 : 0) - q.k) * (1 - Math.exp(-dt * 8));
    if (!c) return;
    const ty = y >= 0 ? y : c.y + c.lift + c.def.h * c.sizeNow * 0.92;
    if (fresh) { q.x = c.x; q.y = ty; } else { q.x += (c.x - q.x) * f; q.y += (ty - q.y) * f; }
  }
  private write(): void {
    const j = this.tools.j, T = this.tools.t, t = this.t;
    for (const id of ['lampA', 'lampB'] as const) { const q = t[id], on = q.k > 0.02, s = id === 'lampB' ? 1 : 0, l = j[id], r = j[id === 'lampA' ? 'lampAray' : 'lampBray']; l.x = r.x = q.x; l.y = q.y + (1 - q.k) * 1.2; r.y = q.y; l.rz = Math.sin(T * 1.4 + s) * 0.05; l.sx = l.sy = on ? 1 : 0; r.sx = on ? q.k * 0.95 : 0; r.sy = on ? q.k : 0; }
    for (const id of ['hookA', 'hookB'] as const) { const q = t[id], on = q.k > 0.02 ? 1 : 0, h = j[id]; h.x = q.x; h.y = q.y + (1 - q.k) * 2.6; h.rz = Math.sin(T * 1.8) * 0.04; h.sx = h.sy = on; }
    const b = t.boat, bj = j.boat; bj.x = b.x; bj.y = b.y - (1 - b.k) * 0.5 + Math.sin(T * 2) * 0.02; bj.rz = Math.sin(T * 1.5) * 0.04; bj.sx = bj.sy = b.k > 0.02 ? 1 : 0;
    const q = t.cord, qj = j.cord; qj.x = q.x; qj.y = q.y; qj.sx = q.k > 0.02 ? q.w * q.k : 0; qj.sy = q.k > 0.02 ? 1 : 0;
  }
}
