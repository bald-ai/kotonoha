/**
 * III-D: the rule of the place, without pictures. A word can hold on to the train when it begins with the sign on which the train ends (しりとり).
 * test/a3d.test.mjs plays every order there is.
 */
export type CarId = 'light' | 'toilet' | 'record' | 'door' | 'ice' | 'soup' | 'pudding' | 'start' | 'engine';
/** A loose lamp of the signal. */
export type Loose = 'ス' | 'ト';

export const READS: Readonly<Record<CarId, string>> = { light: 'ライト', toilet: 'トイレ', record: 'レコード', door: 'ドア', ice: 'アイス', soup: 'スープ', pudding: 'プリン', start: 'スタート', engine: 'トレイン' };
/** The order in which they are swept free of snow. The first one stands on the main track from the start; the engine is never on a siding. */
export const STAGES: readonly (readonly CarId[])[] = [['toilet', 'door'], ['record', 'ice', 'soup'], ['pudding', 'start']];
export const ALL: readonly CarId[] = ['light', 'toilet', 'record', 'door', 'ice', 'soup', 'pudding', 'start', 'engine'];

/** What the car says now: the pudding has a fourth socket. */
export const reads = (c: CarId, plug: Loose | '' = ''): string => READS[c] + (c === 'pudding' ? plug : '');
const signs = (w: string): string[] => [...w];
export const first = (w: string): string => signs(w)[0];
export const last = (w: string): string => signs(w)[signs(w).length - 1];
/** The sign at the open end. */
export const endOf = (train: readonly CarId[], plug: Loose | '' = ''): string => last(reads(train[train.length - 1], plug));
/** The one rule. */
export const fits = (train: readonly CarId[], c: CarId, plug: Loose | '' = ''): boolean => !train.includes(c) && endOf(train, plug) === first(reads(c, plug));
/** The whole train as one word: what two cars share is written once. */
export function word(train: readonly CarId[], plug: Loose | '' = ''): string { let w = ''; for (const c of train) { const r = reads(c, plug); w = w ? w + signs(r).slice(1).join('') : r; } return w; }
/** Nobody is left behind. */
export const whole = (train: readonly CarId[]): boolean => ALL.every((c) => train.includes(c));
/** What the post of the signal says without a lamp. */
export const signal = (gone: Loose | ''): string => (gone === 'ス' ? 'トップ' : gone === 'ト' ? 'スップ' : 'ストップ');
/** The next car of the only train that takes everybody. */
export function wanted(train: readonly CarId[]): CarId | null { for (let i = 0; i < ORDER.length; i++) if (train[i] !== ORDER[i]) return ORDER[i]; return null; }
const ORDER: readonly CarId[] = ['light', 'toilet', 'record', 'door', 'ice', 'soup', 'pudding', 'start', 'engine'];
