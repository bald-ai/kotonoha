/**
 * III-4, string 1: who ordered what (docs/acts/act3.md §6.4). Moka can read katakana, but neither the stone sizes nor the river's little
 * words. So everybody has the wrong thing. Four rows on the board, four tables, nobody says which is whose. Two tables are hers (the children and the enormous
 * man stand first on the board); then Moka has seen how it goes and serves the third one himself.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { V2, V3 } from '../kit/geo';
import { C, P } from './a3s4.plan';
import { G } from './a3s4.lamps';
import type { Good, Goods, Item } from './a3s4.goods';
import type { FolkId } from './a3s4.folk';
import type { Market } from './a3s4.market';
import { BOARD, land, MOKA, onBoard, onMoka, TABLE_Y } from './a3s4.town';
import { HOME, on } from './a3s4.cast';

type Table = 'A' | 'B' | 'C' | 'D';
type Size = '大' | '中' | '小';
interface Thing { kind: Good; size?: Size }
const key = (t: Thing): string => t.kind + (t.size ?? '');
const SCALE: Record<Size, number> = { 大: 1, 中: 0.74, 小: 0.5 };
export const ROWS: readonly { table: Table; text: string; want: Readonly<Record<string, number>>; words: readonly string[] }[] = [
  { table: 'B', text: 'ココア 小 三つ', want: { cocoa小: 3 }, words: ['小', '三つ', 'ココア'] },
  { table: 'C', text: 'スープ 大 一つと トースト 三つ', want: { soup大: 1, toast: 3 }, words: ['大', '一つ', '三つ', 'スープ', 'トースト'] },
  { table: 'A', text: 'コーヒー 中 二つと ケーキ 一つ', want: { coffee中: 2, cake: 1 }, words: ['中', '二つ', '一つ', 'コーヒー', 'ケーキ'] },
  { table: 'D', text: 'アイス 一つ', want: { ice: 1 }, words: ['アイス', '一つ'] },
];
/** The three that have to be served; the snowman's ice is a gift. */
const THREE = ['A', 'B', 'C'] as const;
const WHO: Record<Table, readonly FolkId[]> = { A: ['she', 'he'], B: ['kidA', 'kidB', 'kidC'], C: ['big'], D: ['snowman'] };
const TAB: Record<Table, { word: number; lit: number; group: number }> = { A: { word: C.tabA, lit: C.litA, group: G.tabA }, B: { word: C.tabB, lit: C.litB, group: G.tabB }, C: { word: C.tabC, lit: C.litC, group: G.tabC }, D: { word: C.tabD, lit: C.litD, group: G.tabD } };
/** What stands on the tables when she arrives, because Moka has guessed. */
const WRONG: Record<Table, readonly Thing[]> = { A: [{ kind: 'cocoa', size: '小' }, { kind: 'cocoa', size: '小' }, { kind: 'cocoa', size: '小' }], B: [{ kind: 'soup', size: '大' }], C: [{ kind: 'coffee', size: '小' }], D: [{ kind: 'soup', size: '中' }] };
const NAME: Partial<Record<Good, string>> = { coffee: 'コーーー… ヒー。', cocoa: 'ココア…', soup: 'スープ…', cake: 'ケーキ…', toast: 'トースト…', ice: 'アイス…' };
const PLAIN: Partial<Record<Good, string>> = { coffee: 'コーヒー', cocoa: 'ココア', soup: 'スープ', cake: 'ケーキ', toast: 'トースト', ice: 'アイス' };

export class Orders {
  private readonly tray: { t: Thing; item: Item }[] = [];
  private plate!: Item;
  private readonly onTable: Record<Table, Item[]> = { A: [], B: [], C: [], D: [] };
  private readonly rowOn: { opacity: (k: number) => void; k: number; dim: number }[] = [];
  /** The board steps back while somebody asks her for her name: 0 as it is written .. 1 nothing on it. */
  still(k: number): void { for (const r of this.rowOn) { r.dim = 1 - k; r.opacity(r.k); } }
  private busy = false; private napping = false;
  constructor(readonly m: Market, readonly goods: Goods) {}
  get done(): boolean { return this.m.is('orders'); }
  private ok(t: Table): boolean { return this.m.is(`order.${t}`); }
  private spot(t: Table, i: number, n: number): V3 { const p = P[t], a = -0.5 + (i / Math.max(1, n)) * Math.PI * 2, r = n === 1 ? 0 : t === 'C' ? 0.34 : 0.32; return [p[0] + Math.sin(a) * r, land(p[0], p[2]) + TABLE_Y[t], p[2] + Math.cos(a) * r * 0.8]; }

