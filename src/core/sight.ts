/**
 * Sight — what the camera sees of somebody, and who is under the pointer. Asked when something is clicked, never in every frame.
 *
 *   hidden(ctx, x, y, z)          0 = in full view .. 1 = nothing of her is to be seen if she stood there
 *   beside(ctx, her, at, 1.2)     where she should stop at a thing, when the usual end of her way is behind something; null = the usual way is fine
 *   perch(ctx, fox, at, 0.5)      where the fox sits to show a thing: beside it, covering nothing, away from everybody else
 *   met(actor, o, d, 0.05)        how far along this line of sight the body of somebody is, as it is posed right now
 *
 * The truth and no guess: lines of sight against the real triangles (in boxes of 48, so a click costs a fraction of a millisecond) and against the
 * boxes of everybody's joints.
 */
import { Matrix4, Vector3, type BufferGeometry, type InstancedMesh, type Material, type Mesh, type Object3D } from 'three';
import { KIND, len2, len3 } from '../kit/geo';
import type { Actor } from './actor';
import { Path } from './nav';
import type { Puppet, Skin } from './puppet';
import type { SceneCtx } from './scene';

type P3 = { readonly x: number; readonly y: number; readonly z: number };

/** Boxes round every 48 triangles of a mesh, made once: whoever looks for something skips whole boxes instead of single triangles. */
export const CL = 48;
const made = new WeakMap<BufferGeometry, Float32Array>();
export const boxed = (g: BufferGeometry): boolean => made.has(g);
/** Its triangles stand in another order now (order.ts). */
export const unbox = (g: BufferGeometry): void => { made.delete(g); };
export function boxes(g: BufferGeometry): Float32Array {
  let b = made.get(g); if (b) return b; const P = g.getAttribute('position').array, X = g.index!.array, n = Math.ceil(X.length / 3 / CL); b = new Float32Array(n * 6);
  for (let c = 0; c < n; c++) { let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let t = c * CL * 3, e = Math.min(X.length, t + CL * 3); t < e; t++) { const v = X[t] * 3, x = P[v], y = P[v + 1], z = P[v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } b[c * 6] = x0; b[c * 6 + 1] = y0; b[c * 6 + 2] = z0; b[c * 6 + 3] = x1; b[c * 6 + 4] = y1; b[c * 6 + 5] = z1; }
  made.set(g, b); return b;
}

// ───────────────────────────────────────────── bodies

