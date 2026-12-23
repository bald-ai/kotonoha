/**
 * III-4, M6 to M9 (docs/acts/act3.md §6.4, §6.6): the broken mark on her badge, a blank envelope that has smelled of oranges since the first
 * minute of the game, the smallest flame in town, and her name. No voice line, no hint, no music, nothing written beside anything.
 */
import { Mesh, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { CH, gain, has } from '../chars';
import type { NavPiece } from '../core/nav';
import { bus } from '../core/events';
import { store } from '../core/store';
import { settings } from '../ui/settings';
import { ease } from '../core/ease';
import { game } from '../game';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { circle, Geo, rect, type V2, type V3 } from '../kit/geo';
import { toRomaji, verticalForm } from '../lang';
import { C, P } from './a3s4.plan';
import { G, type Lamp } from './a3s4.lamps';
import type { Goods, Item } from './a3s4.goods';
import type { FolkId } from './a3s4.folk';
import type { Gifts } from './a3s4.gifts';
import { CROWD, type Hub } from './a3s4.hub';
import type { Market } from './a3s4.market';
import { AT, CloseUp } from './a3s4.close';
import { homeSign } from './a3s4.home';
import { land, onBoard, onMoka, onWords, toWorld, WORDSTALL } from './a3s4.town';

/** Where she stands when it gets quiet. */
const SPOT: V2 = [-1.85, 0.75];
/** How tall the envelope is from close by. */
const TALL = 0.95;
/** Size of a letter in the sky, and how high they hang. */
const SKY = (n: number, tall: boolean): number => Math.min(4.3, (tall ? 20 : 30) / n), HIGH = 15.8;
export class Name {
  private badge!: Mesh; private gap!: Mesh; private hers!: Mesh; private other: Lamp[] = []; private sock: Lamp[] = []; private sky: Lamp[] = []; private glyphs!: InkGlyphs; private g0 = 0; private l0 = 0; private gold!: InkGlyphs; private paper!: Mesh; private edge!: Mesh; private curtain!: Mesh; private readonly seats: { who: FolkId | 'bag'; first: number; n: number }[] = [];
  private readonly hollow = new Vector3(); private readonly at = new Vector3(); private near = 0; private busy = false; private low = 0; private drift = 0; private homesFrom = 0;
  private readonly letters: string[]; /** アンナ・マリア: how many dots come before each letter. They hang no lamp, they leave a gap. */ private readonly before: number[] = []; private readonly dots: number; private homeOf: { sign: number; pick: number }[] = []; /** The word each letter of the name is known from. */ private readonly known: string[] = []; private skyOn = false;
  stairs: NavPiece | null = null;
  constructor(readonly m: Market, readonly goods: Goods, readonly hub: Hub, readonly gifts: Gifts) {
    let dots = 0; const l: string[] = []; for (const c of m.env.name) if (c === '・' || c === ' ') dots++; else { l.push(c); this.before.push(dots); } this.letters = l; this.dots = dots;
  }
  /** She may ask people and warm the paper. */
  private get holding(): boolean { return this.m.is('bag') && !this.m.is('name') && !this.busy; }

  build(): void {
    const { ctx, g, letters } = this.m, m = this.m, N = this.letters.length;
    // ── the badge, as big as it feels: enamel, a round gold mark, empty sockets
    const b = new Geo(171); b.paint({ word: 63 });
    b.extrude(rect(1.26, 1.0, 0.12, 5), 0.05, { color: '#22304f', kind: 'metal', bevel: 0.018, line: 'bold' }).rotX(Math.PI / 2).move(0, 0, -0.05);
    { const o = rect(1.18, 0.92, 0.10, 5).map((p) => [p[0], p[1], 0.012] as V3); b.tube(o, 0.013, { closed: true, sides: 5, color: '#e2b64a', kind: 'gold', line: 'thin' }); }
    b.cyl(0.285, 0.285, 0.035, { sides: 30, color: '#e8bd4e', kind: 'gold', bevel: 0.01, line: 'normal' }).rotX(Math.PI / 2).move(0, 0.165, 0.0);
    const whole = b.bake(), h = new Geo(175); h.paint({ word: 63 }); h.plate(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, q = 0.098 * (1 - 0.10 * Math.cos(a)); return [Math.sin(a) * q * 1.05, Math.cos(a) * q] as V2; }), 0.012, { color: '#6d521a', kind: 'metal', line: 'thin' }).move(0, 0.06, 0.036);
    this.badge = ctx.prop(whole, { shadow: false }); this.badge.visible = false; this.gap = ctx.prop(h, { shadow: false }); this.badge.add(this.gap); this.hers = ctx.prop(whole, { shadow: false }); this.hers.visible = false;
    this.glyphs = m.ink; this.g0 = this.glyphs.count; this.glyphs.add('夕', { position: [0, -9, 0], size: 0.21, style: 'ink', color: [0.13, 0.08, 0.04], opacity: 0 }); this.glyphs.add('名', { position: [0, -9, 0], size: 0.44, style: 'ink', color: [0.13, 0.08, 0.04], opacity: 0 }); this.glyphs.add('名', { position: [0, -9, 0], size: 0.44, style: 'ink', color: [0.13, 0.08, 0.04], opacity: 0 });
    // what one sees for a second when a flame stands behind the fox
    this.l0 = this.glyphs.count; for (let i = 0; i < LINES.length; i++) this.glyphs.add('ー', { position: [0, -9, 0], size: 0.05, style: 'ink', color: [0.36, 0.19, 0.08], opacity: 0, wet: 0 });
    this.other = ['チ', 'カ'].map((c) => letters.add(c, { at: [0, -9, 0], size: 0.25, word: 63, color: '#ffc04d', lit: 1, tag: 'badge' }).hide());
    const s = Math.min(0.25, 1.06 / N); this.sock = this.letters.map((c) => { const l = letters.add(c, { at: [0, -9, 0], size: s, word: 63, color: '#ffc04d', tag: 'badge' }); l.ink = 0; return l.hide(); });
    this.sky = this.letters.map((c) => letters.add(c, { at: [0, -9, 0], size: 0.4, word: 63, color: '#ffb24d', tag: 'sky' }).hide());
    for (const [x, y, z, r] of [[0.78, 0.35, 1.20, 0.78], [-0.10, 0.02, 1.45, 0.75]] as const) /* just enough to take the blue out of the night: a coat must keep the colour he chose for her. Neither glow hangs before a face */ ctx.light([SPOT[0] + x, y, SPOT[1] + z], { r, color: '#e0a468', word: C.litHer });
    // ── names in the dark: whoever has one
    this.gold = ink.signs(ctx, 14, { glow: true }); this.gold.mesh.visible = false;
    for (const [who, text] of [['chika', 'チカ'], ['moka', 'モカ'], ['taro', 'タロ'], ['noel', 'ノエル'], ['bag', 'テガミ']] as const) { const first = this.gold.count; for (const c of text) this.gold.add(c, { position: [0, -9, 0], size: 0.24, style: 'paint', color: [1, 0.78, 0.36], opacity: 0, wet: 0 }); this.seats.push({ who, first, n: [...text].length }); }
    // ── the envelope in her hands, blank
    const e = new Geo(172); e.box(0.212, 0.30, 0.007, { color: '#f7efdc', kind: 'paper', word: 63, line: 'normal' }).move(0, -0.15, 0); this.paper = ctx.prop(e, { shadow: false }); this.paper.visible = false; ctx.own({ dispose: () => { this.paper.removeFromParent(); } });
    const q = new Geo(173); q.plate([[0, 0], [-0.055, 0], [-0.03, 0.03], [-0.012, 0.045], [0, 0.07]], 0.010, { color: '#5a3416', kind: 'paper', word: 63, line: 'thin' }); this.edge = ctx.prop(q, { shadow: false }); this.paper.add(this.edge); this.edge.position.set(0.106, -0.151, 0.001); this.edge.scale.setScalar(0.001);
    // ── snow that has come down over the way to the summit
    const w = new Geo(174); w.paint({ word: C.stairs, kind: 'snow', color: '#f7f8f4' }); w.ico(1.9, 3, { line: 'normal' }).noise(0.35, 0.9, 4).scale(1.05, 0.92, 0.62).move(0.1, 0.55, 0.35); w.ico(1.2, 3).noise(0.25, 1.1, 7).scale(1, 0.75, 0.7).move(-1.0, 0.2, 0.9); w.ico(1.0, 2).noise(0.2, 1.2, 9).scale(1.1, 0.7, 0.8).move(1.25, 0.15, 0.95); this.curtain = ctx.prop(w, { shadow: false }); this.curtain.position.set(...P.stairs); this.curtain.rotation.y = -0.2;
    ctx.interact({ id: 'stairs', at: toWorld(P.stairs, -0.2, [0.3, 1.2, -0.6]), r: 1.3, stand: [P.stairs[0] - 0.1, P.stairs[2] + 1.35], label: 'Up the stairs', when: () => m.is('stairs') && !this.busy, use: () => this.leave() });
    this.mark(); this.warmth();
  }

  /** The signs beside her letters come last: they hang in the dark far above the square and are drawn only there. */
  buildHomes(): void {
    const { letters, close, goods, env } = this.m, list: { word: string; pick: number; y: number }[] = []; close.paper.dress({ kind: 'envelope', signs: env.glyphs, h: TALL }); close.pose(1); const v = new Vector3(); this.homesFrom = letters.list.length;
    env.glyphs.forEach((gl, i) => {
      if (gl.to || gl.char === '・') { this.homeOf.push({ sign: -1, pick: 0 }); return; }
      const h = homeSign(gl.char, goods.words.map((w) => w.kata), this.m.street), cs = [...h.word]; this.known.push(h.word); const old = list.findIndex((x) => x.word === h.word);
      if (old >= 0) { const used = this.homeOf.filter((x) => x.sign === old).map((x) => x.pick), free = cs.findIndex((c, k) => c === gl.char && !used.includes(k)); this.homeOf.push({ sign: old, pick: free >= 0 ? free : h.pick }); return; }
      this.homeOf.push({ sign: list.length, pick: h.pick }); list.push({ ...h, y: close.paper.world(0.5, close.paper.at(i).y, v).y });
    });
    close.homesFor(letters, list); letters.limit(this.homesFrom); close.show(null);
  }

  // ───────────────────────────────────────── M6: and you?

  private mark(): void {
    const { ctx, g } = this.m, m = this.m;
    g.ring({ id: 'badge', at: { pos: this.hollow }, fixed: ['夕'], layout: 'tb', drawn: false, r: 0.15, thing: 'empty half of your badge', wants: ['口'], when: () => m.is('ask') && !m.is('mark') && !this.busy, clue: { at: { pos: m.chika.pos, lift: 0.5 }, name: 'badge of the girl' },
      about: { verb: 'complete a sign', needs: 'everybody else wears the whole mark; 夕 evening, 口 mouth', kanji: '夕 over 口 is 名, name: in the dark you say it', funny: 'the badge shakes its head' },
      makes: { 名: async () => { await ctx.cutscene(() => this.whole()); } }, other: async () => { await ctx.tween(0.9, (k) => { this.badge.rotation.z = Math.sin(k * 20) * 0.10 * (1 - k); }); return true; } });
    g.leaf({ sign: '口', at: [SPOT[0] - 1.05, 0.42, SPOT[1] + 0.55], when: () => m.is('ask') && !m.is('mark') && !game.bag.has('口') });
  }
  /** Everybody has a present. The snow under the tree is empty. */
  async almost(): Promise<void> {
    const m = this.m, { ctx } = m; if (m.is('ask')) return; this.busy = true;
    await ctx.cutscene(async () => {
      const c = m.chika; void c.walkTo([SPOT[0] - 1.45, 0, SPOT[1] - 0.2], { speed: 2.6, face: SPOT as never }); await ctx.wait(0.6); void ctx.cam.play('foot', 2.4); await ctx.wait(1.8); void m.g.tell('s34.almost'); await ctx.wait(1.6); await m.goTo([SPOT[0], 0, SPOT[1]], 0.15);
      void ctx.cam.play({ look: [SPOT[0] - 0.12, 1.22, SPOT[1]], frame: [6.9, 3.88], yaw: 0, pitch: 6, follow: 0, fov: 34 }, 2.6); await this.sink(1, 2.2); await c.turnTo(m.her); void c.play('point'); await m.say('chika', 'アナタハ？', { hold: 1.0, romaji: 'anata wa?', words: ['anata'] }); c.lookAt(m.her); await ctx.wait(0.3);
      m.her.lookAt([SPOT[0] - 0.1, 0.3, SPOT[1] + 0.6] as never); await this.comeClose(1.1); m.her.lookAt(null); m.mark('ask');
    });
    this.busy = false; m.g.progress();
  }
  /** Writing behind the two of them steps back with the lamps. */ quiet?: (k: number) => void;
  /** The lamps of the square sink low. */
  private async sink(k: number, s: number): Promise<void> {
    const m = this.m, { ctx, L } = m, a = this.low, on = Float32Array.from(L.on), full = SHINING.map((g) => (this.low > 0 ? on[g] / (1 - 0.72 * this.low) : on[g])); if (s > 0) audio.hush(1 - 0.85 * k, s); this.hub.fire?.(k > 0 ? 0.42 : 0.75, Math.max(0.05, s));
    const set = (q: number): void => { this.low = a + (k - a) * q; this.quiet?.(this.low); SHINING.forEach((g, i) => { L.on[g] = full[i] * (1 - 0.72 * this.low); }); for (const id of CROWD) m.cast[id].flame = 1 - 0.45 * this.low; for (const l of m.letters.list) if (l.word !== 63 && l.visible && l.ink > 0) { l.lit = 1 - 0.62 * this.low; l.touch(); } };
    for (const c of POOLS) { if (k > 0) ctx.reveal.set(c, 0); else void ctx.reveal.flood(c, [0, 0.3, 0], { seconds: 1.8, reach: 26 }); } if (s > 0) await ctx.tween(s, set); else set(1);
  }
  private async comeClose(s: number): Promise<void> {
    const m = this.m, h = m.her.pos; this.badge.visible = true; this.gap.visible = !m.is('mark'); for (const l of this.sock) l.show(); this.at.set(h.x + 1.0, h.y + 1.0, h.z + 0.35); if (s > 0) audio.sfx('rin', { gain: 0.5 }); const from = new Vector3(h.x - 0.08, h.y + 0.52, h.z + 0.16);
    const go = (k: number): void => { this.near = k; const p = new Vector3().lerpVectors(from, this.at, k); this.place(p, 0.06 + 0.94 * k); this.show2(m.is('bag') ? 0 : k); }; if (s > 0) await m.ctx.tween(s, go, ease.soft); else go(1); this.glyphs.setOpacity(this.g0 + (m.is('mark') ? 1 : 0), 1);
  }
  /** The badge shrinks to its real size and sits on her coat again. */
  private async goBack(s: number): Promise<void> {
    const h = this.m.her.pos, a = this.badge.position.clone(), to = new Vector3(h.x - 0.08, h.y + 0.52, h.z + 0.18); this.near = 0; await this.m.ctx.tween(s, (k) => { this.place(new Vector3().lerpVectors(a, to, k), Math.max(0.03, 1 - k * 0.97)); }, ease.inOut); this.badge.visible = false; this.glyphs.setOpacity(this.g0 + 1, 0); for (const l of this.sock) l.hide();
  }
  private place(p: Vector3, k: number): void {
    this.badge.position.copy(p); this.badge.scale.setScalar(k); const n = this.sock.length + 0.4 * this.dots, st = Math.min(0.26, 1.08 / n) * k, z = p.z + 0.04 * k; this.hollow.set(p.x, p.y + 0.062 * k, p.z + 0.06 * k);
    this.glyphs.place(this.g0 + 0, [p.x, p.y + 0.29 * k, z], [0, 0, 0, 1], 0.21 * k); this.glyphs.place(this.g0 + 1, [p.x, p.y + 0.165 * k, z + 0.005], [0, 0, 0, 1], 0.44 * k); this.sock.forEach((l, i) => { l.pos.set(p.x + (i + 0.4 * this.before[i] - (n - 1) / 2) * st, p.y - 0.29 * k, z - 0.01); l.size = st * 0.95; l.touch(); });
  }
  /** Beside Chika: the same badge with nothing missing. 名, and a name. */
  private show2(k: number): void { const c = this.m.chika.pos, b = this.hers, x = c.x - 0.12 - 0.86 * k, y = c.y + 0.42 + 0.78 * k, z = c.z + 0.2 + 0.18 * k; b.visible = k > 0.02; b.position.set(x, y, z); b.scale.setScalar(Math.max(0.01, 0.9 * k)); this.glyphs.setOpacity(this.g0 + 2, k > 0.02 ? 1 : 0); this.glyphs.place(this.g0 + 2, [x, y + 0.165 * 0.9 * k, z + 0.045 * k], [0, 0, 0, 1], 0.40 * k); this.other.forEach((l, i) => { l.grow = k > 0.02 ? 1 : 0; l.size = 0.24 * k; l.pos.set(x + (i - 0.5) * 0.26 * k, y - 0.27 * k, z + 0.03 * k); l.touch(); }); }
  private async whole(): Promise<void> {
    const m = this.m, { ctx } = m, p = this.badge.position; m.mark('mark'); this.glyphs.setOpacity(this.g0 + 0, 0);
    const show = await ink.fuse(ctx, { parts: ['夕', '口'], result: '名', place: { position: [p.x, p.y + 0.165, p.z + 0.06], size: 0.44, color: [0.13, 0.08, 0.04] }, seats: [{ x: 0.5, y: 0.22, size: 0.5 }, { x: 0.5, y: 0.74, size: 0.5 }] }); this.glyphs.setOpacity(this.g0 + 1, 1); this.gap.visible = false; show.remove(); audio.cue('word'); await ctx.wait(0.7);
    void ctx.cam.play({ look: [0.2, 1.7, -0.6], frame: [13, 7.3], yaw: 0, pitch: 11, follow: 0 }, 2.6); await this.names(1, 1.8); void m.g.goal(null); await ctx.wait(1.2); await ctx.cam.play('walk', 2.0);
  }
  /** Whoever has a name, has it in gold now. */
  private async names(k: number, s: number): Promise<void> { this.nameK = 0; this.gold.mesh.visible = true; const set = (q: number): void => { this.nameK = k > 0 ? q : 1 - q; this.seats.forEach((x, i) => { const o = Math.max(0, Math.min(1, this.nameK * 2.2 - i * 0.3)); for (let j = 0; j < x.n; j++) this.gold.setOpacity(x.first + j, o); }); }; this.seat(); if (s > 0) { if (k > 0) audio.sfx('sparkle', { gain: 0.6 }); await this.m.ctx.tween(s, set, ease.linear); } else set(1); if (k === 0) { this.nameK = 0; this.gold.mesh.visible = false; } }
  private nameK = 0;
  private seat(): void { const m = this.m; for (const x of this.seats) { const p = x.who === 'bag' ? m.her.pos : m.cast[x.who].pos, top = x.who === 'bag' ? 1.45 : m.cast[x.who].top + 0.34, sz = x.who === 'bag' ? 0.27 : x.who === 'noel' ? 0.30 : 0.40; for (let j = 0; j < x.n; j++) this.gold.place(x.first + j, [p.x + (j - (x.n - 1) / 2) * sz * 1.04, p.y + top, p.z + (x.who === 'moka' ? 0.9 : 0.12)], [0, 0, 0, 1], sz); } }

  // ───────────────────────────────────────── M7: something warm

  private warmth(): void {
    const { ctx, g } = this.m, m = this.m;
    ctx.interact({ id: 'bag', at: { pos: m.her.pos }, lift: 0.45, r: 0.36, remote: true, priority: 0.8, when: () => m.is('mark') && !m.is('bag') && !this.busy, use: () => this.open() });
    const hot = (id: string, at: V3 | { pos: Vector3 }, r: number, o: { lift?: number; stand?: V2; near?: number } = {}): void => { ctx.interact({ id: `hot:${id}`, at, r, ...(o.lift !== undefined ? { lift: o.lift } : {}), ...(o.stand ? { stand: o.stand } : {}), ...(o.near ? { near: o.near } : {}), priority: 0.6, when: () => this.holding, use: () => this.tooHot(id) }); };
    hot('fire', [P.fire[0], 1.0, P.fire[2]], 0.6, { stand: [P.fire[0] - 0.9, P.fire[2] + 0.8] }); hot('moka', onMoka([-0.4, 1.4, 0.9]), 0.8, { near: 1.6 }); hot('chika', { pos: m.chika.pos }, 0.4, { lift: 0.85, near: 0.9 }); hot('tree', [0, 1.7, -3.2], 1.0, { stand: [-1.0, -1.1] });
    for (const id of ['kidA', 'kidB', 'kidC', 'she', 'he', 'big', 'girl', 'boy', 'seller', 'taro', 'snowman'] as const) ctx.interact({ id: `ask:${id}`, at: { pos: m.cast[id].pos }, lift: Math.min(1.3, m.cast[id].top * 0.6), r: Math.max(0.34, 0.34 * m.cast[id].scale), near: id === 'seller' ? 2.4 : 1.1, priority: 0.4, when: () => this.holding, use: () => this.ask(id) });
    ctx.interact({ id: 'warm:noel', at: { pos: m.cast.noel.pos }, lift: 0.3, r: 0.4, near: 0.9, priority: 0.9, when: () => this.holding, use: () => this.name() });
    g.hint({ id: 'envelope', about: { verb: 'warm', needs: 'blank slips that bloomed over the fire; the envelope smells of oranges; a gentle flame', funny: 'a brown edge, ダメ！' }, open: () => (m.is('mark') && !m.is('name') && !this.busy), look: () => (m.is('bag') ? { at: { pos: m.cast.noel.pos, lift: 0.4 }, thing: 'smallest lamp' } : { at: { pos: m.her.pos, lift: 0.5 }, thing: 'bag' }), get lines() { return m.is('bag') ? (['hint.orange', 'hint.warm', 'hint.noel'] as const) : (['hint.orange', 'hint.snore', 'hint.wake'] as const); },
      act: async (step) => { const n = m.cast.noel; if (!m.is('bag')) { audio.sfx('snore', { pitch: 7, gain: 0.5 }); return; } if (step === 1) { await n.turnTo(m.her); } else { void n.play('puff'); await ctx.tween(2.2, (k) => { n.flame = 1 + Math.sin(k * Math.PI) * 0.8; }); } }, show: async () => { if (!m.is('bag')) { await this.open(); return; } await m.goTo([m.cast.noel.pos.x - 0.5, 0, m.cast.noel.pos.z + 0.8]); await this.name(); } });
  }
  /** The bag. In it an envelope, in it a fox, fast asleep. */
  private async open(): Promise<void> {
    const m = this.m, { ctx } = m, f = m.g.fox, h = m.her.pos; if (this.busy) return; this.busy = true;
    await ctx.cutscene(async () => {
      m.mark('bag'); void ctx.cam.play({ look: [h.x + 0.2, 0.95, h.z], frame: [5.0, 2.8], yaw: 0, pitch: 7, follow: 0, fov: 34 }, 1.4); void m.her.play('look'); await ctx.wait(0.7); this.hold(); audio.sfx('page'); void this.names(0, 1.4); m.her.settle('warm'); await ctx.wait(1.0);
      if (!f.here) { f.show([h.x + 0.42, h.y, h.z + 0.12], 0.6); this.gifts.foxOut(); audio.sfx('foxhop'); f.settle('stand'); void f.do('shake'); await ctx.wait(0.9); void f.do('offended'); await ctx.wait(1.0); }
      await f.sit([h.x + 1.75, h.y, h.z - 0.35], { pose: 'sulk', look: null, speed: 1.3 }); f.body.yaw = Math.PI * 0.86; await ctx.wait(0.4); const c = m.chika; c.lookAt(m.her); void m.say('chika', 'ナマエ！', { act: 'jump', hold: 0.9, romaji: 'namae!' }); this.badge.visible = false; this.glyphs.setOpacity(this.g0 + 1, 0); this.show2(0); for (const l of this.sock) l.hide(); this.near = 0; await ctx.wait(1.4); await ctx.cam.play('walk', 1.8);
    });
    this.busy = false; m.g.progress();
  }
  private hold(): void { const her = this.m.her; her.span = 0.108; her.hold.add(this.paper); this.paper.position.set(0, 0.07, 0.015); this.paper.rotation.set(0, 0, 0); this.paper.visible = true; }
  private async tooHot(id: string): Promise<void> {
    const m = this.m, { ctx } = m; this.busy = true; const a = this.edge.scale.x;
    await ctx.cutscene(async () => { void m.her.play('reach'); await ctx.wait(0.45); audio.sfx('fire', { gain: 0.6 }); audio.sfx('scorch'); if (id === 'chika') { m.chika.flame = 1.8; } if (id === 'fire') audio.sfx('light'); await ctx.tween(0.6, (k) => { this.edge.scale.setScalar(Math.max(0.001, a + (Math.min(1.5, a + 0.5) - a) * k)); }); void m.her.play('slapped'); void m.say('chika', 'ダメ！', { act: 'panic', hold: 0.8 }); audio.sfx('slap', { gain: 0.5 }); await ctx.wait(1.3); if (id === 'chika') m.chika.flame = 0.55; m.mark('burnt'); });
    this.busy = false; m.g.progress();
  }
  /** Both sides. Nothing. */
  private async ask(id: FolkId): Promise<void> {
    const m = this.m, { ctx } = m, w = m.cast[id]; this.busy = true; w.lookAt(m.her); void m.her.play('show'); await ctx.wait(0.5); this.busy = false;
    if (id === 'seller') { audio.sfx('sniff'); void w.play('look'); await ctx.wait(1.0); w.lookAt(onWords(WORDSTALL.crate)); await ctx.wait(1.0); w.lookAt(m.her); void w.play('laugh'); return; } // he sniffs, looks at his mandarins, looks at you, grins
    if (id === 'taro') { audio.sfx('sniff'); void w.play('look'); await ctx.wait(1.0); w.lookAt(m.cast.noel); audio.sfx('bark', { gain: 0.6 }); return; } void w.play(id === 'big' ? 'look' : 'huh'); audio.sfx('page', { gain: 0.5 }); await ctx.wait(1.2); void w.play('shake'); await ctx.wait(0.6);
  }

  // ───────────────────────────────────────── M8: her name

  private saved: { on: Float32Array; pos: V3; yaw: number; scale: number; disc: number } | null = null;
  /** A blink of ink between the square and the picture from close by. */
  private async blink(mid: () => void, close = 0.7, open = 1.5): Promise<void> { const w = this.m.ctx.app.pipe.P.uWipe.value, { ctx } = this.m; w.y = 0.6; w.z = 1; await ctx.tween(close, (k) => { w.x = Math.min(0.999, k); }, ease.soft); mid(); await ctx.wait(0.12); await ctx.tween(open, (k) => { w.x = 1 - k; }, ease.soft); w.x = 0; }
  private toClose(what: 'name' | 'slip'): void {
    const { ctx, L, close, cast, letters } = this.m, n = cast.noel; this.saved = { on: Float32Array.from(L.on), pos: [n.pos.x, n.pos.y, n.pos.z], yaw: n.yaw, scale: n.scale, disc: this.m.ctx.mood.num('disc') }; L.on.fill(0); L.on[G.cage] = 0.72; if (what === 'name') { close.arrange(ctx.app.width / ctx.app.height); letters.limit(); } close.show(what); close.pose(1); ctx.reveal.set(C.close, 1); ctx.mood.set({ disc: 0 });
    if (what === 'name') { n.nav = null; n.stop(); n.scale = CloseUp.NOEL; n.settle('stand'); n.place(close.noel(), 0); n.lookAt(null); n.flame = 0.85; } ctx.cam.cut('warm');
  }
  private toSquare(shot: Parameters<Market['ctx']['cam']['cut']>[0]): void {
    const { ctx, L, close, cast, letters } = this.m, s = this.saved, n = cast.noel; if (s) { L.on.set(s.on); if (n.scale !== s.scale) { n.scale = s.scale; n.place(s.pos, s.yaw); } ctx.mood.set({ disc: s.disc }); } this.saved = null; letters.limit(this.homesFrom); close.show(null); ctx.reveal.set(C.close, 0); ctx.cam.cut(shot);
  }

  /**
   * She moves the warmth herself. The pointer (or a finger, or the arrow keys) is where the flame is under the paper; hold still anywhere, and the
   * glow drifts to the next sign by itself. After about a second and a half of warmth the sign is there. Resolves when all of them are.
   */
  private async warming(o: { sign: (i: number) => void; flame: (k: number) => void }): Promise<void> {
    const { ctx, close } = this.m, paper = close.paper, input = ctx.app.input, cam = ctx.cam, n = paper.signs.length, asp = paper.mesh.scale.x / paper.mesh.scale.y; let next = 0, x = 0.5, y = 1.05, k = 0, still = 0, idle = 0, lx = input.x, ly = input.y, kx = 0.5, ky = 0.9, keys = 0, rest = 0.5, t = 0, begun = -1;
    const c = new Vector3(), r = new Vector3(), d = new Vector3(), pc = { x: 0, y: 0 }, pr = { x: 0, y: 0 }, pd = { x: 0, y: 0 };
    const off = ctx.onUpdate((dt) => {
      if (next >= n) return; t += dt; const a = paper.at(next);
      paper.world(0.5, 0.5, c); paper.world(1, 0.5, r); paper.world(0.5, 1, d); cam.project(c.x, c.y, c.z, pc); cam.project(r.x, r.y, r.z, pr); cam.project(d.x, d.y, d.z, pd);
      const u = 0.5 + ((input.x - pc.x) / Math.max(1, pr.x - pc.x)) * 0.5, v = 0.5 + ((input.y - pc.y) / Math.max(1, pd.y - pc.y)) * 0.5, moved = Math.abs(input.x - lx) + Math.abs(input.y - ly); lx = input.x; ly = input.y;
      const point = (input.over || input.down) && (!input.touch || input.down) && u > -0.6 && u < 1.6 && v > -0.2 && v < 1.35, ax = input.axis.x, ay = input.axis.y;
      if (ax || ay) { keys = 2.5; kx = Math.max(0, Math.min(1, kx + ax * dt * 1.6)); ky = Math.max(0, Math.min(1, ky - ay * dt * 0.75)); still = 0; } else keys = Math.max(0, keys - dt);
      still = moved > 2.5 ? Math.max(0, still - dt * 5) : still + dt; idle = point || keys > 0 ? 0 : idle + dt; rest = Math.max(0, rest - dt);
      const auto = idle > 4, on = point || keys > 0 || auto, q = Math.max(0, Math.min(1, (still - 0.35) / 0.8)), px = keys > 0 ? kx : point ? u : a.x, py = keys > 0 ? ky : point ? v : auto ? a.y : 1.0, tx = px + (a.x - px) * q * 0.96, ty = auto || on ? py + (a.y - py) * (auto ? 1 : q) : py, e = 1 - Math.exp(-dt * (auto ? 1.6 : 6));
      x += (Math.max(0.02, Math.min(0.98, tx)) - x) * e; y += (Math.max(0.02, Math.min(1.02, ty)) - y) * e; k += ((on ? 1 : 0.26) - k) * (1 - Math.exp(-dt * 2.4));
      const dist = Math.hypot((x - a.x) * asp, y - a.y) / 0.125, near = Math.max(0, Math.min(1, (1.5 - dist) / 0.7)); if (rest <= 0 && near > 0) { if (begun !== next && k > 0.5) { begun = next; audio.sfx('scorch', { gain: 0.4 }); } paper.done[next] = Math.min(1, paper.done[next] + (dt / 1.6) * near * k * k * (auto ? 0.8 : 1)); }
      paper.heat(x, y, k); o.flame(k); close.pose(1, Math.sin(t * 1.3));
      if (paper.done[next] >= 1) { o.sign(next); next++; rest = 0.35; }
    });
    await ctx.until(() => next >= n); off(); const hx = x, hy = y; void ctx.tween(1.5, (q) => { paper.heat(hx + (0.5 - hx) * q, hy + (0.46 - hy) * q, k + (1.85 - k) * q); });       // all of it is there: the light goes through the whole sheet
  }

  /** The seller's slip: a small rehearsal with the word-seller's fire. */
  async slip(word: string): Promise<void> {
    const m = this.m, { ctx, close } = m; await ctx.cutscene(async () => {
      close.paper.dress({ kind: 'slip', signs: [...word].map((c) => ({ char: c, vertical: verticalForm(c) })), h: 0.98, aspect: 0.4 }); await this.blink(() => { this.toClose('slip'); m.L.on[G.fire] = 0; m.L.glow; }, 0.5, 0.9);
      await this.warming({ sign: (i) => { audio.beat([...word][i], 0.9); }, flame: () => { /* embers */ } }); m.g.confirm(word, 'fire', { quiet: true }); await ctx.wait(1.3); await this.blink(() => { this.toSquare('walk'); }, 0.5, 0.8);
    });
  }

  /** The smallest flame in town is the only one gentle enough. */
  private async name(): Promise<void> {
    const m = this.m, { ctx, close } = m, n = m.cast.noel, c = m.chika; if (this.busy) return; this.busy = true;
    await ctx.cutscene(async () => {
      void ctx.cam.play({ look: [n.pos.x + 0.15, 0.78, n.pos.z + 0.45], frame: [4.3, 2.42], yaw: 15, pitch: 6, follow: 0, fov: 34 }, 1.8); void n.turnTo(m.her); n.lookAt(m.her); await c.walkTo([n.pos.x + 0.55, 0, n.pos.z + 0.35], { speed: 3.0, face: n as never }); await ctx.wait(0.3);
      audio.learn(this.letters.join(''), 'all'); audio.learn('へ'); audio.hush(0, 1.8); void n.play('nod'); await ctx.wait(0.8); c.settle('hold'); void c.play('bow'); m.lamp(C.litFire, false); await ctx.wait(1.1); this.hub.whole();
      const burnt = m.is('burnt'); close.paper.dress({ kind: 'envelope', signs: m.env.glyphs, h: TALL }); close.paper.burn(burnt ? 0.42 : 0);
      await this.blink(() => this.toClose('name'), 0.9, 2.0); const out = this.ember(); await ctx.wait(0.8); n.lookAt([AT[0], AT[1] + 1.2, AT[2] + 1.2] as never);
      await this.warming({ flame: (k) => { n.flame = 0.72 + 0.34 * k; }, sign: (i) => {
        const gl = m.env.glyphs[i], h = this.homeOf[i]; audio.beat(gl.char, 0.85, 0); if (h && h.sign >= 0) { const l = close.homes[h.sign][h.pick]; void ctx.wait(0.25).then(async () => { if (l.lit > 0.5) await m.glow(l, 1.9, 0.18); await m.glow(l, 1.15, 0.5); }); }
        const lean = (i + 1) / m.env.glyphs.length; close.homes.forEach((row, s) => { const x0 = s % 2 ? 1 : -1; for (const l of row) { l.pos.x -= x0 * 0.05; l.touch(); } }); void lean;
      } });
      await ctx.wait(2.2); await this.crept(); m.mark('name'); this.written(); out(); await this.blink(() => { this.settle(); this.toSquare({ look: [SPOT[0] - 0.05, 0.92, SPOT[1]], frame: [4.3, 2.42], yaw: 0, pitch: 5, follow: 0, fov: 30 }); }, 0.9, 1.4);
      await this.colours(); await this.called(); await this.rise();
    });
    this.busy = false; m.g.progress(); void this.lookUp();
  }
  /** All music has stopped, and complete silence sounds like a machine that has been switched off: the smallest flame in town crackles a little, now and then. */
  private ember(): () => void {
    const { ctx } = this.m; let on = true, k = 0; void (async () => { while (on) { audio.sfx('fire', { gain: 0.075 + 0.03 * Math.sin(k * 2.3), pitch: 2 + (k % 3) }); k++; await ctx.wait(1.9 + 0.7 * Math.sin(k * 1.7)); } })(); return () => { on = false; };
  }
  /** From now on the envelope in her notebook has the name on it, too. */
  private written(): void { store.set('envelope', this.m.env.glyphs.map((g) => g.char).join('')); }
  /** The fox has crept up to see. For a second the flame shines through it. It steps back, and nobody says anything. */
  private async crept(): Promise<void> {
    const m = this.m, { ctx, L } = m, f = m.g.fox, b = f.body; if (!f.here) return; const nav = b.nav, x0 = AT[0] - 2.4, x1 = AT[0] - 0.98, y = AT[1] - 0.98, z = AT[2] + 0.26, v = new Vector3(); let k = 0;
    void f.sit([x0, y, z]); b.stop(); b.nav = null; b.scale = 2; f.settle('stand'); b.place([x0, y, z], 1.45); f.look([AT[0] + 0.05, AT[1] + 0.2, AT[2]]);
    const off = ctx.onUpdate(() => { LINES.forEach(([j, lx, ly, lz, s, o], i) => { b.body.point(j, [lx, ly, lz], v); this.glyphs.place(this.l0 + i, [v.x, v.y, v.z + 0.02], [0, 0, Math.SQRT1_2, Math.SQRT1_2], s * 2); this.glyphs.setOpacity(this.l0 + i, o * k); }); L.on[G.button] = 0.75 * k; ctx.reveal.set(C.litHer, k); });
    for (let i = 0; i < 5; i++) audio.sfx('foxstep', { gain: 0.7, pan: -0.6 + i * 0.08, delay: 0.25 + i * 0.27 });
    await b.walkTo([x1, y, z], { free: true, speed: 0.95 }); f.look([AT[0] + 0.05, AT[1] + 0.2, AT[2]]); await ctx.wait(0.5); await ctx.tween(0.6, (q) => { k = q; }); await ctx.wait(1.0);
    f.look([AT[0], AT[1] - 0.5, AT[2] + 0.1]); await ctx.wait(0.45); void ctx.tween(0.35, (q) => { k = 1 - q; }); await ctx.tween(0.9, (q) => { b.pos.x = x1 + (x0 - x1) * q * q; }); off(); LINES.forEach((_, i) => { this.glyphs.setOpacity(this.l0 + i, 0); }); L.on[G.button] = 0; ctx.reveal.set(C.litHer, 0); b.scale = 1; b.nav = nav;
  }
  /** Everybody where they belong for the next picture. */
  private settle(): void {
    const m = this.m, her = m.her, c = m.chika, f = m.g.fox; her.stop(); her.place([SPOT[0], land(...SPOT), SPOT[1]], 0.12); this.paper.visible = false; her.settle('stand'); c.stop(); c.settle('stand'); c.place([SPOT[0] - 1.35, land(SPOT[0] - 1.35, SPOT[1] - 0.25), SPOT[1] - 0.25], 1.45); c.lookAt(her); if (f.here) { f.body.stop(); f.body.place([SPOT[0] - 0.62, land(...SPOT), SPOT[1] + 0.52], 0.9); f.settle('sit'); f.look(her); }
    this.near = 1; void this.comeClose(0); this.glyphs.setOpacity(this.g0 + 0, 0); this.glyphs.setOpacity(this.g0 + 1, 1); m.cast.noel.settle('stand');
  }
  /** Sockets light, one, two, three. Colour runs out of the badge over her. */
  private async colours(): Promise<void> {
    const m = this.m, { ctx } = m, her = m.her, p: V3 = [this.badge.position.x - 0.35, this.badge.position.y - 0.25, this.badge.position.z]; await ctx.wait(0.5);
    for (const l of this.sock) { l.ink = 1; l.touch(); audio.beat(l.char, 0.7); void m.glow(l, 1.2, 0.3); await ctx.wait(0.42); } await ctx.wait(0.5);
    audio.hush(0.6, 1.5); audio.cue('colour'); audio.sfx('flood', { gain: 0.7 }); void ctx.mood.to({ wind: 0.75 }, 0.5); void ctx.reveal.flood(C.litHer, p, { seconds: 1.4, reach: 4 }); if (!has('skin')) void gain(ctx.reveal, 'skin', p, 1.6); if (!has('cheeks')) void gain(ctx.reveal, 'cheeks', p, 2.0); void gain(ctx.reveal, 'dress', p, 2.4); void m.give('名', p, { seconds: 2.4, reach: 3.2 });
    await ctx.wait(1.0); her.wearing('back'); await ctx.wait(1.5); void ctx.mood.to({ wind: 0.12 }, 2.0); m.g.confirm('名', 'badge', { quiet: true }); void m.g.tell('name.3'); void this.goBack(1.2); void ctx.cam.play({ look: [SPOT[0] - 0.42, 0.72, SPOT[1]], frame: [2.8, 1.575], fov: 30 }, 3.2, ease.inOut); await her.play('hands'); void her.play('delight'); await ctx.wait(0.8);
  }
  /** Her name, called out loud for the first time. */
  private async called(): Promise<void> {
    const m = this.m, { ctx } = m, c = m.chika, name = m.env.name; void ctx.cam.play({ look: [SPOT[0] - 0.85, 0.88, SPOT[1]], frame: [4.1, 2.31], fov: 34 }, 1.6); audio.hush(0.22, 1.4); c.lookAt(null); await c.turnTo(m.her); c.settle('salute'); await ctx.wait(1.0); c.settle('stand'); c.settle('aim'); await ctx.wait(0.55); void ctx.tween(2.4, (k) => { c.flame = 0.55 + 0.5 * Math.sin(k * 22) * 0.25 + k * 0.4; });
    await m.say('chika', `${name}… ヨシ！`, { hold: 1.2, romaji: `${toRomaji(name)}… yoshi!`, words: [] }); void c.play('yoshi'); audio.sfx('whistle', { gain: 0.35 }); await ctx.wait(0.8); c.settle('stand');
    void ctx.cam.play('main', 3.0, ease.inOut); void this.sink(0, 2.2); audio.hush(0.22, 1.0); await ctx.wait(1.0); // (sink() would bring the band back: nothing may cover seven people who call her)
    for (const [i, id] of (['she', 'moka', 'big', 'kidB', 'seller', 'noel', 'girl'] as const).entries()) void ctx.wait(i * 0.28).then(() => m.say(id, `${name}！`, { hold: 1.5, romaji: `${toRomaji(name)}!`, words: [] })); await ctx.wait(1.6); if (m.giant) { await ctx.wait(1.0); m.giant.say(`${name}！`); await ctx.wait(2.4); } // the slowest comes last
  }
  /** The letters of the name come loose and rise as paper lanterns. */
  private async rise(): Promise<void> {
    const m = this.m, { ctx } = m, n = this.letters.length, S = this.big, st = S * 1.12; audio.hush(0.12, 1.2); void ctx.cam.play('sky', 5.0, ease.inOut); void ctx.mood.to(n <= 4 ? { discX: 0.23, discY: 0.86 } : { disc: 0 }, 3.2); for (const id of CROWD) m.cast[id].lookAt([0, 15, -9]); m.her.lookAt([0, 15, -9] as never); m.g.fox.look([0, 15, -9]); m.giant?.look([0, 15, -9]);
    const all: Promise<void>[] = []; for (let i = 0; i < n; i++) { const l = this.sky[i], a = this.start(this.letters[i], i), b: V3 = this.skyAt(i, st); l.pos.set(...a); l.size = 0.42; l.lit = 1.1; l.show(); audio.sfx('whoosh', { gain: 0.18, pitch: 3 + i });
      if (settings.calm) { l.pos.set(...b); l.size = S; l.lit = 0; l.touch(); all.push(m.glow(l, 1.1, 2.2).then(() => { audio.beat(l.char, 1); })); await ctx.wait(0.62); continue; }
      all.push(ctx.tween(4.6, (k) => { const q = 1 - (1 - k) ** 2.2; l.pos.set(a[0] + (b[0] - a[0]) * (q * q * (3 - 2 * q)) + Math.sin(k * 7 + i) * 0.5 * (1 - k), a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q); l.size = 0.42 + (S - 0.42) * q * q; l.roll = Math.sin(k * 5 + i * 2) * 0.16 * (1 - k); l.touch(); }, ease.linear).then(() => { audio.beat(l.char, 1, (i / Math.max(1, n - 1) - 0.5) * 0.8); void m.glow(l, 1.45, 0.12).then(() => m.glow(l, 1.1, 0.9)); })); await ctx.wait(0.62); }
    await Promise.all(all); this.skyOn = true; audio.hush(0.0, 0.6); await ctx.wait(0.7); m.print('a3s4', m.env.name); await this.sing();
  }
  /** One after the other they have rung their notes. Now everybody plays them, once, and every lamp lights up on its own beat; into the last chord comes the first line of the letter. */
  private async sing(): Promise<void> {
    const m = this.m, { ctx } = m, beat = 60 / 88; let n = 0, last = 0; audio.tune(this.letters.join(''), 'all');
    for (const [i, c] of this.letters.entries()) { const t = SMALL.includes(c) && i ? last + 0.14 : (last = n++ * beat); void ctx.wait(t).then(async () => { await m.glow(this.sky[i], 1.8, 0.07); await m.glow(this.sky[i], 1.1, 0.55); }); }
    const end = Math.ceil(n / 4) * 4 * beat; await ctx.wait(end); for (const l of this.sky) void m.glow(l, 1.5, 0.12).then(() => m.glow(l, 1.1, 1.6)); for (const id of CROWD) { const w = m.cast[id], a = w.flame; void ctx.tween(1.8, (k) => { w.flame = a + 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.0)) * (1 - k); }); } void m.g.fox.do('joy');
    await ctx.wait(2.3); audio.cue('name');
  }
  /** Size of the letters in the sky, and how far letter i is from the middle, in letters. */
  private get big(): number { const { width, height } = this.m.ctx.app; return SKY(this.letters.length + 0.5 * this.dots, width < height * 0.85); }
  private off(i: number): number { return i + 0.5 * this.before[i] - (this.letters.length + 0.5 * this.dots - 1) / 2; }
  private skyAt(i: number, st: number): V3 { return [this.off(i) * st, HIGH - (this.off(i) / Math.max(1.5, this.letters.length / 2)) ** 2 * 0.9, -9.5]; }
  /** Where that letter has been hanging all evening. */
  private start(c: string, i: number): V3 { for (const [w, l] of this.m.signs) if (w !== 'トイレ') { const x = l.find((q) => q.char === c && q.visible); if (x) return [x.pos.x, x.pos.y, x.pos.z]; } const l = this.m.fir.garland.find((q) => q.char === c); if (l) return [l.pos.x, l.pos.y, l.pos.z]; return this.whose(this.known[i] ?? ''); }
  /** A word that hangs on no big sign belongs to somebody: ノエル to the smallest lamp, ケーキ to the board with the orders. */
  private whose(word: string): V3 {
    const { cast, g } = this.m, who = OWNER[word]; if (who) { const a = cast[who], p = a.pos; return [p.x, p.y + a.top * 0.85, p.z + 0.1]; }
    if (word === 'テガミ') { const p = g.fox.body.pos; return [p.x, p.y + 0.45, p.z]; } if (word === 'カレル' && this.m.giant) return this.m.giant.chest; if (word === 'コーヒー') return onMoka([0, 2.6, 1.2]); if (ORDERED.includes(word)) return onBoard([0, 1.3, 0.12]); if (word === 'スタート') return [0, 1.75, 0.45];
    if (BOXED.includes(word)) return [P.box[0], 1.6, P.box[2]]; if (word.length > 1) return [-9, 3.4, -13]; const c = cast.chika.pos; return [c.x, c.y + 1.1, c.z]; // from the street behind the houses · a lamp Chika has painted herself
  }
  /** It stays until she clicks. For a while nothing else is in the picture, no notebook, no bag; when they come back, she may go on. */
  private async lookUp(): Promise<void> {
    const m = this.m, { ctx } = m, input = ctx.app.input; let go = false, pure = true; const off = bus.on('action', () => { go = true; }), unlock = input.lock('cutscene'), free = (): void => { if (pure) { pure = false; unlock(); } }; ctx.own({ dispose: free }); void ctx.wait(17).then(() => { if (pure) audio.hush(0.6, 5); free(); }); await ctx.wait(1.5); const n = input.presses; await ctx.until(() => go || input.down || input.presses !== n || input.axis.x !== 0 || input.axis.y !== 0); off(); free(); for (const id of CROWD) m.cast[id].lookAt(null); m.her.lookAt(null); m.giant?.look(null); audio.hush(1, 2.0); void ctx.mood.to({ disc: 1, discX: 0.5, discY: 0.885 }, 3.0); await this.way();
  }

  // ───────────────────────────────────────── M9: go, and come back

  private async way(live = true): Promise<void> {
    const m = this.m, { ctx, L } = m, f = m.g.fox, c = m.chika, step = toWorld(P.stairs, -0.2, [0.32, 0.80, -1.0]); if (this.stairs) this.stairs.on = true;
    const open = (k: number): void => { this.curtain.scale.set(1 + 0.25 * k, Math.max(0.02, 1 - k), 1 + 0.6 * k); this.curtain.position.y = P.stairs[1] - 0.5 * k; if (k >= 1) this.curtain.visible = false; };
    if (!live) { open(1); L.set(G.stairs, 1); m.lamp(C.litStairs, true); void f.sit(step); f.body.stop(); f.body.place(step, -0.75); f.settle('sit'); return; }
    this.busy = true; await ctx.cutscene(async () => {
      this.badge.visible = false; this.glyphs.setOpacity(this.g0 + 1, 0); for (const l of this.sock) l.hide(); this.near = 0; void f.sit(step); f.body.stop(); f.body.place(step, -0.75); f.settle('sit'); f.look(m.her);
      await ctx.cam.play('stairs', 3.2, ease.inOut); audio.sfx('snowfall'); audio.sfx('whoosh', { gain: 0.6, pitch: -5 }); await ctx.tween(1.5, open, (t) => t * t); audio.sfx('pof'); await ctx.wait(0.7); m.mark('stairs'); void m.lamp(C.litStairs, true, step); void L.fade(G.stairs, 1, 3.4, 'climb'); for (let i = 0; i < 6; i++) audio.sfx('light', { gain: 0.35, pitch: i * 2, delay: i * 0.55 }); await ctx.wait(2.6);
      c.nav = ctx.nav; c.stop(); c.place([11.6, land(11.6, -4.6), -4.6], 0.4); c.settle('salute'); c.lookAt(m.her); void m.say('chika', 'イッテラッシャイ！', { hold: 1.4, romaji: 'itterasshai!' }); audio.sfx('whistle', { gain: 0.4 }); await ctx.wait(2.4); void m.g.tell('act3.close'); await ctx.wait(2.0); await ctx.cam.play('walk', 2.6, ease.inOut);
    }); this.busy = false; m.g.goal(null); m.g.progress();
  }
  private async leave(): Promise<void> { const m = this.m; m.g.fox.follow(); audio.sfx('foxhop'); await m.ctx.wait(0.4); await m.g.next(); }

  restore(): void {
    const m = this.m; if (!m.is('gift.chika') || !this.gifts.done) return;
    if (!m.is('ask')) { void m.ctx.opened.then(() => this.almost()); return; }
    if (!m.is('name')) { m.chika.place([SPOT[0] - 1.45, 0, SPOT[1] - 0.2], 1.2); void this.sink(1, 0); audio.hush(0.15, 0.1); if (!m.is('bag')) { void this.comeClose(0); this.glyphs.setOpacity(this.g0 + (m.is('mark') ? 1 : 0), 1); if (m.is('mark')) void this.names(1, 0); } else { this.hold(); m.her.settle('warm'); if (m.is('burnt')) this.edge.scale.setScalar(1); const h = m.her.pos, f = m.g.fox; void f.sit([h.x + 1.2, h.y, h.z], { pose: 'sulk', look: null }); f.body.stop(); f.body.place([h.x + 1.2, h.y, h.z], 2.7); f.settle('sulk'); f.look(null); this.gifts.foxOut(); } return; }
    // her name is known, and it hangs in the sky for the rest of the evening
    m.her.wearing('back'); this.written(); m.print('a3s4', m.env.name, false); const st = this.big * 1.12; this.sky.forEach((l, i) => { l.pos.set(...this.skyAt(i, st)); l.size = st / 1.12; l.lit = 1.1; l.show(); }); this.skyOn = true; m.g.fox.show(); this.gifts.foxOut();
    if (m.is('stairs')) void this.way(false); else void m.ctx.opened.then(() => this.way());
  }
  update(dt: number): void {
    const m = this.m; this.drift += dt;
    if (this.badge.visible && this.near >= 1) { const h = m.her.pos; this.at.set(h.x + 0.95, h.y + 1.12 + Math.sin(this.drift * 1.4) * 0.018, h.z + 0.35); const p = this.badge.position, e = 1 - Math.exp(-dt * 5); p.x += (this.at.x - p.x) * e; p.y += (this.at.y - p.y) * e; p.z += (this.at.z - p.z) * e; this.place(p, 1); }
    if (this.nameK > 0) this.seat();
    if (this.skyOn) { for (let i = 0; i < this.sky.length; i++) { const l = this.sky[i]; l.pos.y = HIGH - (this.off(i) / Math.max(1.5, this.sky.length / 2)) ** 2 * 0.9 + Math.sin(this.drift * 0.7 + i * 1.3) * 0.16; l.roll = Math.sin(this.drift * 0.5 + i * 2.1) * 0.035; l.touch(); } }
  }
}
/** Faint lines inside the paper: joint of the fox, where on it (standing), length, strength. */
const LINES: readonly ['head' | 'neck' | 'chest', number, number, number, number, number][] = [
  ['head', -0.075, 0.318, 0.075, 0.050, 0.55], ['head', -0.075, 0.268, 0.078, 0.034, 0.45], ['head', -0.075, 0.322, 0.108, 0.034, 0.5], ['head', -0.075, 0.280, 0.112, 0.046, 0.5], ['head', -0.070, 0.300, 0.142, 0.040, 0.45],
  ['neck', -0.065, 0.222, 0.055, 0.042, 0.5], ['neck', -0.065, 0.228, 0.090, 0.050, 0.5], ['chest', -0.065, 0.190, 0.020, 0.046, 0.45], ['chest', -0.065, 0.180, 0.060, 0.034, 0.45],
];
const OWNER: Partial<Record<string, FolkId>> = { ノエル: 'noel', モカ: 'moka', チカ: 'chika', タロ: 'taro' }, ORDERED = ['ココア', 'ケーキ', 'スープ', 'トースト', 'アイス'], BOXED = ['ストップ', 'ドア', 'ライト', 'ベル'];
/** Signs that share a beat with the one before them. */
const SMALL = 'ァィゥェォャュョヮ';
/** Groups that sink low when it gets quiet, and pools of light that go out with them. */
const SHINING = [G.strStalls, G.strMoka, G.strWords, G.arch, G.stalls, G.moka, G.words, G.tree, G.hut, G.fire, G.town, G.tabA, G.tabB, G.tabC, G.tabD, G.box, G.ride, G.ember];
const POOLS = [C.litArch, C.litStalls, C.litMoka, C.litWords, C.litA, C.litB, C.litC, C.litD, C.litTree, C.litHut, C.litBox, C.litFire];
void CH; type _Unused = Item; void (0 as unknown as _Unused);
