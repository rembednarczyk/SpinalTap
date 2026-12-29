import { readFileSync } from 'node:fs'; import { join } from 'node:path'; import { zrodlo } from './zrodla.mjs';
const [dist, plik] = process.argv.slice(2); const B = JSON.parse(readFileSync(plik)), m = new Map(); let suma = 0;
for (const [n, st] of B) { suma += n; const r = st.split('\n').slice(1).filter((l) => /assets\//.test(l)).map((l) => { const q = /(?:at (.*?) \()?(http[^)]*?):(\d+):(\d+)\)?$/.exec(l); return q ? `${(q[1] ?? '').replace(/^(Object|async|new)\s*/, '')} ${zrodlo(dist, q[2], q[3] - 1, q[4] - 1).replace(/.*nm\//, 'nm/')}` : l; });
  const k = r.slice(0, 5).join(' < '); const e = m.get(k) ?? [0, 0]; e[0] += n; e[1]++; m.set(k, e); }
console.log(`razem ${(suma / 1048576).toFixed(0)} MB w ${B.length}`); for (const [k, [z, n]] of [...m].sort((a, b) => b[1][0] - a[1][0]).slice(0, 40)) console.log(`${(z / 1048576).toFixed(1).padStart(7)} MB ${String(n).padStart(5)}  ${k}`);
