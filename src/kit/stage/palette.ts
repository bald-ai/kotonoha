/**
 * Pigments for ground and buildings, one set per act. Source colours of the "Living ink" look: the shader lays them on paper,
 * so they are a little stronger here than on screen. Change a set in one place and every scene of the act follows.
 */
import type { Col } from '../geo';

export interface Ground { /** top of the ground */ turf: Col; /** patches in it */ turf2: Col; /** worn, bare */ path: Col; earth: Col; rock: Col; rock2: Col; moss: Col; /** cut stone: steps, walls, lanterns */ stone: Col; stone2: Col; sand: Col; bed: Col }
export interface Built { wood: Col; wood2: Col; /** old, silver wood */ grey: Col; /** gates, railings */ red: Col; black: Col; roof: Col; roof2: Col; plaster: Col; paper: Col; rope: Col; gold: Col; iron: Col; glow: Col; cloth: Col; tile: Col }
export interface Palette { ground: Ground; built: Built }

const built: Built = {
  wood: '#a86a3c', wood2: '#7d4a2c', grey: '#a89a86', red: '#d8532f', black: '#2c2630', roof: '#5b7686', roof2: '#46606f', plaster: '#f0e6cf', paper: '#fbf4e2',
  rope: '#e3c98c', gold: '#d9a441', iron: '#4a4a55', glow: '#ffca72', cloth: '#3a5fae', tile: '#41607a',
};
/** Act I: moss, ochre and blue shadows. */
const autumn: Palette = { built, ground: { turf: '#d2c178', turf2: '#a9b678', path: '#ecdcb2', earth: '#b98a57', rock: '#a9a79c', rock2: '#7f8c93', moss: '#7da266', stone: '#c9c2b0', stone2: '#a8a496', sand: '#e6d3a4', bed: '#8a8468' } };
/** Act II: wet greens, indigo stone. */
const river: Palette = { built: { ...built, wood: '#8f7458', wood2: '#63503f', roof: '#c3a868', roof2: '#9c824c' }, ground: { turf: '#86ab86', turf2: '#5f9484', path: '#cfc3a0', earth: '#8b7a63', rock: '#8a99a2', rock2: '#5f7484', moss: '#5f9a78', stone: '#a9b4b8', stone2: '#87959c', sand: '#d4c8a4', bed: '#6f7f7c' } };
/** Act III: snow over dark wood, warm light. */
const town: Palette = { built: { ...built, wood: '#8a5a42', wood2: '#5c3a34', roof: '#48526e', roof2: '#363f58', plaster: '#e9dcc6' }, ground: { turf: '#cfd6e2', turf2: '#b7c2d6', path: '#dfe3ea', earth: '#7d7078', rock: '#8f97a8', rock2: '#69738c', moss: '#8a9aa0', stone: '#b9bfcb', stone2: '#959db0', sand: '#d6d8de', bed: '#66708a' } };
/** Act IV: high, bare, dawn. */
const summit: Palette = { built, ground: { turf: '#d9d8d2', turf2: '#c3cbd4', path: '#e9e4da', earth: '#a39a94', rock: '#aeb2bd', rock2: '#8590a6', moss: '#9fb09a', stone: '#d2d0ca', stone2: '#adb0b6', sand: '#e4dccb', bed: '#8d98a8' } };

export const PAL = { autumn, river, town, summit } as const;
export type PaletteName = keyof typeof PAL;
