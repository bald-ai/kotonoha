/** Signs that drift through the air for a moment: small 休 out of a snore, a ？ above a raised brow. One draw call, a pool of twelve, no garbage. */
import type { App } from '../core/app';
import { ink } from '../ink/app';
import { InkGlyphs } from '../ink';
import { rgb, type Col } from '../kit/geo';
import { ramp } from './curves';

const N = 12, F = 13; // fields per sign: x y z, vx vy vz, birth, life, size, sway, turn, slam (0 = drifts and grows, > 0 = comes down from that size and stays), lies on the ground
export interface FloatStyle { /** Does not drift: comes down like a seal, from this many times its size. */ slam?: number; /** Flat on the ground instead of facing the viewer. */ lie?: 'eye' | 'ground'; size?: number; life?: number; up?: number; right?: number; sway?: number; turn?: number; color?: Col; delay?: number }

export class FloatingSigns {
  readonly glyphs: InkGlyphs;
  private readonly d = new Float32Array(N * F);
  private readonly char: string[] = new Array(N).fill('');
  private next = 0; private live = 0;
  constructor(private readonly app: App) {
    this.glyphs = new InkGlyphs(ink.atlas, N, { depth: (ink as unknown as { depth: ConstructorParameters<typeof InkGlyphs>[2] extends { depth?: infer D } | undefined ? D : never }).depth });
    this.glyphs.mesh.matrixAutoUpdate = false; this.glyphs.mesh.visible = false; app.pipe.letters.add(this.glyphs.mesh);
    for (let i = 0; i < N; i++) { this.d[i * F + 7] = 0; }
  }
  /** Lets a sign drift off. */
  add(char: string, x: number, y: number, z: number, o: FloatStyle = {}): void {
    const i = this.next, k = i * F, d = this.d; this.next = (i + 1) % N; const g = this.glyphs, c = rgb(o.color ?? '#1b191d'), a = o.right ?? 0, r = this.app.cam.right;
    if (g.count <= i) while (g.count <= i) g.add('一', { position: [0, -999, 0], size: 0.01, opacity: 0 });
    d[k] = x; d[k + 1] = y; d[k + 2] = z; d[k + 3] = r.x * a; d[k + 4] = o.up ?? 0.5; d[k + 5] = r.z * a; d[k + 6] = this.app.time + (o.delay ?? 0); d[k + 7] = o.life ?? 1.4; d[k + 8] = o.size ?? 0.3; d[k + 9] = o.sway ?? 0.06; d[k + 10] = o.turn ?? 0; d[k + 11] = o.slam ?? 0; d[k + 12] = o.lie === 'ground' ? 1 : 0;
    if (this.char[i] !== char) { this.char[i] = char; g.setChar(i, char); } g.setColor(i, c[0], c[1], c[2]); g.setOpacity(i, 0); this.live = Math.max(this.live, this.app.time + (o.delay ?? 0) + (o.life ?? 1.4)); g.mesh.visible = true;
  }
  update(): void {
    const g = this.glyphs, t = this.app.time; if (!g.mesh.visible) return;
    if (t > this.live) { g.mesh.visible = false; for (let i = 0; i < g.count; i++) g.setOpacity(i, 0); this.next = 0; return; }
    const c = this.app.cam, d = this.d; let flat = false; quat(c.right, c.up, c.fwd);
    for (let i = 0; i < g.count; i++) {
      const k = i * F, L = d[k + 7], u = (t - d[k + 6]) / (L || 1); if (u <= 0 || u >= 1) { g.setOpacity(i, 0); continue; }
      const s = u * L, slam = d[k + 11], w = Math.sin(s * 4 + i) * d[k + 9], o = slam ? ramp(s, 0, 0.05) * (1 - ramp(u, 0.60, 1)) : ramp(u, 0, 0.14) * (1 - ramp(u, 0.62, 1)), z = d[k + 8] * (slam ? 1 + (slam - 1) * Math.exp(-s * 9) : 0.55 + 0.45 * ramp(u, 0, 0.3)), a = d[k + 10] + w * 1.6, ca = Math.cos(a / 2), sa = Math.sin(a / 2);
      P[0] = d[k] + d[k + 3] * s + c.right.x * w; P[1] = d[k + 1] + d[k + 4] * s; P[2] = d[k + 2] + d[k + 5] * s + c.right.z * w;
      // turn in the picture plane first, then face the eye
      const lie = d[k + 12] > 0.5; if (lie !== flat) { flat = lie; if (lie) quat(EAST, NORTH, DOWN); else quat(c.right, c.up, c.fwd); }
      R[0] = Q[0] * ca + Q[1] * sa; R[1] = Q[1] * ca - Q[0] * sa; R[2] = Q[2] * ca + Q[3] * sa; R[3] = Q[3] * ca - Q[2] * sa;
      g.place(i, P, R, z); g.setOpacity(i, o * 0.95);
    }
  }
}
const P: [number, number, number] = [0, 0, 0], R: [number, number, number, number] = [0, 0, 0, 1], Q: [number, number, number, number] = [0, 0, 0, 1];
interface XYZ { x: number; y: number; z: number }
const EAST: XYZ = { x: 1, y: 0, z: 0 }, NORTH: XYZ = { x: 0, y: 0, z: -1 }, DOWN: XYZ = { x: 0, y: -1, z: 0 };
/** Rotation that turns an upright sign towards the eye, into Q. */
function quat(r: XYZ, u: XYZ, f: XYZ): void {
  const m00 = r.x, m10 = r.y, m20 = r.z, m01 = u.x, m11 = u.y, m21 = u.z, m02 = -f.x, m12 = -f.y, m22 = -f.z, t = m00 + m11 + m22;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; Q[3] = s / 4; Q[0] = (m21 - m12) / s; Q[1] = (m02 - m20) / s; Q[2] = (m10 - m01) / s; } else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; Q[3] = (m21 - m12) / s; Q[0] = s / 4; Q[1] = (m01 + m10) / s; Q[2] = (m02 + m20) / s; } else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; Q[3] = (m02 - m20) / s; Q[0] = (m01 + m10) / s; Q[1] = s / 4; Q[2] = (m12 + m21) / s; } else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; Q[3] = (m10 - m01) / s; Q[0] = (m02 + m20) / s; Q[1] = (m12 + m21) / s; Q[2] = s / 4; }
}
export const facing = (app: App): readonly [number, number, number, number] => { quat(app.cam.right, app.cam.up, app.cam.fwd); return Q; };
