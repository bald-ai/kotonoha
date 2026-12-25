/**
 * a2e: sun and rain at the same time. Along the edge of the rock, where nobody was a moment ago, goes a row of lanterns with ears: the fox's wedding.
 * Two drawings, only while it passes. parade.go() resolves when the last lantern has gone.
 */
import type { InstancedMesh, Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, type Brush, type Geo } from '../kit/geo';

const N = 9, FROM = -13.2, TO = -5.6, Z = -0.75, GAP = 0.88, PACE = 0.72, BIG = 1.42;
/** A small fox that walks upright today, in its best coat. */
function guest(g: Geo, coat: string, bride: boolean): void {
  const w: Brush = { kind: 'paper', word: CH_ALWAYS, color: '#fffaf0', line: 'normal' };
  g.lathe([[0, 0], [0.13, 0], [0.12, 0.10], [0.075, 0.30], [0.05, 0.36], [0, 0.37]], { sides: 10, kind: 'cloth', word: CH_ALWAYS, color: coat, line: 'normal' }); g.lathe([[0.112, 0.13], [0.105, 0.17], [0.098, 0.20]], { sides: 10, kind: 'cloth', word: CH_ALWAYS, color: bride ? '#d9b04a' : '#e9dcc0', line: 'thin' });
  g.group(() => { g.sphere(0.082, { ...w, seg: 9 }).scale(1, 0.92, 1).move(0, 0.43, 0); g.cone(0.042, 0.12, { ...w, sides: 6 }).rotZ(-Math.PI / 2).move(0.05, 0.415, 0.0); }, { oneId: true }); g.sphere(0.013, { seg: 6, kind: 'ink', word: CH_ALWAYS, color: '#1b191d', id: 0 }).move(0.172, 0.415, 0.0);
  if (bride) g.lathe([[0.125, 0.44], [0.115, 0.52], [0.06, 0.575], [0, 0.59]], { ...w, sides: 12 }); else for (const e of [-1, 1]) g.cone(0.030, 0.095, { ...w, sides: 4 }).move(-0.02, 0.485, e * 0.045); g.tube([[-0.09, 0.08, 0], [-0.20, 0.10, 0], [-0.25, 0.22, 0]], (t) => 0.036 * Math.sin(0.5 + t * 2.4), { ...w, sides: 6 });
}
export class Parade {
  private readonly row: InstancedMesh; private readonly bride: Mesh; private t = -1; private done: (() => void) | null = null;
  constructor(readonly ctx: SceneCtx) {
    const g = ctx.geo(490); guest(g, '#3f4a7c', false); g.rod([0.10, 0.22, 0.10], [0.22, 0.78, 0.10], 0.010, { sides: 4, kind: 'wood', word: CH_ALWAYS, color: '#6d4a3a', line: 'thin' }); g.sphere(1, { seg: 11, kind: 'emissive', word: CH_ALWAYS, color: '#ffc45a', line: 'normal' }).scale(0.075, 0.095, 0.075).move(0.23, 0.67, 0.10);
    this.row = ctx.instances(g, Array.from({ length: N }, () => ({ at: [0, -60, 0] as const })), { live: true, shadow: false }); this.row.frustumCulled = false; this.row.visible = false;
    const b = ctx.geo(491); guest(b, '#fffaf0', true); b.rod([-0.06, 0.3, -0.10], [-0.04, 0.98, -0.10], 0.011, { sides: 4, kind: 'wood', word: CH_ALWAYS, color: '#6d4a3a', line: 'thin' }); b.lathe([[0.34, 0.86], [0.24, 0.95], [0.10, 1.01], [0, 1.03]], { sides: 14, kind: 'paper', word: CH_ALWAYS, color: '#d9583a', line: 'normal' }).move(-0.03, 0, -0.10); this.bride = ctx.prop(b, { shadow: false }); this.bride.visible = false;
    ctx.onUpdate((dt) => { if (this.t >= 0) this.step(dt); });
  }
  get on(): boolean { return this.t >= 0; }
  go(): Promise<void> { this.t = 0; this.row.visible = this.bride.visible = true; return new Promise((r) => { this.done = r; }); }
  private step(dt: number): void {
    const before = Math.floor(this.t * 1.5); this.t += dt; if (Math.floor(this.t * 1.5) > before) audio.sfx('foxstep', { gain: 0.25, pan: -0.5 }); const M = this.row.instanceMatrix.array as Float32Array, end = TO + N * GAP; let last = FROM;
    for (let i = 0; i <= N; i++) { // number four is the bride
      const x = FROM + this.t * PACE * 1.4 - i * GAP, k = Math.max(0, Math.min(1, (x - FROM) / 0.6)) * Math.max(0, Math.min(1, (TO - x) / 0.6)), h = Math.abs(Math.sin(this.t * 4.7 + i * 1.3)) * 0.045, s = (i % 3 === 1 ? 0.92 : 1.02) * k * BIG, a = 0.05 * Math.sin(this.t * 4.7 + i * 1.3); last = x;
      if (i === 4) { this.bride.position.set(x, 0.06 + h, Z); this.bride.scale.setScalar(Math.max(0.0001, 1.08 * k * BIG)); this.bride.rotation.z = a; continue; } const o = (i > 4 ? i - 1 : i) * 16; M[o] = Math.cos(a) * s; M[o + 1] = Math.sin(a) * s; M[o + 4] = -Math.sin(a) * s; M[o + 5] = Math.cos(a) * s; M[o + 10] = s; M[o + 12] = x; M[o + 13] = 0.06 + h; M[o + 14] = Z; M[o + 15] = 1; }
    void end; if (last > TO) { this.t = -1; this.row.visible = this.bride.visible = false; this.done?.(); this.done = null; }
  }
}
