import * as THREE from 'three';
import { makeMats } from '../src/materials.js';
import { buildWorld } from '../src/world.js';
const t0 = Date.now(); const m = makeMats(null); const W = buildWorld(m); W.setTracker(.3); W.setFar(.3);
let meshes = 0, inst = 0, tris = 0; W.root.traverse(o => { if (o.isMesh) { meshes++; if (o.isInstancedMesh) inst += o.count; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
console.log('world built in', Date.now() - t0, 'ms; meshes', meshes, 'instances', inst, 'tris(M)', (tris / 1e6).toFixed(2));
// ---- stage: every scene must update without throwing across the whole timeline ----
import { buildStage } from '../src/stage.js';
import { DURATION } from '../src/timing.js';
{
  const t1 = Date.now(), S = buildStage(m), cam = new THREE.PerspectiveCamera(40, 9 / 16); cam.position.set(0, 3000, 10); cam.updateMatrixWorld();
  let n = 0, labels = Object.keys(S.labels).length;
  for (const seg of ['home', 'panel1', 'cell', 'panel2', 'inv', 'trafo']) for (let t = 0; t < DURATION; t += .25) { S.update(t, seg, cam); n++; }
  let meshes = 0; S.group.traverse(o => { if (o.isMesh) meshes++; });
  console.log('stage built + ' + n + ' updates in', Date.now() - t1, 'ms; labels', labels, 'meshes', meshes);
}
