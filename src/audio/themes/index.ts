/** Which music plays where. Places of one act share instruments and key; each has its own tune, order and pace. */
import type { SceneMusic } from '../names.ts';
import type { Theme } from '../orchestra.ts';
import { lonely } from '../tunes.ts';
import { act1, act2, act3, act4, band, credits, home, letter, prologue, title } from './home.ts';
import { lostfound, nighttrain, teahouse, weather } from './detours.ts';
import { cablecar, lantern, market, robot } from './lantern.ts';
import { bamboo, finale, garden, pools, river, theatre } from './river.ts';
import { stone } from './stone.ts';
import { elders, seasons, steles, summit, tree } from './summit.ts';

/** Every theme is written for this many layers above "nothing but wind". */
export const LAYERS = 7;
/** The bars one can hum: [section, player, how many]. Everything that belongs to a place is made of them (tunes.ts). The third column: where the shared white music of the act begins. */
const own = (t: Theme, tune: Theme['tune'], turn = 0, front: Theme['front'] = [2]): Theme => { const x = { ...t, tune, front }; return x.void?.startsWith('?') ? lonely(x, x.void.split(/\s+/).slice(1), turn) : x; };
const six: [string, string, number] = ['LB', 'mel', 8];
export const THEMES: Record<SceneMusic, Theme> = {
  title, prologue,
  trailhead: own({ ...stone, gain: -0.5, form: 'A A2 B K A C B A2' }, ['A', 'solo'], 0, [5]),
  shrine: own({ ...stone, bpm: 60, form: 'S M SM A2 S2 M2 B SM', moods: { day: 'S S2 A2', night: 'M M2 C', both: 'SM B' } }, ['S', 'day'], 1, [4.5]),
  grove: own({ ...stone, gain: -1, bpm: 72, form: 'R R A2 R K R B' }, ['R', 'solo'], 2, [3, 'tree3']), // one tree, two trees, a wood
  terraces: own({ ...stone, gain: -1.2, form: 'T T2 T A T2 K' }, ['T', 'solo'], 3, [5]),
  gate: own({ ...stone, gain: -0.7, bpm: 64, form: 'W1 W B W1 A2 W K' }, ['W1', 'solo'], 4, [3]),
  quarry: own({ ...stone, gain: -1, bpm: 62, form: 'Q Q2 K Q A2 Q2 C' }, ['Q', 'solo'], 2, [4]), // a1d, One Line Short: one note short
  ferry: own(river, ['F1', 'solo'], 0, [5]), pools: own(pools, ['E1', 'solo', 8], 2, [2, 'call echo']), theatre: own(theatre, ['K1', 'solo'], 0, [5, 'shami']), garden: own(garden, ['N1', 'riff', 1], 0, [3]), finale: own(finale, ['G1', 'mel'], 0, [6]),
  bamboo: own(bamboo, ['P1', 'solo'], 1, [5, 'shami']),
  cablecar: own(cablecar, ['C1', 'solo'], 0, [0.5, 'box']), shops: own(lantern, ['L1', 'solo'], 1, [2.5, 'box']), robot: own(robot, ['R1', 'box', 8], 0, [6, 'box wood']), market: own(market, ['X1', 'solo', 8], 0, [3.5, 'box']),
  seasons: own(seasons, ['Y1', 'spring'], 0, [2, 'spring summer autumn winter']), steles: own(steles, ['Q1', 'solo'], 2, [0]), elders: own(elders, ['E3', 'stone'], 4, [0]), tree,
  letter: own(letter, six, 0, [4, 'box']), credits: own(credits, six, 0, [0]), home: own(home, six, 0, [0]), band,
  lostfound: own(lostfound, ['P1', 'solo', 8], 2, [6]), nighttrain: own(nighttrain, ['N1', 'solo'], 3, [3, 'box']), weather: own(weather, ['D1', 'solo'], 2, [3]), teahouse: own(teahouse, ['T1', 'solo'], 1, [3, 'two bue']),
  act1, act2, act3, act4,
};
/**
 * How loud a place is with 1 to 7 layers, corrected so that it grows by about 4 dB from its first word to its last, in even steps. Before, most places were as loud with half their words as with all
 * of them (theatre, bamboo and seasons not a tenth of a dB louder): the flute comes in with the fourth layer, and after that only colours were added. Measured with 30 to 45 s of each (28 December).
 */
const GROW: Partial<Record<SceneMusic, readonly number[]>> = {
  trailhead: [0.8, 0.1, 0.3, -1.9, -1.4, -0.9, -0.4], shrine: [-0.8, -0.8, -0.6, -0.5, -0.5, -0.4, -0.4], grove: [-0.6, -0.9, -0.6, -1, -0.3, 0.1, 0.6], terraces: [-2.4, -1.4, -1.3, -1.1, -0.6, -0.4, 0.2], gate: [0, 0, 0.4, -1, -0.3, 0, 0.7], quarry: [1.6, 1.3, 1, -1.6, -1, -0.3, 0.4],
  ferry: [0.5, 1.2, 0.9, -1.6, -0.9, -0.2, 0.4], pools: [0.6, 1, 0.8, -0.6, -0.4, 0, 0.4], theatre: [-3.6, -3.3, -3.1, -1.7, -1, -0.3, 0.4], garden: [-1.9, -1.2, -1.1, -1.8, -1.1, -0.3, 0.4], bamboo: [-3.6, -3.6, -3.3, -2, -1.1, -0.3, 0.4], weather: [-1.9, -1.2, -0.8, -1.7, -1, -0.3, 0.4],
  cablecar: [-0.9, -1.7, -1.6, -0.9, -0.4, 0, 0.4], shops: [-1.6, -2, -0.9, -0.9, -0.3, 0.1, 0.4], market: [-1.4, -1.5, -0.6, -0.8, -0.2, 0.1, 0.4], nighttrain: [-1.8, -2.4, -1.4, -1.2, -0.6, -0.1, 0.4], lostfound: [-1, -1.1, -0.3, -0.5, 0.1, 0.3, 0.4],
  seasons: [-3.6, -3.2, -2.5, -1.8, -1.1, -0.3, 0.4], steles: [1.6, -0.1, -0.5, -0.3, -0.2, 0.1, 0.4], elders: [-1.5, -0.8, -1, -0.4, 0.3, 0.4, 0.4], teahouse: [-1.5, -1.1, -1, -1.7, -1, -0.3, 0.4],
};
for (const [k, v] of Object.entries(GROW)) THEMES[k as SceneMusic].grow = v;
export { summit };
