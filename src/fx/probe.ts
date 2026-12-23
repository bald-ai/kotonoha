/**
 * Probe: "what is that?" The game calls a joke with a point and a size. This finds the thing that is really there: a person, or the object whose
 * surface is nearest, how high and wide it is, where the ground is and how far its front stands out. Looked up once per place and remembered.
 */
import { Matrix4, Vector3, type InstancedMesh, type Mesh, type Object3D } from 'three';
import type { Actor } from '../core/actor';
import type { SceneCtx } from '../core/scene';
import { KIND } from '../kit/geo';
import { stageOf } from '../game/stage';

export interface Thing {
  who: 'thing' | 'person' | 'her' | 'fox';
  actor: Actor | null;
  /** Foot: middle of the thing, on the ground. */
  x: number; y: number; z: number;
  /** Height above the foot, full width across the picture. */
  h: number; w: number;
  /** Outline block for the soft body, -1 = everything that is near. */
  block: number;
  /** How far the front stands out towards the viewer. */
  front: number;
  /** A sheet of paper hangs in front of it: height of its middle above the foot, or NaN. */
  paper: number;
  /** Part of something huge (a cliff, a gate, a house): only this spot of it takes part. */
  part: boolean;
  /** Where a face fits on it, seen from the camera: right of the foot, above the foot, and how big it may get. size 0 = nowhere. Unset = the usual place. */
  face?: { x: number; y: number; size: number };
  /** People: where the top of the head is right now, right of the foot and towards the viewer (they sit, they bend). */
  tip?: { x: number; z: number };
  /** People: height of the eyes above the foot, if they have no joints for them. */
  eye?: number;
  /** People: where the joints of their eyes are, for gaze(). */
  eyes?: Eyes;
}
interface Eyes { data: Float32Array; a: number; b: number; ra: readonly [number, number, number]; rb: readonly [number, number, number] }
/** Where somebody's eyes are right now: right of the foot, above it, towards the viewer; s = size of the head as our faces count it. */
export function gaze(t: Thing, rx: number, rz: number, out: { x: number; y: number; z: number; s: number }): void {
  const e = t.eyes; if (!e) { out.x = out.z = 0; out.y = t.eye ?? t.h * 0.68; out.s = t.h * 0.42; return; } const m = e.data, p = (i: number, r: readonly [number, number, number], k: number): number => m[i + k * 4] * r[0] + m[i + k * 4 + 1] * r[1] + m[i + k * 4 + 2] * r[2] + m[i + k * 4 + 3];
  const ax = p(e.a, e.ra, 0), ay = p(e.a, e.ra, 1), az = p(e.a, e.ra, 2), bx = p(e.b, e.rb, 0), by = p(e.b, e.rb, 1), bz = p(e.b, e.rb, 2), x = (ax + bx) / 2 - t.x, z = (az + bz) / 2 - t.z, gap = Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by) + (az - bz) * (az - bz));
  out.x = x * rx + z * rz; out.y = (ay + by) / 2 - t.y; out.z = -x * rz + z * rx; out.s = gap > 0.02 ? Math.max(t.h * 0.16, Math.min(t.h * 0.55, gap / 0.4)) : t.h * 0.42;
}

const SKIP = new Set<number>([KIND.water, KIND.snow, KIND.ground, KIND.sky, KIND.cloud, KIND.waterfall]);
const inv = new Matrix4(), im = new Matrix4(), mw = new Matrix4(), a = new Vector3(), b = new Vector3(), c = new Vector3(), q = new Vector3(), ab = new Vector3(), ac = new Vector3(), ap = new Vector3();

/** Squared distance from p to triangle a b c. */
function near(p: Vector3): number {
  ab.subVectors(b, a); ac.subVectors(c, a); ap.subVectors(p, a);
  const d1 = ab.dot(ap), d2 = ac.dot(ap); if (d1 <= 0 && d2 <= 0) return ap.lengthSq();
  q.subVectors(p, b); const d3 = ab.dot(q), d4 = ac.dot(q); if (d3 >= 0 && d4 <= d3) return q.lengthSq();
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return q.copy(a).addScaledVector(ab, d1 / (d1 - d3)).distanceToSquared(p);
  q.subVectors(p, c); const d5 = ab.dot(q), d6 = ac.dot(q); if (d6 >= 0 && d5 <= d6) return q.lengthSq();
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return q.copy(a).addScaledVector(ac, d2 / (d2 - d6)).distanceToSquared(p);
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return q.subVectors(c, b).multiplyScalar((d4 - d3) / (d4 - d3 + d5 - d6)).add(b).distanceToSquared(p);
  const n = 1 / (va + vb + vc); return q.copy(a).addScaledVector(ab, vb * n).addScaledVector(ac, vc * n).distanceToSquared(p);
}

