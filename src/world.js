import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, fbm, sstep, clamp, lerp } from './util.js';
import { tableTexture, groundTexture, roadTexture, windowTexture } from './textures.js';
import { Path } from './fx.js';
import * as M from './models.js';
import { shapeTerrain, riverAt, buildJourney, CITY } from './journey.js';
const { box, cyl } = M;
export const SKY_VS = `varying vec3 vDir; void main(){ vDir=normalize(position); vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_Position.z=gl_Position.w; }`;
export const SKY_FS = `uniform vec3 sunDir; uniform float uT; varying vec3 vDir;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.02;a*=.5;}return s;}
void main(){ vec3 d=normalize(vDir); float y=d.y; vec3 sd3=normalize(sunDir); float low=1.-smoothstep(.12,.55,sd3.y);
 vec3 zen=vec3(.03,.13,.40), hor=vec3(.48,.62,.80);
 float az=max(dot(normalize(d.xz+1e-4),normalize(sd3.xz+1e-4)),0.);
 hor=mix(hor,vec3(.95,.5,.24),low*(.25+.65*pow(az,2.)));
 zen=mix(zen,vec3(.05,.10,.30),low*.6);
 float t=pow(clamp(1.-abs(y),0.,1.),3.2);
 vec3 col=mix(zen,hor,clamp(t+.06,0.,1.));
 if(y<0.) col=mix(hor*.95,vec3(.40,.34,.28),smoothstep(0.,-.1,y));
 float sd=max(dot(d,sd3),0.);
 col+=vec3(1.,.82,.55)*(pow(sd,6.)*.22+pow(sd,180.)*1.1)+vec3(1.,.95,.8)*smoothstep(.99955,.9998,sd)*16.;
 if(y>0.01){ vec2 uv=d.xz/(y+.14)*.8+vec2(uT*.003,0.); float c=smoothstep(.5,.8,fbm(uv*1.4)); vec3 cc=mix(vec3(.62,.68,.78),vec3(1.,.97,.92),.5+.5*pow(az,1.5)); cc=mix(cc,vec3(1.,.7,.45),low*.6); col=mix(col,cc,c*.8*smoothstep(0.,.18,y)); }
 gl_FragColor=vec4(col,1.); }`;
