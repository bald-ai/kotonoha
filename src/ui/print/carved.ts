/** A colour block as it lies on the table: cherry wood, and on it the picture, still wet with ink. */
import { pictureOf } from '../../game/doodles';
import { inkGlyph } from '../brush';
import { el, rem, svg } from '../dom';
import { BLOCKS, type BlockId } from './blocks';

/** What the fox has never drawn. */
const MORE: Readonly<Partial<Record<BlockId, string>>> = {
  umbrella: 'M8 50C14 22 34 12 50 11 66 12 86 22 92 50 84 42 72 42 64 50 58 42 42 42 36 50 28 42 16 42 8 50zM50 11V5M50 46V82C50 94 34 94 34 83M36 49C36 32 42 18 50 12 58 18 64 32 64 49',
  turtle: 'M22 62C22 36 38 26 52 26 68 26 82 38 82 62zM82 58C92 48 98 58 92 64 88 68 84 64 82 62M22 62L10 66M34 62L30 76M70 62L74 76M38 60L44 44H60L66 60M44 44L38 34M60 44L66 34',
  bridge: 'M6 78C24 48 76 48 94 78M6 60C24 30 76 30 94 60M22 62V46M36 54V38M50 52V34M64 54V38M78 62V46M20 88C28 82 36 94 44 88 52 82 60 94 68 88 74 84 78 88 82 90',
  cat: 'M26 40L24 18 40 28C46 26 54 26 60 28L76 18 74 40C80 56 70 72 50 72 30 72 20 56 26 40zM40 46V50M60 46V50M46 58L50 61 54 58M28 56L12 52M28 61L13 64M72 56L88 52M72 61L87 64M34 71C28 86 30 92 34 94H70C82 92 84 82 78 74',
  coffee: 'M20 42H72V62C72 80 62 86 46 86 30 86 20 80 20 62zM72 50C88 46 90 70 70 68M34 32C28 24 40 20 34 10M50 32C44 24 56 20 50 10M12 92H82',
  piano: 'M14 24H86V78H14zM14 58H86M28 58V78M42 58V78M56 58V78M70 58V78M22 78V92M78 78V92M34 58V66M49 58V66M63 58V66M24 36C34 30 40 42 50 36 60 30 68 42 78 36',
  hotel: 'M22 92V14H78V92zM34 26H44V38H34zM56 26H66V38H56zM34 48H44V60H34zM56 48H66V60H56zM44 92V74H56V92M12 92H88M30 14L50 5 70 14',
};
export function carved(b: BlockId): HTMLElement {
  const e = el('span', 'prt-cut'), more = MORE[b], z = rem() * 3.7; e.style.setProperty('--ink', BLOCKS[b].tint);
  if (more) e.append(svg('0 0 100 100', `<path d="${more}" class="u"/><path d="${more}"/>`)); else { const pic = pictureOf(b) ?? b; e.append(inkGlyph(pic, z, { color: '#3a2318', weight: 1.75, hairs: false }), inkGlyph(pic, z, { color: BLOCKS[b].tint, weight: 1.55, hairs: false })); }
  return e;
}
