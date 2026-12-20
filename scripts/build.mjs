// Bundles src/main.js + voice mp3 + Telugu font into ONE self-contained dist/explainer.html (works by double-click).
import { build } from 'esbuild';
import fs from 'fs';
const r = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, logLevel: 'error',
  loader: { '.txt': 'text', '.mp3': 'dataurl', '.woff2': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"' },
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('src/template.html', 'utf8').replace('/*__APP__*/', () => js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/explainer.html', html);
console.log('dist/explainer.html', (html.length / 1048576).toFixed(2), 'MB');
