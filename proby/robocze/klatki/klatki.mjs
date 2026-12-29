// node klatki.mjs <katalog> <okno> [ile]: najdłuższe klatki z podziałem na pracę postaci
import { readFileSync } from 'node:fs'; import { join } from 'node:path';
const [kat, okno, ile = '10', krotko] = process.argv.slice(2);
const T = JSON.parse(readFileSync(join(kat, `${okno}.trace.json`))).traceEvents;
const K = T.filter((e) => e.name === 'FireAnimationFrame' && e.ph === 'X').sort((a, b) => a.ts - b.ts), { pid, tid } = K[0];
const pary = new Map(), M = [];
for (const e of T) { if (e.pid !== pid || !/blink.user_timing/.test(e.cat)) continue; if (e.ph === 'b') pary.set((e.id2?.local ?? e.id) + e.name, e.ts); else if (e.ph === 'e') { const s = pary.get((e.id2?.local ?? e.id) + e.name); if (s !== undefined) M.push({ n: e.name, ts: s, dur: e.ts - s }); } }
const GC = T.filter((e) => e.pid === pid && e.tid === tid && e.ph === 'X' && /^(MinorGC|MajorGC|V8\.GCIncrementalMarking)$/.test(e.name));
const w = (L, k) => L.filter((e) => e.ts >= k.ts - 5 && e.ts < k.ts + k.dur);
const D = K.map((e) => e.dur / 1000).sort((a, b) => a - b), P = K.map((e) => e.tdur / 1000).sort((a, b) => a - b), q = (A, p) => A[Math.floor((A.length - 1) * p)];
const opis = { okno, klatek: K.length, mediana_ms: +q(P, .5).toFixed(1), mediana_sciana: +q(D, .5).toFixed(1), p99: +q(P, .99).toFixed(1), najdluzsza: +q(P, 1).toFixed(0), najdluzsza_sciana: +q(D, 1).toFixed(0), ponad50: P.filter((x) => x > 50).length, ponad100: P.filter((x) => x > 100).length };
console.log(JSON.stringify(opis));
if (!krotko) for (const k of [...K].sort((a, b) => b.tdur - a.tdur).slice(0, +ile)) { const s = {}; for (const m of w(M, k)) { const x = (s[m.n] ??= [0, 0]); x[0]++; x[1] += m.dur / 1000; } console.log(`t ${((k.ts - K[0].ts) / 1e6).toFixed(1).padStart(5)} s  procesor ${(k.tdur / 1000).toFixed(0).padStart(4)}  ściana ${(k.dur / 1000).toFixed(0).padStart(4)}  odśm. ${(w(GC, k).reduce((a, e) => a + e.dur, 0) / 1000).toFixed(0)}  ${Object.entries(s).map(([n, [i, d]]) => `${n}×${i} ${d.toFixed(0)}`).join('  ')}`); }
