/**
 * What no label may ever cover: every sign that is written somewhere in the picture, she, and the faces of the others. Boxes in CSS pixels, worked out from where things
 * really are, so no scene has to say anything. Only asked while a label is to be seen (src/ui/pins.ts, settle()).
 */
import { Euler, Quaternion, Vector3, type Matrix4 } from 'three';
import type { App } from '../core/app';
import { tallOf, wideOf } from '../core/sight';
import { ink } from '../ink/app';
import { game } from './game';

const v = new Vector3(), e = new Euler(0, 0, 0, 'YXZ'), q = new Quaternion(), one = new Float32Array(10), p = { x: 0, y: 0 };

/** left, top, right, bottom, one after the other. */
export interface Boxes { readonly a: Float32Array; n: number; add(l: number, t: number, r: number, b: number): void }

/** The box around some corners, if it is in the picture and big enough to be read. */
let l = 0, t = 0, r = 0, b = 0, ok = true;
const begin = (): void => { l = t = Infinity; r = b = -Infinity; ok = true; };
const corner = (a: App, x: number, y: number, z: number): void => { if (!a.cam.project(x, y, z, p)) { ok = false; return; } if (p.x < l) l = p.x; if (p.x > r) r = p.x; if (p.y < t) t = p.y; if (p.y > b) b = p.y; };
const end = (a: App, to: Boxes, least = 9): void => { if (ok && r > 0 && b > 0 && l < a.width && t < a.height && Math.max(r - l, b - t) >= least) to.add(l, t, r, b); };
/** Something upright that is turned to the eye: its foot, how high and half as wide. */
const upright = (a: App, x: number, y: number, z: number, high: number, side: number, to: Boxes): void => { const R = a.cam.right; begin(); corner(a, x - R.x * side, y, z - R.z * side); corner(a, x + R.x * side, y + high, z + R.z * side); end(a, to); };
/** Something flat: its middle, how it is turned, half its width and height. */
const flat = (a: App, X: number, Y: number, Z: number, x: number, y: number, z: number, w: number, side: number, high: number, to: Boxes, m: Matrix4 | null = null): void => {
  const rx = (1 - 2 * (y * y + z * z)) * side, ry = 2 * (x * y + w * z) * side, rz = 2 * (x * z - w * y) * side, ux = 2 * (x * y - w * z) * high, uy = (1 - 2 * (x * x + z * z)) * high, uz = 2 * (y * z + w * x) * high; begin();
  for (let k = 0; k < 4; k++) { const s = k & 1 ? 1 : -1, u = k & 2 ? 1 : -1; v.set(X + rx * s + ux * u, Y + ry * s + uy * u, Z + rz * s + uz * u); if (m) v.applyMatrix4(m); corner(a, v.x, v.y, v.z); } end(a, to);
};

export function onScreen(a: App, to: Boxes): void {
  const c = a.ctx; if (!c) return; const her = a.player;
  if (her.visible) upright(a, her.pos.x, her.pos.y, her.pos.z, tallOf(her) * 1.04, wideOf(her) * 1.15, to);
  for (const x of c.actors) { if (x === her || !x.visible) continue; const h = tallOf(x), s = h * 0.2, y = Math.min(h - s, x.eyeLevel * x.scale); upright(a, x.pos.x, x.pos.y + y - s, x.pos.z, s * 2.1, s * 1.1, to); }
  const sheets = game.stage?.sheets; if (sheets) for (const s of sheets.all) { if (!s.glyph || s.grow < 0.3) continue; sheets.middle(s, v); const k = Math.max(s.size * s.grow, sheets.minPx / Math.max(1, a.cam.pixelsPerMetre(v.x, v.y, v.z))) * 0.5; upright(a, v.x, v.y - k, v.z, k * 2, k * 0.9, to); }
  for (const s of game.stage?.painted ?? []) { const d = s.def; if (d.when && !d.when()) continue; const k = d.size * 0.5, n = [...d.text].length * (d.advance ?? 1); e.set(-(d.lean ?? 0), d.yaw ?? 0, 0); q.setFromEuler(e); flat(a, s.pos.x, s.pos.y, s.pos.z, q.x, q.y, q.z, q.w, d.vertical ? k : k * n, d.vertical ? k * n : k, to); }
  for (const { ctx, g } of ink.boards) {
    if (ctx !== c || !g.mesh.visible) continue;
    for (let i = 0; i < g.count; i++) { g.read(i, one); if (one[9] * Math.min(1, one[8] * 5) > 0.2 && one[3] > 0.02) flat(a, one[0], one[1], one[2], one[4], one[5], one[6], one[7], one[3] * 0.47, one[3] * 0.47, to, g.mesh.matrixWorld); }
  }
}
