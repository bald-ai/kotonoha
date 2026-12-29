/**
 * III-4, the little stalls for whoever comes from the lamp street: she has given these words to these pictures twice already. This time the signs hang, but the
 * lamplighter with the bad memory has hung them, and one letter of every word sits in another one: バナト, トマブ, ナーツ … Click a lamp, click another one, and
 * the two change places. No walking, no carrying: spelling. Two signs are hers; then the other lamps have understood how it goes, and hop home by themselves.
 * (Without the lamp street there are boards in the snow: a3s4.stalls.ts.)
 */
import { audio } from '../audio/index.ts';
import type { Light } from '../core/fx';
import { store } from '../core/store';
import { fx } from '../fx';
import type { V3 } from '../kit/geo';
import type { Lamp } from './a3s4.lamps';
import type { Market } from './a3s4.market';
import { arrange, decent } from './a3s4.mix';
import { shots } from './a3s4.plan';

export interface Sign { word: string; lamps: Lamp[] }
interface Slot { s: number; i: number; at: V3; yaw: number; size: number }
export class Mixed {
  private readonly slots: Slot[] = []; private held: Slot | null = null; private busy = false; private readonly save: number[]; private readonly all: Lamp[];
  onDone: (() => Promise<void>) | null = null;
  constructor(readonly m: Market, readonly signs: readonly Sign[], private readonly shine: (sign: number, ok: boolean, now: boolean) => void) {
    this.all = signs.flatMap((s) => s.lamps); const words = signs.map((s) => s.word), saves = store.section('mixed', () => ({}) as Record<string, number[]>), key = words.join(); let q = saves[key];
    if (!q || q.length !== this.all.length) saves[key] = q = arrange(words, m.env.name); // lamp q[k] sits in place k
    this.save = q; let k = 0; signs.forEach((s, j) => { s.lamps.forEach((l, i) => { this.slots.push({ s: j, i, at: [l.pos.x, l.pos.y, l.pos.z], yaw: l.yaw, size: l.size }); }); });
    signs.forEach((s) => { for (let i = 0; i < s.lamps.length; i++) s.lamps[i] = this.all[q[k++]]; }); this.slots.forEach((t) => this.seat(t));
    signs.forEach((x, j) => { if (this.right(j)) { this.shine(j, true, true); for (const l of x.lamps) { l.lit = 0.8; l.touch(); } } });
    this.build();
  }
  private lamp(t: Slot): Lamp { return this.signs[t.s].lamps[t.i]; }
  private seat(t: Slot): void { const l = this.lamp(t); l.pos.set(...t.at); l.yaw = t.yaw; l.size = t.size; l.lean = 0; l.roll = this.fits(t) ? 0 : (t.i % 2 ? 0.1 : -0.1); l.touch(); }
  private want(t: Slot): string { return [...this.signs[t.s].word][t.i]; }
  private fits(t: Slot): boolean { return this.lamp(t).char === this.want(t); }
  private right(s: number): boolean { return this.signs[s].lamps.map((l) => l.char).join('') === this.signs[s].word; }
  get solved(): boolean { return this.signs.every((_, s) => this.right(s)); }
  /** Two signs say what they should: she has shown how it goes, the rest is no riddle any more. */
  private get shown(): boolean { return this.signs.filter((_, s) => this.right(s)).length >= Math.min(2, this.signs.length); }
  /** An old climb may stand behind that point: as soon as the place is open the others go home. */
  resume(): void { const { ctx } = this.m; if (this.open && this.shown) void ctx.wait(2.6).then(async () => { if (this.m.her.pos.x < -12.5) await this.m.goTo([-8.4, 0, 3.3], undefined, 4.2); /* (left before the arch: first she comes in, then the picture goes to the stalls) */ if (!ctx.gone && this.open && !this.busy && this.shown) void this.others(); }); }
  get open(): boolean { return this.m.is('arch') && !this.m.is('stalls'); }

