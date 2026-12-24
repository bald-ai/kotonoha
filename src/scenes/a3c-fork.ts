/** The fork behind III-1, before the street. See fork.ts. */
import { MOODS } from '../core/mood';
import { fork } from './fork';

export default fork({ id: 'a3c-fork', signs: { road: '人', detour: '本' }, mood: { ...MOODS.lanternNight, snow: 1, snowfall: 0.6 }, pal: 'cableCar' });
