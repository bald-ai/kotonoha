/**
 * III-4, the little stalls on the terrace and their signs (docs/acts/act3.md §7.2). Four to six sign boards lie in the snow; behind every
 * counter something stands in front of a lit paper screen. She carries a board over her head, hangs it, swaps it, takes it down. When all
 * of them hang, Chika walks the row. The set is judged as a whole and in silence; from the third miss on the first wrong board drops.
 */
import { keep } from '../core/keep';
import { CanvasTexture, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { store } from '../core/store';
import { worldMaterial } from '../core/materials';
import { newSet, WordSet, type SetSave } from '../game/sets';
import { rng, type V2, type V3 } from '../kit/geo';
import { C, P } from './a3s4.plan';
import { G, perStage, type Lamp } from './a3s4.lamps';
import { Mixed } from './a3s4.mixed';
import { drawCut } from './a3s4.things';
import type { Item } from './a3s4.goods';
import type { Goods } from './a3s4.goods';
import type { Market } from './a3s4.market';
import { land, onStall, STALL, stallYaw } from './a3s4.town';

interface Board { word: string; lamps: Lamp[]; plank: Item; size: number; home: V3; pos: Vector3; yaw: number; lean: number; at: number | 'heap' | 'hand' }
const saves = (): Record<string, SetSave> => store.section('sets', () => ({}) as Record<string, SetSave>);

export class Stalls {
  /** What every stall sells, from left to right as they were built. */
  readonly wares: string[];
  readonly ids: string[];
  readonly boards: Board[] = [];
  readonly set: WordSet;
  private busy = false;
  /** For whoever comes from the lamp street: a3s4.mixed.ts. */
  mixed: Mixed | null = null;
  constructor(readonly m: Market, readonly goods: Goods) {
    const w = m.goods.words, n = w.length, r = rng([...m.env.name].reduce((a, c) => a * 31 + (c.codePointAt(0) ?? 0), 7) | 0), order = w.map((_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    this.wares = order.map((i) => w[i].kata); this.ids = order.map((i) => w[i].id);
    const all = saves(), key = `a3s4/stalls/${this.wares.join('')}`; all[key] ??= newSet();
    this.set = new WordSet(this.wares.map((k, i) => ({ id: String(i), is: [k] })), (l) => l, all[key], () => store.touch());
  }
  get n(): number { return this.wares.length; }
  /** rank[i]: where stall i comes when one walks the row from the left. */
  get rank(): number[] { const o = this.wares.map((_, i) => i).sort((a, b) => P.stalls[a][0] - P.stalls[b][0]), r = this.wares.map(() => 0); o.forEach((i, k) => { r[i] = k; }); return r; }
  get done(): boolean { return this.m.is('stalls'); }

  build(): void {
    const { ctx, letters } = this.m, n = this.n;
    // ── lit paper screens with the cut-outs: one texture for all of them
    const cv = document.createElement('canvas'), T = 256, TW = Math.round((T * STALL.screenW) / STALL.screenH); cv.width = TW * 3; cv.height = T * 2; const c2 = cv.getContext('2d', { willReadFrequently: true })!;
    const rank = this.rank; this.ids.forEach((id, j) => { const i = rank[j]; drawCut(c2, id, (i % 3) * TW + TW / 2 - 104, Math.floor(i / 3) * T + 24, 208); });
    keep(cv); const tex = ctx.own(new CanvasTexture(cv)); tex.flipY = false; tex.needsUpdate = true;
    const g = ctx.geo(24); g.paint({ kind: 'paper', color: '#ffd796', line: 'normal' });
    for (let j = 0; j < n; j++) {
      const i = rank[j], [x, y, z] = STALL.screen, w = STALL.screenW / 2, h = STALL.screenH / 2, u0 = ((i % 3) + 0.004) / 3, u1 = ((i % 3) + 0.996) / 3, v0 = (Math.floor(i / 3) + 0.004) / 2, v1 = (Math.floor(i / 3) + 0.996) / 2, q = (a: number, b: number): V3 => onStall(j, [x + a, y + b, z]);
      g.paint({ word: C.stall0 + j }); const s = g.begin(), a = g.v(...q(-w, -h), u0, v1), b = g.v(...q(w, -h), u1, v1), c = g.v(...q(w, h), u1, v0), d = g.v(...q(-w, h), u0, v0); g.q(a, b, c, d); g.end(s);
    }
    const mat = perStage(worldMaterial({ head: '//SCREEN', uniforms: { ...this.m.L.u, tCut: { value: tex }, uTiles: { value: n } }, vert: 'vT = uv; vI = floor(uv.x * 3.) + floor(uv.y * 2.) * 3.;', frag: SCREEN }), '//SCREEN', 'out vec2 vT; flat out float vI;', 'in vec2 vT; flat in float vI; uniform sampler2D tCut; uniform float uOn[30]; uniform float uTiles;');
    ctx.add(g, { material: ctx.own(mat), shadow: false });
    for (let i = 0; i < n; i++) ctx.light(onStall(i, [0, 1.6, 0.9]), { r: 1.0, color: '#ffbf66', word: C.litStall0 + i });
    this.sale();

    // ── the boards
    const spots = this.heap(n);
    this.m.goods.words.forEach((w, j) => {
      const k = [...w.kata].length, size = Math.min(this.m.full ? 0.52 : 0.40, 1.95 / k), home = spots[j], b: Board = { word: w.kata, size, home, pos: new Vector3(...home), yaw: (j % 2 ? -1 : 1) * 0.05, lean: 0.30, at: 'heap', plank: this.goods.add('plank', home, { size: k * size * 1.12 }), lamps: [...w.kata].map((ch) => letters.add(ch, { at: home, size, word: C.stalls, color: '#ffb24d', tag: w.kata })) };
      this.boards.push(b); this.m.signs.set(w.kata, b.lamps);
      const row = this.m.full ? String(this.wares.indexOf(w.kata)) : this.set.tagOf(w.kata); if (row !== null) this.hangNow(b, Number(row)); else this.show(b);
      ctx.interact({ id: `board:${w.kata}`, at: { pos: b.pos }, lift: 0, r: Math.max(0.42, k * size * 0.42), near: 1.0, sign: w.kata, priority: 0.2, when: () => this.m.is('arch') && b.at === 'heap' && !this.done && !this.busy, use: () => this.lift(b) });
    });
    if (this.m.full) { // the signs hang, but not every letter is where it belongs
      const order = this.wares.map((_, i) => i).sort((a, b) => P.stalls[a][0] - P.stalls[b][0]); if (!this.done) { this.mixed = new Mixed(this.m, order.map((i) => { const b = this.boards.find((x) => x.at === i)!; return { word: b.word, lamps: b.lamps }; }), (s, ok, now) => this.shine(order[s], ok, now)); this.mixed.onDone = () => this.m.film(async (free) => { audio.sfx('switch'); await this.right(free); }); } return;
    }
    for (let i = 0; i < n; i++) { const s = onStall(i, [0, 1.75, 0.4]); ctx.interact({ id: `stall:${i}`, at: s, r: 1.0, stand: this.stand(i), sign: undefined, when: () => this.m.is('arch') && !this.busy && !this.done, use: () => this.at(i) }); }
    ctx.onUpdate(() => { for (const b of this.boards) if (b.at === 'hand' && this.m.carries('board', b.word)) this.m.place(); });
    this.m.g.hint({ id: 'stalls', about: { verb: 'hang a word', needs: 'letters she knows from the opening; the advertisements on the merry-go-round; the pictures', funny: 'the keepers look at the sign, then at what they sell' }, open: () => this.m.is('arch') && !this.done, look: () => { const b = this.wrong(); return b ? { at: { pos: b.pos }, thing: 'signs in the snow' } : null; },
      think: () => { const b = this.wrong(); if (!b) return null; return { a: { pos: b.pos }, aName: 'sign', b: onStall(this.wares.indexOf(b.word), [0, 1.6, 0.5]), bName: 'lit window' }; }, show: async () => { const b = this.wrong(); if (!b) return; const i = this.wares.indexOf(b.word); if (this.m.hand) this.put(); if (b.at === 'heap') await this.lift(b); if (this.m.carries('board', b.word)) { await this.m.goTo(this.stand(i)); await this.at(i); } } });
  }
  private wrong(): Board | null { for (let i = 0; i < this.n; i++) if (!this.set.isRight(String(i))) return this.boards.find((b) => b.word === this.wares[i]) ?? null; return null; }
  /** Like cards in a hand, all of them readable from the front. */
  private heap(n: number): V3[] { const [x, , z] = P.boards, out: V3[] = [], rows = Math.ceil(n / 2); for (let j = 0; j < n; j++) { const row = Math.floor(j / 2), col = j % 2, X = x + (col - 0.5) * 2.15 + (row % 2) * 0.3, Z = z + (row - (rows - 1) / 2) * 0.92; out.push([X, land(X, Z) + 0.36, Z]); } return out; }
  stand(i: number): V2 { const p = onStall(i, [0, 0, 1.9]); return [p[0], -5.85]; }
  private spot(i: number): V3 { return onStall(i, STALL.sign); }

  private show(b: Board): void { // plank and lamps where the board is
    const k = b.lamps.length, st = b.size * 1.08, c = Math.cos(b.yaw), s = Math.sin(b.yaw), cl = Math.cos(b.lean), sl = Math.sin(b.lean);
    b.lamps.forEach((l, i) => { const d = (i - (k - 1) / 2) * st; l.pos.set(b.pos.x + c * d + s * 0.04, b.pos.y + sl * 0.03, b.pos.z - s * d + c * 0.04); l.yaw = b.yaw; l.lean = b.lean; l.size = b.size; l.touch(); });
    b.plank.pos.copy(b.pos); b.plank.pos.y += 0.02 * cl; b.plank.yaw = b.yaw; b.plank.lean = b.lean; b.plank.word = typeof b.at === 'number' ? C.stall0 + b.at : C.stalls; b.plank.size = k * st * 1.04; b.plank.touch();
  }
  private async move(b: Board, to: V3, yaw: number, lean: number, s = 0.7, up = 0.8): Promise<void> { const a = b.pos.clone(), y0 = b.yaw, l0 = b.lean; await this.m.ctx.tween(s, (k) => { b.pos.set(a.x + (to[0] - a.x) * k, a.y + (to[1] - a.y) * k + Math.sin(k * Math.PI) * up, a.z + (to[2] - a.z) * k); b.yaw = y0 + (yaw - y0) * k + Math.sin(k * Math.PI) * 0.25; b.lean = l0 + (lean - l0) * k; this.show(b); }); }
  private hangNow(b: Board, i: number): void { b.at = i; b.pos.set(...this.spot(i)); b.yaw = stallYaw(i); b.lean = 0; this.show(b); }

  /** Take a board from the snow and carry it over her head. */
  async lift(b: Board): Promise<void> {
    if (this.m.hand) this.put();
    audio.sfx('tray'); void this.m.her.play('reach');
    b.at = 'hand'; const p = this.m.her.pos; await this.move(b, [p.x, p.y + 1.62, p.z], 0, 0, 0.45, 0.35);
    void this.read(b);
    this.m.carry({ kind: 'board', id: b.word, up: 1.62, ahead: 0, follow: (x, y, z) => { if (b.at !== 'hand') return; b.pos.set(x, y, z); b.yaw = 0; b.lean = 0; this.show(b); } });
  }
  /** The letters say themselves; what she knows stands under them (the interface shows it). */
  private async read(b: Board): Promise<void> { this.m.g.saw(b.word, 'board'); for (const l of b.lamps) { audio.beat(l.char, 0.5); void this.m.glow(l, 0.8, 0.1).then(() => this.m.glow(l, 0, 0.5)); await this.m.ctx.wait(0.15); } }
  /** Whatever she carries goes back into the snow. */
  put(): void { const c = this.m.hand; if (!c || c.kind !== 'board') return; const b = this.boards.find((x) => x.word === c.id)!; this.m.drop(); b.at = 'heap'; void this.move(b, b.home, (this.boards.indexOf(b) % 2 ? -1 : 1) * 0.05, 0.30, 0.8, 0.9); }

  /** At a stall: hang, swap, or take down. */
  async at(i: number): Promise<void> {
    const m = this.m, h = m.hand, here = this.boards.find((b) => b.at === i) ?? null;
    if (h && h.kind !== 'board') { void m.chika.play('huh'); return; }
    if (!h) { if (!here) { audio.sfx('hover'); return; } this.set.take(String(i)); await this.lift(here); m.g.progress(); return; }
    const b = this.boards.find((x) => x.word === h.id)!; m.drop();
    if (here) { this.set.take(String(i)); here.at = 'heap'; void this.move(here, here.home, 0.05, 0.30, 0.9, 1.4); }
    this.set.put(String(i), b.word); b.at = i; void m.her.play('hang'); await this.move(b, this.spot(i), stallYaw(i), 0, 0.6, 0.5); audio.sfx('hang'); m.g.saw(b.word, `hook`);
    m.g.progress();
    if (this.set.full) { await m.ctx.wait(0.5); if (this.set.full && !this.busy) await this.walk(); return; }
    void m.ctx.wait(0.8).then(() => { if (!m.hand && !this.busy && !this.done && !m.ctx.app.input.locked) void m.ctx.cam.play('walk', 1.6); }); // the other boards lie in the snow behind her: step back and show them
  }

  /** Chika walks the row. */
  private async walk(): Promise<void> {
    const m = this.m, { ctx } = m, c = m.chika; this.busy = true;
    await m.film(async (free) => {
      void ctx.cam.play('main', 1.6); await ctx.wait(0.5); audio.sfx('switch'); const v = this.set.judge(); store.save();
      if (v.right) { await this.right(free); return; }
      void c.walkTo([-2.6, 0, -1.2], { speed: 3.2 }).then(() => c.turnTo([0, -8]));
      // the lamps flicker once, then everything is dark again. Nobody says why
      for (const k of [0.7, 0.1, 0.5, 0]) { for (const b of this.boards) m.lit(b.lamps, k); for (let i = 0; i < this.n; i++) m.L.on[G.stall0 + i] = k * 0.8; await ctx.wait(0.09); } audio.sfx('buzz');
      void m.say('chika', 'アレ？', { act: 'huh' }); await ctx.wait(1.3);
      if (v.drop !== null) { const b = this.boards.find((x) => x.at === Number(v.drop)); this.set.take(v.drop); if (b) { audio.sfx('clank'); b.at = 'heap'; await this.move(b, [b.pos.x, 0.4, -5.2], 0.4, 0.9, 0.55, 0.05); audio.sfx('pof'); await ctx.wait(0.4); await this.move(b, b.home, 0.05, 0.30, 0.9, 1.2); } }
      await ctx.cam.play('walk', 1.6);
    });
    this.busy = false; m.g.progress();
  }
  /** One after the other the four are lit, quickly; the conductor is content with all of them at once, and then the light runs along its string to the tree. */
  private async right(free: () => void): Promise<void> {
    const m = this.m, { ctx } = m, order = this.wares.map((_, i) => i).sort((a, b) => P.stalls[a][0] - P.stalls[b][0]), c = m.chika;
    m.mark('stalls'); void m.give('トマト', onStall(order[0], [0, 1.5, 0]), { seconds: 4.0, reach: 34 }); void ctx.cam.play('main', 1.6);
    void c.walkTo([-2.6, 0, -1.2], { speed: 3.2 }).then(() => c.turnTo([0, -8])).then(() => { void c.play('yoshi'); void m.say('chika', 'ヨシ！', { hold: 1.0, romaji: 'yoshi!' }); });
    for (const i of order) { const b = this.boards.find((x) => x.at === i)!; void m.spell(b.lamps, { step: 0.09 }); this.shine(i, true); await ctx.wait(0.34); }
    audio.cue('word'); m.g.confirm(this.wares, 'stalls', { quiet: true }); await ctx.wait(0.4); free();
    this.strung?.(0);
  }
  /** A string of lights has something to shine for: 0 stalls, 1 Moka, 2 words. */
  strung: ((n: 0 | 1 | 2) => void) | null = null;
  /** A sign that is right again lights its stall at once: the window, two lanterns, the snow in front. If she takes a letter away, the lamps go out; the colour stays. */
  shine(i: number, on: boolean, now = false): void {
    const { ctx, L } = this.m, r = ctx.reveal, w = C.stall0 + i, l = C.litStall0 + i, g = G.stall0 + this.rank[i], at = onStall(i, [0, 1.6, 0.6]);
    if (now) { if (on) { r.set(w, 1); r.set(l, 1); L.set(g, 1); } return; }
    if (on) { if (!r.isOpen(w)) void r.flood(w, at, { seconds: 1.5, reach: 7 }); if (!r.isOpen(l)) void r.flood(l, at, { seconds: 0.9, reach: 7 }); } else r.set(l, 0);
    if ((L.on[g] > 0.5) !== on) void L.fade(g, on ? 1 : 0, 0.5);
  }

  private sale(): void { // 売 on every counter: a small gold sign. For sale
    for (let i = 0; i < this.n; i++) { const p = onStall(i, STALL.sale); this.m.g.sign({ id: `sale.${i}`, where: i < 2 ? `sale.${i}` : 'sale', text: '売', at: p, size: 0.2, yaw: stallYaw(i), lean: 0.3, style: 'paint', notice: 5 }); }
  }
  restore(): void { if (!this.done) return; this.m.ctx.reveal.set(C.stalls, 1); for (let i = 0; i < this.n; i++) this.shine(i, true, true); this.boards.forEach((b, j) => { const i = this.wares.indexOf(b.word); void j; this.hangNow(b, i); this.m.lit(b.lamps, 1); }); }
}
/** Dark paper in front of warm paper. */
const SCREEN = /* glsl */ `
{ float cut = texture(tCut, vT).a, a = uOn[${G.stall0} + int(vI + .5)] * (.96 + .04 * sin(uTime * 5. + vI * 2.));
  vec2 q = fract(vec2(vT.x * 3., vT.y * 2.)) - .5; vec3 paper = vec3(.96, .92, .82) * (.95 + .08 * nf.g), glow = mix(vec3(1., .70, .34), vec3(1., .90, .66), exp(-dot(q, q) * 5.));
  vec3 off = mix(vec3(.36, .42, .55), vec3(.07, .08, .13), cut), on2 = mix(glow * 1.06, vec3(.20, .085, .05), cut);
  C = uNight.x > .02 ? mix(shine(off, N, W), shine(on2 * mix(vec3(.60, .38, .24), vec3(1.), min(a, 1.)), N, W), smoothstep(0., .3, a)) : mix(paper, vec3(.2, .16, .16), cut); tone = max(tone * .4, cut * .86) * (1. - a * .8); lum = 0.; }`;
