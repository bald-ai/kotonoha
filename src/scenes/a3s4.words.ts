/**
 * III-4, string 2: words for sale (docs/acts/act3.md §6.4). ▢売 and four stones. 言, the old man's own breath, makes 読: read. The brazier
 * flares, and forty blank slips on their strings bloom brown from the bottom up. Then two lamp children, and a slip for her.
 */
import { InstancedMesh, Vector3 } from 'three';
import type { Shot } from '../core/camera';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { fxMaterial, U } from '../core/materials';
import { fx } from '../fx';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { Geo, rng, type V2, type V3 } from '../kit/geo';
import { C, P } from './a3s4.plan';
import { G } from './a3s4.lamps';
import type { Goods, Item } from './a3s4.goods';
import type { Market } from './a3s4.market';
import { land, onWords, WORDSTALL } from './a3s4.town';
import { HOME, on } from './a3s4.cast';
import { Mesh } from 'three';

const STONES = ['木', '水', '火', '言'] as const;
type Half = (typeof STONES)[number];
const gold: V3 = [0.95, 0.78, 0.40], BROWN: V3 = [0.36, 0.17, 0.06];
/** What people wrote on the slips. All of them words she can read by now, or nearly. */
const WRITTEN = ['ベル', 'スター', 'ケーキ', 'スキー', 'ココア', 'トマト', 'ドア', 'クマ', 'リス', 'ツリー', 'アイス', 'ライト', 'モカ', 'スープ', 'キス', 'カメ', 'ヤマ', 'ツキ', 'カワ', 'パン', 'ノエル', 'ブーツ', 'リボン', 'ハート'];

export class Words {
  private stones: { half: Half; item: Item; home: V3; glyph: number }[] = [];
  private glyphs!: InkGlyphs; private slips!: InstancedMesh; private written!: InkGlyphs; readonly slipAt: { p: V3; first: number; n: number; word: string }[] = [];
  private flame!: Mesh; private readonly fu = { uFire: { value: new Float32Array([0, 0]) } };
  private breath!: Mesh; private readonly bu = { uSay: { value: 0.7 } };
  private busy = false; private given: Item | null = null;
  constructor(readonly m: Market, readonly goods: Goods) {}
  get done(): boolean { return this.m.is('words'); }
  private yaw = P.wordsYaw;

