/**
 * a1d, two small things that a stroke makes: a pine that is a book (本), and a basin that is ice (氷).
 *   The book: his sketches. One word on every page, each time bigger, and on the last page two very long lines. Nobody says what they are.
 */
import type { Mesh } from 'three';
import { Puppet, Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { basin } from '../kit/arch';
import { Geo, clamp, rng, type V3 } from '../kit/geo';
import type { Stage } from '../kit/stage';

const RIG = new Rig([['all', null, [0, 0, 0]], ['left', 'all', [0, 0, 0]], ['right', 'all', [0, 0, 0]], ['page', 'all', [0, 0, 0.05]], ['sticks', 'all', [0, 0, 0.09]]] as const);
const W = 0.98, H = 1.30, SIZES = [0.16, 0.34, 0.62, 0.96];
export class Book {
  readonly body: Puppet<'all' | 'left' | 'right' | 'page' | 'sticks'>; private readonly g: InkGlyphs; open = 0; private k = -0; private t = -0; page = 0; private flip = -0; private readonly at: V3; onPage: (n: number) => void = () => undefined;
  constructor(ctx: SceneCtx, at: V3, word: number) {
    this.at = at; const g = new Geo(71), id = RIG.id, r = rng(4);
    for (const s of [-1, 1] as const) {
      const j = s < 0 ? id.left : id.right; g.box(W + 0.05, H + 0.10, 0.05, { bevel: 0.015, joint: j, kind: 'wood', color: '#7a4f3a', word, line: 'normal' }).move(s * (W + 0.05) / 2, -(H + 0.10) / 2, -0.04);
      g.box(W, H, 0.06, { bevel: 0.01, joint: j, kind: 'paper', color: '#f7eed8', word, line: 'normal' }).move(s * W / 2, -H / 2, 0.01); for (let i = 0; i < 3; i++) g.box(W * 0.98, 0.006, 0.066, { joint: j, kind: 'paper', color: '#cdbf9f', word, line: 'thin', id: 0 }).move(s * W / 2, -H / 2 + 0.03 + i * 0.012, 0.012);
    }
    g.box(W * 0.97, H * 0.97, 0.008, { joint: id.page, kind: 'paper', color: '#fbf4e2', word, line: 'normal' }).cuts(5, 'x').move(W * 0.485, -H * 0.485, 0);
    // two very long lines, right across both pages. They have been looked at so often that the paper is worn there
    for (const s of [0, 1]) g.box(1.72, 0.035 + 0.008 * s, 0.012, { joint: id.sticks, bevel: 0.004, kind: 'letter', color: '#2a2024', word, line: 'thin' }).taper(0.7, 'x').move(0.01, 0.10 - s * 0.20, 0).rotZ(0.03 - 0.02 * s);
    for (let i = 0; i < 12; i++) g.ico(r.range(0.05, 0.11), 1, { joint: id.sticks, kind: 'paper', color: '#e9dcc0', word, id: 0, line: 'thin' }).scale(1.6, 0.9, 0.06).move(r.range(-0.8, 0.8), r.range(-0.3, 0.3), -0.012);
    this.body = new Puppet(RIG, g.bake()); ctx.scene.add(this.body.mesh); ctx.own({ dispose: () => this.body.dispose() }); this.g = ink.signs(ctx, 2); for (let i = 0; i < 2; i++) this.g.add('大', { position: [0, -50, 0], size: 0.2, opacity: 0, style: 'ink' }); this.body.visible = false;
  }
  snap(): void { this.k = this.open; this.page = 4; this.t = 9; }
  /** From the beginning again. */
  begin(): void { this.page = 0; this.t = 0; }
  update(dt: number): void {
    this.k += (this.open - this.k) * (1 - Math.exp(-dt * 5)); if (this.k < 0.004 && !this.open) { if (this.body.visible) { this.body.visible = false; this.g.setOpacity(0, 0); this.g.setOpacity(1, 0); } return; }
    this.body.visible = true; const k = this.k, j = this.body.j; this.t += dt; if (this.open && k > 0.8 && this.page < 4 && this.t > 1.5) { this.t = 0; this.page++; this.flip = 1; this.onPage(this.page); }
    this.flip = Math.max(0, this.flip - dt / 0.55); const f = this.flip, u = 1 - f, a = u * u * (3 - 2 * u);
    j.left.ry = 1.5 * (1 - k) + 0.10; j.right.ry = -1.5 * (1 - k) - 0.10; j.page.ry = f > 0 ? -Math.PI * a - 0.10 + 0.2 * a : -0.10; j.page.sx = f > 0 ? 1 : 0.0001; j.all.sx = j.all.sy = j.all.sz = clamp(k * 1.2, 0.01, 1); j.all.y = 0.05 * Math.sin(this.t * 1.1);
    const last = this.page >= 4 ? 1 : 0; j.sticks.sx = last && f < 0.6 ? 1 : 0.0001; j.sticks.sy = j.sticks.sx; j.sticks.z = last ? 0 : -0.2; this.body.place(AT3.set(this.at), 0.10, 1);
    const n = Math.min(3, this.page), s = SIZES[n], prev = n > 0 ? SIZES[n - 1] : 0, on = last ? 0 : k > 0.9 ? 1 : 0; this.put(0, W / 2, s, on * (f > 0.55 ? 0 : 1)); this.put(1, -W / 2, prev, on * (prev && f < 0.35 ? 1 : 0));
  }
  private put(i: number, x: number, size: number, o: number): void { P[0] = this.at[0] + x; P[1] = this.at[1] + 0.05 * Math.sin(this.t * 1.1); P[2] = this.at[2] + 0.075; this.g.place(i, P, undefined, Math.max(0.01, size)); this.g.setOpacity(i, o); }
}
const P: [number, number, number] = [0, 0, 0], AT3 = { x: 0, y: 0, z: 0, set(v: V3) { this.x = v[0]; this.y = v[1]; this.z = v[2]; return this; } };

/** A basin beside the sign 水. With one dot more it is ice, and the fox finds out. */
export class Ice {
  readonly mesh: Mesh; on = 0; private k = -0; constructor(ctx: SceneCtx, st: Stage, readonly at: V3, word: number) {
    st.put(basin, { r: 0.52, h: 0.46, word, spout: false }, at); const g = new Geo(72), r = rng(8);
    g.cyl(0.47, 0.44, 0.10, { sides: 14, kind: 'glass', color: '#bfe0ee', word, line: 'normal', bevel: 0.02 }); for (let i = 0; i < 7; i++) { const a = r.range(0, 6.28), q = r.range(0.05, 0.30), h = r.range(0.14, 0.36); g.prism(5, r.range(0.05, 0.10), h, { top: 0.02, kind: 'glass', color: '#d9eef6', word, line: 'normal' }).rotZ(r.range(-0.35, 0.35)).move(Math.cos(a) * q, 0.07, Math.sin(a) * q); }
    this.mesh = ctx.prop(g); this.mesh.position.set(at[0], at[1] + 0.40, at[2]); this.mesh.visible = false;
  }
  snap(): void { this.k = this.on; }
  update(dt: number): void { this.k += (this.on - this.k) * (1 - Math.exp(-dt * 9)); const k = this.k; this.mesh.visible = k > 0.01; if (k > 0.01) this.mesh.scale.set(0.6 + 0.4 * k, k, 0.6 + 0.4 * k); }
}