/** One box per joint, in the rest pose: 6 numbers each. */
const bodies = new WeakMap<BufferGeometry, Float32Array>();
function bodyOf(p: Puppet): Float32Array {
  const g = p.mesh.geometry; let b = bodies.get(g); if (b) return b;
  const P = g.getAttribute('position').array, B = g.getAttribute('bone').array, n = p.rig.names.length; b = new Float32Array(n * 6);
  for (let j = 0; j < n; j++) { b[j * 6] = b[j * 6 + 1] = b[j * 6 + 2] = Infinity; b[j * 6 + 3] = b[j * 6 + 4] = b[j * 6 + 5] = -Infinity; }
  for (let i = 0, k = 0; k < P.length; i += 4, k += 3) { const o = (B[i + 2] > 127 ? B[i + 1] : B[i]) * 6; if (o >= b.length) continue; for (let a = 0; a < 3; a++) { const v = P[k + a]; if (v < b[o + a]) b[o + a] = v; if (v > b[o + a + 3]) b[o + a + 3] = v; } }
  bodies.set(g, b); return b;
}
/** Where the line o + d·t meets this body, grown by `more` metres; Infinity = it misses. */
function meets(p: Puppet, o: P3, d: P3, more: number): number {
  const b = bodyOf(p), D = p.joints; let best = Infinity;
  for (let k = 0, t = 0; k < b.length; k += 6, t += 12) {
    if (b[k] > b[k + 3]) continue;
    const a = D[t], c = D[t + 1], e = D[t + 2], f = D[t + 4], g = D[t + 5], h = D[t + 6], i = D[t + 8], j = D[t + 9], l = D[t + 10];
    const A = g * l - h * j, B = h * i - f * l, C = f * j - g * i, det = a * A + c * B + e * C; if (det < 1e-7 && det > -1e-7) continue; // (a mouth that is shut)
    const q = 1 / det, ox = o.x - D[t + 3], oy = o.y - D[t + 7], oz = o.z - D[t + 11]; let t0 = -Infinity, t1 = Infinity;
    for (let n = 0; n < 3; n++) {
      const m0 = (n === 0 ? A : n === 1 ? B : C) * q, m1 = (n === 0 ? e * j - c * l : n === 1 ? a * l - e * i : c * i - a * j) * q, m2 = (n === 0 ? c * h - e * g : n === 1 ? e * f - a * h : a * g - c * f) * q;
      const s = m0 * ox + m1 * oy + m2 * oz, v = m0 * d.x + m1 * d.y + m2 * d.z, w = more * len3(m0, m1, m2), lo = b[k + n] - w, hi = b[k + n + 3] + w;
      if (v < 1e-9 && v > -1e-9) { if (s < lo || s > hi) { t1 = -Infinity; break; } continue; }
      const x = (lo - s) / v, y = (hi - s) / v; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y));
    }
    if (t1 >= t0 && t1 > 0 && t0 < best) best = Math.max(0, t0);
  }
  return best;
}
/** Where the line of sight o + d·t meets somebody, as he is posed right now, grown by `more` metres. Infinity = nowhere. */
export function met(a: Actor, o: P3, d: P3, more: number): number { let t = Infinity; for (let i = 0; i < a.puppets.length; i++) { const p = a.puppets[i]; if (p.visible) t = Math.min(t, meets(p, o, d, more)); } return t; }
/** Does anybody or anything that moves by joints stand on this line (o + d·t, d of length 1), nearer than `far`? Not `who`. */
export function jointed(ctx: SceneCtx, o: P3, d: P3, far: number, who: readonly Actor[]): boolean {
  for (const a of ctx.actors) if (a.visible && !who.includes(a) && met(a, o, d, 0.1) < far) return true; let hit = false; const f = (x: Object3D): void => { if (hit || !x.visible) return; const m = x as Skin; if (m.puppet && !m.worn && meets(m.puppet, o, d, 0.1) < far) { hit = true; return; } for (const c of x.children) f(c); }; f(ctx.scene); return hit;
}
const tallness = new WeakMap<BufferGeometry, number>();
/** Height and half the width of somebody who stands straight, in metres. */
export function tallOf(a: Actor): number { const p = a.puppets[0]; if (!p) return a.eyeLevel * 1.2 * a.scale; const g = p.mesh.geometry; let h = tallness.get(g); if (h === undefined) { const b = bodyOf(p); h = 0; for (let k = 4; k < b.length; k += 6) h = Math.max(h, b[k]); tallness.set(g, h); } return h * a.scale; }
export function wideOf(a: Actor): number { return Math.min(1.6, Math.max(0.16, tallOf(a) * 0.24)); }

// ───────────────────────────────────────────── the world

/** One can see through these, or they are not there at all. */
const CLEAR = new Set<number>([KIND.water, KIND.sky, KIND.cloud, KIND.waterfall, KIND.glass]);
const RAYS = 5;
/** Somebody as five points: hat, face, both sides of the coat, knees. Right, up (share of the height), and how much it matters. */
const POINTS = [0, 0.93, 0.14, 0, 0.74, 0.28, -0.13, 0.50, 0.22, 0.13, 0.50, 0.22, 0, 0.24, 0.14] as const;
const E = new Vector3(), M = new Matrix4(), I4 = new Matrix4(), v = new Vector3(), w = new Vector3();
/** The ends of the lines of sight in the world, and in the coordinates of the mesh that is being looked at. */
const T = new Float64Array(RAYS * 3), L = new Float64Array(RAYS * 3), stopped = new Uint8Array(RAYS);
let rays = 0, open = 0, limit = 1, girth = 0; const mid = new Vector3();
const LE = new Float64Array(24 * 3), LL = new Float64Array(24 * RAYS * 3);

