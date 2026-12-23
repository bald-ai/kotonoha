/** The game's letters: print (IM Fell Double Pica), pencil and small Japanese (Klee One). Cut down to what we use by tools/fonts.py. */
import fell from '../../assets/fonts/fell.woff2';
import fellItalic from '../../assets/fonts/fell-italic.woff2';
import klee from '../../assets/fonts/klee.woff2';

export const FONT_CREDIT = 'IM Fell Double Pica (Igino Marini), Klee One (Fontworks)';
let done: Promise<void> | null = null, print: Promise<void> | null = null;
const load = (name: string, data: Uint8Array, o?: FontFaceDescriptors): Promise<unknown> => { const f = new FontFace(name, data as BufferSource, o); document.fonts.add(f); return f.load().catch(() => null); };
/** The two that the first cover is set in. The pencil, which is three times as big, comes after them. */
export function loadPrint(): Promise<void> { return (print ??= typeof FontFace === 'undefined' ? Promise.resolve() : Promise.all([load('Fell', fell), load('Fell', fellItalic, { style: 'italic' })]).then(() => undefined)); }
/** All of them. */
export function loadFonts(): Promise<void> {
  return (done ??= (async () => {
    if (typeof FontFace === 'undefined') return;
    await loadPrint(); await load('Klee', klee, { weight: '400 700' });
  })());
}
