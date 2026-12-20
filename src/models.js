import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { labelTexture } from './textures.js';
import { glowMat } from './materials.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function box(w, h, d, mat, x = 0, y = 0, z = 0, cast = true) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; }
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 20, cast = true) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; }
function strut(a, b, t) { const d = b.clone().sub(a), L = d.length(); const g = new THREE.BoxGeometry(t, t, L); g.translate(0, 0, L / 2); const o = new THREE.Object3D(); o.position.copy(a); o.lookAt(b); o.updateMatrix(); g.applyMatrix4(o.matrix); return g; }
/* ---------- transmission tower (lattice) ---------- */
export const TOWER_H = 44;
export function makeTowerGeometry() {
  const parts = [], H = TOWER_H, hw = y => (y < H * .62 ? 3.4 - (2.5 * y) / (H * .62) : .9 - .0 * y);
  const corner = (y, sx, sz) => V3(sx * hw(y), y, sz * hw(y));
  const levels = []; for (let y = 0; y <= H * .62; y += 4.4) levels.push(y); for (let y = H * .62 + 3; y <= H - 2; y += 3) levels.push(y); levels.push(H - 1);
  const sg = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < levels.length - 1; i++) {
    const y0 = levels[i], y1 = levels[i + 1];
    for (let k = 0; k < 4; k++) {
      const [ax, az] = sg[k], [bx, bz] = sg[(k + 1) % 4];
      parts.push(strut(corner(y0, ax, az), corner(y1, ax, az), .3));
      parts.push(strut(corner(y0, ax, az), corner(y0, bx, bz), .14));
      parts.push(strut(corner(y0, ax, az), corner(y1, bx, bz), .12));
      parts.push(strut(corner(y0, bx, bz), corner(y1, ax, az), .12));
    }
  }
  const arms = [[27.5, 6.8], [32.5, 6.2], [37.5, 5.6]];
  for (const [y, L] of arms) for (const s of [-1, 1]) {
    parts.push(strut(V3(s * hw(y), y, 0), V3(s * L, y, 0), .22)); parts.push(strut(V3(s * hw(y), y - 2.2, 0), V3(s * L, y, 0), .16)); parts.push(strut(V3(s * hw(y), y + 1.6, 0), V3(s * L, y, 0), .14));
  }
  parts.push(strut(V3(0, H - 1, 0), V3(0, H + 4, 0), .2));
  return mergeGeometries(parts.map(g => g.toNonIndexed()));
}
export const TOWER_ATTACH = (() => { const a = []; for (const [y, L] of [[27.5, 6.8], [32.5, 6.2], [37.5, 5.6]]) for (const s of [-1, 1]) a.push(V3(s * L, y - 2.4, 0)); a.push(V3(0, TOWER_H + 4, 0)); return a; })();
export function makeInsulatorGeometry() { const parts = []; for (const [y, L] of [[27.5, 6.8], [32.5, 6.2], [37.5, 5.6]]) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.22, .22, 2.3, 8); g.translate(s * L, y - 1.2, 0); parts.push(g); } return mergeGeometries(parts); }
/* ---------- pad-mounted / inverter station (outdoor, closed) ---------- */
export function makeStation(m) {
  const g = new THREE.Group();
  g.add(box(12.4, .3, 2.8, m.concrete, 0, .15, 0));
  g.add(box(12, 2.7, 2.4, m.white, 0, 1.65, 0));
  g.add(box(12.2, .12, 2.6, m.paintGrey, 0, 3.05, 0));
  for (let i = 0; i < 6; i++) { g.add(box(1.3, 2.1, .06, m.paintGrey, -5 + i * 2, 1.55, 1.22)); g.add(box(.12, .35, .09, m.darkSteel, -4.6 + i * 2, 1.5, 1.27)); }
  for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) g.add(box(.9, .05, .04, m.darkSteel, -5 + i * 2.5, 2.3 + k * .07 - .2, -1.21));
  g.add(box(1.4, .5, 1.1, m.paintGrey, -3.5, 3.35, 0)); g.add(box(1.4, .5, 1.1, m.paintGrey, 3.5, 3.35, 0));
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(3, .6), new THREE.MeshBasicMaterial({ map: labelTexture('INVERTER STATION', 512, 100), transparent: true, toneMapped: false })); lab.position.set(0, 2.55, 1.27); g.add(lab);
  return g;
}
export function makeMVTransformer(m) {
  const g = new THREE.Group(); g.add(box(3.6, .25, 2.6, m.concrete, 0, .12, 0));
  g.add(box(2.2, 1.9, 1.8, m.paintGrey, 0, 1.2, 0));
  for (let i = 0; i < 9; i++) { g.add(box(.05, 1.6, .5, m.paintGrey, 1.2 + i * .1, 1.2, -.0)); g.add(box(.05, 1.6, .5, m.paintGrey, -1.2 - i * .1, 1.2, 0)); }
  g.add(box(.9, 1.1, .8, m.paintGreen, -.9, 1.1, 1.3)); g.add(box(.9, 1.1, .8, m.paintGreen, .9, 1.1, 1.3));
  for (let i = -1; i <= 1; i++) g.add(cyl(.08, .1, .5, m.porcelain, i * .5, 2.4, 0, 10));
  return g;
}
export function makeTrafoExterior(m, s = 1) {
  const g = new THREE.Group(), tank = new THREE.Group(); g.userData.tank = tank; g.add(tank);
  tank.add(box(5, 2.7, 2.6, m.paintGrey, 0, 2.2, 0));
  tank.add(box(5.2, .2, 2.8, m.paintGrey, 0, 3.65, 0));
  for (const sx of [-1, 1]) for (let i = 0; i < 13; i++) { const f = box(.09, 2.5, .6, m.paintGrey, sx * (2.9 + .4), 2.1, -1.35 + i * .225, false); tank.add(f); }
  g.add(cyl(.5, .5, 4.2, m.paintGrey, 0, 4.5, -.4, 18).rotateZ(Math.PI / 2)); g.children[g.children.length - 1].rotation.z = Math.PI / 2;
  for (let i = -1; i <= 1; i++) { g.add(cyl(.12, .2, 2.4, m.porcelain, i * 1.4, 5.1, .7, 12)); for (let k = 0; k < 5; k++) g.add(cyl(.35, .35, .06, m.porcelain, i * 1.4, 4.4 + k * .4, .7, 14)); g.add(cyl(.07, .07, .5, m.alu, i * 1.4, 6.5, .7, 8)); }
  for (let i = -1; i <= 1; i++) { g.add(cyl(.08, .14, .9, m.porcelainGrey, 1.5 + i * .6, 4.25, 1.0, 10)); }
  g.add(box(.9, 1.6, .5, m.paintGreen, 0, 1.6, 1.55)); for (const x of [-2, 2]) for (const z of [-.9, .9]) g.add(cyl(.28, .28, .22, m.darkSteel, x, .3, z, 14).rotateZ(Math.PI / 2));
  g.scale.setScalar(s); return g;
}
/* ---------- transformer core + windings (schematic cutaway) ---------- */
export function helix(r, y0, y1, turns, tubeR, mat, cx = 0, cz = 0) {
  const pts = []; const n = turns * 18; for (let i = 0; i <= n; i++) { const a = (i / n) * turns * Math.PI * 2, y = y0 + (y1 - y0) * (i / n); pts.push(V3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); }
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, tubeR, 8, false), mat); mesh.castShadow = true; return mesh;
}
export function makeCoreAndWindings(m) {
  const g = new THREE.Group();
  const core = new THREE.Group(); g.userData.core = core; g.add(core);
  core.add(box(1, 5, 1, m.coreSteel, -2, 0, 0)); core.add(box(1, 5, 1, m.coreSteel, 2, 0, 0)); core.add(box(5, 1, 1, m.coreSteel, 0, 2.5, 0)); core.add(box(5, 1, 1, m.coreSteel, 0, -2.5, 0));
  for (let i = 0; i < 26; i++) core.add(box(5.02, .012, 1.02, m.darkSteel, 0, 2.05 + i * .0 + (i % 2) * 0 + (i * .03), 0, false));
  const prim = helix(.9, -1.5, 1.5, 6, .17, m.copper, -2, 0), sec = helix(.9, -1.5, 1.5, 18, .075, m.copperThin, 2, 0);
  g.add(prim, sec); g.userData.prim = prim; g.userData.sec = sec;
  return g;
}
/* ---------- combiner box ---------- */
export function makeCombiner(m) {
  const g = new THREE.Group(); g.userData.fuses = [];
  g.add(cyl(.05, .05, 1.2, m.galv, -.45, .6, -.05)); g.add(cyl(.05, .05, 1.2, m.galv, .45, .6, -.05));
  const body = new THREE.Group(); body.position.y = 1.5; g.add(body);
  body.add(box(1.24, .94, .06, m.white, 0, 0, -.16)); body.add(box(1.24, .04, .38, m.white, 0, .47, 0)); body.add(box(1.24, .04, .38, m.white, 0, -.47, 0)); body.add(box(.04, .94, .38, m.white, -.6, 0, 0)); body.add(box(.04, .94, .38, m.white, .6, 0, 0));
  body.add(box(1.1, .8, .02, m.paintGrey, 0, 0, -.12));      // mounting plate
  body.add(box(1.0, .035, .05, m.copper, 0, .27, -.07)); body.add(box(1.0, .035, .05, m.darkSteel, 0, .2, -.07)); // + and - bus bars
  for (let i = 0; i < 8; i++) {
    const x = -.43 + i * .123;
    body.add(box(.08, .26, .07, m.paintGrey, x, .0, -.06));
    const f = cyl(.017, .017, .1, m.paintYellow, x, .0, -.015, 10); f.rotation.x = Math.PI / 2; body.add(f); g.userData.fuses.push(f);
    body.add(box(.013, .17, .013, m.copper, x, .13, -.06));
    const c1 = cyl(.012, .012, .6, m.rubber, x - .01, -.52 - .1, -.02, 6); body.add(c1);
  }
  const spd = new THREE.Group(); spd.position.set(.4, -.26, -.055); body.add(spd); spd.add(box(.2, .13, .07, m.paintBlue, 0, 0, 0)); const win = box(.05, .03, .01, new THREE.MeshBasicMaterial({ color: 0x22e07a, toneMapped: false }), .0, .03, .04); spd.add(win); g.userData.spd = spd; g.userData.spdWin = win;
  body.add(cyl(.04, .04, .5, m.rubber, .5, -.65, -.05, 10));      // output cable
  const hinge = new THREE.Group(); hinge.position.set(-.62, 0, .19); body.add(hinge); g.userData.hinge = hinge;
  hinge.add(box(1.22, .92, .03, m.white, .61, 0, 0)); hinge.add(box(.06, .1, .03, m.darkSteel, 1.1, 0, .03));
  g.userData.body = body; return g;
}
/* ---------- solar panel (explodable layers) ---------- */
export const PW = 1.13, PL = 2.28;
export function makePanelStack(m) {
  const g = new THREE.Group(); const L = {};
  const add = (name, obj, y) => { const grp = new THREE.Group(); grp.add(obj); grp.position.y = y; grp.userData.y0 = y; g.add(grp); L[name] = grp; return grp; };
  add('backsheet', box(PW, .008, PL, m.backsheet), 0);
  add('eva2', box(PW - .02, .008, PL - .02, m.eva, 0, 0, 0, false), .02);
  const cells = new THREE.Group(); const cg = new THREE.BoxGeometry(.172, .012, .2); const im = new THREE.InstancedMesh(cg, m.cell, 60); const d = new THREE.Object3D();
  for (let j = 0; j < 10; j++) for (let i = 0; i < 6; i++) { d.position.set(-.45 + i * .18, 0, -1.0 + j * .2222); d.updateMatrix(); im.setMatrixAt(j * 6 + i, d.matrix); }
  cells.add(im); for (let i = 0; i < 6; i++) for (const o of [-.03, .0, .03]) cells.add(box(.004, .014, 2.15, m.ribbon, -.45 + i * .18 + o, .001, 0, false)); L.cellMesh = im;
  add('cells', cells, .04);
  add('eva1', box(PW - .02, .008, PL - .02, m.eva, 0, 0, 0, false), .06);
  add('glass', box(PW - .01, .012, PL - .01, m.glass, 0, 0, 0, false), .09);
  const frame = new THREE.Group(); frame.add(box(.04, .04, PL, m.alu, PW / 2, 0, 0), box(.04, .04, PL, m.alu, -PW / 2, 0, 0), box(PW, .04, .04, m.alu, 0, 0, PL / 2), box(PW, .04, .04, m.alu, 0, 0, -PL / 2)); add('frame', frame, .05);
  const jb = new THREE.Group(); jb.add(box(.14, .035, .09, m.plastic, 0, 0, 0)); for (const s of [-1, 1]) { jb.add(cyl(.006, .006, .3, m.rubber, s * .05, -.01, -.2, 6).rotateX(Math.PI / 2)); jb.add(box(.02, .02, .05, m.plastic, s * .05, -.01, -.36)); } add('junction', jb, -.03); jb.position.z = .5;
  g.userData.layers = L; return g;
}
export function explodePanel(g, e, gap = .5) {
  const L = g.userData.layers, order = ['backsheet', 'eva2', 'cells', 'eva1', 'glass'];
  order.forEach((k, i) => { L[k].position.y = L[k].userData.y0 + e * gap * i * 1.3; });
  L.frame.position.y = L.frame.userData.y0 + e * gap * 2.6; L.junction.position.y = L.junction.userData.y0 - e * gap * 1.4;
}
/* ---------- PV cell cross-section (P-N junction) ---------- */
export const CELL = { X: 6, Z: 6, yTop: 1.66, yN0: 1.15, yN1: 1.55, yP0: -.2, yRear: -.25, zFront: 3.2 };
export function makeCellSlab(m) {
  const g = new THREE.Group(), U = g.userData;
  const lay = (name, mat, y0, y1, inset = 0) => { const o = box(CELL.X - inset, y1 - y0, CELL.Z - inset, mat, 0, (y0 + y1) / 2, 0, false); g.add(o); U[name] = o; return o; };
  lay('rear', m.ribbon, -.3, -.2); lay('p', m.siP, CELL.yP0, CELL.yN0); lay('n', m.siN, CELL.yN0, CELL.yN1);
  const ar = lay('ar', new THREE.MeshPhysicalMaterial({ color: 0x1a2f7a, transparent: true, opacity: .55, roughness: .12, clearcoat: 1, depthWrite: false }), CELL.yN1, CELL.yTop - .04);
  lay('depl', m.depl, CELL.yN0 - .17, CELL.yN0 + .16, .2);
  const j = box(CELL.X + .05, .02, CELL.Z + .05, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, toneMapped: false }), 0, CELL.yN0, 0, false); g.add(j); U.jline = j;
  const fing = new THREE.Group(); for (let i = -2; i <= 2; i++) fing.add(box(.1, .05, CELL.Z, m.ribbon, i * 1.1, CELL.yTop - .02, 0, false)); fing.add(box(CELL.X, .06, .22, m.ribbon, 0, CELL.yTop - .02, CELL.Z / 2 - .1, false)); g.add(fing); U.fingers = fing;
  // silicon atoms (lattice) in the front slice + donors / acceptors + fixed ions
  const ag = new THREE.SphereGeometry(.1, 10, 8), n = 14 * 9; const atoms = new THREE.InstancedMesh(ag, new THREE.MeshStandardMaterial({ color: 0x9fb3d6, metalness: .3, roughness: .4 }), n); const d = new THREE.Object3D(); let k = 0;
  const dop = [];
  for (let iy = 0; iy < 9; iy++) for (let ix = 0; ix < 14; ix++) { const x = -2.75 + ix * .42, y = -.05 + iy * .22; d.position.set(x, y, CELL.Z / 2 + .02); d.updateMatrix(); atoms.setMatrixAt(k++, d.matrix); }
  g.add(atoms); U.atoms = atoms;
  return g;
}
/* ---------- circuit breaker (switchyard) ---------- */
export function makeBreaker(m) {
  const g = new THREE.Group(); g.add(box(2.6, .3, 1, m.concrete, 0, .15, 0)); g.add(box(2.4, .5, .6, m.paintGrey, 0, .6, 0));
  for (let i = -1; i <= 1; i++) { g.add(cyl(.17, .17, 2.3, m.porcelainGrey, i * .85, 2.0, 0, 14)); for (let k = 0; k < 6; k++) g.add(cyl(.28, .28, .05, m.porcelainGrey, i * .85, 1.2 + k * .3, 0, 14)); g.add(cyl(.2, .2, .35, m.alu, i * .85, 3.3, 0, 12)); }
  g.add(box(.7, 1, .5, m.paintGreen, 1.8, 1.0, 0)); return g;
}
export function makeIsolator(m) { const g = new THREE.Group(); for (const x of [-.6, .6]) g.add(cyl(.12, .14, 1.8, m.porcelainGrey, x, 1.4, 0, 12)); g.add(box(1.6, .08, .1, m.alu, 0, 2.4, 0)); g.add(box(2, .5, .3, m.galv, 0, .25, 0)); return g; }
export function makeGantry(m, w = 16, h = 11) { const g = new THREE.Group(); g.add(box(.35, h, .35, m.galv, -w / 2, h / 2, 0)); g.add(box(.35, h, .35, m.galv, w / 2, h / 2, 0)); g.add(box(w + .5, .35, .5, m.galv, 0, h, 0)); for (let i = 0; i < 4; i++) g.add(box(.12, h, .12, m.galv, -w / 2 + .2, h / 2, 0)); return g; }
export function makeHouse(m, w, d, h, roofMat) { const g = new THREE.Group(); g.add(box(w, h, d, m.wall, 0, h / 2, 0)); const r = new THREE.Mesh(new THREE.CylinderGeometry(0, 1, 1, 4, 1), roofMat || m.wallB); r.rotation.y = Math.PI / 4; r.scale.set(w * .75, h * .45, d * .75); r.position.y = h + h * .22; r.castShadow = true; g.add(r); return g; }
export { V3 };