  build(): void {
    const { ctx, g } = this.m, m = this.m, [fx, fy, fz] = WORDSTALL.frame, h = WORDSTALL.half, rot = quat(this.yaw);
    this.glyphs = m.ink;
    // 売 has been there all evening. Its left half is a hole
    g.sign({ id: 'frame', where: 'frame', text: '売', at: onWords([fx + h / 2 + 0.012, fy, fz + 0.105]), size: 0.56, yaw: this.yaw, style: 'paint', notice: 7 });
    STONES.forEach((half, i) => {
      const home = onWords([WORDSTALL.trayX[i], 1.30, WORDSTALL.tray[2] + 0.04]), item = this.goods.add('stone', home, { size: 0.86, yaw: this.yaw, lean: 0.35, word: 63 });
      item.pos.y += 0.22; item.touch();
      const glyph = this.glyphs.add(half, { position: home, rotation: rot, size: 0.34, style: 'paint', color: gold }); this.stones.push({ half, item, home: [item.pos.x, item.pos.y, item.pos.z], glyph }); this.put(i);
      ctx.interact({ id: `stone:${half}`, at: { pos: item.pos }, lift: -0.22, r: 0.24, stand: this.stand, sign: half, when: () => m.is('arch') && !m.is('read') && !this.busy, use: () => this.lay(i) });
    });
    g.names({ 'goal.3-4.d': onWords([fx - h / 2, fy, fz + 0.1]) }); // "Half of the big sign is missing": the hole in it, not the old man's mouth
    ctx.interact({ id: 'frame', at: onWords([fx - h / 2, fy, fz + 0.1]), r: 0.4, stand: this.stand, sign: '売', priority: -0.1, when: () => m.is('arch') && !m.is('read') && !this.busy, use: async () => { audio.sfx('hover'); void m.cast.seller.play('huh'); await ctx.wait(0.6); } });
    ctx.interact({ id: 'seller', at: onWords([WORDSTALL.keeper[0], 1.6, 0.2]), r: 0.55, stand: this.stand, when: () => m.is('arch') && !this.busy, use: () => this.offer() });
    const q = (x: number, z: number): V2 => { const p = onWords([x, 0, z]); return [p[0], p[2]]; };
    ctx.zone([q(-1.9, 1.25), q(1.9, 1.25), q(1.9, 2.3), q(-1.9, 2.3)], { enter: () => { if (!m.is('arch')) return; m.picture = this.view; if (!ctx.app.input.locked) void ctx.cam.play(this.view, 1.5); g.saw('言', 'tray'); g.saw('売', 'counter'); }, leave: () => { m.picture = null; if (m.is('arch') && !ctx.app.input.locked) void ctx.cam.play(m.view, 1.5); } });

    // ── forty blank slips on three strings under the roof, and between the stall and the fire
    const r = rng(31), slip = new Geo(130); slip.sheet(2, 6, (u, v) => [(u - 0.5), -v, Math.sin(v * 3) * 0.02], { color: '#f6eeda', kind: 'paper', double: true, line: 'thin', sway: 0 }).swayUp(0); { const part = slip.all(); const b = part.bounds(); void b; for (let v = 0; v < slip.nv; v++) slip.aux[v * 4 + 1] = Math.round(-slip.pos[v * 3 + 1] * 40); }
    const L: { at: V3; yaw: number; scale: V3; word: number }[] = [], lines: V3[][] = [];
    const string = (a: V3, b: V3, n: number, sag: number): void => { const l: V3[] = []; for (let i = 0; i <= 12; i++) { const k = i / 12; l.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k]); } lines.push(l); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, w = WRITTEN[this.slipAt.length % WRITTEN.length], c = [...w].length, p: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag - 0.02, a[2] + (b[2] - a[2]) * k]; const len = 0.13 + c * 0.125; this.slipAt.push({ p, first: 0, n: c, word: w }); L.push({ at: p, yaw: this.yaw + r.range(-0.12, 0.12), scale: [0.17, len, 1], word: C.words }); } };
    string(onWords([0.62, 3.0, 1.05]), onWords([1.82, 3.0, 1.05]), 5, 0.05); string(onWords([-1.75, 2.75, -0.45]), onWords([1.75, 2.75, -0.45]), 11, 0.08); string(onWords([1.95, 3.15, 0.95]), onWords([3.95, 2.72, 1.3]), 8, 0.22);
    const post = on(P.fire[0] - 1.35, P.fire[2] - 1.15); string(onWords([-1.95, 3.15, 0.95]), [post[0], 2.62, post[2]], 16, 0.34);
    this.slips = ctx.instances(slip, L, { shadow: false }); this.written = ink.signs(ctx, 130); this.written.mesh.visible = false;
    this.slipAt.forEach((s, i) => { s.first = this.written.count; const cs = [...s.word], a = L[i].yaw, len = L[i].scale[1]; cs.forEach((c, k) => { const up = c === 'ー'; this.written.add(c, { position: [s.p[0] + Math.sin(a) * 0.014, s.p[1] - len * ((k + 0.62) / (cs.length + 0.25)), s.p[2] + Math.cos(a) * 0.014], rotation: up ? quatUp(a) : quat(a), size: 0.118, style: 'ink', color: BROWN, opacity: 0, wet: 0 }); }); });
    const s = m.small; s.paint({ word: C.words }); for (const l of lines) s.tube(l, 0.009, { sides: 3, color: '#3d3f4a', line: 'thin' }); s.rod([post[0], land(post[0], post[2]), post[2]], [post[0], 2.78, post[2]], 0.045, { color: '#7a4a3c', kind: 'wood' }); { const q = onWords([3.95, 0, 1.3]); s.rod([q[0], land(q[0], q[2]), q[2]], [q[0], 2.86, q[2]], 0.045, { color: '#7a4a3c', kind: 'wood' }); }

    // 読 has been hanging here all evening, small, in two places: on a plaque at the first post, and on a paper at the counter
    s.box(0.34, 0.34, 0.04, { color: '#e9dcc0', kind: 'wood', bevel: 0.012, word: C.words }).rotY(this.yaw).move(post[0], 1.52, post[2] + 0.07); g.sign({ id: 'yomu.post', text: '読', at: [post[0] - Math.sin(this.yaw) * -0.026, 1.69, post[2] + 0.07 + 0.028], size: 0.27, yaw: this.yaw, style: 'ink', notice: 6 });
    { const q = onWords([1.28, 0.42, 0.875]); s.box(0.30, 0.38, 0.012, { color: '#f6eeda', kind: 'paper', word: C.words, line: 'thin' }).rotY(this.yaw).move(q[0], q[1], q[2]); g.sign({ id: 'yomu.paper', text: '読', at: onWords([1.28, 0.61, 0.888]), size: 0.25, yaw: this.yaw, style: 'ink', notice: 6 }); }

    // ── fire in the iron basket, and his breath in the cold
    const fq = new Geo(1); fq.quad([-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0]);
    this.flame = new Mesh(fq.bake(), ctx.own(fxMaterial(FIRE_VERT, FIRE_FRAG, { ...this.fu, uTime: U.uTime, uAt: { value: new Vector3(P.fire[0], land(P.fire[0], P.fire[2]) + 0.72, P.fire[2]) }, uNight: U.uNight, ...ctx.app.pipe.fxUniforms }))); this.flame.frustumCulled = false; ctx.mesh(this.flame, 'fx');
    const mouth = onWords([WORDSTALL.keeper[0] - 0.05, 0.1 + 1.42 * 0.72, 0.42]);
    this.breath = new Mesh(new Geo(1).quad([-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0]).g.bake(), ctx.own(fxMaterial(BREATH_VERT, BREATH_FRAG, { ...this.bu, uTime: U.uTime, uAt: { value: new Vector3(mouth[0], mouth[1] + 0.42, mouth[2] + 0.1) }, uNight: U.uNight, ...ctx.app.pipe.fxUniforms }))); this.breath.frustumCulled = false; ctx.mesh(this.breath, 'fx');
    ctx.light([P.fire[0], 1.15, P.fire[2] + 0.1], { r: 1.7, color: '#ff9a45', word: C.litFire }); for (const x of [-1.0, 1.1]) ctx.light(onWords([x, 2.0, 0.9]), { r: 1.2, color: '#ffb060', word: C.litWords });
    this.fu.uFire.value[0] = 0.35;

    g.hint({ id: 'words', about: { verb: 'join', needs: '売 on every counter means for sale; his breath stands over his mouth like 言', kanji: '言 and 売 make 読, to read', funny: 'he sells you a match, very close to his paper' }, open: () => m.is('arch') && !this.done, look: () => (m.is('read') ? { at: [P.fire[0], 1, P.fire[2]], thing: 'fire in the basket' } : { at: { pos: m.cast.seller.pos, lift: 1.3 }, thing: 'old man’s mouth' }),
      think: () => { if (m.is('read')) return null; void ctx.tween(4, (k) => { this.bu.uSay.value = 0.7 + Math.sin(k * Math.PI) * 1.2; }); return { a: { pos: m.cast.seller.pos, lift: 1.3 }, aName: 'old man’s breath', b: onWords([fx - h / 2, fy, fz]), bName: 'empty half of the frame' }; }, show: async () => { if (!m.is('read')) { await m.goTo(this.stand); await this.lay(3); return; } await m.goTo([P.fire[0] + 0.95, P.fire[2] + 0.8]); if (m.is('kids')) await this.lucky(); else await this.help(); } });
    ctx.interact({ id: 'brazier', at: [P.fire[0], 0.95, P.fire[2]], r: 0.6, stand: [P.fire[0] + 0.95, P.fire[2] + 0.8], when: () => m.is('read') && !this.done && !this.busy, use: () => { void (m.is('kids') ? this.lucky() : this.help()); } }); // (not waited for: over the fire she works with her own hand)
    ctx.interact({ id: 'girl:paper', at: { pos: m.cast.girl.pos }, lift: 0.9, r: 0.5, near: 0.9, priority: 0.1, when: () => m.is('read') && !m.is('kids') && this.blank && !this.busy, use: () => { void this.help(); } });
  }
  private get stand(): V2 { const p = onWords([-0.4, 0, 1.75]); return [p[0], p[2]]; }
  /** At his counter: the board with the half sign; as soon as the fire can be used, fire and child beside it. */
  private get view(): string { return this.m.is('read') && !this.done ? 'fire' : 'words'; }
  private put(i: number): void { const s = this.stones[i], a = s.item.yaw, l = s.item.lean, k = s.item.size, d = 0.075; this.glyphs.place(s.glyph, [s.item.pos.x + Math.sin(a) * d * Math.cos(l), s.item.pos.y - 0.0 + d * Math.sin(l) * 0.3, s.item.pos.z + Math.cos(a) * d * Math.cos(l)], quatYX(a, -l), 0.40 * k); }
  private follow(i: number): void { this.put(i); }

  /** A stone hops into the empty half of the frame. */
  private async lay(i: number): Promise<void> {
    const m = this.m, { ctx } = m, s = this.stones[i]; m.g.saw(s.half, 'halves'); const [fx, fy, fz] = WORDSTALL.frame, h = WORDSTALL.half, to = onWords([fx - h / 2 - 0.012, fy + 0.0, fz + 0.10]); this.busy = true;
    await m.film(async (free) => {
      if (ctx.cam.shot !== undefined) void ctx.cam.play('words', 0.8); void m.her.play('reach'); audio.sfx('hang', { pitch: -4 });
      const off = ctx.onUpdate(() => this.follow(i)); await s.item.hop(to, 0.5, 0.45, { size: 1.12, lean: 0 }); this.follow(i); audio.sfx('thud', { gain: 0.5 }); await ctx.wait(0.2);
      if (s.half === '言') { off(); await this.read(i, free); return; }
      audio.sfx('no', { pan: 0.4 }); await this.sell(s.half); free();
      await s.item.hop(s.home, 0.6, 0.45, { size: 0.86, lean: 0.35 }); this.follow(i); off();
    });
    this.busy = false; m.g.progress();
  }
  /** No character. But the stall obeys the sign that says "for sale". */
  private async sell(h: Half): Promise<void> {
    const m = this.m, { ctx } = m, s = m.cast.seller, p = onWords([WORDSTALL.keeper[0] - 0.35, 1.32, 0.95]);
    s.settle('offer'); void m.say('seller', 'ドウゾ！', { hold: 0.8 });
    if (h === '火') { // a match. Among forty slips of paper
      audio.sfx('fire', { gain: 0.5 }); const f = this.fu.uFire.value; f[1] = 0; void ctx.tween(2.0, (k) => { f[1] = Math.sin(k * Math.PI); }); await ctx.wait(0.5); void s.play('panic'); void m.g.fox.do('back' as never); void m.say('seller', 'ダメ！', { hold: 0.6 }); await ctx.wait(1.3); audio.sfx('snuff');
    } else if (h === '水') { const w = this.goods.add('cocoa', p, { size: 0.5, yaw: this.yaw }); audio.sfx('plip'); void s.play('nod'); await ctx.wait(1.0); audio.sfx('splash', { gain: 0.5 }); void s.play('panic'); await ctx.wait(0.9); this.goods.free(w); } else { audio.sfx('knock'); void s.play('nod'); await ctx.wait(1.6); }
    s.settle('write');
  }
  private async offer(): Promise<void> { const m = this.m, s = m.cast.seller; if (m.is('read')) { void m.say('seller', 'ドウゾ！', { act: 'bow' }); return; } s.settle('talk'); audio.sfx('say', { who: 'lantern', pitch: -3 }); await m.ctx.tween(2.2, (k) => { this.bu.uSay.value = 0.7 + Math.sin(k * Math.PI) * 0.9; }); s.settle('write'); }

  /** 言 + 売 = 読. */
  private async read(i: number, free: () => void): Promise<void> {
    const m = this.m, { ctx } = m, [fx, fy, fz] = WORDSTALL.frame, s = m.cast.seller;
    m.mark('read');
    const at = onWords([fx, fy, fz + 0.16]); this.glyphs.setOpacity(this.stones[i].glyph, 0); (m.g.signs.entry('sign:frame') as { opacity(k: number): void } | null)?.opacity(0);
    const shown = await ink.fuse(ctx, { parts: ['言', '売'], result: '読', place: { position: at, rotation: quat(this.yaw), size: 0.92, style: 'paint', color: gold }, seats: [{ x: 0.10, y: 0.5, size: 0.62 }, { x: 0.90, y: 0.5, size: 0.62 }] }); this.shown = shown;
    audio.yes(1, 1); m.g.confirm(['言', '売', '読'], 'frame', { at: [at[0], at[1] + 0.5, at[2]] }); void s.play('surprise');
    void m.say('seller', 'ドウゾ！ ドウゾ！', { act: 'clap', hold: 0.8 }); audio.loop('crowd', 0.35); const all = this.bloom(); if (m.picture) m.picture = 'fire'; await ctx.wait(1.0); free(); void m.stay(3.6); await all;
    if (!ctx.gone) void this.children();
  }
  private shown: { remove(): void } | null = null;
  /** The fire flares up, and brown signs come out of blank paper, from the lower edge upwards. */
  private async bloom(live = true): Promise<void> {
    const m = this.m, { ctx } = m, f = this.fu.uFire.value; this.written.mesh.visible = true; if (!live) { f[0] = 0.75; for (const s of this.slipAt) for (let k = 0; k < s.n; k++) this.written.setOpacity(s.first + k, 1); return; }
    void ctx.cam.play('fire', 1.4); audio.sfx('fire'); audio.loop('fire', 0.6); m.lamp(C.litFire, true, [P.fire[0], 1, P.fire[2]]); void ctx.tween(1.2, (k) => { f[0] = 0.35 + 1.1 * k; }).then(() => ctx.tween(2.5, (k) => { f[0] = 1.45 - 0.70 * k; }));
    void m.give('読', [P.fire[0], 0.8, P.fire[2]], { seconds: 3.4, reach: 9 }); // (the sign is understood here: its colour is the bloom)
    void m.flood(C.seller, [P.fire[0], 0.8, P.fire[2]], { seconds: 3.4, reach: 9 }); audio.sfx('scorch');
    await ctx.wait(0.3); m.lamp(C.litWords, true, onWords([0, 2, 0.8]));
    await ctx.tween(2.5, (t) => { this.slipAt.forEach((s, i) => { const near = Math.hypot(s.p[0] - P.fire[0], s.p[2] - P.fire[2]) / 6; for (let k = 0; k < s.n; k++) { const d = near * 0.5 + (1 - k / s.n) * 0.16 + (i % 5) * 0.02; this.written.setOpacity(s.first + k, Math.max(0, Math.min(1, (t - d) / 0.26))); } }); }, ease.linear);
    for (let i = 0; i < 5; i++) audio.beat([...this.slipAt[i * 7].word][0], 0.4, 0.4, i * 0.12);
  }

  /** The boy has bought one for the girl, and it is blank. She takes it to the fire and holds it up: she is too small to reach over it. */
  private blank = false;
  private async children(live = true): Promise<void> {
    const m = this.m, { ctx } = m, g = m.cast.girl, b = m.cast.boy, over = (): boolean => ctx.gone || this.done || this.busy, near = on(5.15, 0.40), his = on(4.55, -1.0); g.nav = b.nav = null;
    if (!live) { g.place(near, 0.2); this.sheetUp(); b.place(his, 0.8); b.settle('shy'); return; }
    b.settle('offer'); void b.turnTo(-1.4); await g.turnTo(1.35); const s = this.goods.add('envelope', [b.pos.x - 0.3, 0.86, b.pos.z + 0.12], { size: 0.9 }); await ctx.wait(0.25); if (!over()) await s.hop([g.pos.x + 0.25, 1.0, g.pos.z + 0.1], 0.45, 0.15); this.goods.free(s); b.settle('shy'); if (over()) return;
    void g.play('huh'); this.sheetUp(); void ctx.wait(0.7).then(() => { if (!over()) void b.walkTo(his, { free: true, speed: 1.2, face: 0.8 }); }); await g.walkTo(near, { free: true, speed: 1.9, face: 0.2 }); if (over()) return;
    g.lookAt([P.fire[0], 1.2, P.fire[2]]); void g.play('surprise'); this.asksFor(); await ctx.wait(1.6); if (!over()) g.lookAt(m.her);
  }
  /** Over her head, large and white, and the fire shines into it from the side. The same sheet that is held over the fire afterwards. */
  private sheetUp(): void { const p = this.m.close.paper; p.dress({ kind: 'slip', signs: [], h: 0.66, aspect: 0.62 }); p.mesh.rotation.set(-0.10, 0.10, 0); this.m.cast.girl.settle('hold'); this.carry(); p.mesh.visible = this.blank = true; }
  private carry(): void { const p = this.m.close.paper, g = this.m.cast.girl; p.mesh.position.set(g.pos.x + Math.sin(g.yaw) * 0.10, g.pos.y + 1.29 + 0.025 * Math.sin(this.clock * 2.6), g.pos.z + Math.cos(g.yaw) * 0.16); p.heat(1.0, 0.72, 0.62 + 0.08 * Math.sin(this.clock * 6.3)); }
  /** The strip says it once, and a finger shows the fire. */
  private asksFor(): void { this.m.g.show('paper', { how: 'press', to: 'brazier', until: () => this.done, after: 0.4 }); }
  /** Her deed: the child's paper over the fire. She moves the warmth herself, two signs come out, and somebody reads them from the wrong side: スキ, キス. */
  private async help(): Promise<void> {
    const m = this.m, { ctx } = m, s = this.sheet, g = m.cast.girl, b = m.cast.boy, paper = m.close.paper; if (this.busy || this.done || !s) return; this.busy = true; if (m.hand) this.emptyHands?.();
    await m.film(async () => { // it goes over the flames, and the picture goes with it
      void m.her.play('reach'); g.settle('stand'); if (this.blank) { this.blank = false; const q = paper.mesh.position, a = q.clone(); await ctx.tween(0.45, (k) => { q.set(a.x + (P.fire[0] - a.x) * k, a.y + 0.45 * k + 0.25 * Math.sin(k * Math.PI), a.z + (P.fire[2] + 0.25 - a.z) * k); paper.heat(1 - 0.5 * k, 0.72 + 0.25 * k, 0.42 + 0.4 * k); }); } await s.open('スキ');
    });
    await s.rub('スキ'); m.mark('kids'); m.mark('words');
    await m.film(async (free) => {
      audio.beat('ス'); audio.beat('キ', 1, 0, 0.3); await ctx.wait(0.75); const X = 3.35, Z = -0.75; // in the open snow between the tree and the fire
      await s.back({ look: [X + 0.42, 0.92, Z], yaw: 0, pitch: 4.5, frame: [3.7, 2.08], fov: 24, follow: 0 }, () => {
        m.her.place(on(5.95, 0.8), -1.3); g.stop(); b.stop(); g.place(on(X, Z), 0); g.lookAt(null); g.settle('hold'); b.place(on(X + 1.5, Z - 0.45), -1.2); b.settle('shy');
        const top = 0.55 * 0.92 + 0.4 * 0.92; paper.dress({ kind: 'slip', signs: [{ char: 'ス' }, { char: 'キ' }], h: 0.66, aspect: 0.54 }); paper.done[0] = paper.done[1] = 1; paper.mesh.position.set(g.pos.x, land(g.pos.x, g.pos.z) + top + 0.40, g.pos.z + 0.16); paper.mesh.rotation.set(-0.12, 0, 0.02); paper.mesh.visible = true; paper.heat(0.5, 0.86, 0.5);
      });
      m.g.saw('スキ', 'slip'); audio.beat('ス', 0.8); audio.beat('キ', 0.8, 0, 0.3); void g.play('surprise'); g.flame = 1.5; g.settle('shy'); await ctx.wait(0.75);
      // he stands behind the paper. Her light comes through it: he reads it the other way round
      await b.walkTo(on(X + 0.42, Z - 0.62), { free: true, speed: 2.2, face: -0.35 }); b.settle('peer'); await ctx.wait(0.45); audio.beat('キ'); audio.beat('ス', 1, 0, 0.3); void m.say('boy', 'キス？', { act: 'huh', hold: 1.2 }); await ctx.wait(1.35);
      b.flame = 1.9; b.gape = 1; await ctx.wait(0.4); audio.sfx('boing'); void b.play('fall').then(() => { b.settle('lie'); }); await ctx.wait(0.85); audio.sfx('pof'); void g.play('laugh'); await ctx.wait(0.8); this.busy = false; free();
      audio.cue('secret'); void m.her.play('delight'); if (!ctx.named('読')) void m.give('読', [P.fire[0], 1, P.fire[2]], { seconds: 2.0, reach: 6 }); m.L.set(G.words, 1); await m.stay(1.0); this.strung?.(2);
      await ctx.wait(1.2); paper.mesh.visible = false; g.settle('shy'); g.flame = 1; b.flame = 1.2; b.gape = 0; await ctx.wait(2); b.settle('shy');
    });
    this.busy = false; m.g.progress();
  }
  /** She puts down whatever else she carries. */ emptyHands: (() => void) | null = null;
  /** The close-up over the fire (a3s4.name.ts): open = the picture goes there, rub = it is hers, back = to the square again. */
  sheet: { open(word: string): Promise<void>; rub(word: string): Promise<void>; back(shot: string | Partial<Shot>, mid?: () => void): Promise<void> } | null = null;
  /** A climb from before stage 6: the old man has given her a slip of her own, and she still holds it. */
  private hold(): void { const g = this.given; if (g) this.m.carry({ kind: 'paper', id: 'slip', up: 0.92, ahead: 0.3, follow: (x, y, z) => { const k = this.pull, t = this.clock; g.pos.set(x + Math.sin(t * 41) * 0.012 * k, y + Math.sin(t * 33 + 1) * 0.010 * k, z); g.yaw = Math.sin(t * 37) * 0.16 * k; g.lean = -0.25 * k; g.touch(); } }); }
  /** Her own slip over the fire: a small rehearsal. She moves the paper's warm spot herself. */
  private async lucky(): Promise<void> {
    const m = this.m, { ctx } = m, s = this.sheet; if (this.done || !s) return; this.busy = true; m.drop(); if (this.given) { this.goods.free(this.given); this.given = null; }
    await m.film(() => s.open('ラッキー')); await s.rub('ラッキー'); m.mark('words');
    await m.film(async (free) => { await ctx.wait(1.2); await s.back('walk'); free(); }); audio.cue('secret'); void m.her.play('delight'); this.busy = false; if (!ctx.named('読')) void m.give('読', [P.fire[0], 1, P.fire[2]], { seconds: 2.0, reach: 6 }); m.L.set(G.words, 1); this.strung?.(2);
  }
  strung: ((n: 0 | 1 | 2) => void) | null = null;

  restore(): void {
    const m = this.m; if (m.is('read')) { this.glyphs.setOpacity(this.stones[3].glyph, 0); const [fx, fy, fz] = WORDSTALL.frame; this.stones[3].item.pos.set(...onWords([fx - 0.32, fy, fz + 0.10])); this.stones[3].item.size = 1.12; this.stones[3].item.lean = 0; this.stones[3].item.touch(); (m.g.signs.entry('sign:frame') as { opacity(k: number): void } | null)?.opacity(0); this.glyphs.add('読', { position: onWords([fx, fy, fz + 0.16]), rotation: quat(this.yaw), size: 0.92, style: 'paint', color: gold }); void this.bloom(false); m.ctx.reveal.set(C.words, 1); m.ctx.reveal.set(C.seller, 1); m.lamp(C.litFire, true); m.lamp(C.litWords, true); audio.loop('fire', 0.5); }
    if (m.is('read') && !m.is('kids')) { void this.children(false); void m.ctx.opened.then(() => { this.asksFor(); }); }
    if (m.is('kids')) { const b = m.cast.boy; b.nav = null; b.place(on(3.95, -1.3), -0.5); b.settle('shy'); const g = m.cast.girl; g.nav = null; g.place(on(3.35, -0.75), 0.3); g.settle('shy'); }
    if (m.is('kids') && !this.done) { const h = m.her.pos; this.given = this.goods.add('envelope', [h.x, h.y + 0.9, h.z], { size: 0.75 }); this.hold(); }
    if (this.done) m.L.set(G.words, 1);
  }
  /** The brazier burns higher or goes out. */
  fire(k: number, seconds: number): void { const f = this.fu.uFire.value, a = f[0]; void this.m.ctx.tween(seconds, (q) => { f[0] = a + (k - a) * q; }); }
  /** How strongly the fire pulls at the blank slip in her hand: 0 far away .. 1 beside it. */
  private pull = -0; private clock = -0; private glint = -0;
  /** The stall is bright and looks done, but her slip is still blank: the fire asks for it. Every few seconds a glint over the basket; when she comes near, the paper trembles and the flame stretches. */
  private asks(dt: number): void {
    const m = this.m, f = this.fu.uFire.value, h = m.her.pos, w = this.blank ? m.cast.girl.pos : h, d = Math.hypot(h.x - P.fire[0], h.z - P.fire[2]); this.clock += dt; this.pull += (Math.max(0, Math.min(1, (4.6 - d) / 3.2)) - this.pull) * Math.min(1, dt * 4); f[0] = 0.75 + 0.18 * Math.max(0, Math.sin(this.clock * 1.6)) + 0.55 * this.pull;
    if ((this.glint -= dt) > 0 || m.ctx.app.input.locked) return; this.glint = 2.8; fx.sparkle([P.fire[0], 1.35, P.fire[2] + 0.3], { size: 0.75, n: 9, quiet: true }); if (this.pull > 0.25) audio.sfx('scorch', { gain: 0.25 }); fx.sparkle([w.x, w.y + (this.blank ? 1.35 : 1.0), w.z + 0.35], { size: this.blank ? 0.6 : 0.3, n: this.blank ? 7 : 4, quiet: true, delay: 0.5 });
  }
  /** She may walk about with the slip: it follows her. */
  update(dt: number): void { if (this.breath.visible && this.m.is('tree')) this.breath.visible = false; if (this.blank && !this.busy) { this.carry(); this.asks(dt); } if (this.m.carries('paper', 'slip')) { if (!this.busy) this.asks(dt); this.m.place(); } }
}
const quat = (a: number): readonly [number, number, number, number] => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
const quatYX = (a: number, x: number): readonly [number, number, number, number] => { const sy = Math.sin(a / 2), cy = Math.cos(a / 2), sx = Math.sin(x / 2), cx = Math.cos(x / 2); return [cy * sx, sy * cx, -sy * sx, cy * cx]; };
/** Turned by a quarter for the upright long mark. */
const quatUp = (a: number): readonly [number, number, number, number] => { const sy = Math.sin(a / 2), cy = Math.cos(a / 2), s = Math.sin(-Math.PI / 4), c = Math.cos(-Math.PI / 4); return [sy * s, sy * c, cy * s, cy * c]; };
void HOME;

