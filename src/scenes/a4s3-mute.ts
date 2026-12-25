/** The summit: what lies about and is not its turn (docs/acts/answers.md, src/game/asleep.ts). Anna clicked the empty stand thirty-seven times. */
import type { Not } from '../core/interact';
import { FULL } from '../game/answers';
import type { Piece } from './a4s3-pieces';

export interface Now { readonly part: number; readonly held: Piece | null; readonly carrying: boolean; is(k: string): boolean; fixed(p: Piece): boolean; at(k: string): Piece | null; piece(id: string): Piece | undefined }
const later = (say: NonNullable<Extract<Not, { say?: unknown }>>['say']): Not => ({ say, why: 'later' });

export function mute(id: string, n: Now): Not {
  const [kind, who = ''] = id.split(':'), arms = !!n.held || n.carrying;
  if (id === 'piece:held' || kind === 'place' || kind === 'drops') return false;
  if (kind === 'piece') {
    const p = n.piece(who); if (!p || p.show <= 0.5 || p.where === 'held' || p.where === 'busy' || p.where === 'gone') return false; if (n.part === 0) return later('not.4-3.back');
    return who === 'say' ? 'not.4-3.say' : n.fixed(p) ? 'not.4-3.fixed' : arms ? FULL : null;
  }
  if (n.part === 0) return later('not.4-3.back'); if (n.part === 6) return null; // (nobody talks while the fox is about to say what he is)
  switch (kind) {
    case 'rack': return n.held ? 'not.4-3.fit' : n.carrying ? FULL : n.part === 2 || n.part === 3 ? 'not.4-3.rests' : ['not.4-3.rack1', 'not.4-3.rack2'];
    case 'hollow': return n.part !== 3 || n.at(who) ? false : 'not.4-3.hollow';
    case 'cup': return n.is('tea') ? 'not.4-3.cup2' : arms ? FULL : 'not.4-3.cup1';
    case 'kettle': return n.is('cups') ? null : arms ? FULL : n.part < 2 ? 'not.4-3.kettle1' : later('not.4-3.kettle2');
    case 'tin': return n.is(who === 'nagi' ? 'ame' : 'kin') ? 'not.4-3.tin2' : arms ? FULL : 'not.4-3.tin1';
    case 'mother': return n.part > 2 ? 'not.4-3.mum2' : arms ? FULL : 'not.4-3.mum1';
    case 'icicle': return n.is('kotoba') ? 'not.4-3.icicle2' : later('not.4-3.icicle1');
    case 'spring': return 'not.4-3.spring';
    case 'sack': return arms ? FULL : 'not.4-3.sack';
    case 'label': case 'plank': return arms ? FULL : null;
    default: return null;
  }
}
