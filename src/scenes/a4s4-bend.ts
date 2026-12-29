/**
 * IV-4, the missing scene. docs/STORY.md §1.5 beats 10 and 11, docs/acts/act4.md §4.3.
 *
 * The first meeting of the game, seen from the other side: that night the page came down here, at the first bend. It lay there. It heard her coming.
 * Then four small prints, long enough to be recognised: every accident of the whole climb, once more. A click goes on to the next picture. And then the fox again, on its stone, and one sentence.
 * Five little sets stand in a row, 40 metres apart, and the camera cuts between them.
 */
import { Euler, Quaternion, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { CH, Fox, FoxSheet, unfolded, type Courier } from '../chars';
import { ease } from '../core/ease';
import { INK } from '../core/look-palette';
import { MOODS, type MoodSpec } from '../core/mood';
import type { Light } from '../core/fx';
import { defineScene, type SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { stage, type Stage } from '../game';
import { str } from '../game/strings';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink/atlas';
import { CH_ALWAYS, circle, hash3, lerp, noise2, rng, smoothstep, type Geo, type V3 } from '../kit/geo';
import { paperLantern, place } from '../kit/arch';
import { Nature } from '../kit/nature';
import { gift } from './a4s4.gift';
import { layoutLetter } from './a4s4.layout';
import { Snow } from './a4s4.night';
import { LetterInk, LetterPage } from './a4s4.page';
import { last } from './a4s4.state';
import { Touch } from './a4s4.touch';
import { Overlay } from './a4s4.ui';
import { skyMaterial, snowMaterial, snowyMaterial } from './prologue.paint';

const D = Math.PI / 180;
const NIGHT: Partial<MoodSpec> = { ...MOODS.snowNight, snow: 0, snowfall: 0, disc: 0, fogNear: 30, fogFar: 180, wind: 0.2, windYaw: 78, margin: 9 };
/** The flat stone, and the place where the page comes down. */
const STONE: V3 = [0.62, 0, -0.34], DOWN: V3 = [-0.42, 0, 0.28];
const ground = (x: number, z: number): number => 0.05 * noise2(x * 0.7, z * 0.6, 3) + 0.10 * noise2(x * 0.22, z * 0.2, 5) + 0.30 * smoothstep(-1.6, -6, z) - 0.09 * Math.exp(-(((way(x) - z) / 0.55) ** 2));
/** The path: comes in from the right, bends in front of the stone, goes up to the left. */
const way = (x: number): number => 0.62 - 0.10 * x + 0.055 * x * x - (x < 0 ? 0.16 * x * x : 0);
/** Where the four prints stand, on the x axis. */
const AT = [40, 80, 120, 160] as const;

class Bend {
  fox!: Fox; sheet!: FoxSheet; page!: LetterPage; snow!: Snow; g!: Stage; signs!: InkGlyphs; touch!: Touch; now = 'page';
  private leaf!: Mesh; private readonly foxes: Fox[] = []; private readonly drops: Mesh[] = []; private branch!: Mesh; private ka = 0; private lamp!: Mesh; private glow!: Light; private lit = 0;
  constructor(readonly ctx: SceneCtx) {}
  get her(): Courier { return this.ctx.player as unknown as Courier; }

  async build(): Promise<void> {
    const { ctx } = this; ctx.reveal.set(0, 1); ctx.reveal.set(CH.fox, 1); this.g = stage(ctx, { fox: 'none', card: 'later', sheets: 2, signs: 4 }); this.signs = ink.signs(ctx, 12);
    this.night(); this.lantern(); await ctx.breathe(); await unfolded(ctx);
    const L = layoutLetter(gift()), page = (this.page = new LetterPage(ctx, { layout: L, scale: 0.016 })); await page.paint(() => ctx.breathe()); page.width = 0.60; page.open = 1; page.sky(0.84, 0.90, 1.04);
    const t = page.ink.uniforms.tPage.value, comma = L.signs.find((s) => s.line === 2 && s.c === '、')!; this.sheet = new FoxSheet({ inside: true, last: 'R' }).addTo(ctx).letter(t, { eye: [1 - comma.x / L.w, comma.y / L.h] }); this.sheet.visible = false; this.sheet.width = 0.60; await ctx.breathe();
    this.fox = ctx.actor(new Fox(), DOWN, 0); this.fox.nav = null; this.fox.visible = false; this.her.nav = null;
    this.snow = new Snow(ctx, { from: [-4, -0.1, -4], to: [4.5, 3.4, 3.2], n: 300, size: 0.024 });
    this.prints(); await ctx.breathe();
    ctx.app.report('bend', () => ({ now: this.now }));
    const l = store.get('a4s4.show'); if (l !== undefined && l !== null) this.show(String(l));
  }

  /** Snow, a flat stone, the first milestone, firs like a dark wall. */
  private night(): void {
    const { ctx } = this, snow = ctx.own(snowMaterial()), sky = ctx.geo(1), g = ctx.geo(2), k = ctx.geo(3), w = ctx.geo(4), SNOW = '#f4f7fd';
    sky.sheet(10, 1, (u, v) => { const a = (u - 0.5) * 1.6; return [Math.sin(a) * 150, -30 + v * 130, 4 - Math.cos(a) * 150]; }, { kind: 'sky', id: 0 }); ctx.add(sky, { material: ctx.own(skyMaterial()), shadow: false }).frustumCulled = false;
    g.sheet(60, 44, (u, v) => { const z = lerp(4.4, -16, Math.pow(v, 1.25)), x = (u - 0.5) * lerp(9, 34, v); return [x, ground(x, z), z]; }, { kind: 'snow', color: SNOW, line: 'thin' }); ctx.add(g, { material: snow });
    { // the flat stone of the first minute: a person is cut into it
      const y = ground(STONE[0], STONE[2]) + 0.03, R = 0.52, rim = circle(R, 18).map(([x, z], i) => { const q = 1 + 0.10 * (hash3(i, 1, 2, 7) - 0.5); return [x * q, z * q] as const; });
      k.extrude(rim, 0.17, { bevel: 0.035, color: '#d3cdc0', kind: 'stone', crease: 30 }).move(STONE[0], y - 0.05, STONE[2]); k.extrude(rim.map(([x, z]) => [x * 0.86, z * 0.86] as const), 0.012, { color: '#38435f', kind: 'stone' }).move(STONE[0], y + 0.115, STONE[2]);
      this.signs.add('人', { position: [STONE[0], y + 0.136, STONE[2] - 0.08], size: 0.54, rotation: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2], style: 'paint', color: [0.93, 0.74, 0.34] });
    }
    // the first milestone, with its pillow of snow; the sign on it has flown away that night
    const m: V3 = [-1.42, ground(-1.42, -1.25) - 0.06, -1.25]; k.plate([[-0.26, 0], [0.26, 0], [0.25, 0.74], [0.18, 0.90], [0, 0.97], [-0.18, 0.89], [-0.25, 0.74]], 0.22, { color: '#8e96a4', kind: 'stone', bevel: 0.04 }).jitter(0.01).rotY(0.16).move(...m);
    this.signs.add('山', { position: [m[0] + 0.022, m[1] + 0.50, m[2] + 0.128], rotation: [0, Math.sin(0.08), 0, Math.cos(0.08)], size: 0.34, style: 'paint', color: [0.80, 0.86, 0.97], opacity: 0.20 });       // where it stood
    const pillow = (x: number, y: number, z: number, a: number, b: number, c: number): void => { w.sphere(0.5, { seg: 12, kind: 'snow', color: SNOW }).warp((p) => { if (p[1] < 0) p[1] = 0; }).scale(a, b * 2, c).move(x, y, z); }; pillow(m[0], m[1] + 0.86, m[2], 0.52, 0.13, 0.32); pillow(STONE[0] - 0.34, ground(STONE[0], STONE[2]) + 0.12, STONE[2] - 0.20, 0.36, 0.07, 0.26); pillow(1.9, ground(1.9, -1.7) - 0.02, -1.7, 1.1, 0.30, 0.8);
    const r = rng(9); for (let i = 0; i < 26; i++) { const x = [-2.2, -1.2, 1.5, 2.3][i % 4] + r.bell() * 0.24, z = [-1.0, -1.5, -1.2, 0.0][i % 4] + r.bell() * 0.2, y = ground(x, z), h = r.range(0.18, 0.42), b = r.bell() * 0.12; k.tri([x - 0.006, y, z], [x + 0.006, y, z], [x + b, y + h, z + 0.02], { color: '#7d6a4a', double: true, line: 'thin' }); }
    ctx.add(k); ctx.add(w, { material: snow });
    // small firs with snow on them, whole ones, and behind them the wood: only dark
    const n = new Nature(ctx, { season: 'winter', seed: 4 }), far = new Nature(ctx, { seed: 5 }); n.fir([0, 0, 0], { h: 1.5, seed: 3, snow: 0.9 }); far.fir([0, 0, 0], { h: 4.4, seed: 6, far: true, snow: 0 }); const q = rng(21);
    ctx.instances(n.g, ([[-3.35, -3.1, 0.92], [-2.55, -4.3, 0.74], [-4.3, -4.6, 1.05], [-1.15, -4.9, 0.66], [-0.25, -5.6, 0.82], [0.85, -4.7, 0.60], [1.75, -5.7, 0.86], [2.75, -4.4, 0.70], [3.75, -5.2, 0.95], [4.9, -4.3, 0.84], [-5.7, -5.6, 0.95], [6.1, -5.8, 1.0]] as const).map(([x, z, k]) => ({ at: [x, ground(x, z) - 0.04, z] as V3, yaw: q.range(0, 6), scale: [k, k * q.range(1.0, 1.18), k] as const, bright: q.range(0.80, 1) })), { shadow: false, material: ctx.own(snowyMaterial(true)) });
    ctx.instances(far.g, Array.from({ length: 30 }, (_, k) => { const z = -8.4 - (k % 3) * 1.5, x = lerp(-13, 13, (k + q.range(0.1, 0.9)) / 30), m = q.range(0.8, 1.15); return { at: [x, ground(x, z) - 0.3, z] as V3, yaw: q.range(0, 6), scale: [m, m * q.range(1, 1.3), m] as const, bright: 0.85 + 0.12 * (k % 3) }; }), { shadow: false });
  }

  /** Her lantern on its stick (its light lay on the letter in the prologue, too). It comes round the bend before she does: that is what the fox sees. */
  private lantern(): void {
    const { ctx, her } = this, g = ctx.geo(7), wood = { sides: 6, kind: 'wood' as const, color: '#6d4c36', word: CH_ALWAYS }, q = new Euler();
    g.rod([0.02, 0.50, 0.16], [0.02, 0.655, 0.60], 0.013, wood); g.rod([0.02, 0.655, 0.60], [0.02, 0.585, 0.60], 0.005, { ...wood, sides: 4, line: 'thin' });
    g.lathe([[0.045, 0], [0.088, 0.03], [0.104, 0.10], [0.088, 0.17], [0.045, 0.20]], { sides: 14, kind: 'emissive', color: '#ffd28a', word: CH_ALWAYS }).move(0.02, 0.385, 0.60); for (const y of [0.372, 0.583]) g.cyl(0.050, 0.050, 0.022, { sides: 12, kind: 'wood', color: '#33242c', word: CH_ALWAYS }).move(0.02, y, 0.60);
    this.lamp = ctx.prop(g); this.lamp.visible = false; this.glow = ctx.light([0, -30, 0], { r: 1.55, color: '#ffb455' }); this.glow.power = 0;
    ctx.onUpdate(() => { const k = this.lit; this.lamp.visible = k > 0; if (this.glow.power !== k) this.glow.power = k; if (!k) return; const p = her.pos, s = Math.sin(her.yaw), c = Math.cos(her.yaw); this.lamp.position.set(p.x, p.y, p.z); this.lamp.rotation.copy(q.set(0, her.yaw, 0.03 * Math.sin(ctx.time * 3.1))); this.glow.move(p.x + s * 0.60 + c * 0.02, p.y + 0.49, p.z + c * 0.60 - s * 0.02); });
  }

  // ───────────────────────────────────────── four prints
  private prints(): void {
    const { ctx, signs } = this, on = { word: CH_ALWAYS } as const, floor = (g: Geo, x: number, color: string, kind: 'ground' | 'snow' | 'wood' = 'ground'): void => { g.sheet(18, 14, (u, v) => { const X = (u - 0.5) * 12, z = lerp(3.4, -8, v); return [x + X, 0.05 * noise2(X * 0.6, z * 0.5, x) + 0.35 * smoothstep(-2.4, -7, z), z]; }, { kind, color, ...on }); };
    const wall = (g: Geo, x: number, low: string, high: string): void => { g.sheet(6, 6, (u, v) => [x + (u - 0.5) * 22, -1 + v * 9, -7.6], { kind: 'matte', color: low, line: 'thin', id: 0, ...on }).gradient(low, high); };
    const at = (i: 0 | 1 | 2 | 3, p: V3): V3 => [AT[i] + p[0], p[1], p[2]], actor = (i: 0 | 1 | 2 | 3, p: V3, yaw: number): Fox => { const f = ctx.actor(new Fox(), at(i, p), yaw); f.nav = null; f.visible = false; this.foxes.push(f); return f; };
    // 1: it pushed the first leaf on to the path, and looked the other way
    { const g = ctx.geo(21), x = AT[0]; floor(g, x, '#e9d8ae'); const r = rng(5); for (let i = 0; i < 9; i++) g.ico(r.range(0.16, 0.34), 1, { kind: 'stone', color: '#c9c2b2', ...on }).scale(1.3, 0.24, 1).move(x - 2.6 + i * 0.62 + r.bell() * 0.1, 0.03, 0.55 - 0.03 * i + r.bell() * 0.08); g.ico(0.6, 2, { kind: 'stone', color: '#9fa39c', ...on }).noise(0.10, 2).scale(1.3, 0.8, 1).tint((_x, y) => (y > 0.16 ? '#8fa65a' : undefined)).move(x + 2.0, 0.12, -1.5); const n = new Nature(ctx, { season: 'autumn', seed: 7, word: CH_ALWAYS }); for (const [X, z, h, sd] of [[-1.95, -1.25, 0.95, 2], [-1.25, -1.75, 0.80, 5], [1.05, -1.95, 0.85, 9], [1.55, -1.05, 0.62, 4]] as const) n.pampas([x + X, 0.02, z], { h, seed: sd }); n.done({ shadow: false }); ctx.add(g);
      this.leaf = this.paperLeaf(41, '木', 0.58); this.leaf.position.set(...at(0, [0.02, 0.16, 0.34])); this.leaf.rotation.set(-1.02, 0.2, 0.1); actor(0, [-0.62, 0, 0.12], 85 * D); }
    // 2: two drops off a branch, and か says が
    { const g = ctx.geo(22), x = AT[1]; floor(g, x, '#b9c3a2'); wall(g, x, '#c3d0cd', '#7f9dab'); for (const s of [-0.46, 0.46]) g.box(0.10, 1.25, 0.10, { kind: 'wood', color: '#6d4c36', bevel: 0.015, ...on }).move(x + 0.30 + s, -0.1, -0.35); g.box(1.20, 0.98, 0.07, { kind: 'wood', color: '#e2c48f', bevel: 0.02, ...on }).move(x + 0.30, 0.16, -0.32); g.tube([[x + 1.95, -0.1, -0.9], [x + 1.72, 1.1, -0.72], [x + 1.45, 1.65, -0.5]], (t) => 0.10 - 0.05 * t, { sides: 7, kind: 'wood', color: '#5b4537', ...on }); ctx.add(g);
      const b = ctx.geo(42); b.tube([[0.62, 0.0, -0.05], [0.10, 0.02, 0.04], [-0.42, -0.10, 0.06], [-0.86, -0.02, 0.02]], (t) => 0.042 * (1 - t * 0.7), { sides: 6, kind: 'wood', color: '#5b4537', ...on }); const r = rng(8); for (let i = 0; i < 17; i++) { const u = r.range(-0.9, 0.35); b.plate([[0, 0], [0.055, 0.07], [0.0, 0.19], [-0.055, 0.07]], 0.006, { color: ['#5f8d5a', '#7ba35f', '#4d7b55'][i % 3], kind: 'foliage', line: 'thin', ...on }).rotZ(r.range(1.6, 4.6)).move(u, r.bell() * 0.05 - 0.02, 0.05 + r.bell() * 0.05); } this.branch = ctx.prop(b); this.branch.position.set(x + 0.86, 1.52, -0.18);
      this.ka = signs.add('か', { position: at(1, [0.26, 0.65, -0.275]), size: 0.74, color: [0.10, 0.09, 0.11] }); for (let i = 0; i < 2; i++) { const d = ctx.geo(43 + i); d.sphere(0.034, { seg: 9, color: '#8fc6dd', kind: 'metal', ...on }).scale(1, 1.3, 1); const m = ctx.prop(d); m.visible = false; this.drops.push(m); } actor(1, [1.25, 0, 0.30], -70 * D); }
    // 3: it climbed out of the envelope, so that she could warm it
    { const g = ctx.geo(23), x = AT[2]; floor(g, x, '#e8eef8', 'snow'); wall(g, x, '#6b6aa5', '#27356e'); g.box(2.5, 0.62, 0.95, { kind: 'wood', color: '#7a4b34', bevel: 0.03, ...on }).move(x + 0.1, -0.02, -0.25); g.box(2.7, 0.07, 1.10, { kind: 'wood', color: '#a56c44', bevel: 0.02, ...on }).move(x + 0.1, 0.60, -0.25); place(paperLantern(g, { r: 0.27, color: '#ffc877', word: CH_ALWAYS, lit: true, cord: 0.6 }), [x + 0.98, 2.10, -0.42]); for (const t of [0.14, 0.32, 0.5, 0.68, 0.86]) g.tube(circle(0.272 * Math.sin(Math.PI * (0.15 + 0.7 * t)), 16).map((p): V3 => [x + 0.98 + p[0], 0.985 + t * 0.4725, -0.42 + p[1]]), 0.0045, { closed: true, sides: 3, color: '#c9762c', kind: 'emissive', line: 'thin', ...on });
      g.box(0.62, 0.40, 0.02, { kind: 'letter', color: '#fffaf0', bevel: 0.004, ...on }).rotX(-0.22).move(x - 0.16, 0.67, -0.34); g.poly([[-0.31, 0.40, 0.012], [0, 0.16, 0.016], [0.31, 0.40, 0.012]], { color: '#e9dcc0', kind: 'letter', double: true, ...on }).rotX(-0.22).move(x - 0.16, 0.67, -0.34); ctx.add(g); ctx.light([x + 0.98, 1.18, -0.15], { r: 1.5, color: '#ffb352' }); actor(2, [-0.16, 0.55, -0.47], 12 * D); }
    // 4: this morning it sat down on one word
    { const g = ctx.geo(24), x = AT[3]; floor(g, x, '#f5f7fb', 'snow'); g.extrude([[-1.25, -0.42], [1.22, -0.46], [1.30, 0.38], [0.6, 0.50], [-1.18, 0.44]], 0.34, { kind: 'stone', color: '#5b636b', bevel: 0.05, ...on }).jitter(0.012).move(x, -0.03, -0.1); g.plate([[-1.14, -0.36], [1.12, -0.38], [1.18, 0.31], [0.55, 0.42], [-1.08, 0.37]], 0.016, { kind: 'matte', color: INK.slate, bevel: 0.006, line: 'thin', ...on }).rotX(-Math.PI / 2).move(x, 0.312, -0.1); g.plate([[-0.40, -0.26], [0.40, -0.26], [0.40, 0.26], [-0.40, 0.26]], 0.04, { kind: 'wood', color: '#e7c993', bevel: 0.012, ...on }).rotX(-Math.PI / 2).move(x + 0.42, 0.335, -0.10); for (const X of [-3.0, 2.7]) g.ico(0.8, 2, { kind: 'stone', color: '#8f979f', ...on }).noise(0.08, 2).scale(1, 0.8, 0.8).move(x + X, 0.2, -2.2); ctx.add(g);
      const flat = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] as [number, number, number, number]; signs.add('石', { position: at(3, [-0.86, 0.352, -0.10]), rotation: flat, size: 0.40, color: [0.92, 0.80, 0.52], style: 'paint' }); signs.add('が', { position: at(3, [-0.38, 0.352, -0.10]), rotation: flat, size: 0.36, color: [0.92, 0.80, 0.52], style: 'paint' }); [...'ある'].forEach((c, i) => signs.add(c, { position: at(3, [0.24 + i * 0.36, 0.392, -0.10]), rotation: flat, size: 0.34, color: [0.12, 0.10, 0.12] })); actor(3, [-0.55, 0.31, -0.02], 60 * D); }
  }
  private paperLeaf(id: number, char: string, size: number): Mesh {
    const { ctx, signs } = this, g = ctx.geo(id), s = size / 2, w = size * 0.60; g.plate(([[-0.62, -1], [0.55, -1.02], [0.92, -0.6], [1, 0.5], [0.5, 1.02], [-0.5, 0.98], [-1, 0.55], [-0.96, -0.5]] as const).map(([x, y]) => [x * s * 0.86, y * s] as [number, number]), 0.008, { color: '#fff9ea', kind: 'letter', word: CH_ALWAYS }); const m = ctx.prop(g), i = signs.add(char, { position: [0, -9, 0], size: w, color: [0.10, 0.09, 0.11] }), e = new Euler(), q = new Quaternion();
    ctx.onUpdate(() => { e.copy(m.rotation); q.setFromEuler(e); signs.place(i, [m.position.x + 0.004, m.position.y + 0.012, m.position.z + 0.006], [q.x, q.y, q.z, q.w], w); }); return m;
  }

  /** One moment, for composing. */
  show(what: string): void { const { fox, sheet, page, her } = this; page.visible = false; if (what === 'lies') { sheet.pos.set(DOWN[0], ground(DOWN[0], DOWN[2]) + 0.012, DOWN[2]); sheet.yaw = 0.25; sheet.open = 5; sheet.pose(); sheet.visible = true; } if (what === 'late') { fox.visible = true; fox.place([STONE[0], ground(STONE[0], STONE[2]) + 0.16, STONE[2]], 62 * D); fox.settle('sit'); her.dark = true; her.wearing('hood'); her.place([1.74, 0, -0.52], -62 * D); her.settle('holdOut'); this.lit = 1; } if (/^[1-4]$/.test(what)) this.foxes[+what - 1].visible = true; }

  // ───────────────────────────────────────── ten seconds
  async run(): Promise<void> {
    const { ctx } = this; ctx.app.input.lock('cutscene'); this.touch = new Touch(ctx); const over = new Overlay(ctx); await ctx.opened;
    await this.missing(); await this.four();
    // it was never an accident
    this.now = 'why'; this.why(); audio.loop('rain', 0, 0.2); await Promise.race([over.narrate(str('rev.why'), 2.5), this.touch.anywhere()]); this.touch.off(); await ctx.wait(0.3);
    this.her.dark = false; this.her.wearing(store.is('a3s4.named') ? 'back' : 'hat'); last.phase = 'ask'; await ctx.app.go('a4s4', 'word', { cut: true });
  }
  /** The night of the first page once more: it sits on its stone in the falling snow and looks at whoever holds this game. (It was a black picture, and it looked like a crash.) */
  private why(): void {
    const { ctx, fox } = this; ctx.mood.set(NIGHT); ctx.cam.cut('stone'); this.snow.amount = 1; fox.visible = true; fox.stop(); fox.place([STONE[0], ground(STONE[0], STONE[2]) + 0.16, STONE[2]], 14 * D); fox.settle('sit'); fox.cutNow = true; fox.lookAt([STONE[0] + 0.2, 0.75, 4]); fox.wag = 0.35;
  }
  /** Runs until it is over or she clicks: then everything jumps to its end. */
  private async missing(): Promise<void> {
    const { ctx, fox, sheet, page, her } = this; this.now = 'page'; ctx.cam.cut('main'); ctx.mood.set(NIGHT); her.dark = true; her.wearing('hood'); her.place([4.6, 0, -0.30], -84 * D); her.settle('stand'); audio.scene(null, { fade: 0.1 } as never); audio.hush(1, 0.1); audio.loop('snow', 0.4, 0.4); audio.loop('wind', 0.12, 0.4);
    let gone = false; const click = this.touch.anywhere().then(() => { gone = true; }), y = ground(DOWN[0], DOWN[2]) + 0.012, e = new Euler(), play = async (): Promise<void> => {
      // 0: out of the dark, tumbling
      page.flutter(1, 1.6); audio.sfx('flutter', { gain: 0.5 });
      await ctx.tween(1.6, (k) => { const q = 1 - k; page.at.position.set(DOWN[0] - 3.4 * q * q + 0.35 * Math.sin(k * 8) * q, y + 0.02 + 2.5 * q ** 1.5 + 0.16 * Math.sin(k * 11) * q, DOWN[2] - 2.9 * q); e.set(-1.571 + 1.9 * Math.sin(k * 7.5) * q, 0.25 + 1.3 * Math.sin(k * 5) * q, 1.4 * Math.sin(k * 6.2 + 1) * q); page.at.quaternion.setFromEuler(e); }, ease.linear); if (gone) return;
      page.flutter(0); page.visible = false; sheet.pos.set(DOWN[0], y, DOWN[2]); sheet.turn = 58 * D; sheet.scale = 1.35; sheet.yaw = 0.25; sheet.open = 5; sheet.pose(); sheet.visible = true; audio.sfx('page', { gain: 0.6 }); await ctx.wait(1.6); if (gone) return;
      // 3.2: one corner shivers
      this.now = 'corner'; audio.sfx('ear', { gain: 0.5 }); await ctx.tween(0.42, (k) => { sheet.open = 5 - 0.13 * Math.sin(k * Math.PI) * (0.7 + 0.3 * Math.sin(k * 40)); }, ease.linear); await ctx.wait(0.38); if (gone) return;
      // 4.0 ear, ear, nose, tail
      this.now = 'fold'; audio.cue('fold'); await sheet.fold(); if (gone) return; this.born(); await ctx.wait(0.35);
      // 6.4 it sneezes
      this.now = 'sneeze'; void fox.play('sneeze'); audio.sfx('sneeze'); await ctx.wait(1.0); if (gone) return;
      // 7.4 footsteps, from the right. It sits down in a hurry, and puts on a face
      this.now = 'steps'; void this.boots(); fox.lookAt([3, 0.4, 0.6]); await ctx.wait(0.42); if (gone) return; fox.settle('stand'); await fox.walkTo([STONE[0] - 0.42, 0, STONE[2] + 0.12], { speed: 4.2 }); fox.hop(0.22); void ctx.tween(0.24, (k) => { fox.pos.x = lerp(STONE[0] - 0.42, STONE[0], k); fox.pos.z = lerp(STONE[2] + 0.12, STONE[2], k); fox.pos.y = lerp(0, ground(STONE[0], STONE[2]) + 0.16, k); }); await ctx.wait(0.3); void fox.turnTo(66 * D); fox.settle('sit'); audio.sfx('foxhop', { gain: 0.5 }); fox.lookAt(her); this.now = 'late'; await ctx.wait(2.6);
    };
    await Promise.race([play(), click]); gone = true; this.touch.off();
  }
  /** The sheet is a fox. */
  private born(): void { const { fox, sheet } = this; sheet.visible = false; fox.place([DOWN[0], 0, DOWN[2]], sheet.turn); fox.visible = true; fox.settle('sit'); fox.cutNow = true; fox.wag = 0.2; }
  private async boots(): Promise<void> { const { ctx, her } = this; for (let i = 0; i < 3; i++) ctx.after(i * 0.46, () => audio.sfx('step', { on: 'snow', gain: 0.5 + 0.12 * i, pan: 0.7 - 0.1 * i })); this.lit = 0.01; void ctx.tween(1.5, (k) => { this.lit = 0.01 + 0.99 * k; }, ease.inOut); her.settle('holdOut'); void her.walkTo([1.74, 0, -0.52], { speed: 1.5, face: -62 * D }).then(() => { her.lookAt([0.80, 0.42, 0.12]); }); }

  /** Four accidents, a little faster each. */
  private async four(): Promise<void> {
    const { ctx, touch, foxes, drops, branch } = this; this.snow.amount = 0; const M: Partial<MoodSpec>[] = [{ ...MOODS.autumnDay, leaves: 0, disc: 0 }, { ...MOODS.rain }, { ...MOODS.lanternNight, disc: 0 }, { ...MOODS.snowDay, disc: 0, snow: 0 }], T = [2.6, 2.4, 2.4, 2.3], X = (i: number): number => AT[i];
    for (const f of [this.fox, ...foxes]) f.visible = false; this.page.visible = this.sheet.visible = false; this.lit = 0; this.her.settle('stand'); this.her.place([0, -30, 0], 0);
    const shows: (() => void)[] = [
      () => { const f = foxes[0], l = this.leaf, x0 = l.position.x; void f.play('push'); void ctx.tween(0.42, (k) => { l.position.x = x0 + 0.46 * k; l.position.z = 0.34 + 0.26 * k; l.rotation.z = 0.1 + 0.5 * k; }, ease.out); audio.sfx('leaf'); ctx.after(1.9, () => { if (!f.visible) return; f.settle('stand'); void f.walkTo([X(0) - 3.4, 0, 0.1], { speed: 5.2 }); }); },
      () => { const f = foxes[1]; void f.play('leap'); f.hop(0.75); ctx.after(0.16, () => { audio.sfx('leaves', { gain: 0.6 }); void ctx.tween(0.5, (k) => { branch.rotation.z = 0.16 * Math.sin(k * 22) * (1 - k); }, ease.linear); drops.forEach((d, i) => { d.visible = true; const x = X(1) + 0.55 + i * 0.12, y1 = 0.93 - i * 0.02; void ctx.tween(0.34 + i * 0.05, (k) => d.position.set(x, lerp(1.44, y1, k * k), -0.18), ease.linear).then(() => { d.visible = false; audio.sfx('plip', { pitch: i * 3 }); if (i) this.signs.setChar(this.ka, 'が'); }); }); }); },
      () => { const f = foxes[2]; f.scale = 0.95; f.settle('sit'); f.lookAt([X(2) + 1, 1.2, 3]); audio.sfx('page', { gain: 0.5 }); ctx.after(0.34, () => { f.hop(0.34); audio.sfx('foxhop', { gain: 0.5 }); const y0 = f.pos.y, z0 = f.pos.z; void ctx.tween(0.38, (k) => { f.pos.y = lerp(y0, 0.67, k); f.pos.z = lerp(z0, 0.06, k); f.scale = lerp(0.95, 1.2, k); }, ease.linear).then(() => { void f.play('innocent' as never); }); }); },
      () => { const f = foxes[3]; f.settle('stand'); f.hop(0.16); void ctx.tween(0.26, (k) => { f.pos.x = lerp(X(3) - 0.55, X(3) + 0.42, k); f.pos.y = lerp(0.31, 0.37, k); }, ease.linear).then(() => { f.settle('sit'); void f.play('innocent' as never); audio.sfx('tok', { gain: 0.6 }); }); },
    ];
    for (let i = 0; i < 4; i++) { this.now = `print${i + 1}`; ctx.mood.set({ ...M[i], margin: 84 }); ctx.cam.cut(`p${i + 1}`); foxes[i].visible = true; foxes[i].cutNow = true; audio.sfx('stamp', { gain: 0.5, pitch: i }); audio.loop('rain', i === 1 ? 0.35 : 0, 0.06); shows[i](); await Promise.race([ctx.wait(T[i]), touch.anywhere()]); touch.off(); foxes[i].visible = false; }
  }
}

