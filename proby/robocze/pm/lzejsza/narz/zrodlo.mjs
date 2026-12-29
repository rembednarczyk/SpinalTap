// zrodlo.mjs: tekst shadera z TS (katalog engine/src) → { LINE_ART_FRAGMENT, ... }
import { pathToFileURL } from 'node:url'; import { writeFileSync, mkdtempSync, readdirSync } from 'node:fs'; import { join } from 'node:path';
const R = '/home/user/SpinalTap/.claude/worktrees/lzejsza/node_modules/.pnpm/rolldown@1.2.15/node_modules/rolldown/dist/index.mjs';
const { rolldown } = await import(R);
export async function zrodlo(src, plik, nazwy) {
  const stub = 'export class Vector3{constructor(){} normalize(){return this} static Zero(){return new Vector3()}}; export class Color3{}; export class Matrix{};';
  const b = await rolldown({ input: 'wej', shimMissingExports: true, logLevel: 'silent', plugins: [{ name: 'x', resolveId(id, from) { if (id === 'wej') return id; if (/\/babylon$/.test(id)) return 'stub'; if (/^@babylonjs/.test(id)) return 'stub'; }, load(id) { if (id === 'wej') return `export { ${nazwy.join(', ')} } from ${JSON.stringify(join(src, plik))}`; if (id === 'stub') return stub; } }] });
  const { output } = await b.generate({ format: 'esm' });
  const f = join(mkdtempSync('/dev/shm/zr-'), 'a.mjs'); writeFileSync(f, output[0].code);
  return import(pathToFileURL(f).href);
}
if (process.argv[2]) { const m = await zrodlo(process.argv[2], 'npr/line-art.ts', ['LINE_ART_FRAGMENT']); console.log(m.LINE_ART_FRAGMENT.length); }
