// stos nad funkcją f w profilu procesora: node winni.mjs dist profil.cpuprofile f
import { readFileSync } from 'node:fs'; import { zrodlo } from './zrodla.mjs';
const [dist, p, f, g = '7'] = process.argv.slice(2); const P = JSON.parse(readFileSync(p)), N = new Map(P.nodes.map((n) => [n.id, n])); for (const n of P.nodes) for (const c of n.children ?? []) N.get(c).par = n;
const z = new Map(); P.samples.forEach((s, i) => { if (N.get(s).callFrame.functionName === f) z.set(s, (z.get(s) ?? 0) + P.timeDeltas[i]); });
const m = new Map(); for (const [s, v] of z) { const st = []; for (let n = N.get(s).par, i = 0; n && i < +g; n = n.par, i++) st.push(`${n.callFrame.functionName || '(anon)'} ${zrodlo(dist, n.callFrame.url, n.callFrame.lineNumber, n.callFrame.columnNumber).replace(/.*nm\//, 'nm/').replace('engine/src/renderer/', '')}`); const k = st.join(' < '); m.set(k, (m.get(k) ?? 0) + v); }
for (const [k, v] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log((v / 1000).toFixed(0).padStart(6), k);
