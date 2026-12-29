// node alok.mjs <dist> <heapprofile> <wynik.json> <okno> [n]: przydzielone bajty na klatkę wg funkcji i pliku źródła
import { readFileSync } from 'node:fs'; import { zrodlo } from './zrodla.mjs';
const [dist, plik, wyn, okno, n = '40'] = process.argv.slice(2);
// node alok.mjs <dist> <heapprofile> - żywe : ile zostało na stercie
const P = JSON.parse(readFileSync(plik)), W = okno === 'zywe' ? { klatki: 1024, kroki: 1, s: 1 } : JSON.parse(readFileSync(wyn))[okno];
const self = new Map(), wgpl = new Map(), incl = new Map(); let suma = 0;
const chodz = (w, stos) => { const c = w.callFrame, k = `${c.functionName || '(anon)'} ${zrodlo(dist, c.url, c.lineNumber, c.columnNumber)}`;
  const nowy = !stos.has(k); if (nowy) stos.add(k);
  if (w.selfSize) { suma += w.selfSize; self.set(k, (self.get(k) ?? 0) + w.selfSize); const p = zrodlo(dist, c.url, c.lineNumber, c.columnNumber).replace(/:\d+$/, ''); wgpl.set(p, (wgpl.get(p) ?? 0) + w.selfSize); for (const q of stos) incl.set(q, (incl.get(q) ?? 0) + w.selfSize); }
  for (const d of w.children) chodz(d, stos); if (nowy) stos.delete(k); };
chodz(P.head, new Set());
const kl = W.klatki, top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${(v / 1024 / kl).toFixed(1).padStart(8)} kB/kl ${(100 * v / suma).toFixed(1).padStart(5)}%  ${k}`).join('\n');
console.log(`klatki ${kl}, narysowane ${W.rys}, kroki ${W.kroki}, ${W.s} s; razem ${(suma / 1048576).toFixed(0)} MB = ${(suma / 1024 / kl).toFixed(0)} kB/klatkę, ${(suma / 1024 / W.kroki).toFixed(0)} kB/krok, ${(suma / 1048576 / W.s).toFixed(1)} MB/s`);
console.log('--- własne\n' + top(self, +n)); console.log('--- pliki\n' + top(wgpl, 25)); console.log('--- łącznie z wołanymi\n' + top(incl, +n));
