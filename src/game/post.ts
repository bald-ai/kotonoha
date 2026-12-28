/**
 * What the game remembers of the letter she writes at the very end, so that somebody can answer it another day (docs/design/tomorrow.md, post.md).
 * Nothing here is ever sent anywhere: it lies in her own browser, like the rest of her climb.
 *
 *   post.sent(['月', 'きれい'], strokes)   the small fox has carried it off
 *   post.d.sent                           the day on which it left, '2026-12-25'; '' = she has not written
 *   post.back                             it is a later day in her calendar: the small fox sits on the sill again (scenes/a4s4.mail.ts)
 *   post.waits                            … and she has not read it yet: the window opens without the title before it (game/front.ts)
 *   post.read, post.open()                she has turned the sheet over; from then on the fox sleeps there
 *   post.more                             only Moka: he fell asleep in the middle of his sentence. Two days after she has read it there is an end to it, on the same sheet
 *
 * Her day begins at four in the morning: a letter written at half past midnight is answered when she has slept, and one written before midnight not twenty minutes later.
 * '#today=2026-12-26' puts another day into the calendar, for trying out.
 *
 * The section survives "Walk up again" (KEEP in game.ts): an answer must not come twice, and none may be lost.
 */
import { params } from '../core/params';
import { store } from '../core/store';
import { replyTo } from '../lang/replies';

export interface PostSave {
  /** Her own calendar day on which her sheet left. */ sent: string;
  /** The words she laid under her brush, in her order. */ said: string[];
  /** What she wrote: strokes as BrushPad keeps them (x, y, weight), rounded, and thinned out when there are too many of them. (Copies before 27 December kept nothing then: the sheet is empty.) */ sheet: number[][];
  /** What she has read already: 're:2026-12-25', the answer to the sheet of that day; 'mo:…', what was added to it. */ seen: string[];
  /** The day on which she read the answer. */ on: string;
  /** Who has answered so far, one for each letter that she has read an answer to. */ by: string[];
}
const blank = (): PostSave => ({ sent: '', said: [], sheet: [], seen: [], on: '', by: [] });
/** Numbers kept of one sheet at most: about 60 KB in the save. A long letter is about 6,000. */
const MOST = 9000;
export const dayOf = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** The day in her calendar. */
export const today = (): string => { const t = params.get('today'); return t && /^\d{4}-\d\d-\d\d$/.test(t) ? t : dayOf(new Date(Date.now() - 4 * 3600e3)); };
const days = (a: string, b: string): number => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** A very long letter keeps every second or third point of its lines: still her hand. */
const thin = (s: readonly number[], f: number): number[] => { const n = Math.floor(s.length / 3), out: number[] = []; for (let i = 0; i < n; i++) if (f < 2 || i % f === 0 || i === n - 1) for (let k = 0; k < 3; k++) out.push(Math.round(s[i * 3 + k] * 1e4) / 1e4); return out; };
export const post = {
  get d(): PostSave { return store.section('post', blank); },
  sent(said: readonly string[], strokes: readonly (readonly number[])[], day = today()): void {
    const d = post.d, n = strokes.reduce((a, s) => a + s.length, 0);
    d.sent = day; d.said = [...said].slice(0, 40); d.sheet = strokes.slice(-1500).map((s) => thin(s, Math.ceil(n / MOST))); store.touch();
  },
  /** Somebody has had time to answer: another day has begun since. A clock that was turned back brings nothing and takes nothing away. */
  get back(): boolean { const d = post.d; return d.sent !== '' && (today() > d.sent || post.read); },
  get read(): boolean { const d = post.d; return d.sent !== '' && d.seen.includes(`re:${d.sent}`); },
  get waits(): boolean { return post.back && (!post.read || (post.more && !post.d.seen.includes(`mo:${post.d.sent}`))); },
  get more(): boolean { const d = post.d; return post.read && !!d.on && days(d.on, today()) >= 2 && replyTo(d.said, {}, { before: post.before }).from === 'moka'; },
  /** Who has answered her earlier letters. The answer to this one stays the same however often she reads it. */
  get before(): readonly string[] { const d = post.d; return post.read ? d.by.slice(0, -1) : d.by; },
  open(from = ''): void { const d = post.d, k = `re:${d.sent}`; if (!d.sent) return; if (!d.seen.includes(k)) { d.seen.push(k); d.on = today(); d.by.push(from); store.save(); } else if (post.waits) { d.seen.push(`mo:${d.sent}`); store.save(); } },
};
