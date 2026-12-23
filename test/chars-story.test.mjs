// What she wears follows the story, also after a reload, and a scene that says something else keeps the last word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

globalThis.location ??= { hash: '' };
const { installChars, bus, store, Object3D } = await load('test/_chars-entry.ts');
const set = {}, app = { setPlayer() {}, understudies: [], params: {}, ctx: { reveal: { set: (c, k) => { set[c] = k; } } } }, her = installChars(app);
const go = (start) => { bus.emit('scene:leave', { id: 'a', to: 'b' }); start?.(); bus.emit('scene:enter', { id: 'b', from: 'a' }); };
test('hat until she has her name, then on her back, with the badge', () => {
  go(); assert.equal(her['head'], 'hat'); assert.equal(her.badge, false); assert.equal(set[59], 0);
  store.set('her.dress', true); go(); assert.equal(her['head'], 'back'); assert.equal(her.badge, true); assert.equal(set[59], 1);
});
test('a scene that dresses her in its start() is not overruled, the next one starts afresh', () => { go(() => her.wearing('hood')); assert.equal(her['head'], 'hood'); go(); assert.equal(her['head'], 'back'); });
test('things from the last scene do not stay in her hands, things from the new one do', () => {
  const old = new Object3D(), fresh = new Object3D(); her.hold.add(old); go(() => her.hand.add(fresh)); assert.equal(old.parent, null); assert.equal(fresh.parent, her.hand); fresh.removeFromParent();
});
