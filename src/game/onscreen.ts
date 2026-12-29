/**
 * What no paper may ever cover: every sign that is written somewhere in the picture, a ring that waits for one, she, and the faces of the others. Boxes in CSS pixels, worked out from where things
 * really are, so no scene has to say anything. Only asked while there is paper on the picture (src/ui/room.ts).
 */
import { Euler, Quaternion, Vector3, type InstancedMesh, type Matrix4, type Mesh, type Object3D } from 'three';
import type { App } from '../core/app';
import { tallOf, wideOf } from '../core/sight';
import { ink } from '../ink/app';
import type { Boxes } from '../ui/room';
import { game } from './game';
import { EMPTY } from './sheets';

const v = new Vector3(), e = new Euler(0, 0, 0, 'YXZ'), q = new Quaternion(), one = new Float32Array(10), p = { x: 0, y: 0 };

/** The box around some corners, if it is in the picture and big enough to be read. */
let l = 0, t = 0, r = 0, b = 0, ok = true;
const begin = (): void => { l = t = Infinity; r = b = -Infinity; ok = true; };
const corner = (a: App, x: number, y: number, z: number): void => { if (!a.cam.project(x, y, z, p)) { ok = false; return; } if (p.x < l) l = p.x; if (p.x > r) r = p.x; if (p.y < t) t = p.y; if (p.y > b) b = p.y; };
const end = (a: App, to: Boxes, bad = 2, least = 9): void => { if (ok && r > 0 && b > 0 && l < a.width && t < a.height && Math.max(r - l, b - t) >= least) to.add(l, t, r, b, bad); };
/** Something upright that is turned to the eye: its foot, how high and half as wide. */
const upright = (a: App, x: number, y: number, z: number, high: number, side: number, to: Boxes, bad = 2): void => { const R = a.cam.right; begin(); corner(a, x - R.x * side, y, z - R.z * side); corner(a, x + R.x * side, y + high, z + R.z * side); end(a, to, bad); };
/** Something flat: its middle, how it is turned, half its width and height. */
const flat = (a: App, X: number, Y: number, Z: number, x: number, y: number, z: number, w: number, side: number, high: number, to: Boxes, m: Matrix4 | null = null): void => {
  const rx = (1 - 2 * (y * y + z * z)) * side, ry = 2 * (x * y + w * z) * side, rz = 2 * (x * z - w * y) * side, ux = 2 * (x * y - w * z) * high, uy = (1 - 2 * (x * x + z * z)) * high, uz = 2 * (y * z + w * x) * high; begin();
  for (let k = 0; k < 4; k++) { const s = k & 1 ? 1 : -1, u = k & 2 ? 1 : -1; v.set(X + rx * s + ux * u, Y + ry * s + uy * u, Z + rz * s + uz * u); if (m) v.applyMatrix4(m); corner(a, v.x, v.y, v.z); } end(a, to);
};

/** What glows gold in a place without being a leaf: the hole of a sign, the hollow of a tag, the empty lights of the ferry. Looked for once a second. */
let goldIn: object | null = null, goldAt = -9; const golden: Object3D[] = [];
function gold(a: App, c: NonNullable<App['ctx']>): void { if (goldIn === c && c.time - goldAt < 1 && c.time >= goldAt) return; goldIn = c; goldAt = c.time; golden.length = 0; c.scene.traverseVisible((o) => { if (o.name === 'gold' || o.name === 'lights') golden.push(o); }); void a; }

/** Where she stands on the page, all of her: left, top, right, bottom. false = she is not to be seen. */
export function herBox(a: App, to: number[]): boolean {
  const h = a.player; if (!a.ctx || !h.visible) return false; const R = a.cam.right, s = wideOf(h) * 0.9; begin(); corner(a, h.pos.x - R.x * s, h.pos.y, h.pos.z - R.z * s); corner(a, h.pos.x + R.x * s, h.pos.y + tallOf(h), h.pos.z + R.z * s); to[0] = l; to[1] = t; to[2] = r; to[3] = b; return ok;
}