  build(): void {
    const { ctx, g } = this.m, m = this.m;
    // ── the shelf: three rows, three sizes. What stands there never runs out
    const kinds: Good[] = ['coffee', 'cocoa', 'soup'], sizes: Size[] = ['大', '中', '小'];
    const near = (): boolean => m.is('arch') && !this.busy && this.close;
    kinds.forEach((kind, r) => sizes.forEach((size, c) => { const at = onMoka([MOKA.shelfX[c], MOKA.shelfY[r], MOKA.shelfZ + 0.02]); this.goods.add(kind, at, { size: SCALE[size], word: C.stand, yaw: P.mokaYaw + 0.4 }); this.pick(`${kind}${'LMS'[c]}`, { kind, size }, [at[0], at[1] + 0.16, at[2]], 0.24, near); }));
    for (const [kind, p, n] of [['cake', MOKA.cake, 1], ['toast', MOKA.toast, 3], ['ice', MOKA.ice, 1]] as const) {
      for (let i = 0; i < n; i++) { const q = onMoka([p[0] + (n > 1 ? (i - 1) * 0.16 : 0), p[1] + (kind === 'ice' ? 0.53 : kind === 'cake' ? 0.06 : 0.10) + i * 0.02, p[2]]); this.goods.add(kind, q, { size: kind === 'ice' ? 0.9 : 1, word: C.stand, yaw: P.mokaYaw + i * 0.5, lean: kind === 'ice' ? -0.2 : 0 }); }
      const at = onMoka([p[0], p[1] + 0.25, p[2]]); this.pick(kind, { kind }, at, 0.32, near);
    }
    // the marks above the columns, in gold
    sizes.forEach((s, c) => g.sign({ id: `size.${s}`, text: s, at: onMoka([MOKA.shelfX[c], MOKA.marksY, MOKA.shelfZ + 0.165]), size: 0.34, yaw: P.mokaYaw, style: 'paint', notice: 7 }));
    // ── the order board: enamel for the lanterns' letters, gold for the stone, a white brush for the river
    ROWS.forEach((row, r) => {
      const size = 0.214; let x = -BOARD.w / 2 + 0.22; const parts: { opacity: (k: number) => void }[] = [];
      let run = '', style = '';
      const flush = (): void => { if (!run) return; const n = [...run].length, col = style === 'k' ? '#a9d8ea' : style === 'h' ? '#f4efe2' : '#f0c35a'; const s = g.sign({ id: `row.${r}.${parts.length}`, where: `row.${r}`, text: run, at: onBoard([x + (n * size) / 2, BOARD.rowY[r], 0.075]), size: size * (style === 'k' ? 1.0 : 1.08), advance: 1 / (style === 'k' ? 1.0 : 1.08), yaw: BOARD.yaw, style: 'paint', color: col, notice: 6 }); parts.push(s); x += n * size; run = ''; };
      for (const c of row.text) { const k = c === ' ' ? '' : /[ァ-ヶー]/.test(c) ? 'k' : /[ぁ-ん]/.test(c) ? 'h' : 's'; if (k !== style || k === '') flush(); if (k === '') { x += size * 0.42; style = ''; continue; } style = k; run += c; } flush();
      const chalk = { k: 1, dim: 1, opacity: (k: number): void => { chalk.k = k; for (const s of parts) s.opacity(k * chalk.dim); } }; this.rowOn.push(chalk);
    });
    // banner, and the flag that is written downwards: here the long mark stands upright
    g.sign({ id: 'banner', text: 'サムイ？ コーヒー、ノム？', at: onMoka([MOKA.banner[0], MOKA.banner[1], MOKA.banner[2]]), size: 0.29, yaw: P.mokaYaw, style: 'paint', color: '#fff6e0', notice: 8 });
    const flag = m.small, F: V3 = [-3.72, 0, 1.25]; flag.paint({ word: C.stand }); flag.group(() => { flag.rod([0, 0, 0], [0, 3.1, 0], 0.03, { color: '#5c3b2a', kind: 'wood' }); flag.rod([0, 3.0, 0], [0.56, 3.0, 0], 0.02, { color: '#5c3b2a', kind: 'wood' }); flag.sheet(4, 12, (u, v) => [0.04 + u * 0.48, 2.96 - v * 1.9, Math.sin(v * 5 + u) * 0.02], { color: '#43150f', kind: 'matte', double: true, line: 'bold' }); }).rotY(P.mokaYaw).at(onMoka(F));
    g.sign({ id: 'flag', text: 'コーヒー', at: onMoka([F[0] + 0.28, 2.05, F[2] + 0.05]), size: 0.4, yaw: P.mokaYaw, vertical: true, advance: 1.08, style: 'paint', color: '#fff6e0', notice: 8 });

    // ── wrong things on the tables, and the tables themselves
    for (const t of ['A', 'B', 'C', 'D'] as Table[]) {
      WRONG[t].forEach((x, i) => { const it = this.goods.add(x.kind, this.spot(t, i, WRONG[t].length), { size: SCALE[x.size ?? '中'], word: TAB[t].word, yaw: i * 1.3 }); this.onTable[t].push(it); });
      const p = P[t], stand: V2 = t === 'A' ? [p[0], p[2] + 1.15] : t === 'B' ? [p[0] - 0.2, p[2] + 1.25] : t === 'C' ? [p[0] - 1.0, p[2] + 0.75] : [p[0] - 0.95, p[2] + 0.4];
      ctx.interact({ id: `table:${t}`, at: [p[0], land(p[0], p[2]) + 0.85, p[2] - 0.25], r: t === 'B' || t === 'C' ? 1.15 : 0.95, stand, when: () => m.is('arch') && !this.busy && !this.ok(t) && (t !== 'D' ? !this.shown : this.met), use: () => this.serve(t) });
      m.lamp(TAB[t].lit, false);
      ctx.light([p[0], 1.3, p[2] + 0.1], { r: 1.35, color: '#ffbf66', word: TAB[t].lit });
    }
    for (const x of [-2.0, 0.4, 2.2]) ctx.light(onMoka([x, 1.9, 0.9]), { r: 1.25, color: '#ffb860', word: C.litMoka });
    // ── the tray
    this.plate = this.goods.add('tray', [0, 0, 0], { hidden: true });
    for (let i = 0; i < 6; i++) { const pos = new Vector3(); this.slots.push(pos); ctx.interact({ id: `tray:${i}`, at: { pos }, lift: 0.06, r: 0.16, remote: true, priority: 0.5, when: () => this.close && !this.busy && i < this.tray.length, use: () => this.back(i) }); }
    ctx.interact({ id: 'moka', at: onMoka([MOKA.keeper[0], 1.75, 0.2]), r: 0.6, stand: this.stand, label: undefined, when: () => m.is('arch') && !this.busy, use: () => this.ask() });
    ctx.interact({ id: 'stand', at: onMoka([-0.6, 1.0, 1.0]), r: 1.6, stand: this.stand, priority: -0.3, when: () => m.is('arch') && !this.close && !(this.done && this.ok('D')), use: () => { /* she walks up to the counter, that is all */ } });
    const q = (x: number, z: number): V2 => { const p = onMoka([x, 0, z]); return [p[0], p[2]]; };
    ctx.zone([q(-2.6, 1.2), q(2.6, 1.2), q(2.6, 2.3), q(-2.6, 2.3)], { enter: () => { if (!m.is('arch')) return; this.close = true; m.picture = 'stall'; if (!ctx.app.input.locked) void ctx.cam.play('stall', 1.5); void this.arrive(); }, leave: () => { if (!this.close) return; this.close = false; m.picture = null; if (!ctx.app.input.locked) void ctx.cam.play(m.view, 1.5); } });
    ctx.onUpdate(() => { if (m.carries('tray')) m.place(); this.lean(); }); ctx.on('hover', (e) => { const t = e.id?.startsWith('table:') ? (e.id.slice(6) as Table) : null; this.link(t && !this.ok(t) ? t : null); });
    g.hint({ id: 'orders', count: () => ({ of: 2, done: this.served }), about: { verb: 'read an order', needs: '大 中 小 above the shelf; 一 二 三 from the milestones; how many people sit there, and how big they are', kanji: 'sizes and numbers are stone signs, Moka cannot read them', funny: 'children on coffee' }, open: () => m.is('arch') && !this.done && !this.shown, look: () => ({ at: onBoard([0, 1.4, 0]), thing: 'long board with four rows' }),
      think: () => { const t = this.next(); return t ? { a: onBoard([0, BOARD.rowY[ROWS.findIndex((r) => r.table === t)], 0]), aName: 'board', b: [P[t][0], 1, P[t][2]], bName: t === 'B' ? 'three children' : t === 'C' ? 'enormous man' : 'two at the small table' } : null; }, show: () => this.helpOut() });
  }
  /** Which row belongs to which table: while somebody points at a table, or has just been there with empty hands, its row stands out on the board and the others step back. */ private linked: Table | null = null;
  private link(t: Table | null): void {
    if (t === this.linked) return; this.linked = t; ROWS.forEach((r, i) => { const o = this.rowOn[i], own = this.ok(r.table) ? 0.28 : 1, a = o.k, b = !t || r.table === t ? own : own * 0.3; void this.m.ctx.tween(0.22, (k) => { if (this.linked === t && this.ok(r.table) === own < 1) o.opacity(a + (b - a) * k); }); });
  }
  private readonly slots: Vector3[] = [];
  private close = false; private met = false;
  private get stand(): V2 { const p = onMoka(MOKA.stand); return [p[0], p[2]]; }
  /** How many of the three tables have what they ordered. */ private get served(): number { return THREE.filter((t) => this.ok(t)).length; }
  /** Two of them: she has shown how it goes, the last one is no riddle any more. */ private get shown(): boolean { return this.served >= 2; }
  private next(): Table | null { for (const t of ['B', 'C', 'A'] as Table[]) if (!this.ok(t)) return t; return null; }
  private pick(id: string, t: Thing, at: V3, r: number, when: () => boolean): void { this.m.ctx.interact({ id: `take:${id}`, at, r, remote: true, priority: 0.4, when, use: () => this.take(t, at) }); }

