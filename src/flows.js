// Current / light visualisations that live in the WORLD scene. Colour language: DC amber, AC cyan, HV violet, sunlight warm white.
import * as THREE from 'three';
import { Path, Flow, DC_COL, AC_COL, HV_COL, sprite } from './fx.js';
import { L } from './world.js';
import { clamp, lerp, sstep } from './util.js';
const glow = (c, k = 2.2) => new THREE.Color(c).multiplyScalar(k);
function reveal(mesh, f) { const n = mesh.geometry.index.count; mesh.geometry.setDrawRange(0, Math.floor(clamp(f) * n / 3) * 3); mesh.visible = f > .002; }
function glowTube(path, col, r, seg) { const m = new THREE.MeshBasicMaterial({ color: glow(col, 1.6), toneMapped: false }); const t = path.tube(r, m, seg); t.frustumCulled = false; t.geometry.setDrawRange(0, 0); t.visible = false; return t; }
export const ROWS = [22, 23, 24, 25, 26, 27, 28, 29, 30];
export function buildFlows(W, m) {
  const F = { root: new THREE.Group() }; W.root.add(F.root); const R = F.root;
  const fz = r => W.fixedPos[r][0].z;
  /* ---- strings (series chain over the tables of one row) + DC cables to the combiner ---- */
  F.strings = []; F.cables = [];
  ROWS.forEach((r, k) => {
    const z = fz(r), pts = []; for (let c = 0; c < 12; c++) { const x = W.fixedPos[r][c].x; pts.push([x - 6.6, 1.28, z], [x + 6.6, 1.28, z]); }
    pts.push([-15.2, .4, z]);
    const sp = new Path(pts), lane = -11.5 + k * .25, zl = 62 + (k - 4) * .7, cz = 52.5 + (k - 4) * .12;
    const cp = new Path([[-15.2, .4, z], [lane, .25, z], [lane, .25, zl], [13.5, .25, zl], [13.5, .25, cz], [15.1, 1.0, cz]]);
    F.strings.push({ r, sp, cp, tube: glowTube(sp, DC_COL, .11, 160), ctube: glowTube(cp, DC_COL, .07, 120) }); R.add(F.strings[k].tube, F.strings[k].ctube);
  });
  F.stringFlow = new Flow({ paths: F.strings.map(s => s.sp), count: 90, color: glow(DC_COL, 2.4), size: .75, speed: 9 }); F.cableFlow = new Flow({ paths: F.strings.map(s => s.cp), count: 36, color: glow(DC_COL, 2.4), size: .38, speed: 7 });
  R.add(F.stringFlow.obj, F.cableFlow.obj);
  /* ---- inverter station -> MV (step-up) transformer: AC; MV transformer -> yard: high voltage ---- */
  const st = W.stations[2].position, mv = new THREE.Vector3(L.mvX, 0, 52.5);
  F.acPath = new Path([[st.x - 6.1, 1.15, 54.0], [-9.5, .9, 54.0], [-12.4, 1.1, 54.0], [mv.x + 1.0, 1.4, 53.7]]);
  F.acTube = glowTube(F.acPath, AC_COL, .09, 40); F.acFlow = new Flow({ paths: [F.acPath], count: 22, color: glow(AC_COL, 2.4), size: .32, mode: 'wave', speed: 4, amp: .0, freq: 1, wl: 2 }); R.add(F.acTube, F.acFlow.obj);
  F.collect = new Path([[mv.x, 2.7, 52.5], [-12.2, .6, 47], [-8, .55, 47], [-8, .55, -100], [-8, .55, -262], [-20, .6, -262], [-20, 4.5, -281], [-20, 6.8, -296], [-24, 10.4, -323]]);
  F.collectTube = glowTube(F.collect, HV_COL, .22, 260); F.collectFlow = new Flow({ paths: [F.collect], count: 120, color: glow(HV_COL, 2.4), size: 1.1, speed: 40 }); R.add(F.collectTube, F.collectFlow.obj);
  /* ---- 220 kV line: flow along the six phase conductors ---- */
  F.hvFlow = new Flow({ paths: W.conductors.slice(0, 6), count: 150, color: glow(HV_COL, 2.6), size: 1.5, speed: 55 }); R.add(F.hvFlow.obj);
  /* ---- grid substation -> city: low-voltage feeders (AC) ---- */
  const feeders = []; for (let i = 0; i < 9; i++) { const x0 = -32 + i * 8, x1 = (i - 4) * 55; feeders.push(new Path([[x0, 3, L.gridSub.z - 20], [x0, 3, L.gridSub.z - 70], [x1, 3, L.city.z + 10], [x1 * 1.2, 3, L.city.z - 120 - (i % 3) * 60]])); }
  F.feeders = feeders; F.feedFlow = new Flow({ paths: feeders, count: 60, color: glow(AC_COL, 2.4), size: 1.5, mode: 'dc', speed: 30 }); R.add(F.feedFlow.obj);
  /* ---- sunlight rays (streaks of photons falling onto the panels) ---- */
  F.rayPaths = []; for (let i = 0; i < 40; i++) { const j = i % 8, k = (i / 8) | 0; F.rayPaths.push(new Path([[0, 0, 0], [0, 0, 0]])); }
  F.rays = new Flow({ paths: F.rayPaths, count: 10, color: glow(0xfff0b0, 2.0), size: .5, speed: 22 }); R.add(F.rays.obj);
  F.setRays = (center, dir, spread, len) => { let i = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 5; b++) { const P = F.rayPaths[i++], o = new THREE.Vector3(center.x + (a - 3.5) * spread * .22 + (b % 2) * .9, center.y + (b - 2) * spread * .1, center.z + (a % 3 - 1) * spread * .2); P.p[0].copy(o).addScaledVector(dir, len); P.p[1].copy(o); P.cum = [0, len]; P.len = len; } };
  /* ---- combiner box: surge event spark ---- */
  F.spark = sprite(null, 0xff3040, 1.2, 1); F.spark.visible = false; R.add(F.spark);
  F.surgePath = new Path([[13.2, .3, 52.5], [15.5, 1.0, 52.5], [15.55, 1.48, 52.5]]);
  F.shield = new THREE.Mesh(new THREE.SphereGeometry(.55, 24, 16), new THREE.MeshBasicMaterial({ color: glow(0x35e08a, 1.5), transparent: true, opacity: 0, wireframe: true, toneMapped: false, depthWrite: false })); F.shield.position.set(15.7, 1.35, 52.8); R.add(F.shield);
  F.reveal = reveal;
  return F;
}