const FIRE_VERT = /* glsl */ `
precision highp float; in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 uAt; uniform float uFire[2]; out vec2 vP; out float vDep;
void main() { vP = position.xy; float s = .55 + .95 * uFire[0]; vec4 p = viewMatrix * vec4(uAt, 1.); p.xy += vec2(position.x * .85 * s, position.y * 1.25 * s - .12); vDep = -p.z - .3; gl_Position = projectionMatrix * p; }`;
const FIRE_FRAG = /* glsl */ `
precision highp float; in vec2 vP; in float vDep; uniform float uTime; uniform float uFire[2]; uniform vec4 uNight; layout(location = 0) out vec4 o;
void main() {
  float x = vP.x, y = vP.y, t = uTime * 1.7, w = sin(y * 9. - t * 5.) * .05 * y + sin(y * 17. - t * 8.3 + 2.) * .028 * y; x += w; float a = 0.; vec3 c = vec3(0.);
  for (int i = 0; i < 3; i++) { float f = float(i), h = 1. - f * .24 - .08 * sin(t * (3. + f) + f * 2.), cx = (f - 1.) * .13 * (1. - y) + .02 * sin(t * 4. + f * 5.), r = .26 * sqrt(max(0., 1. - y / h)) * (.55 + .45 * smoothstep(0., .18, y)); float d = smoothstep(r, r * .55, abs(x - cx)) * step(y, h); a = max(a, d); c = mix(c, mix(vec3(1., .42, .10), vec3(1., .86, .42), smoothstep(.55, .0, y) * smoothstep(r, 0., abs(x - cx))), d); }
  float k = min(1., uFire[0] * 1.2) * (.35 + .65 * uNight.x); a *= k * smoothstep(0., .05, y); if (a < .01) discard; o = vec4(c * a, a * .55); }`;
const BREATH_VERT = /* glsl */ `
precision highp float; in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 uAt; out vec2 vP;
void main() { vP = position.xy + vec2(.5, 0.); vec4 p = viewMatrix * vec4(uAt, 1.); p.xy += vec2(position.x * .62, position.y * .74); gl_Position = projectionMatrix * p; }`;
const BREATH_FRAG = /* glsl */ `
precision highp float; in vec2 vP; uniform float uTime; uniform float uSay; uniform vec4 uNight; layout(location = 0) out vec4 o;
// warm air over a mouth: short lines, one above the other. Anyone may see in it what she likes
void main() {
  float a = 0.; for (int i = 0; i < 4; i++) { float f = float(i), y = .14 + f * .22, w = i == 1 ? .42 : i == 3 ? .13 : .27, s = fract(uTime * .22 - f * .16), life = smoothstep(0., .2, s) * smoothstep(1., .65, s); float dy = (vP.y - y - .01 * sin(uTime * 2. + f)) / .034, dx = max(abs(vP.x - .5) - w, 0.) / .05; a += exp(-dy * dy - dx * dx) * life; }
  a = min(a, 1.) * .62 * uSay; if (a < .01) discard; o = vec4(vec3(.93, .95, 1.) * a, a); }`;
