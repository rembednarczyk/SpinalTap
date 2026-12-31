// Koszt F1 na telefonie w kadrze zdobienia: przed, po i po bez jednej części (drzewa z liśćmi, dodatkowe okna).
import { writeFileSync, cpSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const { openGame, shoot, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const [q, kadr, ...kolej] = process.argv.slice(2);
const ZM = { drzewa: ['316,-79.9],[300.3,-76.3],[288,-73.5', '9316,-79.9],[9300.3,-76.3],[9288,-73.5'], okna: ['lit:28,parts', 'lit:0,parts'] };
const dist = (co) => {
  if (co === 'przed') return process.env.DIST_PRZED;
  if (co === 'po') return process.env.DIST_PO;
  const d = join(tmpdir(), `dist-${co}`); cpSync(process.env.DIST_PO, d, { recursive: true });
  let ile = 0; const [a, b] = ZM[co];
  for (const f of readdirSync(join(d, 'assets'))) if (f.endsWith('.js')) { const t = readFileSync(join(d, 'assets', f), 'utf8'); if (t.includes(a)) { ile++; writeFileSync(join(d, 'assets', f), t.replace(a, b)); } }
  console.log(co, 'podmienione pliki', ile); return d;
};
const W = {}, D = {};
for (const co of kolej) {
  const g = await openGame(D[co] ??= dist(co), `quality=${q}&weather=rain&crowd=off&traffic=off&look=full,elewacje`, 22, [640, 360]);
  try {
    await shoot(g.page, cameraNamed(kadr));
    const r = await g.page.evaluate(async () => {
      const s = window.__seki, kl = () => new Promise((ok) => requestAnimationFrame(() => ok())), k = async (ile) => { const o = s.frames(); while (s.frames() < o + ile) await kl(); };
      await k(2); const ts = [];
      for (let i = 0; i < 12; i++) { const a = performance.now(), f = s.frames(); await k(1); ts.push((performance.now() - a) / (s.frames() - f)); }
      return ts.sort((a, b) => a - b);
    });
    (W[co] ??= []).push(...r); console.log(q, kadr, co, `min ${r[0].toFixed(0)} p50 ${r[6].toFixed(0)} ms`);
  } finally { await g.stop(); }
}
writeFileSync(`${process.env.OUT}/k3.json`, JSON.stringify(W));
