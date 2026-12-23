/**
 * Every line of English in the game comes from the documents: write it in a ```strings block of docs/STORY.md or docs/acts/actN.md
 * (id | text), run `node tools/strings.mjs`, and use it by its id. The ids are type-checked.
 *
 *   str('pro.1')                                       'One letter left.'
 *   str('hint.look1', { thing: 'tall tree' })          'The fox is looking at the tall tree. …'
 *   strs('wind.no')                                    wind.no1, wind.no2, … as a list
 */
import { STRINGS } from './strings.data';

export type StrId = keyof typeof STRINGS;
const ALL: Readonly<Record<string, string>> = STRINGS;

/** Fills {slots}. A slot without a value is a mistake in the scene, so it stays visible. */
export const fill = (text: string, vars?: Readonly<Record<string, string>>): string => (vars ? text.replace(/\{(\w+)\}/g, (all, k: string) => vars[k] ?? all) : text);
export const str = (id: StrId, vars?: Readonly<Record<string, string>>): string => fill(ALL[id], vars);
export const hasStr = (id: string): id is StrId => id in ALL;
/** All lines that share a name and end in a number: strs('hint.look') = hint.look1, hint.look2, hint.look3. */
export function strs(prefix: string): string[] {
  const out: string[] = [];
  for (let i = 1; ALL[prefix + i] !== undefined; i++) out.push(ALL[prefix + i]);
  if (!out.length) throw new Error(`strings: nothing called "${prefix}1"`);
  return out;
}
