/**
 * IV-D: what flies. Brush marks over whoever makes a sound at the table (one sees who it was), and a stroke of wind that runs from the flag to whatever the word
 * has just changed. Everything comes from the pools of src/fx: nothing is made here while she plays, and every style is one constant.
 */
import type { MarkStyle } from '../fx/marks';
import { fx as magic } from '../fx';
import type { V3 } from '../kit/geo';
import type { Player, VerbId } from './a4d.band';
import type { Guests } from './a4d.guests';
import { DECK, KETTLE, PARASOL, SPRING, STONES, TABLE, type StemId } from './a4d.plan';

/** How tall they are where they sit. */
export const TALL: Readonly<Record<string, number>> = { guard: 2.05, child: 0.95, moka: 1.75, cat: 0.75, gama: 1.1, kachi: 1.3, chika: 1.7, day: 1.3, night: 2.3, karel: 8.7, tanuki: 1.15, dog: 0.85, ka: 0.9, e: 0.9, ru: 0.95 };
const SUMI = '#1b191d', GOLD = '#d79b2c', RED = '#b8321f';
const S = {
  note: { size: 0.21, life: 1.25, color: SUMI, from: 0.4, turn: 0.12 }, wave: { size: 0.42, life: 0.55, color: SUMI, from: 0.2, alpha: 0.65, lie: 'ground' }, left: { size: 0.20, life: 0.42, color: SUMI, from: 0.7, turn: 1.5, alpha: 0.8 }, right: { size: 0.20, life: 0.42, color: SUMI, from: 0.7, turn: -1.5, alpha: 0.8 },
  curl: { size: 0.32, life: 1.2, color: SUMI, from: 0.3, alpha: 0.6 }, crumb: { size: 0.035, life: 0.6, color: '#8a5a36', pull: 4.5, from: 1 }, glint: { size: 0.30, life: 0.5, color: GOLD, from: 0.1, alpha: 1 }, pop: { size: 0.26, life: 0.5, color: SUMI, from: 0.15, alpha: 0.75 }, spoon: { size: 0.075, life: 0.42, color: '#6d6a72', pull: 7, from: 1, stretch: 1.6, lie: 'flight' },
  snore: { size: 0.20, life: 1.9, color: SUMI, from: 0.15, alpha: 0.6 }, dot: { size: 0.045, life: 0.95, color: SUMI, from: 0.3 }, h0: { size: 0.13, life: 0.5, color: SUMI, from: 0.5, turn: 0.7, stretch: 1.3 }, h1: { size: 0.15, life: 0.5, color: SUMI, from: 0.5, turn: 0, stretch: 1.3 }, h2: { size: 0.13, life: 0.5, color: SUMI, from: 0.5, turn: -0.7, stretch: 1.3 },
  k0: { size: 0.30, life: 0.5, color: RED, from: 0.5, turn: 0.7, stretch: 1.3, alpha: 1 }, k1: { size: 0.34, life: 0.5, color: RED, from: 0.5, turn: 0, stretch: 1.3, alpha: 1 }, k2: { size: 0.30, life: 0.5, color: RED, from: 0.5, turn: -0.7, stretch: 1.3, alpha: 1 },
} as const satisfies Record<string, MarkStyle>;

/** One sound of the band: `k` is the how-manieth of its bar, `delay` when one hears it. */
export function seen(guests: Guests, other: { readonly x: number; readonly y: number; readonly z: number }, p: Player, verb: VerbId, v: number, k: number, delay: number): void {
  const id = p.ids[k % p.ids.length]; let x = other.x, y = other.y + 1.05, z = other.z; for (let i = 0; i < guests.list.length; i++) { const s = guests.list[i]; if (s.id !== id) continue; x = s.body.pos.x; y = s.at[1] + (TALL[id] ?? 1.2) + 0.12; z = s.body.pos.z + 0.1; break; }
  const m = magic, up = DECK.y + TABLE.h + 0.02, tz = Math.max(TABLE.out[2] - 0.3, Math.min(TABLE.out[2] + 0.3, z)), tx = Math.max(TABLE.out[0] - 3, Math.min(TABLE.out[0] + 3, x));
  switch (verb) {
    case 'utai': m.mark('note', x + 0.05, y + v * 0.07, z, 0.10, 0.55, 0, S.note, delay); break;
    case 'tataki': m.mark('ring', tx, up, tz, 0, 0, 0, S.wave, delay); m.mark('streak', tx - 0.06, up + 0.34, tz + 0.5, -0.5, 0.45, 0, S.k0, delay); m.mark('streak', tx + 0.30, up + 0.46, tz + 0.5, 0, 0.6, 0, S.k1, delay); m.mark('streak', tx + 0.66, up + 0.34, tz + 0.5, 0.5, 0.45, 0, S.k2, delay); break; // the same three strokes as on his paper
    case 'odori': m.mark('arc', x + (k % 2 ? 0.40 : -0.40), y - 0.35, z, 0, 0, 0, k % 2 ? S.left : S.right, delay); break;
    case 'nomi': m.mark('smoke', x, y, z, 0, 0.45, 0, S.curl, delay); break;
    case 'tabe': m.mark('dot', x, y - 0.35, z + 0.2, k % 2 ? 0.55 : -0.5, 1.1, 0.2, S.crumb, delay); m.mark('dot', x, y - 0.35, z + 0.2, k % 2 ? -0.25 : 0.3, 1.4, 0.2, S.crumb, delay); break;
    case 'warai': m.mark('streak', x - 0.22, y + 0.02, z, -0.25, 0.25, 0, S.h0, delay); m.mark('streak', x, y + 0.10, z, 0, 0.35, 0, S.h1, delay); m.mark('streak', x + 0.22, y + 0.02, z, 0.25, 0.25, 0, S.h2, delay); break;
    case 'mi': m.mark('glint', x + (k % 2 ? 0.22 : -0.2), y - 0.12, z + 0.1, 0, 0, 0, S.glint, delay); break;
    case 'ake': m.mark('ring', x, y - 0.1, z + 0.1, 0, 0.3, 0, S.pop, delay); break;
    case 'otoshi': m.mark('drop', tx + 0.15, up + 0.35, tz + 0.1, 0, 0, 0, S.spoon, delay - 0.05); m.mark('glint', tx + 0.15, up, tz + 0.1, 0, 0, 0, S.glint, delay + 0.25); break;
    case 'kiki': m.mark('arc', x + 0.34, y - 0.25, z, 0, 0, 0, S.right, delay); break;
    case 'yasumi': m.mark('swirl', x + 0.12, y - 0.1, z, 0.12, 0.26, 0, S.snore, delay); break;
    case 'ii': for (let i = 0; i < 3; i++) m.mark('dot', x - 0.14 + i * 0.14, y + 0.04, z, 0, 0.05, 0, S.dot, delay + i * 0.11); break;
  }
}

