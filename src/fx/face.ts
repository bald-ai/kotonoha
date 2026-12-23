/**
 * Face: for two seconds a stone has eyes. White paper eyes with an ink rim, one drop of ink for a pupil, lids, brows, a few mouths, blush, a drop of
 * sweat and the bubble of somebody fast asleep. One mesh for every face in the game; a joke only says how it looks right now.
 */
import type { Mesh } from 'three';
import { CH_ALWAYS, curve, Geo, TAU, type Col, type V2, type V3 } from '../kit/geo';
import { bakeProps, Cast, type Prop } from './cast';
import { clamp01, wave } from './curves';

const INK = '#1d181e', WHITE = '#fffdf6';
/** A tapered stroke of ink through points, flat towards the viewer. */
export function stroke(g: Geo, pts: readonly V3[], w: number, o: { color?: Col; n?: number; t0?: number; t1?: number; z?: number } = {}): void {
  let z0 = 0; for (const q of pts) z0 += q[2] / pts.length; const p = curve(pts.map((q): V3 => [q[0], q[1], q[2] - z0]), o.n ?? 8), t0 = o.t0 ?? 0.25, t1 = o.t1 ?? 0.35;
  g.tube(p, (t) => w * 0.5 * (0.35 + 0.65 * Math.min(1, t / t0)) * Math.min(1, 0.18 + (1 - t) / t1), { sides: 4, color: o.color ?? INK, kind: 'ink' }).scale(1, 1, 0.5).move(0, 0, z0 + (o.z ?? 0));
}
/** Flat round thing facing the viewer. */
export const disc = (g: Geo, rx: number, ry: number, color: Col, z = 0, kind: 'paper' | 'letter' | 'ink' | 'matte' | 'skin' | 'gold' = 'matte', n = 16) => g.sphere(1, { seg: n, color, kind }).scale(rx, ry, Math.min(rx, ry) * 0.22).move(0, 0, z);

/** Names of the joints. */
const J = { eyeL: 0, eyeR: 1, pupL: 2, pupR: 3, lidL: 4, lidR: 5, shutL: 6, shutR: 7, tightL: 8, tightR: 9, browL: 10, browR: 11, flat: 12, smile: 13, oh: 14, big: 15, wavy: 16, blushL: 17, blushR: 18, sweat: 19, bubble: 20 } as const;
const eye: Prop = (g) => { disc(g, 0.125, 0.165, WHITE, 0, 'letter', 18); }; // stays white in the shade and at night
const pupil: Prop = (g) => { disc(g, 0.078, 0.108, INK, 0.012, 'ink', 16); disc(g, 0.022, 0.028, WHITE, 0.04, 'ink', 8).move(0.026, 0.042, 0); };
/** Pivot at the upper edge of the eye: grows downwards. */
const lid: Prop = (g) => { const n = 12, pts: V2[] = []; for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI; pts.push([Math.cos(a) * 0.136, Math.sin(a) * 0.176 - 0.176]); } pts.push([0.136, -0.20], [0, -0.215], [-0.136, -0.20]); g.plate(pts, 0.03, { color: '#cfc6b4', kind: 'paper' }).move(0, 0, 0.055); };
const shut: Prop = (g) => stroke(g, [[-0.135, 0.02, 0], [-0.07, -0.045, 0.01], [0.07, -0.045, 0.01], [0.135, 0.02, 0]], 0.05, { t0: 0.3, t1: 0.3 });
const tight = (d: number): Prop => (g) => { stroke(g, [[-0.11 * d, 0.105, 0], [0, 0.05, 0.01], [0.105 * d, -0.005, 0.01]], 0.048, { t1: 0.6 }); stroke(g, [[-0.11 * d, -0.115, 0], [0, -0.06, 0.01], [0.105 * d, -0.005, 0.01]], 0.048, { t1: 0.6 }); };
const brow: Prop = (g) => stroke(g, [[-0.12, -0.012, 0], [-0.03, 0.022, 0.01], [0.06, 0.018, 0.01], [0.125, -0.02, 0]], 0.062, { t0: 0.15, t1: 0.7 });
const flat: Prop = (g) => stroke(g, [[-0.1, 0, 0], [0, 0.008, 0.01], [0.1, -0.004, 0]], 0.036);
const smile: Prop = (g) => stroke(g, [[-0.125, 0.035, 0], [-0.06, -0.03, 0.01], [0.06, -0.03, 0.01], [0.125, 0.035, 0]], 0.042);
const oh: Prop = (g) => { disc(g, 0.062, 0.076, '#5b2530', 0, 'ink', 12); };
/** AAA: pivot at the upper lip. */
const big: Prop = (g) => {
  const out: V2[] = [], n = 20; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; out.push([Math.cos(a) * 0.24 * (1 + 0.08 * Math.sin(a)), Math.sin(a) * 0.2 - 0.2]); }
  g.plate(out, 0.03, { color: '#8a2636', kind: 'skin' }); disc(g, 0.15, 0.09, '#e2707a', 0.02).move(0, -0.31, 0); const t: V2[] = [[-0.15, -0.045], [-0.1, -0.012], [0.1, -0.012], [0.15, -0.045], [0.12, -0.075], [-0.12, -0.075]]; g.plate(t, 0.03, { color: WHITE, kind: 'letter' }).move(0, 0, 0.012);
};
const wavy: Prop = (g) => stroke(g, [[-0.14, 0, 0], [-0.085, 0.028, 0.01], [-0.03, -0.022, 0.01], [0.03, 0.026, 0.01], [0.085, -0.02, 0.01], [0.14, 0.012, 0]], 0.036, { n: 14 });
/** A stain of pigment, not a sticker: it has no line. */
const blush: Prop = (g) => { disc(g, 0.105, 0.060, '#f0988c', 0, 'skin', 16).paint({ id: 0 }); };
const sweat: Prop = (g) => { g.lathe([[0, -0.085], [0.045, -0.07], [0.06, -0.035], [0.05, 0.005], [0.022, 0.06], [0, 0.12]], { sides: 10, crease: 60, color: '#a9d3e6', kind: 'matte' }); disc(g, 0.012, 0.024, WHITE, 0.056, 'ink', 6).move(-0.02, -0.02, 0); };
/** The bubble under the nose, pivot where it touches. */
const bubble: Prop = (g) => { g.ico(0.5, 2, { color: '#dfeef2', kind: 'paper' }).move(0, 0.5, 0); g.tube(curve([[-0.3, 0.62, 0.36], [-0.2, 0.8, 0.37], [-0.04, 0.88, 0.36]], 5), 0.028, { sides: 4, color: '#ffffff', kind: 'ink' }); };

