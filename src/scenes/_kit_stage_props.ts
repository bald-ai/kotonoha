/**
 * GALLERY of everything in src/kit/arch and of the edges and ways of src/kit/stage, one plinth at a time. #scene=kitprops --cam <name>
 * All plinths stand at the origin; only the one the camera asks for is visible. Contact sheet: node tools/shot.mjs --script <json> with one job per name.
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import type { Shot } from '../core/camera';
import { PIGMENT as C } from '../core/look-palette';
import { circle, type Geo } from '../kit/geo';
import * as A from '../kit/arch';
import { PAL, inset, land, steps, steppingStones, trail } from '../kit/stage';
import type { Mesh } from 'three';

type Make = (g: Geo, word: number) => A.Built;
interface Station { make: Make; /** frame height */ h: number; /** look height */ y: number; yaw?: number; x?: number; pitch?: number; /** below 0 = it stands in water, 'none' = brings its own ground */ floor?: number | 'none' }
/** Several things side by side: [maker, x, z, yaw]. */
const row = (g: Geo, list: readonly [(g: Geo) => A.Built, number, number?, number?][]): A.Built => { const all = list.map(([f, x, z, yaw]) => { let b!: A.Built; const part = g.group(() => { b = f(g); }); return A.place({ ...b, part }, [x, 0, z ?? 0], yaw ?? 0); }); return { ...all[0], lights: all.flatMap((b) => b.lights) }; };

