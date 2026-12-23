/** The game's letters: print (IM Fell Double Pica), pencil and small Japanese (Klee One). Cut down to what we use by tools/fonts.py. */
import fell from '../../assets/fonts/fell.woff2';
import fellItalic from '../../assets/fonts/fell-italic.woff2';
import klee from '../../assets/fonts/klee.woff2';

export const FONT_CREDIT = 'IM Fell Double Pica (Igino Marini), Klee One (Fontworks)';
let done: Promise<void> | null = null;
export function loadFonts(): Promise<void> {
  return (done ??= (async () => {
    if (typeof FontFace === 'undefined') return;
    const all = [new FontFace('Fell', fell), new FontFace('Fell', fellItalic, { style: 'italic' }), new FontFace('Klee', klee, { weight: '400 700' })];
    for (const f of all) document.fonts.add(f);
    await Promise.all(all.map((f) => f.load().catch(() => null)));
  })());
}
