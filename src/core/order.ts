/**
 * Order — what stands in front is painted first. A pixel that lies behind something already painted costs nothing; one that is painted and then painted over
 * costs as much as one that is seen. The picture is the same to the last bit, a fifth to a third fewer pixels of the world are worked out (docs/PERF.md).
 *
 *   things(scene, f)        the drawings of a place, nearest first; people and what moves before everything else
 *   *triangles(scene, f)    inside every large drawing that never moves: its triangles in packets, nearest packet first. Once, before it goes to the graphics card
 *
 * f = the way the camera of the place looks. Between the pictures of one place it turns little; where it does, the order is only less good, never wrong.
 */
import { CustomBlending, Vector3, type BufferGeometry, type InstancedMesh, type Material, type Mesh, type Object3D } from 'three';
import type { Shot } from './camera';
import { CL, unbox } from './sight';

const D = Math.PI / 180;
/** The way a shot looks. */
export function looks(s: Shot): Vector3 {
  if (s.eye) return new Vector3(s.look[0] - s.eye[0], s.look[1] - s.eye[1], s.look[2] - s.eye[2]).normalize();
  const y = (s.yaw ?? 25) * D, p = (s.pitch ?? 24) * D; return new Vector3(-Math.sin(y) * Math.cos(p), -Math.sin(p), -Math.cos(y) * Math.cos(p));
}
/** How late it is painted: by its middle, and large things (the ground, a mountain) later still, for whatever stands on them is in front of them. */
function late(o: Object3D, f: Vector3): number {
  const m = o as InstancedMesh; if (!m.isMesh || m.geometry.getAttribute('bone')) return -1e9; // people, and the group of things that move
  const a = m.material as Material; if (a.blending === CustomBlending || a.depthWrite === false) return 2e9; // what is laid over the others comes after them, as before one after the other
  const s = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere; if (!s) return 1e9;
  return s.center.dot(f) + s.radius / 2;
}
export function things(scene: Object3D, f: Vector3): void { const k = new Map(scene.children.map((o) => [o, late(o, f)])); scene.children.sort((a, b) => k.get(a)! - k.get(b)!); }

const sorted = new WeakSet<BufferGeometry>();
export function* triangles(scene: Object3D, f: Vector3): Generator<void> {
  for (const o of scene.children.slice()) {
    const m = o as Mesh, g = m.geometry; if (!m.isMesh || (m as InstancedMesh).isInstancedMesh || m.matrixWorldAutoUpdate || m.matrixAutoUpdate || sorted.has(g) || !g.index || g.index.count < 900 || g.drawRange.count !== Infinity || g.getAttribute('bone')) continue;
    const X = g.index.array, P = g.getAttribute('position').array, n = Math.ceil(X.length / 3 / CL), far = new Float64Array(n), e = m.matrixWorld.elements;
    const x = f.x * e[0] + f.y * e[1] + f.z * e[2], y = f.x * e[4] + f.y * e[5] + f.z * e[6], z = f.x * e[8] + f.y * e[9] + f.z * e[10]; // (nearly always the identity)
    for (let c = 0; c < n; c++) { let s = 0, t = c * CL * 3; const a = t, b = Math.min(X.length, t + CL * 3); for (; t < b; t++) { const v = X[t] * 3; s += P[v] * x + P[v + 1] * y + P[v + 2] * z; } far[c] = s / (b - a); }
    const old = X.slice(), order = Array.from(far.keys()).sort((a, b) => far[a] - far[b] || a - b); let w = 0; for (const c of order) for (let t = c * CL * 3, b = Math.min(old.length, t + CL * 3); t < b; t++) X[w++] = old[t];
    g.index.needsUpdate = true; sorted.add(g); unbox(g); yield;
  }
}
