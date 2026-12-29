// node dlugie.mjs <dist> <katalog> <okno> [próg ms procesora=40] [ile]: co robił procesor w długich klatkach (drzewo z góry na dół, od 6% klatki)
import { readFileSync } from 'node:fs'; import { join } from 'node:path'; import { zrodlo } from './zrodla.mjs';
const [dist, kat, okno, prog = '40', ile = '12', gl = '26'] = process.argv.slice(2);
const T = JSON.parse(readFileSync(join(kat, `${okno}.trace.json`))).traceEvents, P = JSON.parse(readFileSync(join(kat, `${okno}.cpuprofile`)));
const K = T.filter((e) => e.name === 'FireAnimationFrame' && e.ph === 'X').sort((a, b) => a.ts - b.ts), { pid, tid } = K[0];
const N = new Map(P.nodes.map((n) => [n.id, n])); for (const n of P.nodes) for (const c of n.children ?? []) N.get(c).par = n;
const nazwa = (n) => n.nm ??= `${n.callFrame.functionName || '(anon)'} ${zrodlo(dist, n.callFrame.url, n.callFrame.lineNumber, n.callFrame.columnNumber).replace(/.*nm\//, 'nm/')}`;
const czasy = []; let t = P.startTime; for (const d of P.timeDeltas) czasy.push(t += d);
const dl = K.filter((e) => e.tdur > prog * 1000); console.log(`klatek z procesorem > ${prog} ms: ${dl.length} z ${K.length}`);
const gc = (k) => T.filter((e) => e.pid === pid && e.tid === tid && e.ph === 'X' && /^(MinorGC|MajorGC|V8\.GCIncrementalMarking)$/.test(e.name) && e.ts >= k.ts && e.ts < k.ts + k.dur).reduce((s, e) => s + e.dur, 0);
const zb = new Map();
for (const k of dl.sort((a, b) => b.tdur - a.tdur).slice(0, +ile)) {
  const D = { n: 'klatka', v: 0, c: new Map() };
  for (let i = 0; i < czasy.length; i++) { if (czasy[i] < k.ts || czasy[i] > k.ts + k.dur) continue; const d = P.timeDeltas[i]; const st = []; for (let n = N.get(P.samples[i]); n; n = n.par) st.push(nazwa(n)); st.reverse();
    let q = D; q.v += d; const byly = new Set(); for (const s of st) { if (!q.c.has(s)) q.c.set(s, { n: s, v: 0, c: new Map() }); q = q.c.get(s); q.v += d; if (!byly.has(s)) { byly.add(s); zb.set(s, (zb.get(s) ?? 0) + d); } } }
  console.log(`\n== t ${((k.ts - K[0].ts) / 1e6).toFixed(1)} s: ${(k.dur / 1000).toFixed(0)} ms (procesor ${(k.tdur / 1000).toFixed(0)}), odśmiecanie ${(gc(k) / 1000).toFixed(0)}`);
  const pisz = (q, g) => { while (q.c.size && [...q.c.values()].some((c) => c.v > .93 * q.v)) q = [...q.c.values()].find((c) => c.v > .93 * q.v); console.log(`${(q.v / 1000).toFixed(0).padStart(5)} ${' '.repeat(g)}${q.n}`); if (g < +gl) for (const c of [...q.c.values()].sort((a, b) => b.v - a.v)) if (c.v > .06 * D.v) pisz(c, g + 1); };
  pisz(D, 0);
}
