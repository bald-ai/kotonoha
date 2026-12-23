/**
 * IV-2, where feet may go. Three sizes of the world share one floor plan (world metres), and each piece is switched on when it is true: the banks at
 * normal size, the same banks ten times bigger, the tray garden, the hill in three heights, the shoulder of the mountain.
 */
import type { Actor } from '../core/actor';
import type { Nav, NavLink, NavPiece } from '../core/nav';
import type { V2, V3 } from '../kit/geo';
import { TAU } from '../kit/geo';
import { canCross, sizeOf, type State } from './a4s2.model';
import { hillY } from './a4s2.mount';
import { BED, BELL, FIR, FOX, FOX_EAST, ground, HILL, KID, LEDGE, MOUNT, NEEDLE, PIVOT, riverX, S_GIANT, S_TINY, SEAT, STONES, TARN, wx, wz } from './a4s2.plan';

const range = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const ellipse = (at: V2, rx: number, rz: number, n = 28): V2[] => Array.from({ length: n }, (_, i) => [at[0] + Math.cos((i / n) * TAU) * rx, at[1] + Math.sin((i / n) * TAU) * rz] as const);
const EDGE = BED / 2 + 0.17;

export class Ways {
  private readonly on: Record<string, NavPiece[]> = {};
  private readonly links: NavLink[] = [];
  constructor(private readonly nav: Nav, hop: (who: Actor, to: V3) => Promise<void>) {
    const put = (k: string, ...p: NavPiece[]) => { (this.on[k] ??= []).push(...p); }, big = (p: readonly V2[]): V2[] => p.map(([x, z]) => [wx(x, S_TINY), wz(z, S_TINY)] as const), little = (p: readonly V2[]): V2[] => p.map(([x, z]) => [wx(x, S_GIANT), wz(z, S_GIANT)] as const);
    // ── normal size
    const shore = (k: 1 | -1, a: number, b: number, n: number) => range(a, b, n).map((z): V2 => [riverX(z) + k * EDGE, z]);
    put('west', nav.area([[-15, -6.6], ...shore(-1, -6.6, 8.6, 38), [-15, 8.6]], ground));
    put('east', nav.area([...shore(1, 8.6, -9.6, 44), [-1, -10.4], [6, -10], [12, -10.0], [16, -7.6], [20.4, -4.2], [21.6, 0.3], [17.0, 0.4], [13.8, 1.0], [12.3, 2.5], [12.0, 4.4], [12.4, 6.0], [14.2, 7.1], [18, 7.4], [20.4, 7.4], [19.0, 9.2], [9, 9.6], [-1, 9.2]], ground));
    const both = (p: V2, r: number, y?: readonly [number, number]) => nav.block({ x: p[0], z: p[1], r }, y ? { y } : {});
    put('normal', both(STONES.A.at, 0.15), both(STONES.C1.at, 0.10), both(STONES.C2.at, 0.10), both(STONES.B.at, 0.15), nav.block([[STONES.L.at[0] - 1.05, STONES.L.at[1] - 0.45], [STONES.L.at[0] + 1.05, STONES.L.at[1] - 0.45], [STONES.L.at[0] + 1.05, STONES.L.at[1] + 0.45], [STONES.L.at[0] - 1.05, STONES.L.at[1] + 0.45]]), both(STONES.W.at, 0.45), both([NEEDLE[0], NEEDLE[2]], 1.5), both([FIR[0], FIR[2]], 0.8), both(BELL, 0.12), both([-15.4, 6.4], 0.9), both([6.2, 8.4], 0.9), both([14.2, 0.6], 0.6));
    put('M', both(STONES.M.at, 0.42)); put('normal', nav.block(ellipse(TARN.at, TARN.rx, TARN.rz)));
    // ── the hill, once for every height it can have
    for (const [k, w] of [['low', '低'], ['mid', ''], ['big', '大']] as const) { const m = MOUNT[w], el = ellipse(HILL, m.rx * 0.985, m.rz * 0.985, 36); const on = { ...m, k: 0 }; put(`hill:${k}`, nav.area(ellipse(HILL, m.rx + 0.5, m.rz + 0.5, 40), (x, z) => Math.max(0.021, hillY(x, z, on))), nav.block(el, { y: [-2, 0.02] })); }
    put('hill:none', both(HILL, 0.2)); put('moon:up', both(HILL, 0.9)); put('moon:down', both(HILL, 1.6));
    // ── the shoulder of the mountain
    const L = LEDGE; put('top', nav.area([[L.x0 + 0.5, L.z0 + 1.5], [L.x0 + 1.3, L.z0 + 0.9], [L.x1 - 0.7, L.z0 + 0.5], [L.x1 + 0.1, L.z0 + 1.4], [L.x1 + 0.1, L.z1 - 0.9], [L.x1 - 1, L.z1 - 0.1], [L.x0 + 1, L.z1 - 0.1], [L.x0 + 0.3, L.z1 - 0.9]], L.y + 0.07), nav.block({ x: STONES.T.at[0], z: STONES.T.at[1], r: 1.35 }, { y: [L.y - 1, L.y + 3] }));
    // ── ten times bigger
    const bank = (k: 1 | -1, x1: number, e: number): V2[] => [...range(0.95, 4.2, 6).map((z): V2 => [riverX(z) + k * e, z]), [x1, 4.2], [x1, 0.95]];
    put('bigWest', nav.area(big(bank(-1, -12.75, BED / 2 + 0.015)), 0)); put('bigEast', nav.area(big(bank(1, -6.75, BED / 2 + 0.015)), 0));
    put('bigBed', nav.area(big([...range(0.95, 4.2, 6).map((z): V2 => [riverX(z) - BED / 2 - 0.03, z]), ...range(4.2, 0.95, 6).map((z): V2 => [riverX(z) - 0.10, z])]), -0.26), nav.area(big([...range(0.95, 4.2, 6).map((z): V2 => [riverX(z) + 0.10, z]), ...range(4.2, 0.95, 6).map((z): V2 => [riverX(z) + BED / 2 + 0.03, z])]), -0.26));
    const fat = (p: V2, r: number) => nav.block({ x: wx(p[0], S_TINY), z: wz(p[1], S_TINY), r });
    put('big', fat(STONES.A.at, 2.2), fat(STONES.C1.at, 1.8), fat(STONES.C2.at, 1.8), fat(STONES.B.at, 2.2), fat([-11.95, 1.40], 1.9), fat([-10.30, 1.55], 1.4), fat([-8.35, 1.42], 1.4), fat([-7.15, 1.40], 2.0), fat([-6.75, 3.55], 1.2));
    put('bigWestOnly', fat([FOX[0], FOX[1]], 3.4)); put('bigEastOnly', fat(FOX_EAST, 3.2));
    KID.forEach((p, i) => { put(`kid${i}`, both(p, 0.16)); put(`bigKid${i}`, fat(p, 1.9)); }); put('seat', both(SEAT, 3.0));
    // ── the tray garden
    put('tray', nav.area(little([[-8.4, 1.2], [1.5, 2.6], [3, 8], [-8.4, 8]]), 0));
    // ── steps over the water: at normal size over the brook, as a small one over the thread
    const jump = (a: V3, b: V3, kind: 'n' | 't') => { const l = nav.link(a, b, { kind: 'hop' }); l.run = (who, back) => hop(who as Actor, back ? a : b); this.links.push(l); put(kind === 'n' ? 'hop' : 'bigHop', l); };
    for (const z of [-5.4, -2.6, 0, 1.9, 3.7, 4.6, 5.8, 7.8]) jump([riverX(z) - EDGE - 0.07, 0, z], [riverX(z) + EDGE + 0.07, 0, z], 'n');
    for (const z of [1.3, 2.0, 2.7, 3.4, 4.0]) jump([wx(riverX(z) - 0.115, S_TINY), -0.26, wz(z, S_TINY)], [wx(riverX(z) + 0.115, S_TINY), -0.26, wz(z, S_TINY)], 't');
  }
  private last = '';
  /** Which of his places the small stone stands on (-1: somewhere else). */
  kid = 0;
  /** Switches on what is true. `still`: the banks have stopped moving, so there is something to hop to. */
  set(s: State, still = true): void {
    const z = sizeOf(s), up = s.at === 'top', n = (z === 'normal' || z === 'low') && !up, t = z === 'tiny', g = z === 'giant', over = canCross(s) && still, hatted = s.N === '山' && s.L === '下', here = s.N === '山' && s.L !== '';
    const want: Record<string, boolean> = {
      west: n, east: n, normal: n, M: n || up, hop: n && over, top: up,
      'hill:low': n && s.M === '低' && !hatted, 'hill:mid': n && s.M === '' && !hatted, 'hill:big': n && s.M === '大' && !hatted, 'hill:none': n && s.M === '小', 'moon:up': n && here && s.L === '上', 'moon:down': n && hatted,
      bigWest: t, bigEast: t, big: t, bigWestOnly: t && s.at === 'west', bigEastOnly: t && s.at === 'east', bigBed: t && over, bigHop: t && over, tray: g, seat: n && s.A === '大',
    };
    if (s.A !== '大' && this.kid >= 0) want[`${t ? 'bigKid' : 'kid'}${this.kid}`] = n || t;
    const key = Object.keys(want).filter((k) => want[k]).join(); if (key === this.last) return; this.last = key;
    for (const k in this.on) for (const p of this.on[k]) p.on = want[k] ?? false;
  }
  /** She stands at the edge of the bank and walks on (dir 1 = to the right): where a hop would take her, or null. */
  across(x: number, z: number, s: State, dir: 1 | -1): V3 | null {
    const t = sizeOf(s) === 'tiny', k = t ? S_TINY : 1, lx = PIVOT[0] + (x - PIVOT[0]) / k, lz = PIVOT[1] + (z - PIVOT[1]) / k, m = riverX(lz), e = t ? 0.115 : EDGE + 0.02, d = (lx - m) * dir; if (d > -0.02 || d < -e - (t ? 0.03 : 0.10)) return null;
    const to: V3 = [wx(m + dir * (e + (t ? 0.004 : 0.06)), k), t ? -0.26 : 0, z]; return Number.isNaN(this.nav.height(to[0], to[2], to[1])) ? null : to;
  }
  /** A place on the other bank to walk to, near z (local). */
  other(z: number, s: State): V3 { const t = sizeOf(s) === 'tiny', k = t ? S_TINY : 1, dir = s.at === 'west' ? 1 : -1, q = t ? 2.75 : Math.max(-4, Math.min(5.8, z)), y = ground(riverX(q) + dir, q); return [wx(riverX(q) + dir * (t ? 0.62 : EDGE + 0.9), k), t ? 0 : y, wz(q, k)]; }
}
