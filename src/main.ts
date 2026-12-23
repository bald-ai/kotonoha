import { WebGLRenderer } from 'three';

// Placeholder until the runtime lands.
const canvas = document.getElementById('view') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: false });
renderer.setClearColor(0xefe6d2, 1);
renderer.clear();