  // ───────────────────────────────────────── the tray

  private layout(x: number, y: number, z: number, yaw: number): void { // up to four in one row, so that one can count them; more in two rows of three. A slice of toast stands on its edge
    const four = this.tray.length === 4;
    this.plate.pos.set(x, y, z); this.plate.yaw = 0; this.plate.size = 0.74; this.plate.show(); void yaw;
    this.tray.forEach((e, i) => { const c = i % 3, r = Math.floor(i / 3), px = four ? x + (i - 1.5) * 0.178 : x + (c - 1) * 0.235, pz = four ? z + 0.06 : z + (r - 0.5) * -0.2 + 0.02, up = e.t.kind === 'toast'; this.slots[i].set(px, y + 0.06, pz); if (!this.moving.has(e.item)) { e.item.lean = up ? -1.2 : 0; e.item.pos.set(px, y + (up ? 0.13 : 0.03), pz); e.item.touch(); } });
  }
  private readonly moving = new Set<Item>();
  private take(t: Thing, from: V3): void {
    const m = this.m; if (this.tray.length >= 6) { audio.sfx('no'); void m.chika.play('shake'); return; }
    if (m.hand && !m.carries('tray')) this.onEmptyHands?.();
    if (!m.carries('tray')) m.carry({ kind: 'tray', id: 'tray', up: 1.25, ahead: 0.06, wide: 0.36, /* over her head: whoever has to count must see the cups, from behind, too */ follow: (x, y, z, a) => this.layout(x, y, z, a) });
    const item = this.goods.add(t.kind, from, { size: t.size ? SCALE[t.size] : 1 }); this.tray.push({ t, item }); this.moving.add(item); m.place();
    const s = this.slots[this.tray.length - 1]; audio.sfx('tray', { pitch: this.tray.length }); void item.hop([s.x, s.y - 0.03, s.z], 0.45, 0.35).then(() => { this.moving.delete(item); });
    // Moka half wakes and names it. A second one of the same only gets a nod
    if (this.tray[this.tray.length - 2]?.t.kind === t.kind) void m.cast.moka.play('nod'); else void m.say('moka', NAME[t.kind] ?? '', { hold: 0.9, ...(t.kind === 'coffee' ? { romaji: 'kooo… hii.' } : {}), words: [] }); m.g.saw(PLAIN[t.kind] ?? '', 'moka'); if (!this.napping) { this.napping = true; void m.ctx.wait(0.2).then(() => { this.napping = false; }); }
    m.g.progress();
  }
  /** Lets her put down whatever else she carries. */
  onEmptyHands: (() => void) | null = null;
  private back(i: number): void { const e = this.tray[i]; if (!e) return; this.tray.splice(i, 1); audio.sfx('unhang'); const p = onMoka([-0.7, 1.7, -0.5]); void e.item.hop(p, 0.5, 0.4).then(() => this.goods.free(e.item)); if (!this.tray.length) this.clear(); else this.m.place(); }
  /** Everything back on the shelf: she needs her hands. */
  empty(): void { for (const e of this.tray.splice(0)) { const p = onMoka([-0.7, 1.7, -0.5]); void e.item.hop(p, 0.8, 1.4).then(() => this.goods.free(e.item)); } this.clear(); }
  private clear(): void { this.plate.hide(); if (this.m.carries('tray')) this.m.drop(); }

