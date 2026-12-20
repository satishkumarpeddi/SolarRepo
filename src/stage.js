// STAGE: the studio close-ups (home, panel layers, PV cell, inverter, transformer). Every frame is a pure function of t.
// Each scene sits at STG[name] inside one group far above the world, so the camera never sees the plant while inside it.
import * as THREE from 'three';
import { box, cyl, helix, makePanelStack, explodePanel, makeCellSlab, makeCoreAndWindings, makeTrafoExterior, makeTowerGeometry, CELL, PW, PL } from './models.js';
import { Path, Flow, Swarm, dotTex, DC_COL, AC_COL, HV_COL, E_COL, H_COL } from './fx.js';
import { makeCanvas, rng, clamp, lerp, sstep, easeIO, easeOut } from './util.js';
import { A, E, at } from './timing.js';
export const STAGE_POS = new THREE.Vector3(0, 3000, 0);
export const STG = { home: [-90, 0, 0], panel: [0, 0, 0], cell: [90, 0, 0], inv: [180, 0, 0], trafo: [270, 0, 0] };
/* ---------- tunable constants (named, as the master prompt asks) ---------- */
export const ST = { SCP: 3, PHOTON_PERIOD: 3.0, N_PAIRS: 30, SWITCH_HZ: 1.6, SMOKE_N: 9 };
const gl = (c, k = 2.4) => new THREE.Color(c).multiplyScalar(k);
const glowM = (c, k = 2.4, op = 1) => new THREE.MeshBasicMaterial({ color: gl(c, k), toneMapped: false, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
const addM = (c, k = 1, op = .4) => new THREE.MeshBasicMaterial({ color: gl(c, k), toneMapped: false, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
const Sd = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .2, ...o });
const wp = (key, x, y, z) => new THREE.Vector3(STAGE_POS.x + STG[key][0] + x, STAGE_POS.y + STG[key][1] + y, STAGE_POS.z + STG[key][2] + z);
function reveal(mesh, f) { const n = mesh.geometry.index.count; mesh.geometry.setDrawRange(0, Math.floor(clamp(f) * n / 3) * 3); mesh.visible = f > .002; }
function glowTube(path, col, r, seg = 80, k = 1.8) { const t = path.tube(r, glowM(col, k), seg); t.frustumCulled = false; t.geometry.setDrawRange(0, 0); t.visible = false; return t; }
function beam(p0, p1, r, mat) { const d = new THREE.Vector3().subVectors(p1, p0), L = d.length(); const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8, 1, true), mat); o.position.copy(p0).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; }
function signTex(ch, col) { const c = makeCanvas(64, 64), g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(32, 32, 28, 0, 6.3); g.fill(); g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 27, 0, 6.3); g.stroke(); g.fillStyle = col; g.font = '700 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 32, 35); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function floorDisc(r, col = 0x2aa8ff) {
  const g = new THREE.Group(), fm = Sd(0x0a1018, { metalness: .5, roughness: .7 });
  const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .4, 96), fm); d.position.y = -.2; d.receiveShadow = true; g.add(d);
  for (const k of [1, .72, .46]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r * k - .1, k === 1 ? .06 : .025, 8, 160), glowM(col, k === 1 ? 1.6 : .7)); t.rotation.x = Math.PI / 2; t.position.y = .01; g.add(t); }
  return g;
}
const smokeMat = () => new THREE.SpriteMaterial({ map: dotTex, color: 0x1b1b1e, transparent: true, opacity: .5, depthWrite: false });
/* ======================================================================== HOME (sentences 1-3) */
function sceneHome(m) {
  const g = new THREE.Group(), U = {}; const slate = Sd(0x1b2531, { metalness: .5, roughness: .4 }), wood = Sd(0x6b4a2e, { roughness: .6 }), sofaM = Sd(0x8a3b2f, { roughness: .8 }), waterM = new THREE.MeshPhysicalMaterial({ color: 0x2f8fd8, transparent: true, opacity: .72, roughness: .08, clearcoat: 1 });
  g.add(box(100, .6, 24, slate, 14, -.3, 0));
  for (let i = 0; i < 18; i++) g.add(box(.5, .02, .08, glowM(0x2aa8ff, .5), -22 + i * 5, .02, 8.6, false));
  /* --- room (open front) --- */
  const FY = 1.3, CY = 8.7;
  g.add(box(8.6, .5, 8, Sd(0x555b63, { roughness: .8 }), 0, .55, -.2)); g.add(box(7.4, .2, 7, wood, 0, FY, -.4));
  g.add(box(7.7, 7.6, .3, m.wall, 0, 5, -3.8)); g.add(box(.3, 7.6, 7, m.wall, -3.8, 5, -.4)); g.add(box(.3, 7.6, 7, m.wall, 3.8, 5, -.4)); g.add(box(7.9, .3, 7.3, Sd(0xf1eee8), 0, CY, -.4)); g.add(box(9.2, .35, 8.6, m.wallB, 0, 9.3, -.4));
  g.add(box(2.6, 1.7, .05, Sd(0x18202a), 0, 5.6, -3.6)); g.add(box(2.5, 1.6, .02, glowM(0x6fb7ff, .5), 0, 5.6, -3.57, false));        // wall frame / window light
  g.add(box(3.4, 1.0, 1.3, sofaM, -1.2, 1.95, -2.7)); g.add(box(3.4, 1.0, .35, sofaM, -1.2, 2.7, -3.25)); g.add(box(1.3, .8, 1.0, wood, 2.3, 1.8, -2.8));
  /* ceiling fan */
  const fan = new THREE.Group(); fan.position.set(-.7, 8.0, -.4); g.add(fan); fan.add(cyl(.05, .05, .8, m.darkSteel, 0, .6, 0, 8)); fan.add(cyl(.34, .34, .22, m.paintGrey, 0, 0, 0, 24));
  const blades = new THREE.Group(); fan.add(blades); for (let i = 0; i < 3; i++) { const a = new THREE.Group(); a.rotation.y = i * 2.094; const bl = box(1.7, .035, .36, wood, 1.15, -.1, 0); bl.rotation.z = .1; a.add(bl); blades.add(a); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(2.05, 48), addM(0xffffff, .35, 0)); blur.rotation.x = -Math.PI / 2; blur.position.y = -.1; fan.add(blur);
  /* lights: pendant bulb + wall tube */
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 14), glowM(0xffd78a, .15)); bulb.position.set(2.1, 7.5, .1); g.add(bulb); g.add(cyl(.02, .02, 1.2, m.darkSteel, 2.1, 8.1, .1, 6));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: gl(0xffc870, 2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(5); halo.position.copy(bulb.position); g.add(halo);
  const tube = box(2.2, .12, .12, glowM(0xeaf6ff, .12), 2.4, 6.4, -3.55, false); g.add(tube);
  const roomL = new THREE.PointLight(0xffd29a, 0, 22, 1.6); roomL.position.set(.8, 7.2, 1); g.add(roomL);
  /* three sources, left to right: pylon / coal / water / sun */
  const pyl = new THREE.Mesh(makeTowerGeometry(), m.galv); pyl.scale.setScalar(.13); pyl.position.set(5.6, 0, -1.2); pyl.castShadow = true; g.add(pyl);
  // COAL x=13
  g.add(box(5.2, 3.6, 3, Sd(0x59616b, { metalness: .4 }), 13, 1.8, -1.6)); g.add(box(5.4, .3, 3.2, Sd(0x2b3036), 13, 3.7, -1.6));
  const chim = [[11.8, -2.4], [14.2, -2.4]]; chim.forEach(([x, z]) => { g.add(cyl(.48, .66, 6.6, Sd(0x9b4a3a), x, 6.8, z, 18)); g.add(cyl(.5, .5, .3, Sd(0x25282c), x, 10.2, z, 18)); });
  const fire = box(1.5, 1.1, .1, glowM(0xff6a1c, 1.6), 13, 1.2, -.05, false); g.add(fire);
  const coal = Sd(0x0d0e10, { roughness: .9 }); [[10.2, 1.8, 1.7], [11.4, 2.3, 1.1], [9.4, 1.3, 1.0]].forEach(([x, z, s]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(s, s * .95, 7), coal); c.position.set(x, s * .47, z); c.castShadow = true; g.add(c); });
  const sm = []; for (let i = 0; i < ST.SMOKE_N * 2; i++) { const s = new THREE.Sprite(smokeMat()); g.add(s); sm.push(s); }
  // WATER x=24
  g.add(box(7, 3.7, 1.4, m.concrete, 24, 1.85, -2.2)); g.add(box(7.4, 3.0, 6, waterM, 24, 1.5, -6.1)); g.add(box(8, .26, 3.6, waterM, 24, .13, 1.1)); g.add(box(2.2, 1.7, 1.7, m.paintGreen, 27.8, .85, -1.1)); g.add(box(2.2, .2, 1.9, m.paintGrey, 27.8, 1.8, -1.1));
  for (const x of [22.3, 24, 25.7]) g.add(box(.9, 1.7, .25, m.darkSteel, x, 2.6, -1.4));
  const nW = 120, wpos = new Float32Array(nW * 3), wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wpos, 3)); const wpts = new THREE.Points(wg, new THREE.PointsMaterial({ size: .2, color: gl(0xbfe6ff, 1.5), map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); wpts.frustumCulled = false; g.add(wpts);
  // SUN x=36
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1.55, 32, 20), glowM(0xffc23a, 3)); sun.position.set(36, 9.2, 4.5); g.add(sun);
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: gl(0xffb93a, 2.2), transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); corona.scale.setScalar(7); corona.position.copy(sun.position); g.add(corona);
  const beams = new THREE.Group(); g.add(beams); const tgt = [[33.6, 2.6, .4], [36, 2.8, .4], [38.4, 2.6, .4]]; const bmat = addM(0xffe29a, 1, .16);
  tgt.forEach(([x, y, z]) => { for (const o of [-.5, 0, .5]) beams.add(beam(new THREE.Vector3(36 + o, 8.6, 4.2), new THREE.Vector3(x + o * .8, y, z), .09, bmat)); });
  tgt.forEach(([x, y, z]) => { const pn = makePanelStack(m); pn.scale.setScalar(1.35); pn.rotation.x = .62; pn.position.set(x, y - .4, z); g.add(pn); g.add(cyl(.05, .05, 2.2, m.galv, x, 1.1, z - .3, 8)); });
  /* power cables from every source toward the house (amber dots flow toward the house) */
  const cab = [[13, 1.2, 3.3, 3.9, 'coal'], [24, 1.2, 3.3, 13, 'water'], [36, 1.2, 3.3, 24, 'sun']].map(([x0, y, z, x1], i) => { const p = new Path([[x0, y, z], [x1, y, z]].concat(i === 0 ? [[3.9, y, z], [3.9, 2.4, z - .2]] : [])); const tb = glowTube(p, DC_COL, .09, 40); const f = new Flow({ paths: [p], count: 22, color: gl(DC_COL, 2.4), size: .5, speed: 5 }); g.add(tb, f.obj); return { p, tb, f }; });
  const tC = at(2, 'బొగ్గు'), tW = at(2, 'నీరు'), tS = at(2, 'సూర్యకాంతి'), tF = at(1, 'ఫ్యాన్') - .15, tL = at(1, 'లైట్లు') - .15, w0 = [tC, tW, tS];
  const labels = {
    fan: { t0: tF + .3, t1: tF + 2.8, text: 'Ceiling fan', fn: () => wp('home', -.7, 8, -.4), off: [-150, -250] },
    lamp: { t0: tL + .3, t1: tL + 2.8, text: 'Lights', fn: () => wp('home', 2.1, 7.5, .1), off: [140, -250] },
    coal: { t0: tC, t1: tC + 2.6, text: 'Coal power plant', fn: () => wp('home', 13, 5, -1.5), off: [0, -250] },
    water: { t0: tW, t1: tW + 2.6, text: 'Hydro (water) power', fn: () => wp('home', 24, 3.4, -2), off: [0, -250] },
    sun: { t0: tS, t1: tS + 3.2, text: 'Sunlight → Solar', fn: () => wp('home', 36, 9.2, 4.5), off: [0, 250] },
  };
  return {
    g, labels, span: [-8, 8],
    update(t) {
      const fu = clamp((t - tF) / 1.5), ang = 7 * 1.5 * (fu ** 3 - fu ** 4 / 2) + 7 * Math.max(0, t - tF - 1.5), sp = sstep(0, 1, fu); fan.children[2].rotation.y = ang; blades.rotation.y = ang; blur.material.opacity = .34 * sp;
      const lk = sstep(tL, tL + .5, t) * (.92 + .08 * Math.sin(t * 40)); bulb.material.color.copy(gl(0xffd78a, .15 + 3.2 * lk)); tube.material.color.copy(gl(0xeaf6ff, .12 + 2 * lk)); halo.material.opacity = .9 * lk; roomL.intensity = 70 * lk;
      for (let i = 0; i < sm.length; i++) { const c = i % 2, k = (i >> 1), u = ((t * .16 + k / ST.SMOKE_N) % 1), s = sm[i]; s.position.set(chim[c][0] + Math.sin(u * 7 + k) * .5 + u * 2.4, 10.4 + u * 7, chim[c][1]); s.scale.setScalar(1 + u * 4.2); s.material.opacity = .62 * (1 - u) * (1 - u * .2) * sstep(0, .08, u); }
      fire.material.color.copy(gl(0xff6a1c, 1.3 + .5 * Math.sin(t * 17) * Math.sin(t * 5.3)));
      for (let i = 0; i < nW; i++) { const col = i % 3, u = (t * .85 + i * .0713) % 1; wpos[i * 3] = 24 + (col - 1) * 1.7 + Math.sin(i * 3.1) * .25; wpos[i * 3 + 1] = 3.35 - u * 3.2; wpos[i * 3 + 2] = -1.35 + .8 * u * u; } wg.attributes.position.needsUpdate = true;
      const sunP = 1 + .05 * Math.sin(t * 2.2) + .25 * sstep(tS - .3, tS + .8, t); corona.scale.setScalar(7 * sunP); sun.scale.setScalar(1 + .04 * Math.sin(t * 3)); bmat.opacity = .08 + .3 * sstep(tS, tS + 1.2, t);
      cab.forEach((c, i) => { const f = clamp((t - w0[i] - .3) / 1.6); reveal(c.tb, f); c.f.update(t, f > .01 ? 1 : 0, f); });
    },
  };
}
/* ======================================================================== PANEL (sentences 9-10 exploded, 16-17 assembled + DC) */
function scenePanel(m) {
  const g = new THREE.Group(); g.add(floorDisc(15)); const SC = ST.SCP;
  const cellMat = m.cell.clone(); cellMat.emissive = new THREE.Color(0x2b72ff); cellMat.emissiveIntensity = 0;
  const stack = makePanelStack({ ...m, cell: cellMat, backsheet: Sd(0x8d949c, { roughness: .6 }), glass: Object.assign(m.glass.clone(), { envMapIntensity: .15, clearcoat: .25, opacity: .16 }), eva: Object.assign(m.eva.clone(), { envMapIntensity: .2 }) }); stack.scale.setScalar(SC); g.add(stack); stack.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const fx = new THREE.Group(); g.add(fx); const yC = .05 * SC + .06, cols = [0, 1, 2, 3, 4, 5].map(i => -.45 + i * .18);
  const cp = cols.map(x => new Path([[x * SC, yC, -1.02 * SC], [x * SC, yC, 1.1 * SC]])), main = new Path([[0, yC, 1.1 * SC], [0, yC + .1, 1.35 * SC], [0, .4, 5.4 * SC / 2 + 2], [3.2, .22, 8.4], [9, .22, 8.4]]);
  const colFlow = new Flow({ paths: cp, count: 16, color: gl(DC_COL, 2.6), size: .42, speed: 4 }), mainFlow = new Flow({ paths: [main], count: 40, color: gl(DC_COL, 2.6), size: .5, speed: 5 }); fx.add(colFlow.obj, mainFlow.obj);
  const cable = main.tube(.09, m.rubber, 50); fx.add(cable); const plug = box(.5, .36, .7, m.plastic, 9.1, .22, 8.4); fx.add(plug);
  const L = stack.userData.layers, lp = k => { const v = new THREE.Vector3(); L[k].getWorldPosition(v); return v; };
  const tS = at(10, 'Silicon'), tC = at(10, 'Solar Cells');
  const labels = {
    glass: { t0: A(10) + 1.4, t1: A(10) + 3.6, text: 'Tempered glass', fn: () => lp('glass').add(new THREE.Vector3(PW * SC * .4, 0, 0)), off: [120, -240] },
    eva: { t0: A(10) + 1.7, t1: A(10) + 4, text: 'EVA encapsulant', fn: () => lp('eva1').add(new THREE.Vector3(-PW * SC * .4, 0, 0)), off: [-130, -150] },
    cells: { t0: tC + .1, t1: tC + 3, text: 'Silicon PV cells', fn: () => lp('cells').add(new THREE.Vector3(PW * SC * .4, 0, 1)), off: [130, 40] },
    back: { t0: A(10) + 2.3, t1: A(10) + 5, text: 'Backsheet', fn: () => lp('backsheet').add(new THREE.Vector3(-PW * SC * .4, 0, 1.5)), off: [-130, 170] },
    frame: { t0: A(10) + 1.2, t1: A(10) + 3.4, text: 'Aluminium frame', fn: () => lp('frame').add(new THREE.Vector3(-PW * SC * .5, 0, -3)), off: [-140, -330] },
    dc: { t0: A(17) + 1.6, t1: A(17) + 4.2, text: 'DC output cable', fn: () => wp('panel', 3.2, .3, 8.4), off: [-90, -220] },
  };
  return {
    g, labels,
    update(t) {
      const eX = easeIO(clamp((t - (A(10) - .6)) / 2.4)) * (1 - easeIO(clamp((t - (A(16) - .3)) / 2.6))); explodePanel(stack, eX, .5);
      cellMat.emissiveIntensity = .9 * sstep(tC - .3, tC + .4, t) * (1 - sstep(tC + 2, tC + 3, t)) * (.6 + .4 * Math.sin(t * 5)) + 1.3 * sstep(A(17), A(17) + .8, t) * (.75 + .25 * Math.sin(t * 6));
      const on = sstep(A(17) + .2, A(17) + .9, t); colFlow.update(t, on, 1); mainFlow.update(t, on, clamp((t - A(17) - .6) / 1.6)); cable.visible = plug.visible = on > .01;
    },
  };
}
/* ======================================================================== CELL (sentences 11-15) */
function sceneCell(m) {
  const g = new THREE.Group(), fl = floorDisc(13, 0xffb020); fl.position.y = -2.6; g.add(fl); const root = g;
  const slab = makeCellSlab(m); root.add(slab); const U = slab.userData, top = new THREE.Group(), bot = new THREE.Group(); top.add(U.n, U.ar, U.fingers); bot.add(U.p, U.rear); slab.add(top, bot);
  U.depl.material = m.depl.clone(); U.atoms.visible = false; U.jline.visible = false; U.depl.visible = false; U.atoms.material.emissive = new THREE.Color(0x102040);
  const yJ = CELL.yN0, ZF = CELL.zFront + .06;
  /* fixed ions in the depletion region (+ on the N side, - on the P side) */
  const ions = new THREE.Group(); root.add(ions); const pT = new THREE.SpriteMaterial({ map: signTex('+', '#ff8a8a'), transparent: true, depthWrite: false }), nT = new THREE.SpriteMaterial({ map: signTex('−', '#7ac8ff'), transparent: true, depthWrite: false });
  for (let i = 0; i < 8; i++) { const x = -2.6 + i * .74; const a = new THREE.Sprite(pT); a.position.set(x, yJ + .09, ZF); a.scale.setScalar(.3); ions.add(a); const b = new THREE.Sprite(nT); b.position.set(x, yJ - .09, ZF); b.scale.setScalar(.3); ions.add(b); } ions.visible = false;
  /* internal electric field arrows (N -> P = downward) */
  const fld = new THREE.Group(); root.add(fld); for (let i = 0; i < 6; i++) { const x = -2.5 + i; const sh = cyl(.045, .045, .9, glowM(HV_COL, 2), x, yJ + .02, ZF + .05, 8), hd = new THREE.Mesh(new THREE.ConeGeometry(.14, .28, 10), glowM(HV_COL, 2)); hd.rotation.x = Math.PI; hd.position.set(x, yJ - .55, ZF + .05); fld.add(sh, hd); } fld.visible = false;
  /* external circuit: top contact -> wire -> lamp -> wire -> rear contact */
  const ext = new Path([[2.8, 1.7, 3.1], [4.2, 1.7, 3.1], [4.2, -1.8, 3.1], [1.0, -1.8, 3.1], [-1.0, -1.8, 3.1], [-4.2, -1.8, 3.1], [-4.2, -.25, 3.1], [-3.0, -.25, 3.1]]), w1 = new Path([[2.8, 1.7, 3.1], [4.2, 1.7, 3.1], [4.2, -1.8, 3.1], [1.0, -1.8, 3.1]]), w2 = new Path([[-1.0, -1.8, 3.1], [-4.2, -1.8, 3.1], [-4.2, -.25, 3.1], [-3.0, -.25, 3.1]]);
  const wt1 = w1.tube(.075, m.copper, 60), wt2 = w2.tube(.075, m.copper, 60); wt1.visible = wt2.visible = false; root.add(wt1, wt2);
  const lamp = new THREE.Group(); lamp.position.set(0, -1.8, 3.1); root.add(lamp); const lb = new THREE.Mesh(new THREE.SphereGeometry(.62, 24, 16), glowM(0xffd78a, .2)); lamp.add(lb); lamp.add(cyl(.28, .3, .5, m.alu, 0, -.7, 0, 16)); lamp.add(cyl(.25, .25, .06, m.darkSteel, -.62, 0, 0, 8).rotateZ(Math.PI / 2)); lamp.visible = false;
  const lh = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: gl(0xffc870, 2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); lh.scale.setScalar(5); lamp.add(lh);
  /* particles */
  const N = ST.N_PAIRS, sphere = n => new THREE.SphereGeometry(n, 12, 8), PH = new Swarm(N, sphere(.13), glowM(0xfff0a8, 3.2)), EL = new Swarm(N, sphere(.17), glowM(E_COL, 2.8)), HO = new Swarm(N, sphere(.17), glowM(H_COL, 2.8)); root.add(PH.mesh, EL.mesh, HO.mesh);
  const R = rng(7), slot = Array.from({ length: N }, () => ({ x: (R() - .5) * 5.2, z: (R() - .5) * 5.2 }));
  const hp = new Float32Array(N * 3), hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); const halos = new THREE.Points(hg, new THREE.PointsMaterial({ size: .9, map: dotTex, color: gl(0xffe9a0, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halos.frustumCulled = false; root.add(halos);
  const tP0 = at(12, 'Photons') - .2, tPair = at(12, 'ఎలక్ట్రాన్లకు') - .3, tSep = A(13) - .1, tExt = A(14) + .1, tFld = at(13, 'అంతర్గత') - .2, tM = at(11, 'కలిసి') - .35, tJ = at(11, 'P-N Junction') - .3, Tp = ST.PHOTON_PERIOD, pt = new THREE.Vector3();
  const lbl = (t0, t1, text, x, y, z, off) => ({ t0, t1, text, fn: () => wp('cell', x, y + 0, z), off });
  const labels = {
    n: lbl(A(11) + .2, A(11) + 3.4, 'N-type silicon (extra electrons)', 3, 1.4, 3.2, [150, -200]), p: lbl(A(11) + .5, A(11) + 3.4, 'P-type silicon (holes)', 3, .2, 3.2, [150, 200]),
    jn: lbl(tJ + .1, tJ + 3, 'P-N Junction', -3, yJ, 3.2, [-150, -60]), dep: lbl(tJ + 1.4, tJ + 4, 'Depletion region', 3, yJ, 3.2, [140, -20]),
    ph: lbl(tP0 + .5, tP0 + 3.2, 'Photons (sunlight)', -1.5, 5, 0, [-140, -150]), pair: lbl(tPair + .3, tPair + 3, 'Electron–hole pair', 0, yJ, 3.2, [120, 150]),
    fld: lbl(tFld + .3, tFld + 3.4, 'Internal electric field', 1.5, yJ - .3, 3.3, [150, 190]), ex: lbl(A(14) + .5, A(14) + 3, 'External circuit', 4.2, -.5, 3.1, [90, 230]), lamp: lbl(A(14) + 1.4, A(14) + 4, 'Load (lamp)', 0, -2.4, 3.1, [0, 230]),
  };
  return {
    g, labels,
    update(t) {
      const mg = easeIO(clamp((t - tM) / 1.3)), sep = 1.7 * (1 - mg); top.position.y = sep; bot.position.y = -sep; U.atoms.visible = mg >= 1; ions.visible = U.depl.visible = U.jline.visible = mg >= 1;
      const dp = sstep(tJ, tJ + .9, t); U.depl.material.opacity = .3 * dp; U.jline.material.opacity = .9 * (1 - sstep(tJ + .5, tJ + 1.6, t) * .6); ions.children.forEach(s => s.material.opacity = dp);
      fld.visible = t > tFld; const fp = sstep(tFld, tFld + .6, t); fld.children.forEach(o => { o.scale.setScalar(fp); });
      const ex = sstep(A(14), A(14) + 1, t); reveal(wt1, ex * 1); reveal(wt2, ex); lamp.visible = ex > .01;
      let arrive = 0;
      for (let i = 0; i < N; i++) {
        const ts = tP0 + i * Tp / N, u = (t - ts) / Tp; let sPh = 0, sEl = 0, sHo = 0; if (u < 0) { PH.set(i, 0, 0, 0, 0); EL.set(i, 0, 0, 0, 0); HO.set(i, 0, 0, 0, 0); hp[i * 3 + 1] = -999; continue; }
        const n = Math.floor(u), f = u - n, ts2 = ts + n * Tp, sx = slot[i].x, sz = slot[i].z; let ph = null;
        if (f < .3) { const y = lerp(10.8, yJ + .02, f / .3); PH.set(i, sx, y, sz, 1); hp[i * 3] = sx; hp[i * 3 + 1] = y; hp[i * 3 + 2] = sz; } else { PH.set(i, 0, 0, 0, 0); hp[i * 3 + 1] = -999; if (f < .38 && t < tPair) { PH.set(i, sx, yJ, sz, 1.6 * (1 - (f - .3) / .08)); } }
        if (f >= .3 && t >= tPair) {
          const sepOK = ts2 + .34 * Tp >= tSep - .01, extOK = ts2 + .62 * Tp >= tExt - .01, k = clamp((f - .34) / .26), d = sepOK ? easeOut(k) : 0, pop = 1 + .9 * Math.max(0, 1 - (f - .3) / .07);
          let ey = yJ + .03 + d * (CELL.yN1 - .22 - yJ - .03), hy = yJ - .03 - d * (yJ - .03 - (CELL.yP0 + .25)), ex_ = sx, ez = sz, sE = pop, sH = pop;
          if (sepOK && extOK && f > .62) { const kk = (f - .62) / .38, a = clamp(kk / .14); if (kk < .14) { const q = easeIO(a); ex_ = lerp(sx, ext.p[0].x, q); ey = lerp(ey, ext.p[0].y, q); ez = lerp(sz, ext.p[0].z, q); } else { ext.at((kk - .14) / .86 * ext.len, pt); ex_ = pt.x; ey = pt.y; ez = pt.z; } if (kk > .92) { sE = sH = 1 - (kk - .92) / .08; arrive += sE < .5 ? 1 : 0; } }
          else if (f > .93 || !sepOK && f > .5) { const q = !sepOK ? clamp((f - .5) / .12) : (f - .93) / .07; sE = sH = pop * (1 - q); if (!sepOK) { ey = hy = yJ; } }
          EL.set(i, ex_, ey, ez, sE); HO.set(i, sx, hy, sz, sH);
        } else { EL.set(i, 0, 0, 0, 0); HO.set(i, 0, 0, 0, 0); }
      }
      PH.done(); EL.done(); HO.done(); hg.attributes.position.needsUpdate = true;
      const lk = ex * (.8 + .2 * Math.sin(t * 9)) * sstep(A(14) + .8, A(14) + 1.6, t); lb.material.color.copy(gl(0xffd78a, .2 + 3.2 * lk)); lh.material.opacity = .95 * lk;
    },
  };
}
/* ======================================================================== INVERTER (sentences 23-27) */
function sceneInv(m) {
  const g = new THREE.Group(); g.add(floorDisc(12.5, 0x18e0ff)); const glass = new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, transparent: true, opacity: .09, roughness: .05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  g.add(box(8.4, 11.8, 3.4, glass, 0, 5.9, 0, false)); g.add(box(8.2, 11.6, .12, m.paintGrey, 0, 5.9, -1.6)); for (const x of [-4.2, 4.2]) for (const z of [-1.7, 1.7]) g.add(box(.22, 11.8, .22, m.alu, x, 5.9, z)); for (const y of [0, 11.8]) g.add(box(8.6, .22, 3.6, m.alu, 0, y, 0));
  /* DC input lugs + cables */
  for (const s of [-1, 1]) { g.add(box(.9, .5, .7, m.copper, s * 2.2, 10.3, .5)); g.add(cyl(.12, .12, 2.6, s < 0 ? m.rubber : m.paintRed, s * 2.2, 11.8, .5, 10)); }
  /* DC-link capacitors */
  const caps = []; for (let i = 0; i < 6; i++) { const c = cyl(.5, .5, 1.5, m.capBlue, -2.6 + i * 1.04, 8.6, -.2, 24); g.add(c); g.add(cyl(.38, .38, .06, m.alu, -2.6 + i * 1.04, 9.37, -.2, 20)); caps.push(c); }
  /* MPPT controller board */
  g.add(box(6.4, 2.3, .14, m.pcb, 0, 6.5, -.7)); [[-2.2, .5], [0, .3], [2.2, .5]].forEach(([x, y]) => g.add(box(1, .9, .16, m.chip, x, 6.5 + y - .3, -.55)));
  const ind = new THREE.Mesh(new THREE.TorusGeometry(.5, .18, 12, 28), m.copper); ind.position.set(-2.4, 5.9, -.35); g.add(ind);
  const leds = []; for (let j = 0; j < 8; j++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .08), glowM(0x1cff9a, .2)); l.position.set(-2.8 + j * .8, 5.55, -.55); g.add(l); leds.push(l); }
  /* H-bridge: four power switches (IGBT modules) with heatsinks */
  const pads = []; for (let i = 0; i < 4; i++) { const x = -2.55 + i * 1.7; g.add(box(1.35, 1.7, .8, m.chip, x, 4.2, -.2)); for (let k = 0; k < 7; k++) g.add(box(1.3, 1.6, .04, m.heatsink, x, 4.2, -.75 - k * .08, false)); g.add(box(1.0, .16, .5, m.copper, x, 5.15, -.2)); g.add(box(1.0, .16, .5, m.copper, x, 3.25, -.2)); const pd = box(.95, .3, .06, glowM(0xffb020, .3), x, 4.2, .24, false); g.add(pd); pads.push(pd); }
  /* output filter coils + AC terminals */
  for (const x of [-2, 0, 2]) { g.add(helix(.42, 2.05, 3.0, 7, .06, m.copperThin, x, .2)); g.add(box(.5, 1.05, .5, m.coreSteel, x, 2.55, .2)); g.add(box(.9, .45, .6, m.copper, x, .95, .35)); }
  const fan = new THREE.Group(); fan.position.set(3.0, 9.9, -1.5); g.add(fan); g.add(cyl(.9, .9, .08, m.darkSteel, 3.0, 9.9, -1.5, 24).rotateX(Math.PI / 2)); for (let i = 0; i < 5; i++) { const b = box(.8, .04, .3, m.alu, .4, 0, 0); const a = new THREE.Group(); a.rotation.z = i * 1.2566; b.rotation.x = .5; a.add(b); fan.add(a); }
  /* flows */
  const dcP = [-2.2, 2.2].map(x => new Path([[x, 12.4, .7], [x, 10.3, .7], [x, 8.1, .7], [x * .9, 5.9, .7], [x, 5.3, .5]])), acX = [-2, 0, 2], acP = acX.map(x => new Path([[x, 3.2, .6], [x, 2.2, .6], [x, 1.0, .6]]));
  const out = new Path([[0, 1.0, .6], [0, .5, 2.4], [3, .5, 5.4], [9, .5, 6]]); const outT = out.tube(.1, m.rubber, 40); g.add(outT);
  const dcF = new Flow({ paths: dcP, count: 30, color: gl(DC_COL, 2.6), size: .42, speed: 4.5 }), acF = new Flow({ paths: acP.concat([out]), count: 18, color: gl(AC_COL, 2.6), size: .36, mode: 'ac', freq: 1.6, amp: .7 }), mpF = new Flow({ paths: [-2.55, -.85, .85, 2.55].map(x => new Path([[x * .9, 5.7, -.1], [x, 5.1, .1]])), count: 4, color: gl(0xbfffe6, 2.6), size: .28, speed: 2.2 }); g.add(dcF.obj, acF.obj, mpF.obj);
  const lbl = (t0, t1, text, x, y, z, off) => ({ t0, t1, text, fn: () => wp('inv', x, y, z), off });
  const labels = {
    dc: lbl(A(23) + .3, A(23) + 2.6, 'DC input (from combiner)', -2.2, 10.4, .8, [-60, -150]), cap: lbl(A(23) + 1.4, A(23) + 3, 'DC-link capacitors', 2.6, 8.7, .5, [100, -130]),
    sw: lbl(at(25, 'Power') - .1, at(25, 'Power') + 3.2, 'IGBT power switches', 1.7, 4.2, .3, [130, 130]), ac: lbl(A(24) + .6, A(24) + 3.2, 'AC output', 0, 1.0, .9, [110, 160]),
    mp: lbl(at(26, 'MPPT') - .2, at(26, 'MPPT') + 3.6, 'MPPT controller', 2.2, 6.9, -.5, [130, -170]), fl: lbl(A(25) + 3.6, A(25) + 5.4, 'AC filter', -2, 2.6, .8, [-120, 130]),
  };
  const aS = A(25), cv = t => easeIO(clamp((t - aS - .9) / (E(25) - aS - 1.3)));
  return {
    g, labels,
    update(t) {
      const dcOn = sstep(A(23) + .6, A(23) + 1.2, t); dcF.update(t, dcOn, clamp((t - A(23) - .6) / 1.8)); const k = cv(t); acF.update(t, k > .02 ? 1 : 0, clamp(k * 1.2)); outT.visible = k > .05;
      const gate = sstep(aS, aS + .6, t), ph = Math.sin(Math.PI * 2 * ST.SWITCH_HZ * t), pw = .72 + .28 * (Math.sin(t * 38) > -.2 ? 1 : 0);
      pads.forEach((p, i) => { const on = (i === 0 || i === 3) ? sstep(-.2, .2, ph) : sstep(-.2, .2, -ph); p.material.color.copy(gl(on > .5 ? AC_COL : 0xffb020, .25 + gate * on * 3 * pw + (1 - gate) * .5)); });
      const mpOn = sstep(A(26) + .5, A(26) + 1, t), pos = 3.5 + 3.5 * Math.sin((t - A(26)) * 1.3); leds.forEach((l, j) => l.material.color.copy(gl(0x1cff9a, .2 + mpOn * 3 * Math.exp(-Math.pow(j - pos, 2) * .6)))); mpF.update(t, mpOn * (.5 + .5 * Math.sin(t * 5) ** 2), 1);
      ind.material = m.copper; fan.rotation.z = -t * 9 * sstep(A(25), A(25) + 2, t);
    },
  };
}
/* ======================================================================== TRANSFORMER (sentences 29-30) */
function sceneTrafo(m) {
  const g = new THREE.Group(); g.add(floorDisc(13, 0xb06bff)); const cw = makeCoreAndWindings(m); cw.position.y = 4; g.add(cw); cw.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const ext = makeTrafoExterior(m, 2.4); ext.position.y = -.9; g.add(ext);
  const hx = (cx, y0, y1, turns, r) => { const p = [], n = turns * 18; for (let i = 0; i <= n; i++) { const a = i / n * turns * Math.PI * 2; p.push([cx + Math.cos(a) * r, y0 + (y1 - y0) * i / n, Math.sin(a) * r]); } return new Path(p); };
  const pp = hx(-2, 2.5, 5.5, 6, .9), sp = hx(2, 2.5, 5.5, 18, .9), flux = new Path([[-2, 1.5, 0], [2, 1.5, 0], [2, 6.5, 0], [-2, 6.5, 0], [-2, 1.5, 0]]);
  const inL = new Path([[-7.5, 6.8, .9], [-4.2, 6.8, .9], [-3, 5.6, .9]]), outL = new Path([[3, 5.6, .9], [4.2, 6.8, .9], [7.5, 6.8, .9]]);
  const inT = inL.tube(.09, m.copper, 30), outT = outL.tube(.09, m.copper, 30); g.add(inT, outT);
  const fP = new Flow({ paths: [pp], count: 36, color: gl(AC_COL, 2.6), size: .24, mode: 'ac', freq: 1.4, amp: 1.3 }), fS = new Flow({ paths: [sp], count: 60, color: gl(HV_COL, 2.6), size: .17, mode: 'ac', freq: 1.4, amp: 1.3 }), fX = new Flow({ paths: [flux], count: 34, color: gl(0xff4fd8, 2.6), size: .48, mode: 'ac', freq: .8, amp: 1.5 });
  const fI = new Flow({ paths: [inL], count: 20, color: gl(AC_COL, 2.6), size: .34, mode: 'wave', speed: 4, amp: .28, freq: 1.2, wl: 2.2 }), fO = new Flow({ paths: [outL], count: 26, color: gl(HV_COL, 2.6), size: .34, mode: 'wave', speed: 4, amp: .3, freq: 1.2, wl: 2.2 }); g.add(fP.obj, fS.obj, fX.obj, fI.obj, fO.obj);
  const fl = new THREE.Mesh(flux.tube(.07, glowM(0xff4fd8, 1.2, .35), 80).geometry, glowM(0xff4fd8, 1.2, .35)); g.add(fl);
  const lbl = (t0, t1, text, x, y, z, off) => ({ t0, t1, text, fn: () => wp('trafo', x, y, z), off });
  const labels = {
    core: lbl(A(29) + 1.8, A(29) + 4.2, 'Laminated iron core', 0, 6.7, 0, [0, -230]), pr: lbl(A(29) + .7, A(29) + 3.4, 'Primary: few turns', -2.9, 3.4, .9, [-140, 200]), se: lbl(A(29) + 1.4, A(29) + 4, 'Secondary: many turns', 2.9, 3.4, .9, [140, 200]),
    fx: lbl(A(29) + 1.8, A(29) + 4.2, 'Changing magnetic flux', 2, 6.5, 0, [140, -190]), vo: lbl(A(30) + .2, A(30) + 3.2, 'High voltage out', 6.2, 6.8, .5, [-30, -200]), vi: lbl(A(29) + .5, A(29) + 2.8, 'AC in (lower voltage)', -6.2, 6.8, .5, [20, -200]),
  };
  return {
    g, labels,
    update(t) {
      const sl = easeIO(clamp((t - (A(29) + .15)) / 1.25)); ext.position.y = -.9 + sl * 26; ext.visible = sl < .99;
      const a1 = sstep(A(29) + .2, A(29) + .8, t), a2 = sstep(A(29) + 1.0, A(29) + 1.6, t), a3 = sstep(A(29) + 1.8, A(29) + 2.4, t), vk = sstep(A(29) + 1.8, A(30) + .8, t);
      fI.update(t, a1, 1); fP.update(t, a1, clamp((t - A(29) - .3) / 1)); fX.update(t, a2, 1); fl.material.opacity = .45 * a2; fS.update(t, a3, 1); fO.mat.size = .3 + .35 * vk; fO.amp = .3 + .95 * vk; fO.speed = lerp(5, 2.6, vk); fO.update(t, a3, 1);
      inT.visible = outT.visible = true;
    },
  };
}
/* ======================================================================== scene manager */
const SEG = { home: 'home', panel1: 'panel', panel2: 'panel', cell: 'cell', inv: 'inv', trafo: 'trafo' };
export function buildStage(m) {
  const group = new THREE.Group(); group.position.copy(STAGE_POS); const S = { home: sceneHome(m), panel: scenePanel(m), cell: sceneCell(m), inv: sceneInv(m), trafo: sceneTrafo(m) }, labels = {};
  for (const k in S) { S[k].g.position.set(...STG[k]); group.add(S[k].g); for (const n in S[k].labels) labels[k + '_' + n] = S[k].labels[n]; }
  const key = new THREE.DirectionalLight(0xfff3e4, 1.7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; const kc = key.shadow.camera; kc.left = -16; kc.right = 16; kc.top = 16; kc.bottom = -16; kc.near = 1; kc.far = 120;
  const rim = new THREE.DirectionalLight(0x6ea8ff, 1.2), fill = new THREE.HemisphereLight(0xbfd4ff, 0x1a2230, .55); group.add(key, key.target, rim, rim.target, fill);
  const d = new THREE.Vector3(), tg = new THREE.Vector3();
  return {
    group, labels, anchors: {},
    update(t, seg, camera) {
      const k = SEG[seg] || 'home'; for (const n in S) S[n].g.visible = n === k; S[k].update(t);
      camera.getWorldDirection(d); tg.copy(camera.position).sub(STAGE_POS).addScaledVector(d, k === 'home' ? 9 : 10);
      key.target.position.copy(tg); key.position.copy(tg).add(new THREE.Vector3(14, 24, 18)); rim.target.position.copy(tg); rim.position.copy(tg).add(new THREE.Vector3(-14, 10, -22)); 
      kc.left = -(k === 'home' ? 24 : 15); kc.right = -kc.left; kc.top = kc.right; kc.bottom = -kc.right; kc.updateProjectionMatrix();
    },
  };
}
