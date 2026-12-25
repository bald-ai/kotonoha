/** What scenes import: `import { stage } from '../game'`. Documentation: docs/SYSTEMS.md. */
export { stage, type Stage, type StageOptions, type Target, type Puzzle, type Where, type LeafDef } from './stage';
import type { App } from '../core/app';
import { installGame as install, type Game } from './game';
import { flames, WAY } from './flames';
import { wayside } from './wayside';
/** The game on an app: once, from main.ts. */
export function installGame(app: App): Game { const g = install(app); app.dressed = wayside; g.lights = { has: (id) => (WAY as readonly string[]).includes(id), white: (been) => flames.white(been) }; return g; }
export { game, type Game } from './game';
export type { SetDef, TagDef, TagSet } from './hang';
export type { Ring, RingAct, RingDef } from './ring';
export type { Look, LookDef } from './look';
export type { SignDef, WrittenSign } from './signs';
export type { Plate, PlateDef, Slip, SlipDef } from './slips';
export type { StelesDef, Steles, StoneDef } from './stele';
export type { FreeLine, SpeakerDef, Voice } from './speech';
export type { FoxAct, FoxMind } from './fox';
export type { About } from './diary';
export { str, strs, hasStr, type StrId } from './strings';
export type * from './ports';