  // ───────────────────────────────────────── Moka

  private async arrive(): Promise<void> {
    const m = this.m, { ctx } = m; if (m.is('moka.met')) return; m.mark('moka.met'); void m.flood(C.stand, onMoka([1, 1.6, 0.3]), { seconds: 2.0, reach: 9 }); m.lamp(C.litMoka, true, onMoka([0, 1.8, 0.5])); this.lanterns(); // he wakes, and his kitchen with him
    if (m.street) { this.met = true; m.g.progress(); void (async () => { const mo = m.cast.moka; await ctx.wait(0.4); mo.lookAt(m.her); mo.settle('peer'); mo.shut = 0; await ctx.wait(0.6); void mo.play('laugh'); audio.sfx('fire', { gain: 0.3 }); void m.say('moka', 'コーヒー！', { act: 'wave', hold: 1.0 }); m.g.saw('コーヒー', 'mokasays'); if (!m.hand) void m.her.play('bow'); await ctx.wait(1.6); mo.lookAt(null); mo.settle('lean'); })(); return; } // they know each other from the lamp street: his last cup was there
    await m.film(async (free) => { // he sees her shiver and gives her his last cup; then he tries to read the envelope, and falls asleep over it
      const mo = m.cast.moka, h = HOME.moka; void m.her.play('shiver'); audio.sfx('snore'); await ctx.wait(0.7); mo.settle('peer'); mo.shut = 0; void m.say('moka', 'サムイ？ コーヒー、ノム？', { hold: 1.4 }); m.g.saw('コーヒー', 'mokasays'); await ctx.wait(1.1);
      void m.g.tell('s32.cup'); const cup = this.goods.add('coffee', onMoka([0.62, 1.2, 0.5]), { size: 0.74 }), p = m.her.pos; void mo.play('reach'); await cup.hop([p.x + 0.1, p.y + 0.66, p.z + 0.2], 0.8, 0.35); void m.her.play('bow'); await ctx.wait(0.8); this.goods.free(cup); audio.sfx('fire', { gain: 0.3 }); free();
      if (!m.is('bag')) { const e = this.goods.add('envelope', [p.x, p.y + 0.8, p.z + 0.2], { size: 1.1 }); await e.hop(onMoka([0.6, 1.85, 0.42]), 0.8, 0.3, { yaw: P.mokaYaw }); void mo.play('huh'); await ctx.wait(1.2); mo.settle('lean'); audio.sfx('snore'); await ctx.wait(1.4); audio.sfx('foxhop'); void m.g.fox.do('look'); await e.hop([p.x, p.y + 0.5, p.z], 0.35, 0.25); this.goods.free(e); }
      mo.settle('lean'); void h;
    });
    this.met = true; m.g.progress();
  }
  /** He reads a row aloud and leaves holes where the stone signs are. */
  private async ask(): Promise<void> {
    const m = this.m, open = ROWS.map((r, i) => ({ r, i })).filter((x) => !this.ok(x.r.table)); if (!open.length) { void m.say('moka', m.called.heard && this.reads++ % 2 ? 'モカ…' : 'コーヒー、ノム？', { act: 'yawn', hold: 1.8 }); await m.ctx.wait(1.2); return; }
    const { r, i } = open[this.reads++ % open.length]; this.rowOn[i].opacity(1);
    await m.say('moka', r.text.replace(/[大中小]|[一二三]つと?/g, '…').replace(/(… ?)+/g, '… '), { act: 'yawn', hold: 1.2, words: [] });
  }
  private reads = 0;

