/** IV-2, three kinds of air: the haze around somebody very small, the clear night of the plateau, the morning. */
import { MOODS, type MoodSpec } from '../core/mood';

export const NIGHT: MoodSpec = { ...MOODS.moonNight, disc: 0, snow: 0.85, light: '#5f7db4', shade: '#1f2d55', fog: '#53699c', fogNear: 26, fogFar: 120, mist: 0, snowfall: 0.12, wind: 0.25, windYaw: 70, glow: 0.9, sunYaw: 40, sunPitch: 24 };
export const TINY: MoodSpec = { ...NIGHT, fog: '#6f86b8', fogNear: 7, fogFar: 34, snowfall: 0.05, light: '#6d88ba', shade: '#28386a' };
export const DAY: MoodSpec = { ...MOODS.dawn, disc: 0, night: 0, snow: 0.9, light: '#fff0dc', shade: '#a9a3d4', fog: '#fbdcc8', fogNear: 30, fogFar: 150, mist: 0, snowfall: 0, wind: 0.3, windYaw: 70, sunYaw: 128, sunPitch: 22, ink: '#1b191d' };
