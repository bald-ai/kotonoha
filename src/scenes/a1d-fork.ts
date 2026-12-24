/** The fork behind I-4, before the gate. See fork.ts. */
import { MOODS } from '../core/mood';
import { fork } from './fork';

export default fork({ id: 'a1d-fork', signs: { road: '山', detour: '犬' }, mood: { ...MOODS.goldenHour }, pal: 'terraces' });
