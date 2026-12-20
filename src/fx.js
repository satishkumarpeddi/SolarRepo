import * as THREE from 'three';
import { dotTexture } from './textures.js';
import { clamp } from './util.js';
const _dot = dotTexture();
export const DC_COL = 0xffb020, AC_COL = 0x18e0ff, HV_COL = 0xb06bff, E_COL = 0x4aa3ff, H_COL = 0xff4f5e;
/** a polyline with arc-length lookup */
export class Path {
  constructor(pts, smooth = 0) {
    this.p = pts.map(p => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)));
    if (smooth) { const c = new THREE.CatmullRomCurve3(this.p, false, 'centripetal'); this.p = c.getSpacedPoints(smooth); }
    this.cum = [0]; for (let i = 1; i < this.p.length; i++) this.cum.push(this.cum[i - 1] + this.p[i].distanceTo(this.p[i - 1]));
    this.len = this.cum[this.cum.length - 1];
  }
  at(s, out = new THREE.Vector3()) {
    s = clamp(s, 0, this.len); let lo = 0, hi = this.cum.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (this.cum[mid] <= s) lo = mid; else hi = mid; }
    const seg = this.cum[hi] - this.cum[lo] || 1, k = (s - this.cum[lo]) / seg;
    return out.copy(this.p[lo]).lerp(this.p[hi], k);
  }
  tube(radius, mat, seg = 64) { const c = new THREE.CatmullRomCurve3(this.p, false, 'centripetal'); return new THREE.Mesh(new THREE.TubeGeometry(c, seg, radius, 6, false), mat); }
}
/** glowing dots moving along paths. mode 'dc' = steady travel one way; 'ac' = dots oscillate back and forth (alternating current). */
export class Flow {
  constructor({ paths, count = 30, color = DC_COL, size = .5, mode = 'dc', speed = 6, amp = 1.2, freq = 2, seed = 0, wl = 1.6 }) {
    this.wl = wl; this.paths = paths; this.count = count; this.mode = mode; this.speed = speed; this.amp = amp; this.freq = freq; this.seed = seed;
    const n = count * paths.length; this.pos = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.mat = new THREE.PointsMaterial({ size, color, map: _dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.visible = false; this._v = new THREE.Vector3();
  }
  /** a: opacity 0..1, head: fraction of path energised 0..1 */
  update(T, a = 1, head = 1) {
    this.obj.visible = a > .01; if (!this.obj.visible) return; this.mat.opacity = a;
    let k = 0;
    for (const P of this.paths) for (let i = 0; i < this.count; i++) {
      const base = (i + ((this.seed * 7.31) % 1)) / this.count; let s;
      if (this.mode === 'dc' || this.mode === 'wave') { const u = (base + T * this.speed / P.len) % 1; s = u * P.len * head; }
      else { s = (base * P.len + Math.sin(T * Math.PI * 2 * this.freq + i * .35) * this.amp); s = clamp(s, 0, P.len * head); }
      P.at(s, this._v); if (this.mode === 'wave') this._v.y += Math.sin(s * this.wl - T * this.freq * 6.283) * this.amp;
      this.pos[k++] = this._v.x; this.pos[k++] = this._v.y; this.pos[k++] = this._v.z;
    }
    this.obj.geometry.attributes.position.needsUpdate = true;
  }
}
/** instanced spheres driven by a callback (electrons, holes, atoms) */
export class Swarm {
  constructor(n, geo, mat) { this.n = n; this.mesh = new THREE.InstancedMesh(geo, mat, n); this.mesh.frustumCulled = false; this.d = new THREE.Object3D(); this.mesh.count = n; }
  set(i, x, y, z, s) { const d = this.d; if (s <= 0.001) d.scale.setScalar(0.0001); else d.scale.setScalar(s); d.position.set(x, y, z); d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix); }
  done() { this.mesh.instanceMatrix.needsUpdate = true; }
}
export function sprite(tex, color, size, op = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex || _dot, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(size); return s;
}
export { _dot as dotTex };