export const STATIONS: Record<string, Station> = {
  torii: { make: (g, word) => A.torii(g, { word }), h: 6.4, y: 2.5, yaw: 18 },
  toriiDark: { make: (g, word) => row(g, [[(q) => A.torii(q, { word, style: 'dark', height: 3.8 }), -2.4], [(q) => A.torii(q, { word, style: 'stone', height: 3.4, rope: false }), 2.4]]), h: 6, y: 1.9, yaw: 12 },
  lanterns: { make: (g, word) => row(g, [[(q) => A.stoneLantern(q, { word }), -0.8], [(q) => A.stoneLantern(q, { word, kind: 'yukimi' }), 0.9, 0.3, 0.3]]), h: 3, y: 0.95, yaw: 12 },
  bridge: { make: (g, word) => A.archBridge(g, { word }), h: 4.6, y: 0.9, yaw: 22, floor: -0.7 },
  plank: { make: (g, word) => row(g, [[(q) => A.plankBridge(q, { word }), 0], [(q) => A.slabBridge(q, { word }), 0, 2.4, 0.1]]), h: 4, y: 0.4, yaw: 24, floor: -0.3 },
  signs: { make: (g, word) => row(g, (['slab', 'tall', 'round', 'point'] as const).map((shape, i) => [(q: Geo) => A.signStone(q, { word, shape, seed: i + 2, height: [1.8, 2, 1.3, 1.7][i] }), (i - 1.5) * 1.75] as const)), h: 4, y: 0.95, yaw: 10 },
  marks: { make: (g, word) => row(g, [[(q) => A.milestone(q, { word }), -2.2], [(q) => A.milestone(q, { word, old: true, height: 2.1, width: 0.6, seed: 3 }), -0.6], [(q) => A.seat(q, { word, mark: 'sun' }), 0.9, 0.3], [(q) => A.seat(q, { word, mark: 'moon' }), 2.3, 0.3]]), h: 3.6, y: 0.9, yaw: 10 },
  stele: { make: (g, word) => A.stele(g, { word }), h: 3.6, y: 1.1, yaw: 14 },
  shrine: { make: (g, word) => A.shrine(g, { word }), h: 4.6, y: 1.6, yaw: 28 },
  mirror: { make: (g, word) => A.skyMirror(g, { word }), h: 4.4, y: 1.6, yaw: 16 },
  water: { make: (g, word) => row(g, [[(q) => A.basin(q, { word }), -1.2], [(q) => A.fire(q, { word }), 0.8, -0.3], [(q) => A.fire(q, { word, kind: 'bowl' }), 1.9, 0.5]]), h: 3.2, y: 0.8, yaw: 12 },
  inkstone: { make: (g, word) => A.inkstone(g, { word }), h: 3.6, y: 0.4, yaw: 22, pitch: 18 },
  paper: { make: (g, word) => { const a = A.tagLine(g, [-3.2, 2, 0], [-0.6, 2.1, 0], { word, n: 5 }), b = A.lanternLine(g, [-0.2, 2.2, 0], [3, 2.2, 0], { word, n: 4 }); return { ...a, lights: b.lights }; }, h: 3.6, y: 1.5, yaw: 8 },
  edges: { floor: 'none', h: 7.6, y: 0.9, yaw: 0, make: (g) => g && (['rock', 'wall', 'bank', 'cut'] as const).map((side, i) => land(g, [[-6.4 + i * 3.3, 1.2, '!'], [-3.4 + i * 3.3, 1.2, '!'], [-3.5 + i * 3.3, -2, '!'], [-6.3 + i * 3.3, -2, '!']], { y: 1.6, side, drop: 1.6, seed: 3 + i })) && A.built(g.group(() => {})) },
  cliff: { floor: 'none', h: 9, y: 2.2, yaw: 14, make: (g) => { land(g, [[-7, 1], [-2, 2.4], [3, 1.2], [8, 2], [8, -5], [-7, -5]], { y: 4.4, side: 'rock', drop: 4.6, seed: 5 }); return A.built(g.group(() => {})); } },
  ways: { h: 6, y: 0.7, yaw: 6, make: (g) => { land(g, [[-6, -1.5], [6, -1.5], [6, -4.5], [-6, -4.5]], { y: 1.4, side: 'rock', drop: 1.4 }); steps(g, [[-3.6, 2.2], [-3.4, -1.3]], 0, 1.4, { width: 2 }); steps(g, [[0, 2.4], [0.2, -1.3]], 0, 1.4, { width: 1.6, kind: 'logs' }); steps(g, [[3.4, 2], [3.4, -1.3]], 0, 1.4, { width: 1.7, kind: 'blocks' }); trail(g, [[-3.4, 5.5], [-2.6, 3.6], [-3.6, 2.4]], () => 0.004); steppingStones(g, [[4.6, 5], [2.2, 4], [0.2, 2.6]], 0.01); return A.built(g.group(() => {})); } },
  pier: { make: (g, word) => A.place(A.pier(g, { word }), [-1.6, 0, -5.4]), h: 6.4, y: 0.2, yaw: 38, pitch: 15, floor: -1.1 },
  boats: { make: (g, word) => row(g, [[(q) => A.punt(q, { word }), -1.6, 0, 0.9], [(q) => A.raft(q, { word }), 2.2, 0.3, 0.5]]), h: 4.6, y: 0.3, yaw: 10, pitch: 20, floor: -0.12 },
  posts: { make: (g, word) => row(g, [[(q) => A.bridgePost(q, { word, rail: 1 }), -2.9, 0], [(q) => A.bridgePost(q, { word, style: 'old', height: 1.1 }), -1.4, -0.3], [(q) => A.mooringStone(q, { word }), 0, 0.1], [(q) => A.umbrellaStand(q, { word, n: 0 }), 1.6, -0.2], [(q) => A.umbrellaStand(q, { word, n: 3 }), 3, 0.1]]), h: 3.8, y: 0.8, yaw: 8 },
  umbrellas: { make: (g, word) => row(g, [[(q) => { const u = A.umbrella(q, { word, r: 0.8 }); u.part.rotX(0.5).move(0, 1.5, 0); return u; }, -1.6], [(q) => { const u = A.umbrella(q, { word, r: 0.8, color: C.azurite, open: 0.6 }); u.part.move(0, 1.6, 0); return u; }, 0.1], [(q) => { const u = A.umbrella(q, { word, r: 0.8, color: C.ochre, ring: false }); u.part.rotX(1.75).move(0, 0.8, 0); return u; }, 2]]), h: 3, y: 0.9, yaw: 5 },
  lamps: { make: (g, word) => row(g, [[(q) => A.poleLantern(q, { word }), -2], [(q) => A.poleLantern(q, { word, style: 'box' }), 0], [(q) => A.poleLantern(q, { word, style: 'twin' }), 1.9]]), h: 4.4, y: 1.5, yaw: 8 },
  boards: { make: (g, word) => row(g, [[(q) => A.noticePost(q, { word }), -1.6], [(q) => A.noticePost(q, { word, style: 'plain' }), -0.2, 0.2], [(q) => A.postBox(q, { word }), 1.1, 0.1], [(q) => A.stake(q, { word }), 2.1, 0.3]]), h: 3, y: 0.9, yaw: 6 },
  signpost: { make: (g, word) => row(g, [[(q) => A.signpost(q, { word, arms: [{ to: 'up' }, { to: 0.2 }, { to: 2.9 }] }), -0.8], [(q) => A.signpost(q, { word, arms: [{ to: 0 }] }), 1.9, 0.2]]), h: 4, y: 1.3, yaw: 6 },
  bench: { make: (g, word) => row(g, [[(q) => A.bench(q, { word }), -1.7], [(q) => A.bench(q, { word, style: 'wood', width: 1.6 }), 0.8, -0.1], [(q) => A.stump(q, { word }), 2.2, 0.3], [(q) => A.stump(q, { word, r: 0.24, h: 0.26, seed: 4 }), 2.9, 0.6]]), h: 3.4, y: 0.6, yaw: 12, pitch: 16 },
  rings: { make: (g, word) => row(g, [[(q) => A.plantingRing(q, { word }), -1.7], [(q) => A.lookingStone(q, { word }), 0.4, 0.2], [(q) => A.lookingStone(q, { word, mossy: true, seed: 3 }), 2.1, 0.2]]), h: 3.2, y: 0.2, yaw: 8, pitch: 24 },
  rope: { make: (g, word) => A.ropeLine(g, [[-3.4, 0, 0.8], [-1.2, 0, 0.2], [1.2, 0, 0.5], [3.4, 0, -0.4]], { word, boards: [0.12, 0.5, 0.88] }), h: 3.4, y: 0.6, yaw: 5 },
  street: { make: (g, word) => { const pal = PAL.shops; return row(g, [[(q) => A.house(q, { word, pal, snow: 0.34, mirror: true }), -5.6], [(q) => A.house(q, { word, pal, snow: 0.34, floors: 2, roof: 'gable', seed: 2, wall: 'wood', cloth: C.magenta }), -1.7], [(q) => A.house(q, { word, pal, snow: 0.34, floors: 2, seed: 3 }), 2.1], [(q) => A.house(q, { word, pal, snow: 0.34, front: 'closed', width: 3.7, seed: 4 }), 6]]); }, h: 9.5, y: 2.9, yaw: -6, pitch: 12 },
  village: { make: (g, word) => row(g, [[(q) => A.house(q, { word, cover: 'straw', front: 'home', width: 4.6, depth: 4.4 }), -3.4], [(q) => A.house(q, { word, front: 'home', roof: 'gable', cover: 'bark', wall: 'wood' }), 2.6, -1]]), h: 7.4, y: 2.1, yaw: 16, pitch: 12 },
  stilts: { make: (g, word) => row(g, [[(q) => A.house(q, { word, pal: PAL.theatre, stilts: 1.5, front: 'home', cover: 'straw', width: 4 }), -2.6], [(q) => A.house(q, { word, pal: PAL.theatre, stilts: 1.1, roof: 'gable', front: 'home', wall: 'wood' }), 2.8, -1.2]]), h: 8, y: 2.4, yaw: 14, pitch: 11, floor: -0.12 },
  farTown: { make: (g, word) => A.place(A.farTown(g, { word, pal: PAL.shops, snow: true }), [0, 0, 0]), h: 17, y: 4, yaw: -8, pitch: 10 },
  cabin: { make: (g, word) => { const c = A.cableCar(g, { word, pal: PAL.cableCar }); A.place(A.cableDoor(g, { word }), [-2.15, 0.12, 0.12]); for (let i = 0; i < 5; i++) A.place(A.bigButton(g, { word, ...(i === 2 ? { color: C.ember } : {}) }), c.at['c' + i]); return c; }, h: 6.2, y: 1.9, yaw: -8, pitch: 9 },
  station: { make: (g, word) => { const pal = PAL.cableCar; return row(g, [[(q) => A.stationSign(q, { word, pal }), -2.6], [(q) => { const v = A.vending(q, { word, pal }); for (let i = 0; i < 3; i++) A.place(A.bigButton(q, { word, r: 0.14 }), v.at['b' + i]); return v; }, 1.1], [(q) => A.buffer(q, { word, pal }), 3.5, 0.2, -0.5]]); }, h: 4.6, y: 1.3, yaw: -14, pitch: 10 },
  pylon: { make: (g, word) => { const p = A.pylon(g, { word }); A.cableLine(g, [-14, 4, 3], p.at.a, { word }); A.cableLine(g, p.at.a, [14, 13.5, -6], { word }); return p; }, h: 13, y: 5.4, yaw: 16, pitch: 6 },
  walls: { make: (g, word) => { A.place(A.tiledWall(g, { word, path: [[-4.4, 0.6], [-0.6, 0.9, '!'], [-0.4, -2.6, '!'], [2, -2.8]] }), [0, 0, 0]); A.place(A.fence(g, { word, length: 3.4 }), [2.6, 0, 0.8], 0.1); return A.place(A.tiledWall(g, { word, style: 'earth', length: 3, height: 1.3 }), [4.3, 0, -1.6]); }, h: 5.6, y: 1, yaw: 14, pitch: 15 },
  fences: { make: (g, word) => row(g, [[(q) => A.fence(q, { word, style: 'boards', length: 2.6 }), -3], [(q) => A.fence(q, { word, style: 'brush', length: 2.6 }), 0], [(q) => A.fence(q, { word, length: 2.6 }), 3]]), h: 4.6, y: 0.6, yaw: 8 },
  gate2: { make: (g, word) => row(g, [[(q) => { const t = A.gardenGate(q, { word }); A.place(A.gateLeaf(q, { word }), t.at.hingeL, 0.5); A.place(A.gateLeaf(q, { word, side: -1 }), t.at.hingeR, -0.9); return t; }, -2], [(q) => A.shoeShelf(q, { word }), 1.2, 0.2], [(q) => A.rack(q, { word }), 3.6]]), h: 5.4, y: 1.7, yaw: 12 },
  hens: { make: (g, word) => row(g, [[(q) => A.henhouse(q, { word }), -1.6], [(q) => A.nest(q, { word }), 0.5, 0.5], [(q) => A.tub(q, { word }), 1.9, 0.2]]), h: 3.4, y: 0.8, yaw: 16, pitch: 15 },
  field: { make: (g, word) => row(g, [[(q) => A.scarecrow(q, { word }), -2.6], [(q) => A.plough(q, { word }), -0.4, 0.3, -1.1], [(q) => A.heightPost(q, { word }), 1.8], [(q) => { const r = A.bigRope(q, [[-0.9, 0, 0.5], [0, 0, -0.2], [0.9, 0, 0.6]], { word, r: 0.3 }); return r; }, 3.4, 0.4]]), h: 4.2, y: 1.1, yaw: 10 },
  bath: { make: (g, word) => A.bathHouse(g, { word }), h: 4.6, y: 1.4, yaw: 20 },
  town1: { make: (g, word) => { const pal = PAL.shops; return row(g, [[(q) => { const k = A.knifeSwitch(q, { word, pal }); A.place(A.knife(q, { word }), k.at.pivot); return k; }, -5], [(q) => { const s2 = A.slideGate(q, { word, pal, snow: 0.2 }); A.place(A.slideLeaf(q, { word, pal }), s2.at.leaf); A.place(A.lampBoard(q, { word, pal, cells: 4, size: 0.4 }), [0, 1.9, 0.26]); return s2; }, -2.6], [(q) => { const h2 = A.outhouse(q, { word, pal, snow: 0.2 }); A.place(A.lampBoard(q, { word, pal, cells: 3, size: 0.34 }), [0, 2.36, 0.98]); return h2; }, 3.4]]); }, h: 6, y: 1.7, yaw: -8, pitch: 10 },
  town2: { make: (g, word) => { const pal = PAL.shops; return row(g, [
    [(q) => { const s2 = A.sled(q, { word, pal }); A.place(A.parcel(q, { word }), [-0.45, 0.315, 0]); A.place(A.parcel(q, { word, w: 0.4, h: 0.3, string: C.gentian }), [0.1, 0.315, 0.05], 0.2); A.place(A.parcel(q, { word, w: 0.34, h: 0.26 }), [-0.42, 0.72, 0], -0.3); return s2; }, -2.6, 0.4],
    [(q) => A.cart(q, { word, pal, snow: 0.14 }), 0.4], [(q) => { const s2 = A.lampBoard(q, { word, pal, cells: 3, hang: true, snow: 0.08 }); s2.part.move(0, 2.2, 0); return s2; }, 3.4]]); }, h: 4.8, y: 1.3, yaw: 10, pitch: 12 },
  sentence: { make: (g, word) => row(g, [[(q) => { const s2 = A.sentenceStone(q, { word, parts: [{ slot: 'round' }, { text: 1 }, { slot: 'long' }] }); A.place(A.tileFor(q, 'long', { word }), s2.faces.s1.at); return s2; }, -1.4], [(q) => { const s2 = A.sentenceStone(q, { word, seed: 5, parts: [{ text: 1 }, { text: 1 }, { slot: 'round' }, { text: 1 }, { slot: 'square' }, { text: 1 }] }); A.place(A.tileFor(q, 'round', { word }), s2.faces.s0.at); return s2; }, 1.3], [(q) => { const t2 = A.tileFor(q, 'square', { word }); t2.part.rotX(-1.35).move(0, 0.1, 0); return t2; }, 2.8, 0.8]]), h: 5, y: 1.7, yaw: 8 },
  farStage: { make: (g, word) => A.farStage(g, { word }), h: 7, y: 2, yaw: 12 },
};
const names = Object.keys(STATIONS), meshes: Mesh[][] = [];
// A hair of depth in the look point tells update() which plinth is wanted.
const shots = Object.fromEntries(names.map((n, i): [string, Shot] => { const s = STATIONS[n], look = [s.x ?? 0, s.y, 0.0001 * i] as const; return [n, { look, yaw: s.yaw ?? 12, pitch: s.pitch ?? 13, fov: 20, frame: [s.h * 1.78, s.h] }]; })) as Record<string, Shot>;

