export { post } from '../src/game/post';
export { store } from '../src/core/store';
export { gloss, REPLIES, replyTo } from '../src/lang/replies';
export { hasGlyph } from '../src/ink/strokes';
export { WORDS } from '../src/lang/words';
import { params } from '../src/core/params';
/** Another day in her calendar. */
export const day = (d: string): void => { (params as unknown as { get(k: string): string | null }).get = (k) => (k === 'today' ? d : null); };
