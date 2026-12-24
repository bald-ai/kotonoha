/** One dry line for a colour that nobody asked for. First the ones made for this pair, then what the block always does. */
import { hasStr, str, type StrId } from '../../game/strings';
import type { BlockId } from './blocks';
import type { Field } from './engine';

const NAME: Readonly<Partial<Record<BlockId, string>>> = { 山: 'mountain', 川: 'river', 木: 'tree', 日: 'sun', 月: 'moon', 火: 'fire', 人: 'person', 石: 'stone', 花: 'flower', 雪: 'snow', 夜: 'night', 鳥: 'bird', 雨: 'rain', 紙: 'paper', 手: 'hand' };
export const blockName = (b: BlockId): StrId => `prt.b.${NAME[b] ?? b}` as StrId;
export function remark(f: Field, on: readonly BlockId[]): string | null {
  const b = on[on.length - 1], a = f.say ?? NAME[f.want[0]] ?? f.want[0], n = NAME[b] ?? b; if (on.length > 2) return str('prt.three'); if (on.length > 1) return str('prt.two');
  for (const id of [`prt.x.${a}.${n}`, `prt.g.${n}`]) if (hasStr(id)) return str(id);
  return null;
}
