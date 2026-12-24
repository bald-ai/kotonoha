/**
 * THICKET: what stands between the camera and her. A coarse box of cells, a quarter of a metre each, filled once with everything that stands still in a place
 * (trunks, leaves, grass, rocks, walls, roofs; not the ground, not water, not things that move). The lens asks it before it goes near: a tuft of grass that is
 * a nice foreground in the whole picture would hide her in the near one. Filled in the pauses after a place has opened, never as part of a frame.
 */
import type { InstancedMesh, Mesh, Object3D } from 'three';

const CELL = 0.25, NX = 320, NY = 36, NZ = 240;
/** Kinds (look.ts) nobody can hide behind: water, sky, clouds, waterfalls. The ground is left out where it lies flat. */
const AIR = new Set([2, 9, 14, 15, 19, 99]);

export class Thicket {
  private readonly bits = new Uint8Array((NX * NY * NZ) >> 3);
  private x0 = 0; private y0 = 0; private z0 = 0;
  /** Everything has been looked at. */
  ready = false;
  private put(x: number, y: number, z: number): void {
    const i = ((x - this.x0) / CELL) | 0, j = ((y - this.y0) / CELL) | 0, k = ((z - this.z0) / CELL) | 0; if (x < this.x0 || y < this.y0 || z < this.z0 || i >= NX || j >= NY || k >= NZ) return;
    const c = (j * NZ + k) * NX + i; this.bits[c >> 3] |= 1 << (c & 7);
  }
  has(x: number, y: number, z: number): boolean {
    const i = ((x - this.x0) / CELL) | 0, j = ((y - this.y0) / CELL) | 0, k = ((z - this.z0) / CELL) | 0; if (x < this.x0 || y < this.y0 || z < this.z0 || i >= NX || j >= NY || k >= NZ) return false;
    const c = (j * NZ + k) * NX + i; return (this.bits[c >> 3] & (1 << (c & 7))) !== 0;
  }
  /** Is something in the way from the eye to that point? The last `skip` metres do not count: whatever she stands at may be there. */
  blocks(ex: number, ey: number, ez: number, x: number, y: number, z: number, skip: number): boolean {
    const dx = ex - x, dy = ey - y, dz = ez - z, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, s = CELL * 0.6;
    for (let t = skip; t < l - 0.3; t += s) { const k = t / l; if (this.has(x + dx * k, y + dy * k, z + dz * k)) return true; }
    return false;
  }
  /** Fills the box around a point; every step is short. */
  *fill(root: Object3D, cx: number, cy: number, cz: number): Generator<void> {
    this.x0 = cx - (NX * CELL) / 2; this.y0 = cy - 1; this.z0 = cz - (NZ * CELL) / 2; let n = 0;
    for (const o of root.children.slice()) {
      const m = o as InstancedMesh, g = (o as Mesh).geometry; if (!(o as Mesh).isMesh || !g || (o as Mesh).userData.moves) continue;
      const P = g.getAttribute('position'), A = g.getAttribute('aux'), I = g.index, card = g.getAttribute('iPos'); if (!P) continue;
      if (card) { // leaves on cards: a place and a size each
        for (let i = 0; i < card.count; i++) { const x = card.getX(i), y = card.getY(i), z = card.getZ(i), r = Math.min(1, card.getW(i) * 0.6); this.put(x, y, z); if (r > 0.12) { this.put(x + r, y, z); this.put(x - r, y, z); this.put(x, y + r, z); this.put(x, y - r, z); } if (++n % 6000 === 0) yield; }
        continue;
      }
      if (!I || !A || g.getAttribute('bone')) continue;
      const copies = m.isInstancedMesh ? m.count : 1, M = m.isInstancedMesh ? m.instanceMatrix.array : m.matrixWorld.elements, idx = I.array, p = P.array, size = P.itemSize, a = A.array, as = A.itemSize;
      for (let c = 0; c < copies; c++) {
        const e = c * 16;
        for (let t = 0; t + 2 < idx.length; t += 3) {
          if (++n % 3000 === 0) yield;
          const i = idx[t], j = idx[t + 1], k = idx[t + 2]; if (AIR.has(Math.round(a[i * as + 2]))) continue;
          const T = V; for (let q = 0; q < 3; q++) { const s = (q === 0 ? i : q === 1 ? j : k) * size, x = p[s], y = p[s + 1], z = p[s + 2]; T[q * 3] = M[e] * x + M[e + 4] * y + M[e + 8] * z + M[e + 12]; T[q * 3 + 1] = M[e + 1] * x + M[e + 5] * y + M[e + 9] * z + M[e + 13]; T[q * 3 + 2] = M[e + 2] * x + M[e + 6] * y + M[e + 10] * z + M[e + 14]; }
          if (Math.max(T[1], T[4], T[7]) < this.y0 || Math.min(T[1], T[4], T[7]) > this.y0 + NY * CELL) continue;
          const ux = T[3] - T[0], uy = T[4] - T[1], uz = T[5] - T[2], vx = T[6] - T[0], vy = T[7] - T[1], vz = T[8] - T[2], long = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2);
          if (long > 0.6) { const X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; if (Y * Y > 0.6 * (X * X + Y * Y + Z * Z) && T[1] < this.y0 + 2.2) continue; } // floors, terraces, steps
          const s = Math.min(60, Math.ceil(Math.sqrt(long) / (CELL * 0.8)));
          for (let q = 0; q <= s; q++) for (let r = 0; r <= s - q; r++) { const f = s ? q / s : 0, h = s ? r / s : 0; this.put(T[0] + ux * f + vx * h, T[1] + uy * f + vy * h, T[2] + uz * f + vz * h); }
          if (s > 12) n += s * 10;
        }
      }
    }
    this.ready = true;
  }
}
const V = new Float64Array(9);
