/**
 * What she wants, one line at a time: the pause page shows it, and whoever is lost opens that page.
 * The words are in docs/STORY.md ("What she wants"), the whole table with "from when to when" in docs/GOALS.md.
 *
 * One list per place, in the order of the story: [line, puzzles, flag].
 *   puzzles   the line stands while one of these is the open puzzle, the first one, the same that the fox helps with (Stage.current)
 *   flag      from this fact on (g.mark) it is next. Read while nothing is open: in the middle of a long scene, right after a reload, at the end of a place.
 *             The same puzzle in two rows: the last row whose flag is set
 * The first line is there from the first moment. While nothing is open it never goes back to an earlier line. Where she may choose the order, the rows have no flag.
 * The stage looks five times in two seconds, so nobody has to remember to set, change or clear anything, and a saved game finds its line by itself.
 *
 * Not in this list: places that work it out themselves and call g.goal('goal.…') whenever something changes (I-2 to I-5, IV-2),
 * and puzzles whose line depends on how far she is (Puzzle.goal: the ribbon of II-4, the hooks and parcels of III-2, the garden of IV-1). IV-4 has none.
 */
import type { StrId } from './strings';

export type Goal = readonly [line: StrId, puzzles?: readonly string[] | null, flag?: string];
export const GOALS: Readonly<Record<string, readonly Goal[]>> = {
  prologue: [
    ['goal.p.a'],
    ['goal.p.b', null, 'white'],
  ],
  a1s1: [
    ['goal.1-1.a', ['look:A', 'set:mountain']],
    ['goal.1-1.b', ['look:B', 'look:C', 'set:valley']],
    ['goal.1-1.c', null, 'whole'],
  ],
  a1d: [
    ['goal.1-d.a', ['brook']],
    ['goal.1-d.b', ['stairs'], 'over'],
    ['goal.1-d.c', ['crow'], 'up'],
    ['goal.1-d.d', ['big'], 'got'],
    ['goal.1-d.e', ['throw'], 'dog'],
    ['goal.1-d.f', ['stay'], 'fetched'],
    ['goal.1-d.g', ['ring:torch'], 'laid'],
    ['goal.1-d.h', ['ear'], 'lit'],
    ['goal.1-d.i', ['way'], 'hill'],
  ],
  a2s1: [
    ['goal.2-1.a', ['ki']],
    ['goal.2-1.b', ['kawa'], 'named.a2s1.き'],
    ['goal.2-1.c', ['crank'], 'named.a2s1.かわ'],
    ['goal.2-1.d', ['four'], 'up'],
    ['goal.2-1.e', ['wani'], 'tour'],
    ['goal.2-1.f', ['kame'], 'wani'],
    ['goal.2-1.g', ['way'], 'risen'],
  ],
  a2s2: [
    ['goal.2-2.a', ['two wishes']],
    ['goal.2-2.b', ['three presents']],
    ['goal.2-2.c', ['wake it']],
    ['goal.2-2.d', ['ha-shi']],
    ['goal.2-2.e', ['big rain'], 'sticks'],
    ['goal.2-2.f', ['big rain'], 'crossed'],
    ['goal.2-2.g', ['umbrella']],
    ['goal.2-2.h', ['ring:bridge'], 'kasa'],
    ['goal.2-2.i', ['ha-shi with a sign']],
    ['goal.2-2.j', ['this ha-shi']],
    ['goal.2-2.k', null, 'passed'],
  ],
  a2s3: [
    ['goal.2-3.a', ['wood']],
    ['goal.2-3.b', ['come'], 'open2'],
    ['goal.2-3.c', ['swap'], 'open3'],
    ['goal.2-3.d', ['night'], 'open4'],
    ['goal.2-3.e', ['moon']],
    ['goal.2-3.f', ['eat']],
    ['goal.2-3.g', ['home'], 'open5'],
    ['goal.2-3.h', ['and'], 'open6'],
    ['goal.2-3.i', ['paint'], 'open7'],
    ['goal.2-3.j', ['road'], 'open8'],
  ],
  a2d: [
    ['goal.2-d.a', ['bowls']],
    ['goal.2-d.b', ['ring:wood'], 'served'],
    ['goal.2-d.j', ['count'], 'bow'],
    ['goal.2-d.c', ['note1'], 'counted'],
    ['goal.2-d.k', ['umbrella'], 'n1'],
    ['goal.2-d.d', ['names'], 'umbrella'],
    ['goal.2-d.e', ['stems'], 'stone'],
    ['goal.2-d.f', ['dig'], 'stem'],
    ['goal.2-d.g', ['lid'], 'dug'],
    ['goal.2-d.h', ['board'], 'treasure'],
    ['goal.2-d.i', ['round'], 'found'],
    ['goal.2-d.l', ['hide'], 'turn'],
  ],
  a2e: [
    ['goal.2-e.a', ['dolls']],
    ['goal.2-e.b', ['ring:pot', 'ride'], 'calm'],
    ['goal.2-e.c', ['ring:pot', 'drum'], 'up'],
    ['goal.2-e.d', ['ring:pot'], 'cool'],
    ['goal.2-e.e', ['hook', 'tail', 'plug'], 'cat'],
    ['goal.2-e.f', ['sign'], 'plug'],
    ['goal.2-e.g', ['valley0', 'way', 'valley'], 'on'],
  ],
  a2s4: [
    ['goal.2-4.a', ['gate']],
    ['goal.2-4.b', ['ribbon'], 'gate'],
    ['goal.2-4.d', null, 'sung'],
    ['goal.2-4.e', ['way'], 'afloat'],
  ],
  a2f: [
    ['goal.2-f.a', ['tube']],
    ['goal.2-f.b', ['sounds'], 'pictures'],
    ['goal.2-f.c', null, 'sounds'],
    ['goal.2-f.d', ['own'], 'shown'],
    ['goal.2-f.c', null, 'own'],
  ],
  a3s1: [
    ['goal.3-1.a', ['ring:chika']],
    ['goal.3-1.b', ['car'], 'badge'],
    ['goal.3-1.c', ['car'], 'go'],
    ['goal.3-1.d', ['soup'], 'out'],
    ['goal.3-1.e', null, 'round2'],
    ['goal.3-1.f', ['car2']],
    ['goal.3-1.g', null, 'go2'],
  ],
  a3s2: [
    ['goal.3-2.a', ['lower']],
    ['goal.3-2.c', ['upper'], 'lower'],
    ['goal.3-2.e', ['gate'], 'upper'],
    ['goal.3-2.f', ['hut']],
    ['goal.3-2.g', ['out'], 'out'],
  ],
  a3s3: [
    ['goal.3-3.a', ['bark']],
    ['goal.3-3.b', ['heap'], 'bark'],
    ['goal.3-3.c', ['handle']],
    ['goal.3-3.d', ['peg']],
    ['goal.3-3.e', ['light']],
    ['goal.3-3.f', ['turn']],
    ['goal.3-3.g', ['drawer']],
    ['goal.3-3.h', ['hollow'], 'box'],
    ['goal.3-3.i', ['beat'], 'hollow'],
    ['goal.3-3.j', ['ring:brow'], 'beats'],
    ['goal.3-3.k', ['badge'], 'see'],
    ['goal.3-3.l', ['shoulder'], 'name'],
  ],
  a3s4: [
    ['goal.3-4.a', ['ring:chika', 'box', 'arch']],
    ['goal.3-4.b', ['stalls'], 'arch'],
    ['goal.3-4.c', ['orders']],
    ['goal.3-4.d', ['words']],
    ['goal.3-4.e', ['star']],
    ['goal.3-4.f', ['star'], 'to'],
    ['goal.3-4.g', ['gifts'], 'tree'],
    ['goal.3-4.h', ['ring:badge'], 'ask'],
    ['goal.3-4.i', ['envelope'], 'mark'],
    ['goal.3-4.j', null, 'name'],
  ],
  a3d: [
    ['goal.3-d.a', ['first']],
    ['goal.3-d.b', ['middle'], 'night'],
    ['goal.3-d.c', ['lever'], 'alone'],
    ['goal.3-d.d', ['plug'], 'low'],
    ['goal.3-d.e', ['plug'], 'seen'],
    ['goal.3-d.f', ['start', 'go'], 'prince'],
    ['goal.3-d.g', ['far'], 'top'],
    ['goal.3-d.h', ['out'], 'far'],
  ],
  a4s3: [
    ['goal.4-3.a', ['fire']],
    ['goal.4-3.b', ['labels'], 'fire'],
    ['goal.4-3.c', ['plank'], 'kin'],
    ['goal.4-3.d', ['tea'], 'bridge'],
    ['goal.4-3.e', ['words'], 'tea'],
    ['goal.4-3.f', ['drops'], 'words'],
    ['goal.4-3.g', ['tag'], 'kotoba'],
  ],
};
