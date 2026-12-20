// JOURNEY SCENERY: the country between the viewer's home city and the solar plant (city, river, farmland, clouds).
// Everything is procedural and deterministic. The plant sits at the origin; the journey lies to the +z side.
import * as THREE from 'three';
import { rng, fbm, sstep, lerp, clamp, makeCanvas } from './util.js';
import { windowTexture } from './textures.js';

export const CITY = { x: 330, z: 1750, rx: 380, rz: 300, y: 0.2 };
const RIVER_PTS = [[1300, 3300], [1150, 2800], [1000, 2300], [930, 1900], [800, 1550], [520, 1250], [100, 1100], [-300, 1050], [-760, 1000], [-1300, 1080], [-2000, 1300], [-2800, 1500]];
export const RIVER_HALF = 33, WATER_DROP = 1.6;

/** natural terrain height (hills grow away from the plant) */
export const baseH = (x, z) => { const d = Math.hypot(x, z), ramp = sstep(1300, 4000, d); return ramp * ramp * 220 * fbm(x / 800 + 3, z / 800 + 7); };

/* ---- river centre line, sampled; bed level only ever goes down-stream ---- */
const curve = new THREE.CatmullRomCurve3(RIVER_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
export const RIVER = curve.getSpacedPoints(220);
{ let m = 1e9; RIVER.forEach(p => { m = Math.min(m, baseH(p.x, p.z)); p.y = m; });
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < RIVER.length - 1; i++) RIVER[i].y = Math.min(baseH(RIVER[i].x, RIVER[i].z), (RIVER[i - 1].y + RIVER[i].y + RIVER[i + 1].y) / 3); }

/** nearest river point: {d: distance in the xz plane, y: bed reference level, i: sample index} */
export function riverAt(x, z) {
  let bd = 1e18, bi = 0;
  for (let i = 0; i < RIVER.length; i++) { const dx = RIVER[i].x - x, dz = RIVER[i].z - z, q = dx * dx + dz * dz; if (q < bd) { bd = q; bi = i; } }
  return { d: Math.sqrt(bd), y: RIVER[bi].y, i: bi };
}

/** terrain height with the city flattened and the river channel carved, plus an optional ground tint */
export function shapeTerrain(x, z, y0) {
  let y = y0; const cd = Math.hypot((x - CITY.x) / CITY.rx, (z - CITY.z) / CITY.rz);
  y = lerp(CITY.y, y, sstep(1.0, 1.7, cd));
  const r = riverAt(x, z);
  if (r.d < 34) y = r.y - WATER_DROP - 3.2 * (1 - sstep(6, 26, r.d));
  else if (r.d < 125) y = lerp(r.y - WATER_DROP, y, sstep(34, 125, r.d));
  /* tint */
  let tint = null; const d = Math.hypot(x, z);
  const farm = sstep(650, 1150, z) * (1 - sstep(3300, 4200, z)) * sstep(600, 1000, d) * (1 - sstep(2900, 3300, Math.abs(x))) * sstep(1.2, 1.5, cd) * sstep(38, 70, r.d);
  if (farm > .01) {
    const ca = Math.cos(.4), sa = Math.sin(.4), u = (x * ca + z * sa) / 210, v = (-x * sa + z * ca) / 150, iu = Math.floor(u), iv = Math.floor(v);
    const h = fbm(iu * 7.1 + 3.3, iv * 5.7 + 1.9, 2) * 1.9 % 1, pal = [[.36, .62, .2], [.78, .68, .28], [.52, .4, .26], [.24, .5, .22], [.66, .76, .3], [.84, .78, .45]], c = pal[Math.floor(h * pal.length) % pal.length];
    const fu = u - iu, fv = v - iv, edge = Math.min(fu, 1 - fu, fv, 1 - fv), line = 1 - .3 * (1 - sstep(.0, .05, edge));
    tint = [c[0] * 1.35 * line, c[1] * 1.35 * line, c[2] * 1.35 * line, farm];
  }
  if (cd < 1.25) { const a = 1 - sstep(.9, 1.25, cd); tint = [.62, .62, .64, Math.max(a, tint ? tint[3] * (1 - a) : 0), 0]; }
  if (r.d < 90) { const sand = 1 - sstep(34, 52, r.d), green = sstep(40, 60, r.d) * (1 - sstep(60, 90, r.d)); if (sand > .02) tint = [.95, .85, .6, sand]; else if (green > .02 && !(tint && tint[4] === 0)) tint = [.36, .58, .24, green * .8]; }
  return { y, tint };
}

