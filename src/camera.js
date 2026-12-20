import * as THREE from 'three';
/** Segments of camera keyframes. A segment = one continuous shot in one mode ('world' | 'stage'); segments are joined by a flash dissolve (no hard cut).
 *  key: {t, p:[x,y,z], l:[x,y,z], f:fov}. Positions use cubic Hermite (Catmull-Rom tangents), zero tangent at the ends of a segment (ease in/out). */
export class CamRig {
  constructor(segs) { this.segs = segs.slice().sort((a, b) => a.keys[0].t - b.keys[0].t); this.cuts = this.segs.slice(1).map(s => ({ t: s.keys[0].t, w: .16, col: [1, .93, .75], k: 2.4, ...(s.cut || {}) })); this._p = new THREE.Vector3(); this._l = new THREE.Vector3(); }
  seg(t) { let s = this.segs[0]; for (const g of this.segs) if (g.keys[0].t <= t) s = g; return s; }
  hermite(k, t, f) {
    const n = k.length; if (t <= k[0].t) return f(k[0]); if (t >= k[n - 1].t) return f(k[n - 1]);
    let i = 0; while (i < n - 2 && k[i + 1].t <= t) i++;
    const a = k[i], b = k[i + 1], dt = b.t - a.t, u = (t - a.t) / dt, u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    const tan = (j, side) => { const p = k[j - 1], q = k[j + 1]; if (!p || !q) return null; return (jj) => (f(q)[jj] - f(p)[jj]) / (q.t - p.t); };
    const ta = tan(i), tb = tan(i + 1), fa = f(a), fb = f(b);
    return fa.map((v, c) => { const m0 = ta ? ta(c) * dt : 0, m1 = tb ? tb(c) * dt : 0; return h00 * v + h10 * m0 + h01 * fb[c] + h11 * m1; });
  }
  /** returns {mode, pos, look, fov} at time t */
  at(t, cam) {
    const s = this.seg(t), k = s.keys;
    const p = this.hermite(k, t, o => o.p), l = this.hermite(k, t, o => o.l), f = this.hermite(k, t, o => [o.f || 40])[0];
    // handheld drift, deterministic
    const d = (s.mode === 'stage' ? .006 : .0012) * Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]);
    p[0] += Math.sin(t * .61) * d; p[1] += Math.sin(t * .83 + 1) * d * .7; p[2] += Math.sin(t * .47 + 2) * d;
    return { mode: s.mode, pos: this._p.set(...p), look: this._l.set(...l), fov: f };
  }
  /** 0..1 veil amount: pulse centred on every cut (width per cut: soft dips use a wide, dim veil instead of a white flash) */
  flash(t) { return this.style(t).amt; }
  /** {amt, col, k} of the strongest cut veil at t */
  style(t) { let best = { amt: 0, col: [1, .93, .75], k: 2.4 }; for (const c of this.cuts) { const a = Math.exp(-Math.pow((t - c.t) / c.w, 2)); if (a > best.amt) best = { amt: a, col: c.col, k: c.k }; } return best; }
}
