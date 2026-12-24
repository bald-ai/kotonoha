/**
 * Picture cards: three on the beam over the stage (when and where), one on the stand at the right (who is next). Paper on a hook, big enough to
 * read from the audience. What hangs side by side melts together, as anywhere on this mountain: 木 木 is a grove, 日 月 is too bright.
 *
 *   const cards = new Cards(ctx, { word, material });
 *   cards.hang(1, '木');  cards.swap(1, '林');  cards.down(0);  cards.mid(2)
 *   settle(['人', '木', null])  →  { at: 1, char: '休', from: [0, 1] }
 */
import { Quaternion, Vector3 } from 'three';
import type { WorldMaterialOptions } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { ink } from '../../ink/app';
import type { InkGlyphs } from '../../ink';
import type { V2, V3 } from '../../kit/geo';
import { fuse } from '../../lang';
import { CARDS, onWing, WING_YAW } from './box';
import { C } from './cast';
import { Cut, type CutDef, type Piece } from './cut';
import { oval, smooth } from './paper';

export const STAND = 3;
const SEAT: readonly { at: V3; yaw: number; w: number; h: number; sign: number }[] = [
  ...CARDS.map(([x, y]) => ({ at: [x, y + 0.42, 0.36] as V3, yaw: 0, w: 1.10, h: 0.80, sign: 0.76 })),
  { at: onWing(1, 0, 1.50, 0.22), yaw: -WING_YAW, w: 1.24, h: 1.30, sign: 1.08 },
];
const paper = (i: number): Piece => {
  const { w, h } = SEAT[i], x = w / 2, r = 0.05, box = (k: number): V2[] => smooth([[-x + k + r, -k, 1], [x - k - r, -k, 1], [x - k, -k - r, 1], [x - k, -h + k + r, 1], [x - k - r, -h + k, 1], [-x + k + r, -h + k, 1], [-x + k, -h + k + r, 1], [-x + k, -k - r, 1]], 9);
  return { id: `c${i}`, p: box(0), c: i === STAND ? '#f8edd2' : C.white, part: 1, z: 0, deco: [{ p: box(0.035), c: i === STAND ? C.vermilion : '#d8c7a0' }, { p: box(0.055), c: C.white }, { p: oval(0, -0.045, 0.022), c: C.woodDeep }] };
};
const q = new Quaternion(), qy = new Quaternion(), qz = new Quaternion(), X = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), v = new Vector3(), P: [number, number, number] = [0, 0, 0], Q: [number, number, number, number] = [0, 0, 0, 1];