export function makeSkyMaterial() { return new THREE.ShaderMaterial({ uniforms: { sunDir: { value: new THREE.Vector3(.8, .5, .3) }, uT: { value: 0 } }, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false }); }
export const sunDirAt = (alpha, out = new THREE.Vector3()) => out.set(Math.cos(alpha), Math.sin(alpha), .35).normalize();
/* ---------- layout constants (meters) ---------- */
export const L = {
  fixedCols: 12, fixedRows: 42, fixedTilt: .2618, fixedX: c => -181 + 14.4 * c, fixedZ: r => -205 + 9.5 * r + 8 * Math.floor(r / 14),
  trackRows: 19, trackN: 26, trackX: k => 24 + 9 * k, trackZ: j => -195 + 15 * j, trackSkip: [8, 22], hub: 1.9,
  stationZ: [-150, -50, 52.5, 150], cbX: 16, cbZ: 52.5, mvX: -14.5,
  yard: new THREE.Vector3(0, 0, -300), towerZ: k => -400 - 130 * k, towers: 6, gridSub: new THREE.Vector3(0, 0, -1120), city: new THREE.Vector3(0, 0, -1330),
};
export function buildWorld(m) {
  const root = new THREE.Group(), W = { root, update() { } };
  const R = rng(77), flat = v => v;
  /* terrain */
  { const N = 360, g = new THREE.PlaneGeometry(9000, 9000, N, N); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), ramp = sstep(1300, 4000, d); const sh = shapeTerrain(x, z, ramp * ramp * 220 * fbm(x / 800 + 3, z / 800 + 7)); p.setY(i, sh.y); const v = .85 + .3 * fbm(x / 120, z / 120), gr = ramp * .5 + sstep(500, 1600, d) * .25 * fbm(x / 500 + 9, z / 500);
      col[i * 3] = v * (1 - gr * .45); col[i * 3 + 1] = v * (1 + gr * .1); col[i * 3 + 2] = v * (1 - gr * .6); if (sh.tint) { const a = sh.tint[3]; for (let q = 0; q < 3; q++) col[i * 3 + q] = lerp(col[i * 3 + q], sh.tint[q], a); } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const t = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: groundTexture(), vertexColors: true, roughness: 1, metalness: 0 })); t.receiveShadow = true; t.position.y = -.05; root.add(t); W.ground = t; }
  /* roads */
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 1 }); roadMat.map.wrapS = roadMat.map.wrapT = THREE.RepeatWrapping;
  const road = (x, z, w, d) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 8, uv.getY(i) * d / 8); const o = new THREE.Mesh(g, roadMat); o.position.set(x, .03, z); o.receiveShadow = true; root.add(o); };
  road(0, -380, 9, 1250); road(0, 40, 9, 500);
  for (let g = 1; g <= 2; g++) { const z = (L.fixedZ(g * 14 - 1) + L.fixedZ(g * 14)) / 2; road(-100, z, 200, 6); }
  for (const j of L.trackSkip) road(110, L.trackZ(j), 190, 12);
  road(-215, 0, 8, 520); road(215, 0, 8, 520); road(0, 225, 440, 8);
  /* near field: fixed tilt */
  const fixedTopGeo = new THREE.PlaneGeometry(13.6, 4.56); fixedTopGeo.rotateX(-Math.PI / 2); fixedTopGeo.translate(0, .045, 0);
  const trackTopGeo = new THREE.PlaneGeometry(2.28, 13.6); trackTopGeo.rotateX(-Math.PI / 2); trackTopGeo.translate(0, .045, 0);
  const topMat = map => new THREE.MeshPhysicalMaterial({ map, roughness: .2, metalness: .25, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.4 });
  const texF = tableTexture('fixed', 12), texT = tableTexture('track', 12);
  const nF = L.fixedCols * L.fixedRows, nT = (L.trackRows * (L.trackN - L.trackSkip.length));
  const fTop = new THREE.InstancedMesh(fixedTopGeo, topMat(texF), nF), fBody = new THREE.InstancedMesh(new THREE.BoxGeometry(13.6, .08, 4.56), m.alu, nF);
  const tTop = new THREE.InstancedMesh(trackTopGeo, topMat(texT), nT), tBody = new THREE.InstancedMesh(new THREE.BoxGeometry(2.28, .08, 13.6), m.alu, nT), tTube = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .16, 14), m.galv, nT);
  const postGeo = new THREE.CylinderGeometry(.06, .06, 1, 6); postGeo.translate(0, .5, 0);
  const fPosts = new THREE.InstancedMesh(postGeo, m.galv, nF * 6), tPosts = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, 1, .2), m.galv, nT * 3), tMotor = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .5, .5), m.darkSteel, nT);
  for (const o of [fTop, fBody, tTop, tBody, tTube, fPosts, tPosts, tMotor]) { o.frustumCulled = false; root.add(o); }
  for (const o of [fBody, tBody, fPosts, tPosts, tTube]) { o.castShadow = true; } for (const o of [fTop, tTop, fBody, tBody]) o.receiveShadow = true; tTop.castShadow = true; fTop.castShadow = true;
  const fixedPos = [], trackPos = [], d = new THREE.Object3D(), M4 = new THREE.Matrix4();
  { let k = 0, kp = 0; const tilt = L.fixedTilt, cy = 1.1, hz = 2.28 * Math.cos(tilt);
    for (let r = 0; r < L.fixedRows; r++) { fixedPos[r] = []; for (let c = 0; c < L.fixedCols; c++) {
      const x = L.fixedX(c), z = L.fixedZ(r); fixedPos[r][c] = new THREE.Vector3(x, cy, z);
      d.position.set(x, cy, z); d.rotation.set(tilt, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); fTop.setMatrixAt(k, d.matrix); fBody.setMatrixAt(k, d.matrix); k++;
      for (const px of [-4.6, 0, 4.6]) { for (const [dz, hh] of [[hz / 2 + .0, cy - 2.28 * Math.sin(tilt) * .5 * 1 + 0], [-hz / 2, cy + 2.28 * Math.sin(tilt) * .5]]) { d.rotation.set(0, 0, 0); d.position.set(x + px, 0, z + dz); d.scale.set(1, hh - .06, 1); d.updateMatrix(); fPosts.setMatrixAt(kp++, d.matrix); } }
    } } fTop.instanceMatrix.needsUpdate = fBody.instanceMatrix.needsUpdate = fPosts.instanceMatrix.needsUpdate = true; fPosts.count = kp; }
  { let k = 0, kp = 0; for (let r = 0; r < L.trackRows; r++) { trackPos[r] = []; for (let j = 0; j < L.trackN; j++) { if (L.trackSkip.includes(j)) { trackPos[r][j] = null; continue; }
    const x = L.trackX(r), z = L.trackZ(j); trackPos[r][j] = { x, z, idx: k }; k++;
    for (const dz of [-5.2, 0, 5.2]) { d.rotation.set(0, 0, 0); d.position.set(x, 0, z + dz); d.scale.set(1, L.hub - .1, 1); d.updateMatrix(); tPosts.setMatrixAt(kp++, d.matrix); }
  } } tPosts.instanceMatrix.needsUpdate = true; tPosts.count = kp; }
  const rotM = new THREE.Matrix4(), mset = new THREE.Matrix4(); let lastTheta = 1e9;
  W.setTracker = (theta) => {
    if (Math.abs(theta - lastTheta) < 1e-5) return; lastTheta = theta; rotM.makeRotationZ(theta); let k = 0;
    for (let r = 0; r < L.trackRows; r++) for (let j = 0; j < L.trackN; j++) { const p = trackPos[r][j]; if (!p) continue; mset.copy(rotM); mset.setPosition(p.x, L.hub, p.z); tTop.setMatrixAt(k, mset); tBody.setMatrixAt(k, mset); tTube.setMatrixAt(k, mset); M4.makeTranslation(p.x, L.hub - .1, p.z); tMotor.setMatrixAt(k, M4); k++; }
    tTop.instanceMatrix.needsUpdate = tBody.instanceMatrix.needsUpdate = tTube.instanceMatrix.needsUpdate = tMotor.instanceMatrix.needsUpdate = true;
  };
  /* far field (static look-alike, continues to the horizon) */
  { const pts = []; for (let x = -560; x <= 560; x += 9) for (let z = -420; z <= 520; z += 15) { if (Math.abs(x) < 232 && z > -222 && z < 232) continue; if (Math.abs(x) < 80 && z < -225) continue; if (Math.abs(x) < 8) continue; if (R() < .035) continue; pts.push([x, z]); }
    const farTop = new THREE.InstancedMesh(trackTopGeo, topMat(texT), pts.length), farBody = new THREE.InstancedMesh(new THREE.BoxGeometry(2.28, .08, 13.6), m.alu, pts.length);
    pts.forEach(([x, z], i) => { M4.makeTranslation(x, L.hub, z); farTop.setMatrixAt(i, M4); farBody.setMatrixAt(i, M4); }); farTop.frustumCulled = farBody.frustumCulled = false; farTop.matrixAutoUpdate = false; root.add(farTop, farBody); W.far = { farTop, farBody, pts };
    W.setFar = th => { rotM.makeRotationZ(th); pts.forEach(([x, z], i) => { mset.copy(rotM); mset.setPosition(x, L.hub, z); farTop.setMatrixAt(i, mset); farBody.setMatrixAt(i, mset); }); farTop.instanceMatrix.needsUpdate = farBody.instanceMatrix.needsUpdate = true; }; }
  W.fixedPos = fixedPos; W.trackPos = trackPos;
  /* trees / shrubs */
  { const n = 520, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.18, .3, 3, 6), m.wood, n), can = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x4f6a2e, roughness: .9 }), n); const c = new THREE.Color();
    let k = 0; while (k < n) { const x = (R() - .5) * 2600, z = (R() - .5) * 2600; if (Math.abs(x) < 600 && z > -440 && z < 560) continue; if (riverAt(x, z).d < 70 || Math.hypot((x - CITY.x) / CITY.rx, (z - CITY.z) / CITY.rz) < 1.1) continue; if (Math.abs(x) < 120 && z < -230 && z > -1250) continue;
      const s = 1.6 + R() * 2.6; d.rotation.set(0, R() * 6, 0); d.position.set(x, 1.5 * s * .5, z); d.scale.setScalar(s * .5); d.updateMatrix(); trunk.setMatrixAt(k, d.matrix);
      d.position.set(x, 3.2 * s * .5 + 1, z); d.scale.set(s * 1.5, s * .95, s * 1.5); d.updateMatrix(); can.setMatrixAt(k, d.matrix); c.setHSL(.22 + R() * .08, .45, .2 + R() * .12); can.setColorAt(k, c); k++; }
    trunk.castShadow = can.castShadow = true; trunk.frustumCulled = can.frustumCulled = false; root.add(trunk, can); }
  /* village near the plant */
  { const mats = [m.wall, m.wallB]; for (let i = 0; i < 14; i++) { const h = M.makeHouse(m, 5 + R() * 3, 4 + R() * 3, 3 + R() * .8); h.position.set(-300 + (i % 5) * 14 + R() * 4, 0, 90 + Math.floor(i / 5) * 14 + R() * 4); h.rotation.y = R() * .3; root.add(h); }
    const tank = new THREE.Group(); tank.add(cyl(2, 2, 3, m.paintBlue, 0, 9, 0, 18)); for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) tank.add(cyl(.18, .18, 8, m.concrete, x, 4, z, 8)); tank.position.set(-285, 0, 140); root.add(tank); }
  /* inverter stations + MV transformers + combiner boxes */
  W.stations = [];
  for (const z of L.stationZ) { const s = M.makeStation(m); s.position.set(0, 0, z); root.add(s); const t = M.makeMVTransformer(m); t.position.set(L.mvX, 0, z); root.add(t); W.stations.push(s);
    for (const dz of [-12, 12]) { const cb = M.makeCombiner(m); cb.position.set(L.cbX, 0, z + dz + (z === L.cbZ ? 0 : 0)); cb.rotation.y = -Math.PI / 2; root.add(cb); } }
  W.cb = M.makeCombiner(m); W.cb.position.set(L.cbX, 0, L.cbZ); W.cb.rotation.y = -Math.PI / 2; root.add(W.cb);
  /* switchyard (substation) */
  { const Y = L.yard, yg = new THREE.Group(); yg.position.copy(Y); root.add(yg); W.yardGroup = yg;
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(130, 90), m.gravel); gp.rotation.x = -Math.PI / 2; gp.position.y = .04; gp.receiveShadow = true; yg.add(gp);
    W.mainTrafos = []; for (const x of [-42, -20]) { const t = M.makeTrafoExterior(m, 1.15); t.position.set(x, 0, 20); t.rotation.y = Math.PI; yg.add(t); W.mainTrafos.push(t); }
    for (let i = 0; i < 4; i++) { const x = 6 + i * 15; const b = M.makeBreaker(m); b.position.set(x, 0, 0); yg.add(b); for (const dz of [-8, 8]) { const iso = M.makeIsolator(m); iso.position.set(x, 0, dz); yg.add(iso); }
      for (let q = -1; q <= 1; q++) { yg.add(cyl(.2, .2, 2.2, m.porcelainGrey, x + q * .85 + .0, 1.4, 14, 12)); yg.add(cyl(.09, .09, 3, m.porcelainGrey, x + q * .85, 1.5, -14, 8)); } }
    for (let i = 0; i < 5; i++) { const g = M.makeGantry(m, 14, 11); g.position.set(-30 + i * 24, 0, -24); yg.add(g); }
    for (const [dy, c] of [[10.6, 0], [9.4, 0], [8.2, 0]]) { const p = new Path([[-30, dy, -24], [90, dy, -24]]); const t = p.tube(.12, m.alu); yg.add(t); }
    const cb = box(16, 4, 8, m.white, 44, 2, 30); yg.add(cb); yg.add(box(17, .5, 9, m.paintGrey, 44, 4.2, 30)); for (let i = 0; i < 6; i++) yg.add(box(1.2, 1.2, .1, m.darkSteel, 37 + i * 2.6, 2.4, 25.95));
    const fence = new THREE.Group(); for (let i = -64; i <= 64; i += 4) for (const z of [-44, 44]) fence.add(cyl(.05, .05, 2.4, m.galv, i, 1.2, z, 5, false)); for (let i = -42; i <= 42; i += 4) for (const x of [-64, 64]) fence.add(cyl(.05, .05, 2.4, m.galv, x, 1.2, i, 5, false));
    for (const z of [-44, 44]) fence.add(box(130, .06, .04, m.galv, 0, 2.2, z, false)); for (const x of [-64, 64]) fence.add(box(.04, .06, 90, m.galv, x, 2.2, 0, false)); yg.add(fence); }
  /* transmission line */
  { const tg = M.makeTowerGeometry(), ig = M.makeInsulatorGeometry(), n = L.towers;
    const towers = new THREE.InstancedMesh(tg, m.galv, n), ins = new THREE.InstancedMesh(ig, m.porcelainGrey, n); towers.castShadow = true; towers.frustumCulled = ins.frustumCulled = false;
    const conductors = [[], [], [], [], [], [], []]; const att = M.TOWER_ATTACH; const gantryAtt = att.map(a => new THREE.Vector3(a.x * .55, a.y < 40 ? 10.2 : 11.8, 0));
    const ends = [];
    for (let k = 0; k < n; k++) { d.rotation.set(0, 0, 0); d.position.set(0, 0, L.towerZ(k)); d.scale.set(1, 1, 1); d.updateMatrix(); towers.setMatrixAt(k, d.matrix); ins.setMatrixAt(k, d.matrix); ends.push(att.map(a => new THREE.Vector3(a.x, a.y, L.towerZ(k)))); }
    ends.unshift(att.map((a, i) => new THREE.Vector3(a.x * .5, i < 6 ? 10.6 - Math.floor(i / 2) * 1.2 : 12, L.yard.z - 24))); ends.push(gantryAtt.map(a => new THREE.Vector3(a.x, a.y, L.gridSub.z + 24)));
    const geos = []; for (let s = 0; s < ends.length - 1; s++) for (let c = 0; c < 7; c++) { const a = ends[s][c], b = ends[s + 1][c]; const pts = []; for (let u = 0; u <= 1.0001; u += 1 / 20) pts.push(new THREE.Vector3(lerp(a.x, b.x, u), lerp(a.y, b.y, u) - (c === 6 ? 7 : 11) * 4 * u * (1 - u), lerp(a.z, b.z, u))); conductors[c].push(...(s ? pts.slice(1) : pts)); }
    conductors.forEach((pts, c) => { const cv = new THREE.CatmullRomCurve3(pts); geos.push(new THREE.TubeGeometry(cv, pts.length * 2, c === 6 ? .07 : .12, 5, false)); });
    const wires = new THREE.Mesh(mergeGeometries(geos), m.darkSteel); wires.castShadow = false; root.add(towers, ins, wires); W.conductors = conductors.map(p => new Path(p)); }
  /* grid substation + city */
  { const gs = new THREE.Group(); gs.position.copy(L.gridSub); root.add(gs); const gp = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), m.gravel); gp.rotation.x = -Math.PI / 2; gp.position.y = .04; gs.add(gp);
    for (let i = 0; i < 3; i++) { const t = M.makeTrafoExterior(m, .85); t.position.set(-24 + i * 24, 0, -8); gs.add(t); }
    for (let i = 0; i < 4; i++) { const g = M.makeGantry(m, 14, 11); g.position.set(-30 + i * 20, 0, 24); gs.add(g); } W.gridSub = gs;
    const [winT, winL] = windowTexture(); const cityMat = new THREE.MeshStandardMaterial({ map: winT, emissive: 0xffffff, emissiveMap: winL, emissiveIntensity: 0, roughness: .8 }); W.cityMat = cityMat;
    const nb = 700, bd = new THREE.BoxGeometry(1, 1, 1); bd.translate(0, .5, 0); const bl = new THREE.InstancedMesh(bd, cityMat, nb); const c = new THREE.Color();
    for (let i = 0; i < nb; i++) { const x = (R() - .5) * 620, z = L.city.z - 40 - R() * 420, big = R() < .08, w = big ? 24 + R() * 30 : 6 + R() * 12, h = big ? 6 + R() * 8 : 5 + R() * R() * 40; d.rotation.set(0, 0, 0); d.position.set(x, 0, z); d.scale.set(w, h, w * (.7 + R() * .6)); d.updateMatrix(); bl.setMatrixAt(i, d.matrix); c.setHSL(.08 + R() * .05, .1, .55 + R() * .25); bl.setColorAt(i, c); }
    bl.castShadow = bl.receiveShadow = true; bl.frustumCulled = false; root.add(bl); }
  /* moving trucks on the main road */
  W.trucks = []; for (let i = 0; i < 2; i++) { const t = new THREE.Group(); t.add(box(1.9, .9, 4.2, m.white, 0, .8, 0), box(1.8, .8, 1.8, m.white, 0, 1.6, .7), box(1.9, .4, 1.4, m.darkSteel, 0, 1.2, -1.4)); for (const x of [-.9, .9]) for (const z of [-1.4, 1.4]) t.add(cyl(.38, .38, .3, m.rubber, x, .38, z, 12).rotateZ(Math.PI / 2)); root.add(t); W.trucks.push(t); }
  W.updateTrucks = T => { W.trucks.forEach((t, i) => { const u = ((T * .018 * (i ? -1 : 1) + i * .5) % 1 + 1) % 1; t.position.set(i ? -2.2 : 2.2, 0, 215 - u * 470); t.rotation.y = i ? 0 : Math.PI; }); };
  W.journey = buildJourney(root, m);
  return W;
}
