/** Which music plays where. Places of one act share instruments and key; each has its own tune, order and pace. */
import type { SceneMusic } from '../names.ts';
import type { Theme } from '../orchestra.ts';
import { band, credits, home, letter, prologue, title } from './home.ts';
import { cablecar, lantern, market, robot } from './lantern.ts';
import { finale, garden, pools, river, theatre } from './river.ts';
import { stone } from './stone.ts';
import { elders, seasons, steles, summit, tree } from './summit.ts';

/** Every theme is written for this many layers above "nothing but wind". */
export const LAYERS = 7;
export const THEMES: Record<SceneMusic, Theme> = {
  title, prologue,
  trailhead: { ...stone, gain: -0.5, form: 'A A2 B K A C B A2' },
  shrine: { ...stone, bpm: 60, form: 'S M SM A2 S2 M2 B SM', moods: { day: 'S S2 A2', night: 'M M2 C', both: 'SM B' } },
  grove: { ...stone, gain: -1, bpm: 72, form: 'R R A2 R K R B' }, // one tree, two trees, a wood
  terraces: { ...stone, gain: -1.2, form: 'T T2 T A T2 K' },
  gate: { ...stone, gain: -0.7, bpm: 64, form: 'W B W A2 W K' },
  ferry: river, pools, theatre, garden, finale,
  cablecar, shops: lantern, robot, market,
  seasons, steles, elders, tree,
  letter, credits, home, band,
};
export { summit };