const live = new WeakMap<SceneCtx, Bend>();
export default defineScene({
  id: 'a4s4-bend', base: 'manual', mood: NIGHT,
  shots: {
    main: { look: [0.36, 0.60, 0.06], yaw: -4, pitch: 12, fov: 26, frame: [4.3, 2.42], parallax: 0.3 },
    p1: { look: [AT[0] - 0.05, 0.36, 0], yaw: 0, pitch: 16, fov: 24, frame: [3.5, 1.97], parallax: 0 }, p2: { look: [AT[1] + 0.55, 0.80, 0], yaw: 0, pitch: 7, fov: 24, frame: [3.7, 2.08], parallax: 0 },
    p3: { look: [AT[2] + 0.15, 0.85, -0.1], yaw: 0, pitch: 9, fov: 24, frame: [3.1, 1.74], parallax: 0 }, p4: { look: [AT[3] + 0.05, 0.50, 0], yaw: 0, pitch: 24, fov: 24, frame: [3.6, 2.03], parallax: 0 },
    stone: { look: [STONE[0] - 0.05, 0.40, STONE[2]], yaw: 2, pitch: 9, fov: 24, frame: [2.3, 1.29], parallax: 0.2 },
  },
  spawns: { path: { at: [4.6, 0, 0.55], yaw: -84 } },
  async build(ctx) { ctx.whole = true; const b = new Bend(ctx); await b.build(); live.set(ctx, b); },
  async start(ctx) { await live.get(ctx)!.run(); },
});