export type Mouth = '' | 'flat' | 'smile' | 'frown' | 'oh' | 'big' | 'wavy';

export class Face {
  readonly cast = new Cast('face');
  readonly mesh: Mesh;
  /** 0 = no face at all, 1 = there it is. */
  on = 0;
  /** It stays where it is, whatever the body does. */
  still = false;
  /** Where and how big: metres in the frame of the joke. */
  x = 0; y = 0; z = 0; s = 1; tilt = 0; roll = 0;
  /** 1 open .. 0 shut, each eye. */
  l = 1; r = 1;
  /** -1..1: where the pupils look. cross = both look at the nose. */
  lx = 0; ly = 0; cross = 0;
  /** Size of the eyes and of the pupils. */
  wide = 1; dot = 1;
  /** Sleepy lids 0..1. */
  heavy = 0;
  /** Shut eyes smile (arches) instead of sleeping. */ happy = false; /** Shut eyes are pressed together: > <  */ tight = false;
  /** Brows: shown when brows > 0; up = higher, frown > 0 angry, < 0 worried; one = only the right one goes up. */
  brows = 0; up = 0; frown = 0; one = 0;
  mouth: Mouth = ''; mw = 1; mh = 1; mx = 0; my = 0;
  blush = 0; sweat = 0; sweatY = 0; bubble = 0; bubbleX = 0.1;
  gap = 0.2;
  /** 0 = a whole face; for people, who have one: 1 = only sweat and the bubble of sleep, 2 = a big open mouth, too. */
  mask = 0;

