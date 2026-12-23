/**
 * III-4, M5: presents (docs/acts/act3.md §6.4). Sleigh bells, a shadow over the moon, thump. Every tag ends in へ, "to": the one letter that
 * looks the same by the river and in the lantern town. She is the courier. And one present is for somebody nobody knows.
 */
import { Euler, type InstancedMesh, Matrix4, type Mesh, Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { InkGlyphs } from '../ink';
import { Geo, type V2, type V3 } from '../kit/geo';
import { C, P } from './a3s4.plan';
import type { FolkId } from './a3s4.folk';
import type { Good, Goods, Item } from './a3s4.goods';
import type { Market } from './a3s4.market';
import { HOME } from './a3s4.cast';
import { land } from './a3s4.town';

type Who = 'chika' | 'taro' | 'tegami' | 'noel';
const LIST: readonly { who: Who; tag: string; box: Good; inside: Good; size: number; says: string }[] = [
  { who: 'chika', tag: 'チカへ', box: 'box', inside: 'whistle', size: 1.25, says: 'chika e' }, { who: 'taro', tag: 'タロへ', box: 'box2', inside: 'ball', size: 1.25, says: 'taro e' },
  { who: 'tegami', tag: 'テガミへ', box: 'box3', inside: 'scarflet', size: 1.5, says: 'tegami e' }, { who: 'noel', tag: 'ノエルへ', box: 'box', inside: 'wick', size: 0.92, says: 'noeru e' },
];
interface Gift { d: (typeof LIST)[number]; item: Item; home: V3; first: number; n: number; pos: Vector3; index: number; width: number }

const m4 = new Matrix4(), sv = new Vector3(), TILT = new Quaternion().setFromEuler(new Euler(-0.12, 0, 0.03));
export class Gifts {
  private readonly gifts: Gift[] = []; private tags!: InkGlyphs; private labels!: InstancedMesh; private noelTag!: Mesh; private noelText = 0; private sleigh!: Mesh; private wick: Item | null = null; private scarf: Item | null = null; private ball: Item | null = null;
  private busy = false; private runs = 0;
  constructor(readonly m: Market, readonly goods: Goods) {}
  get here(): boolean { return this.m.is('tree') && this.m.is('bells'); }
  get done(): boolean { return LIST.every((d) => this.m.is(`gift.${d.who}`)); }
  private to(who: Who): V3 { const m = this.m, p = who === 'tegami' ? m.g.fox.at : m.cast[who].pos; return [p.x, p.y, p.z]; }

  build(): void {
    const { ctx, g } = this.m, m = this.m; this.tags = m.ink;
    // a paper label for every box, all of them in one mesh
    { const q = new Geo(160), w = 0.72; q.plate([[-w / 2, -0.095], [w / 2, -0.095], [w / 2, 0.095], [-w / 2, 0.095], [-w / 2 - 0.055, 0.05], [-w / 2 - 0.055, -0.05]], 0.012, { color: '#fdf8ea', kind: 'paper', word: 63, line: 'normal' }); this.labels = ctx.instances(q, LIST.map(() => ({ at: [0, -80, 0] as V3 })), { shadow: false }); this.labels.frustumCulled = false; }
    LIST.forEach((d, i) => {
      const [x, z] = P.gifts[i], home: V3 = [x, land(x, z), z], k = [...d.tag].length, item = this.goods.add(d.box, home, { size: d.size, yaw: (i - 1.5) * 0.22, word: C.gifts, hidden: true }), first = this.tags.count; for (const c of d.tag) this.tags.add(c, { position: home, size: 0.15, style: 'ink', opacity: 0, wet: 0 });
      const t: Gift = { d, item, home, first, n: k, pos: new Vector3(...home), index: i, width: (k * 0.165 + 0.05) / 0.72 }; this.gifts.push(t);
      ctx.interact({ id: `gift:${d.who}`, at: { pos: t.pos }, lift: 0.3, r: 0.36, near: 0.8, sign: d.tag, priority: 0.2, when: () => this.here && item.visible && !m.is(`gift.${d.who}`) && !m.carries('gift', d.who) && !this.busy, use: () => this.take(t) });
    });
    // who gets it? Everybody can be asked
    for (const id of ['chika', 'taro', 'moka', 'seller', 'kidA', 'kidB', 'kidC', 'she', 'he', 'big', 'girl', 'boy', 'snowman'] as const) ctx.interact({ id: `to:${id}`, at: { pos: m.cast[id].pos }, lift: Math.min(1.3, m.cast[id].top * 0.62), r: Math.max(0.34, Math.min(0.62, 0.34 * m.cast[id].scale)), near: id === 'moka' || id === 'seller' ? 2.6 : 1.15, priority: 0.3, when: () => m.carries('gift') && !this.busy, use: () => this.give(id) });
    ctx.interact({ id: 'to:tegami', at: { pos: g.fox.body.pos }, lift: 0.3, r: 0.4, near: 0.95, priority: 0.6, when: () => m.carries('gift') && g.fox.here && !this.busy, use: () => this.give('tegami') });
    ctx.interact({ id: 'to:noel', at: { pos: m.cast.noel.pos }, lift: 0.28, r: 0.36, near: 0.85, priority: 0.5, when: () => !m.is('gift.noel') && !this.busy && m.is('arch') && (!m.hand || m.carries('gift')), use: () => (m.carries('gift') ? this.give('noel') : this.noel()) });
    // Noel's own tag, on a string, snowed up. One sees it when it turns round
    const q = new Geo(161); q.rod([-0.06, 0.06, 0.004], [0, 0.16, -0.02], 0.004, { color: '#cf5a38', word: 63 }); q.rod([0.06, 0.06, 0.004], [0, 0.16, -0.02], 0.004, { color: '#cf5a38', word: 63 }); q.plate([[-0.15, -0.055], [0.15, -0.055], [0.15, 0.06], [-0.15, 0.06]], 0.008, { color: '#fdf8ea', kind: 'paper', word: 63, line: 'normal' }); this.noelTag = ctx.prop(q, { shadow: false }); this.noelTag.visible = false;
    this.noelText = this.tags.count; for (const c of 'ノエル') this.tags.add(c, { position: [0, -5, 0], size: 0.09, style: 'ink', opacity: 0, wet: 0 });
    // タ over ロ on the collar of the tin dog, like the mark on everybody's badge
    this.collar = this.tags.count; for (const c of 'タロ') this.tags.add(c, { position: [0, -5, 0], size: 0.055, style: 'ink', wet: 0 });
    // the shadow that crosses the moon
    const s = new Geo(162); s.paint({ kind: 'metal', color: '#0b1024', word: 63, line: 'thin', id: 9 });
    const pl = (o: V2[]): void => { s.plate(o, 0.05); };
    pl([[-2.0, 0.35], [-1.7, 0.95], [-1.35, 0.55], [-0.4, 0.5], [-0.15, 0.95], [0.15, 0.9], [0.0, 0.2], [-0.4, 0.0], [-1.6, 0.0]]); pl([[-1.95, -0.28], [0.35, -0.28], [0.62, -0.02], [0.5, 0.04], [0.28, -0.18], [-1.95, -0.18]]); pl([[-1.35, 0.5], [-1.4, 1.1], [-1.05, 1.45], [-0.75, 1.1], [-0.7, 0.5]]); s.sphere(0.24, { seg: 10 }).scale(1, 1, 0.2).move(-1.02, 1.55, 0); pl([[-1.28, 1.66], [-0.76, 1.66], [-1.3, 2.05]]);
    for (const x of [1.4, 2.7, 4.0]) { pl([[x - 0.5, 0.75], [x + 0.35, 0.82], [x + 0.62, 1.3], [x + 0.95, 1.35], [x + 0.9, 1.12], [x + 0.72, 1.08], [x + 0.5, 0.45], [x - 0.45, 0.42]]); for (const [a, b] of [[-0.42, -0.75], [-0.25, -0.1], [0.35, 0.85], [0.42, 0.25]] as const) pl([[x + a - 0.05, 0.5], [x + a + 0.05, 0.5], [x + b + 0.04, -0.12], [x + b - 0.04, -0.12]]); for (const k of [0, 0.14]) pl([[x + 0.62 + k, 1.28], [x + 0.68 + k, 1.28], [x + 0.5 + k, 1.9], [x + 0.44 + k, 1.9]]); pl([[x + 0.4, 1.62], [x + 0.78, 1.78], [x + 0.78, 1.72], [x + 0.42, 1.56]]); }
    s.rod([0, 0.6, 0], [4.4, 0.85, 0], 0.02); this.sleigh = ctx.prop(s, { shadow: false }); this.sleigh.frustumCulled = false; this.sleigh.visible = false;
    ctx.light([P.noel[0], 0.5, P.noel[2] + 0.22], { r: 0.8, color: '#ffbe6a', word: C.litNoel });

    g.hint({ id: 'gifts', about: { verb: 'deliver', needs: 'the tag, へ which she knows from the river, and names people have called', funny: 'Taro runs off with every box' }, open: () => this.here && !this.done, get lines() { return m.carries('gift', 'tegami') ? (['s34.box', 's34.label'] as const) : []; }, look: () => { const t = this.next(); if (!t) return null; if (m.carries('gift')) return { at: { pos: t.d.who === 'tegami' ? g.fox.at : m.cast[t.d.who].pos, lift: 0.5 }, thing: t.d.who === 'noel' ? 'small dark lamp under the tree' : t.d.who === 'taro' ? 'collar of the tin dog' : 'girl with the cap' }; return { at: t.home, thing: 'box in the snow' }; },
      think: () => { const t = this.next(); return t && t.d.who === 'noel' ? { a: { pos: t.pos, lift: 0.5 }, aName: 'last box', b: { pos: m.cast.noel.pos, lift: 0.3 }, bName: 'small dark lamp under the lowest branch' } : null; }, show: async () => { const t = this.next(); if (!t) return; if (!m.carries('gift', t.d.who)) { if (m.hand) this.lay(); await m.goTo(t.home); await this.take(t); } if (t.d.who !== 'tegami') await m.goTo(this.to(t.d.who)); await this.give(t.d.who); } });
    ctx.onUpdate(() => { this.plate(); if (m.carries('gift')) m.place(); if (this.scarf && g.fox.body.visible) { g.fox.body.body.point('neck', [0, 0.232, 0.076], this.v); this.scarf.pos.copy(this.v); this.scarf.yaw = g.fox.body.yaw; this.scarf.size = g.fox.body.scale; this.scarf.touch(); } });
  }
  private readonly v = new Vector3(); private collar = 0; private dogAt = -99;
  /** The letters on the collar go where the dog goes. */
  private plate(): void { const d = this.m.cast.taro, k = d.pos.x + d.pos.y * 3 + d.pos.z * 7 + d.yaw * 11 + d.g.hips.y * 40; if (Math.abs(k - this.dogAt) < 1e-4) return; this.dogAt = k; for (let i = 0; i < 2; i++) { d.body.point('chest', [0, 0.292 - i * 0.055, 0.262], this.v); this.tags.place(this.collar + i, [this.v.x, this.v.y, this.v.z], [0, Math.sin(d.yaw / 2), 0, Math.cos(d.yaw / 2)], 0.055 * d.scale); } }
  private next(): Gift | null { const h = this.m.hand; if (h?.kind === 'gift') return this.gifts.find((t) => t.d.who === h.id) ?? null; return this.gifts.find((t) => !this.m.is(`gift.${t.d.who}`)) ?? null; }
  private write(t: Gift, x: number, y: number, z: number, on = 1): void { // the label leans against the front of the box
    this.put(t, x, y, z, on); for (let i = 0; i < t.n; i++) { this.tags.place(t.first + i, [x + (i - (t.n - 1) / 2) * 0.158 + 0.012, y + (i - (t.n - 1) / 2) * 0.005, z + 0.016], [-0.06, 0, 0.015, 0.998], 0.15); this.tags.setOpacity(t.first + i, on); }
  }
  private put(t: Gift, x: number, y: number, z: number, on: number): void { m4.compose(this.v.set(x, on > 0 ? y : -80, z), TILT, sv.set(t.width, 1, 1)); this.labels.setMatrixAt(t.index, m4); this.labels.instanceMatrix.needsUpdate = true; }
  private lay(): void { const m = this.m, c = m.hand; if (c?.kind !== 'gift') return; const t = this.gifts.find((x) => x.d.who === c.id)!; m.drop(); void t.item.hop(t.home, 0.6, 0.4).then(() => this.show(t)); }
  private show(t: Gift): void { const s = t.d.size, dz = 0.215 * s * (t.d.box === 'box3' ? 0.7 : 1); t.pos.set(...t.home); this.write(t, t.home[0] + 0.02, t.home[1] + 0.14, t.home[2] + dz + 0.07); }

  /** Bells, a shadow, thump thump thump. */
  async bells(): Promise<void> {
    const m = this.m, { ctx } = m; if (m.is('bells')) return;
    await ctx.cutscene(async () => {
      void ctx.cam.play('crane', 2.2); for (let i = 0; i < 12; i++) audio.sfx('chime', { gain: 0.22 + i * 0.02, pitch: i % 2 ? 5 : 7, delay: i * 0.22, pan: -0.8 + i * 0.13 }); await ctx.wait(1.1);
      const s = this.sleigh, c = ctx.cam, D = 74, look = (nx: number, ny: number): Vector3 => { const cam = c.cam, tan = Math.tan((cam.fov * Math.PI) / 360); return new Vector3().copy(c.fwd).addScaledVector(c.right, nx * tan * cam.aspect).addScaledVector(c.up, ny * tan).multiplyScalar(D).add(cam.position); };
      s.visible = true; s.rotation.y = 0; for (const id of ['kidA', 'kidB', 'kidC', 'girl'] as const) void m.cast[id].play('surprise');
      await ctx.tween(2.8, (k) => { const p = look(-1.05 + 1.3 * k, 0.70 + Math.sin(k * Math.PI) * 0.10); s.position.copy(p); s.scale.setScalar(1.35); s.rotation.z = Math.cos(k * Math.PI) * 0.10; }, ease.linear); s.visible = false;
      m.mark('bells'); void ctx.cam.play('foot', 1.3); await ctx.wait(0.7);
      for (const t of this.gifts) { t.item.pos.set(t.home[0], 7, t.home[2]); t.item.show(); void t.item.hop(t.home, 0.42, 0).then(() => { audio.sfx('pof'); this.show(t); }); await ctx.wait(0.26); }
      await ctx.wait(1.3); m.cast.chika.nav = ctx.nav; void m.cast.chika.walkTo([1.75, 0, 0.55], { speed: 3.2 }).then(() => { m.cast.chika.lookAt(m.her); void m.cast.chika.play('point'); void m.say('chika', 'アナタ！', { hold: 0.7 }); }); await ctx.wait(1.2); await ctx.cam.play('walk', 1.6);
    });
    m.g.progress();
  }

  private async take(t: Gift): Promise<void> {
    const m = this.m, { ctx } = m; if (m.hand?.kind === 'gift') this.lay(); if (m.hand) return; void m.her.play('grab'); audio.sfx('dig', { gain: 0.5 }); const p = m.her.pos; m.g.saw(t.d.tag, 'tag');
    await t.item.hop([p.x, p.y + 0.55, p.z + 0.32], 0.4, 0.3); for (const [i, c] of [...t.d.tag].entries()) audio.beat(c, 0.6, 0, i * 0.16);
    const s = t.d.size, dz = 0.21 * s * (t.d.box === 'box3' ? 0.72 : 1);
    m.carry({ kind: 'gift', id: t.d.who, up: 0.50, ahead: 0.34, follow: (x, y, z) => { t.item.pos.set(x, y, z); t.item.yaw = 0; t.item.touch(); t.pos.set(x, y, z); this.write(t, x, y + 0.13, z + dz + 0.05); } }); await ctx.wait(0.3); m.g.progress();
  }

  private async give(id: FolkId | 'tegami'): Promise<void> {
    const m = this.m, { ctx } = m, c = m.hand; if (c?.kind !== 'gift' || this.busy) return; const t = this.gifts.find((x) => x.d.who === c.id)!; this.busy = true;
    try {
      if (id !== t.d.who) { await this.wrong(id, t); return; }
      if (id !== 'noel') this.release(t);
      m.mark(`gift.${id}`); await ctx.cutscene(async () => { if (id === 'chika') await this.forChika(t); else if (id === 'taro') await this.forTaro(t); else if (id === 'tegami') await this.forFox(t); else await this.forNoel(t); });
      m.g.confirm(t.d.tag.slice(0, -1), `gift.${id}`, { quiet: id === 'tegami' }); if (id !== 'tegami') m.g.confirm('へ', 'tags', { quiet: true });
    } finally { this.busy = false; }
    m.g.progress(); if (this.done) this.after?.();
  }
  after: (() => void) | null = null;
  /** Out of her hands. */
  private release(t: Gift): void { const m = this.m; if (m.carries('gift')) m.drop(); void m.her.play('give'); this.put(t, 0, 0, 0, 0); for (let i = 0; i < t.n; i++) this.tags.setOpacity(t.first + i, 0); }
  private async open(t: Gift, at: V3): Promise<Item> { const m = this.m; await t.item.hop(at, 0.5, 0.4); audio.sfx('page'); await m.ctx.tween(0.35, (k) => { t.item.squash = 1 + Math.sin(k * 14) * 0.12; t.item.touch(); }); t.item.hide(); audio.sfx('pop'); return this.goods.add(t.d.inside, [at[0], at[1] + 0.1, at[2]], { size: 1.35 }); }

  private async forChika(t: Gift): Promise<void> { // a brass whistle. For somebody who whistles through her fingers all day
    const m = this.m, { ctx } = m, c = m.chika, p = c.pos, f: V3 = [p.x + Math.sin(c.yaw) * 0.45, p.y + 0.45, p.z + Math.cos(c.yaw) * 0.45]; await c.turnTo(m.her); c.settle('hold'); void ctx.cam.play({ look: [p.x, 1.1, p.z], frame: [6.4, 3.6], yaw: 0, pitch: 7, follow: 0 }, 1.0); const w = await this.open(t, f); c.settle('stand'); void c.play('surprise'); await ctx.wait(0.9);
    await w.hop([p.x + Math.sin(c.yaw) * 0.26, p.y + 0.62, p.z + Math.cos(c.yaw) * 0.26], 0.4, 0.15, { size: 0.9 }); void c.play('whistle'); audio.sfx('whistle'); await ctx.wait(0.5); for (const id of ['she', 'he', 'kidA', 'big', 'boy'] as const) void m.cast[id].play('jump'); audio.sfx('boing', { gain: 0.4 }); await ctx.wait(1.0); this.goods.free(w); void c.play('yoshi'); await m.say('chika', 'ヨシ！！', { hold: 0.7 }); await ctx.cam.play('walk', 1.3);
  }
  private async forTaro(t: Gift): Promise<void> {
    const m = this.m, { ctx } = m, d = m.cast.taro, p = d.pos, f: V3 = [p.x + Math.sin(d.yaw) * 0.6, p.y + 0.02, p.z + Math.cos(d.yaw) * 0.6]; d.nav = null; const w = await this.open(t, f); audio.sfx('bark'); void d.play('jump'); void m.voice('taro').say({ text: 'ワン！', romaji: 'wan!', words: [] }, { now: true, hold: 0.6 }); await ctx.wait(0.7);
    const a = [p.x, p.z] as const; void m.her.play('nod'); audio.sfx('whoosh', { gain: 0.5 }); const far: V3 = [a[0] + 2.6, land(a[0] + 2.6, a[1] + 1.8), a[1] + 1.8]; void w.hop(far, 0.8, 1.4); await ctx.wait(0.15); await d.walkTo([far[0] - 0.35, far[1], far[2] - 0.25], { free: true, speed: 4.6 }); audio.sfx('bark', { pitch: 2 }); void w.hop([a[0] + Math.sin(d.yaw) * 0.55, land(...a), a[1] + 0.45], 0.9, 0.25); await d.walkTo([a[0], land(...a), a[1]], { free: true, speed: 4.0, face: 0 }); void d.play('jump'); this.ball = w;
  }
  private async forFox(t: Gift): Promise<void> { // a tiny red scarf, just like hers. It walks past twice, then puts it on when nobody looks
    const m = this.m, { ctx } = m, f = m.g.fox, at: V3 = [f.at.x + 0.1, f.at.y + 0.02, f.at.z + 0.45]; void ctx.cam.play({ look: [f.at.x, 0.7, f.at.z], frame: [5.6, 3.15], yaw: 0, pitch: 8, follow: 0 }, 1.0); f.look(at); const w = await this.open(t, at); await ctx.wait(0.3); void f.do('sniff'); await ctx.wait(1.1); f.settle('innocent'); await ctx.wait(1.0);
    const x = at[0], z = at[2], side = async (dx: number): Promise<void> => { f.settle('stand'); await f.body.walkTo([x + dx, at[1], z - 0.42], { free: true, speed: 0.9 }); }; await side(0.9); await ctx.wait(0.25); f.settle('proud'); await ctx.wait(0.5); await side(-0.6); await ctx.wait(0.3); m.her.lookAt([x + 5, 1, z] as never); await ctx.wait(0.35); audio.sfx('foxhop'); void f.do('leap'); await ctx.wait(0.25); w.size = 1.0; this.scarf = w; f.settle('proud'); audio.cue('tegami'); await ctx.wait(1.6); m.her.lookAt(null);
    // enough emotion for one evening: into her bag, to sleep
    await f.body.walkTo([m.her.pos.x + 0.35, m.her.pos.y, m.her.pos.z + 0.1], { free: true, speed: 1.8 }); void f.do('leap'); audio.sfx('foxhop'); await ctx.wait(0.35); w.hide(); f.bag(); audio.sfx('snore', { gain: 0.25, pitch: 7 }); await ctx.cam.play('walk', 1.3);
  }

  // ───────────────────────────────────────── the smallest lamp

  /** Clicked with empty hands. */
  private async noel(): Promise<void> {
    const m = this.m, { ctx } = m, n = m.cast.noel; if (!this.here) { await n.play('puff'); void m.say('noel', 'ダメ…', { act: 'sigh', hold: 0.8 }); await ctx.wait(1.1); return; }
    if (!m.is('noel.tag')) { await this.turn(); return; } n.settle('droop'); void m.say('noel', 'ノエル…', { hold: 0.8 }); m.g.saw('ノエル', 'noeltag'); await ctx.wait(0.8);
  }
  private async turn(): Promise<void> {
    const m = this.m, { ctx } = m, n = m.cast.noel; m.mark('noel.tag');
    await ctx.cutscene(async () => { void ctx.cam.play({ look: [n.pos.x, 0.56, n.pos.z + 0.3], frame: [2.9, 1.63], yaw: 0, pitch: 6, follow: 0, fov: 30 }, 1.6); if (Math.abs(m.her.pos.x - n.pos.x) < 0.75 && m.her.pos.z > n.pos.z) await m.her.walkTo([n.pos.x - 0.92, 0, n.pos.z + 0.42], { near: 0.05, face: n as never }); await n.turnTo(-0.15); n.settle('stand'); this.tag(); await ctx.wait(0.5); audio.sfx('snowfall', { gain: 0.5 }); void m.g.tell('s34.noel'); m.g.saw('ノエル', 'noeltag'); for (const [i, c] of [...'ノエル'].entries()) audio.beat(c, 0.7, 0, 0.3 + i * 0.2); await ctx.wait(1.6); void n.play('huh'); await ctx.wait(1.4); await ctx.cam.play('walk', 1.6); });
  }
  private tag(): void { const n = this.m.cast.noel, a = n.yaw, z = 0.205 * n.scale + 0.02, y = 0.40 * n.scale; const x = n.pos.x + Math.sin(a) * z, Z = n.pos.z + Math.cos(a) * z, Y = n.pos.y + y; this.noelTag.visible = true; this.noelTag.position.set(x, Y, Z); this.noelTag.rotation.set(-0.1, a, 0); for (let i = 0; i < 3; i++) { const d = (i - 1) * 0.088; this.tags.place(this.noelText + i, [x + Math.cos(a) * d + Math.sin(a) * 0.012, Y, Z - Math.sin(a) * d + Math.cos(a) * 0.012], [0, Math.sin(a / 2), 0, Math.cos(a / 2)], 0.092); this.tags.setOpacity(this.noelText + i, 1); } }
  private untag(): void { this.noelTag.visible = false; for (let i = 0; i < 3; i++) this.tags.setOpacity(this.noelText + i, 0); }
  private async forNoel(t: Gift): Promise<void> {
    const m = this.m, { ctx } = m, n = m.cast.noel, c = m.chika; if (!m.is('noel.tag')) await this.turn();
    void ctx.cam.play({ look: [n.pos.x, 0.60, n.pos.z + 0.3], frame: [3.3, 1.86], yaw: 0, pitch: 6, follow: 0, fov: 30 }, 1.6); await m.her.walkTo([n.pos.x - 0.92, 0, n.pos.z + 0.42], { near: 0.05, face: n as never }); void n.turnTo(-0.5); await ctx.wait(0.25); this.release(t); const f: V3 = [n.pos.x + Math.sin(n.yaw) * 0.42, n.pos.y + 0.05, n.pos.z + Math.cos(n.yaw) * 0.42]; n.settle('hold'); const w = await this.open(t, f); w.size = 0.8; w.touch(); this.wick = w; void n.play('surprise'); await ctx.wait(1.1);
    // Chika stands to attention, for somebody half her size
    void c.walkTo([n.pos.x + 0.98, 0, n.pos.z + 0.35], { speed: 3 }); await w.hop([n.pos.x, n.pos.y + 0.53 * n.scale + 0.12, n.pos.z], 0.5, 0.2, { size: 0.42 }); w.hide(); await ctx.wait(0.5); void c.turnTo(n); c.settle('salute'); await m.say('chika', 'ノエル、ヨシ！', { hold: 0.9 });
    n.settle('stand'); audio.hush(0.35, 0.5); void n.play('puff'); await ctx.wait(1.25); audio.sfx('light', { gain: 0.7, pitch: 7 }); for (const k of [0.25, 0.08, 0.5, 0.3, 0.8]) { n.flame = k; await ctx.wait(0.11); } audio.hush(1, 1.4);
    m.lamp(C.litNoel, true, [n.pos.x, 0.4, n.pos.z]); void m.give('ノエル', [n.pos.x, 0.4, n.pos.z], { seconds: 1.6, reach: 3 }); void ctx.tween(1.2, (k) => { n.flame = 0.8 + 0.2 * k; }); void n.play('jump'); c.settle('stand'); await ctx.wait(0.9); for (const id of ['kidA', 'kidB', 'kidC', 'she', 'girl', 'chika'] as const) void m.cast[id].play('clap'); audio.sfx('clap', { gain: 0.6 }); void m.say('noel', 'ノエル！', { act: 'laugh', hold: 0.9 }); this.untag(); await ctx.wait(1.6); await ctx.cam.play('walk', 1.6);
  }

  // ───────────────────────────────────────── not mine

  private async wrong(id: FolkId | 'tegami', t: Gift): Promise<void> {
    const m = this.m, { ctx } = m;
    if (id === 'tegami') { void m.g.fox.do('sniff'); await ctx.wait(1.0); m.g.fox.settle('innocent'); await ctx.wait(0.8); return; }
    if (id === 'taro' && this.runs++ < 2) { // runs two rounds with it and brings it back
      const d = m.cast.taro, x = d.pos.x, z = d.pos.z; m.drop(); audio.sfx('bark'); d.nav = null; const off = ctx.onUpdate(() => { const h = this.v.set(d.pos.x + Math.sin(d.yaw) * 0.52, d.pos.y + 0.22, d.pos.z + Math.cos(d.yaw) * 0.52); t.item.pos.copy(h); t.item.touch(); t.pos.copy(h); this.write(t, h.x, h.y + 0.12, h.z + 0.28); });
      const hx = m.her.pos.x, hz = m.her.pos.z, n = 14; for (let i = 0; i <= n; i++) { const a = (i / 7) * Math.PI * 2 + Math.atan2(x - hx, z - hz); await d.walkTo([hx + Math.sin(a) * 1.25, land(hx, hz), hz + Math.cos(a) * 1.25], { free: true, speed: 5.2 }); } off(); audio.sfx('bark', { pitch: 3 }); await d.walkTo([x, land(x, z), z], { free: true, speed: 3, face: m.her as never }); await this.take(t); return;
    }
    const w = m.cast[id]; w.lookAt(m.her); void w.play('look'); for (const [i, c] of [...t.d.tag].entries()) audio.beat(c, 0.5, 0, i * 0.15); await ctx.wait(0.4); if (id !== 'snowman') void m.say(id, `${t.d.tag}…`, { act: 'shake', romaji: t.d.says, hold: 0.7 }); await ctx.wait(1.2);
    const to = t.d.who === 'noel' ? null : this.to(t.d.who); if (to) { await w.turnTo([to[0], to[2]] as never); void w.play('point'); await ctx.wait(1.2); if (w.nav || id !== 'moka') void w.turnTo(HOME[id].yaw); } else { void w.play('huh'); if (id === 'chika') void m.say('chika', 'ノエル？', { hold: 0.7 }); for (const o of ['she', 'he', 'boy'] as const) void m.cast[o].play('shake'); await ctx.wait(1.2); }
  }

  restore(): void {
    const m = this.m; if (m.is('noel.tag') && !m.is('gift.noel')) { m.cast.noel.yaw = 0.2; m.cast.noel.settle('stand'); this.tag(); }
    if (m.is('gift.noel')) { m.cast.noel.yaw = 0.1; m.cast.noel.settle('stand'); m.cast.noel.flame = 1; m.ctx.reveal.set(C.noel, 1); m.lamp(C.litNoel, true); } else m.cast.noel.flame = 0;
    if (m.is('gift.taro')) { const p = m.cast.taro.pos; this.ball = this.goods.add('ball', [p.x - 0.5, p.y, p.z + 0.4], { size: 1.35 }); }
    if (m.is('gift.tegami')) { this.scarf = this.goods.add('scarflet', [0, 0, 0], { size: 1, hidden: true }); if (!m.is('bag')) m.g.fox.bag(); else this.scarf.show(); }
    if (!this.here) return; for (const t of this.gifts) if (!m.is(`gift.${t.d.who}`)) { t.item.show(); this.show(t); }
  }
  /** The fox is out of the bag again: it keeps the scarf on. */
  foxOut(): void { this.scarf?.show(); }
}
