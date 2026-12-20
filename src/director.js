// DIRECTOR: every frame is a pure function of t. All times come from timing.js (measured on the real voice file).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { A, E, at, sub, LINES, INTRO, DURATION, sentenceAt } from './timing.js';
import { CamRig } from './camera.js';
import { L, makeSkyMaterial, sunDirAt } from './world.js';
import { clamp, lerp, sstep, easeIO, easeOut } from './util.js';
import { buildFlows, ROWS } from './flows.js';
import { buildStage, STAGE_POS, STG } from './stage.js';
import { pill, leader, scope, endCard } from './overlay.js';
/* ---------- tunable constants ---------- */
export const K = { ALPHA0: .95, ALPHA_DAY: 2.3, ALPHA_EVE: 2.86, TIMELAPSE_PAD: .5, FLASH_W: .16 };
/* soft cloud-coloured dip (no white blow-out) for the home -> sky transition */
const SOFT = { w: .55, col: [.78, .86, .96], k: 1.0 };
const sp = (n, x, y, z) => [STAGE_POS.x + STG[n][0] + x, STAGE_POS.y + STG[n][1] + y, STAGE_POS.z + STG[n][2] + z];
/* ---------- cuts (flash dissolves between worlds) ---------- */
const T = {
  c1: sub(3, .55), c2: E(9) + .12, cCell: A(11) - .35, cPanel2: A(16) - .3, c3: A(18) - .3, c4: A(23) - .3, c5: A(28) - .3 + 3.2, c6: A(31) - .3,
};
export function alphaAt(t) {
  const a = lerp(K.ALPHA0, K.ALPHA_DAY, easeIO(clamp((t - (A(8) - K.TIMELAPSE_PAD)) / (E(8) - A(8) + 1.2))));
  return lerp(a, K.ALPHA_EVE, easeIO(clamp((t - A(31)) / (E(33) - A(31)))));
}
export const thetaAt = al => clamp(al - Math.PI / 2, -1.2, 1.2);
function shots() {
  const w = (name, keys) => ({ mode: 'world', name, keys }), s = (name, keys) => ({ mode: 'stage', name, keys });
  const k = (t, p, l, f = 40) => ({ t, p, l, f });
  return [
    s('home', [k(0, sp('home', 0, 4.6, 16), sp('home', 0, 4.8, 0), 42), k(A(1) + 3.2, sp('home', .8, 4.7, 12.5), sp('home', .3, 4.8, 0), 40),
      k(A(2) + .2, sp('home', 4, 4.2, 15), sp('home', 5.5, 4, 0), 40), k(at(2, 'బొగ్గు') + .2, sp('home', 13, 3.6, 12), sp('home', 13, 1.5, 0), 40), k(at(2, 'నీరు') + .1, sp('home', 24, 3.4, 12), sp('home', 24, 1.4, 0), 40),
      k(at(2, 'సూర్యకాంతి') - .2, sp('home', 33.5, 4.2, 14), sp('home', 36, 4.6, 0), 40), k(E(2) + .4, sp('home', 36, 5, 17), sp('home', 36, 5.4, 0), 40), k(T.c1 - .05, sp('home', 36, 6, 24), sp('home', 36, 6.2, 0), 42)]),
    { cut: SOFT, ...w('plant1', [k(T.c1, [-980, 820, 1180], [0, 0, -100], 36), k(A(4) + .8, [-560, 320, 640], [-10, 0, -30], 40), k(A(5), [-380, 150, 430], [-40, 0, 70], 42), k(A(5) + 3, [-240, 46, 330], [-110, 0, 150], 44),
      k(A(6) - .2, [-228, 16, 190], [-165, 1, 70], 42), k(A(6) + 1.6, [-224, 3.8, 62], [-181, 1.1, 50.5], 38), k(A(7) + .2, [-224, 3.8, 62], [-181, 1.1, 50.5], 38),
      k(A(7) + 2, [-110, 55, 95], [20, 2, 100], 42), k(A(7) + 4.4, [6, 3.6, 125], [110, 1.8, 118], 40), k(E(7) + .4, [30, 3.4, 122], [135, 1.8, 118], 38),
      k(A(8) + 2.5, [44, 11, 150], [120, 1.5, 95], 42), k(E(8) + .3, [-10, 26, 200], [110, 1, 90], 44), k(A(9) + .3, [-45, 10, 115], [-23, 1.2, 52], 40), k(A(9) + 1.5, [-28, 4.2, 70], [-22.8, 1.3, 51], 36), k(T.c2 - .15, [-22.9, 2.35, 54.2], [-22.8, 1.35, 51.8], 34)]) },
    s('panel1', [k(T.c2, sp('panel', 0, 10, 11), sp('panel', 0, 0, -1), 40), k(A(10) + 1.8, sp('panel', -.5, 3.4, 5.2), sp('panel', -.6, 1.2, 2.4), 36), k(at(10, 'అనేక') + 3.2, sp('panel', 11, 8.2, 13), sp('panel', 0, 3.8, 0), 42),
      k(at(10, 'Silicon') - .3, sp('panel', 10, 7.6, 12), sp('panel', 0, 3.8, 0), 42), k(T.cCell - .05, sp('panel', 3.2, 4.2, 6.2), sp('panel', 0, 3.2, 0), 38)]),
    s('cell', [k(T.cCell, sp('cell', 9, 4, 15.5), sp('cell', 0, .6, 0), 40), k(A(12), sp('cell', 6, 5.2, 16), sp('cell', 0, 1.6, 0), 40), k(A(13), sp('cell', 3.5, 2.2, 13.5), sp('cell', 0, .8, 1), 36),
      k(A(14), sp('cell', 0, -.6, 19.5), sp('cell', 0, -.9, 2), 44), k(A(15), sp('cell', -2.5, .6, 15), sp('cell', 0, .2, 1), 42), k(T.cPanel2 - .05, sp('cell', 4, 1.2, 14.5), sp('cell', 0, .4, 1), 42)]),
    s('panel2', [k(T.cPanel2, sp('panel', 11, 5, 12), sp('panel', 0, 1.5, 0), 40), k(A(17), sp('panel', 5, 7, 11), sp('panel', 0, .5, -1), 42), k(T.c3 - .05, sp('panel', 1, 11, 4), sp('panel', 0, 0, -2), 40)]),
    w('strings', [k(T.c3, [-92, 32, 150], [-100, 1, 50], 44), k(A(19) - .5, [-60, 22, 110], [-70, 1, 55], 44), k(A(19) + 1.5, [-4, 15, 98], [-6, 1, 56], 42), k(A(20) - .2, [8, 4.2, 66], [15, 1.4, 53], 36), k(A(20) + 1.2, [9, 2.6, 58.5], [16, 1.5, 52.6], 32),
      k(A(21) + .3, [10.6, 1.7, 55], [16, 1.5, 52.5], 28), k(A(21) + 4, [11.2, 1.75, 54.6], [16, 1.55, 52.5], 24), k(A(22), [9.8, 3.4, 62], [14, 1.5, 52.5], 32), k(T.c4 - .05, [-6, 14, 100], [4, 2.5, 52.5], 40)]),
    s('inv', [k(T.c4, sp('inv', 0, 5.2, 18.5), sp('inv', 0, 4.6, 0), 40), k(A(25), sp('inv', 3, 4.8, 16), sp('inv', 0, 4.4, 0), 38), k(A(26) + 1, sp('inv', -3, 6.6, 14), sp('inv', 0, 6.6, 0), 40), k(A(27) + 2, sp('inv', 0, 5.2, 17.5), sp('inv', 0, 4.6, 0), 40), k(T.c5 - .05, sp('inv', 1, 3, 15), sp('inv', 0, 2.6, 0), 40)]),
    w('mv', [k(T.c5, [-32, 5.5, 70], [-14, 1.8, 53], 38), k(A(29) - .15, [-24, 4.6, 64], [-14, 1.8, 52.5], 36)]),
    s('trafo', [k(A(29) - .1, sp('trafo', 0, 4.4, 22), sp('trafo', 0, 4, 0), 38), k(A(30), sp('trafo', 5, 4.2, 17), sp('trafo', 0, 4, 0), 38), k(A(31) - .35, sp('trafo', -3, 4.2, 15), sp('trafo', 0, 4, 0), 40)]),
    w('yard', [k(T.c6, [60, 14, -262], [25, 3, -300], 44), k(A(31) + 3, [44, 8, -276], [20, 3.5, -300], 38), k(at(31, 'Transmission') - .2, [-14, 18, -338], [4, 18, -440], 46), k(A(32) - .4, [60, 48, -380], [0, 22, -560], 46),
      k(A(32) + 1.8, [44, 38, -760], [0, 16, -920], 46), k(A(32) + 4, [66, 30, -1018], [0, 7, -1120], 44), k(E(32) + .9, [130, 56, -1190], [0, 5, -1410], 46),
      k(A(33), [170, 130, -1290], [0, 10, -1000], 44), k(A(33) + 4.2, [330, 360, -640], [0, 0, -310], 42), k(E(33), [-440, 340, 390], [-20, 0, -40], 42), k(A(34) + 1, [-500, 270, 500], [0, 0, -30], 40), k(E(34) + .4, [-420, 200, 520], [20, 0, -20], 42),
      k(A(35), [40, 6.5, 178], [90, 2, 120], 42), k(E(35), [120, 7, 150], [175, 1.5, 70], 44), k(A(36), [-22.4, 3.2, 58], [-22.6, 1.2, 50], 36), k(A(36) + 2.2, [-90, 70, 190], [-40, 2, 40], 42),
      k(E(36) + .5, [-600, 520, 760], [0, 0, -120], 42), k(A(37), [-740, 620, 890], [0, 0, -150], 40), k(DURATION, [-700, 700, 1000], [0, 0, -170], 40)]),
  ];
}
export function createDirector({ scene, renderer, W, mats }) {
  const D = { showTags: true, captions: false }; D.rig = new CamRig(shots());
  const F = buildFlows(W, mats), STG_ = buildStage(mats, W); scene.add(STG_.group); D.stage = STG_; D.flows = F;
  /* sky + lights + environments */
  const skyMat = makeSkyMaterial(), sky = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const sun = new THREE.DirectionalLight(0xfff0dc, 3); sun.castShadow = true; sun.shadow.mapSize.set(+(new URLSearchParams(location.search).get('sm') || 4096), +(new URLSearchParams(location.search).get('sm') || 4096)); sun.shadow.bias = -.0003; sun.shadow.normalBias = .04; sun.shadow.camera.near = 1; sun.shadow.camera.far = 2600; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xa8c8ff, 0x8a7a60, .55); scene.add(hemi);
  const pm = new THREE.PMREMGenerator(renderer), envs = {}; const skyScene = new THREE.Scene(); const em = makeSkyMaterial(); skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), em));
  const envFor = al => { const key = al < 1.4 ? 'a' : al < 2.6 ? 'b' : 'c'; if (!envs[key]) { em.uniforms.sunDir.value.copy(sunDirAt({ a: .95, b: 2.0, c: 2.86 }[key])); envs[key] = pm.fromScene(skyScene, 0, .1, 100).texture; } return envs[key]; };
  const stageEnv = pm.fromScene(new RoomEnvironment(), .04).texture;
  const fog = new THREE.FogExp2(0xa9c0dc, .00016); const stageBg = new THREE.Color(0x04070d);
  const sd = new THREE.Vector3(), tmp = new THREE.Vector3(); let lastTh = 1e9;
  /* ---------- timed 2D items ---------- */
  const PILLS = [], LABS = [], SCOPES = [];
  const P = (t, dur, text, st = 'g', big = false) => PILLS.push({ t0: t, t1: t + dur, text, st, big });
  const LB = (t, dur, text, fn, off = [0, -140], m = 'world') => LABS.push({ t0: t, t1: t + dur, text, fn, off, m });
  const SC = (t0, t1, kind, fn) => SCOPES.push({ t0, t1, kind, fn });
  P(A(4) + .3, 3.4, 'Solar Power Plant'); P(A(5) + .3, 3.6, 'వేలాది Solar Panels'); P(A(6) + .6, 4.2, 'Fixed tilt · ఒక నిర్దిష్ట కోణం'); P(A(7) + .3, 5.2, 'Solar Tracking System', 'o'); P(A(8) + .3, 4.6, 'సూర్యుడిని అనుసరించే ప్యానెల్స్');
  P(A(10) + .3, 3.4, 'Solar Cells'); P(at(10, 'Silicon') - .2, 4, 'Silicon · Semiconductor'); P(A(11) + .2, 2.6, 'P-type + N-type layers'); P(at(11, 'P-N Junction') - .2, 2.8, 'P-N Junction');
  P(A(12) + .3, 3.2, 'Photons carry energy'); P(at(12, 'ఎలక్ట్రాన్లకు') - .4, 3.2, 'Electron–Hole pairs'); P(A(13) + .3, 3.2, 'Electrons start moving'); P(at(13, 'అంతర్గత') - .2, 3.6, 'Internal electric field');
  P(A(14) + .2, 3.2, 'External circuit connected'); P(A(15) + .1, 3.2, 'Photovoltaic Effect', 'g', true); P(A(16) + .3, 5, 'వందలాది Cells = ఒక Panel'); P(A(17) + .4, 3.6, 'DC · Direct Current', 'o');
  P(A(18) + .2, 3.6, 'Panels in Series = String'); P(A(19) + .2, 2.6, 'DC Cables'); P(A(20) + .2, 2.4, 'Combiner Box'); P(at(21, 'Fuses') - .1, 2.2, 'Fuses'); P(at(21, 'Surge') - .1, 2.4, 'Surge Protection Device'); P(at(21, 'Short Circuit') - .1, 2.2, 'Short Circuit', 'r'); P(at(21, 'Voltage Surges') - .1, 2.4, 'Voltage Surge', 'r');
  P(A(22) + .2, 2.2, 'ఇక్కడే అసలు మార్పు!', 'o'); P(A(23) + .4, 3.2, 'Solar Inverter'); P(A(24) + .3, 3.2, 'Grid needs AC', 'o'); P(A(25) + .3, 4.6, 'Power Electronic Switches'); P(at(26, 'MPPT') - .2, 4, 'MPPT'); P(A(27) + .4, 4.2, 'MPPT is not storage', 'o');
  P(A(28) + .2, 3.2, 'AC to Transformer'); P(A(29) + .3, 2.5, 'Step-up Transformer'); P(A(30) + .3, 2.5, 'Voltage ↑'); P(at(30, 'కరెంట్') - .2, 2.5, 'Current ↓'); P(at(30, 'Transmission') - .2, 2.8, 'Losses ↓');
  P(at(31, 'Switchyard') - .2, 2.2, 'Switchyard'); P(at(31, 'Circuit Breakers') - .2, 2.3, 'Circuit Breakers'); P(at(31, 'Transmission Lines') - .3, 3, 'Transmission Lines');
  P(A(32) + .4, 3, 'Grid Substation'); P(at(32, 'వోల్టేజ్') - .2, 2.4, 'Voltage ↓'); P(at(32, 'ఇళ్లకు') - .3, 3.4, 'Homes & Industries');
  P(at(33, 'సూర్యుడి') - .1, 2.1, 'Sunlight'); P(at(33, 'Solar Cells') - .1, 2.3, 'Solar Cells · DC'); P(at(33, 'Inverter') - .1, 2.1, 'Inverter · AC'); P(at(33, 'Transformer') - .1, 2.4, 'Transformer · High Voltage'); P(at(33, 'పవర్ గ్రిడ్') - .1, 3, 'Power Grid');
  P(A(35) + .3, 3.2, 'No coal burning'); P(at(35, 'కార్బన్') - .3, 4, 'No direct CO2 emissions'); P(A(36) + .4, 4.6, 'A huge engineering system');
  const wp = (x, y, z) => () => tmp.set(x, y, z);
  LB(A(6) + .9, 3.8, 'Fixed-tilt structure', wp(-181, 1.6, 50.5), [-10, -330]); LB(A(7) + 4.7, 4, 'Single-axis tracker', () => tmp.set(W.trackPos[2][12].x, 2.4, W.trackPos[2][12].z), [0, -330]);
  LB(A(19) + 1.7, 3.2, 'DC Combiner Box', wp(16, 2.1, 52.5), [0, -250]); LB(at(21, 'Fuses'), 2.4, 'String fuses', wp(15.7, 1.72, 52.2), [40, -230]); LB(at(21, 'Surge') + .2, 3.2, 'SPD (surge protection)', wp(15.7, 1.25, 52.9), [-20, 250]);
  LB(T.c5 + .2, 1.4, 'Step-up transformer', wp(L.mvX, 3.5, 52.5), [-110, 260]); LB(T.c5 + .3, 1.3, 'Inverter station', wp(0, 3.6, 52.5), [150, -250]);
  LB(A(31) + .3, 3.2, 'Main step-up transformer', wp(-20, 6, -280), [-100, 280]); LB(at(31, 'Circuit Breakers') - .1, 3, 'Circuit breaker', wp(21, 4, -300), [60, -240]); LB(at(31, 'Protection') - .1, 3, 'Protection & control room', wp(44, 4.4, -270), [90, 230]);
  LB(A(32) + 3.8, 3.4, 'Grid substation (step-down)', wp(0, 8, -1120), [0, -230]);
  for (const a of Object.values(STG_.labels)) LB(a.t0, a.t1 - a.t0, a.text, a.fn, a.off, 'stage');
  SC(A(17) + .6, E(17) + .3, 'dc', () => ({})); SC(A(24) + .1, E(24) + .5, 'ac', () => ({}));
  SC(A(25) + .5, E(25) + 1.5, 'conv', t => ({ k: easeIO(clamp((t - A(25) - .9) / (E(25) - A(25) - 1.3))) }));
  SC(A(26) + 1, E(27) + .6, 'pv', t => { const u = t - A(26) - 1, climb = sstep(0, 5, u); const irr = t < A(27) ? 1 : 1 + .45 * Math.sin((t - A(27)) * 1.1) * Math.min(1, (t - A(27)) / 1.5); return { irr, v: lerp(.12, .55, climb) + (1 - climb) * 0 + .028 * Math.sin(t * 7) * (1 - climb * .7) }; });
  SC(A(29) + .3, E(30) + .2, 'xf', t => ({ k: easeIO(clamp((t - A(29) - .4) / 3.5)) }));
  /* ---------- state per frame ---------- */
  D.update = (t, camera) => {
    const pose = D.rig.at(t), seg = D.rig.seg(t), mode = pose.mode, al = alphaAt(t); D.mode = mode; D.seg = seg.name;
    camera.position.copy(pose.pos); camera.fov = pose.fov; camera.near = mode === 'world' ? .25 : .05; camera.far = mode === 'world' ? 9000 : 900; camera.updateProjectionMatrix(); camera.lookAt(pose.look); camera.updateMatrixWorld();
    W.root.visible = mode === 'world'; sky.visible = mode === 'world'; STG_.group.visible = mode === 'stage'; scene.background = mode === 'stage' ? stageBg : null; scene.fog = mode === 'world' ? fog : null;
    if (mode === 'world') {
      sunDirAt(al, sd); const el = sd.y; sun.visible = hemi.visible = true; sun.color.setRGB(1, lerp(.62, .95, sstep(.15, .6, el)), lerp(.38, .88, sstep(.15, .7, el))); sun.intensity = 3.1 * sstep(.04, .3, el) + .15; hemi.intensity = lerp(.25, .55, sstep(.1, .6, el));
      const dist = camera.position.distanceTo(pose.look), half = clamp(dist * .55, 14, 620); sun.target.position.copy(pose.look); sun.position.copy(pose.look).addScaledVector(sd, 900);
      const sc = sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.far = 2000; sc.updateProjectionMatrix(); sun.target.updateMatrixWorld();
      scene.environment = envFor(al); scene.environmentIntensity = .55; skyMat.uniforms.sunDir.value.copy(sd); skyMat.uniforms.uT.value = t; sky.position.copy(camera.position);
      fog.color.setRGB(lerp(.66, .86, sstep(.9, 2.9, al)), lerp(.76, .58, sstep(1.6, 2.9, al)), lerp(.9, .5, sstep(1.4, 2.9, al))); fog.density = .00016 + .00007 * sstep(1.6, 2.9, al);
      const th = thetaAt(al); if (Math.abs(th - lastTh) > 2e-4) { lastTh = th; W.setTracker(th); W.setFar(th); }
      W.updateTrucks(t); W.cityMat.emissiveIntensity = 1.3 * sstep(A(32) + 3, A(32) + 6.5, t) * sstep(.9, 2.7, al);
      worldFx(t, al, sd);
    } else { sun.visible = hemi.visible = false; scene.environment = stageEnv; scene.environmentIntensity = .42; STG_.update(t, seg.name, camera); }
    const fs_ = D.rig.style(t); return { flash: fs_.amt, fc: fs_.col, fk: fs_.k, fade: sstep(0, .55, t) * (1 - sstep(DURATION - .9, DURATION, t)), mode };
  };
  function worldFx(t, al, sdir) {
    const dt = t;
    /* sunrays on the fixed tables while "angled to receive sunlight" */
    const ra = sstep(A(6) + .2, A(6) + 1.2, t) * (1 - sstep(E(6) - .2, E(6) + .6, t)); if (ra > .01) { F.setRays(new THREE.Vector3(-181, 1.6, 50.5), sdir, 12, 60); F.rays.update(t, ra, 1); } else F.rays.obj.visible = false;
    ROWS.forEach((r, k) => { const s = F.strings[k], f = clamp((t - (A(18) + .1 + k * .3)) / 1.1), g = clamp((t - (A(19) + .1 + k * .22)) / 1.0); F.reveal(s.tube, f); F.reveal(s.ctube, g); });
    const sf = clamp((t - A(18) - .1) / 1.4); F.stringFlow.update(t, t > A(18) ? .95 : 0, sf); F.cableFlow.update(t, t > A(19) ? .95 : 0, clamp((t - A(19)) / 1.6));
    const ac = clamp((t - (T.c5 - .2)) / 1.1); F.reveal(F.acTube, ac); F.acFlow.update(t, ac > 0 ? 1 : 0, ac);
    const cl = clamp((t - (T.c6 - 1.5)) / 3.5); F.reveal(F.collectTube, cl); F.collectFlow.update(t, t > T.c6 - 1.5 ? 1 : 0, cl);
    F.hvFlow.update(t, t > at(31, 'Transmission') - .3 ? 1 : 0, clamp((t - at(31, 'Transmission') + .3) / 6)); F.feedFlow.update(t, t > A(32) + 4.2 ? 1 : 0, clamp((t - A(32) - 4.2) / 3));
    /* combiner box: door opens, fuses glow, SPD stays green; a red surge spark is stopped */
    const U = W.cb.userData, open = easeIO(clamp((t - (A(21) - .9)) / 1.3)); U.hinge.rotation.y = -open * 1.9;
    const surge = t > at(21, 'Voltage Surges') - .3 && t < at(21, 'Voltage Surges') + 2.2, su = clamp((t - (at(21, 'Voltage Surges') - .3)) / 1.0);
    F.spark.visible = surge && su < 1; if (F.spark.visible) { F.surgePath.at(su * F.surgePath.len, F.spark.position); F.spark.scale.setScalar(.5 + .5 * Math.sin(su * 40) ** 2); }
    F.shield.material.opacity = surge ? .9 * Math.sin(clamp((su - .75) * 4, 0, 1) * Math.PI) : 0; F.shield.scale.setScalar(1 + clamp((su - .75) * 4, 0, 1) * .6);
  }
  /* ---------- overlay ---------- */
  const v = new THREE.Vector3();
  D.drawOverlay = (c, t, camera, s) => {
    c.clearRect(0, 0, c._W, c._H); const W_ = c._W, H_ = c._H;
    if (D.showTags) {
      let row = 0; const act = PILLS.filter(p => t >= p.t0 && t <= p.t1).slice(-3);
      for (const p of act) { const a = sstep(p.t0, p.t0 + .3, t) * (1 - sstep(p.t1 - .3, p.t1, t)); pill(c, s, p.text, W_ / 2, (p.big ? .13 : .085 + row * .052) * H_, p.st, a, p.big); row++; }
      for (const l of LABS) if (l.m === D.mode && t >= l.t0 && t <= l.t1) { const a = sstep(l.t0, l.t0 + .35, t) * (1 - sstep(l.t1 - .35, l.t1, t)); const lr = l.fn(); v.copy(lr && lr.isVector3 ? lr : tmp).project(camera); if (v.z > 1 || v.z < -1) continue; const x = (v.x * .5 + .5) * W_, y = (-v.y * .5 + .5) * H_; if (x < -50 || x > W_ + 50 || y < -50 || y > H_ + 50) continue; leader(c, s, l.text, x, y, x + l.off[0] * s, y + l.off[1] * s * .55, a); }
      for (const q of SCOPES) if (t >= q.t0 && t <= q.t1) scope(c, s, q.kind, t, { a: sstep(q.t0, q.t0 + .4, t) * (1 - sstep(q.t1 - .35, q.t1, t)), y: .21 * H_, ...q.fn(t) });
    }
    const ec = t - (A(37) - .35); if (ec > 0) endCard(c, s, ec, at(37, 'Like') - (A(37) - .35) - .15, at(37, 'Subscribe') - (A(37) - .35) - .35);
    if (D.captions) { const i = sentenceAt(t); if (i) { c.save(); c.font = `600 ${40 * s}px ${'"NotoTe",system-ui'}`; c.textAlign = 'center'; const words = LINES[i - 1].split(' '), lines = []; let cur = ''; for (const w of words) { if (c.measureText(cur + ' ' + w).width > W_ * .86) { lines.push(cur); cur = w; } else cur += (cur ? ' ' : '') + w; } lines.push(cur); lines.forEach((ln, k) => { const y = H_ * .9 + (k - lines.length + 1) * 56 * s; c.lineWidth = 8 * s; c.strokeStyle = '#000'; c.strokeText(ln, W_ / 2, y); c.fillStyle = '#fff'; c.fillText(ln, W_ / 2, y); }); c.restore(); } }
  };
  return D;
}