  // ───────────────────────────────────────── at a table

  private count(): Record<string, number> { const c: Record<string, number> = {}; for (const e of this.tray) c[key(e.t)] = (c[key(e.t)] ?? 0) + 1; return c; }
  private async serve(t: Table): Promise<void> {
    const m = this.m, { ctx } = m, who = WHO[t].map((w) => m.cast[w]);
    for (const w of who) w.lookAt(m.her);
    if (!m.carries('tray') || !this.tray.length) { // nothing to give: they show how they feel about what they have, and on the board their row stands out
      this.link(t); void ctx.wait(4).then(() => { if (this.linked === t) this.link(null); });
      if (t === 'A') { for (const w of who) void w.play('sigh'); } else if (t === 'B') { who.forEach((w, i) => { void ctx.wait(i * 0.15).then(() => w.play('look')); }); } else if (t === 'C') { audio.sfx('drum', { gain: 0.5, pitch: -6 }); void who[0].play('sigh'); } else void who[0].play('shiver'); await ctx.wait(1.0); for (const w of who) w.lookAt([P.moka[0], 1.6, P.moka[2]]); await ctx.wait(1.2); for (const w of who) w.lookAt(null); return; // … and where the right thing would come from
    }
    this.busy = true; await m.film(async (free) => {
      const p = P[t]; void ctx.cam.play({ look: [p[0], 1.5, p[2] - 0.4], frame: [9.4, 5.29], yaw: 0, pitch: 13, follow: 0 }, 0.9);
      void m.her.play('give'); await ctx.wait(0.25);
      const row = ROWS.find((r) => r.table === t)!, have = this.count(), good = Object.keys(row.want).length === Object.keys(have).length && Object.entries(row.want).every(([k, n]) => have[k] === n);
      const items = this.tray.map((e) => e.item), old = this.onTable[t];
      for (const x of old) x.hide();
      items.forEach((it, i) => { this.moving.add(it); void ctx.wait(i * 0.06).then(() => it.hop(this.spot(t, i, items.length), 0.42, 0.4, { lean: 0 })); }); audio.sfx('tray'); await ctx.wait(0.45 + items.length * 0.06);
      if (good) { this.right(t, items); this.busy = false; free(); await m.stay(2.6); return; } // the guests drink, laugh, light up. She is free to go for the next tray
      await this.wrong(t, have); for (const x of old) x.show(); for (const it of items) this.moving.delete(it); if (m.carries('tray')) m.place(); this.busy = false; free(); await m.stay(0.5);
    });
    this.busy = false; m.g.progress();
    if (this.shown && !this.done) void this.moka();
  }
  /** An old climb may stand behind that point: as soon as the place is open he serves the last table. */
  resume(): void { const { ctx } = this.m; if (this.m.is('arch') && this.shown && !this.done) void ctx.wait(1.6).then(() => { if (!ctx.gone) void this.moka(); }); }
  /**
   * Moka has watched her twice, and now he knows how it goes. He serves the last table himself, from his counter, through the air: the first cup is of the wrong size (the guests look
   * at it), it goes back, and then all of it comes, as it is written. Her hands are free meanwhile.
   */
  private serving = false;
  private async moka(): Promise<void> {
    const m = this.m, { ctx } = m, t = THREE.find((x) => !this.ok(x)), mo = m.cast.moka; if (this.serving || this.done) return; if (!t) { this.finish(); return; } this.serving = true;
    const want = ROWS.find((r) => r.table === t)!.want, all = Object.entries(want).flatMap(([k, n]) => Array.from({ length: n }, () => ({ kind: k.replace(/[大中小]/, '') as Good, size: /[大中小]/.exec(k)?.[0] as Size | undefined }))), who = WHO[t].map((w) => m.cast[w]), hand = (i = 0): V3 => onMoka([-0.15 + (i % 3) * 0.15, 1.55, 0.35]), first = all[0];
    await ctx.wait(1.1); if (ctx.gone) return; { const w = Math.abs(P[t][0] - P.moka[0]) + 8.5; void m.stay(4.6, { look: [(P[t][0] + P.moka[0]) / 2 + 0.3, 1.75, (P[t][2] + P.moka[2]) / 2 - 0.4], frame: [w, (w * 9) / 16], yaw: 5, pitch: 13, fov: 20, follow: 0 }, 1.1); } mo.settle('peer'); mo.shut = 0; mo.lookAt([P[t][0], 1, P[t][2]]); this.link(t); void m.say('moka', PLAIN[first.kind] ?? '', { act: 'reach', hold: 0.8, words: [] });
    { const odd = this.goods.add(first.kind, hand(), { size: SCALE[first.size === '大' ? '小' : '大'], word: C.stand }), p = this.spot(t, 0, 1); audio.sfx('whoosh', { gain: 0.35, pitch: 3, pan: m.pan(p[0]) }); await odd.hop([p[0], p[1] + 0.12, p[2] + 0.1], 0.6, 1.5); audio.sfx('tray', { pan: m.pan(p[0]) }); for (const w of who) { w.lookAt([p[0], 1, p[2]]); void w.play('huh'); } await ctx.wait(0.75); void mo.play('huh'); audio.sfx('boing', { gain: 0.6, pitch: 3 }); await odd.hop(hand(), 0.5, 1.3); this.goods.free(odd); }
    if (ctx.gone) return; void mo.play('reach'); for (const o of this.onTable[t]) o.hide();
    const items = all.map((x, i) => this.goods.add(x.kind, hand(i), { size: x.size ? SCALE[x.size] : 1, word: C.stand })); await Promise.all(items.map(async (it, i) => { await ctx.wait(i * 0.14); audio.sfx('whoosh', { gain: 0.25, pitch: 3 + i }); await it.hop(this.spot(t, i, items.length), 0.6, 1.4 + i * 0.12, { lean: 0 }); audio.sfx('tray', { pitch: i, pan: m.pan(P[t][0]) }); }));
    if (ctx.gone) return; this.right(t, items, false); mo.lookAt(null); mo.settle('lean'); this.link(null); this.serving = false; this.finish();
  }
  /** Right: it stands there, the lamp of the table comes on, its row on the board steps back. All of it at once. */
  private right(t: Table, items: Item[], hers = true): void {
    const m = this.m, { ctx } = m, i = ROWS.findIndex((r) => r.table === t), at: V3 = [P[t][0], 1, P[t][2]], who = WHO[t].map((w) => m.cast[w]);
    for (const it of items) { this.moving.delete(it); it.word = TAB[t].word; it.touch(); } for (const o of this.onTable[t]) this.goods.free(o); this.onTable[t] = items; if (hers) { this.tray.length = 0; this.clear(); }
    m.mark(`order.${t}`); if (t === 'D') audio.yes(); else audio.yes(this.served, 3, { pan: m.pan(at[0]) }); this.lanterns(); m.g.confirm([...ROWS[i].words], `table.${t}`, { at });
    m.lamp(TAB[t].lit, true, at); audio.sfx('fire', { gain: 0.6 }); void m.flood(TAB[t].word, at, { seconds: 1.9, reach: 6 }); if (t === 'B') void m.flood(C.kids, at, { seconds: 1.6, reach: 6 }); for (const w of who) w.flame = 1.15; void ctx.tween(0.7, (k) => this.rowOn[i].opacity(1 - 0.72 * k)); if (hers) void m.her.play('bow');
    who.forEach((w, k) => { void ctx.wait(k * 0.12).then(() => w.play(t === 'C' ? 'eat' : t === 'D' ? 'jump' : 'drink')).then(() => w.play(t === 'B' || t === 'D' ? 'jump' : 'laugh')); });
    if (t === 'D') { const hat = items[0]; void hat.hop([at[0] + 0.1, 1.42 + land(at[0], at[2]), at[2] - 0.78], 0.7, 0.4); }
  }