interface Hit { d: number; mesh: Mesh | null; inst: number; block: number; kind: number }
const best: Hit = { d: 0, mesh: null, inst: -1, block: -1, kind: 0 };
/** Visits every solid mesh in the scene. */
function solids(o: Object3D, fn: (m: Mesh) => void): void { if (!o.visible) return; const m = o as Mesh; if (m.isMesh && m.geometry.getAttribute('aux') && m.geometry.index && !m.geometry.getAttribute('bone') && !m.userData.fx) fn(m); for (const k of o.children) solids(k, fn); }
/** Matrix of copy i of a mesh. */
function place(m: Mesh, i: number, out: Matrix4): Matrix4 { if (i < 0) return out.copy(m.matrixWorld); (m as InstancedMesh).getMatrixAt(i, im); return out.multiplyMatrices(m.matrixWorld, im); }
const reach = (m: Matrix4, r: number): number => { const e = m.elements; return r * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])); };
/** Runs fn for every copy of the mesh that could lie within `far` of p. */
function copies(m: Mesh, p: Vector3, far: number, fn: (i: number) => void): void {
  const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere!, n = (m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).count : 0;
  for (let i = n ? 0 : -1; i < n; i++) { place(m, i, mw); q.copy(s.center).applyMatrix4(mw); if (q.distanceTo(p) < reach(mw, s.radius) + far) fn(i); }
}

function nearest(ctx: SceneCtx, p: Vector3, far: number): void {
  best.d = far * far; best.mesh = null; best.block = -1; const at = new Vector3();
  solids(ctx.scene, (m) => {
    if (m.geometry.getAttribute('iPos')) return;
    copies(m, p, far, (i) => {
      place(m, i, mw); const k = reach(mw, 1); at.copy(p).applyMatrix4(inv.copy(mw).invert());
      const P = m.geometry.getAttribute('position').array, A = m.geometry.getAttribute('aux').array, X = m.geometry.index!.array; let r = Math.sqrt(best.d) / k;
      for (let t = 0; t < X.length; t += 3) {
        const u = X[t] * 3, v = X[t + 1] * 3, w = X[t + 2] * 3;
        if ((P[u] > at.x + r && P[v] > at.x + r && P[w] > at.x + r) || (P[u] < at.x - r && P[v] < at.x - r && P[w] < at.x - r) || (P[u + 1] > at.y + r && P[v + 1] > at.y + r && P[w + 1] > at.y + r) || (P[u + 1] < at.y - r && P[v + 1] < at.y - r && P[w + 1] < at.y - r) || (P[u + 2] > at.z + r && P[v + 2] > at.z + r && P[w + 2] > at.z + r) || (P[u + 2] < at.z - r && P[v + 2] < at.z - r && P[w + 2] < at.z - r)) continue;
        const o = (u / 3) * 4; if (SKIP.has(A[o + 2])) continue;
        a.set(P[u], P[u + 1], P[u + 2]); b.set(P[v], P[v + 1], P[v + 2]); c.set(P[w], P[w + 1], P[w + 2]);
        const d = near(at) * k * k; if (d < best.d) { best.d = d; best.mesh = m; best.inst = i; best.block = Math.floor(A[o + 3] / 4); best.kind = A[o + 2]; r = Math.sqrt(d) / k; }
      }
    });
  });
}