/** Where a word goes. */
const TO: Readonly<Record<StemId, V3>> = { ake: [-5.3, 2.5, 1.0], ochi: [8.6, 3.4, -0.6], waki: [KETTLE.fire[0], 1.5, KETTLE.fire[2] + 0.5], hakobi: [-1.2, 1.0, 0.8], nomi: [TABLE.out[0] + 0.1, 0.95, TABLE.out[2] + 1.0], ki: [15.2, 0.4, -37], yasumi: [TABLE.out[0], 1.5, -0.2] };
const NEAR = { seconds: 0.42, leaves: 0, quiet: true, width: 0.035, alpha: 0.55, bend: [0, 0.7, 0] as V3 }, FAR = { ...NEAR, seconds: 0.7, width: 0.12, bend: [0, 2.5, 0] as V3 };
export function sent(stem: StemId, from: V3): void { void magic.wind(from, TO[stem], stem === 'ki' ? FAR : NEAR); }
/** The wheel stops at a verb: what it is about shines for a moment, before she has turned the crank. */
export function meant(stem: StemId): void { magic.sparkle(stem === 'ochi' ? [STONES.top[0], STONES.top[1] + 0.6, STONES.top[2] + 1.2] : TO[stem], { size: stem === 'ki' ? 3.2 : stem === 'ochi' ? 2.2 : 1.1, n: 9, quiet: true, color: '#e0a83a', delay: 0.75 }); }
/** The bell. */ export function rung(at: { readonly x: number; readonly y: number; readonly z: number }, k: number): void { magic.rays([at.x, at.y + 0.04 * k, at.z + 0.07], { size: 0.17 * k, n: 5, spread: 2.6, quiet: true }); }
/** The moment in which something has become so. */
export const became = {
  open: (): void => { magic.sparkle([-5.6, 3.1, 1.5], { size: 0.7, n: 6, quiet: true }); magic.dust([-6.3, 2.6, 1.6], 'snow', { size: 0.2, n: 5 }); },
  slam: (): void => { magic.dust([-6.6, 0.36, 1.4], 'snow', { size: 0.16, n: 5 }); magic.dust([-4.6, 0.36, 1.1], 'snow', { size: 0.16, n: 5 }); },
  hung: (): void => { for (let i = 0; i < 4; i++) magic.sparkle([5.8 + i * 1.8, 0.9 + (i % 2) * 0.5, 1.0], { size: 0.5, n: 3, quiet: true, delay: 0.25 + i * 0.16 }); },
  /** One can get there now. */ water: (): void => { magic.sparkle([SPRING[0], SPRING[1] + 0.7, SPRING[2] + 0.4], { size: 1.0, n: 9, quiet: true, color: '#9fd4ea' }); magic.rays([SPRING[0], SPRING[1] + 0.8, SPRING[2] + 0.3], { size: 0.5, n: 7, quiet: true }); },
  boiled: (): void => { const [x, y, z] = KETTLE.fire; magic.rays([x, y + 0.75, z + 0.3], { size: 0.45, n: 9, quiet: true }); magic.smoke([x - 0.4, y + 0.6, z + 0.3], { n: 5, size: 0.5 }); },
  ice: (): void => { const [x, y, z] = KETTLE.fire; magic.sparkle([x, y + 0.45, z + 0.4], { size: 0.5, n: 7, quiet: true, color: '#7fb4d6' }); },
  out: (): void => { magic.sparkle([PARASOL[0], 3.6, PARASOL[2] + 1.2], { size: 1.5, n: 9, quiet: true }); },
  toast: (): void => { for (let i = 0; i < 4; i++) magic.gold([TABLE.out[0] - 2.1 + i * 1.4, 1.75, TABLE.out[2] - 0.1], { n: 9, size: 0.75, floor: DECK.y + TABLE.h, quiet: i > 0, delay: i * 0.09 }); },
  song: (): void => { for (let i = 0; i < 4; i++) magic.petals([TABLE.out[0] - 2.4 + i * 1.6, 3.1, TABLE.out[2] - 0.4], { n: 9, size: 0.9, floor: DECK.y, delay: i * 0.25 }); },
  wish: (x: number, y: number, z: number): void => { magic.gold([x, y, z + 0.1], { n: 8, size: 0.45, floor: y - 1.4, quiet: true }); },
};
