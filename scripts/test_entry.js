import * as THREE from 'three';
import { makeMats } from '../src/materials.js';
import { buildWorld } from '../src/world.js';
const t0 = Date.now(); const m = makeMats(null); const W = buildWorld(m); W.setTracker(.3); W.setFar(.3);
let meshes = 0, inst = 0, tris = 0; W.root.traverse(o => { if (o.isMesh) { meshes++; if (o.isInstancedMesh) inst += o.count; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
console.log('world built in', Date.now() - t0, 'ms; meshes', meshes, 'instances', inst, 'tris(M)', (tris / 1e6).toFixed(2));
