/** II-1: the things of the ferry that can be used: the crank with its two marks, the anchor, the tiny board at the boulder, and the bars of mist that slide in when the ferry gets lost. */
import { Vector3, type Mesh } from 'three';
import { INK, PIGMENT } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { curve, type V3 } from '../kit/geo';
import { anchor, Rope } from './a2s1.cast';
import { board } from './a2s1.land';
import { AT, DECK } from './a2s1.plan';

const P = PIGMENT;

/** A stone with 上 at the top, 下 at the foot, and a lever that points at one of them. Behind it an arm over the water, and on the rope an anchor. */
export class Crank {
  readonly lever: Mesh; readonly iron: Mesh; readonly line: Mesh; readonly rope: Rope;
  /** 0 = down, 1 = up. */
  k = 0; private seen = -1; readonly hub: V3 = [AT.crank[0], AT.crank[1] + 0.80, AT.crank[2] + 0.20]; readonly pos = new Vector3(AT.crank[0], AT.crank[1] + 0.8, AT.crank[2] + 0.2);
  /** Where the crab holds on: the anchor. */
  readonly hook = new Vector3();
  constructor(readonly ctx: SceneCtx, word: number) {
    const g = ctx.geo(81), [x, y, z] = AT.crank, [dx, dy, dz] = AT.davit;
    g.group(() => {
      g.plate([[-0.42, 0], [0.42, 0], [0.45, 1.05], [0.34, 1.50], [0.06, 1.62], [-0.30, 1.52], [-0.44, 1.10]], 0.26, { color: '#363b43', kind: 'stone', bevel: 0.06 }).cuts(3).noise(0.03, 1.4, 3).tint((_x, q) => (q > 1.46 ? P.moss : undefined)).shade(0.55, 1).move(0, -0.02, 0);
      g.cyl(0.17, 0.17, 0.10, { sides: 16, color: '#7b6a58', kind: 'wood', bevel: 0.02 }).rotX(Math.PI / 2).move(0, 0.80, 0.14); g.cyl(0.055, 0.055, 0.20, { sides: 10, color: INK.slate, kind: 'metal' }).rotX(Math.PI / 2).move(0, 0.80, 0.14);
      g.cyl(0.21, 0.21, 0.42, { sides: 14, color: '#c9a25c', kind: 'straw', bevel: 0.04 }).rotX(Math.PI / 2).move(0.04, 0.95, -0.42); // the drum
    }, { word }).move(x, y, z);
    // the arm over the water
    g.group(() => { g.beam([x + 0.62, y - 0.1, z - 0.55], [x + 0.62, dy + 0.02, z - 0.55], 0.13, 0.13, { kind: 'wood', color: '#6d4d3a' }); g.beam([x + 0.42, dy, z - 0.55], [dx + 0.18, dy + 0.04, dz], 0.12, 0.12, { kind: 'wood', color: '#6d4d3a' }); g.beam([x + 0.62, dy - 0.75, z - 0.55], [dx - 0.35, dy - 0.02, dz], 0.08, 0.08, { kind: 'wood', color: '#6d4d3a' }); g.cyl(0.13, 0.13, 0.07, { sides: 12, color: INK.slate, kind: 'metal' }).rotX(Math.PI / 2).move(dx, dy - 0.13, dz + 0.03); g.rod([x + 0.04, y + 1.12, z - 0.42], [dx - 0.05, dy - 0.02, dz], 0.022, { sides: 5, color: '#c9a25c', kind: 'straw', line: 'thin' }); }, { word });
    ctx.add(g);
    const l = ctx.geo(82); l.group(() => { l.beam([0, -0.10, 0], [0, 0.46, 0], 0.075, 0.055, { color: '#8a5a3c', kind: 'wood', bevel: 0.012 }); l.cone(0.085, 0.17, { sides: 4, color: P.vermilion, kind: 'wood' }).rotY(Math.PI / 4).move(0, 0.44, 0); l.cyl(0.026, 0.026, 0.22, { sides: 7, color: '#5a3a2c', kind: 'wood' }).rotX(Math.PI / 2).move(0, 0.34, 0.03); }, { word, line: 'use' });
    this.lever = ctx.prop(l, { shadow: false }); this.lever.position.set(this.hub[0], this.hub[1], this.hub[2] + 0.05); this.lever.name = 'lever';
    const a = ctx.geo(83); anchor(a, word); this.iron = ctx.prop(a, { shadow: false }); this.iron.name = 'anchor';
    const t = ctx.geo(84); t.cyl(0.022, 0.022, 1, { sides: 5, color: '#c9a25c', kind: 'straw', word, line: 'thin' }).move(0, -1, 0); this.line = ctx.prop(t, { shadow: false }); this.line.position.set(dx, dy - 0.2, dz);
    this.rope = new Rope(ctx, word); this.set(0);
  }
  set(k: number): void { this.k = k; }
  update(dt: number, t: number): void {
    const k = this.k; if (k !== this.seen) { this.seen = k; this.lever.rotation.z = Math.PI * (1 - k) + 0.06; }
    const [dx, dy, dz] = AT.davit, y = -1.9 + 2.75 * k, sw = Math.sin(t * 1.4) * 0.05 * k; this.iron.position.set(dx + sw, y, dz); this.iron.rotation.set(0, t * 0.25 * k + 0.4, sw * 0.6); this.line.scale.y = Math.max(0.05, dy - 0.2 - y - 0.86); this.line.rotation.z = sw * 0.35; this.hook.set(dx + sw, y + 0.34, dz + 0.12); this.rope.update(dt, t);
  }
}

