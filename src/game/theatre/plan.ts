/** From a row of tiles to a plan for the stage: who does what to whom, in words the rules in acts.ts understand. */
import type { Phrase, SentenceResult } from '../../lang/sentence';
import { CAST, type ActorId } from './cast';
import type { Plan, Role } from './show';

const SIZE: Readonly<Record<string, number>> = { chiisai: 0.55, ookii: 1.55 };
type Good = Extract<SentenceResult, { ok: true }>;

export function planOf(r: Good): Plan {
  const seen = new Map<ActorId, number>(), s = r.scene;
  const role = (p: Phrase): Role | null => {
    const id = p.noun.id as ActorId; if (!(id in CAST)) return null;
    const n = seen.get(id) ?? 0; seen.set(id, n + 1);
    let size = 1; for (const a of p.adjs) size *= SIZE[a.id] ?? 1;
    const owner = p.of && !p.noun.spot && p.of.noun.id in CAST ? (p.of.noun.id as ActorId) : undefined;
    return { id, n: n > 0 ? 1 : 0, size, ...(owner ? { owner } : {}) };
  };
  const list = (p?: Phrase): Role[] => { const out: Role[] = []; for (let q = p; q; q = q.and) { const x = role(q); if (x) out.push(x); } return out; };
  const agents = list(s.agent), objects = list(s.object), mates = list(s.with);
  let goal: Plan['goal'];
  if (s.goal) {
    const g = s.goal, spot = g.noun.spot, at = spot ? (g.of ? role(g.of) : null) : role(g);
    goal = { where: spot ?? (g.noun.at === 'on' ? 'on' : g.noun.at === 'in' ? 'in' : 'to'), ...(at ? { at } : {}) };
  }
  return { verb: s.action, agents, objects, mates, ...(goal ? { goal } : {}), ...(r.twist ? { twist: r.twist } : {}), ...(s.too ? { too: true } : {}), text: r.text, romaji: r.romaji, english: r.english };
}
