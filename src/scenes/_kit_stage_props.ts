/**
 * GALLERY of the props in src/kit/arch, one plinth each. #scene=kitprops --cam <name>
 * Only the plinth the camera looks at is visible. Contact sheet: python3 has no part in this: node tools/shot.mjs --script <json> with many cams.
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import type { Shot } from '../core/camera';
import { PIGMENT as C } from '../core/look-palette';
import { circle, type Geo } from '../kit/geo';
import * as A from '../kit/arch';
import { inset } from '../kit/stage';
import type { Mesh } from 'three';

type Make = (g: Geo, word: number) => A.Built;
interface Station { make: Make; /** frame height */ h: number; /** look height */ y: number; yaw?: number; x?: number; pitch?: number; floor?: number }
const row = (g: Geo, list: readonly [(g: Geo) => A.Built, number, number?, number?][]): A.Built => { const all = list.map(([f, x, z, yaw]) => A.place(f(g), [x, 0, z ?? 0], yaw ?? 0)); return { ...all[0], lights: all.flatMap((b) => b.lights) }; };

const STATIONS: Record<string, Station> = {
  pier: { make: (g, word) => A.place(A.pier(g, { word }), [-1.6, 0, -5.4]), h: 6.4, y: 0.2, yaw: 38, pitch: 15, floor: -1.1 },
  boats: { make: (g, word) => row(g, [[(q) => A.punt(q, { word }), -1.6, 0, 0.9], [(q) => A.raft(q, { word }), 2.2, 0.3, 0.5]]), h: 4.6, y: 0.3, yaw: 10, pitch: 20, floor: -0.12 },
  posts: { make: (g, word) => row(g, [[(q) => A.bridgePost(q, { word, rail: 1 }), -1.9, 0], [(q) => A.bridgePost(q, { word, style: 'old', height: 1.1 }), -0.4, -0.3], [(q) => A.mooringStone(q, { word }), 1.0, 0.1], [(q) => A.umbrellaStand(q, { word, n: 0 }), 2.7, -0.2], [(q) => A.umbrellaStand(q, { word, n: 3 }), 4.0, 0.1]]), h: 3.6, y: 0.8, x: 1, yaw: 8 },
  umbrellas: { make: (g, word) => row(g, [[(q) => { const u = A.umbrella(q, { word, r: 0.8 }); u.part.rotX(0.5).move(0, 1.5, 0); return u; }, -1.6], [(q) => { const u = A.umbrella(q, { word, r: 0.8, color: C.azurite, open: 0.6 }); u.part.move(0, 1.6, 0); return u; }, 0.1], [(q) => { const u = A.umbrella(q, { word, r: 0.8, color: C.ochre, ring: false }); u.part.rotX(1.75).move(0, 0.8, 0); return u; }, 2]]), h: 3, y: 0.9, yaw: 5 },
  lamps: { make: (g, word) => row(g, [[(q) => A.poleLantern(q, { word }), -2], [(q) => A.poleLantern(q, { word, style: 'box' }), 0], [(q) => A.poleLantern(q, { word, style: 'twin' }), 1.9]]), h: 4.4, y: 1.5, yaw: 8 },
  boards: { make: (g, word) => row(g, [[(q) => A.noticePost(q, { word }), -1.9], [(q) => A.noticePost(q, { word, style: 'plain' }), -0.4, 0.2], [(q) => A.postBox(q, { word }), 0.95, 0.1], [(q) => A.stake(q, { word }), 2, 0.3]]), h: 3, y: 0.9, yaw: 6 },
  signpost: { make: (g, word) => row(g, [[(q) => A.signpost(q, { word, arms: [{ to: 'up' }, { to: 0.2 }, { to: 2.9 }] }), -0.8], [(q) => A.signpost(q, { word, arms: [{ to: 0 }] }), 1.9, 0.2]]), h: 4, y: 1.3, yaw: 6 },
  bench: { make: (g, word) => row(g, [[(q) => A.bench(q, { word }), -1.7], [(q) => A.bench(q, { word, style: 'wood', width: 1.6 }), 1, -0.1], [(q) => A.stump(q, { word }), 2.6, 0.3], [(q) => A.stump(q, { word, r: 0.24, h: 0.26, seed: 4 }), 3.3, 0.6]]), h: 3.2, y: 0.6, x: 0.5, yaw: 12, pitch: 16 },
  rings: { make: (g, word) => row(g, [[(q) => A.plantingRing(q, { word }), -1.7], [(q) => A.lookingStone(q, { word }), 0.4, 0.2], [(q) => A.lookingStone(q, { word, mossy: true, seed: 3 }), 2.1, 0.2]]), h: 3.2, y: 0.2, x: 0.1, yaw: 8, pitch: 24 },
  rope: { make: (g, word) => A.ropeLine(g, [[-3.4, 0, 0.8], [-1.2, 0, 0.2], [1.2, 0, 0.5], [3.4, 0, -0.4]], { word, boards: [0.12, 0.5, 0.88] }), h: 3.4, y: 0.6, yaw: 5 },
  farStage: { make: (g, word) => A.farStage(g, { word }), h: 7, y: 2, yaw: 12 },
};
const names = Object.keys(STATIONS), spot = (i: number): [number, number] => [(i % 4) * 20, Math.floor(i / 4) * -20];
const shots = Object.fromEntries(names.map((n, i): [string, Shot] => { const s = STATIONS[n], [x, z] = spot(i); return [n, { look: [x + (s.x ?? 0), s.y, z], yaw: s.yaw ?? 12, pitch: s.pitch ?? 13, fov: 20, frame: [s.h * 1.78, s.h] }]; })) as Record<string, Shot>;
const plinths: { m: Mesh[]; x: number; z: number }[] = [];

export default defineScene({
  id: 'kitprops', title: 'Props', words: ['物'], mood: { ...MOODS.goldenHour, sunYaw: -60, sunPitch: 34, leaves: 0 },
  shots: { main: shots[names[0]], ...shots },
  spawns: { start: { at: [200, 0, 0], yaw: 0 } },
  async build(ctx) {
    plinths.length = 0; const w = ctx.ch('物');
    for (let i = 0; i < names.length; i++) {
      const s = STATIONS[names[i]], g = ctx.geo(100 + i), [x, z] = spot(i), b = s.make(g, w), f = s.floor ?? 0; g.all().move(x, 0, z);
      for (const l of b.lights) ctx.light([l.at[0] + x, l.at[1], l.at[2] + z], { r: l.r, ...(l.color ? { color: l.color } : {}) });
      if (f < 0) g.extrude(circle(7.4, 36), 0.1, { color: C.stream, kind: 'water', sway: 1, line: 'thin' }).move(x, f < -0.5 ? f : -0.1, z); else g.extrude(inset(circle(7, 36), 0), 0.5, { bevel: 0.1, color: C.sand, kind: 'ground', line: 'thin' }).move(x, -0.5, z);
      plinths.push({ m: [ctx.add(g)], x, z }); await ctx.breathe();
    }
  },
  update(_dt, ctx) { const l = ctx.cam.shot.look; for (const p of plinths) { const on = Math.hypot(l[0] - p.x, l[2] - p.z) < 6; for (const m of p.m) m.visible = on; } },
});