/** The tiny board next to the boulder: its own thing, because it goes under when the boulder gets up. */
export function tinyBoard(ctx: SceneCtx, word: number, size: number): Mesh { const g = ctx.geo(85); board(g, [0, 0, 0], 1, size, { word, foot: -2.0 }); const m = ctx.prop(g, { shadow: false }); m.position.set(...AT.me); m.name = 'tiny board'; return m; }

/** Bars of mist as in old picture scrolls: they cover what nobody needs to see. */
export class Bars {
  k = 0; private c = 0; private readonly l: Mesh; private readonly r: Mesh;
  constructor(ctx: SceneCtx, word: number) {
    const make = (seed: number, list: readonly (readonly [number, number, number, number, number])[]) => { const g = ctx.geo(seed); g.group(() => { for (const [x, y, z, w, h] of list) { const n = 9, p: V3[] = []; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const a = (s > 0 ? -Math.PI / 2 : Math.PI / 2) + (i / n) * Math.PI; p.push([x + s * (w / 2 - h / 2) + Math.cos(a) * h / 2, y + Math.sin(a) * h / 2, z]); } g.poly(p, { double: true }); } }, { kind: 'cloud', color: '#c3d2e4', line: 'thin', word, id: 0 }); const m = ctx.prop(g, { shadow: false }); m.visible = false; return m; };
    this.r = make(86, [[13.5, 0.55, -6.3, 13, 1.35], [11.8, 1.55, -6.6, 9.5, 1.15], [15.2, 2.45, -6.9, 9, 1.0], [12.5, 3.2, -7.2, 5.5, 0.8]]);
    this.l = make(87, [[-6.4, 0.5, -7.2, 10.5, 1.25], [-4.6, 1.45, -7.5, 7.6, 1.1], [-7.4, 2.3, -7.8, 7.2, 0.95], [-5.2, 3.0, -8.0, 4.2, 0.75]]);
  }
  update(dt: number, t: number): void { this.c += (this.k - this.c) * (1 - Math.exp(-dt * 2.4)); const c = this.c, on = c > 0.01; this.l.visible = this.r.visible = on; if (!on) return; this.r.position.x = (1 - c) * 22 + Math.sin(t * 0.3) * 0.3; this.l.position.x = -(1 - c) * 24 + Math.sin(t * 0.27 + 2) * 0.3; }
}
void curve; void DECK;
