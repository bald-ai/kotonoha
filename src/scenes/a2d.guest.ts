/**
 * "And me?" Everything in this wood has its name on a plate. One plate has nothing on it: when they have written the name that she found out in III-4 (never
 * before: until then a name is the secret of the letter), he puts it into the grass, looks at it, and looks at her. Whoever touches it may write a name with a
 * pencil, any name in any language. It is spelled the way it sounds (lang/names.ts, the same as on the envelope), and they are it before the moon, sign by sign,
 * while the plates come up one after the other. Nobody asks for it and no hint speaks of it.
 * What nobody here can read is answered with the one sign that they can always write.
 */
import { audio } from '../audio/index.ts';
import { store } from '../core/store';
import { fx } from '../fx';
import { game } from '../game/game';
import { str } from '../game/strings';
import type { V3 } from '../kit/geo';
import { nameReadings } from '../lang/names';
import { toRomaji } from '../lang/romaji';
import { AT, land, SEATS } from './a2d.plan';
import type { Row } from './a2d.plates';
import type { Play } from './a2d.play';

/** So many plates are ready; and so many names are kept as pictures. */
const MOST = 10, ALBUM = 6;
/** At the foot of the hill: the right end of every name, left of her; and the plate with nothing on it, on her other side. Size of a plate, and how long its legs are. */
const RIGHT = 2.05, BARE = 4.75, Z = -11.35, SIZE = 0.68, LEGS = 0.66;

/** What they can write of it: '' = nothing. Two names are two words; when that is too long, the first one will do. */
export function spelled(kana: string): string { const all = kana.split('・').filter(Boolean); let w = all.join('・'); while (all.length > 1 && [...w].length > MOST) { all.pop(); w = all.join('・'); } return [...w].slice(0, MOST).join(''); }
/** Peter is ペテル in Bratislava, ピーター in London: every customary way to write it, the likeliest first. What only the rules say counts when nobody knows the name. */
export function ways(text: string): string[] { const all = nameReadings(text), known = all.filter((r) => r.source === 'table'), l = (known.length ? known : all.slice(0, 1)).map((r) => spelled(r.kana)).filter(Boolean); return [...new Set(l)]; }

