/**
 * a2e: the thunder's daughter, and her father, of whom one only ever sees the feet.
 *
 *   goro.settle('sit')      on the edge of the bed          goro.charge = 0..1    her hair stands up on all sides
 *   Lump                    a blanket that trembles, with two small horns
 *   Father                  two boots of cloud, as large as houses: father.step(x), .away()
 */
import type { Mesh } from 'three';
import { face, feet, P, pebbleArm, Skin } from '../chars/clay';
import { COMMON, Folk, folkRig, pose, wave, type Build, type FJ, type FolkOptions } from '../chars/folk';
import { ease } from '../core/ease';
import type { Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, Geo, rng, TAU, type V3 } from '../kit/geo';

const GIRL: Build = { h: 0.98, hips: [0, 0.03, 0], chest: [0, 0.17, 0], head: [0, 0.34, 0], eye: [0.120, 0.520, 0.3], mouth: [0, 0.432, 0.3], hat: [0, 0.70, 0], arm: [[0.140, 0.315, 0.045], 0.125, 0.135], leg: [[0.078, 0.12, 0.02], [0.078, 0, 0.05]], lap: [0, 0.27, 0.23], hang: 0.45, clear: [0.470, 0.640, 1.75], extra: [['head', [0.36, 0.60, 0]], ['head', [-0.36, 0.60, 0]]], walk: 'step' };
/** Hair like a cloud, two very small horns of paper, a skirt with the stripes her father wears, too. */
function girl(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(61).paint({ line: 'bold' }), j = rig.id, id = g.newId(), skin = '#f6d9b8', R = rng(9);
  g.lathe([[0, 0.02], [0.09, 0.02], [0.135, 0.07], [0.150, 0.16], [0.135, 0.26], [0.105, 0.35], [0, 0.38]], { sides: 14, color: '#f4e6c8', kind: 'cloth', word: w, joint: j.chest }).scale(1, 1, 0.9);
  g.lathe([[0.150, 0.045], [0.205, 0.05], [0.185, 0.13], [0.142, 0.22], [0.135, 0.22]], { sides: 18, color: '#f2b63c', kind: 'cloth', word: w, joint: j.hips }).tint((x, y, z) => (Math.sin(Math.atan2(x, z) * 6 + y * 34) > 0.45 ? '#3b2b33' : undefined));
  const head = g.lathe([[0, 0.300], [0.11, 0.305], [0.215, 0.345], [0.285, 0.420], [0.312, 0.510], [0.300, 0.605], [0.240, 0.700], [0.14, 0.760], [0, 0.780]], { sides: 22, color: skin, kind: 'skin', word: w, id, joint: j.head }).scale(1, 1, 0.94).shade(0.8, 1);
  face(g, new Skin(g, head), GIRL, j, { rx: 0.032, ry: 0.046, m: 0.036, word: w, id, cheeks: [0.188, 0.452, 0.044, 0.030], cheek: P.persimmon });
  // the hair: a cloud that has stayed where it was. No two puffs alike, or it is a woollen hat
  g.group(() => { for (const [x, y, z, r] of [[0.02, 0.86, -0.06, 0.205], [0.21, 0.80, -0.06, 0.165], [-0.20, 0.82, -0.08, 0.180], [0.12, 0.735, 0.165, 0.098], [-0.03, 0.775, 0.185, 0.122], [-0.185, 0.715, 0.150, 0.108], [0.245, 0.665, 0.080, 0.112], [-0.285, 0.615, 0.060, 0.100], [0.300, 0.540, 0.010, 0.092], [-0.300, 0.500, 0.000, 0.082], [0, 0.66, -0.21, 0.225], [0.21, 0.52, -0.17, 0.150], [-0.21, 0.54, -0.17, 0.155], [0.06, 0.44, -0.23, 0.130]] as const) g.sphere(r, { seg: 12 }).move(x, y, z); void R; }, { color: '#f3f1fa', kind: 'cloth', word: w, joint: j.head, oneId: true }).gradient('#c9cdec', '#fbf9ff', 'y', 0.1, 0.8);
  // two tufts that listen to everything electric
  for (const [s, k] of [[1, j.x1], [-1, j.x2]] as const) g.group(() => { g.sphere(0.115, { seg: 9 }).move(s * 0.37, 0.60, -0.02); g.sphere(0.085, { seg: 8 }).move(s * 0.46, 0.65, -0.02); g.sphere(0.07, { seg: 8 }).move(s * 0.43, 0.52, 0); }, { color: '#dfe0f4', kind: 'cloth', word: w, joint: k, oneId: true });
  for (const s of [1, -1]) g.cone(0.050, 0.125, { sides: 7, color: '#f7d36a', kind: 'paper', word: w, joint: j.hat }).rotZ(-s * 0.30).move(s * 0.118, 0.985, 0.040);
  for (const k of [1, -1] as const) pebbleArm(g, GIRL, j, k, 0.042, { color: skin, kind: 'skin', word: w, fist: 1.2 });
  feet(g, GIRL, j, [0.062, 0.050, 0.090], { color: skin, kind: 'skin', word: w }); void TAU;
  return g;
}
/** Her hand on a small thunder: from its neck to where the tail will be, slowly, and once more. */
type GoroAct = 'pet';
const ACTS = { pet: pose<GoroAct>((p, t) => { COMMON.sit.f(p as never, t, 1); const k = wave(t, 0.22), u = 0.5 + 0.5 * k; p.reach(1, 0.03 + 0.15 * u, 0.36 + 0.03 * Math.sin(u * 3.1), 0.31, 1); p.reach(-1, -0.16, 0.33, 0.27, 1); p.g.head.rx = 0.16; p.g.head.rz = -0.05 + 0.03 * k; p.lids(0.72); p.lips(1.4); }, { eyes: false }) };
export class Goro extends Folk<GoroAct> {
  /** 0..1: everything on her head that can stand up, stands up. */ charge = -0;
  constructor(o: FolkOptions = {}) { super('goro', GIRL, (r) => girl(r, o.word).bake(), ACTS as never, folkRig(GIRL)); this.scale = o.scale ?? 1; this.speed = 1.6; this.stride = 0.20; this.spring(13, 0.6, 'head'); this.spring(9, 0.24, 'x1', 'x2'); this.greets = false; }
  protected override after(dt: number): void { super.after(dt); const k = this.charge, j = this.body.j, s = 1 + 0.75 * k; if (k > 0.001) { j.x1.sx = j.x1.sy = s; j.x2.sx = j.x2.sy = s; j.x1.rz += 0.45 * k; j.x2.rz -= 0.45 * k; j.hat.sy = 1; /* (the horns stay where they grow: lifted, they hung in the air) */ j.head.sx = 1 + 0.03 * k; } else { j.x1.sx = j.x1.sy = j.x2.sx = j.x2.sy = j.hat.sy = j.head.sx = 1; } }
}

