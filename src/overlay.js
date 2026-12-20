// 2D overlay drawn on its own canvas above WebGL (so Record / PNG export include it). NO captions: only pills, leader labels, scope widget, end card.
import { clamp, sstep, easeOut, easeIO } from './util.js';
export const FONT = '"NotoTe","Noto Sans Telugu",system-ui,sans-serif';
const ST = { g: '#35e08a', r: '#ff4f5e', o: '#ffb020' };
export function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fit(c, text, px, maxW, weight = 600) { let s = px; c.font = `${weight} ${s}px ${FONT}`; const w = c.measureText(text).width; if (w > maxW) { s = px * maxW / w; c.font = `${weight} ${s}px ${FONT}`; } return s; }
/** tag pill: dark capsule + status dot. cx,cy = centre; a = alpha */
export function pill(c, s, text, cx, cy, st = 'g', a = 1, big = false) {
  const px = (big ? 46 : 34) * s; c.save(); c.globalAlpha = a; fit(c, text, px, 940 * s * .9);
  const w = c.measureText(text).width + px * 1.9, h = px * 1.8; let x = cx - w / 2; x = clamp(x, 14 * s, c._W - w - 14 * s);
  rr(c, x, cy - h / 2, w, h, h / 2); c.fillStyle = 'rgba(8,14,24,.82)'; c.fill(); c.lineWidth = 2 * s; c.strokeStyle = 'rgba(255,255,255,.18)'; c.stroke();
  c.beginPath(); c.arc(x + px * .85, cy, px * .26, 0, 7); c.fillStyle = ST[st]; c.shadowColor = ST[st]; c.shadowBlur = 14 * s; c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(text, x + px * 1.35, cy + px * .04); c.restore();
}
/** English technical label with a leader line to a point */
export function leader(c, s, text, ax, ay, tx, ty, a = 1, col = '#ffd45e') {
  c.save(); c.globalAlpha = a; const px = 30 * s; fit(c, text, px, 560 * s);
  const w = c.measureText(text).width + px * 1.1, h = px * 1.7; tx = clamp(tx, w / 2 + 12 * s, c._W - w / 2 - 12 * s); ty = clamp(ty, h, c._H - h * 3);
  c.strokeStyle = col; c.lineWidth = 2.4 * s; c.beginPath(); c.moveTo(ax, ay); c.lineTo(tx, ty); c.stroke();
  c.beginPath(); c.arc(ax, ay, 6 * s, 0, 7); c.fillStyle = col; c.fill();
  rr(c, tx - w / 2, ty - h / 2, w, h, 8 * s); c.fillStyle = 'rgba(8,14,24,.86)'; c.fill(); c.strokeStyle = col; c.lineWidth = 2 * s; c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, tx, ty + px * .04); c.restore();
}
const DCc = '#ffb020', ACc = '#18e0ff', HVc = '#b06bff';
/** waveform "scope": kind = dc | ac | conv | pv | xf */
export function scope(c, s, kind, T, o = {}) {
  const W = c._W, w = 600 * s, h = 250 * s, x = (W - w) / 2, y = o.y ?? 330 * s, a = o.a ?? 1; if (a < .01) return;
  c.save(); c.globalAlpha = a; rr(c, x, y, w, h, 20 * s); c.fillStyle = 'rgba(6,12,20,.78)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2 * s; c.stroke();
  c.beginPath(); c.rect(x + 8 * s, y + 8 * s, w - 16 * s, h - 16 * s); c.clip();
  c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1 * s; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x, y + h * i / 6); c.lineTo(x + w, y + h * i / 6); c.stroke(); } for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(x + w * i / 8, y); c.lineTo(x + w * i / 8, y + h); c.stroke(); }
  const mid = y + h * .55, amp = h * .3, tx = u => x + 24 * s + u * (w - 48 * s);
  const line = (col, fn, lw = 5) => { c.strokeStyle = col; c.lineWidth = lw * s; c.shadowColor = col; c.shadowBlur = 16 * s; c.beginPath(); for (let i = 0; i <= 160; i++) { const u = i / 160, v = fn(u); i ? c.lineTo(tx(u), v) : c.moveTo(tx(u), v); } c.stroke(); c.shadowBlur = 0; };
  let label = '', col = DCc; const ph = T * 1.2;
  if (kind === 'dc') { line(DCc, u => mid - amp * .8); label = 'DC · constant direction'; }
  else if (kind === 'ac') { line(ACc, u => mid - amp * Math.sin((u * 2.2 - ph) * 6.283)); label = 'AC · alternating'; col = ACc; }
  else if (kind === 'conv') { const m = clamp(o.k ?? 0, 0, 1); // DC level -> switching pulses -> filtered sine
    line(DCc, u => mid - amp * .8 * (1 - m) - (m > 0 ? 0 : 0), 3 + 0);
    if (m > 0) { c.globalAlpha = a * clamp(m * 2, 0, 1); line('rgba(255,224,122,.9)', u => { const sw = Math.sign(Math.sin((u * 2.2 - ph) * 6.283)) * (((u * 90 + T * 6) % 1) < clamp(.15 + .85 * Math.abs(Math.sin((u * 2.2 - ph) * 6.283)), 0, 1) ? 1 : 0); return mid - amp * sw * .9; }, 2.5); c.globalAlpha = a; }
    if (m > .55) { c.globalAlpha = a * sstep(.55, 1, m); line(ACc, u => mid - amp * Math.sin((u * 2.2 - ph) * 6.283), 5); c.globalAlpha = a; } label = m < .3 ? 'DC in' : m < .75 ? 'Switching (PWM)' : 'AC out (filtered)'; col = m < .3 ? DCc : ACc; }
  else if (kind === 'pv') { const irr = o.irr ?? 1, pk = .62; // power-voltage curve of a PV string; MPPT dot climbs to the peak
    const P = v => irr * (Math.sin(Math.PI * Math.pow(clamp(v / 1, 0, 1), .62 + .0)) * (1 - Math.pow(v, 6)) * 1.0);
    const ymap = p => y + h * .88 - p * h * .72; c.strokeStyle = '#ffb020'; c.lineWidth = 5 * s; c.shadowColor = '#ffb020'; c.shadowBlur = 14 * s; c.beginPath(); for (let i = 0; i <= 120; i++) { const v = i / 120 * .98; const p = P(v); i ? c.lineTo(tx(v), ymap(p)) : c.moveTo(tx(v), ymap(p)); } c.stroke(); c.shadowBlur = 0;
    let best = 0, bv = .5; for (let i = 0; i <= 200; i++) { const v = i / 200 * .98, p = P(v); if (p > best) { best = p; bv = v; } }
    const dv = clamp(o.v ?? bv, 0, .98); const dx = tx(dv), dy = ymap(P(dv)); c.setLineDash([6 * s, 6 * s]); c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(tx(bv), ymap(best)); c.lineTo(tx(bv), y + h * .88); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(dx, dy, 13 * s, 0, 7); c.fillStyle = '#35e08a'; c.shadowColor = '#35e08a'; c.shadowBlur = 24 * s; c.fill(); c.shadowBlur = 0; label = 'MPPT · Power vs Voltage'; col = '#35e08a'; }
  else if (kind === 'xf') { const k = clamp(o.k ?? 1, 0, 1); line(ACc, u => mid - amp * .32 * Math.sin((u * 2.2 - ph) * 6.283), 4); line(HVc, u => mid - amp * (.32 + .68 * k) * Math.sin((u * 2.2 - ph) * 6.283), 5); label = 'Voltage: low (cyan) → high (violet)'.replace('→', '>'); col = HVc; }
  c.restore(); c.save(); c.globalAlpha = a; c.font = `600 ${27 * s}px ${FONT}`; c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(label, x + 26 * s, y + 30 * s); c.restore();
}
function bell(c, x, y, sz, swing, ring) { c.save(); c.translate(x, y - sz * .5); c.rotate(swing); c.translate(0, sz * .5); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-sz * .42, sz * .3); c.quadraticCurveTo(-sz * .42, -sz * .05, -sz * .3, -sz * .25); c.quadraticCurveTo(-sz * .1, -sz * .5, 0, -sz * .5); c.quadraticCurveTo(sz * .1, -sz * .5, sz * .3, -sz * .25); c.quadraticCurveTo(sz * .42, -sz * .05, sz * .42, sz * .3); c.closePath(); c.fill(); rr(c, -sz * .5, sz * .26, sz, sz * .1, sz * .05); c.fill(); c.beginPath(); c.arc(0, sz * .46, sz * .1, 0, 7); c.fill(); c.restore();
  if (ring > 0) { c.save(); c.strokeStyle = `rgba(255,255,255,${.6 * ring})`; c.lineWidth = sz * .06; for (const k of [1, 2]) { c.beginPath(); c.arc(x, y, sz * (.55 + k * .16 * (1 + (1 - ring))), -2.5, -.6); c.stroke(); c.beginPath(); c.arc(x, y, sz * (.55 + k * .16 * (1 + (1 - ring))), Math.PI + .6, Math.PI + 2.5); c.stroke(); } c.restore(); } }
