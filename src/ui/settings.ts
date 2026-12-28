/** Her settings. Saved with the climb. Everybody may read them; only the settings page changes them: settings.set({ motion: true }). */
import { audio } from '../audio/index.ts';
import { bus } from '../core/events';
import { store } from '../core/store';

export interface Settings {
  music: number; sfx: number; muted: boolean;
  /** Bigger text: 0, 1, 2. */ text: 0 | 1 | 2;
  /** Less movement. null = as the computer says. */ calm: boolean | null;
  /** auto = the governor decides; the others pin the picture. */ picture: 'auto' | 'light' | 'fine' | 'full';
  /** How the writing moment works. */ brush: 'guided' | 'free' | 'skip';
  /** The ribbon that says what to do (todo.ts): always there, or its line only on the pause page. */ todo: 'always' | 'pause';
  /** The fox may help: a little, a lot, it cannot keep a secret. */ help: 1 | 2 | 3;
  /** Small kana above the kanji of the letter: only when she touches a word, or always. */ furigana: boolean;
  /** The English of the letter: after each line, or only when she asks for it. */ english: 'line' | 'tap';
}
declare module '../core/events' { interface Events { /** Something on the settings page was changed. */ settings: Settings } }

const init = (): Settings => ({ music: 0.8, sfx: 0.9, muted: false, text: 0, calm: null, picture: 'auto', brush: 'guided', todo: 'always', help: 2, furigana: false, english: 'line' });
const media = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)');

export const settings = {
  get(): Settings { return store.section('settings', init); },
  /** Less movement, by her choice or by the computer's. */
  get calm(): boolean { return settings.get().calm ?? !!media?.matches; },
  set(change: Partial<Settings>): void { Object.assign(settings.get(), change); store.touch(); settings.apply(); bus.emit('settings', settings.get()); },
  /** Bring the page and the sound in line with what is saved. */
  apply(): void {
    const s = settings.get(), r = document.documentElement;
    r.style.setProperty('--ts', String([1, 1.16, 1.34][s.text] ?? 1));
    r.classList.toggle('calm', settings.calm);
    audio.settings({ music: s.music, sfx: s.sfx, muted: s.muted });
  },
};
media?.addEventListener?.('change', () => settings.apply());
