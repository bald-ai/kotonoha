/**
 * The valley under glass: only its rules, no picture (that is a2e.dome.ts). Whatever weather she pours in happens in there, and it stays.
 * Order counts: rain on the field and then sun is something else than sun and then rain. Nothing can be broken and nothing can be won.
 *
 *   const v = fresh();  const seen = pour(v, '雨');  wishes(v, has)  → who holds up a sign just now  ·  save(v) / load(text)
 */
export type Sky = '雨' | '日' | '雪' | '月' | '雷' | '雫' | '雲' | '花' | '風' | '電';
/** The jars on the board, in this order. */
export const JARS: readonly Sky[] = ['雨', '日', '雪', '月', '雲', '雫', '雷', '電', '花', '風'];
export interface Valley {
  /** 0 earth · 1 wet · 2 seedlings · 3 green · 4 gold · 5 cut, sheaves on their racks */ field: number;
  /** 0 a puddle … 4 so full that the house swims */ pond: number; ice: number;
  /** 0 … 3 */ snow: number;
  /** 0 bare · 1 green · 2 in blossom */ tree: number;
  /** 0 … 3: as large as the house */ mushroom: number;
  /** 0 dry · 1 wet · 2 frozen, stiff as a board */ wash: number;
  night: number; lamp: number; cloud: number;
  /** The last two weathers. */ sky: Sky | ''; before: Sky | '';
  /** How many wishes have come true in there. They build when things go well. */ given: number;
}
export type Seen = 'wet' | 'seeds' | 'green' | 'gold' | 'harvest' | 'ripe' | 'puddle' | 'float' | 'land' | 'ice' | 'thaw' | 'snow' | 'melt' | 'leaf' | 'bloom' | 'fall' | 'mushroom' | 'dry' | 'soaked' | 'stiff' | 'night' | 'day' | 'twomoons' | 'lamp' | 'dark' | 'cloud' | 'wedding' | 'three' | 'kite' | 'built' | Wish;
export type Wish = 'あめ' | 'はれ' | 'ゆき' | 'つき' | 'かぜ';
/** Who wants it, and what grants it. */
export const GRANTS: Readonly<Record<Wish, Sky>> = { あめ: '雨', はれ: '日', ゆき: '雪', つき: '月', かぜ: '風' };
export const WHO: Readonly<Record<Wish, string>> = { あめ: 'frog', はれ: 'washing', ゆき: 'children', つき: 'bench', かぜ: 'kite' };
/** They have something new when so many wishes have come true: a bridge, a second house, a very small tea house. */
export const BUILD: readonly number[] = [3, 7, 12];

export const fresh = (): Valley => ({ field: 0, pond: 1, ice: 0, snow: 0, tree: 1, mushroom: 0, wash: 1, night: 0, lamp: 0, cloud: 0, sky: '', before: '', given: 0 });
export const built = (v: Valley): number => BUILD.filter((n) => v.given >= n).length;

