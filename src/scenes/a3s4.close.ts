/**
 * III-4, the close-up: two mittens, a blank envelope, and the smallest flame in town. A little set of its own, far above the market in the
 * dark, so that the picture can be composed without anything of the square in the way. Used three times: スキ, ラッキー, and her name.
 */
import { Mesh, Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import type { Shot } from '../core/camera';
import { CH, } from '../chars/channels';
import { circle, curve, Geo, TAU, type V3 } from '../kit/geo';
import { C } from './a3s4.plan';
import { G, type Lamp, type LampLetters, type Lights } from './a3s4.lamps';
import { WarmPaper } from './a3s4.paper';

/** Middle of the set. The camera looks along -Z, 4.14 m away: 2.6 x 1.46 m fit into the picture. */
export const AT: V3 = [0, 60, 40];
export const CLOSE: Record<'warm' | 'warmer', Shot> = {
  warm: { look: [AT[0], AT[1], AT[2]], yaw: 0, pitch: 1.5, fov: 20, frame: [2.6, 1.46], parallax: 0.6, tall: { frame: [1.25, 2.1] } },
  warmer: { look: [AT[0], AT[1] - 0.03, AT[2]], yaw: 0, pitch: 1.5, fov: 20, frame: [2.36, 1.325], parallax: 0.6, tall: { frame: [1.15, 1.95] } },
};

/** How far behind the paper the signs of the market hang. */
const FAR = 9.4;

export class CloseUp {
  readonly paper: WarmPaper;
  /** Her mittens, left and right of the paper. */
  readonly hands: [Mesh, Mesh];
  /** Chika's gloves around Noel. */
  readonly gloves: Mesh;
  /** An iron bowl of embers instead of Noel, for the seller's slip. */
  readonly bowl: Mesh;
  /** Signs in the dark: the ones she knows the letters from. */
  readonly homes: Lamp[][] = [];
  constructor(readonly ctx: SceneCtx, L: Lights) {
    this.paper = new WarmPaper(ctx);
    const mitten = (s: 1 | -1): Geo => {
      const g = new Geo(96 + s);
      g.group(() => {
        g.sphere(0.118, { seg: 18 }).scale(0.86, 1.12, 0.52).rotZ(s * 0.28).move(s * 0.045, 0.035, -0.045);           // the hand, behind the paper
        g.tube(curve([[s * 0.075, -0.045, 0.0], [s * 0.05, 0.03, 0.05], [-s * 0.005, 0.085, 0.062], [-s * 0.055, 0.105, 0.05]], 9), (t) => 0.043 - 0.010 * t + 0.008 * Math.sin(t * 3), { sides: 12 });   // the thumb, in front
      }, { color: '#f6efe0', kind: 'cloth', word: CH.dress, oneId: true, line: 'bold' });
      g.cyl(0.088, 0.094, 0.07, { sides: 16, color: '#f4e7cb', kind: 'cloth', word: CH.dress, bevel: 0.02 }).rotZ(s * 0.42).move(s * 0.115, -0.105, -0.02);
      g.tube(curve([[s * 0.11, -0.095, -0.02], [s * 0.22, -0.32, -0.01], [s * 0.42, -0.66, 0.02], [s * 0.66, -1.06, 0.05], [s * 0.95, -1.55, 0.08]], 14), (t) => 0.10 + 0.085 * t, { sides: 14, color: '#e2a93b', kind: 'cloth', word: CH.dress });
      return g;
    };
    this.hands = [ctx.prop(mitten(-1), { shadow: false }), ctx.prop(mitten(1), { shadow: false })];
    const g = new Geo(99);
    for (const s of [-1, 1]) {
      g.group(() => {
        g.sphere(0.10, { seg: 14 }).scale(0.95, 0.72, 0.8).rotZ(s * 0.5).move(s * 0.125, -0.02, 0.03);
        for (let i = 0; i < 4; i++) g.sphere(0.036, { seg: 9 }).scale(0.8, 1.7, 0.85).rotZ(s * (0.55 - i * 0.13)).move(s * (0.175 - i * 0.034), 0.062 - i * 0.005, 0.07 - i * 0.016);
        g.sphere(0.034, { seg: 9 }).scale(0.8, 1.5, 0.8).rotZ(-s * 0.35).move(s * 0.075, 0.045, 0.115);
      }, { color: '#ffffff', kind: 'cloth', word: C.chika, oneId: true, line: 'bold' });
      g.cyl(0.075, 0.082, 0.05, { sides: 14, color: '#f0c35a', kind: 'cloth', word: C.chika, bevel: 0.015 }).rotZ(-s * 0.7).move(s * 0.19, -0.075, 0.01);
      g.tube(curve([[s * 0.20, -0.09, 0], [s * 0.34, -0.24, 0], [s * 0.42, -0.48, 0.02]], 8), (t) => 0.082 + 0.03 * t, { sides: 12, color: '#27406e', kind: 'cloth', word: C.chika });
    }
    this.gloves = ctx.prop(g, { shadow: false });
    const b = new Geo(98);
    b.lathe([[0.2, -0.16], [0.36, -0.12], [0.5, 0.0], [0.53, 0.02], [0.5, 0.05], [0.4, -0.03], [0, -0.05]], { sides: 24, color: '#3d3f4a', kind: 'metal', line: 'bold', word: 63 });
    b.tube(circle(0.52, 22).map((p) => [p[0], 0.03, p[1]] as V3), 0.02, { closed: true, sides: 6, color: '#55586a', kind: 'metal', word: 63 });
    this.bowl = ctx.prop(b, { shadow: false });
    // behind it all: the market with its lights turned low, as one dark picture
    const d = new Geo(94), D: V3 = [AT[0], AT[1], AT[2] - 17.5];
    d.sheet(16, 10, (u, v) => [D[0] + (u - 0.5) * 34, D[1] + 8.5 - v * 17, D[2] - 3 + ((u - 0.5) * 3) ** 2 * 0.6], { color: '#10182f', kind: 'metal', word: 63, id: 0 }).flip().tint((_x, y) => { const t = Math.max(0, Math.min(1, (y - D[1] + 5) / 11)); return [0.25 - 0.15 * t, 0.36 - 0.21 * t, 0.74 - 0.36 * t]; });
    const sil = (x: number, y: number, w: number, hh: number, roof: number, c: string): void => { d.group(() => { d.plate([[-w / 2, -6], [w / 2, -6], [w / 2, hh], [w / 2 + 0.3, hh], [w * 0.18, hh + roof], [-w * 0.18, hh + roof], [-w / 2 - 0.3, hh], [-w / 2, hh]], 0.05, { color: c, kind: 'metal', word: 63, id: 0 }); d.sheet(8, 2, (u, v) => { const q = (u - 0.5) * 2, top = Math.abs(q) < 0.31 ? hh + roof : hh + roof * (1 - (Math.abs(q) - 0.31) / 0.69); return [q * (w / 2 + 0.36), top + 0.02 + v * 0.26 * (1 - q * q * 0.55), 0.06]; }, { color: '#3b4a70', kind: 'metal', word: 63, id: 0, double: true }); }).move(D[0] + x, D[1] + y, D[2]); };
    sil(-0.15, -3.15, 4.9, 0.7, 0.55, '#1a2750');       // the house between them, or the sky stands there like a window
    sil(-6.3, -2.3, 4.2, 1.0, 0.9, '#1c2a55'); sil(-2.9, -2.9, 2.4, 0.9, 0.6, '#182449'); sil(6.0, -2.4, 4.0, 1.0, 0.8, '#1c2a55'); sil(2.7, -3.0, 2.2, 0.9, 0.6, '#182449'); sil(-9.6, -2.6, 2.6, 0.9, 0.7, '#152042'); sil(9.4, -2.7, 2.6, 0.9, 0.7, '#152042');
    ctx.add(d, { shadow: false }).frustumCulled = true;
    // soft lights far away in the dark, out of focus
    let k = 7; const r = (): number => { k = (k * 16807) % 2147483647; return k / 2147483647; };
for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 11, y = -2.6 + r() * 2.4 + Math.abs(x) * 0.10; L.glow([AT[0] + x, AT[1] + y, AT[2] - 13 - r() * 4], 0.16 + r() * 0.34, r() < 0.2 ? '#c0508a' : r() < 0.6 ? '#ffae55' : '#ffd38a', G.cage, 0); }
    // strings of bulbs, soft: they hang from roof to roof and run together towards a tree one only guesses
    for (const [x0, y0, x1, y1, sag, n] of [[-9.6, -0.2, -5.6, 0.5, 0.7, 12], [-5.6, 0.5, -1.2, -0.7, 0.8, 13], [9.4, -0.1, 5.4, 0.6, 0.7, 12], [5.4, 0.6, 1.2, -0.8, 0.8, 13], [-8.2, -1.5, -3.4, -1.9, 0.35, 9], [8.4, -1.5, 3.6, -1.9, 0.35, 9]] as const) for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * sag; L.glow([AT[0] + x + (r() - 0.5) * 0.1, AT[1] + y, AT[2] - 15.5], 0.17 + r() * 0.10, i % 3 === 0 ? '#ff9a4e' : '#ffc873', G.cage, 0); }
    for (let i = 0; i < 40; i++) { const u = i / 40, w = 1.5 * u; L.glow([AT[0] + Math.sin(i * 2.4) * w, AT[1] + 1.55 - u * 3.6, AT[2] - 17], 0.13 + r() * 0.12, i % 4 === 0 ? '#ff9a4e' : '#ffd38a', G.cage, 0); }
    ctx.light([AT[0], AT[1] - 0.45, AT[2] + 0.42], { r: 0.92, color: '#ffb455', word: C.close });
    // the same flame, seen through somebody made of paper (the group of the button is dark up here)
    L.glow([AT[0] - 0.74, AT[1] - 0.36, AT[2] + 0.36], 0.46, '#ffa23c', G.button, 0); ctx.light([AT[0] - 0.62, AT[1] - 0.34, AT[2] + 0.62], { r: 0.62, color: '#ffb455', word: C.litHer });
    this.show(null);
  }
  show(what: 'name' | 'slip' | null): void {
    const on = what !== null; this.paper.mesh.visible = on; this.gloves.visible = what === 'name'; this.bowl.visible = what === 'slip'; for (const h of this.hands) h.visible = on;
  }
  /** Puts paper and hands where they belong. up = 0 lowered .. 1 held over the flame. */
  pose(up: number, breath = 0): void {
    const [x, y, z] = AT, h = this.paper.mesh.scale.y, w = this.paper.mesh.scale.x, m = this.paper.mesh, cy = y + 0.155 + (up - 1) * 0.55 + breath * 0.004;
    m.position.set(x, cy, z); m.rotation.set(-0.02, 0, -0.012 + breath * 0.003);
    this.hands[0].position.set(x - w / 2 - 0.012, cy - h * 0.27, z); this.hands[1].position.set(x + w / 2 + 0.012, cy - h * 0.25, z);
    this.gloves.position.set(x, y - 0.70 + breath * 0.003, z + 0.10); this.bowl.position.set(x, y - 0.70, z - 0.1);
  }
  /** The signs she will need. arrange() puts them beside their letters. */
  homesFor(letters: LampLetters, list: readonly { word: string; pick: number; y: number }[]): void {
    this.words = list; for (const h of list) this.homes.push(letters.text(h.word, { at: [AT[0], AT[1], AT[2] - FAR], size: 0.3, gap: 1.06, word: 63, color: '#ff9a3c', lit: 0 }));
  }
  private words: readonly { word: string; pick: number; y: number }[] = [];
  /** Left and right of the paper in turn, each at the height of its letter, and never cut by the edge of this window. On a phone held upright: above the paper, two in a row. */
  arrange(aspect: number): void {
    const up = aspect < 0.85, f = up ? CLOSE.warm.tall!.frame! : CLOSE.warm.frame!, hh = Math.max(f[1] / 2, f[0] / 2 / aspect), dist = hh / Math.tan((CLOSE.warm.fov! * Math.PI) / 360), k = (dist + FAR) / dist, half = hh * aspect * k, paper = (this.paper.mesh.scale.x / 2) * k, rows = Math.ceil(this.words.length / 2);
    this.words.forEach((h, i) => {
      const s = i % 2 ? 1 : -1, n = [...h.word].length; let x: number, y: number, size: number;
      if (up) { const y0 = 0.155 + this.paper.mesh.scale.y / 2 + 0.08, step = (hh - 0.20 - y0) / rows; size = Math.min(step * 0.74 * k, (half - 0.30) / (n * 1.06)); x = s * half * 0.49; y = AT[1] + (y0 + step * (rows - Math.floor(i / 2) - 0.5)) * k; }
      else { y = AT[1] + (h.y - AT[1]) * k * 0.94 + 0.1; const x0 = paper + (y < AT[1] - 0.6 ? 0.40 : 0.232) * k; size = Math.min(0.128 * k, (half - 0.155 * k - x0) / n); x = s * (x0 + (n * size * 1.06) / 2); }
      this.homes[i].forEach((l, q) => { l.pos.set(AT[0] + x + (q - (n - 1) / 2) * size * 1.06, y, AT[2] - FAR); l.size = size; l.touch(); });
    });
  }
  private static readonly v = new Vector3();
  noel(): V3 { const v = CloseUp.v.copy(this.gloves.position); return [v.x, v.y - 0.325, v.z - 0.02]; }
  static readonly NOEL = 0.62;
}
void TAU;
