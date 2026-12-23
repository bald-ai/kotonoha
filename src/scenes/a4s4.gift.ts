/**
 * What he has written into the gift, as the last chapter needs it. All of it is optional; the ending is whole without any of it.
 * The giver's page (src/ui) stores the answers inside the file; until that lands, `#gift=<json>` in the address stands in for it, and the bot
 * (tools: test/play/a4s4.mjs) uses the same door for its five configurations.
 */
import { params } from '../core/params';
import { envelope, signature, type Envelope } from '../lang/letter';

export interface Gift {
  /** Her name as he types it, and the katakana he has checked. */ name?: string; kana?: string;
  /** His name, and how it is written at the foot of the page. */ from?: string; fromKana?: string;
  /** Colours of her hair and her coat. */ hair?: string; coat?: string;
  /** A few words for the back of the page, any language. */ note?: string;
  /** Or drawn by hand: strokes as [x, y, x, y, …], 0..1 of the page, y down. */ drawing?: readonly (readonly number[])[];
  /** What they drink in line 11. */ drink?: Drink;
}
export type Drink = 'koohii' | 'kokoa' | 'wain' | 'biiru' | 'ocha';
export const DRINKS: Record<Drink, { text: string; kana: string; romaji: string; gloss: string; english: string }> = {
  koohii: { text: 'コーヒー', kana: 'コーヒー', romaji: 'koohii', gloss: 'coffee', english: "It's cold, isn't it. Let's have some coffee." },
  kokoa: { text: 'ココア', kana: 'ココア', romaji: 'kokoa', gloss: 'cocoa', english: "It's cold, isn't it. Let's have some cocoa." },
  wain: { text: 'ワイン', kana: 'ワイン', romaji: 'wain', gloss: 'wine', english: "It's cold, isn't it. Let's have some wine." },
  biiru: { text: 'ビール', kana: 'ビール', romaji: 'biiru', gloss: 'beer', english: "It's cold, isn't it. Let's have a beer." },
  ocha: { text: 'おちゃ', kana: 'おちゃ', romaji: 'ocha', gloss: 'tea', english: "It's cold, isn't it. Let's have some tea." },
};

let given: Gift | null = null;
/** The giver's page plugs in here: setGift(() => …) once, before the last chapter is built. */
let source: (() => Gift) | null = null;
export const setGiftSource = (f: () => Gift): void => { source = f; given = null; };
export function gift(): Gift {
  if (given) return given;
  let g: Gift = {};
  try { g = source ? source() : params.get('gift') ? (JSON.parse(params.get('gift')!) as Gift) : {}; } catch { /* a broken setting must never break the ending */ }
  const clean = (s: unknown, n: number): string | undefined => { const t = typeof s === 'string' ? s.normalize('NFC').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n) : ''; return t || undefined; };
  const colour = (s: unknown): string | undefined => (typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? s : undefined);
  given = { name: clean(g.name, 40), kana: clean(g.kana, 8), from: clean(g.from, 40), fromKana: clean(g.fromKana, 8), hair: colour(g.hair), coat: colour(g.coat), note: clean(g.note, 400), drawing: Array.isArray(g.drawing) && g.drawing.length ? g.drawing : undefined, drink: g.drink && g.drink in DRINKS ? g.drink : undefined };
  return given;
}
/** The line on the envelope: テレザへ, or アナタへ. */
export const toHer = (g: Gift = gift()): Envelope => envelope(g.name ?? (g.kana ? g.kana : undefined), { override: g.kana });
/** The foot of the page, and its English (two of them when it is unsigned: both are true). */
export function fromHim(g: Gift = gift()): { text: string; romaji: string; english: readonly string[] } {
  const s = signature(g.from ?? (g.fromKana ? g.fromKana : undefined), { override: g.fromKana });
  return s;
}
