/** All jokes by their sign. Files in gags/ call gag(); the player asks here. */
import type { ActDef } from './act';

export const GAGS = new Map<string, ActDef>();
export const EXTRAS = new Map<string, ActDef>();
/** What a thing does for two seconds when somebody calls it this. Several signs may share one. */
export function gag(signs: string | readonly string[], def: ActDef): void { for (const s of typeof signs === 'string' ? [signs] : signs) { if (GAGS.has(s)) throw new Error(`two jokes for ${s}`); GAGS.set(s, def); } }
/** Five seconds wherever she stands, when she joins two signs nobody asked for. */
export function extra(sign: string, def: ActDef): void { if (EXTRAS.has(sign)) throw new Error(`two events for ${sign}`); EXTRAS.set(sign, { d: 5, ...def }); }