  private build(): void {
    const { ctx, g } = this.m, m = this.m;
    // Where one has to look: over every sign that is still wrong a warm light breathes, over its middle and above the letters, so that none of them looks like the wrong one. (The letters on the tree are much bigger, and nothing is wrong with them.)
    this.signs.forEach((_, j) => { const own = this.slots.filter((t) => t.s === j), mid = (k: 0 | 1 | 2): number => own.reduce((a, t) => a + t.at[k], 0) / own.length; this.bad.push(!this.right(j)); this.glows.push(ctx.light([mid(0), mid(1) + 0.62, mid(2) - 0.20], { r: 2.4, color: '#ffc06a' })); this.glows[j].power = 0; this.warm.push(0); });
    let beat = 0; ctx.onUpdate((dt) => { const open = this.open; beat += dt; for (let j = 0; j < this.glows.length; j++) { const k = this.warm[j], to = open && this.bad[j] ? 1 : 0; if (!to && k <= 0) continue; const n = (this.warm[j] = Math.max(0, k + (to - k) * Math.min(1, dt * 2.2) - (to ? 0 : 0.002))); this.glows[j].power = n * (0.80 + 0.20 * Math.sin(beat * 2.3 + j * 0.9)); } });
    this.slots.forEach((t, k) => ctx.interact({ id: `mix:${k}`, at: t.at, r: 0.25, remote: true, priority: 0.35, under: true, get sign() { return ''; }, when: () => this.open && !this.busy && !m.hand, use: () => this.click(t) }));
    for (const [k, t] of this.slots.entries()) { const d = ctx.items.get(`mix:${k}`)!.def, self = this; Object.defineProperty(d, 'sign', { get: () => self.lamp(t).char }); }
    ctx.onUpdate((dt) => { if (this.near && (m.her.walking || !this.open) && !ctx.app.input.locked) { this.near = false; if (this.open) void ctx.cam.play('walk', 1.5); } const h = this.held; if (!h) return; this.t += dt; const l = this.lamp(h); l.pos.set(h.at[0], h.at[1] + 0.20 + 0.025 * Math.sin(this.t * 4), h.at[2] + 0.16); l.roll = 0.16 * Math.sin(this.t * 5); l.touch(); });
    const wrong = (): Slot | null => this.slots.find((t) => !this.fits(t)) ?? null, home = (t: Slot): Slot | null => this.slots.find((x) => !this.fits(x) && this.want(x) === this.lamp(t).char) ?? null;
    g.hint({ id: 'stalls', about: { verb: 'spell', needs: 'the words of the lamp street and the pictures in the windows; every sign has one letter of another one', kanji: '売 on every counter: for sale', funny: 'the robot is proud of バナト and トマブ, and reads them out loud' }, open: () => this.open, goal: () => 'goal.3-4.k',
      look: () => { const t = wrong(); return t ? { at: t.at, thing: 'sign over the small stall' } : null; }, think: () => { const t = wrong(), h = t && home(t); if (!t || !h) return null; for (const x of [t, h]) void this.sway(x); return { a: t.at, aName: 'crooked lamp', b: h.at, bName: 'other crooked lamp' }; }, show: async () => { if (this.busy) return; if (this.held) { const h = this.held; this.held = null; this.seat(h); } const t = wrong(), h = t && home(t); if (t && h) await this.swap(t, h); } });
  }
  private readonly glows: Light[] = []; private readonly warm: number[] = []; private readonly bad: boolean[] = [];
  private t = -0; /** The camera is at the row. */ private near = false; private told = false; private swapped = false;
  /** The picture goes to the row, and the first time two lamps show what one can do with them. */
  look(): void { const { ctx, goods, g } = this.m; if (!this.told) { this.told = true; const a = this.slots.find((t) => !this.fits(t)), b = a && this.slots.find((s) => !this.fits(s) && this.want(s) === this.lamp(a).char); if (a && b) g.show('swap', { how: 'press', to: [`mix:${this.slots.indexOf(a)}`, `mix:${this.slots.indexOf(b)}`], until: () => this.swapped || !this.open, after: 0.9 }); } if (this.near) return; this.near = true; const w = goods.words.length > 4 ? 23.6 : 19.2; void ctx.cam.play({ ...shots.row, frame: [w, (w * 9) / 16] }, 1.3); }
  private async sway(t: Slot): Promise<void> { const l = this.lamp(t), r = l.roll; await this.m.ctx.tween(2.2, (k) => { if (this.held === t || this.lamp(t) !== l) return; l.roll = r + Math.sin(k * 26) * 0.35 * (1 - k); l.touch(); }); }

