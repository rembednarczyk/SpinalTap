import { build } from 'esbuild'; import { fileURLToPath } from 'url'; import path from 'path';
const d = path.dirname(fileURLToPath(import.meta.url));
await build({ entryPoints: [d + '/preview.js'], bundle: true, format: 'iife', outfile: d + '/out/preview.js', logLevel: 'warning' });