/* ---- textures ---- */
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }
function rippleTexture() {
  const c = makeCanvas(256, 256), g = c.getContext('2d'), R = rng(5); g.fillStyle = '#6a9db8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 380; i++) { const x = R() * 256, y = R() * 256, w = 14 + R() * 40; g.fillStyle = R() > .5 ? 'rgba(255,255,255,.12)' : 'rgba(10,40,70,.14)'; g.fillRect(x, y, w, 1.6); g.fillRect(x - 256, y, w, 1.6); }
  return tex(c, true);
}
function cloudTexture() {
  const c = makeCanvas(256, 256), g = c.getContext('2d'), R = rng(21);
  for (let i = 0; i < 34; i++) { const x = 128 + (R() - .5) * 120, y = 128 + (R() - .5) * 70, r = 30 + R() * 46; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.6, 'rgba(250,252,255,.22)'); gr.addColorStop(1, 'rgba(250,252,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  return tex(c);
}

export function buildJourney(root, m) {
  const J = new THREE.Group(), R = rng(311), d = new THREE.Object3D(), col = new THREE.Color(); root.add(J);
  /* ---------- the city (grid of blocks, tall towers in the core) ---------- */
  { const [winT] = windowTexture(); const mat = new THREE.MeshStandardMaterial({ map: winT, roughness: .75, metalness: .05 });
    const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, .5, 0); const cells = [];
    for (let gx = -CITY.rx * 1.05; gx <= CITY.rx * 1.05; gx += 38) for (let gz = -CITY.rz * 1.05; gz <= CITY.rz * 1.05; gz += 38) {
      const e = Math.hypot(gx / CITY.rx, gz / CITY.rz); if (e > 1.02) continue; const x = CITY.x + gx, z = CITY.z + gz; if (riverAt(x, z).d < 80 || R() < .1) continue; cells.push([x, z, 1 - e]); }
    const mesh = new THREE.InstancedMesh(bg, mat, cells.length * 4); let k = 0;
    for (const [cx, cz, core] of cells) { const tower = core > .55 && R() < .22, hb = 7 + core * core * 60 * R() + (tower ? 70 + R() * 90 : 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = 11 + R() * 5, dp = 11 + R() * 5, h = hb * (tower ? (sx === 1 && sz === 1 ? 1 : .35) : .55 + R() * .6) + 3;
        d.rotation.set(0, 0, 0); d.position.set(cx + sx * 8.4, CITY.y, cz + sz * 8.4); d.scale.set(w, h, dp); d.updateMatrix(); mesh.setMatrixAt(k, d.matrix); col.setHSL(.07 + R() * .1, .06 + R() * .14, .6 + R() * .3); mesh.setColorAt(k, col); k++; } }
    mesh.count = k; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; J.add(mesh); J.userData.buildings = k; }
  /* ---------- the river ---------- */
  const rippleMap = rippleTexture();
  { const n = RIVER.length, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = []; let s = 0;
    for (let i = 0; i < n; i++) { const a = RIVER[Math.max(0, i - 1)], b = RIVER[Math.min(n - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, L = Math.hypot(tx, tz) || 1, nx = -tz / L, nz = tx / L, p = RIVER[i];
      if (i) s += Math.hypot(p.x - RIVER[i - 1].x, p.z - RIVER[i - 1].z); const y = p.y - WATER_DROP + .15;
      pos.set([p.x + nx * RIVER_HALF, y, p.z + nz * RIVER_HALF, p.x - nx * RIVER_HALF, y, p.z - nz * RIVER_HALF], i * 6); uv.set([0, s / 90, 1, s / 90], i * 4);
      if (i < n - 1) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    for (let i = 0; i < g.attributes.normal.count; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
    const water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4d8fb0, map: rippleMap, roughness: .06, metalness: .15, envMapIntensity: 1.8 })); water.receiveShadow = true; water.frustumCulled = false; J.add(water); J.userData.water = water;
    /* two bridges */
    for (const zt of [1900, 1250]) { let bi = 0, bd = 1e9; RIVER.forEach((p, i) => { const q = Math.abs(p.z - zt); if (q < bd) { bd = q; bi = i; } }); const p = RIVER[bi], a = RIVER[bi - 1], b = RIVER[bi + 1], ang = Math.atan2(b.x - a.x, b.z - a.z);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 1.3, RIVER_HALF * 2 + 70), m.concrete); deck.position.set(p.x, p.y + 3.4, p.z); deck.rotation.y = ang + Math.PI / 2; deck.castShadow = deck.receiveShadow = true; J.add(deck);
      for (const o of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.1, RIVER_HALF * 2 + 70), m.galv); rail.position.set(p.x, p.y + 4.4, p.z); rail.rotation.y = deck.rotation.y; rail.translateX(o * 5.3); J.add(rail); }
      for (const o of [-14, 0, 14]) { const pier = new THREE.Mesh(new THREE.BoxGeometry(3, 8, 3), m.concrete); pier.position.set(p.x, p.y - .6, p.z); pier.rotation.y = deck.rotation.y; pier.translateZ(o * 2.2); J.add(pier); } } }
  /* ---------- trees along the banks ---------- */
  { const n = 420, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2, .35, 3, 6), m.wood, n), can = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x3f6a2a, roughness: .9 }), n); let k = 0;
    while (k < n) { const p = RIVER[Math.floor(R() * RIVER.length)], side = R() < .5 ? -1 : 1, off = 46 + R() * 110, x = p.x + side * off * .8 + (R() - .5) * 60, z = p.z + side * off * .6 + (R() - .5) * 60; const rv = riverAt(x, z); if (rv.d < 44) continue; if (Math.hypot((x - CITY.x) / CITY.rx, (z - CITY.z) / CITY.rz) < 1.05) continue;
      const y = shapeTerrain(x, z, baseH(x, z)).y, s = 2.2 + R() * 3; d.rotation.set(0, R() * 6, 0); d.position.set(x, y + 1.5 * s * .5, z); d.scale.setScalar(s * .5); d.updateMatrix(); trunk.setMatrixAt(k, d.matrix);
      d.position.set(x, y + 3.2 * s * .5 + 1, z); d.scale.set(s * 1.6, s, s * 1.6); d.updateMatrix(); can.setMatrixAt(k, d.matrix); col.setHSL(.22 + R() * .08, .45, .2 + R() * .12); can.setColorAt(k, col); k++; }
    trunk.castShadow = can.castShadow = true; trunk.frustumCulled = can.frustumCulled = false; J.add(trunk, can); }
  /* ---------- clouds the camera starts in and descends through ---------- */
  const clouds = new THREE.Group(); { const ct = cloudTexture();
    for (let c = 0; c < 46; c++) { const cx = -500 + R() * 2400, cz = 2300 + R() * 1700, cy = 420 + R() * 330; for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, color: 0xffffff, transparent: true, opacity: .55 + R() * .35, depthWrite: false })); sp.position.set(cx + (R() - .5) * 420, cy + (R() - .5) * 70, cz + (R() - .5) * 420); const sc = 300 + R() * 560; sp.scale.set(sc, sc * .55, 1); clouds.add(sp); } } }
  J.add(clouds);
  /** deterministic animation: water drifts down-stream, clouds drift sideways */
  return { group: J, update(t) { rippleMap.offset.y = -t * .035; clouds.position.x = t * 3; }, riverAt };
}
