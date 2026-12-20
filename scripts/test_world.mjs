import { build } from 'esbuild';
await build({ entryPoints: ['scripts/test_entry.js'], bundle: true, platform: 'node', format: 'esm', outfile: '/tmp/test_bundle.mjs', loader: { '.txt': 'text', '.mp3': 'dataurl', '.woff2': 'dataurl' }, logLevel: 'error' });
await import('/tmp/test_bundle.mjs');