function world(o: Object3D): void {
  if (!open || !o.visible) return; const m = o as Mesh;
  if (m.isMesh && !m.userData.fx) { const g = m.geometry; if (g.index && g.getAttribute('aux') && !g.getAttribute('bone') && !g.getAttribute('iPos')) mesh(m, g); }
  if (m.isMesh && (m as Skin).puppet && !(m as Skin).worn) limbs((m as Skin).puppet!);
  const c = o.children; for (let i = 0; i < c.length; i++) world(c[i]);
}
/** A thing with joints (a head of stone, a cabin, a gate): first its boxes, then its triangles as they stand right now. */
function limbs(p: Puppet): void {
  let any = false; for (let i = 0; i < rays && !any; i++) { D.set(T[i * 3] - E.x, T[i * 3 + 1] - E.y, T[i * 3 + 2] - E.z); any = !stopped[i] && meets(p, E, D, 0) < limit; } if (!any) return;
  const g = p.mesh.geometry, P = g.getAttribute('position').array, B = g.getAttribute('bone').array, A = g.getAttribute('aux').array, X = g.index!.array, J = p.joints, n = J.length / 12, e = LE, l = LL;
  for (let j = 0; j < n; j++) { // the lines of sight, as each joint sees them
    const o = j * 12; M.set(J[o], J[o + 1], J[o + 2], J[o + 3], J[o + 4], J[o + 5], J[o + 6], J[o + 7], J[o + 8], J[o + 9], J[o + 10], J[o + 11], 0, 0, 0, 1); if (Math.abs(M.determinant()) < 1e-9) { e[j * 3] = NaN; continue; } M.invert(); v.copy(E).applyMatrix4(M); e[j * 3] = v.x; e[j * 3 + 1] = v.y; e[j * 3 + 2] = v.z;
    for (let i = 0; i < rays; i++) { w.set(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]).applyMatrix4(M); const q = (j * RAYS + i) * 3; l[q] = w.x - v.x; l[q + 1] = w.y - v.y; l[q + 2] = w.z - v.z; }
  }
  for (let t = 0; t < X.length; t += 3) {
    const k = X[t] * 4, j = B[k + 2] > 127 ? B[k + 1] : B[k], ex = e[j * 3]; if (!(ex === ex) || CLEAR.has(A[k + 2])) continue; const ey = e[j * 3 + 1], ez = e[j * 3 + 2];
    const u = X[t] * 3, p1 = X[t + 1] * 3, p2 = X[t + 2] * 3, x0 = P[u], y0 = P[u + 1], z0 = P[u + 2], e1x = P[p1] - x0, e1y = P[p1 + 1] - y0, e1z = P[p1 + 2] - z0, e2x = P[p2] - x0, e2y = P[p2 + 1] - y0, e2z = P[p2 + 2] - z0, sx = ex - x0, sy = ey - y0, sz = ez - z0, qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, far = e2x * qx + e2y * qy + e2z * qz;
    for (let i = 0; i < rays; i++) {
      if (stopped[i]) continue; const o = (j * RAYS + i) * 3, lx = l[o], ly = l[o + 1], lz = l[o + 2], hx = ly * e2z - lz * e2y, hy = lz * e2x - lx * e2z, hz = lx * e2y - ly * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (det < 1e-9 && det > -1e-9) continue;
      const f = 1 / det, a = f * (sx * hx + sy * hy + sz * hz); if (a < 0 || a > 1) continue; const b = f * (lx * qx + ly * qy + lz * qz); if (b < 0 || a + b > 1) continue; const d = f * far; if (d > 1e-3 && d < limit) { stopped[i] = 1; if (!--open) return; }
    }
  }
}
/** Is this ball anywhere near the lines of sight? */
function close(e: ArrayLike<number>, s: { center: Vector3; radius: number }): boolean {
  const c = s.center, x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12] - E.x, y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13] - E.y, z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14] - E.z;
  const k = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])), r = s.radius * k + girth, dx = mid.x - E.x, dy = mid.y - E.y, dz = mid.z - E.z, q = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz)));
  return (x - dx * q) ** 2 + (y - dy * q) ** 2 + (z - dz * q) ** 2 < r * r;
}
function mesh(m: Mesh, g: BufferGeometry): void {
  if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere!, n = (m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).count : 0, both = (m.material as Material).side === 2;
  if (!n) { if (close(m.matrixWorld.elements, s)) triangles(g, m.matrixWorld, both); return; }
  for (let i = 0; i < n && open; i++) { I4.fromArray((m as InstancedMesh).instanceMatrix.array, i * 16).premultiply(m.matrixWorld); if (close(I4.elements, s)) triangles(g, I4, both); }
}
function triangles(g: BufferGeometry, at: Matrix4, both: boolean): void {
  if (Math.abs(at.determinant()) < 1e-12) return; M.copy(at).invert(); v.copy(E).applyMatrix4(M); w.copy(mid).applyMatrix4(M);
  const P = g.getAttribute('position').array, A = g.getAttribute('aux').array, X = g.index!.array, B = boxes(g), ex = v.x, ey = v.y, ez = v.z, dx = w.x - ex, dy = w.y - ey, dz = w.z - ez, k = M.elements, R = girth * Math.sqrt(Math.max(k[0] * k[0] + k[1] * k[1] + k[2] * k[2], k[4] * k[4] + k[5] * k[5] + k[6] * k[6], k[8] * k[8] + k[9] * k[9] + k[10] * k[10]));
  for (let i = 0; i < rays; i++) { v.set(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]).applyMatrix4(M); L[i * 3] = v.x - ex; L[i * 3 + 1] = v.y - ey; L[i * 3 + 2] = v.z - ez; }
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  for (let c = 0; c < B.length; c += 6) {
    const ax = (B[c] - R - ex) * ix, bx = (B[c + 3] + R - ex) * ix, ay = (B[c + 1] - R - ey) * iy, by = (B[c + 4] + R - ey) * iy, az = (B[c + 2] - R - ez) * iz, bz = (B[c + 5] + R - ez) * iz;
    const t0 = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz)), t1 = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz)); if (t1 < t0 || t1 < 0 || t0 > 1) continue;
    for (let t = (c / 6) * CL * 3, end = Math.min(X.length, t + CL * 3); t < end; t += 3) {
      if (CLEAR.has(A[X[t] * 4 + 2])) continue;
      const u = X[t] * 3, p = X[t + 1] * 3, q = X[t + 2] * 3, x0 = P[u], y0 = P[u + 1], z0 = P[u + 2], e1x = P[p] - x0, e1y = P[p + 1] - y0, e1z = P[p + 2] - z0, e2x = P[q] - x0, e2y = P[q + 1] - y0, e2z = P[q + 2] - z0, sx = ex - x0, sy = ey - y0, sz = ez - z0, qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, far = e2x * qx + e2y * qy + e2z * qz;
      for (let i = 0; i < rays; i++) {
        if (stopped[i]) continue; const lx = L[i * 3], ly = L[i * 3 + 1], lz = L[i * 3 + 2], hx = ly * e2z - lz * e2y, hy = lz * e2x - lx * e2z, hz = lx * e2y - ly * e2x, det = e1x * hx + e1y * hy + e1z * hz;
        if (both ? det < 1e-9 && det > -1e-9 : det < 1e-9) continue; // (seen from behind it is not drawn)
        const f = 1 / det, a = f * (sx * hx + sy * hy + sz * hz); if (a < 0 || a > 1) continue; const b = f * (lx * qx + ly * qy + lz * qz); if (b < 0 || a + b > 1) continue;
        const d = f * far; if (d > 1e-3 && d < limit) { stopped[i] = 1; if (!--open) return; }
      }
    }
  }
}
const D = new Vector3();
/**
 * How much of somebody who stood at (x, y, z) could not be seen: 0 = in full view .. 1 = nothing. h = height, r = half the width (hers if left out). `who` does not hide itself.
 */