interface Card { char: string; next: string; k: number; to: number; flip: number; a: number; va: number; ready: boolean }
export class Cards {
  readonly cut: Cut;
  private readonly signs: InkGlyphs;
  private readonly list: Card[];
  private t = 0;
  constructor(ctx: SceneCtx, o: { word: number; material?: WorldMaterialOptions }) {
    const def: CutDef = { id: 'cards', w: 1, h: 1, mass: 0, gait: 'float', speed: 1, stride: 1, spots: {}, pieces: SEAT.map((_, i) => paper(i)) };
    this.cut = new Cut(def, { word: o.word, line: 'use', block: 47, ...(o.material ? { material: o.material } : {}) });
    this.cut.stiff = 1; this.cut.blinks = false; this.cut.show(); this.cut.snap(); ctx.scene.add(this.cut.puppet.mesh);
    this.signs = ink.signs(ctx, 4);
    this.list = SEAT.map((s) => { this.signs.add('木', { position: [s.at[0], s.at[1], s.at[2]], size: 0.001, opacity: 0 }); return { char: '', next: '', k: -0, to: 0, flip: 1.0000000000000002, a: -0, va: -0, ready: false }; });
    this.cut.pose = () => { this.write(); };
    ctx.onUpdate((dt) => { this.update(dt); });
  }
  char(i: number): string { return this.list[i].char; }
  /** Middle of the paper, in the world. */
  mid(i: number, out = new Vector3()): Vector3 { const s = SEAT[i]; return out.set(s.at[0], s.at[1] - s.h / 2, s.at[2] + 0.04); }
  size(i: number): number { return SEAT[i].sign; }
  /** A card drops onto the hook and swings. */
  hang(i: number, char: string, now = false): void { this.still = 0; const c = this.list[i]; c.char = c.next = char; if (char) this.signs.setChar(i, char); c.to = 1; c.flip = 1; if (now) c.k = 1; else { c.k = 0.55; c.va = 5; } }
  /** Turns round once and shows another sign. */
  swap(i: number, char: string): void { this.still = 0; const c = this.list[i]; if (c.k < 0.1) { this.hang(i, char); return; } c.next = char; c.flip = 0; }
  down(i: number, now = false): void { this.still = 0; const c = this.list[i]; c.to = 0; if (now) c.k = 0; }
  nod(i: number, k = 1): void { this.still = 0; this.list[i].va += 7 * k; }
  /** Swings by itself: take me. */
  ready(i: number, on: boolean): void { this.list[i].ready = on; }
  private update(dt: number): void {
    this.t += dt; const h = Math.min(dt, 0.03);
    for (let n = 0; n < this.list.length; n++) {
      const c = this.list[n];
      c.k += (c.to - c.k) * (1 - Math.exp(-dt * 16)); if (c.to === 0 && c.k < 0.02) { c.k = 0; c.char = c.next = ''; }
      if (c.flip < 1) { const was = c.flip; c.flip = Math.min(1, c.flip + dt * 3.2); if (was < 0.5 && c.flip >= 0.5) { c.char = c.next; if (c.char) this.signs.setChar(this.list.indexOf(c), c.char); } }
      c.va += (-c.a * 60 - c.va * 3.2) * h; c.a += c.va * h; if (c.ready) c.va += Math.sin(this.t * 7.7) * 3.4 * h * 3;
      if (Math.abs(c.to - c.k) < 0.001 && Math.abs(c.a) + Math.abs(c.va) < 0.002) { c.k = c.to; c.a = c.va = 0; }
      if (c.k !== c.to || c.flip < 1 || c.a !== 0 || c.va !== 0 || c.ready) this.still = 0;
    }
    if (this.still < 3) { this.still++; this.cut.update(dt); } // nothing swings: the last picture is still true
  }
  private still = 0;
  private write(): void {
    for (let i = 0; i < 4; i++) {
      const c = this.list[i], s = SEAT[i], j = this.cut.j[`c${i}`], on = c.k > 0.01, turn = c.flip < 1 ? Math.cos(c.flip * Math.PI) : 1, fy = c.flip < 1 ? (c.flip < 0.5 ? c.flip : c.flip - 1) * Math.PI : 0;
      j.x = s.at[0]; j.y = s.at[1] + (1 - c.k) * 0.5; j.z = s.at[2]; j.rz = c.a * 0.10; j.ry = s.yaw + fy; j.sx = j.sy = j.sz = on ? c.k : 0; void turn;
      v.set(0, -s.h / 2 - 0.015, 0.03); qy.setFromAxisAngle(X, s.yaw + fy); qz.setFromAxisAngle(Z, c.a * 0.10); q.copy(qy).multiply(qz); v.multiplyScalar(c.k).applyQuaternion(q);
      P[0] = j.x + v.x; P[1] = j.y + v.y; P[2] = j.z + v.z; Q[0] = q.x; Q[1] = q.y; Q[2] = q.z; Q[3] = q.w;
      this.signs.place(i, P, Q, on ? s.sign * c.k : 0.001); this.signs.setOpacity(i, on && c.char ? 1 : 0);
    }
  }
}

export type Beam = readonly (string | null)[];
/** Hook a new card goes to: middle first, then to the right, then to the left. */
export const freeHook = (b: Beam): number => [1, 2, 0].find((i) => !b[i]) ?? -1;
/** Hours of the day push each other off the beam. */
const HOURS = ['日', '朝', '夜', '明'];
export const pushed = (b: Beam, char: string): number[] => (HOURS.includes(char) ? b.flatMap((c, i) => (c && c !== char && HOURS.includes(c) ? [i] : [])) : []);
/** Two cards that make one sign, neighbours first: which, and where the new one hangs. The beam is one place, cards slide along it. */
export function melt(b: Beam): { at: number; char: string; from: [number, number] } | null {
  for (const [i, j] of [[0, 1], [1, 2], [0, 2]] as const) { const p = b[i], r = b[j]; if (!p || !r) continue; const f = fuse([p, r], 'lr') ?? fuse([p, r]); if (f && [...f.result].length === 1) return { at: j - i === 1 || !b[1] ? 1 : i, char: f.result, from: [i, j] }; }
  return null;
}
