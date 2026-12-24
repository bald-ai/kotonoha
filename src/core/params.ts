/**
 * Switches in the address, for tests, screenshots and the giver's page. Normal players never see them.
 *
 *   #scene=a1s2      open this scene directly (also 1-2)
 *   #spawn=gate      at this entrance
 *   #state=ink       everything unnamed   (state=colour: everything named)
 *   #t=12            run the scene for 12 seconds, then stop the clock (pictures are still drawn)
 *   #run             with t: don't stop, keep running from there
 *   #manual          no loop at all: only __k.step() moves time
 *   #cut             no ink wipe between scenes
 *   #flags=a,b=2     set story flags first
 *   #whole           the camera stays at the whole picture of every shot (lens.ts is off)
 *   #fresh           ignore the save and don't write one
 *   #blind=7         blindfold build: glyph shapes are swapped (see core/blind.ts)
 *   #dpr=1           pretend this device pixel ratio     #tier=0..2  fixed internal resolution     #scale=0.67  fixed dynamic resolution
 */
export interface Params {
  scene: string | null; spawn: string | null; state: 'ink' | 'colour' | null; t: number | null; run: boolean; manual: boolean; whole: boolean; cut: boolean; fresh: boolean; blind: number; dpr: number | null; tier: number | null; scale: number | null;
  flags: [string, string | number | boolean][];
  has(key: string): boolean; get(key: string): string | null;
}
export function readParams(hash: string): Params {
  const m = new Map<string, string>();
  for (const part of hash.replace(/^#/, '').split('&')) { if (!part) continue; const i = part.indexOf('='); m.set(decodeURIComponent(i < 0 ? part : part.slice(0, i)), i < 0 ? '' : decodeURIComponent(part.slice(i + 1))); }
  const num = (k: string) => { const v = m.get(k); return v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v); };
  const scene = m.get('scene') || null, st = m.get('state');
  return {
    scene: scene ? scene.replace(/^(\d+)-(\d+)$/, 'a$1s$2') : null, spawn: m.get('spawn') || null, state: st === 'ink' ? 'ink' : st === 'colour' || st === 'color' || st === 'full' ? 'colour' : null,
    t: num('t'), run: m.has('run'), manual: m.has('manual'), whole: m.has('whole'), cut: m.has('cut') || m.has('t'), fresh: m.has('fresh'), blind: m.has('blind') ? (num('blind') ?? 1) : 0, dpr: num('dpr'), tier: num('tier'), scale: num('scale'),
    flags: (m.get('flags') ?? '').split(',').filter(Boolean).map((f) => { const [k, v] = f.split('='); return [k, v === undefined ? true : v === 'true' ? true : v === 'false' ? false : Number.isNaN(Number(v)) ? v : Number(v)]; }),
    has: (k) => m.has(k), get: (k) => m.get(k) ?? null,
  };
}
export const params: Params = readParams(typeof location === 'undefined' ? '' : location.hash);
