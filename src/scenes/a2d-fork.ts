/** The fork behind II-3, before the garden. See fork.ts. */
import { MOODS } from '../core/mood';
import { fork } from './fork';

export default fork({ id: 'a2d-fork', signs: { road: 'にわ', detour: '竹' }, mood: { ...MOODS.moonNight }, pal: 'theatre' });