export function onScreen(a: App, to: Boxes): void {
  const c = a.ctx; if (!c) return; const her = a.player;
  if (her.visible) upright(a, her.pos.x, her.pos.y, her.pos.z, tallOf(her) * 1.04, wideOf(her) * 1.15, to, 3);
  for (const x of c.actors) { if (x === her || !x.visible) continue; const h = tallOf(x), s = h * 0.2, y = Math.min(h - s, x.eyeLevel * x.scale); upright(a, x.pos.x, x.pos.y + y - s, x.pos.z, s * 2.1, s * 1.1, to); }
  const sheets = game.stage?.sheets; if (sheets) for (const s of sheets.all) { if ((!s.glyph && s.shape !== EMPTY) || s.grow < 0.3) continue; /* a leaf, or the place that waits for one: the very thing the paper talks about */ sheets.middle(s, v); const k = Math.max(s.size * s.grow, sheets.minPx / Math.max(1, a.cam.pixelsPerMetre(v.x, v.y, v.z))) * 0.5; upright(a, v.x, v.y - k, v.z, k * 2, k * 0.9, to, s.shape === EMPTY ? 4 : 3); }
  for (const s of game.stage?.painted ?? []) { const d = s.def; if (d.when && !d.when()) continue; const k = d.size * 0.5, n = [...d.text].length * (d.advance ?? 1); e.set(-(d.lean ?? 0), d.yaw ?? 0, 0); q.setFromEuler(e); flat(a, s.pos.x, s.pos.y, s.pos.z, q.x, q.y, q.z, q.w, d.vertical ? k : k * n, d.vertical ? k * n : k, to); }
  // a ring that waits for its sign: paper on it hides the very thing it talks about ("put two signs together" lay on the gold ring of I-3)
  for (const g of game.stage?.rings ?? []) if (g.open()) { const k = g.def.r ?? 0.42; for (const s of g.slots) upright(a, s.pos.x, s.pos.y - k, s.pos.z, k * 2, k, to, 4); }
  gold(a, c); for (const o of golden) {
    if (!o.visible || !o.parent) continue; const m = o as Mesh;
    if (o.name === 'gold') { o.getWorldPosition(v); if (!m.geometry) continue; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const k = (m.geometry.boundingSphere?.radius ?? 0.3) * o.scale.x; upright(a, v.x, v.y - k, v.z, k * 2, k, to, 4); continue; }
    const L = m.geometry?.attributes.iLit?.array, A = (o as InstancedMesh).instanceMatrix?.array; if (!L || !A) continue; for (let i = 0; i < (o as InstancedMesh).count; i++) if (L[i * 4] === -2 && L[i * 4 + 3] > 0.3) { const k = L[i * 4 + 3] * 0.55; upright(a, A[i * 16 + 12], A[i * 16 + 13] - k, A[i * 16 + 14], k * 2, k, to, 4); }
  }
  const it = game.stage?.subject; if (it && it.until > c.time) upright(a, it.x, it.y - it.k, it.z, it.k * 2, it.k, to, 1);
  for (const { ctx, g } of ink.boards) {
    if (ctx !== c || !g.mesh.visible) continue;
    for (let i = 0; i < g.count; i++) { g.read(i, one); if (one[9] * Math.min(1, one[8] * 5) > 0.2 && one[3] > 0.02) flat(a, one[0], one[1], one[2], one[4], one[5], one[6], one[7], one[3] * 0.47, one[3] * 0.47, to, g.mesh.matrixWorld); }
  }
}

/** The world is changing in a big way: the camera is on its way to another picture, or colour floods over the paper. Nobody reads then (src/ui/turns.ts, tell.ts). */
export function changing(a: App): boolean { const f = a.ctx?.reveal.front; return a.cam.moving || (!!f && f[5] > 0); }

/** Does this very word stand there already, big enough to be read, close to this point of the page? Then nobody has to write it a second time. */
export function standsNear(a: App, text: string, x: number, y: number, far: number): boolean {
  const near = (X: number, Y: number, Z: number, size: number): boolean => a.cam.project(X, Y, Z, p) && Math.hypot(p.x - x, p.y - y) < far && size * a.cam.pixelsPerMetre(X, Y, Z) > 24, st = game.stage; if (!st) return false;
  for (const s of st.sheets.all) if (s.glyph === text && s.grow > 0.3) { st.sheets.middle(s, v); if (near(v.x, v.y, v.z, 1e3)) return true; } // (a leaf is never smaller on the screen than one can read)
  for (const s of st.written_) if (s.def.text === text && near(s.pos.x, s.pos.y, s.pos.z, s.def.size)) return true;
  return false;
}
