// node gc.mjs <trace.json> <wynik.json> <okno>: odśmiecanie i klatki z nagrania. Czasy: ściana i (w nawiasie) procesor wątku.
import { readFileSync } from 'node:fs';
const [plik, wyn, okno] = process.argv.slice(2);
const T = JSON.parse(readFileSync(plik)).traceEvents, W = JSON.parse(readFileSync(wyn))[okno];
const main = T.filter((e) => e.name === 'FireAnimationFrame').reduce((m, e) => { const k = `${e.pid}:${e.tid}`; m[k] = (m[k] ?? 0) + 1; return m; }, {});
const [pid, tid] = Object.entries(main).sort((a, b) => b[1] - a[1])[0][0].split(':').map(Number);
const X = T.filter((e) => e.pid === pid && e.tid === tid && e.ph === 'X');
const q = (a, p) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : 0, ms = (v) => (v / 1000).toFixed(1);
const nazwy = {}; for (const e of X) if (/GC|Scaveng/i.test(e.name)) { const n = (nazwy[e.name] ??= { n: 0, d: 0, t: 0, m: 0 }); n.n++; n.d += e.dur; n.t += e.tdur ?? 0; n.m = Math.max(n.m, e.dur); }
console.log(`okno ${W.s} s, klatek ${W.klatki}, narysowanych ${W.rys}`);
for (const [k, v] of Object.entries(nazwy).sort((a, b) => b[1].d - a[1].d).slice(0, 14)) console.log(`${k.padEnd(48)} n ${String(v.n).padStart(5)} (${(v.n * 60 / W.s).toFixed(1)}/min) razem ${ms(v.d)} (${ms(v.t)}) ms, najdłużej ${ms(v.m)}`);
const kl = X.filter((e) => e.name === 'FireAnimationFrame').sort((a, b) => a.ts - b.ts);
const gc = X.filter((e) => /^(MinorGC|MajorGC|V8\.GC(Scavenger|FinalizeMC|IncrementalMarking|MarkCompact.*)?|V8\.GC_SCAVENGER|V8\.GC_MC_.*)$/.test(e.name));
// Odśmiecanie w przedziale bez liczenia zagnieżdżonych dwa razy.
const wGc = (od, d) => { let s = 0, k = od; for (const g of gc.filter((g) => g.ts < d && g.ts + g.dur > od).sort((a, b) => a.ts - b.ts)) { const a = Math.max(k, g.ts), z = Math.min(d, g.ts + g.dur); if (z > a) { s += z - a; k = z; } } return s; };
console.log(`praca klatki: mediana ${ms(q(kl.map((e) => e.dur), .5))} (${ms(q(kl.map((e) => e.tdur ?? 0), .5))}), p99 ${ms(q(kl.map((e) => e.dur), .99))} (${ms(q(kl.map((e) => e.tdur ?? 0), .99))}), max ${ms(Math.max(...kl.map((e) => e.dur)))} (${ms(Math.max(...kl.map((e) => e.tdur ?? 0)))})`);
const dl = kl.slice(0, -1).map((e, i) => ({ od: e.ts, d: kl[i + 1].ts, len: kl[i + 1].ts - e.ts, praca: e.dur, cpu: e.tdur ?? 0 }));
console.log(`odstęp klatek: mediana ${ms(q(dl.map((e) => e.len), .5))}, p99 ${ms(q(dl.map((e) => e.len), .99))}, max ${ms(Math.max(...dl.map((e) => e.len)))}`);
for (const prog of [50, 100]) { const d = dl.filter((e) => e.cpu > prog * 1000), g = d.filter((e) => wGc(e.od, e.d) > 0.25 * e.len); console.log(`klatki z procesorem > ${prog} ms: ${d.length}, z odśmiecaniem > 25% klatki: ${g.length}`); }
console.log('najdłuższe (praca, procesor, odśmiecanie):'); for (const e of dl.sort((a, b) => b.cpu - a.cpu).slice(0, 12)) console.log(`  t ${((e.od - kl[0].ts) / 1e6).toFixed(1)} s: ${ms(e.praca)} (${ms(e.cpu)}), gc ${ms(wGc(e.od, e.d))}, odstęp ${ms(e.len)}`);
