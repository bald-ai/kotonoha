/**
 * The interface learns with her (docs/LANGUAGE.md §4): as soon as she knows a kanji, the thing that means it carries it, without a word about it.
 *   休 the rest mark · 閉 close the notebook · 上 下 its pages · 小 中 大 the size of the text · 書 the brush · 見 読 書 開 聞 … beside what a click will do
 */
import type { GamePort } from '../game/ports';

const VERB: Record<string, string> = { look: '見', watch: '見', see: '見', read: '読', write: '書', open: '開', close: '閉', shut: '閉', listen: '聞', ask: '問', rest: '休', sit: '休', sleep: '休', say: '言', tell: '言', name: '名', sell: '売', buy: '売' };
export const knows = (game: GamePort, ...signs: string[]): boolean => signs.every((s) => game.lookup(s)?.state === 'known');
/** The sign for 'Look', 'Read the slip' …, once she knows it. */
export function verbSign(game: GamePort, action: string): string | null { const s = VERB[/^[a-z]+/i.exec(action)?.[0].toLowerCase() ?? '']; return s && knows(game, s) ? s : null; }
