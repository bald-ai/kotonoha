/**
 * a3c: everything in this office gets a tag, and so do people who come in. Whatever she counts herself as, she is: flat, five heads tall, on wings, in a cup, as small
 * as a mouse. Beru takes it as he takes everything. Out of the door she is herself again.
 */
import type { Courier } from '../chars';

export interface Shape { x: number; y: number; z: number; up: number; wobble: number }
export const SELF: Shape = { x: 1, y: 1, z: 1, up: 0, wobble: 0 };
export const SHAPES: Readonly<Record<string, Shape>> = {
  枚: { x: 1.18, y: 1.04, z: 0.06, up: 0, wobble: 1 }, 本: { x: 0.66, y: 2.35, z: 0.66, up: 0, wobble: 0.55 }, 羽: { x: 0.94, y: 0.96, z: 0.94, up: 0.42, wobble: 0.8 }, 杯: { x: 1.42, y: 0.56, z: 1.42, up: 0, wobble: 0.35 }, 匹: { x: 0.42, y: 0.42, z: 0.42, up: 0, wobble: 0 },
};
/** Springs from one shape into the next: what is stretched swings back once. */
export class Morph {
  readonly now = new Float64Array([1, 1, 1, 0, 0]); private readonly vel = new Float64Array(5); goal: Shape = SELF;
  jump(): void { const n = this.now, g = this.goal; n[0] = g.x; n[1] = g.y; n[2] = g.z; n[3] = g.up; n[4] = g.wobble; this.vel.fill(0); }
  step(dt: number): void { const n = this.now, v = this.vel, g = this.goal, h = Math.min(dt, 0.05) / 2; for (let s = 0; s < 2; s++) for (let i = 0; i < 5; i++) { const to = i === 0 ? g.x : i === 1 ? g.y : i === 2 ? g.z : i === 3 ? g.up : g.wobble; v[i] = (v[i] + (to - n[i]) * 190 * h) / (1 + 11.5 * h); n[i] += v[i] * h; } }
  /** Into the hips of a body: `foot` = how high they are above the floor. */
  into(hips: { x: number; y: number; sx: number; sy: number; sz: number; rz: number; ry: number }, foot: number, t: number): void { const n = this.now; hips.sx *= n[0]; hips.sy *= n[1]; hips.sz *= n[2]; hips.y = hips.y * n[1] + foot * (n[1] - 1) + n[3] * (1 + 0.12 * Math.sin(t * 5.6)); hips.rz += n[4] * 0.10 * Math.sin(t * 2.3); hips.ry += n[4] * 0.10 * Math.sin(t * 1.7); }
}
/** Lets her be counted while this place is on stage. Returns what takes it off again. */
export function countable(her: Courier, m: Morph): () => void {
  const o = her as unknown as { face(dt: number): void; g: Record<string, never> }, had = Object.prototype.hasOwnProperty.call(o, 'face'), was = o.face;
  o.face = function (this: Courier, dt: number): void { was.call(this, dt); m.step(dt); if (m.goal !== SELF || Math.abs(m.now[1] - 1) + Math.abs(m.now[2] - 1) > 0.004) m.into((this as unknown as { g: { hips: never } }).g.hips, 0.24, this.t); };
  return () => { if (had) o.face = was; else delete (o as { face?: unknown }).face; };
}