/** Who holds up a sign now: never fewer than two, never more than three. The state itself wants something, so there is always a way. */
export function wishes(v: Valley, has: (s: Sky) => boolean = () => true): Wish[] {
  const l: Wish[] = [v.night || v.wash ? 'はれ' : 'つき', v.snow ? 'あめ' : 'ゆき']; if (!v.snow && v.pond <= 1) l.push('あめ'); if (l.length < 3 && has('風') && v.sky !== '風' && !v.wash) l.push('かぜ'); if (l.length < 3 && !v.night && v.wash) l.push('つき'); return l.filter((w) => has(GRANTS[w])).slice(0, 3);
}
/** Pours one weather in and says what one could see. */
export function pour(v: Valley, w: Sky, has: (s: Sky) => boolean = () => true): Seen[] {
  const out: Seen[] = [], open = wishes(v, has), b0 = built(v), up = (n: number, to: number): void => { const f = v.pond; v.pond = Math.max(0, Math.min(4, f + n)); if (v.pond === 4 && f < 4) out.push('float'); else if (f === 4 && v.pond < 4) out.push('land'); else if (v.pond !== f && to) out.push('puddle'); };
  v.before = v.sky; v.sky = w;
  switch (w) {
    case '雨': v.cloud = 1; if (v.snow) { v.snow--; out.push('melt'); } if (v.ice) { v.ice = 0; out.push('thaw'); } up(1, 1); if (v.field === 0 || v.field === 5) { v.field = 1; out.push('wet'); } else if (v.field === 2) { v.field = 3; out.push('green'); } if (v.tree === 0) { v.tree = 1; out.push('leaf'); } if (v.wash !== 1) { v.wash = 1; out.push('soaked'); } break;
    case '雫': up(4, 0); if (v.ice) { v.ice = 0; out.push('thaw'); } if (v.field === 0) v.field = 1; if (v.wash !== 1) { v.wash = 1; out.push('soaked'); } break;
    case '日': v.cloud = 0; if (v.night) { v.night = 0; out.push('day'); } if (v.ice) { v.ice = 0; out.push('thaw'); } else if (v.snow) { v.snow--; up(1, 0); out.push('melt'); } else { if (v.pond > 1) up(-1, 0); if (v.field === 1) { v.field = 2; out.push('seeds'); } else if (v.field === 3) { v.field = 4; out.push('gold'); } else if (v.field === 4) { v.field = 5; out.push('harvest'); } } if (v.wash) { v.wash = 0; out.push('dry'); } break;
    case '雪': v.cloud = 1; if (v.snow < 3) v.snow++; out.push('snow'); if (!v.ice && v.pond) { v.ice = 1; out.push('ice'); } if (v.tree === 2) { v.tree = 2; } if (v.wash === 1) { v.wash = 2; out.push('stiff'); } break;
    case '月': v.cloud = 0; if (!v.night) { v.night = 1; out.push('night'); } if (v.pond >= 3 && !v.ice) out.push('twomoons'); break;
    case '雲': v.cloud = 1; out.push('cloud'); break;
    case '花': if (v.tree !== 2) { v.tree = 2; out.push('bloom'); } break;
    case '風': v.cloud = 0; out.push('kite'); if (v.tree === 2) { v.tree = 1; out.push('fall'); } if (v.wash === 1) { v.wash = 0; out.push('dry'); } break;
    // people in Japan say that thunder makes mushrooms grow, and that lightning makes the rice ripe
    case '雷': v.cloud = 1; if (v.field === 2 || v.field === 3) { v.field = 4; out.push('ripe'); } if (v.mushroom < 3) { v.mushroom++; out.push('mushroom'); } else { v.mushroom = 0; out.push('fall'); } break;
    case '電': v.lamp = v.lamp ? 0 : 1; out.push(v.lamp ? 'lamp' : 'dark'); break;
  }
  if ((w === '日' && v.before === '雨') || (w === '雨' && v.before === '日')) out.push('wedding');
  if (v.snow && v.night && v.tree === 2 && (w === '雪' || w === '月' || w === '花')) out.push('three');
  for (const x of open) if (GRANTS[x] === w) { v.given++; out.push(x); } if (built(v) > b0) out.push('built'); return out;
}
/** She has been away for a long while, up on the big mountain: down here it has become winter (act 3), then spring (act 4), and they have not been idle. */
export function later(v: Valley, act: number): Valley {
  const n = { ...v, sky: '' as const, before: '' as const, wash: 0, cloud: 0, lamp: 1, given: v.given + 3 }; if (act >= 4) return { ...n, snow: 0, ice: 0, tree: 2, field: 2, night: 0, pond: 2, mushroom: 0 }; return { ...n, snow: 2, ice: 1, tree: 0, field: 5, night: 1, pond: 2, mushroom: 0 };
}
const KEYS = ['field', 'pond', 'ice', 'snow', 'tree', 'mushroom', 'wash', 'night', 'lamp', 'cloud'] as const;
export const save = (v: Valley): string => `${KEYS.map((k) => v[k]).join('')},${v.given},${v.sky},${v.before}`;
export function load(s: string): Valley { const v = fresh(), [a, n, x, y] = s.split(','); if (!a || a.length !== KEYS.length) return v; KEYS.forEach((k, i) => { v[k] = Number(a[i]) || 0; }); v.given = Number(n) || 0; v.sky = JARS.find((j) => j === x) ?? ''; v.before = JARS.find((j) => j === y) ?? ''; return v; }