/** Somebody is under there. */
export function lump(ctx: SceneCtx, word: number): Mesh {
  const g = ctx.geo(431); g.group(() => {
    g.sheet(26, 12, (u, v) => { const a = u * TAU, r = Math.pow(v, 0.62), w = 0.05 * Math.sin(a * 5 + 1) * v * v, x = Math.cos(a) * (0.74 + w) * r, z = Math.sin(a) * (0.46 + w) * r, d = 1 - Math.pow(v, 2.3); return [x, 0.60 * d * (0.86 + 0.14 * Math.cos(a - 2.2)) + 0.02 * Math.sin(a * 7) * v, z]; }, { kind: 'cloth', word, color: '#5f77b4', line: 'bold', double: true }).tint((x, y, z) => { const q = Math.sin(x * 11 + Math.sin(z * 9) * 1.2) * Math.sin(z * 13 + y * 9); return q > 0.62 ? '#e8edf8' : y < 0.05 ? '#3f5590' : undefined; });
    for (const s of [1, -1]) g.cone(0.052, 0.13, { sides: 7, color: '#f7d36a', kind: 'paper', word, line: 'normal' }).rotZ(-s * 0.28 - 0.12).move(-0.10 + s * 0.12, 0.555, 0.06);
  }); return ctx.prop(g, { shadow: false });
}