function thumb(c, x, y, sz, col) { c.save(); c.translate(x, y); c.fillStyle = col; rr(c, -sz * .55, -sz * .08, sz * .26, sz * .55, sz * .05); c.fill(); c.beginPath(); c.moveTo(-sz * .22, -sz * .02); c.quadraticCurveTo(-sz * .05, -sz * .25, sz * .02, -sz * .5); c.quadraticCurveTo(sz * .2, -sz * .56, sz * .18, -sz * .25); c.lineTo(sz * .1, -sz * .06); c.lineTo(sz * .48, -sz * .06); c.quadraticCurveTo(sz * .6, -sz * .06, sz * .56, sz * .1); c.lineTo(sz * .48, sz * .4); c.quadraticCurveTo(sz * .44, sz * .5, sz * .34, sz * .5); c.lineTo(-sz * .22, sz * .5); c.closePath(); c.fill(); c.restore(); }
/** end card: u = time since the card started; tLike / tSub = seconds (rel.) when "Like" and "Subscribe" are spoken */
export function endCard(c, s, u, tLike, tSub) {
  const W = c._W, H = c._H, a = sstep(0, .9, u); if (a <= 0) return; c.save();
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(4,8,16,${.25 * a})`); g.addColorStop(.45, `rgba(4,8,16,${.72 * a})`); g.addColorStop(1, `rgba(4,8,16,${.9 * a})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = `600 ${58 * s}px ${FONT}`; c.fillText('ఇలాంటి ఆసక్తికరమైన విషయాలు', W / 2, H * .36); c.fillText('మరిన్ని తెలుసుకోవాలంటే!', W / 2, H * .36 + 84 * s);
  const lk = easeOut((u - tLike) / .5), lkOn = u >= tLike; const pop = lkOn ? 1 + .25 * Math.sin(clamp((u - tLike) / .6, 0, 1) * Math.PI) : 1;
  const by = H * .56; rr(c, W / 2 - 250 * s, by - 62 * s, 500 * s, 124 * s, 62 * s); c.fillStyle = lkOn ? '#2563eb' : 'rgba(255,255,255,.14)'; c.fill(); thumb(c, W / 2 - 150 * s, by, 78 * s * pop, '#fff'); c.fillStyle = '#fff'; c.font = `700 ${54 * s}px ${FONT}`; c.textAlign = 'left'; c.fillText(lkOn ? 'Liked' : 'Like', W / 2 - 78 * s, by + 2 * s); c.textAlign = 'center';
  const sy = H * .70, sw = 760 * s, sh = 150 * s, click = u >= tSub + .55, bx = W / 2 - sw / 2;
  const sp = clamp((u - tSub) / .35, 0, 1); const sc = 1 + .06 * Math.sin(sp * Math.PI);
  c.save(); c.translate(W / 2, sy); c.scale(sc, sc); c.translate(-W / 2, -sy); rr(c, bx, sy - sh / 2, sw, sh, sh / 2); c.fillStyle = click ? 'rgba(120,124,132,.95)' : '#ff1f2f'; c.shadowColor = click ? 'transparent' : '#ff1f2f'; c.shadowBlur = 30 * s; c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#fff'; c.font = `800 ${64 * s}px ${FONT}`; c.textAlign = 'left'; c.fillText(click ? 'SUBSCRIBED' : 'SUBSCRIBE', bx + 90 * s, sy + 3 * s); c.restore();
  const ringT = clamp((u - tSub - .6) / 2.4, 0, 1), swing = u > tSub + .6 ? Math.sin((u - tSub - .6) * 14) * .45 * (1 - ringT) : 0; bell(c, bx + sw - 100 * s, sy - 2 * s, 90 * s, swing, u > tSub + .6 ? 1 - ringT : 0);
  if (u > tSub - .9 && !click) { const q = easeIO(clamp((u - (tSub - .9)) / 1.3, 0, 1)); const cx = W * .82 + (bx + 480 * s - W * .82) * q, cy = H * .84 + (sy + 20 * s - H * .84) * q; c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy + 62 * s); c.lineTo(cx + 16 * s, cy + 47 * s); c.lineTo(cx + 36 * s, cy + 82 * s); c.lineTo(cx + 48 * s, cy + 76 * s); c.lineTo(cx + 29 * s, cy + 42 * s); c.lineTo(cx + 50 * s, cy + 38 * s); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}