  /** A reaction shows how a guest feels, never which word was misread. */
  private async wrong(t: Table, have: Readonly<Record<string, number>>): Promise<void> {
    const m = this.m, { ctx } = m, has = (k: string): boolean => Object.keys(have).some((x) => x.startsWith(k)), row = ROWS.find((r) => r.table === t)!, want = row.want, kinds = (o: Readonly<Record<string, number>>): string => [...new Set(Object.keys(o).map((k) => k.replace(/[大中小]/, '')))].sort().join(), same = kinds(have) === kinds(want), sizesOk = Object.keys(have).sort().join() === Object.keys(want).sort().join(), who = WHO[t].map((w) => m.cast[w]);
    audio.sfx('no', { pan: m.pan(P[t][0]) });
    if (t === 'B' && has('coffee')) { await this.lap(); return; }
    if (t === 'A' && has('cocoa')) { for (const w of who) void w.play('drink'); await ctx.wait(1.2); for (const w of who) void w.play('laugh'); await ctx.wait(1.2); return; }
    if (t === 'D' && !has('ice')) { const s = who[0], x = s.pos.x; audio.sfx('boing'); void s.play('panic'); s.nav = null; await s.walkTo([x + 5.5, s.pos.y, s.pos.z], { free: true, speed: 5, face: 0 }); await ctx.wait(0.7); await s.walkTo([x, s.pos.y, s.pos.z], { free: true, speed: 2.4, face: HOME.snowman.yaw }); return; }
    if (same && !sizesOk) {
      if (t === 'B') { // one of them climbs into the big cup and looks out
        const k = m.cast.kidC, y = k.pos.y, [x, , z] = [k.pos.x, 0, k.pos.z]; audio.sfx('boing'); k.nav = null; k.settle('stand'); await ctx.tween(0.45, (q) => { k.pos.set(x + (P.B[0] - x) * q, y + TABLE_Y.B * q + Math.sin(q * Math.PI) * 0.5, z + (P.B[2] - z) * q); }); void k.play('look'); await ctx.wait(1.5); await ctx.tween(0.4, (q) => { k.pos.set(P.B[0] + (x - P.B[0]) * q, y + TABLE_Y.B * (1 - q) + Math.sin(q * Math.PI) * 0.4, P.B[2] + (z - P.B[2]) * q); }); k.settle('sit'); return;
      }
      if (t === 'C') { const it = this.tray.find((e) => e.t.size && e.t.size !== '大'); if (it) { void who[0].play('huh'); const b = who[0]; await it.item.hop([b.pos.x + 0.05, b.pos.y + b.top - 0.22, b.pos.z + 0.05], 0.6, 0.5); audio.sfx('pon'); await ctx.wait(1.4); } return; }
      for (const w of who) void w.play('huh'); await ctx.wait(1.6); return;
    }
    if (same) { // right things, wrong number: they hold up fingers, sideways. One, two, three fingers look exactly like 一 二 三
      const n = t === 'B' ? 3 : t === 'A' ? 2 : 1; who.forEach((w) => { w.digits = n; void w.turnTo(0); void w.play('fingers'); }); for (let i = 0; i < n; i++) { audio.sfx('tick', { delay: 0.35 + i * 0.5 }); } await ctx.wait(2.4); for (const w of who) void w.turnTo(HOME[WHO[t][who.indexOf(w)]].yaw); return;
    }
    if (t === 'C') { const b = who[0], it = this.tray[0]; if (it) { void b.play('look'); await it.item.hop([b.pos.x - 0.45, b.pos.y + 1.25, b.pos.z + 0.5], 0.5, 0.3); void b.play('huh'); await ctx.wait(1.5); } audio.sfx('drum', { gain: 0.5, pitch: -6 }); void b.play('sigh'); await ctx.wait(0.9); return; }
    for (const w of who) void w.play('look'); await ctx.wait(1.0); for (const w of who) void w.play('sigh'); await ctx.wait(1.3);
  }
  /** Three children on coffee. */
  private async lap(): Promise<void> {
    const m = this.m, { ctx } = m, kids = (['kidA', 'kidB', 'kidC'] as const).map((k) => m.cast[k]), a0 = kids.map((k) => Math.atan2(k.pos.x - P.B[0], k.pos.z - P.B[2]));
    for (const k of kids) void k.play('surprise'); audio.sfx('boing'); await ctx.wait(0.9);
    for (const k of kids) { k.nav = null; k.settle('run'); k.flame = 1.6; } audio.sfx('rocket', { gain: 0.5 });
    await ctx.tween(2.3, (q) => { const e = q * q * (3 - 2 * q); kids.forEach((k, i) => { const a = a0[i] + e * Math.PI * 8, r = 1.35; k.pos.set(P.B[0] + Math.sin(a) * r, k.pos.y, P.B[2] + Math.cos(a) * r); k.yaw = a + Math.PI / 2; k.walked += 0.12; k.gait = 1; }); }, (t) => t);
    for (const k of kids) { const id = k === m.cast.kidA ? 'kidA' : k === m.cast.kidB ? 'kidB' : 'kidC'; k.flame = 1; k.place(HOME[id].at, HOME[id].yaw); k.settle('dizzy'); } await ctx.wait(1.5); for (const k of kids) k.settle('sit');
  }
  /** The enormous man is polite: he leans away when she walks behind him, or he would hide her. */
  private lean(): void { const b = this.m.cast.big, p = this.m.her.pos, near = p.z < P.C[2] - 0.6 && p.z > P.C[2] - 6.5 && Math.abs(p.x - P.C[0]) < 1.5; b.g.hips.rz = 0; const t = near ? (p.x < P.C[0] ? -0.42 : 0.42) : 0; this.tilt += (t - this.tilt) * 0.08; b.body.j.hips.rz = this.tilt; }
  private tilt = 0;

