/**
 * a3c: the toy that stays. Beside the stove a flap opens: thump. Something slides onto the counter: a trumpet. What is it, and how does one count it?
 *
 * The stamps stand in a row on the counter. One click, and the stamp jumps up, comes down on the tag, tok, and is back in its place: no fan, no waiting. Every stamp
 * works, at once, by its rule. The right one, and the thing remembers where it belongs: it hangs itself on a small umbrella, sails out of the window, down into the
 * valley, and one window lights up. That is the only counting there is. Every few things a new stamp comes down the chute. The next thing is there before the light is.
 */
import { Matrix4, Quaternion, Vector3, type InstancedMesh, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { store } from '../core/store';
import { game } from '../game';
import type { InkGlyphs } from '../ink';
import { ink } from '../ink/app';
import { LOST_THINGS } from '../lang/counting';
import { circle, curve, rgb, type V3 } from '../kit/geo';
import { puff } from './a3c.cat';
import { evening, FIRST, LATER, lost, missing, NEW_AFTER, right, type Stamp } from './a3c.count';
import { P } from './a3c.plan';
import type { Parts, Play } from './a3c.play';
import { Goods, ROOM } from './a3c.shapes';
import { HOUSES, type Sky } from './a3c.sky';

const ALL: readonly Stamp[] = [...FIRST, ...LATER], TOP = P.counterH, AT: V3 = [P.counter[0] + 0.72, TOP + 0.02, P.counter[2] - 0.12], /** the board: left of the big window, so that no house stands behind it */ TAG: V3 = [P.counter[0] - 1.28, TOP + 0.62, P.counter[2] + 0.12];
const m4 = new Matrix4(), q4 = new Quaternion(), pos = new Vector3(), scl = new Vector3(), BLACK = rgb(INK.sumi), SEAL = rgb('#a3341f'), CREAM = rgb('#f4ead2');
/** What Beru does when he has seen what he has just called out: a trumpet with a hat is saluted, whatever flies is waved good-bye. */
const SEES = { 枚: 'peek', 本: 'look', 羽: 'wave', 杯: 'sip', 匹: 'pat', 人: 'salute', 台: 'nod', 冊: 'look', 足: 'laugh', 頭: 'surprise' } as const;
interface Save { seed: number; n: number; lit: number; round: number; have: string }
type Item = { g: Goods; i: number };

export class Chute {
  private readonly goods: Goods[] = []; private readonly item = new Map<string, Item>(); private order: string[] = []; private now: Item | null = null; private id = ''; private stamps!: InstancedMesh; private readonly brollies: Mesh[] = []; private turn = 0; private board!: Mesh; private glyphs!: InkGlyphs; private readonly face: number[] = []; private numeral = -1; private print = -1; private name: number[] = [];
  /** How far each stamp is on its way (0 = in its place), and how hard it has just come down. */ private readonly go = new Float32Array(ALL.length); on = false; busy = false; private done = false; private idle = 0; private readonly row = new Float32Array(8); private tried = 0; private told = 0;
  constructor(readonly p: Parts, readonly play: Play, readonly sky: Sky) {}
  private kept: Save | null = null;
  private get save(): Save { return (this.kept ??= store.section('a3c.chute', () => ({ seed: 0, n: 0, lit: 0, round: 0, have: FIRST.join('') }) as unknown as Record<string, unknown>) as unknown as Save); }
  get have(): string[] { return [...this.save.have]; }

  async build(): Promise<void> {
    const { ctx } = this.p, ids = LOST_THINGS.map((t) => t.id); for (let k = 0; k < ids.length; k += ROOM) { const part = ids.slice(k, k + ROOM), g = new Goods(ctx, part, () => 63, 310 + k, { pairs: true, wide: 1.9, tall: 1.25, giant: [P.counterH, 1.55] }); g.mesh.visible = false; g.stiff = 17; part.forEach((id, i) => { g.list[i].on = false; this.item.set(id, { g, i }); }); this.goods.push(g); await ctx.breathe(); }
    { const g = new Goods(ctx, ['mine'], () => 63, 360, { pairs: true, wide: 1.9, tall: 1.25, giant: [P.counterH, 1.55] }); g.mesh.visible = false; g.stiff = 17; g.list[0].on = false; this.item.set('mine', { g, i: 0 }); this.goods.push(g); }
    // ten stamps of stone: a block, a knob. The sign stands on the front, because the print is under it
    const s = ctx.geo(320); s.paint({ word: 63 }); s.box(0.25, 0.27, 0.17, { color: INK.slate, bevel: 0.022, line: 'use' }); s.lathe([[0.075, 0.27], [0.06, 0.30], [0.05, 0.33], [0.075, 0.37], [0.07, 0.41], [0, 0.43]], { sides: 10, color: '#4a4e57' }); this.stamps = ctx.instances(s, ALL.map((_, i) => ({ at: this.seat(i) })), { live: true, shadow: false }); this.stamps.visible = false; this.stamps.frustumCulled = false;
    // the board with the tag: its name, as the lantern people write it, and 一 with a hollow
    const b = ctx.geo(321); b.paint({ word: 63 }); b.box(1.42, 0.92, 0.03, { color: '#f7efdc', kind: 'paper', bevel: 0.01, line: 'bold' }).move(0, -0.46, 0); b.box(1.30, 0.012, 0.004, { color: '#b9785f', line: 'thin' }).move(0, 0.13, 0.018); b.tube(circle(0.215, 24).map(([x, y]) => [0.32 + x, -0.16 + y, 0.02] as V3), 0.008, { closed: true, sides: 4, color: '#b9785f', kind: 'ink', line: 'thin' }); for (const x of [-0.55, 0.55]) b.box(0.05, 0.75, 0.04, { color: Q.woodDeep, kind: 'wood' }).move(x, -0.64, -0.04); this.board = ctx.prop(b, { shadow: false }); this.board.position.set(...TAG); this.board.visible = false;
    this.glyphs = ink.signs(ctx, 40); for (let i = 0; i < ALL.length; i++) this.face.push(this.glyphs.add(ALL[i], { position: this.seat(i), size: 0.21, color: CREAM, opacity: 0 })); this.numeral = this.glyphs.add('一', { position: [TAG[0] - 0.30, TAG[1] - 0.16, TAG[2] + 0.04], size: 0.36, color: BLACK, opacity: 0 }); this.print = this.glyphs.add('枚', { position: [TAG[0] + 0.32, TAG[1] - 0.16, TAG[2] + 0.04], size: 0.36, color: SEAL, opacity: 0 }); for (let i = 0; i < 9; i++) this.name.push(this.glyphs.add('ー', { position: [TAG[0], TAG[1] + 0.29, TAG[2] + 0.04], size: 0.14, color: BLACK, opacity: 0 }));
    // the small umbrella
    const u = ctx.geo(322); u.paint({ word: 63, kind: 'cloth' }); u.lathe([[0.42, 0], [0.38, 0.09], [0.26, 0.17], [0.10, 0.22], [0, 0.235]], { sides: 16, color: Q.vermilion, double: true, crease: 80 } as never).tint((x, _y, z) => (Math.floor(((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * 8 + 0.01) % 2 ? '#fbf3e2' : undefined)); u.rod([0, -0.42, 0], [0, 0.28, 0], 0.012, { color: Q.wood, sides: 5 }); const geo = u.bake(); for (let i = 0; i < 3; i++) { const m = ctx.prop(geo, { shadow: false }); m.visible = false; this.brollies.push(m); }
    ALL.forEach((sign, i) => ctx.interact({ id: `stamp:${sign}`, at: { pos: this.where(i) }, lift: 0.17, r: 0.2, remote: true, sign, priority: 0.2, not: false, when: () => this.on && !this.busy && this.have.includes(sign) && !!this.now, use: () => this.stamp(i) }));
    // The board says 一 and has a hollow, like every tag in this house. A leaf let go there means the stamp with the same sign; a finger alone, and the stamps rise one after the other: one of us, please.
    const leaf = (item: string): boolean => { const i = ALL.indexOf(game.bag.glyph(item) as Stamp); if (i < 0 || !this.have.includes(ALL[i])) return false; game.hold(null); void this.stamp(i); return true; };
    ctx.interact({ id: 'board', at: [TAG[0], TAG[1], TAG[2]], lift: 0, r: 0.62, remote: true, quiet: true, not: false, when: () => this.on && !this.busy && !!this.now, given: leaf, use: () => { this.idle = 15; audio.sfx('tok', { gain: 0.35, pitch: 5 }); } });
    ctx.interact({ id: 'flap', at: [P.flap[0], P.flap[1] - 0.2, P.flap[2]], r: 0.6, remote: true, not: () => (this.on && !this.done ? 'd3c.n.flap' : false), when: () => this.on && !this.busy && this.done, use: () => this.again() });
  }
  private readonly spots = ALL.map(() => new Vector3());
  private where(i: number): Vector3 { const s = this.seat(i); return this.spots[i].set(s[0], s[1], s[2]); }
  /** On the front of the counter, where nobody stands. */
  private seat(i: number): V3 { return [P.counter[0] - 1.62 + i * 0.41, 0.42, P.counter[2] + 0.52]; }

  /** The evening begins, or goes on where it stopped. */
  begin(live: boolean): void {
    const S = this.save, { ctx } = this.p; if (!S.seed) { S.seed = 1 + Math.floor((game.app.time ?? 1) * 1000) % 100000; store.touch(); } this.order = evening(S.seed); this.on = true; for (const g of this.goods) g.mesh.visible = true; this.stamps.visible = true; this.board.visible = true; this.glyphs.setOpacity(this.numeral, 0); for (let i = 0; i < S.lit; i++) this.sky.lit(this.house(i), 1); if (live) { this.busy = true; void this.toCounter(); void ctx.wait(1.6).then(() => { this.play.toy = 40; void this.p.ctx.player.walkTo([3.55, 0, 0.35], { face: [6, -1] }); return ctx.wait(1.4); }).then(() => { void this.p.g.tell(this.play.is('mine') ? 'd3c.next' : 'd3c.mine1', { high: true }); return this.next(); }); } else void this.next(true);
  }
  /** Beru hurries ahead: he is at the counter before she is, and nobody walks past in front of the stamps she needs now. */
  private async toCounter(): Promise<void> { const { beru } = this.p, C = P.beruCounter; await beru.walkTo([C[0] - 0.4, 0, 0.9], { speed: 2.6 }); await beru.walkTo(C, { speed: 1.4, face: -0.6 }); }
  /** The windows do not light up from left to right, as in a row of buttons, but here and there, as in a valley. */
  private house(i: number): number { return (i * 17 + 5) % HOUSES.length; }

  private async next(quick = false): Promise<void> {
    const S = this.save, { ctx, hall, g } = this.p; const own = !this.play.is('mine'); if (S.n >= this.order.length && !own) { await this.finish(); return; } this.busy = true; this.tried = 0;
    const k = own ? -1 : NEW_AFTER.indexOf(S.n as never); if (k >= 0 && !this.have.includes(LATER[k])) { await this.present(LATER[k]); } while (!own && missing(this.order[S.n], this.have)) await this.present(missing(this.order[S.n], this.have)!);
    this.id = own ? 'mine' : this.order[S.n]; const it = this.item.get(this.id)!, l = it.g.list[it.i], F = P.flap; this.now = it; it.g.count(it.i, null, false); l.on = true; l.free = false; l.roll = 0; const S0 = 1.32; it.g.put(it.i, quick ? AT : [F[0], F[1] - 0.45, F[2] + 0.1], 0, S0); if (!quick) { audio.sfx('chute'); void ctx.tween(0.35, (q) => { hall.flap.rotation.x = -1.2 * Math.sin(q * Math.PI); }); await ctx.tween(0.55, (q) => { l.pos[0] = F[0] + (AT[0] - 1.1 - F[0]) * q; l.pos[1] = F[1] - 0.45 + (AT[1] - F[1] + 0.45) * Math.min(1, q * 1.1); l.pos[2] = F[2] + 0.1 + (AT[2] - F[2] - 0.1) * q; l.roll = 0.25 * (1 - q); }, ease.in); audio.sfx('thud'); await ctx.tween(0.4, (q) => { l.pos[0] = AT[0] - 1.1 + 1.1 * q; l.pos[1] = AT[1] + 0.10 * Math.sin(q * Math.PI); l.roll = -0.12 * Math.sin(q * Math.PI * 2); }, ease.out); }
    this.write(own ? '' : lost(this.id).kata); this.busy = false; this.idle = 0; void g; void quick;
  }
  /** Its name on the board: she can read that, too. */
  private write(kata: string): void { const c = [...kata], s = Math.min(0.19, 1.2 / c.length); this.name.forEach((i, k) => { const on = k < c.length; if (on) { this.glyphs.setChar(i, c[k]); this.glyphs.place(i, [TAG[0] + (k - (c.length - 1) / 2) * s * 0.98, TAG[1] + 0.29, TAG[2] + 0.04], undefined, s); } this.glyphs.setOpacity(i, on ? 1 : 0); }); this.glyphs.setOpacity(this.numeral, 1); this.glyphs.setOpacity(this.print, 0); }
  /** A new stamp, wrapped in paper. */
  private async present(sign: Stamp): Promise<void> {
    const { ctx, g } = this.p, i = ALL.indexOf(sign), S = this.save; audio.sfx('scrape', { gain: 0.6 }); audio.sfx('thud'); g.take({ id: sign, glyph: sign, once: false, here: true }); S.have += sign; store.touch(); this.go[i] = 1; await ctx.tween(0.9, (k) => { this.go[i] = 1 - k; }, ease.back); puff(ctx, this.seat(i), 0.5); audio.cue('found'); if (!store.is('told.d3c.newstamp')) void g.tell('d3c.newstamp');
  }

  /** Tok. */
  private async stamp(i: number): Promise<void> {
    const it = this.now; if (!it || this.busy) return; this.busy = true; const { ctx, g } = this.p, sign = ALL[i]; this.idle = 0; this.tried++; this.play.toy = 40; { const h = this.p.ctx.player; if (h.pos.x < 3 && !h.walking && !this.play.mine.perch) void h.walkTo([3.55, 0, 0.35], { face: [6, -1] }); }
    await ctx.tween(0.17, (k) => { this.go[i] = k; }, ease.out); audio.sfx('tok'); audio.sfx('stamp', { gain: 0.7 }); ctx.cam.shake?.(0.02, 0.12); this.glyphs.setChar(this.print, sign); this.glyphs.setOpacity(this.print, 1); void ctx.tween(0.2, (k) => { this.go[i] = 1 - k; }, ease.inOut); void ctx.tween(0.22, (k) => { this.glyphs.place(this.print, [TAG[0] + 0.32, TAG[1] - 0.16, TAG[2] + 0.04], undefined, 0.36 * (1.6 - 0.6 * k)); }, ease.back);
    if (!game.lex.knows(sign)) game.confirm([sign], `${g.place}:chute`, [TAG[0] + 0.3, TAG[1], TAG[2]]); const l = it.g.list[it.i]; it.g.count(it.i, sign); puff(ctx, [l.pos[0], l.pos[1] + 0.15, l.pos[2] + 0.2], 0.6); this.play.call(sign); audio.sfx(({ 枚: 'flutter', 本: 'boing', 羽: 'wings', 杯: 'plip', 匹: 'pop', 人: 'pof', 台: 'whirr', 冊: 'page', 足: 'pon', 頭: 'thud' } as const)[sign]); if (sign === '頭') ctx.cam.shake?.(0.12, 0.3);
    if (this.id === 'mine' ? sign === '本' : right(this.id, sign)) { await ctx.wait(1.05); await (this.id === 'mine' ? this.hers(it) : this.home(it, sign)); } else { const n = ++this.told; void ctx.wait(1.25).then(() => { if (n === this.told && this.now === it) void this.p.beru.play(sign === '人' && this.tried % 2 === 0 ? 'bow' : SEES[sign]); }); await ctx.wait(0.35); this.busy = false; }
  }
  /** This one knows the way, too. It is not far. */
  private async hers(it: Item): Promise<void> {
    const l = it.g.list[it.i], at: V3 = [l.pos[0], l.pos[1], l.pos[2]]; this.now = null; it.g.count(it.i, null); this.glyphs.setOpacity(this.numeral, 0); this.glyphs.setOpacity(this.print, 0); await this.p.ctx.wait(0.25); l.on = false; await this.play.act(() => this.play.mine.give(at)); void this.p.g.tell('d3c.next'); await this.next();
  }
  /** It remembers where it belongs. */
  private async home(it: Item, sign: Stamp): Promise<void> {
    const { ctx, g } = this.p, S = this.save, l = it.g.list[it.i], t = lost(this.id), h = HOUSES[this.house(S.lit)], B = this.brollies[this.turn++ % 3], n = S.lit; audio.cue('found'); game.ui.label({ at: [3.75, 2.78, -2.5], kana: t.kata, meaning: t.meaning, seconds: 2.4 }); /* its name: one looks at the thing, and never at the card */ if (t.right.length > 1 && t.right[0] !== sign) void g.tell('d3c.also', { again: false });
    B.visible = true; const top = l.h * l.scale, x0 = l.pos[0], y0 = l.pos[1], z0 = l.pos[2], sc = l.scale; audio.sfx('brolly'); await ctx.tween(0.3, (k) => { B.scale.setScalar(Math.max(0.01, k)); B.position.set(x0, y0 + top + 0.42, z0); }, ease.back); it.g.count(it.i, null); this.now = null; for (const q of this.name) this.glyphs.setOpacity(q, 0); this.glyphs.setOpacity(this.numeral, 0); this.glyphs.setOpacity(this.print, 0); S.n++; S.lit++; store.touch(); this.p.g.progress();
    const V = P.view, wx = V.x0 + 0.5 + ((h[0] - 1) / 19) * (V.x1 - V.x0 - 1), wy = V.y0 + 1.1; void ctx.wait(0.9).then(() => this.next()); // the next one is there before the light is
    audio.sfx('whoosh', { gain: 0.5 }); await ctx.tween(0.95, (k) => { const u = k; l.pos[0] = x0 + (wx - x0) * u; l.pos[1] = y0 + (wy - y0) * u + 0.35 * Math.sin(u * Math.PI); l.pos[2] = z0 + (V.z - 0.3 - z0) * u; l.roll = 0.18 * Math.sin(u * 9); this.under(B, l, top); }, ease.in);
    await ctx.tween(1.7, (k) => { const u = k * k; l.pos[0] = wx + (h[0] - wx) * k; l.pos[1] = wy + (h[1] + 1 - wy) * k + 2.4 * Math.sin(k * Math.PI) * (1 - k); l.pos[2] = V.z - 0.3 + (h[2] - V.z) * u; l.roll = 0.22 * Math.sin(k * 12); l.scale = sc * (1 + 0.9 * k); this.under(B, l, top * (1 + 0.9 * k)); }, ease.linear);
    l.on = false; l.scale = sc; B.visible = false; B.rotation.z = 0; audio.sfx('light', { gain: 0.5 }); audio.beat('ラリルレロ'[n % 5], 0.9, (h[0] - 10) / 14); const w = this.house(n); void ctx.tween(0.7, (k) => { this.sky.lit(w, k); }, ease.back); if (n === 0) void g.tell('d3c.window');
  }
  private under(B: Mesh, l: { pos: readonly number[]; roll: number }, top: number): void { B.position.set(l.pos[0] - Math.sin(l.roll) * top, l.pos[1] + top + 0.42, l.pos[2]); B.rotation.z = l.roll; }
  /** All forty windows. */
  private async finish(): Promise<void> { const { g, ctx } = this.p; this.now = null; this.done = true; if (!g.is('valley')) { g.mark('valley'); await ctx.wait(1.6); audio.cue('solved'); for (let r = 0; r < 2; r++) for (let i = 0; i < HOUSES.length; i++) { const w = this.house(i); void ctx.wait(i * 0.03 + r).then(() => ctx.tween(0.5, (k) => { this.sky.lit(w, 1 + 0.6 * Math.sin(k * Math.PI)); })); } await g.tell('d3c.done'); } this.busy = false; }
  /** Another evening: the valley sleeps, and people have forgotten things again. */
  private async again(): Promise<void> { const S = this.save, { ctx } = this.p; this.busy = true; this.done = false; for (let i = HOUSES.length - 1; i >= 0; i--) { const w = this.house(i); void ctx.wait(i * 0.02).then(() => ctx.tween(0.3, (k) => { this.sky.lit(w, 1 - k); })); } S.seed = (S.seed * 7 + 13) % 99991; S.n = 0; S.lit = 0; S.round++; store.touch(); this.order = evening(S.seed); await ctx.wait(1.2); await this.next(); }

  update(dt: number): void {
    if (!this.on) return; for (const g of this.goods) g.update(dt); this.idle += dt; const a = this.stamps.instanceMatrix.array as Float32Array, R = this.row, have = this.save.have, T = this.p.ctx.time;
    for (let i = 0; i < ALL.length; i++) { const s = this.seats[i], k = this.go[i], on = have.includes(ALL[i]) ? 1 : 0, x = s[0] + (TAG[0] + 0.32 - s[0]) * k, y = s[1] + (TAG[1] - 0.30 - s[1]) * k + 0.45 * Math.sin(Math.min(1, k) * Math.PI) + (this.idle > 14 ? 0.03 * Math.max(0, Math.sin(T * 5 - i * 0.7)) : 0), z = s[2] + (TAG[2] + 0.14 - s[2]) * k; m4.compose(pos.set(x, y, z), q4.identity(), scl.setScalar(Math.max(0.0001, on))); m4.toArray(a, i * 16); R[0] = x; R[1] = y + 0.135; R[2] = z + 0.092; R[3] = 0.21; R[4] = R[5] = R[6] = 0; R[7] = 1; this.glyphs.put(this.face[i], R); if (this.shown[i] !== on) { this.shown[i] = on; this.glyphs.setOpacity(this.face[i], on); } }
  }
  private readonly seats = ALL.map((_, i) => this.seat(i)); private readonly shown = new Float32Array(ALL.length).fill(-1);
  report(): unknown { return { busy: this.busy && this.on, on: this.on, thing: this.id, n: this.save.n, lit: this.save.lit, have: this.save.have, right: !this.now ? [] : this.id === 'mine' ? ['本'] : lost(this.id).right }; }
}
export { curve };
