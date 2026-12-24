/** The fork behind III-4, before the garden of seasons. See fork.ts. */
import { MOODS } from '../core/mood';
import { fork } from './fork';

export default fork({ id: 'a3d-fork', signs: { road: '庭', detour: '車' }, mood: { ...MOODS.lanternNight, snow: 1, snowfall: 0.6 }, pal: 'market' });
