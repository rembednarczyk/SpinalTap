// node tabela.mjs <okno> <nr,nr,nr>: przed i po; procesor klatki, to samo bez odśmiecania na głównym wątku
import { readFileSync, existsSync } from 'node:fs';
const [okno, nry] = process.argv.slice(2); const med = (a) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)];
for (const d of ['przed', 'po']) { const W = []; for (const n of nry.split(',')) { const f = `w/${d}-gc-${okno}-${n}/${okno}.trace.json`; if (!existsSync(f)) continue;
  const T = JSON.parse(readFileSync(f)).traceEvents, K = T.filter((e) => e.name === 'FireAnimationFrame' && e.ph === 'X').sort((a, b) => a.ts - b.ts), { pid, tid } = K[0];
  const gc = T.filter((e) => e.pid === pid && e.tid === tid && e.ph === 'X' && /^(MinorGC|MajorGC|V8\.GCIncrementalMarking)$/.test(e.name));
  const P = K.map((k) => k.tdur / 1000).sort((a, b) => a - b), B = K.map((k) => (k.tdur - gc.filter((e) => e.ts >= k.ts && e.ts < k.ts + k.dur).reduce((s, e) => s + (e.tdur ?? e.dur), 0)) / 1000).sort((a, b) => a - b);
  const r = { mediana: +med(P).toFixed(1), p99: +P[Math.floor((P.length - 1) * .99)].toFixed(1), najdl: Math.round(P.at(-1)), bezGC: Math.round(B.at(-1)), p10sr: Math.round(P.slice(-10).reduce((a, b) => a + b) / 10), pon50: P.filter((x) => x > 50).length, pon100: P.filter((x) => x > 100).length, klatek: K.length }; W.push(r); console.log(d, n, JSON.stringify(r)); }
  if (W.length) console.log(d, 'mediana biegów', JSON.stringify(Object.fromEntries(Object.keys(W[0]).map((k) => [k, med(W.map((r) => r[k]))])))); }