export class Guest {
  /** The last name, and the plate that waits for the next one. */
  private readonly row: Row; private readonly bare: Row; private readonly walls: { on: boolean }[]; private asking = false;
  constructor(readonly p: Play, private readonly free: () => boolean, private readonly busy: (on: boolean) => void) {
    const { plates, ctx } = p, y = land(RIGHT - 2, Z), y1 = land(BARE, Z), when = (): boolean => p.is('guest') && this.free();
    this.row = plates.row({ id: 'name', text: 'ン'.repeat(MOST), at: [RIGHT, y + LEGS, Z], size: SIZE, legs: LEGS, floor: y - 0.12, shown: 0, when });
    this.bare = plates.row({ id: 'guest', text: 'ン', at: [BARE, y1 + LEGS, Z], size: SIZE, legs: LEGS, floor: y1 - 0.12, shown: 0, when }); plates.blank(this.bare);
    const old = plates.taken; plates.taken = (r, i) => { if (r === this.bare) void this.ask(); else if (r === this.row) void this.again(); else old(r, i); };
    this.walls = [[-6.4, RIGHT + 0.1], [BARE - 0.45, BARE + 0.45]].map(([a, b]) => ctx.nav.block([[a, -12.3], [b, -12.3], [b, Z + 0.35], [a, Z + 0.35]], { on: false }));
  }
  /** Metres that so many signs take. */
  private wide(text: string): number { const n = [...text.replace(/・/g, '')].length, gaps = [...text].length - n; return n * SIZE * 1.144 + gaps * SIZE * 0.42; }
  /** The first n signs of it, each where it will stand in the end. */
  private hang(text: string, n = 99): void {
    const part: string[] = []; for (const c of text) { if (c !== '・' && n-- <= 0) break; part.push(c); } const now = part.join('').replace(/・$/, ''); this.row.show = this.row.shown = now ? 1 : 0;
    this.row.off.x = this.wide(now) / 2 - this.wide(text); this.p.plates.write(this.row, (now || 'ン').replace(/・/g, ' '));
  }
  private stand(): void { for (const w of this.walls) w.on = true; this.p.ctx.nav.touch(); }
  /** Are they there already? Then the name that was written last stands there, too. */
  settle(): void { if (!this.p.is('guest')) return; this.stand(); this.bare.show = this.bare.shown = 1; this.p.plates.blank(this.bare); const l = this.last(); if (l) this.hang(l.name); }
  private last(): { text: string; name: string } | null { const text = String(store.get('a2d.guest.text') ?? ''), name = String(store.get('a2d.guest.name') ?? ''); return name ? { text, name } : null; }
  /** They have written her name. And who is sitting beside her? */
  async offer(): Promise<void> {
    const { p } = this, { ctx, g, him } = p; if (p.is('guest')) return; const at: V3 = [BARE, land(BARE, Z) + 0.7, Z]; him.lookAt(at); await ctx.wait(0.6);
    g.mark('guest'); this.stand(); this.bare.show = 1; p.plates.blank(this.bare); p.pon(at, 0.8, 7); audio.sfx('xylo', { pitch: 12, gain: 0.6 }); p.plates.shake(this.bare, 1); await ctx.wait(1.5); him.lookAt(p.her); await ctx.wait(1.4); him.lookAt(null);
  }
  /** One line for a pencil. Whoever walks away has not been asked. */
  private async ask(): Promise<void> {
    const { p } = this, { ctx, her } = p; if (this.asking || !this.free()) return; this.asking = true; game.ui.nudge(null); p.plates.shake(this.bare, 0.5); audio.sfx('page', { gain: 0.4 }); void her.turnTo([BARE, Z]);
    let text: string | null; try { text = await game.ui.choose({ at: { pos: this.bare.mid, lift: 0.45 }, options: [{ id: 'write', text: str('d2.guest.go') }], line: { max: 28, hint: str('d2.guest.line') } }); } finally { this.asking = false; } if (text) await this.write(text, ways(text)[0] ?? '');
  }
  /** A click on the name: they climb down and are it once more, the way it is written somewhere else, if there is such a place. */
  private async again(): Promise<void> { const l = this.last(); if (!l) return; const all = ways(l.text); await this.write(l.text, all[(all.indexOf(l.name) + 1) % all.length] ?? l.name); }
  /** For this everybody comes out, wherever he was hiding. */
  async all(): Promise<void> {
    const { p } = this, gone = p.band.here.map((h, i) => (h || i === 10 ? -1 : i)).filter((i) => i >= 0); if (!gone.length) return;
    await Promise.all(gone.map(async (i, k) => { await p.ctx.wait(k * 0.06); const x = SEATS[i][0]; p.pon([x, 0.7, -9.6], 0.7, k % 9); p.comes(i, [x, 0, -9.6]); await p.ctx.wait(0.5); await p.go(i); p.band.here[i] = true; }));
  }
  private async write(text: string, name: string): Promise<void> {
    const { p } = this, { ctx, g, her } = p, a = AT.audience, clack = (k: number): void => { audio.sfx('xylo', { pitch: 5 + k, gain: 0.5 }); }; if (ctx.gone || !this.free()) return; this.busy(true);
    if (name) { store.set('a2d.guest.text', text); store.set('a2d.guest.name', name); }
    await ctx.cutscene(async () => {
      this.row.show = 0; void ctx.cam.play('write', 1.4); await Promise.race([her.walkTo([a[0], a[1], a[2]], { speed: 3.4, face: AT.top }), ctx.wait(1.6)]); void her.play('lookup'); await this.all();
      if (!name) { await p.writers.hold('た', { each: () => { this.hang('た'); clack(0); }, whole: async () => { void g.tell('d2.guest.no', { again: true }); await ctx.wait(3.2); } }); return; } // nobody here has ever seen such letters
      const n = [...name.replace(/・/g, '')].length; await p.writers.hold(name, { slow: n > 6 ? 0.65 : 0.95, each: (k) => { this.hang(name, k + 1); clack(k); }, whole: async () => { fx?.gold([1.9, 5, -13], { n: 26, size: 3 }); audio.cue('word'); void her.play('delight'); this.keep(name); await ctx.wait(1.6); } });
      await Promise.race([p.says.all.say({ text: `${name.replace(/・/g, ' ')}！`, romaji: `${toRomaji(name).replace(/・/g, " ")}!` }, { now: true, hold: 1.4 }), ctx.wait(4)]);
    }, { skip: true });
    const l = this.last(); if (l) this.hang(l.name); else this.row.show = 0; this.busy(false); void ctx.cam.play('play', 2.0); g.progress();
  }
  /** Every name once, the first six. */
  private keep(name: string): void { const l = String(store.get('a2d.guest.all') ?? '').split(',').filter(Boolean); if (l.includes(name) || l.length >= ALBUM) return; store.set('a2d.guest.all', [...l, name].join(',')); this.p.g.keep(`guest${l.length}`, 'd2guest'); }
}
