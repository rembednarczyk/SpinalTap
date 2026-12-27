// node analiza.mjs <nazwa> [od do] : funkcje (razem) w oknie; --segm <wzorzec>: ciągłe odcinki
import { SourceMap } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
const [naz, ...R] = process.argv.slice(2);
const D = JSON.parse(readFileSync(`${naz}.dane.json`)), P = JSON.parse(readFileSync(`${naz}.cpuprofile`));
const mapy = new Map();
const nazwij = (c) => { if (!c.url) return c.functionName || '(natywne)'; const f = basename(new URL(c.url).pathname), m = join(D.dist, 'assets', f + '.map'); if (!mapy.has(f)) mapy.set(f, existsSync(m) ? new SourceMap(JSON.parse(readFileSync(m))) : null); const e = mapy.get(f)?.findEntry(c.lineNumber, c.columnNumber); return e?.originalSource ? `${e.name ?? c.functionName}@${e.originalSource.replace(/.*\/(node_modules|packages)\//, '')}:${e.originalLine + 1}` : `${c.functionName}@${f}`; };
const rodz = new Map(), nz = new Map(); for (const n of P.nodes) { nz.set(n.id, nazwij(n.callFrame)); for (const c of n.children ?? []) rodz.set(c, n.id); }
const stos = new Map(); const st = (s) => { let a = stos.get(s); if (!a) { a = []; for (let n = s; n !== undefined; n = rodz.get(n)) a.push(nz.get(n)); stos.set(s, a); } return a; };
// The profiler began before `zero` was read: align the big bufferData calls of both clocks.
const kal = () => { const gl = D.gl.filter((x) => x[2] === 'bufferData' && x[1] > 6).map((x) => [x[0] - D.start, x[1]]); const id = new Set(P.nodes.filter((n) => nz.get(n.id) === 'bufferData').map((n) => n.id)); let tt = P.startTime; const pr = new Float64Array(80000); P.samples.forEach((s, i) => { tt += P.timeDeltas[i]; if (id.has(s)) { const k = Math.round((tt - P.startTime) / 1000 + D.zero - D.start) + 5000; if (k >= 0 && k < 80000) pr[k] = 1; } }); let naj = [0, -1]; for (let o = -500; o < 6000; o += 2) { let w = 0; for (const [k, d] of gl) for (let q = 0; q < d; q++) w += pr[Math.round(k + o + q) + 5000] ?? 0; if (w > naj[1]) naj = [o, w]; } return naj; };
const [PRZES, TRAF] = kal(); console.log(`przesunięcie zegara profilu ${PRZES} ms (trafień ${TRAF})`);
let t = P.startTime; const X = P.samples.map((s, i) => { t += P.timeDeltas[i]; return [(t - P.startTime) / 1000 + D.zero - D.start - PRZES, (P.timeDeltas[i + 1] ?? 0) / 1000, s]; });

// Najdłuższe ciągłe odcinki naszego kodu (stos z packages/) w oknie.
const [od, dod] = [D.pok - D.start, D.pok - D.start + 6000]; const seg = []; let last = null;
for (const [k, d, q] of X) { if (k < od || k > dod) continue; const n = st(q).some((x) => /(engine|app|sim|ui|core)\/src|babylonjs|^\(garbage/.test(x)); if (n) { if (last) last[1] += d; else seg.push(last = [k, d]); } else if (d > 0.7) last = null; }
console.log(process.argv[2], seg.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, d]) => (k - od).toFixed(0) + '+' + d.toFixed(0)).join(' '));