/** A boot of storm cloud. Above it there is a leg, and above that there is weather. */
export class Father {
  readonly feet: Mesh[] = [];
  constructor(readonly ctx: SceneCtx, word: number) {
    const g = ctx.geo(432), R = rng(17), dark = '#5c586c', mid = '#7e798c', pale = '#b9b2c4';
    // a foot: a heel, an arch, three toes that are clouds of their own
    g.group(() => { for (const [x, y, z, r] of [[0, 0.95, 0.1, 1.40], [0.45, 0.80, 0.9, 1.05], [-0.45, 0.80, 0.9, 1.05], [0, 0.75, -0.75, 1.10]] as const) g.sphere(r, { seg: 14 }).noise(0.05, 1.2).move(x, y, z); for (const [x, y, z, r] of [[-0.86, 0.52, 1.75, 0.62], [0.02, 0.56, 2.05, 0.70], [0.88, 0.50, 1.72, 0.60]] as const) g.sphere(r, { seg: 13 }).move(x, y, z); }, { kind: 'cloth', word, color: mid, oneId: true, line: 'bold' }).warp((p) => { if (p[1] < 0) p[1] = 0; }).gradient(pale, mid, 'y', 0, 0.8);
    // the leg: storm, piled up
    g.group(() => { for (let i = 0; i < 6; i++) { const y = 2.35 + i * 0.95, r = 1.22 + 0.05 * i; g.sphere(r, { seg: 13 }).move(R.range(-0.18, 0.18), y, 0); for (const e of [-1, 1]) g.sphere(r * 0.62, { seg: 10 }).move(e * (r * 0.72 + R.range(-0.1, 0.1)), y + R.range(-0.3, 0.3), 0.35); } }, { kind: 'cloth', word, color: mid, oneId: true, line: 'bold' }).gradient(mid, dark, 'y', 0, 1);
    // the hem of his trousers. She has a skirt of the same stuff
    g.lathe([[1.75, 7.05], [2.02, 7.0], [2.12, 7.35], [2.25, 9.4], [2.5, 13.5]], { sides: 22, kind: 'cloth', word, color: '#ffc94a', line: 'bold' }).warp((p) => { if (p[1] < 7.2) p[1] += 0.12 * Math.sin(Math.atan2(p[0], p[2]) * 7); }).tint((x, y, z) => (y > 7.3 && Math.sin(Math.atan2(x, z) * 5 + y * 2.6) > 0.35 ? '#3b2b33' : undefined));
    // a ring round the ankle, with little drums
    g.tube(Array.from({ length: 25 }, (_, i): V3 => { const a = (i / 24) * TAU; return [Math.cos(a) * 1.42, 2.15 + 0.06 * Math.sin(a * 3), Math.sin(a) * 1.36]; }), 0.10, { sides: 7, kind: 'gold', word: CH_ALWAYS, color: '#e9b64e' }); for (const a of [-0.9, 0, 0.9]) g.cyl(0.24, 0.24, 0.20, { sides: 14, kind: 'paper', word, color: '#f4e6c6', bevel: 0.03 }).rotX(Math.PI / 2).rotY(a).move(Math.sin(a) * 1.44, 1.86, Math.cos(a) * 1.40);
    const geo = g.bake(); for (let i = 0; i < 2; i++) { const m = ctx.prop(geo, { shadow: false }); m.visible = false; m.scale.setScalar(1.25); this.feet.push(m); }
  }
  /** Foot i comes down (or goes up) at x, z. */
  async step(i: number, x: number, z: number, o: { seconds?: number; from?: number; softly?: boolean } = {}): Promise<void> {
    const m = this.feet[i], up = o.from ?? 13; m.visible = true; m.rotation.y = i ? -0.16 : 0.16; m.position.set(x, up, z); await this.ctx.tween(o.seconds ?? 0.5, (k) => { m.position.y = up * (1 - k); m.rotation.x = 0.25 * (1 - k); }, ease.in); if (!o.softly) this.ctx.cam.shake(0.12);
    void this.ctx.tween(0.5, (k) => { const q = Math.sin(k * Math.PI) * (o.softly ? 0.05 : 0.14); m.scale.set(1.25 * (1 + q), 1.25 * (1 - q), 1.25 * (1 + q)); });
  }
  /** On the tips of his toes. */
  async lift(i: number, seconds = 0.9, dx = 0): Promise<void> { const m = this.feet[i], y0 = m.position.y, x0 = m.position.x; await this.ctx.tween(seconds, (k) => { m.position.y = y0 + 15 * k * k; m.position.x = x0 + dx * k; m.rotation.x = 0.55 * Math.min(1, k * 2.4); }, ease.linear); m.visible = false; }
  gone(): void { for (const m of this.feet) m.visible = false; }
}