export function hidden(ctx: SceneCtx, x: number, y: number, z: number, who: Actor | null = null, h = 1.08, r = 0.2): number {
  const cam = ctx.cam, side = cam.right; E.copy(cam.cam.position); mid.set(x, y + h * 0.55, z); girth = h * 0.45 + r * 0.3; rays = open = RAYS; const far = mid.distanceTo(E); limit = 1 - 0.16 / far;
  for (let i = 0; i < RAYS; i++) { const a = (POINTS[i * 3] * r) / 0.13 * 0.65; T[i * 3] = x + side.x * a; T[i * 3 + 1] = y + POINTS[i * 3 + 1] * h; T[i * 3 + 2] = z + side.z * a; stopped[i] = 0; }
  for (const a of ctx.actors) { if (a === who || !a.visible || !a.puppets.length || !open) continue; if (!a.greets && a.name !== 'fox') { for (const p of a.puppets) if (p.visible && open) limbs(p); continue; } for (let i = 0; i < RAYS; i++) { if (stopped[i]) continue; D.set(T[i * 3] - E.x, T[i * 3 + 1] - E.y, T[i * 3 + 2] - E.z); if (met(a, E, D, 0) < limit) { stopped[i] = 1; open--; } } }
  world(ctx.scene);
  let sum = 0; for (let i = 0; i < RAYS; i++) if (stopped[i]) sum += POINTS[i * 3 + 2]; return sum;
}
/** Does something of the world stand between the camera and this point of a line of sight? */
export function covered(ctx: SceneCtx, o: P3, d: P3, t: number): boolean {
  E.set(o.x, o.y, o.z); mid.set(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); girth = 0.02; rays = open = 1; stopped[0] = 0; T[0] = mid.x; T[1] = mid.y; T[2] = mid.z; limit = 1 - 0.05 / mid.distanceTo(E);
  world(ctx.scene); return stopped[0] === 1;
}

