// Non-code imports understood by tools/build.mjs. Everything is inlined into dist/index.html.
declare module '*.woff2' { const bytes: Uint8Array<ArrayBuffer>; export default bytes; }
declare module '*.bin' { const bytes: Uint8Array<ArrayBuffer>; export default bytes; }
declare module '*.glsl' { const text: string; export default text; }
declare module '*.txt' { const text: string; export default text; }
declare module '*.svg' { const text: string; export default text; }

/** true in `node tools/build.mjs --dev`, false in the shipped build (dead code is removed). */
declare const __DEV__: boolean;
/** Short git hash of the build. */
declare const __BUILD__: string;
/** Set by tools/release.mjs when the file is a part of the game, not all of it: its closing card. null in every other build. */
declare const __RELEASE__: { readonly name: string; readonly title: string; readonly line: string; readonly small: string } | null;

/** Every scene file in src/scenes, collected by tools/build.mjs. */
declare module 'scenes:all' { const scenes: import('./core/scene').SceneDef[]; export default scenes; }