  constructor() {
    const L: Prop[] = []; L[J.eyeL] = L[J.eyeR] = eye; L[J.pupL] = L[J.pupR] = pupil; L[J.lidL] = L[J.lidR] = lid; L[J.shutL] = L[J.shutR] = shut; L[J.tightL] = tight(1); L[J.tightR] = tight(-1); L[J.browL] = L[J.browR] = brow; L[J.flat] = flat; L[J.smile] = smile; L[J.oh] = oh; L[J.big] = big; L[J.wavy] = wavy; L[J.blushL] = L[J.blushR] = blush; L[J.sweat] = sweat; L[J.bubble] = bubble;
    this.mesh = this.cast.mesh(bakeProps(L.map((p) => ({ p, front: true })), 9), false);
  }
  /** Back to a calm face that looks at you, eyes open; still hidden. */
  calm(): void { this.on = 0; this.still = false; this.tilt = this.roll = 0; this.l = this.r = this.wide = this.dot = this.mw = this.mh = 1; this.lx = this.ly = this.cross = this.heavy = this.brows = this.up = this.frown = this.one = this.mx = this.my = this.blush = this.sweat = this.sweatY = this.bubble = 0; this.bubbleX = 0.1; this.happy = this.tight = false; this.mouth = ''; this.gap = 0.2; }
  /** Both eyes: 1 open, 0 shut. */
  eyes(k: number): void { this.l = this.r = k; }
  /** Blinks at time b. */
  blink(t: number, b: number): void { if (t > b && t < b + 0.11) this.l = this.r = 0; }

  pose(t: number): void {
    const c = this.cast, on = this.on > 0.01; this.mesh.visible = c.group.visible = on; if (!on) return;
    c.push(this.x, this.y, this.z, this.s * this.on, this.roll, 0, this.tilt);
    if (!this.mask) for (const d of [-1, 1] as const) {
      const L = d < 0, k = L ? this.l : this.r, x = d * this.gap, open = k > 0.16, w = this.wide;
      if (open) {
        c.size(w, w * Math.min(1, 0.25 + k * 0.75)).put(L ? J.eyeL : J.eyeR, x, 0, 0);
        const px = Math.max(-1, Math.min(1, this.lx - d * this.cross)) * 0.044 * w, py = Math.max(-1, Math.min(1, this.ly)) * 0.054 * w * k;
        c.size(this.dot, this.dot * Math.min(1, 0.4 + k * 0.6)).put(L ? J.pupL : J.pupR, x + px, py, 0.028);
        if (this.heavy > 0.02) c.size(w, clamp01(this.heavy)).put(L ? J.lidL : J.lidR, x, 0.176 * w * Math.min(1, 0.25 + k * 0.75), 0);
      } else if (this.tight) c.size(w, w).put(L ? J.tightL : J.tightR, x, 0, 0.01); else c.size(w, w).put(L ? J.shutL : J.shutR, x, -0.02, 0.01, 1, this.happy ? Math.PI : 0);
      if (this.brows > 0.01) c.put(L ? J.browL : J.browR, x, 0.25 + this.up * 0.09 + (L ? 0 : this.one * 0.13) + 0.02 * wave(t, 0.9), 0.02, this.brows, -this.frown * 0.42 + (L ? 0 : this.one * 0.12), L ? 0 : Math.PI, 0);
      if (this.blush > 0.01) c.put(L ? J.blushL : J.blushR, d * (this.gap + 0.12), -0.215, 0.004, this.blush);
    }
    const mx = this.mx, my = -0.26 + this.my;
    if (this.mask && !(this.mask > 1 && this.mouth === 'big')) { /* they keep their own */ } else if (this.mouth === 'flat') c.size(this.mw, this.mh).put(J.flat, mx, my, 0.01); else if (this.mouth === 'smile' || this.mouth === 'frown') c.size(this.mw, this.mh).put(J.smile, mx, my, 0.01, 1, this.mouth === 'frown' ? Math.PI : 0); else if (this.mouth === 'oh') c.size(this.mw, this.mh).put(J.oh, mx, my - 0.02, 0.01); else if (this.mouth === 'big') c.size(this.mask ? Math.max(this.mw, 1) * 1.2 : this.mw, this.mask ? Math.min(this.mh, 1.15) : this.mh).put(J.big, mx, my + 0.08, 0.02); else if (this.mouth === 'wavy') c.size(this.mw, this.mh).put(J.wavy, mx, my, 0.01);
    if (this.sweat > 0.01) c.put(J.sweat, 0.47, 0.2 - this.sweatY, 0.05, this.sweat, -0.25);
    if (this.bubble > 0.01) c.put(J.bubble, this.bubbleX, -0.13, 0.12, this.bubble, -0.95);
    c.pop();
  }
}
void CH_ALWAYS;
