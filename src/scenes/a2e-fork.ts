/** The fork behind II-F, before the cable car. See fork.ts. */
import { MOODS } from '../core/mood';
import { fork } from './fork';

export default fork({ id: 'a2e-fork', signs: { road: 'ゆき', detour: '雨' }, mood: { ...MOODS.rainNight }, pal: 'ferry' });
