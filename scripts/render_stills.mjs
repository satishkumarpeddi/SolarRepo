// Renders still frames of dist/explainer.html in headless Chrome (software GL) for visual checks.
// usage: node scripts/render_stills.mjs <outdir> <q=540> t1 t2 t3 ...
import puppeteer from 'puppeteer-core'; import fs from 'fs'; import path from 'path';
const [out, q, ...ts] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage(); await p.setViewport({ width: 600, height: 1000 });
p.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log('[console]', m.type(), m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('[pageerror]', e.message));
await p.goto('file://' + path.resolve('dist/explainer.html') + `?q=${q}&t=0&sm=2048`, { waitUntil: 'load' });
await p.waitForFunction('window.__ready||window.__err', { timeout: 600000 }); const err = await p.evaluate('window.__err'); if (err) { console.log(err); process.exit(1); }
for (const t of ts) { const t0 = Date.now(); const d = await p.evaluate(async t => { await window.__still(t); return [window.__png(), window.__info()]; }, +t); fs.writeFileSync(path.join(out, `t${String(t).padStart(6, '0')}.png`), Buffer.from(d[0].split(',')[1], 'base64')); console.log(t, d[1].seg, 'tris', d[1].tris, 'calls', d[1].calls, (Date.now() - t0) + 'ms'); }
await b.close();