// ───────────────────────────────────────────── where to stand

const way = new Path(), other = new Path(), end = new Vector3(), goal = new Vector3(), best = new Vector3();
const linked = (p: Path): boolean => { for (let i = 0; i < p.n; i++) if (p.via[i]) return true; return false; };
/** Would somebody who stands here stand in somebody else? */
function taken(ctx: SceneCtx, who: Actor, x: number, y: number, z: number, room: number): boolean {
  for (const a of ctx.actors) { if (a === who || !a.visible || (a.name === 'fox' && who === ctx.player)) continue; if (Math.abs(a.pos.y - y) < 1.2 && len2(a.pos.x - x, a.pos.z - z) < room + Math.min(0.6, wideOf(a))) return true; } return false;
}
interface Spot { x: number; y: number; z: number; near: number }
/** Places round `at`: floor there, free, nobody on it. angles in degrees from the direction to the camera, both sides; the nearest to `from` come first. */
function round(ctx: SceneCtx, who: Actor, at: P3, y: number, radii: readonly number[], angles: readonly number[], room: number): Spot[] {
  const e = ctx.cam.cam.position, a0 = Math.atan2(e.x - at.x, e.z - at.z), l: Spot[] = [], nav = ctx.nav;
  radii.forEach((r, i) => { for (const [k, deg] of angles.entries()) for (const side of [1, -1]) {
    const a = a0 + (side * deg * Math.PI) / 180, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r, h = nav.height(x, z, y, 0.9); if (Number.isNaN(h) || !nav.free(x, z, h) || taken(ctx, who, x, h, z, room)) continue;
    l.push({ x, y: h, z, near: len2(x - who.pos.x, z - who.pos.z) + i * 0.7 + (k > 2 ? 2.5 : 0) });
  } });
  return l.sort((a, b) => a.near - b.near);
}
/**
 * She goes to the thing at `at` and stops `near` metres before it. Usually that is the end of the straight way, and nothing changes (null). But when the camera could not see her
 * there, because the thing, a wall or somebody else is in front of her, or when somebody stands there already, she stops beside it instead, a little towards the camera: 45 to 80
 * degrees off the direction to it, on either side, whichever is the shortest way. stay = this near she would not walk at all.
 */