/** Highest ground (or anything flat to stand on) under a point. */
function floorAt(ctx: SceneCtx, x: number, z: number, below: number): number {
  let y = -Infinity;
  solids(ctx.scene, (m) => {
    if (m.geometry.getAttribute('iPos') || (m as InstancedMesh).isInstancedMesh) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const P = g.getAttribute('position').array, A = g.getAttribute('aux').array, X = g.index!.array, e = m.matrixWorld.elements; if (e[0] !== 1 || e[10] !== 1) return; const px = x - e[12], pz = z - e[14], bb = g.boundingBox!; if (px < bb.min.x || px > bb.max.x || pz < bb.min.z || pz > bb.max.z) return;
    for (let t = 0; t < X.length; t += 3) {
      const o = X[t] * 4; if (A[o + 2] !== KIND.ground && A[o + 2] !== KIND.snow && A[o + 2] !== KIND.water) continue;
      const u = X[t] * 3, v = X[t + 1] * 3, w = X[t + 2] * 3, x0 = P[u], x1 = P[v], x2 = P[w]; if ((x0 > px && x1 > px && x2 > px) || (x0 < px && x1 < px && x2 < px)) continue;
      const z0 = P[u + 2], z1 = P[v + 2], z2 = P[w + 2], D = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2); if (Math.abs(D) < 1e-9) continue;
      const l0 = ((z1 - z2) * (px - x2) + (x2 - x1) * (pz - z2)) / D, l1 = ((z2 - z0) * (px - x2) + (x0 - x2) * (pz - z2)) / D, l2 = 1 - l0 - l1; if (l0 < 0 || l1 < 0 || l2 < 0) continue;
      const h = l0 * P[u + 1] + l1 * P[v + 1] + l2 * P[w + 1] + e[13]; if (h > y && h < below) y = h;
    }
  });
  return y;
}

// ───────────────────────────────────────────── where does a face fit?
const MOST = 5000, tri = new Float32Array(MOST * 9), mine = new Uint8Array(MOST), G = 9, good = new Uint8Array(G * G); let tris = 0;
/** All solid triangles around p, in the world; `own` says which of them belong to the thing itself. */
function gather(ctx: SceneCtx, p: Vector3, far: number, own: (m: Mesh, i: number, block: number, kind: number) => boolean): void {
  tris = 0; const at = new Vector3();
  solids(ctx.scene, (m) => { if (m.geometry.getAttribute('iPos')) return; copies(m, p, far, (i) => {
    place(m, i, mw); const k = reach(mw, 1), r = far / k; at.copy(p).applyMatrix4(inv.copy(mw).invert()); const P = m.geometry.getAttribute('position').array, A = m.geometry.getAttribute('aux').array, X = m.geometry.index!.array;
    for (let t = 0; t < X.length && tris < MOST; t += 3) {
      const u = X[t] * 3, v = X[t + 1] * 3, w = X[t + 2] * 3; if (Math.min(P[u], P[v], P[w]) > at.x + r || Math.max(P[u], P[v], P[w]) < at.x - r || Math.min(P[u + 1], P[v + 1], P[w + 1]) > at.y + r || Math.max(P[u + 1], P[v + 1], P[w + 1]) < at.y - r || Math.min(P[u + 2], P[v + 2], P[w + 2]) > at.z + r || Math.max(P[u + 2], P[v + 2], P[w + 2]) < at.z - r) continue;
      const o = (u / 3) * 4; if (A[o + 2] === KIND.sky) continue; const n = tris * 9; a.set(P[u], P[u + 1], P[u + 2]).applyMatrix4(mw).toArray(tri, n); a.set(P[v], P[v + 1], P[v + 2]).applyMatrix4(mw).toArray(tri, n + 3); a.set(P[w], P[w + 1], P[w + 2]).applyMatrix4(mw).toArray(tri, n + 6); mine[tris++] = !SKIP.has(A[o + 2]) && own(m, i, Math.floor(A[o + 3] / 4), A[o + 2]) ? 1 : 0;
    }
  }); });
}
/** First thing that a look from e towards t meets: 1 = the thing itself, 0 = something else or nothing. */
function sees(e: Vector3, t: Vector3, slack: number): number {
  const dx = t.x - e.x, dy = t.y - e.y, dz = t.z - e.z, L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; let first = 1 + slack / L, who = 0;
  for (let i = 0; i < tris; i++) {
    const o = i * 9, ax = tri[o], ay = tri[o + 1], az = tri[o + 2], e1x = tri[o + 3] - ax, e1y = tri[o + 4] - ay, e1z = tri[o + 5] - az, e2x = tri[o + 6] - ax, e2y = tri[o + 7] - ay, e2z = tri[o + 8] - az, hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, D = e1x * hx + e1y * hy + e1z * hz; if (D > -1e-9 && D < 1e-9) continue;
    const f = 1 / D, sx = e.x - ax, sy = e.y - ay, sz = e.z - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue; const k = f * (e2x * qx + e2y * qy + e2z * qz); if (k > 0 && k < first) { first = k; who = mine[i]; }
  }
  return who;
}
/** Looks at the thing from the camera through a grid and finds the widest free patch near (x0, y0), the usual place of a face. */
function patch(r: Thing, e: Vector3, rx: number, rz: number, w: number, h: number, x0: number, y0: number, slack: number): { x: number; y: number; size: number } {
  const t = new Vector3(), dx = w / G, dy = h / G; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = (i + 0.5) * dx - w / 2, y = (j + 0.5) * dy; t.set(r.x + rx * x, r.y + y, r.z + rz * x); good[j * G + i] = sees(e, t, slack); }
  let bx = 0, by = 0, most = 0, bs = -Infinity;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { if (!good[j * G + i]) continue; let d = Math.min((i + 0.5) * dx, (G - i - 0.5) * dx, (j + 0.5) * dy, (G - j - 0.5) * dy); for (let l = 0; l < G; l++) for (let k = 0; k < G; k++) if (!good[l * G + k]) d = Math.min(d, Math.max(Math.abs(k - i) * dx - dx / 2, Math.abs(l - j) * dy - dy / 2)); const x = (i + 0.5) * dx - w / 2, y = (j + 0.5) * dy, s = Math.min(d, 0.55) - 0.22 * Math.hypot(x - x0, y - y0); if (s > bs) { bs = s; most = d; bx = x; by = y; } }
  return { x: bx, y: by, size: most * 2 };
}

