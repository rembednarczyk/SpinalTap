import { readFileSync } from 'node:fs';
const [plik, ...ts] = process.argv.slice(2); const T = JSON.parse(readFileSync(plik)).traceEvents;
const K = T.filter((e) => e.name === 'FireAnimationFrame' && e.ph === 'X').sort((a, b) => a.ts - b.ts), { pid, tid } = K[0];
for (const t of ts) { const k = K.reduce((m, e) => Math.abs((e.ts - K[0].ts) / 1e6 - t) < Math.abs((m.ts - K[0].ts) / 1e6 - t) ? e : m);
  const s = new Map(); for (const e of T) if (e.pid === pid && e.tid === tid && e.ph === 'X' && e.ts >= k.ts && e.ts < k.ts + k.dur) { const q = s.get(e.name) ?? [0, 0, 0]; q[0] += e.dur; q[1] += e.tdur ?? 0; q[2]++; s.set(e.name, q); }
  console.log(`-- t ${t}: ${(k.dur / 1000).toFixed(0)} (${(k.tdur / 1000).toFixed(0)})`); for (const [n, q] of [...s].sort((a, b) => b[1][0] - a[1][0]).slice(0, 14)) console.log(`   ${n.padEnd(46)} ${(q[0] / 1000).toFixed(1)} (${(q[1] / 1000).toFixed(1)}) ×${q[2]}`); }
