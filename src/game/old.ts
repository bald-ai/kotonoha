/**
 * A climb that began in another copy of the game: what may be said about it before she goes on with it. Pure: a save in, a few words out.
 * Where such climbs come from: store.others() (older copies in the same browser), or a long word or a file from anywhere else (store.read()).
 */
import type { SaveFile } from '../core/store';
import { CLIMB, forkOf, placeDef, placesAll, placeTitle, roadOf } from './climb';
import { Lexicon } from './lexicon';
import type { OldClimb } from './ports';
import { str } from './strings';

declare module '../core/events' { interface Events { /** Another climb has been taken in: settings and notebook are hers again. */ 'climb:loaded': undefined } }

interface HereLike { scene?: string; been?: string[]; over?: string[]; done?: boolean; before?: boolean; back?: { scene?: string } | null }
const list = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);

/** null: nothing has happened in it yet beyond the first page, so there is nothing to go on with. */
export function lookAt(save: SaveFile, o: { key?: string; aside?: boolean } = {}): OldClimb | null {
  const h = (save.sec.here ?? {}) as HereLike, been = list(h.been), over = list(h.over), road = CLIMB.map((p) => p.id), far = Math.max(-1, ...been.map((id) => road.indexOf(id)));
  if (!been.some((id) => id !== road[0] && placeDef(id))) return null;
  const at = h.back?.scene ?? h.scene ?? '', stands = placeDef(at) ?? placeDef(forkOf(at)?.after ?? roadOf(at)) ?? CLIMB[far], done = !!h.done;
  // The picture on the slip is one she has brought to its end. After the last page it is the first of all: nothing about the summit is told here.
  const behind = placesAll().filter((p) => been.includes(p.id) && !p.secret && p.id !== road[0] && (over.includes(p.id) || (!p.after && road.indexOf(p.id) < far))), view = done ? CLIMB[1] : (behind[behind.length - 1] ?? stands);
  // Whose it is: the name in the save, or the one on the envelope (III-4). Copies from before 24 December wrote neither a name nor a time, but the drawer says when the copy was made.
  const who = typeof save.who === 'string' && save.who ? save.who : String(save.flags.envelope ?? '').replace(/へ$/, ''), id = /^kotonoha\.her\.([0-9a-z]{6,10})/.exec(o.key ?? '')?.[1], made = id ? parseInt(id, 36) : 0;
  const words = new Lexicon({ section: <T extends object>(name: string, init: () => T): T => ({ ...init(), ...(save.sec[name] as T | undefined) }), touch: () => undefined }).known();
  return { title: done ? str('old.top') : stands.secret ? placeTitle(CLIMB[Math.max(1, road.indexOf(stands.id) - 1)]) : placeTitle(stands), view: { id: view.id, sign: view.sign, act: view.act, whole: done || behind.length > 0 }, far: done ? road.length : far, words, when: typeof save.t === 'number' ? save.t : 0, made: made > 1.6e12 && made < 1e13 ? made : 0, who: who === 'アナタ' ? '' : who, aside: !!o.aside, key: o.key ?? '', save };
}
/** The newest first; what this copy has put aside itself comes last. */
export const inOrder = (all: readonly OldClimb[]): OldClimb[] => [...all].sort((a, b) => Number(a.aside) - Number(b.aside) || (b.when || b.made) - (a.when || a.made) || b.far - a.far || b.words - a.words);
