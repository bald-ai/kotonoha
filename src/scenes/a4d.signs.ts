/**
 * IV-D: everything that is written here and does not come out of the till. She has met all of it before but one: 茶, on the lamp. The flag 氷 was forgotten in summer. Four tins of tea, one for every season.
 */
import type { SceneCtx } from '../core/scene';
import type { Stage } from '../game';
import { C, HOUSE } from './a4d.plan';
import { ICE, inHouse, LAMP, TINS } from './a4d.place';

export function signs(ctx: SceneCtx, g: Stage, touched: (id: string) => void): void {
  const { d: D, floor: F, yaw } = HOUSE;
  g.sign({ id: 'cha', text: '茶', at: inHouse(LAMP[0], LAMP[1] - 0.50, LAMP[2] + 0.31), size: 0.34, yaw, style: 'ink', color: '#3a2620', use: () => touched('cha') });
  g.sign({ id: 'koori', text: '氷', at: inHouse(ICE[0] + 0.045, ICE[1] + 0.10, ICE[2]), size: 0.40, yaw: yaw + Math.PI / 2, style: 'paint', color: '#c8412b', use: () => touched('koori') });
  ['春', '夏', '秋', '冬'].forEach((s, i) => g.sign({ id: `tin.${s}`, text: s, at: inHouse(TINS.x + i * TINS.dx, F + TINS.y + 0.18, -D / 2 + 0.43), size: 0.23, yaw, style: 'ink', color: '#33262a', notice: 0, use: () => touched(`tin.${s}`) }));
  g.sign({ id: 'yunomi', text: 'ゆのみ', at: inHouse(-1.55, F + 1.655, -D / 2 + 0.475), size: 0.17, yaw, style: 'ink', color: '#2a1c18', notice: 0, use: () => touched('yunomi') });
  ctx.light(inHouse(LAMP[0], LAMP[1] - 0.45, LAMP[2]), { r: 1.5, color: '#ffc874', word: C.house }); ctx.light(inHouse(-1.15, F + 0.75, 0.2), { r: 2.4, color: '#ff9a45', word: C.hearth });
}
