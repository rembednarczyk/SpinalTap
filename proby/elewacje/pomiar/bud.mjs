// Pakuje kit z wizji z licznikiem trójkątów na element (bez zmian w źródłach wizji).
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { build } = createRequire('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/package.json')('esbuild');
const we = process.argv[2], wy = process.argv[3];
await build({ entryPoints: [we], outfile: wy, bundle: true, format: 'esm', platform: 'node', loader: { '.json': 'json' }, nodePaths: ['/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/node_modules'], logLevel: 'warning', alias: { kit: '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/src/kit', pm: '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/src/variants/pelna-moc' }, plugins: [{ name: 'licz', setup(b) {
  b.onLoad({ filter: /kit\/(detal|fasady|dachy)\.js$/ }, (a) => ({ contents: readFileSync(a.path, 'utf8').replace(/^(export )?function (\w+)\(/gm, '$1function $2(...a){return globalThis.__W("$2",()=>__$2(...a));}\nfunction __$2('), resolveDir: a.path.replace(/\/[^/]*$/, '') }));
  b.onLoad({ filter: /kit\/geo\.js$/ }, (a) => ({ contents: readFileSync(a.path, 'utf8').replace('b.idx[b.m++] = k; }', 'b.idx[b.m++] = k; (b.cat ??= []).push(globalThis.__K(this.d)); }').replace('g.computeBoundingSphere();', 'g.cat = b.cat; g.computeBoundingSphere();'), resolveDir: a.path.replace(/\/[^/]*$/, '') }));
} }] });
