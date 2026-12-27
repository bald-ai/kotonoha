/**
 * The small fox: her own sheet, folded (docs/acts/post.md, docs/design/tomorrow.md).
 *
 *   const { page, kit } = smallFox(ctx, strokes)       the evening on which she writes: a4s4-home.ts folds it and sends it off
 *   const mail = new Mail(ctx, strokes, read)          another day: it sits on the sill, snow on its ears, and looks at her, and then somewhere else.
 *   await mail.unfold()  …  await mail.fold()          it is her sheet · it is the fox again      await mail.rest(ask)   it lies down beside the big one
 *
 * It says nothing and it wants nothing. Whoever does not touch it has a small fox on the window sill.
 */
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Vector3, type Mesh, type RawShaderMaterial } from 'three';
import { audio } from '../audio/index.ts';
import { Fox, FoxSheet } from '../chars';
import { ease } from '../core/ease';
import { keep } from '../core/keep';
import { worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { CH_ALWAYS, lerp, type V3 } from '../kit/geo';
import { drawNote } from '../ui/pad';
import { candle, ROOM, ROOM_HEAD, underLamp } from './a4s4.sill';
import { SHEET_RATIO } from './a4s4.state';
import { calm } from './a4s4.ui';

/** The sheet as it lies on the sill, metres; the fox that is folded from it. */
export const SHEET_W = 2.75; const KIT = 4.3;
/** Where it sits when it has come back: where her sheet lay. Where it sleeps afterwards: before the nose of the big one. */
const SITS: V3 = [1.55, 0.02, 1.42], RESTS: V3 = [1.72, 0.02, 1.62];
type Kit = Fox;

/** What she has written, on the outside, as a sheet that folds and as a fox. Both are there and neither can be seen yet. */
export function smallFox(ctx: SceneCtx, strokes: readonly (readonly number[])[], at: V3, turn = -Math.PI / 2 + 0.5): { page: FoxSheet; kit: Kit } {
  const c = document.createElement('canvas'), W = 1640; c.width = W; c.height = Math.round(W / SHEET_RATIO); const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = 'rgb(236,255,0)'; g.fillRect(0, 0, c.width, c.height); drawNote(g, strokes, W * 0.016, W * 0.012, W * 0.968, { color: 'rgb(236,255,255)', weight: 0.013 });
  keep(c); const t = new CanvasTexture(c); t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; ctx.own(t);
  const page = new FoxSheet({ inside: false }).addTo(ctx).letter(t, { eye: [0.06, 0.94] }); underLamp(page.mesh.material as RawShaderMaterial); page.width = SHEET_W; page.yaw = -0.06; page.scale = KIT; page.turn = turn; page.pos.set(...at); page.open = 5; page.pose(); page.visible = false;
  const kit = ctx.actor(new Fox(), at, turn).letter(t); underLamp(kit.body.mesh.material as RawShaderMaterial); kit.scale = KIT; kit.nav = null; kit.ink = 1; kit.visible = false; return { page, kit };
}

/** Snow lies on it: a cap on either ear, a pillow between them. Joint, place on the fox (chars/fox.ts), the outline of the cap (radius, height), how it leans, how flat it is. */
const SNOW: readonly { on: 'earL' | 'earR' | 'head'; at: V3; cap: readonly (readonly [number, number])[]; lean: number; flat: number; lump?: readonly [at: V3, r: V3] }[] = [
  { on: 'earL', at: [0.0975, 0.508, 0.113], cap: [[0, 0.043], [0.009, 0.041], [0.018, 0.031], [0.024, 0.015], [0.027, 0.001], [0.023, -0.010], [0.012, -0.012], [0, -0.008]], lean: -0.20, flat: 0.92, lump: [[-0.020, -0.016, 0.003], [0.013, 0.010, 0.013]] },
  { on: 'earR', at: [-0.0975, 0.511, 0.113], cap: [[0, 0.040], [0.012, 0.037], [0.021, 0.026], [0.025, 0.011], [0.024, -0.001], [0.017, -0.008], [0, -0.007]], lean: 0.26, flat: 0.92 },
  { on: 'head', at: [0.002, 0.405, 0.114], cap: [[0, 0.031], [0.018, 0.028], [0.034, 0.019], [0.045, 0.006], [0.044, -0.004], [0.034, -0.010], [0, -0.008]], lean: -0.05, flat: 0.72, lump: [[0.030, 0.001, 0.012], [0.017, 0.011, 0.014]] },
];

export class Mail {
  readonly page: FoxSheet; readonly kit: Kit; private readonly snow: Mesh[] = []; private readonly v = new Vector3(); private lies: boolean; private next = 2.5; private away = false; private busy = false;
  constructor(private readonly ctx: SceneCtx, strokes: readonly (readonly number[])[], read: boolean) {
    const { page, kit } = smallFox(ctx, strokes, SITS, -0.34); this.page = page; this.kit = kit; this.lies = read; kit.visible = true; kit.cutNow = true;
    if (read) { kit.place(RESTS, 0.5); kit.settle('sleep'); return; }
    kit.settle('sit'); const mat = ctx.own(worldMaterial({ uniforms: { uCandle: candle }, head: ROOM_HEAD, frag: ROOM }));
    SNOW.forEach((q, i) => { const g = ctx.geo(151 + i), id = g.newId(), on = { color: '#cfe3ff', kind: 'snow', word: CH_ALWAYS, line: 'thin', id } as const; g.lathe(q.cap.map(([x, y]) => [x * KIT, y * KIT] as const).reverse(), { sides: 10, ...on }).scale(1, 1, q.flat).rotZ(q.lean); if (q.lump) g.ico(1, 2, on).scale(q.lump[1][0] * KIT, q.lump[1][1] * KIT, q.lump[1][2] * KIT).move(q.lump[0][0] * KIT, q.lump[0][1] * KIT, q.lump[0][2] * KIT); this.snow.push(ctx.prop(g, { material: mat, shadow: false })); });
    ctx.onUpdate((dt) => this.update(dt)); this.update(0);
  }
  /** Where a hand finds it. */
  get at(): { x: number; y: number; z: number } { const p = this.kit.pos; this.v.set(p.x, p.y + (this.lies ? 0.45 : 1.15), p.z); return this.v; }
  get asleep(): boolean { return this.lies; }
  private update(dt: number): void {
    const { kit } = this; for (let i = 0; i < this.snow.length; i++) { const m = this.snow[i]; if (!m.visible || this.fell) continue; const q = SNOW[i]; kit.body.point(q.on, q.at, m.position); m.rotation.y = kit.yaw; }
    if (this.lies || this.busy || (this.next -= dt) > 0) return; this.away = !this.away; this.next = this.away ? 6.5 + (this.ctx.time % 3) : 2.6; // at her, for a moment; and then it is very interested in something else
    if (this.away) { const k = this.ctx.time % 2 < 1; kit.lookAt(k ? [-9, 5, -20] : [4.4, 1.0, 0.6]); if (k) void kit.play('listen'); } else kit.lookAt([0, 6, 20]);
  }
  private fell = false;
  /** A hand comes near: one ear. */
  near(): void { if (this.busy || this.lies) return; this.kit.lookAt([0, 6, 20]); this.next = 3; audio.sfx('ear', { gain: 0.3, pitch: 3 }); }

  /** It shakes itself, the snow falls, and then it is her sheet. */
  async unfold(): Promise<void> {
    const { ctx, kit, page } = this; this.busy = true; kit.lookAt(null);
    if (this.lies) { kit.settle('sit'); audio.sfx('foxstep', { gain: 0.2, pitch: 5 }); await ctx.wait(0.55); }
    else if (this.snow.length && !this.fell) { void kit.play('shake'); audio.sfx('shakesnow'); await ctx.wait(0.24); this.fall(); await ctx.wait(1.1); }
    page.pos.copy(kit.pos); page.turn = kit.yaw; page.scale = kit.scale; page.open = 0; page.pose(); page.visible = true; kit.visible = false; const v = calm() ? 3 : 1.7; [0, 0.8, 1.6, 2.4].forEach((t, take) => audio.sfx('unfoldstep', { take, pitch: 12, gain: 0.35, delay: t / v })); await page.unfold(v); await ctx.wait(0.1);
  }
  private fall(): void {
    this.fell = true; const { ctx } = this; // both ears at once, and later what lay on its crown
    this.snow.forEach((m, i) => { const p = m.position, x = p.x, y = p.y, z = p.z, s = [0.42, -0.46, 0.12][i]; if (calm()) { m.visible = false; return; } void ctx.wait([0, 0.05, 0.34][i]).then(() => ctx.tween([0.42, 0.48, 0.47][i], (k) => { p.set(x + s * k, lerp(y, 0.05, k * k) + 0.5 * k * (1 - k), z + 0.35 * k); m.rotation.z = -s * 5 * k; }, ease.linear)).then(() => { m.visible = false; fx.puff([p.x, 0.06, p.z], { size: 0.32, n: 3, quiet: true, color: '#eef4ff' }); }); });
  }
  /** It is the fox again. */
  async fold(): Promise<void> { const { kit, page } = this; page.visible = true; [0, 0.28, 0.56, 0.9].forEach((delay, i) => audio.sfx('unfoldstep', { take: 3 - i, pitch: 12, gain: 0.35, delay })); await page.fold(true); page.visible = false; kit.visible = true; kit.settle('sit'); kit.cutNow = true; await this.ctx.wait(0.35); if (this.lies) { kit.settle('sleep'); await this.ctx.wait(0.4); } this.busy = false; }
  /** The large one is in her hands now: nothing lies on the sill. */
  lifted(): void { this.page.visible = false; }
  /** Middle and width of the sheet as it lies there, metres. */
  get lying(): { at: V3; w: number } { const p = this.page.pos; return { at: [p.x, p.y + 0.03, p.z], w: SHEET_W }; }
  /** It turns round once, as the big one does, and lies down before its nose. `ask`: it has asked her something, so it looks at her first. */
  async rest(ask = false): Promise<void> {
    const { ctx, kit } = this; this.busy = true; kit.lookAt([0, 6, 20]); if (ask) void kit.play('tilt'); await ctx.wait(ask ? 2.8 : 1); this.lies = true; kit.lookAt(null); kit.settle('stand'); await ctx.wait(0.35); const p = kit.pos, x = p.x, z = p.z, y0 = kit.yaw; for (let i = 0; i < 2; i++) { ctx.after(i * 0.34, () => { audio.sfx('foxstep', { gain: 0.18, pitch: 4 - i }); }); }
    await ctx.tween(calm() ? 0.2 : 0.85, (k) => { kit.yaw = y0 + (0.5 + Math.PI * 2 - y0) * k; p.x = lerp(x, RESTS[0], k) + 0.12 * Math.sin(k * 6.283); p.z = lerp(z, RESTS[2], k); }); kit.yaw = 0.5; kit.settle('sleep'); audio.sfx('snowfall', { gain: 0.16, pitch: 4 }); await ctx.wait(0.8); this.busy = false;
  }
  /** She writes again: this one gets up and goes with the new one. It knows the way. */
  async leave(): Promise<void> { const { kit } = this; this.busy = true; this.lies = true; kit.lookAt(null); kit.settle('stand'); kit.speed = 3.4; await kit.walkTo([-10.6, 0.02, 1.85]); kit.visible = false; }
}