  /** One lantern under his eaves for waking him, and one more for every table that has what it wanted. */
  private lanterns(): void { const { L } = this.m, k = this.served; L.on[G.moka] = 1; L.run[G.moka] = [0.3, 0.6, 0.8, 1][k]; }
  private finish(): void { const m = this.m; if (m.is('orders')) return; m.mark('orders'); void (async () => { if (!m.ctx.reveal.isOpen(C.stand)) { m.lamp(C.litMoka, true, onMoka([0, 1.8, 0.5])); void m.flood(C.stand, onMoka([0, 1, 0]), { seconds: 2.6, reach: 9 }); } m.L.set(G.moka, 1); void m.give('三', onMoka([0, 1, 0]), { seconds: 2.4, reach: 8 }); void m.say('moka', 'コーヒー、ヨシ…', { act: 'yawn', hold: 0.8 }); this.strung?.(1); })(); }
  strung: ((n: 0 | 1 | 2) => void) | null = null;
  /** The third help: the shelf hands out what the next open row asks for. */
  private async helpOut(): Promise<void> { const t = this.next(), m = this.m; if (!t) return; const want = ROWS.find((r) => r.table === t)!.want, have = this.count();
    if (Object.keys(want).length === Object.keys(have).length && Object.entries(want).every(([k, n]) => have[k] === n)) { const i = m.ctx.items.get(`table:${t}`)!; await m.goTo(i.def.stand as V2); await this.serve(t); return; } // the tray is right, it only has to be carried over
    if (this.tray.length) this.empty(); await m.goTo(this.stand); for (const [k, n] of Object.entries(want)) for (let i = 0; i < n; i++) { const size = /[大中小]/.exec(k)?.[0] as Size | undefined, kind = k.replace(/[大中小]/, '') as Good; this.take({ kind, ...(size ? { size } : {}) }, onMoka([-0.7, 1.7, -0.5])); await m.ctx.wait(0.35); } }

