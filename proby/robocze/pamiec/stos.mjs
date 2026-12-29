// node stos.mjs <dist> <heapprofile> <nazwa funkcji> : kto ją woła i ile
import { readFileSync } from 'node:fs'; import { zrodlo } from './zrodla.mjs';
const [dist, p, f, g = '7'] = process.argv.slice(2); const P = JSON.parse(readFileSync(p)), m = new Map();
const nz = (w) => `${w.callFrame.functionName || '(anon)'} ${zrodlo(dist, w.callFrame.url, w.callFrame.lineNumber, w.callFrame.columnNumber).replace(/.*nm\//, 'nm/').replace('engine/src/renderer/', '')}`;
const ch = (w, st) => { st.push(w); if (w.selfSize && w.callFrame.functionName === f) { const k = st.slice(-1 - g, -1).reverse().map(nz).join(' < '); m.set(k, (m.get(k) ?? 0) + w.selfSize); } for (const c of w.children) ch(c, st); st.pop(); };
ch(P.head, []); for (const [k, v] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log((v / 1048576).toFixed(1).padStart(7), k);