const known = new Map<string, Thing>(); let where = '';
const actorHeight = (x: Actor): number => { const p = x.puppets[0]; if (!p) return 0.9 * x.scale; const g = p.mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox!.max.y * x.scale; };

/** How high somebody is in this very pose, and where the crown of the head is. */
function pose(act: Actor): { h: number; x: number; z: number } | null {
  let top = -Infinity, x = 0, z = 0, n = 0; for (const p of act.puppets) { if (!p.mesh.visible) continue; const P = p.mesh.geometry.getAttribute('position').array, B = p.mesh.geometry.getAttribute('bone')?.array, J = (p as unknown as { data: Float32Array }).data; if (!B || !J) continue; for (let pass = 0; pass < 2; pass++) for (let i = 0, k = 0; k < P.length; i += 4, k += 3) { const m = B[i] * 12, y = J[m + 4] * P[k] + J[m + 5] * P[k + 1] + J[m + 6] * P[k + 2] + J[m + 7]; if (!pass) { if (y > top) top = y; } else if (y > top - 0.12) { x += J[m] * P[k] + J[m + 1] * P[k + 1] + J[m + 2] * P[k + 2] + J[m + 3]; z += J[m + 8] * P[k] + J[m + 9] * P[k + 1] + J[m + 10] * P[k + 2] + J[m + 11]; n++; } } }
  return n && top - act.pos.y > 0.1 && top - act.pos.y < 4 ? { h: top - act.pos.y, x: x / n - act.pos.x, z: z / n - act.pos.z } : null;
}
function eyesOf(act: Actor): Eyes | undefined {
  for (const p of act.puppets) { const n = p.rig.names as readonly string[], q = p as unknown as { data: Float32Array }, r = p.rig.rest as ArrayLike<number>, at = (i: number): readonly [number, number, number] => [r[i * 3], r[i * 3 + 1], r[i * 3 + 2]]; let a = n.indexOf('eyeL'), b = n.indexOf('eyeR'); if (a < 0) a = b = n.indexOf('eyes'); if (a < 0) a = b = n.indexOf('eye'); if (a < 0) continue; if (b < 0) b = a; return { data: q.data, a: a * 12, b: b * 12, ra: at(a), rb: at(b) }; }
  return undefined;
}
/** People are looked up every time, they move. */
function person(ctx: SceneCtx, act: Actor, rx = 1, rz = 0): Thing {
  const p = act.puppets[0], g = p?.mesh.geometry, w = g?.boundingBox ? Math.min(g.boundingBox.max.x - g.boundingBox.min.x, 1.6) : 0.6, now = pose(act), h = now?.h ?? actorHeight(act), e = act.eyeLevel;
  return { who: act === ctx.player ? 'her' : act.name === 'fox' ? 'fox' : 'person', actor: act, x: act.pos.x, y: act.pos.y, z: act.pos.z, h, eye: e > h * 0.42 && e < h * 0.95 ? e : h * 0.68, eyes: eyesOf(act), ...(now ? { tip: { x: now.x * rx + now.z * rz, z: -now.x * rz + now.z * rx } } : {}), w: w * act.scale, block: -1, front: 0.3 * act.scale, paper: NaN, part: false };
}

