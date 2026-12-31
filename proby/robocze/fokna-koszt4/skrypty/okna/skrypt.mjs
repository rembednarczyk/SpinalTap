// Koszt F1 na telefonie w kadrze zdobienia: przed, po i po bez jednej części (drzewa z liśćmi, dodatkowe okna).
import { writeFileSync, cpSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const { openGame, shoot, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const [q, kadr, ...kolej] = process.argv.slice(2);
const ZM = {
  drzwi: [/if \(kind > 0\.5\) \{(\s+col \*= mix)/g, 'if (false) {$1'],
  filar: [/glass\.a > 0\.5 && shopPier\(vUV, vUV2\)/g, 'false'],
  pusto: [/if \(!front\) \{(\s+\/\/ Nobody home)/g, 'if (false) {$1'],
  plansza: [/if \(kind < 0\.5 && pane\.y > 0\.0/g, 'if (false && pane.y > 0.0'],
  okna: [/row > 0\.5\) \{(\s+float roll)/g, 'row > 0.5 && false) {$1'],
  lisc: [/if \((vColor\.a > [^\n]*\{\s+float edgeOn)/g, 'if (false && $1'],
  luk: [/across > 0\.89 \* wide \? 0\.0 :/g, 'true ? 0.0 :'],
};
ZM.wszystko = null;
const dist = (co) => {
  if (co === 'przed') return process.env.DIST_PRZED;
  if (co === 'po') return process.env.DIST_PO;
  const d = join(tmpdir(), `dist-${co}`); cpSync(process.env.DIST_PO, d, { recursive: true });
  let ile = 0; const zm = co === 'wszystko' ? Object.entries(ZM).filter(([, z]) => z) : [[co, ZM[co]]];
  for (const f of readdirSync(join(d, 'assets'))) if (f.endsWith('.js')) { const t = readFileSync(join(d, 'assets', f), 'utf8'); let u = t; for (const [, [a, b]] of zm) { ile += (u.match(a) ?? []).length; u = u.replace(a, b); } if (u !== t) writeFileSync(join(d, 'assets', f), u); }
  if (!ile) throw new Error('nic nie podmieniono: ' + co);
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
      for (let i = 0; i < 10; i++) { const a = performance.now(), f = s.frames(); await k(1); ts.push((performance.now() - a) / (s.frames() - f)); }
      return ts.sort((a, b) => a - b);
    });
    (W[co] ??= []).push(...r); console.log(q, kadr, co, `min ${r[0].toFixed(0)} p50 ${r[5].toFixed(0)} ms`);
  } finally { await g.stop(); }
}
writeFileSync(`${process.env.OUT}/k3.json`, JSON.stringify(W));
