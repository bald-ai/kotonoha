/**
 * The way in: the cover over a living picture, what follows from her choice, and back to it. main.ts calls front() once; it runs as long as the page
 * is open.
 *
 *   first time      the first page of the story lies behind the cover, "Open" begins it
 *   with a climb    the place where she stopped lies behind it, exactly as she left it, "Go on"
 *   after the end   the window (docs/acts/act4.md §4)
 *   the morning after  the tea house, when she closed the game up there: "Go on", and it is as she left it
 *   an answer waits the window alone, no title before it (docs/acts/post.md): somebody sits there. The sky brings the title, as always
 *
 * A climb from an older copy of the game (src/ui/old.ts) is taken in here as well, over the first page.
 *
 * Anybody can bring it back: bus.emit('cover:wanted'). When the picture behind it is the scene on stage already, nothing is built again: the last
 * scene can turn into the title screen without a cut.
 */
import { audio } from '../audio/index.ts';
import type { App } from '../core/app';
import { bus } from '../core/events';
import type { Game } from './game';
import { post } from './post';
import type { OldClimb } from './ports';

export type FrontChoice = { go: 'begin' | 'fresh' | 'read' | 'answer' | 'look' } | { visit: string } | { climb: OldClimb };
export interface FrontUi { cover(o?: { extras?: boolean; going?: boolean }): Promise<FrontChoice> }

/** Pictures of the last chapter that are not places of the climb. */
export const HOME = 'a4s4-home', LETTER = 'a4s4-letter';

/** Resolves when the first cover is up. later = a scene was opened from the address: the cover waits until somebody asks for it. */
export function front(app: App, game: Game, ui: FrontUi, later = false): Promise<void> {
  return new Promise((up, broken) => { if (later) up(); run(app, game, ui, later, up).catch(broken); });
}
async function run(app: App, game: Game, ui: FrontUi, later: boolean, up: () => void): Promise<never> {
  const has = (id: string) => app.sceneIds.includes(id), wanted = () => new Promise<void>((r) => { bus.once('cover:wanted', () => r()); });
  if (later) await wanted();
  let quiet = !later && post.waits && !app.params.has('giver'); // only when she opens the game, not when she comes back to the title
  for (;;) {
    const again = wanted(), above = game.upThere && !quiet /* an answer comes before breakfast, also when she closed the game up there */, home = game.climb() === 'done' && has(HOME) && !above, id = home ? HOME : game.where;
    let free: (() => void) | null = null, going: Promise<void> | null = null;
    // The title comes up while the ink opens over the picture, not after it.
    if (app.ctx?.id === id) free = app.input.lock('title'); else { const there = new Promise<void>((r) => { bus.once('scene:ready', () => r()); }); going = app.go(id, undefined, { backdrop: true }); await Promise.race([there, going]); }
    if (quiet && home && going) { quiet = false; const all = going; void all.then(() => up()); await all; app.begin(); await again; continue; } quiet = false;
    const choice = ui.cover({ extras: home && has(LETTER), going: above }); up();
    if (!home) audio.over('title'); // (heard from her first click or key on; the window after the end has a music of its own)
    audio.ready(id === 'prologue'); // while she looks at the cover, the first sounds are made
    const first = game.climb() === 'new', c = await choice; audio.over(null, 3); if (first && id === 'prologue' && 'go' in c && c.go === 'begin') audio.greet();
    free?.(); app.hasten(); await app.settled;
    if (!('go' in c) || c.go !== 'begin') await going; // another place: only when this one has opened
    if ('climb' in c) await game.load(c.climb); // (now that nothing opens any more: it must not write into the climb that comes)
    else if ('visit' in c) await game.visit(c.visit);
    else if (c.go === 'fresh') await game.begin(true);
    else {
      if (c.go === 'read' && has(LETTER)) await app.go(LETTER); else app.begin();
      if (c.go === 'read' || c.go === 'answer') bus.emit('cover:letter', { how: c.go }); // the last scenes listen
    }
    await again;
  }
}
