// What the browserless tests need from the game, in one bundle (see _stage.mjs).
export { App } from '../src/core/app';
export { bus } from '../src/core/events';
export { MAT, U } from '../src/core/materials';
export { MOODS } from '../src/core/mood';
export { params } from '../src/core/params';
export { defineScene } from '../src/core/scene';
export { store } from '../src/core/store';
export { installChars } from '../src/chars';
export { default as example } from '../src/scenes/_example';
