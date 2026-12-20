import * as THREE from 'three';
import { makeCanvas, rng, fbm, vnoise } from './util.js';
const mk = (c, { rep, srgb = true, aniso = 8 } = {}) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t;
};
function drawModule(g, x, y, w, h, R) {
  // aluminium frame
  g.fillStyle = '#c4cad2'; g.fillRect(x, y, w, h);
  g.fillStyle = '#e9edf1'; g.fillRect(x + 2, y + 2, w - 4, h - 4);       // white backsheet showing at edges
  const m = Math.max(4, w * .045);
  const ix = x + m, iy = y + m, iw = w - 2 * m, ih = h - 2 * m;
  g.fillStyle = '#141a2c'; g.fillRect(ix, iy, iw, ih);
  const portrait = h >= w, cx = portrait ? 6 : 10, cy = portrait ? 10 : 6;
  const cw = iw / cx, ch = ih / cy, gap = Math.max(1, cw * .06);
  for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const px = ix + i * cw + gap, py = iy + j * ch + gap, pw = cw - 2 * gap, ph = ch - 2 * gap;
    const k = R(); const gr = g.createLinearGradient(px, py, px + pw, py + ph);
    gr.addColorStop(0, `rgb(${10 + k * 8},${24 + k * 14},${72 + k * 30})`); gr.addColorStop(1, `rgb(${16 + k * 8},${34 + k * 14},${100 + k * 34})`);
    g.fillStyle = gr; g.fillRect(px, py, pw, ph);
    g.fillStyle = 'rgba(176,190,222,.55)';                                    // busbars
    for (let b = 1; b <= 3; b++) { const bx = px + (pw * b) / 4; g.fillRect(portrait ? bx : px, portrait ? py : py + (ph * b) / 4, portrait ? Math.max(.6, pw * .018) : pw, portrait ? ph : Math.max(.6, ph * .018)); }
  }
}
/** table texture. long: number of modules along the long axis. kind 'fixed' = 2 portrait modules high; 'track' = 1 portrait module wide (long axis = v). */
export function tableTexture(kind, nLong = 12) {
  const R = rng(11);
  let c, g;
  if (kind === 'fixed') { const mw = 128, mh = 256; c = makeCanvas(mw * nLong, mh * 2); g = c.getContext('2d'); for (let r = 0; r < 2; r++) for (let i = 0; i < nLong; i++) drawModule(g, i * mw, r * mh, mw, mh, R); }
  else { const mw = 256, mh = 128; c = makeCanvas(mw, mh * nLong); g = c.getContext('2d'); for (let i = 0; i < nLong; i++) drawModule(g, 0, i * mh, mw, mh, R); }
  return mk(c, { aniso: 16 });
}
export function groundTexture() {
  const S = 512, c = makeCanvas(S, S), g = c.getContext('2d'), R = rng(5);
  g.fillStyle = '#9a6b4a'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const x = R() * S, y = R() * S, k = R(); const n = fbm(x / 60, y / 60);
    g.fillStyle = `rgba(${130 + n * 70 | 0},${92 + n * 50 | 0},${60 + n * 36 | 0},${.25 + k * .3})`; g.fillRect(x, y, 2 + R() * 5, 2 + R() * 4); }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${90 + R() * 50 | 0},${110 + R() * 40 | 0},${50 + R() * 20 | 0},${.18 + R() * .25})`; g.fillRect(R() * S, R() * S, 1 + R() * 3, 1 + R() * 3); }
  return mk(c, { rep: [900, 900], aniso: 8 });
}
export function roadTexture() {
  const S = 256, c = makeCanvas(S, S), g = c.getContext('2d'), R = rng(9);
  g.fillStyle = '#8a6a4f'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${90 + R() * 70 | 0},${70 + R() * 50 | 0},${50 + R() * 40 | 0},.35)`; g.fillRect(R() * S, R() * S, 1 + R() * 3, 1 + R() * 2); }
  g.fillStyle = 'rgba(70,52,38,.28)'; g.fillRect(S * .28, 0, S * .1, S); g.fillRect(S * .62, 0, S * .1, S);
  return mk(c, { aniso: 8 });
}
export function gravelTexture() {
  const S = 256, c = makeCanvas(S, S), g = c.getContext('2d'), R = rng(21);
  g.fillStyle = '#8f8d88'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 6000; i++) { const k = 90 + R() * 110 | 0; g.fillStyle = `rgb(${k},${k - 3},${k - 8})`; g.fillRect(R() * S, R() * S, 1 + R() * 2.5, 1 + R() * 2.5); }
  return mk(c, { rep: [40, 40] });
}
export function concreteTexture() {
  const S = 256, c = makeCanvas(S, S), g = c.getContext('2d'), R = rng(3);
  g.fillStyle = '#b4b2ad'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 3000; i++) { const k = 150 + R() * 60 | 0; g.fillStyle = `rgba(${k},${k},${k - 4},.5)`; g.fillRect(R() * S, R() * S, 1 + R() * 3, 1 + R() * 3); }
  return mk(c, { rep: [4, 4] });
}
export function dotTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = makeCanvas(64, 64), g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(.35, inner.replace(/[\d.]+\)$/, '.55)')); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return mk(c, { aniso: 1 });
}
export function windowTexture() {
  const c = makeCanvas(128, 256), g = c.getContext('2d'), R = rng(8); g.fillStyle = '#6d7480'; g.fillRect(0, 0, 128, 256);
  const lit = makeCanvas(128, 256), l = lit.getContext('2d'); l.fillStyle = '#000'; l.fillRect(0, 0, 128, 256);
  for (let y = 6; y < 250; y += 12) for (let x = 6; x < 122; x += 12) { const on = R() > .35; g.fillStyle = on ? '#2a3140' : '#3c4452'; g.fillRect(x, y, 7, 7); if (on) { l.fillStyle = R() > .5 ? '#ffd58a' : '#fff2cf'; l.fillRect(x, y, 7, 7); } }
  return [mk(c), mk(lit)];
}
export function pcbTexture() {
  const c = makeCanvas(256, 256), g = c.getContext('2d'), R = rng(14); g.fillStyle = '#0d5a34'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(220,200,120,.55)'; g.lineWidth = 1.2;
  for (let i = 0; i < 70; i++) { let x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (R() > .5) x += (R() - .5) * 90; else y += (R() - .5) * 90; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = 'rgba(220,200,120,.7)'; for (let i = 0; i < 90; i++) g.fillRect(R() * 256, R() * 256, 3, 3);
  return mk(c);
}
export function labelTexture(text, w = 512, h = 128, color = '#fff', bg = 'rgba(10,16,28,.8)') {
  const c = makeCanvas(w, h), g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, 20) : g.rect(0, 0, w, h); g.fill();
  g.fillStyle = color; g.font = '600 56px NSLa, NSTe, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3); return mk(c, { aniso: 4 });
}
