/** The fork behind IV-2, before the three elders. See fork.ts. */
import { MOODS } from '../core/mood';
import { fork } from './fork';

export default fork({ id: 'a4d-fork', signs: { road: '上', detour: '茶' }, mood: { ...MOODS.dawn, snow: 1 }, pal: 'steles' });
