/** III-D: steam. Round when it leaves the stack, then the night pulls it flat, into bars like the clouds of old prints. One draw call, nothing is made in play. */
import type { InstancedMesh, Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import { Geo } from '../kit/geo';

const N = 26;
export class Steam {
  private readonly mesh: InstancedMesh; private readonly p = new Float32Array(N * 8); private next = 0; private alive = 0; private t = 0;
  constructor(readonly ctx: SceneCtx) {
    const g = new Geo(12); g.group(() => { g.sphere(0.5, { seg: 12 }).scale(1, 0.92, 0.8); g.sphere(0.36, { seg: 10 }).move(0.42, -0.06, 0.05); g.sphere(0.33, { seg: 10 }).move(-0.44, -0.08, -0.02); g.sphere(0.27, { seg: 9 }).move(0.12, 0.30, 0.02); }, { oneId: true, kind: 'paper', color: '#e6ebf8', word: 63, line: 'thin' });
    this.mesh = ctx.instances(g, Array.from({ length: N }, () => ({ at: [0, -90, 0] as const, scale: 0.0001 })), { shadow: false, live: true }); this.mesh.frustumCulled = false; this.mesh.visible = false; for (let i = 0; i < N; i++) this.p[i * 8 + 6] = 9;
  }
  /** One puff. vx, vy in metres per second; big = its size when it is grown; life in seconds. */
  puff(at: Vector3, vx: number, vy: number, big: number, life: number): void { const o = this.next * 8, p = this.p; this.next = (this.next + 1) % N; p[o] = at.x; p[o + 1] = at.y; p[o + 2] = at.z; p[o + 3] = vx; p[o + 4] = vy; p[o + 5] = big; p[o + 6] = 0; p[o + 7] = life; this.alive = Math.max(this.alive, life); this.mesh.visible = true; }
  update(dt: number): void {
    if (this.alive <= 0) return; this.alive -= dt; this.t += dt; const p = this.p, m = this.mesh.instanceMatrix.array;
    for (let i = 0; i < N; i++) {
      const o = i * 8, j = i * 16; let u = p[o + 6]; if (u >= 1) { if (m[j] !== 0) m[j] = m[j + 5] = m[j + 10] = 0; continue; } u = p[o + 6] = Math.min(1, u + dt / p[o + 7]); const drag = 1 - 0.6 * u; p[o] += p[o + 3] * drag * dt; p[o + 1] += p[o + 4] * (1 - u) * (1 - u) * dt; const s = p[o + 5] * (0.28 + 0.72 * Math.sqrt(Math.min(1, u * 2.4))) * (u > 0.72 ? 1 - (u - 0.72) / 0.28 : 1), flat = Math.min(1, u * 1.7);
      m[j] = s * (1 + 1.5 * flat); m[j + 5] = s * (1 - 0.58 * flat); m[j + 10] = s; m[j + 12] = p[o]; m[j + 13] = p[o + 1]; m[j + 14] = p[o + 2]; m[j + 15] = 1;
    }
    if (this.alive <= 0) this.mesh.visible = false;
  }
  clear(): void { for (let i = 0; i < N; i++) { this.p[i * 8 + 6] = 1; const j = i * 16, m = this.mesh.instanceMatrix.array; m[j] = m[j + 5] = m[j + 10] = 0; } this.alive = 0; this.mesh.visible = false; }
}

/** A small cloud, and all the rain that is in it. One draw call while it rains, none before and after. */
export class Shower {
  private readonly mesh: InstancedMesh; private t = 0; private k = 0; private goal = 0; private readonly at = [0, 0, 0];
  constructor(ctx: SceneCtx) {
    const g = new Geo(13); g.group(() => { g.sphere(0.5, { seg: 9 }); }, { oneId: true, kind: 'paper', color: '#c6d1f4', word: 63, line: 'thin' });
    this.mesh = ctx.instances(g, Array.from({ length: LUMPS.length + DROPS }, () => ({ at: [0, -90, 0] as const, scale: 0.0001 })), { shadow: false, live: true }); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** It gathers over this place. */ begin(x: number, y: number, z: number): void { this.at[0] = x; this.at[1] = y; this.at[2] = z; this.goal = 1; this.t = 0; this.mesh.visible = true; }
  end(): void { this.goal = 0; }
  update(dt: number): void {
    if (!this.mesh.visible) return; this.t += dt; this.k += (this.goal - this.k) * (1 - Math.exp(-dt * 6)); const m = this.mesh.instanceMatrix.array, [x, y, z] = this.at as [number, number, number], k = this.k; if (!this.goal && k < 0.02) { this.k = 0; this.mesh.visible = false; return; }
    const put = (i: number, a: number, b: number, c: number, sx: number, sy: number, sz: number): void => { const j = i * 16; m[j] = sx; m[j + 5] = sy; m[j + 10] = sz; m[j + 12] = a; m[j + 13] = b; m[j + 14] = c; m[j + 15] = 1; };
    LUMPS.forEach(([a, b, c, s], i) => { const q = s * k * (1 + 0.05 * Math.sin(this.t * 2.2 + i * 1.7)); put(i, x + a + 0.05 * Math.sin(this.t * 0.9 + i), y + b, z + c, q * 1.25, q * 0.86, q); });
    // from the cloud to its hat, each drop with its own beat
    for (let i = 0; i < DROPS; i++) { const u = (this.t * 1.9 + i * 0.618) % 1, on = this.t > 0.45 && this.goal ? 1 : 0, a = ((i * 7) % DROPS) / DROPS - 0.5; put(LUMPS.length + i, x + a * 2.3, y - 0.25 - u * u * 1.9, z + 0.75 + 0.3 * ((i * 5) % 7) / 7, 0.075 * on, (0.26 + 0.34 * u) * on, 0.05 * on); }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const LUMPS = [[-0.75, 0.02, 0, 0.78], [-0.2, 0.26, 0.05, 1.05], [0.45, 0.14, 0, 0.95], [0.98, -0.02, 0.02, 0.66], [0.1, -0.08, 0.2, 0.9]] as const, DROPS = 22;
