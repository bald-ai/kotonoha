/**
 * The album in the notebook: one page for every place, and up to four pictures that can be taken there. A picture is taken by itself, at the best
 * moment (stage.keep). What she has not seen yet is an empty corner with half a sentence in pencil: enough to make her curious, never what to do.
 * The first one of a place lies on the way, so that no page stays empty. The words are in docs/STORY.md ("The album"): pic.<name>.a below the
 * picture, pic.<name>.q in the empty corner.
 */
export const ALBUM: Readonly<Record<string, readonly string[]>> = {
  prologue: ['before', 'slap', 'after'],
  a1s1: ['cork', 'root', 'koi', 'dolmen'],
  a1s2: ['meet', 'sea', 'stars', 'east'],
  a1s3: ['rest', 'burnt', 'bird', 'hon'],
  a1s4: ['dear', 'fruit', 'bath', 'dog'],
  a1s5: ['turned', 'flash', 'stuck', 'doorway'],
  a2s1: ['nagi', 'dive', 'island', 'bows'],
  a2s2: ['hand', 'god', 'sweet', 'planks'],
  a2s3: ['bite', 'road', 'wedding', 'three'],
  a2s4: ['breath', 'chase', 'plums', 'cockle'],
  a2f: ['moon', 'sky', 'two', 'brows'],
  a3s2: ['suki', 'fir', 'kame', 'hotaru'],
  a4s1: ['year', 'bear'],
};
