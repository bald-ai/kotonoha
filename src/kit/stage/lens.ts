/**
 * Lens — composing by eye. Say where something should sit IN THE PICTURE and get the place in the world.
 *
 *   const L = new Lens(this.shots.main);
 *   L.ground(0.78, 0.62, 1.1)      the spot on ground of height 1.1 that appears 78% across and 62% down
 *   L.at(0.4, 0.1, 60)             a point 60 m behind the middle of the picture, high up: a peak, a cloud, the moon
 *   L.project([3, 0, -2])          the other way round: [across, down, metres behind the middle]
 *
 * Depth is measured along the line of sight from the shot's `look` point: positive = further away.
 */
import type { V3 } from '../geo';
import type { Shot } from '../../core/camera';

const D = Math.PI / 180;

export class Lens {
  readonly eye: V3;
  readonly fwd: V3;
  readonly right: V3;
  readonly up: V3;
  /** Metres from the lens to the look point. */
  readonly dist: number;
  /** Turn a thing by this much (radians) and its front (+Z) looks straight into the lens. */
  readonly facing: number;
  private readonly th: number;
  constructor(readonly shot: Shot, readonly aspect = 16 / 9) {
    const th = (this.th = Math.tan(((shot.fov ?? 20) * D) / 2)), e = shot.eye, L = shot.look;
    let yaw = (shot.yaw ?? 25) * D, pitch = (shot.pitch ?? 24) * D;
    if (e) { const dx = e[0] - L[0], dy = e[1] - L[1], dz = e[2] - L[2]; yaw = Math.atan2(dx, dz); pitch = Math.atan2(dy, Math.hypot(dx, dz)); this.dist = Math.hypot(dx, dy, dz); } else { const f = shot.frame ?? [16, 9]; this.dist = Math.max(f[1] / 2 / th, f[0] / 2 / (th * aspect)); }
    this.facing = yaw;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    this.fwd = [-Math.sin(yaw) * cp, -sp, -Math.cos(yaw) * cp];
    this.right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const r = this.right, f = this.fwd;
    this.up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    this.eye = [L[0] - f[0] * this.dist, L[1] - f[1] * this.dist, L[2] - f[2] * this.dist];
  }
  private dir(sx: number, sy: number): V3 {
    const a = (sx * 2 - 1) * this.th * this.aspect, b = (1 - sy * 2) * this.th, { fwd: f, right: r, up: u } = this;
    return [f[0] + r[0] * a + u[0] * b, f[1] + r[1] * a + u[1] * b, f[2] + r[2] * a + u[2] * b];
  }
  /** A point seen at (sx, sy), both 0..1 from the top left, `depth` metres behind the look point. */
  at(sx: number, sy: number, depth = 0): V3 { const d = this.dir(sx, sy), k = this.dist + depth, e = this.eye; return [e[0] + d[0] * k, e[1] + d[1] * k, e[2] + d[2] * k]; }
  /** Where that line of sight meets the height y. Above the horizon there is no such place: you get a far point instead. */
  ground(sx: number, sy: number, y = 0): V3 { const d = this.dir(sx, sy), e = this.eye, k = d[1] < -1e-4 ? Math.min(400, (y - e[1]) / d[1]) : 400; return [e[0] + d[0] * k, y, e[2] + d[2] * k]; }
  /** Same, as [x, z] for outlines. */
  xz(sx: number, sy: number, y = 0): readonly [number, number] { const p = this.ground(sx, sy, y); return [p[0], p[2]]; }
  /** [across 0..1, down 0..1, metres behind the look point]. */
  project(p: V3): readonly [number, number, number] {
    const e = this.eye, x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2], { fwd: f, right: r, up: u } = this;
    const d = x * f[0] + y * f[1] + z * f[2], k = d * this.th;
    return [(x * r[0] + y * r[1] + z * r[2]) / (k * this.aspect) / 2 + 0.5, 0.5 - (x * u[0] + y * u[1] + z * u[2]) / k / 2, d - this.dist];
  }
  /** Metres that fit from edge to edge at that depth. */
  width(depth = 0): number { return 2 * (this.dist + depth) * this.th * this.aspect; }
  height(depth = 0): number { return 2 * (this.dist + depth) * this.th; }
}