export default defineScene({
  id: 'kitprops', title: 'Props', words: ['物'], mood: { ...MOODS.goldenHour, sunYaw: -60, sunPitch: 34, leaves: 0 },
  shots: { main: shots[names[0]], ...shots },
  spawns: { start: { at: [200, 0, 0], yaw: 0 } },
  async build(ctx) {
    meshes.length = 0; const w = ctx.ch('物');
    for (let i = 0; i < names.length; i++) {
      const s = STATIONS[names[i]], g = ctx.geo(100 + i), b = s.make(g, w), f = s.floor ?? 0; void b;
      const p = ctx.geo(300 + i); if (f !== 'none') { if (f < 0) p.extrude(circle(9, 40), 0.1, { color: C.stream, kind: 'water', sway: 1, line: 'thin' }).move(0, f < -0.5 ? f : -0.1, 0); else p.extrude(inset(circle(i > 0 && s.h > 9 ? 22 : 8, 40), 0), 0.5, { bevel: 0.1, color: C.sand, kind: 'ground', line: 'thin' }).move(0, -0.5, 0); } else p.extrude(circle(12, 40), 0.1, { color: C.sand, kind: 'ground', line: 'thin' }).move(0, -0.12, 0);
      meshes.push([ctx.prop(g, { shadow: 'live' }), ctx.prop(p, { shadow: false })]); await ctx.breathe();
    }
  },
  update(_dt, ctx) { const k = Math.round(ctx.cam.shot.look[2] / 0.0001); meshes.forEach((l, i) => { for (const m of l) m.visible = i === k; }); },
});
