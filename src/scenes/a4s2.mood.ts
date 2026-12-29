/** IV-2, four kinds of air: the white haze around somebody very small, the same haze at night, the clear night of the plateau, the morning. */
import { MOODS, type MoodSpec } from '../core/mood';

export const NIGHT: MoodSpec = { ...MOODS.moonNight, disc: 0, dusk: 0.6, snow: 0.85, light: '#a8bce4', shade: '#3a4a80', fog: '#53699c', fogNear: 26, fogFar: 120, mist: 0, snowfall: 0.12, wind: 0.25, windYaw: 70, glow: 0.9, sunYaw: 40, sunPitch: 24 };
/** Before anything has a name: bare paper, cold and blue like the hour before the sun, blue ink, and light from the left like on a desk. The world she stands in is a drawing. */
export const HAZE: MoodSpec = { ...MOODS.snowDay, paper: '#e8eefa', ink: '#1a2048', dusk: 0, melt: 0, disc: 0, night: 0, snow: 0.35, light: '#fffdf6', shade: '#a7b2d8', fog: '#ffffff', fogNear: 14, fogFar: 60, mist: 0, snowfall: 0, wind: 0.22, windYaw: 70, sunYaw: -58, sunPitch: 32 };
export const TINY: MoodSpec = { ...NIGHT, fog: '#6f86b8', fogNear: 7, fogFar: 34, snowfall: 0.05, light: '#b4c4e6', shade: '#46568c' };
export const DAY: MoodSpec = { ...MOODS.dawn, dusk: 0, melt: 0, disc: 0, night: 0, snow: 0.9, light: '#fff0dc', shade: '#a9a3d4', fog: '#fbdcc8', fogNear: 30, fogFar: 150, mist: 0, snowfall: 0, wind: 0.3, windYaw: 70, sunYaw: 128, sunPitch: 22, ink: '#1b191d' };