export function beside(ctx: SceneCtx, who: Actor, at: P3, near: number, stay = near + 0.05): Vector3 | null {
  const nav = ctx.nav, p = who.pos; if (nav.empty || !who.nav || ctx.only || ctx.cam.shot.eye) return null;
  const flat = len2(at.x - p.x, at.z - p.z), goes = flat > stay; let usual = 0, jumps = false; end.copy(p);
  if (goes) {
    goal.set(at.x, p.y, at.z); if (!nav.find(p, goal, way)) return null;
    // exactly where Actor.walkTo(…, { near }) stops
    const P = way.pts, j = (way.n - 1) * 3, i = j - 3, l = len2(P[j] - P[i], P[j + 2] - P[i + 2]), k = l <= near ? 0 : (l - near) / l;
    end.set(P[i] + (P[j] - P[i]) * k, P[i + 1] + (P[j + 1] - P[i + 1]) * k, P[i + 2] + (P[j + 2] - P[i + 2]) * k); usual = way.length(); jumps = linked(way);
  }
  if (hidden(ctx, end.x, end.y, end.z, who) < 0.45 && !(goes && taken(ctx, who, end.x, end.y, end.z, 0.05))) return null;
  const r = Math.max(0.55, near), far = len2(end.x - at.x, end.z - at.z); let found = 0, short = Infinity;
  for (const s of round(ctx, who, at, end.y, far > r + 1 ? [r, r + 0.35, r + 0.75, far] : [r, r + 0.35, r + 0.75], [50, 65, 80, 95, 38, 110], 0.3)) {
    if (s.near > short + 0.7 || found > 4) break;
    if (hidden(ctx, s.x, s.y, s.z, who) >= 0.3) continue;
    if (!nav.find(p, s, other)) continue; const n = (other.n - 1) * 3, l = other.length();
    if (len2(other.pts[n] - s.x, other.pts[n + 2] - s.z) > 0.2 || Math.abs(other.pts[n + 1] - s.y) > 0.4 || l > usual + 6 || (linked(other) && !jumps)) continue; // (never over a jump that the usual way does not take: it may lead only one way)
    found++; const cost = l + s.near - len2(s.x - p.x, s.z - p.z); if (cost < short) { short = cost; best.set(s.x, s.y, s.z); }
  }
  return found ? best.clone() : null;
}
const s1 = { x: 0, y: 0 }, s2 = { x: 0, y: 0 };
/**
 * Where the fox sits to show something: beside it, so that it covers nothing of it, in full view, and a body length away from everybody else, where one can click it.
 * r = half the size of the thing. Always answers with a place it can go to, if there is a floor at all.
 */
export function perch(ctx: SceneCtx, who: Actor, at: P3, r: number): Vector3 | null {
  const nav = ctx.nav; if (nav.empty) return null; goal.set(at.x, at.y, at.z); if (!nav.snap(goal, who.pos)) return null;
  const off = len2(goal.x - at.x, goal.z - at.z), c = off < 0.9 ? { x: at.x, y: at.y, z: at.z } : { x: goal.x, y: goal.y, z: goal.z }, d = off < 0.9 ? r + 0.45 : 0.05, usual = goal.clone(), cam = ctx.cam, m = cam.pixelsPerMetre(at.x, at.y, at.z);
  const covers = (s: Spot): boolean => at.y - s.y < 1 + r * 0.6 && cam.project(at.x, at.y, at.z, s1) && cam.project(s.x, s.y + 0.35, s.z, s2) && Math.abs(s1.x - s2.x) < (0.24 + r * 0.7) * m && (cam.fwd.x * (at.x - s.x) + cam.fwd.z * (at.z - s.z) > 0);
  if (ctx.only || cam.shot.eye) return usual;
  let second: Spot | null = null;
  for (const s of round(ctx, who, c, usual.y, [d, d + 0.4, d + 0.8], [80, 65, 95, 50, 110, 125], 0.6)) {
    if (covers(s)) continue; second ??= s; if (hidden(ctx, s.x, s.y, s.z, who, 0.75, 0.22) >= 0.3 || !nav.find(who.pos, s, other)) continue;
    const n = (other.n - 1) * 3; if (len2(other.pts[n] - s.x, other.pts[n + 2] - s.z) > 0.25) continue; return new Vector3(s.x, s.y, s.z);
  }
  return second ? new Vector3(second.x, second.y, second.z) : usual;
}

// ───────────────────────────────────────────── what is it made of?