  restore(): void {
    const m = this.m; this.met = m.is('moka.met'); if (this.met) { m.ctx.reveal.set(C.stand, 1); m.lamp(C.litMoka, true); this.lanterns(); }
    for (const t of ['A', 'B', 'C', 'D'] as Table[]) if (this.ok(t)) {
      const i = ROWS.findIndex((r) => r.table === t); this.rowOn[i].opacity(0.28); m.ctx.reveal.set(TAB[t].word, 1); if (t === 'B') m.ctx.reveal.set(C.kids, 1); m.lamp(TAB[t].lit, true);
      for (const o of this.onTable[t]) this.goods.free(o); const l: Item[] = []; const w = ROWS[i].want, n = Object.values(w).reduce((a, b) => a + b, 0); let j = 0;
      for (const [k, c] of Object.entries(w)) for (let q = 0; q < c; q++) { const size = /[大中小]/.exec(k)?.[0] as Size | undefined; l.push(this.goods.add(k.replace(/[大中小]/, '') as Good, t === 'D' ? [P.D[0] + 0.1, 1.42 + land(P.D[0], P.D[2]), P.D[2] - 0.78] : this.spot(t, j, n), { size: size ? SCALE[size] : 1, word: TAB[t].word })); j++; } this.onTable[t] = l;
    }
    if (this.done) { m.ctx.reveal.set(C.moka, 1); m.ctx.reveal.set(C.stand, 1); m.lamp(C.litMoka, true); m.L.set(G.moka, 1); }
  }
}
void on;