/** What is at this point? `right` = camera right on the ground (x, z). */
export function probe(ctx: SceneCtx, at: readonly [number, number, number], size: number, rx: number, rz: number): Thing {
  if (where !== ctx.id) { known.clear(); where = ctx.id; }
  const p = new Vector3(at[0], at[1], at[2]); let paper = NaN, knot: Vector3 | null = null;
  // Something clickable sits exactly here: does it belong to somebody? Does paper hang there?
  for (const i of ctx.items.list) if (i.pos.distanceToSquared(p) < 1e-4) {
    const d = i.def.at, t = stageOf(ctx)?.targets.find((x) => x.id === i.id) as { def?: { at?: unknown }; at?: unknown; knot?: () => readonly [number, number, number] } | undefined, own = (t ? (t.def?.at ?? t.at) : d) as { pos?: Vector3 } | undefined;
    if (own && typeof own === 'object' && 'pos' in own) for (const x of ctx.actors) if (x.pos === own.pos) { const r = person(ctx, x, rx, rz); if (t) r.paper = at[1] - x.pos.y; return r; }
    if (t) { paper = at[1]; const k = t.knot?.(); if (k) knot = new Vector3(k[0], k[1], k[2]); }
  }
  let act: Actor | null = null, da = 0.55;
  for (const x of ctx.actors) { if (!x.visible) continue; const d = Math.hypot(x.pos.x - p.x, x.pos.z - p.z), h = actorHeight(x), dy = Math.max(0, x.pos.y - 0.1 - p.y, p.y - x.pos.y - h - 0.5), e = Math.hypot(d, dy); if (e < da && (x.name !== 'fox' || d < 0.2)) { da = e; act = x; } }
  if (act && da < 0.16) return person(ctx, act, rx, rz);
  const key = `${Math.round(at[0] * 4)},${Math.round(at[1] * 4)},${Math.round(at[2] * 4)},${Math.round(Math.atan2(rz, rx) * 4)}`, old = known.get(key); if (old && !act) return old;

  nearest(ctx, knot ?? p, Math.max(1, size * 1.3));
  if (act && (!best.mesh || Math.sqrt(best.d) > da - 0.05)) return person(ctx, act, rx, rz);
  const r: Thing = { who: 'thing', actor: null, x: p.x, y: p.y - size * 0.7, z: p.z, h: size * 1.3, w: size * 1.3, block: -1, front: size * 0.6, paper: NaN, part: false };
  let m = best.mesh; const mid0 = knot ?? p;
  if (m) {
    // How big is it? Everything with the same outline block, as long as it is not at the other end of the world.
    const lo = new Vector3(Infinity, Infinity, Infinity), hi = new Vector3(-Infinity, -Infinity, -Infinity), P = m.geometry.getAttribute('position').array, A = m.geometry.getAttribute('aux').array, X = m.geometry.index!.array, inst = best.inst, block = best.block; place(m, inst, mw);
    let R0 = Infinity, R1 = -Infinity, F = -Infinity;
    for (let t = 0; t < X.length; t += 3) {
      const o = X[t] * 4; if (Math.floor(A[o + 3] / 4) !== block || SKIP.has(A[o + 2])) continue;
      a.fromArray(P, X[t] * 3).applyMatrix4(mw); b.fromArray(P, X[t + 1] * 3).applyMatrix4(mw); c.fromArray(P, X[t + 2] * 3).applyMatrix4(mw);
      if (Math.hypot(Math.max(0, Math.min(a.x, b.x, c.x) - mid0.x, mid0.x - Math.max(a.x, b.x, c.x)), Math.max(0, Math.min(a.z, b.z, c.z) - mid0.z, mid0.z - Math.max(a.z, b.z, c.z))) > 2.6) continue;
      for (const v of [a, b, c]) { lo.min(v); hi.max(v); const s = v.x * rx + v.z * rz; if (s < R0) R0 = s; if (s > R1) R1 = s; const f = -v.x * rz + v.z * rx; if (f > F) F = f; }
    }
    if (R1 - R0 < 0.05 && hi.y - lo.y < 0.1) m = null; else { // (a leaf that is just being put away, a thread)
    r.x = (lo.x + hi.x) / 2; r.z = (lo.z + hi.z) / 2; let top = hi.y; r.w = R1 - R0; r.block = block; r.front = F - (-r.x * rz + r.z * rx);
    // leaves of a tree are cards of their own
    let leafy = false; const wood = best.kind === KIND.wood || best.kind === KIND.foliage;
    if (wood) solids(ctx.scene, (l) => {
      const I = l.geometry.getAttribute('iPos'); if (!I || hi.y - lo.y < 1.2) return; const V = I.array; let n = 0, y1 = -Infinity, a0 = Infinity, a1 = -Infinity;
      for (let i = 0; i < V.length; i += 4) { const x = V[i], y = V[i + 1], z = V[i + 2]; if (Math.hypot(x - r.x, z - r.z) > Math.max(1.5, (hi.y - lo.y) * 0.55) || y < lo.y + (hi.y - lo.y) * 0.3 || y > hi.y + 1.6) continue; n++; if (y > y1) y1 = y; const s = x * rx + z * rz; if (s < a0) a0 = s; if (s > a1) a1 = s; }
      if (n > 12) { top = Math.max(top, y1 + 0.1); r.w = Math.max(r.w, a1 - a0); r.block = -1; r.front = Math.max(r.front, r.w * 0.4); leafy = true; }
    });
    const g = floorAt(ctx, r.x, r.z, Math.min(p.y, top) + 0.3); r.y = Math.max(lo.y, g === -Infinity ? lo.y : g); r.h = Math.max(0.12, top - r.y);
    // Something that runs towards us (a bank, a wall): its near end acts.
    if (r.front > Math.max(0.8, r.w * 0.75)) { const d = r.front - r.w * 0.6; r.x -= rz * d; r.z += rx * d; r.front = r.w * 0.6; }
    // Too big to take part as a whole: the spot under the word does it alone.
    if ((r.w > 4.2 && r.h > 2) || r.w > 6 || (p.y - r.y > 3.4 && r.h > 5)) { const s = Math.max(size, 0.8); r.part = true; r.x = p.x; r.z = p.z; r.y = p.y - s * 0.9; r.h = s * 1.8; r.w = s * 1.8; r.block = -1; r.front = 0.3; }
    // A face goes where there is something to see of it: not between the posts of a gate, not in the air beside a rock.
    if (r.w > 0.3 && !leafy) { const e = ctx.app.cam.cam.position, mid = new Vector3(r.x, r.y + r.h / 2, r.z), any = r.part, usual = r.h > r.w * 1.5 ? r.h - r.w * 0.55 : r.h * 0.56; gather(ctx, mid, Math.hypot(r.w, r.h) * 0.5 + 0.5, (x, i, bl, kind) => (any ? kind !== KIND.paper && kind !== KIND.letter : x === m && i === inst && bl === block)); r.face = patch(r, e, rx, rz, r.w, r.h, 0, usual, Math.max(0.3, r.w * 0.6)); if (any && r.face.size > 0.05) { const s = r.face.size; r.h = r.w = Math.min(r.w, Math.max(0.6, s * 1.5)); r.x += rx * r.face.x; r.z += rz * r.face.x; r.y += r.face.y - r.h * 0.56; r.face = { x: 0, y: r.h * 0.56, size: s }; } } }
  }
  if (!m) r.face = { x: 0, y: r.h * 0.56, size: 0 };
  if (!Number.isNaN(paper)) r.paper = paper - r.y;
  known.set(key, r);
  return r;
}