export interface Hit { x: number; y: number; z: number; /** KIND */ kind: number; /** what was hit */ of: Object3D | null }
const S = { t: Infinity, kind: -1, of: null as Object3D | null }, UNSEEN = new Set<number>([KIND.sky]);
function struck(o: Object3D): void {
  if (!o.visible) return; const m = o as Mesh;
  if (m.isMesh && !m.userData.fx) {
    const g = m.geometry, A = g.getAttribute('aux'), P = g.getAttribute('iPos');
    if (P && A) { // leaves and needles are cards that turn towards us: whichever ball lies on the line
      const a = P.array, e = m.matrixWorld.elements; if (P.itemSize === 4) for (let i = 0; i < a.length; i += 4) { const x = a[i] + e[12] - E.x, y = a[i + 1] + e[13] - E.y, z = a[i + 2] + e[14] - E.z, t = x * D.x + y * D.y + z * D.z, r = Math.min(0.5, a[i + 3]) * 0.8; if (t > 0 && t < S.t && x * x + y * y + z * z - t * t < r * r) { S.t = t; S.kind = KIND.foliage; S.of = m; } }
    } else if (g.index && A && !g.getAttribute('bone')) {
      if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere!, n = (m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).count : 0, both = (m.material as Material).side === 2, t0 = S.t;
      if (!n) { if (close(m.matrixWorld.elements, s)) nearest(g, m.matrixWorld, both); } else for (let i = 0; i < n; i++) { I4.fromArray((m as InstancedMesh).instanceMatrix.array, i * 16).premultiply(m.matrixWorld); if (close(I4.elements, s)) nearest(g, I4, both); }
      if (S.t < t0) S.of = m;
    }
  }
  const c = o.children; for (let i = 0; i < c.length; i++) struck(c[i]);
}
/** The nearest triangle of this mesh on the line E + D·t. */
function nearest(g: BufferGeometry, at: Matrix4, both: boolean): void {
  if (Math.abs(at.determinant()) < 1e-12) return; M.copy(at).invert(); v.copy(E).applyMatrix4(M); w.copy(E).add(D).applyMatrix4(M).sub(v);
  const P = g.getAttribute('position').array, A = g.getAttribute('aux').array, X = g.index!.array, B = boxes(g), ex = v.x, ey = v.y, ez = v.z, lx = w.x, ly = w.y, lz = w.z, ix = 1 / (lx || 1e-9), iy = 1 / (ly || 1e-9), iz = 1 / (lz || 1e-9);
  for (let c = 0; c < B.length; c += 6) {
    const ax = (B[c] - ex) * ix, bx = (B[c + 3] - ex) * ix, ay = (B[c + 1] - ey) * iy, by = (B[c + 4] - ey) * iy, az = (B[c + 2] - ez) * iz, bz = (B[c + 5] - ez) * iz, t0 = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz)), t1 = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz)); if (t1 < t0 || t1 < 0 || t0 > S.t) continue;
    for (let t = (c / 6) * CL * 3, end = Math.min(X.length, t + CL * 3); t < end; t += 3) {
      const kind = A[X[t] * 4 + 2]; if (UNSEEN.has(kind)) continue;
      const u = X[t] * 3, p = X[t + 1] * 3, q = X[t + 2] * 3, x0 = P[u], y0 = P[u + 1], z0 = P[u + 2], e1x = P[p] - x0, e1y = P[p + 1] - y0, e1z = P[p + 2] - z0, e2x = P[q] - x0, e2y = P[q + 1] - y0, e2z = P[q + 2] - z0, hx = ly * e2z - lz * e2y, hy = lz * e2x - lx * e2z, hz = lx * e2y - ly * e2x, det = e1x * hx + e1y * hy + e1z * hz;
      if (both ? det < 1e-9 && det > -1e-9 : det < 1e-9) continue; const f = 1 / det, sx = ex - x0, sy = ey - y0, sz = ez - z0, a = f * (sx * hx + sy * hy + sz * hz); if (a < 0 || a > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, b = f * (lx * qx + ly * qy + lz * qz); if (b < 0 || a + b > 1) continue; const d = f * (e2x * qx + e2y * qy + e2z * qz); if (d > 1e-3 && d < S.t) { S.t = d; S.kind = kind; }
    }
  }
}
/** Is this a place where she can stand? A courtyard of stone, a jetty of wood: whoever clicks there wants to go there. */
export function onFloor(ctx: SceneCtx, h: P3): boolean { const n = ctx.nav; if (n.empty) return false; const y = n.height(h.x, h.z, h.y, 0.4); return !Number.isNaN(y) && Math.abs(y - h.y) < 0.14 && n.free(h.x, h.z, y); }
/** What this line of sight meets first in the world, and what that is made of. d has length 1. null = only sky. */
export function strike(ctx: SceneCtx, o: P3, d: P3): Hit | null {
  E.set(o.x, o.y, o.z); D.set(d.x, d.y, d.z); mid.copy(E).addScaledVector(D, 250); girth = 0.02; S.t = Infinity; S.kind = -1; S.of = null; struck(ctx.scene); const of = S.of; S.of = null; return S.kind < 0 ? null : { x: o.x + d.x * S.t, y: o.y + d.y * S.t, z: o.z + d.z * S.t, kind: S.kind, of };
}
