/** Everything test/core-sight.test.mjs needs, in one bundle (so that there is one three.js and one Nav). */
export { Scene, Mesh, MeshBasicMaterial, Vector3 } from 'three';
export { Geo } from '../src/kit/geo';
export { CameraRig } from '../src/core/camera';
export { Nav } from '../src/core/nav';
export * as sight from '../src/core/sight';
export { Courier, SmallStone, Fox, Cat } from '../src/chars';