  private async click(t: Slot): Promise<void> {
    const h = this.held, l = this.lamp(t); if (h === t) { this.held = null; audio.sfx('unhang'); this.seat(t); void this.m.glow(l, 0, 0.3); return; }
    this.look(); if (!h) { this.held = t; this.t = 0; audio.sfx('screw', { gain: 0.7 }); audio.beat(l.char, 0.8, this.m.pan(t.at[0])); void this.m.glow(l, 1, 0.15); this.m.g.saw(l.char, 'mixed'); return; }
    this.held = null; await this.swap(h, t); this.m.g.progress();
  }
  private async swap(a: Slot, b: Slot): Promise<void> {
    const { m } = this, { ctx } = m, x = this.lamp(a), y = this.lamp(b), far = Math.abs(a.at[0] - b.at[0]); this.busy = true; this.swapped = true; audio.sfx('screw'); audio.sfx('whoosh', { gain: 0.35, pitch: 4 });
    try {
      const ka = this.slots.indexOf(a), kb = this.slots.indexOf(b); [this.save[ka], this.save[kb]] = [this.save[kb], this.save[ka]]; this.signs[a.s].lamps[a.i] = y; this.signs[b.s].lamps[b.i] = x; store.touch(); void m.glow(y, 1, 0.15); void m.glow(x, 1, 0.15);
      const s = 0.55 + Math.min(0.5, far * 0.04); await Promise.all([x.fly({ at: b.at, yaw: b.yaw, size: b.size }, s, 0.55 + far * 0.05), y.fly({ at: a.at, yaw: a.yaw, size: a.size }, s, 0.25)]); this.seat(a); this.seat(b); audio.sfx('screw', { gain: 0.6 });
    } finally { this.busy = false; }
    const said = Promise.all([...new Set([a.s, b.s])].map((k) => this.read(k))); // (both signs say themselves while she takes the next lamp)
    if (this.shown && this.open) { this.busy = true; void said.then(() => this.others()); } // (not waited for: she walks on while the lamps do the rest)
  }
  /**
   * The idea was hers, and now they have it, too: the lamps that still hang wrong begin to wriggle, look round for each other, jump at the same moment, bump into each other in the
   * air, bow, and each lands where it belongs. Whoever hung them is amazed. Nobody's hands are tied meanwhile.
   */
  private async others(): Promise<void> {
    const { m } = this, { ctx } = m, from = this.slots.filter((t) => !this.fits(t)), free = from.slice(), to = from.map((t) => { const c = this.lamp(t).char, k = free.findIndex((x) => this.want(x) === c); return free.splice(k, 1)[0]; }), l = from.map((t) => this.lamp(t)), n = l.length; this.busy = true; if (this.held) { const h = this.held; this.held = null; this.seat(h); }
    try {
      if (n) {
        this.look(); const roll = l.map((x) => x.roll); await ctx.wait(0.25); audio.sfx('screw', { gain: 0.5, pitch: 3 }); audio.sfx('tok', { gain: 0.4, pitch: 6, delay: 0.3 });
        await ctx.tween(0.75, (k) => { l.forEach((x, i) => { x.roll = roll[i] + Math.sin(k * 30 + i * 2) * 0.32 * k; x.pos.y = from[i].at[1] + 0.05 * Math.abs(Math.sin(k * 19 + i)); x.touch(); }); }, (k) => k);
        const save = from.map((t) => this.save[this.slots.indexOf(t)]); to.forEach((x, i) => { this.save[this.slots.indexOf(x)] = save[i]; this.signs[x.s].lamps[x.i] = l[i]; }); store.touch(); for (const x of l) void m.glow(x, 1, 0.15);
        const mid = (from.reduce((a, t) => a + t.at[0], 0)) / n, y = Math.max(...from.map((t) => t.at[1])) + 1.15, z = from[0].at[2] + 0.55; audio.sfx('whoosh', { gain: 0.45, pitch: 4 }); if (m.giant) m.giant.k.lookAt([mid, y, z]);
        await Promise.all(l.map((x, i) => x.fly({ at: [mid + (i - (n - 1) / 2) * 0.62, y, z], yaw: 0, size: from[i].size * 1.15 }, 0.55, 0.35))); audio.sfx('boing', { pitch: 5 }); fx.sparkle([mid, y + 0.1, z + 0.1], { size: 1.0, quiet: true }); void m.say('chika', 'アレ？', { act: 'surprise', hold: 0.7 });
        await ctx.tween(0.34, (k) => { l.forEach((x, i) => { x.roll = (i % 2 ? 1 : -1) * 0.5 * Math.sin(k * Math.PI); x.pos.y = y + 0.22 * Math.sin(k * Math.PI); x.touch(); }); });
        await Promise.all(l.map(async (x, i) => { await ctx.wait(i * 0.09); await x.fly({ at: to[i].at, yaw: to[i].yaw, size: to[i].size }, 0.6, 0.5); audio.sfx('screw', { gain: 0.6, pitch: i }); this.seat(to[i]); })); await Promise.all([...new Set(to.map((x) => x.s))].map((s) => this.read(s)));
      }
      if (this.solved && this.open) await this.onDone?.();
    } finally { this.busy = false; }
  }
  private reads = 0;
  /** A changed sign says itself. In order: it stays lit a little, the picture is glad. Not in order: whoever hung it reads it out, not at all ashamed. */
  private async read(s: number): Promise<void> {
    const { m } = this, { lamps } = this.signs[s], ok = this.right(s), text = lamps.map((l) => l.char).join(''), at = lamps[Math.floor(lamps.length / 2)].pos; m.g.saw(text, 'mixed'); this.bad[s] = !ok; await m.spell(lamps, { step: 0.13, stay: false, gain: 0.7 });
    if (ok) { audio.yes(this.signs.filter((_, k) => this.right(k)).length, this.signs.length, { pan: m.pan(at.x) }); fx.gold([at.x, at.y + 0.25, at.z + 0.1], { n: 14, quiet: true }); for (const l of lamps) void m.glow(l, 0.8, 0.4); this.shine(s, true, false); return; }
    this.shine(s, false, false);
    if (m.giant && decent(text) && this.reads++ < 3) { m.giant.k.lookAt([at.x, at.y, at.z]); m.giant.say(`${text}…`); }
  }
}
