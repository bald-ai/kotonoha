/**
 * What the giver has filled in. Plain data, no DOM work at import time:
 *
 *   gift().kana        'テレザ', '' when he gave no name (then the envelope says アナタへ, see envelope() in src/lang/letter.ts)
 *   gift().hair, .coat '#4a2f22' …, always usable (defaults: dark hair, a warm yellow coat)
 *   gift().set         true when anybody filled in anything
 *
 * Where it comes from, first match wins:
 *   1. the address, for tests:           #name=テレザ&hair=%23d9b36a&coat=…&from=…&note=…
 *   2. inside the file itself:           <script id="gift" type="application/json">  (the giver's page writes it into her copy)
 *   3. this browser:                     what was typed on the giver's page, even if no file was made
 */
import { params } from '../core/params';

/** One line of the giver's hand: x, y in 0..1 of the sheet's width, and how hard he pressed, flat: x0 y0 p0 x1 y1 p1 … */
export type Stroke = readonly number[];
export interface Gift {
  /** Her name as he writes it, and in katakana. */
  name: string; kana: string;
  /** His name, and in katakana. '' = あなたが好きな人より */
  from: string; fromKana: string;
  hair: string; coat: string;
  /** A few words for the back of the letter, any language, up to 160 characters. */
  note: string;
  /** Or drawn by hand. */
  drawing: readonly Stroke[];
  /** Line 11 of the letter: コーヒー, ココア, ワイン, ビール, おちゃ. */
  drink: string;
  /** Has she begun in an older copy? null = he has not said: then her cover asks when it finds another climb in the browser (src/ui/old.ts). true: it asks in any case. false: it is a present, the envelope is closed, whatever he has tried there. */
  begun: boolean | null;
  readonly set?: boolean;
}
export const HAIR = ['#2a2226', '#4a2f22', '#7a4526', '#a9552b', '#d2a75c', '#ead7a4', '#9b9793', '#8a3f55'] as const;
export const COAT = ['#e0a63a', '#3f6f95', '#4f8f86', '#6f8450', '#7d4f73', '#d98a90', '#27406a', '#efe6d2'] as const;
export const DRINKS = ['コーヒー', 'ココア', 'おちゃ', 'ワイン', 'ビール'] as const;
export const NO_GIFT: Gift = { name: '', kana: '', from: '', fromKana: '', hair: HAIR[0], coat: COAT[0], note: '', drawing: [], drink: DRINKS[0], begun: null };
const DRAFT = 'kotonoha.gift';

const text = (x: unknown, max: number): string => (typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f]/g, '').slice(0, max) : '');
const colour = (x: unknown, other: string): string => (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) ? x : other);
/** Only what we know, in the shape we expect. */
export function cleanGift(x: unknown): Gift {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const drawing = Array.isArray(o.drawing) ? o.drawing.filter((s): s is number[] => Array.isArray(s) && s.length >= 3 && s.length < 6000 && s.every((n) => typeof n === 'number' && Number.isFinite(n))).slice(0, 400) : [];
  return { name: text(o.name, 40), kana: text(o.kana, 12), from: text(o.from, 40), fromKana: text(o.fromKana, 12), hair: colour(o.hair, NO_GIFT.hair), coat: colour(o.coat, NO_GIFT.coat), note: text(o.note, 160), drawing, drink: (DRINKS as readonly string[]).includes(o.drink as string) ? (o.drink as string) : DRINKS[0], begun: typeof o.begun === 'boolean' ? o.begun : null };
}
let now: Gift | null = null;
export function gift(): Gift {
  if (now) return now;
  let g: unknown = null;
  if (['name', 'hair', 'coat', 'from', 'note', 'begun'].some((k) => params.has(k))) { const n = params.get('name') ?? ''; g = { name: n, kana: params.get('kana') ?? (/^[\u30a1-\u30fc・]+$/.test(n) ? n : ''), from: params.get('from') ?? '', fromKana: params.get('fromKana') ?? '', hair: params.get('hair') ?? '', coat: params.get('coat') ?? '', note: params.get('note') ?? '', begun: params.has('begun') ? params.get('begun') !== '0' : null }; }
  if (!g && typeof document !== 'undefined') { try { const t = document.getElementById('gift')?.textContent; g = t ? JSON.parse(t) : null; } catch { /* an empty slot */ } }
  if (!g) g = draft();
  now = { ...cleanGift(g), set: !!g };
  return now;
}
/** What he has typed so far, in this browser. */
export function draft(): unknown { try { const t = globalThis.localStorage?.getItem(DRAFT); return t ? JSON.parse(t) : null; } catch { return null; } }
export function saveDraft(g: Gift | null): void { now = null; try { if (g) localStorage.setItem(DRAFT, JSON.stringify(g)); else localStorage.removeItem(DRAFT); } catch { /* a sandbox: it lives in the page only */ now = g ? { ...g, set: true } : null; } }
/** True when this file is somebody's own copy. */
export const isPersonal = (): boolean => { try { const t = typeof document === 'undefined' ? '' : document.getElementById('gift')?.textContent; return !!t && t.trim() !== 'null' && t.trim() !== ''; } catch { return false; } };
